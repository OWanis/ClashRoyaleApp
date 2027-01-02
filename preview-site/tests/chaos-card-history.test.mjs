import assert from 'node:assert/strict';
import { test } from 'node:test';
import { CHAOS_SEASON_4_SOURCE, buildChaosCardSnapshots, chaosBalanceTimeline, chaosCardSnapshots, chaosModifierChange, chaosModifiersForSeason } from '../chaos-card-history.js';
import { CHAOS_CATALOG_SOURCE, CHAOS_SEASON_3_MODIFIERS, CHAOS_SOURCE } from '../tier-list-data.js';

const baseCard = (name, slug) => ({ name, slug, forms: [{ formType: 'base' }] });

test('the baseline card snapshot keeps canonical IDs, rarity order and row provenance', () => {
  const history = chaosCardSnapshots(baseCard('P.E.K.K.A'));
  const snapshot = history.find(season => season.id === 'season-3');
  const original = CHAOS_SEASON_3_MODIFIERS.filter(row => row.cardSlug === 'pekka');
  assert.equal(snapshot.id, 'season-3');
  assert.equal(snapshot.label, 'Season 3 · November 2026');
  assert.deepEqual(snapshot.modifiers.map(row => row.rarity), ['common', 'rare', 'epic']);
  assert.deepEqual(snapshot.modifiers.map(row => row.id), original.map(row => row.id));
  assert.ok(snapshot.modifiers.every(row => row.sourceUrl === CHAOS_SOURCE));
  assert.deepEqual(snapshot.changes, []);

  const archers = chaosCardSnapshots(baseCard('Archers')).find(season => season.id === 'season-3');
  assert.match(archers.modifiers[0].sourceUrl, /#s-4\.1\.46$/);
  assert.equal(archers.modifiers[1].sourceUrl, CHAOS_CATALOG_SOURCE);
  assert.deepEqual(chaosCardSnapshots(baseCard('Another display name', 'pekka')), history);
});

test('cards without a base form or CHAOS roster entry have no snapshots', () => {
  assert.deepEqual(chaosCardSnapshots({ name: 'Archers', forms: [{ formType: 'evolution' }] }), []);
  assert.deepEqual(chaosCardSnapshots(baseCard('Tower Princess')), []);
});

test('the reported Fisherman rework agrees with the current roster and keeps its announcement date', () => {
  const snapshot = chaosCardSnapshots(baseCard('Fisherman')).find(season => season.id === 'season-3');
  const epic = snapshot.modifiers.find(row => row.rarity === 'epic');
  assert.equal(epic.id, 'fisherman-1');
  assert.equal(epic.name, 'Catch and Keep');
  assert.equal(epic.description, 'Hooks a target and traps it in a water tank.');
  assert.equal(snapshot.changes.length, 1);
  const [change] = snapshot.changes;
  assert.deepEqual(change, {
    id: 'fisherman-1-season-3-rework', date: '2026-09-30', dateKind: 'announced',
    modifierId: 'fisherman-1', cardSlug: 'fisherman', cardName: 'Fisherman',
    rarity: 'epic', name: epic.name, direction: 'rework', before: 'Infinite hook range', after: epic.description,
    sourceUrl: epic.sourceUrl,
  });
  assert.match(change.sourceUrl, /#de883d7b-3bcc-4eca-9433-ff473209ea16$/);
});

test('the balance timeline contains sourced changes grouped by announcement without roster additions', () => {
  const [december, earlier] = chaosBalanceTimeline();
  assert.deepEqual([december.season, december.date, december.dateKind, december.changes.length], [4, '2026-12-01', 'announced', 131]);
  assert.equal(new Set(december.changes.map(change => change.cardSlug)).size, 80);
  assert.equal(december.sourceUrl, CHAOS_SEASON_4_SOURCE + '#Reworked-Modifiers');
  for (const { modifierId, before, after, direction } of december.changes) {
    assert.ok(before?.trim() && after?.trim(), `Missing comparison for ${modifierId}`);
    assert.ok(['buff', 'nerf', 'rework'].includes(direction), `Missing change direction for ${modifierId}`);
    const canonical = chaosModifierChange(4, modifierId);
    assert.deepEqual([before, after, direction], [canonical.before, canonical.after, canonical.direction]);
  }
  const balloon = december.changes.find(change => change.modifierId === 'balloon-3');
  assert.match(balloon.before, /20%/);
  assert.match(balloon.after, /50%/);
  const babyDragon = december.changes.find(change => change.cardSlug === 'baby-dragon' && change.rarity === 'common');
  assert.equal(babyDragon.before, '+200% movement speed');
  assert.equal(babyDragon.after, 'Movement speed and hit speed increase by 100%.');
  assert.equal(babyDragon.direction, 'rework');
  assert.deepEqual(babyDragon.statChanges, [
    { label: 'Movement speed', before: '+200%', after: '+100%', direction: 'nerf' },
    { label: 'Hit speed', before: '+0%', after: '+100%', direction: 'buff' },
  ]);
  assert.deepEqual(babyDragon.comparisonSourceUrls, [CHAOS_SOURCE]);
  const egg = december.changes.find(change => change.cardSlug === 'baby-dragon' && change.rarity === 'rare');
  assert.match(egg.before, /2,000 HP as the Epic modifier/);
  assert.match(egg.after, /3,000 HP and moves from Epic to Rare/);
  assert.match(egg.comparisonNote, /moves from Epic to Rare/);
  assert.equal(december.changes.filter(change => change.rarity === 'legendary').length, 0);
  assert.deepEqual([earlier.season, earlier.date, earlier.changes.length], [3, '2026-09-30', 1]);
  assert.equal(earlier.changes[0].name, 'Catch and Keep');
});

test('qualitative buffs and nerfs have directions and uncertain changes are reworks', () => {
  const [december] = chaosBalanceTimeline();
  const find = (slug, rarity) => december.changes.find(row => row.cardSlug === slug && row.rarity === rarity);
  assert.equal(find('bandit', 'common').direction, 'buff');
  assert.equal(find('bandit', 'rare').direction, 'buff');
  assert.equal(find('royal-hogs', 'rare').direction, 'nerf');
  assert.equal(find('poison', 'rare').direction, 'rework');
  assert.equal(find('goblin-hut', 'common').direction, 'rework');
  for (const cardSlug of ['berserker', 'mortar']) {
    const change = find(cardSlug, 'common');
    assert.equal(change.direction, 'rework');
    assert.deepEqual(change.statChanges.map(stat => stat.direction), ['nerf', 'buff']);
  }
});

test('December projects all published balance changes and keeps S3 slots stable', () => {
  const s3 = chaosModifiersForSeason(3);
  const s4 = chaosModifiersForSeason(4);
  const slugs = new Set(s3.map(row => row.cardSlug));
  const history = [...slugs].map(slug => chaosCardSnapshots(baseCard(slug, slug))[0]);
  assert.deepEqual(s3, CHAOS_SEASON_3_MODIFIERS);
  assert.deepEqual(s4.filter(row => row.rarity !== 'legendary').map(row => row.id), s3.map(row => row.id));
  assert.equal(history.filter(snapshot => snapshot.changes.length).length, 80);
  assert.equal(history.flatMap(snapshot => snapshot.changes).length, 131);

  const [december, november] = chaosCardSnapshots(baseCard('Baby Dragon'));
  assert.equal(december.label, 'Season 4 · December 2026');
  assert.match(december.modifiers.find(row => row.rarity === 'rare').description, /3,000 HP/);
  assert.match(december.modifiers.find(row => row.rarity === 'epic').description, /Fireballs/);
  assert.match(november.modifiers.find(row => row.rarity === 'rare').description, /Fireball/i);
  assert.ok(december.changes.every(change => change.sourceUrl === CHAOS_SEASON_4_SOURCE + '#Reworked-Modifiers'));
  assert.match(s4.find(row => row.id === 'mega-minion-1').description, /6 Mini Mega Minions/);
});

test('December exposes the same 51 Legendary modifiers on card details and the tier list', () => {
  const s4 = chaosModifiersForSeason(4);
  const legendary = s4.filter(row => row.rarity === 'legendary');
  assert.equal(legendary.length, 51);
  assert.equal(new Set(legendary.map(row => row.cardSlug)).size, 51);
  assert.equal(new Set(s4.map(row => row.id)).size, s4.length);

  for (const { cardSlug, cardName, id, rarity, name, description, sourceUrl } of legendary) {
    assert.equal(id, `chaos-legendary:${cardSlug}`);
    assert.ok(name.trim() && description.trim(), cardSlug);
    assert.match(sourceUrl, /#s-4\.[123]\.\d+$/);
    const history = chaosCardSnapshots(baseCard(cardName, cardSlug));
    assert.equal(history[0].id, 'season-4');
    assert.deepEqual(history[0].modifiers.filter(row => row.rarity === 'legendary'), [
      { id, rarity, name, description, sourceUrl },
    ]);
    assert.ok(history.slice(1).every(season => season.modifiers.every(row => row.rarity !== 'legendary')));
  }

  const [babyDragon] = chaosCardSnapshots(baseCard('Baby Dragon'));
  assert.deepEqual(babyDragon.modifiers.map(row => row.rarity), ['common', 'rare', 'epic']);
  const [mirror, earlier] = chaosCardSnapshots(baseCard('Mirror'));
  assert.equal(earlier, undefined);
  assert.deepEqual(mirror.modifiers.map(row => row.rarity), ['legendary']);
  assert.match(mirror.modifiers[0].description, /cop(y|ies).*Legendary/i);
});

test('sparse sourced season revisions leave prior snapshots and unrelated modifiers intact', () => {
  const sourceUrl = 'https://example.com/synthetic-fixture';
  const baseline = [{ id: 'example-3', cardSlug: 'example', rarity: 'common', name: 'Existing effect', description: 'Before value', sourceUrl }];
  const snapshots = buildChaosCardSnapshots('example', baseline, [
    { id: 'first', label: 'Synthetic first season' },
    {
      id: 'second', label: 'Synthetic second season', revisions: [
        {
          cardSlug: 'example', modifierId: 'example-3', update: { description: 'After value' },
          change: { id: 'published-test', date: '2026-12-04', dateKind: 'effective', sourceUrl, before: 'Before value', after: 'After value' },
        },
        {
          cardSlug: 'example', modifierId: 'example-1',
          update: { rarity: 'epic', name: 'New example', description: 'An example effect', sourceUrl },
        },
        { cardSlug: 'unrelated', modifierId: 'unrelated-3', update: { description: 'Unrelated' } },
      ],
    },
  ]);

  assert.deepEqual(snapshots.map(row => row.id), ['second', 'first']);
  assert.deepEqual(snapshots[0].modifiers.map(row => row.id), ['example-3', 'example-1']);
  assert.equal(snapshots[0].modifiers[0].description, 'After value');
  assert.equal(snapshots[0].changes[0].dateKind, 'effective');
  assert.deepEqual(snapshots[1].changes, []);
  assert.equal(snapshots[1].modifiers[0].description, 'Before value');
  assert.equal(baseline[0].description, 'Before value');
});
