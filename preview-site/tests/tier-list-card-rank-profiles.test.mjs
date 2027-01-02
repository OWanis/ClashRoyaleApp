import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TIER_LIST_SNAPSHOT_PREFIX } from '../tier-list-archive.js';
import { isChaosRankStorageKey, isOfficialRankingStorageKey, readPreviousChaosRanks } from '../tier-list-card-rank.js';
import { chaosCardRankId, TIER_LIST_DRAFT_KEY, TIERS } from '../tier-list-model.js';
import {
  createRankingProfile, DEFAULT_RANKING_PROFILE_ID, OFFICIAL_RANKINGS_PREFIX, RANKING_PROFILE_KEY,
  RANKING_PROFILES_KEY, saveOfficialRanking, saveRankingProfile, selectRankingProfile,
} from '../tier-list-official-model.js';

function memoryStorage() {
  const entries = new Map();
  return {
    get length() { return entries.size; },
    key(index) { return [...entries.keys()][index] ?? null; },
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) { entries.set(key, value); },
  };
}

function save(storage, rarity, item, tier) {
  return saveOfficialRanking({
    season: 3, rarity, tiers: TIERS, items: [item], rankings: { [tier]: [item.id] }, date: '2026-11-22',
  }, storage);
}

test('prior-season ranks stay scoped to a profile while only the initial profile uses legacy Cards data', () => {
  const storage = memoryStorage();
  saveRankingProfile({ name: 'Original' }, storage);
  const listCard = { id: chaosCardRankId('balloon'), cardSlug: 'balloon', category: 'cards' };
  const draftCard = { id: chaosCardRankId('knight'), cardSlug: 'knight', category: 'cards' };
  const modifier = { id: 'pekka-3', category: 'common', cardSlug: 'pekka', name: 'P.E.K.K.A', detail: 'Speed', description: 'Moves faster' };
  storage.setItem('clash-meta-lab:tier-list-snapshot:v1:personal', JSON.stringify({
    id: 'personal', mode: 'chaosCards', catalogSeason: 3, tiers: TIERS, rankings: { B: [listCard.id] },
    title: 'Prior list', creator: '', season: 'S3', date: '2026-11-22', savedAt: '2026-11-22T12:00:00.000Z',
  }));
  storage.setItem(TIER_LIST_DRAFT_KEY, JSON.stringify({ chaosCards: { rankings: { F: [draftCard.id] } } }));
  save(storage, 'common', modifier, 'A');
  const original = readPreviousChaosRanks(storage);

  const secondary = createRankingProfile({ name: 'Second profile' }, storage);
  const empty = readPreviousChaosRanks(storage);
  assert.equal(empty.modifierRank(4, 'common', modifier.id), null);
  assert.equal(empty.cardRank(4, listCard.cardSlug), null);
  assert.equal(empty.cardRank(4, draftCard.cardSlug), null);

  save(storage, 'common', modifier, 'C');
  save(storage, 'cards', listCard, 'S');
  const second = readPreviousChaosRanks(storage);
  assert.equal(second.modifierRank(4, 'common', modifier.id).tier, 'C');
  assert.equal(second.cardRank(4, listCard.cardSlug).tier, 'S');
  assert.equal(second.cardRank(4, draftCard.cardSlug), null);

  assert.equal(original.modifierRank(4, 'common', modifier.id).tier, 'A');
  assert.equal(original.cardRank(4, listCard.cardSlug).source, 'saved');
  assert.equal(original.cardRank(4, draftCard.cardSlug).source, 'draft');
  selectRankingProfile(DEFAULT_RANKING_PROFILE_ID, storage);
  assert.equal(readPreviousChaosRanks(storage).cardRank(4, listCard.cardSlug).tier, 'B');
  selectRankingProfile(secondary.id, storage);
  assert.equal(readPreviousChaosRanks(storage).cardRank(4, listCard.cardSlug).tier, 'S');
});

test('rank views refresh for profile changes, official saves, and cleared storage', () => {
  for (const key of [null, RANKING_PROFILE_KEY, RANKING_PROFILES_KEY, OFFICIAL_RANKINGS_PREFIX + 'revision']) {
    assert.equal(isOfficialRankingStorageKey(key), true);
    assert.equal(isChaosRankStorageKey(key), true);
  }
  assert.equal(isOfficialRankingStorageKey(TIER_LIST_DRAFT_KEY), false);
  assert.equal(isChaosRankStorageKey(TIER_LIST_DRAFT_KEY), true);
  assert.equal(isChaosRankStorageKey(TIER_LIST_SNAPSHOT_PREFIX + 'saved'), true);
  assert.equal(isChaosRankStorageKey('unrelated-storage'), false);
});
