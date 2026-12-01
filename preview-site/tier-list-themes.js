import { MODES, RARITIES } from './tier-list-model.js';
import { THEME_FIELDS, THEME_NAME_MAX_LENGTH, captureTheme, validateTheme } from './tier-list-theme-model.js';

const storagePrefix = 'clash-meta-lab:tier-list-theme:v1:';
const fieldLabels = new Map(THEME_FIELDS.map(({ id, label }) => [id, label]));

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className = 'tier-button') {
  const control = element('button', className, text);
  control.type = 'button';
  return control;
}

function field(label, control) {
  const wrapper = element('label', 'tier-themes-field');
  wrapper.append(element('span', '', label), control);
  return wrapper;
}

function fieldChoices(legend, fields, onChange) {
  const fieldset = element('fieldset', 'tier-themes-fields');
  fieldset.append(element('legend', '', legend));
  const controls = fields.map(id => {
    const label = element('label', 'tier-themes-choice');
    const control = element('input');
    control.type = 'checkbox';
    control.value = id;
    control.checked = true;
    control.addEventListener('change', onChange);
    label.append(control, element('span', '', fieldLabels.get(id)));
    fieldset.append(label);
    return control;
  });
  return { fieldset, selected: () => controls.filter(control => control.checked).map(control => control.value) };
}

function storedThemes() {
  const themes = [];
  let skipped = false;
  const keys = Object.keys(localStorage).filter(key => key.startsWith(storagePrefix));
  for (const key of keys) {
    try {
      const theme = validateTheme(JSON.parse(localStorage.getItem(key)));
      if (!theme || key !== storagePrefix + theme.id) {
        skipped = true;
        continue;
      }
      themes.push(theme);
    } catch {
      skipped = true;
    }
  }
  themes.sort((first, second) => second.savedAt.localeCompare(first.savedAt) || first.name.localeCompare(second.name));
  return { themes, skipped };
}

function positionText(savedCount, boardCount) {
  const matched = Math.min(savedCount, boardCount);
  if (savedCount > boardCount) return `Applies the first ${matched} of this theme’s ${savedCount} saved rows to the board.`;
  if (savedCount < boardCount) return `Applies to the top ${matched} of this board’s ${boardCount} tiers.`;
  return `Applies from top to bottom across all ${matched} ${matched === 1 ? 'tier' : 'tiers'}.`;
}

function preview(theme, descriptionKey) {
  const list = element('ol', 'tier-themes-preview');
  list.setAttribute('aria-label', 'Saved tier appearance');
  for (const [index, tier] of theme.tiers.entries()) {
    const row = element('li', 'tier-themes-preview-row');
    if (tier.color) {
      const swatch = element('span', 'tier-themes-swatch');
      swatch.style.setProperty('--theme-swatch', tier.color);
      swatch.setAttribute('role', 'img');
      swatch.setAttribute('aria-label', `Color ${tier.color}`);
      swatch.title = tier.color;
      row.append(swatch);
    }
    const details = element('div', 'tier-themes-preview-copy');
    details.append(element('strong', '', tier.label ?? `Tier ${index + 1}`));
    const description = tier.descriptions?.[descriptionKey];
    if (description) {
      const text = element('span', '', description);
      text.title = description;
      details.append(text);
    }
    row.append(details);
    list.append(row);
  }
  return list;
}

export function createTierThemes({ root, getState, onApply, onStatus }) {
  const dialog = element('dialog', 'tier-themes-dialog');
  dialog.setAttribute('aria-labelledby', 'tier-themes-title');
  const heading = element('h2', '', 'Theme library');
  heading.id = 'tier-themes-title';
  heading.tabIndex = -1;
  const context = element('p', 'tier-themes-context');
  const headCopy = element('div');
  headCopy.append(heading, context);
  const close = button('×', 'tier-button tier-themes-close');
  close.setAttribute('aria-label', 'Close theme library');
  close.addEventListener('click', () => dialog.close());
  const header = element('header', 'tier-themes-header');
  header.append(headCopy, close);

  const savePanel = element('section', 'tier-themes-panel tier-themes-save');
  savePanel.setAttribute('aria-label', 'Save current theme');
  const libraryPanel = element('section', 'tier-themes-panel tier-themes-library');
  libraryPanel.setAttribute('aria-label', 'Saved themes');
  const layout = element('div', 'tier-themes-layout');
  layout.append(savePanel, libraryPanel);
  dialog.append(header, layout);
  root.append(dialog);

  let state;
  let selectedId;

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });

  function renderLibrary() {
    libraryPanel.replaceChildren(element('h3', '', 'Saved themes'));
    let library;
    try {
      library = storedThemes();
    } catch {
      libraryPanel.append(element('p', 'tier-themes-empty', 'Could not read themes from browser storage.'));
      return;
    }
    const { themes, skipped } = library;
    if (skipped) {
      const notice = element('p', 'tier-themes-feedback', 'Some saved themes could not be read.');
      notice.dataset.error = 'true';
      libraryPanel.append(notice);
    }
    if (!themes.length) {
      libraryPanel.append(element('p', 'tier-themes-empty', 'No saved themes yet.'));
      return;
    }
    const selector = element('select');
    for (const theme of themes) {
      const option = element('option', '', `${theme.name} · ${MODES[theme.mode]}`);
      option.value = theme.id;
      selector.append(option);
    }
    if (themes.some(theme => theme.id === selectedId)) selector.value = selectedId;
    const selection = element('div', 'tier-themes-selection');
    libraryPanel.append(field('Theme', selector), selection);

    function renderSelection() {
      const theme = themes.find(item => item.id === selector.value);
      selectedId = theme.id;
      const metadata = element('p', 'tier-themes-meta');
      const mode = element('span', 'tier-themes-source', MODES[theme.mode]);
      mode.dataset.mode = theme.mode;
      metadata.append(mode, element('span', '', `${theme.tiers.length} ${theme.tiers.length === 1 ? 'row' : 'rows'}`));

      const rarity = element('select');
      for (const { id, label } of RARITIES) {
        const option = element('option', '', label);
        option.value = id;
        rarity.append(option);
      }
      rarity.value = RARITIES.some(({ id }) => id === state.rarity) ? state.rarity : RARITIES[0].id;
      const rarityField = field('Description rarity', rarity);
      const crossRarity = state.mode === 'classic' && theme.mode === 'chaos';
      const load = button('Load theme', 'tier-button tier-button-primary');
      const sample = element('div', 'tier-themes-sample');
      const fields = fieldChoices('Fields to load', theme.fields, syncFields);

      function syncPreview() {
        const descriptionKey = theme.mode === 'classic' ? 'classic' : rarity.value;
        sample.replaceChildren(preview(theme, descriptionKey));
      }

      function syncFields() {
        const selected = fields.selected();
        load.disabled = selected.length === 0;
        rarityField.hidden = !crossRarity || !selected.includes('descriptions');
      }

      rarity.addEventListener('change', syncPreview);
      load.addEventListener('click', () => {
        dialog.close();
        onApply(theme, { fields: fields.selected(), rarity: rarity.value });
      });
      const positions = element('p', 'tier-themes-positions', positionText(theme.tiers.length, state.tiers.length));
      const actions = element('div', 'tier-themes-actions');
      actions.append(load);
      selection.replaceChildren(metadata, sample, fields.fieldset, rarityField, positions, actions);
      syncPreview();
      syncFields();
    }

    selector.addEventListener('change', renderSelection);
    renderSelection();
  }

  function renderSave() {
    const form = element('form', 'tier-themes-form');
    const name = element('input');
    name.type = 'text';
    name.required = true;
    name.maxLength = THEME_NAME_MAX_LENGTH;
    name.placeholder = 'Name this theme';
    name.addEventListener('input', () => name.setCustomValidity(''));
    const save = button('Save theme', 'tier-button tier-button-primary');
    save.type = 'submit';
    const fields = fieldChoices('Fields to save', THEME_FIELDS.map(({ id }) => id), () => {
      save.disabled = fields.selected().length === 0;
    });
    const feedback = element('p', 'tier-themes-feedback');
    feedback.setAttribute('role', 'status');
    feedback.hidden = true;

    function announce(message, error = false) {
      feedback.textContent = message;
      feedback.dataset.error = String(error);
      feedback.hidden = false;
    }

    form.addEventListener('submit', event => {
      event.preventDefault();
      const themeName = name.value.trim();
      if (!themeName) {
        name.setCustomValidity('Enter a theme name.');
        name.reportValidity();
        return;
      }
      const theme = captureTheme(state.tiers, { name: themeName, fields: fields.selected(), mode: state.mode });
      if (!theme) {
        announce('Could not create this theme.', true);
        return;
      }
      try {
        localStorage.setItem(storagePrefix + theme.id, JSON.stringify(theme));
      } catch {
        announce('Could not save this theme in browser storage.', true);
        return;
      }
      selectedId = theme.id;
      name.value = '';
      announce(`Saved ${theme.name}.`);
      onStatus?.(`Saved ${theme.name}.`);
      renderLibrary();
    });

    form.append(field('Theme name', name), fields.fieldset, save, feedback);
    savePanel.replaceChildren(element('h3', '', 'Save current theme'), form,
      element('p', 'tier-themes-storage', 'Themes are saved in this browser.'));
  }

  return {
    open() {
      state = getState();
      context.textContent = `${MODES[state.mode]} · ${state.tiers.length} ${state.tiers.length === 1 ? 'tier' : 'tiers'}`;
      renderSave();
      renderLibrary();
      if (!dialog.open) dialog.showModal();
      dialog.scrollTop = 0;
      heading.focus();
    },
  };
}
