import assert from 'node:assert/strict';
import test from 'node:test';
import '../arena-model.js';

const {
  BRIDGE_COLS, DURATION_MS, MAX_SPAWN_MS, MAX_UNITS, STEP_MS, TYPES,
  isPlacementTile, simulate, validateScenario,
} = globalThis.ArenaModel;

const card = Object.freeze({ id: 'card', type: 'card', x: 1, y: 8, spawnMs: 0 });
const melee = Object.freeze({ id: 'melee', type: 'enemy', x: 10, y: 1, spawnMs: 0 });
const ranged = Object.freeze({ id: 'ranged', type: 'ranged', x: 7, y: 2, spawnMs: 0 });

test('placements are limited to their own bank and validated before simulation', () => {
  assert.ok(isPlacementTile('friendly', 0, 9));
  assert.ok(isPlacementTile('enemy', 11, 3));
  assert.equal(isPlacementTile('friendly', BRIDGE_COLS[0], 5), false);
  assert.equal(isPlacementTile('enemy', 0, 7), false);
  assert.equal(isPlacementTile('enemy', -1, 3), false);
  assert.equal(isPlacementTile('enemy', 6.5, 3), false);

  assert.deepEqual(validateScenario([card, melee, ranged]), []);
  assert.match(validateScenario([card, { ...ranged, id: card.id }])[0], /duplicate ID/);
  assert.match(validateScenario([{ ...card, type: 'constructor' }])[0], /unknown unit type/);
  assert.match(validateScenario([{ ...card, spawnMs: MAX_SPAWN_MS + 1 }])[0], /spawn time/);
  assert.match(validateScenario(Array(MAX_UNITS + 1).fill(card))[0], /at most/);
  assert.throws(() => simulate([{ ...card, y: 2 }]), /team's side/);
});

test('replay is deterministic, preserves the input, and provides seekable snapshots', () => {
  const scenario = Object.freeze([card, Object.freeze({ ...melee, spawnMs: 875 })]);
  const firstRun = simulate(scenario);
  const secondRun = simulate(scenario);
  assert.equal(firstRun.length, DURATION_MS / STEP_MS + 1);
  assert.deepEqual(firstRun, secondRun);
  assert.deepEqual(firstRun[850 / STEP_MS].units.map(({ id }) => id), [card.id]);
  const spawn = firstRun[900 / STEP_MS].units.find(({ id }) => id === melee.id);
  assert.deepEqual(spawn, { id: melee.id, type: melee.type, x: melee.x, y: melee.y, hp: TYPES.enemy.maxHp });
  assert.equal(firstRun.at(-1).timeMs, DURATION_MS);
});

test('units enter the river only at a bridge and then engage across the board', () => {
  const frames = simulate([card, melee]);
  const unitsOnBridge = frames.flatMap(({ units }) => units.filter(({ y }) => y > 3 && y < 6));
  assert.ok(unitsOnBridge.length > 0);
  assert.ok(unitsOnBridge.every(({ x }) => BRIDGE_COLS.includes(x)));
  assert.ok(frames.some(({ attacks }) => attacks.some(({ fromId }) => fromId === card.id)));
});

test('attack events apply damage, respect cooldowns, and remove knocked out units', () => {
  const frames = simulate([card, melee]);
  const cardAttacks = frames.flatMap(({ timeMs, attacks }) =>
    attacks.filter(({ fromId }) => fromId === card.id).map(attack => ({ ...attack, timeMs })),
  );
  assert.ok(cardAttacks.length > 1);

  const firstAttack = cardAttacks[0];
  assert.equal(firstAttack.targetId, melee.id);
  assert.equal(firstAttack.damage, TYPES.card.damage);
  assert.ok(Math.hypot(firstAttack.toX - firstAttack.fromX, firstAttack.toY - firstAttack.fromY) <= TYPES.card.range);
  assert.equal(frames[firstAttack.timeMs / STEP_MS].units.find(({ id }) => id === melee.id).hp, TYPES.enemy.maxHp - TYPES.card.damage);

  for (let index = 1; index < cardAttacks.length; index++) {
    assert.ok(cardAttacks[index].timeMs - cardAttacks[index - 1].timeMs >= TYPES.card.cooldownMs);
  }

  const finalAttack = cardAttacks.at(-1);
  assert.ok(frames.slice(finalAttack.timeMs / STEP_MS).every(({ units }) => units.every(({ id }) => id !== melee.id)));
});

test('delaying an enemy changes the result and an empty arena is playable', () => {
  const immediate = simulate([card, melee, ranged]).at(-1);
  const delayed = simulate([card, melee, { ...ranged, spawnMs: 4000 }]).at(-1);
  assert.ok(delayed.units.find(({ id }) => id === card.id).hp > immediate.units.find(({ id }) => id === card.id).hp);
  assert.ok(simulate([]).every(({ units, attacks }) => units.length === 0 && attacks.length === 0));
});
