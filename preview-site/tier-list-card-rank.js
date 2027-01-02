import { CHAOS_CATALOG_SEASONS, chaosModifiersForSeason } from './chaos-card-history.js';
import { readTierListSnapshots, TIER_LIST_SNAPSHOT_PREFIX } from './tier-list-archive.js';
import { chaosCardRankId, TIER_LIST_DRAFT_KEY, TIERS, validateRankings, validateTiers } from './tier-list-model.js';
import {
  DEFAULT_RANKING_PROFILE_ID, OFFICIAL_CARDS_GROUP, OFFICIAL_RANKINGS_PREFIX, RANKING_PROFILE_KEY,
  RANKING_PROFILES_KEY, officialRank, previousOfficialRank, readOfficialRankings, readRankingProfiles,
} from './tier-list-official-model.js';

const ownerKey = name => name.trim().toLowerCase();

function readOr(read, fallback) {
  try {
    return read();
  } catch {
    return fallback;
  }
}

function newestPersonalList(candidates, profile) {
  const owner = ownerKey(profile.name);
  return candidates.find(snapshot => ownerKey(snapshot.creator) === owner) ??
    (profile.id === DEFAULT_RANKING_PROFILE_ID ? candidates.find(snapshot => !ownerKey(snapshot.creator)) : undefined);
}

function savedSeasonDraft(drafts, season) {
  return drafts?.chaosSeasons?.[season] ?? (season === CHAOS_CATALOG_SEASONS[0] ? drafts : undefined);
}

function previousCardDraft(drafts, season) {
  const saved = savedSeasonDraft(drafts, season);
  const draft = saved?.chaosCards;
  if (!draft) return null;
  const tiers = validateTiers(draft.tiers ?? saved.chaos?.tiers);
  const ids = new Set(chaosModifiersForSeason(season).map(({ cardSlug }) => chaosCardRankId(cardSlug)));
  return { tiers, rankings: validateRankings(draft.rankings, ids, tiers) };
}

function listMatchesRarity(snapshot, rarity, modifiers) {
  if (snapshot.rarity && snapshot.rarity !== 'all') return snapshot.rarity === rarity;
  return snapshot.tiers.some(({ id }) =>
    snapshot.rankings[id]?.some(modifierId => modifiers.get(modifierId)?.rarity === rarity));
}

function savedRank(snapshot, id, season) {
  const rank = officialRank(snapshot, id);
  return rank ? {
    ...rank, season, catalogSeason: snapshot.catalogSeason, source: 'saved',
    ...(snapshot.creator ? { creator: snapshot.creator } : {}),
  } : null;
}

export function isOfficialRankingStorageKey(key) {
  return key === null || key === RANKING_PROFILES_KEY || key === RANKING_PROFILE_KEY || key.startsWith(OFFICIAL_RANKINGS_PREFIX);
}

export function isChaosRankStorageKey(key) {
  return isOfficialRankingStorageKey(key) || key === TIER_LIST_DRAFT_KEY || key.startsWith(TIER_LIST_SNAPSHOT_PREFIX);
}

export function readPreviousChaosRanks(storage = globalThis.localStorage) {
  const profileState = readOr(() => readRankingProfiles(storage), null);
  const profile = profileState?.profiles.find(({ id }) => id === profileState.activeId);
  let officialLists;
  let savedLists;
  let drafts;
  const savedCardLists = new Map();
  const draftCardLists = new Map();
  const draftModifierLists = new Map();
  const modifierCatalogs = new Map();
  const savedModifierLists = new Map();

  function savedListsForSeason(mode, season) {
    savedLists ??= readOr(() => readTierListSnapshots(TIERS, storage), []).sort((first, second) =>
      second.savedAt.localeCompare(first.savedAt) || second.date.localeCompare(first.date) || second.id.localeCompare(first.id));
    return savedLists.filter(snapshot => snapshot.mode === mode && snapshot.catalogSeason === season);
  }

  function storedDrafts() {
    drafts ??= readOr(() => JSON.parse(storage.getItem(TIER_LIST_DRAFT_KEY)) ?? {}, {});
    return drafts;
  }

  function previousOfficial(season, group, id) {
    if (!profile) return null;
    officialLists ??= readOr(() => readOfficialRankings(storage, profile.id), []);
    const official = previousOfficialRank(officialLists, season, group, id);
    if (!official) return null;
    const { snapshot, ...rank } = official;
    return { ...rank, season: snapshot.officialSeason, catalogSeason: snapshot.catalogSeason, source: 'official', creator: snapshot.creator };
  }

  function cardRank(season, cardSlug) {
    const id = chaosCardRankId(cardSlug);
    const official = previousOfficial(season, OFFICIAL_CARDS_GROUP.id, id);
    if (official) return official;
    const previousSeason = season - 1;
    if (profile?.id !== DEFAULT_RANKING_PROFILE_ID || !CHAOS_CATALOG_SEASONS.includes(previousSeason)) return null;

    if (!savedCardLists.has(previousSeason)) {
      savedCardLists.set(previousSeason, newestPersonalList(savedListsForSeason('chaosCards', previousSeason), profile));
    }
    const saved = savedRank(savedCardLists.get(previousSeason), id, previousSeason);
    if (saved) return saved;

    if (!draftCardLists.has(previousSeason)) {
      draftCardLists.set(previousSeason, readOr(() => previousCardDraft(storedDrafts(), previousSeason), null));
    }
    const draft = officialRank(draftCardLists.get(previousSeason), id);
    return draft ? { ...draft, season: previousSeason, catalogSeason: previousSeason, source: 'draft' } : null;
  }

  function modifierRank(season, rarity, modifierId) {
    if (rarity === OFFICIAL_CARDS_GROUP.id) return null;
    const official = previousOfficial(season, rarity, modifierId);
    if (official) return official;

    const previousSeason = season - 1;
    if (!profile || !CHAOS_CATALOG_SEASONS.includes(previousSeason)) return null;
    if (!modifierCatalogs.has(previousSeason)) {
      modifierCatalogs.set(previousSeason, new Map(chaosModifiersForSeason(previousSeason).map(modifier => [modifier.id, modifier])));
    }
    const catalog = modifierCatalogs.get(previousSeason);
    const modifier = catalog.get(modifierId);
    if (!modifier || modifier.rarity !== rarity) return null;
    const { cardSlug, cardName, name, description } = modifier;
    const details = { cardSlug, cardName, name, description };

    const key = `${previousSeason}:${rarity}`;
    if (!savedModifierLists.has(key)) {
      const candidates = savedListsForSeason('chaos', previousSeason).filter(snapshot => listMatchesRarity(snapshot, rarity, catalog));
      savedModifierLists.set(key, newestPersonalList(candidates, profile));
    }
    const saved = savedRank(savedModifierLists.get(key), modifierId, previousSeason);
    if (saved) return { ...saved, modifier: details };
    if (profile.id !== DEFAULT_RANKING_PROFILE_ID) return null;

    if (!draftModifierLists.has(previousSeason)) {
      const stored = savedSeasonDraft(storedDrafts(), previousSeason)?.chaos;
      const tiers = validateTiers(stored?.tiers);
      const rankings = validateRankings(stored?.rankings, new Set(catalog.keys()), tiers);
      draftModifierLists.set(previousSeason, { tiers, rankings });
    }
    const draft = officialRank(draftModifierLists.get(previousSeason), modifierId);
    return draft ? {
      ...draft, season: previousSeason, catalogSeason: previousSeason, source: 'draft', modifier: details,
    } : null;
  }

  return { cardRank, modifierRank };
}

export function readPreviousChaosCardRank(season, cardSlug, storage = globalThis.localStorage) {
  const previous = readPreviousChaosRanks(storage).cardRank(season, cardSlug);
  if (!previous) return null;
  const rank = { ...previous };
  delete rank.catalogSeason;
  return rank;
}
