import { CHAOS_RARITIES } from './tier-list-model.js';

const rarityById = new Map(CHAOS_RARITIES.map(rarity => [rarity.id, rarity]));
const dates = new Intl.DateTimeFormat('en', { dateStyle: 'medium', timeZone: 'UTC' });

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function setRarity(node, rarity) {
  if (!rarity) return;
  node.dataset.rarity = rarity.id;
  node.style.setProperty('--chaos-rarity-color', rarity.color);
}

function sourceLink(url, title) {
  if (!/^https?:\/\//i.test(url ?? '')) return null;
  const link = element('a', 'chaos-card-source', 'Source');
  link.href = url;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';
  link.setAttribute('aria-label', 'Source for ' + title);
  return link;
}

function rarityBadge(rarity) {
  return element('span', 'chaos-card-rarity', rarity.label);
}

function modifierRows(modifiers) {
  const list = element('ul', 'chaos-card-modifiers');
  list.setAttribute('role', 'list');
  for (const rarity of CHAOS_RARITIES) {
    const modifier = modifiers.find(entry => entry.rarity === rarity.id);
    if (!modifier) continue;
    const row = element('li', 'chaos-card-modifier');
    setRarity(row, rarity);
    const copy = element('div', 'chaos-card-modifier-copy');
    copy.append(element('h4', 'chaos-card-modifier-name', modifier.name));
    if (modifier.description) copy.append(element('p', 'chaos-card-effect', modifier.description));
    row.append(rarityBadge(rarity), copy);
    const source = sourceLink(modifier.sourceUrl, modifier.name);
    if (source) row.append(source);
    list.append(row);
  }
  return list;
}

function formatDate(date) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date ?? '')) return null;
  const time = new Date(date + 'T00:00:00Z');
  if (!Number.isFinite(time.getTime()) || time.toISOString().slice(0, 10) !== date) return null;
  return dates.format(time);
}

function effectValue(value) {
  return typeof value === 'number' || typeof value === 'string' ? String(value).trim() : '';
}

function historyChanges(snapshots) {
  const unique = new Map();
  for (const { changes } of snapshots) {
    for (const change of changes ?? []) {
      const dateLabel = formatDate(change.date);
      const before = effectValue(change.before);
      const after = effectValue(change.after);
      if (!unique.has(change.id) && dateLabel && (before || after)) {
        unique.set(change.id, { ...change, dateLabel, before, after });
      }
    }
  }
  return [...unique.values()].sort((first, second) => second.date.localeCompare(first.date));
}

function historyRow(change) {
  const row = element('li', 'chaos-card-change');
  const rarity = rarityById.get(change.rarity);
  setRarity(row, rarity);
  const title = element('div', 'chaos-card-change-top');
  const when = element('span', 'chaos-card-change-date');
  const prefix = { announced: 'Announced ', effective: 'Effective ' }[change.dateKind];
  if (prefix) when.append(prefix);
  const time = element('time', '', change.dateLabel);
  time.dateTime = change.date;
  when.append(time);
  title.append(when);
  if (rarity) title.append(rarityBadge(rarity));
  const source = sourceLink(change.sourceUrl, change.name || change.dateLabel);
  if (source) title.append(source);
  row.append(title);
  if (change.name) row.append(element('h4', 'chaos-card-modifier-name', change.name));
  const values = element('dl', 'chaos-card-change-values');
  for (const [label, value] of [['Before', change.before], ['After', change.after]]) {
    if (!value) continue;
    const valueRow = element('div', 'chaos-card-change-value');
    valueRow.append(element('dt', '', label), element('dd', '', value));
    values.append(valueRow);
  }
  row.append(values);
  return row;
}

export function renderChaosCardView(container, snapshots) {
  const view = element('section', 'chaos-card-view');
  view.setAttribute('aria-label', 'C.H.A.O.S. modifiers');
  container.replaceChildren(view);
  if (!snapshots.length) {
    view.append(element('p', 'chaos-card-empty', 'No C.H.A.O.S. modifiers are recorded for this card.'));
    return;
  }

  const heading = element('div', 'chaos-card-heading');
  const title = element('h3', 'chaos-card-snapshot-title');
  heading.append(title);
  const active = element('div', 'chaos-card-snapshot');
  const history = element('details', 'chaos-card-history');
  const summary = element('summary', '', 'Balance history');
  const historyBody = element('div', 'chaos-card-history-body');
  const baseline = element('div', 'chaos-card-baseline-heading');
  baseline.append(
    element('span', '', 'First recorded snapshot'),
    element('strong', '', snapshots.at(-1).label),
  );
  historyBody.append(baseline);
  const changes = historyChanges(snapshots);
  if (changes.length) {
    const entries = element('ol', 'chaos-card-changes');
    entries.setAttribute('role', 'list');
    entries.append(...changes.map(historyRow));
    historyBody.append(entries);
  } else {
    historyBody.append(element('p', 'chaos-card-empty', 'No documented modifier changes.'));
  }
  history.append(summary, historyBody);
  view.append(heading, active, history);

  function show(snapshot) {
    title.textContent = snapshot.label;
    active.replaceChildren(modifierRows(snapshot.modifiers));
  }

  if (snapshots.length > 1) {
    const label = element('label', 'chaos-card-select');
    const select = element('select');
    for (const [index, snapshot] of snapshots.entries()) {
      const option = element('option', '', snapshot.label.split(' · ')[0]);
      option.value = String(index);
      select.append(option);
    }
    select.addEventListener('change', () => show(snapshots[Number(select.value)]));
    label.append(element('span', '', 'Season snapshot'), select);
    heading.append(label);
  }
  show(snapshots[0]);
}
