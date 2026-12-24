import {
  CHAOS_RARITIES, CLASSIC_FORM_GROUPS, RARITIES, chaosCardRankId, classicFormGroup, classicFormGroupIncludes, validateRankings, validateTiers,
} from './tier-list-model.js';
import { formatChaosSeason } from './chaos-card-history.js';
import { normalizeAvailability } from './tier-list-availability.js';

export const DEFAULT_OFFICIAL_SEASON = 3;
export const OFFICIAL_RANKINGS_PREFIX = 'clash-meta-lab:tier-list-official:v1:';
export const RANKING_PROFILE_KEY = 'clash-meta-lab:tier-list-profile:v1';
export const RANKING_PROFILES_KEY = 'clash-meta-lab:tier-list-profiles:v2';
export const DEFAULT_RANKING_PROFILE_ID = 'default';
export const RANKING_PROFILE_NAME_LIMIT = 80;
export const RANKING_PROFILE_AVATAR_LIMIT = 100_000;
export const OFFICIAL_CARDS_GROUP = { id: 'cards', label: 'Cards', color: '#9bb2cd' };

const defaultProfile = { name: 'Not Enough Elixir', avatar: '' };
const chaosGroupOrder = [...CHAOS_RARITIES, OFFICIAL_CARDS_GROUP].map(({ id }) => id);
const classicGroupOrder = new Map(CLASSIC_FORM_GROUPS.map(({ id }, index) => [id, index]));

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

function validProfileId(id) {
  return typeof id === 'string' && /^[a-z0-9-]{1,80}$/i.test(id);
}

function newRankingId() {
  return crypto.randomUUID?.() ?? Array.from(crypto.getRandomValues(new Uint32Array(4)), value => value.toString(16).padStart(8, '0')).join('');
}

function activeProfile(state) {
  return state.profiles.find(profile => profile.id === state.activeId);
}

export function readRankingProfiles(storage = globalThis.localStorage) {
  try {
    const raw = storage.getItem(RANKING_PROFILES_KEY);
    if (raw === null) {
      const legacy = storage.getItem(RANKING_PROFILE_KEY);
      const profile = legacy === null ? defaultProfile : normalizeProfile(JSON.parse(legacy));
      return { activeId: DEFAULT_RANKING_PROFILE_ID, profiles: [{ id: DEFAULT_RANKING_PROFILE_ID, ...profile }] };
    }

    const { activeId, profiles } = JSON.parse(raw);
    if (!Array.isArray(profiles)) throw new Error('Invalid ranking profiles');
    const ids = new Set();
    const names = new Set();
    const records = profiles.map(profile => {
      const id = profile?.id;
      const details = normalizeProfile(profile);
      const name = details.name.toLowerCase();
      if (!validProfileId(id) || ids.has(id) || names.has(name)) throw new Error('Invalid ranking profile');
      ids.add(id);
      names.add(name);
      return { id, ...details };
    });
    if (!ids.has(DEFAULT_RANKING_PROFILE_ID) || !ids.has(activeId)) throw new Error('Invalid active ranking profile');
    return { activeId, profiles: records };
  } catch (error) {
    throw new Error('Ranking profiles could not be read from this browser.', { cause: error });
  }
}

function storeRankingProfiles(state, storage) {
  try {
    storage.setItem(RANKING_PROFILES_KEY, JSON.stringify(state));
  } catch (error) {
    throw new Error('The ranking profile could not be saved in this browser.', { cause: error });
  }
}

function uniqueProfileName(name, profiles, exceptId) {
  if (profiles.some(profile => profile.id !== exceptId && profile.name.toLowerCase() === name.toLowerCase())) {
    throw new Error('A ranking profile already uses that name.');
  }
}

function checkProfileStillActive(expectedId, activeId) {
  if (expectedId !== undefined && expectedId !== activeId) {
    throw new Error('The active ranking profile changed. Reopen this form and try again.');
  }
}

export function readRankingProfile(storage = globalThis.localStorage) {
  const { name, avatar } = activeProfile(readRankingProfiles(storage));
  return { name, avatar };
}

export function saveRankingProfile(profile, storage = globalThis.localStorage) {
  const details = normalizeProfile(profile);
  const { activeId, profiles } = readRankingProfiles(storage);
  checkProfileStillActive(profile.id, activeId);
  uniqueProfileName(details.name, profiles, activeId);
  const updated = profiles.map(entry => entry.id === activeId ? { id: activeId, ...details } : entry);
  storeRankingProfiles({ activeId, profiles: updated }, storage);
  return details;
}

export function createRankingProfile(profile, storage = globalThis.localStorage) {
  const details = normalizeProfile(profile);
  const { profiles } = readRankingProfiles(storage);
  uniqueProfileName(details.name, profiles);
  const id = newRankingId();
  if (profiles.some(entry => entry.id === id)) throw new Error('Could not create a unique ranking profile.');
  const created = { id, ...details };
  storeRankingProfiles({ activeId: id, profiles: [...profiles, created] }, storage);
  return created;
}

export function selectRankingProfile(id, storage = globalThis.localStorage) {
  const state = readRankingProfiles(storage);
  const selected = state.profiles.find(profile => profile.id === id);
  if (!selected) throw new Error('Choose an existing ranking profile.');
  if (state.activeId !== id) storeRankingProfiles({ ...state, activeId: id }, storage);
  return selected;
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
    const { availability: storedAvailability, classicGroup = 'all', ...record } = snapshot;
    if (!classicFormGroup(classicGroup)) throw new Error('Invalid Classic official ranking group');
    const availability = classicAvailability(storedAvailability);
    return { ...record, classicGroup, tiers, rankings, ...(availability ? { availability } : {}) };
  }
  const modifiers = cards ? {} : rankedModifierDetails(rankings, modifierId => snapshot.modifiers?.[modifierId]);
  const catalogSeason = validSeason(snapshot.catalogSeason) ? snapshot.catalogSeason : DEFAULT_OFFICIAL_SEASON;
  return { ...snapshot, catalogSeason, tiers, rankings, modifiers };
}

function newestFirst(first, second) {
  const difference = Date.parse(second.savedAt) - Date.parse(first.savedAt);
  return difference || (first.id === second.id ? 0 : first.id < second.id ? 1 : -1);
}

function officialSnapshotOwner(snapshot) {
  if (!snapshot || typeof snapshot !== 'object') throw new Error('Invalid official ranking');
  // Rankings recorded before multiple profiles belong to the original profile.
  const owner = Object.hasOwn(snapshot, 'profileId') ? snapshot.profileId : DEFAULT_RANKING_PROFILE_ID;
  if (!validProfileId(owner)) throw new Error('Invalid official ranking profile');
  return owner;
}

export function readOfficialRevisions(storage = globalThis.localStorage, profileId) {
  const revisions = [];
  try {
    const owner = profileId ?? readRankingProfiles(storage).activeId;
    for (let index = 0; index < storage.length; index++) {
      const key = storage.key(index);
      if (!key?.startsWith(OFFICIAL_RANKINGS_PREFIX)) continue;
      const raw = storage.getItem(key);
      if (raw === null) continue;
      const snapshot = JSON.parse(raw);
      const snapshotOwner = officialSnapshotOwner(snapshot);
      if (snapshotOwner === owner) {
        revisions.push(normalizeSnapshot({ ...snapshot, profileId: snapshotOwner }, key.slice(OFFICIAL_RANKINGS_PREFIX.length)));
      }
    }
  } catch (error) {
    throw new Error('Official rankings could not be read from this browser.', { cause: error });
  }
  return revisions.sort(newestFirst);
}

export function readOfficialRankings(storage = globalThis.localStorage, profileId) {
  const slots = new Map();
  for (const snapshot of readOfficialRevisions(storage, profileId)) {
    const group = snapshot.mode === 'classic' ? snapshot.classicGroup : snapshot.rarity;
    const key = `${snapshot.mode}:${snapshot.officialSeason}:${group}`;
    if (!slots.has(key)) slots.set(key, snapshot);
  }
  return [...slots.values()].sort((a, b) => b.officialSeason - a.officialSeason || a.mode.localeCompare(b.mode) ||
    (a.mode === 'classic' ? compareClassicGroups(a.classicGroup, b.classicGroup)
      : chaosGroupOrder.indexOf(a.rarity) - chaosGroupOrder.indexOf(b.rarity)));
}

function compareClassicGroups(a, b) {
  const first = classicGroupOrder.get(a) ?? classicGroupOrder.size;
  const second = classicGroupOrder.get(b) ?? classicGroupOrder.size;
  return first - second || a.localeCompare(b);
}

function classicRanking({ season = null, classicGroup = 'all', availability: cutoff, title, rankings, tiers, items }) {
  if (season !== null && !validSeason(season)) throw new Error('Enter a positive whole season number or leave it blank.');
  const group = classicFormGroup(classicGroup);
  if (!group) throw new Error('Choose a Classic official ranking slot.');
  const availability = classicAvailability(cutoff);
  const eligible = items.filter(item => typeof item?.id === 'string' && item.id.trim() &&
    classicFormGroupIncludes(classicGroup, item));
  const ids = new Set(eligible.map(item => item.id));
  const placements = validateRankings(rankings, ids, tiers);
  if (!Object.values(placements).some(ids => ids.length)) throw new Error('Rank at least one Classic card or form in the selected slot.');
  const seasonLabel = season === null ? 'No season' : `Season ${season}`;
  const matchingLabel = season !== null && Number(availability?.season?.match(/^Season (\d+)(?:\s|$)/i)?.[1]) === season;
  const defaultTitle = classicGroupOrder.has(classicGroup) ? 'Classic official ranking' : `${group.label} official ranking`;
  return {
    title: (typeof title === 'string' ? title.trim() : '') || defaultTitle,
    season: matchingLabel ? availability.season : seasonLabel,
    officialSeason: season,
    classicGroup,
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

export function saveOfficialRanking({ mode = 'chaos', tiers, items = [], name, date, profileId, ...options }, storage = globalThis.localStorage) {
  if (!['classic', 'chaos'].includes(mode)) throw new Error('Choose a tier list mode.');
  if (!validDate(date)) throw new Error('Enter a valid ranking date.');

  const activeTiers = validateTiers(tiers);
  const ranking = { ...options, tiers: activeTiers, items };
  const details = mode === 'classic' ? classicRanking(ranking) : chaosRanking(ranking);
  const profile = activeProfile(readRankingProfiles(storage));
  checkProfileStillActive(profileId, profile.id);
  const creator = name === undefined ? profile.name : profileName(name);
  const id = newRankingId();
  const snapshot = { id, profileId: profile.id, mode, creator, date, savedAt: new Date().toISOString(), tiers: activeTiers, ...details };
  try {
    const key = OFFICIAL_RANKINGS_PREFIX + id;
    if (storage.getItem(key) !== null) throw new Error('Official ranking ID collision');
    storage.setItem(key, JSON.stringify(snapshot));
  } catch (error) {
    throw new Error('The official ranking could not be saved in this browser.', { cause: error });
  }
  return snapshot;
}

function readOfficialRankingForChange(id, profileId, storage) {
  if (typeof id !== 'string' || !id.trim()) throw new Error('Choose a saved official ranking.');
  if (!validProfileId(profileId)) throw new Error('Choose the active ranking profile.');
  const { activeId } = readRankingProfiles(storage);
  checkProfileStillActive(profileId, activeId);

  const key = OFFICIAL_RANKINGS_PREFIX + id;
  try {
    const raw = storage.getItem(key);
    if (raw !== null) {
      const stored = JSON.parse(raw);
      if (officialSnapshotOwner(stored) === activeId) {
        const snapshot = normalizeSnapshot({ ...stored, profileId: activeId }, id);
        return { key, stored, snapshot };
      }
    }
  } catch (error) {
    throw new Error('The official ranking could not be read from this browser.', { cause: error });
  }
  throw new Error('This official ranking is unavailable for the active profile.');
}

export function updateOfficialRanking({ id, profileId, title, date }, storage = globalThis.localStorage) {
  const savedTitle = typeof title === 'string' ? title.trim() : '';
  if (!savedTitle) throw new Error('Enter a ranking title.');
  if (!validDate(date)) throw new Error('Enter a valid ranking date.');
  const { key, stored, snapshot } = readOfficialRankingForChange(id, profileId, storage);
  try {
    storage.setItem(key, JSON.stringify({ ...stored, title: savedTitle, date }));
  } catch (error) {
    throw new Error('The official ranking could not be updated in this browser.', { cause: error });
  }
  return { ...snapshot, title: savedTitle, date };
}

export function deleteOfficialRanking({ id, profileId }, storage = globalThis.localStorage) {
  const { key, snapshot } = readOfficialRankingForChange(id, profileId, storage);
  try {
    storage.removeItem(key);
  } catch (error) {
    throw new Error('The official ranking could not be deleted from this browser.', { cause: error });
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
