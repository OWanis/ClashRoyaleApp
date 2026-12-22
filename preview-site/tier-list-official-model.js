import { CHAOS_RARITIES, RARITIES, chaosCardRankId, validateRankings, validateTiers } from './tier-list-model.js';
import { formatChaosSeason } from './chaos-card-history.js';
import { normalizeAvailability } from './tier-list-availability.js';

export const DEFAULT_OFFICIAL_SEASON = 3;
export const OFFICIAL_RANKINGS_PREFIX = 'clash-meta-lab:tier-list-official:v1:';
export const RANKING_PROFILE_KEY = 'clash-meta-lab:tier-list-profile:v1';
export const RANKING_PROFILE_NAME_LIMIT = 80;
export const RANKING_PROFILE_AVATAR_LIMIT = 100_000;
export const OFFICIAL_CARDS_GROUP = { id: 'cards', label: 'Cards', color: '#9bb2cd' };

const defaultProfile = { name: 'Not Enough Elixir', avatar: '' };
const groupOrder = [...CHAOS_RARITIES, OFFICIAL_CARDS_GROUP].map(({ id }) => id);

export const formatOfficialSeason = formatChaosSeason;

export function officialRaritiesForSeason(season) {
  return season >= 4 ? CHAOS_RARITIES : RARITIES;
}

export function officialGroupsForSeason(season) {
  return [...officialRaritiesForSeason(season), OFFICIAL_CARDS_GROUP];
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

const cardRankPrefix = chaosCardRankId('');
const isCardRankId = id => id.startsWith(cardRankPrefix) && /^[a-z\d]+(?:-[a-z\d]+)*$/.test(id.slice(cardRankPrefix.length));

function classicAvailability(value) {
  if (value == null) return null;
  const availability = normalizeAvailability(value);
  if (!availability) throw new Error('Choose a valid Classic cutoff date.');
  return availability;
}

function normalizeSnapshot(snapshot, id) {
  if (!snapshot || snapshot.id !== id || !['chaos', 'classic'].includes(snapshot.mode) || !validDate(snapshot.date) ||
      ['title', 'creator', 'season', 'savedAt'].some(key => typeof snapshot[key] !== 'string' || !snapshot[key].trim()) ||
      !Number.isFinite(Date.parse(snapshot.savedAt)) || !snapshot.rankings ||
      Object.values(snapshot.rankings).some(ids => !Array.isArray(ids) || ids.some(item => typeof item !== 'string' || !item))) {
    throw new Error('Invalid official ranking');
  }

  const classic = snapshot.mode === 'classic';
  const validScope = classic ? snapshot.officialSeason === null || validSeason(snapshot.officialSeason)
    : validSeason(snapshot.officialSeason) && officialGroupsForSeason(snapshot.officialSeason).some(({ id }) => id === snapshot.rarity);
  if (!validScope) throw new Error('Invalid official ranking scope');

  const tiers = validateTiers(snapshot.tiers);
  const storedIds = Object.values(snapshot.rankings).flat();
  const cards = !classic && snapshot.rarity === OFFICIAL_CARDS_GROUP.id;
  const rankings = validateRankings(snapshot.rankings, new Set(storedIds), tiers);
  if (!storedIds.length || Object.values(rankings).flat().length !== storedIds.length || (cards && !storedIds.every(isCardRankId))) {
    throw new Error('Invalid official placements');
  }
  if (classic) {
    const { availability: storedAvailability, ...record } = snapshot;
    const availability = classicAvailability(storedAvailability);
    return { ...record, tiers, rankings, ...(availability ? { availability } : {}) };
  }
  const modifiers = cards ? {} : rankedModifierDetails(rankings, modifierId => snapshot.modifiers?.[modifierId]);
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
    const key = snapshot.mode === 'classic' ? `classic:${snapshot.officialSeason}` : `chaos:${snapshot.officialSeason}:${snapshot.rarity}`;
    if (!slots.has(key)) slots.set(key, snapshot);
  }
  return [...slots.values()].sort((a, b) => b.officialSeason - a.officialSeason || a.mode.localeCompare(b.mode) ||
    groupOrder.indexOf(a.rarity) - groupOrder.indexOf(b.rarity));
}

function classicRanking({ season = null, availability: cutoff, title, rankings, tiers, items }) {
  if (season !== null && !validSeason(season)) throw new Error('Enter a positive whole season number or leave it blank.');
  const availability = classicAvailability(cutoff);
  const ids = new Set(items.map(item => item?.id).filter(id => typeof id === 'string' && id.trim()));
  const placements = validateRankings(rankings, ids, tiers);
  if (!Object.values(placements).some(ids => ids.length)) throw new Error('Rank at least one Classic card or form.');
  const seasonLabel = season === null ? 'No season' : `Season ${season}`;
  const matchingLabel = season !== null && Number(availability?.season?.match(/^Season (\d+)(?:\s|$)/i)?.[1]) === season;
  return {
    title: (typeof title === 'string' ? title.trim() : '') || 'Classic official ranking',
    season: matchingLabel ? availability.season : seasonLabel,
    officialSeason: season,
    rankings: placements,
    ...(availability ? { availability } : {}),
  };
}

function chaosRanking({ season, catalogSeason = DEFAULT_OFFICIAL_SEASON, rarity, rankings, tiers, items }) {
  if (!validSeason(season)) throw new Error('Enter a positive whole season number.');
  if (!validSeason(catalogSeason)) throw new Error('Choose a C.H.A.O.S. catalog season.');
  const group = officialGroupsForSeason(Math.min(season, catalogSeason)).find(entry => entry.id === rarity);
  if (!group) throw new Error('Choose Cards or one modifier rarity.');

  const cards = group.id === OFFICIAL_CARDS_GROUP.id;
  const eligible = items.filter(item => {
    if (cards) {
      return item?.category === rarity && typeof item.cardSlug === 'string' &&
        item.id === chaosCardRankId(item.cardSlug) && isCardRankId(item.id);
    }
    return typeof item?.id === 'string' && item.id && (item.category ?? item.rarity) === rarity;
  });
  const available = new Map(eligible.map(item => [item.id, item]));
  const placements = validateRankings(rankings, new Set(available.keys()), tiers);
  if (!Object.values(placements).some(ids => ids.length)) {
    const entry = cards ? 'card' : `${group.label.toLowerCase()} modifier`;
    throw new Error(`Rank at least one ${entry}.`);
  }

  const seasonLabel = formatOfficialSeason(season);
  return {
    title: `${seasonLabel} · ${group.label}`, season: seasonLabel, rankings: placements, officialSeason: season, catalogSeason, rarity,
    modifiers: cards ? {} : rankedModifierDetails(placements, modifierId => {
      const item = available.get(modifierId);
      return { cardSlug: item.cardSlug, cardName: item.cardName ?? item.name, name: item.detail ?? item.name, description: item.description };
    }),
  };
}

export function saveOfficialRanking({ mode = 'chaos', tiers, items = [], name, date, ...options }, storage = globalThis.localStorage) {
  if (!['classic', 'chaos'].includes(mode)) throw new Error('Choose a tier list mode.');
  if (!validDate(date)) throw new Error('Enter a valid ranking date.');

  const activeTiers = validateTiers(tiers);
  const ranking = { ...options, tiers: activeTiers, items };
  const details = mode === 'classic' ? classicRanking(ranking) : chaosRanking(ranking);
  const creator = name === undefined ? readRankingProfile(storage).name : profileName(name);
  const id = crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join('');
  const snapshot = { id, mode, creator, date, savedAt: new Date().toISOString(), tiers: activeTiers, ...details };
  try {
    const key = OFFICIAL_RANKINGS_PREFIX + id;
    if (storage.getItem(key) !== null) throw new Error('Official ranking ID collision');
    storage.setItem(key, JSON.stringify(snapshot));
  } catch (error) {
    throw new Error('The official ranking could not be saved in this browser.', { cause: error });
  }
  return snapshot;
}

export function officialRank(snapshot, itemId) {
  if (!snapshot) return null;
  const tiers = snapshot.tiers;
  const row = tiers.findIndex(({ id }) => snapshot.rankings[id]?.includes(itemId));
  if (row < 0) return null;
  const { id: tierId, label: tier } = tiers[row];
  const modifier = snapshot.modifiers?.[itemId];
  return { tier, tierId, position: row + 1, total: tiers.length, ...(modifier ? { modifier } : {}) };
}

export function previousOfficialRank(activeSnapshots, season, rarity, itemId) {
  const snapshot = activeSnapshots.find(entry => entry.mode === 'chaos' && entry.officialSeason === season - 1 && entry.rarity === rarity);
  const rank = officialRank(snapshot, itemId);
  return rank ? { ...rank, snapshot } : null;
}
