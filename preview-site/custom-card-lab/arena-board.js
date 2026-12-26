(function (root) {
  'use strict';

  const { COLS, ROWS, RIVER_ROWS, BRIDGE_COLS, TYPES, STEP_MS } = root.ArenaModel;
  const EFFECT_MS = 180;
  const tones = {
    card: { fill: '#91dff0', edge: '#d3f8ff', ink: '#245268' },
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

    if (!setup) {
      ctx.fillStyle = '#12202c';
      ctx.fillRect(-.295, -.391, .59, .105);
      ctx.fillStyle = tone.fill;
      ctx.fillRect(-.262, -.361, .524 * (unit.hp / TYPES[unit.type].maxHp), .044);
    }
    if (count > 1) {
      ctx.fillStyle = '#0e192c';
      ctx.beginPath();
      ctx.arc(.245, -.21, .13, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#fff';
      ctx.font = 'bold .15px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(count), .245, -.209);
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

  function create(canvas) {
    const ctx = canvas.getContext('2d');
    const terrain = document.createElement('canvas');
    const terrainCtx = terrain.getContext('2d');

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
      for (const stack of slots.values()) drawMarker(ctx, stack.at(-1), { setup: true, count: stack.length });
    }

    function playback(frames, timeMs, types) {
      begin();
      const index = Math.min(frames.length - 1, Math.floor(timeMs / STEP_MS));
      const frame = frames[index];
      const next = frames[index + 1];
      const progress = (timeMs % STEP_MS) / STEP_MS;
      const effects = frames.slice(Math.max(0, index - Math.ceil(EFFECT_MS / STEP_MS)), index + 1)
        .flatMap(({ timeMs: attackTime, attacks }) => attacks.map(attack => ({ ...attack, progress: (timeMs - attackTime) / EFFECT_MS })))
        .filter(effect => effect.progress < 1);
      const hitIds = new Set(effects.map(effect => effect.targetId));
      const nextUnits = new Map(next?.units.map(unit => [unit.id, unit]));
      for (const unit of frame.units) {
        const following = nextUnits.get(unit.id);
        const marker = following ? {
          ...unit,
          x: unit.x + (following.x - unit.x) * progress,
          y: unit.y + (following.y - unit.y) * progress,
        } : unit;
        drawMarker(ctx, marker, { hit: hitIds.has(unit.id) });
      }
      for (const effect of effects) drawAttack(ctx, effect, tones[types.get(effect.fromId)]);
      return frame;
    }

    return { setup, playback };
  }

  root.ArenaBoard = Object.freeze({ create });
})(globalThis);
