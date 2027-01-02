import { CHAOS_SOURCE, CHAOS_CATALOG_SOURCE, CHAOS_NAMU_SOURCE, CHAOS_SEASON_3_SOURCE } from './tier-list-data.js';
import { CHAOS_CATALOG_SEASONS, LATEST_CHAOS_SEASON, chaosModifierChange, chaosModifiersForSeason, formatChaosSeason, CHAOS_SEASON_4_SOURCE } from './chaos-card-history.js';
import { CLASSIC_AVAILABILITY } from './tier-list-availability-data.js';
import { CLASSIC_SEASONS } from './tier-list-seasons.js';
import { availabilityAt, normalizeAvailability } from './tier-list-availability.js';
import {
  TIERS, CHAOS_RARITIES, CLASSIC_FORM_CATEGORIES, CLASSIC_FORM_GROUPS, MODES, TIER_LIST_DRAFT_KEY,
  classicFormGroup, classicFormGroupForCategories, classicFormGroupIncludes, emptyRankings, rankOf,
  matchingPreviousTier, validateRankings, validateTiers, tierColor, tierDescription, moveCard, relatedRanks, buildItems,
} from './tier-list-model.js';
import { createTierArchive } from './tier-list-archive.js';
import { isChaosRankStorageKey, isOfficialRankingStorageKey, readPreviousChaosRanks } from './tier-list-card-rank.js';
import { createTierOfficial } from './tier-list-official.js';
import { OFFICIAL_CARDS_GROUP, formatOfficialSeason, officialRank, readOfficialRankings } from './tier-list-official-model.js';
import { createTierConfig } from './tier-list-config.js';
import { createTierDatePicker } from './tier-list-date-picker.js';
import { createTierThemes } from './tier-list-themes.js';
import { applyTheme } from './tier-list-theme-model.js';
import { exportTierListPng } from './tier-list-export.js';

const icons = {
  new: '<rect x="5" y="3" width="14" height="18" rx="2"/><path d="M12 8v8m-4-4h8"/>',
  bolt: '<path d="m13 2-9 12h7l-1 8 10-12h-7l1-8Z"/>',
  cards: '<rect x="8" y="4" width="12" height="16" rx="2"/><path d="M5 17 3 7a2 2 0 0 1 2-2m9 3 3 4-3 4-3-4 3-4Z"/>',
  archive: '<rect x="3" y="4" width="18" height="4" rx="1"/><path d="M5 8v10a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8m-9 5h4"/>',
  crown: '<path d="m3 7 5 4 4-6 4 6 5-4-2 11H5L3 7Zm2 13h14"/>',
  download: '<path d="M12 3v12m-5-5 5 5 5-5M4 16v4h16v-4"/>',
  save: '<path d="M5 3h12l4 4v12a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"/><path d="M7 3v6h10V3m0 18v-7H7v7"/>',
  undo: '<path d="M8 5 3 10l5 5M20 19v-2a7 7 0 0 0-7-7H3"/>',
  redo: '<path d="m16 5 5 5-5 5M4 19v-2a7 7 0 0 1 7-7h10"/>',
  layers: '<path d="m12 3 9 5-9 5-9-5 9-5Zm9 9-9 5-9-5m18 4-9 5-9-5"/>',
  history: '<path d="M3 12a9 9 0 1 1 2.5 6.2M3 12V5m0 7h7m2-5v5l3 2"/>',
  name: '<path d="M4 7V4h16v3m-8-3v16m-4 0h8"/>',
  'right-labels': '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M16 5v14"/>',
  search: '<circle cx="10.5" cy="10.5" r="6.5"/><path d="m16 16 4 4"/>',
  edit: '<path d="m14 5 5 5M4 20l1-5L16.5 3.5a2.1 2.1 0 0 1 3 3L8 18l-4 2Z"/>',
  themes: '<path d="M12 3a9 9 0 1 0 0 18h1.5a1.7 1.7 0 0 0 1.25-2.84 1.7 1.7 0 0 1 1.25-2.86H18a3 3 0 0 0 3-3 9 9 0 0 0-9-9Z"/><path d="M6.5 10.5h.01m3-4h.01m5.5 1h.01m3 3.5h.01" stroke-width="2.6"/>',
  monochrome: '<circle cx="12" cy="12" r="9"/><path d="M12 3a9 9 0 0 1 0 18Z" fill="currentColor"/>',
  close: '<path d="m6 6 12 12M18 6 6 18"/>',
};

const LEGACY_CHAOS_SEASON = 3;
const CHAOS_CARDS = 'chaosCards';
const DEFAULT_FILTER = { type: 'all', sort: 'az', query: '' };
const classicFormTabs = new Set(CLASSIC_FORM_GROUPS.map(({ id }) => id));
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
    return JSON.parse(localStorage.getItem(TIER_LIST_DRAFT_KEY)) ?? {};
  } catch {
    return {};
  }
}

function cardArt(item, priority = false) {
  const art = el('span', 'tier-card-art');
  art.classList.toggle('is-tower-troop', item.category === 'tower_troop');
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

function buildTierRow(tier, rarities) {
  const row = el('div', 'tier-rank-row');
  row.dataset.drop = tier.id;
  const grade = el('button', 'tier-rank-letter');
  grade.type = 'button';
  const description = el('span', 'tier-rank-description');
  description.hidden = true;
  grade.append(el('span', 'tier-rank-label', tier.label), description);
  grade.setAttribute('aria-label', 'Place selected card in ' + tier.label + ' tier');

  const markers = el('span', 'tier-cross-marks');
  for (const rarity of rarities ?? []) {
    const marker = el('span', 'tier-cross-mark');
    const short = el('span', 'tier-cross-short', rarity.label[0]);
    short.setAttribute('aria-hidden', 'true');
    marker.append(el('span', 'tier-cross-label', rarity.label), short);
    marker.dataset.rarity = rarity.id;
    marker.style.setProperty('--mark-accent', rarity.color);
    marker.setAttribute('aria-hidden', 'true');
    markers.append(marker);
  }
  if (rarities) {
    const marker = el('span', 'tier-cross-mark tier-previous-rank-mark');
    marker.setAttribute('aria-hidden', 'true');
    marker.append(el('span', 'tier-cross-label'), el('span', 'tier-cross-short'));
    markers.append(marker);
  }
  grade.append(markers);
  const body = el('div', 'tier-rank-body');
  body.append(el('div', 'tier-rank-columns'));
  const rightLabel = el('span', 'tier-rank-right-label', tier.label);
  rightLabel.setAttribute('aria-hidden', 'true');
  rightLabel.classList.toggle('has-long-tier-label', tier.label.length > 3);
  row.append(grade, body, rightLabel);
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

function createEdit(draft, validIds, fallbackTiers) {
  const tiers = validateTiers(draft?.tiers ?? fallbackTiers);
  return {
    rankings: validateRankings(draft?.rankings, validIds, tiers), tiers,
    title: typeof draft?.title === 'string' ? draft.title : '',
    past: [], future: [],
  };
}

function savedEdit(edit) {
  const { rankings, tiers, title } = edit;
  return { rankings, tiers, title };
}

function populatedDraft(draft) {
  return Boolean(draft?.title) || Object.values(draft?.rankings ?? {}).some(ids => Array.isArray(ids) && ids.length) ||
    JSON.stringify(validateTiers(draft?.tiers)) !== JSON.stringify(TIERS);
}

function createChaosDraft(catalog, catalogSeason, stored) {
  const items = buildItems(catalog, chaosModifiersForSeason(catalogSeason));
  const index = Object.fromEntries(Object.entries(items).map(([key, cards]) => [key, new Map(cards.map(card => [card.id, card]))]));
  const validIds = Object.fromEntries(Object.entries(index).map(([mode, cards]) => [mode, new Set(cards.keys())]));
  const rarities = CHAOS_RARITIES.filter(rarity => items.chaos.some(item => item.category === rarity.id));
  const savedRarity = stored.chaos?.rarity;
  const modifierRarity = [stored.chaos?.modifierRarity, savedRarity, 'epic']
    .find(category => rarities.some(rarity => rarity.id === category));
  const cardsSelected = savedRarity === 'cards' || savedRarity === 'all';
  const storedRankingSeason = stored.chaos?.rankingSeason;
  return {
    catalogSeason, items, index, validIds, rarities, modifierRarity,
    rankingSeason: Number.isSafeInteger(storedRankingSeason) && storedRankingSeason > 0 ? storedRankingSeason : catalogSeason,
    cardsInitialized: Boolean(stored.chaosCards) || cardsSelected,
    edits: {
      chaos: createEdit(stored.chaos, validIds.chaos),
      chaosCards: createEdit(stored.chaosCards, validIds.chaosCards, stored.chaos?.tiers),
    },
    filters: {
      chaos: { ...DEFAULT_FILTER, category: cardsSelected ? 'cards' : modifierRarity },
      chaosCards: { ...DEFAULT_FILTER, category: 'all' },
    },
  };
}

function start(catalog) {
  const persisted = readDraft();
  // Drafts created before the catalog picker always used Season 3 modifiers.
  const legacy = { chaos: persisted.chaos, chaosCards: persisted.chaosCards };
  const seasonDrafts = new Map(CHAOS_CATALOG_SEASONS.map(season => [season, createChaosDraft(catalog, season,
    persisted.chaosSeasons?.[season] ?? (season === LEGACY_CHAOS_SEASON ? legacy : {}))]));
  const comparisonItems = [...seasonDrafts.values()].flatMap(draft => [...draft.items.chaos, ...draft.items.chaosCards]);
  const initialSeason = seasonDrafts.has(persisted.catalogSeason) ? persisted.catalogSeason
    : Object.values(legacy).some(populatedDraft) ? LEGACY_CHAOS_SEASON : LATEST_CHAOS_SEASON;
  const classicEdit = createEdit(persisted.classic, seasonDrafts.get(initialSeason).validIds.classic);
  const savedClassicFilter = persisted.classic?.formFilter;
  const classicFilter = {
    ...DEFAULT_FILTER,
    category: classicFormTabs.has(savedClassicFilter?.category) ? savedClassicFilter.category : 'all',
    formMix: classicFormGroup(savedClassicFilter?.formMix)?.id ?? 'all',
  };
  let chaosDraft;
  let items;
  let index;
  let validIds;
  let edits;
  let filters;
  function selectCatalog(season) {
    chaosDraft = seasonDrafts.get(season);
    ({ items, index, validIds } = chaosDraft);
    edits = { ...chaosDraft.edits, classic: classicEdit };
    filters = { ...chaosDraft.filters, classic: classicFilter };
  }
  selectCatalog(initialSeason);
  let classicAvailability = normalizeAvailability(persisted.classic?.availability);
  const flags = {
    names: persisted.names === true,
    rightLabels: persisted.rightLabels !== false,
    history: persisted.history === true,
    cross: persisted.cross === true,
    monochrome: persisted.monochrome === true,
    seasonHistory: persisted.seasonHistory !== false,
  };
  let officialRankings = [];
  let mode = persisted.mode === 'classic' ? 'classic' : 'chaos';
  const boardKey = () => mode === 'chaos' && filters.chaos.category === 'cards' ? CHAOS_CARDS : mode;
  const tierStyleMode = () => boardKey() === 'chaos' ? 'chaos' : 'classic';

  function selectChaosCategory(category) {
    if (category === 'cards' && !chaosDraft.cardsInitialized) {
      edits.chaosCards.tiers = edits.chaos.tiers;
      edits.chaosCards.rankings = emptyRankings(edits.chaos.tiers);
      chaosDraft.cardsInitialized = true;
    }
    if (category !== 'cards') chaosDraft.modifierRarity = category;
    filters.chaos.category = category;
  }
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
  let renderedRarities;
  const placement = $('tier-placement-hint');
  placement.textContent = 'Drag into a tier or select a card and choose a tier label.';
  const picker = $('tier-picker');
  const pickerLabel = el('span', 'tier-picker-card');
  const pickerGrades = el('div', 'tier-picker-grades');
  const pickerReferences = el('div', 'tier-rank-references');
  pickerReferences.setAttribute('role', 'status');
  pickerReferences.hidden = true;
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
  picker.append(pickerLabel, pickerGrades, returnButton, cancelPick, pickerReferences);

  const status = (message, urgent = false) => {
    const box = $('tier-status');
    clearTimeout(statusTimer);
    box.textContent = message;
    box.classList.add('is-visible');
    statusTimer = setTimeout(() => box.classList.remove('is-visible'), urgent ? 7000 : 3100);
  };

  function persist() {
    const drafts = Object.fromEntries([...seasonDrafts].map(([season, draft]) => [season, {
      chaos: {
        ...savedEdit(draft.edits.chaos), rankingSeason: draft.rankingSeason,
        rarity: draft.filters.chaos.category, modifierRarity: draft.modifierRarity,
      },
      ...(draft.cardsInitialized ? { chaosCards: savedEdit(draft.edits.chaosCards) } : {}),
    }]));
    try {
      const latest = readDraft();
      const chaosSeasons = { ...drafts, ...latest.chaosSeasons };
      if (mode === 'chaos') chaosSeasons[chaosDraft.catalogSeason] = drafts[chaosDraft.catalogSeason];
      localStorage.setItem(TIER_LIST_DRAFT_KEY, JSON.stringify({
        ...flags, ...chaosSeasons[LEGACY_CHAOS_SEASON], mode, version: 2,
        classic: mode === 'classic' || !latest.classic
          ? {
            ...savedEdit(classicEdit), availability: classicAvailability,
            formFilter: { category: classicFilter.category, formMix: classicFilter.formMix },
          } : latest.classic,
        catalogSeason: chaosDraft.catalogSeason, chaosSeasons,
      }));
    } catch {
      status('Draft changes could not be stored in this browser.', true);
    }
  }

  function snapshotCatalog(snapshot) {
    const season = snapshot.catalogSeason ?? LEGACY_CHAOS_SEASON;
    const draft = seasonDrafts.get(season);
    if (!draft) status(`Modifier data is unavailable for ${formatChaosSeason(season)}.`, true);
    return draft;
  }

  const datePicker = createTierDatePicker({
    root: $('tier-availability-bar'),
    seasons: CLASSIC_SEASONS,
    onChange: scope => {
      setPicked(null);
      classicAvailability = normalizeAvailability(scope);
      renderRankings();
      persist();
    },
  });

  function classicSnapshotFilter(snapshot) {
    if (snapshot.formMix) return { category: 'all', formMix: snapshot.formMix };
    if (snapshot.classicGroup) {
      return classicFormTabs.has(snapshot.classicGroup)
        ? { category: snapshot.classicGroup, formMix: 'all' }
        : { category: 'all', formMix: snapshot.classicGroup };
    }
    // Older saved lists contain every form. Clear any narrowed All forms view on load.
    if (classicFilter.formMix !== 'all') return { category: classicFilter.category, formMix: 'all' };
  }

  function loadClassicSnapshot(snapshot, label = 'Loaded ' + snapshot.title) {
    setPicked(null);
    mode = 'classic';
    const tiers = validateTiers(snapshot.tiers);
    const rankings = validateRankings(snapshot.rankings, validIds.classic, tiers);
    record(rankings, { label }, {
      title: snapshot.title, tiers, availability: normalizeAvailability(snapshot.availability),
      formFilter: classicSnapshotFilter(snapshot),
    });
    render();
    persist();
    status(label);
  }

  const archive = createTierArchive({
    root: $('tier-archive-root'), tiers: TIERS,
    getState: () => {
      const key = boardKey();
      return {
        mode: key, title: edits[key].title, rankings: visibleRankings(key), tiers: edits[key].tiers, items: items[key],
        availability: key === 'classic' ? classicAvailability : null,
        formMix: key === 'classic' ? activeFormMix() : undefined,
        catalogSeason: key === 'classic' ? undefined : chaosDraft.catalogSeason,
        season: key === 'classic' ? undefined : formatChaosSeason(chaosDraft.catalogSeason),
      };
    },
    onSaveOfficial: () => official.openSave(),
    onSave: snapshot => {
      edits[boardKey()].title = snapshot.title;
      updateSummary();
      persist();
    },
    onLoad: snapshot => {
      if (snapshot.mode === 'classic') return loadClassicSnapshot(snapshot);
      const target = snapshotCatalog(snapshot);
      if (!target) return;
      setPicked(null);
      selectCatalog(target.catalogSeason);
      mode = 'chaos';
      selectChaosCategory(snapshot.mode === CHAOS_CARDS ? 'cards' : chaosDraft.modifierRarity);
      const tiers = validateTiers(snapshot.tiers);
      const next = validateRankings(snapshot.rankings, validIds[boardKey()], tiers);
      record(next, { label: 'Loaded ' + snapshot.title }, { title: snapshot.title, tiers });
      render();
      persist();
      status('Loaded ' + snapshot.title);
    },
    onStatus: status,
  });

  const official = createTierOfficial({
    root: $('tier-official-root'),
    onProfileChange: refreshOfficialRankings,
    onArchiveChange: refreshOfficialRankings,
    getState: () => {
      if (mode === 'classic') {
        const season = /^Season (\d+)\b/i.exec(classicAvailability?.season ?? '')?.[1];
        return {
          mode, season: season ? Number(season) : null, availability: classicAvailability,
          title: classicEdit.title, rankings: visibleRankings('classic'), tiers: classicEdit.tiers,
          items: items.classic, comparisonItems: items.classic, canSave: true,
          classicGroup: activeFormMix() ?? classicFilter.category, formMix: activeFormMix(),
        };
      }
      const cards = boardKey() === CHAOS_CARDS;
      const key = cards ? CHAOS_CARDS : 'chaos';
      return {
        mode, season: chaosDraft.rankingSeason, catalogSeason: chaosDraft.catalogSeason,
        rarity: cards ? OFFICIAL_CARDS_GROUP.id : chaosDraft.modifierRarity, rankings: edits[key].rankings,
        tiers: edits[key].tiers, items: items[key], comparisonItems, canSave: true,
      };
    },
    onSave: snapshot => {
      if (snapshot.mode === 'classic') return;
      chaosDraft.rankingSeason = snapshot.officialSeason;
      refreshOfficialRankings();
      persist();
    },
    onLoad: snapshot => {
      if (snapshot.mode === 'classic') return loadClassicSnapshot(snapshot, 'Loaded official ranking · ' + snapshot.title);
      const target = snapshotCatalog(snapshot);
      if (!target) return;
      const cards = snapshot.rarity === OFFICIAL_CARDS_GROUP.id;
      const group = cards ? OFFICIAL_CARDS_GROUP : target.rarities.find(rarity => rarity.id === snapshot.rarity);
      if (!group) {
        status(`This rarity is unavailable for ${formatChaosSeason(target.catalogSeason)}.`, true);
        return;
      }
      setPicked(null);
      selectCatalog(target.catalogSeason);
      mode = 'chaos';
      selectChaosCategory(cards ? OFFICIAL_CARDS_GROUP.id : chaosDraft.modifierRarity);
      const tiers = validateTiers(snapshot.tiers);
      const rankings = validateRankings(snapshot.rankings, validIds[boardKey()], tiers);
      const label = `Loaded S${snapshot.officialSeason} · ${group.label} official ranking`;
      record(rankings, { label }, {
        title: snapshot.title, tiers, chaosScope: { season: snapshot.officialSeason, rarity: snapshot.rarity },
      });
      render();
      persist();
      const catalogNote = snapshot.officialSeason === target.catalogSeason ? '' : ` with the Season ${target.catalogSeason} ${cards ? 'card' : 'modifier'} catalog`;
      status(`${label}${catalogNote}. Undo restores this season’s previous draft.`);
    },
    onStatus: status,
  });

  const tierConfig = createTierConfig({
    root: $('tier-config-root'),
    onApply: rawTiers => {
      if (updateTierLayout(validateTiers(rawTiers), 'Edited tiers')) status('Tiers updated.');
    },
  });

  const themes = createTierThemes({
    root: $('tier-themes-root'),
    getState: () => ({ mode: tierStyleMode(), tiers: edits[boardKey()].tiers, rarity: chaosDraft.modifierRarity }),
    onApply: (theme, options) => {
      const tiers = applyTheme(edits[boardKey()].tiers, theme, { ...options, mode: tierStyleMode() });
      const changed = updateTierLayout(tiers, 'Applied theme ' + theme.name);
      status(changed ? 'Applied ' + theme.name + '.' : 'These theme settings are already applied.');
    },
    onStatus: status,
  });

  function updateTierLayout(tiers, label) {
    const edit = edits[boardKey()];
    if (JSON.stringify(tiers) === JSON.stringify(edit.tiers)) return false;
    const rankings = validateRankings(edit.rankings, validIds[boardKey()], tiers);
    setPicked(null);
    record(rankings, { label }, { tiers });
    renderRankings();
    persist();
    return true;
  }

  function record(rankings, move, {
    title = edits[boardKey()].title, tiers = edits[boardKey()].tiers, availability, chaosScope, formFilter,
  } = {}) {
    const edit = edits[boardKey()];
    const entry = { rankings: edit.rankings, title: edit.title, tiers: edit.tiers, move };
    if (availability !== undefined) {
      entry.availability = classicAvailability;
      classicAvailability = availability;
    }
    if (chaosScope) entry.chaosScope = swapChaosScope(chaosScope);
    if (formFilter) entry.formFilter = swapClassicFilter(formFilter);
    edit.past.push(entry);
    edit.rankings = rankings;
    edit.title = title;
    edit.tiers = tiers;
    edit.future = [];
  }

  function swapChaosScope(scope) {
    const previous = { season: chaosDraft.rankingSeason, rarity: filters.chaos.category };
    chaosDraft.rankingSeason = scope.season;
    selectChaosCategory(scope.rarity);
    return previous;
  }

  function swapClassicFilter(formFilter) {
    const previous = { category: classicFilter.category, formMix: classicFilter.formMix };
    Object.assign(classicFilter, formFilter);
    return previous;
  }

  function stepHistory(direction) {
    const edit = edits[boardKey()];
    const source = direction === 'undo' ? edit.past : edit.future;
    const target = direction === 'undo' ? edit.future : edit.past;
    const entry = source.pop();
    if (!entry) return;
    const previous = { rankings: edit.rankings, title: edit.title, tiers: edit.tiers, move: entry.move };
    if (Object.hasOwn(entry, 'availability')) {
      previous.availability = classicAvailability;
      classicAvailability = entry.availability;
    }
    if (entry.chaosScope) previous.chaosScope = swapChaosScope(entry.chaosScope);
    if (entry.formFilter) previous.formFilter = swapClassicFilter(entry.formFilter);
    target.push(previous);
    edit.rankings = entry.rankings;
    edit.title = entry.title;
    edit.tiers = entry.tiers;
    setPicked(null);
    if (entry.chaosScope || entry.formFilter) render();
    else renderRankings();
    persist();
    const item = index[boardKey()].get(entry.move.id);
    const change = item?.name ?? entry.move.label;
    status(change + (direction === 'undo' ? ' · Undone' : ' · Redone'));
  }

  function updatePlacement() {
    const item = picked ? index[boardKey()].get(picked) : null;
    if (item) pickerLabel.textContent = item.name;
    returnButton.hidden = !item || rankOf(edits[boardKey()].rankings, item.id) === null;
    picker.inert = !item;
    picker.classList.toggle('is-open', Boolean(item));
    workspace.classList.toggle('has-pick', Boolean(item));
  }

  function tierLabel(id) {
    return edits[boardKey()].tiers.find(tier => tier.id === id)?.label ?? null;
  }

  function updateCrossMarks() {
    const item = index[boardKey()].get(gesture?.active ? gesture.card : picked);
    const related = mode === 'chaos' && flags.cross ? relatedRanks(edits.chaos.rankings, item, items.chaos) : [];
    const modifierTiers = edits.chaos.tiers;
    const cardView = boardKey() === CHAOS_CARDS;
    const marked = cardView ? related.filter(rank => modifierTiers.find(tier => tier.id === rank.tier)?.label === tierLabel(rank.tier)) : related;
    const previousRanks = mode === 'chaos' && item && flags.seasonHistory ? readPreviousChaosRanks() : null;
    const previous = cardView ? previousRanks?.cardRank(chaosDraft.rankingSeason, item.cardSlug)
      : previousRanks?.modifierRank(chaosDraft.rankingSeason, item.category, item.id);
    const previousTier = matchingPreviousTier(edits[boardKey()].tiers, previous);
    for (const [tier, row] of rows) {
      for (const marker of row.querySelectorAll('.tier-cross-mark[data-rarity]')) {
        const rank = marked.find(other => other.tier === tier && other.id === marker.dataset.rarity);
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
      const marker = row.querySelector('.tier-previous-rank-mark');
      if (!marker) continue;
      const grade = row.firstElementChild;
      const descriptions = [grade.querySelector('.tier-rank-description').textContent];
      const showPrevious = previousTier === tier;
      if (showPrevious) {
        const { season } = previous;
        const label = `${item.label} (S${season})`;
        const source = { saved: 'Saved list', draft: 'Draft' }[previous.source] ?? 'Official ranking';
        const description = `${label} · ${source} · ${previous.tier} tier · row ${previous.position} of ${previous.total}`;
        marker.querySelector('.tier-cross-label').textContent = label;
        marker.querySelector('.tier-cross-short').textContent = `${item.label[0]} (S${season})`;
        marker.style.setProperty('--mark-accent', item.color);
        grade.title = description;
        descriptions.push(description);
      } else {
        grade.removeAttribute('title');
      }
      marker.classList.toggle('is-visible', showPrevious);
      const description = descriptions.filter(Boolean).join(' · ');
      if (description) grade.setAttribute('aria-description', description);
      else grade.removeAttribute('aria-description');
    }
    updateRankReferences(mode === 'chaos' ? item : null, cardView ? related : [], previous, previousTier);
  }

  function updateRankReferences(item, draftRanks, previous, previousTier) {
    const references = gesture?.active ? gesture.ghost.querySelector('.tier-rank-references') : pickerReferences;
    if (!references) return;
    pickerReferences.hidden = gesture?.active || !item;
    references.replaceChildren();
    if (item && flags.seasonHistory && !previousTier) {
      const season = chaosDraft.rankingSeason - 1;
      const scope = season > 0 ? `S${season} ${item.label}` : 'previous season';
      const tag = el('span', 'tier-rank-reference', previous ? `${scope} · ${previous.tier}` : `No ${scope} rank`);
      tag.style.setProperty('--reference-accent', item.color);
      if (previous) tag.title = 'This tier is absent from the current layout.';
      references.append(tag);
    }
    if (item && flags.cross) {
      for (const rank of draftRanks) {
        const tier = edits.chaos.tiers.find(tier => tier.id === rank.tier);
        if (!tier) continue;
        const tag = el('span', 'tier-rank-reference', `${rank.label} · ${tier.label}`);
        tag.style.setProperty('--reference-accent', rank.color);
        tag.title = `${rank.name} · ${tier.label}`;
        references.append(tag);
      }
      for (const snapshot of officialRankings) {
        if (snapshot.officialSeason !== chaosDraft.rankingSeason || snapshot.rarity === item.category ||
            draftRanks.some(rank => rank.id === snapshot.rarity)) continue;
        const sibling = items.chaos.find(card => card.cardSlug === item.cardSlug && card.category === snapshot.rarity);
        const rank = sibling && officialRank(snapshot, sibling.id);
        if (rank) references.append(officialRankChip(snapshot, rank, sibling, 'Official'));
      }
    }
    references.hidden = !references.childElementCount;
  }

  function officialRankChip(snapshot, rank, item, label) {
    const tag = el('span', 'tier-rank-reference', `${label} · S${snapshot.officialSeason} ${item.label} · ${rank.tier} (${rank.position}/${rank.total})`);
    tag.style.setProperty('--reference-accent', item.color);
    tag.title = `${formatOfficialSeason(snapshot.officialSeason)} · ${rank.tier} · row ${rank.position} of ${rank.total}`;
    const sourceSeason = snapshot.catalogSeason ?? LEGACY_CHAOS_SEASON;
    if (sourceSeason !== snapshot.officialSeason) tag.title += ` · Season ${sourceSeason} modifiers`;
    if (rank.modifier && (rank.modifier.name !== item.detail || rank.modifier.description !== item.description)) {
      tag.title += ` · ${rank.modifier.name} · Saved effect: ${rank.modifier.description}`;
      tag.append(el('span', 'tier-rank-reference-detail', 'Saved effect differs'));
    }
    return tag;
  }

  function renderRankingSeason() {
    const select = $('tier-ranking-season');
    if (!select.options.length) {
      for (const season of CHAOS_CATALOG_SEASONS) {
        const option = el('option', '', formatChaosSeason(season));
        option.value = String(season);
        select.append(option);
      }
    }
    select.value = String(chaosDraft.catalogSeason);
    const catalogNote = $('tier-season-catalog');
    catalogNote.hidden = chaosDraft.catalogSeason === chaosDraft.rankingSeason;
    catalogNote.textContent = `Official ranking label · ${formatOfficialSeason(chaosDraft.rankingSeason)}`;
  }

  function refreshOfficialRankings() {
    try {
      officialRankings = readOfficialRankings().filter(snapshot => snapshot.mode === 'chaos');
    } catch {
      officialRankings = [];
    }
    renderRankingSeason();
    updateCrossMarks();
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
    const edit = edits[boardKey()];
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
    status(index[boardKey()].get(card).name + (destination ? ' moved to ' + to + ' tier' : ' returned to the pool'));
  }

  function syncTierStructure(tiers) {
    const rarities = mode === 'chaos' ? chaosDraft.rarities : null;
    if (tiers === renderedTiers && rarities === renderedRarities) return;
    renderedTiers = tiers;
    renderedRarities = rarities;
    rows = new Map(tiers.map(tier => [tier.id, buildTierRow(tier, rarities)]));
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
    edits[boardKey()].tiers.forEach((tier, index) => {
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

  function activeFormMix() {
    if (classicFilter.category === 'all' && classicFilter.formMix !== 'all') return classicFilter.formMix;
  }

  function visibleRankings(forMode) {
    const { rankings } = edits[forMode];
    if (forMode !== 'classic') return rankings;
    const mix = activeFormMix();
    if (!classicAvailability && !mix) return rankings;
    return Object.fromEntries(Object.entries(rankings).map(([tier, cards]) => [
      tier, cards.filter(id => classicCardStatus(id) === 'available'
        && (!mix || classicFormGroupIncludes(mix, index.classic.get(id)))),
    ]));
  }

  function renderAvailability() {
    $('tier-availability-bar').hidden = mode !== 'classic';
    if (mode !== 'classic') return;
    const uncertain = classicAvailability
      ? items.classic.filter(card => classicCardStatus(card.id) === 'uncertain').length : 0;
    const hiddenRanked = classicAvailability
      ? Object.values(edits.classic.rankings).flat().filter(id => classicCardStatus(id) !== 'available').length : 0;
    datePicker.update(classicAvailability, { uncertain, hiddenRanked });
  }

  function renderBoard() {
    const edit = edits[boardKey()];
    const key = boardKey();
    const rankings = visibleRankings(key);
    syncTierStructure(edit.tiers);
    syncTierColors();
    const category = key === 'chaos' ? filters.chaos.category : 'all';
    for (const tier of edit.tiers) {
      const row = rows.get(tier.id);
      const grade = row.querySelector('.tier-rank-letter');
      const description = tierDescription(tier, key === 'chaos' ? category : 'classic');
      const descriptionNode = grade.querySelector('.tier-rank-description');
      descriptionNode.textContent = description;
      descriptionNode.hidden = !description;
      grade.classList.toggle('has-long-tier-label', tier.label.length > 3 || Boolean(description));
      if (description) grade.setAttribute('aria-description', description);
      else grade.removeAttribute('aria-description');

      const lane = el('div', 'tier-rank-lane');
      const cards = rankings[tier.id].map(id => index[key].get(id))
        .filter(card => category === 'all' || card.category === category);
      const tiles = el('div', 'tier-rank-cards');
      if (!cards.length) {
        const empty = el('span', 'tier-drop-outline');
        empty.setAttribute('aria-hidden', 'true');
        tiles.append(empty);
      }
      for (const card of cards) tiles.append(cardTile(card));
      lane.append(tiles);
      row.querySelector('.tier-rank-columns').replaceChildren(lane);
    }
    updateSummary();
  }

  function updateSummary() {
    const edit = edits[boardKey()];
    const assigned = Object.values(edit.rankings).flat();
    const key = boardKey();
    const count = key === 'chaos' ? assigned.filter(id => index.chaos.get(id).category === filters.chaos.category).length
      : Object.values(visibleRankings(key)).flat().length;
    const noun = key === 'chaos' ? 'modifier' : 'card';
    const mix = key === 'classic' ? classicFormGroup(activeFormMix()) : null;
    $('tier-board-summary').textContent = [
      count + ' ' + noun + (count === 1 ? '' : 's') + ' ranked', edit.title, mix?.label,
    ].filter(Boolean).join(' · ');
    $('tier-new').disabled = !assigned.length && !edit.title;
  }

  function renderPool() {
    const key = boardKey();
    const filter = filters[key];
    const ranked = new Set(Object.values(edits[key].rankings).flat());
    const query = filter.query.trim().toLowerCase();
    const normalize = text => text.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
    const queryKey = normalize(query);
    const category = key === 'classic' ? activeFormMix() ?? filter.category : filter.category;
    const eligible = items[key].filter(card => key === 'classic'
      ? classicCardStatus(card.id) === 'available' && classicFormGroupIncludes(category, card)
      : category === 'all' || category === card.category);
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
    const { past, future } = edits[boardKey()];
    $('tier-undo').disabled = past.length === 0;
    $('tier-redo').disabled = future.length === 0;
    $('tier-move-summary').textContent = past.length + ' to undo · ' + future.length + ' to redo';
    const list = $('tier-move-log');
    list.replaceChildren();
    const recent = [...future].reverse().map(entry => ({ ...entry, undone: true })).concat(past).reverse();
    if (!recent.length) list.append(el('li', 'tier-empty-history', 'Card moves will appear here.'));
    for (const entry of recent) {
      const item = index[boardKey()].get(entry.move.id);
      const line = el('li', entry.undone ? 'is-undone' : '');
      if (item) line.append(cardArt(item), el('strong', '', item.name + (item.detail && boardKey() === 'chaos' ? ' · ' + item.detail : '')));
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
    workspace.classList.toggle('has-tier-right-labels', flags.rightLabels);
    setPressed($('tier-names'), flags.names);
    setPressed($('tier-right-labels'), flags.rightLabels);
    setPressed($('tier-history-toggle'), flags.history);
    setPressed($('tier-cross'), flags.cross);
    setPressed($('tier-previous-season'), flags.seasonHistory);
    const grayscale = $('tier-monochrome');
    setPressed(grayscale, flags.monochrome);
    grayscale.title = flags.monochrome ? 'Switch tiers to color' : 'Switch tiers to grayscale';
    historyPanel.classList.toggle('is-open', flags.history);
    historyPanel.inert = !flags.history;
    updateCrossMarks();
  }

  function render() {
    const chaos = mode === 'chaos';
    const key = boardKey();
    const modifiers = key === 'chaos';
    workspace.dataset.mode = mode;
    picker.dataset.mode = mode;
    $('tier-editor').dataset.mode = mode;
    $('tier-editor').dataset.chaosView = chaos ? filters.chaos.category : '';
    $('tier-editor').dataset.catalogSeason = chaos ? String(chaosDraft.catalogSeason) : '';
    $('tier-editor').setAttribute('aria-labelledby', 'tier-mode-' + mode);
    for (const tab of document.querySelectorAll('[data-mode][role="tab"]')) {
      const selected = tab.dataset.mode === mode;
      tab.setAttribute('aria-selected', String(selected));
      tab.tabIndex = selected ? 0 : -1;
    }
    $('tier-board-title').textContent = modifiers ? 'Modifier tiers' : 'Card tiers';
    $('tier-pool-heading').textContent = modifiers ? 'Modifier pool' : 'Card pool';
    $('tier-modifier-tip').textContent = modifiers
      ? 'Double-click a modifier for its details.'
      : 'Compare shows the selected card’s modifier ranks.';
    $('tier-rarity-bar').hidden = !chaos;
    $('tier-season-controls').hidden = !chaos;
    $('tier-official').hidden = false;
    if (chaos) {
      renderRankingSeason();
      const rarityList = $('tier-rarities');
      if (rarityList.dataset.catalogSeason !== String(chaosDraft.catalogSeason)) {
        rarityList.replaceChildren();
        filterButtons(rarityList, [...chaosDraft.rarities, { id: 'cards', label: 'Cards' }], changeCategory);
        rarityList.dataset.catalogSeason = String(chaosDraft.catalogSeason);
      }
    }
    $('tier-compare-controls').hidden = !chaos;
    $('tier-cross').title = modifiers ? 'Show other rarity ranks while holding a modifier' : 'Show all modifier ranks while holding a card';
    $('tier-card-groups').hidden = chaos;
    renderFormMix();
    $('tier-search-label').textContent = modifiers ? 'Search modifiers' : 'Search cards';
    $('tier-search').placeholder = modifiers ? 'Search by card or modifier…' : 'Search cards…';
    $('tier-search').value = filters[key].query;
    $('tier-type').value = filters[key].type;
    $('tier-sort').querySelector('[value="modifier"]').hidden = !modifiers;
    $('tier-sort').value = filters[key].sort;
    for (const button of $('tier-rarities').children) setPressed(button, filters.chaos.category === button.dataset.filter);
    for (const button of $('tier-card-groups').children) setPressed(button, filters.classic.category === button.dataset.filter);
    syncFlags();
    renderRankings();
  }

  function changeCategory(category) {
    finishDrag(false);
    setPicked(null);
    if (mode === 'chaos') selectChaosCategory(category);
    else filters.classic.category = category;
    render();
    persist();
  }

  const formMixOptions = CLASSIC_FORM_CATEGORIES.map(({ id, label }) => {
    const option = el('label', 'tier-form-mix-option');
    const input = el('input');
    input.type = 'checkbox';
    input.value = id;
    input.addEventListener('change', () => {
      const categories = formMixOptions.filter(input => input.checked).map(input => input.value);
      changeFormMix(classicFormGroupForCategories(categories) ?? classicFilter.formMix);
    });
    option.append(input, el('span', '', label));
    $('tier-form-mix-options').append(option);
    return input;
  });

  function renderFormMix() {
    $('tier-form-mix').hidden = mode !== 'classic' || classicFilter.category !== 'all';
    const categories = classicFormGroup(classicFilter.formMix).categories;
    const total = formMixOptions.length;
    const included = categories?.length ?? total;
    for (const input of formMixOptions) {
      input.checked = !categories || categories.includes(input.value);
      input.disabled = input.checked && included === 1;
    }
    $('tier-form-mix-count').textContent = included === total ? 'All included' : `${included} of ${total} included`;
    $('tier-form-mix-reset').disabled = included === total;
  }

  function changeFormMix(group) {
    finishDrag(false);
    setPicked(null);
    classicFilter.formMix = group;
    renderFormMix();
    renderRankings();
    persist();
  }

  $('tier-form-mix-reset').addEventListener('click', () => {
    changeFormMix('all');
    $('tier-form-mix').querySelector('summary').focus();
  });

  filterButtons($('tier-card-groups'), CLASSIC_FORM_GROUPS.map(({ id, label }) => ({ id, label })), changeCategory);
  for (const tab of document.querySelectorAll('[role="tab"][data-mode]')) {
    tab.addEventListener('click', () => {
      if (mode === tab.dataset.mode) return;
      finishDrag(false);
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
      filters[boardKey()][key] = $(control).value;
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
  $('tier-edit').addEventListener('click', () => tierConfig.open(
    edits[boardKey()].tiers, edits[boardKey()].rankings, chaosDraft.modifierRarity, tierStyleMode(), chaosDraft.catalogSeason,
  ));
  $('tier-themes').addEventListener('click', () => themes.open());
  $('tier-cross').addEventListener('click', () => toggle('cross'));
  $('tier-previous-season').addEventListener('click', () => toggle('seasonHistory'));
  $('tier-ranking-season').addEventListener('change', event => {
    const season = Number(event.target.value);
    if (!seasonDrafts.has(season) || season === chaosDraft.catalogSeason) return;
    finishDrag(false);
    setPicked(null);
    selectCatalog(season);
    render();
    persist();
  });
  $('tier-history-toggle').addEventListener('click', () => toggle('history'));
  $('tier-names').addEventListener('click', () => toggle('names'));
  $('tier-right-labels').addEventListener('click', () => toggle('rightLabels'));
  $('tier-undo').addEventListener('click', () => stepHistory('undo'));
  $('tier-redo').addEventListener('click', () => stepHistory('redo'));
  $('tier-new').addEventListener('click', () => {
    setPicked(null);
    record(emptyRankings(edits[boardKey()].tiers), { label: 'Started a new list' }, { title: '' });
    renderRankings();
    persist();
    status('Started a new list. Use Undo to restore the previous draft.');
  });
  $('tier-save').addEventListener('click', () => archive.openSave());
  $('tier-archive').addEventListener('click', () => archive.openArchive());
  $('tier-official').addEventListener('click', () => official.openArchive());
  window.addEventListener('storage', event => {
    if (isOfficialRankingStorageKey(event.key)) refreshOfficialRankings();
    else if (flags.seasonHistory && isChaosRankStorageKey(event.key)) updateCrossMarks();
  });
  returnButton.addEventListener('click', event => {
    if (picked) place(picked, null, null, event.detail === 0);
  });

  $('tier-export').addEventListener('click', async () => {
    const button = $('tier-export');
    const exportMode = mode;
    const key = boardKey();
    const edit = edits[key];
    const monochrome = exportMode === 'chaos' && flags.monochrome;
    const rankings = visibleRankings(key);
    const scope = exportMode === 'classic' ? classicAvailability : null;
    const rarityGroups = chaosDraft.rarities.filter(rarity => rarity.id !== 'legendary' ||
      Object.values(rankings).some(ids => ids.some(id => index.chaos.get(id)?.category === rarity.id)));
    const groups = (key === 'chaos' ? rarityGroups : [{}]).map(group => ({
      label: group.label, color: group.color,
      tiers: edit.tiers.map((tier, position) => ({
        label: tier.label, description: tierDescription(tier, key === 'chaos' ? group.id : 'classic'), color: tierColor(tier, position, monochrome),
        cards: rankings[tier.id].map(id => index[key].get(id))
          .filter(card => !group.id || card.category === group.id)
          .map(card => ({ ...card, label: card.detail })),
      })),
    }));
    button.disabled = true;
    button.setAttribute('aria-busy', 'true');
    try {
      const result = await exportTierListPng({
        title: edit.title || (key === CHAOS_CARDS ? 'C.H.A.O.S. Card Tier List' : MODES[exportMode] + ' Tier List'),
        subtitle: 'IN MID-LADDER · ' + MODES[exportMode] + (scope
          ? ' · ' + (scope.season || 'Through ' + formatDate(scope.cutoff))
          : exportMode === 'chaos' ? ' · ' + formatChaosSeason(chaosDraft.catalogSeason) : ''),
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
    if (suppressClick || !(event.target instanceof Element) || picker.contains(event.target) || event.target.closest('#tier-cross, #tier-previous-season')) return;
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
  let comparisonTimer;
  let detailItem;
  let detailHasRename = false;
  const detailCompare = $('tier-detail-compare');
  const detailComparison = $('tier-detail-change');

  function setDetailComparison(expanded, animate = false) {
    clearTimeout(comparisonTimer);
    detail.classList.remove('is-comparison-closing');
    detailCompare.setAttribute('aria-expanded', String(expanded));
    $('tier-detail-compare-label').textContent = expanded ? 'Hide comparison' : 'Compare change';
    detailComparison.inert = !expanded;
    if (!expanded && animate && !matchMedia('(prefers-reduced-motion: reduce)').matches) {
      detail.classList.add('is-comparison-closing');
      comparisonTimer = setTimeout(() => setDetailComparison(false), 140);
      return;
    }
    detail.classList.toggle('is-comparing', expanded);
    detailComparison.hidden = !expanded;
    $('tier-detail-description').hidden = expanded;
    detail.setAttribute('aria-describedby', expanded ? 'tier-detail-change-after' : 'tier-detail-description');
    const showNamesInComparison = expanded && detailHasRename;
    $('tier-detail-rarity').textContent = showNamesInComparison ? detailItem.label : `${detailItem.name} · ${detailItem.label}`;
    $('tier-detail-name').textContent = showNamesInComparison ? detailItem.name : detailItem.detail;
  }

  function openDetail(tile) {
    const item = index.chaos.get(tile.dataset.card);
    if (!item || detail.open) return;
    setPicked(null);
    detailTrigger = tile;
    detailItem = item;
    const rect = tile.getBoundingClientRect();
    const centerX = Math.max(-160, Math.min(160, rect.left + rect.width / 2 - innerWidth / 2));
    const centerY = Math.max(-100, Math.min(100, rect.top + rect.height / 2 - innerHeight / 2));
    detail.style.setProperty('--detail-x', centerX + 'px');
    detail.style.setProperty('--detail-y', centerY + 'px');
    detail.style.setProperty('--detail-accent', item.color);
    $('tier-detail-art').replaceChildren(cardArt(item, true));
    $('tier-detail-description').textContent = item.description;
    const change = chaosModifierChange(chaosDraft.catalogSeason, item.id);
    const { beforeName, afterName } = change ?? {};
    detailHasRename = Boolean(beforeName && afterName && beforeName !== afterName);
    setDetailComparison(false);
    const effectSource = $('tier-detail-effect-source');
    effectSource.hidden = item.category !== 'legendary' || !item.sourceUrl;
    if (effectSource.hidden) effectSource.removeAttribute('href');
    else effectSource.href = item.sourceUrl;
    detailCompare.hidden = !change?.before;
    $('tier-detail-actions').hidden = detailCompare.hidden && effectSource.hidden;
    if (change?.before) {
      const previousSeason = CHAOS_CATALOG_SEASONS.findLast(season => season < chaosDraft.catalogSeason);
      $('tier-detail-before-season').textContent = previousSeason ? formatChaosSeason(previousSeason) : '';
      $('tier-detail-after-season').textContent = formatChaosSeason(chaosDraft.catalogSeason);
      $('tier-detail-change-before').textContent = change.before;
      $('tier-detail-change-after').textContent = change.beforeIsSnapshot ? item.description : change.after ?? item.description;
      const previousName = $('tier-detail-change-before-name');
      const currentName = $('tier-detail-change-after-name');
      previousName.hidden = currentName.hidden = !detailHasRename;
      previousName.textContent = detailHasRename ? beforeName : '';
      currentName.textContent = detailHasRename ? afterName : '';
      const source = $('tier-detail-change-source');
      source.hidden = !change.sourceUrl;
      if (change.sourceUrl) source.href = change.sourceUrl;
      else source.removeAttribute('href');
    }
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
    if (boardKey() === 'chaos' && tile && event.button === 0) openDetail(tile);
  });
  detailCompare.addEventListener('click', () => setDetailComparison(detailCompare.getAttribute('aria-expanded') !== 'true', true));
  detail.addEventListener('close', () => {
    if (!detail.open) setDetailComparison(false);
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
    const held = index[boardKey()].get(gesture.card);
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
    const item = index[boardKey()].get(gesture.card);
    gesture.ghost = el('div', 'tier-drag-ghost');
    gesture.ghost.dataset.mode = mode;
    const references = el('div', 'tier-rank-references');
    references.hidden = true;
    gesture.ghost.append(cardArt(item, true), references);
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

  const sourceNote = $('tier-source-note');
  for (const [label, url] of [
    ['RoyaleAPI modifier stats', CHAOS_SOURCE],
    ['modifier catalog', CHAOS_CATALOG_SOURCE],
    ['Namu Wiki modifier list', CHAOS_NAMU_SOURCE + '#s-4'],
    ['October roster', CHAOS_SEASON_3_SOURCE],
    ['Season 4 update', CHAOS_SEASON_4_SOURCE],
  ]) {
    const link = el('a', '', label);
    link.href = url;
    link.target = '_blank';
    link.rel = 'noreferrer';
    sourceNote.append(sourceNote.childNodes.length ? ' · ' : 'C.H.A.O.S. sources · ', link);
  }

  $('tier-load-message').hidden = true;
  workspace.hidden = false;
  refreshOfficialRankings();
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
