import { CHAOS_RARITIES } from './tier-list-model.js';
import { CHAOS_CATALOG_SEASONS } from './chaos-card-history.js';
import {
  DEFAULT_OFFICIAL_SEASON, OFFICIAL_CARDS_GROUP, RANKING_PROFILE_AVATAR_LIMIT, RANKING_PROFILE_NAME_LIMIT,
  formatOfficialSeason, officialGroupsForSeason, officialRaritiesForSeason,
  readOfficialRankings, readOfficialRevisions, readRankingProfile,
  saveOfficialRanking, saveRankingProfile,
} from './tier-list-official-model.js';
import { renderOfficialComparison } from './tier-list-official-compare.js';

const cardsGroup = OFFICIAL_CARDS_GROUP.id;
const groupLabels = new Map([...CHAOS_RARITIES, OFFICIAL_CARDS_GROUP].map(({ id, label }) => [id, label]));
const dateFormatter = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeZone: 'UTC' });
const avatarFileTypes = ['image/jpeg', 'image/png', 'image/webp'];
const avatarFileLimit = 8 * 1024 * 1024;
const avatarSize = 160;

function element(tag, className, text) {
  const node = document.createElement(tag);
  if (className) node.className = className;
  if (text !== undefined) node.textContent = text;
  return node;
}

function button(text, className = 'tier-archive-button') {
  const node = element('button', className, text);
  node.type = 'button';
  return node;
}

function field(label, input) {
  const node = element('label', 'tier-archive-field');
  node.append(element('span', '', label), input);
  return node;
}

function errorMessage() {
  const node = element('p', 'tier-archive-error');
  node.setAttribute('role', 'alert');
  node.hidden = true;
  return node;
}

function showError(node, message) {
  node.textContent = message;
  node.hidden = !message;
}

function today() {
  const date = new Date();
  return [
    date.getFullYear(),
    String(date.getMonth() + 1).padStart(2, '0'),
    String(date.getDate()).padStart(2, '0'),
  ].join('-');
}

function dateText(value) {
  return dateFormatter.format(new Date(value + 'T00:00:00Z'));
}

function validSeason(value) {
  return Number.isSafeInteger(value) && value > 0;
}

function catalogLabel(season, group) {
  return `Season ${season} ${group === cardsGroup ? 'card pool' : 'modifiers'}`;
}

function profileCard({ name, avatar }, action) {
  const card = element('div', 'tier-official-profile');
  const image = element('span', 'tier-official-avatar');
  image.setAttribute('aria-hidden', 'true');
  if (avatar) {
    const picture = element('img');
    picture.src = avatar;
    picture.alt = '';
    image.append(picture);
  } else {
    const initials = name.trim().split(/\s+/).slice(0, 2).map(word => [...word][0]).join('');
    image.textContent = initials.toLocaleUpperCase();
  }
  card.append(image, element('strong', 'tier-official-profile-name', name));
  if (action) card.append(action);
  return card;
}

async function prepareAvatar(file) {
  if (!avatarFileTypes.includes(file.type) || file.size > avatarFileLimit) {
    throw new Error('Choose a JPG, PNG, or WebP picture under 8 MB.');
  }
  const bitmap = await createImageBitmap(file);
  try {
    const canvas = element('canvas');
    canvas.width = avatarSize;
    canvas.height = avatarSize;
    const context = canvas.getContext('2d');
    if (!context) throw new Error('Picture editor unavailable');
    const side = Math.min(bitmap.width, bitmap.height);
    context.fillStyle = '#172941';
    context.fillRect(0, 0, avatarSize, avatarSize);
    context.imageSmoothingQuality = 'high';
    context.drawImage(bitmap, (bitmap.width - side) / 2, (bitmap.height - side) / 2, side, side,
      0, 0, avatarSize, avatarSize);
    const picture = canvas.toDataURL('image/jpeg', .86);
    if (picture.length > RANKING_PROFILE_AVATAR_LIMIT) throw new Error('Picture too large after resizing');
    return picture;
  } finally {
    bitmap.close();
  }
}

export function createTierOfficial({ root, getState, onLoad, onSave, onStatus }) {
  const dialog = element('dialog', 'tier-archive-dialog tier-official-dialog');
  dialog.setAttribute('aria-labelledby', 'tier-official-title');
  const header = element('div', 'tier-archive-header');
  const heading = element('h2');
  heading.id = 'tier-official-title';
  heading.tabIndex = -1;
  const close = button('×', 'tier-archive-close');
  close.setAttribute('aria-label', 'Close Official Rankings');
  close.addEventListener('click', () => dialog.close());
  header.append(heading, close);
  const content = element('div', 'tier-archive-content');
  dialog.append(header, content);
  root.append(dialog);

  let archiveSeason;

  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return;
    const { left, right, top, bottom } = dialog.getBoundingClientRect();
    if (event.clientX < left || event.clientX > right || event.clientY < top || event.clientY > bottom) dialog.close();
  });

  function show(view, title) {
    dialog.dataset.view = view;
    heading.textContent = title;
    content.replaceChildren();
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop = 0;
    heading.focus();
  }

  function snapshotRow(snapshot, revision = false) {
    const row = element('div', 'tier-official-entry');
    const description = element('div', 'tier-official-entry-copy');
    const time = element('time', '', dateText(snapshot.date));
    time.dateTime = snapshot.date;
    const count = Object.values(snapshot.rankings).flat().length;
    description.append(time, element('span', '', `${snapshot.creator} · ${count} ranked`));
    if (snapshot.catalogSeason !== snapshot.officialSeason) {
      description.append(element('span', '', catalogLabel(snapshot.catalogSeason, snapshot.rarity)));
    }
    const load = button('Load');
    const label = groupLabels.get(snapshot.rarity);
    load.setAttribute('aria-label', `Load ${label} ${revision ? 'revision' : 'ranking'} for ${formatOfficialSeason(snapshot.officialSeason)}, ${dateText(snapshot.date)}`);
    load.addEventListener('click', () => {
      dialog.close();
      onLoad(snapshot);
    });
    row.append(description, load);
    return row;
  }

  function openComparison() {
    show('compare', 'Compare official ranks');
    const back = button('Back to Official Rankings');
    back.addEventListener('click', openArchive);
    content.append(back);
    try {
      const { items, comparisonItems = items, rarity } = getState();
      const snapshots = readOfficialRankings();
      const comparison = element('div', 'tier-official-comparison');
      content.append(comparison);
      renderOfficialComparison(comparison, {
        snapshots, items: comparisonItems, rarity: groupLabels.has(rarity) ? rarity : snapshots[0]?.rarity ?? CHAOS_RARITIES[0].id,
      });
    } catch {
      content.append(element('p', 'tier-archive-error', 'Could not open official rankings in this browser.'));
    }
  }

  function openArchive() {
    show('archive', 'Official Rankings');
    let profile, active, revisions;
    try {
      profile = readRankingProfile();
      active = readOfficialRankings();
      revisions = readOfficialRevisions();
    } catch {
      content.append(element('p', 'tier-archive-error', 'Could not read official rankings from this browser.'));
      return;
    }
    const state = getState();
    const current = state.season;
    if (!validSeason(archiveSeason)) archiveSeason = validSeason(current) ? current : DEFAULT_OFFICIAL_SEASON;
    const seasons = new Set([...CHAOS_CATALOG_SEASONS, archiveSeason, ...active.map(snapshot => snapshot.officialSeason)]);
    if (validSeason(current)) seasons.add(current);
    const edit = button('Edit profile');
    edit.addEventListener('click', openProfile);
    const season = element('select');
    for (const id of [...seasons].sort((first, second) => second - first)) {
      const option = element('option', '', formatOfficialSeason(id));
      option.value = String(id);
      season.append(option);
    }
    season.value = String(archiveSeason);
    const tools = element('div', 'tier-official-tools');
    const compare = button('Compare ranks');
    compare.addEventListener('click', openComparison);
    tools.append(field('C.H.A.O.S. season', season), compare);
    if (state.canSave !== false) {
      const saveLabel = state.rarity === cardsGroup ? 'Save official Cards ranking' : 'Save current ranking';
      const save = button(saveLabel, 'tier-archive-button tier-archive-primary');
      save.addEventListener('click', openSave);
      tools.append(save);
    }
    const slots = element('div', 'tier-official-slots');
    const help = element('p', 'tier-official-help', 'Load opens a saved ranking and its tier layout in the catalog season. Undo restores that season’s draft.');
    content.append(profileCard(profile, edit), tools, help, slots,
      element('p', 'tier-archive-note', 'Official rankings and your profile are saved in this browser.'));

    function renderSlots() {
      archiveSeason = Number(season.value);
      slots.replaceChildren();
      for (const { id, label, color } of officialGroupsForSeason(archiveSeason)) {
        const slot = element('section', 'tier-official-slot');
        slot.style.setProperty('--official-rarity', color);
        slot.append(element('h3', 'tier-official-rarity', id === 'legendary' ? 'Legendary combinations' : label));
        const belongs = snapshot => snapshot.officialSeason === archiveSeason && snapshot.rarity === id;
        const snapshot = active.find(belongs);
        if (snapshot) slot.append(snapshotRow(snapshot));
        else slot.append(element('p', 'tier-official-help', id === cardsGroup
          ? 'No official Cards ranking saved for this season.' : 'No official ranking saved.'));
        const older = revisions.filter(record => belongs(record) && record.id !== snapshot?.id);
        if (older.length) {
          const details = element('details', 'tier-official-revisions');
          details.append(element('summary', '', `Earlier revisions (${older.length})`),
            ...older.map(record => snapshotRow(record, true)));
          slot.append(details);
        }
        slots.append(slot);
      }
    }

    season.addEventListener('change', renderSlots);
    renderSlots();
  }

  function openSave() {
    const state = getState();
    const cardsBoard = state.rarity === cardsGroup;
    show('save', cardsBoard ? 'Save official Cards ranking' : 'Save official ranking');
    let profile;
    try {
      profile = readRankingProfile();
    } catch {
      content.append(element('p', 'tier-archive-error', 'Could not read your ranking profile from this browser.'));
      return;
    }
    const itemById = new Map(state.items.map(item => [item.id, item]));
    const ranked = Object.values(state.rankings).flat();
    const catalogSeason = validSeason(state.catalogSeason) ? state.catalogSeason : DEFAULT_OFFICIAL_SEASON;
    const counts = new Map();
    for (const card of ranked) {
      const category = itemById.get(card)?.category;
      if (groupLabels.has(category) && (category === cardsGroup) === cardsBoard) {
        counts.set(category, (counts.get(category) ?? 0) + 1);
      }
    }
    content.append(profileCard(profile));
    if (!counts.size) {
      content.append(element('p', 'tier-archive-empty', cardsBoard
        ? 'Rank at least one card on the Cards board to save an official Cards ranking.'
        : 'Rank at least one modifier before saving an official ranking.'));
      return;
    }

    const form = element('form', 'tier-archive-save-form');
    const season = element('input');
    season.type = 'number';
    season.min = '1';
    season.step = '1';
    season.inputMode = 'numeric';
    season.required = true;
    season.value = String(validSeason(state.season) ? state.season : DEFAULT_OFFICIAL_SEASON);
    const rarity = element('select');
    rarity.required = true;
    const date = element('input');
    date.type = 'date';
    date.required = true;
    date.value = today();
    const fields = element('div', 'tier-archive-date-fields');
    fields.append(field('C.H.A.O.S. season number', season), field('Ranking date', date));
    const error = errorMessage();
    const confirm = element('div', 'tier-official-confirm');
    confirm.hidden = true;
    const warning = element('p', 'tier-official-help');
    warning.setAttribute('role', 'status');
    const confirmActions = element('div', 'tier-archive-actions');
    const keep = button('Keep existing');
    const replace = button('Replace official ranking', 'tier-archive-button tier-archive-primary');
    confirmActions.append(keep, replace);
    confirm.append(warning, confirmActions);
    const actions = element('div', 'tier-archive-actions');
    const cancel = button('Cancel');
    const submit = button('Save official ranking', 'tier-archive-button tier-archive-primary');
    submit.type = 'submit';
    actions.append(cancel, submit);
    form.append(field(cardsBoard ? 'Ranking group' : 'Modifier rarity', rarity), fields, error, confirm, actions);
    content.append(form, element('p', 'tier-archive-note', `${catalogLabel(catalogSeason, state.rarity)} · Saved in this browser`));

    function syncGroups(selected) {
      const possible = cardsBoard ? [OFFICIAL_CARDS_GROUP] : officialRaritiesForSeason(Math.min(season.valueAsNumber, catalogSeason));
      rarity.replaceChildren(...possible.map(({ id, label }) => {
        const count = counts.get(id) ?? 0;
        const option = element('option', '', `${label} · ${count} ranked`);
        option.value = id;
        option.disabled = !count;
        return option;
      }));
      const available = possible.filter(({ id }) => counts.get(id)).map(({ id }) => id);
      rarity.value = available.includes(selected) ? selected : available[0] ?? '';
      submit.disabled = !rarity.value;
      showError(error, !rarity.value && counts.has('legendary') ? 'Legendary combinations can be ranked from Season 4 onward.' : '');
    }

    syncGroups(state.rarity);

    let pending;
    function resetConfirmation() {
      pending = undefined;
      confirm.hidden = true;
      submit.disabled = !rarity.value;
    }

    function save(values, confirmedId) {
      showError(error, '');
      let snapshot;
      try {
        const existing = readOfficialRankings().find(record =>
          record.officialSeason === values.season && record.rarity === values.rarity);
        if (existing && existing.id !== confirmedId) {
          pending = { values, id: existing.id };
          warning.textContent = `Replace the ${groupLabels.get(values.rarity)} ranking dated ${dateText(existing.date)}? It will be kept as an earlier revision.`;
          confirm.hidden = false;
          submit.disabled = true;
          keep.focus();
          return;
        }
        snapshot = saveOfficialRanking({
          ...values, catalogSeason, name: profile.name, items: state.items, rankings: state.rankings, tiers: state.tiers,
        });
      } catch (failure) {
        showError(error, failure.message || 'Could not save the official ranking in this browser.');
        resetConfirmation();
        return;
      }
      archiveSeason = snapshot.officialSeason;
      dialog.close();
      onSave?.(snapshot);
      onStatus?.(`Saved ${groupLabels.get(snapshot.rarity)} official ranking for ${formatOfficialSeason(snapshot.officialSeason)}.`);
    }

    season.addEventListener('input', () => syncGroups(rarity.value));
    form.addEventListener('input', resetConfirmation);
    form.addEventListener('change', resetConfirmation);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (pending) return;
      if (!validSeason(season.valueAsNumber)) {
        showError(error, 'Enter a positive whole season number.');
        season.focus();
        return;
      }
      save({ season: season.valueAsNumber, rarity: rarity.value, date: date.value });
    });
    keep.addEventListener('click', () => {
      resetConfirmation();
      submit.focus();
    });
    replace.addEventListener('click', () => {
      if (pending) save(pending.values, pending.id);
    });
    cancel.addEventListener('click', () => dialog.close());
  }

  function openProfile() {
    show('profile', 'Edit ranking profile');
    let profile;
    try {
      profile = readRankingProfile();
    } catch {
      content.append(element('p', 'tier-archive-error', 'Could not read your ranking profile from this browser.'));
      return;
    }

    const preview = element('div');
    const form = element('form', 'tier-archive-save-form');
    const name = element('input');
    name.required = true;
    name.maxLength = RANKING_PROFILE_NAME_LIMIT;
    name.value = profile.name;
    const picture = element('input');
    picture.type = 'file';
    picture.accept = avatarFileTypes.join(',');
    const remove = button('Remove picture');
    const error = errorMessage();
    const status = element('p', 'tier-official-help');
    status.setAttribute('role', 'status');
    status.hidden = true;
    const actions = element('div', 'tier-archive-actions');
    const cancel = button('Cancel');
    cancel.addEventListener('click', openArchive);
    const submit = button('Save profile', 'tier-archive-button tier-archive-primary');
    submit.type = 'submit';
    actions.append(cancel, submit);
    form.append(preview, field('Display name', name), field('Profile picture', picture), status, error, actions);
    content.append(form, element('p', 'tier-archive-note', 'Your display name and picture are saved in this browser.'));

    let avatar = profile.avatar;
    let upload = 0;
    function refreshPreview() {
      preview.replaceChildren(profileCard({ name: name.value.trim() || profile.name, avatar }, avatar ? remove : null));
    }
    function setWorking(working) {
      submit.disabled = working;
      status.hidden = !working;
      status.textContent = working ? 'Preparing picture…' : '';
    }
    name.addEventListener('input', refreshPreview);
    remove.addEventListener('click', () => {
      upload++;
      avatar = '';
      picture.value = '';
      showError(error, '');
      setWorking(false);
      refreshPreview();
      picture.focus();
    });
    picture.addEventListener('change', async () => {
      const file = picture.files[0];
      if (!file) return;
      const current = ++upload;
      showError(error, '');
      setWorking(true);
      try {
        const next = await prepareAvatar(file);
        if (current !== upload || !form.isConnected || !dialog.open) return;
        avatar = next;
        refreshPreview();
      } catch {
        if (current === upload) {
          picture.value = '';
          showError(error, 'Could not use this picture. Choose a JPG, PNG, or WebP under 8 MB.');
        }
      } finally {
        if (current === upload) setWorking(false);
      }
    });
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (submit.disabled) return;
      const nextName = name.value.trim();
      if (!nextName) {
        showError(error, 'Enter a display name.');
        name.focus();
        return;
      }
      try {
        saveRankingProfile({ name: nextName, avatar });
      } catch {
        showError(error, 'Could not save your ranking profile in this browser.');
        return;
      }
      openArchive();
      onStatus?.('Ranking profile saved.');
    });
    refreshPreview();
  }

  return { openArchive, openSave };
}
