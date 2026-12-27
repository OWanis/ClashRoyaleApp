(function (root) {
  'use strict';

  const { COLS, ROWS, RIVER_ROWS, BRIDGE_COLS, TYPES, STEP_MS } = root.ArenaModel;
  const EFFECT_MS = 180;
  const SPLASH_MS = 480;
  const WATER_SPIRIT = 'water-spirit';
  const tones = {
    card: { fill: '#91dff0', edge: '#d3f8ff', ink: '#245268' },
    [WATER_SPIRIT]: { fill: '#6ce0ff', edge: '#e8fcff', ink: '#123d69' },
    enemy: { fill: '#f38c76', edge: '#ffcab5', ink: '#713b42' },
    ranged: { fill: '#f3c56d', edge: '#ffedbb', ink: '#714728' },
  };

  function drawTerrain(ctx) {
    const field = ctx.createLinearGradient(0, 0, 0, ROWS);
    field.addColorStop(0, '#385243');
    field.addColorStop(.4, '#385844');
    field.addColorStop(1, '#345753');
    ctx.fillStyle = field;
    ctx.fillRect(0, 0, COLS, ROWS);

    for (let y = 0; y < ROWS; y++) {
      if (RIVER_ROWS.includes(y)) continue;
      for (let x = 0; x < COLS; x++) {
        ctx.fillStyle = (x + y) % 2 ? '#ffffff09' : '#061a1c14';
        ctx.fillRect(x + .015, y + .015, .97, .97);
        ctx.strokeStyle = '#cde0b826';
        ctx.lineWidth = .012;
        ctx.strokeRect(x + .018, y + .018, .964, .964);

        // Quiet ground markings leave deployment positions easy to read.
        const offset = ((x * 13 + y * 43) % 19) / 100;
        ctx.fillStyle = '#b6ceab21';
        ctx.fillRect(x + .17 + offset, y + .81 - offset, .08, .022);
        ctx.fillRect(x + .28 + offset, y + .74 - offset, .055, .018);
      }
    }

    const top = RIVER_ROWS[0];
    const depth = RIVER_ROWS.length;
    const water = ctx.createLinearGradient(0, top, 0, top + depth);
    water.addColorStop(0, '#183e52');
    water.addColorStop(.54, '#245a6c');
    water.addColorStop(1, '#193e51');
    ctx.fillStyle = water;
    ctx.fillRect(0, top, COLS, depth);
    for (let y = 0; y < depth * 4; y++) {
      for (let x = 0; x < COLS; x++) {
        const shift = ((x * 7 + y * 13) % 17) / 24;
        ctx.fillStyle = '#89c6c333';
        ctx.fillRect(x + shift, top + .17 + y * .23, .18 + shift * .28, .012);
      }
    }

    // The banks and deck geometry are drawn from the model's traversable tiles.
    for (const edge of [top, top + depth]) {
      ctx.fillStyle = '#142d2b';
      ctx.fillRect(0, edge - .08, COLS, .16);
      for (let x = 0; x < COLS * 2; x++) {
        ctx.fillStyle = x % 3 ? '#769083' : '#688779';
        ctx.fillRect(x * .5 + .019, edge - .046, .462, .092);
      }
    }
    for (const x of BRIDGE_COLS) {
      ctx.fillStyle = '#1b2a31a8';
      ctx.fillRect(x + .06, top - .12, 1.05, depth + .3);
      for (let row = 0; row < depth * 5; row++) {
        ctx.fillStyle = row % 3 === 0 ? '#b49266' : '#987950';
        ctx.fillRect(x, top + row * .2 + .013, 1, .174);
        ctx.fillStyle = '#dac29a71';
        ctx.fillRect(x + .014, top + row * .2 + .018, .96, .014);
      }
      if (!BRIDGE_COLS.includes(x - 1)) drawRail(ctx, x + .08, top, depth);
      if (!BRIDGE_COLS.includes(x + 1)) drawRail(ctx, x + .92, top, depth);
    }
  }

  function drawRail(ctx, x, top, depth) {
    ctx.fillStyle = '#513c2b';
    ctx.fillRect(x - .05, top - .11, .1, depth + .22);
    ctx.fillStyle = '#d4b18b';
    ctx.fillRect(x - .025, top - .11, .049, depth + .22);
    for (const y of [top, top + depth / 2, top + depth]) {
      ctx.fillStyle = '#dab785';
      ctx.fillRect(x - .08, y - .067, .16, .134);
    }
  }

  function drawSpiritBody(ctx, sprite) {
    if (sprite) {
      const width = sprite.naturalWidth ?? sprite.width;
      const height = sprite.naturalHeight ?? sprite.height;
      const scale = .77 / Math.max(width, height);
      ctx.drawImage(sprite, -width * scale / 2, -height * scale, width * scale, height * scale);
      return;
    }

    const water = ctx.createLinearGradient(0, -.64, 0, 0);
    water.addColorStop(0, '#bdf7ff');
    water.addColorStop(.48, '#49cbef');
    water.addColorStop(1, '#2380c8');
    ctx.fillStyle = water;
    ctx.strokeStyle = '#164366';
    ctx.lineWidth = .048;
    ctx.beginPath();
    ctx.moveTo(.07, -.64);
    ctx.bezierCurveTo(.033, -.43, .3, -.41, .31, -.203);
    ctx.bezierCurveTo(.313, .029, -.29, .078, -.314, -.184);
    ctx.bezierCurveTo(-.326, -.357, -.145, -.493, .07, -.64);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.strokeStyle = '#e6fbff';
    ctx.lineWidth = .036;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-.117, -.424);
    ctx.quadraticCurveTo(-.18, -.378, -.197, -.326);
    ctx.stroke();
    ctx.fillStyle = '#effdff';
    for (const eye of [-.115, .119]) {
      ctx.beginPath();
      ctx.ellipse(eye, -.224, .05, .058, -.12, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.beginPath();
    ctx.arc(.006, -.133, .044, .13, Math.PI - .13);
    ctx.fill();
  }

  function drawWaterSpirit(ctx, unit, { setup, count = 1, jumpProgress, sprite }) {
    const windup = jumpProgress === undefined ? 0 : Math.max(0, 1 - Math.abs(jumpProgress - .1) / .1);
    const airborne = jumpProgress === undefined ? 0 : Math.sin(Math.PI * Math.max(0, (jumpProgress - .2) / .8));
    const feet = .24;
    const lift = airborne * .64;
    ctx.save();
    ctx.fillStyle = airborne > 0 ? '#08141a91' : '#08141ac2';
    ctx.beginPath();
    ctx.ellipse(unit.x + .5, unit.y + .5 + feet, .29 - airborne * .10, .13 - airborne * .06, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.translate(unit.x + .5, unit.y + .5 + feet - lift);
    ctx.save();
    ctx.scale(1 + windup * .22, 1 - windup * .22);
    drawSpiritBody(ctx, sprite);
    ctx.restore();
    if (!setup) {
      drawHealth(ctx, unit, -.87);
    } else if (count > 1) {
      drawCount(ctx, count, .26, -.57);
    }
    ctx.restore();
  }

  function drawHealth(ctx, unit, y) {
    ctx.fillStyle = '#12202c';
    ctx.fillRect(-.295, y, .59, .105);
    ctx.fillStyle = tones[unit.type].fill;
    ctx.fillRect(-.262, y + .03, .524 * (unit.hp / TYPES[unit.type].maxHp), .044);
  }

  function drawCount(ctx, count, x, y) {
    ctx.fillStyle = '#0e192c';
    ctx.beginPath();
    ctx.arc(x, y, .13, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fff';
    ctx.font = 'bold .15px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(String(count), x, y);
  }

  function drawMarker(ctx, unit, { setup = false, hit = false, count = 1 } = {}) {
    const tone = tones[unit.type];
    ctx.save();
    ctx.translate(unit.x + .5, unit.y + .5);
    ctx.fillStyle = '#08141ac2';
    ctx.beginPath();
    ctx.ellipse(0, .15, .29, .21, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = hit ? '#fff6e4' : tone.fill;
    ctx.strokeStyle = tone.edge;
    ctx.lineWidth = .027;
    ctx.beginPath();
    if (unit.type === 'card') {
      ctx.roundRect(-.24, -.24, .48, .48, .095);
    } else if (unit.type === 'enemy') {
      ctx.arc(0, 0, .243, 0, Math.PI * 2);
    } else {
      ctx.moveTo(0, -.29);
      ctx.lineTo(.29, 0);
      ctx.lineTo(0, .29);
      ctx.lineTo(-.29, 0);
      ctx.closePath();
    }
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = tone.ink;
    ctx.beginPath();
    ctx.roundRect(-.085, -.09, .17, .18, .053);
    ctx.fill();

    if (!setup) drawHealth(ctx, unit, -.391);
    if (count > 1) drawCount(ctx, count, .245, -.21);
    ctx.restore();
  }

  function drawWaterWave(ctx, wave, reducedMotion) {
    const halfWidth = wave.width / 2;
    const trail = Math.min(wave.distance, .76);
    ctx.save();
    ctx.translate(wave.x + .5, wave.y + .5);
    ctx.rotate(Math.atan2(wave.dy, wave.dx));

    // The edges of the crest span the simulated hit corridor.
    const wash = ctx.createLinearGradient(-.76, 0, 0, 0);
    wash.addColorStop(0, '#3dd0f500');
    wash.addColorStop(.56, '#32a3e692');
    wash.addColorStop(1, '#50d9facf');
    ctx.fillStyle = wash;
    ctx.beginPath();
    ctx.moveTo(-.07, -halfWidth);
    ctx.quadraticCurveTo(.07, -halfWidth * .57, 0, 0);
    ctx.quadraticCurveTo(.07, halfWidth * .57, -.07, halfWidth);
    ctx.lineTo(-trail, halfWidth);
    ctx.quadraticCurveTo(-trail * .71, 0, -trail, -halfWidth);
    ctx.closePath();
    ctx.fill();

    ctx.strokeStyle = '#c6f8ff';
    ctx.lineWidth = .055;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(-.07, -halfWidth);
    ctx.quadraticCurveTo(.065, -halfWidth * .6, -.025, -halfWidth * .37);
    ctx.quadraticCurveTo(-.11, 0, -.012, halfWidth * .33);
    ctx.quadraticCurveTo(.09, halfWidth * .66, -.07, halfWidth);
    ctx.stroke();

    if (!reducedMotion && trail > .14) {
      ctx.fillStyle = '#dafcffb8';
      for (let i = 0; i < 7; i++) {
        const phase = (i * .37 + wave.distance * .58) % 1;
        const y = ((i + .5) / 7 * 2 - 1) * halfWidth;
        ctx.beginPath();
        ctx.ellipse(-trail * (.23 + phase * .77), y, .043 - phase * .022, .023, 0, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawSplash(ctx, impact, progress, reducedMotion) {
    const fade = 1 - progress;
    ctx.save();
    ctx.translate(impact.x + .5, impact.y + .5);
    ctx.globalAlpha = fade * .88;
    ctx.fillStyle = '#4accea65';
    ctx.strokeStyle = '#b0f1ff';
    ctx.lineWidth = .055 * fade + .025;
    ctx.beginPath();
    ctx.ellipse(0, 0, .23 + progress * .48, .17 + progress * .34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    if (!reducedMotion) {
      const forward = Math.atan2(impact.dy, impact.dx);
      for (let i = 0; i < 9; i++) {
        const angle = forward + i / 9 * Math.PI * 2;
        const spread = .15 + progress * (.38 + (i % 3) * .144);
        const arc = Math.sin(Math.PI * progress) * (.12 + (i % 3) * .065);
        ctx.fillStyle = i % 2 ? '#87eaff' : '#e2fcff';
        ctx.beginPath();
        ctx.ellipse(Math.cos(angle) * spread, Math.sin(angle) * spread * .72 - arc, .026 + fade * .038, .021 + fade * .016, angle, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  function drawAttack(ctx, effect, tone) {
    const { fromX, fromY, toX, toY, progress } = effect;
    ctx.save();
    ctx.globalAlpha = (1 - progress) * .9;
    ctx.strokeStyle = tone.fill;
    ctx.lineWidth = .046;
    ctx.beginPath();
    ctx.moveTo(fromX + .5, fromY + .5);
    ctx.lineTo(toX + .5, toY + .5);
    ctx.stroke();
    ctx.strokeStyle = tone.edge;
    ctx.lineWidth = .029;
    ctx.beginPath();
    ctx.arc(toX + .5, toY + .5, .21 + progress * .17, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();
  }

  function knockbackStarts(attacks) {
    const starts = new Map();
    for (const attack of attacks) {
      if (attack.kind === 'water-wave' && !starts.has(attack.targetId)) {
        starts.set(attack.targetId, { x: attack.toX, y: attack.toY });
      }
    }
    return starts;
  }

  function interpolatePosition(from, to, progress) {
    return {
      x: from.x + (to.x - from.x) * progress,
      y: from.y + (to.y - from.y) * progress,
    };
  }

  function create(canvas) {
    const ctx = canvas.getContext('2d');
    const terrain = document.createElement('canvas');
    const terrainCtx = terrain.getContext('2d');
    const motion = root.matchMedia?.('(prefers-reduced-motion: reduce)');
    let waterSpiritSprite = null;

    function setWaterSpiritSprite(image) {
      const width = image?.naturalWidth ?? image?.width;
      const height = image?.naturalHeight ?? image?.height;
      waterSpiritSprite = width > 0 && height > 0 ? image : null;
    }

    function resize() {
      const pixelRatio = Math.min(devicePixelRatio || 1, 2);
      const width = Math.max(1, Math.round(canvas.clientWidth * pixelRatio));
      const height = Math.max(1, Math.round(canvas.clientHeight * pixelRatio));
      if (terrain.width === width && terrain.height === height && canvas.width === width && canvas.height === height) return;
      canvas.width = terrain.width = width;
      canvas.height = terrain.height = height;
      terrainCtx.setTransform(width / COLS, 0, 0, height / ROWS, 0, 0);
      drawTerrain(terrainCtx);
    }

    function begin() {
      resize();
      ctx.setTransform(1, 0, 0, 1, 0, 0);
      ctx.drawImage(terrain, 0, 0);
      ctx.setTransform(canvas.width / COLS, 0, 0, canvas.height / ROWS, 0, 0);
    }

    function setup(placements, side) {
      begin();
      ctx.fillStyle = '#0e1a254d';
      const blockedBank = side === 'enemy' ? RIVER_ROWS.at(-1) + 1 : 0;
      ctx.fillRect(0, blockedBank, COLS, RIVER_ROWS[0]);
      const slots = new Map();
      for (const placement of placements) {
        const tile = placement.y * COLS + placement.x;
        const stack = slots.get(tile) || [];
        stack.push(placement);
        slots.set(tile, stack);
      }
      for (const stack of slots.values()) {
        const unit = stack.at(-1);
        const options = { setup: true, count: stack.length, sprite: waterSpiritSprite };
        if (unit.type === WATER_SPIRIT) drawWaterSpirit(ctx, unit, options);
        else drawMarker(ctx, unit, options);
      }
    }

    function playback(frames, timeMs, types) {
      begin();
      const index = Math.min(frames.length - 1, Math.floor(timeMs / STEP_MS));
      const frame = frames[index];
      const next = frames[index + 1];
      const progress = (timeMs % STEP_MS) / STEP_MS;
      const recentFrames = frames.slice(Math.max(0, index - Math.ceil(SPLASH_MS / STEP_MS)), index + 1);
      const effects = [];
      const splashes = [];
      for (const recent of recentFrames) {
        const age = timeMs - recent.timeMs;
        if (age < EFFECT_MS) effects.push(...recent.attacks.map(attack => ({ ...attack, progress: age / EFFECT_MS })));
        if (age < SPLASH_MS) splashes.push(...recent.impacts.map(impact => ({ impact, progress: age / SPLASH_MS })));
      }
      const hitIds = new Set(effects.map(effect => effect.targetId));
      const nextUnits = new Map(next?.units.map(unit => [unit.id, unit]));
      const currentKnockback = knockbackStarts(frame.attacks);
      const nextKnockback = knockbackStarts(next?.attacks ?? []);
      const jumps = new Map(frame.jumps.map(jump => [jump.id, jump]));
      const nextImpacts = new Map(next?.impacts.map(impact => [impact.id, impact]));
      const nextWaves = new Map(next?.waves.map(wave => [wave.id, wave]));
      const reducedMotion = motion?.matches ?? false;

      for (const wave of frame.waves) {
        const following = nextWaves.get(wave.id);
        const movingWave = following ? {
          ...wave,
          ...interpolatePosition(wave, following, progress),
          distance: wave.distance + (following.distance - wave.distance) * progress,
        } : wave;
        drawWaterWave(ctx, movingWave, reducedMotion);
      }

      for (const unit of frame.units) {
        const jump = jumps.get(unit.id);
        const from = currentKnockback.get(unit.id) ?? unit;
        const to = nextKnockback.get(unit.id) ?? nextUnits.get(unit.id) ?? nextImpacts.get(unit.id) ?? unit;
        const marker = { ...unit, ...interpolatePosition(from, to, progress) };
        if (unit.type === WATER_SPIRIT) {
          const jumpProgress = jump ? (timeMs - jump.startedAtMs) / (jump.landsAtMs - jump.startedAtMs) : undefined;
          drawWaterSpirit(ctx, marker, { jumpProgress, sprite: waterSpiritSprite });
        } else {
          drawMarker(ctx, marker, { hit: hitIds.has(unit.id) });
        }
      }
      for (const { impact, progress } of splashes) drawSplash(ctx, impact, progress, reducedMotion);
      for (const effect of effects) {
        if (effect.kind === 'water-impact' || effect.kind === 'water-wave') continue;
        drawAttack(ctx, effect, tones[types.get(effect.fromId)]);
      }
      return frame;
    }

    return { setup, playback, setWaterSpiritSprite };
  }

  root.ArenaBoard = Object.freeze({ create });
})(globalThis);
