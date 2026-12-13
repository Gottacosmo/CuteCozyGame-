import * as THREE from 'three';
import { TransformControls } from 'three/addons/controls/TransformControls.js';
import {
  STUDIO_SKY_PRESETS,
  DESIGNER_PROPS,
  TERRAIN_SIZE,
  createDefaultPlaceSpec,
  generateTerrainPreset,
  normalizePlaceSpec,
  sampleTerrainHeight,
  createPreviewPropMesh,
  buildCustomPlace,
  downloadPlaceJson,
  exportPlaceAsObj,
} from './placeDesigner.js';
import { parseRobloxUpload } from './robloxImporter.js';

const escapeHtml = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');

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
  { label: 'Forest Moss', color: '#4d9157' },
  { label: 'Asphalt', color: '#343844' },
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
  multiplayer = null,
  showToast,
  openAccountModal,
}) {
  const studioPageEl = document.getElementById('place-designer-page');
  const placeNameInput = document.getElementById('studio-place-name');
  const skySelect = document.getElementById('studio-sky-select');
  const gameModeSelect = document.getElementById('studio-game-mode');
  const coopBtn = document.getElementById('studio-coop-btn');
  const publishBtn = document.getElementById('studio-publish-btn');
  const snapSelect = document.getElementById('studio-snap-select');
  const gridToggleBtn = document.getElementById('studio-grid-toggle-btn');
  const modeBadgeEl = document.getElementById('studio-mode-badge');

  // Brush / Water elements
  const brushSizeSlider = document.getElementById('studio-brush-size');
  const brushPowerSlider = document.getElementById('studio-brush-power');
  const brushColorInput = document.getElementById('studio-brush-color');
  const waterToggleBtn = document.getElementById('studio-water-toggle-btn');
  const waterHeightSlider = document.getElementById('studio-water-height');
  const waterColorInput = document.getElementById('studio-water-color');

  // Asset Library elements
  const assetSearchInput = document.getElementById('studio-asset-search');

  // Properties Inspector & Explorer elements
  const noSelectionEl = document.getElementById('studio-no-selection');
  const selObjPanel = document.getElementById('studio-selected-obj-panel');
  const objNameInput = document.getElementById('studio-obj-name');
  const posXInput = document.getElementById('studio-pos-x');
  const posYInput = document.getElementById('studio-pos-y');
  const posZInput = document.getElementById('studio-pos-z');
  const rotXInput = document.getElementById('studio-rot-x');
  const rotYInput = document.getElementById('studio-rot-y');
  const rotZInput = document.getElementById('studio-rot-z');
  const scaleXInput = document.getElementById('studio-scale-x');
  const scaleYInput = document.getElementById('studio-scale-y');
  const scaleZInput = document.getElementById('studio-scale-z');
  const selObjColorInput = document.getElementById('studio-obj-color');
  const selObjMatSelect = document.getElementById('studio-obj-mat');
  const selObjOpacity = document.getElementById('studio-obj-opacity');
  const selObjRough = document.getElementById('studio-obj-rough');
  const selObjMetal = document.getElementById('studio-obj-metal');
  const selObjBehavior = document.getElementById('studio-obj-behavior');
  const selObjChannel = document.getElementById('studio-obj-channel');
  const selObjCollide = document.getElementById('studio-obj-collide');
  const selObjShadow = document.getElementById('studio-obj-shadow');
  const explorerListEl = document.getElementById('studio-explorer-list');
  const objCountBadgeEl = document.getElementById('studio-obj-count');

  let coopSessionId = null;

  let studioOpen = false;
  let activeTool = 'place'; // 'select' | 'translate' | 'rotate' | 'scale' | 'place' | 'sculpt'
  let activeLeftTab = 'models';
  let activeRightTab = 'props';
  let activeAssetCat = 'all';
  let assetSearchQuery = '';
  let gridSnap = 1.0;
  let showGridOverlay = true;

  let brushMode = 'raise';
  let brushRadius = 5.0;
  let brushPower = 0.45;
  let brushColor = '#8cd98e';
  let activePropKind = 'block';
  let activeCustomModelId = null;
  let selectedObjUid = null;
  let ghostRotY = 0;
  let draftSpec = createDefaultPlaceSpec('My Dream Place');

  // Undo / Redo Stacks
  const undoStack = [];
  const redoStack = [];
  const snapshotSpec = () => JSON.stringify({
    skyPreset: draftSpec.skyPreset,
    waterEnabled: draftSpec.waterEnabled,
    waterHeight: draftSpec.waterHeight,
    waterColor: draftSpec.waterColor,
    heights: draftSpec.heights,
    colors: draftSpec.colors,
    objects: draftSpec.objects,
  });

  function pushUndo() {
    const snap = snapshotSpec();
    if (undoStack.length && undoStack[undoStack.length - 1] === snap) return;
    undoStack.push(snap);
    if (undoStack.length > 40) undoStack.shift();
    redoStack.length = 0;
  }

  function applySnapshot(snapJson) {
    try {
      const parsed = JSON.parse(snapJson);
      draftSpec.skyPreset = parsed.skyPreset;
      draftSpec.waterEnabled = parsed.waterEnabled;
      draftSpec.waterHeight = parsed.waterHeight;
      draftSpec.waterColor = parsed.waterColor;
      draftSpec.heights = parsed.heights;
      draftSpec.colors = parsed.colors;
      draftSpec.objects = parsed.objects;
      syncToolbarFromDraft();
      const rd = getRoomData();
      if (rd) {
        rd.syncTerrainGeometry?.();
        rd.syncWater?.();
        rd.rebuildObjects?.();
      }
      applySkyPreset(draftSpec.skyPreset || 'sakura');
      selectObject(selectedObjUid && draftSpec.objects.some((o) => o.uid === selectedObjUid) ? selectedObjUid : null);
      renderExplorerList();
    } catch {}
  }

  function undo() {
    if (undoStack.length === 0) {
      showToast('Nothing to undo.');
      return;
    }
    redoStack.push(snapshotSpec());
    const prev = undoStack.pop();
    applySnapshot(prev);
    showToast('↶ Undid edit', 1000);
  }

  function redo() {
    if (redoStack.length === 0) {
      showToast('Nothing to redo.');
      return;
    }
    undoStack.push(snapshotSpec());
    const next = redoStack.pop();
    applySnapshot(next);
    showToast('↷ Redid edit', 1000);
  }

  // 3D Brush Ring Cursor
  const cursorGeo = new THREE.RingGeometry(0.92, 1.0, 36);
  cursorGeo.rotateX(-Math.PI / 2);
  const cursorMat = new THREE.MeshBasicMaterial({ color: '#ff3e96', side: THREE.DoubleSide, depthTest: false });
  const brushCursor = new THREE.Mesh(cursorGeo, cursorMat);
  brushCursor.visible = false;
  brushCursor.renderOrder = 30;
  scene.add(brushCursor);

  // Subtle Studio Work Grid Helper
  const studioGrid = new THREE.GridHelper(TERRAIN_SIZE, TERRAIN_SIZE / 2, '#ff6eb4', '#cbb0ff');
  studioGrid.position.y = 0.03;
  studioGrid.material.opacity = 0.25;
  studioGrid.material.transparent = true;
  studioGrid.visible = false;
  scene.add(studioGrid);

  // Translucent Placement Ghost Preview
  let ghostGroup = new THREE.Group();
  ghostGroup.visible = false;
  scene.add(ghostGroup);

  function refreshGhostPreview() {
    while (ghostGroup.children.length > 0) ghostGroup.remove(ghostGroup.children[0]);
    const meta = DESIGNER_PROPS.find((p) => p.id === activePropKind);
    const previewMesh = createPreviewPropMesh(
      {
        kind: activePropKind,
        modelId: activePropKind === 'custom_obj' ? activeCustomModelId : null,
        color: meta?.defaultColor || '#ff9ecb',
        material: meta?.defaultMat || 'plastic',
        rotY: ghostRotY,
        scale: 1,
      },
      draftSpec
    );
    const ring = new THREE.Mesh(
      new THREE.RingGeometry(1.1, 1.32, 24),
      new THREE.MeshBasicMaterial({ color: '#66f2b2', side: THREE.DoubleSide, transparent: true, opacity: 0.7 })
    );
    ring.rotation.x = -Math.PI / 2;
    ring.position.y = 0.06;
    ghostGroup.add(previewMesh, ring);
    ghostGroup.rotation.y = ghostRotY;
  }

  // Interactive 3D TransformControls Gizmo (Move / Rotate / Scale!)
  const transformCtrl = new TransformControls(camera, canvas);
  const tcHelper = typeof transformCtrl.getHelper === 'function' ? transformCtrl.getHelper() : transformCtrl;
  tcHelper.visible = false;
  scene.add(tcHelper);

  let gizmoDragging = false;
  let preGizmoSnap = null;

  transformCtrl.addEventListener('dragging-changed', (ev) => {
    gizmoDragging = Boolean(ev.value);
    controls.enabled = !gizmoDragging;
    if (gizmoDragging) {
      preGizmoSnap = snapshotSpec();
    } else if (preGizmoSnap) {
      const obj = draftSpec.objects.find((o) => o.uid === selectedObjUid);
      const rd = getRoomData();
      const mesh = rd?.objectMeshMap?.get(selectedObjUid);
      if (obj && mesh) {
        if (undoStack[undoStack.length - 1] !== preGizmoSnap) undoStack.push(preGizmoSnap);
        redoStack.length = 0;
        obj.x = Number(mesh.position.x.toFixed(2));
        obj.z = Number(mesh.position.z.toFixed(2));
        const gy = sampleTerrainHeight(draftSpec, obj.x, obj.z);
        obj.yOffset = Number((mesh.position.y - gy).toFixed(2));
        obj.rotX = Number(mesh.rotation.x.toFixed(3));
        obj.rotY = Number(mesh.rotation.y.toFixed(3));
        obj.rotZ = Number(mesh.rotation.z.toFixed(3));
        obj.scaleX = Number(mesh.scale.x.toFixed(2));
        obj.scaleY = Number(mesh.scale.y.toFixed(2));
        obj.scaleZ = Number(mesh.scale.z.toFixed(2));
        obj.scale = obj.scaleX;
        rd.rebuildObjects?.();
        attachGizmoToSelected();
        updateSelectedObjInspector();
      }
      preGizmoSnap = null;
    }
  });

  function applySnapSettings() {
    if (gridSnap > 0) {
      transformCtrl.setTranslationSnap(gridSnap);
      transformCtrl.setRotationSnap(THREE.MathUtils.degToRad(15));
      transformCtrl.setScaleSnap(0.1);
    } else {
      transformCtrl.setTranslationSnap(null);
      transformCtrl.setRotationSnap(null);
      transformCtrl.setScaleSnap(null);
    }
  }
  applySnapSettings();

  function attachGizmoToSelected() {
    const rd = getRoomData();
    const isGizmoTool = activeTool === 'translate' || activeTool === 'rotate' || activeTool === 'scale';
    if (!studioOpen || !selectedObjUid || !isGizmoTool || !rd?.objectMeshMap) {
      transformCtrl.detach();
      tcHelper.visible = false;
      return;
    }
    const obj = draftSpec.objects.find((o) => o.uid === selectedObjUid);
    const mesh = rd.objectMeshMap.get(selectedObjUid);
    if (!mesh || (obj && obj.locked)) {
      transformCtrl.detach();
      tcHelper.visible = false;
      return;
    }
    transformCtrl.setMode(activeTool);
    transformCtrl.attach(mesh);
    tcHelper.visible = true;
  }

  function setTool(tool) {
    activeTool = tool;
    document.querySelectorAll('#studio-tool-ribbon [data-stool]').forEach((b) => {
      b.classList.toggle('active', b.dataset.stool === tool);
    });
    const labels = {
      select: 'Select',
      translate: 'Move Gizmo',
      rotate: 'Rotate Gizmo',
      scale: 'Scale Gizmo',
      place: 'Place Object',
      sculpt: 'Terrain Brush',
    };
    if (modeBadgeEl) modeBadgeEl.textContent = labels[tool] || tool;

    brushCursor.visible = studioOpen && tool === 'sculpt';
    ghostGroup.visible = false;
    attachGizmoToSelected();
  }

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
        setTool('sculpt');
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
    const q = assetSearchQuery.trim().toLowerCase();
    const list = DESIGNER_PROPS.filter((pr) => {
      if (activeAssetCat !== 'all' && pr.cat !== activeAssetCat) return false;
      if (q && !pr.label.toLowerCase().includes(q) && !pr.id.toLowerCase().includes(q)) return false;
      return true;
    });

    if (list.length === 0) {
      row.innerHTML = '<div class="tiny-note" style="grid-column:span 2;">No matching assets.</div>';
      return;
    }

    list.forEach((pr) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      const active = activePropKind === pr.id && !activeCustomModelId;
      btn.className = 'chip-btn' + (active ? ' active' : '');
      btn.textContent = pr.label;
      btn.title = `${pr.label} — Click anywhere in scene to place!`;
      btn.addEventListener('click', () => {
        activePropKind = pr.id;
        activeCustomModelId = null;
        setTool('place');
        refreshGhostPreview();
        renderPropChips();
        renderUploadedModelsList();
        showToast(`Selected ${pr.label} — click ground to place or press + Spawn`, 1500);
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
        setTool('place');
        refreshGhostPreview();
        renderUploadedModelsList();
        renderPropChips();
      });
      row.appendChild(btn);
    });
  }

  function renderExplorerList() {
    if (objCountBadgeEl) objCountBadgeEl.textContent = String(draftSpec.objects.length);
    if (!explorerListEl) return;
    explorerListEl.innerHTML = '';
    if (draftSpec.objects.length === 0) {
      explorerListEl.innerHTML = '<div class="tiny-note">Scene has 0 objects. Pick one in the Toolbox and click the ground to place!</div>';
      return;
    }
    draftSpec.objects.forEach((o, idx) => {
      const meta = DESIGNER_PROPS.find((p) => p.id === o.kind);
      const card = document.createElement('div');
      card.className = 'server-card' + (o.uid === selectedObjUid ? ' active' : '');
      card.style.padding = '6px 8px';
      card.style.cursor = 'pointer';
      if (o.uid === selectedObjUid) card.style.borderColor = '#ff5eb8';

      const left = document.createElement('div');
      left.style.flex = '1';
      left.innerHTML = `<div class="server-card-name" style="font-size:12px;">${escapeHtml(o.name || meta?.label || o.kind)} #${idx + 1}</div>
        <div class="server-card-meta" style="font-size:10px;">(${o.x}, ${(sampleTerrainHeight(draftSpec, o.x, o.z) + (o.yOffset || 0)).toFixed(1)}, ${o.z})</div>`;
      left.addEventListener('click', () => {
        selectObject(o.uid);
        if (activeTool === 'place' || activeTool === 'sculpt') setTool('translate');
      });

      const acts = document.createElement('div');
      acts.style.display = 'flex';
      acts.style.gap = '3px';

      const visBtn = document.createElement('button');
      visBtn.type = 'button';
      visBtn.className = 'chip-btn';
      visBtn.textContent = o.hidden ? '🚫' : '👁';
      visBtn.title = 'Toggle Visibility';
      visBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        pushUndo();
        o.hidden = !o.hidden;
        getRoomData()?.rebuildObjects?.();
        attachGizmoToSelected();
        renderExplorerList();
      });

      const delBtn = document.createElement('button');
      delBtn.type = 'button';
      delBtn.className = 'chip-btn danger';
      delBtn.textContent = '✕';
      delBtn.title = 'Delete';
      delBtn.addEventListener('click', (ev) => {
        ev.stopPropagation();
        deleteObjectByUid(o.uid);
      });

      acts.append(visBtn, delBtn);
      card.append(left, acts);
      explorerListEl.appendChild(card);
    });
  }

  function updateSelectedObjInspector() {
    const obj = draftSpec.objects.find((o) => o.uid === selectedObjUid);
    if (!obj) {
      selObjPanel?.classList.add('hidden');
      noSelectionEl?.classList.remove('hidden');
      return;
    }
    noSelectionEl?.classList.add('hidden');
    selObjPanel?.classList.remove('hidden');

    const meta = DESIGNER_PROPS.find((p) => p.id === obj.kind);
    const gy = sampleTerrainHeight(draftSpec, obj.x, obj.z);
    const wy = gy + (Number(obj.yOffset) || 0);

    if (objNameInput) objNameInput.value = obj.name || meta?.label || obj.kind;
    if (posXInput) posXInput.value = Number(obj.x || 0).toFixed(2);
    if (posYInput) posYInput.value = wy.toFixed(2);
    if (posZInput) posZInput.value = Number(obj.z || 0).toFixed(2);
    if (rotXInput) rotXInput.value = Math.round(THREE.MathUtils.radToDeg(obj.rotX || 0));
    if (rotYInput) rotYInput.value = Math.round(THREE.MathUtils.radToDeg(obj.rotY || 0));
    if (rotZInput) rotZInput.value = Math.round(THREE.MathUtils.radToDeg(obj.rotZ || 0));
    if (scaleXInput) scaleXInput.value = Number(obj.scaleX ?? obj.scale ?? 1).toFixed(2);
    if (scaleYInput) scaleYInput.value = Number(obj.scaleY ?? obj.scale ?? 1).toFixed(2);
    if (scaleZInput) scaleZInput.value = Number(obj.scaleZ ?? obj.scale ?? 1).toFixed(2);

    if (selObjColorInput) selObjColorInput.value = obj.color || meta?.defaultColor || '#ff9ecb';
    if (selObjMatSelect) selObjMatSelect.value = obj.material || meta?.defaultMat || 'plastic';
    if (selObjOpacity) selObjOpacity.value = obj.opacity ?? 1;
    if (selObjRough) selObjRough.value = obj.roughness ?? 0.45;
    if (selObjMetal) selObjMetal.value = obj.metalness ?? 0.05;
    if (selObjBehavior) selObjBehavior.value = obj.behavior || 'auto';
    if (selObjChannel) selObjChannel.value = obj.channel || 'ch1';
    if (selObjCollide) selObjCollide.checked = obj.collidable !== false;
    if (selObjShadow) selObjShadow.checked = obj.castShadow !== false;
  }

  function selectObject(uid) {
    selectedObjUid = uid || null;
    const rd = getRoomData();
    rd?.setSelectedUid?.(selectedObjUid);
    attachGizmoToSelected();
    updateSelectedObjInspector();
    renderExplorerList();
  }

  function deleteObjectByUid(uid) {
    if (!uid) return;
    pushUndo();
    draftSpec.objects = draftSpec.objects.filter((o) => o.uid !== uid);
    if (selectedObjUid === uid) selectedObjUid = null;
    const rd = getRoomData();
    rd?.rebuildObjects?.();
    selectObject(null);
  }

  function duplicateSelected() {
    const obj = draftSpec.objects.find((o) => o.uid === selectedObjUid);
    if (!obj) return;
    pushUndo();
    const copy = {
      ...obj,
      uid: `obj_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`,
      name: `${obj.name || obj.kind} Copy`,
      x: Number((obj.x + 1.5).toFixed(2)),
      z: Number((obj.z + 1.5).toFixed(2)),
    };
    draftSpec.objects.push(copy);
    getRoomData()?.rebuildObjects?.();
    selectObject(copy.uid);
    showToast('⧉ Duplicated object!', 1000);
  }

  function focusSelected() {
    const obj = draftSpec.objects.find((o) => o.uid === selectedObjUid);
    if (!obj) return;
    const gy = sampleTerrainHeight(draftSpec, obj.x, obj.z) + (Number(obj.yOffset) || 0);
    controls.target.set(obj.x, gy + 1.0, obj.z);
    camera.position.set(obj.x + 8, gy + 7, obj.z + 10);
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
    transformCtrl.detach();
    tcHelper.visible = false;
    const cur = getRoomData();
    if (cur && cur.dispose) cur.dispose();
    const rd = buildCustomPlace(scene, draftSpec);
    setRoomData(rd);
    applySkyPreset(draftSpec.skyPreset || 'sakura');
    selectObject(null);
  }

  function snapVal(v) {
    if (!gridSnap || gridSnap <= 0) return Number(v.toFixed(2));
    return Number((Math.round(v / gridSnap) * gridSnap).toFixed(2));
  }

  function placeObjectAt(worldX, worldY, worldZ) {
    const rd = getRoomData();
    if (!rd) return;
    pushUndo();
    const sx = snapVal(THREE.MathUtils.clamp(worldX, -TERRAIN_SIZE / 2 + 1, TERRAIN_SIZE / 2 - 1));
    const sz = snapVal(THREE.MathUtils.clamp(worldZ, -TERRAIN_SIZE / 2 + 1, TERRAIN_SIZE / 2 - 1));
    const terrainY = sampleTerrainHeight(draftSpec, sx, sz);
    const yOff = Number(Math.max(0, worldY - terrainY).toFixed(2));
    const meta = DESIGNER_PROPS.find((p) => p.id === activePropKind);
    const uid = `obj_${Date.now().toString(36)}_${Math.floor(Math.random() * 999)}`;

    const newObj = {
      uid,
      name: meta ? meta.label.replace(/^[^\s]+\s/, '') : 'Custom Model',
      kind: activePropKind,
      modelId: activePropKind === 'custom_obj' ? activeCustomModelId : null,
      x: sx,
      yOffset: yOff,
      z: sz,
      rotX: 0,
      rotY: Number(ghostRotY.toFixed(3)),
      rotZ: 0,
      scale: 1.0,
      scaleX: 1.0,
      scaleY: 1.0,
      scaleZ: 1.0,
      color: meta ? meta.defaultColor : null,
      material: meta?.defaultMat || 'plastic',
      behavior: meta?.defaultBehavior || 'static',
      channel: 'ch1',
      collidable: true,
      castShadow: true,
      opacity: 1,
    };
    draftSpec.objects.push(newObj);
    if (coopSessionId && multiplayer) {
      multiplayer.sendStudioCoopSync(coopSessionId, 'add', { obj: newObj });
    }
    rd.rebuildObjects?.();
    selectObject(uid);
  }

  // Left & Right Dock Tab Switching
  document.querySelectorAll('.studio-dock-left [data-dtab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeLeftTab = tab.dataset.dtab;
      document.querySelectorAll('.studio-dock-left [data-dtab]').forEach((t) => t.classList.toggle('active', t.dataset.dtab === activeLeftTab));
      document.querySelectorAll('.studio-dock-left .studio-dpane').forEach((p) => p.classList.toggle('hidden', p.dataset.dpane !== activeLeftTab));
      if (activeLeftTab === 'terrain') setTool('sculpt');
      else if (activeLeftTab === 'models' && activeTool === 'sculpt') setTool('place');
      if (activeLeftTab === 'saved') refreshSavedPlacesList();
    });
  });

  document.querySelectorAll('.studio-dock-right [data-rtab]').forEach((tab) => {
    tab.addEventListener('click', () => {
      activeRightTab = tab.dataset.rtab;
      document.querySelectorAll('.studio-dock-right [data-rtab]').forEach((t) => t.classList.toggle('active', t.dataset.rtab === activeRightTab));
      document.querySelectorAll('.studio-dock-right .studio-rpane').forEach((p) => p.classList.toggle('hidden', p.dataset.rpane !== activeRightTab));
    });
  });

  // Top Tool Ribbon
  document.querySelectorAll('#studio-tool-ribbon [data-stool]').forEach((btn) => {
    btn.addEventListener('click', () => setTool(btn.dataset.stool));
  });

  snapSelect?.addEventListener('change', () => {
    gridSnap = Number(snapSelect.value) || 0;
    applySnapSettings();
  });

  gridToggleBtn?.addEventListener('click', () => {
    showGridOverlay = !showGridOverlay;
    studioGrid.visible = studioOpen && showGridOverlay;
    gridToggleBtn.classList.toggle('active', showGridOverlay);
  });

  document.getElementById('studio-undo-btn')?.addEventListener('click', undo);
  document.getElementById('studio-redo-btn')?.addEventListener('click', redo);
  document.getElementById('studio-cam-reset-btn')?.addEventListener('click', () => {
    controls.target.set(0, 0, 0);
    camera.position.set(0, 26, 36);
  });

  // Category & Search Filters
  document.querySelectorAll('#studio-asset-cats [data-acat]').forEach((btn) => {
    btn.addEventListener('click', () => {
      activeAssetCat = btn.dataset.acat;
      document.querySelectorAll('#studio-asset-cats [data-acat]').forEach((b) => b.classList.toggle('active', b.dataset.acat === activeAssetCat));
      renderPropChips();
    });
  });
  assetSearchInput?.addEventListener('input', () => {
    assetSearchQuery = assetSearchInput.value;
    renderPropChips();
  });

  // Quick Spawn at Camera Target (+ Spawn button)
  document.getElementById('studio-drop-center-btn')?.addEventListener('click', () => {
    const t = controls.target;
    const jx = (Math.random() - 0.5) * 1.4;
    const jz = (Math.random() - 0.5) * 1.4;
    const gy = sampleTerrainHeight(draftSpec, t.x + jx, t.z + jz);
    placeObjectAt(t.x + jx, gy, t.z + jz);
    showToast('Spawned object at center! Use Move/Rotate gizmos or drag it.', 1800);
  });

  // Camera View Presets
  document.querySelectorAll('#studio-cam-presets [data-scam]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const mode = btn.dataset.scam;
      if (mode === 'top') {
        controls.target.set(0, 0, 0);
        camera.position.set(0, 62, 0.1);
      } else if (mode === 'front') {
        controls.target.set(0, 3, 0);
        camera.position.set(0, 8, 44);
      } else if (mode === 'focus') {
        focusSelected();
      } else {
        controls.target.set(0, 0, 0);
        camera.position.set(0, 26, 36);
      }
    });
  });

  // Terrain Brushes & Generators
  document.querySelectorAll('#studio-brush-modes .chip-btn').forEach((btn) => {
    btn.addEventListener('click', () => {
      brushMode = btn.dataset.mode;
      updateBrushModeUI();
      setTool('sculpt');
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
    setTool('sculpt');
  });

  document.querySelectorAll('#studio-terrain-gens [data-tgen]').forEach((btn) => {
    btn.addEventListener('click', () => {
      pushUndo();
      generateTerrainPreset(btn.dataset.tgen, draftSpec);
      const rd = getRoomData();
      rd?.syncTerrainGeometry?.();
      rd?.rebuildObjects?.();
      showToast(`Generated ${btn.textContent.trim()} terrain!`, 1800);
    });
  });

  placeNameInput.addEventListener('input', () => {
    draftSpec.name = placeNameInput.value;
  });
  skySelect.addEventListener('change', () => {
    draftSpec.skyPreset = skySelect.value;
    applySkyPreset(draftSpec.skyPreset);
  });

  waterToggleBtn.addEventListener('click', () => {
    pushUndo();
    draftSpec.waterEnabled = !draftSpec.waterEnabled;
    getRoomData()?.syncWater?.();
    syncToolbarFromDraft();
  });
  waterHeightSlider.addEventListener('input', () => {
    draftSpec.waterHeight = Number(waterHeightSlider.value);
    getRoomData()?.syncWater?.();
  });
  waterColorInput.addEventListener('input', () => {
    draftSpec.waterColor = waterColorInput.value;
    getRoomData()?.syncWater?.();
  });

  document.getElementById('studio-reset-terrain-btn')?.addEventListener('click', () => {
    pushUndo();
    const fresh = createDefaultPlaceSpec(draftSpec.name);
    draftSpec.heights = fresh.heights;
    draftSpec.colors = fresh.colors;
    getRoomData()?.syncTerrainGeometry?.();
    getRoomData()?.rebuildObjects?.();
    showToast('Reset terrain!');
  });

  document.getElementById('studio-clear-objs-btn')?.addEventListener('click', () => {
    if (draftSpec.objects.length === 0) return;
    pushUndo();
    draftSpec.objects = [];
    getRoomData()?.rebuildObjects?.();
    selectObject(null);
    showToast('Cleared all objects!');
  });

  // Upload Custom .OBJ + Texture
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
      setTool('place');
      refreshGhostPreview();
      renderUploadedModelsList();
      renderPropChips();
      showToast(`Uploaded ${file.name}! Click ground to place!`);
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
        getRoomData()?.rebuildObjects?.();
        showToast('Applied texture to custom 3D model!');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    texInput.value = '';
  });

  // Properties Inspector Mutations
  const mutateSelected = (fn, recordUndo = true) => {
    const obj = draftSpec.objects.find((o) => o.uid === selectedObjUid);
    if (!obj) return;
    if (recordUndo) pushUndo();
    fn(obj);
    const rd = getRoomData();
    rd?.rebuildObjects?.();
    attachGizmoToSelected();
    renderExplorerList();
  };

  objNameInput?.addEventListener('change', () => mutateSelected((o) => { o.name = objNameInput.value.trim() || o.kind; }));
  posXInput?.addEventListener('change', () => mutateSelected((o) => { o.x = Number(posXInput.value) || 0; }));
  posYInput?.addEventListener('change', () => mutateSelected((o) => {
    const gy = sampleTerrainHeight(draftSpec, o.x, o.z);
    o.yOffset = Number(((Number(posYInput.value) || 0) - gy).toFixed(2));
  }));
  posZInput?.addEventListener('change', () => mutateSelected((o) => { o.z = Number(posZInput.value) || 0; }));

  rotXInput?.addEventListener('change', () => mutateSelected((o) => { o.rotX = THREE.MathUtils.degToRad(Number(rotXInput.value) || 0); }));
  rotYInput?.addEventListener('change', () => mutateSelected((o) => { o.rotY = THREE.MathUtils.degToRad(Number(rotYInput.value) || 0); }));
  rotZInput?.addEventListener('change', () => mutateSelected((o) => { o.rotZ = THREE.MathUtils.degToRad(Number(rotZInput.value) || 0); }));

  scaleXInput?.addEventListener('change', () => mutateSelected((o) => { o.scaleX = THREE.MathUtils.clamp(Number(scaleXInput.value) || 1, 0.1, 20); }));
  scaleYInput?.addEventListener('change', () => mutateSelected((o) => { o.scaleY = THREE.MathUtils.clamp(Number(scaleYInput.value) || 1, 0.1, 20); }));
  scaleZInput?.addEventListener('change', () => mutateSelected((o) => { o.scaleZ = THREE.MathUtils.clamp(Number(scaleZInput.value) || 1, 0.1, 20); }));

  selObjColorInput?.addEventListener('input', () => mutateSelected((o) => { o.color = selObjColorInput.value; }, false));
  selObjMatSelect?.addEventListener('change', () => mutateSelected((o) => { o.material = selObjMatSelect.value; }));
  selObjOpacity?.addEventListener('input', () => mutateSelected((o) => { o.opacity = Number(selObjOpacity.value); }, false));
  selObjRough?.addEventListener('input', () => mutateSelected((o) => { o.roughness = Number(selObjRough.value); }, false));
  selObjMetal?.addEventListener('input', () => mutateSelected((o) => { o.metalness = Number(selObjMetal.value); }, false));
  selObjBehavior?.addEventListener('change', () => mutateSelected((o) => { o.behavior = selObjBehavior.value; }));
  selObjChannel?.addEventListener('change', () => mutateSelected((o) => { o.channel = selObjChannel.value.trim() || 'ch1'; }));
  selObjCollide?.addEventListener('change', () => mutateSelected((o) => { o.collidable = selObjCollide.checked; }));
  gameModeSelect?.addEventListener('change', () => { draftSpec.gameMode = gameModeSelect.value; });
  coopBtn?.addEventListener('click', () => {
    if (coopSessionId) {
      coopSessionId = null;
      coopBtn.classList.remove('active');
      coopBtn.textContent = '🤝 Co-Op Build';
      showToast('Left Studio Co-Op session.');
      return;
    }
    const code = (draftSpec.id || 'cozy_coop_canvas').slice(0, 24);
    coopSessionId = code;
    coopBtn.classList.add('active');
    coopBtn.textContent = `🤝 Live (${code})`;
    multiplayer?.sendStudioCoopSync(coopSessionId, 'join', { name: draftSpec.name });
    showToast(`🤝 Co-Op Studio active on "${code}"! Friends in Studio can build live with you!`, 3600);
  });
  selObjShadow?.addEventListener('change', () => mutateSelected((o) => { o.castShadow = selObjShadow.checked; }));

  document.getElementById('studio-obj-dup-btn')?.addEventListener('click', duplicateSelected);
  document.getElementById('studio-obj-ground-btn')?.addEventListener('click', () => {
    mutateSelected((o) => { o.yOffset = 0; });
    updateSelectedObjInspector();
  });
  document.getElementById('studio-obj-rot-btn')?.addEventListener('click', () => {
    mutateSelected((o) => { o.rotY = (o.rotY || 0) + Math.PI / 4; });
    updateSelectedObjInspector();
  });
  document.getElementById('studio-obj-bigger-btn')?.addEventListener('click', () => {
    mutateSelected((o) => {
      const s = Math.min(8.0, (o.scaleX || o.scale || 1) + 0.25);
      o.scale = s; o.scaleX = s; o.scaleY = s; o.scaleZ = s;
    });
    updateSelectedObjInspector();
  });
  document.getElementById('studio-obj-smaller-btn')?.addEventListener('click', () => {
    mutateSelected((o) => {
      const s = Math.max(0.2, (o.scaleX || o.scale || 1) - 0.25);
      o.scale = s; o.scaleX = s; o.scaleY = s; o.scaleZ = s;
    });
    updateSelectedObjInspector();
  });
  document.getElementById('studio-obj-up-btn')?.addEventListener('click', () => {
    mutateSelected((o) => { o.yOffset = Number(((o.yOffset || 0) + 0.5).toFixed(2)); });
    updateSelectedObjInspector();
  });
  document.getElementById('studio-obj-down-btn')?.addEventListener('click', () => {
    mutateSelected((o) => { o.yOffset = Number(((o.yOffset || 0) - 0.5).toFixed(2)); });
    updateSelectedObjInspector();
  });
  document.getElementById('studio-obj-del-btn')?.addEventListener('click', () => deleteObjectByUid(selectedObjUid));

  // Saved Places List & File Export / Play / Exit
  async function refreshSavedPlacesList() {
    const listEl = document.getElementById('studio-saved-places-list');
    const prefEl = document.getElementById('studio-prefabs-list');
    const anaEl = document.getElementById('studio-analytics-list');
    const verEl = document.getElementById('studio-versions-list');
    if (prefEl) {
      fetch(accountClient._apiUrl('/api/prefabs/list')).then((r) => r.json()).then((d) => {
        prefEl.innerHTML = '';
        (d.prefabs || []).slice(0, 8).forEach((pf) => {
          const row = document.createElement('div');
          row.className = 'server-card';
          row.innerHTML = `<div><div class="server-card-name">📦 ${escapeHtml(pf.title)}</div><div class="server-card-meta">by ${escapeHtml(pf.authorDisplay)} (${pf.objects?.length || 0} parts)</div></div>`;
          const btn = document.createElement('button');
          btn.type = 'button';
          btn.className = 'chip-btn active';
          btn.textContent = '+ Stamp';
          btn.addEventListener('click', () => {
            pushUndo();
            (pf.objects || []).forEach((o) => {
              draftSpec.objects.push({ ...o, uid: `pf_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}` });
            });
            getRoomData()?.rebuildObjects?.();
            renderExplorerList();
            showToast(`Stamped prefab "${pf.title}"!`);
          });
          row.appendChild(btn);
          prefEl.appendChild(row);
        });
      }).catch(() => {});
    }
    if (anaEl && accountClient.isSignedIn()) {
      fetch(accountClient._apiUrl(`/api/places/analytics?token=${encodeURIComponent(accountClient.token || '')}`)).then((r) => r.json()).then((d) => {
        anaEl.innerHTML = (d.analytics || []).length
          ? d.analytics.map((a) => `<div class="tiny-note">📊 <b>${a.name}</b>: ${a.plays} plays • ${a.likes} likes • +${a.starsEarned} ⭐</div>`).join('')
          : '<div class="tiny-note">Publish a place to track plays & Star earnings!</div>';
      }).catch(() => {});
    }
    if (verEl && draftSpec.id) {
      fetch(accountClient._apiUrl(`/api/places/versions?placeId=${encodeURIComponent(draftSpec.id)}`)).then((r) => r.json()).then((d) => {
        verEl.innerHTML = '';
        (d.versions || []).slice(0, 5).forEach((v) => {
          const b = document.createElement('button');
          b.type = 'button';
          b.className = 'chip-btn';
          b.textContent = `↺ Restore Backup #${v.versionId} (${new Date(v.createdAt * 1000).toLocaleTimeString()})`;
          b.addEventListener('click', async () => {
            const res = await fetch(accountClient._apiUrl(`/api/places/restore_version?versionId=${v.versionId}`)).then((r) => r.json());
            if (res.place) { open(res.place); showToast(`Restored Cloud Backup #${v.versionId}!`); }
          });
          verEl.appendChild(b);
        });
      }).catch(() => {});
    }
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

  const dayNightBtn = document.getElementById('studio-daynight-toggle-btn');
  dayNightBtn?.addEventListener('click', () => {
    draftSpec.dayNightCycle = !draftSpec.dayNightCycle;
    dayNightBtn.classList.toggle('active', draftSpec.dayNightCycle);
    dayNightBtn.textContent = draftSpec.dayNightCycle ? '🌅 Day/Night Cycle: On' : '🌅 Day/Night Cycle: Off';
    showToast(draftSpec.dayNightCycle ? 'Dynamic Day/Night cycle enabled!' : 'Static sky restored.');
  });

  document.getElementById('studio-publish-prefab-btn')?.addEventListener('click', async () => {
    const title = document.getElementById('studio-prefab-name')?.value.trim() || `${draftSpec.name} Pack`;
    if (!draftSpec.objects.length) { showToast('Place at least 1 object to share a Prefab Pack!'); return; }
    await fetch(accountClient._apiUrl('/api/prefabs/publish'), {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ token: accountClient.token, title, objects: draftSpec.objects.slice(0, 50) }),
    });
    showToast(`📦 Published Prefab Pack "${title}"!`);
    refreshSavedPlacesList();
  });

  const studioRblxIn = document.getElementById('studio-import-rblx-file');
  document.getElementById('studio-import-rblx-btn')?.addEventListener('click', () => studioRblxIn?.click());
  studioRblxIn?.addEventListener('change', async (e) => {
    const file = e.target.files?.[0];
    studioRblxIn.value = '';
    if (!file) return;
    try {
      const spec = await parseRobloxUpload(file);
      const converted = (spec.parts || []).slice(0, 300).map((pt, i) => ({
        uid: `rblx_${i}_${Math.random().toString(36).slice(2, 6)}`,
        name: pt.name || `Part_${i + 1}`,
        kind: pt.shape === 'ball' ? 'gem_crystal' : 'arch_block',
        x: THREE.MathUtils.clamp(pt.pos?.[0] || 0, -56, 56),
        yOffset: Math.max(0, pt.pos?.[1] || 0),
        z: THREE.MathUtils.clamp(pt.pos?.[2] || 0, -56, 56),
        rotX: pt.rot?.[0] || 0,
        rotY: pt.rot?.[1] || 0,
        rotZ: pt.rot?.[2] || 0,
        scaleX: Math.max(0.2, (pt.size?.[0] || 2) / 3),
        scaleY: Math.max(0.2, (pt.size?.[1] || 2) / 3),
        scaleZ: Math.max(0.2, (pt.size?.[2] || 2) / 3),
        color: pt.color || '#ff9ecb',
        material: 'plastic',
        behavior: pt.isSpawn ? 'checkpoint' : 'platform',
        collidable: pt.canCollide !== false,
        castShadow: true,
      }));
      draftSpec.name = spec.name || 'Imported Roblox Place';
      draftSpec.objects = converted;
      open(draftSpec);
      showToast(`🎮 Converted ${converted.length} .RBLX parts directly into Studio Pro Explorer!`, 3800);
    } catch (err) { showToast(err.message || 'Could not import .rblx into Studio.'); }
  });

  document.getElementById('studio-play-btn')?.addEventListener('click', () => {
    closeVisualOnly();
    onPlayCustomPlace(normalizePlaceSpec(draftSpec));
  });

  document.getElementById('studio-exit-btn')?.addEventListener('click', () => {
    closeVisualOnly();
    onExitStudio();
  });

  // Multi-Target Surface Raycast (Objects -> Terrain -> Water -> Fallback Plane)
  const fallbackGroundPlane = new THREE.Plane(new THREE.Vector3(0, 1, 0), 0);
  const _planeHitPt = new THREE.Vector3();

  function raycastSurface(clientX, clientY, includeObjects = true) {
    const rect = canvas.getBoundingClientRect();
    const ndc = new THREE.Vector2(
      ((clientX - rect.left) / Math.max(1, rect.width)) * 2 - 1,
      -((clientY - rect.top) / Math.max(1, rect.height)) * 2 + 1
    );
    raycaster.setFromCamera(ndc, camera);

    const rd = getRoomData();
    if (!rd) return null;

    if (includeObjects && rd.objectsGroup && rd.objectsGroup.children.length > 0) {
      const objHits = raycaster.intersectObjects(rd.objectsGroup.children, true);
      if (objHits.length > 0) {
        let rootObj = objHits[0].object;
        while (rootObj && !rootObj.userData.placeObjectUid) rootObj = rootObj.parent;
        return {
          point: objHits[0].point.clone(),
          uid: rootObj?.userData?.placeObjectUid || null,
          kind: 'object',
        };
      }
    }

    if (rd.terrainMesh) {
      const tHits = raycaster.intersectObject(rd.terrainMesh, false);
      if (tHits.length > 0) {
        return { point: tHits[0].point.clone(), uid: null, kind: 'terrain' };
      }
    }

    if (raycaster.ray.intersectPlane(fallbackGroundPlane, _planeHitPt)) {
      return { point: _planeHitPt.clone(), uid: null, kind: 'plane' };
    }
    return null;
  }

  let isSculpting = false;
  let lastBrushHit = null;
  const downPos = new THREE.Vector2();

  canvas.addEventListener('pointerdown', (e) => {
    if (!studioOpen) return;
    downPos.set(e.clientX, e.clientY);
    if (gizmoDragging || transformCtrl.axis) return;

    if (e.button === 0 && activeTool === 'sculpt') {
      pushUndo();
      isSculpting = true;
      const hit = raycastSurface(e.clientX, e.clientY, false);
      if (hit) {
        lastBrushHit = hit.point.clone();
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

    if (activeTool === 'sculpt') {
      ghostGroup.visible = false;
      const hit = raycastSurface(e.clientX, e.clientY, false);
      if (hit) {
        brushCursor.visible = true;
        brushCursor.scale.setScalar(brushRadius);
        brushCursor.position.set(hit.point.x, hit.point.y + 0.12, hit.point.z);
        cursorMat.color.set(brushMode === 'paint' ? brushColor : '#ff3e96');
        if (isSculpting && (!lastBrushHit || hit.point.distanceTo(lastBrushHit) > 0.35)) {
          lastBrushHit = hit.point.clone();
          getRoomData()?.applyBrushStroke?.(hit.point.x, hit.point.z, {
            mode: brushMode,
            radius: brushRadius,
            strength: brushPower,
            colorHex: brushColor,
          });
        }
      } else {
        brushCursor.visible = false;
      }
      return;
    }

    brushCursor.visible = false;
    if (activeTool === 'place' && !gizmoDragging) {
      const hit = raycastSurface(e.clientX, e.clientY, true);
      if (hit) {
        const sx = snapVal(THREE.MathUtils.clamp(hit.point.x, -TERRAIN_SIZE / 2 + 1, TERRAIN_SIZE / 2 - 1));
        const sz = snapVal(THREE.MathUtils.clamp(hit.point.z, -TERRAIN_SIZE / 2 + 1, TERRAIN_SIZE / 2 - 1));
        const gy = hit.kind === 'object' ? hit.point.y : sampleTerrainHeight(draftSpec, sx, sz);
        ghostGroup.visible = true;
        ghostGroup.position.set(sx, gy + 0.02, sz);
        ghostGroup.rotation.y = ghostRotY;
      } else {
        ghostGroup.visible = false;
      }
    } else {
      ghostGroup.visible = false;
    }
  });

  window.addEventListener('pointerup', (e) => {
    if (!studioOpen) return;
    if (isSculpting) {
      isSculpting = false;
      lastBrushHit = null;
      return;
    }
    if (gizmoDragging || transformCtrl.axis) return;
    if (e.target !== canvas) return;
    if (e.button !== 0 || Math.hypot(e.clientX - downPos.x, e.clientY - downPos.y) > 8) return;

    if (activeTool === 'place') {
      const hit = raycastSurface(e.clientX, e.clientY, true);
      if (hit) {
        placeObjectAt(hit.point.x, hit.point.y, hit.point.z);
      }
      return;
    }

    // Select / Translate / Rotate / Scale mode -> pick object under cursor!
    const hit = raycastSurface(e.clientX, e.clientY, true);
    if (hit && hit.uid) {
      selectObject(hit.uid);
      if (activeTool === 'select') setTool('translate');
    } else {
      selectObject(null);
    }
  });

  // Studio Keyboard Shortcuts & Free-Fly Camera State
  const studioKeys = { w: false, a: false, s: false, d: false, up: false, down: false };
  window.addEventListener('keydown', (e) => {
    if (!studioOpen) return;
    if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

    const mod = e.ctrlKey || e.metaKey;
    if (mod && e.code === 'KeyZ') {
      e.preventDefault();
      if (e.shiftKey) redo();
      else undo();
      return;
    }
    if (mod && e.code === 'KeyY') {
      e.preventDefault();
      redo();
      return;
    }
    if (mod && e.code === 'KeyD') {
      e.preventDefault();
      duplicateSelected();
      return;
    }

    switch (e.code) {
      case 'Digit1': setTool('select'); break;
      case 'Digit2': setTool('translate'); break;
      case 'Digit3': setTool('rotate'); break;
      case 'Digit4': setTool('scale'); break;
      case 'Digit5': setTool('place'); refreshGhostPreview(); break;
      case 'Digit6': setTool('sculpt'); break;
      case 'KeyW': studioKeys.w = true; break;
      case 'KeyS': studioKeys.s = true; break;
      case 'KeyA': studioKeys.a = true; break;
      case 'KeyD': studioKeys.d = true; break;
      case 'Space': studioKeys.up = true; break;
      case 'KeyC': studioKeys.down = true; break;
      case 'KeyE':
        if (activeTool === 'place') {
          ghostRotY += Math.PI / 4;
          ghostGroup.rotation.y = ghostRotY;
        } else {
          setTool('rotate');
        }
        break;
      case 'KeyQ':
        setTool('select');
        break;
      case 'KeyR':
        if (activeTool === 'place') {
          ghostRotY += Math.PI / 6;
          ghostGroup.rotation.y = ghostRotY;
        } else {
          setTool('scale');
        }
        break;
      case 'KeyT':
        setTool('place');
        refreshGhostPreview();
        break;
      case 'KeyG':
        if (selectedObjUid) {
          mutateSelected((o) => { o.yOffset = 0; });
          updateSelectedObjInspector();
          showToast('Snapped to terrain height!', 1000);
        }
        break;
      case 'KeyF':
        focusSelected();
        break;
      case 'Delete':
      case 'Backspace':
        if (selectedObjUid) {
          e.preventDefault();
          deleteObjectByUid(selectedObjUid);
        }
        break;
    }
  });

  window.addEventListener('keyup', (e) => {
    if (e.code === 'KeyW') studioKeys.w = false;
    if (e.code === 'KeyS') studioKeys.s = false;
    if (e.code === 'KeyA') studioKeys.a = false;
    if (e.code === 'KeyD') studioKeys.d = false;
    if (e.code === 'Space') studioKeys.up = false;
    if (e.code === 'KeyC') studioKeys.down = false;
  });

  const _flyFwd = new THREE.Vector3();
  const _flyRight = new THREE.Vector3();
  function update(dt) {
    if (!studioOpen) return;
    if (!studioKeys.w && !studioKeys.s && !studioKeys.a && !studioKeys.d && !studioKeys.up && !studioKeys.down) return;
    const speed = 22 * dt;
    camera.getWorldDirection(_flyFwd);
    _flyFwd.y = 0;
    if (_flyFwd.lengthSq() > 0.001) _flyFwd.normalize();
    _flyRight.crossVectors(_flyFwd, camera.up).normalize();

    const move = new THREE.Vector3();
    if (studioKeys.w) move.addScaledVector(_flyFwd, speed);
    if (studioKeys.s) move.addScaledVector(_flyFwd, -speed);
    if (studioKeys.d) move.addScaledVector(_flyRight, speed);
    if (studioKeys.a) move.addScaledVector(_flyRight, -speed);
    if (studioKeys.up) move.y += speed;
    if (studioKeys.down) move.y -= speed;

    camera.position.add(move);
    controls.target.add(move);
  }

  function open(specToEdit = null) {
    studioOpen = true;
    document.body.classList.add('in-studio');
    if (specToEdit) draftSpec = normalizePlaceSpec(specToEdit);
    undoStack.length = 0;
    redoStack.length = 0;
    studioPageEl.classList.remove('hidden');
    onEnterStudio();
    controls.mouseButtons = {
      LEFT: null,
      MIDDLE: THREE.MOUSE.PAN,
      RIGHT: THREE.MOUSE.ROTATE,
    };
    controls.maxDistance = 120;
    controls.target.set(0, 0, 0);
    camera.position.set(0, 26, 36);
    renderPaintSwatches();
    renderPropChips();
    syncToolbarFromDraft();
    rebuildStudioWorld();
    refreshGhostPreview();
    studioGrid.visible = showGridOverlay;
    setTool('place');
    brushCursor.scale.setScalar(brushRadius);
    renderExplorerList();
  }

  function closeVisualOnly() {
    studioOpen = false;
    isSculpting = false;
    brushCursor.visible = false;
    ghostGroup.visible = false;
    studioGrid.visible = false;
    transformCtrl.detach();
    tcHelper.visible = false;
    document.body.classList.remove('in-studio');
    studioPageEl.classList.add('hidden');
    controls.mouseButtons = {
      LEFT: THREE.MOUSE.ROTATE,
      MIDDLE: THREE.MOUSE.DOLLY,
      RIGHT: THREE.MOUSE.PAN,
    };
  }

  function handleCoopSync(msg) {
    if (!coopSessionId || msg.coopId !== coopSessionId) return;
    if (msg.op === 'join') {
      showToast(`🤝 ${msg.fromName || 'Friend'} joined Studio Co-Op!`);
    } else if (msg.op === 'add' && msg.payload?.obj) {
      if (!draftSpec.objects.some((o) => o.uid === msg.payload.obj.uid)) {
        draftSpec.objects.push(msg.payload.obj);
        getRoomData()?.rebuildObjects?.();
        renderExplorerList();
      }
    } else if (msg.op === 'delete' && msg.payload?.uid) {
      draftSpec.objects = draftSpec.objects.filter((o) => o.uid !== msg.payload.uid);
      getRoomData()?.rebuildObjects?.();
      renderExplorerList();
    }
  }

  return {
    open,
    update,
    isOpen: () => studioOpen,
    refreshSavedPlacesList,
    handleCoopSync,
  };
}
