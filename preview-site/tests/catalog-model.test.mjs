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
  const state = { query: 'wizard', type: 'troop', cost: '5', versions: ['evolution', 'hero'], sort: 'elixir-desc' };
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
