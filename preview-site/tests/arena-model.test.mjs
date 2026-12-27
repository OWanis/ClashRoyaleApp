import assert from 'node:assert/strict';
import test from 'node:test';
import '../arena-model.js';

const {
  BRIDGE_COLS, DURATION_MS, MAX_SPAWN_MS, MAX_UNITS, STEP_MS, TYPES,
  WATER_SPIRIT_DEFAULTS, WATER_SPIRIT_RULES,
  isPlacementTile, simulate, validateScenario, validateWaterSpiritOptions,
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

const waterSpirit = Object.freeze({ id: 'spirit', type: 'water-spirit', x: 2, y: 6, spawnMs: 0 });
const frontline = Object.freeze({ id: 'frontline', type: 'enemy', x: 2, y: 3, spawnMs: 0 });
const support = Object.freeze({ id: 'support', type: 'ranged', x: 2, y: 1, spawnMs: 0 });

function waterHits(frames) {
  return frames.flatMap(({ attacks }) => attacks.filter(({ kind }) => kind === 'water-wave'));
}

test('Water Spirit locks the frontline on takeoff and launches a traveling wave after landing', () => {
  const scenario = Object.freeze([waterSpirit, frontline, support]);
  const frames = simulate(scenario);
  assert.deepEqual(simulate(scenario), frames);
  const takeoff = frames.find(({ jumps }) => jumps.length);
  const landing = frames.find(({ impacts }) => impacts.length);
  assert.equal(takeoff.jumps[0].targetId, frontline.id);
  assert.equal(takeoff.jumps[0].progress, 0);
  assert.equal(landing.timeMs - takeoff.timeMs, WATER_SPIRIT_RULES.jumpMs);
  assert.equal(landing.jumps.length, 0);
  assert.ok(landing.units.every(({ id }) => id !== waterSpirit.id));
  assert.equal(landing.attacks[0].kind, 'water-impact');
  assert.equal(landing.attacks[0].targetId, frontline.id);
  assert.equal(landing.units.find(({ id }) => id === frontline.id).hp, TYPES.enemy.maxHp - WATER_SPIRIT_RULES.impactDamage);
  assert.equal(landing.waves[0].distance, 0);
  assert.equal(landing.waves[0].dx, 0);
  assert.equal(landing.waves[0].dy, -1);

  const active = frames.flatMap(({ waves }) => waves);
  assert.ok(active.every((wave, index) => index === 0 || wave.distance > active[index - 1].distance));
  assert.equal(active.at(-1).distance, WATER_SPIRIT_RULES.waveRange);
  assert.equal(frames.at(-1).waves.length, 0);
});

test('Water Spirit damages and pushes each lined-up support once', () => {
  const rearSupport = { ...support, id: 'rear-support', y: 0 };
  const frames = simulate([waterSpirit, frontline, support, rearSupport]);
  const hits = waterHits(frames);
  assert.deepEqual(hits.map(({ targetId }) => targetId), [support.id, rearSupport.id]);
  for (const hit of hits) {
    assert.equal(hit.damage, WATER_SPIRIT_DEFAULTS.waveDamage);
    assert.equal(hit.pushedX, hit.toX);
    assert.ok(hit.pushedY < hit.toY && hit.pushedY >= 0);
    const hitFrame = frames.find(({ attacks }) => attacks.includes(hit));
    const opponent = hitFrame.units.find(({ id }) => id === hit.targetId);
    assert.equal(opponent.hp, TYPES.ranged.maxHp - hit.damage);
    assert.equal(opponent.y, hit.pushedY);
  }
});

test('Water Spirit leaves off-line and late supports alone', () => {
  const offLine = simulate([waterSpirit, frontline, { ...support, x: 5 }]);
  const late = simulate([waterSpirit, frontline, { ...support, spawnMs: 2000 }]);
  const missedFront = simulate([waterSpirit, frontline, { ...support, spawnMs: 1100 }]);
  assert.ok(missedFront[1100 / STEP_MS].waves.length > 0);
  for (const frames of [offLine, late, missedFront]) {
    assert.deepEqual(waterHits(frames), []);
    assert.equal(frames.at(-1).units.find(({ id }) => id === support.id).hp, TYPES.ranged.maxHp);
    assert.equal(frames.flatMap(({ impacts }) => impacts).length, 1);
  }

  const arrivesBeforeFront = simulate([waterSpirit, frontline, { ...support, spawnMs: 700 }]);
  assert.equal(waterHits(arrivesBeforeFront)[0].targetId, support.id);
});

test('Water Spirit settings change only wave width, damage and knockback', () => {
  const scenario = [waterSpirit, frontline, { ...support, x: 3 }];
  assert.deepEqual(waterHits(simulate(scenario)), []);
  const frames = simulate(scenario, { waveWidth: 3, waveDamage: 12, knockback: 0 });
  const [hit] = waterHits(frames);
  assert.equal(hit.targetId, support.id);
  assert.equal(hit.damage, 12);
  assert.equal(hit.pushedX, hit.toX);
  assert.equal(hit.pushedY, hit.toY);
  assert.equal(frames.find(({ impacts }) => impacts.length).attacks[0].damage, WATER_SPIRIT_RULES.impactDamage);

  assert.deepEqual(validateWaterSpiritOptions({ waveWidth: 1.3, waveDamage: 0, knockback: 2 }), []);
  assert.match(validateWaterSpiritOptions({ waveDamage: 14.5 })[0], /steps of 1/);
  assert.match(validateWaterSpiritOptions({ knockback: 'high' })[0], /between 0 and 2/);
  assert.throws(() => simulate(scenario, { waveWidth: 4 }), /waveWidth/);
});
