import { CHAOS_RARITIES, RARITIES, TIER_DESCRIPTION_MAX_LENGTH, TIER_LABEL_MAX_LENGTH, normalizeTierDescriptions } from './tier-list-model.js';

const rarityLabels = new Map(CHAOS_RARITIES.map(({ id, label }) => [id, label]));

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className = 'tier-button', label) {
  const node = element('button', className, text);
  node.type = 'button';
  if (label) node.setAttribute('aria-label', label);
  return node;
}

function field(label, control, className) {
  const wrapper = element('label', 'tier-config-field ' + className);
  wrapper.append(element('span', '', label), control);
  return wrapper;
}

function newTierId() {
  if (crypto.randomUUID) return 'tier-' + crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, byte => byte.toString(16).padStart(2, '0')).join('');
  return 'tier-' + [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}

export function createTierConfig({ root, onApply, onPreviewColor }) {
  const dialog = element('dialog', 'tier-config-dialog');
  dialog.setAttribute('aria-labelledby', 'tier-config-heading');
  dialog.setAttribute('aria-describedby', 'tier-config-help');
  const form = element('form', 'tier-config-form');

  const header = element('header', 'tier-config-header');
  const heading = element('h2', '', 'Edit tiers');
  heading.id = 'tier-config-heading';
  heading.tabIndex = -1;
  const help = element('p', '', 'Removing an occupied tier returns its ranked cards to the pool.');
  help.id = 'tier-config-help';
  const headerCopy = element('div');
  headerCopy.append(heading, help);
  const close = button('×', 'tier-button tier-config-square tier-config-close', 'Close tier editor');
  header.append(headerCopy, close);

  const scope = element('div', 'tier-config-rarity-scope');
  const scopeCopy = element('div');
  const scopeLabel = element('p', 'tier-config-rarity-label', 'Description rarity');
  scopeLabel.id = 'tier-config-rarity-label';
  const scopeHelp = element('p', 'tier-config-rarity-help', 'Tier names and colors apply to every rarity.');
  scopeHelp.id = 'tier-config-rarity-help';
  scopeCopy.append(scopeLabel, scopeHelp);
  const rarityGroup = element('div', 'tier-config-rarity-options');
  rarityGroup.setAttribute('role', 'radiogroup');
  rarityGroup.setAttribute('aria-labelledby', scopeLabel.id);
  rarityGroup.setAttribute('aria-describedby', scopeHelp.id);
  const rarityInputs = new Map();
  for (const { id, label, color } of CHAOS_RARITIES) {
    const option = element('label', 'tier-config-rarity-option');
    option.style.setProperty('--config-rarity-accent', color);
    const control = element('input');
    control.type = 'radio';
    control.name = 'tier-description-rarity';
    control.value = id;
    control.addEventListener('change', () => {
      descriptionScope = id;
      for (const { refreshDescription } of fields.values()) refreshDescription();
    });
    option.append(control, element('span', '', label));
    rarityGroup.append(option);
    rarityInputs.set(id, control);
  }
  scope.append(scopeCopy, rarityGroup);

  const list = element('ol', 'tier-config-list');
  const footer = element('footer', 'tier-config-footer');
  const actions = element('div', 'tier-config-actions');
  const add = button('+ Add tier');
  const cancel = button('Cancel', 'tier-button tier-button-plain');
  const save = button('Save tiers', 'tier-button tier-button-primary');
  save.type = 'submit';
  const warning = element('p', 'tier-config-warning');
  warning.setAttribute('aria-live', 'polite');
  const announcement = element('div', 'tier-sr');
  announcement.setAttribute('role', 'status');
  actions.append(cancel, save);
  footer.append(warning, add, actions);
  form.append(header, scope, list, footer);
  dialog.append(form, announcement);
  root.append(dialog);

  let draft = [];
  let rankedCounts = {};
  let returnedCardCount = 0;
  let fields = new Map();
  let descriptionScope = RARITIES[0].id;

  const closeDialog = () => dialog.close();
  close.addEventListener('click', closeDialog);
  cancel.addEventListener('click', closeDialog);
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) closeDialog();
  });

  function renderWarning() {
    const noun = returnedCardCount === 1 ? 'card' : 'cards';
    warning.textContent = returnedCardCount ? `${returnedCardCount} ${noun} will return to the pool when you save.` : '';
  }

  function move(tier, offset, control) {
    const index = draft.indexOf(tier);
    const destination = index + offset;
    [draft[index], draft[destination]] = [draft[destination], draft[index]];
    renderRows();
    const row = fields.get(tier.id);
    const nextFocus = row[control].disabled ? row.name : row[control];
    nextFocus.focus();
    announcement.textContent = `${tier.label} moved to position ${destination + 1}.`;
  }

  function remove(tier) {
    if (draft.length === 1) return;
    const index = draft.indexOf(tier);
    draft.splice(index, 1);
    returnedCardCount += rankedCounts[tier.id] ?? 0;
    renderRows();
    renderWarning();
    fields.get(draft[Math.min(index, draft.length - 1)].id).name.focus();
    announcement.textContent = `${tier.label} removed from the draft.`;
  }

  function renderRows() {
    fields = new Map();
    list.replaceChildren(...draft.map((tier, index) => {
      const row = element('li', 'tier-config-row');
      const badge = element('span', 'tier-config-preview');
      badge.setAttribute('aria-hidden', 'true');
      const badgeLabel = element('span', '', tier.label || 'Tier');
      badge.append(badgeLabel);
      badge.style.setProperty('--config-accent', tier.color);

      const name = element('input');
      name.value = tier.label;
      name.required = true;
      name.maxLength = TIER_LABEL_MAX_LENGTH;

      const description = element('input');
      description.placeholder = 'Optional';
      description.value = tier.descriptions[descriptionScope] ?? '';
      description.maxLength = TIER_DESCRIPTION_MAX_LENGTH;
      const descriptionField = field('', description, 'tier-config-description');

      const color = element('input');
      color.type = 'color';
      color.value = tier.color;

      const controls = element('div', 'tier-config-row-actions');
      const up = button('↑', 'tier-button tier-config-square');
      const down = button('↓', 'tier-button tier-config-square');
      const removeButton = button('×', 'tier-button tier-config-square tier-config-remove');
      up.disabled = index === 0;
      down.disabled = index === draft.length - 1;
      removeButton.disabled = draft.length === 1;

      const accessibleName = () => tier.label.trim() || `tier ${index + 1}`;

      function updateDescriptionLabel() {
        const label = descriptionScope === 'classic' ? 'Description' : `${rarityLabels.get(descriptionScope)} description`;
        descriptionField.firstElementChild.textContent = label;
        description.setAttribute('aria-label', `${label} for ${accessibleName()}`);
      }

      function refreshDescription() {
        description.value = tier.descriptions[descriptionScope] ?? '';
        updateDescriptionLabel();
      }

      function updateLabels() {
        const tierName = accessibleName();
        name.setAttribute('aria-label', `Name for ${tierName}`);
        updateDescriptionLabel();
        color.setAttribute('aria-label', `Color for ${tierName}`);
        for (const [control, label] of [
          [up, `Move ${tierName} up`],
          [down, `Move ${tierName} down`],
          [removeButton, `Remove ${tierName}`],
        ]) {
          control.setAttribute('aria-label', label);
          control.title = label;
        }
      }

      name.addEventListener('input', () => {
        tier.label = name.value;
        badgeLabel.textContent = tier.label || 'Tier';
        name.setCustomValidity('');
        updateLabels();
      });
      description.addEventListener('input', () => {
        tier.descriptions[descriptionScope] = description.value;
      });
      color.addEventListener('input', () => {
        tier.color = color.value;
        badge.style.setProperty('--config-accent', tier.color);
        onPreviewColor?.(tier.id, tier.color);
      });
      up.addEventListener('click', () => move(tier, -1, 'up'));
      down.addEventListener('click', () => move(tier, 1, 'down'));
      removeButton.addEventListener('click', () => remove(tier));
      updateLabels();

      controls.append(up, down, removeButton);
      row.append(badge, field('Name', name, 'tier-config-name'), descriptionField,
        field('Color', color, 'tier-config-color'), controls);
      fields.set(tier.id, { name, up, down, refreshDescription });
      return row;
    }));
  }

  add.addEventListener('click', () => {
    const tier = {
      id: newTierId(), label: 'New tier', color: '#6cb5f7', descriptions: normalizeTierDescriptions(),
    };
    draft.push(tier);
    renderRows();
    const { name } = fields.get(tier.id);
    name.focus();
    name.select();
    announcement.textContent = `Tier added at position ${draft.length}.`;
  });

  form.addEventListener('submit', event => {
    event.preventDefault();
    const unnamed = draft.find(tier => !tier.label.trim());
    if (unnamed) {
      const { name } = fields.get(unnamed.id);
      name.setCustomValidity('Enter a tier name.');
      name.reportValidity();
      return;
    }
    const tiers = draft.map(({ id, label, color, descriptions }) => ({
      id, label: label.trim(), color,
      descriptions: normalizeTierDescriptions({ descriptions }),
    }));
    closeDialog();
    onApply(tiers);
  });

  return {
    open(tiers, rankings, activeRarity, mode = 'chaos', catalogSeason = 3) {
      scope.hidden = mode === 'classic';
      rarityInputs.get('legendary').parentElement.hidden = catalogSeason < 4;
      const available = catalogSeason >= 4 ? CHAOS_RARITIES : RARITIES;
      descriptionScope = scope.hidden ? 'classic' : available.some(({ id }) => id === activeRarity) ? activeRarity : RARITIES[0].id;
      if (!scope.hidden) rarityInputs.get(descriptionScope).checked = true;
      draft = tiers.map(tier => ({ ...tier, label: tier.label ?? tier.id, descriptions: normalizeTierDescriptions(tier) }));
      rankedCounts = Object.fromEntries(tiers.map(({ id }) => [id, rankings[id]?.length ?? 0]));
      returnedCardCount = 0;
      announcement.textContent = '';
      renderWarning();
      renderRows();
      if (!dialog.open) dialog.showModal();
      list.scrollTop = 0;
      heading.focus();
    },
  };
}
