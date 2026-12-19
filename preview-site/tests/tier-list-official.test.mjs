import assert from 'node:assert/strict';
import { test } from 'node:test';
import { TIER_LIST_DRAFT_KEY, TIERS } from '../tier-list-model.js';
import { readPreviousChaosRanks } from '../chaos-timeline-ranks.js';
import {
  DEFAULT_OFFICIAL_SEASON, OFFICIAL_RANKINGS_PREFIX, RANKING_PROFILE_KEY, formatOfficialSeason,
  officialRank, previousOfficialRank, readOfficialRankings, readOfficialRevisions, readRankingProfile,
  saveOfficialRanking, saveRankingProfile,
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

const princess = { id: 'princess-3', category: 'common', name: 'Princess', detail: 'Example modifier', description: 'Example effect' };
const pekka = { id: 'pekka-3', category: 'common', cardSlug: 'pekka', name: 'P.E.K.K.A', detail: '2 Fast 2 Ferocious', description: '+200% movement speed' };
const rare = { id: 'pekka-2', category: 'rare', name: 'P.E.K.K.A', detail: 'Miniature P.E.K.K.As', description: '3 Mini P.E.K.K.As' };
const items = [princess, pekka, rare];
const customTiers = [
  { id: 'tier-best', label: 'First picks', color: '#faec7d', descriptions: { common: 'Top choices' } },
  { id: 'tier-middle', label: 'Matchups', color: '#58d79a' },
  { id: 'tier-last', label: 'Avoid', color: '#8c8691' },
];

function save(storage, overrides = {}) {
  return saveOfficialRanking({ season: 3, rarity: 'common', rankings: { A: [pekka.id] }, tiers: TIERS, items, date: '2026-11-22', ...overrides }, storage);
}

test('official snapshots retain the selected rarity, custom row order, and historical modifier text', () => {
  const storage = memoryStorage();
  const legacy = 'clash-meta-lab:tier-list-snapshot:v1:personal-list';
  storage.setItem(legacy, '{"title":"Personal"}');
  saveRankingProfile({ name: 'Builder' }, storage);
  const snapshot = save(storage, {
    tiers: customTiers,
    rankings: { 'tier-best': [princess.id, rare.id, pekka.id], 'tier-middle': [pekka.id], 'tier-last': ['absent'] },
  });

  assert.equal(snapshot.officialSeason, DEFAULT_OFFICIAL_SEASON);
  assert.equal(snapshot.season, 'Season 3 · November 2026');
  assert.equal(formatOfficialSeason(4), 'Season 4 · December 2026');
  assert.equal(snapshot.creator, 'Builder');
  assert.deepEqual(snapshot.rankings, { 'tier-best': [princess.id, pekka.id], 'tier-middle': [], 'tier-last': [] });
  assert.deepEqual(Object.keys(snapshot.modifiers), [princess.id, pekka.id]);
  assert.equal(snapshot.tiers[0].descriptions.common, 'Top choices');
  assert.deepEqual(officialRank(snapshot, pekka.id), {
    tier: 'First picks', tierId: 'tier-best', position: 1, total: 3,
    modifier: { cardSlug: pekka.cardSlug, cardName: pekka.name, name: pekka.detail, description: pekka.description },
  });
  assert.equal(officialRank(snapshot, princess.id).position, 1);
  assert.equal(officialRank(snapshot, rare.id), null);
  assert.equal(storage.getItem(legacy), '{"title":"Personal"}');
  assert.deepEqual(readOfficialRankings(storage), [snapshot]);
});

test('invalid season, date, rarity and empty placements leave storage untouched', () => {
  const storage = memoryStorage();
  for (const season of [0, -1, 1.5, NaN, '3']) assert.throws(() => save(storage, { season }), /season/i);
  for (const date of ['', '2026-02-30', '2026-11-31', '2026-1-01']) assert.throws(() => save(storage, { date }), /date/i);
  assert.throws(() => save(storage, { rarity: 'all' }), /rarity/i);
  assert.throws(() => save(storage, { rankings: { A: [rare.id, 'unknown'] } }), /at least one common/i);
  assert.equal(storage.length, 0);
});

test('concurrent-style revisions remain separate, with latest save time and ID breaking ties', () => {
  const storage = memoryStorage();
  const original = save(storage, { date: '2026-12-03' });
  const tiedTime = new Date(Date.parse(original.savedAt) + 60_000).toISOString();
  const replacements = [
    { ...original, id: 'z', creator: 'Tie winner', date: '2026-01-02', savedAt: tiedTime },
    { ...original, id: 'a', creator: 'Tie loser', date: '2026-12-04', savedAt: tiedTime },
  ];
  for (const snapshot of replacements) storage.setItem(OFFICIAL_RANKINGS_PREFIX + snapshot.id, JSON.stringify(snapshot));
  const rareSnapshot = save(storage, { rarity: 'rare', rankings: { B: [rare.id] } });

  assert.deepEqual(readOfficialRankings(storage).map(row => row.id), ['z', rareSnapshot.id]);
  const revisions = readOfficialRevisions(storage);
  assert.deepEqual(revisions.slice(0, 2).map(row => row.id), ['z', 'a']);
  assert.deepEqual(revisions.find(row => row.id === original.id), original);
  assert.equal(revisions.length, 4);
});

test('previous rank ignores newer, other-rarity and unranked seasons and accepts old metadata', () => {
  const storage = memoryStorage();
  const earlier = save(storage, { season: 1, rankings: { B: [pekka.id] } });
  const oldShape = { ...earlier };
  delete oldShape.modifiers;
  storage.setItem(OFFICIAL_RANKINGS_PREFIX + oldShape.id, JSON.stringify(oldShape));
  save(storage, { season: 2, rankings: { S: [princess.id] } });
  save(storage, { season: 2, rarity: 'rare', rankings: { S: [rare.id] } });
  save(storage, { season: 4 });

  const active = readOfficialRankings(storage);
  const previous = previousOfficialRank(active, 3, 'common', pekka.id);
  assert.equal(previous.snapshot.id, earlier.id);
  assert.equal(previous.tier, 'B');
  assert.equal(previous.position, 3);
  assert.equal(previous.total, 6);
  assert.equal(previous.modifier, undefined);
  assert.equal(previousOfficialRank(active, 2, 'rare', rare.id), null);
});

test('December official rankings keep their effects and can compare against unchanged legacy November records', () => {
  const storage = memoryStorage();
  const november = save(storage);
  const legacy = { ...november };
  delete legacy.catalogSeason;
  const key = OFFICIAL_RANKINGS_PREFIX + legacy.id;
  const raw = JSON.stringify(legacy);
  storage.setItem(key, raw);

  const updated = { ...pekka, description: 'Updated December effect' };
  const december = save(storage, { season: 4, catalogSeason: 4, items: [updated], date: '2026-12-10' });
  const active = readOfficialRankings(storage);
  assert.deepEqual(active.map(row => [row.officialSeason, row.catalogSeason]), [[4, 4], [3, 3]]);
  assert.equal(officialRank(december, pekka.id).modifier.description, updated.description);
  assert.equal(previousOfficialRank(active, 4, 'common', pekka.id).modifier.description, pekka.description);
  assert.equal(storage.getItem(key), raw);
});

test('Legendary official rankings require a Season 4 or later slot and modifier catalog', () => {
  const storage = memoryStorage();
  const legendary = { ...pekka, id: 'pekka-legendary', category: 'legendary', detail: 'Example combination' };
  const overrides = { rarity: 'legendary', items: [legendary], rankings: { A: [legendary.id] } };
  assert.throws(() => save(storage, overrides), /rarity/i);
  assert.throws(() => save(storage, { ...overrides, season: 4 }), /rarity/i);
  const snapshot = save(storage, { ...overrides, season: 4, catalogSeason: 4 });
  assert.equal(officialRank(snapshot, legendary.id).tier, 'A');
  assert.deepEqual(readOfficialRankings(storage), [snapshot]);
});

test('ranking profiles use browser storage and failed writes report an error', () => {
  const storage = memoryStorage();
  assert.deepEqual(readRankingProfile(storage), { name: 'Not Enough Elixir', avatar: '' });
  const profile = saveRankingProfile({ name: '  New name  ', avatar: 'data:image/jpeg;base64,/9j/2Q==' }, storage);
  assert.equal(profile.name, 'New name');
  assert.deepEqual(readRankingProfile(storage), profile);
  assert.ok(storage.getItem(RANKING_PROFILE_KEY));
  assert.throws(() => saveRankingProfile({ name: ' ' }, storage), /profile name/i);
  assert.throws(() => saveRankingProfile({ name: 'New name', avatar: 'https://example.com/image.jpg' }, storage), /profile image/i);

  const blocked = memoryStorage();
  blocked.setItem = () => { throw new Error('Quota exceeded'); };
  assert.throws(() => saveRankingProfile(profile, blocked), /could not be saved/i);
  assert.throws(() => save(blocked), /could not be saved/i);
  assert.deepEqual(readOfficialRevisions(blocked), []);

  storage.setItem(OFFICIAL_RANKINGS_PREFIX + 'damaged', 'invalid JSON');
  assert.throws(() => readOfficialRevisions(storage), /could not be read/i);
});

test('timeline ranks use the exact prior season and follow a named effect across rarity slots', () => {
  const storage = memoryStorage();
  const egg = { id: 'baby-dragon-1', category: 'epic', name: 'Baby Dragon', detail: "Baby's Got a Baby!", description: 'Egg spawns Evo Dragon' };
  const flameballs = { id: 'baby-dragon-2', category: 'rare', name: 'Baby Dragon', detail: 'Gargantuan Flameballs', description: 'Fireball attacks' };
  const balloon = { id: 'balloon-3', category: 'common', name: 'Balloon', detail: 'Airydynamics', description: 'Moves 20% faster' };
  save(storage, { rarity: 'epic', items: [egg], rankings: { S: [egg.id] }, name: 'Builder' });
  save(storage, { rarity: 'rare', items: [flameballs], rankings: { C: [flameballs.id] } });
  save(storage, { items: [balloon], rankings: { B: [balloon.id] } });
  save(storage, { season: 2 });
  const { modifierRank } = readPreviousChaosRanks(storage);

  assert.deepEqual(modifierRank(4, 'baby-dragon-2'), {
    season: 3, catalogSeason: 3, tier: 'S', position: 1, total: 6, rarity: 'epic', source: 'official', creator: 'Builder',
  });
  assert.equal(modifierRank(4, 'baby-dragon-1').rarity, 'rare');
  assert.equal(modifierRank(4, 'baby-dragon-1').tier, 'C');
  assert.equal(modifierRank(4, 'balloon-3').tier, 'B');
  assert.equal(modifierRank(4, pekka.id), null);
  assert.equal(modifierRank(3, balloon.id), null);
});

test('timeline official ranks interpret archived items using their saved catalog and prefer the prior catalog', () => {
  const storage = memoryStorage();
  const updatedEgg = { id: 'baby-dragon-2', category: 'rare', name: 'Baby Dragon', detail: "Baby's Got a Baby!", description: 'Egg HP increases to 3,000' };
  save(storage, { catalogSeason: 4, rarity: 'rare', items: [updatedEgg], rankings: { B: [updatedEgg.id] } });
  const alternate = readPreviousChaosRanks(storage).modifierRank(4, updatedEgg.id);
  assert.deepEqual(alternate, {
    season: 3, catalogSeason: 4, tier: 'B', position: 3, total: 6, rarity: 'rare', source: 'official', creator: 'Not Enough Elixir',
  });
  assert.equal(readPreviousChaosRanks(storage).modifierRank(4, 'baby-dragon-1'), null);

  const earlierEgg = { ...updatedEgg, id: 'baby-dragon-1', category: 'epic', description: 'Egg spawns Evo Dragon' };
  save(storage, { rarity: 'epic', items: [earlierEgg], rankings: { A: [earlierEgg.id] } });
  const preferred = readPreviousChaosRanks(storage).modifierRank(4, updatedEgg.id);
  assert.equal(preferred.catalogSeason, 3);
  assert.equal(preferred.rarity, 'epic');
  assert.equal(preferred.tier, 'A');
});

function saveCardsSnapshot(storage, id, creator, savedAt, rankings, extra = {}) {
  storage.setItem('clash-meta-lab:tier-list-snapshot:v1:' + id, JSON.stringify({
    id, title: id, mode: 'chaosCards', creator, season: '', date: '2026-11-10',
    savedAt, tiers: customTiers, rankings, ...extra,
  }));
}

test('timeline Cards ranks prefer the latest profile save and use the same-season draft for an unplaced card', () => {
  const storage = memoryStorage();
  saveRankingProfile({ name: 'Builder' }, storage);
  const balloon = 'chaos-card:balloon';
  const knight = 'chaos-card:knight';
  saveCardsSnapshot(storage, 'early-personal', 'Builder', '2026-11-20T12:00:00Z', { 'tier-best': [balloon], 'tier-last': [knight] });
  saveCardsSnapshot(storage, 'latest-personal', 'builder', '2026-11-21T12:00:00Z', { 'tier-middle': [balloon] });
  saveCardsSnapshot(storage, 'someone-else', 'Visitor', '2026-11-22T12:00:00Z', { 'tier-last': [balloon] });
  saveCardsSnapshot(storage, 'next-season', 'Builder', '2026-12-04T12:00:00Z', { 'tier-best': [balloon] }, { catalogSeason: 4 });
  storage.setItem(TIER_LIST_DRAFT_KEY, JSON.stringify({
    chaosCards: { rankings: { F: [knight] } },
    chaosSeasons: { 3: { chaosCards: { tiers: customTiers, rankings: { 'tier-best': [knight] } } } },
  }));
  const { cardRank } = readPreviousChaosRanks(storage);

  assert.deepEqual(cardRank(4, 'balloon'), {
    season: 3, tier: 'Matchups', position: 2, total: 3, source: 'saved', creator: 'builder',
  });
  assert.deepEqual(cardRank(4, 'knight'), { season: 3, tier: 'First picks', position: 1, total: 3, source: 'draft' });
  assert.equal(cardRank(3, 'balloon'), null);
});

test('timeline Cards ranks recognize blank personal saves and legacy Season 3 drafts', () => {
  const storage = memoryStorage();
  saveCardsSnapshot(storage, 'personal', '', '2026-11-22T12:00:00Z', { 'tier-best': ['chaos-card:balloon'] });
  storage.setItem(TIER_LIST_DRAFT_KEY, JSON.stringify({
    chaosCards: { tiers: [null, { id: 'invalid', label: 'Ignored' }], rankings: { B: ['chaos-card:knight'] } },
  }));
  const { cardRank } = readPreviousChaosRanks(storage);

  assert.deepEqual(cardRank(4, 'balloon'), { season: 3, tier: 'First picks', position: 1, total: 3, source: 'saved' });
  assert.deepEqual(cardRank(4, 'knight'), { season: 3, tier: 'B', position: 3, total: 6, source: 'draft' });
});
