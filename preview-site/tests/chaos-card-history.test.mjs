import assert from 'node:assert/strict';
import { test } from 'node:test';
import { buildChaosCardSnapshots, chaosCardSnapshots } from '../chaos-card-history.js';
import { CHAOS_CATALOG_SOURCE, CHAOS_SEASON_3_MODIFIERS, CHAOS_SOURCE } from '../tier-list-data.js';

const baseCard = (name, slug) => ({ name, slug, forms: [{ formType: 'base' }] });

test('the baseline card snapshot keeps canonical IDs, rarity order and row provenance', () => {
  const [snapshot] = chaosCardSnapshots(baseCard('P.E.K.K.A'));
  const original = CHAOS_SEASON_3_MODIFIERS.filter(row => row.cardSlug === 'pekka');
  assert.equal(snapshot.id, 'season-3');
  assert.equal(snapshot.label, 'Season 3 · November 2026');
  assert.deepEqual(snapshot.modifiers.map(row => row.rarity), ['common', 'rare', 'epic']);
  assert.deepEqual(snapshot.modifiers.map(row => row.id), original.map(row => row.id));
  assert.ok(snapshot.modifiers.every(row => row.sourceUrl === CHAOS_SOURCE));
  assert.deepEqual(snapshot.changes, []);

  const [archers] = chaosCardSnapshots(baseCard('Archers'));
  assert.match(archers.modifiers[0].sourceUrl, /#s-4\.1\.46$/);
  assert.equal(archers.modifiers[1].sourceUrl, CHAOS_CATALOG_SOURCE);
  assert.deepEqual(chaosCardSnapshots(baseCard('Another display name', 'pekka')), [snapshot]);
});

test('cards without a base form or CHAOS roster entry have no snapshots', () => {
  assert.deepEqual(chaosCardSnapshots({ name: 'Archers', forms: [{ formType: 'evolution' }] }), []);
  assert.deepEqual(chaosCardSnapshots(baseCard('Tower Princess')), []);
});

test('the reported Fisherman rework agrees with the current roster and keeps its announcement date', () => {
  const [snapshot] = chaosCardSnapshots(baseCard('Fisherman'));
  const epic = snapshot.modifiers.find(row => row.rarity === 'epic');
  assert.equal(epic.id, 'fisherman-1');
  assert.equal(epic.name, 'Catch and Keep');
  assert.equal(epic.description, 'Hooks a target and traps it in a water tank.');
  assert.equal(snapshot.changes.length, 1);
  const [change] = snapshot.changes;
  assert.deepEqual(change, {
    id: 'fisherman-1-season-3-rework', date: '2026-09-30', dateKind: 'announced',
    rarity: 'epic', name: epic.name, before: 'Infinite hook range', after: epic.description,
    sourceUrl: epic.sourceUrl,
  });
  assert.match(change.sourceUrl, /#de883d7b-3bcc-4eca-9433-ff473209ea16$/);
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
