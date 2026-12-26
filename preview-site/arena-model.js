(function (root) {
  'use strict';

  const COLS = 12;
  const ROWS = 10;
  const NORTH_BANK = 3;
  const SOUTH_BANK = 6;
  const RIVER_ROWS = Object.freeze([4, 5]);
  const BRIDGE_COLS = Object.freeze([2, 3, 8, 9]);
  const DURATION_MS = 20000;
  const STEP_MS = 50;
  const MAX_SPAWN_MS = 19000;
  const MAX_UNITS = 12;

  // Placeholder values are local to the sandbox. Speeds and ranges use tiles.
  const TYPES = Object.freeze({
    card: Object.freeze({ label: 'Test card', side: 'friendly', maxHp: 150, damage: 34, range: 0.9, speed: 2.15, cooldownMs: 800 }),
    enemy: Object.freeze({ label: 'Melee enemy', side: 'enemy', maxHp: 85, damage: 16, range: 0.85, speed: 1.7, cooldownMs: 800 }),
    ranged: Object.freeze({ label: 'Ranged enemy', side: 'enemy', maxHp: 65, damage: 15, range: 2.8, speed: 1.4, cooldownMs: 1100 }),
  });

  function isPlacementTile(side, x, y) {
    if (!Number.isInteger(x) || !Number.isInteger(y) || x < 0 || x >= COLS || y < 0 || y >= ROWS) {
      return false;
    }
    return (side === 'friendly' && y >= SOUTH_BANK) || (side === 'enemy' && y <= NORTH_BANK);
  }

  function validateScenario(placements) {
    if (!Array.isArray(placements)) return ['Scenario placements must be a list.'];
    if (placements.length > MAX_UNITS) return [`A scenario can have at most ${MAX_UNITS} units.`];

    const errors = [];
    const ids = new Set();

    for (const [index, placement] of placements.entries()) {
      const label = `Placement ${index + 1}`;
      if (!placement || typeof placement !== 'object') {
        errors.push(`${label} is missing.`);
        continue;
      }

      const { id, type, x, y, spawnMs } = placement;
      if ((typeof id !== 'string' || !id.trim()) && !Number.isSafeInteger(id)) {
        errors.push(`${label} needs a stable ID.`);
      } else if (ids.has(String(id))) {
        errors.push(`${label} has a duplicate ID.`);
      } else {
        ids.add(String(id));
      }

      if (typeof type !== 'string' || !Object.hasOwn(TYPES, type)) {
        errors.push(`${label} has an unknown unit type.`);
      } else if (!isPlacementTile(TYPES[type].side, x, y)) {
        errors.push(`${label} must be on its team's side of the river.`);
      }

      if (!Number.isInteger(spawnMs) || spawnMs < 0 || spawnMs > MAX_SPAWN_MS) {
        errors.push(`${label} needs a spawn time from 0 to ${MAX_SPAWN_MS / 1000} seconds.`);
      }
    }

    return errors;
  }

  function distance(a, b) {
    return Math.hypot(a.x - b.x, a.y - b.y);
  }

  function nearestEnemy(unit, units) {
    let target = null;
    let range = Infinity;

    for (const candidate of units) {
      if (TYPES[candidate.type].side === TYPES[unit.type].side) continue;
      const candidateRange = distance(unit, candidate);
      if (candidateRange < range) {
        target = candidate;
        range = candidateRange;
      }
    }

    return { target, range };
  }

  function crossingColumn(unit, target, nearBank, farBank) {
    let closest = BRIDGE_COLS[0];
    let shortest = Infinity;

    for (const x of BRIDGE_COLS) {
      const cost = distance(unit, { x, y: nearBank }) + distance(target, { x, y: farBank });
      if (cost < shortest) {
        shortest = cost;
        closest = x;
      }
    }

    return closest;
  }

  function nextWaypoint(unit, target) {
    const unitOnBridge = unit.y > NORTH_BANK && unit.y < SOUTH_BANK;
    const targetOnBridge = target.y > NORTH_BANK && target.y < SOUTH_BANK;
    const unitNorth = unit.y <= NORTH_BANK;
    const targetNorth = target.y <= NORTH_BANK;

    if (unitOnBridge) {
      if (targetOnBridge && unit.x === target.x) return target;
      const exitNorth = targetOnBridge ? unit.y <= (NORTH_BANK + SOUTH_BANK) / 2 : targetNorth;
      return { x: unit.x, y: exitNorth ? NORTH_BANK : SOUTH_BANK };
    }

    if (!targetOnBridge && unitNorth === targetNorth) return target;

    const nearBank = unitNorth ? NORTH_BANK : SOUTH_BANK;
    const farBank = unitNorth ? SOUTH_BANK : NORTH_BANK;
    const x = targetOnBridge ? target.x : crossingColumn(unit, target, nearBank, farBank);
    if (unit.x === x && unit.y === nearBank) return { x, y: targetOnBridge ? target.y : farBank };
    return { x, y: nearBank };
  }

  function resolveAttacks(units, timeMs) {
    const attacks = [];

    for (const unit of units) {
      const rules = TYPES[unit.type];
      if (timeMs < unit.nextAttackMs) continue;
      const { target, range } = nearestEnemy(unit, units);
      if (!target || range > rules.range) continue;

      unit.nextAttackMs = timeMs + rules.cooldownMs;
      attacks.push({ unit, target, damage: rules.damage });
    }

    // Hits on the same tick are simultaneous, including mutual knockouts.
    for (const { target, damage } of attacks) target.hp -= damage;

    return attacks.map(({ unit, target, damage }) => ({
      fromId: unit.id,
      targetId: target.id,
      fromX: unit.x,
      fromY: unit.y,
      toX: target.x,
      toY: target.y,
      damage,
    }));
  }

  function advanceUnits(units) {
    // Plan using positions at the start of the tick, then move everyone together.
    const moves = [];

    for (const unit of units) {
      const rules = TYPES[unit.type];
      const { target, range } = nearestEnemy(unit, units);
      if (!target || range <= rules.range) continue;
      const waypoint = nextWaypoint(unit, target);
      const length = distance(unit, waypoint);
      const step = rules.speed * STEP_MS / 1000;
      const portion = length <= step ? 1 : step / length;
      moves.push({
        unit,
        x: portion === 1 ? waypoint.x : unit.x + (waypoint.x - unit.x) * portion,
        y: portion === 1 ? waypoint.y : unit.y + (waypoint.y - unit.y) * portion,
      });
    }

    for (const { unit, x, y } of moves) {
      unit.x = x;
      unit.y = y;
    }
  }

  function simulate(placements) {
    const errors = validateScenario(placements);
    if (errors.length) throw new RangeError(errors.join(' '));

    // Equal spawn times and equal-distance targeting preserve placement order.
    const queue = [...placements].sort((a, b) => a.spawnMs - b.spawnMs);
    const frames = [];
    let units = [];
    let nextSpawn = 0;

    for (let timeMs = 0; timeMs <= DURATION_MS; timeMs += STEP_MS) {
      while (nextSpawn < queue.length && queue[nextSpawn].spawnMs <= timeMs) {
        const { id, type, x, y } = queue[nextSpawn++];
        units.push({ id, type, x, y, hp: TYPES[type].maxHp, nextAttackMs: timeMs });
      }

      const attacks = resolveAttacks(units, timeMs);
      units = units.filter(unit => unit.hp > 0);
      frames.push({ timeMs, units: units.map(({ id, type, x, y, hp }) => ({ id, type, x, y, hp })), attacks });
      advanceUnits(units);
    }

    return frames;
  }

  root.ArenaModel = Object.freeze({
    COLS, ROWS, RIVER_ROWS, BRIDGE_COLS, DURATION_MS, STEP_MS, MAX_SPAWN_MS, MAX_UNITS, TYPES,
    isPlacementTile, validateScenario, simulate,
  });
})(globalThis);
