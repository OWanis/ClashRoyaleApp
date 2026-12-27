/* Card Explorer filtering is a union of canonical forms, never synthetic cards. */
(function (root) {
  'use strict';
  const versions = ['base', 'evolution', 'hero', 'champion'];
  const types = ['', 'troop', 'spell', 'building', 'tower_troop'];
  const costs = ['', ...Array.from({ length: 9 }, (_, i) => String(i + 1)), '?', 'na'];
  const sorts = ['name-asc', 'name-desc', 'elixir-asc', 'elixir-desc', 'rarity-asc', 'rarity-desc'];
  const rarities = ['common', 'rare', 'epic', 'legendary', 'champion'];
  const formOrder = { base: 0, evolution: 1, hero: 2 };
  const names = new Intl.Collator('en', { numeric: true, sensitivity: 'base' });
  function defaults() {
    return { query: '', type: '', cost: '', versions: ['base', 'champion'], sort: 'name-asc' };
  }
  function normalize(input = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) input = {};
    const initial = defaults();
    const selected = Array.isArray(input.versions) ? versions.filter(v => input.versions.includes(v)) : null;
    return {
      query: typeof input.query === 'string' ? input.query : '',
      type: types.includes(input.type) ? input.type : '',
      cost: costs.includes(input.cost) ? input.cost : '',
      versions: selected && (selected.length || !input.versions.length) ? selected : initial.versions,
      sort: sorts.includes(input.sort) ? input.sort : initial.sort,
    };
  }
  function restore(input, legacy = {}) {
    if (input && typeof input === 'object') return normalize(input);
    return normalize({
      query: legacy.search, type: legacy.type, cost: legacy.cost,
      versions: ['evolution', 'hero', 'champion'].includes(legacy.form) ? [legacy.form] : defaults().versions,
    });
  }
  function categories(card, form) {
    if (form.formType === 'base') return [card.rarity === 'champion' ? 'champion' : 'base'];
    return [...new Set([form.formType, ...(card.rarity === 'champion' ? ['champion'] : [])])];
  }
  function toggle(selected, version) {
    if (version === 'all') return [];
    if (!versions.includes(version)) return [...selected];
    return versions.filter(v => selected.includes(v) ? v !== version : v === version);
  }
  function observation(card, form) {
    return card.observations.find(o => o.cardFormId === form.id && o.capturedOn === null) ||
      card.observations.find(o => o.cardFormId === form.id);
  }
  function costOf(o) {
    return o.elixirApplicability === 'not_applicable' ? 'na' : String(o.elixirDisplay ?? o.elixir ?? '?');
  }
  function numericCost(cost) {
    return /^\d+(?:\.\d+)?$/.test(cost) ? Number(cost) : null;
  }
  function compare(a, b, sort) {
    const direction = sort.endsWith('-desc') ? -1 : 1;
    let primary = 0;
    if (sort.startsWith('elixir-')) {
      const x = numericCost(a.cost), y = numericCost(b.cost);
      if ((x === null) !== (y === null)) return x === null ? 1 : -1;
      if (x !== null) primary = (x - y) * direction;
    } else if (sort.startsWith('rarity-')) {
      const x = rarities.indexOf(a.card.rarity), y = rarities.indexOf(b.card.rarity);
      if ((x < 0) !== (y < 0)) return x < 0 ? 1 : -1;
      primary = (x - y) * direction;
    } else primary = names.compare(a.card.name, b.card.name) * direction;
    return primary || names.compare(a.card.name, b.card.name) ||
      (formOrder[a.form.formType] ?? 9) - (formOrder[b.form.formType] ?? 9) ||
      a.form.id.localeCompare(b.form.id);
  }
  function entries(cards, input) {
    const state = normalize(input), query = state.query.toLowerCase().trim().split(/\s+/).filter(Boolean);
    const result = [], seen = new Set();
    for (const card of cards) {
      if (state.type && card.cardType !== state.type) continue;
      for (const form of card.forms) {
        if (seen.has(form.id) || state.versions.length && !categories(card, form).some(v => state.versions.includes(v))) continue;
        const search = [card.name, form.name, form.formType, form.formType === 'evolution' ? 'evo' : '', card.rarity, card.cardType].join(' ').toLowerCase();
        if (!query.every(word => search.includes(word))) continue;
        const o = observation(card, form);
        if (!o) continue;
        const cost = costOf(o);
        if (state.cost && cost !== state.cost) continue;
        seen.add(form.id);
        result.push({ card, form, observation: o, cost });
      }
    }
    return result.sort((a, b) => compare(a, b, state.sort));
  }
  const number = value => Number(value.toFixed(3)).toString();
  function damageSummary(field, raw) {
    const text = String(raw).trim(), repeated = text.match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+)$/i);
    if (repeated && Number(repeated[2]) > 1) {
      const count = Number(repeated[2]), value = Number(repeated[1]) * count;
      return { kind: 'damage', field, text: number(value), count, annotation: '(' + count + ')',
        note: field + ': ' + number(value) + ' total across ' + count + ' hits (' + repeated[1] + ' each). All listed hits must connect; this is not single-hit damage.' };
    }
    const range = text.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/);
    return { kind: 'damage', field, text: range ? range[1] + ' – ' + range[2] : text, note: field };
  }
  function summaryStats({ card, observation: o }) {
    const fields = o.fieldsDisplayed, result = [];
    if (fields.Hitpoints) result.push({ kind: 'hp', field: 'Hitpoints', text: fields.Hitpoints, note: 'Hitpoints per troop' });
    if (card.name === 'Void') {
      const low = fields['Damage: 5+ Targets'], high = fields['Damage: 1 Target'];
      if (/^\d+(?:\.\d+)?$/.test(String(low)) && /^\d+(?:\.\d+)?$/.test(String(high))) {
        result.push({ kind: 'damage', field: 'Damage', text: low + ' – ' + number(Number(high) * 3), annotation: '(1–3)',
          note: 'From ' + low + ' damage with 5+ targets and one strike, to ' + number(Number(high) * 3) + ' with one target and all three strikes in one cast. The maximum assumes the target stays alone for every strike.' });
      }
      return result.slice(0, 2);
    }
    for (const field of ['Damage', 'Ranged Damage', 'Area Damage']) if (fields[field]) result.push(damageSummary(field, fields[field]));
    if (!result.some(stat => stat.kind === 'damage') && card.cardType === 'spell') {
      const rate = String(fields['Damage/Sec'] ?? ''), duration = String(fields.Duration ?? '').match(/^(\d+(?:\.\d+)?)\s*(?:sec|s)$/i);
      if (/^\d+(?:\.\d+)?$/.test(rate) && duration && Number(duration[1]) > 0) {
        const total = Number(rate) * Number(duration[1]), poison = card.name === 'Poison' && Number(duration[1]) === 8;
        result.push({ kind: 'damage', field: 'Full-duration damage', text: number(total), annotation: poison ? '(8 ticks)' : '(' + duration[1] + 's)',
          note: 'Calculated from the listed ' + rate + ' damage/sec × ' + duration[1] + ' seconds within one cast. Full duration must connect; this is not one-hit damage.' });
      }
    }
    return result.slice(0, 2);
  }
  root.CatalogExplorer = { versions, sorts, defaults, normalize, restore, categories, toggle, costOf, numericCost, entries, summaryStats };
})(globalThis);
