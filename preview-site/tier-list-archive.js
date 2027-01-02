import { MODES, classicFormGroup, validateTiers } from './tier-list-model.js';
import { normalizeAvailability } from './tier-list-availability.js';
import { formatChaosSeason } from './chaos-card-history.js';

export const TIER_LIST_SNAPSHOT_PREFIX = 'clash-meta-lab:tier-list-snapshot:v1:';
const modeLabels = { ...MODES, chaosCards: 'C.H.A.O.S. Cards' };
const trendLabels = { classic: 'Card or form', chaos: 'Modifier', chaosCards: 'Card' };
const seriesColors = ['#73c8ff', '#ffc06f', '#c591ff', '#72e0b0', '#ff8ba3', '#ebe17b', '#89a7ff'];
const fullDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const shortDate = new Intl.DateTimeFormat(undefined, { month: 'short', day: 'numeric', year: '2-digit', timeZone: 'UTC' });

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className = 'tier-archive-button') {
  const node = element('button', className, text);
  node.type = 'button';
  return node;
}

function today() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function timestamp(date) {
  return Date.parse(`${date}T00:00:00Z`);
}

function availabilityScope(mode, availability) {
  return mode === 'classic' ? normalizeAvailability(availability) ?? undefined : undefined;
}

function catalogScope(mode, season) {
  if (mode === 'classic') return undefined;
  // Existing snapshots without a catalog season used the Season 3 modifiers.
  return Number.isSafeInteger(season) && season > 0 ? season : 3;
}

export function readTierListSnapshots(defaultTiers, storage = globalThis.localStorage) {
  const snapshots = [];
  for (let index = 0; index < storage.length; index++) {
    const key = storage.key(index);
    if (!key?.startsWith(TIER_LIST_SNAPSHOT_PREFIX)) continue;
    const raw = storage.getItem(key);
    if (raw !== null) snapshots.push(JSON.parse(raw));
  }
  if (snapshots.some(snapshot => (
    !snapshot || !Object.hasOwn(modeLabels, snapshot.mode) ||
    ['id', 'title', 'creator', 'season', 'date', 'savedAt'].some(key => typeof snapshot[key] !== 'string') ||
    !Number.isFinite(timestamp(snapshot.date)) || !snapshot.rankings ||
    Object.values(snapshot.rankings).some(ids => !Array.isArray(ids) || ids.some(id => typeof id !== 'string'))
  ))) {
    throw new Error('Invalid tier-list archive');
  }
  return snapshots.map(snapshot => ({
    ...snapshot,
    tiers: snapshot.tiers ? validateTiers(snapshot.tiers) : defaultTiers,
    availability: availabilityScope(snapshot.mode, snapshot.availability),
    formMix: snapshot.mode === 'classic' ? classicFormGroup(snapshot.formMix)?.id : undefined,
    catalogSeason: catalogScope(snapshot.mode, snapshot.catalogSeason),
  }));
}

function byDate(first, second) {
  return first.date.localeCompare(second.date) || first.savedAt.localeCompare(second.savedAt);
}

function field(label, control) {
  const wrapper = element('label', 'tier-archive-field');
  wrapper.append(element('span', '', label), control);
  return wrapper;
}

function dateElement(date) {
  const node = element('time', '', fullDate.format(timestamp(date)));
  node.dateTime = date;
  return node;
}

function creatorLabel(creator) {
  return creator || 'Personal';
}

function makeSeries(snapshots, id) {
  const groups = new Map();
  for (const snapshot of snapshots.toSorted(byDate)) {
    const key = snapshot.creator.toLocaleLowerCase();
    if (!groups.has(key)) groups.set(key, { label: creatorLabel(snapshot.creator), points: [] });
    const rank = snapshot.tiers.findIndex(tier => snapshot.rankings[tier.id]?.includes(id));
    groups.get(key).points.push({ snapshot, rank });
  }
  return [...groups.values()]
    .filter(group => group.points.some(({ rank }) => rank >= 0))
    .sort((first, second) => first.label.localeCompare(second.label))
    .map((group, index) => ({ ...group, color: seriesColors[index % seriesColors.length] }));
}

function tierPosition(rank, count) {
  return rank / Math.max(count - 1, 1);
}

function chartAxis(series) {
  const ranked = series.flatMap(group => group.points.filter(({ rank }) => rank >= 0));
  const layout = ranked[0].snapshot.tiers;
  const relative = ranked.some(({ snapshot: { tiers } }) => (
    tiers.length !== layout.length || tiers.some((tier, index) => (
      tier.id !== layout[index].id || tier.label !== layout[index].label
    ))
  ));
  const ticks = relative
    ? [{ label: 'Top', position: 0 }, { label: 'Middle', position: 0.5 }, { label: 'Bottom', position: 1 }]
    : layout.map(({ label }, rank) => ({ label, position: tierPosition(rank, layout.length) }));
  return { relative, ticks };
}

function axisLabel(context, label, maxWidth) {
  if (context.measureText(label).width <= maxWidth) return label;
  const characters = Array.from(label);
  while (characters.length && context.measureText(characters.join('') + '…').width > maxWidth) characters.pop();
  return characters.join('') + '…';
}

function renderChart(canvas, series, axis) {
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;
  if (!width || !height) return;

  const context = canvas.getContext('2d');
  if (!context) return;

  const scale = window.devicePixelRatio || 1;
  canvas.width = Math.round(width * scale);
  canvas.height = Math.round(height * scale);
  context.scale(scale, scale);
  context.font = '12px Inter, Arial, sans-serif';
  context.textBaseline = 'middle';
  const labelWidth = Math.min(width * 0.3, Math.max(...axis.ticks.map(({ label }) => context.measureText(label).width)));
  const left = Math.max(35, labelWidth + 17);
  const right = width - 25;
  const top = 19;
  const bottom = height - 38;
  const y = position => top + (bottom - top) * position;
  const dates = [...new Set(series.flatMap(group => group.points.map(({ snapshot }) => timestamp(snapshot.date))))]
    .sort((first, second) => first - second);
  const start = dates[0];
  const span = dates.at(-1) - start;
  const x = date => span ? left + (right - left) * (date - start) / span : (left + right) / 2;

  axis.ticks.forEach(({ label, position }) => {
    context.strokeStyle = '#303d57';
    context.beginPath();
    context.moveTo(left, y(position));
    context.lineTo(right, y(position));
    context.stroke();
    context.fillStyle = '#c0cce0';
    context.textAlign = 'right';
    context.fillText(axisLabel(context, label, left - 17), left - 9, y(position));
  });

  context.fillStyle = '#a8b8d0';
  context.textAlign = 'center';
  const tickFormat = span >= 90 * 86_400_000 ? shortDate : fullDate;
  let previousTickEnd = 0;
  dates.forEach((date, index) => {
    const label = tickFormat.format(date);
    const labelWidth = context.measureText(label).width;
    const center = Math.max(labelWidth / 2 + 6, Math.min(width - labelWidth / 2 - 6, x(date)));
    if (center - labelWidth / 2 < previousTickEnd) return;
    if (index > 0 && index < dates.length - 1 && center + labelWidth + 26 > right) return;
    context.fillText(label, center, height - 13);
    previousTickEnd = center + labelWidth / 2 + 12;
  });

  for (const group of series) {
    context.beginPath();
    context.lineWidth = 2.5;
    context.lineJoin = 'round';
    context.strokeStyle = group.color;
    let connected = false;
    for (const { snapshot, rank } of group.points) {
      if (rank < 0) {
        connected = false;
        continue;
      }
      const dateX = x(timestamp(snapshot.date));
      const dateY = y(tierPosition(rank, snapshot.tiers.length));
      if (connected) context.lineTo(dateX, dateY);
      else context.moveTo(dateX, dateY);
      connected = true;
    }
    context.stroke();

    for (const { snapshot, rank } of group.points) {
      if (rank < 0) continue;
      context.beginPath();
      context.arc(x(timestamp(snapshot.date)), y(tierPosition(rank, snapshot.tiers.length)), 4, 0, 2 * Math.PI);
      context.fillStyle = group.color;
      context.fill();
      context.lineWidth = 1.25;
      context.strokeStyle = '#111b2b';
      context.stroke();
    }
  }
}

function rankingTable(series, relative) {
  const details = element('details', 'tier-archive-rankings');
  details.append(element('summary', '', 'View recorded ranks'));
  const table = element('table');
  const heading = element('tr');
  const columns = ['Date', 'Tier list', 'Creator', 'Tier'];
  if (relative) columns.push('Position');
  for (const label of columns) {
    const column = element('th', '', label);
    column.scope = 'col';
    heading.append(column);
  }
  const head = element('thead');
  head.append(heading);
  const body = element('tbody');
  const points = series.flatMap(group => group.points).sort((first, second) => byDate(second.snapshot, first.snapshot));
  for (const { snapshot, rank } of points) {
    const row = element('tr');
    const date = element('td');
    date.append(dateElement(snapshot.date));
    row.append(date, element('td', '', snapshot.title), element('td', '', creatorLabel(snapshot.creator)),
      element('td', '', snapshot.tiers[rank]?.label ?? 'Unranked'));
    if (relative) row.append(element('td', '', rank < 0 ? '—' : `${rank + 1} of ${snapshot.tiers.length}`));
    body.append(row);
  }
  table.append(head, body);
  details.append(table);
  return details;
}

export function createTierArchive({ root, tiers: defaultTiers, getState, onLoad, onSave, onSaveOfficial, onStatus }) {
  const dialog = element('dialog', 'tier-archive-dialog');
  dialog.setAttribute('aria-labelledby', 'tier-archive-title');
  const heading = element('h2', '', 'Tier lists');
  heading.id = 'tier-archive-title';
  const close = button('×', 'tier-archive-close');
  close.setAttribute('aria-label', 'Close tier list dialog');
  close.addEventListener('click', () => dialog.close());
  const header = element('div', 'tier-archive-header');
  header.append(heading, close);
  const content = element('div', 'tier-archive-content');
  dialog.append(header, content);
  root.append(dialog);

  let resizeObserver;
  const metadata = {};
  const selectedTrend = {};

  dialog.addEventListener('close', () => {
    if (!dialog.open) resizeObserver?.disconnect();
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const bounds = dialog.getBoundingClientRect();
    if (event.clientX < bounds.left || event.clientX > bounds.right ||
      event.clientY < bounds.top || event.clientY > bounds.bottom) dialog.close();
  });

  function show(view, title) {
    resizeObserver?.disconnect();
    dialog.dataset.view = view;
    heading.textContent = title;
    content.replaceChildren();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
  }

  function openSave() {
    const { mode, rankings, tiers, title: draftTitle, availability, season: draftSeason, catalogSeason, formMix } = getState();
    const scope = availabilityScope(mode, availability);
    const catalog = catalogScope(mode, catalogSeason);
    const archiveKey = catalog ? `${mode}:${catalog}` : mode;
    show('save', `Save ${modeLabels[mode]} tier list`);
    const previous = draftTitle && metadata[archiveKey]?.title === draftTitle ? metadata[archiveKey] : undefined;
    const form = element('form', 'tier-archive-save-form');
    const name = element('input');
    name.name = 'title';
    name.value = draftTitle || `${classicFormGroup(formMix)?.label ?? modeLabels[mode]} tier list`;
    name.maxLength = 100;
    name.required = true;
    const date = element('input');
    date.type = 'date';
    date.name = 'ranking-date';
    date.value = today();
    date.required = true;
    const season = element('input');
    season.name = 'season';
    season.value = scope ? scope.season ?? '' : previous?.season ?? draftSeason ?? (catalog ? formatChaosSeason(catalog) : '');
    season.placeholder = 'Optional';
    season.maxLength = 60;
    const creator = element('input');
    creator.name = 'creator';
    creator.value = previous?.creator ?? '';
    creator.placeholder = 'Leave blank for a personal list';
    creator.maxLength = 80;
    const error = element('p', 'tier-archive-error');
    error.setAttribute('role', 'alert');
    error.hidden = true;
    const actions = element('div', 'tier-archive-actions');
    const cancel = button('Cancel');
    cancel.addEventListener('click', () => dialog.close());
    const submit = button('Save snapshot', 'tier-archive-button tier-archive-primary');
    submit.type = 'submit';
    actions.append(cancel);
    if (onSaveOfficial) {
      const official = button('Save as official');
      official.addEventListener('click', () => {
        dialog.close();
        onSaveOfficial();
      });
      actions.append(official);
    }
    actions.append(submit);
    const dateFields = element('div', 'tier-archive-date-fields');
    dateFields.append(field('Ranking date', date), field('Season', season));
    form.append(field('List name', name), field('Creator', creator), dateFields, error, actions);
    form.addEventListener('submit', event => {
      event.preventDefault();
      const title = name.value.trim();
      if (!title) {
        error.textContent = 'Enter a name for this tier list.';
        error.hidden = false;
        name.focus();
        return;
      }
      const snapshot = {
        id: crypto.randomUUID?.() ?? `${Date.now()}-${crypto.getRandomValues(new Uint32Array(1))[0]}`,
        mode, rankings, tiers: validateTiers(tiers), title, creator: creator.value.trim(), season: season.value.trim(),
        date: date.value, savedAt: new Date().toISOString(),
      };
      if (scope) snapshot.availability = scope;
      if (formMix) snapshot.formMix = formMix;
      if (catalog) snapshot.catalogSeason = catalog;
      try {
        localStorage.setItem(TIER_LIST_SNAPSHOT_PREFIX + snapshot.id, JSON.stringify(snapshot));
      } catch {
        error.textContent = 'Could not save this list in browser storage.';
        error.hidden = false;
        return;
      }
      metadata[archiveKey] = snapshot;
      dialog.close();
      onSave?.(snapshot);
      onStatus?.(`Saved ${snapshot.title}.`);
    });
    content.append(form, element('p', 'tier-archive-note', 'Snapshots are saved in this browser.'));
    name.focus();
    name.select();
  }

  function openArchive() {
    const { mode, items, catalogSeason } = getState();
    const catalog = catalogScope(mode, catalogSeason);
    const archiveKey = catalog ? `${mode}:${catalog}` : mode;
    show('archive', catalog ? `${modeLabels[mode]} rankings · ${formatChaosSeason(catalog)}` : `${modeLabels[mode]} ranking archive`);
    let snapshots;
    try {
      snapshots = readTierListSnapshots(defaultTiers).filter(snapshot => snapshot.mode === mode && snapshot.catalogSeason === catalog)
        .sort((first, second) => byDate(second, first));
    } catch {
      const error = element('p', 'tier-archive-error', 'Could not read tier lists from browser storage.');
      error.setAttribute('role', 'alert');
      content.append(error);
      return;
    }
    const views = element('div', 'tier-archive-views');
    views.setAttribute('role', 'group');
    views.setAttribute('aria-label', 'Archive view');
    const listsButton = button('Saved lists');
    const trendsButton = button('Rank trends');
    views.append(listsButton, trendsButton);
    const panel = element('div', 'tier-archive-panel');
    content.append(views, panel);

    function selectView(view) {
      resizeObserver?.disconnect();
      listsButton.setAttribute('aria-pressed', String(view === 'lists'));
      trendsButton.setAttribute('aria-pressed', String(view === 'trends'));
      panel.replaceChildren();
      if (view === 'lists') {
        if (!snapshots.length) {
          panel.append(element('p', 'tier-archive-empty', 'Saved snapshots for this mode will appear here.'));
          return;
        }
        const list = element('ul', 'tier-archive-list');
        for (const snapshot of snapshots) {
          const row = element('li', 'tier-archive-entry');
          const description = element('div', 'tier-archive-entry-copy');
          const detail = element('div', 'tier-archive-entry-meta');
          const ranked = snapshot.tiers.reduce((total, { id }) => total + (snapshot.rankings[id]?.length ?? 0), 0);
          detail.append(dateElement(snapshot.date), element('span', '', creatorLabel(snapshot.creator)));
          const seasonLabel = snapshot.season || (catalog ? formatChaosSeason(catalog) : '');
          if (seasonLabel) detail.append(element('span', '', seasonLabel));
          if (snapshot.formMix) detail.append(element('span', '', classicFormGroup(snapshot.formMix).label));
          detail.append(element('span', '', `${ranked} ranked`));
          description.append(element('strong', '', snapshot.title), detail);
          const load = button('Load');
          load.setAttribute('aria-label', `Load ${snapshot.title} from ${fullDate.format(timestamp(snapshot.date))}`);
          load.addEventListener('click', () => {
            metadata[archiveKey] = snapshot;
            dialog.close();
            onLoad(snapshot);
          });
          row.append(description, load);
          list.append(row);
        }
        panel.append(list);
        return;
      }

      const ranks = new Set(snapshots.flatMap(snapshot => snapshot.tiers.flatMap(({ id }) => snapshot.rankings[id] ?? [])));
      const options = items.filter(item => ranks.has(item.id))
        .sort((first, second) => first.name.localeCompare(second.name) || (first.detail ?? '').localeCompare(second.detail ?? ''));
      if (!options.length) {
        panel.append(element('p', 'tier-archive-empty', 'Save a snapshot with ranked entries to start tracking changes.'));
        return;
      }
      const choice = element('select');
      for (const item of options) {
        const detail = mode === 'chaosCards' ? '' : item.detail || item.label || item.category;
        const option = element('option', '', detail ? `${item.name} · ${detail}` : item.name);
        option.value = item.id;
        choice.append(option);
      }
      if (options.some(item => item.id === selectedTrend[archiveKey])) choice.value = selectedTrend[archiveKey];
      const graph = element('div', 'tier-archive-graph');
      panel.append(field(trendLabels[mode], choice), graph);

      function drawTrend() {
        resizeObserver?.disconnect();
        selectedTrend[archiveKey] = choice.value;
        const series = makeSeries(snapshots, choice.value);
        const axis = chartAxis(series);
        const canvas = element('canvas', 'tier-archive-chart');
        canvas.setAttribute('role', 'img');
        canvas.setAttribute('aria-label', `Tier rankings over time for ${choice.selectedOptions[0].textContent}`);
        const legend = element('ul', 'tier-archive-legend');
        for (const group of series) {
          const entry = element('li', '', group.label);
          entry.style.setProperty('--tier-series-color', group.color);
          legend.append(entry);
        }
        graph.replaceChildren(canvas, legend, rankingTable(series, axis.relative));
        if (axis.relative) {
          const note = element('p', 'tier-archive-position-note', 'This chart shows position from top to bottom within each saved tier list.');
          note.id = 'tier-archive-position-note';
          canvas.setAttribute('aria-describedby', note.id);
          graph.prepend(note);
        }
        const draw = () => renderChart(canvas, series, axis);
        resizeObserver = new ResizeObserver(draw);
        resizeObserver.observe(canvas);
        draw();
      }

      choice.addEventListener('change', drawTrend);
      drawTrend();
    }

    listsButton.addEventListener('click', () => selectView('lists'));
    trendsButton.addEventListener('click', () => selectView('trends'));
    selectView('lists');
    listsButton.focus();
  }

  return { openSave, openArchive };
}
