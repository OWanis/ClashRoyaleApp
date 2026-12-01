export const TIERS = [
  { id: 'S', color: '#f3c66a' },
  { id: 'A', color: '#e89164' },
  { id: 'B', color: '#72d8bd' },
  { id: 'C', color: '#6cb5f7' },
  { id: 'D', color: '#a898de' },
  { id: 'F', color: '#ea849f' },
];

export const RARITIES = [
  { id: 'common', label: 'Common', color: '#1594ff' },
  { id: 'rare', label: 'Rare', color: '#ff7d13' },
  { id: 'epic', label: 'Epic', color: '#df00ff' },
];

export const MODES = { chaos: 'C.H.A.O.S.', classic: 'Classic' };

export const emptyRankings = () => Object.fromEntries(TIERS.map(({ id }) => [id, []]));
export const rankOf = (rankings, id) => TIERS.find(tier => rankings[tier.id].includes(id))?.id ?? null;

export function validateRankings(raw, validIds) {
  const rankings = emptyRankings();
  const seen = new Set();
  for (const { id } of TIERS) {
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
  if (before === cardId) return null;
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
  for (const rarity of RARITIES) {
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
  tower_troop: { id: 'tower_troop', label: 'Tower Troop', color: '#6cb5f7' },
  base: { id: 'base', label: 'Base Card', color: '#9bb2cd' },
};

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
    };
  }));

  const chaos = modifiers.map(modifier => {
    const card = cards.get(modifier.cardSlug);
    const base = card?.forms.find(form => form.type === 'base');
    const rarity = RARITIES.find(group => group.id === modifier.rarity);
    return {
      id: modifier.id, name: card?.name ?? modifier.cardName,
      image: base?.image ?? modifier.image, elixir: base?.elixir ?? null,
      type: card?.type ?? modifier.cardType, category: rarity.id, label: rarity.label, color: rarity.color,
      detail: modifier.name, description: modifier.description, cardSlug: modifier.cardSlug,
    };
  });
  return { classic, chaos };
}
