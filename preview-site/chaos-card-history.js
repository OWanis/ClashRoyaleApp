import {
  CHAOS_CATALOG_SOURCE, CHAOS_NAMU_SOURCE, CHAOS_SEASON_3_MODIFIERS,
  CHAOS_SEASON_3_SOURCE, CHAOS_SOURCE,
} from './tier-list-data.js';

const modifierSources = {
  catalog: CHAOS_CATALOG_SOURCE,
  namu: CHAOS_NAMU_SOURCE,
  season3: CHAOS_SEASON_3_SOURCE,
  stats: CHAOS_SOURCE,
};
const rarityOrder = ['common', 'rare', 'epic'];

// Enter seasons oldest first. Revisions target one card and modifier ID. An
// optional `update` patches its roster entry (or removes it when null). A
// `change` records independently sourced before/after effects and the date type.
const seasons = [
  {
    id: 'season-3',
    label: 'Season 3 · November 2026',
    revisions: [
      {
        cardSlug: 'fisherman',
        modifierId: 'fisherman-1',
        change: {
          id: 'fisherman-1-season-3-rework',
          date: '2026-09-30',
          dateKind: 'announced',
          sourceUrl: CHAOS_SEASON_3_SOURCE + '#de883d7b-3bcc-4eca-9433-ff473209ea16',
          before: 'Infinite hook range',
          after: 'Hooks a target and traps it in a water tank.',
        },
      },
    ],
  },
];

function displayModifier({ id, rarity, name, description, source, sourceUrl }) {
  return { id, rarity, name, description, sourceUrl: sourceUrl ?? modifierSources[source] };
}

export function buildChaosCardSnapshots(cardSlug, baseline, seasonHistory) {
  const active = new Map(baseline.filter(row => row.cardSlug === cardSlug).map(row => [row.id, row]));
  const snapshots = [];

  for (const { id, label, revisions = [] } of seasonHistory) {
    const changes = [];
    for (const { modifierId, update, change } of revisions.filter(row => row.cardSlug === cardSlug)) {
      const previous = active.get(modifierId);
      if (update === null) active.delete(modifierId);
      else if (update) active.set(modifierId, { ...previous, ...update, id: modifierId });
      if (change) {
        const modifier = active.get(modifierId) ?? previous;
        if (!modifier) throw new Error(`C.H.A.O.S. change refers to an unknown modifier: ${modifierId}`);
        changes.push({ ...change, rarity: modifier.rarity, name: modifier.name });
      }
    }

    if (!active.size && !changes.length && !snapshots.length) continue;
    const modifiers = [...active.values()].map(displayModifier)
      .sort((first, second) => rarityOrder.indexOf(first.rarity) - rarityOrder.indexOf(second.rarity));
    changes.sort((first, second) => second.date.localeCompare(first.date));
    snapshots.push({ id, label, modifiers, changes });
  }

  return snapshots.reverse();
}

export function chaosCardSnapshots(card) {
  if (!card?.forms?.some(form => (form.formType ?? form.type) === 'base')) return [];
  const slug = card.slug ?? card.name.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-');
  return buildChaosCardSnapshots(slug, CHAOS_SEASON_3_MODIFIERS, seasons);
}
