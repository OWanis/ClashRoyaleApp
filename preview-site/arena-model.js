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
  const WATER_SPIRIT = 'water-spirit';
  const WATER_SPIRIT_RULES = Object.freeze({
    jumpRange: 2, jumpMs: 300, impactDamage: 20, waveRange: 4, waveSpeed: 5,
  });
  const WATER_SPIRIT_DEFAULTS = Object.freeze({ waveWidth: 1.3, waveDamage: 24, knockback: 1.1 });
  const WATER_SPIRIT_LIMITS = Object.freeze({
    waveWidth: Object.freeze({ min: 0.5, max: 3, step: 0.1 }),
    waveDamage: Object.freeze({ min: 0, max: 100, step: 1 }),
    knockback: Object.freeze({ min: 0, max: 2, step: 0.1 }),
  });

  // Placeholder values are local to the sandbox. Speeds and ranges use tiles.
  const TYPES = Object.freeze({
    card: Object.freeze({ label: 'Test card', side: 'friendly', maxHp: 150, damage: 34, range: 0.9, speed: 2.15, cooldownMs: 800 }),
    [WATER_SPIRIT]: Object.freeze({ label: 'Water Spirit', side: 'friendly', maxHp: 55, range: WATER_SPIRIT_RULES.jumpRange, speed: 2.6 }),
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

  function validateWaterSpiritOptions(options = {}) {
    if (!options || typeof options !== 'object' || Array.isArray(options)) {
      return ['Water Spirit settings must be an object.'];
    }

    const errors = [];
    for (const [key, value] of Object.entries(options)) {
      if (!Object.hasOwn(WATER_SPIRIT_LIMITS, key)) {
        errors.push(`Unknown Water Spirit setting: ${key}.`);
        continue;
      }
      const { min, max, step } = WATER_SPIRIT_LIMITS[key];
      const steps = Number.isFinite(value) ? (value - min) / step : NaN;
      if (!Number.isFinite(steps) || value < min || value > max || Math.abs(steps - Math.round(steps)) > 1e-8) {
        errors.push(`${key} must be between ${min} and ${max}, in steps of ${step}.`);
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
      if (candidate.hp <= 0 || candidate.jump || TYPES[candidate.type].side === TYPES[unit.type].side) continue;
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
      if (unit.type === WATER_SPIRIT) continue;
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

  function startJumps(units, timeMs) {
    for (const unit of units) {
      if (unit.type !== WATER_SPIRIT || unit.jump) continue;
      const { target, range } = nearestEnemy(unit, units);
      if (!target || range > WATER_SPIRIT_RULES.jumpRange) continue;

      unit.jump = {
        id: unit.id,
        targetId: target.id,
        fromX: unit.x,
        fromY: unit.y,
        toX: target.x,
        toY: target.y,
        startedAtMs: timeMs,
        landsAtMs: timeMs + WATER_SPIRIT_RULES.jumpMs,
      };
    }
  }

  function advanceJumps(units, timeMs, activeWaves, attacks) {
    const jumps = [];
    const impacts = [];

    for (const unit of units) {
      const jump = unit.jump;
      if (!jump) continue;
      const target = units.find(other => other.id === jump.targetId && other.hp > 0);
      if (target) {
        jump.toX = target.x;
        jump.toY = target.y;
      }

      const deltaX = jump.toX - jump.fromX;
      const deltaY = jump.toY - jump.fromY;
      if (timeMs < jump.landsAtMs) {
        const progress = (timeMs - jump.startedAtMs) / WATER_SPIRIT_RULES.jumpMs;
        unit.x = jump.fromX + deltaX * progress;
        unit.y = jump.fromY + deltaY * progress;
        jumps.push({ ...jump, progress });
        continue;
      }

      const length = Math.hypot(deltaX, deltaY);
      const dx = length ? deltaX / length : 0;
      const dy = length ? deltaY / length : -1;
      const impact = { id: unit.id, fromId: unit.id, targetId: jump.targetId, x: jump.toX, y: jump.toY, dx, dy };
      impacts.push(impact);
      if (target) {
        const damage = WATER_SPIRIT_RULES.impactDamage;
        target.hp -= damage;
        attacks.push({
          kind: 'water-impact', fromId: unit.id, targetId: target.id,
          fromX: jump.fromX, fromY: jump.fromY, toX: impact.x, toY: impact.y, damage,
        });
      }

      // The landing target takes the direct hit. The wave starts behind it.
      activeWaves.push({
        id: impact.id, fromId: impact.fromId, originX: impact.x, originY: impact.y,
        dx, dy, startedAtMs: timeMs, hitIds: new Set([jump.targetId]),
      });
      unit.hp = 0;
    }

    return { jumps, impacts };
  }

  function clamp(value, max) {
    return Math.min(Math.max(value, 0), max);
  }

  function pushedPosition(unit, wave, distance) {
    const x = clamp(unit.x + wave.dx * distance, COLS - 1);
    const y = clamp(unit.y + wave.dy * distance, ROWS - 1);
    if (unit.y > NORTH_BANK && unit.y < SOUTH_BANK) return { x: unit.x, y };

    const bank = unit.y <= NORTH_BANK ? NORTH_BANK : SOUTH_BANK;
    const crossesBank = unit.y <= NORTH_BANK ? y > bank : y < bank;
    if (!crossesBank || (x === unit.x && BRIDGE_COLS.includes(x))) return { x, y };

    // Stop lateral knockback at the bank if it would push a ground unit into water.
    const stepsToBank = (bank - unit.y) / wave.dy;
    return { x: clamp(unit.x + wave.dx * stepsToBank, COLS - 1), y: bank };
  }

  function intersectsWave(unit, previous, wave, distance, width) {
    const x = unit.x - wave.originX;
    const y = unit.y - wave.originY;
    const gap = x * wave.dx + y * wave.dy - distance;
    if (gap > 0) return false;

    const previousX = (previous?.x ?? unit.x) - wave.originX;
    const previousY = (previous?.y ?? unit.y) - wave.originY;
    const previousGap = previousX * wave.dx + previousY * wave.dy - wave.distance;
    // Check the crossing between ticks. A newly spawned unit can't be hit by a front that already passed it.
    if (previousGap <= 0 || (!previous && gap < 0)) return false;

    const fraction = previousGap / (previousGap - gap);
    const hitX = previousX + (x - previousX) * fraction;
    const hitY = previousY + (y - previousY) * fraction;
    return Math.abs(hitX * wave.dy - hitY * wave.dx) <= width / 2;
  }

  function advanceWaves(activeWaves, units, previousPositions, timeMs, options, attacks) {
    const waves = [];
    const { waveRange, waveSpeed } = WATER_SPIRIT_RULES;

    for (const wave of activeWaves) {
      if (wave.distance === waveRange) continue;

      const distance = Math.min(waveRange, (timeMs - wave.startedAtMs) * waveSpeed / 1000);
      const x = wave.originX + wave.dx * distance;
      const y = wave.originY + wave.dy * distance;

      if (distance > 0) {
        for (const unit of units) {
          if (unit.hp <= 0 || TYPES[unit.type].side !== 'enemy' || wave.hitIds.has(unit.id)) continue;
          if (!intersectsWave(unit, previousPositions.get(unit.id), wave, distance, options.waveWidth)) continue;

          wave.hitIds.add(unit.id);
          const pushed = pushedPosition(unit, wave, options.knockback);
          attacks.push({
            kind: 'water-wave', fromId: wave.fromId, targetId: unit.id,
            fromX: x, fromY: y, toX: unit.x, toY: unit.y,
            damage: options.waveDamage, pushedX: pushed.x, pushedY: pushed.y,
          });
          unit.hp -= options.waveDamage;
          unit.x = pushed.x;
          unit.y = pushed.y;
        }
      }

      wave.distance = distance;
      waves.push({
        id: wave.id, fromId: wave.fromId, originX: wave.originX, originY: wave.originY,
        x, y, dx: wave.dx, dy: wave.dy, width: options.waveWidth, distance, range: waveRange,
        startedAtMs: wave.startedAtMs,
      });
    }

    return waves;
  }

  function advanceUnits(units) {
    // Plan using positions at the start of the tick, then move everyone together.
    const moves = [];

    for (const unit of units) {
      if (unit.jump) continue;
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

  function simulate(placements, waterSpiritOptions) {
    const errors = [...validateScenario(placements), ...validateWaterSpiritOptions(waterSpiritOptions)];
    if (errors.length) throw new RangeError(errors.join(' '));
    const options = { ...WATER_SPIRIT_DEFAULTS, ...waterSpiritOptions };

    // Equal spawn times and equal-distance targeting preserve placement order.
    const queue = [...placements].sort((a, b) => a.spawnMs - b.spawnMs);
    const frames = [];
    const activeWaves = [];
    let units = [];
    let previousPositions = new Map();
    let nextSpawn = 0;

    for (let timeMs = 0; timeMs <= DURATION_MS; timeMs += STEP_MS) {
      while (nextSpawn < queue.length && queue[nextSpawn].spawnMs <= timeMs) {
        const { id, type, x, y } = queue[nextSpawn++];
        units.push({ id, type, x, y, hp: TYPES[type].maxHp, nextAttackMs: timeMs });
      }

      startJumps(units, timeMs);
      const attacks = resolveAttacks(units, timeMs);
      const { jumps, impacts } = advanceJumps(units, timeMs, activeWaves, attacks);
      const waves = advanceWaves(activeWaves, units, previousPositions, timeMs, options, attacks);
      units = units.filter(unit => unit.hp > 0);
      const visibleUnits = units.map(({ id, type, x, y, hp }) => ({ id, type, x, y, hp }));
      frames.push({ timeMs, units: visibleUnits, attacks, jumps, impacts, waves });
      previousPositions = new Map(visibleUnits.map(unit => [unit.id, unit]));
      advanceUnits(units);
    }

    return frames;
  }

  root.ArenaModel = Object.freeze({
    COLS, ROWS, RIVER_ROWS, BRIDGE_COLS, DURATION_MS, STEP_MS, MAX_SPAWN_MS, MAX_UNITS, TYPES,
    WATER_SPIRIT_RULES, WATER_SPIRIT_DEFAULTS, WATER_SPIRIT_LIMITS,
    isPlacementTile, validateScenario, validateWaterSpiritOptions, simulate,
  });
})(globalThis);
