import { CHAOS_CATALOG_SEASONS, chaosModifiersForSeason } from './chaos-card-history.js';
import { readTierListSnapshots } from './tier-list-archive.js';
import { chaosCardRankId, TIER_LIST_DRAFT_KEY, TIERS, validateRankings, validateTiers } from './tier-list-model.js';
import { OFFICIAL_CARDS_GROUP, officialRank, previousOfficialRank, readOfficialRankings, readRankingProfile } from './tier-list-official-model.js';

const ownerKey = name => name.trim().toLowerCase();

function readOr(read, fallback) {
  try {
    return read();
  } catch {
    return fallback;
  }
}

function readPersonalCardLists(storage) {
  const owner = readOr(() => ownerKey(readRankingProfile(storage).name), '');
  const lists = readOr(() => readTierListSnapshots(TIERS, storage), [])
    .filter(snapshot => snapshot.mode === 'chaosCards')
    .sort((first, second) => second.savedAt.localeCompare(first.savedAt) ||
      second.date.localeCompare(first.date) || second.id.localeCompare(first.id));
  return new Map(CHAOS_CATALOG_SEASONS.map(season => {
    const candidates = lists.filter(snapshot => snapshot.catalogSeason === season);
    const list = candidates.find(snapshot => ownerKey(snapshot.creator) === owner) ??
      candidates.find(snapshot => !ownerKey(snapshot.creator));
    return [season, list];
  }));
}

function previousCardDraft(drafts, season) {
  const saved = drafts?.chaosSeasons?.[season] ?? (season === CHAOS_CATALOG_SEASONS[0] ? drafts : undefined);
  const draft = saved?.chaosCards;
  if (!draft) return null;
  const tiers = validateTiers(draft.tiers ?? saved.chaos?.tiers);
  const ids = new Set(chaosModifiersForSeason(season).map(({ cardSlug }) => chaosCardRankId(cardSlug)));
  return { tiers, rankings: validateRankings(draft.rankings, ids, tiers) };
}

export function readPreviousChaosRanks(storage = globalThis.localStorage) {
  let officialLists;
  let savedCardLists;
  let drafts;
  const draftCardLists = new Map();

  function previousOfficial(season, group, id) {
    officialLists ??= readOr(() => readOfficialRankings(storage), []);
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
    if (!CHAOS_CATALOG_SEASONS.includes(previousSeason)) return null;

    savedCardLists ??= readPersonalCardLists(storage);
    const list = savedCardLists.get(previousSeason);
    const saved = officialRank(list, id);
    if (saved) {
      return { ...saved, season: previousSeason, catalogSeason: list.catalogSeason, source: 'saved', ...(list.creator ? { creator: list.creator } : {}) };
    }

    drafts ??= readOr(() => JSON.parse(storage.getItem(TIER_LIST_DRAFT_KEY)) ?? {}, {});
    if (!draftCardLists.has(previousSeason)) {
      draftCardLists.set(previousSeason, readOr(() => previousCardDraft(drafts, previousSeason), null));
    }
    const draft = officialRank(draftCardLists.get(previousSeason), id);
    return draft ? { ...draft, season: previousSeason, catalogSeason: previousSeason, source: 'draft' } : null;
  }

  function modifierRank(season, rarity, modifierId) {
    return rarity === OFFICIAL_CARDS_GROUP.id ? null : previousOfficial(season, rarity, modifierId);
  }

  return { cardRank, modifierRank };
}

export function readPreviousChaosCardRank(season, cardSlug, storage = globalThis.localStorage) {
  const previous = readPreviousChaosRanks(storage).cardRank(season, cardSlug);
  if (!previous) return null;
  const { catalogSeason, ...rank } = previous;
  return rank;
}
