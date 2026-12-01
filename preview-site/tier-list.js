import { CHAOS_MODIFIERS, CHAOS_SOURCE, CHAOS_CATALOG_SOURCE } from './tier-list-data.js';
import { CLASSIC_AVAILABILITY } from './tier-list-availability-data.js';
import { CLASSIC_SEASONS } from './tier-list-seasons.js';
import { availabilityAt, normalizeAvailability } from './tier-list-availability.js';
import { TIERS, RARITIES, MODES, emptyRankings, rankOf, validateRankings, validateTiers, tierColor, tierDescription, moveCard, relatedRanks, buildItems } from './tier-list-model.js';
import { createTierArchive } from './tier-list-archive.js';
import { createTierConfig } from './tier-list-config.js';
import { exportTierListPng } from './tier-list-export.js';

const icons = {
  new: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 8v8m-4-4h8"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  cards: '<rect x="8" y="4" width="12" height="16" rx="2"/><path d="M5 17 3 7a2 2 0 0 1 2-2m9 3 3 4-3 4-3-4 3-4Z"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8m-9 5h4"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  save: '<path d="M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M7 3v6h10V3m0 18v-7H7v7"/>',
  undo: '<path d="M8 5 3 10l5 5M20 19v-2a7 7 0 0 0-7-7H3"/>',
  redo: '<path d="m16 5 5 5-5 5M4 19v-2a7 7 0 0 1 7-7h10"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm9 9-9 5-9-5m18 4-9 5-9-5"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.5 6.2M3 12V5m0 7h7m2-5v5l3 2"/>',
  name: '<path d="M4 7V4h16v3m-8-3v16m-4 0h8"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  edit: '<path d="m14 5 5 5M4 20l1-5L16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 2Z"/>',
  monochrome: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

const DRAFT_KEY = 'clash-meta-lab:tier-list-drafts:v1';
const FORM_FILTERS = [
  { id: 'all', label: 'All forms' }, { id: 'base', label: 'Cards' },
  { id: 'evolution', label: 'Evolutions' }, { id: 'hero', label: 'Heroes' },
  { id: 'champion', label: 'Champions' }, { id: 'tower_troop', label: 'Tower Troops' },
];
const DEFAULT_FILTER = { type: 'all', sort: 'az', query: '' };
const dateFormatter = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });
const formatDate = date => dateFormatter.format(new Date(date + 'T00:00:00Z'));
const collator = new Intl.Collator('en', { sensitivity: 'base', numeric: true });
const $ = id => document.getElementById(id);
const el = (tag, className, content) => {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (content !== undefined) node.textContent = content;
  return node;
};

function setPressed(node, value) {
  node.setAttribute('aria-pressed', String(value));
}

function injectIcons() {
  for (const node of document.querySelectorAll('[data-icon]')) {
    node.setAttribute('aria-hidden', 'true');
    node.innerHTML = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">' + icons[node.dataset.icon] + '</svg>';
  }
}

function readDraft() {
  try {
    return JSON.parse(localStorage.getItem(DRAFT_KEY)) ?? {};
  } catch {
    return {};
  }
}

function cardArt(item, priority = false) {
  const art = el('span', 'tier-card-art');
  if (item.image) {
    const image = el('img');
    image.src = item.image;
    image.alt = '';
    image.draggable = false;
    image.loading = priority ? 'eager' : 'lazy';
    image.decoding = 'async';
    art.append(image);
  } else {
    art.append(el('span', 'tier-card-initial', item.name[0]));
  }
  return art;
}

function cardTile(item, inPool = false) {
  const tile = el('button', 'tier-card');
  tile.type = 'button';
  tile.dataset.card = item.id;
  tile.dataset.category = item.category;
  tile.style.setProperty('--card-accent', item.color);
  const modifier = Object.hasOwn(item, 'description');
  tile.setAttribute('aria-label', [item.name, item.detail, modifier ? item.label : ''].filter(Boolean).join(' · '));
  const release = CLASSIC_AVAILABILITY[item.id];
  if (release) {
    const label = release.availableBy === release.notBefore ? 'First available ' : 'Available by ';
    tile.title = label + formatDate(release.availableBy) + ' · ' + release.basis;
  }
  setPressed(tile, false);
  const art = cardArt(item, !inPool);
  if (!modifier && item.detail && item.category !== 'evolution') {
    const emblem = el('span', 'tier-card-emblem');
    emblem.setAttribute('aria-hidden', 'true');
    art.append(emblem);
  }
  if (!modifier && item.elixir !== null) {
    const cost = el('span', 'tier-card-elixir', String(item.elixir));
    cost.setAttribute('aria-hidden', 'true');
    art.append(cost);
  }
  const caption = el('span', 'tier-card-caption', item.name);
  if (item.detail) caption.append(el('small', '', item.detail));
  tile.append(art, caption);
  return tile;
}

function buildTierRow(tier) {
  const row = el('div', 'tier-rank-row');
  row.dataset.drop = tier.id;
  const grade = el('button', 'tier-rank-letter');
  grade.type = 'button';
  const description = el('span', 'tier-rank-description');
  description.hidden = true;
  grade.append(el('span', 'tier-rank-label', tier.label), description);
  grade.setAttribute('aria-label', 'Place selected card in ' + tier.label + ' tier');

  const markers = el('span', 'tier-cross-marks');
  for (const rarity of RARITIES) {
    const marker = el('span', 'tier-cross-mark', rarity.label);
    marker.dataset.rarity = rarity.id;
    marker.style.setProperty('--mark-accent', rarity.color);
    marker.setAttribute('aria-hidden', 'true');
    markers.append(marker);
  }
  grade.append(markers);
  const body = el('div', 'tier-rank-body');
  body.append(el('div', 'tier-rank-columns'));
  row.append(grade, body);
  return row;
}

function filterButtons(container, options, onChoose) {
  for (const option of options) {
    const button = el('button', 'tier-filter', option.label);
    button.type = 'button';
    button.dataset.filter = option.id;
    if (option.color) {
      button.style.setProperty('--filter-accent', option.color);
      button.prepend(el('span', 'tier-gem'));
    }
    button.addEventListener('click', () => onChoose(option.id));
    container.append(button);
  }
}

function recentMoveLabel(move) {
  if (move.label) return move.label;
  if (move.reordered) return 'Reordered in ' + move.to;
  return [move.from ?? 'Pool', move.to ?? 'Pool'].join(' → ');
}

function start(catalog) {
  const items = buildItems(catalog, CHAOS_MODIFIERS);
  const index = Object.fromEntries(Object.entries(items).map(([mode, cards]) => [mode, new Map(cards.map(card => [card.id, card]))]));
  const validIds = Object.fromEntries(Object.entries(index).map(([mode, cards]) => [mode, new Set(cards.keys())]));
  const persisted = readDraft();
  const edits = Object.fromEntries(Object.keys(MODES).map(mode => {
    const draft = persisted[mode];
    const tiers = mode === 'chaos' ? validateTiers(draft?.tiers) : TIERS;
    return [mode, {
      rankings: validateRankings(draft?.rankings, validIds[mode], tiers), tiers,
      title: typeof draft?.title === 'string' ? draft.title : '',
      past: [], future: [],
    }];
  }));
  const filters = {
    chaos: { ...DEFAULT_FILTER, category: 'epic' },
    classic: { ...DEFAULT_FILTER, category: 'all' },
  };
  let classicAvailability = normalizeAvailability(persisted.classic?.availability);
  let choosingDate = false;
  const flags = {
    names: persisted.names === true,
    history: persisted.history === true,
    cross: persisted.cross === true,
    monochrome: persisted.monochrome === true,
  };
  let mode = persisted.mode === 'classic' ? 'classic' : 'chaos';
  let picked = null;
  let gesture = null;
  let suppressClick = false;
  let statusTimer;
  let dropTarget;
  const board = $('tier-board');
  const pool = $('tier-pool-items');
  const detail = $('tier-detail');
  const workspace = $('tier-workspace');
  const historyPanel = $('tier-move-history');
  let rows = new Map();
  let renderedTiers;
  const placement = $('tier-placement-hint');
  placement.textContent = 'Drag into a tier or select a card and choose a tier label.';
  const picker = $('tier-picker');
  const pickerLabel = el('span', 'tier-picker-card');
  const pickerGrades = el('div', 'tier-picker-grades');
  const returnButton = el('button', 'tier-link', 'Return to pool');
  returnButton.type = 'button';
  returnButton.hidden = true;
  const cancelPick = el('button', 'tier-button tier-icon-button', '×');
  cancelPick.type = 'button';
  cancelPick.setAttribute('aria-label', 'Cancel card selection');
  cancelPick.addEventListener('click', () => {
    workspace.querySelector('[data-card="' + CSS.escape(picked) + '"]')?.focus({ preventScroll: true });
    setPicked(null);
  });
  picker.append(pickerLabel, pickerGrades, returnButton, cancelPick);

  const status = (message, urgent = false) => {
    const box = $('tier-status');
    clearTimeout(statusTimer);
    box.textContent = message;
    box.classList.add('is-visible');
    statusTimer = setTimeout(() => box.classList.remove('is-visible'), urgent ? 7000 : 3100);
  };

  function persist() {
    const drafts = Object.fromEntries(Object.entries(edits).map(([key, edit]) => [key, {
      rankings: edit.rankings, title: edit.title,
      ...(key === 'chaos' ? { tiers: edit.tiers } : { availability: classicAvailability }),
    }]));
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ ...flags, ...drafts, mode }));
    } catch {
      status('Draft changes could not be stored in this browser.', true);
    }
  }

  const archive = createTierArchive({
    root: $('tier-archive-root'), tiers: TIERS,
    getState: () => ({
      mode, title: edits[mode].title, rankings: visibleRankings(mode), tiers: edits[mode].tiers, items: items[mode],
      availability: mode === 'classic' ? classicAvailability : null,
    }),
    onSave: snapshot => {
      edits[mode].title = snapshot.title;
      updateSummary();
      persist();
    },
    onLoad: snapshot => {
      setPicked(null);
      mode = snapshot.mode;
      const tiers = mode === 'chaos' ? validateTiers(snapshot.tiers) : TIERS;
      const next = validateRankings(snapshot.rankings, validIds[mode], tiers);
      const availability = mode === 'classic' ? normalizeAvailability(snapshot.availability) : undefined;
      record(next, { label: 'Loaded ' + snapshot.title }, { title: snapshot.title, tiers, availability });
      render();
      persist();
      status('Loaded ' + snapshot.title);
    },
    onStatus: status,
  });

  const tierConfig = createTierConfig({
    root: $('tier-config-root'),
    onApply: rawTiers => {
      const tiers = validateTiers(rawTiers);
      const edit = edits.chaos;
      if (JSON.stringify(tiers) === JSON.stringify(edit.tiers)) return;
      const rankings = validateRankings(edit.rankings, validIds.chaos, tiers);
      setPicked(null);
      record(rankings, { label: 'Edited tiers' }, { tiers });
      renderRankings();
      persist();
      status('Tiers updated.');
    },
  });

  function record(rankings, move, { title = edits[mode].title, tiers = edits[mode].tiers, availability } = {}) {
    const edit = edits[mode];
    const entry = { rankings: edit.rankings, title: edit.title, tiers: edit.tiers, move };
    if (availability !== undefined) {
      entry.availability = classicAvailability;
      classicAvailability = availability;
      choosingDate = false;
    }
    edit.past.push(entry);
    edit.rankings = rankings;
    edit.title = title;
    edit.tiers = tiers;
    edit.future = [];
  }

  function stepHistory(direction) {
    const edit = edits[mode];
    const source = direction === 'undo' ? edit.past : edit.future;
    const target = direction === 'undo' ? edit.future : edit.past;
    const entry = source.pop();
    if (!entry) return;
    const previous = { rankings: edit.rankings, title: edit.title, tiers: edit.tiers, move: entry.move };
    if (Object.hasOwn(entry, 'availability')) {
      previous.availability = classicAvailability;
      classicAvailability = entry.availability;
      choosingDate = false;
    }
    target.push(previous);
    edit.rankings = entry.rankings;
    edit.title = entry.title;
    edit.tiers = entry.tiers;
    setPicked(null);
    renderRankings();
    persist();
    const item = index[mode].get(entry.move.id);
    const change = item?.name ?? entry.move.label;
    status(change + (direction === 'undo' ? ' · Undone' : ' · Redone'));
  }

  function updatePlacement() {
    const item = picked ? index[mode].get(picked) : null;
    if (item) pickerLabel.textContent = item.name;
    returnButton.hidden = !item || rankOf(edits[mode].rankings, item.id) === null;
    picker.inert = !item;
    picker.classList.toggle('is-open', Boolean(item));
    workspace.classList.toggle('has-pick', Boolean(item));
  }

  function tierLabel(id) {
    return edits[mode].tiers.find(tier => tier.id === id)?.label ?? null;
  }

  function updateCrossMarks() {
    const item = index[mode].get(gesture?.active ? gesture.card : picked);
    const related = mode === 'chaos' && flags.cross ? relatedRanks(edits.chaos.rankings, item, items.chaos) : [];
    for (const [tier, row] of rows) {
      for (const marker of row.querySelectorAll('.tier-cross-mark')) {
        const rank = related.find(other => other.tier === tier && other.id === marker.dataset.rarity);
        marker.classList.toggle('is-visible', Boolean(rank));
        marker.setAttribute('aria-hidden', String(!rank));
        if (rank) {
          const label = rank.label + ' · ' + rank.name + ' is ranked ' + tierLabel(tier);
          marker.title = label;
          marker.setAttribute('aria-label', label);
        } else {
          marker.removeAttribute('title');
          marker.removeAttribute('aria-label');
        }
      }
    }
  }

  function setPicked(id) {
    const previous = picked;
    picked = id;
    if (previous) for (const tile of workspace.querySelectorAll('[data-card="' + CSS.escape(previous) + '"]')) setPressed(tile, false);
    if (id) for (const tile of workspace.querySelectorAll('[data-card="' + CSS.escape(id) + '"]')) setPressed(tile, true);
    updatePlacement();
    updateCrossMarks();
  }

  function place(card, destination, before, focus = false) {
    const edit = edits[mode];
    const result = moveCard(edit.rankings, card, destination, before);
    setPicked(null);
    if (!result) return;
    const to = tierLabel(result.to);
    record(result.rankings, { id: card, from: tierLabel(result.from), to, reordered: result.from === result.to });
    renderRankings();
    persist();
    if (focus) {
      const tile = workspace.querySelector('[data-card="' + CSS.escape(card) + '"]');
      (tile ?? (destination ? rows.get(destination).firstElementChild : $('tier-search'))).focus({ preventScroll: true });
    }
    status(index[mode].get(card).name + (destination ? ' moved to ' + to + ' tier' : ' returned to the pool'));
  }

  function syncTierStructure(tiers) {
    if (tiers === renderedTiers) return;
    renderedTiers = tiers;
    rows = new Map(tiers.map(tier => [tier.id, buildTierRow(tier)]));
    board.replaceChildren(...rows.values());
    pickerGrades.replaceChildren();
    for (const tier of tiers) {
      const button = el('button', 'tier-button tier-picker-grade', tier.label);
      button.type = 'button';
      button.setAttribute('aria-label', 'Rank selected card in ' + tier.label + ' tier');
      button.addEventListener('click', event => {
        if (picked) place(picked, tier.id, null, event.detail === 0);
      });
      pickerGrades.append(button);
    }
  }

  function syncTierColors() {
    const monochrome = mode === 'chaos' && flags.monochrome;
    edits[mode].tiers.forEach((tier, index) => {
      const row = rows.get(tier.id);
      const color = tierColor(tier, index, monochrome);
      row.classList.toggle('is-monochrome', monochrome);
      row.classList.toggle('is-monochrome-light', monochrome && index % 2 === 0);
      row.style.setProperty('--rank-accent', color);
      pickerGrades.children[index].style.setProperty('--rank-accent', color);
    });
  }

  function classicCardStatus(id) {
    return availabilityAt(CLASSIC_AVAILABILITY[id], classicAvailability?.cutoff);
  }

  function visibleRankings(forMode) {
    const { rankings } = edits[forMode];
    if (forMode !== 'classic' || !classicAvailability) return rankings;
    return Object.fromEntries(Object.entries(rankings).map(([tier, cards]) => [
      tier, cards.filter(id => classicCardStatus(id) === 'available'),
    ]));
  }

  function renderAvailability() {
    $('tier-availability-bar').hidden = mode !== 'classic';
    if (mode !== 'classic') return;
    const select = $('tier-availability');
    const scope = classicAvailability;
    const seasonValue = scope?.season && Array.from(select.options).some(option => option.value === scope.season)
      ? scope.season : null;
    const useDate = !seasonValue && (scope !== null || choosingDate);
    select.value = seasonValue || (useDate ? 'date' : 'all');
    $('tier-availability-date-field').hidden = !useDate;
    $('tier-availability-date').value = useDate ? scope?.cutoff ?? '' : '';
    const note = $('tier-availability-note');
    note.hidden = !scope;
    if (!scope) return;
    const uncertain = items.classic.filter(card => classicCardStatus(card.id) === 'uncertain').length;
    const hiddenRanked = Object.values(edits.classic.rankings).flat().filter(id => classicCardStatus(id) !== 'available').length;
    const details = ['Through ' + formatDate(scope.cutoff) + ' (inclusive).'];
    if (uncertain) details.push(uncertain + (uncertain === 1 ? ' form has' : ' forms have') + ' uncertain release timing.');
    if (hiddenRanked) details.push(hiddenRanked + (hiddenRanked === 1 ? ' ranked form is' : ' ranked forms are') + ' outside this view.');
    note.textContent = details.join(' ');
  }

  function renderBoard() {
    const edit = edits[mode];
    const rankings = visibleRankings(mode);
    syncTierStructure(edit.tiers);
    syncTierColors();
    const category = filters[mode].category;
    const allRarities = mode === 'chaos' && category === 'all';
    board.classList.toggle('is-all-rarities', allRarities);
    for (const tier of edit.tiers) {
      const row = rows.get(tier.id);
      const grade = row.querySelector('.tier-rank-letter');
      const description = mode === 'chaos' ? tierDescription(tier, category) : '';
      const descriptionNode = grade.querySelector('.tier-rank-description');
      descriptionNode.textContent = description;
      descriptionNode.hidden = !description;
      grade.classList.toggle('has-long-tier-label', tier.label.length > 3 || Boolean(description));
      if (description) grade.setAttribute('aria-description', description);
      else grade.removeAttribute('aria-description');

      const columns = row.querySelector('.tier-rank-columns');
      columns.replaceChildren();
      const cards = rankings[tier.id].map(id => index[mode].get(id));
      for (const group of allRarities ? RARITIES : [{ id: mode === 'chaos' ? category : 'all' }]) {
        const lane = el('div', 'tier-rank-lane');
        lane.dataset.lane = group.id;
        const members = cards.filter(card => group.id === 'all' || card.category === group.id);
        if (allRarities) {
          const title = el('div', 'tier-lane-label', group.label);
          lane.style.setProperty('--lane-accent', group.color);
          lane.append(title);
          const laneDescription = tierDescription(tier, group.id);
          if (laneDescription) lane.append(el('div', 'tier-lane-description', laneDescription));
        }
        const tiles = el('div', 'tier-rank-cards');
        const empty = el('span', 'tier-drop-outline');
        empty.setAttribute('aria-hidden', 'true');
        if (!members.length) tiles.append(empty);
        for (const card of members) tiles.append(cardTile(card));
        lane.append(tiles);
        columns.append(lane);
      }
    }
    updateSummary();
  }

  function updateSummary() {
    const edit = edits[mode];
    const assigned = Object.values(edit.rankings).flat();
    const rarity = filters[mode].category;
    const count = mode === 'classic'
      ? Object.values(visibleRankings(mode)).flat().length
      : rarity === 'all' ? assigned.length : assigned.filter(id => index[mode].get(id).category === rarity).length;
    const noun = mode === 'chaos' ? 'modifier' : 'card';
    $('tier-board-summary').textContent = count + ' ' + noun + (count === 1 ? '' : 's') + ' ranked' + (edit.title ? ' · ' + edit.title : '');
    $('tier-new').disabled = !assigned.length && !edit.title;
  }

  function renderPool() {
    const filter = filters[mode];
    const ranked = new Set(Object.values(edits[mode].rankings).flat());
    const query = filter.query.trim().toLowerCase();
    const normalize = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const queryKey = normalize(query);
    const eligible = items[mode].filter(card => (mode !== 'classic' || classicCardStatus(card.id) === 'available')
      && (filter.category === 'all' || filter.category === card.category));
    const candidates = eligible.filter(card => !ranked.has(card.id));
    const filtered = candidates.filter(card => {
      if (filter.type !== 'all' && card.type !== filter.type) return false;
      const text = [card.name, card.detail].join(' ');
      return !query || text.toLowerCase().includes(query) || (queryKey && normalize(text).includes(queryKey));
    });
    filtered.sort((a, b) => {
      const name = collator.compare(a.name, b.name) || collator.compare(a.detail, b.detail);
      if (filter.sort === 'za') return -name;
      if (filter.sort === 'modifier') return collator.compare(a.detail, b.detail) || name;
      if (filter.sort === 'low' || filter.sort === 'high') {
        if (a.elixir === null || b.elixir === null) return (a.elixir === null) - (b.elixir === null) || name;
        return (filter.sort === 'low' ? a.elixir - b.elixir : b.elixir - a.elixir) || name;
      }
      return name;
    });
    $('tier-pool-count').textContent = filtered.length === candidates.length
      ? candidates.length + ' unranked'
      : filtered.length + ' of ' + candidates.length + ' unranked';
    pool.replaceChildren();
    if (filtered.length) {
      const fragment = document.createDocumentFragment();
      for (const card of filtered) fragment.append(cardTile(card, true));
      pool.append(fragment);
    } else {
      const message = candidates.length ? 'No matches. Try a different search or card type.'
        : eligible.length ? 'All entries in this group have been ranked.'
        : 'No entries in this group are confirmed available by this date.';
      pool.append(el('p', 'tier-pool-empty', message));
    }
    if (picked) for (const tile of pool.querySelectorAll('[data-card="' + CSS.escape(picked) + '"]')) setPressed(tile, true);
  }

  function renderHistory() {
    const { past, future } = edits[mode];
    $('tier-undo').disabled = past.length === 0;
    $('tier-redo').disabled = future.length === 0;
    $('tier-move-summary').textContent = past.length + ' to undo · ' + future.length + ' to redo';
    const list = $('tier-move-log');
    list.replaceChildren();
    const recent = [...future].reverse().map(entry => ({ ...entry, undone: true })).concat(past).reverse();
    if (!recent.length) list.append(el('li', 'tier-empty-history', 'Card moves will appear here.'));
    for (const entry of recent) {
      const item = index[mode].get(entry.move.id);
      const line = el('li', entry.undone ? 'is-undone' : '');
      if (item) line.append(cardArt(item), el('strong', '', item.name + (mode === 'chaos' ? ' · ' + item.detail : '')));
      line.append(el('span', '', recentMoveLabel(entry.move) + (entry.undone ? ' · Undone' : '')));
      list.append(line);
    }
  }

  function renderRankings() {
    renderAvailability();
    renderBoard();
    renderPool();
    renderHistory();
    if (picked) setPicked(picked);
    else {
      updatePlacement();
      updateCrossMarks();
    }
  }

  function syncFlags() {
    workspace.classList.toggle('has-tier-names', flags.names);
    setPressed($('tier-names'), flags.names);
    setPressed($('tier-history-toggle'), flags.history);
    setPressed($('tier-cross'), flags.cross);
    const grayscale = $('tier-monochrome');
    setPressed(grayscale, flags.monochrome);
    grayscale.title = flags.monochrome ? 'Switch tiers to color' : 'Switch tiers to grayscale';
    historyPanel.classList.toggle('is-open', flags.history);
    historyPanel.inert = !flags.history;
    updateCrossMarks();
  }

  function render() {
    const chaos = mode === 'chaos';
    workspace.dataset.mode = mode;
    picker.dataset.mode = mode;
    $('tier-editor').dataset.mode = mode;
    $('tier-editor').setAttribute('aria-labelledby', 'tier-mode-' + mode);
    for (const tab of document.querySelectorAll('[data-mode][role="tab"]')) {
      const selected = tab.dataset.mode === mode;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    $('tier-board-title').textContent = chaos ? 'Modifier tiers' : 'Card tiers';
    $('tier-pool-heading').textContent = chaos ? 'Modifier pool' : 'Card pool';
    $('tier-rarity-bar').hidden = !chaos;
    $('tier-cross').hidden = !chaos;
    $('tier-card-groups').hidden = chaos;
    $('tier-search-label').textContent = chaos ? 'Search modifiers' : 'Search cards';
    $('tier-search').placeholder = chaos ? 'Search by card or modifier…' : 'Search cards…';
    $('tier-search').value = filters[mode].query;
    $('tier-type').value = filters[mode].type;
    $('tier-sort').querySelector('[value="modifier"]').hidden = !chaos;
    $('tier-sort').value = filters[mode].sort;
    for (const button of $('tier-rarities').children) setPressed(button, filters.chaos.category === button.dataset.filter);
    for (const button of $('tier-card-groups').children) setPressed(button, filters.classic.category === button.dataset.filter);
    syncFlags();
    renderRankings();
  }

  function changeCategory(category) {
    setPicked(null);
    filters[mode].category = category;
    render();
  }

  const seasonsByLabel = new Map();
  for (const season of CLASSIC_SEASONS.filter(entry => entry.end)) {
    const key = 'Season ' + season.id;
    seasonsByLabel.set(key, season);
    const option = el('option', '', season.label);
    option.value = key;
    $('tier-availability-seasons').append(option);
  }
  $('tier-availability').addEventListener('change', event => {
    const choice = event.currentTarget.value;
    const season = seasonsByLabel.get(choice);
    setPicked(null);
    classicAvailability = season ? { cutoff: season.end, season: choice } : null;
    choosingDate = choice === 'date';
    renderRankings();
    if (choosingDate) $('tier-availability-date').focus();
    persist();
  });
  $('tier-availability-date').addEventListener('change', event => {
    setPicked(null);
    classicAvailability = normalizeAvailability({ cutoff: event.currentTarget.value });
    renderRankings();
    persist();
  });

  filterButtons($('tier-rarities'), [...RARITIES, { id: 'all', label: 'All rarities' }], changeCategory);
  filterButtons($('tier-card-groups'), FORM_FILTERS, changeCategory);
  for (const tab of document.querySelectorAll('[role="tab"][data-mode]')) {
    tab.addEventListener('click', () => {
      if (mode === tab.dataset.mode) return;
      setPicked(null);
      mode = tab.dataset.mode;
      render();
      persist();
    });
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const other = event.key === 'Home' ? 'chaos' : event.key === 'End' ? 'classic' : mode === 'chaos' ? 'classic' : 'chaos';
      const target = $('tier-mode-' + other);
      target.click();
      target.focus();
    });
  }
  for (const [control, key, event] of [['tier-search', 'query', 'input'], ['tier-type', 'type', 'change'], ['tier-sort', 'sort', 'change']]) {
    $(control).addEventListener(event, () => {
      setPicked(null);
      filters[mode][key] = $(control).value;
      renderPool();
    });
  }

  function toggle(flag) {
    flags[flag] = !flags[flag];
    syncFlags();
    if (flag === 'monochrome') syncTierColors();
    persist();
  }

  $('tier-monochrome').addEventListener('click', () => toggle('monochrome'));
  $('tier-edit').addEventListener('click', () => tierConfig.open(edits.chaos.tiers, edits.chaos.rankings, filters.chaos.category));
  $('tier-cross').addEventListener('click', () => toggle('cross'));
  $('tier-history-toggle').addEventListener('click', () => toggle('history'));
  $('tier-names').addEventListener('click', () => toggle('names'));
  $('tier-undo').addEventListener('click', () => stepHistory('undo'));
  $('tier-redo').addEventListener('click', () => stepHistory('redo'));
  $('tier-new').addEventListener('click', () => {
    setPicked(null);
    record(emptyRankings(edits[mode].tiers), { label: 'Started a new list' }, { title: '' });
    renderRankings();
    persist();
    status('Started a new list. Use Undo to restore the previous draft.');
  });
  $('tier-save').addEventListener('click', () => archive.openSave());
  $('tier-archive').addEventListener('click', () => archive.openArchive());
  returnButton.addEventListener('click', event => {
    if (picked) place(picked, null, null, event.detail === 0);
  });

  $('tier-export').addEventListener('click', async () => {
    const button = $('tier-export');
    const exportMode = mode;
    const edit = edits[exportMode];
    const monochrome = exportMode === 'chaos' && flags.monochrome;
    const rankings = visibleRankings(exportMode);
    const scope = exportMode === 'classic' ? classicAvailability : null;
    const groups = (exportMode === 'chaos' ? RARITIES : [{}]).map(group => ({
      label: group.label, color: group.color,
      tiers: edit.tiers.map((tier, position) => ({
        label: tier.label, description: tierDescription(tier, group.id), color: tierColor(tier, position, monochrome),
        cards: rankings[tier.id].map(id => index[exportMode].get(id))
          .filter(card => !group.id || card.category === group.id)
          .map(card => ({ ...card, label: card.detail })),
      })),
    }));
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
      const result = await exportTierListPng({
        title: edit.title || MODES[exportMode] + ' Tier List',
        subtitle: 'Clash Meta Lab · ' + MODES[exportMode] + (scope
          ? ' · ' + (scope.season || 'Through ' + formatDate(scope.cutoff)) : ''),
        showNames: flags.names, monochrome, groups,
      });
      status(result.missingArtwork ? 'PNG downloaded with some artwork unavailable.' : 'Tier list PNG downloaded.');
    } catch {
      status('Could not export this tier list. Try again.', true);
    } finally {
      button.disabled = false;
      button.removeAttribute('aria-busy');
    }
  });

  document.addEventListener('click', event => {
    if (suppressClick || !(event.target instanceof Element) || picker.contains(event.target)) return;
    const tile = event.target.closest('[data-card]');
    if (tile && workspace.contains(tile)) {
      setPicked(picked === tile.dataset.card ? null : tile.dataset.card);
      if (picked && event.detail === 0) pickerGrades.firstElementChild.focus({ preventScroll: true });
      return;
    }
    if (!picked) return;
    const grade = event.target.closest('.tier-rank-letter');
    if (grade && board.contains(grade)) {
      place(picked, grade.closest('[data-drop]').dataset.drop, null, event.detail === 0);
    } else {
      setPicked(null);
    }
  });

  let detailTrigger;
  function openDetail(tile) {
    const item = index.chaos.get(tile.dataset.card);
    if (!item || detail.open) return;
    setPicked(null);
    detailTrigger = tile;
    const rect = tile.getBoundingClientRect();
    const centerX = Math.max(-160, Math.min(160, rect.left + rect.width / 2 - innerWidth / 2));
    const centerY = Math.max(-100, Math.min(100, rect.top + rect.height / 2 - innerHeight / 2));
    detail.style.setProperty('--detail-x', centerX + 'px');
    detail.style.setProperty('--detail-y', centerY + 'px');
    detail.style.setProperty('--detail-accent', item.color);
    $('tier-detail-art').replaceChildren(cardArt(item, true));
    $('tier-detail-rarity').textContent = item.name + ' · ' + item.label;
    $('tier-detail-name').textContent = item.detail;
    $('tier-detail-description').textContent = item.description;
    detail.showModal();
    $('tier-detail-close').focus();
  }

  function closeDetail() {
    if (detail.classList.contains('is-closing')) return;
    detail.classList.add('is-closing');
    setTimeout(() => {
      detail.close();
      detail.classList.remove('is-closing');
      detailTrigger?.focus({ preventScroll: true });
    }, matchMedia('(prefers-reduced-motion: reduce)').matches ? 0 : 150);
  }

  workspace.addEventListener('dblclick', event => {
    const tile = event.target.closest('[data-card]');
    if (mode === 'chaos' && tile && event.button === 0) openDetail(tile);
  });
  $('tier-detail-close').addEventListener('click', closeDetail);
  detail.addEventListener('click', event => {
    if (event.target === detail) closeDetail();
  });
  detail.addEventListener('cancel', event => {
    event.preventDefault();
    closeDetail();
  });

  document.addEventListener('keydown', event => {
    if (event.defaultPrevented || document.querySelector('dialog[open]') || event.target.closest('input, textarea, select, [contenteditable]')) return;
    const key = event.key.toLowerCase();
    if (key === 'z' && (event.ctrlKey || event.metaKey) && !event.altKey) {
      event.preventDefault();
      stepHistory(event.shiftKey ? 'redo' : 'undo');
    } else if (key === 'y' && (event.ctrlKey || event.metaKey) && !event.altKey) {
      event.preventDefault();
      stepHistory('redo');
    } else if (!event.repeat && !event.altKey && !event.ctrlKey && !event.metaKey && !event.shiftKey) {
      if (key === 't' && mode === 'chaos') toggle('cross');
      if (key === 'f') toggle('history');
      if (key === 's') toggle('names');
      if (key === 'escape') {
        if (gesture) finishDrag(false);
        setPicked(null);
      }
    }
  });

  function dragDestination(x, y) {
    const hit = document.elementFromPoint(x, y);
    const target = hit?.closest('[data-drop]');
    if (!target || !workspace.contains(target)) return null;
    const destination = target.dataset.drop;
    if (destination === 'pool') return { target, destination: null, before: null };
    if (!rows.has(destination)) return null;
    const tile = hit.closest('[data-card]');
    const held = index[mode].get(gesture.card);
    if (!tile || tile.dataset.card === gesture.card || (mode === 'chaos' && tile.dataset.category !== held.category)) {
      if (tile?.dataset.card === gesture.card) return { target, destination, before: gesture.card };
      return { target, destination, before: null };
    }
    const siblings = [...tile.parentElement.querySelectorAll('[data-card]')];
    const bounds = tile.getBoundingClientRect();
    const before = x < bounds.left + bounds.width / 2 ? tile : siblings[siblings.indexOf(tile) + 1];
    return { target, destination, before: before?.dataset.card ?? null };
  }

  function trackDrag() {
    if (!gesture?.active) return;
    const { x, y, ghost } = gesture;
    ghost.style.transform = 'translate3d(' + x + 'px,' + y + 'px,0) translate(-50%, -55%) rotate(-7deg)';
    const dest = dragDestination(x, y);
    if (dropTarget !== dest?.target) {
      dropTarget?.classList.remove('is-drop-target');
      dropTarget = dest?.target;
      dropTarget?.classList.add('is-drop-target');
    }
    const edge = 90;
    const direction = y < edge ? -1 : y > innerHeight - edge ? 1 : 0;
    if (direction) scrollBy(0, direction * Math.min(17, Math.max(1, (edge - Math.min(y, innerHeight - y)) / 4)));
    gesture.frame = requestAnimationFrame(trackDrag);
  }

  function finishDrag(commit) {
    if (!gesture) return;
    const current = gesture;
    const dest = current.active && commit ? dragDestination(current.x, current.y) : null;
    gesture = null;
    if (!current.active) return;
    cancelAnimationFrame(current.frame);
    current.ghost.remove();
    current.tile.classList.remove('is-drag-source');
    workspace.classList.remove('is-dragging');
    dropTarget?.classList.remove('is-drop-target');
    dropTarget = null;
    if (workspace.hasPointerCapture(current.pointer)) workspace.releasePointerCapture(current.pointer);
    suppressClick = true;
    setTimeout(() => { suppressClick = false; }, 0);
    if (dest) place(current.card, dest.destination, dest.before);
    else updateCrossMarks();
  }

  workspace.addEventListener('pointerdown', event => {
    const tile = event.target.closest('[data-card]');
    if (!tile || event.button !== 0 || event.pointerType === 'touch' || gesture) return;
    gesture = {
      pointer: event.pointerId, tile, card: tile.dataset.card,
      startX: event.clientX, startY: event.clientY, active: false,
    };
  });
  window.addEventListener('pointermove', event => {
    if (!gesture || gesture.pointer !== event.pointerId) return;
    gesture.x = event.clientX;
    gesture.y = event.clientY;
    if (gesture.active || Math.hypot(gesture.x - gesture.startX, gesture.y - gesture.startY) < 6) return;
    gesture.active = true;
    const item = index[mode].get(gesture.card);
    gesture.ghost = el('div', 'tier-drag-ghost');
    gesture.ghost.dataset.mode = mode;
    gesture.ghost.append(cardArt(item, true));
    gesture.ghost.style.setProperty('--card-accent', item.color);
    gesture.ghost.setAttribute('aria-hidden', 'true');
    document.body.append(gesture.ghost);
    workspace.setPointerCapture(event.pointerId);
    workspace.classList.add('is-dragging');
    gesture.tile.classList.add('is-drag-source');
    setPicked(null);
    trackDrag();
  });
  window.addEventListener('pointerup', event => {
    if (gesture?.pointer !== event.pointerId) return;
    gesture.x = event.clientX;
    gesture.y = event.clientY;
    finishDrag(true);
  });
  workspace.addEventListener('lostpointercapture', () => finishDrag(false));
  window.addEventListener('pointercancel', () => finishDrag(false));
  window.addEventListener('blur', () => finishDrag(false));
  workspace.addEventListener('dragstart', event => event.preventDefault());

  for (const slug of ['mega-knight', 'pekka', 'knight']) {
    const item = items.classic.find(card => card.cardSlug === slug && ['base', 'champion'].includes(card.category));
    if (item) $('tier-hero-art').append(cardArt(item, true));
  }
  const sourceNote = $('tier-source-note');
  for (const [label, url] of [['RoyaleAPI modifier stats', CHAOS_SOURCE], ['modifier catalog', CHAOS_CATALOG_SOURCE]]) {
    const link = el('a', '', label);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noreferrer';
    sourceNote.append(sourceNote.childNodes.length ? ' · ' : 'C.H.A.O.S. sources · ', link);
  }

  $('tier-load-message').hidden = true;
  workspace.hidden = false;
  render();
}

injectIcons();
fetch('./tier-list-catalog.json')
  .then(response => {
    if (!response.ok) throw new Error('Card catalog unavailable');
    return response.json();
  })
  .then(start)
  .catch(error => {
    console.error(error);
    $('tier-load-message').textContent = 'The card catalog could not be loaded. Refresh the page to try again.';
  });
