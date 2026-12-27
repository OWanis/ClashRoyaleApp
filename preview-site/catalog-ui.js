(function () {
  'use strict';
  const model = CatalogExplorer;
  let state = model.defaults();
  const versionButtons = [...document.querySelectorAll('[data-version]')];
  const filterButtons = [];
  const multiSelectButton = $('catalog-multiselect');
  multiSelectButton.title = 'Applies to versions, card types, rarities and elixir costs. Turning off keeps the last choice in each row.';
  const typeOptions = [['', 'All types'], ['troop', 'Troops'], ['spell', 'Spells'], ['building', 'Buildings'], ['tower_troop', 'Tower Troops']];
  const rarityOptions = [['', 'All rarities'], ...['common', 'rare', 'epic', 'legendary', 'champion'].map(value => [value, title(value)])];
  const costOptions = [['', 'Any cost'], ...Array.from({ length: 9 }, (_, i) => [String(i + 1), String(i + 1)]), ['?', '?'], ['na', 'Tower']];
  function droplet(value) {
    const badge = el('span', 'cost elixir-droplet');
    badge.setAttribute('aria-label', value === '?' ? 'Variable elixir cost' : value + ' elixir');
    badge.title = value === '?' ? 'Variable elixir cost' : value + ' elixir';
    badge.append(el('span', 'elixir-number', value));
    return badge;
  }
  for (const [id, filter, options] of [['quick-types', 'types', typeOptions], ['quick-rarities', 'rarities', rarityOptions], ['quick-costs', 'costs', costOptions]]) {
    for (const [value, label] of options) {
      const button = el('button', 'chip');
      button.type = 'button';
      button.dataset.filter = filter;
      button.dataset.value = value;
      if (filter === 'costs' && value && value !== 'na') {
        button.classList.add('elixir-filter');
        button.append(el('span', 'elixir-number', label));
        button.setAttribute('aria-label', value === '?' ? 'Variable elixir cost' : value + ' elixir');
        button.title = value === '?' ? 'Variable elixir cost' : value + ' elixir';
      } else {
        button.textContent = label;
        if (value === 'na') button.setAttribute('aria-label', 'Tower Troops · no elixir cost');
      }
      button.addEventListener('click', () => { state = model.choose(state, filter, value); render(); });
      filterButtons.push(button);
      $(id).append(button);
    }
  }
  for (const button of versionButtons) button.addEventListener('click', () => {
    state = model.choose(state, 'versions', button.dataset.version);
    render();
  });
  multiSelectButton.addEventListener('click', () => {
    state = model.setMultiSelect(state, !state.multiSelect);
    render();
  });
  globalThis.appendDamageTotals = function (body, card, observation) {
    const totals = model.damageTotals({ card, observation });
    if (!totals.length) return;
    const section = statSection('Damage totals', '', 'Calculated from the selected observation. Totals cover one full attack or effect; they do not mean one-hit damage.');
    section.classList.add('damage-totals');
    for (const context of [...new Set(totals.map(row => row.context))]) {
      if (context) section.append(el('h4', '', context));
      const rows = totals.filter(row => row.context === context);
      const grid = stats(Object.fromEntries(rows.map(row => [row.field, row.text])));
      for (const [i, tile] of [...grid.children].entries()) {
        tile.dataset.totalField = rows[i].field;
        tile.dataset.totalContext = context;
        tile.append(el('p', 'section-note damage-total-formula', rows[i].note));
      }
      section.append(grid);
    }
    body.append(section);
  };
  function renderCard({ card, form, observation: o, cost }) {
    const button = el('button', 'card ' + form.formType);
    button.type = 'button';
    Object.assign(button.dataset, { card: card.name, form: form.formType, formId: form.id, rarity: card.rarity });
    button.setAttribute('aria-label', card.name + ' — ' + title(form.formType));
    const costBadge = cost === 'na' ? el('span', 'cost cost-tower', 'Tower') : droplet(cost);
    if (cost === 'na') costBadge.setAttribute('aria-label', 'Tower Troop · no elixir cost');
    const sub = el('div', 'sub');
    sub.append(el('span', 'card-rarity', title(card.rarity)), document.createTextNode(' · ' + title(card.cardType)));
    button.append(costBadge, imageFor(card, form), el('h3', '', card.name), sub, el('div', 'active-form', title(form.formType)));
    const mini = el('div', 'card-mini');
    for (const stat of model.summaryStats({ card, form, observation: o })) {
      const value = el('span', 'mini-stat');
      value.title = stat.note;
      value.setAttribute('aria-label', stat.field + ': ' + stat.text + (stat.annotation ? ' ' + stat.annotation : '') + '. ' + stat.note);
      value.append(statIcon(stat.kind === 'hp' ? 'Hitpoints' : 'Damage'), el('span', 'mini-amount', stat.text));
      if (stat.annotation) value.append(el('small', 'mini-repeat', stat.annotation));
      mini.append(value);
    }
    button.append(mini);
    if (o.sourcePreview) button.append(el('span', 'catalog-source-status', form.catalogStatus === 'scheduled' ? 'Scheduled · ' + form.availableFrom : 'Published source preview'));
    const badges = el('div', 'badges');
    for (const other of card.forms) badges.append(el('span', 'badge ' + other.formType + (other.id === form.id ? ' current' : ''), title(other.formType)));
    button.append(badges);
    button.addEventListener('click', () => openCard(card, form.id));
    return button;
  }
  function render() {
    const entries = model.entries(DATA.cards, state);
    for (const button of versionButtons) button.setAttribute('aria-pressed', String(button.dataset.version === 'all' ? !state.versions.length : state.versions.includes(button.dataset.version)));
    for (const button of filterButtons) button.setAttribute('aria-pressed', String(button.dataset.value ? state[button.dataset.filter].includes(button.dataset.value) : !state[button.dataset.filter].length));
    multiSelectButton.setAttribute('aria-checked', String(state.multiSelect));
    $('catalog-multiselect-state').textContent = state.multiSelect ? 'On' : 'Off';
    $('catalog-filter-hint').textContent = state.multiSelect ? 'Select multiple versions, types, rarities and elixir costs. Choices within each row are combined.' : 'Select one option per row. Turn on Multi-select to combine choices.';
    document.querySelector('#catalog-panel .versionbar').setAttribute('aria-label', 'Card versions');
    $('grid').replaceChildren(...entries.map(renderCard));
    const count = new Set(entries.map(entry => entry.card)).size;
    $('count').textContent = count + (count === 1 ? ' card' : ' cards') + ' · ' + entries.length + (entries.length === 1 ? ' version' : ' versions');
    if (!entries.length) {
      const empty = el('div', 'empty', 'No matching cards. Try another filter.');
      if (state.query && model.entries(DATA.cards, { query: state.query, versions: [] }).length) {
        const show = el('button', 'textbutton', 'Show matching versions');
        show.type = 'button';
        show.addEventListener('click', () => { state.types = []; state.costs = []; state.rarities = []; state.versions = []; render(); });
        empty.append(show);
      }
      $('grid').append(empty);
    }
  }
  function sync() {
    $('search').value = state.query;
    $('catalog-sort').value = state.sort;
    render();
  }
  $('search').addEventListener('input', () => { state.query = $('search').value; render(); });
  $('catalog-sort').addEventListener('change', () => { state.sort = $('catalog-sort').value; render(); });
  $('reset').addEventListener('click', () => { state = model.defaults(); sync(); });
  globalThis.CatalogUIPreferences = {
    get: () => model.normalize(state),
    restore: (input, legacy) => { state = model.restore(input, legacy); sync(); },
  };
  sync();
})();
