import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import '../catalog-expansion.js';
import '../catalog-model.js';
const raw = JSON.parse(readFileSync(new URL('../index.html', import.meta.url), 'utf8').match(/<script id="catalog-data" type="application\/json">(.*?)<\/script>/s)[1]);
const { cards } = CatalogExpansion.apply(raw), model = CatalogExplorer;
const all = () => model.entries(cards, { versions: [] });

test('default catalog includes Base cards and Champions with canonical form-specific observations', () => {
  const entries = model.entries(cards, model.defaults());
  assert.equal(new Set(entries.map(e => e.card)).size, cards.length);
  assert.ok(entries.some(e => e.card.name === 'Archer Queen' && e.form.formType === 'base'));
  assert.ok(entries.some(e => e.card.name === 'Archer Queen' && e.form.formType === 'evolution'));
  assert.ok(entries.filter(e => e.form.formType !== 'base').every(e => e.card.rarity === 'champion'));
  for (const e of entries) assert.equal(e.observation.cardFormId, e.form.id);
});

test('multi-select is a union of versions and never substitutes a missing form', () => {
  const mixed = model.entries(cards, { versions: ['evolution', 'hero'] });
  assert.ok(mixed.some(e => e.form.formType === 'evolution'));
  assert.ok(mixed.some(e => e.form.formType === 'hero'));
  assert.ok(mixed.every(e => ['evolution', 'hero'].includes(e.form.formType)));
  assert.equal(mixed.length, cards.reduce((n, c) => n + c.forms.filter(f => ['evolution', 'hero'].includes(f.formType)).length, 0));
  assert.deepEqual(model.entries(cards, { versions: ['hero'], query: 'Archer Queen' }), []);
});

test('evolved Champions belong to both groups, with one tile when both are selected', () => {
  const queen = cards.find(c => c.name === 'Archer Queen'), evo = queen.forms.find(f => f.formType === 'evolution');
  assert.deepEqual(model.categories(queen, evo), ['evolution', 'champion']);
  const entries = model.entries(cards, { versions: ['champion', 'evolution'] });
  assert.equal(entries.filter(e => e.form.id === evo.id).length, 1);
  assert.equal(new Set(entries.map(e => e.form.id)).size, entries.length);
  assert.ok(model.entries(cards, { versions: ['champion'] }).every(e => e.card.rarity === 'champion'));
  assert.ok(model.entries(cards, { versions: ['base'] }).every(e => e.form.formType === 'base' && e.card.rarity !== 'champion'));
});

test('search, type, cost and version selection compose without changing the source catalog', () => {
  const saved = JSON.stringify(cards);
  const entries = model.entries(cards, { versions: ['champion'], type: 'troop', cost: '4', query: ' KNIGHT ' });
  assert.deepEqual(entries.map(e => e.card.name), ['Golden Knight']);
  assert.ok(model.entries(cards, { versions: [], type: 'tower_troop', cost: 'na' }).every(e => e.cost === 'na'));
  assert.ok(model.entries(cards, { versions: [], cost: '?' }).some(e => e.card.name === 'Mirror'));
  assert.equal(JSON.stringify(cards), saved);
});

test('name sorting reverses card names while keeping a stable form order within each card', () => {
  const asc = model.entries(cards, { versions: [], sort: 'name-asc' });
  const desc = model.entries(cards, { versions: [], sort: 'name-desc' });
  assert.equal(asc[0].card.name, desc.at(-1).card.name);
  assert.equal(asc.at(-1).card.name, desc[0].card.name);
  for (const sorted of [asc, desc]) assert.deepEqual(sorted.filter(e => e.card.name === 'Archer Queen').map(e => e.form.formType), ['base', 'evolution']);
});

test('elixir sorts in both directions and leaves variable and non-applicable costs last', () => {
  for (const [sort, first] of [['elixir-asc', 1], ['elixir-desc', 9]]) {
    const entries = model.entries(cards, { versions: [], sort });
    assert.equal(model.numericCost(entries[0].cost), first);
    const split = entries.findIndex(e => model.numericCost(e.cost) === null);
    assert.ok(split > 0 && split < entries.length);
    assert.ok(entries.slice(split).every(e => ['?', 'na'].includes(e.cost)));
    const costs = entries.slice(0, split).map(e => Number(e.cost));
    assert.deepEqual(costs, [...costs].sort((a, b) => sort === 'elixir-asc' ? a - b : b - a));
  }
  assert.equal(model.numericCost('0'), 0);
  assert.equal(model.numericCost('?'), null);
  assert.equal(model.numericCost('na'), null);
});

test('rarity sorting includes Champions and uses alphabetical ties', () => {
  for (const [sort, first, last] of [['rarity-asc', 'common', 'champion'], ['rarity-desc', 'champion', 'common']]) {
    const entries = model.entries(cards, { versions: [], sort });
    assert.equal(entries[0].card.rarity, first);
    assert.equal(entries.at(-1).card.rarity, last);
    assert.equal(entries.filter(e => e.card.rarity === 'champion')[0].card.name, 'Archer Queen');
  }
});

test('new preferences round-trip, legacy dropdown state migrates and malformed filters recover', () => {
  const state = { query: 'wizard', types: ['troop'], costs: ['5'], rarities: [], versions: ['evolution', 'hero'], multiSelect: true, sort: 'elixir-desc' };
  assert.deepEqual(model.restore(JSON.parse(JSON.stringify(state))), state);
  assert.deepEqual(model.restore(null, { search: 'wizard', type: 'troop', cost: '5', form: 'hero' }), { ...state, versions: ['hero'], sort: 'name-asc' });
  assert.deepEqual(model.restore(null, { form: '' }).versions, ['base', 'champion']);
  assert.deepEqual(model.normalize({ versions: ['missing'], sort: 'invalid', type: 'invalid', cost: 'invalid' }), model.defaults());
  assert.deepEqual(model.normalize(null), model.defaults());
  assert.deepEqual(model.normalize({ versions: [] }).versions, []);
});

test('version toggles add, remove and clear while all forms remain uniquely addressable', () => {
  assert.deepEqual(model.toggle(['base'], 'hero'), ['base', 'hero']);
  assert.deepEqual(model.toggle(['base', 'hero'], 'base'), ['hero']);
  assert.deepEqual(model.toggle(['hero'], 'hero'), []);
  assert.deepEqual(model.toggle(['base', 'hero'], 'all'), []);
  const entries = all();
  assert.equal(entries.length, cards.reduce((n, c) => n + c.forms.length, 0));
  assert.equal(new Set(entries.map(e => e.form.id)).size, entries.length);
});

test('multi-hit mini stats show totals with understated hit counts for every explicit attack sequence', () => {
  for (const [name, total, count] of [['Executioner', '358', 2], ['Arrows', '366', 3], ['Electro Wizard', '234', 2], ['Firecracker', '320', 5], ['Hunter', '840', 10]]) {
    const entry = model.entries(cards, { versions: [] }).find(e => e.card.name === name && e.form.formType === 'base');
    const damage = model.summaryStats(entry).find(s => s.kind === 'damage');
    assert.equal(damage.text, total, name);
    assert.equal(damage.count, count, name);
    assert.equal(damage.annotation, '(' + count + ')');
    assert.match(damage.note, /not single-hit damage/);
  }
});

test('Void range spans 5+ targets once through one target three times, excluding Crown Tower tiers', () => {
  const entry = all().find(e => e.card.name === 'Void');
  const [damage] = model.summaryStats(entry);
  assert.equal(damage.text, '153 – 2088');
  assert.equal(damage.annotation, '(1–3)');
  assert.match(damage.note, /5\+ targets and one strike/);
  assert.match(damage.note, /one target and all three strikes/);
  assert.match(damage.note, /one cast/);
});

test('ramp ranges stay ranges and troop or target counts never multiply per-unit damage', () => {
  for (const [name, expected] of [['Inferno Tower', '43 – 847'], ['Goblins', '125'], ['Lightning', '1057']]) {
    const entry = all().find(e => e.card.name === name && e.form.formType === 'base');
    const damage = model.summaryStats(entry).find(s => s.kind === 'damage');
    assert.equal(damage.text, expected, name);
    assert.equal(damage.count, undefined, name);
  }
});

test('finite damage-over-time summaries remain one-cast arithmetic and leave all observations unchanged', () => {
  const saved = JSON.stringify(cards), entries = all();
  const poison = model.summaryStats(entries.find(e => e.card.name === 'Poison'))[0];
  assert.equal(poison.text, '736');assert.equal(poison.annotation, '(8 ticks)');assert.match(poison.note, /within one cast/);
  const earthquake = model.summaryStats(entries.find(e => e.card.name === 'Earthquake'))[0];
  assert.equal(earthquake.text, '243');assert.equal(earthquake.annotation, '(3s)');
  for (const entry of entries) model.summaryStats(entry);
  assert.equal(JSON.stringify(cards), saved);
  assert.equal(entries.find(e => e.card.name === 'Executioner').observation.fieldsDisplayed['Area Damage'], '179 x2');
});

test('detail damage totals separate troop, building and Crown Tower damage from dated balance values', () => {
  const entry = all().find(e => e.card.name === 'Earthquake');
  const saved = JSON.stringify(entry.observation);
  const totals = model.damageTotals(entry);
  assert.deepEqual(totals.map(({ field, text }) => [field, text]), [['Damage (total)', '243'], ['Building Damage (total)', '849'], ['Crown Tower Damage (total)', '147']]);
  assert.ok(totals.every(row => row.note.includes('3 seconds')));
  assert.equal(JSON.stringify(entry.observation), saved);
  const altered = structuredClone(entry);altered.observation.fieldsDisplayed['Crown Tower Damage/Sec'] = '1';
  assert.equal(model.damageTotals(altered).find(row => row.field === 'Crown Tower Damage (total)').text, '3');
});

test('detail totals preserve finite attack, target-tier, ability and form scopes', () => {
  const find = (name, form = 'base') => all().find(e => e.card.name === name && e.form.formType === form);
  assert.deepEqual(model.damageTotals(find('Arrows')).map(row => row.text), ['366', '75']);
  assert.deepEqual(model.damageTotals(find('Executioner', 'evolution')).map(row => row.text), ['358', '480']);
  const voidTotals = model.damageTotals(find('Void'));
  assert.equal(voidTotals.length, 6);
  assert.equal(voidTotals.find(row => row.field === 'Damage: 1 Target (total)').text, '2088');
  assert.equal(voidTotals.find(row => row.field === 'Crown Tower Damage: 5+ Targets (total)').text, '105');
  assert.deepEqual(model.damageTotals(find('Poison')).map(row => row.text), ['736', '168']);
  assert.ok(model.damageTotals(find('Goblinstein')).some(row => row.context === 'Lightning Link' && row.field === 'Damage (total)' && row.text === '658'));
  assert.deepEqual(model.damageTotals(find('Goblins')), []);
  assert.deepEqual(model.damageTotals(find('Lightning')), []);
  const unknown = structuredClone(find('Earthquake'));delete unknown.observation.fieldsDisplayed.Duration;
  assert.deepEqual(model.damageTotals(unknown), []);
});


test('global multi-select combines choices within every filter row and intersects across rows', () => {
  const state = { versions: ['base'], types: ['spell', 'building'], costs: ['3', '4'], rarities: ['common', 'rare'], multiSelect: true };
  const entries = model.entries(cards, state);
  assert.ok(entries.some(e => e.card.name === 'Earthquake'));
  assert.ok(entries.some(e => e.card.name === 'Cannon'));
  assert.ok(entries.some(e => e.card.name === 'Fireball'));
  assert.ok(!entries.some(e => ['Archers', 'Poison', 'Rocket'].includes(e.card.name)));
  assert.ok(entries.every(e => state.types.includes(e.card.cardType) && state.costs.includes(e.cost) && state.rarities.includes(e.card.rarity)));
  assert.equal(new Set(entries.map(e => e.form.id)).size, entries.length);
});

test('one switch controls selection and deselection for versions, types, rarities and costs', () => {
  let state = model.defaults();
  for (const [group, first, second] of [['versions', 'evolution', 'hero'], ['types', 'troop', 'spell'], ['rarities', 'rare', 'epic'], ['costs', '3', '4']]) {
    state = model.choose(state, group, 'all');
    state = model.choose(model.choose(state, group, first), group, second);
    assert.deepEqual(state[group], [first, second]);
    const removed = model.choose(state, group, first);
    assert.deepEqual(removed[group], [second]);
  }
  state = model.setMultiSelect(state, false);
  assert.deepEqual(state.versions, ['hero']);assert.deepEqual(state.types, ['spell']);assert.deepEqual(state.rarities, ['epic']);assert.deepEqual(state.costs, ['4']);
  for (const [group, value] of [['versions', 'base'], ['types', 'building'], ['rarities', 'common'], ['costs', '2']]) {
    state = model.choose(state, group, value);
    assert.deepEqual(state[group], [value]);
    assert.deepEqual(model.choose(state, group, value)[group], [value]);
    assert.deepEqual(model.choose(state, group, 'all')[group], []);
  }
  state = model.setMultiSelect(state, true);
  assert.deepEqual(model.choose(state, 'costs', '3').costs, ['2', '3']);
});

test('expanded filter preferences round-trip and legacy single filters migrate without changing saved versions', () => {
  const old = { query: 'wizard', type: 'troop', cost: '5', versions: ['hero', 'evolution'], sort: 'rarity-desc' };
  assert.deepEqual(model.restore(old), { query: 'wizard', types: ['troop'], costs: ['5'], rarities: [], versions: ['hero', 'evolution'], multiSelect: true, sort: 'rarity-desc' });
  const state = { ...model.restore(old), types: ['troop', 'spell'], rarities: ['epic', 'legendary'], costs: ['3', '5'] };
  assert.deepEqual(model.restore(JSON.parse(JSON.stringify(state))), state);
  const single = model.setMultiSelect(state, false);
  assert.equal(single.multiSelect, false);assert.deepEqual(single.types, ['spell']);assert.deepEqual(single.rarities, ['legendary']);assert.deepEqual(single.costs, ['5']);
  assert.deepEqual(model.restore(JSON.parse(JSON.stringify(single))), single);
  assert.deepEqual(model.normalize({ types: ['bad'], costs: ['100'], rarities: ['bad'] }), model.defaults());
});
