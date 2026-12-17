import { CUSTOMIZATION_OPTIONS, PREMADE_OBJ_AVATARS, MAX_AVATAR_OBJ_BYTES } from './character.js';
import { MAX_ROBLOX_UPLOAD_BYTES } from './robloxImporter.js';
import { PET_OPTIONS } from './pet.js';
import {
  FURNITURE_CATALOG,
  FURNITURE_CATEGORIES,
  HOUSE_THEMES,
  AESTHETICS,
  getAesthetic,
  getStarterFurnitureForAesthetic,
} from './room.js';
import { PLACES } from './places.js';
import { ClothesMaker } from './clothesMaker.js';
import { filterChatText } from './moderation.js';

const SAVED_STYLES_KEY = 'cutecore_saved_avatar_styles_v1';
const CHAT_MOD_KEY = 'cutecore_chat_moderation_v1';
const escapeHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

export const GROCERY_ITEMS = [
  { id: 'milk', label: 'Strawberry Milk', emoji: '🥛', cost: 1 },
  { id: 'croissant', label: 'Butter Croissant', emoji: '🥐', cost: 1 },
  { id: 'berries', label: 'Fresh Strawberries', emoji: '🍓', cost: 1 },
  { id: 'boba', label: 'Brown Sugar Boba', emoji: '🧋', cost: 1 },
  { id: 'ramen', label: 'Hot Ramen Bowl', emoji: '🍜', cost: 2 },
  { id: 'sushi', label: 'Salmon Sushi Box', emoji: '🍣', cost: 2 },
  { id: 'cake', label: 'Cream Shortcake', emoji: '🍰', cost: 2 },
  { id: 'apple', label: 'Honeycrisp Apple', emoji: '🍎', cost: 1 },
];

export function setupUI({
  character,
  pet,
  musicPlayer,
  onCameraPresetChange,
  onAvatarChanged,
  onPetChanged,
  onSendChat,
  onChatFilterChanged,
  onJoinServer,
  onCreateServer,
  onVisitMyHouse,
  onJoinHouseCode,
  onUpdateHouseSettings,
  onAddFurniture,
  onRotateSelectedFurniture,
  onDeleteSelectedFurniture,
  onDeselectFurniture,
  onToggleDecorateMode,
  onToggleVoice,
  onJoinObby,
  onObbyRespawn,
  onObbyExit,
  onBuyGrocery,
  onHoldGrocery,
  onOpenPlaceStudio,
  onUploadRobloxPlace,
  onAuthLogin,
  onAuthRegister,
  onAuthLogout,
  onAccountSaveNow,
  onRefreshAccountModal,
}) {
  const panels = [
    document.getElementById('customizer-panel'),
    document.getElementById('houses-panel'),
    document.getElementById('bag-panel'),
    document.getElementById('play-panel'),
    document.getElementById('decorate-panel'),
  ];

  function openPanel(panelId) {
    panels.forEach((p) => {
      if (!p) return;
      if (p.id === panelId) p.classList.toggle('collapsed');
      else p.classList.add('collapsed');
    });
    const dec = document.getElementById('decorate-panel');
    const decorateOpen = dec && !dec.classList.contains('collapsed');
    if (onToggleDecorateMode) onToggleDecorateMode(decorateOpen);
  }

  document.getElementById('place-pill-btn').addEventListener('click', () => openPanel('houses-panel'));
  document.getElementById('toggle-houses-btn').addEventListener('click', () => openPanel('houses-panel'));
  document.getElementById('toggle-customizer-btn').addEventListener('click', () => openPanel('customizer-panel'));
  document.getElementById('toggle-bag-btn').addEventListener('click', () => openPanel('bag-panel'));
  document.getElementById('toggle-play-btn').addEventListener('click', () => openPanel('play-panel'));
  document.getElementById('toggle-decorate-btn').addEventListener('click', () => openPanel('decorate-panel'));

  document.querySelectorAll('.panel-close').forEach((btn) => {
    btn.addEventListener('click', () => {
      const target = document.getElementById(btn.dataset.panel);
      if (target) target.classList.add('collapsed');
      if (btn.dataset.panel === 'decorate-panel' && onToggleDecorateMode) {
        onToggleDecorateMode(false);
      }
    });
  });

  // Avatar Studio Tabs
  const studioTabs = document.querySelectorAll('#customizer-panel .studio-tab');
  const studioPanes = document.querySelectorAll('#customizer-panel .studio-pane');
  studioTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      studioTabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === target));
      studioPanes.forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== target));
    });
  });

  // Places & Apartments Tabs
  const placesTabs = document.querySelectorAll('#houses-panel [data-ptab]');
  const placesPanes = document.querySelectorAll('#houses-panel .places-pane');
  function switchPlacesTab(target) {
    placesTabs.forEach((t) => t.classList.toggle('active', t.dataset.ptab === target));
    placesPanes.forEach((p) => p.classList.toggle('hidden', p.dataset.ppane !== target));
  }
  placesTabs.forEach((tab) => {
    tab.addEventListener('click', () => switchPlacesTab(tab.dataset.ptab));
  });

  // Toast Notification
  const toastEl = document.getElementById('toast-banner');
  let toastTimer = null;
  function showToast(msg, ms = 3200) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    if (toastTimer) clearTimeout(toastTimer);
    toastTimer = window.setTimeout(() => toastEl.classList.add('hidden'), ms);
  }

  function renderSwatches(containerId, items, activeValue, onSelect) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn' + (item.color === activeValue ? ' active' : '');
      btn.style.backgroundColor = item.color;
      btn.title = item.label;
      btn.addEventListener('click', () => onSelect(item.color));
      container.appendChild(btn);
    });
  }

  function renderChips(containerId, items, isActiveFn, onSelect) {
    const container = document.getElementById(containerId);
    if (!container) return;
    container.innerHTML = '';
    items.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn' + (isActiveFn(item.id) ? ' active' : '');
      btn.textContent = item.label;
      btn.addEventListener('click', () => onSelect(item.id));
      container.appendChild(btn);
    });
  }

  // ROBLOX AVATAR EDITOR CONTROLS
  const nameInput = document.getElementById('player-name-input');
  const shirtUploadInput = document.getElementById('shirt-upload-input');
  const clearShirtUploadBtn = document.getElementById('clear-shirt-upload-btn');
  const randomizeBtn = document.getElementById('randomize-avatar-btn');
  const heightSlider = document.getElementById('height-slider');
  const widthSlider = document.getElementById('width-slider');
  const headSizeSlider = document.getElementById('headsize-slider');

  const colorHead = document.getElementById('color-head');
  const colorLArm = document.getElementById('color-larm');
  const colorRArm = document.getElementById('color-rarm');
  const colorLLeg = document.getElementById('color-lleg');
  const colorRLeg = document.getElementById('color-rleg');

  nameInput.value = character.displayName;
  nameInput.addEventListener('input', () => {
    character.setDisplayName(nameInput.value);
    if (onAvatarChanged) onAvatarChanged();
  });

  const bindSlider = (el, key) => {
    el.addEventListener('input', () => {
      character.applyCustomization({ [key]: Number(el.value) });
      if (onAvatarChanged) onAvatarChanged();
    });
  };
  bindSlider(heightSlider, 'heightScale');
  bindSlider(widthSlider, 'widthScale');
  bindSlider(headSizeSlider, 'headScale');

  const bindPartColor = (el, key) => {
    el.addEventListener('input', () => {
      character.applyCustomization({ [key]: el.value });
      if (onAvatarChanged) onAvatarChanged();
    });
  };
  bindPartColor(colorHead, 'headColor');
  bindPartColor(colorLArm, 'leftArmColor');
  bindPartColor(colorRArm, 'rightArmColor');
  bindPartColor(colorLLeg, 'leftLegColor');
  bindPartColor(colorRLeg, 'rightLegColor');

  document.getElementById('reset-part-colors-btn').addEventListener('click', () => {
    character.applyCustomization({
      headColor: null,
      leftArmColor: null,
      rightArmColor: null,
      leftLegColor: null,
      rightLegColor: null,
    });
    renderAvatarControls();
    if (onAvatarChanged) onAvatarChanged();
  });

  shirtUploadInput.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const c = document.createElement('canvas');
        c.width = 148;
        c.height = 148;
        c.getContext('2d').drawImage(img, 0, 0, 148, 148);
        character.setCustomShirtImage(c.toDataURL('image/png'));
        clearShirtUploadBtn.classList.remove('hidden');
        window.setTimeout(() => onAvatarChanged && onAvatarChanged(), 60);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    shirtUploadInput.value = '';
  });

  clearShirtUploadBtn.addEventListener('click', () => {
    character.setCustomShirtImage(null);
    clearShirtUploadBtn.classList.add('hidden');
    if (onAvatarChanged) onAvatarChanged();
  });

  function renderObjMenu() {
    const listEl = document.getElementById('obj-premade-list');
    const flipBtn = document.getElementById('flip-obj-facing-btn');
    const clearTexBtn = document.getElementById('clear-obj-tex-btn');
    const statusEl = document.getElementById('obj-upload-status');
    if (!listEl) return;

    listEl.innerHTML = '';
    const activeId = character.state.objModelId || 'avatar_cute';

    const items = [
      ...PREMADE_OBJ_AVATARS,
      { id: 'procedural', name: 'Classic Blocky R6', emoji: '🧱', desc: 'Switch to editable R6 parts & clothes' },
    ];

    items.forEach((av) => {
      const card = document.createElement('div');
      card.className = 'server-card';
      card.innerHTML = `
        <div>
          <div class="server-card-name">${av.emoji} ${av.name}</div>
          <div class="server-card-meta">${av.desc}</div>
        </div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      const isSelected = activeId === av.id;
      btn.className = 'chip-btn' + (isSelected ? ' active' : '');
      btn.textContent = isSelected ? 'Wearing' : 'Wear';
      btn.addEventListener('click', () => {
        character.applyCustomization({ objModelId: av.id, objFlipFacing: null });
        renderObjMenu();
        showToast(`Equipped ${av.emoji} ${av.name}!`);
        if (onAvatarChanged) window.setTimeout(() => onAvatarChanged(), 50);
      });
      card.appendChild(btn);
      listEl.appendChild(card);
    });

    if (flipBtn) {
      const premade = PREMADE_OBJ_AVATARS.find((p) => p.id === activeId);
      const effectiveFlip =
        typeof character.state.objFlipFacing === 'boolean'
          ? character.state.objFlipFacing
          : premade
          ? premade.flipFacing
          : false;
      flipBtn.classList.toggle('active', effectiveFlip);
    }
    if (clearTexBtn) {
      clearTexBtn.classList.toggle('hidden', !character.state.customObjTexUrl);
    }
    if (statusEl && activeId === 'custom_obj' && character.state.customObjText) {
      const kb = Math.round(character.state.customObjText.length / 1024);
      statusEl.textContent = kb >= 1024
        ? `Custom .OBJ active (${(character.state.customObjText.length / (1024 * 1024)).toFixed(2)} MB)`
        : `Custom .OBJ active (${kb} KB)`;
    }
  }

  const objFileInput = document.getElementById('custom-obj-file');
  const objTexFileInput = document.getElementById('custom-obj-tex-file');
  document.getElementById('upload-obj-btn')?.addEventListener('click', () => objFileInput?.click());
  document.getElementById('upload-obj-tex-btn')?.addEventListener('click', () => objTexFileInput?.click());

  objFileInput?.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > MAX_AVATAR_OBJ_BYTES) {
      showToast('Uploaded .OBJ must be 10 MB or smaller!', 3800);
      objFileInput.value = '';
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      const objText = String(reader.result || '');
      if (objText.length > MAX_AVATAR_OBJ_BYTES) {
        showToast('Uploaded .OBJ exceeds the 10 MB limit!', 3800);
        return;
      }
      if (!/^v\s+[-+\d.]/m.test(objText)) {
        showToast('Invalid .OBJ file — no 3D vertices found!', 3800);
        return;
      }
      character.applyCustomization({
        objModelId: 'custom_obj',
        customObjText: objText,
        objFlipFacing: null,
      });
      renderObjMenu();
      showToast(`Loaded custom avatar: ${file.name}!`);
      if (onAvatarChanged) {
        window.setTimeout(() => onAvatarChanged(), 60);
      }
    };
    reader.readAsText(file);
    objFileInput.value = '';
  });

  objTexFileInput?.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const maxDim = 512;
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        const texUrl = c.toDataURL('image/png');
        const patch = { customObjTexUrl: texUrl };
        if (character.state.objModelId === 'procedural' && character.state.customObjText) {
          patch.objModelId = 'custom_obj';
        }
        character.applyCustomization(patch);
        renderObjMenu();
        showToast(`Applied texture: ${file.name}!`);
        if (onAvatarChanged) window.setTimeout(() => onAvatarChanged(), 60);
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    objTexFileInput.value = '';
  });

  document.getElementById('flip-obj-facing-btn')?.addEventListener('click', () => {
    const premade = PREMADE_OBJ_AVATARS.find((p) => p.id === character.state.objModelId);
    const cur =
      typeof character.state.objFlipFacing === 'boolean'
        ? character.state.objFlipFacing
        : premade
        ? premade.flipFacing
        : false;
    character.applyCustomization({ objFlipFacing: !cur });
    renderObjMenu();
    if (onAvatarChanged) onAvatarChanged();
  });

  document.getElementById('clear-obj-tex-btn')?.addEventListener('click', () => {
    character.applyCustomization({ customObjTexUrl: null });
    renderObjMenu();
    if (onAvatarChanged) onAvatarChanged();
  });

  document.querySelectorAll('#emote-anim-chips .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      const emote = btn.dataset.emote || 'pose';
      character.triggerEmote(emote);
    });
  });

  renderObjMenu();

  function renderAvatarControls() {
    const st = character.state;
    const accSet = new Set(st.accessories || []);
    const updateAvatar = (patch) => {
      character.applyCustomization({ objModelId: 'procedural', ...patch });
      renderObjMenu();
      renderAvatarControls();
      if (onAvatarChanged) onAvatarChanged();
    };

    heightSlider.value = st.heightScale ?? 1.0;
    widthSlider.value = st.widthScale ?? 1.0;
    headSizeSlider.value = st.headScale ?? 1.0;
    colorHead.value = st.headColor || st.skinTone;
    colorLArm.value = st.leftArmColor || st.skinTone;
    colorRArm.value = st.rightArmColor || st.skinTone;
    colorLLeg.value = st.leftLegColor || st.skinTone;
    colorRLeg.value = st.rightLegColor || st.skinTone;

    renderChips('headshape-chips', CUSTOMIZATION_OPTIONS.headShapes, (id) => st.headShape === id, (id) => updateAvatar({ headShape: id }));
    renderChips('torsoshape-chips', CUSTOMIZATION_OPTIONS.torsoShapes, (id) => st.torsoShape === id, (id) => updateAvatar({ torsoShape: id }));
    renderChips('armshape-chips', CUSTOMIZATION_OPTIONS.armShapes, (id) => st.armShape === id, (id) => updateAvatar({ armShape: id }));
    renderChips('legshape-chips', CUSTOMIZATION_OPTIONS.legShapes, (id) => st.legShape === id, (id) => updateAvatar({ legShape: id }));
    renderSwatches('skin-swatches', CUSTOMIZATION_OPTIONS.skinTones, st.skinTone, (c) => updateAvatar({ skinTone: c }));
    renderChips('expression-chips', CUSTOMIZATION_OPTIONS.expressions, (id) => st.expression === id, (id) => updateAvatar({ expression: id }));
    renderChips('hairstyle-chips', CUSTOMIZATION_OPTIONS.hairStyles, (id) => st.hairStyle === id, (id) => updateAvatar({ hairStyle: id }));
    renderSwatches('haircolor-swatches', CUSTOMIZATION_OPTIONS.hairColors, st.hairColor, (c) => updateAvatar({ hairColor: c }));
    renderChips('topstyle-chips', CUSTOMIZATION_OPTIONS.topStyles, (id) => st.topStyle === id, (id) => updateAvatar({ topStyle: id }));
    renderSwatches('topcolor-swatches', CUSTOMIZATION_OPTIONS.topColors, st.topColor, (c) => updateAvatar({ topColor: c }));
    renderChips('sleeve-chips', CUSTOMIZATION_OPTIONS.sleeveStyles, (id) => st.sleeveStyle === id, (id) => updateAvatar({ sleeveStyle: id }));
    renderChips('decal-chips', CUSTOMIZATION_OPTIONS.decals, (id) => st.decal === id, (id) => updateAvatar({ decal: id }));
    renderChips('bottomstyle-chips', CUSTOMIZATION_OPTIONS.bottomStyles, (id) => st.bottomStyle === id, (id) => updateAvatar({ bottomStyle: id }));
    renderSwatches('bottomcolor-swatches', CUSTOMIZATION_OPTIONS.bottomColors, st.bottomColor, (c) => updateAvatar({ bottomColor: c }));
    renderChips('accessory-chips', CUSTOMIZATION_OPTIONS.accessories, (id) => accSet.has(id), (id) => updateAvatar({ toggleAccessory: id }));
  }
  renderAvatarControls();

  randomizeBtn.addEventListener('click', () => {
    character.state.objModelId = 'procedural';
    character.randomize();
    renderObjMenu();
    renderAvatarControls();
    if (onAvatarChanged) onAvatarChanged();
  });

  // CLOTHES DESIGNER
  const clothesMaker = new ClothesMaker({
    canvasEl: document.getElementById('clothes-maker-canvas'),
    onApply: (urls) => {
      character.state.objModelId = 'procedural';
      character.setCustomMadeOutfit(urls);
      renderObjMenu();
      showToast('Custom clothes applied!');
      window.setTimeout(() => onAvatarChanged && onAvatarChanged(), 80);
    },
  });

  const makerColors = [
    { label: 'Hot Pink', color: '#ff3e96' },
    { label: 'Black', color: '#222228' },
    { label: 'White', color: '#ffffff' },
    { label: 'Navy', color: '#2d5c88' },
    { label: 'Sand', color: '#e6c598' },
    { label: 'Sage', color: '#8ab892' },
  ];
  let activeMakerColor = '#ff3e96';
  const makerPicker = document.getElementById('maker-color-picker');

  function renderMakerSwatches() {
    renderSwatches('maker-swatches', makerColors, activeMakerColor, (c) => {
      activeMakerColor = c;
      makerPicker.value = c;
      clothesMaker.setColor(c);
      renderMakerSwatches();
    });
  }
  renderMakerSwatches();

  makerPicker.addEventListener('input', () => {
    activeMakerColor = makerPicker.value;
    clothesMaker.setColor(activeMakerColor);
    renderMakerSwatches();
  });

  document.querySelectorAll('#maker-layer-chips .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#maker-layer-chips .chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      clothesMaker.setLayer(btn.dataset.layer);
    });
  });

  document.querySelectorAll('#maker-tool-chips .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      document.querySelectorAll('#maker-tool-chips .chip-btn').forEach((b) => b.classList.remove('active'));
      btn.classList.add('active');
      clothesMaker.setTool(btn.dataset.tool);
    });
  });

  document.getElementById('maker-size-slider').addEventListener('input', (e) => clothesMaker.setBrushSize(e.target.value));
  document.getElementById('maker-undo-btn').addEventListener('click', () => clothesMaker.undo());
  document.getElementById('maker-clear-btn').addEventListener('click', () => clothesMaker.clearCurrentLayer());
  document.getElementById('maker-apply-btn').addEventListener('click', () => clothesMaker.applyToAvatar());
  document.getElementById('maker-reset-presets-btn').addEventListener('click', () => {
    character.clearCustomMadeOutfit();
    showToast('Switched back to preset clothes');
    if (onAvatarChanged) onAvatarChanged();
  });

  // SAVED OUTFITS
  const savedStylesList = document.getElementById('saved-styles-list');
  const saveStyleForm = document.getElementById('save-style-form');
  const styleNameInput = document.getElementById('style-name-input');

  function loadSavedStyles() {
    try { return JSON.parse(localStorage.getItem(SAVED_STYLES_KEY) || '[]'); } catch { return []; }
  }
  function saveStylesList(list) {
    try { localStorage.setItem(SAVED_STYLES_KEY, JSON.stringify(list)); } catch {}
  }

  function renderSavedStyles() {
    const list = loadSavedStyles();
    savedStylesList.innerHTML = '';
    if (list.length === 0) {
      savedStylesList.innerHTML = '<div class="tiny-note">No saved outfits yet!</div>';
      return;
    }
    list.forEach((entry, idx) => {
      const card = document.createElement('div');
      card.className = 'server-card';
      const info = document.createElement('div');
      info.innerHTML = `<div class="server-card-name">${escapeHtml(entry.name)}</div><div class="server-card-meta">${escapeHtml(entry.state.torsoShape || 'slim')}</div>`;
      const actions = document.createElement('div');
      actions.className = 'chip-row';
      const wearBtn = document.createElement('button');
      wearBtn.type = 'button';
      wearBtn.className = 'chip-btn active';
      wearBtn.textContent = 'Wear';
      wearBtn.addEventListener('click', () => {
        character.applySerializableState(entry.state);
        renderAvatarControls();
        if (onAvatarChanged) onAvatarChanged();
        showToast(`Equipped "${entry.name}"!`);
      });
      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'chip-btn danger';
      delBtn.textContent = '×';
      delBtn.addEventListener('click', () => {
        saveStylesList(loadSavedStyles().filter((_, i) => i !== idx));
        renderSavedStyles();
      });
      actions.append(wearBtn, delBtn);
      card.append(info, actions);
      savedStylesList.appendChild(card);
    });
  }
  renderSavedStyles();

  saveStyleForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const styleName = styleNameInput.value.trim() || `Outfit #${loadSavedStyles().length + 1}`;
    const list = loadSavedStyles();
    list.unshift({ name: styleName, state: character.getSerializableState() });
    saveStylesList(list.slice(0, 12));
    styleNameInput.value = '';
    styleNameInput.blur();
    renderSavedStyles();
    showToast(`Saved "${styleName}"!`);
  });

  // PETS CONTROLS (Inside Avatar Editor Pets Tab)
  const petNameInput = document.getElementById('pet-name-input');
  petNameInput.value = pet.state.name;
  petNameInput.addEventListener('input', () => {
    pet.setState({ name: petNameInput.value.trim() || 'Mochi' });
    if (onPetChanged) onPetChanged();
  });

  function renderPetControls() {
    renderChips('pet-species-chips', PET_OPTIONS.species, (id) => pet.state.species === id, (id) => {
      pet.setState({ species: id });
      renderPetControls();
      if (onPetChanged) onPetChanged();
    });
    renderSwatches('pet-color-swatches', PET_OPTIONS.colors, pet.state.color, (c) => {
      pet.setState({ color: c });
      renderPetControls();
      if (onPetChanged) onPetChanged();
    });
  }
  renderPetControls();

  // 22 PLACES BROWSER & APARTMENTS
  const roomTitleEl = document.getElementById('room-title');
  const serversListEl = document.getElementById('public-servers-list');
  const placeSearchInput = document.getElementById('place-search-input');
  const createServerForm = document.getElementById('create-server-form');
  const newServerNameEl = document.getElementById('new-server-name');
  const newServerMoodEl = document.getElementById('new-server-mood');
  const shareUrlEl = document.getElementById('share-url-text');
  const copyShareUrlBtn = document.getElementById('copy-share-url-btn');

  shareUrlEl.textContent = window.location.origin;
  copyShareUrlBtn.addEventListener('click', () => {
    navigator.clipboard?.writeText(window.location.origin).catch(() => {});
    showToast(`Copied URL: ${window.location.origin}`);
  });

  let cachedServers = [];
  let activeRoomId = 'lobby';
  let activePlaceCategory = 'All';
  let placeSearchQuery = '';
  const PLACE_CATS = ['All', 'Obbies', 'Games & Fun', 'Nature & Fishing', 'City & Shopping', 'World Travel', 'Sci-Fi & Retro', 'Modern & Chill'];

  function renderServersList() {
    renderChips(
      'place-category-chips',
      PLACE_CATS.map((c) => ({ id: c, label: c })),
      (id) => activePlaceCategory === id,
      (id) => {
        activePlaceCategory = id;
        renderServersList();
      }
    );

    const q = placeSearchQuery.trim().toLowerCase();
    const listToShow = cachedServers.length > 0 ? cachedServers : PLACES.map((p) => ({ id: p.id, name: p.name, players: 0, maxPlayers: 30 }));
    serversListEl.innerHTML = '';

    listToShow.forEach((srv) => {
      const metaObj = PLACES.find((p) => p.id === srv.id);
      const cat = metaObj ? metaObj.category : 'Custom';
      const desc = metaObj ? metaObj.desc : 'Custom public server';
      if (activePlaceCategory !== 'All' && cat !== activePlaceCategory) return;
      if (q && !srv.name.toLowerCase().includes(q) && !desc.toLowerCase().includes(q)) return;

      const card = document.createElement('div');
      card.className = 'server-card' + (srv.id === activeRoomId ? ' active' : '');

      const left = document.createElement('div');
      const badges = [
        metaObj && metaObj.hasFishing ? '🎣 Fish' : '',
        metaObj && metaObj.hasGrocery ? '🛒 Grocery' : '',
        metaObj && metaObj.isApartmentHub ? '🏢 Apartments' : '',
      ].filter(Boolean).join(' • ');

      left.innerHTML = `
        <div class="server-card-name">${srv.name}</div>
        <div class="server-card-meta">${srv.players || 0}/${srv.maxPlayers || 30} Online${badges ? ' • ' + badges : ''}</div>
      `;

      const joinBtn = document.createElement('button');
      joinBtn.type = 'button';
      joinBtn.className = 'chip-btn' + (srv.id === activeRoomId ? ' active' : '');
      joinBtn.textContent = srv.id === activeRoomId ? 'Here' : 'Go';
      joinBtn.disabled = srv.id === activeRoomId;
      joinBtn.addEventListener('click', () => {
        panels.forEach((p) => p && p.classList.add('collapsed'));
        if (onJoinServer) onJoinServer(srv.id);
      });

      card.append(left, joinBtn);
      serversListEl.appendChild(card);
    });
  }

  placeSearchInput.addEventListener('input', () => {
    placeSearchQuery = placeSearchInput.value;
    renderServersList();
  });

  function setServersList(servers, currentRoomId) {
    cachedServers = servers || [];
    if (currentRoomId) activeRoomId = currentRoomId;
    renderServersList();
  }
  renderServersList();

  createServerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const sName = newServerNameEl.value.trim();
    const aestheticId = newServerMoodEl.value;
    const aes = getAesthetic(aestheticId);
    newServerNameEl.value = '';
    newServerNameEl.blur();
    panels.forEach((p) => p && p.classList.add('collapsed'));
    if (onCreateServer) onCreateServer(sName, aestheticId, aes.lighting);
  });

  // APARTMENTS / HOUSES CONTROLS
  const myHouseCodeEl = document.getElementById('my-house-code');
  const copyCodeBtn = document.getElementById('copy-code-btn');
  const privacyBtn = document.getElementById('house-privacy-btn');
  const visitMyHouseBtn = document.getElementById('visit-my-house-btn');
  const joinHouseForm = document.getElementById('join-house-form');
  const joinCodeInput = document.getElementById('join-code-input');
  const houseThemeSection = document.getElementById('house-theme-section');
  const toggleDecorateBtn = document.getElementById('toggle-decorate-btn');

  let myHouseState = null;

  function renderHouseControls() {
    if (!myHouseState) return;
    myHouseCodeEl.textContent = myHouseState.code;
    const priv = Boolean(myHouseState.isPrivate);
    privacyBtn.textContent = priv ? 'Privacy: Private (Only You)' : 'Privacy: Open (Join by Code)';
    privacyBtn.classList.toggle('active', !priv);

    const th = myHouseState.theme || {};
    const activeLayout = th.layout || 'two_story';
    renderChips(
      'house-layout-chips',
      HOUSE_THEMES.layouts || [],
      (id) => activeLayout === id,
      (id) => {
        onUpdateHouseSettings({ theme: { layout: id } });
        showToast(`Apartment floor plan: ${id === 'two_story' ? '2-Story Multi-Room' : id === 'multiroom' ? 'Multi-Room (1F)' : 'Open Studio'}!`);
      }
    );
    const activeAes = th.aesthetic || 'cutecore';
    renderChips(
      'house-aesthetic-chips',
      AESTHETICS.map((a) => ({ id: a.id, label: a.name })),
      (id) => activeAes === id,
      (id) => {
        const aes = getAesthetic(id);
        onUpdateHouseSettings({
          theme: {
            aesthetic: aes.id,
            wallColor: aes.wallColor,
            floorStyle: aes.floorStyle,
            trimColor: aes.trimColor,
            lighting: aes.lighting,
          },
          furniture: getStarterFurnitureForAesthetic(aes.id),
        });
        showToast(`Apartment styled as ${aes.name}!`);
      }
    );

    renderSwatches('house-wall-swatches', HOUSE_THEMES.wallColors, th.wallColor, (c) => onUpdateHouseSettings({ theme: { wallColor: c } }));
    renderChips('house-floor-chips', HOUSE_THEMES.floorStyles, (id) => th.floorStyle === id, (id) => onUpdateHouseSettings({ theme: { floorStyle: id } }));
    renderSwatches('house-trim-swatches', HOUSE_THEMES.trimColors, th.trimColor, (c) => onUpdateHouseSettings({ theme: { trimColor: c } }));
    renderChips('house-lighting-chips', HOUSE_THEMES.lightingMoods, (id) => th.lighting === id, (id) => onUpdateHouseSettings({ theme: { lighting: id } }));
  }

  copyCodeBtn.addEventListener('click', () => {
    if (!myHouseState) return;
    navigator.clipboard?.writeText(myHouseState.code).catch(() => {});
    showToast(`Copied Apartment Code: ${myHouseState.code}`);
  });
  privacyBtn.addEventListener('click', () => {
    if (!myHouseState) return;
    onUpdateHouseSettings({ isPrivate: !myHouseState.isPrivate });
  });
  visitMyHouseBtn.addEventListener('click', () => {
    panels.forEach((p) => p && p.classList.add('collapsed'));
    onVisitMyHouse();
  });
  joinHouseForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const code = joinCodeInput.value.trim().toUpperCase();
    if (!code) return;
    onJoinHouseCode(code);
    joinCodeInput.value = '';
    joinCodeInput.blur();
  });

  // DECORATE CATALOG
  const selectedControls = document.getElementById('selected-furniture-controls');
  const furnitureSearchInput = document.getElementById('furniture-search-input');
  const catalogCountEl = document.getElementById('catalog-count');
  let activeFurnCategory = 'All';
  let furnSearchQuery = '';

  function renderFurnitureCatalog() {
    renderChips('furniture-category-chips', FURNITURE_CATEGORIES.map((c) => ({ id: c, label: c })), (id) => activeFurnCategory === id, (id) => {
      activeFurnCategory = id;
      renderFurnitureCatalog();
    });
    const q = furnSearchQuery.trim().toLowerCase();
    const filtered = FURNITURE_CATALOG.filter((item) => {
      if (activeFurnCategory !== 'All' && item.category !== activeFurnCategory) return false;
      if (q && !item.label.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) return false;
      return true;
    });
    catalogCountEl.textContent = String(filtered.length);
    renderChips('furniture-catalog-chips', filtered, () => false, (typeId) => onAddFurniture && onAddFurniture(typeId));
  }
  renderFurnitureCatalog();
  furnitureSearchInput.addEventListener('input', () => {
    furnSearchQuery = furnitureSearchInput.value;
    renderFurnitureCatalog();
  });

  document.getElementById('rotate-furniture-btn').addEventListener('click', () => onRotateSelectedFurniture && onRotateSelectedFurniture());
  document.getElementById('delete-furniture-btn').addEventListener('click', () => onDeleteSelectedFurniture && onDeleteSelectedFurniture());
  document.getElementById('deselect-furniture-btn').addEventListener('click', () => onDeselectFurniture && onDeselectFurniture());

  function setSelectedFurnitureVisible(visible) {
    selectedControls.classList.toggle('hidden', !visible);
  }

  // BACKPACK (FISH + GROCERIES)
  const fishBagList = document.getElementById('fish-bag-list');
  const groceryBagList = document.getElementById('grocery-bag-list');
  const fishTotalEl = document.getElementById('fish-total');
  const groceryTotalEl = document.getElementById('grocery-total');

  function renderBag({ fishBag, groceryBag }) {
    fishTotalEl.textContent = String(fishBag.length);
    fishBagList.innerHTML = fishBag.length === 0 ? '<div class="tiny-note">Walk to a river or pond dock and press E to fish!</div>' : '';
    fishBag.slice(0, 20).forEach((f) => {
      const row = document.createElement('div');
      row.className = 'server-card';
      row.innerHTML = `<div class="server-card-name">${f.emoji} ${f.name}</div><div class="server-card-meta">+${f.stars} ★</div>`;
      fishBagList.appendChild(row);
    });

    groceryTotalEl.textContent = String(groceryBag.length);
    groceryBagList.innerHTML = groceryBag.length === 0 ? '<div class="tiny-note">Visit Sunset City &amp; Grocery to buy food!</div>' : '';
    groceryBag.slice(0, 20).forEach((g, idx) => {
      const row = document.createElement('div');
      row.className = 'server-card';
      row.innerHTML = `<div class="server-card-name">${g.emoji} ${g.label}</div>`;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'chip-btn active';
      btn.textContent = 'Hold / Snack';
      btn.addEventListener('click', () => onHoldGrocery && onHoldGrocery(g, idx));
      row.appendChild(btn);
      groceryBagList.appendChild(row);
    });
  }

  // GROCERY STORE MODAL
  const groceryModal = document.getElementById('grocery-modal');
  const groceryGrid = document.getElementById('grocery-store-grid');
  document.getElementById('close-grocery-btn').addEventListener('click', () => groceryModal.classList.add('hidden'));
  groceryModal.addEventListener('click', (e) => {
    if (e.target === groceryModal) groceryModal.classList.add('hidden');
  });

  function openGroceryModal(currentStars) {
    groceryGrid.innerHTML = '';
    GROCERY_ITEMS.forEach((item) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'mg-card';
      const priceText = currentStars >= item.cost ? `${item.cost} ★` : 'Free Sample!';
      btn.innerHTML = `<div class="mg-emoji">${item.emoji}</div><div class="mg-title">${item.label}</div><div class="mg-desc">${priceText}</div>`;
      btn.addEventListener('click', () => {
        if (onBuyGrocery) onBuyGrocery(item);
        openGroceryModal(Number(document.getElementById('stars-count').textContent) || 0);
      });
      groceryGrid.appendChild(btn);
    });
    groceryModal.classList.remove('hidden');
  }

  // OBBY HUD & PLAY PANEL
  const obbyHudEl = document.getElementById('obby-hud');
  const obbyStageText = document.getElementById('obby-stage-text');
  const obbyTimerText = document.getElementById('obby-timer-text');
  document.getElementById('join-obby-btn').addEventListener('click', () => {
    panels.forEach((p) => p && p.classList.add('collapsed'));
    if (onJoinObby) onJoinObby();
  });
  document.getElementById('obby-respawn-btn').addEventListener('click', () => onObbyRespawn && onObbyRespawn());
  document.getElementById('obby-exit-btn').addEventListener('click', () => onObbyExit && onObbyExit());

  function setObbyHudVisible(visible) {
    obbyHudEl.classList.toggle('hidden', !visible);
  }
  function updateObbyHud(stage, total, sec) {
    obbyStageText.textContent = `Checkpoint ${stage} / ${total}`;
    const mins = String(Math.floor(sec / 60)).padStart(2, '0');
    const rem = (sec % 60).toFixed(1).padStart(4, '0');
    obbyTimerText.textContent = `${mins}:${rem}`;
  }

  function setRoomUI({ roomId, serverInfo, house, isOwner }) {
    activeRoomId = roomId;
    renderServersList();
    if (house) {
      roomTitleEl.textContent = `${house.ownerName}'s Apartment (${house.code})`;
      toggleDecorateBtn.classList.toggle('hidden', !isOwner);
      houseThemeSection.classList.toggle('hidden', !isOwner);
      if (!isOwner) {
        document.getElementById('decorate-panel').classList.add('collapsed');
        if (onToggleDecorateMode) onToggleDecorateMode(false);
      }
    } else {
      roomTitleEl.textContent = (serverInfo && serverInfo.name) || 'Sakura River & Pond';
      toggleDecorateBtn.classList.add('hidden');
      houseThemeSection.classList.add('hidden');
      document.getElementById('decorate-panel').classList.add('collapsed');
      if (onToggleDecorateMode) onToggleDecorateMode(false);
    }
  }

  function setMyHouse(house) {
    myHouseState = house;
    renderHouseControls();
  }

  // VOICE CHAT BUTTON
  const voiceBtn = document.getElementById('voice-toggle-btn');
  const voiceLabel = document.getElementById('voice-label');
  voiceBtn.addEventListener('click', async () => onToggleVoice && (await onToggleVoice()));
  function setVoiceUI({ enabled, speaking }) {
    voiceBtn.classList.toggle('live', enabled);
    voiceBtn.classList.toggle('speaking', enabled && speaking);
    voiceLabel.textContent = enabled ? 'Live' : 'Mic';
  }

  // CAMERA PRESETS
  const camButtons = document.querySelectorAll('.cam-btn');
  function setActiveCamPreset(mode) {
    camButtons.forEach((b) => b.classList.toggle('active', b.dataset.cam === mode));
  }
  camButtons.forEach((btn) => {
    btn.addEventListener('click', () => {
      setActiveCamPreset(btn.dataset.cam);
      onCameraPresetChange(btn.dataset.cam);
    });
  });

  // MUSIC JUKEBOX & BOTTOM-RIGHT ROUNDED PASTEL PINK MUTE/UNMUTE BUTTON
  const musicBtn = document.getElementById('music-toggle-btn');
  const musicIcon = document.getElementById('music-icon');
  const musicLabel = document.getElementById('music-label');
  const musicNextBtn = document.getElementById('music-next-btn');
  const musicTrackName = document.getElementById('music-track-name');

  musicTrackName.textContent = musicPlayer.getCurrentTrack().name;
  musicNextBtn.addEventListener('click', () => {
    audioUnlocked = true;
    if (!musicPlayer.isStarted && !musicPlayer.isMuted) musicPlayer.start();
    const tr = musicPlayer.nextTrack();
    musicTrackName.textContent = tr.name;
    showToast(`Now Playing: ${tr.name}`);
  });

  function updateMusicBtnUI(muted) {
    musicBtn.classList.toggle('muted', muted);
    musicBtn.setAttribute('aria-pressed', String(!muted));
    musicIcon.innerHTML = muted ? '&#128263;' : '&#127925;';
    musicLabel.textContent = muted ? 'Music: Muted' : 'Music: On';
  }

  let audioUnlocked = false;
  function unlockAudio() {
    if (audioUnlocked) return;
    audioUnlocked = true;
    if (!musicPlayer.isMuted) musicPlayer.start();
  }
  window.addEventListener('pointerdown', unlockAudio, { once: true });
  window.addEventListener('keydown', unlockAudio, { once: true });

  musicBtn.addEventListener('click', () => {
    audioUnlocked = true;
    updateMusicBtnUI(musicPlayer.toggleMute());
  });

  // COMPACT CHAT & LOCAL MODERATION
  const netDot = document.getElementById('net-dot');
  const onlineCountText = document.getElementById('online-count-text');
  const chatWidget = document.getElementById('chat-widget');
  const chatCollapseBtn = document.getElementById('chat-collapse-btn');
  const chatLog = document.getElementById('chat-log');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatModBtn = document.getElementById('chat-mod-toggle-btn');

  chatWidget.addEventListener('pointerdown', (e) => e.stopPropagation());
  chatWidget.addEventListener('mousedown', (e) => e.stopPropagation());

  chatCollapseBtn.addEventListener('click', () => {
    chatWidget.classList.toggle('collapsed');
  });

  let moderationEnabled = localStorage.getItem(CHAT_MOD_KEY) === 'true';
  const rawChatHistory = [];

  function renderChatLog() {
    chatLog.innerHTML = '';
    rawChatHistory.forEach((entry) => {
      const row = document.createElement('div');
      row.className = 'chat-msg' + (entry.isSystem ? ' system' : '');
      const display = entry.isSystem ? entry.text : filterChatText(entry.text, moderationEnabled);
      if (entry.isSystem) {
        row.textContent = display;
      } else {
        const strong = document.createElement('strong');
        strong.textContent = `${entry.sender}: `;
        row.appendChild(strong);
        row.appendChild(document.createTextNode(display));
      }
      chatLog.appendChild(row);
    });
    chatLog.scrollTop = chatLog.scrollHeight;
  }

  function updateModButtonUI() {
    chatModBtn.classList.toggle('active', moderationEnabled);
    chatModBtn.innerHTML = moderationEnabled ? '&#128737; Filter: On' : '&#128737; Filter: Off';
  }
  updateModButtonUI();

  chatModBtn.addEventListener('click', () => {
    moderationEnabled = !moderationEnabled;
    try { localStorage.setItem(CHAT_MOD_KEY, String(moderationEnabled)); } catch {}
    updateModButtonUI();
    renderChatLog();
    if (onChatFilterChanged) onChatFilterChanged(moderationEnabled);
    showToast(moderationEnabled ? 'Local Chat Filter ON' : 'Local Chat Filter OFF (raw chat)');
  });

  function setNetworkStatus({ connected, playerCount }) {
    netDot.classList.toggle('offline', !connected);
    onlineCountText.textContent = !connected ? 'Reconnecting...' : `${playerCount} Online`;
  }

  function addChatMessage(sender, text, isSystem = false) {
    rawChatHistory.push({ sender, text, isSystem });
    if (rawChatHistory.length > 25) rawChatHistory.shift();
    renderChatLog();
  }

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    e.stopPropagation();
    const text = chatInput.value.trim();
    chatInput.value = '';
    if (text && onSendChat) onSendChat(text);
    chatInput.blur();
  });

  chatInput.addEventListener('keydown', (e) => {
    e.stopPropagation();
    if (e.key === 'Escape') {
      chatInput.blur();
    }
  });

  window.addEventListener('keydown', (e) => {
    if (document.body.classList.contains('in-studio')) return;
    const active = document.activeElement;
    const isTyping = active && ['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName);
    if (isTyping) return;
    if (e.key === '/' || (e.key === 'Enter' && (!active || active === document.body || active.tagName === 'CANVAS'))) {
      e.preventDefault();
      chatWidget.classList.remove('collapsed');
      chatInput.focus();
    }
  });

  addChatMessage('Chat', 'Press / or tap here to chat with everyone!', true);
  if (window.innerWidth <= 840) {
    chatWidget.classList.add('collapsed');
  }

  // POLAROID MODAL
  const polaroidModal = document.getElementById('polaroid-modal');
  const polaroidImg = document.getElementById('polaroid-img');
  const downloadBtn = document.getElementById('download-polaroid-btn');
  const closePolaroidBtn = document.getElementById('close-polaroid-btn');
  const flashOverlay = document.getElementById('flash-overlay');
  closePolaroidBtn.addEventListener('click', () => polaroidModal.classList.add('hidden'));
  polaroidModal.addEventListener('click', (e) => { if (e.target === polaroidModal) polaroidModal.classList.add('hidden'); });

  function showPolaroid(dataUrl) {
    flashOverlay.classList.add('flash');
    window.setTimeout(() => flashOverlay.classList.remove('flash'), 80);
    polaroidImg.src = dataUrl;
    downloadBtn.href = dataUrl;
    polaroidModal.classList.remove('hidden');
  }

  // INTERACTION PROMPT
  const promptEl = document.getElementById('interaction-prompt');
  const promptKeyEl = document.getElementById('interaction-key');
  const promptTextEl = document.getElementById('interaction-text');
  let _lastPromptSig = '';
  function setInteractionPrompt(visible, key = 'E', text = '') {
    const sig = visible ? `1|${key}|${text}` : '0';
    if (sig === _lastPromptSig) return;
    _lastPromptSig = sig;
    if (!visible) { promptEl.classList.add('hidden'); return; }
    promptKeyEl.textContent = key;
    promptTextEl.textContent = text;
    promptEl.classList.remove('hidden');
  }

  const starsCountEl = document.getElementById('stars-count');
  function setStarsCount(n) { starsCountEl.textContent = String(n); }

  // ACCOUNT MODAL & PLACE STUDIO / ROBLOX UPLOAD TRIGGERS
  document.getElementById('open-place-studio-btn')?.addEventListener('click', () => {
    panels.forEach((p) => p && p.classList.add('collapsed'));
    if (onOpenPlaceStudio) onOpenPlaceStudio();
  });
  const rblxPlaceInput = document.getElementById('upload-rblx-place-file');
  document.getElementById('upload-rblx-place-btn')?.addEventListener('click', () => rblxPlaceInput?.click());
  rblxPlaceInput?.addEventListener('change', async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    if (file.size > MAX_ROBLOX_UPLOAD_BYTES) {
      showToast('Roblox place file must be 1000 MB or smaller!', 3800);
      rblxPlaceInput.value = '';
      return;
    }
    panels.forEach((p) => p && p.classList.add('collapsed'));
    if (onUploadRobloxPlace) await onUploadRobloxPlace(file);
    rblxPlaceInput.value = '';
  });

  const accountModal = document.getElementById('account-modal');
  const accountBtnLabel = document.getElementById('account-btn-label');
  const accountSignedOutView = document.getElementById('account-signed-out-view');
  const accountSignedInView = document.getElementById('account-signed-in-view');
  const authUsernameInput = document.getElementById('auth-username-input');
  const authPasswordInput = document.getElementById('auth-password-input');
  const authErrorEl = document.getElementById('auth-error-msg');
  const accountUsernameDisplay = document.getElementById('account-username-display');

  function setAuthError(msg) {
    if (!authErrorEl) return;
    if (!msg) {
      authErrorEl.classList.add('hidden');
      authErrorEl.textContent = '';
    } else {
      authErrorEl.textContent = msg;
      authErrorEl.classList.remove('hidden');
    }
  }

  function setAccountState(acc) {
    if (acc && acc.username) {
      accountBtnLabel.textContent = acc.displayName || acc.username;
      accountUsernameDisplay.textContent = acc.displayName || acc.username;
      accountSignedOutView.classList.add('hidden');
      accountSignedInView.classList.remove('hidden');
    } else {
      accountBtnLabel.textContent = 'Sign In';
      accountSignedOutView.classList.remove('hidden');
      accountSignedInView.classList.add('hidden');
    }
    setAuthError('');
  }

  document.getElementById('account-btn')?.addEventListener('click', () => {
    setAuthError('');
    accountModal.classList.remove('hidden');
    if (onRefreshAccountModal) onRefreshAccountModal();
  });
  document.getElementById('close-account-btn')?.addEventListener('click', () => accountModal.classList.add('hidden'));
  accountModal?.addEventListener('click', (e) => {
    if (e.target === accountModal) accountModal.classList.add('hidden');
  });

  document.getElementById('auth-login-btn')?.addEventListener('click', async () => {
    setAuthError('');
    try {
      if (onAuthLogin) {
        await onAuthLogin(authUsernameInput.value, authPasswordInput.value);
        authPasswordInput.value = '';
        accountModal.classList.add('hidden');
      }
    } catch (err) {
      setAuthError(err.message || 'Sign in failed.');
    }
  });

  document.getElementById('auth-register-btn')?.addEventListener('click', async () => {
    setAuthError('');
    try {
      if (onAuthRegister) {
        await onAuthRegister(authUsernameInput.value, authPasswordInput.value);
        authPasswordInput.value = '';
        accountModal.classList.add('hidden');
      }
    } catch (err) {
      setAuthError(err.message || 'Account creation failed.');
    }
  });

  document.getElementById('account-logout-btn')?.addEventListener('click', () => {
    if (onAuthLogout) onAuthLogout();
  });

  document.getElementById('account-save-now-btn')?.addEventListener('click', async () => {
    if (onAccountSaveNow) await onAccountSaveNow();
  });

  document.getElementById('account-open-studio-btn')?.addEventListener('click', () => {
    accountModal.classList.add('hidden');
    if (onOpenPlaceStudio) onOpenPlaceStudio();
  });

  function refreshAvatarUI() {
    nameInput.value = character.displayName;
    petNameInput.value = pet.state.name || 'Mochi';
    renderObjMenu();
    renderAvatarControls();
    renderPetControls();
  }

  return {
    showToast,
    openApartmentsTab: () => {
      panels.forEach((p) => p && p.classList.add('collapsed'));
      document.getElementById('houses-panel').classList.remove('collapsed');
      switchPlacesTab('apartments');
    },
    closeAllPanels: () => panels.forEach((p) => p && p.classList.add('collapsed')),
    openAccountModal: () => { setAuthError(''); accountModal.classList.remove('hidden'); if (onRefreshAccountModal) onRefreshAccountModal(); },
    setAccountState,
    refreshAvatarUI,
    getSavedOutfits: () => loadSavedStyles(),
    setSavedOutfits: (list) => {
      saveStylesList(Array.isArray(list) ? list : []);
      renderSavedStyles();
    },
    openGroceryModal,
    renderBag,
    setActiveCamPreset,
    setInteractionPrompt,
    showPolaroid,
    setNetworkStatus,
    addChatMessage,
    setRoomUI,
    setMyHouse,
    setServersList,
    setSelectedFurnitureVisible,
    setVoiceUI,
    setObbyHudVisible,
    updateObbyHud,
    setStarsCount,
    isModerationEnabled: () => moderationEnabled,
  };
}
