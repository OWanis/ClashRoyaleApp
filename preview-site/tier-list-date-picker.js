import { normalizeAvailability } from './tier-list-availability.js';

const longDate = new Intl.DateTimeFormat('en', {
  dateStyle: 'long',
  timeZone: 'UTC',
});

function dateLabel(value) {
  return longDate.format(new Date(value + 'T00:00:00Z'));
}

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className, label) {
  const node = element('button', className, text);
  node.type = 'button';
  if (label) node.setAttribute('aria-label', label);
  return node;
}

function decorativeIcon(className) {
  const icon = element('span', className);
  icon.setAttribute('aria-hidden', 'true');
  return icon;
}

export function createTierDatePicker({ root, seasons, onChange }) {
  const seasonChoices = new Map();
  for (const season of seasons.filter(({ end }) => end)) {
    const key = 'Season ' + season.id;
    const range = `${dateLabel(season.start)} – ${dateLabel(season.end)}`;
    seasonChoices.set(key, {
      ...season,
      key,
      range,
      search: [key, 'S' + season.id, season.label, range, season.start, season.end].join(' ').toLowerCase(),
    });
  }

  const trigger = button('', 'tier-date-trigger');
  trigger.setAttribute('aria-haspopup', 'dialog');
  trigger.setAttribute('aria-controls', 'tier-date-dialog');
  trigger.setAttribute('aria-expanded', 'false');
  const triggerCopy = element('span', 'tier-date-trigger-copy');
  const triggerValue = element('strong', 'tier-date-trigger-value', 'All dates');
  const triggerRange = element('span', 'tier-date-trigger-range');
  triggerRange.hidden = true;
  triggerCopy.append(element('span', 'tier-date-trigger-label', 'Available through'), triggerValue, triggerRange);
  const triggerAction = element('span', 'tier-date-trigger-action', 'Change');
  triggerAction.setAttribute('aria-hidden', 'true');
  trigger.append(decorativeIcon('tier-date-calendar'), triggerCopy, triggerAction);
  const note = element('p', 'tier-date-note');
  note.setAttribute('role', 'status');
  note.hidden = true;

  const dialog = element('dialog', 'tier-date-dialog');
  dialog.id = 'tier-date-dialog';
  dialog.setAttribute('aria-labelledby', 'tier-date-title');
  const form = element('form', 'tier-date-form');
  const header = element('header', 'tier-date-header');
  const heading = element('h2', '', 'Card availability');
  heading.id = 'tier-date-title';
  const close = button('×', 'tier-button tier-date-close', 'Close date picker');
  header.append(decorativeIcon('tier-date-calendar'), heading, close);

  const body = element('div', 'tier-date-body');
  const modeGroup = element('fieldset', 'tier-date-modes');
  modeGroup.append(element('legend', 'tier-sr', 'Filter by'));
  const modeInputs = new Map();
  for (const [value, label] of [['all', 'All dates'], ['season', 'Season'], ['date', 'Date']]) {
    const option = element('label', 'tier-date-mode');
    const input = element('input');
    input.type = 'radio';
    input.name = 'tier-date-mode';
    input.value = value;
    option.append(input, element('span', '', label));
    modeGroup.append(option);
    modeInputs.set(value, input);
  }

  const allPanel = element('p', 'tier-date-all', 'Include every form in the Classic card catalog.');
  const seasonPanel = element('div', 'tier-date-season-panel');
  const searchField = element('label', 'tier-date-search');
  const search = element('input');
  search.type = 'search';
  search.placeholder = 'Search by season, month, or year…';
  search.autocomplete = 'off';
  searchField.append(element('span', 'tier-sr', 'Search seasons'), decorativeIcon('tier-date-search-icon'), search);
  const seasonList = element('fieldset', 'tier-date-season-list');
  seasonList.append(element('legend', 'tier-sr', 'Choose a season'));
  const seasonRows = new Map();
  for (const season of seasonChoices.values()) {
    const row = element('label', 'tier-date-season-choice');
    const input = element('input');
    input.type = 'radio';
    input.name = 'tier-date-season';
    input.value = season.key;
    const copy = element('span', 'tier-date-season-copy');
    copy.append(element('strong', '', season.label), element('span', 'tier-date-season-range', season.range));
    row.append(input, copy);
    seasonList.append(row);
    seasonRows.set(season.key, { row, input });
  }
  const results = element('span', 'tier-sr');
  results.setAttribute('role', 'status');
  const noMatches = element('p', 'tier-date-no-matches', 'No seasons match this search.');
  noMatches.hidden = true;
  seasonPanel.append(searchField, results, seasonList, noMatches);

  const datePanel = element('div', 'tier-date-day-panel');
  const dateField = element('label', 'tier-date-day');
  const day = element('input');
  day.type = 'date';
  const dateReadout = element('p', 'tier-date-day-readout');
  dateReadout.setAttribute('role', 'status');
  dateField.append(element('span', '', 'Cutoff date'), day);
  datePanel.append(dateField, dateReadout);

  body.append(modeGroup, allPanel, seasonPanel, datePanel);
  const footer = element('footer', 'tier-date-footer');
  const draftSummary = element('p', 'tier-date-draft-summary');
  const actions = element('div', 'tier-date-actions');
  const cancel = button('Cancel', 'tier-button tier-button-plain');
  const apply = button('Apply', 'tier-button tier-button-primary');
  apply.type = 'submit';
  actions.append(cancel, apply);
  footer.append(draftSummary, actions);
  form.append(header, body, footer);
  dialog.append(form);
  root.replaceChildren(trigger, note, dialog);

  let committed = null;
  let draftMode = 'all';
  let draftSeason = '';

  function update(scope, { uncertain = 0, hiddenRanked = 0 } = {}) {
    committed = normalizeAvailability(scope);
    const currentSeason = committed && seasonChoices.get(committed.season);
    triggerValue.textContent = committed
      ? currentSeason?.label ?? committed.season ?? dateLabel(committed.cutoff)
      : 'All dates';
    const range = currentSeason && currentSeason.end === committed.cutoff
      ? currentSeason.range
      : committed?.season ? 'Through ' + dateLabel(committed.cutoff) : '';
    triggerRange.textContent = range;
    triggerRange.hidden = !range;
    trigger.classList.toggle('has-scope', Boolean(committed));

    const details = [];
    if (committed && uncertain) {
      details.push(uncertain + (uncertain === 1 ? ' form has' : ' forms have') + ' uncertain release timing.');
    }
    if (committed && hiddenRanked) {
      details.push(hiddenRanked + (hiddenRanked === 1 ? ' ranked form is' : ' ranked forms are') + ' outside this view.');
    }
    const message = details.join(' ');
    if (note.textContent !== message) note.textContent = message;
    note.hidden = !details.length;
  }

  function syncSearch() {
    const terms = search.value.trim().toLowerCase().split(/\s+/);
    let count = 0;
    for (const [key, { row }] of seasonRows) {
      const match = terms.every(term => seasonChoices.get(key).search.includes(term));
      row.hidden = !match;
      if (match) count++;
    }
    results.textContent = `${count} ${count === 1 ? 'season' : 'seasons'}`;
    seasonList.hidden = count === 0;
    noMatches.hidden = count !== 0;
  }

  function draftScope() {
    if (draftMode === 'all') return null;
    if (draftMode === 'date') return normalizeAvailability({ cutoff: day.value }) ?? undefined;
    const chosen = seasonChoices.get(draftSeason);
    return chosen ? { cutoff: chosen.end, season: chosen.key } : undefined;
  }

  function syncDraft() {
    allPanel.hidden = draftMode !== 'all';
    seasonPanel.hidden = draftMode !== 'season';
    datePanel.hidden = draftMode !== 'date';
    day.required = draftMode === 'date';
    const scope = draftScope();
    apply.disabled = scope === undefined;
    const chosen = scope?.season && seasonChoices.get(scope.season);
    const summary = chosen?.label ?? (scope ? dateLabel(scope.cutoff) : '');
    draftSummary.textContent = summary;
    draftSummary.hidden = !summary;
    dateReadout.textContent = draftMode === 'date' && scope ? 'Through ' + summary + ', inclusive.' : '';
    dateReadout.hidden = !dateReadout.textContent;
  }

  trigger.addEventListener('click', () => {
    const currentSeason = committed && seasonChoices.get(committed.season);
    draftSeason = currentSeason && currentSeason.end === committed.cutoff ? currentSeason.key : '';
    draftMode = draftSeason ? 'season' : committed ? 'date' : 'all';
    modeInputs.get(draftMode).checked = true;
    for (const [key, { input }] of seasonRows) input.checked = key === draftSeason;
    day.value = committed?.cutoff ?? '';
    search.value = '';
    syncSearch();
    syncDraft();
    dialog.showModal();
    trigger.setAttribute('aria-expanded', 'true');
    modeInputs.get(draftMode).focus();
    if (draftSeason) seasonRows.get(draftSeason).row.scrollIntoView({ block: 'nearest' });
    else seasonList.scrollTop = 0;
  });

  modeGroup.addEventListener('change', event => {
    draftMode = event.target.value;
    syncDraft();
  });
  seasonList.addEventListener('change', event => {
    draftSeason = event.target.value;
    syncDraft();
  });
  search.addEventListener('input', syncSearch);
  search.addEventListener('keydown', event => {
    if (event.key !== 'Enter') return;
    event.preventDefault();
    seasonList.querySelector('label:not([hidden]) input')?.focus();
  });
  day.addEventListener('input', syncDraft);
  close.addEventListener('click', () => dialog.close());
  cancel.addEventListener('click', () => dialog.close());
  dialog.addEventListener('close', () => {
    trigger.setAttribute('aria-expanded', 'false');
    if (!root.hidden) trigger.focus({ preventScroll: true });
  });
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });
  form.addEventListener('submit', event => {
    event.preventDefault();
    const scope = draftScope();
    if (scope === undefined) return;
    dialog.close();
    onChange(scope);
  });

  update(null);
  return { update };
}
