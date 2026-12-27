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
  const groups = { versions, types: types.filter(Boolean), costs: costs.filter(Boolean), rarities };
  function defaults() {
    return { query: '', types: [], costs: [], rarities: [], versions: ['base', 'champion'], multiSelect: true, sort: 'name-asc' };
  }
  function normalize(input = {}) {
    if (!input || typeof input !== 'object' || Array.isArray(input)) input = {};
    const initial = defaults(), multiple = input.multiSelect !== false;
    const selection = (group, legacy) => {
      const raw = Array.isArray(input[group]) ? input[group] : groups[group].includes(input[legacy]) ? [input[legacy]] : initial[group];
      let selected = [...new Set(raw)].filter(value => groups[group].includes(value));
      if (group === 'versions' && raw.length && !selected.length) selected = initial.versions;
      return multiple ? selected : selected.slice(-1);
    };
    return {
      query: typeof input.query === 'string' ? input.query : '',
      types: selection('types', 'type'), costs: selection('costs', 'cost'), rarities: selection('rarities', 'rarity'),
      versions: selection('versions'), multiSelect: multiple,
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
  function toggle(selected, value, allowed = versions, multiple = true) {
    if (value === 'all' || value === '') return [];
    if (!allowed.includes(value)) return [...selected];
    if (!multiple) return [value];
    return selected.includes(value) ? selected.filter(item => item !== value) : [...selected, value];
  }
  function choose(input, group, value) {
    const state = normalize(input);
    if (!groups[group]) return state;
    state[group] = toggle(state[group], value, groups[group], state.multiSelect);
    return state;
  }
  function setMultiSelect(input, enabled) {
    return normalize({ ...normalize(input), multiSelect: enabled === true });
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
      if (state.types.length && !state.types.includes(card.cardType)) continue;
      if (state.rarities.length && !state.rarities.includes(card.rarity)) continue;
      for (const form of card.forms) {
        if (seen.has(form.id) || state.versions.length && !categories(card, form).some(v => state.versions.includes(v))) continue;
        const search = [card.name, form.name, form.formType, form.formType === 'evolution' ? 'evo' : '', card.rarity, card.cardType].join(' ').toLowerCase();
        if (!query.every(word => search.includes(word))) continue;
        const o = observation(card, form);
        if (!o) continue;
        const cost = costOf(o);
        if (state.costs.length && !state.costs.includes(cost)) continue;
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
  // Derive totals only within one explicitly finite attack or effect. Never
  // combine a screenshot with later patch values or multiply a troop count.
  function damageTotals({ card, observation }) {
    const result = [];
    const seconds = value => String(value ?? '').match(/^(\d+(?:\.\d+)?)\s*(?:sec|s)$/i);
    const values = raw => {
      const text = String(raw ?? '').trim();
      if (/^\d+(?:\.\d+)?$/.test(text)) return [Number(text)];
      const repeated = text.match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+)$/i);
      if (repeated) return [Number(repeated[1]) * Number(repeated[2])];
      const range = text.match(/^(\d+(?:\.\d+)?)\s*[-–]\s*(\d+(?:\.\d+)?)$/);
      return range ? range.slice(1).map(Number) : null;
    };
    const contexts = [{ label: '', fields: observation.fieldsDisplayed, spell: card.cardType === 'spell' },
      ...(observation.abilities || []).map(a => ({ label: a.name || 'Ability', fields: a.fieldsDisplayed })),
      ...(observation.supplementalPanels || []).map(p => ({ label: p.fieldsDisplayed.Ability || p.fieldsDisplayed.Component || p.fieldsDisplayed.Variant || p.kind, fields: p.fieldsDisplayed }))];
    for (const context of contexts) for (const [field, raw] of Object.entries(context.fields)) {
      const fields = context.fields;
      let multiplier, label = field, note;
      if (card.name === 'Void' && /^(?:Damage|Crown Tower):/.test(field)) {
        multiplier = 3;
        label = field.replace(/^Crown Tower:/, 'Crown Tower Damage:');
        note = raw + ' × 3 strikes in one cast, with the same target-count tier for every strike.';
      } else if (/damage/i.test(field) && !/\/sec|per second|dps/i.test(field) && /^\d+(?:\.\d+)?\s*[x×]\s*\d+$/i.test(String(raw))) {
        multiplier = 1;
        const [, perHit, count] = String(raw).match(/^(\d+(?:\.\d+)?)\s*[x×]\s*(\d+)$/i);
        note = perHit + ' × ' + count + ' hits within one attack. All listed hits must connect.';
      } else if (/damage\/sec$/i.test(field)) {
        const prefix = field.replace(/damage\/sec$/i, '').trim();
        let duration = seconds(fields[(prefix ? prefix + ' ' : '') + 'Duration']);
        if (!duration && (context.spell || context.label)) duration = seconds(fields.Duration);
        if (!duration && field === 'Crown Tower Damage/Sec' && fields['Poison Damage/Sec']) duration = seconds(fields['Poison Duration']);
        if (!duration) continue;
        multiplier = Number(duration[1]);
        label = field.replace(/damage\/sec$/i, 'Damage');
        note = raw + ' damage/sec × ' + duration[1] + ' seconds, using the displayed rate and duration. Full duration must connect.';
      } else continue;
      const parsed = values(raw);
      if (!parsed) continue;
      result.push({ context: context.label, field: label + ' (total)', text: parsed.map(value => number(value * multiplier)).join(' – '), note });
    }
    return result;
  }
  root.CatalogExplorer = { versions, sorts, defaults, normalize, restore, categories, toggle, choose, setMultiSelect, costOf, numericCost, entries, summaryStats, damageTotals };
})(globalThis);
