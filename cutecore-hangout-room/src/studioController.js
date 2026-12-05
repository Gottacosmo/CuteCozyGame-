import * as THREE from 'three';
import {
  STUDIO_SKY_PRESETS,
  DESIGNER_PROPS,
  TERRAIN_GRID,
  TERRAIN_SIZE,
  createDefaultPlaceSpec,
  normalizePlaceSpec,
  buildCustomPlace,
  downloadPlaceJson,
  exportPlaceAsObj,
} from './placeDesigner.js';

const STUDIO_PAINT_SWATCHES = [
  { label: 'Meadow Green', color: '#8cd98e' },
  { label: 'Sakura Grass', color: '#ffb8db' },
  { label: 'Desert Sand', color: '#e8c488' },
  { label: 'Snow White', color: '#eef5fc' },
  { label: 'Cobble Gray', color: '#8d929e' },
  { label: 'Clay Path', color: '#c98863' },
  { label: 'Crystal Aqua', color: '#70e0eb' },
  { label: 'Midnight Indigo', color: '#2b224f' },
  { label: 'Volcanic Ember', color: '#ff6e40' },
  { label: 'Sunflower Gold', color: '#ffd447' },
];

export function setupPlaceStudio({
  scene,
  canvas,
  camera,
  controls,
  raycaster,
  getRoomData,
  setRoomData,
  applySkyPreset,
  onEnterStudio,
  onPlayCustomPlace,
  onExitStudio,
  accountClient,
  showToast,
  openAccountModal,
}) {
  const studioPageEl = document.getElementById('place-designer-page');
  const placeNameInput = document.getElementById('studio-place-name');
  const skySelect = document.getElementById('studio-sky-select');
  const publishBtn = document.getElementById('studio-publish-btn');
  const brushSizeSlider = document.getElementById('studio-brush-size');
  const brushPowerSlider = document.getElementById('studio-brush-power');
  const brushColorInput = document.getElementById('studio-brush-color');
  const waterToggleBtn = document.getElementById('studio-water-toggle-btn');
  const waterHeightSlider = document.getElementById('studio-water-height');
  const waterColorInput = document.getElementById('studio-water-color');
  const selObjPanel = document.getElementById('studio-selected-obj-panel');
  const selObjColorInput = document.getElementById('studio-obj-color');

  let studioOpen = false;
  let activeTab = 'terrain'; // 'terrain' | 'models' | 'saved'
  let brushMode = 'raise';
  let brushRadius = 5.0;
  let brushPower = 0.45;
  let brushColor = '#8cd98e';
  let activePropKind = 'sakura_tree';
  let activeCustomModelId = null;
  let selectedObjUid = null;
  let draftSpec = createDefaultPlaceSpec('My Dream Place');

  // Visual 3D Brush Ring Cursor
  const cursorGeo = new THREE.RingGeometry(0.92, 1.0, 36);
  cursorGeo.rotateX(-Math.PI / 2);
  const cursorMat = new THREE.MeshBasicMaterial({ color: '#ff3e96', side: THREE.DoubleSide, depthTest: false });
  const brushCursor = new THREE.Mesh(cursorGeo, cursorMat);
  brushCursor.visible = false;
  brushCursor.renderOrder = 30;
  scene.add(brushCursor);

  // Populate Sky Presets
  STUDIO_SKY_PRESETS.forEach((p) => {
    const opt = document.createElement('option');
    opt.value = p.id;
    opt.textContent = p.name;
    skySelect.appendChild(opt);
  });

  function renderPaintSwatches() {
    const row = document.getElementById('studio-paint-swatches');
    if (!row) return;
    row.innerHTML = '';
    STUDIO_PAINT_SWATCHES.forEach((sw) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'swatch-btn' + (brushColor.toLowerCase() === sw.color.toLowerCase() ? ' active' : '');
      btn.style.backgroundColor = sw.color;
      btn.title = sw.label;
      btn.addEventListener('click', () => {
        brushColor = sw.color;
        brushColorInput.value = sw.color;
        brushMode = 'paint';
        updateBrushModeUI();
        renderPaintSwatches();
      });
      row.appendChild(btn);
    });
  }

  function updateBrushModeUI() {
    document.querySelectorAll('#studio-brush-modes .chip-btn').forEach((b) => {
      b.classList.toggle('active', b.dataset.mode === brushMode);
    });
  }

  function renderPropChips() {
    const row = document.getElementById('studio-prop-chips');
    if (!row) return;
    row.innerHTML = '';
    DESIGNER_PROPS.forEach((pr) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = activePropKind === pr.id && !activeCustomModelId;
      btn.className = 'chip-btn' + (active ? ' active' : '');
      btn.textContent = pr.label;
      btn.addEventListener('click', () => {
        activePropKind = pr.id;
        activeCustomModelId = null;
        renderPropChips();
        renderUploadedModelsList();
      });
      row.appendChild(btn);
    });
  }

  function renderUploadedModelsList() {
    const row = document.getElementById('studio-uploaded-list');
    if (!row) return;
    row.innerHTML = '';
    const entries = Object.entries(draftSpec.uploadedModels || {});
    if (entries.length === 0) {
      row.innerHTML = '<div class="tiny-note">No custom .OBJ models uploaded yet.</div>';
      return;
    }
    entries.forEach(([mid, info]) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = activePropKind === 'custom_obj' && activeCustomModelId === mid;
      btn.className = 'chip-btn' + (active ? ' active' : '');
      btn.textContent = `📦 ${info.name || mid}`;
      btn.addEventListener('click', () => {
        activePropKind = 'custom_obj';
        activeCustomModelId = mid;
        renderUploadedModelsList();
        renderPropChips();
      });
      row.appendChild(btn);
    });
  }

  function syncToolbarFromDraft() {
    placeNameInput.value = draftSpec.name || 'My Dream Place';
    skySelect.value = draftSpec.skyPreset || 'sakura';
    waterToggleBtn.classList.toggle('active', Boolean(draftSpec.waterEnabled));
    waterToggleBtn.textContent = draftSpec.waterEnabled ? '💧 Water: On' : '💧 Water: Off';
    waterHeightSlider.value = Number(draftSpec.waterHeight ?? -0.35);
    waterColorInput.value = draftSpec.waterColor || '#5ec8f2';
    publishBtn.classList.toggle('active', Boolean(draftSpec.isPublic));
    publishBtn.textContent = draftSpec.isPublic ? '🌐 Public' : '🔒 Private';
    renderUploadedModelsList();
  }

  function rebuildStudioWorld() {
    const cur = getRoomData();
    if (cur && cur.dispose) cur.dispose();
    const rd = buildCustomPlace(scene, draftSpec);
    setRoomData(rd);
    applySkyPreset(draftSpec.skyPreset || 'sakura');
    selectedObjUid = null;
    selObjPanel.classList.add('hidden');
  }

  function updateSelectedObjInspector() {
    const obj = draftSpec.objects.find((o) => o.uid === selectedObjUid);
    if (!obj) {
      selObjPanel.classList.add('hidden');
      return;
    }
    selObjPanel.classList.remove('hidden');
    if (obj.color) selObjColorInput.value = obj.color;
  }

  async function refreshSavedPlacesList() {
    const listEl = document.getElementById('studio-saved-places-list');
    if (!listEl) return;
    if (!accountClient.isSignedIn()) {
      listEl.innerHTML = '<div class="tiny-note">Sign in via the Account button to save and load places on the server!</div>';
      return;
    }
    listEl.innerHTML = '<div class="tiny-note">Loading saved places...</div>';
    try {
      const data = await accountClient.listPlaces();
      const myPlaces = Array.isArray(data.myPlaces) ? data.myPlaces : [];
      listEl.innerHTML = '';
      if (myPlaces.length === 0) {
        listEl.innerHTML = '<div class="tiny-note">No saved places yet. Click Save in the top bar!</div>';
        return;
      }
      myPlaces.forEach((p) => {
        const card = document.createElement('div');
        card.className = 'server-card';
        card.innerHTML = `
          <div>
            <div class="server-card-name">${p.name}</div>
            <div class="server-card-meta">${p.isPublic ? '🌐 Public' : '🔒 Private'}</div>
          </div>`;
        const actions = document.createElement('div');
        actions.className = 'chip-row';

        const playBtn = document.createElement('button');
        playBtn.type = 'button';
        playBtn.className = 'chip-btn';
        playBtn.textContent = 'Play';
        playBtn.addEventListener('click', async () => {
          const loaded = await accountClient.getPlace(p.id);
          closeVisualOnly();
          onPlayCustomPlace(loaded);
        });

        const editBtn = document.createElement('button');
        editBtn.type = 'button';
        editBtn.className = 'chip-btn active';
        editBtn.textContent = 'Edit';
        editBtn.addEventListener('click', async () => {
          const loaded = await accountClient.getPlace(p.id);
          if (loaded && loaded.format === 'roblox_v1') {
            closeVisualOnly();
            onPlayCustomPlace(loaded);
            return;
          }
          open(loaded);
        });

        const delBtn = document.createElement('button');
        delBtn.type = 'button';
        delBtn.className = 'chip-btn danger';
        delBtn.textContent = '✕';
        delBtn.addEventListener('click', async () => {
          await accountClient.deletePlace(p.id);
          if (draftSpec.id === p.id) draftSpec.id = null;
          refreshSavedPlacesList();
          showToast(`Deleted "${p.name}".`);
        });

        actions.append(playBtn, editBtn, delBtn);
        card.appendChild(actions);
        listEl.appendChild(card);
      });
    } catch {
      listEl.innerHTML = '<div class="tiny-note">Could not load places.</div>';
    }
  }

  // Dock Tabs
  document.querySelectorAll('.studio-dock [data-dtab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeTab = tab.dataset.dtab;
      document.querySelectorAll('.studio-dock [data-dtab]').forEach((t) => t.classList.toggle('active', t.dataset.dtab === activeTab));
      document.querySelectorAll('.studio-dock .studio-dpane').forEach((p) => p.classList.toggle('hidden', p.dataset.dpane !== activeTab));
      brushCursor.visible = studioOpen && activeTab === 'terrain';
      if (activeTab === 'saved') refreshSavedPlacesList();
    });
  });

  // Brush UI bindings
  document.querySelectorAll('#studio-brush-modes .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      brushMode = btn.dataset.mode;
      updateBrushModeUI();
    });
  });
  brushSizeSlider.addEventListener('input', () => {
    brushRadius = Number(brushSizeSlider.value);
    brushCursor.scale.setScalar(brushRadius);
  });
  brushPowerSlider.addEventListener('input', () => {
    brushPower = Number(brushPowerSlider.value);
  });
  brushColorInput.addEventListener('input', () => {
    brushColor = brushColorInput.value;
    brushMode = 'paint';
    updateBrushModeUI();
    renderPaintSwatches();
  });

  placeNameInput.addEventListener('input', () => {
    draftSpec.name = placeNameInput.value;
  });
  skySelect.addEventListener('change', () => {
    draftSpec.skyPreset = skySelect.value;
    applySkyPreset(draftSpec.skyPreset);
  });

  waterToggleBtn.addEventListener('click', () => {
    draftSpec.waterEnabled = !draftSpec.waterEnabled;
    const rd = getRoomData();
    if (rd && rd.syncWater) rd.syncWater();
    syncToolbarFromDraft();
  });
  waterHeightSlider.addEventListener('input', () => {
    draftSpec.waterHeight = Number(waterHeightSlider.value);
    const rd = getRoomData();
    if (rd && rd.syncWater) rd.syncWater();
  });
  waterColorInput.addEventListener('input', () => {
    draftSpec.waterColor = waterColorInput.value;
    const rd = getRoomData();
    if (rd && rd.syncWater) rd.syncWater();
  });

  document.getElementById('studio-reset-terrain-btn')?.addEventListener('click', () => {
    const fresh = createDefaultPlaceSpec(draftSpec.name);
    draftSpec.heights = fresh.heights;
    draftSpec.colors = fresh.colors;
    const rd = getRoomData();
    if (rd && rd.syncTerrainGeometry) rd.syncTerrainGeometry();
    if (rd && rd.rebuildObjects) rd.rebuildObjects();
    showToast('Reset terrain!');
  });

  // Upload custom 3D .OBJ prop + optional texture
  const objInput = document.getElementById('studio-obj-file');
  const texInput = document.getElementById('studio-tex-file');
  document.getElementById('studio-upload-obj-btn')?.addEventListener('click', () => objInput?.click());
  document.getElementById('studio-upload-tex-btn')?.addEventListener('click', () => {
    if (!activeCustomModelId) {
      showToast('Select or upload a custom .OBJ model first!');
      return;
    }
    texInput?.click();
  });

  objInput?.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const txt = String(reader.result || '');
      const mid = `m_${Date.now().toString(36)}`;
      draftSpec.uploadedModels[mid] = {
        name: file.name.replace(/\.obj$/i, '').slice(0, 18),
        objText: txt,
        texDataUrl: null,
      };
      activePropKind = 'custom_obj';
      activeCustomModelId = mid;
      renderUploadedModelsList();
      renderPropChips();
      showToast(`Uploaded ${file.name}! Click terrain to place it!`);
    };
    reader.readAsText(file);
    objInput.value = '';
  });

  texInput?.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file || !activeCustomModelId || !draftSpec.uploadedModels[activeCustomModelId]) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        const scale = Math.min(1, 512 / Math.max(img.width, img.height));
        const c = document.createElement('canvas');
        c.width = Math.max(1, Math.round(img.width * scale));
        c.height = Math.max(1, Math.round(img.height * scale));
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height);
        draftSpec.uploadedModels[activeCustomModelId].texDataUrl = c.toDataURL('image/png');
        const rd = getRoomData();
        if (rd && rd.rebuildObjects) rd.rebuildObjects();
        showToast('Applied texture to custom 3D model!');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    texInput.value = '';
  });

  // Selected Object Inspector Controls
  const mutateSelected = (fn) => {
    const obj = draftSpec.objects.find((o) => o.uid === selectedObjUid);
    if (!obj) return;
    fn(obj);
    const rd = getRoomData();
    if (rd && rd.rebuildObjects) rd.rebuildObjects();
  };
  selObjColorInput.addEventListener('input', () => mutateSelected((o) => { o.color = selObjColorInput.value; }));
  document.getElementById('studio-obj-rot-btn')?.addEventListener('click', () => mutateSelected((o) => { o.rotY = (o.rotY || 0) + Math.PI / 4; }));
  document.getElementById('studio-obj-bigger-btn')?.addEventListener('click', () => mutateSelected((o) => { o.scale = Math.min(4.0, (o.scale || 1.0) + 0.2); }));
  document.getElementById('studio-obj-smaller-btn')?.addEventListener('click', () => mutateSelected((o) => { o.scale = Math.max(0.3, (o.scale || 1.0) - 0.2); }));
  document.getElementById('studio-obj-up-btn')?.addEventListener('click', () => mutateSelected((o) => { o.yOffset = (o.yOffset || 0) + 0.35; }));
  document.getElementById('studio-obj-down-btn')?.addEventListener('click', () => mutateSelected((o) => { o.yOffset = (o.yOffset || 0) - 0.35; }));
  document.getElementById('studio-obj-del-btn')?.addEventListener('click', () => {
    draftSpec.objects = draftSpec.objects.filter((o) => o.uid !== selectedObjUid);
    selectedObjUid = null;
    updateSelectedObjInspector();
    const rd = getRoomData();
    if (rd && rd.rebuildObjects) rd.rebuildObjects();
  });

  // Topbar Save / Publish / Download / Export / Load / Play / Exit
  async function saveDraftToAccount() {
    if (!accountClient.isSignedIn()) {
      showToast('Please sign in or create an account to save your place!');
      if (openAccountModal) openAccountModal();
      return;
    }
    try {
      const res = await accountClient.savePlace(draftSpec);
      draftSpec.id = res.placeId;
      syncToolbarFromDraft();
      refreshSavedPlacesList();
      showToast(`Saved "${draftSpec.name}" to your account!`);
    } catch (err) {
      showToast(err.message || 'Save failed (check model size).', 3600);
    }
  }

  document.getElementById('studio-save-btn')?.addEventListener('click', saveDraftToAccount);
  publishBtn?.addEventListener('click', async () => {
    draftSpec.isPublic = !draftSpec.isPublic;
    syncToolbarFromDraft();
    if (accountClient.isSignedIn()) await saveDraftToAccount();
    else showToast('Sign in & Save to publish to Public Places!');
  });

  document.getElementById('studio-dl-json-btn')?.addEventListener('click', () => {
    downloadPlaceJson(draftSpec);
    showToast('Downloaded .cozyplace.json!');
  });

  document.getElementById('studio-dl-obj-btn')?.addEventListener('click', () => {
    exportPlaceAsObj(draftSpec, getRoomData());
    showToast('Exported 3D Place as .OBJ!');
  });

  const importJsonInput = document.getElementById('studio-import-json-file');
  document.getElementById('studio-import-json-btn')?.addEventListener('click', () => importJsonInput?.click());
  importJsonInput?.addEventListener('change', (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result || '{}'));
        open(parsed);
        showToast(`Loaded "${draftSpec.name}"!`);
      } catch {
        showToast('Invalid .cozyplace.json file.');
      }
    };
    reader.readAsText(file);
    importJsonInput.value = '';
  });

  document.getElementById('studio-new-place-btn')?.addEventListener('click', () => {
    open(createDefaultPlaceSpec('New Custom Place'));
    showToast('Created fresh blank canvas!');
  });
  document.getElementById('studio-refresh-places-btn')?.addEventListener('click', refreshSavedPlacesList);

  document.getElementById('studio-play-btn')?.addEventListener('click', () => {
    closeVisualOnly();
    onPlayCustomPlace(normalizePlaceSpec(draftSpec));
  });

  document.getElementById('studio-exit-btn')?.addEventListener('click', () => {
    closeVisualOnly();
    onExitStudio();
  });

  // Canvas Sculpting & Prop Placement Pointer Events
  let isSculpting = false;
  let lastBrushHit = null;
  let downPos = new THREE.Vector2();

  function getTerrainHit(clientX, clientY) {
    const rd = getRoomData();
    if (!rd || !rd.terrainMesh) return null;
    const ndc = new THREE.Vector2((clientX / window.innerWidth) * 2 - 1, -(clientY / window.innerHeight) * 2 + 1);
    raycaster.setFromCamera(ndc, camera);
    const hits = raycaster.intersectObject(rd.terrainMesh, false);
    return hits.length > 0 ? hits[0] : null;
  }

  canvas.addEventListener('pointerdown', (e) => {
    if (!studioOpen) return;
    downPos.set(e.clientX, e.clientY);
    if (e.button === 0 && activeTab === 'terrain') {
      isSculpting = true;
      const hit = getTerrainHit(e.clientX, e.clientY);
      if (hit) {
        lastBrushHit = hit.point;
        getRoomData()?.applyBrushStroke?.(hit.point.x, hit.point.z, {
          mode: brushMode,
          radius: brushRadius,
          strength: brushPower,
          colorHex: brushColor,
        });
      }
    }
  });

  canvas.addEventListener('pointermove', (e) => {
    if (!studioOpen) return;
    const hit = getTerrainHit(e.clientX, e.clientY);
    if (hit && activeTab === 'terrain') {
      brushCursor.visible = true;
      brushCursor.scale.setScalar(brushRadius);
      brushCursor.position.set(hit.point.x, hit.point.y + 0.1, hit.point.z);
      cursorMat.color.set(brushMode === 'paint' ? brushColor : '#ff3e96');
      if (isSculpting) {
        if (!lastBrushHit || hit.point.distanceTo(lastBrushHit) > 0.35) {
          lastBrushHit = hit.point.clone();
          getRoomData()?.applyBrushStroke?.(hit.point.x, hit.point.z, {
            mode: brushMode,
            radius: brushRadius,
            strength: brushPower,
            colorHex: brushColor,
          });
        }
      }
    } else {
      brushCursor.visible = false;
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!studioOpen) return;
    if (isSculpting) {
      isSculpting = false;
      lastBrushHit = null;
      return;
    }
    if (e.button === 0 && activeTab === 'models' && Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) < 6) {
      const rd = getRoomData();
      if (!rd) return;
      const ndc = new THREE.Vector2((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
      raycaster.setFromCamera(ndc, camera);

      if (rd.objectsGroup) {
        const objHits = raycaster.intersectObjects(rd.objectsGroup.children, true);
        if (objHits.length > 0) {
          let cur = objHits[0].object;
          while (cur && !cur.userData.placeObjectUid) cur = cur.parent;
          if (cur && cur.userData.placeObjectUid) {
            selectedObjUid = cur.userData.placeObjectUid;
            rd.setSelectedUid?.(selectedObjUid);
            updateSelectedObjInspector();
            return;
          }
        }
      }

      const thit = getTerrainHit(e.clientX, e.clientY);
      if (thit) {
        const uid = `obj_${Date.now().toString(36)}_${Math.floor(Math.random() * 99)}`;
        const propMeta = DESIGNER_PROPS.find((p) => p.id === activePropKind);
        draftSpec.objects.push({
          uid,
          kind: activePropKind,
          modelId: activePropKind === 'custom_obj' ? activeCustomModelId : null,
          x: Number(thit.point.x.toFixed(2)),
          yOffset: 0,
          z: Number(thit.point.z.toFixed(2)),
          rotY: 0,
          scale: 1.0,
          color: propMeta ? propMeta.defaultColor : null,
        });
        selectedObjUid = uid;
        rd.rebuildObjects?.();
        rd.setSelectedUid?.(uid);
        updateSelectedObjInspector();
      }
    }
  });

  function open(specToEdit = null) {
    studioOpen = true;
    document.body.classList.add('in-studio');
    if (specToEdit) draftSpec = normalizePlaceSpec(specToEdit);
    studioPageEl.classList.remove('hidden');
    onEnterStudio();
    controls.mouseButtons = {
      LEFT: null,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.target.set(0, 0, 0);
    camera.position.set(0, 28, 36);
    renderPaintSwatches();
    renderPropChips();
    syncToolbarFromDraft();
    rebuildStudioWorld();
    brushCursor.visible = activeTab === 'terrain';
    brushCursor.scale.setScalar(brushRadius);
  }

  function closeVisualOnly() {
    studioOpen = false;
    isSculpting = false;
    brushCursor.visible = false;
    document.body.classList.remove('in-studio');
    studioPageEl.classList.add('hidden');
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
  }

  return {
    open,
    isOpen: () => studioOpen,
    refreshSavedPlacesList,
  };
}
