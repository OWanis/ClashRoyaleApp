import test from 'node:test';
import assert from 'node:assert/strict';
import { emptyRankings, moveCard, TIERS } from '../tier-list-model.js';
import { applyTheme, captureTheme, validateTheme } from '../tier-list-theme-model.js';

const first = {
  ...TIERS[4],
  label: 'Tournament picks',
  color: '#AB4200',
  descriptions: { classic: 'Classic text', common: 'Common text', rare: 'Rare text', epic: 'Epic text' },
};

test('theme capture stores selected fields and excludes board state', () => {
  const theme = captureTheme([{ ...first, rankings: ['a-card'] }], {
    mode: 'chaos', name: '  Competition  ', fields: ['colors', 'names', 'colors', 'unknown'],
  });

  assert.equal(theme.name, 'Competition');
  assert.equal(theme.mode, 'chaos');
  assert.deepEqual(theme.fields, ['names', 'colors']);
  assert.deepEqual(theme.tiers, [{ label: 'Tournament picks', color: '#ab4200' }]);
  assert.deepEqual(validateTheme(JSON.parse(JSON.stringify(theme))), theme);
  assert.equal(captureTheme([first], { mode: 'chaos', name: 'Competition', fields: [] }), null);
});

test('theme application uses row position and preserves current IDs, ranks, and extra rows', () => {
  const theme = captureTheme([first, TIERS[3]], {
    mode: 'classic', name: 'Tournament', fields: ['names', 'colors', 'descriptions'],
  });
  const target = [TIERS[1], TIERS[0], TIERS[5]];
  const { rankings } = moveCard(emptyRankings(target), 'card-1', target[1].id);
  const next = applyTheme(target, theme, { mode: 'classic', fields: ['colors'] });

  assert.deepEqual(next.map(({ id }) => id), ['A', 'S', 'F']);
  assert.deepEqual(next.map(({ label }) => label), ['A', 'S', 'F']);
  assert.deepEqual(next.map(({ color }) => color), ['#ab4200', TIERS[3].color, TIERS[5].color]);
  assert.strictEqual(next[2], target[2]);
  assert.deepEqual(rankings, { A: [], S: ['card-1'], F: [] });
});

test('description themes apply within their mode and convert between modes', () => {
  const fields = ['descriptions'];
  const classic = captureTheme([first], { mode: 'classic', name: 'Classic theme', fields });
  const chaos = captureTheme([first], { mode: 'chaos', name: 'C.H.A.O.S. theme', fields });
  const targetDescriptions = Object.freeze({ classic: 'Board note', common: 'Common note', rare: 'Rare note', epic: 'Epic note' });
  const target = [{ ...TIERS[0], descriptions: targetDescriptions }];
  const apply = (theme, mode, rarity) => applyTheme(target, theme, { mode, rarity })[0].descriptions;

  assert.deepEqual(apply(classic, 'classic'), { ...targetDescriptions, classic: 'Classic text' });
  assert.deepEqual(apply(chaos, 'classic', 'rare'), { ...targetDescriptions, classic: 'Rare text' });
  assert.deepEqual(apply(chaos, 'classic'), { ...targetDescriptions, classic: 'Common text' });
  assert.deepEqual(apply(classic, 'chaos'), {
    classic: 'Board note', common: 'Classic text', rare: 'Classic text', epic: 'Classic text',
  });
  assert.deepEqual(apply(chaos, 'chaos'), { ...first.descriptions, classic: 'Board note' });
  assert.deepEqual(target[0].descriptions, targetDescriptions);
});

test('a malformed theme is rejected without shifting its rows or changing current tiers', () => {
  const theme = captureTheme([first, TIERS[3]], { mode: 'classic', name: 'Color theme', fields: ['colors'] });
  const damaged = { ...theme, tiers: [{ color: 'invalid' }, theme.tiers[1]] };
  assert.equal(validateTheme(damaged), null);
  assert.equal(applyTheme(TIERS, damaged, { mode: 'classic' }), TIERS);
  assert.equal(applyTheme(TIERS, theme, { mode: 'chaos', fields: ['descriptions'] }), TIERS);
});
