import { CHAOS_CATALOG_SEASONS, chaosModifiersForSeason } from './chaos-card-history.js';
import { chaosCardRankId, TIER_LIST_DRAFT_KEY, TIERS, validateRankings, validateTiers } from './tier-list-model.js';
import { readTierListSnapshots } from './tier-list-archive.js';
import { officialRank, readOfficialRankings, readRankingProfile } from './tier-list-official-model.js';

const legacyCatalogSeason = CHAOS_CATALOG_SEASONS[0];
const ownerKey = name => name.trim().toLowerCase();

function readOr(read, fallback) {
  try {
    return read();
  } catch {
    return fallback;
  }
}

function previousModifier(current, previousCatalog) {
  const cardModifiers = previousCatalog.filter(modifier => modifier.cardSlug === current.cardSlug);
  const matches = cardModifiers.filter(modifier => modifier.name === current.name);
  // Modifier IDs identify rarity slots. A named effect can move to a different slot.
  return matches.length === 1 ? matches[0] : cardModifiers.find(modifier => modifier.id === current.id);
}

function rankResult(rank, fields) {
  const { tier, position, total } = rank;
  return { tier, position, total, ...fields };
}

function cardsDraftForSeason(drafts, season, modifiers) {
  const saved = drafts?.chaosSeasons?.[season] ?? (season === legacyCatalogSeason ? drafts : undefined);
  const draft = saved?.chaosCards;
  if (!draft) return null;
  const tiers = validateTiers(draft.tiers ?? saved.chaos?.tiers);
  const ids = new Set(modifiers.map(({ cardSlug }) => chaosCardRankId(cardSlug)));
  return { tiers, rankings: validateRankings(draft.rankings, ids, tiers) };
}

export function readPreviousChaosRanks(storage = globalThis.localStorage) {
  const official = readOr(() => readOfficialRankings(storage), []);
  const saved = readOr(() => readTierListSnapshots(TIERS, storage), [])
    .filter(snapshot => snapshot.mode === 'chaosCards')
    .sort((first, second) => second.savedAt.localeCompare(first.savedAt) ||
      second.date.localeCompare(first.date) || second.id.localeCompare(first.id));
  const owner = readOr(() => ownerKey(readRankingProfile(storage).name), '');
  const drafts = readOr(() => JSON.parse(storage.getItem(TIER_LIST_DRAFT_KEY)), null);
  const catalogs = new Map(CHAOS_CATALOG_SEASONS.map(season => [season, chaosModifiersForSeason(season)]));
  const cardLists = new Map();
  const cardDrafts = new Map();
  for (const [season, modifiers] of catalogs) {
    const lists = saved.filter(snapshot => snapshot.catalogSeason === season);
    cardLists.set(season, lists.find(snapshot => owner && ownerKey(snapshot.creator) === owner) ??
      lists.find(snapshot => !ownerKey(snapshot.creator)));
    cardDrafts.set(season, readOr(() => cardsDraftForSeason(drafts, season, modifiers), null));
  }

  function modifierRank(season, modifierId) {
    const previousSeason = season - 1;
    const current = catalogs.get(season)?.find(modifier => modifier.id === modifierId);
    if (!current) return null;
    const candidates = official.filter(snapshot => snapshot.officialSeason === previousSeason)
      .sort((first, second) =>
        Number(second.catalogSeason === previousSeason) - Number(first.catalogSeason === previousSeason));
    for (const snapshot of candidates) {
      const catalog = catalogs.get(snapshot.catalogSeason);
      if (!catalog) continue;
      const previous = previousModifier(current, catalog);
      if (previous?.rarity !== snapshot.rarity) continue;
      const rank = officialRank(snapshot, previous.id);
      if (rank) return rankResult(rank, {
        season: previousSeason, catalogSeason: snapshot.catalogSeason, rarity: previous.rarity,
        source: 'official', creator: snapshot.creator,
      });
    }
    return null;
  }

  function cardRank(season, cardSlug) {
    const previousSeason = season - 1;
    const id = chaosCardRankId(cardSlug);
    const list = cardLists.get(previousSeason);
    const savedRank = officialRank(list, id);
    if (savedRank) return rankResult(savedRank, {
      season: previousSeason, source: 'saved', ...(list.creator ? { creator: list.creator } : {}),
    });
    const draftRank = officialRank(cardDrafts.get(previousSeason), id);
    return draftRank ? rankResult(draftRank, { season: previousSeason, source: 'draft' }) : null;
  }

  return { modifierRank, cardRank };
}
