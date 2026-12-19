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

function previousCardList(storage, season) {
  const owner = readOr(() => ownerKey(readRankingProfile(storage).name), '');
  const lists = readOr(() => readTierListSnapshots(TIERS, storage), [])
    .filter(snapshot => snapshot.mode === 'chaosCards' && snapshot.catalogSeason === season)
    .sort((first, second) => second.savedAt.localeCompare(first.savedAt) ||
      second.date.localeCompare(first.date) || second.id.localeCompare(first.id));
  return lists.find(snapshot => owner && ownerKey(snapshot.creator) === owner) ??
    lists.find(snapshot => !ownerKey(snapshot.creator));
}

function previousCardDraft(storage, season) {
  const drafts = JSON.parse(storage.getItem(TIER_LIST_DRAFT_KEY));
  const saved = drafts?.chaosSeasons?.[season] ?? (season === CHAOS_CATALOG_SEASONS[0] ? drafts : undefined);
  const draft = saved?.chaosCards;
  if (!draft) return null;
  const tiers = validateTiers(draft.tiers ?? saved.chaos?.tiers);
  const ids = new Set(chaosModifiersForSeason(season).map(({ cardSlug }) => chaosCardRankId(cardSlug)));
  return { tiers, rankings: validateRankings(draft.rankings, ids, tiers) };
}

export function readPreviousChaosCardRank(season, cardSlug, storage = globalThis.localStorage) {
  const previousSeason = season - 1;
  const id = chaosCardRankId(cardSlug);
  const official = previousOfficialRank(readOr(() => readOfficialRankings(storage), []), season, OFFICIAL_CARDS_GROUP.id, id);
  if (official) {
    const { snapshot, ...rank } = official;
    return { ...rank, season: previousSeason, source: 'official', creator: snapshot.creator };
  }
  if (!CHAOS_CATALOG_SEASONS.includes(previousSeason)) return null;
  const list = previousCardList(storage, previousSeason);
  const saved = officialRank(list, id);
  if (saved) return { ...saved, season: previousSeason, source: 'saved', ...(list.creator ? { creator: list.creator } : {}) };
  const draft = officialRank(readOr(() => previousCardDraft(storage, previousSeason), null), id);
  return draft ? { ...draft, season: previousSeason, source: 'draft' } : null;
}
