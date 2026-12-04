import { CUSTOMIZATION_OPTIONS } from './character.js';
import { PET_OPTIONS } from './pet.js';
import { FURNITURE_CATALOG, FURNITURE_CATEGORIES, HOUSE_THEMES } from './room.js';
import { ClothesMaker } from './clothesMaker.js';
import { filterChatText } from './moderation.js';

const SAVED_STYLES_KEY = 'cutecore_saved_avatar_styles_v1';
const CHAT_MOD_KEY = 'cutecore_chat_moderation_v1';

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
}) {
  const panels = [
    document.getElementById('customizer-panel'),
    document.getElementById('houses-panel'),
    document.getElementById('pets-panel'),
    document.getElementById('decorate-panel'),
  ];

  function openPanel(panelId) {
    panels.forEach((p) => {
      if (p.id === panelId) p.classList.toggle('collapsed');
      else p.classList.add('collapsed');
    });
    const decorateOpen = !document.getElementById('decorate-panel').classList.contains('collapsed');
    if (onToggleDecorateMode) onToggleDecorateMode(decorateOpen);
  }

  document.getElementById('toggle-customizer-btn').addEventListener('click', () => openPanel('customizer-panel'));
  document.getElementById('toggle-houses-btn').addEventListener('click', () => openPanel('houses-panel'));
  document.getElementById('toggle-pets-btn').addEventListener('click', () => openPanel('pets-panel'));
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

  // Studio Tabs
  const studioTabs = document.querySelectorAll('.studio-tab');
  const studioPanes = document.querySelectorAll('.studio-pane');
  studioTabs.forEach((tab) => {
    tab.addEventListener('click', () => {
      const target = tab.dataset.tab;
      studioTabs.forEach((t) => t.classList.toggle('active', t.dataset.tab === target));
      studioPanes.forEach((p) => p.classList.toggle('hidden', p.dataset.pane !== target));
    });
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

  // Generic Swatch & Chip Renderers
  function renderSwatches(containerId, items, activeValue, onSelect) {
    const container = document.getElementById(containerId);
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

  // AVATAR STUDIO: BODY PARTS, FACE/HAIR, CLOTHES, CLOTHES MAKER, SAVED STYLES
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

  function renderAvatarControls() {
    const st = character.state;
    const accSet = new Set(st.accessories || []);
    const updateAvatar = (patch) => {
      character.applyCustomization(patch);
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
    character.randomize();
    renderAvatarControls();
    if (onAvatarChanged) onAvatarChanged();
  });

  // INTERACTIVE CLOTHES MAKER
  const clothesMaker = new ClothesMaker({
    canvasEl: document.getElementById('clothes-maker-canvas'),
    onApply: (urls) => {
      character.setCustomMadeOutfit(urls);
      showToast('Custom-made clothes equipped!');
      window.setTimeout(() => onAvatarChanged && onAvatarChanged(), 80);
    },
  });

  const makerColors = [
    { label: 'Hot Pink', color: '#ff3e96' },
    { label: 'Baby Pink', color: '#ffc2df' },
    { label: 'Lavender', color: '#cbb0ff' },
    { label: 'White', color: '#ffffff' },
    { label: 'Berry', color: '#8f2459' },
    { label: 'Mint', color: '#9cf0d5' },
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

  document.getElementById('maker-size-slider').addEventListener('input', (e) => {
    clothesMaker.setBrushSize(e.target.value);
  });
  document.getElementById('maker-undo-btn').addEventListener('click', () => clothesMaker.undo());
  document.getElementById('maker-clear-btn').addEventListener('click', () => clothesMaker.clearCurrentLayer());
  document.getElementById('maker-apply-btn').addEventListener('click', () => clothesMaker.applyToAvatar());
  document.getElementById('maker-reset-presets-btn').addEventListener('click', () => {
    character.clearCustomMadeOutfit();
    showToast('Switched back to preset clothes');
    if (onAvatarChanged) onAvatarChanged();
  });

  // SAVED AVATAR STYLES (localStorage)
  const savedStylesList = document.getElementById('saved-styles-list');
  const saveStyleForm = document.getElementById('save-style-form');
  const styleNameInput = document.getElementById('style-name-input');

  function loadSavedStyles() {
    try {
      return JSON.parse(localStorage.getItem(SAVED_STYLES_KEY) || '[]');
    } catch {
      return [];
    }
  }

  function saveStylesList(list) {
    try {
      localStorage.setItem(SAVED_STYLES_KEY, JSON.stringify(list));
    } catch {}
  }

  function renderSavedStyles() {
    const list = loadSavedStyles();
    savedStylesList.innerHTML = '';
    if (list.length === 0) {
      const empty = document.createElement('div');
      empty.className = 'tiny-note';
      empty.textContent = 'No saved avatar styles yet. Customize your body & clothes, then save your style above!';
      savedStylesList.appendChild(empty);
      return;
    }
    list.forEach((entry, idx) => {
      const card = document.createElement('div');
      card.className = 'server-card';

      const info = document.createElement('div');
      const title = document.createElement('div');
      title.className = 'server-card-name';
      title.textContent = entry.name;
      const meta = document.createElement('div');
      meta.className = 'server-card-meta';
      meta.textContent = `${entry.state.torsoShape || 'slim'} • ${entry.state.hairStyle || 'twintails'}`;
      info.append(title, meta);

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
        const next = loadSavedStyles().filter((_, i) => i !== idx);
        saveStylesList(next);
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
    const styleName = styleNameInput.value.trim() || `Style #${loadSavedStyles().length + 1}`;
    const list = loadSavedStyles();
    list.unshift({ name: styleName, state: character.getSerializableState() });
    saveStylesList(list.slice(0, 12));
    styleNameInput.value = '';
    styleNameInput.blur();
    renderSavedStyles();
    showToast(`Saved avatar style "${styleName}"!`);
  });

  // PETS CONTROLS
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

  // PUBLIC SERVERS & HOUSES CONTROLS
  const roomTitleEl = document.getElementById('room-title');
  const serversListEl = document.getElementById('public-servers-list');
  const createServerForm = document.getElementById('create-server-form');
  const newServerNameEl = document.getElementById('new-server-name');
  const newServerMoodEl = document.getElementById('new-server-mood');
  const shareUrlEl = document.getElementById('share-url-text');
  const copyShareUrlBtn = document.getElementById('copy-share-url-btn');

  shareUrlEl.textContent = window.location.origin;
  copyShareUrlBtn.addEventListener('click', () => {
    navigator.clipboard?.writeText(window.location.origin).catch(() => {});
    showToast(`Copied Website URL: ${window.location.origin}`);
  });

  let cachedServers = [];
  let activeRoomId = 'lobby';

  function renderServersList() {
    serversListEl.innerHTML = '';
    cachedServers.forEach((srv) => {
      const card = document.createElement('div');
      card.className = 'server-card' + (srv.id === activeRoomId ? ' active' : '');

      const left = document.createElement('div');
      const name = document.createElement('div');
      name.className = 'server-card-name';
      name.textContent = srv.name;
      const meta = document.createElement('div');
      meta.className = 'server-card-meta';
      meta.textContent = `${srv.players} / ${srv.maxPlayers} Players • ${srv.mood.replace('_', ' ')}`;
      left.append(name, meta);

      const joinBtn = document.createElement('button');
      joinBtn.type = 'button';
      joinBtn.className = 'chip-btn' + (srv.id === activeRoomId ? ' active' : '');
      joinBtn.textContent = srv.id === activeRoomId ? 'Here' : 'Join';
      joinBtn.disabled = srv.id === activeRoomId;
      joinBtn.addEventListener('click', () => {
        panels.forEach((p) => p.classList.add('collapsed'));
        if (onJoinServer) onJoinServer(srv.id);
      });

      card.append(left, joinBtn);
      serversListEl.appendChild(card);
    });
  }

  function setServersList(servers, currentRoomId) {
    cachedServers = servers || [];
    if (currentRoomId) activeRoomId = currentRoomId;
    renderServersList();
  }

  createServerForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const sName = newServerNameEl.value.trim();
    const mood = newServerMoodEl.value;
    newServerNameEl.value = '';
    newServerNameEl.blur();
    panels.forEach((p) => p.classList.add('collapsed'));
    if (onCreateServer) onCreateServer(sName, mood);
  });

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
    renderSwatches('house-wall-swatches', HOUSE_THEMES.wallColors, th.wallColor, (c) => {
      onUpdateHouseSettings({ theme: { wallColor: c } });
    });
    renderChips('house-floor-chips', HOUSE_THEMES.floorStyles, (id) => th.floorStyle === id, (id) => {
      onUpdateHouseSettings({ theme: { floorStyle: id } });
    });
    renderSwatches('house-trim-swatches', HOUSE_THEMES.trimColors, th.trimColor, (c) => {
      onUpdateHouseSettings({ theme: { trimColor: c } });
    });
    renderChips('house-lighting-chips', HOUSE_THEMES.lightingMoods, (id) => th.lighting === id, (id) => {
      onUpdateHouseSettings({ theme: { lighting: id } });
    });
  }

  copyCodeBtn.addEventListener('click', () => {
    if (!myHouseState) return;
    navigator.clipboard?.writeText(myHouseState.code).catch(() => {});
    showToast(`Copied House Code: ${myHouseState.code}`);
  });

  privacyBtn.addEventListener('click', () => {
    if (!myHouseState) return;
    onUpdateHouseSettings({ isPrivate: !myHouseState.isPrivate });
  });

  visitMyHouseBtn.addEventListener('click', () => {
    panels.forEach((p) => p.classList.add('collapsed'));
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

  // DECORATE CONTROLS (480+ FURNITURE CATALOG WITH CATEGORY & SEARCH)
  const selectedControls = document.getElementById('selected-furniture-controls');
  const furnitureSearchInput = document.getElementById('furniture-search-input');
  const catalogCountEl = document.getElementById('catalog-count');
  let activeFurnCategory = 'All';
  let furnSearchQuery = '';

  function renderFurnitureCatalog() {
    renderChips(
      'furniture-category-chips',
      FURNITURE_CATEGORIES.map((c) => ({ id: c, label: c })),
      (id) => activeFurnCategory === id,
      (id) => {
        activeFurnCategory = id;
        renderFurnitureCatalog();
      }
    );

    const q = furnSearchQuery.trim().toLowerCase();
    const filtered = FURNITURE_CATALOG.filter((item) => {
      if (activeFurnCategory !== 'All' && item.category !== activeFurnCategory) return false;
      if (q && !item.label.toLowerCase().includes(q) && !item.category.toLowerCase().includes(q)) {
        return false;
      }
      return true;
    });

    catalogCountEl.textContent = String(filtered.length);
    renderChips('furniture-catalog-chips', filtered, () => false, (typeId) => {
      if (onAddFurniture) onAddFurniture(typeId);
    });
  }
  renderFurnitureCatalog();

  furnitureSearchInput.addEventListener('input', () => {
    furnSearchQuery = furnitureSearchInput.value;
    renderFurnitureCatalog();
  });

  // OBBY HUD & BUTTONS
  const obbyHudEl = document.getElementById('obby-hud');
  const obbyStageText = document.getElementById('obby-stage-text');
  const obbyTimerText = document.getElementById('obby-timer-text');
  document.getElementById('join-obby-btn').addEventListener('click', () => {
    panels.forEach((p) => p.classList.add('collapsed'));
    if (onJoinObby) onJoinObby();
  });
  document.getElementById('obby-respawn-btn').addEventListener('click', () => {
    if (onObbyRespawn) onObbyRespawn();
  });
  document.getElementById('obby-exit-btn').addEventListener('click', () => {
    if (onObbyExit) onObbyExit();
  });

  function setObbyHudVisible(visible) {
    obbyHudEl.classList.toggle('hidden', !visible);
  }
  function updateObbyHud(stage, total, sec) {
    obbyStageText.textContent = `Checkpoint ${stage} / ${total}`;
    const mins = String(Math.floor(sec / 60)).padStart(2, '0');
    const rem = (sec % 60).toFixed(1).padStart(4, '0');
    obbyTimerText.textContent = `${mins}:${rem}`;
  }

  document.getElementById('rotate-furniture-btn').addEventListener('click', () => {
    if (onRotateSelectedFurniture) onRotateSelectedFurniture();
  });
  document.getElementById('delete-furniture-btn').addEventListener('click', () => {
    if (onDeleteSelectedFurniture) onDeleteSelectedFurniture();
  });
  document.getElementById('deselect-furniture-btn').addEventListener('click', () => {
    if (onDeselectFurniture) onDeselectFurniture();
  });

  function setSelectedFurnitureVisible(visible) {
    selectedControls.classList.toggle('hidden', !visible);
  }

  function setRoomUI({ roomId, serverInfo, house, isOwner }) {
    activeRoomId = roomId;
    renderServersList();
    if (house) {
      roomTitleEl.textContent = `${house.ownerName}'s House (${house.code})`;
      toggleDecorateBtn.classList.toggle('hidden', !isOwner);
      houseThemeSection.classList.toggle('hidden', !isOwner);
      if (!isOwner) {
        document.getElementById('decorate-panel').classList.add('collapsed');
        if (onToggleDecorateMode) onToggleDecorateMode(false);
      }
    } else {
      roomTitleEl.textContent = (serverInfo && serverInfo.name) || 'Sakura Main Lobby #1';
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
  voiceBtn.addEventListener('click', async () => {
    if (onToggleVoice) await onToggleVoice();
  });

  function setVoiceUI({ enabled, speaking }) {
    voiceBtn.classList.toggle('live', enabled);
    voiceBtn.classList.toggle('speaking', enabled && speaking);
    voiceLabel.textContent = enabled ? 'Voice: Live' : 'Voice: Off';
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

  // MUSIC JUKEBOX & MUTE BUTTON (Bottom-right Rounded Pastel Pink with White Text)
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

  // MULTIPLAYER STATUS & CHAT WITH LOCAL MODERATION TOGGLE
  const netDot = document.getElementById('net-dot');
  const onlineCountText = document.getElementById('online-count-text');
  const chatLog = document.getElementById('chat-log');
  const chatForm = document.getElementById('chat-form');
  const chatInput = document.getElementById('chat-input');
  const chatModBtn = document.getElementById('chat-mod-toggle-btn');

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
    try {
      localStorage.setItem(CHAT_MOD_KEY, String(moderationEnabled));
    } catch {}
    updateModButtonUI();
    renderChatLog();
    if (onChatFilterChanged) onChatFilterChanged(moderationEnabled);
    showToast(
      moderationEnabled
        ? 'Local Chat Filter ON (only affects your screen)'
        : 'Local Chat Filter OFF (raw unfiltered chat)'
    );
  });

  function setNetworkStatus({ connected, playerCount }) {
    netDot.classList.toggle('offline', !connected);
    onlineCountText.textContent = !connected
      ? 'Reconnecting...'
      : playerCount === 1
      ? '1 Player Here'
      : `${playerCount} Players Here`;
  }

  function addChatMessage(sender, text, isSystem = false) {
    rawChatHistory.push({ sender, text, isSystem });
    if (rawChatHistory.length > 30) rawChatHistory.shift();
    renderChatLog();
  }

  chatForm.addEventListener('submit', (e) => {
    e.preventDefault();
    const text = chatInput.value.trim();
    if (text && onSendChat) onSendChat(text);
    chatInput.value = '';
    chatInput.blur();
  });

  window.addEventListener('keydown', (e) => {
    const active = document.activeElement;
    if (e.key === '/' && (!active || !['INPUT', 'TEXTAREA', 'SELECT'].includes(active.tagName))) {
      e.preventDefault();
      chatInput.focus();
    }
  });

  // POLAROID MODAL
  const polaroidModal = document.getElementById('polaroid-modal');
  const polaroidImg = document.getElementById('polaroid-img');
  const downloadBtn = document.getElementById('download-polaroid-btn');
  const closePolaroidBtn = document.getElementById('close-polaroid-btn');
  const flashOverlay = document.getElementById('flash-overlay');

  closePolaroidBtn.addEventListener('click', () => polaroidModal.classList.add('hidden'));
  polaroidModal.addEventListener('click', (e) => {
    if (e.target === polaroidModal) polaroidModal.classList.add('hidden');
  });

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

  function setInteractionPrompt(visible, key = 'E', text = '') {
    if (!visible) {
      promptEl.classList.add('hidden');
      return;
    }
    promptKeyEl.textContent = key;
    promptTextEl.textContent = text;
    promptEl.classList.remove('hidden');
  }

  const starsCountEl = document.getElementById('stars-count');
  function setStarsCount(n) {
    starsCountEl.textContent = String(n);
  }

  return {
    showToast,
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
