import {
  MODES,
  RARITIES,
  TIER_LABEL_MAX_LENGTH,
  normalizeTierColor,
  normalizeTierDescriptions,
} from './tier-list-model.js';

export const THEME_NAME_MAX_LENGTH = 80;
export const THEME_FIELDS = [
  { id: 'names', label: 'Tier names' },
  { id: 'colors', label: 'Tier colors' },
  { id: 'descriptions', label: 'Tier descriptions' },
];

function normalizeFields(fields) {
  if (!Array.isArray(fields)) return [];
  return THEME_FIELDS.filter(({ id }) => fields.includes(id)).map(({ id }) => id);
}

function normalizeThemeRow(tier, fields) {
  if (!tier || typeof tier !== 'object' || Array.isArray(tier)) return null;

  const row = {};
  if (fields.has('names')) {
    const label = typeof tier.label === 'string' ? tier.label.trim().slice(0, TIER_LABEL_MAX_LENGTH) : '';
    if (!label) return null;
    row.label = label;
  }
  if (fields.has('colors')) {
    const color = normalizeTierColor(tier.color);
    if (!color) return null;
    row.color = color;
  }
  if (fields.has('descriptions')) {
    if (!tier.descriptions || typeof tier.descriptions !== 'object' || Array.isArray(tier.descriptions)) return null;
    row.descriptions = normalizeTierDescriptions(tier);
  }
  return row;
}

export function validateTheme(raw) {
  if (!raw || typeof raw.id !== 'string' || !raw.id.trim() || !Object.hasOwn(MODES, raw.mode)) return null;
  const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, THEME_NAME_MAX_LENGTH) : '';
  const fields = normalizeFields(raw.fields);
  if (!name || !fields.length || !Array.isArray(raw.tiers) || !raw.tiers.length) return null;
  if (typeof raw.savedAt !== 'string' || !Number.isFinite(Date.parse(raw.savedAt))) return null;

  const selected = new Set(fields);
  const tiers = [];
  for (const tier of raw.tiers) {
    const row = normalizeThemeRow(tier, selected);
    if (!row) return null;
    tiers.push(row);
  }
  return { id: raw.id, name, mode: raw.mode, fields, tiers, savedAt: new Date(raw.savedAt).toISOString() };
}

export function captureTheme(tiers, { name, fields, mode } = {}) {
  const id = crypto.randomUUID?.() ?? `${Date.now()}-${crypto.getRandomValues(new Uint32Array(2)).join('-')}`;
  return validateTheme({ id, name, mode, fields, tiers, savedAt: new Date().toISOString() });
}

export function applyTheme(tiers, theme, { mode, fields = theme?.fields, rarity = 'common' } = {}) {
  const saved = validateTheme(theme);
  if (!saved || !Object.hasOwn(MODES, mode)) return tiers;
  const selected = new Set(normalizeFields(fields).filter(field => saved.fields.includes(field)));
  if (!selected.size) return tiers;

  const chaosSource = RARITIES.some(({ id }) => id === rarity) ? rarity : RARITIES[0].id;
  return tiers.map((tier, index) => {
    const row = saved.tiers[index];
    if (!row) return tier;

    const themed = { ...tier };
    if (selected.has('names')) themed.label = row.label;
    if (selected.has('colors')) themed.color = row.color;
    if (selected.has('descriptions')) {
      const descriptions = normalizeTierDescriptions(tier);
      if (mode === 'classic') {
        descriptions.classic = row.descriptions[saved.mode === 'classic' ? 'classic' : chaosSource];
      } else {
        for (const { id } of RARITIES) {
          descriptions[id] = row.descriptions[saved.mode === 'classic' ? 'classic' : id];
        }
        if (saved.mode === 'chaos' && Object.hasOwn(row.descriptions, 'legendary')) {
          descriptions.legendary = row.descriptions.legendary;
        }
      }
      themed.descriptions = descriptions;
    }
    return themed;
  });
}
