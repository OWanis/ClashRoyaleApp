const emptyDescriptions = Object.freeze({ classic: '', common: '', rare: '', epic: '' });

export const TIER_LIST_DRAFT_KEY = 'clash-meta-lab:tier-list-drafts:v1';

export const TIERS = [
  { id: 'S', label: 'S', color: '#f3c66a', descriptions: emptyDescriptions },
  { id: 'A', label: 'A', color: '#e89164', descriptions: emptyDescriptions },
  { id: 'B', label: 'B', color: '#72d8bd', descriptions: emptyDescriptions },
  { id: 'C', label: 'C', color: '#6cb5f7', descriptions: emptyDescriptions },
  { id: 'D', label: 'D', color: '#a898de', descriptions: emptyDescriptions },
  { id: 'F', label: 'F', color: '#ea849f', descriptions: emptyDescriptions },
];

export const RARITIES = [
  { id: 'common', label: 'Common', color: '#1594ff' },
  { id: 'rare', label: 'Rare', color: '#ff7d13' },
  { id: 'epic', label: 'Epic', color: '#df00ff' },
];
export const CHAOS_LEGENDARY_RARITY = { id: 'legendary', label: 'Legendary', color: '#48dfc2' };
export const CHAOS_RARITIES = [...RARITIES, CHAOS_LEGENDARY_RARITY];

export const MODES = { chaos: 'C.H.A.O.S.', classic: 'Classic' };

export const TIER_LABEL_MAX_LENGTH = 32;
export const TIER_DESCRIPTION_MAX_LENGTH = 120;

function cleanDescription(value) {
  return typeof value === 'string' ? value.trim().slice(0, TIER_DESCRIPTION_MAX_LENGTH) : '';
}

export function normalizeTierDescriptions({ descriptions, description } = {}) {
  const shared = cleanDescription(description);
  const result = Object.fromEntries(Object.keys(emptyDescriptions).map(scope => {
    const custom = descriptions?.[scope];
    return [scope, typeof custom === 'string' ? cleanDescription(custom) : shared];
  }));
  if (typeof descriptions?.legendary === 'string') result.legendary = cleanDescription(descriptions.legendary);
  return result;
}

export function normalizeTierColor(color) {
  return typeof color === 'string' && /^#[\da-f]{6}$/i.test(color) ? color.toLowerCase() : null;
}

export function tierDescription(tier, scope) {
  return scope === 'legendary' || Object.hasOwn(emptyDescriptions, scope) ? tier.descriptions?.[scope] ?? '' : '';
}

export function validateTiers(raw) {
  if (!Array.isArray(raw)) return TIERS;
  const tiers = [];
  const ids = new Set();
  for (const entry of raw) {
    if (typeof entry?.id !== 'string' || typeof entry.label !== 'string') continue;
    const { id } = entry;
    const defaultTier = TIERS.find(tier => tier.id === id);
    if (ids.has(id) || (!defaultTier && !/^tier-[a-z0-9-]{1,64}$/i.test(id))) continue;
    const label = entry.label.trim().slice(0, TIER_LABEL_MAX_LENGTH);
    if (!label) continue;
    const color = normalizeTierColor(entry.color) ?? defaultTier?.color ?? TIERS[tiers.length % TIERS.length].color;
    tiers.push({ id, label, color, descriptions: normalizeTierDescriptions(entry) });
    ids.add(id);
  }
  return tiers.length ? tiers : TIERS;
}

export const tierColor = (tier, index, monochrome) => monochrome
  ? (index % 2 === 0 ? '#787878' : '#3b3b3b') : tier.color;

export const emptyRankings = (tiers = TIERS) => Object.fromEntries(tiers.map(({ id }) => [id, []]));
export const rankOf = (rankings, id) => Object.keys(rankings).find(tier => rankings[tier].includes(id)) ?? null;
export const chaosCardRankId = cardSlug => `chaos-card:${cardSlug}`;

export function matchingPreviousTier(tiers, rank) {
  if (!rank) return null;
  const sameTier = tiers.find(tier => tier.id === rank.tierId);
  if (sameTier) return sameTier.id;
  const matchingLabels = tiers.filter(tier => tier.label === rank.tier);
  return matchingLabels.length === 1 ? matchingLabels[0].id : null;
}

export function validateRankings(raw, validIds, tiers = TIERS) {
  const rankings = emptyRankings(tiers);
  const seen = new Set();
  for (const { id } of tiers) {
    if (!Array.isArray(raw?.[id])) continue;
    rankings[id] = raw[id].filter(card => {
      if (!validIds.has(card) || seen.has(card)) return false;
      seen.add(card);
      return true;
    });
  }
  return rankings;
}

export function moveCard(rankings, cardId, to, before = null) {
  if (before === cardId || (to !== null && !Object.hasOwn(rankings, to))) return null;
  const from = rankOf(rankings, cardId);
  const oldIndex = from === null ? -1 : rankings[from].indexOf(cardId);
  const next = { ...rankings };
  if (from) next[from] = next[from].filter(id => id !== cardId);
  if (to) {
    const cards = [...next[to]];
    const index = cards.indexOf(before);
    const newIndex = index === -1 ? cards.length : index;
    if (from === to && newIndex === oldIndex) return null;
    cards.splice(newIndex, 0, cardId);
    next[to] = cards;
  } else if (!from) {
    return null;
  }
  return { rankings: next, from, to };
}

export function relatedRanks(rankings, held, modifiers) {
  if (!held) return [];
  const ranked = [];
  for (const rarity of CHAOS_RARITIES) {
    if (rarity.id === held.category) continue;
    const sibling = modifiers.find(card => card.cardSlug === held.cardSlug && card.category === rarity.id);
    const tier = sibling ? rankOf(rankings, sibling.id) : null;
    if (tier) ranked.push({ ...rarity, tier, name: sibling.detail });
  }
  return ranked;
}

const FORM_GROUPS = {
  evolution: { id: 'evolution', label: 'Evolution', color: '#c778ff' },
  hero: { id: 'hero', label: 'Hero', color: '#f3c66a' },
  champion: { id: 'champion', label: 'Champion', color: '#ffae56' },
  tower_troop: { id: 'tower_troop', label: 'Tower Troop', color: '#a2a2a2' },
  base: { id: 'base', label: 'Base Card', color: '#9bb2cd' },
};

const classicFormLabels = {
  base: 'Cards', evolution: 'Evolutions', hero: 'Heroes', champion: 'Champions', tower_troop: 'Tower Troops',
};
const classicFormIds = Object.keys(classicFormLabels);
const customClassicFormPrefix = 'custom:';

export const CLASSIC_FORM_CATEGORIES = Object.entries(classicFormLabels).map(([id, label]) => ({ id, label }));

export const CLASSIC_FORM_GROUPS = [
  { id: 'all', label: 'All forms', color: FORM_GROUPS.base.color, categories: null },
  { id: 'base', label: classicFormLabels.base, color: FORM_GROUPS.base.color, categories: ['base'] },
  { id: 'evolution', label: classicFormLabels.evolution, color: FORM_GROUPS.evolution.color, categories: ['evolution'] },
  { id: 'hero-champion', label: 'Heroes & Champions', color: FORM_GROUPS.hero.color, categories: ['hero', 'champion'] },
  { id: 'tower_troop', label: classicFormLabels.tower_troop, color: FORM_GROUPS.tower_troop.color, categories: ['tower_troop'] },
];

export function classicFormGroupForCategories(categories) {
  if (!Array.isArray(categories) || !categories.length) return null;
  const selected = new Set(categories);
  const ordered = classicFormIds.filter(category => selected.has(category));
  if (ordered.length !== selected.size) return null;
  const group = CLASSIC_FORM_GROUPS.find(({ categories }) => {
    const members = categories ?? classicFormIds;
    return members.length === ordered.length && members.every(category => selected.has(category));
  });
  return group?.id ?? customClassicFormPrefix + ordered.join(',');
}

export function classicFormGroup(groupId) {
  const builtIn = CLASSIC_FORM_GROUPS.find(({ id }) => id === groupId);
  if (builtIn) return builtIn;
  if (typeof groupId !== 'string' || !groupId.startsWith(customClassicFormPrefix)) return null;
  const categories = groupId.slice(customClassicFormPrefix.length).split(',');
  if (classicFormGroupForCategories(categories) !== groupId) return null;
  const label = categories.map(category => classicFormLabels[category]).join(' + ');
  return { id: groupId, label, color: FORM_GROUPS[categories[0]].color, categories };
}

export function classicFormGroupIncludes(groupId, item) {
  const group = classicFormGroup(groupId);
  if (!group || !item) return false;
  const { categories } = group;
  return categories === null || categories.includes(item.category) ||
    (item.isChampionEvolution === true && categories.includes('champion'));
}

export function buildItems(catalog, modifiers) {
  const cards = new Map(catalog.cards.map(card => [card.slug, card]));
  const classic = catalog.cards.flatMap(card => card.forms.map(form => {
    const category = form.type !== 'base' ? form.type
      : card.rarity === 'champion' ? 'champion'
      : card.type === 'tower_troop' ? 'tower_troop' : 'base';
    const group = FORM_GROUPS[category];
    return {
      id: form.id, name: card.name, image: form.image, elixir: form.elixir, type: card.type,
      category, label: group.label, color: group.color,
      detail: category === 'base' ? '' : group.label, cardSlug: card.slug,
      isChampionEvolution: category === 'evolution' && card.rarity === 'champion',
    };
  }));

  const chaos = modifiers.map(modifier => {
    const card = cards.get(modifier.cardSlug);
    const base = card?.forms.find(form => form.type === 'base');
    const rarity = CHAOS_RARITIES.find(group => group.id === modifier.rarity);
    return {
      id: modifier.id, name: card?.name ?? modifier.cardName,
      image: base?.image ?? modifier.image, elixir: base?.elixir ?? null,
      type: card?.type ?? modifier.cardType, category: rarity.id, label: rarity.label, color: rarity.color,
      detail: modifier.name, description: modifier.description, sourceUrl: modifier.sourceUrl, cardSlug: modifier.cardSlug,
    };
  });
  const modifierCardSlugs = new Set(modifiers.map(modifier => modifier.cardSlug));
  const chaosCards = [...modifierCardSlugs].flatMap(cardSlug => {
    const card = cards.get(cardSlug);
    const base = card?.forms.find(form => form.type === 'base');
    if (!base?.image) return [];
    return [{
      id: chaosCardRankId(cardSlug), name: card.name, image: base.image, elixir: base.elixir,
      type: card.type, category: 'cards', label: 'Card', color: FORM_GROUPS.base.color,
      detail: '', cardSlug,
    }];
  });
  return { classic, chaos, chaosCards };
}
