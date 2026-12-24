import { CHAOS_RARITIES, CLASSIC_FORM_GROUPS, classicFormGroup, classicFormGroupIncludes } from './tier-list-model.js';
import { CHAOS_CATALOG_SEASONS } from './chaos-card-history.js';
import { CLASSIC_SEASONS } from './tier-list-seasons.js';
import {
  DEFAULT_OFFICIAL_SEASON, OFFICIAL_CARDS_GROUP, OFFICIAL_RANKINGS_PREFIX, RANKING_PROFILE_AVATAR_LIMIT, RANKING_PROFILE_KEY,
  RANKING_PROFILE_NAME_LIMIT, RANKING_PROFILES_KEY,
  createRankingProfile, deleteOfficialRanking, selectRankingProfile, updateOfficialRanking,
  formatOfficialSeason, officialGroupsForSeason, officialRaritiesForSeason,
  readOfficialRankings, readOfficialRevisions, readRankingProfiles,
  saveOfficialRanking, saveRankingProfile,
} from './tier-list-official-model.js';
import { renderOfficialComparison } from './tier-list-official-compare.js';

const cardsGroup = OFFICIAL_CARDS_GROUP.id;
const groupLabels = new Map([...CHAOS_RARITIES, OFFICIAL_CARDS_GROUP].map(({ id, label }) => [id, label]));
const classicSeasonLabels = new Map(CLASSIC_SEASONS.map(({ id, label }) => [Number(id), label]));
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

function seasonLabel(mode, season) {
  if (mode !== 'classic') return formatOfficialSeason(season);
  return validSeason(season) ? classicSeasonLabels.get(season) ?? `Season ${season}` : 'No season';
}

function classicGroupsWith(ids) {
  const groups = new Map(CLASSIC_FORM_GROUPS.map(group => [group.id, group]));
  for (const id of [...new Set(ids.filter(Boolean))].sort()) {
    if (groups.has(id)) continue;
    const group = classicFormGroup(id);
    if (group) groups.set(group.id, group);
  }
  return [...groups.values()];
}

function classicGroupLabel(id) {
  return classicFormGroup(id ?? 'all').label;
}

function rankingGroupId(snapshot) {
  return snapshot.mode === 'classic' ? snapshot.classicGroup ?? 'all' : snapshot.rarity;
}

function profileCard({ name, avatar }, { chooser, actions } = {}) {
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
  card.append(image);
  if (chooser) {
    card.classList.add('has-chooser');
    const label = element('label', 'tier-official-profile-label', 'Active profile');
    label.htmlFor = chooser.id;
    const picker = element('div', 'tier-archive-field tier-official-profile-picker');
    picker.append(chooser);
    card.append(label, picker);
  } else {
    card.append(element('strong', 'tier-official-profile-name', name));
  }
  if (actions) card.append(actions);
  return card;
}

function activeRankingProfile() {
  const { activeId, profiles } = readRankingProfiles();
  return profiles.find(profile => profile.id === activeId);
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

export function createTierOfficial({ root, getState, onLoad, onSave, onStatus, onProfileChange, onArchiveChange }) {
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

  const archiveSeasons = new Map();

  window.addEventListener('storage', event => {
    if (!dialog.open || (event.key !== null && event.key !== RANKING_PROFILES_KEY && event.key !== RANKING_PROFILE_KEY &&
      !event.key.startsWith(OFFICIAL_RANKINGS_PREFIX))) return;
    if (dialog.dataset.view === 'archive') openArchive();
    if (dialog.dataset.view === 'compare') openComparison();
  });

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

  function snapshotRow(snapshot, profileId, { revision = false, nextRankingId } = {}) {
    const row = element('div', 'tier-official-entry');
    row.dataset.rankingId = snapshot.id;
    const description = element('div', 'tier-official-entry-copy');
    const classic = snapshot.mode === 'classic';
    const label = classic ? snapshot.title : groupLabels.get(snapshot.rarity);
    const season = seasonLabel(snapshot.mode, snapshot.officialSeason);
    const time = element('time', '', dateText(snapshot.date));
    time.dateTime = snapshot.date;
    const count = Object.values(snapshot.rankings).flat().length;
    if (classic || snapshot.title !== `${season} · ${label}`) {
      description.append(element('strong', 'tier-official-entry-title', snapshot.title));
    }
    description.append(time, element('span', '', `${snapshot.creator} · ${count} ranked`));
    if (classic && snapshot.availability) {
      description.append(element('span', '', `Available through ${dateText(snapshot.availability.cutoff)}`));
    } else if (!classic && snapshot.catalogSeason !== snapshot.officialSeason) {
      description.append(element('span', '', catalogLabel(snapshot.catalogSeason, snapshot.rarity)));
    }
    const load = button('Load');
    const formGroup = classic ? ` · ${classicGroupLabel(snapshot.classicGroup)}` : '';
    const kind = revision ? 'revision' : 'ranking';
    const context = `${season}, ${dateText(snapshot.date)}${formGroup}`;
    load.setAttribute('aria-label', `Load ${label} ${kind} for ${context}`);
    load.addEventListener('click', () => {
      try {
        if (readRankingProfiles().activeId !== profileId) {
          openArchive();
          return;
        }
      } catch {
        openArchive();
        return;
      }
      dialog.close();
      onLoad(snapshot);
    });
    const edit = button('Edit');
    edit.setAttribute('aria-label', `Edit details for ${snapshot.title} ${kind} · ${context}`);
    edit.addEventListener('click', () => openRankingEdit(snapshot, profileId, revision));
    const remove = button('Delete', 'tier-archive-button tier-official-danger');
    remove.setAttribute('aria-label', `Delete ${snapshot.title} ${kind} · ${context}`);
    remove.addEventListener('click', () => openRankingDelete(snapshot, profileId, revision, nextRankingId));
    const actions = element('div', 'tier-official-entry-actions');
    actions.append(load, edit, remove);
    row.append(description, actions);
    return row;
  }

  function returnToRankingArchive(snapshot, revision, focusRankingId = snapshot.id) {
    openArchive({ focusRankingId, expandedGroup: revision ? rankingGroupId(snapshot) : undefined });
  }

  function openRankingEdit(snapshot, profileId, revision) {
    show('edit-ranking', 'Edit ranking details');
    const form = element('form', 'tier-archive-save-form');
    const title = element('input');
    title.required = true;
    title.maxLength = 100;
    title.value = snapshot.title;
    const date = element('input');
    date.type = 'date';
    date.required = true;
    date.value = snapshot.date;
    const error = errorMessage();
    const actions = element('div', 'tier-archive-actions');
    const cancel = button('Cancel');
    cancel.addEventListener('click', () => returnToRankingArchive(snapshot, revision));
    const save = button('Save changes', 'tier-archive-button tier-archive-primary');
    save.type = 'submit';
    actions.append(cancel, save);
    form.append(field('Ranking title', title), field('Ranking date', date), error, actions);
    content.append(form);
    form.addEventListener('submit', event => {
      event.preventDefault();
      let updated;
      try {
        updated = updateOfficialRanking({ id: snapshot.id, profileId, title: title.value, date: date.value });
      } catch (failure) {
        showError(error, failure.message || 'Could not update this ranking in this browser.');
        return;
      }
      onArchiveChange?.();
      returnToRankingArchive(updated, revision);
      onStatus?.(`Updated ${updated.title}.`);
    });
    title.focus();
  }

  function openRankingDelete(snapshot, profileId, revision, nextRankingId) {
    show('delete-ranking', 'Delete official ranking');
    const confirm = element('div', 'tier-official-confirm');
    const kind = revision ? 'revision' : 'ranking';
    confirm.append(element('p', 'tier-official-help',
      `Permanently delete the ${kind} “${snapshot.title}” dated ${dateText(snapshot.date)}?`));
    if (!revision && nextRankingId) {
      confirm.append(element('p', 'tier-official-help', 'The most recent earlier revision will become active.'));
    }
    const error = errorMessage();
    const actions = element('div', 'tier-archive-actions');
    const cancel = button('Cancel');
    cancel.addEventListener('click', () => returnToRankingArchive(snapshot, revision));
    const remove = button('Delete ranking', 'tier-archive-button tier-official-danger-confirm');
    remove.addEventListener('click', () => {
      let deleted;
      try {
        deleted = deleteOfficialRanking({ id: snapshot.id, profileId });
      } catch (failure) {
        showError(error, failure.message || 'Could not delete this ranking in this browser.');
        return;
      }
      onArchiveChange?.();
      returnToRankingArchive(deleted, revision, nextRankingId);
      onStatus?.(`Deleted ${deleted.title}.`);
    });
    actions.append(cancel, remove);
    content.append(confirm, error, actions);
    cancel.focus();
  }

  function openComparison() {
    show('compare', 'Compare official ranks');
    const back = button('Back to Official Rankings');
    back.addEventListener('click', openArchive);
    content.append(back);
    try {
      const state = getState();
      const { items, comparisonItems = items, rarity, classicGroup } = state;
      const mode = state.mode === 'classic' ? 'classic' : 'chaos';
      const profile = activeRankingProfile();
      const snapshots = readOfficialRankings(undefined, profile.id).filter(snapshot => snapshot.mode === mode);
      const comparison = element('div', 'tier-official-comparison');
      content.append(profileCard(profile), comparison);
      renderOfficialComparison(comparison, {
        mode, snapshots, items: comparisonItems, classicGroup,
        rarity: groupLabels.has(rarity) ? rarity : snapshots[0]?.rarity ?? CHAOS_RARITIES[0].id,
      });
    } catch {
      content.append(element('p', 'tier-archive-error', 'Could not open official rankings in this browser.'));
    }
  }

  function openArchive({ focusProfile = false, focusRankingId, expandedGroup } = {}) {
    const state = getState();
    const classic = state.mode === 'classic';
    const mode = classic ? 'classic' : 'chaos';
    show('archive', classic ? 'Classic Official Rankings' : 'Official Rankings');
    let profile, profiles, active, revisions;
    try {
      const account = readRankingProfiles();
      profiles = account.profiles;
      profile = profiles.find(entry => entry.id === account.activeId);
      active = readOfficialRankings(undefined, profile.id).filter(snapshot => snapshot.mode === mode);
      revisions = readOfficialRevisions(undefined, profile.id).filter(snapshot => snapshot.mode === mode);
    } catch {
      content.append(element('p', 'tier-archive-error', 'Could not read official rankings from this browser.'));
      return;
    }
    const current = validSeason(state.season) ? state.season : null;
    const defaultSeason = classic ? active[0]?.officialSeason ?? null : DEFAULT_OFFICIAL_SEASON;
    const archiveKey = `${profile.id}:${mode}`;
    const archiveSeason = archiveSeasons.has(archiveKey) ? archiveSeasons.get(archiveKey) : current ?? defaultSeason;
    const seasons = new Set([
      ...(classic ? [null] : CHAOS_CATALOG_SEASONS), archiveSeason, ...active.map(snapshot => snapshot.officialSeason),
    ]);
    if (current !== null) seasons.add(current);
    const chooser = element('select');
    chooser.id = 'tier-official-active-profile';
    for (const entry of profiles) {
      const option = element('option', '', entry.name);
      option.value = entry.id;
      chooser.append(option);
    }
    chooser.value = profile.id;
    const profileActions = element('div', 'tier-official-profile-actions');
    const profileError = errorMessage();
    chooser.addEventListener('change', () => {
      try {
        selectRankingProfile(chooser.value);
      } catch (failure) {
        chooser.value = profile.id;
        showError(profileError, failure.message || 'Could not switch ranking profiles in this browser.');
        return;
      }
      onProfileChange?.();
      openArchive({ focusProfile: true });
    });
    const add = button('Add profile');
    add.addEventListener('click', () => openProfile(true));
    const edit = button('Edit profile');
    edit.addEventListener('click', () => openProfile(false));
    profileActions.append(add, edit);
    const season = element('select');
    for (const id of [...seasons].sort((first, second) => second - first)) {
      const option = element('option', '', seasonLabel(mode, id));
      option.value = id === null ? '' : String(id);
      season.append(option);
    }
    season.value = archiveSeason === null ? '' : String(archiveSeason);
    const tools = element('div', 'tier-official-tools');
    const compare = button('Compare ranks');
    compare.addEventListener('click', openComparison);
    tools.append(field(classic ? 'Classic season' : 'C.H.A.O.S. season', season), compare);
    if (state.canSave !== false) {
      const saveLabel = classic ? 'Save official Classic ranking' : state.rarity === cardsGroup ? 'Save official Cards ranking' : 'Save current ranking';
      const save = button(saveLabel, 'tier-archive-button tier-archive-primary');
      save.addEventListener('click', openSave);
      tools.append(save);
    }
    const slots = element('div', 'tier-official-slots');
    const help = element('p', 'tier-official-help', classic
      ? 'Load restores the saved ranking, tier layout, and card availability. Undo brings back your draft.'
      : 'Load opens a saved ranking and its tier layout in the catalog season. Undo restores that season’s draft.');
    content.append(profileCard(profile, { chooser, actions: profileActions }), profileError, tools, help, slots,
      element('p', 'tier-archive-note', 'Official rankings and profiles are saved in this browser.'));

    function renderSlots() {
      const selected = season.value === '' ? null : Number(season.value);
      archiveSeasons.set(archiveKey, selected);
      slots.replaceChildren();
      const saved = active.filter(snapshot => snapshot.officialSeason === selected);
      slots.hidden = saved.length === 0;
      help.hidden = slots.hidden;
      const groups = classic ? classicGroupsWith(saved.map(snapshot => snapshot.classicGroup)) : officialGroupsForSeason(selected);
      for (const { id, label, color } of groups) {
        const inGroup = snapshot => rankingGroupId(snapshot) === id;
        const snapshot = saved.find(inGroup);
        if (!snapshot) continue;
        const older = revisions.filter(record => record.officialSeason === selected && inGroup(record) && record.id !== snapshot.id);
        const slot = element('section', 'tier-official-slot');
        if (classic) slot.dataset.classicGroup = id;
        slot.style.setProperty('--official-rarity', color);
        slot.append(element('h3', 'tier-official-rarity', id === 'legendary' ? 'Legendary combinations' : label),
          snapshotRow(snapshot, profile.id, { nextRankingId: older[0]?.id }));
        if (older.length) {
          const details = element('details', 'tier-official-revisions');
          details.open = id === expandedGroup;
          details.append(element('summary', '', `Earlier revisions (${older.length})`),
            ...older.map(record => snapshotRow(record, profile.id, { revision: true, nextRankingId: snapshot.id })));
          slot.append(details);
        }
        slots.append(slot);
      }
    }

    season.addEventListener('change', renderSlots);
    renderSlots();
    if (focusProfile) chooser.focus();
    if (focusRankingId) slots.querySelector(`[data-ranking-id="${CSS.escape(focusRankingId)}"] button`)?.focus();
  }

  function openSave() {
    const state = getState();
    const classic = state.mode === 'classic';
    const mode = classic ? 'classic' : 'chaos';
    const cardsBoard = !classic && state.rarity === cardsGroup;
    const saveTitle = classic ? 'Save official Classic ranking' : cardsBoard ? 'Save official Cards ranking' : 'Save official ranking';
    show('save', saveTitle);
    let profile;
    try {
      profile = activeRankingProfile();
    } catch {
      content.append(element('p', 'tier-archive-error', 'Could not read your ranking profile from this browser.'));
      return;
    }
    const itemById = new Map(state.items.map(item => [item.id, item]));
    const ranked = Object.values(state.rankings).flat().filter(id => itemById.has(id));
    const catalogSeason = validSeason(state.catalogSeason) ? state.catalogSeason : DEFAULT_OFFICIAL_SEASON;
    const currentMix = classic ? classicFormGroup(state.formMix)?.categories : null;
    const classicGroups = classic ? classicGroupsWith([state.classicGroup, state.formMix]).filter(group =>
      !currentMix || group.categories?.every(category => currentMix.includes(category))) : [];
    const counts = new Map();
    if (classic) {
      for (const { id } of classicGroups) {
        const count = ranked.filter(card => classicFormGroupIncludes(id, itemById.get(card))).length;
        counts.set(id, count);
      }
    } else {
      for (const card of ranked) {
        const category = itemById.get(card).category;
        if (groupLabels.has(category) && (category === cardsGroup) === cardsBoard) {
          counts.set(category, (counts.get(category) ?? 0) + 1);
        }
      }
    }
    const switchProfile = button('Switch profile');
    switchProfile.addEventListener('click', () => openArchive({ focusProfile: true }));
    content.append(profileCard(profile, { actions: switchProfile }));
    if (!(classic ? ranked.length : counts.size)) {
      const instruction = classic ? 'Rank at least one form before saving an official Classic ranking.' : cardsBoard
        ? 'Rank at least one card on the Cards board to save an official Cards ranking.'
        : 'Rank at least one modifier before saving an official ranking.';
      content.append(element('p', 'tier-archive-empty', instruction));
      return;
    }

    const form = element('form', 'tier-archive-save-form');
    const season = element('input');
    season.type = 'number';
    season.min = '1';
    season.step = '1';
    season.inputMode = 'numeric';
    season.required = !classic;
    season.value = validSeason(state.season) ? String(state.season) : classic ? '' : String(DEFAULT_OFFICIAL_SEASON);
    const group = element('select');
    const groupFieldLabel = classic || cardsBoard ? 'Ranking group' : 'Modifier rarity';
    group.required = true;
    group.setAttribute('aria-label', groupFieldLabel);
    const title = classic ? element('input') : null;
    if (title) {
      title.required = true;
      title.maxLength = 100;
      const mix = classicFormGroup(state.formMix);
      title.value = state.title || (mix ? `${mix.label} ranking` : 'Classic ranking');
    }
    const date = element('input');
    date.type = 'date';
    date.required = true;
    date.value = today();
    const fields = element('div', 'tier-archive-date-fields');
    fields.append(field(classic ? 'Classic season number (optional)' : 'C.H.A.O.S. season number', season), field('Ranking date', date));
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
    if (title) form.append(field('Ranking title', title));
    form.append(field(groupFieldLabel, group));
    form.append(fields, error, confirm, actions);
    const catalog = classic ? (state.availability ? `Available through ${dateText(state.availability.cutoff)}` : 'All dates')
      : catalogLabel(catalogSeason, state.rarity);
    content.append(form, element('p', 'tier-archive-note', `${catalog} · Saved in this browser`));

    function syncGroups(selected) {
      const possible = classic ? classicGroups
        : cardsBoard ? [OFFICIAL_CARDS_GROUP] : officialRaritiesForSeason(Math.min(season.valueAsNumber, catalogSeason));
      group.replaceChildren(...possible.map(({ id, label }) => {
        const count = counts.get(id) ?? 0;
        const option = element('option', '', `${label} · ${count} ranked`);
        option.value = id;
        option.disabled = !count;
        return option;
      }));
      const available = possible.filter(({ id }) => counts.get(id)).map(({ id }) => id);
      group.value = available.includes(selected) ? selected : available[0] ?? '';
      submit.disabled = !group.value;
      showError(error, !group.value && counts.has('legendary') ? 'Legendary combinations can be ranked from Season 4 onward.' : '');
    }

    syncGroups(classic ? state.formMix ?? state.classicGroup : state.rarity);

    let pending;
    function resetConfirmation() {
      pending = undefined;
      confirm.hidden = true;
      submit.disabled = !group.value;
    }

    function save(values, confirmedId) {
      showError(error, '');
      let snapshot;
      try {
        if (readRankingProfiles().activeId !== profile.id) {
          throw new Error('The active profile changed. Open the save form again.');
        }
        const existing = readOfficialRankings(undefined, profile.id).find(record =>
          record.mode === mode && record.officialSeason === values.season &&
          (classic ? (record.classicGroup ?? 'all') === values.classicGroup : record.rarity === values.rarity));
        if (existing && existing.id !== confirmedId) {
          pending = { values, id: existing.id };
          const label = classic ? classicGroupLabel(values.classicGroup) : groupLabels.get(values.rarity);
          warning.textContent = `Replace the ${label} ranking dated ${dateText(existing.date)}? It will be kept as an earlier revision.`;
          confirm.hidden = false;
          submit.disabled = true;
          keep.focus();
          return;
        }
        snapshot = saveOfficialRanking({
          ...values, mode, ...(classic ? { availability: state.availability } : { catalogSeason }),
          profileId: profile.id, items: state.items, rankings: state.rankings, tiers: state.tiers,
        });
      } catch (failure) {
        showError(error, failure.message || 'Could not save the official ranking in this browser.');
        resetConfirmation();
        return;
      }
      archiveSeasons.set(`${profile.id}:${mode}`, snapshot.officialSeason);
      dialog.close();
      onSave?.(snapshot);
      onStatus?.(classic ? `Saved ${snapshot.title} to ${classicGroupLabel(snapshot.classicGroup)} in Classic Official Rankings.`
        : `Saved ${groupLabels.get(snapshot.rarity)} official ranking for ${formatOfficialSeason(snapshot.officialSeason)}.`);
    }

    if (!classic) season.addEventListener('input', () => syncGroups(group.value));
    form.addEventListener('input', resetConfirmation);
    form.addEventListener('change', resetConfirmation);
    form.addEventListener('submit', event => {
      event.preventDefault();
      if (pending) return;
      const seasonNumber = classic && season.value === '' ? null : season.valueAsNumber;
      if (seasonNumber !== null && !validSeason(seasonNumber)) {
        showError(error, 'Enter a positive whole season number.');
        season.focus();
        return;
      }
      save({ season: seasonNumber, date: date.value,
        ...(classic ? { title: title.value, classicGroup: group.value } : { rarity: group.value }),
      });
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

  function openProfile(creating) {
    show('profile', creating ? 'Add ranking profile' : 'Edit ranking profile');
    let profile;
    try {
      profile = creating ? { name: '', avatar: '' } : activeRankingProfile();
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
    const submit = button(creating ? 'Create profile' : 'Save profile', 'tier-archive-button tier-archive-primary');
    submit.type = 'submit';
    actions.append(cancel, submit);
    form.append(preview, field('Display name', name), field('Profile picture', picture), status, error, actions);
    content.append(form, element('p', 'tier-archive-note', 'Your display name and picture are saved in this browser.'));

    let avatar = profile.avatar;
    let upload = 0;
    function refreshPreview() {
      preview.replaceChildren(profileCard({ name: name.value.trim() || profile.name || 'New profile', avatar }, {
        actions: avatar ? remove : null,
      }));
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
        if (creating) createRankingProfile({ name: nextName, avatar });
        else saveRankingProfile({ id: profile.id, name: nextName, avatar });
      } catch (failure) {
        showError(error, failure.message || 'Could not save your ranking profile in this browser.');
        return;
      }
      onProfileChange?.();
      openArchive({ focusProfile: true });
      onStatus?.(creating ? 'Ranking profile created.' : 'Ranking profile saved.');
    });
    refreshPreview();
    name.focus();
  }

  return { openArchive, openSave };
}
