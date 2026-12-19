import {
  CHAOS_CATALOG_SOURCE, CHAOS_NAMU_SOURCE, CHAOS_SEASON_3_MODIFIERS,
  CHAOS_SEASON_3_SOURCE, CHAOS_SOURCE,
} from './tier-list-data.js';
import { CHAOS_SEASON_4_PATCH } from './chaos-season-4-data.js';
import { CHAOS_RARITIES, RARITIES } from './tier-list-model.js';

export const CHAOS_CATALOG_SEASONS = [3, 4];
export const LATEST_CHAOS_SEASON = CHAOS_CATALOG_SEASONS.at(-1);
export const CHAOS_SEASON_4_SOURCE = 'https://supercell.com/en/games/clashroyale/blog/release-notes/new-season-fight-the-holiday-spirit/';
const season4PatchUrl = CHAOS_SEASON_4_SOURCE + '#Reworked-Modifiers';
const season4LegendaryUrl = CHAOS_SEASON_4_SOURCE + '#Legendary-Modifiers';

export function formatChaosSeason(season) {
  const month = { 3: 'November 2026', 4: 'December 2026' }[season];
  return `Season ${season}` + (month ? ` · ${month}` : '');
}

const modifierSources = {
  catalog: CHAOS_CATALOG_SOURCE,
  namu: CHAOS_NAMU_SOURCE,
  season3: CHAOS_SEASON_3_SOURCE,
  stats: CHAOS_SOURCE,
};
const rarityOrder = CHAOS_RARITIES.map(rarity => rarity.id);

const season3Slots = new Map(CHAOS_SEASON_3_MODIFIERS.map(row => [`${row.cardSlug}:${row.rarity}`, row]));
const season4Revisions = CHAOS_SEASON_4_PATCH.map(patch => {
  const previous = season3Slots.get(`${patch.cardSlug}:${patch.rarity}`);
  if (!previous) throw new Error(`Unrecognized Season 4 C.H.A.O.S. slot: ${patch.cardSlug} ${patch.rarity}`);
  // Compare full effects when the announcement only describes the change.
  const beforeIsSnapshot = patch.before === undefined;
  const comparisonSourceUrls = new Set();
  if (beforeIsSnapshot) comparisonSourceUrls.add(previous.sourceUrl ?? modifierSources[previous.source]);
  for (const source of patch.comparisonSources ?? []) comparisonSourceUrls.add(modifierSources[source]);
  comparisonSourceUrls.delete(undefined);
  return {
    cardSlug: patch.cardSlug,
    modifierId: previous.id,
    update: {
      name: patch.name ?? previous.name,
      description: patch.description,
      source: 'season4',
      sourceUrl: patch.sourceUrl ?? season4PatchUrl,
    },
    change: {
      id: `${previous.id}-season-4`,
      date: '2026-12-01',
      dateKind: 'announced',
      sourceUrl: season4PatchUrl,
      direction: patch.direction,
      before: patch.before ?? previous.description,
      beforeIsSnapshot,
      after: beforeIsSnapshot ? patch.description : patch.after ?? patch.description,
      ...(patch.statChanges ? { statChanges: patch.statChanges } : {}),
      ...(patch.comparisonNote ? { comparisonNote: patch.comparisonNote } : {}),
      ...(comparisonSourceUrls.size ? { comparisonSourceUrls: [...comparisonSourceUrls] } : {}),
    },
  };
});
const season4Changes = new Map(season4Revisions.map(({ modifierId, change }) => [modifierId, change]));

export function chaosModifierChange(season, modifierId) {
  return season === 4 ? season4Changes.get(modifierId) ?? null : null;
}

// Enter seasons oldest first. Revisions target one card and modifier ID. An
// optional `update` patches its roster entry (or removes it when null). A
// `change` records independently sourced before/after effects and the date type.
const seasons = [
  {
    id: 'season-3',
    label: formatChaosSeason(3),
    revisions: [
      {
        cardSlug: 'fisherman',
        modifierId: 'fisherman-1',
        change: {
          id: 'fisherman-1-season-3-rework',
          date: '2026-09-30',
          dateKind: 'announced',
          sourceUrl: CHAOS_SEASON_3_SOURCE + '#de883d7b-3bcc-4eca-9433-ff473209ea16',
          direction: 'rework',
          before: 'Infinite hook range',
          after: 'Hooks a target and traps it in a water tank.',
        },
      },
    ],
  },
  { id: 'season-4', label: formatChaosSeason(4), revisions: season4Revisions, legendary: true },
];

function displayModifier({ id, rarity, name, description, source, sourceUrl }) {
  const effect = rarity === 'legendary' ? 'Combines the Common, Rare, and Epic effects above. The Legendary event uses its own card pool.' : description;
  return { id, rarity, name, description: effect, sourceUrl: sourceUrl ?? modifierSources[source] };
}

function legendaryModifiers(modifiers) {
  const byCard = new Map();
  for (const modifier of modifiers) {
    if (!byCard.has(modifier.cardSlug)) byCard.set(modifier.cardSlug, new Map());
    byCard.get(modifier.cardSlug).set(modifier.rarity, modifier);
  }
  const combined = [];
  for (const [cardSlug, slots] of byCard) {
    if (!RARITIES.every(({ id }) => slots.has(id))) continue;
    combined.push({
      id: `chaos-legendary:${cardSlug}`,
      cardSlug,
      cardName: slots.get('common').cardName,
      rarity: 'legendary',
      name: 'Legendary combination preview',
      description: [
        ...RARITIES.map(({ id, label }) => `${label} — ${slots.get(id).description}`),
        'The Legendary event uses its own card pool.',
      ].join('\n'),
      sourceUrl: season4LegendaryUrl,
    });
  }
  return combined;
}

function projectChaosSeasons(baseline, seasonHistory) {
  const active = new Map(baseline.map(row => [row.id, row]));
  const snapshots = [];

  for (const { id, label, revisions = [], legendary } of seasonHistory) {
    const changes = [];
    for (const { modifierId, update, change } of revisions) {
      const previous = active.get(modifierId);
      if (update === null) active.delete(modifierId);
      else if (update) active.set(modifierId, { ...previous, ...update, id: modifierId });
      if (change) {
        const modifier = active.get(modifierId) ?? previous;
        if (!modifier) throw new Error(`C.H.A.O.S. change refers to an unknown modifier: ${modifierId}`);
        changes.push({
          ...change, modifierId, cardSlug: modifier.cardSlug, cardName: modifier.cardName,
          rarity: modifier.rarity, name: modifier.name,
        });
      }
    }

    if (!active.size && !changes.length && !snapshots.length) continue;
    const modifiers = [...active.values()];
    if (legendary) modifiers.push(...legendaryModifiers(modifiers));
    changes.sort((first, second) => second.date.localeCompare(first.date));
    snapshots.push({ id, label, modifiers, changes });
  }

  return snapshots.reverse();
}

const seasonSnapshots = projectChaosSeasons(CHAOS_SEASON_3_MODIFIERS, seasons);
const seasonCatalogs = new Map(seasonSnapshots.map(snapshot => [snapshot.id, snapshot.modifiers]));

export function chaosBalanceTimeline() {
  const groups = new Map();
  for (const { id, label, changes } of seasonSnapshots) {
    const season = Number(id.slice('season-'.length));
    for (const change of changes) {
      const { date, dateKind, sourceUrl } = change;
      const key = JSON.stringify([season, date, dateKind, sourceUrl]);
      if (!groups.has(key)) groups.set(key, { season, label, date, dateKind, sourceUrl, changes: [] });
      groups.get(key).changes.push({ ...change });
    }
  }
  return [...groups.values()].sort((first, second) => second.date.localeCompare(first.date)).map(group => ({
    ...group,
    title: group.changes.length === 1 ? `${group.changes[0].cardName} modifier change` : 'Modifier balance changes',
  }));
}

export function chaosModifiersForSeason(season) {
  return seasonCatalogs.get(`season-${season}`) ?? CHAOS_SEASON_3_MODIFIERS;
}

export function buildChaosCardSnapshots(cardSlug, baseline, seasonHistory) {
  const cardBaseline = baseline.filter(row => row.cardSlug === cardSlug);
  const cardSeasons = seasonHistory.map(season => ({
    ...season, revisions: (season.revisions ?? []).filter(row => row.cardSlug === cardSlug),
  }));
  return projectChaosSeasons(cardBaseline, cardSeasons).map(snapshot => ({
    ...snapshot,
    modifiers: snapshot.modifiers.map(displayModifier)
      .sort((first, second) => rarityOrder.indexOf(first.rarity) - rarityOrder.indexOf(second.rarity)),
  }));
}

export function chaosCardSnapshots(card) {
  if (!card?.forms?.some(form => (form.formType ?? form.type) === 'base')) return [];
  const slug = card.slug ?? card.name.toLowerCase().replace(/[^a-z0-9 ]/g, '').trim().replace(/ +/g, '-');
  return buildChaosCardSnapshots(slug, CHAOS_SEASON_3_MODIFIERS, seasons);
}
