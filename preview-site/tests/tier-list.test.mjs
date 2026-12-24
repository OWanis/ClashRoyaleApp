import '../catalog-expansion.js';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { CHAOS_MODIFIERS } from '../tier-list-data.js';
import { CLASSIC_AVAILABILITY } from '../tier-list-availability-data.js';
import { availabilityAt, normalizeAvailability } from '../tier-list-availability.js';
import { CLASSIC_SEASONS } from '../tier-list-seasons.js';
import { TIERS, buildItems, emptyRankings, moveCard, rankOf, relatedRanks, tierColor, tierDescription, validateRankings, validateTiers } from '../tier-list-model.js';

const pekkaModifiers = CHAOS_MODIFIERS.filter(modifier => modifier.cardSlug === 'pekka');
const { chaos: comparisonCards } = buildItems({ cards: [] }, [
  ...pekkaModifiers,
  ...CHAOS_MODIFIERS.filter(modifier => modifier.cardSlug === 'knight'),
]);
const common = comparisonCards.find(card => card.cardSlug === 'pekka' && card.category === 'common');
const rare = comparisonCards.find(card => card.cardSlug === 'pekka' && card.category === 'rare');
const epic = comparisonCards.find(card => card.cardSlug === 'pekka' && card.category === 'epic');

test('the 86-card C.H.A.O.S. roster has one modifier per rarity and base art for every card', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const { cards } = CatalogExpansion.apply(JSON.parse(html.match(/<script id="catalog-data" type="application\/json">(.*?)<\/script>/s)[1]));
  const cardsWithBaseArt = new Set(cards.filter(card => {
    const base = card.forms.find(form => form.formType === 'base');
    return base && card.assets.some(asset => asset.cardFormId === base.id && asset.data);
  }).map(card => card.slug ?? card.name.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-')));

  assert.equal(CHAOS_MODIFIERS.length, 258);
  assert.equal(new Set(CHAOS_MODIFIERS.map(modifier => modifier.id)).size, 258);
  const roster = new Set(CHAOS_MODIFIERS.map(modifier => modifier.cardSlug));
  assert.equal(roster.size, 86);
  for (const rarity of ['common', 'rare', 'epic']) {
    const modifiers = CHAOS_MODIFIERS.filter(modifier => modifier.rarity === rarity);
    assert.equal(modifiers.length, 86, rarity);
    assert.deepEqual(new Set(modifiers.map(modifier => modifier.cardSlug)), roster, rarity);
  }
  for (const modifier of CHAOS_MODIFIERS) {
    assert.ok(cardsWithBaseArt.has(modifier.cardSlug), modifier.id);
    assert.ok(modifier.name.trim() && modifier.description.trim(), modifier.id);
  }
});

test('two sibling modifiers ranked in the same tier both produce indicators', () => {
  const rankings = { ...emptyRankings(), A: [common.id, rare.id], S: [epic.id] };

  assert.deepEqual(relatedRanks(rankings, epic, comparisonCards).map(({ id, tier, name }) => [id, tier, name]), [
    ['common', 'A', common.detail],
    ['rare', 'A', rare.detail],
  ]);
});

test('an unranked sibling and other cards do not produce indicators', () => {
  const unrelatedRare = comparisonCards.find(card => card.cardSlug === 'knight' && card.category === 'rare');
  const rankings = { ...emptyRankings(), A: [common.id], B: [unrelatedRare.id] };

  assert.deepEqual(relatedRanks(rankings, epic, comparisonCards).map(({ id, tier }) => [id, tier]), [['common', 'A']]);
  assert.deepEqual(relatedRanks(rankings, null, comparisonCards), []);
});

test('cards can move from the pool, move across tiers, reorder, and return to the pool', () => {
  const initial = { ...emptyRankings(), S: ['first', 'second'], B: ['mover'] };
  const added = moveCard(initial, 'pool-card', 'S', 'second');
  assert.deepEqual(added, {
    from: null, to: 'S', rankings: { ...initial, S: ['first', 'pool-card', 'second'] },
  });
  const moved = moveCard(added.rankings, 'mover', 'S', 'pool-card');
  assert.equal(moved.from, 'B');
  assert.deepEqual(moved.rankings.B, []);
  assert.deepEqual(moved.rankings.S, ['first', 'mover', 'pool-card', 'second']);

  const reordered = moveCard(moved.rankings, 'mover', 'S', 'first');
  assert.deepEqual(reordered.rankings.S, ['mover', 'first', 'pool-card', 'second']);
  assert.equal(moveCard(reordered.rankings, 'mover', 'S', 'first'), null);
  assert.equal(moveCard(reordered.rankings, 'mover', 'S', 'mover'), null);

  const returned = moveCard(reordered.rankings, 'mover', null);
  assert.deepEqual(returned, { from: 'S', to: null, rankings: { ...added.rankings, B: [] } });
  assert.equal(rankOf(returned.rankings, 'mover'), null);
  assert.equal(moveCard(returned.rankings, 'mover', null), null);
  assert.deepEqual(initial, { ...emptyRankings(), S: ['first', 'second'], B: ['mover'] });
});

test('saved rankings keep only unique recognized card IDs and valid tiers', () => {
  const validIds = new Set(['first', 'second', 'third']);
  const saved = { S: ['first', 'unknown', 'first', 'second'], A: ['second', 'third'], B: 'first', Z: ['first'] };

  assert.deepEqual(validateRankings(saved, validIds), { ...emptyRankings(), S: ['first', 'second'], A: ['third'] });
  assert.deepEqual(validateRankings(null, validIds), emptyRankings());
});

test('both modes reuse explorer artwork and preserve the form category for champion evolutions', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const { cards } = CatalogExpansion.apply(JSON.parse(html.match(/<script id="catalog-data" type="application\/json">(.*?)<\/script>/s)[1]));
  const slugs = new Map([
    ['P.E.K.K.A', 'pekka'], ['Knight', 'knight'], ['Archer Queen', 'archer-queen'], ['Tower Princess', 'tower-princess'],
  ]);
  const catalog = {
    cards: cards.filter(card => slugs.has(card.name)).map(card => ({
      slug: slugs.get(card.name), name: card.name, type: card.cardType, rarity: card.rarity,
      forms: card.forms.map(form => ({
        id: form.id,
        type: form.formType,
        image: card.assets.find(asset => asset.cardFormId === form.id).data,
      })),
    })),
  };
  const { chaos, classic } = buildItems(catalog, pekkaModifiers);
  const pekkaBase = catalog.cards.find(card => card.slug === 'pekka').forms.find(form => form.type === 'base');

  assert.equal(new Set(classic.map(card => card.id)).size, catalog.cards.flatMap(card => card.forms).length);
  for (const form of catalog.cards.flatMap(card => card.forms)) {
    assert.equal(classic.find(card => card.id === form.id).image, form.image);
  }
  assert.deepEqual(classic.filter(card => card.cardSlug === 'knight').map(card => card.category).sort(), ['base', 'evolution', 'hero']);
  assert.deepEqual(classic.filter(card => card.cardSlug === 'archer-queen').map(card => card.category), ['champion', 'evolution']);
  const archerQueenEvolution = catalog.cards.find(card => card.slug === 'archer-queen').forms.find(form => form.type === 'evolution');
  assert.deepEqual(classic.filter(card => card.isChampionEvolution).map(card => card.id), [archerQueenEvolution.id]);
  assert.deepEqual(classic.filter(card => card.cardSlug === 'tower-princess').map(card => card.category), ['tower_troop']);
  assert.deepEqual(chaos.map(card => card.category).sort(), ['common', 'epic', 'rare']);
  assert.ok(chaos.every(card => card.image === pekkaBase.image));
});

test('C.H.A.O.S. Cards reuses one base form per eligible card and compares all three modifiers', () => {
  const base = { id: 'base-pekka', type: 'base', image: 'base-pekka.png', elixir: 7 };
  const pekka = {
    slug: 'pekka', name: 'P.E.K.K.A', type: 'troop', rarity: 'epic',
    forms: [base, { id: 'evo-pekka', type: 'evolution', image: 'evo-pekka.png', elixir: 7 }],
  };
  const noModifiers = {
    slug: 'knight', name: 'Knight', type: 'troop', rarity: 'common',
    forms: [{ id: 'base-knight', type: 'base', image: 'knight.png', elixir: 3 }],
  };
  const noBaseArt = {
    slug: 'archers', name: 'Archers', type: 'troop', rarity: 'common',
    forms: [{ id: 'base-archers', type: 'base', image: null, elixir: 3 }],
  };
  const noCatalogCard = { id: 'giant-1', cardSlug: 'giant', rarity: 'epic', image: 'giant.png' };
  const onlyModifierArt = { id: 'archers-3', cardSlug: 'archers', rarity: 'common', image: 'archers.png' };
  const { chaos, chaosCards, classic } = buildItems({ cards: [pekka, noModifiers, noBaseArt] }, [
    ...pekkaModifiers, noCatalogCard, onlyModifierArt,
  ]);

  assert.deepEqual(chaosCards, [{
    id: 'chaos-card:pekka', name: 'P.E.K.K.A', image: base.image, elixir: 7,
    type: 'troop', category: 'cards', label: 'Card', color: classic[0].color,
    detail: '', cardSlug: 'pekka',
  }]);
  const rankings = { ...emptyRankings(), S: [epic.id], A: [common.id, rare.id] };
  assert.deepEqual(relatedRanks(rankings, chaosCards[0], chaos).map(({ id, tier }) => [id, tier]), [
    ['common', 'A'], ['rare', 'A'], ['epic', 'S'],
  ]);
});

test('custom tiers keep their IDs through renaming and reordering, and removing a tier releases its cards', () => {
  const rankings = { ...emptyRankings(), A: [common.id], S: [rare.id] };
  const cards = new Set([common.id, rare.id, epic.id]);
  const custom = validateTiers([
    { ...TIERS[1], label: ' Tournament picks ', descriptions: undefined, description: ' Always useful ', color: '#BD4124' },
    { id: 'tier-experimental', label: 'Experimental', color: 'invalid' },
  ]);

  assert.deepEqual(custom[0], {
    id: 'A', label: 'Tournament picks', color: '#bd4124',
    descriptions: { classic: 'Always useful', common: 'Always useful', rare: 'Always useful', epic: 'Always useful' },
  });
  const next = validateRankings(rankings, cards, custom);
  assert.deepEqual(next, { A: [common.id], 'tier-experimental': [] });
  assert.equal(rankOf(next, rare.id), null);
  assert.equal(moveCard(next, rare.id, 'S'), null);
  const moved = moveCard(next, rare.id, 'tier-experimental').rankings;
  assert.deepEqual(relatedRanks(moved, epic, comparisonCards).map(({ id, tier }) => [id, tier]), [
    ['common', 'A'], ['rare', 'tier-experimental'],
  ]);
});

test('old and unusable layouts restore default tiers, and grayscale is independent of saved colors', () => {
  assert.deepEqual(validateTiers(undefined), TIERS);
  assert.deepEqual(validateTiers([{ id: 'pool', label: 'Reserved' }, { id: 'S', label: ' ' }]), TIERS);
  const first = tierColor(TIERS[0], 0, true);
  assert.notEqual(first, tierColor(TIERS[1], 1, true));
  assert.equal(first, tierColor(TIERS[2], 2, true));
  assert.match(first, /^#([a-f\d]{2})\1\1$/);
  assert.equal(tierColor(TIERS[0], 0, false), '#f3c66a');
});

test('legacy tier descriptions carry forward into Classic and each rarity while explicit values are independent', () => {
  const [legacy] = validateTiers([{ ...TIERS[0], descriptions: undefined, description: ' Legacy tier note ' }]);
  assert.deepEqual(legacy.descriptions, { classic: 'Legacy tier note', common: 'Legacy tier note', rare: 'Legacy tier note', epic: 'Legacy tier note' });

  const [updated] = validateTiers([{
    ...legacy,
    description: 'Legacy tier note',
    descriptions: { common: 'Reliable', rare: ' Deck-specific ', epic: '' },
  }]);
  assert.equal(tierDescription(updated, 'classic'), 'Legacy tier note');
  assert.equal(tierDescription(updated, 'common'), 'Reliable');
  assert.equal(tierDescription(updated, 'rare'), 'Deck-specific');
  assert.equal(tierDescription(updated, 'epic'), '');
  assert.equal(tierDescription(updated, 'all'), '');
  assert.equal(tierDescription(updated, 'toString'), '');
});

test('Skeleton Army Evolution uses the verified General Gerry artwork in the catalog', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const { cards } = CatalogExpansion.apply(JSON.parse(html.match(/<script id="catalog-data" type="application\/json">(.*?)<\/script>/s)[1]));
  const card = cards.find(entry => entry.name === 'Skeleton Army');
  const evolution = card.forms.find(form => form.formType === 'evolution');
  const artwork = card.assets.find(asset => asset.cardFormId === evolution.id);
  const retained = JSON.parse(readFileSync(new URL('../historical-art.json', import.meta.url), 'utf8'))
    .find(asset => asset.cardFormId === evolution.id && asset.formType === 'evolution');
  const manifest = JSON.parse(readFileSync(new URL('../assets.json', import.meta.url), 'utf8'));

  assert.equal(artwork.data, `assets/${retained.sha256}.png`);
  assert.ok(manifest.some(asset => asset.sha256 === retained.sha256
    && asset.filename === `${retained.sha256}.png`
    && asset.url === retained.sourceUrl
    && asset.bytes === retained.bytes));
});

test('historical cuts include the release day and separate unresolved timing from exclusions', () => {
  const dates = { notBefore: '2017-03-17', availableBy: '2017-03-24' };
  assert.equal(availabilityAt(dates, '2017-03-16'), 'unavailable');
  assert.equal(availabilityAt(dates, '2017-03-17'), 'uncertain');
  assert.equal(availabilityAt(dates, '2017-03-24'), 'available');
  assert.equal(availabilityAt(undefined, '2017-03-24'), 'uncertain');
  assert.equal(availabilityAt(undefined, undefined), 'available');
  assert.deepEqual(normalizeAvailability({ cutoff: '2024-02-29', season: ' Season 56 ' }), {
    cutoff: '2024-02-29', season: 'Season 56',
  });
  assert.equal(normalizeAvailability({ cutoff: '2023-02-29' }), null);
});

test('availability covers the catalog forms and seasons have an inclusive end before the next start', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8');
  const { cards } = CatalogExpansion.apply(JSON.parse(html.match(/<script id="catalog-data" type="application\/json">(.*?)<\/script>/s)[1]));
  assert.deepEqual(Object.keys(CLASSIC_AVAILABILITY).sort(), cards.flatMap(card => card.forms.map(form => form.id)).sort());
  for (const entry of Object.values(CLASSIC_AVAILABILITY)) {
    assert.ok(normalizeAvailability({ cutoff: entry.availableBy }));
    assert.ok(!entry.notBefore || (normalizeAvailability({ cutoff: entry.notBefore }) && entry.notBefore <= entry.availableBy));
    assert.ok(entry.sourceUrls.length);
  }
  const season88 = CLASSIC_SEASONS.find(season => season.id === '88');
  const season89 = CLASSIC_SEASONS.find(season => season.id === '89');
  const season90 = CLASSIC_SEASONS.find(season => season.id === '90');
  assert.equal(season88.end, '2026-11-01');
  assert.equal(season89.start, '2026-11-02');
  assert.equal(season89.end, '2026-12-06');
  assert.deepEqual(season90, {
    id: '90', label: 'Season 90 · December 2026', start: '2026-12-07', end: '2027-01-03',
  });
});
