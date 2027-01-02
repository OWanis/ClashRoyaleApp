import assert from 'node:assert/strict';
import { test } from 'node:test';
import {
  CLASSIC_FORM_CATEGORIES, chaosCardRankId, classicFormGroup, classicFormGroupForCategories, classicFormGroupIncludes,
  matchingPreviousTier, TIER_LIST_DRAFT_KEY, TIERS,
} from '../tier-list-model.js';
import { readPreviousChaosCardRank, readPreviousChaosRanks } from '../tier-list-card-rank.js';
import {
  DEFAULT_OFFICIAL_SEASON, DEFAULT_RANKING_PROFILE_ID, OFFICIAL_CARDS_GROUP, OFFICIAL_RANKINGS_PREFIX, RANKING_PROFILE_KEY, RANKING_PROFILES_KEY,
  createRankingProfile, deleteOfficialRanking, formatOfficialSeason,
  officialGroupsForSeason, officialRaritiesForSeason, officialRank, previousOfficialRank, readOfficialRankings, readOfficialRevisions, readRankingProfile,
  readRankingProfiles, saveOfficialRanking, saveRankingProfile, selectRankingProfile, updateOfficialRanking,
} from '../tier-list-official-model.js';

function memoryStorage() {
  const entries = new Map();
  return {
    get length() { return entries.size; },
    key(index) { return [...entries.keys()][index] ?? null; },
    getItem(key) { return entries.get(key) ?? null; },
    setItem(key, value) { entries.set(key, value); },
    removeItem(key) { entries.delete(key); },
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

test('previous rank uses the immediately preceding season and the same rarity', () => {
  const storage = memoryStorage();
  const earlier = save(storage, { season: 1, rankings: { B: [pekka.id] } });
  const oldShape = { ...earlier };
  delete oldShape.modifiers;
  storage.setItem(OFFICIAL_RANKINGS_PREFIX + oldShape.id, JSON.stringify(oldShape));
  save(storage, { season: 2, rankings: { S: [princess.id] } });
  save(storage, { season: 2, rarity: 'rare', rankings: { S: [rare.id] } });
  save(storage, { season: 4 });

  const active = readOfficialRankings(storage);
  const previous = previousOfficialRank(active, 2, 'common', pekka.id);
  assert.equal(previous.snapshot.id, earlier.id);
  assert.equal(previous.tier, 'B');
  assert.equal(previous.position, 3);
  assert.equal(previous.total, 6);
  assert.equal(previous.modifier, undefined);
  assert.equal(previousOfficialRank(active, 3, 'common', pekka.id), null);
  assert.equal(previousOfficialRank(active, 3, 'rare', rare.id).tier, 'S');
  assert.equal(previousOfficialRank(active, 2, 'rare', rare.id), null);
});

test('previous rank follows a stable tier ID or a unique historical tier label', () => {
  const rank = { tierId: 'tier-best', tier: 'First picks', position: 1 };
  assert.equal(matchingPreviousTier([{ id: 'tier-best', label: 'Renamed' }], rank), 'tier-best');
  assert.equal(matchingPreviousTier([{ id: 'S', label: 'First picks' }], rank), 'S');
  assert.equal(matchingPreviousTier([{ id: 'S', label: 'First picks' }, { id: 'A', label: 'First picks' }], rank), null);
  assert.equal(matchingPreviousTier(TIERS, rank), null);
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

test('Cards official rankings have independent slots in both seasons', () => {
  const storage = memoryStorage();
  const common = save(storage);
  const cardSlug = 'balloon';
  const balloon = { id: chaosCardRankId(cardSlug), cardSlug, name: 'Balloon', category: 'cards' };
  const november = save(storage, {
    rarity: 'cards', items: [balloon, pekka], tiers: customTiers,
    rankings: { 'tier-best': [balloon.id, pekka.id], 'tier-middle': [balloon.id] },
  });
  const december = save(storage, {
    season: 4, catalogSeason: 4, rarity: 'cards', items: [balloon], rankings: { A: [balloon.id] },
  });

  for (const season of [3, 4]) {
    const modifiers = officialRaritiesForSeason(season);
    assert.deepEqual(officialGroupsForSeason(season), [...modifiers, OFFICIAL_CARDS_GROUP]);
    assert.ok(!modifiers.some(group => group.id === 'cards'));
  }
  assert.deepEqual(readOfficialRankings(storage), [december, common, november]);
  assert.equal(november.title, 'Season 3 · November 2026 · Cards');
  assert.deepEqual(november.rankings, { 'tier-best': [balloon.id], 'tier-middle': [], 'tier-last': [] });
  assert.deepEqual(november.modifiers, {});
  assert.deepEqual(previousOfficialRank(readOfficialRankings(storage), 4, 'cards', balloon.id), {
    tier: 'First picks', tierId: 'tier-best', position: 1, total: 3, snapshot: november,
  });
});

test('Cards official snapshots accept only valid base card placements', () => {
  const storage = memoryStorage();
  const cardSlug = 'balloon';
  const base = { id: chaosCardRankId(cardSlug), cardSlug, category: 'cards' };
  for (const item of [
    { ...base, category: 'evolution' },
    { ...base, id: 'balloon' },
    { ...base, id: chaosCardRankId('knight') },
    { ...base, cardSlug: undefined, id: chaosCardRankId(undefined) },
  ]) {
    assert.throws(() => save(storage, { rarity: 'cards', items: [item], rankings: { A: [item.id] } }), /at least one card/i);
  }
  assert.equal(storage.length, 0);

  const snapshot = save(storage, { rarity: 'cards', items: [base], rankings: { A: [base.id] } });
  storage.setItem(OFFICIAL_RANKINGS_PREFIX + snapshot.id, JSON.stringify({ ...snapshot, rankings: { A: [pekka.id] } }));
  assert.throws(() => readOfficialRevisions(storage), /could not be read/i);
});

const classicForms = [{ id: 'pekka-base', name: 'P.E.K.K.A', category: 'base' }, { id: 'pekka-evolution', name: 'P.E.K.K.A', category: 'evolution' }];

function saveClassic(storage, overrides = {}) {
  return saveOfficialRanking({
    mode: 'classic', rankings: { A: classicForms.map(({ id }) => id) }, tiers: TIERS, items: classicForms,
    date: '2026-12-10', ...overrides,
  }, storage);
}

test('Classic official rankings store separate form placements, custom tiers and the availability cutoff', () => {
  const storage = memoryStorage();
  const [base, evolution] = classicForms;
  const snapshot = saveClassic(storage, {
    title: '  Evo tier list  ', season: 89, availability: { cutoff: '2026-12-06', season: ' Season 89 ' },
    tiers: customTiers, rankings: { 'tier-best': [evolution.id, 'unknown'], 'tier-middle': [base.id, evolution.id] },
  });

  assert.equal(snapshot.mode, 'classic');
  assert.equal(snapshot.officialSeason, 89);
  assert.equal(snapshot.season, 'Season 89');
  assert.equal(snapshot.title, 'Evo tier list');
  assert.equal(snapshot.creator, 'Not Enough Elixir');
  assert.deepEqual(snapshot.availability, { cutoff: '2026-12-06', season: 'Season 89' });
  assert.deepEqual(snapshot.rankings, { 'tier-best': [evolution.id], 'tier-middle': [base.id], 'tier-last': [] });
  assert.deepEqual(officialRank(snapshot, base.id), { tier: 'Matchups', tierId: 'tier-middle', position: 2, total: 3 });
  assert.ok(['catalogSeason', 'rarity', 'modifiers'].every(field => !Object.hasOwn(snapshot, field)));
  assert.deepEqual(readOfficialRankings(storage), [snapshot]);
});

test('Classic active slots are independent from C.H.A.O.S. and retain season and no-season revisions', () => {
  const storage = memoryStorage();
  const chaos = save(storage);
  const classic = saveClassic(storage, { season: 3 });
  const noSeason = saveClassic(storage, { availability: { cutoff: '2026-12-04' } });
  assert.equal(noSeason.officialSeason, null);
  assert.equal(noSeason.season, 'No season');
  assert.deepEqual(noSeason.availability, { cutoff: '2026-12-04' });

  const revisions = [classic, noSeason].map(snapshot => ({
    ...snapshot,
    id: snapshot.id + '-revision',
    savedAt: new Date(Date.parse(snapshot.savedAt) + 60_000).toISOString(),
    title: snapshot.title + ' revised',
  }));
  for (const revision of revisions) storage.setItem(OFFICIAL_RANKINGS_PREFIX + revision.id, JSON.stringify(revision));

  assert.deepEqual(readOfficialRankings(storage), [chaos, ...revisions]);
  assert.equal(readOfficialRevisions(storage).length, 5);
  assert.deepEqual(previousOfficialRank(readOfficialRankings(storage), 4, 'common', pekka.id).snapshot, chaos);
  assert.equal(previousOfficialRank(readOfficialRankings(storage), 4, undefined, classicForms[0].id), null);
});

test('Classic form slots keep eligible placements and independent revisions for the same season and profile', () => {
  const storage = memoryStorage();
  const [base, evolution] = classicForms;
  const hero = { id: 'knight-hero', category: 'hero' };
  const champion = { id: 'archer-queen-base', category: 'champion' };
  const championEvolution = { id: 'archer-queen-evolution', category: 'evolution', isChampionEvolution: true };
  const tower = { id: 'royal-chef-base', category: 'tower_troop' };
  const allForms = [base, evolution, hero, champion, championEvolution, tower];
  const options = {
    season: 90, items: allForms, rankings: { A: allForms.map(({ id }) => id) },
    availability: { cutoff: '2027-01-03', season: 'Season 90' },
  };
  const expected = [
    ['all', allForms],
    ['base', [base]],
    ['evolution', [evolution, championEvolution]],
    ['hero-champion', [hero, champion, championEvolution]],
    ['tower_troop', [tower]],
  ];
  const snapshots = expected.map(([classicGroup, forms]) => {
    const snapshot = saveClassic(storage, { ...options, classicGroup });
    assert.equal(snapshot.classicGroup, classicGroup);
    assert.deepEqual(snapshot.rankings.A, forms.map(({ id }) => id));
    assert.deepEqual(snapshot.availability, options.availability);
    return snapshot;
  });

  const firstEvolution = snapshots[2];
  const revision = {
    ...firstEvolution, id: 'evolution-revision', rankings: { ...firstEvolution.rankings, A: [], S: [evolution.id] },
    savedAt: new Date(Date.parse(firstEvolution.savedAt) + 60_000).toISOString(),
  };
  storage.setItem(OFFICIAL_RANKINGS_PREFIX + revision.id, JSON.stringify(revision));
  assert.deepEqual(readOfficialRankings(storage), [snapshots[0], snapshots[1], revision, snapshots[3], snapshots[4]]);
  assert.ok(readOfficialRevisions(storage).some(snapshot => snapshot.id === firstEvolution.id));

  const guest = createRankingProfile({ name: 'Guest' }, storage);
  const guestEvolution = saveClassic(storage, { ...options, profileId: guest.id, classicGroup: 'evolution' });
  assert.deepEqual(readOfficialRankings(storage), [guestEvolution]);
  assert.equal(readOfficialRankings(storage, DEFAULT_RANKING_PROFILE_ID)[2].id, revision.id);
});

test('Classic form selections use a canonical group regardless of order or repeated categories', () => {
  const categories = CLASSIC_FORM_CATEGORIES.map(({ id }) => id);
  assert.deepEqual(categories, ['base', 'evolution', 'hero', 'champion', 'tower_troop']);
  assert.equal(classicFormGroupForCategories([...categories].reverse()), 'all');
  assert.equal(classicFormGroupForCategories(['champion', 'hero']), 'hero-champion');
  assert.equal(classicFormGroupForCategories(['champion', 'base', 'base']), 'custom:base,champion');
  assert.equal(classicFormGroupForCategories(['hero']), 'custom:hero');
  assert.equal(classicFormGroupForCategories([]), null);
  assert.equal(classicFormGroupForCategories(['base', 'unknown']), null);

  const group = classicFormGroup('custom:base,champion');
  assert.equal(group.label, 'Cards + Champions');
  assert.deepEqual(group.categories, ['base', 'champion']);
  assert.equal(classicFormGroupIncludes(group.id, { category: 'champion' }), true);
  assert.equal(classicFormGroupIncludes(group.id, { category: 'hero' }), false);
  for (const id of ['custom:champion,base', 'custom:base,champion,champion', 'custom:base', 'custom:base,unknown']) {
    assert.equal(classicFormGroup(id), null);
  }
});

test('Classic custom mix rankings keep their placements and replace only the exact same group', () => {
  const storage = memoryStorage();
  const [base, evolution] = classicForms;
  const hero = { id: 'knight-hero', category: 'hero' };
  const champion = { id: 'archer-queen-base', category: 'champion' };
  const championEvolution = { id: 'archer-queen-evolution', category: 'evolution', isChampionEvolution: true };
  const allForms = [base, evolution, hero, champion, championEvolution];
  const options = {
    season: 90, items: allForms, rankings: { A: allForms.map(({ id }) => id) },
    availability: { cutoff: '2027-01-03', season: 'Season 90' },
  };
  const builtIn = saveClassic(storage, { ...options, classicGroup: 'hero-champion' });
  const first = saveClassic(storage, { ...options, classicGroup: classicFormGroupForCategories(['base', 'champion']) });
  const second = saveClassic(storage, { ...options, classicGroup: classicFormGroupForCategories(['hero', 'evolution']) });
  assert.equal(first.title, 'Cards + Champions official ranking');
  assert.deepEqual(first.rankings.A, [base.id, champion.id, championEvolution.id]);
  assert.deepEqual(second.rankings.A, [evolution.id, hero.id, championEvolution.id]);
  assert.deepEqual(readOfficialRankings(storage), [builtIn, first, second]);

  const updated = saveClassic(storage, {
    ...options, classicGroup: classicFormGroupForCategories(['champion', 'base']),
    title: 'Cards and Champions revised', rankings: { S: [champion.id] },
  });
  const revision = { ...updated, savedAt: new Date(Date.parse(first.savedAt) + 60_000).toISOString() };
  storage.setItem(OFFICIAL_RANKINGS_PREFIX + revision.id, JSON.stringify(revision));
  assert.equal(revision.classicGroup, first.classicGroup);
  assert.deepEqual(readOfficialRankings(storage), [builtIn, revision, second]);
  assert.ok(readOfficialRevisions(storage).some(({ id }) => id === first.id));
});

test('pre-slot Classic snapshots are available in All forms without changing the stored revision', () => {
  const storage = memoryStorage();
  const snapshot = saveClassic(storage, { season: 90 });
  const key = OFFICIAL_RANKINGS_PREFIX + snapshot.id;
  const legacy = { ...snapshot };
  delete legacy.classicGroup;
  const oldRaw = JSON.stringify(legacy);
  storage.setItem(key, oldRaw);

  const evolution = saveClassic(storage, { season: 90, classicGroup: 'evolution' });
  assert.deepEqual(readOfficialRankings(storage), [snapshot, evolution]);
  assert.equal(storage.getItem(key), oldRaw);
});

test('invalid Classic season, cutoff, date and empty rankings leave storage untouched', () => {
  const storage = memoryStorage();
  for (const season of [0, -1, 1.5, '89']) assert.throws(() => saveClassic(storage, { season }), /season/i);
  assert.throws(() => saveClassic(storage, { availability: { cutoff: '2026-02-30', season: 'Season 89' } }), /cutoff/i);
  assert.throws(() => saveClassic(storage, { date: '' }), /date/i);
  assert.throws(() => saveClassic(storage, { rankings: { A: ['unknown'] } }), /at least one Classic card or form/i);
  assert.throws(() => saveClassic(storage, { classicGroup: 'champion' }), /ranking slot/i);
  assert.throws(() => saveClassic(storage, { classicGroup: 'custom:champion,base' }), /ranking slot/i);
  assert.throws(() => saveClassic(storage, { classicGroup: 'tower_troop' }), /at least one Classic card or form/i);
  assert.equal(storage.length, 0);
});

test('ranking profiles use browser storage and failed writes report an error', () => {
  const storage = memoryStorage();
  assert.deepEqual(readRankingProfile(storage), { name: 'Not Enough Elixir', avatar: '' });
  const profile = saveRankingProfile({ name: '  New name  ', avatar: 'data:image/jpeg;base64,/9j/2Q==' }, storage);
  assert.equal(profile.name, 'New name');
  assert.deepEqual(readRankingProfile(storage), profile);
  assert.ok(storage.getItem(RANKING_PROFILES_KEY));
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

test('the legacy profile and pre-profile official snapshots keep their original archive', () => {
  const storage = memoryStorage();
  const legacyProfile = { name: 'Omar', avatar: 'data:image/jpeg;base64,/9j/2Q==' };
  const legacy = JSON.stringify(legacyProfile);
  storage.setItem(RANKING_PROFILE_KEY, legacy);
  assert.deepEqual(readRankingProfiles(storage), {
    activeId: DEFAULT_RANKING_PROFILE_ID, profiles: [{ id: DEFAULT_RANKING_PROFILE_ID, ...legacyProfile }],
  });

  // Replicate the on-disk shape from before the profile ID was stored on every ranking.
  const original = save(storage);
  const { profileId, ...oldShape } = original;
  assert.equal(profileId, DEFAULT_RANKING_PROFILE_ID);
  const rankingKey = OFFICIAL_RANKINGS_PREFIX + original.id;
  const oldRaw = JSON.stringify(oldShape);
  storage.setItem(rankingKey, oldRaw);
  assert.equal(storage.getItem(RANKING_PROFILES_KEY), null);
  assert.deepEqual(readOfficialRankings(storage), [original]);

  const other = createRankingProfile({ name: 'My guest' }, storage);
  assert.notEqual(other.id, DEFAULT_RANKING_PROFILE_ID);
  assert.equal(readRankingProfiles(storage).activeId, other.id);
  assert.deepEqual(readOfficialRankings(storage), []);
  assert.deepEqual(readOfficialRevisions(storage, DEFAULT_RANKING_PROFILE_ID), [original]);
  assert.deepEqual(selectRankingProfile(DEFAULT_RANKING_PROFILE_ID, storage), { id: DEFAULT_RANKING_PROFILE_ID, ...legacyProfile });
  saveRankingProfile({ id: DEFAULT_RANKING_PROFILE_ID, name: 'Omar renamed', avatar: legacyProfile.avatar }, storage);
  assert.equal(readRankingProfile(storage).name, 'Omar renamed');
  assert.deepEqual(readOfficialRankings(storage), [original]);
  assert.equal(readOfficialRankings(storage)[0].creator, 'Omar');
  assert.equal(storage.getItem(RANKING_PROFILE_KEY), legacy);
  assert.equal(storage.getItem(rankingKey), oldRaw);
});

test('profiles keep separate Classic and modifier slot histories for the same season', () => {
  const storage = memoryStorage();
  const homeChaos = save(storage);
  const homeClassic = saveClassic(storage, { season: 3, title: 'Home list' });
  const guest = createRankingProfile({ name: '  Guest  ' }, storage);
  assert.equal(guest.name, 'Guest');
  assert.deepEqual(readRankingProfile(storage), { name: 'Guest', avatar: '' });
  assert.throws(() => createRankingProfile({ name: ' guest ' }, storage), /already uses/i);
  assert.throws(() => saveRankingProfile({ name: 'not enough elixir' }, storage), /already uses/i);

  const guestChaos = save(storage, { profileId: guest.id, rankings: { F: [pekka.id] } });
  const guestClassic = saveClassic(storage, { season: 3, profileId: guest.id, title: 'Guest list' });
  assert.equal(guestChaos.profileId, guest.id);
  assert.equal(guestClassic.creator, 'Guest');
  const guestRevision = {
    ...guestClassic, id: 'guest-revision', title: 'Guest revision', savedAt: new Date(Date.parse(guestClassic.savedAt) + 60_000).toISOString(),
  };
  storage.setItem(OFFICIAL_RANKINGS_PREFIX + guestRevision.id, JSON.stringify(guestRevision));
  assert.deepEqual(readOfficialRankings(storage), [guestChaos, guestRevision]);
  assert.deepEqual(readOfficialRevisions(storage).map(record => record.id).sort(), [guestChaos.id, guestClassic.id, guestRevision.id].sort());
  assert.equal(previousOfficialRank(readOfficialRankings(storage), 4, 'common', pekka.id).tier, 'F');

  selectRankingProfile(DEFAULT_RANKING_PROFILE_ID, storage);
  assert.deepEqual(readOfficialRankings(storage), [homeChaos, homeClassic]);
  assert.equal(previousOfficialRank(readOfficialRankings(storage), 4, 'common', pekka.id).tier, 'A');
  assert.deepEqual(readOfficialRankings(storage, guest.id), [guestChaos, guestRevision]);
  assert.equal(readRankingProfiles(storage).activeId, DEFAULT_RANKING_PROFILE_ID);

  const before = storage.length;
  assert.throws(() => save(storage, { profileId: guest.id }), /active ranking profile changed/i);
  assert.throws(() => saveRankingProfile({ id: guest.id, name: 'Wrong profile' }, storage), /active ranking profile changed/i);
  assert.throws(() => selectRankingProfile('missing', storage), /existing ranking profile/i);
  assert.equal(storage.length, before);
  assert.equal(readRankingProfile(storage).name, 'Not Enough Elixir');
});

test('editing an official ranking preserves its place in revision history and retains its original placements', () => {
  const storage = memoryStorage();
  const earlier = save(storage, { tiers: customTiers, rankings: { 'tier-middle': [pekka.id] } });
  const latest = {
    ...earlier, id: 'later-ranking', rankings: { ...earlier.rankings, 'tier-middle': [], 'tier-last': [pekka.id] },
    savedAt: new Date(Date.parse(earlier.savedAt) + 60_000).toISOString(),
  };
  storage.setItem(OFFICIAL_RANKINGS_PREFIX + latest.id, JSON.stringify(latest));
  const date = '2028-02-29';
  const title = 'Earlier CHAOS picks';
  const edited = updateOfficialRanking({ id: earlier.id, profileId: earlier.profileId, title: ` ${title} `, date }, storage);

  assert.deepEqual(edited, { ...earlier, title, date });
  assert.deepEqual(readOfficialRankings(storage), [latest]);
  assert.deepEqual(readOfficialRevisions(storage), [latest, edited]);
  assert.deepEqual(previousOfficialRank(readOfficialRankings(storage), 4, 'common', pekka.id).snapshot, latest);
  assert.deepEqual(officialRank(edited, pekka.id), officialRank(earlier, pekka.id));
});

test('editing or deleting a legacy Classic ranking keeps legacy fields in storage and normalizes the returned record', () => {
  const storage = memoryStorage();
  const original = saveClassic(storage, { season: 90, availability: { cutoff: '2027-01-03', season: 'Season 90' } });
  const key = OFFICIAL_RANKINGS_PREFIX + original.id;
  const legacy = { ...original, customField: { source: 'old' } };
  delete legacy.profileId;
  delete legacy.classicGroup;
  storage.setItem(key, JSON.stringify(legacy));
  const metadata = { title: 'Classic December ranks', date: '2026-12-11' };
  const target = { id: original.id, profileId: original.profileId };
  const edited = updateOfficialRanking({ ...target, ...metadata }, storage);

  assert.deepEqual(edited, { ...original, ...metadata, customField: legacy.customField });
  assert.deepEqual(JSON.parse(storage.getItem(key)), { ...legacy, ...metadata });
  assert.deepEqual(deleteOfficialRanking(target, storage), edited);
  assert.equal(storage.getItem(key), null);
});

test('deleting the active official ranking restores the previous revision of that slot', () => {
  const storage = memoryStorage();
  const earlier = saveClassic(storage, { season: 90, classicGroup: 'evolution' });
  const base = saveClassic(storage, { season: 90, classicGroup: 'base' });
  const latest = {
    ...earlier, id: 'active-evolution-ranking',
    savedAt: new Date(Date.parse(earlier.savedAt) + 60_000).toISOString(),
  };
  storage.setItem(OFFICIAL_RANKINGS_PREFIX + latest.id, JSON.stringify(latest));

  assert.deepEqual(readOfficialRankings(storage), [base, latest]);
  assert.deepEqual(deleteOfficialRanking({ id: latest.id, profileId: latest.profileId }, storage), latest);
  assert.deepEqual(readOfficialRankings(storage), [base, earlier]);
  assert.deepEqual(deleteOfficialRanking({ id: earlier.id, profileId: earlier.profileId }, storage), earlier);
  assert.deepEqual(readOfficialRevisions(storage), [base]);
});

test('official mutations reject invalid metadata, missing revisions and different profiles', () => {
  const storage = memoryStorage();
  const home = save(storage);
  const { profileId, ...legacy } = home;
  const homeKey = OFFICIAL_RANKINGS_PREFIX + home.id;
  const raw = JSON.stringify(legacy);
  storage.setItem(homeKey, raw);
  const guest = createRankingProfile({ name: 'Guest' }, storage);
  const current = save(storage, { profileId: guest.id });
  const metadata = { title: 'Updated ranking', date: '2026-12-01' };
  const edit = (id, profileId, overrides) => updateOfficialRanking({ id, profileId, ...metadata, ...overrides }, storage);
  const remove = (id, profileId) => deleteOfficialRanking({ id, profileId }, storage);

  assert.throws(() => edit(home.id, profileId), /active ranking profile changed/i);
  assert.throws(() => remove(home.id, profileId), /active ranking profile changed/i);
  assert.throws(() => edit(home.id, guest.id), /unavailable/i);
  assert.throws(() => remove(home.id, guest.id), /unavailable/i);
  assert.throws(() => edit(current.id, guest.id, { title: '   ' }), /title/i);
  assert.throws(() => edit(current.id, guest.id, { date: '2026-02-30' }), /date/i);
  assert.throws(() => edit('missing-id', guest.id), /unavailable/i);
  assert.throws(() => remove('missing-id', guest.id), /unavailable/i);
  assert.throws(() => remove(current.id), /active ranking profile/i);
  const mismatchedKey = OFFICIAL_RANKINGS_PREFIX + 'different-id';
  storage.setItem(mismatchedKey, JSON.stringify(current));
  assert.throws(() => edit('different-id', guest.id), /could not be read/i);
  assert.throws(() => remove('different-id', guest.id), /could not be read/i);
  assert.deepEqual(JSON.parse(storage.getItem(mismatchedKey)), current);
  storage.removeItem(mismatchedKey);
  assert.equal(storage.getItem(homeKey), raw);
  assert.deepEqual(readOfficialRankings(storage), [current]);
});

function saveCardsSnapshot(storage, id, creator, savedAt, rankings, extra = {}) {
  storage.setItem('clash-meta-lab:tier-list-snapshot:v1:' + id, JSON.stringify({
    id, title: id, mode: 'chaosCards', creator, season: '', date: '2026-11-10',
    savedAt, tiers: customTiers, rankings, ...extra,
  }));
}

test('prior-season Cards ranks prefer the latest profile save and use the same-season draft for an unplaced card', () => {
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

  assert.deepEqual(readPreviousChaosCardRank(4, 'balloon', storage), {
    season: 3, tier: 'Matchups', tierId: 'tier-middle', position: 2, total: 3, source: 'saved', creator: 'builder',
  });
  assert.deepEqual(readPreviousChaosCardRank(4, 'knight', storage), { season: 3, tier: 'First picks', tierId: 'tier-best', position: 1, total: 3, source: 'draft' });
  assert.equal(readPreviousChaosCardRank(3, 'balloon', storage), null);
});

test('prior-season Cards ranks recognize blank personal saves and legacy Season 3 drafts', () => {
  const storage = memoryStorage();
  saveCardsSnapshot(storage, 'personal', '', '2026-11-22T12:00:00Z', { 'tier-best': ['chaos-card:balloon'] });
  storage.setItem(TIER_LIST_DRAFT_KEY, JSON.stringify({
    chaosCards: { tiers: [null, { id: 'invalid', label: 'Ignored' }], rankings: { B: ['chaos-card:knight'] } },
  }));

  assert.deepEqual(readPreviousChaosCardRank(4, 'balloon', storage), { season: 3, tier: 'First picks', tierId: 'tier-best', position: 1, total: 3, source: 'saved' });
  assert.deepEqual(readPreviousChaosCardRank(4, 'knight', storage), { season: 3, tier: 'B', tierId: 'B', position: 3, total: 6, source: 'draft' });
});

test('the prior-season Cards badge prefers an official placement over a saved list or draft', () => {
  const storage = memoryStorage();
  const balloon = { id: chaosCardRankId('balloon'), name: 'Balloon', cardSlug: 'balloon', category: 'cards' };
  saveCardsSnapshot(storage, 'personal', '', '2026-11-22T12:00:00Z', { 'tier-best': [balloon.id] });
  storage.setItem(TIER_LIST_DRAFT_KEY, JSON.stringify({ chaosCards: { rankings: { S: [balloon.id] } } }));
  save(storage, { rarity: 'cards', items: [balloon], rankings: { A: [balloon.id] } });

  assert.deepEqual(readPreviousChaosCardRank(4, 'balloon', storage), {
    season: 3, tier: 'A', tierId: 'A', position: 2, total: 6, source: 'official', creator: 'Not Enough Elixir',
  });
  assert.equal(readPreviousChaosCardRank(3, 'balloon', storage), null);
});

test('previous modifier placements use the latest saved list for the same season and rarity after official rankings', () => {
  const storage = memoryStorage();
  saveRankingProfile({ name: 'Builder' }, storage);
  const put = (id, day, rankings, extra) => saveCardsSnapshot(
    storage, id, 'builder', `2026-11-${day}T12:00:00Z`, rankings, { mode: 'chaos', ...extra },
  );
  put('earlier-mixed', 20, { 'tier-last': [pekka.id, princess.id, rare.id] });
  put('newer-mixed', 21, { 'tier-middle': [pekka.id], 'tier-last': [rare.id] });
  put('latest-rare', 22, { 'tier-best': [rare.id] }, { rarity: 'rare' });
  put('latest-s4', 23, { 'tier-best': [pekka.id] }, { catalogSeason: 4 });
  saveCardsSnapshot(storage, 'different-creator', 'Visitor', '2026-11-24T12:00:00Z',
    { 'tier-best': [pekka.id] }, { mode: 'chaos' });
  storage.setItem(TIER_LIST_DRAFT_KEY, JSON.stringify({
    chaos: { rankings: { S: [pekka.id, princess.id] } },
    chaosSeasons: { 3: { chaos: { rankings: { B: [princess.id] } } } },
  }));
  const savedRare = readPreviousChaosRanks(storage).modifierRank(4, 'rare', rare.id);
  assert.equal(savedRare.source, 'saved');
  assert.equal(savedRare.tier, 'First picks');
  save(storage, { rarity: 'rare', rankings: { B: [rare.id] } });

  const previous = readPreviousChaosRanks(storage);
  assert.deepEqual(previous.modifierRank(4, 'common', pekka.id), {
    tier: 'Matchups', tierId: 'tier-middle', position: 2, total: 3, season: 3, catalogSeason: 3,
    source: 'saved', creator: 'builder',
    modifier: { cardSlug: 'pekka', cardName: 'P.E.K.K.A', name: pekka.detail, description: pekka.description },
  });
  assert.equal(previous.modifierRank(4, 'rare', rare.id).source, 'official');
  assert.equal(previous.modifierRank(4, 'common', princess.id).source, 'draft');
  assert.equal(previous.modifierRank(4, 'common', princess.id).tier, 'B');
  assert.equal(previous.modifierRank(4, 'rare', pekka.id), null);
  assert.equal(previous.modifierRank(3, 'common', pekka.id), null);
  assert.equal(previous.modifierRank(4, 'legendary', 'chaos-legendary:pekka'), null);
  assert.equal(previous.modifierRank(5, 'common', pekka.id).season, 4);
  assert.equal(previous.modifierRank(5, 'common', pekka.id).tier, 'First picks');
});

test('secondary profiles use their own saved modifier lists while only the default uses Personal and drafts', () => {
  const storage = memoryStorage();
  const archiveMode = { mode: 'chaos' };
  saveCardsSnapshot(storage, 'personal', '', '2026-11-22T12:00:00Z', { 'tier-best': [pekka.id] }, archiveMode);
  storage.setItem(TIER_LIST_DRAFT_KEY, JSON.stringify({ chaos: { rankings: { S: [princess.id] } } }));
  const prior = readPreviousChaosRanks(storage);
  assert.equal(prior.modifierRank(4, 'common', pekka.id).source, 'saved');
  assert.equal(prior.modifierRank(4, 'common', pekka.id).creator, undefined);
  assert.equal(prior.modifierRank(4, 'common', princess.id).source, 'draft');

  createRankingProfile({ name: 'Guest' }, storage);
  const noPersonal = readPreviousChaosRanks(storage);
  assert.equal(noPersonal.modifierRank(4, 'common', pekka.id), null);
  assert.equal(noPersonal.modifierRank(4, 'common', princess.id), null);
  saveCardsSnapshot(storage, 'guest', ' guest ', '2026-11-23T12:00:00Z', { 'tier-middle': [pekka.id] }, archiveMode);
  const guest = readPreviousChaosRanks(storage);
  assert.equal(guest.modifierRank(4, 'common', pekka.id).source, 'saved');
  assert.equal(guest.modifierRank(4, 'common', pekka.id).tier, 'Matchups');
  assert.equal(guest.modifierRank(4, 'common', princess.id), null);

  selectRankingProfile(DEFAULT_RANKING_PROFILE_ID, storage);
  assert.equal(readPreviousChaosRanks(storage).modifierRank(4, 'common', pekka.id).tier, 'First picks');
});

test('a previous-ranking lookup reuses stored data across card and modifier rows', () => {
  const storage = memoryStorage();
  saveRankingProfile({ name: 'Builder' }, storage);
  const common = save(storage, { catalogSeason: 4 });
  const rareSnapshot = save(storage, { rarity: 'rare', rankings: { B: [rare.id] } });
  const balloon = { id: chaosCardRankId('balloon'), cardSlug: 'balloon', category: 'cards' };
  const cards = save(storage, { rarity: 'cards', items: [balloon], tiers: customTiers, rankings: { 'tier-best': [balloon.id] } });
  const knight = chaosCardRankId('knight');
  const archers = chaosCardRankId('archers');
  saveCardsSnapshot(storage, 'personal', 'builder', '2026-11-22T12:00:00Z', { 'tier-middle': [knight] });
  storage.setItem(TIER_LIST_DRAFT_KEY, JSON.stringify({ chaosCards: { rankings: { F: [archers] } } }));

  const reads = new Map();
  const get = storage.getItem;
  storage.getItem = key => {
    reads.set(key, (reads.get(key) ?? 0) + 1);
    return get(key);
  };
  const previous = readPreviousChaosRanks(storage);
  assert.deepEqual(previous.modifierRank(4, 'common', pekka.id), {
    ...officialRank(common, pekka.id), season: 3, catalogSeason: 4, source: 'official', creator: 'Builder',
  });
  assert.deepEqual(previous.modifierRank(4, 'rare', rare.id), {
    ...officialRank(rareSnapshot, rare.id), season: 3, catalogSeason: 3, source: 'official', creator: 'Builder',
  });
  assert.equal(previous.modifierRank(4, 'common', rare.id), null);
  assert.equal(previous.modifierRank(4, 'cards', balloon.id), null);
  assert.equal(previous.modifierRank(5, 'common', pekka.id), null);
  assert.deepEqual(previous.cardRank(4, 'balloon'), {
    ...officialRank(cards, balloon.id), season: 3, catalogSeason: 3, source: 'official', creator: 'Builder',
  });
  assert.deepEqual(previous.cardRank(4, 'knight'), {
    tier: 'Matchups', tierId: 'tier-middle', position: 2, total: 3, season: 3, catalogSeason: 3, source: 'saved', creator: 'builder',
  });
  const draftRank = { tier: 'F', tierId: 'F', position: 6, total: 6, season: 3, catalogSeason: 3, source: 'draft' };
  assert.deepEqual(previous.cardRank(4, 'archers'), draftRank);
  assert.deepEqual(previous.cardRank(4, 'archers'), draftRank);
  assert.equal(previous.cardRank(3, 'balloon'), null);
  assert.equal(reads.size, 6);
  assert.ok([...reads.values()].every(count => count === 1));
});

test('unreadable ranking sources allow independent Cards fallbacks', () => {
  const storage = memoryStorage();
  const balloon = chaosCardRankId('balloon');
  saveCardsSnapshot(storage, 'personal', '', '2026-11-22T12:00:00Z', { 'tier-middle': [balloon] });
  storage.setItem(OFFICIAL_RANKINGS_PREFIX + 'damaged', '{');
  storage.setItem(TIER_LIST_DRAFT_KEY, JSON.stringify({ chaosCards: { rankings: { C: [balloon] } } }));

  const fromPersonal = readPreviousChaosRanks(storage);
  assert.equal(fromPersonal.modifierRank(4, 'common', pekka.id), null);
  assert.equal(fromPersonal.cardRank(4, 'balloon').source, 'saved');

  storage.setItem('clash-meta-lab:tier-list-snapshot:v1:damaged', '{');
  const fromDraft = readPreviousChaosRanks(storage);
  assert.equal(fromDraft.cardRank(4, 'balloon').source, 'draft');
  storage.setItem(TIER_LIST_DRAFT_KEY, '{');
  assert.equal(readPreviousChaosRanks(storage).cardRank(4, 'balloon'), null);
});
