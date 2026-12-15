import { RARITIES } from './tier-list-model.js';
import { formatOfficialSeason, officialRank, officialRaritiesForSeason } from './tier-list-official-model.js';

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function nameKey(name) {
  return name.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '');
}

function groupSnapshots(snapshots) {
  const seasons = new Map();
  for (const snapshot of snapshots) {
    if (!seasons.has(snapshot.officialSeason)) seasons.set(snapshot.officialSeason, new Map());
    seasons.get(snapshot.officialSeason).set(snapshot.rarity, snapshot);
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
  if (snapshot.catalogSeason !== snapshot.officialSeason) {
    content.append(element('span', 'tier-official-compare-position', `Season ${snapshot.catalogSeason} modifiers`));
  }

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

export function renderOfficialComparison(container, { snapshots, items, rarity }) {
  const view = element('section', 'tier-official-compare');
  view.setAttribute('aria-label', 'Official rank comparison');
  container.append(view);
  const seasons = groupSnapshots(snapshots);
  const showLegendary = snapshots.some(snapshot => snapshot.rarity === 'legendary');
  const groups = showLegendary ? officialRaritiesForSeason(seasons[0][0]) : RARITIES;
  const cards = rankedCards(seasons, items);
  if (!cards.length) {
    view.append(element('p', 'tier-archive-empty', snapshots.length
      ? 'No cards are ranked in the official lists yet.'
      : 'Save an official tier list to start comparing ranks.'));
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
    caption.textContent = `Official ranks for ${card.name}`;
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
        if (!seasonRarities.includes(group)) {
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
