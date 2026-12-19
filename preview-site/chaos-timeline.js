import { chaosBalanceTimeline, chaosModifiersForSeason } from './chaos-card-history.js';
import { readPreviousChaosRanks } from './chaos-timeline-ranks.js';
import { CHAOS_RARITIES } from './tier-list-model.js';

const rarities = new Map(CHAOS_RARITIES.map(rarity => [rarity.id, rarity]));
const dateLabels = { announced: 'Announced', effective: 'Effective' };
const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'medium', timeZone: 'UTC' });
const rankSources = { official: 'Official modifier ranking', saved: 'Saved card list', draft: 'Card draft' };

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(className, text) {
  const node = element('button', className, text);
  node.type = 'button';
  return node;
}

function field(label, control) {
  const wrapper = element('label', 'chaos-timeline-field');
  control.setAttribute('aria-label', label);
  wrapper.append(element('span', '', label), control);
  return wrapper;
}

function sourceLink(url, title) {
  if (!/^https?:\/\//i.test(url ?? '')) return null;
  const host = new URL(url).hostname.replace(/^www\./, '');
  const labels = { 'supercell.com': 'Supercell notes', 'royaleapi.com': 'RoyaleAPI notes', 'note.com': 'Kabutom’s notes' };
  const link = element('a', 'chaos-timeline-source', labels[host] ?? 'Source notes');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', `${link.textContent} for ${title}`);
  return link;
}

function searchKey(value) {
  return value.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

function catalogSlug(card) {
  return card.slug ?? card.name.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-');
}

function rankBadge(rank, currentRarity) {
  const rarity = rarities.get(rank.rarity);
  const label = !currentRarity ? ' card' : rarity && rank.rarity !== currentRarity ? ` ${rarity.label}` : '';
  const badge = element('span', 'chaos-timeline-rank', `S${rank.season}${label} · ${rank.tier}`);
  badge.dataset.source = rank.source;
  const catalog = rank.catalogSeason && rank.catalogSeason !== rank.season ? `Season ${rank.catalogSeason} modifiers` : '';
  const context = [rankSources[rank.source], rank.creator, rarity?.label, `row ${rank.position} of ${rank.total}`, catalog]
    .filter(Boolean).join(' · ');
  badge.title = context;
  badge.setAttribute('aria-label', `Season ${rank.season}, tier ${rank.tier}. ${context}`);
  return badge;
}

function changeRow(change, groupSourceUrl) {
  const row = element('li', 'chaos-timeline-change');
  const rarity = rarities.get(change.rarity);
  row.dataset.rarity = change.rarity;
  row.dataset.modifierId = change.modifierId ?? change.id;
  if (rarity) row.style.setProperty('--chaos-timeline-rarity', rarity.color);
  const heading = element('div', 'chaos-timeline-change-heading');
  heading.append(element('h5', '', change.name));
  const meta = element('div', 'chaos-timeline-change-meta');
  if (rarity) meta.append(element('span', 'chaos-timeline-rarity', rarity.label));
  heading.append(meta);
  row.append(heading, element('p', 'chaos-timeline-scan', change.after));

  if (change.before) {
    const details = element('details', 'chaos-timeline-details');
    const summary = element('summary', '', 'Before and after');
    const values = element('dl', 'chaos-timeline-values');
    for (const [effect, label, value] of [['before', 'Before', change.before], ['after', 'After', change.after]]) {
      const entry = element('div', 'chaos-timeline-value');
      entry.dataset.effect = effect;
      entry.append(element('dt', '', label), element('dd', '', value));
      values.append(entry);
    }
    details.append(summary, values);
    row.append(details);
  }
  if (change.sourceUrl !== groupSourceUrl) {
    const link = sourceLink(change.sourceUrl, `${change.cardName} · ${change.name}`);
    if (link) row.append(link);
  }
  return row;
}

function eventCard(changes, sourceUrl, catalog, openCard) {
  const [{ cardSlug, cardName }] = changes;
  const card = element('article', 'chaos-timeline-card');
  card.dataset.card = cardSlug;
  const heading = element('div', 'chaos-timeline-card-heading');
  const record = catalog.get(cardSlug);
  const base = record?.forms.find(form => form.formType === 'base');
  const source = base && record.assets.find(asset => asset.cardFormId === base.id)?.data;
  if (source) {
    const image = element('img', 'chaos-timeline-card-art');
    image.src = source;
    image.alt = '';
    image.loading = 'lazy';
    image.decoding = 'async';
    heading.append(image);
  }
  const title = element('h4', '', cardName);
  if (base && openCard) {
    const open = button('chaos-timeline-open-card', cardName);
    open.setAttribute('aria-label', `Open ${cardName} C.H.A.O.S. modifiers`);
    open.addEventListener('click', () => openCard(record));
    title.replaceChildren(open);
  }
  heading.append(title);
  const list = element('ul', 'chaos-timeline-changes');
  list.setAttribute('role', 'list');
  list.append(...changes.map(change => changeRow(change, sourceUrl)));
  card.append(heading, list);
  return card;
}

function timelineEvent(group, changes, catalog, openCard) {
  const event = element('section', 'chaos-timeline-event');
  event.dataset.season = String(group.season);
  const heading = element('div', 'chaos-timeline-event-heading');
  const copy = element('div', 'chaos-timeline-event-copy');
  const meta = element('p', 'chaos-timeline-event-meta');
  const date = element('span', 'chaos-timeline-event-date');
  const time = element('time', '', dateFormat.format(new Date(`${group.date}T00:00:00Z`)));
  time.dateTime = group.date;
  date.append(dateLabels[group.dateKind] ? `${dateLabels[group.dateKind]} ` : '', time);
  meta.append(element('span', 'chaos-timeline-season', group.label), date);
  copy.append(meta, element('h3', '', group.title));
  heading.append(copy);
  const link = sourceLink(group.sourceUrl, group.title);
  if (link) heading.append(link);

  const byCard = new Map();
  for (const change of changes) {
    if (!byCard.has(change.cardSlug)) byCard.set(change.cardSlug, []);
    byCard.get(change.cardSlug).push(change);
  }
  const grid = element('div', 'chaos-timeline-grid');
  grid.append(...[...byCard.values()].map(rows => eventCard(rows, group.sourceUrl, catalog, openCard)));
  event.append(heading, grid);
  return event;
}

function renderView(panel, cards, openCard) {
  const groups = chaosBalanceTimeline();
  const catalog = new Map(cards.map(card => [catalogSlug(card), card]));
  const seasons = new Map();
  for (const { season, label } of groups) if (!seasons.has(season)) seasons.set(season, label);
  const effects = new Map([...seasons.keys()].map(number => [
    number, new Map(chaosModifiersForSeason(number).map(({ id, description }) => [id, description])),
  ]));

  const season = element('select');
  season.id = 'chaos-timeline-season';
  const all = element('option', '', 'All seasons');
  all.value = 'all';
  season.append(all);
  for (const [number, label] of seasons) {
    const option = element('option', '', label);
    option.value = String(number);
    season.append(option);
  }
  if (groups.length) season.value = String(groups[0].season);

  const search = element('input');
  search.id = 'chaos-timeline-search';
  search.type = 'search';
  search.placeholder = 'Card, modifier or effect';
  const controls = element('div', 'chaos-timeline-controls');
  controls.append(field('Season', season), field('Search changes', search));
  const filters = element('div', 'chaos-timeline-rarities');
  filters.setAttribute('role', 'group');
  filters.setAttribute('aria-label', 'Modifier rarity');
  const previousRanks = button('chaos-timeline-rank-toggle', 'Previous season ranks');
  previousRanks.setAttribute('aria-pressed', 'false');
  const toolbar = element('div', 'chaos-timeline-toolbar');
  toolbar.append(filters, previousRanks);
  const count = element('p', 'chaos-timeline-count');
  count.setAttribute('role', 'status');
  const rankNote = element('p', 'chaos-timeline-rank-note');
  rankNote.setAttribute('role', 'status');
  rankNote.hidden = true;
  const results = element('div', 'chaos-timeline-results');
  results.id = 'chaos-timeline-results';
  previousRanks.setAttribute('aria-controls', results.id);
  panel.append(element('h2', 'chaos-timeline-title', 'C.H.A.O.S. balance changes'), controls, toolbar, count, rankNote, results);

  let rarity = 'all';
  const availableRarities = new Set(groups.flatMap(group => group.changes.map(change => change.rarity)));
  for (const filter of [{ id: 'all', label: 'All rarities' }, ...CHAOS_RARITIES.filter(item => availableRarities.has(item.id))]) {
    const control = button('chaos-timeline-filter', filter.label);
    control.dataset.rarity = filter.id;
    control.setAttribute('aria-pressed', String(filter.id === rarity));
    if (filter.color) control.style.setProperty('--chaos-timeline-rarity', filter.color);
    control.addEventListener('click', () => {
      rarity = filter.id;
      for (const option of filters.children) option.setAttribute('aria-pressed', String(option.dataset.rarity === rarity));
      update();
    });
    filters.append(control);
  }

  function updateRanks() {
    for (const badge of results.querySelectorAll('.chaos-timeline-rank')) badge.remove();
    rankNote.hidden = true;
    if (previousRanks.getAttribute('aria-pressed') !== 'true') return;
    const events = results.querySelectorAll('.chaos-timeline-event');
    if (!events.length) return;

    let found = false;
    const ranks = readPreviousChaosRanks();
    for (const event of events) {
      const season = Number(event.dataset.season);
      for (const card of event.querySelectorAll('.chaos-timeline-card')) {
        const rank = ranks.cardRank(season, card.dataset.card);
        if (rank) card.querySelector('.chaos-timeline-card-heading').append(rankBadge(rank));
        found ||= Boolean(rank);
      }
      for (const row of event.querySelectorAll('.chaos-timeline-change')) {
        const rank = ranks.modifierRank(season, row.dataset.modifierId);
        if (rank) row.querySelector('.chaos-timeline-change-meta').append(rankBadge(rank, row.dataset.rarity));
        found ||= Boolean(rank);
      }
    }
    if (!found) {
      rankNote.textContent = 'No previous season ranks for these results in this browser.';
      rankNote.hidden = false;
    }
  }

  function update() {
    const terms = search.value.split(/\s+/).map(searchKey).filter(Boolean);
    const events = [];
    const visibleCards = new Set();
    let visibleChanges = 0;
    for (const group of groups) {
      if (season.value !== 'all' && group.season !== Number(season.value)) continue;
      const changes = group.changes.filter(change => {
        if (rarity !== 'all' && change.rarity !== rarity) return false;
        const current = effects.get(group.season)?.get(change.modifierId);
        const text = searchKey([change.cardName, change.name, change.before, change.after, current].join(' '));
        return terms.every(term => text.includes(term));
      });
      if (!changes.length) continue;
      for (const change of changes) visibleCards.add(change.cardSlug);
      visibleChanges += changes.length;
      events.push(timelineEvent(group, changes, catalog, openCard));
    }

    const changeLabel = visibleChanges === 1 ? 'change' : 'changes';
    const cardLabel = visibleCards.size === 1 ? 'card' : 'cards';
    count.textContent = `${visibleChanges} modifier ${changeLabel} across ${visibleCards.size} ${cardLabel}`;
    results.replaceChildren(...(events.length ? events : [element('p', 'chaos-timeline-empty', 'No changes match these filters.')]));
    updateRanks();
  }

  previousRanks.addEventListener('click', () => {
    previousRanks.setAttribute('aria-pressed', String(previousRanks.getAttribute('aria-pressed') !== 'true'));
    updateRanks();
  });
  window.addEventListener('storage', updateRanks);
  season.addEventListener('change', update);
  search.addEventListener('input', update);
  update();
}

export function initChaosTimeline({ cards, openCard }) {
  const timeline = document.getElementById('history-panel');
  if (!timeline || timeline.querySelector('.chaos-timeline-tabs')) return;

  const standard = element('div', 'chaos-timeline-standard');
  standard.id = 'history-standard';
  const legacyHeading = timeline.querySelector(':scope > h1');
  if (legacyHeading) legacyHeading.hidden = true;
  standard.append(...timeline.childNodes);
  const chaos = element('div', 'chaos-timeline-panel');
  chaos.id = 'history-chaos';
  const scopes = [['Standard', standard], ['C.H.A.O.S.', chaos]];
  const tabs = element('div', 'chaos-timeline-tabs');
  tabs.setAttribute('role', 'tablist');
  tabs.setAttribute('aria-label', 'Timeline scope');
  const controls = scopes.map(([label, panel]) => {
    const tab = button('chaos-timeline-tab', label);
    tab.id = `${panel.id}-tab`;
    tab.setAttribute('role', 'tab');
    tab.setAttribute('aria-controls', panel.id);
    panel.setAttribute('role', 'tabpanel');
    panel.setAttribute('aria-labelledby', tab.id);
    return tab;
  });
  tabs.append(...controls);
  timeline.append(tabs, standard, chaos);

  let rendered = false;
  function activate(index) {
    controls.forEach((tab, position) => {
      tab.setAttribute('aria-selected', String(index === position));
      tab.tabIndex = index === position ? 0 : -1;
      scopes[position][1].hidden = index !== position;
    });
    if (index === 1 && !rendered) {
      renderView(chaos, cards, openCard);
      rendered = true;
    }
  }

  function syncHash() { activate(location.hash === '#history-chaos' ? 1 : 0); }

  controls.forEach((tab, index) => {
    tab.addEventListener('click', () => {
      const hash = index === 1 ? '#history-chaos' : '#history';
      if (location.hash !== hash) history.pushState(history.state, '', hash);
      activate(index);
    });
    tab.addEventListener('keydown', event => {
      if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(event.key)) return;
      event.preventDefault();
      const next = event.key === 'Home' ? 0 : event.key === 'End' ? 1 : 1 - index;
      controls[next].click();
      controls[next].focus();
    });
  });

  window.addEventListener('hashchange', syncHash);
  document.getElementById('history-tab')?.addEventListener('click', syncHash);
  syncHash();
}
