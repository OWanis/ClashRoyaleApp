(function () {
  'use strict';

  const { ArenaModel: model, ArenaBoard } = globalThis;
  const {
    COLS, ROWS, DURATION_MS, STEP_MS, MAX_UNITS, MAX_SPAWN_MS, TYPES,
    WATER_SPIRIT_DEFAULTS, WATER_SPIRIT_LIMITS, validateWaterSpiritOptions,
    validateScenario, isPlacementTile, simulate,
  } = model;
  const storageKey = 'clash-meta-lab:arena-draft:v1';
  const waterStorageKey = 'clash-meta-lab:water-spirit-options:v1';
  const waterSpirit = 'water-spirit';
  const markerClass = { [waterSpirit]: 'water-mark', card: 'card-mark', enemy: 'enemy-mark', ranged: 'ranged-mark' };
  const byId = id => document.getElementById(id);
  const grid = byId('board-grid');
  const boardNode = byId('board');
  const board = ArenaBoard.create(byId('arena'));
  const spawnTime = byId('spawn-time');
  const setupControls = byId('setup-controls');
  const waterControls = byId('water-controls');
  const waterPreset = byId('water-preset');
  const undoPreset = byId('undo-preset');
  const waterResults = byId('water-results');
  const spriteFile = byId('sprite-file');
  const spriteStatus = byId('sprite-status');
  const waterFields = {
    waveWidth: byId('wave-width'),
    waveDamage: byId('wave-damage'),
    knockback: byId('wave-knockback'),
  };
  const unitChoices = [...byId('unit-options').querySelectorAll('button[data-unit]')];
  const practice = byId('practice');
  const placementsList = byId('placements');
  const clear = byId('clear');
  const run = byId('run');
  const playPause = byId('play-pause');
  const replay = byId('replay');
  const editSetup = byId('edit-setup');
  const seek = byId('timeline');
  const mode = byId('arena-mode');
  const message = byId('run-events');
  const timeReadout = byId('time-readout');
  const cells = [];
  const arrows = { ArrowRight: [1, 0], ArrowLeft: [-1, 0], ArrowDown: [0, 1], ArrowUp: [0, -1] };

  let placements = readDraft();
  let previousPlacements = null;
  let selected = waterSpirit;
  let tabbableTile;
  let frames = null;
  let hitTotals;
  let unitTypes;
  let timeMs = 0;
  let playing = false;
  let requestId = 0;
  let playbackStartedAt = 0;
  let spriteRevision = 0;

  function readDraft() {
    try {
      const stored = JSON.parse(localStorage.getItem(storageKey));
      if (validateScenario(stored).length === 0) {
        return stored.map(({ id, type, x, y, spawnMs }) => ({ id, type, x, y, spawnMs }));
      }
    } catch {
      // An invalid or inaccessible draft should never prevent setting up a test.
    }
    return [];
  }

  function saveDraft(value = placements, key = storageKey) {
    try {
      localStorage.setItem(key, JSON.stringify(value));
    } catch {
      byId('draft-note').textContent = 'Browser storage is unavailable. This setup will last until you reload the page.';
    }
  }

  function waterSettings() {
    return Object.fromEntries(Object.entries(waterFields).map(([key, input]) => [key, input.valueAsNumber]));
  }

  function setUpWaterSettings() {
    let saved = null;
    try {
      saved = JSON.parse(localStorage.getItem(waterStorageKey));
    } catch {
      // Built-in test values apply when the previous settings cannot be read.
    }
    const settings = saved && validateWaterSpiritOptions(saved).length === 0
      ? { ...WATER_SPIRIT_DEFAULTS, ...saved }
      : WATER_SPIRIT_DEFAULTS;
    for (const [key, input] of Object.entries(waterFields)) {
      const { min, max, step } = WATER_SPIRIT_LIMITS[key];
      Object.assign(input, { min, max, step, value: settings[key] });
      input.addEventListener('change', () => {
        if (Object.values(waterFields).every(field => field.validity.valid)) {
          saveDraft(waterSettings(), waterStorageKey);
        }
      });
    }
  }

  function refreshBoard() {
    if (frames) displayFrame();
    else board.setup(placements, TYPES[selected].side);
  }

  function setMessage(text) {
    if (message.textContent !== text) message.textContent = text;
  }

  function tileLabel(x, y) {
    return `${String.fromCharCode(65 + x)}${y + 1}`;
  }

  function setTabbable(tile) {
    if (tabbableTile) tabbableTile.tabIndex = -1;
    tile.tabIndex = 0;
    tabbableTile = tile;
  }

  function syncGrid() {
    const side = TYPES[selected].side;
    for (const cell of cells) {
      const x = Number(cell.dataset.x);
      const y = Number(cell.dataset.y);
      const available = isPlacementTile(side, x, y);
      const occupants = placements.filter(placement => placement.x === x && placement.y === y);
      cell.dataset.available = String(available);
      cell.setAttribute('aria-disabled', String(!available));
      cell.setAttribute('aria-label', [
        `Tile ${tileLabel(x, y)}`,
        ...occupants.map(placement => `${TYPES[placement.type].label} at ${placement.spawnMs / 1000} seconds`),
      ].join(', '));
    }
    if (tabbableTile?.dataset.available !== 'true') {
      setTabbable(cells.find(cell => cell.dataset.available === 'true'));
    }
  }

  function addPlacement(x, y) {
    if (frames || !isPlacementTile(TYPES[selected].side, x, y)) return;
    if (placements.length >= MAX_UNITS) {
      setMessage(`This test has ${MAX_UNITS} deployments. Remove a unit to add another.`);
      return;
    }
    if (!spawnTime.reportValidity()) return;

    let id = 1;
    while (placements.some(placement => String(placement.id) === String(id))) id++;
    const spawnMs = Math.round(spawnTime.valueAsNumber * 1000);
    const placement = { id, type: selected, x, y, spawnMs };
    placements = [...placements, placement];
    saveDraft();
    renderSetup(`${TYPES[selected].label} placed on ${tileLabel(x, y)} at ${spawnMs / 1000} s.`);
  }

  function placementRow(placement) {
    const type = TYPES[placement.type];
    const label = `${type.label} on ${tileLabel(placement.x, placement.y)}`;
    const row = document.createElement('li');
    const name = document.createElement('div');
    name.className = 'placement-name';
    const marker = document.createElement('span');
    marker.className = `unit-mark ${markerClass[placement.type]}`;
    marker.setAttribute('aria-hidden', 'true');
    const nameText = document.createElement('span');
    nameText.textContent = type.label;
    const coordinate = document.createElement('small');
    coordinate.textContent = `Tile ${tileLabel(placement.x, placement.y)}`;
    nameText.append(coordinate);
    name.append(marker, nameText);

    const time = document.createElement('label');
    time.className = 'time-input';
    const input = document.createElement('input');
    input.type = 'number';
    input.min = spawnTime.min;
    input.max = spawnTime.max;
    input.step = spawnTime.step;
    input.inputMode = 'decimal';
    input.value = placement.spawnMs / 1000;
    input.required = true;
    input.disabled = Boolean(frames);
    input.setAttribute('aria-label', `Spawn time for ${label} in seconds`);
    input.addEventListener('change', () => {
      if (!input.reportValidity()) {
        input.value = placement.spawnMs / 1000;
        setMessage(`Enter a spawn time from 0 to ${MAX_SPAWN_MS / 1000} seconds in tenths of a second.`);
        return;
      }
      placement.spawnMs = Math.round(input.valueAsNumber * 1000);
      saveDraft();
      syncGrid();
      setMessage(`${label} now spawns at ${input.value} s.`);
    });
    const seconds = document.createElement('span');
    seconds.textContent = 's';
    seconds.setAttribute('aria-hidden', 'true');
    time.append(input, seconds);

    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = '×';
    remove.className = 'remove-unit';
    remove.disabled = Boolean(frames);
    remove.setAttribute('aria-label', `Remove ${label}`);
    remove.addEventListener('click', () => {
      const index = placements.indexOf(placement);
      placements = placements.filter(entry => entry !== placement);
      saveDraft();
      renderSetup(`${label} removed.`);
      const neighbors = placementsList.querySelectorAll('.remove-unit');
      (neighbors[Math.min(index, neighbors.length - 1)] || practice).focus();
    });
    row.append(name, time, remove);
    return row;
  }

  function renderDeployments() {
    byId('placement-count').textContent = `${placements.length} placed`;
    byId('empty-placements').hidden = placements.length > 0;
    clear.hidden = placements.length === 0;
    clear.disabled = Boolean(frames);
    practice.disabled = placements.length > 0;
    undoPreset.hidden = previousPlacements === null;
    placementsList.replaceChildren(...placements.map(placementRow));
  }

  function renderSetup(status) {
    syncGrid();
    renderDeployments();
    board.setup(placements, TYPES[selected].side);
    const hasCard = placements.some(({ type }) => TYPES[type].side === 'friendly');
    const hasEnemy = placements.some(({ type }) => TYPES[type].side === 'enemy');
    run.disabled = !(hasCard && hasEnemy);
    setMessage(status ?? (run.disabled ? 'Place a friendly unit and an enemy to start.' : 'Ready to run.'));
  }

  function buildGrid() {
    const fragment = document.createDocumentFragment();
    for (let y = 0; y < ROWS; y++) {
      for (let x = 0; x < COLS; x++) {
        const button = document.createElement('button');
        button.type = 'button';
        button.className = 'tile';
        button.dataset.x = x;
        button.dataset.y = y;
        button.tabIndex = -1;
        button.addEventListener('focus', () => setTabbable(button));
        button.addEventListener('click', () => addPlacement(x, y));
        button.addEventListener('keydown', event => {
          if (!Object.hasOwn(arrows, event.key)) return;
          event.preventDefault();
          const [dx, dy] = arrows[event.key];
          const nx = x + dx;
          const ny = y + dy;
          if (nx >= 0 && nx < COLS && ny >= 0 && ny < ROWS) cells[ny * COLS + nx].focus();
        });
        cells.push(button);
        fragment.append(button);
      }
    }
    grid.append(fragment);
  }

  function showRunControls(active) {
    run.hidden = active;
    playPause.hidden = !active;
    replay.hidden = !active;
    editSetup.hidden = !active;
    grid.hidden = active;
    setupControls.disabled = active;
    waterControls.disabled = active;
    seek.disabled = !active;
    waterResults.hidden = !active || !placements.some(({ type }) => type === waterSpirit);
    renderDeployments();
  }

  function countHits(replayFrames) {
    const totals = { hits: 0, impacts: 0, waves: 0, pushes: 0 };
    return replayFrames.map(({ attacks }) => {
      totals.hits += attacks.length;
      for (const attack of attacks) {
        if (attack.kind === 'water-impact') totals.impacts++;
        if (attack.kind !== 'water-wave') continue;
        totals.waves++;
        if (Math.hypot(attack.pushedX - attack.toX, attack.pushedY - attack.toY) > 0.001) totals.pushes++;
      }
      return { ...totals };
    });
  }

  function displayFrame() {
    const frame = board.playback(frames, timeMs, unitTypes);
    seek.value = frame.timeMs;
    timeReadout.value = `${(frame.timeMs / 1000).toFixed(1)} / ${DURATION_MS / 1000} s`;
    seek.setAttribute('aria-valuetext', `${(frame.timeMs / 1000).toFixed(2)} of ${DURATION_MS / 1000} seconds`);
    const friendly = frame.units.filter(({ type }) => TYPES[type].side === 'friendly').length;
    const enemy = frame.units.length - friendly;
    const { hits, impacts, waves, pushes } = hitTotals[frame.timeMs / STEP_MS];
    setMessage(`${friendly} friendly and ${enemy} enemy on the field · ${hits} ${hits === 1 ? 'hit' : 'hits'} landed`);
    if (!waterResults.hidden) {
      const text = `${impacts} impact ${impacts === 1 ? 'hit' : 'hits'} · ${waves} wave ${waves === 1 ? 'hit' : 'hits'} · ${pushes} ${pushes === 1 ? 'push' : 'pushes'}`;
      if (waterResults.textContent !== text) waterResults.textContent = text;
    }
  }

  function setPlaybackState(label, state) {
    mode.textContent = label;
    mode.dataset.mode = state;
    playPause.textContent = playing ? 'Pause' : 'Play';
  }

  function pause() {
    playing = false;
    cancelAnimationFrame(requestId);
    setPlaybackState(timeMs >= DURATION_MS ? 'Complete' : 'Paused', 'paused');
  }

  function advance(now) {
    if (!playing) return;
    timeMs = Math.max(0, Math.min(DURATION_MS, now - playbackStartedAt));
    displayFrame();
    if (timeMs === DURATION_MS) {
      pause();
      return;
    }
    requestId = requestAnimationFrame(advance);
  }

  function startPlayback() {
    cancelAnimationFrame(requestId);
    playing = true;
    playbackStartedAt = performance.now() - timeMs;
    setPlaybackState('Running', 'running');
    displayFrame();
    requestId = requestAnimationFrame(advance);
  }

  function pickUnit(type) {
    selected = type;
    for (const choice of unitChoices) choice.setAttribute('aria-pressed', String(choice.dataset.unit === type));
    syncGrid();
    refreshBoard();
  }

  for (const button of unitChoices) {
    button.addEventListener('click', () => pickUnit(button.dataset.unit));
  }

  practice.addEventListener('click', () => {
    placements = [
      { id: 1, type: 'card', x: 2, y: 7, spawnMs: 0 },
      { id: 2, type: 'enemy', x: 2, y: 2, spawnMs: 0 },
      { id: 3, type: 'ranged', x: 3, y: 1, spawnMs: 2500 },
    ];
    saveDraft();
    renderSetup('Practice setup loaded. Change the spawn times or run the test.');
    run.focus();
  });

  byId('load-water-preset').addEventListener('click', () => {
    const preset = waterPreset.value;
    const support = {
      aligned: { x: 2, y: 1, spawnMs: 0 },
      spread: { x: 5, y: 1, spawnMs: 0 },
      late: { x: 2, y: 1, spawnMs: 2000 },
    }[preset];
    if (previousPlacements === null) previousPlacements = placements.map(placement => ({ ...placement }));
    placements = [
      { id: 1, type: waterSpirit, x: 2, y: 6, spawnMs: 0 },
      { id: 2, type: 'enemy', x: 2, y: 3, spawnMs: 0 },
      { id: 3, type: 'ranged', ...support },
    ];
    pickUnit(waterSpirit);
    spawnTime.value = 0;
    saveDraft();
    const label = waterPreset.selectedOptions[0].textContent;
    renderSetup(`${label} loaded. Run the test or adjust deployments.`);
  });

  undoPreset.addEventListener('click', () => {
    placements = previousPlacements;
    previousPlacements = null;
    saveDraft();
    renderSetup('Previous setup restored.');
    byId('load-water-preset').focus();
  });

  spriteFile.addEventListener('change', async () => {
    const file = spriteFile.files[0];
    if (!file) return;
    const revision = ++spriteRevision;
    if (file.size > 8 * 1024 * 1024) {
      spriteStatus.textContent = 'Choose a PNG smaller than 8 MB.';
      spriteFile.value = '';
      return;
    }
    const url = URL.createObjectURL(file);
    const image = new Image();
    try {
      const signature = new Uint8Array(await file.slice(0, 8).arrayBuffer());
      if (signature.join(',') !== '137,80,78,71,13,10,26,10') throw new Error('PNG signature required');
      image.src = url;
      await image.decode();
      if (Math.max(image.naturalWidth, image.naturalHeight) > 4096) throw new Error('Sprite dimensions exceeded');
      if (revision !== spriteRevision) return;
      board.setWaterSpiritSprite(image);
      refreshBoard();
      spriteStatus.textContent = 'Sprite loaded for this tab.';
    } catch {
      if (revision !== spriteRevision) return;
      spriteStatus.textContent = 'Choose a valid PNG up to 4096 pixels per side.';
      spriteFile.value = '';
    } finally {
      URL.revokeObjectURL(url);
    }
  });

  clear.addEventListener('click', () => {
    placements = [];
    saveDraft();
    renderSetup('Deployments cleared. Select a unit to place.');
    practice.focus();
  });

  run.addEventListener('click', () => {
    const hasWaterSpirit = placements.some(({ type }) => type === waterSpirit);
    if (hasWaterSpirit) {
      const invalidField = Object.values(waterFields).find(field => !field.validity.valid);
      if (invalidField) {
        invalidField.closest('details').open = true;
        invalidField.reportValidity();
        return;
      }
    }
    frames = simulate(placements, hasWaterSpirit ? waterSettings() : undefined);
    unitTypes = new Map(placements.map(({ id, type }) => [id, type]));
    hitTotals = countHits(frames);
    timeMs = 0;
    showRunControls(true);
    startPlayback();
    playPause.focus();
  });

  playPause.addEventListener('click', () => {
    if (playing) {
      pause();
    } else {
      if (timeMs >= DURATION_MS) timeMs = 0;
      startPlayback();
    }
  });

  replay.addEventListener('click', () => {
    timeMs = 0;
    startPlayback();
  });

  editSetup.addEventListener('click', () => {
    pause();
    frames = null;
    timeMs = 0;
    seek.value = 0;
    seek.removeAttribute('aria-valuetext');
    timeReadout.value = '0.0 s';
    showRunControls(false);
    setPlaybackState('Setup', 'setup');
    renderSetup();
    unitChoices.find(button => button.dataset.unit === selected).focus();
  });

  seek.addEventListener('input', () => {
    timeMs = seek.valueAsNumber;
    pause();
    displayFrame();
  });

  document.addEventListener('visibilitychange', () => {
    if (document.hidden && playing) pause();
  });

  spawnTime.required = true;
  spawnTime.max = MAX_SPAWN_MS / 1000;
  seek.max = DURATION_MS;
  seek.step = STEP_MS;
  setUpWaterSettings();
  buildGrid();
  renderSetup();
  new ResizeObserver(refreshBoard).observe(boardNode);
})();
