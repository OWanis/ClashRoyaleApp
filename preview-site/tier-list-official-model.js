import { CHAOS_RARITIES, RARITIES, validateRankings, validateTiers } from './tier-list-model.js';
import { formatChaosSeason } from './chaos-card-history.js';

export const DEFAULT_OFFICIAL_SEASON = 3;
export const OFFICIAL_RANKINGS_PREFIX = 'clash-meta-lab:tier-list-official:v1:';
export const RANKING_PROFILE_KEY = 'clash-meta-lab:tier-list-profile:v1';
export const RANKING_PROFILE_NAME_LIMIT = 80;
export const RANKING_PROFILE_AVATAR_LIMIT = 100_000;

const defaultProfile = { name: 'Not Enough Elixir', avatar: '' };
const rarityOrder = CHAOS_RARITIES.map(({ id }) => id);

export const formatOfficialSeason = formatChaosSeason;

export function officialRaritiesForSeason(season) {
  return season >= 4 ? CHAOS_RARITIES : RARITIES;
}

function validSeason(season) {
  return Number.isSafeInteger(season) && season > 0;
}

function validDate(date) {
  if (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)) return false;
  const parsed = new Date(`${date}T00:00:00Z`);
  return Number.isFinite(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === date;
}

function profileName(value) {
  const name = typeof value === 'string' ? value.trim() : '';
  if (!name || name.length > RANKING_PROFILE_NAME_LIMIT) {
    throw new Error(`Enter a profile name from 1 to ${RANKING_PROFILE_NAME_LIMIT} characters.`);
  }
  return name;
}

function normalizeProfile(profile) {
  const name = profileName(profile?.name);
  const avatar = profile?.avatar ?? '';
  if (avatar !== '' && (typeof avatar !== 'string' || avatar.length > RANKING_PROFILE_AVATAR_LIMIT ||
      !/^data:image\/jpeg;base64,[a-z\d+/]+={0,2}$/i.test(avatar))) {
    throw new Error('Choose a smaller profile image.');
  }
  return { name, avatar };
}

export function readRankingProfile(storage = globalThis.localStorage) {
  const raw = storage.getItem(RANKING_PROFILE_KEY);
  if (raw === null) return { ...defaultProfile };
  try {
    return normalizeProfile(JSON.parse(raw));
  } catch (error) {
    throw new Error('The ranking profile could not be read.', { cause: error });
  }
}

export function saveRankingProfile(profile, storage = globalThis.localStorage) {
  const normalized = normalizeProfile(profile);
  try {
    storage.setItem(RANKING_PROFILE_KEY, JSON.stringify(normalized));
  } catch (error) {
    throw new Error('The ranking profile could not be saved in this browser.', { cause: error });
  }
  return normalized;
}

function modifierDetails(value) {
  if (!value || [value.cardName, value.name, value.description].some(text => typeof text !== 'string' || !text.trim())) return null;
  const details = { cardName: value.cardName, name: value.name, description: value.description };
  if (typeof value.cardSlug === 'string' && value.cardSlug) details.cardSlug = value.cardSlug;
  return details;
}

function rankedModifierDetails(rankings, lookup) {
  const entries = [];
  for (const id of Object.values(rankings).flat()) {
    const details = modifierDetails(lookup(id));
    if (details) entries.push([id, details]);
  }
  return Object.fromEntries(entries);
}

function normalizeSnapshot(snapshot, id) {
  if (!snapshot || snapshot.id !== id || snapshot.mode !== 'chaos' || !validSeason(snapshot.officialSeason) ||
      !officialRaritiesForSeason(snapshot.officialSeason).some(({ id }) => id === snapshot.rarity) || !validDate(snapshot.date) ||
      ['title', 'creator', 'season', 'savedAt'].some(key => typeof snapshot[key] !== 'string' || !snapshot[key].trim()) ||
      !Number.isFinite(Date.parse(snapshot.savedAt)) || !snapshot.rankings ||
      Object.values(snapshot.rankings).some(ids => !Array.isArray(ids) || ids.some(item => typeof item !== 'string' || !item))) {
    throw new Error('Invalid official ranking');
  }

  const tiers = validateTiers(snapshot.tiers);
  const storedIds = Object.values(snapshot.rankings).flat();
  const rankings = validateRankings(snapshot.rankings, new Set(storedIds), tiers);
  if (!storedIds.length || Object.values(rankings).flat().length !== storedIds.length) throw new Error('Invalid official placements');
  const modifiers = rankedModifierDetails(rankings, modifierId => snapshot.modifiers?.[modifierId]);
  const catalogSeason = validSeason(snapshot.catalogSeason) ? snapshot.catalogSeason : DEFAULT_OFFICIAL_SEASON;
  return { ...snapshot, catalogSeason, tiers, rankings, modifiers };
}

function newestFirst(first, second) {
  const difference = Date.parse(second.savedAt) - Date.parse(first.savedAt);
  return difference || (first.id === second.id ? 0 : first.id < second.id ? 1 : -1);
}

export function readOfficialRevisions(storage = globalThis.localStorage) {
  const revisions = [];
  try {
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (!key?.startsWith(OFFICIAL_RANKINGS_PREFIX)) continue;
      const raw = storage.getItem(key);
      if (raw !== null) revisions.push(normalizeSnapshot(JSON.parse(raw), key.slice(OFFICIAL_RANKINGS_PREFIX.length)));
    }
  } catch (error) {
    throw new Error('Official rankings could not be read from this browser.', { cause: error });
  }
  return revisions.sort(newestFirst);
}

export function readOfficialRankings(storage = globalThis.localStorage) {
  const slots = new Map();
  for (const snapshot of readOfficialRevisions(storage)) {
    const key = `${snapshot.officialSeason}:${snapshot.rarity}`;
    if (!slots.has(key)) slots.set(key, snapshot);
  }
  return [...slots.values()].sort((a, b) => b.officialSeason - a.officialSeason || rarityOrder.indexOf(a.rarity) - rarityOrder.indexOf(b.rarity));
}

export function saveOfficialRanking({
  season, catalogSeason = DEFAULT_OFFICIAL_SEASON, rarity, rankings, tiers, items = [], name, date,
}, storage = globalThis.localStorage) {
  if (!validSeason(season)) throw new Error('Enter a positive whole season number.');
  if (!validSeason(catalogSeason)) throw new Error('Choose a modifier catalog season.');
  const rarityDefinition = officialRaritiesForSeason(Math.min(season, catalogSeason)).find(entry => entry.id === rarity);
  if (!rarityDefinition) throw new Error('Choose one modifier rarity.');
  if (!validDate(date)) throw new Error('Enter a valid ranking date.');

  const activeTiers = validateTiers(tiers);
  const available = new Map(items.filter(item => typeof item?.id === 'string' && item.id && (item.category ?? item.rarity) === rarity)
    .map(item => [item.id, item]));
  const placements = validateRankings(rankings, new Set(available.keys()), activeTiers);
  if (!Object.values(placements).some(ids => ids.length)) throw new Error(`Rank at least one ${rarityDefinition.label.toLowerCase()} modifier.`);

  const creator = name === undefined ? readRankingProfile(storage).name : profileName(name);
  const seasonLabel = formatOfficialSeason(season);
  const id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join('');
  const snapshot = {
    id, mode: 'chaos', title: `${seasonLabel} · ${rarityDefinition.label}`, creator, season: seasonLabel, date,
    savedAt: new Date().toISOString(), tiers: activeTiers, rankings: placements, officialSeason: season, catalogSeason, rarity,
    modifiers: rankedModifierDetails(placements, modifierId => {
      const item = available.get(modifierId);
      return { cardSlug: item.cardSlug, cardName: item.cardName ?? item.name, name: item.detail ?? item.name, description: item.description };
    }),
  };
  try {
    const key = OFFICIAL_RANKINGS_PREFIX + id;
    if (storage.getItem(key) !== null) throw new Error('Official ranking ID collision');
    storage.setItem(key, JSON.stringify(snapshot));
  } catch (error) {
    throw new Error('The official ranking could not be saved in this browser.', { cause: error });
  }
  return snapshot;
}

export function officialRank(snapshot, modifierId) {
  if (!snapshot) return null;
  const tiers = snapshot.tiers;
  const row = tiers.findIndex(({ id }) => snapshot.rankings[id]?.includes(modifierId));
  if (row < 0) return null;
  const { id: tierId, label: tier } = tiers[row];
  const modifier = snapshot.modifiers?.[modifierId];
  return { tier, tierId, position: row + 1, total: tiers.length, ...(modifier ? { modifier } : {}) };
}

export function previousOfficialRank(activeSnapshots, season, rarity, modifierId) {
  const candidates = activeSnapshots.filter(snapshot => snapshot.officialSeason < season && snapshot.rarity === rarity)
    .sort((first, second) => second.officialSeason - first.officialSeason);
  for (const snapshot of candidates) {
    const rank = officialRank(snapshot, modifierId);
    if (rank) return { ...rank, snapshot };
  }
  return null;
}
