import { CLASSIC_FORM_GROUPS, RARITIES, classicFormGroup, classicFormGroupIncludes } from './tier-list-model.js';
import { OFFICIAL_CARDS_GROUP, formatOfficialSeason, officialRank, officialRaritiesForSeason } from './tier-list-official-model.js';

const displayDate = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function nameKey(name) {
  return name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

function groupSnapshots(snapshots, cardsOnly) {
  const seasons = new Map();
  for (const snapshot of snapshots) {
    if (!seasons.has(snapshot.officialSeason)) seasons.set(snapshot.officialSeason, new Map());
    if ((snapshot.rarity === 'cards') === cardsOnly) {
      seasons.get(snapshot.officialSeason).set(snapshot.rarity, snapshot);
    }
  }
  return [...seasons].sort(([first], [second]) => second - first);
}

function rankedCards(seasons, items) {
  const cardById = new Map(items.map(item => [item.id, item]));
  const slugByName = new Map(items.map(item => [nameKey(item.name), item.cardSlug]));
  const cards = new Map();

  for (const [, byRarity] of seasons) {
    for (const snapshot of byRarity.values()) {
      for (const id of Object.values(snapshot.rankings).flat()) {
        const rank = officialRank(snapshot, id);
        if (!rank) continue;
        const item = cardById.get(id);
        const name = item?.name ?? rank.modifier?.cardName;
        if (!name) continue;
        const normalized = nameKey(name);
        const key = rank.modifier?.cardSlug ?? item?.cardSlug ?? slugByName.get(normalized) ?? `archive:${normalized}`;
        if (!cards.has(key)) cards.set(key, { key, name, ranks: new Map() });
        cards.get(key).ranks.set(snapshot, rank);
      }
    }
  }

  return [...cards.values()].sort((first, second) => first.name.localeCompare(second.name));
}

function rarityCell(tag, rarity, activeRarity) {
  const node = element(tag);
  node.dataset.rarity = rarity.id;
  node.style.setProperty('--official-rarity-color', rarity.color);
  if (rarity.id === activeRarity) node.classList.add('is-active-rarity');
  return node;
}

function rankContent(snapshot, rank, latest) {
  const content = element('div', 'tier-official-compare-result');
  if (!rank) {
    content.append(element('span', 'tier-official-compare-unavailable', snapshot ? 'Unranked' : 'No official list'));
    return content;
  }
  content.append(
    element('strong', 'tier-official-compare-tier', rank.tier),
    element('span', 'tier-official-compare-position', `Row ${rank.position} of ${rank.total}`),
  );
  if (latest) content.append(element('span', 'tier-official-compare-latest', 'Latest rank'));
  if (snapshot.mode === 'classic') return content;
  if (snapshot.catalogSeason !== snapshot.officialSeason) {
    const catalog = snapshot.rarity === 'cards' ? 'card catalog' : 'modifiers';
    content.append(element('span', 'tier-official-compare-position', `Season ${snapshot.catalogSeason} ${catalog}`));
  }
  if (snapshot.rarity === 'cards') return content;

  const { name, description } = rank.modifier ?? {};
  if (description) {
    const details = element('details', 'tier-official-compare-effect');
    details.append(element('summary', '', name || 'Saved effect'), element('p', '', description));
    content.append(details);
  } else if (name) {
    content.append(element('span', 'tier-official-compare-effect', name));
  }
  return content;
}

function renderRankTable(view, { snapshots, items, rarity, cardsOnly, selectedCard }) {
  const seasons = groupSnapshots(snapshots, cardsOnly);
  const showLegendary = snapshots.some(snapshot => snapshot.rarity === 'legendary');
  const modifierGroups = showLegendary ? officialRaritiesForSeason(seasons[0][0]) : RARITIES;
  const groups = cardsOnly ? [OFFICIAL_CARDS_GROUP] : modifierGroups;
  const cards = rankedCards(seasons, items.filter(item => (item.category === 'cards') === cardsOnly));
  if (!cards.length) {
    const listName = cardsOnly ? 'Cards ranking' : 'modifier ranking';
    view.append(element('p', 'tier-archive-empty', `Save an official ${listName} to compare placements.`));
    return;
  }

  const field = element('div', 'tier-archive-field tier-official-compare-picker');
  const label = element('label', '', 'Card');
  const select = element('select');
  select.id = 'tier-official-compare-card';
  label.htmlFor = select.id;
  for (const card of cards) {
    const option = element('option', '', card.name);
    option.value = card.key;
    select.append(option);
  }
  if (cards.some(card => card.key === selectedCard)) select.value = selectedCard;
  field.append(label, select);

  const table = element('table', 'tier-official-compare-table');
  table.setAttribute('role', 'table');
  const caption = element('caption', 'tier-sr');
  const head = element('thead');
  head.setAttribute('role', 'rowgroup');
  const header = element('tr');
  header.setAttribute('role', 'row');
  const seasonColumn = element('th', '', 'Season');
  seasonColumn.scope = 'col';
  seasonColumn.setAttribute('role', 'columnheader');
  header.append(seasonColumn);
  for (const group of groups) {
    const column = rarityCell('th', group, rarity);
    column.scope = 'col';
    column.setAttribute('role', 'columnheader');
    column.textContent = group.label;
    header.append(column);
  }
  head.append(header);
  const body = element('tbody');
  body.setAttribute('role', 'rowgroup');
  table.append(caption, head, body);
  view.append(field, table);

  function showCard() {
    const card = cards[select.selectedIndex];
    if (!card) return;
    caption.textContent = cardsOnly ? `Official card ranks for ${card.name}` : `Official ranks for ${card.name}`;
    const seenRarities = new Set();
    const rows = seasons.map(([season, byRarity]) => {
      const row = element('tr');
      row.setAttribute('role', 'row');
      const heading = element('th', '', formatOfficialSeason(season));
      heading.scope = 'row';
      heading.setAttribute('role', 'rowheader');
      row.append(heading);
      const seasonRarities = officialRaritiesForSeason(season);
      for (const group of groups) {
        const snapshot = byRarity.get(group.id);
        const rank = card.ranks.get(snapshot);
        const latest = Boolean(rank && !seenRarities.has(group.id));
        if (rank) seenRarities.add(group.id);
        const cell = rarityCell('td', group, rarity);
        cell.setAttribute('role', 'cell');
        const mobileHeading = element('span', 'tier-official-compare-mobile-rarity', group.label);
        mobileHeading.setAttribute('aria-hidden', 'true');
        if (!cardsOnly && !seasonRarities.includes(group)) {
          cell.classList.add('tier-official-compare-inapplicable');
          cell.append(element('span', 'tier-official-compare-unavailable', 'Introduced in Season 4'));
        } else {
          cell.append(mobileHeading, rankContent(snapshot, rank, latest));
        }
        row.append(cell);
      }
      return row;
    });
    body.replaceChildren(...rows);
  }

  select.addEventListener('change', showCard);
  showCard();
}

function renderClassicComparison(view, snapshots, items, classicGroup) {
  const lists = snapshots.filter(snapshot => snapshot.mode === 'classic')
    .sort((first, second) => (second.officialSeason ?? 0) - (first.officialSeason ?? 0));
  const listsBySeason = new Map();
  for (const snapshot of lists) {
    if (!listsBySeason.has(snapshot.officialSeason)) listsBySeason.set(snapshot.officialSeason, new Map());
    listsBySeason.get(snapshot.officialSeason).set(snapshot.classicGroup ?? 'all', snapshot);
  }
  const builtinGroupIds = new Set(CLASSIC_FORM_GROUPS.map(({ id }) => id));
  const customGroups = [...new Set(lists.map(snapshot => snapshot.classicGroup ?? 'all'))]
    .filter(id => !builtinGroupIds.has(id))
    .map(id => classicFormGroup(id))
    .filter(Boolean)
    .sort((first, second) => first.categories.length - second.categories.length || first.id.localeCompare(second.id));

  const ranked = new Set(lists.flatMap(snapshot => Object.values(snapshot.rankings).flat()));
  const forms = items.filter(item => ranked.has(item.id))
    .sort((first, second) => first.name.localeCompare(second.name) || first.label.localeCompare(second.label));
  if (!forms.length) {
    view.append(element('p', 'tier-archive-empty', 'Save an official Classic ranking to compare placements.'));
    return;
  }

  const field = element('div', 'tier-archive-field tier-official-compare-picker');
  const label = element('label', '', 'Card or form');
  const select = element('select');
  select.id = 'tier-official-compare-card';
  label.htmlFor = select.id;
  for (const form of forms) {
    const option = element('option', '', `${form.name} · ${form.label}`);
    option.value = form.id;
    select.append(option);
  }
  const preferredForm = forms.find(form => classicFormGroupIncludes(classicGroup, form));
  if (preferredForm) select.value = preferredForm.id;
  field.append(label, select);

  const table = element('table', 'tier-official-compare-table tier-official-compare-classic');
  table.setAttribute('role', 'table');
  const caption = element('caption', 'tier-sr');
  const head = element('thead');
  head.setAttribute('role', 'rowgroup');
  const header = element('tr');
  header.setAttribute('role', 'row');
  for (const text of ['Season', 'Placement']) {
    const column = element('th', '', text);
    column.scope = 'col';
    column.setAttribute('role', 'columnheader');
    header.append(column);
  }
  head.append(header);
  const body = element('tbody');
  body.setAttribute('role', 'rowgroup');
  table.append(caption, head, body);
  view.append(field, table);

  function showForm() {
    const form = forms[select.selectedIndex];
    const dedicatedGroups = CLASSIC_FORM_GROUPS
      .filter(({ id }) => id !== 'all' && classicFormGroupIncludes(id, form))
      .map(({ id }) => id);
    const compatibleMixes = customGroups.filter(({ id }) => classicFormGroupIncludes(id, form)).map(({ id }) => id);
    const activeGroup = [...dedicatedGroups, ...compatibleMixes].find(id => id === classicGroup);
    const nativeGroup = dedicatedGroups.find(id => id === form.category);
    const groupPriority = [...new Set([
      activeGroup,
      nativeGroup,
      ...dedicatedGroups,
      'all',
      ...compatibleMixes,
    ].filter(Boolean))];
    caption.textContent = `Official Classic ranks for ${form.name} · ${form.label}`;
    const rows = [...listsBySeason.values()].map(slots => {
      const snapshot = slots.get(groupPriority.find(id => slots.has(id)));
      const row = element('tr');
      row.setAttribute('role', 'row');
      const heading = element('th', '', snapshot?.season ?? slots.values().next().value.season);
      heading.scope = 'row';
      heading.setAttribute('role', 'rowheader');
      if (snapshot) {
        const source = classicFormGroup(snapshot.classicGroup ?? 'all');
        heading.append(element('span', 'tier-official-compare-context', source.label));
        if (snapshot.title !== snapshot.season && snapshot.title !== source.label) {
          heading.append(element('span', 'tier-official-compare-context', snapshot.title));
        }
        const rankedOn = new Date(`${snapshot.date}T00:00:00Z`);
        const date = element('time', 'tier-official-compare-context', `Ranked ${displayDate.format(rankedOn)}`);
        date.dateTime = snapshot.date;
        heading.append(date);
        if (snapshot.availability) {
          const cutoff = new Date(`${snapshot.availability.cutoff}T00:00:00Z`);
          heading.append(element('span', 'tier-official-compare-context', `Available through ${displayDate.format(cutoff)}`));
        }
      }
      const cell = element('td', '');
      cell.setAttribute('role', 'cell');
      const mobileHeading = element('span', 'tier-official-compare-mobile-rarity', 'Rank');
      mobileHeading.setAttribute('aria-hidden', 'true');
      cell.append(mobileHeading, rankContent(snapshot, officialRank(snapshot, form.id), false));
      row.append(heading, cell);
      return row;
    });
    body.replaceChildren(...rows);
  }

  select.addEventListener('change', showForm);
  showForm();
}

export function renderOfficialComparison(container, { mode = 'chaos', snapshots, items, rarity, classicGroup = 'all' }) {
  const view = element('section', 'tier-official-compare');
  view.setAttribute('aria-label', 'Official rank comparison');
  container.append(view);
  if (mode === 'classic') {
    renderClassicComparison(view, snapshots, items, classicGroup);
    return;
  }

  const scopes = element('div', 'tier-official-compare-scopes');
  scopes.setAttribute('role', 'group');
  scopes.setAttribute('aria-label', 'Rankings to compare');
  const modifiers = element('button', 'tier-archive-button', 'Modifiers');
  const cards = element('button', 'tier-archive-button', 'Cards');
  modifiers.type = cards.type = 'button';
  const results = element('div', 'tier-official-compare');
  scopes.append(modifiers, cards);
  view.append(scopes, results);

  function show(cardsOnly) {
    const selectedCard = results.querySelector('select')?.value;
    modifiers.setAttribute('aria-pressed', String(!cardsOnly));
    cards.setAttribute('aria-pressed', String(cardsOnly));
    results.replaceChildren();
    renderRankTable(results, { snapshots: snapshots.filter(snapshot => snapshot.mode !== 'classic'),
      items, rarity: cardsOnly ? 'cards' : rarity, cardsOnly, selectedCard });
  }

  modifiers.addEventListener('click', () => show(false));
  cards.addEventListener('click', () => show(true));
  show(rarity === 'cards');
}
