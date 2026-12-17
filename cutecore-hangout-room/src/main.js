import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { buildPlayerHouse, buildObbyCourse, getStarterFurnitureForAesthetic, AESTHETICS } from './room.js';
import { buildOutdoorPlace } from './worldBuilder.js';
import { getPlace } from './places.js';
import { RobloxAvatar } from './character.js';
import { CutePet } from './pet.js';
import { VoiceChatManager } from './voice.js';
import { MultiplayerClient } from './multiplayer.js';
import { DreamyMusicPlayer } from './audio.js';
import { MinigamesManager } from './minigames.js';
import { filterChatText } from './moderation.js';
import { setupUI } from './ui.js';
import { AccountClient } from './accountClient.js';
import { setupPlaceStudio } from './studioController.js';
import { buildCustomPlace, STUDIO_SKY_PRESETS, sampleTerrainHeight } from './placeDesigner.js';
import { parseRobloxUpload, buildRobloxPlace } from './robloxImporter.js';
import { updateSceneEnvironment } from './realisticMaterials.js';
import { ExtraFeaturesController } from './extraFeatures.js';
import { VehicleController, buildDrivableCarRig, registerDrivableVehicle } from './vehicles.js';
import { setupPetWorldController } from './petTradeUI.js';
import { setupCommunitySystems } from './communityHubUI.js';

const canvas = document.getElementById('scene-canvas');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  powerPreference: 'high-performance',
  preserveDrawingBuffer: false,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.25));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffc9df);
scene.fog = new THREE.FogExp2(0xffd0e3, 0.0085);

const camera = new THREE.PerspectiveCamera(52, window.innerWidth / window.innerHeight, 0.1, 1100);
camera.position.set(0, 4.2, 13.5);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxDistance = 24;
controls.minDistance = 2.2;
controls.maxPolarAngle = Math.PI * 0.485;
controls.minPolarAngle = 0.18;
controls.target.set(0, 1.3, 7.2);

// Sky Dome + Realistic Volumetric Clouds
let skyUniforms = null;
const skyClouds = [];
function createSkyDome() {
  const skyGeo = new THREE.SphereGeometry(680, 32, 24);
  skyUniforms = {
    topColor: { value: new THREE.Color(0x7cb5ff) },
    midColor: { value: new THREE.Color(0xffb8db) },
    horizonColor: { value: new THREE.Color(0xffe4c9) },
  };
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    depthWrite: false,
    fog: false,
    uniforms: skyUniforms,
    vertexShader: `
      varying vec3 vWorldPos;
      void main() {
        vec4 worldPosition = modelMatrix * vec4(position, 1.0);
        vWorldPos = worldPosition.xyz;
        gl_Position = projectionMatrix * viewMatrix * worldPosition;
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      varying vec3 vWorldPos;
      void main() {
        float h = normalize(vWorldPos).y;
        float t1 = smoothstep(-0.05, 0.22, h);
        float t2 = smoothstep(0.18, 0.72, h);
        vec3 col = mix(horizonColor, midColor, t1);
        col = mix(col, topColor, t2);
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  scene.add(new THREE.Mesh(skyGeo, skyMat));

  const sunDisc = new THREE.Mesh(
    new THREE.SphereGeometry(22, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xfff2de, fog: false })
  );
  sunDisc.position.set(-280, 120, -260);
  scene.add(sunDisc);

  const cloudMat = new THREE.MeshStandardMaterial({
    color: '#ffffff',
    emissive: '#fff6ee',
    emissiveIntensity: 0.22,
    roughness: 0.95,
    metalness: 0.0,
    transparent: true,
    opacity: 0.84,
    fog: false,
  });
  for (let i = 0; i < 16; i++) {
    const cg = new THREE.Group();
    const angle = (i / 16) * Math.PI * 2;
    const dist = 75 + (i % 4) * 32;
    cg.position.set(Math.cos(angle) * dist, 38 + (i % 3) * 9, Math.sin(angle) * dist);
    for (let p = 0; p < 4; p++) {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(4.5 + (p % 2) * 2.1, 10, 8), cloudMat);
      puff.position.set((p - 1.5) * 4.4, (p % 2) * 1.2, ((p * 3) % 2 - 0.5) * 2.2);
      puff.scale.set(1.5, 0.62, 1.15);
      cg.add(puff);
    }
    scene.add(cg);
    skyClouds.push({ group: cg, baseAngle: angle, dist, speed: 0.008 + (i % 3) * 0.004 });
  }
}
createSkyDome();

const ambientLight = new THREE.AmbientLight(0xffd8e8, 0.65);
scene.add(ambientLight);

const hemiLight = new THREE.HemisphereLight(0xffb8db, 0x98d99a, 0.92);
hemiLight.position.set(0, 28, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffe3cf, 1.85);
sunLight.position.set(-32, 28, -26);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(1024, 1024);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 140;
sunLight.shadow.camera.left = -42;
sunLight.shadow.camera.right = 42;
sunLight.shadow.camera.top = 42;
sunLight.shadow.camera.bottom = -42;
sunLight.shadow.bias = -0.0002;
sunLight.shadow.normalBias = 0.024;
scene.add(sunLight);
scene.add(sunLight.target);

function applyPlaceLighting(place) {
  scene.background.set(place.fogHex);
  scene.fog.color.set(place.fogHex);
  scene.fog.density = place.scenery === 'cyberpunk_city' ? 0.0065 : 0.0052;
  ambientLight.color.set(place.ambientHex);
  ambientLight.intensity = 0.68;
  hemiLight.color.set(place.skyMid);
  hemiLight.groundColor.set(place.groundColor);
  hemiLight.intensity = 0.95;
  sunLight.color.set(place.sunHex);
  sunLight.intensity = 1.85;
  skyUniforms.topColor.value.set(place.skyTop);
  skyUniforms.midColor.value.set(place.skyMid);
  skyUniforms.horizonColor.value.set(place.skyHorizon);
  updateSceneEnvironment(renderer, scene, {
    skyTop: place.skyTop,
    skyMid: place.skyMid,
    skyHorizon: place.skyHorizon,
    groundColor: place.groundColor,
  });
}

function applySkyPreset(skyId) {
  const preset = STUDIO_SKY_PRESETS.find((s) => s.id === skyId) || STUDIO_SKY_PRESETS[0];
  applyPlaceLighting({ ...preset, groundColor: '#8cd98e' });
}

function applyHouseLighting(mood) {
  const aes = AESTHETICS.find((a) => a.lighting === mood || a.id === mood) || AESTHETICS[0];
  scene.background.set(aes.bgHex);
  scene.fog.color.set(aes.fogHex);
  scene.fog.density = aes.fogDensity;
  ambientLight.color.set(aes.ambientHex);
  ambientLight.intensity = aes.ambientInt;
  hemiLight.color.set(aes.hemiSky);
  hemiLight.groundColor.set(aes.hemiGround);
  hemiLight.intensity = aes.hemiInt;
  sunLight.color.set(aes.sunHex);
  sunLight.intensity = aes.sunInt;
  skyUniforms.topColor.value.set(aes.skyTop);
  skyUniforms.midColor.value.set(aes.skyMid);
  skyUniforms.horizonColor.value.set(aes.skyHorizon);
  updateSceneEnvironment(renderer, scene, {
    skyTop: aes.skyTop,
    skyMid: aes.skyMid,
    skyHorizon: aes.skyHorizon,
    groundColor: aes.hemiGround,
  });
}

const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(Math.max(1, Math.floor(window.innerWidth / 2)), Math.max(1, Math.floor(window.innerHeight / 2))),
  0.22,
  0.45,
  0.90
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

function wireOutdoorCallbacks(rd) {
  if (!rd) return;
  rd.onBounce = () => musicPlayer.playSfx('bounce');
  rd.onBoost = () => {
    musicPlayer.playSfx('pop');
    if (ui) ui.showToast('⚡ Speed Boost!', 1200);
  };
  rd.onHazard = () => {
    musicPlayer.playSfx('miss');
    const sp = rd.getCheckpointPos ? rd.getCheckpointPos() : rd.spawnPos || [0, 1.5, 4];
    character.velocityY = 0;
    character.isGrounded = true;
    character.root.position.set(sp[0], sp[1], sp[2]);
    ui?.showToast('🔥 Respawned at checkpoint!', 1500);
  };
  rd.onFall = () => {
    musicPlayer.playSfx('miss');
    const sp = rd.getCheckpointPos ? rd.getCheckpointPos() : rd.spawnPos || [0, 1.5, 4];
    character.velocityY = 0;
    character.isGrounded = true;
    character.root.position.set(sp[0], sp[1], sp[2]);
  };
  rd.onCheckpoint = (idx, isFinish) => {
    if (rd.markCheckpoint && rd.markCheckpoint(idx)) {
      if (rd.setCheckpointPos) {
        const cp = rd.platforms?.find((p) => p.checkpointIndex === idx);
        if (cp) rd.setCheckpointPos([cp.x, cp.y + 0.15, cp.z]);
      }
      if (isFinish) {
        minigames?.addStars(10);
        musicPlayer.playSfx('win');
        ui?.showToast('🏆 Finished Roblox Stage! (+10 ★)');
      } else {
        minigames?.addStars(2);
        musicPlayer.playSfx('checkpoint');
        ui?.showToast(`🏁 Checkpoint ${idx} reached! (+2 ★)`, 1800);
      }
    }
  };
}

// Initial Outdoor World ('lobby'), Roblox Avatar & Pet
let roomData = buildOutdoorPlace(scene, 'lobby');
wireOutdoorCallbacks(roomData);
applyPlaceLighting(getPlace('lobby'));

let isHouseOwner = false;
let decorateMode = false;
let selectedFurnitureUid = null;

const randomTag = Math.floor(1000 + Math.random() * 9000);
const character = new RobloxAvatar(scene, { name: `Player_${randomTag}` });
character.root.position.set(0, 0, 7.2);

const localPet = new CutePet(scene, { species: 'bunny', color: '#ffc2df', name: 'Mochi' });
localPet.root.position.set(-0.8, 0, 6.8);

const musicPlayer = new DreamyMusicPlayer();
let vehicleCtrl = null;

// Backpack State (Fishing + Groceries)
const fishBag = [];
const groceryBag = [];
const FISH_TYPES = [
  { name: 'Sakura Koi', emoji: '🐟', stars: 3 },
  { name: 'Golden Carp', emoji: '🐠', stars: 4 },
  { name: 'River Salmon', emoji: '🍣', stars: 3 },
  { name: 'Pearl Clam', emoji: '🦪', stars: 5 },
  { name: 'Ocean Starfish', emoji: '⭐', stars: 4 },
  { name: 'Lucky Crab', emoji: '🦀', stars: 3 },
];

let fishingState = 'idle'; // 'idle' | 'waiting' | 'bite'
let fishingTimer = null;

// Camera Presets
let cameraMode = 'follow';
const prevCharPos = character.root.position.clone();

function applyCameraPreset(mode) {
  cameraMode = mode;
  if (mode === 'overview') {
    controls.target.set(0, 2.0, -4);
    camera.position.set(-20, 14, 22);
  } else if (mode === 'photobooth') {
    const pbc = roomData.photoBoothCenter || new THREE.Vector3(0, 0, 0);
    controls.target.set(pbc.x, pbc.y + 1.5, pbc.z);
    camera.position.set(pbc.x - 4.0, pbc.y + 3.2, pbc.z + 6.5);
  } else {
    const p = character.root.position;
    controls.target.set(p.x, p.y + 1.2, p.z);
    camera.position.set(p.x, p.y + 3.4, p.z + 5.6);
  }
}

let multiplayer = null;
let ui = null;
let minigames = null;
let placeStudio = null;
let petWorldCtrl = null;
let communityCtrl = null;
const accountClient = new AccountClient();
const hostedPlaceSpecCache = new Map();

function gatherAccountState() {
  return {
    displayName: character.displayName,
    avatar: character.getSerializableState(),
    pet: localPet.getSerializableState(),
    house: multiplayer?.myHouse || null,
    bag: {
      stars: minigames ? minigames.stars : 0,
      fishBag: fishBag.slice(0, 30),
      groceryBag: groceryBag.slice(0, 30),
      savedOutfits: ui ? ui.getSavedOutfits() : [],
      petBag: petWorldCtrl ? petWorldCtrl.getSerializablePetBag() : null,
      communityState: communityCtrl ? communityCtrl.getSerializableState() : null,
    },
  };
}

function applyRestoredAccount(acc) {
  if (!acc) return;
  if (acc.displayName) character.setDisplayName(acc.displayName);
  if (acc.avatar) character.applySerializableState(acc.avatar);
  if (acc.pet) localPet.applySerializableState(acc.pet);
  if (acc.bag && minigames) {
    const targetStars = Number(acc.bag.stars) || 0;
    if (targetStars !== minigames.stars) minigames.addStars(targetStars - minigames.stars);
    fishBag.length = 0;
    if (Array.isArray(acc.bag.fishBag)) fishBag.push(...acc.bag.fishBag);
    groceryBag.length = 0;
    if (Array.isArray(acc.bag.groceryBag)) groceryBag.push(...acc.bag.groceryBag);
    if (Array.isArray(acc.bag.savedOutfits) && ui) ui.setSavedOutfits(acc.bag.savedOutfits);
    if (acc.bag.petBag && petWorldCtrl) petWorldCtrl.applySerializablePetBag(acc.bag.petBag);
    if (acc.bag.communityState && communityCtrl) communityCtrl.applySerializableState(acc.bag.communityState);
    if (ui) ui.renderBag({ fishBag, groceryBag });
  }
  if (ui) {
    ui.refreshAvatarUI();
    ui.setAccountState(acc);
  }
  syncFlyUI();
  if (acc.house && ui) ui.setMyHouse(acc.house);
  if (multiplayer) {
    if (acc.house) multiplayer.myHouse = acc.house;
    multiplayer.sendAuthBind(accountClient.token);
    multiplayer.sendAvatarUpdate();
    multiplayer.sendPetUpdate();
  }
}

const voiceManager = new VoiceChatManager({
  localAvatar: character,
  sendSignal: (targetId, signal) => multiplayer && multiplayer.sendRtcSignal(targetId, signal),
  sendVoiceState: (enabled) => multiplayer && multiplayer.sendVoiceState(enabled),
  onVoiceUIUpdate: (v) => ui && ui.setVoiceUI(v),
  onError: (msg) => ui && ui.showToast(msg, 4500),
});

ui = setupUI({
  character,
  pet: localPet,
  musicPlayer,
  onCameraPresetChange: applyCameraPreset,
  onAvatarChanged: () => {
    if (multiplayer) multiplayer.sendAvatarUpdate();
    accountClient.queueSave({ displayName: character.displayName, avatar: character.getSerializableState(), bag: gatherAccountState().bag });
  },
  onPetChanged: () => {
    if (multiplayer) multiplayer.sendPetUpdate();
    accountClient.queueSave({ pet: localPet.getSerializableState() });
  },
  onSendChat: (text) => multiplayer && multiplayer.sendChat(text),
  onChatFilterChanged: (enabled) => {
    if (multiplayer) multiplayer.setChatFilterFn((t) => filterChatText(t, enabled));
  },
  onJoinServer: (serverId) => multiplayer && multiplayer.joinServer(serverId),
  onCreateServer: (name, aestheticId, mood) => multiplayer && multiplayer.createPublicServer(name, aestheticId, mood),
  onVisitMyHouse: () => switchLocalOrNetworkPlace('my_apartment'),
  onJoinHouseCode: (code) => multiplayer && multiplayer.joinHouseByCode(code),
  onUpdateHouseSettings: (settings) => multiplayer && multiplayer.updateHouseSettings(settings),
  onToggleDecorateMode: (enabled) => {
    decorateMode = enabled;
    if (!enabled) {
      selectedFurnitureUid = null;
      if (roomData.setSelectedUid) roomData.setSelectedUid(null);
      ui.setSelectedFurnitureVisible(false);
    }
  },
  onAddFurniture: (typeId) => {
    if (!roomData.isHouse || !isHouseOwner) return;
    const forward = new THREE.Vector3(Math.sin(character.facingAngle), 0, Math.cos(character.facingAngle));
    const px = THREE.MathUtils.clamp(character.root.position.x + forward.x * 1.8, roomData.bounds.minX + 0.6, roomData.bounds.maxX - 0.6);
    const pz = THREE.MathUtils.clamp(character.root.position.z + forward.z * 1.8, roomData.bounds.minZ + 0.6, roomData.bounds.maxZ - 0.6);
    const py = roomData.hasSecondFloor && character.root.position.y >= 2.1 ? (roomData.secondFloorY || 4.2) : 0;
    const uid = 'f_' + Math.random().toString(36).slice(2, 9);
    selectedFurnitureUid = uid;
    multiplayer.decorateHouse('add', { item: { uid, type: typeId, x: Number(px.toFixed(2)), y: py, z: Number(pz.toFixed(2)), rotY: 0 } });
    ui.setSelectedFurnitureVisible(true);
  },
  onRotateSelectedFurniture: () => {
    if (!selectedFurnitureUid || !roomData.getFurnitureItem) return;
    const item = roomData.getFurnitureItem(selectedFurnitureUid);
    if (!item) return;
    multiplayer.decorateHouse('update', {
      item: { uid: item.uid, x: item.x, z: item.z, rotY: Number(((item.rotY || 0) + Math.PI / 4).toFixed(3)) },
    });
  },
  onDeleteSelectedFurniture: () => {
    if (!selectedFurnitureUid) return;
    const uid = selectedFurnitureUid;
    selectedFurnitureUid = null;
    ui.setSelectedFurnitureVisible(false);
    multiplayer.decorateHouse('delete', { uid });
  },
  onDeselectFurniture: () => {
    selectedFurnitureUid = null;
    if (roomData.setSelectedUid) roomData.setSelectedUid(null);
    ui.setSelectedFurnitureVisible(false);
  },
  onToggleVoice: async () => {
    const enabled = await voiceManager.toggle();
    if (enabled && multiplayer) {
      for (const remoteId of multiplayer.remotePlayers.keys()) voiceManager.connectToPeer(remoteId);
    }
  },
  onJoinObby: () => multiplayer && multiplayer.joinServer('obby_sky'),
  onObbyRespawn: () => respawnAtObbyCheckpoint(),
  onObbyExit: () => multiplayer && multiplayer.joinLobby(),
  onBuyGrocery: (item) => {
    if (minigames.stars >= item.cost) {
      minigames.addStars(-item.cost);
    }
    groceryBag.unshift(item);
    character.setHeldItem('grocery');
    musicPlayer.playSfx('pop');
    ui.renderBag({ fishBag, groceryBag });
    ui.showToast(`Bought ${item.emoji} ${item.label}!`);
    accountClient.queueSave({ bag: gatherAccountState().bag });
  },
  onHoldGrocery: (item, idx) => {
    character.setHeldItem('grocery');
    character.triggerPose();
    musicPlayer.playSfx('pop');
    groceryBag.splice(idx, 1);
    ui.renderBag({ fishBag, groceryBag });
    ui.showToast(`Enjoyed ${item.emoji} ${item.label}!`);
    accountClient.queueSave({ bag: gatherAccountState().bag });
  },
  onOpenPlaceStudio: () => placeStudio && placeStudio.open(),
  onUploadRobloxPlace: async (file) => {
    try {
      ui.showToast(`Loading Roblox place "${file.name}"...`, 2200);
      const spec = await parseRobloxUpload(file);
      const info = `${spec.parts.length} parts${spec.prompts.length ? `, ${spec.prompts.length} prompts` : ''}`;
      try {
        const hosted = await accountClient.hostLivePlace(spec, character.displayName);
        spec.id = hosted.placeId;
        hostedPlaceSpecCache.set(hosted.serverId, spec);
        if (multiplayer && multiplayer.ws && multiplayer.ws.readyState === WebSocket.OPEN) {
          multiplayer.joinServer(hosted.serverId);
        } else {
          launchCustomOrRobloxPlace(spec, { roomId: hosted.serverId, serverName: `🎮 ${spec.name}`, isOwner: true });
        }
        placeStudio?.refreshSavedPlacesList();
        ui.showToast(`🎮 Live with friends! "${spec.name}" (${info}) — friends can join under Places!`, 4600);
      } catch {
        launchCustomOrRobloxPlace(spec);
        ui.showToast(`🎮 Loaded "${spec.name}" (${info}) locally!`, 3400);
      }
    } catch (err) {
      ui.showToast(err.message || 'Could not parse Roblox file.', 4600);
    }
  },
  onAuthLogin: async (username, password) => {
    const acc = await accountClient.login({ username, password });
    applyRestoredAccount(acc);
    ui.showToast(`Welcome back, ${acc.displayName}! Loaded your account from server.`);
    placeStudio?.refreshSavedPlacesList();
  },
  onAuthRegister: async (username, password) => {
    const acc = await accountClient.register({
      username,
      password,
      initialState: gatherAccountState(),
    });
    applyRestoredAccount(acc);
    ui.showToast(`Created server account for ${acc.displayName}! All saves stored on server.`);
    placeStudio?.refreshSavedPlacesList();
  },
  onAuthLogout: () => {
    accountClient.logout();
    ui.setAccountState(null);
    if (multiplayer) multiplayer.sendAuthBind(null);
    ui.showToast('Signed out.');
  },
  onAccountSaveNow: async () => {
    accountClient.queueSave(gatherAccountState());
    await accountClient.flushSave();
    ui.showToast('Saved avatar, apartment, stars & places!');
  },
  onRefreshAccountModal: () => {
    // Initial server storage status fetched after first frame renders
queueMicrotask(() => refreshAccountServerUI());
  },
});

async function refreshAccountServerUI() {
  const statusEl = document.getElementById('account-storage-status');
  const urlInput = document.getElementById('account-server-url-input');
  if (urlInput && document.activeElement !== urlInput) {
    urlInput.value = accountClient.getServerUrl();
  }
  if (!statusEl) return;
  try {
    const st = await accountClient.getStorageStatus();
    if (st.mode === 'cloud_sync') {
      statusEl.textContent = `☁️ Cloud DB Sync (${st.cloudProvider}) • ${st.accountCount ?? 0} server accounts`
        + (st.lastCloudError ? ` • Warning: ${st.lastCloudError}` : '');
    } else if (st.mode === 'persistent_disk') {
      statusEl.textContent = `💾 Persistent Server Disk • ${st.accountCount ?? 0} server accounts (${st.dbPath})`;
    } else {
      statusEl.textContent = `🖥️ Server SQLite • ${st.accountCount ?? 0} server accounts (${st.dbPath})`;
    }
  } catch (err) {
    statusEl.textContent = '⚠️ Could not reach account server — check Central Server URL below.';
  }
}

document.getElementById('account-server-url-btn')?.addEventListener('click', async () => {
  const input = document.getElementById('account-server-url-input');
  const nextUrl = accountClient.setServerUrl(input?.value || '');
  if (input) input.value = nextUrl;
  ui.showToast(nextUrl ? `Connected to server: ${nextUrl}` : 'Using same-origin server');
  // Initial server storage status fetched after first frame renders
queueMicrotask(() => refreshAccountServerUI());
  if (typeof multiplayer?.connect === 'function') multiplayer.connect();
  const acc = await accountClient.restoreSession().catch(() => null);
  if (acc) applyRestoredAccount(acc);
  else ui.setAccountState(null);
});

document.getElementById('account-export-btn')?.addEventListener('click', async () => {
  if (!accountClient.isSignedIn()) {
    ui.showToast('Sign in first to export your server account backup!');
    return;
  }
  try {
    const data = await accountClient.exportAccountBackup();
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const a = document.createElement('a');
    a.href = URL.createObjectURL(blob);
    a.download = `cozyverse-account-${accountClient.user?.username || 'backup'}.json`;
    a.click();
    URL.revokeObjectURL(a.href);
    ui.showToast('Exported account backup JSON from server!');
  } catch (err) {
    ui.showToast(err.message || 'Could not export account backup');
  }
});

const accountImportFileInput = document.getElementById('account-import-file');
document.getElementById('account-import-btn')?.addEventListener('click', () => {
  accountImportFileInput?.click();
});
accountImportFileInput?.addEventListener('change', async (e) => {
  const file = e.target.files?.[0];
  e.target.value = '';
  if (!file) return;
  try {
    const parsed = JSON.parse(await file.text());
    const password = accountClient.isSignedIn()
      ? ''
      : (window.prompt('Enter password to set or verify for this account on the server (leave blank if not changing password):', '') || '');
    const acc = await accountClient.importAccountBackup(parsed, password);
    if (acc) {
      applyRestoredAccount(acc);
      ui.setAccountState(acc);
      // Initial server storage status fetched after first frame renders
queueMicrotask(() => refreshAccountServerUI());
      ui.showToast(`Restored "${acc.username}" onto the server!`);
    }
  } catch (err) {
    ui.showToast(err.message || 'Could not restore account backup onto server');
  }
});

// Initial server storage status fetched after first frame renders
queueMicrotask(() => refreshAccountServerUI());

minigames = new MinigamesManager({
  musicPlayer,
  onStarsChange: (n) => {
    ui.setStarsCount(n);
    accountClient.queueSave({ bag: gatherAccountState().bag });
  },
});
ui.renderBag({ fishBag, groceryBag });

vehicleCtrl = new VehicleController({
  character,
  musicPlayer,
  ui,
  camera,
  controls,
});

function spawnPlayerCar() {
  if (!roomData || roomData.isHouse) {
    ui?.showToast('Head outside to spawn & drive a car!', 2000);
    return;
  }
  if (vehicleCtrl.isDriving()) vehicleCtrl.exitVehicle();
  const colors = ['#ff5eb8', '#5ec8f2', '#f5cd30', '#4cb87a', '#9a70ff', '#ff705e'];
  const col = colors[Math.floor(Math.random() * colors.length)];
  const p = character.root.position;
  const rotY = character.facingAngle;
  const cx = THREE.MathUtils.clamp(p.x + Math.sin(rotY) * 3.8, (roomData.bounds?.minX || -42) + 2, (roomData.bounds?.maxX || 42) - 2);
  const cz = THREE.MathUtils.clamp(p.z + Math.cos(rotY) * 3.8, (roomData.bounds?.minZ || -42) + 2, (roomData.bounds?.maxZ || 42) - 2);
  const gy = roomData.groundHeightAt ? roomData.groundHeightAt(cx, cz) : 0;
  const rig = buildDrivableCarRig({ color: col, label: 'Custom Cruiser', isSport: Math.random() > 0.5 });
  roomData.group.add(rig.group);
  const collider = { x: cx, z: cz, radius: 1.95 };
  roomData.colliders.push(collider);
  const veh = registerDrivableVehicle(roomData, rig, { x: cx, z: cz, rotY, collider, baseY: gy });
  vehicleCtrl.enterVehicle(veh);
}

document.getElementById('spawn-car-btn')?.addEventListener('click', (e) => {
  e.stopPropagation();
  spawnPlayerCar();
});
document.getElementById('vehicle-horn-btn')?.addEventListener('click', () => vehicleCtrl?.honkHorn());
document.getElementById('vehicle-lights-btn')?.addEventListener('click', () => vehicleCtrl?.toggleHeadlights());
document.getElementById('vehicle-exit-btn')?.addEventListener('click', () => vehicleCtrl?.exitVehicle());

let obbyCheckpoint = 0;
let obbyStartTime = performance.now();
let obbyFinishSec = null;

function respawnAtObbyCheckpoint() {
  if (!roomData.isObby || !roomData.checkpoints) return;
  const cp = roomData.checkpoints.find((c) => c.index === obbyCheckpoint) || roomData.checkpoints[0];
  character.velocityY = 0;
  character.isGrounded = true;
  if (cp) character.root.position.set(cp.x, cp.y + 0.1, cp.z);
  else character.root.position.set(0, 0.2, 0);
}

const obbyCallbacks = {
  onJump: () => {},
  onBounce: () => musicPlayer.playSfx('bounce'),
  onCheckpoint: (idx, isFinish) => {
    if (idx > obbyCheckpoint) {
      obbyCheckpoint = idx;
      const cp = roomData.checkpoints && roomData.checkpoints.find((c) => c.index === idx);
      if (cp && cp.padMat) cp.padMat.emissive.setHex(0x66f2b2);
      if (isFinish && obbyFinishSec === null) {
        obbyFinishSec = (performance.now() - obbyStartTime) / 1000;
        minigames.addStars(10);
        musicPlayer.playSfx('win');
        ui.showToast(`Obby Complete in ${obbyFinishSec.toFixed(1)}s! +10 Stars!`);
      } else {
        musicPlayer.playSfx('checkpoint');
        ui.showToast(`Checkpoint ${idx} / 6 reached!`);
      }
    }
  },
  onHazard: () => { musicPlayer.playSfx('miss'); respawnAtObbyCheckpoint(); },
  onFall: () => { musicPlayer.playSfx('miss'); respawnAtObbyCheckpoint(); },
};

function stopFishing() {
  if (fishingTimer) {
    clearTimeout(fishingTimer);
    fishingTimer = null;
  }
  fishingState = 'idle';
  if (character.heldItemType === 'fishing_rod') character.setHeldItem(null);
}

function handleFishingAction() {
  if (fishingState === 'idle') {
    fishingState = 'waiting';
    character.setHeldItem('fishing_rod');
    musicPlayer.playSfx('pop');
    ui.showToast('Cast your line! Waiting for a bite...', 2200);
    const delay = 1500 + Math.random() * 1600;
    fishingTimer = window.setTimeout(() => {
      fishingState = 'bite';
      musicPlayer.playSfx('checkpoint');
      ui.showToast('🐟 BITE!! Press E to Reel In!', 2500);
    }, delay);
  } else if (fishingState === 'waiting') {
    stopFishing();
    ui.showToast('Reeled in early.', 1500);
  } else if (fishingState === 'bite') {
    const caught = FISH_TYPES[Math.floor(Math.random() * FISH_TYPES.length)];
    fishBag.unshift(caught);
    minigames.addStars(caught.stars);
    musicPlayer.playSfx('win');
    ui.renderBag({ fishBag, groceryBag });
    ui.showToast(`Caught ${caught.emoji} ${caught.name}! (+${caught.stars} ★)`);
    accountClient.queueSave({ bag: gatherAccountState().bag });
    stopFishing();
  }
}

multiplayer = new MultiplayerClient({
  scene,
  localAvatar: character,
  localPet,
  getRoomData: () => roomData,
  getAuthToken: () => accountClient.token,
  voiceManager,
  chatFilterFn: (t) => filterChatText(t, ui.isModerationEnabled()),
  onStatusChange: (status) => ui.setNetworkStatus(status),
  onChatMessage: (sender, text, isSystem) => ui.addChatMessage(sender, text, isSystem),
  onMyHouseSync: (house) => {
    ui.setMyHouse(house);
  },
  onServersUpdated: (servers, currentRoomId) => {
    ui.setServersList(servers, currentRoomId);
  },
  onPetTradeOffer: (msg) => petWorldCtrl?.handleIncomingTradeOffer(msg),
  onPetTradeAccept: (msg) => petWorldCtrl?.handleTradeAccepted(msg),
  onPetTradeDecline: (msg) => petWorldCtrl?.handleTradeDeclined(msg),
  onConcertFx: (msg) => {
    roomData?.triggerConcertFx?.(msg.fxKind, msg.value);
    ui.showToast(`🎤 ${msg.senderName} triggered ${msg.fxKind}!`, 1800);
  },
  onStreetDoorbell: (msg) => {
    musicPlayer?.playSfx('checkpoint');
    ui.showToast(`🔔 ${msg.fromName} rang Lot #${msg.lotNum} doorbell!`, 2600);
  },
  onStudioCoopSync: (msg) => placeStudio?.handleCoopSync?.(msg),
  onStarsEarned: (msg) => {
    if (msg.delta) minigames.addStars(msg.delta);
    if (msg.reason) ui.showToast(`⭐ +${msg.delta} Stars: ${msg.reason}`, 3200);
  },
  onRadioBroadcast: (msg) => {
    if (typeof msg.trackIdx === 'number') musicPlayer?.setTrack?.(msg.trackIdx);
    ui.showToast(`📻 DJ ${msg.senderName} is playing: ${msg.trackTitle || 'New Track'}!`, 2600);
  },
  onWorldBossUpdate: (msg) => communityCtrl?.handleWorldBossUpdate?.(msg),
  onPartyWarp: (msg) => {
    if (msg.roomId) switchLocalOrNetworkPlace(msg.roomId);
    ui.showToast(`🚩 Party Leader ${msg.senderName} warped squad!`, 2600);
  },
  onHostKicked: (msg) => {
    switchLocalOrNetworkPlace('lobby');
    ui.showToast(`🚫 ${msg.reason || 'Removed to Grand Lobby.'}`, 3800);
  },
  onJoinError: (msg) => ui.showToast(msg, 3800),
  onRoomChanged: ({ roomId, serverInfo, house, isOwner }) => {
    vehicleCtrl?.exitVehicle();
    stopFishing();
    character.standUp();
    roomData.dispose();
    selectedFurnitureUid = null;
    decorateMode = false;
    ui.setSelectedFurnitureVisible(false);

    if (!house) {
      isHouseOwner = false;
      const placeObj = getPlace(roomId);
      const isObby = Boolean(placeObj && placeObj.isObby) || roomId.startsWith('obby_') || Boolean(serverInfo && serverInfo.isObby);
      if (isObby) {
        roomData = buildObbyCourse(scene, placeObj);
        obbyCheckpoint = 0;
        obbyStartTime = performance.now();
        obbyFinishSec = null;
        character.root.position.set(0, 0.2, 0);
        localPet.root.position.set(-0.8, 0.2, -0.4);
        ui.setObbyHudVisible(true);
        applyPlaceLighting(placeObj || getPlace('obby_sky'));
      } else if (serverInfo && serverInfo.isCustomPlace && serverInfo.customPlaceId) {
        const cached = hostedPlaceSpecCache.get(roomId);
        if (cached) {
          launchCustomOrRobloxPlace(cached, {
            roomId,
            serverName: serverInfo.name,
            isOwner: true,
          });
        } else {
          roomData = buildCustomPlace(scene, null);
          ui.setObbyHudVisible(false);
          accountClient.getPlace(serverInfo.customPlaceId).then((customSpec) => {
            hostedPlaceSpecCache.set(roomId, customSpec);
            launchCustomOrRobloxPlace(customSpec, {
              roomId,
              serverName: serverInfo.name,
              isOwner: false,
            });
          }).catch(() => {});
        }
      } else {
        const placeObj = getPlace(roomId);
        roomData = buildOutdoorPlace(scene, roomId);
        wireOutdoorCallbacks(roomData);
        communityCtrl?.noteWorldVisit(roomId);
        communityCtrl?.updateIslandCropsInWorld();
        character.root.position.set(0, 0, 7.2);
        localPet.root.position.set(-0.8, 0, 6.8);
        ui.setObbyHudVisible(false);
        applyPlaceLighting(placeObj);
      }
      ui.showToast(`Entered ${(serverInfo && serverInfo.name) || roomId}!`);
    } else {
      isHouseOwner = Boolean(isOwner);
      roomData = buildPlayerHouse(scene, house);
      ui.setObbyHudVisible(false);
      applyHouseLighting((house.theme && house.theme.lighting) || 'sunset');
      character.root.position.set(0, 0, 6.2);
      character.velocityY = 0;
      character.isGrounded = true;
      localPet.root.position.set(-0.8, 0, 5.8);
      ui.showToast(`Entered ${house.ownerName}'s Apartment (${house.code})`);
    }
    character.facingAngle = Math.PI;
    character.root.rotation.y = Math.PI;
    ui.setRoomUI({ roomId, serverInfo, house, isOwner });
    applyCameraPreset('follow');
    ui.setActiveCamPreset('follow');
  },
  onHouseUpdated: (house) => {
    if (roomData.isHouse && house && roomData.houseCode === house.code) {
      if (house.theme?.layout && roomData.layout !== house.theme.layout) {
        roomData.dispose();
        roomData = buildPlayerHouse(scene, house);
        applyHouseLighting((house.theme && house.theme.lighting) || 'sunset');
        selectedFurnitureUid = null;
        ui.setSelectedFurnitureVisible(false);
        if (character.root.position.y > 1 && !roomData.hasSecondFloor) {
          character.root.position.set(0, 0, 6.2);
          character.velocityY = 0;
          character.isGrounded = true;
          localPet.root.position.set(-0.8, 0, 5.8);
        }
        ui.setRoomUI({ roomId: `house:${house.code}`, serverInfo: null, house, isOwner: isHouseOwner });
        applyCameraPreset('follow');
        return;
      }
      if (house.theme && roomData.applyTheme) {
        roomData.applyTheme(house.theme);
        applyHouseLighting(house.theme.lighting || 'sunset');
      }
      if (Array.isArray(house.furniture) && roomData.rebuildFurniture) {
        character.standUp();
        roomData.rebuildFurniture(house.furniture);
        if (selectedFurnitureUid && roomData.setSelectedUid) roomData.setSelectedUid(selectedFurnitureUid);
      }
    }
  },
  onHouseFurniture: (furniture) => {
    if (roomData.isHouse && roomData.rebuildFurniture) {
      character.standUp();
      roomData.rebuildFurniture(furniture);
      if (selectedFurnitureUid && roomData.setSelectedUid) roomData.setSelectedUid(selectedFurnitureUid);
    }
  },
});

// Input Handling + Mobile Touch Controls
const input = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
  flyDown: false,
  analogX: 0,
  analogY: 0,
};

// Gamepad / Controller Support (Xbox, PlayStation, Switch Pro, USB/Bluetooth)
const gpInput = { analogX: 0, analogY: 0, jump: false, flyDown: false, sprint: false };
const gpPrevButtons = new Map();
const _gpOffset = new THREE.Vector3();
const _gpSpherical = new THREE.Spherical();

window.addEventListener('gamepadconnected', (e) => {
  ui?.showToast(`🎮 Controller connected: ${(e.gamepad?.id || 'Gamepad').slice(0, 32)}`, 3200);
});
window.addEventListener('gamepaddisconnected', () => {
  gpInput.analogX = 0;
  gpInput.analogY = 0;
  gpInput.jump = false;
  gpInput.flyDown = false;
  gpInput.sprint = false;
  ui?.showToast('🎮 Controller disconnected.', 2200);
});

function pollGamepad(dt, inStudio) {
  gpInput.analogX = 0;
  gpInput.analogY = 0;
  gpInput.jump = false;
  gpInput.flyDown = false;
  gpInput.sprint = false;

  const pads = navigator.getGamepads ? navigator.getGamepads() : [];
  const gp = Array.from(pads || []).find((p) => p && p.connected);
  if (!gp) return;

  const deadzone = (v, dz = 0.16) => (Math.abs(v) < dz ? 0 : (v - Math.sign(v) * dz) / (1 - dz));
  let lx = deadzone(gp.axes[0] || 0);
  let ly = deadzone(gp.axes[1] || 0);
  if (gp.buttons[12]?.pressed) ly = -1; // D-pad Up
  if (gp.buttons[13]?.pressed) ly = 1;  // D-pad Down
  if (gp.buttons[14]?.pressed) lx = -1; // D-pad Left
  if (gp.buttons[15]?.pressed) lx = 1;  // D-pad Right
  gpInput.analogX = THREE.MathUtils.clamp(lx, -1, 1);
  gpInput.analogY = THREE.MathUtils.clamp(ly, -1, 1);

  // Right Stick Camera Orbit
  const rx = deadzone(gp.axes[2] || 0, 0.16);
  const ry = deadzone(gp.axes[3] || 0, 0.16);
  if (Math.abs(rx) > 0.01 || Math.abs(ry) > 0.01) {
    _gpOffset.copy(camera.position).sub(controls.target);
    _gpSpherical.setFromVector3(_gpOffset);
    _gpSpherical.theta -= rx * dt * 2.4;
    _gpSpherical.phi = THREE.MathUtils.clamp(_gpSpherical.phi + ry * dt * 1.7, 0.2, Math.PI * 0.475);
    _gpOffset.setFromSpherical(_gpSpherical);
    camera.position.copy(controls.target).add(_gpOffset);
  }

  if (inStudio) return;

  const wasPressed = (idx) => {
    const cur = Boolean(gp.buttons[idx]?.pressed);
    const prev = Boolean(gpPrevButtons.get(idx));
    gpPrevButtons.set(idx, cur);
    return cur && !prev;
  };

  const aPressed = Boolean(gp.buttons[0]?.pressed);
  gpInput.jump = aPressed;
  gpInput.flyDown = Boolean(gp.buttons[1]?.pressed && character.isFlying);
  if (aPressed && character.seatedOn) character.standUp();
  if (wasPressed(1) && character.seatedOn) character.standUp();
  if (wasPressed(2)) triggerPrimaryAction(); // X / Square -> Interact
  if (wasPressed(3)) character.triggerPose(); // Y / Triangle -> Pose
  if (wasPressed(9)) takeSnapshot(); // Start / Options -> Photo

  gpInput.sprint = Boolean(
    gp.buttons[4]?.pressed ||
    gp.buttons[5]?.pressed ||
    gp.buttons[6]?.pressed ||
    gp.buttons[7]?.pressed ||
    gp.buttons[10]?.pressed
  );
  // Snapshot remaining button edge states cleanly
  gp.buttons.forEach((b, idx) => {
    if (![1, 2, 3, 9].includes(idx)) gpPrevButtons.set(idx, Boolean(b?.pressed));
  });
}

const mobileControlsEl = document.getElementById('mobile-controls');
const toggleMobileBtn = document.getElementById('toggle-mobile-btn');
const joystickEl = document.getElementById('touch-joystick');
const joystickKnobEl = document.getElementById('joystick-knob');
const touchJumpBtn = document.getElementById('touch-jump-btn');
const touchSprintBtn = document.getElementById('touch-sprint-btn');
const touchSitBtn = document.getElementById('touch-sit-btn');
const touchPoseBtn = document.getElementById('touch-pose-btn');
const flyToggleBtn = document.getElementById('fly-toggle-btn');
const touchFlyBtn = document.getElementById('touch-fly-btn');
const touchFlyDownBtn = document.getElementById('touch-flydown-btn');

function syncFlyUI() {
  const flying = Boolean(character?.isFlying);
  flyToggleBtn?.classList.toggle('active', flying);
  touchFlyBtn?.classList.toggle('active', flying);
  touchFlyDownBtn?.classList.toggle('hidden', !flying);
  if (touchJumpBtn) {
    touchJumpBtn.innerHTML = flying ? '&#11014; Up' : '&#11014; Jump';
  }
}

function toggleFly(forceState) {
  const next = typeof forceState === 'boolean' ? forceState : !character.isFlying;
  character.setFlying(next);
  if (!character.isFlying) input.flyDown = false;
  syncFlyUI();
  if (multiplayer) multiplayer.sendAvatarUpdate();
  musicPlayer?.playSfx('pop');
  ui?.showToast(
    character.isFlying
      ? '🪽 Wings equipped! Space / A to ascend • C / Q / B to descend'
      : '🪽 Landed & tucked wings.',
    2800
  );
}

let mobileControlsOn =
  window.matchMedia('(pointer: coarse)').matches ||
  'ontouchstart' in window ||
  window.innerWidth <= 840;

function syncMobileControlsUI() {
  mobileControlsEl.classList.toggle('hidden', !mobileControlsOn);
  toggleMobileBtn.classList.toggle('active', mobileControlsOn);
}
syncMobileControlsUI();

toggleMobileBtn.addEventListener('click', () => {
  mobileControlsOn = !mobileControlsOn;
  if (!mobileControlsOn) {
    input.analogX = 0;
    input.analogY = 0;
    joystickKnobEl.style.transform = 'translate(0px, 0px)';
  }
  syncMobileControlsUI();
});

let joyPointerId = null;
const maxJoyRadius = 38;
function updateJoystickFromPointer(clientX, clientY) {
  const rect = joystickEl.getBoundingClientRect();
  const cx = rect.left + rect.width / 2;
  const cy = rect.top + rect.height / 2;
  let dx = clientX - cx;
  let dy = clientY - cy;
  const dist = Math.hypot(dx, dy);
  if (dist > maxJoyRadius) {
    dx = (dx / dist) * maxJoyRadius;
    dy = (dy / dist) * maxJoyRadius;
  }
  joystickKnobEl.style.transform = `translate(${dx}px, ${dy}px)`;
  input.analogX = dx / maxJoyRadius;
  input.analogY = dy / maxJoyRadius;
}

joystickEl.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  joyPointerId = e.pointerId;
  joystickEl.setPointerCapture(e.pointerId);
  updateJoystickFromPointer(e.clientX, e.clientY);
});
joystickEl.addEventListener('pointermove', (e) => {
  if (e.pointerId !== joyPointerId) return;
  e.preventDefault();
  e.stopPropagation();
  updateJoystickFromPointer(e.clientX, e.clientY);
});
function releaseJoystick(e) {
  if (e.pointerId !== joyPointerId) return;
  joyPointerId = null;
  input.analogX = 0;
  input.analogY = 0;
  joystickKnobEl.style.transform = 'translate(0px, 0px)';
}
joystickEl.addEventListener('pointerup', releaseJoystick);
joystickEl.addEventListener('pointercancel', releaseJoystick);

touchJumpBtn.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  input.jump = true;
  if (character.seatedOn) character.standUp();
});
touchJumpBtn.addEventListener('pointerup', () => { input.jump = false; });
touchJumpBtn.addEventListener('pointercancel', () => { input.jump = false; });

touchSprintBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  input.sprint = !input.sprint;
  touchSprintBtn.classList.toggle('active', input.sprint);
});

function findNearestZone(list) {
  if (!Array.isArray(list)) return null;
  const p = character.root.position;
  for (const z of list) {
    if (Math.hypot(p.x - z.x, p.z - z.z) <= z.radius) return z;
  }
  return null;
}

function findNearestSeat(maxDist = 1.9) {
  let nearest = null;
  let bestDist = maxDist;
  const p = character.root.position;
  for (const seat of roomData.seats) {
    if (Math.abs(p.y - (seat.seatPos.y - 0.6)) > 1.85) continue;
    const d = Math.hypot(p.x - seat.seatPos.x, p.z - seat.seatPos.z);
    if (d < bestDist) {
      bestDist = d;
      nearest = seat;
    }
  }
  return nearest;
}

function handleWorldAction(zone) {
  if (zone.kind === 'drive_vehicle' && zone.vehicleRef) {
    vehicleCtrl?.enterVehicle(zone.vehicleRef);
    return;
  }
  if (communityCtrl?.handleWorldZone(zone)) return;
  const now = performance.now();
  const cooldownMs = (zone.cooldownSec || 4) * 1000;
  const elapsedSince = now - (zone.lastUsedAt || -999999);
  if (elapsedSince < cooldownMs) {
    const rem = Math.ceil((cooldownMs - elapsedSince) / 1000);
    ui.showToast(`Ready in ${rem}s!`, 1300);
    return;
  }
  zone.lastUsedAt = now;
  const res = zone.onTrigger ? zone.onTrigger() : {};
  if (res.openMinigames) {
    minigames.modal.classList.remove('hidden');
    minigames.showMenu();
    musicPlayer.playSfx(res.sfx || 'pop');
    return;
  }
  if (res.rewardStars) minigames.addStars(res.rewardStars);
  if (res.holdItem) character.setHeldItem(res.holdItem);
  if (res.bagItem) {
    groceryBag.unshift(res.bagItem);
    ui.renderBag({ fishBag, groceryBag });
  }
  if (res.pose) character.triggerPose();
  musicPlayer.playSfx(res.sfx || 'pop');
  if (res.toast) ui.showToast(res.toast);
}

function triggerPrimaryAction() {
  if (communityCtrl?.completeCurrentJobStep?.()) {
    return;
  }
  if (vehicleCtrl?.isDriving()) {
    vehicleCtrl.exitVehicle();
    return;
  }
  if (character.seatedOn) {
    character.standUp();
    return;
  }
  const fishZone = findNearestZone(roomData.fishingSpots);
  if (fishZone) {
    handleFishingAction();
    return;
  }
  const actionZone = findNearestZone(roomData.actionZones);
  if (actionZone) {
    handleWorldAction(actionZone);
    return;
  }
  const shopZone = findNearestZone(roomData.groceryZones);
  if (shopZone) {
    ui.openGroceryModal(minigames.stars);
    return;
  }
  const aptZone = findNearestZone(roomData.apartmentZones);
  if (aptZone) {
    ui.openApartmentsTab();
    return;
  }
  const seat = findNearestSeat();
  if (seat) character.sitOn(seat);
}

touchSitBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  triggerPrimaryAction();
});

touchPoseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  character.triggerPose();
});

flyToggleBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleFly();
});

touchFlyBtn?.addEventListener('click', (e) => {
  e.stopPropagation();
  toggleFly();
});

touchFlyDownBtn?.addEventListener('pointerdown', (e) => {
  e.preventDefault();
  e.stopPropagation();
  if (character.isFlying) input.flyDown = true;
});
touchFlyDownBtn?.addEventListener('pointerup', () => { input.flyDown = false; });
touchFlyDownBtn?.addEventListener('pointercancel', () => { input.flyDown = false; });
syncFlyUI();

function takeSnapshot() {
  character.triggerPose();
  window.setTimeout(() => {
    composer.render();
    ui.showPolaroid(canvas.toDataURL('image/png'));
  }, 160);
}

character.setChatFilterFn((t) => filterChatText(t, ui.isModerationEnabled()));

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;
  if (placeStudio && placeStudio.isOpen()) return;

  switch (e.code) {
    case 'KeyW':
    case 'ArrowUp':
      input.forward = true;
      break;
    case 'KeyS':
    case 'ArrowDown':
      input.backward = true;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = true;
      break;
    case 'KeyD':
    case 'ArrowRight':
      input.right = true;
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
      input.sprint = true;
      break;
    case 'Space':
      if (vehicleCtrl?.isDriving()) {
        vehicleCtrl.exitVehicle();
      } else {
        input.jump = true;
        if (character.seatedOn) character.standUp();
      }
      e.preventDefault();
      break;
    case 'KeyM':
      communityCtrl?.toggleMap?.();
      break;
    case 'KeyH':
      if (vehicleCtrl?.isDriving()) vehicleCtrl.honkHorn();
      break;
    case 'KeyL':
      if (vehicleCtrl?.isDriving()) vehicleCtrl.toggleHeadlights();
      break;
    case 'KeyF':
      toggleFly();
      break;
    case 'KeyC':
    case 'KeyQ':
    case 'ControlLeft':
      if (character.isFlying) input.flyDown = true;
      break;
    case 'KeyE':
      triggerPrimaryAction();
      break;
    case 'KeyP':
      takeSnapshot();
      break;
    case 'KeyR': {
      if (decorateMode && selectedFurnitureUid && roomData.getFurnitureItem) {
        const item = roomData.getFurnitureItem(selectedFurnitureUid);
        if (item) {
          multiplayer.decorateHouse('update', {
            item: { uid: item.uid, x: item.x, z: item.z, rotY: Number(((item.rotY || 0) + Math.PI / 4).toFixed(3)) },
          });
        }
      }
      break;
    }
  }
});

window.addEventListener('keyup', (e) => {
  switch (e.code) {
    case 'KeyW':
    case 'ArrowUp':
      input.forward = false;
      break;
    case 'KeyS':
    case 'ArrowDown':
      input.backward = false;
      break;
    case 'KeyA':
    case 'ArrowLeft':
      input.left = false;
      break;
    case 'KeyD':
    case 'ArrowRight':
      input.right = false;
      break;
    case 'ShiftLeft':
    case 'ShiftRight':
      input.sprint = false;
      break;
    case 'Space':
      input.jump = false;
      break;
    case 'KeyC':
    case 'KeyQ':
    case 'ControlLeft':
      input.flyDown = false;
      break;
  }
});

// Pointer Click: Decorate Furniture OR Sit on Seat
const raycaster = new THREE.Raycaster();
const pointerDownPos = new THREE.Vector2();
const _pointerNdc = new THREE.Vector2();
canvas.addEventListener('pointerdown', (e) => pointerDownPos.set(e.clientX, e.clientY));
canvas.addEventListener('pointerup', (e) => {
  if (e.target !== canvas) return;
  if (placeStudio && placeStudio.isOpen()) return;
  if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) return;
  _pointerNdc.set((e.clientX / window.innerWidth) * 2 - 1, -(e.clientY / window.innerHeight) * 2 + 1);
  raycaster.setFromCamera(_pointerNdc, camera);

  if (decorateMode && roomData.isHouse && isHouseOwner) {
    const furnHits = raycaster.intersectObjects(roomData.furnitureGroup.children, true);
    if (furnHits.length > 0) {
      let obj = furnHits[0].object;
      while (obj && !obj.userData.furnitureUid) obj = obj.parent;
      if (obj && obj.userData.furnitureUid) {
        selectedFurnitureUid = obj.userData.furnitureUid;
        roomData.setSelectedUid(selectedFurnitureUid);
        ui.setSelectedFurnitureVisible(true);
        return;
      }
    }
    const onSecondFloor = roomData.hasSecondFloor && character.root.position.y >= 2.0;
    const hitFloors =
      cameraMode === 'overview'
        ? (roomData.floorMeshes || (roomData.floorMesh ? [roomData.floorMesh] : []))
        : onSecondFloor && Array.isArray(roomData.upperFloorMeshes) && roomData.upperFloorMeshes.length > 0
          ? [...roomData.upperFloorMeshes, roomData.floorMesh].filter(Boolean)
          : (roomData.floorMesh ? [roomData.floorMesh] : []);
    if (selectedFurnitureUid && hitFloors.length > 0) {
      const floorHits = raycaster.intersectObjects(hitFloors, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const item = roomData.getFurnitureItem(selectedFurnitureUid);
        if (item) {
          const targetY = roomData.hasSecondFloor && pt.y >= 2.0 ? (roomData.secondFloorY || 4.2) : 0;
          multiplayer.decorateHouse('update', {
            item: {
              uid: item.uid,
              x: Number(THREE.MathUtils.clamp(pt.x, roomData.bounds.minX + 0.6, roomData.bounds.maxX - 0.6).toFixed(2)),
              y: targetY,
              z: Number(THREE.MathUtils.clamp(pt.z, roomData.bounds.minZ + 0.6, roomData.bounds.maxZ - 0.6).toFixed(2)),
              rotY: item.rotY || 0,
            },
          });
          return;
        }
      }
    }
  }

  for (const seat of roomData.seats) {
    if (raycaster.intersectObject(seat.mesh, true).length > 0) {
      if (character.seatedOn === seat) character.standUp();
      else character.sitOn(seat);
      break;
    }
  }
});

window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(Math.max(1, Math.floor(w / 2)), Math.max(1, Math.floor(h / 2)));
});

// Main Animation Loop
const clock = new THREE.Clock();
const camForward = new THREE.Vector3();
const _camTargetVec = new THREE.Vector3();
let _slowFrames = 0;

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  if (dt > 0.036) {
    _slowFrames++;
    if (_slowFrames > 25 && !window.__COZY_FAST_PERF) {
      window.__COZY_FAST_PERF = true;
    }
  } else if (_slowFrames > 0) {
    _slowFrames = Math.max(0, _slowFrames - 1);
  }

  const elapsed = clock.elapsedTime;

  camera.getWorldDirection(camForward);
  const cameraYaw = Math.atan2(camForward.x, camForward.z) + Math.PI;

  const inStudio = Boolean(placeStudio && placeStudio.isOpen());
  pollGamepad(dt, inStudio);

  if (!inStudio) {
    const frameInput = {
      forward: input.forward,
      backward: input.backward,
      left: input.left,
      right: input.right,
      sprint: input.sprint || gpInput.sprint,
      jump: input.jump || gpInput.jump,
      flyDown: input.flyDown || gpInput.flyDown,
      analogX: Math.abs(gpInput.analogX) > 0.14 ? gpInput.analogX : input.analogX,
      analogY: Math.abs(gpInput.analogY) > 0.14 ? gpInput.analogY : input.analogY,
    };
    prevCharPos.copy(character.root.position);
    if (vehicleCtrl && vehicleCtrl.isDriving()) {
      vehicleCtrl.update(dt, frameInput, roomData);
    } else {
      character.update(dt, frameInput, cameraYaw, roomData, roomData.isObby ? obbyCallbacks : null);
    }
    localPet.update(dt, character.root.position, character.facingAngle, character);
    multiplayer.update(dt);

    // Auto-cancel fishing if player walks away from dock
    if (fishingState !== 'idle' && !findNearestZone(roomData.fishingSpots)) {
      stopFishing();
    }

    if (cameraMode === 'follow') {
      const dx = character.root.position.x - prevCharPos.x;
      const dy = character.root.position.y - prevCharPos.y;
      const dz = character.root.position.z - prevCharPos.z;
      camera.position.x += dx;
      camera.position.y += dy;
      camera.position.z += dz;

      _camTargetVec.set(character.root.position.x, character.root.position.y + 1.15, character.root.position.z);
      controls.target.lerp(_camTargetVec, Math.min(1, dt * 10));
    }

    camera.position.x = THREE.MathUtils.clamp(camera.position.x, roomData.bounds.minX, roomData.bounds.maxX);
    camera.position.z = THREE.MathUtils.clamp(camera.position.z, roomData.bounds.minZ, roomData.bounds.maxZ);
    const upperCamFloor =
      roomData.isHouse && roomData.hasSecondFloor && character.root.position.y >= (roomData.secondFloorY || 4.2) - 0.8
        ? (roomData.secondFloorY || 4.2) + 0.55
        : 0.65;
    const camFloor = roomData.groundHeightAt
      ? roomData.groundHeightAt(camera.position.x, camera.position.z) + 0.65
      : upperCamFloor;
    const camMax = character.isFlying
      ? 72
      : (roomData.isObby || roomData.isOutdoor
        ? 42
        : (roomData.hasSecondFloor ? 12.2 : 8.2));
    camera.position.y = THREE.MathUtils.clamp(
      camera.position.y,
      roomData.isObby ? -4 : camFloor,
      camMax
    );
  }

  controls.update();
  const sunCx = Math.round(character.root.position.x / 4) * 4;
  const sunCz = Math.round(character.root.position.z / 4) * 4;
  sunLight.target.position.set(sunCx, 0, sunCz);
  sunLight.position.set(sunCx - 32, 28, sunCz - 26);
  for (let i = 0; i < skyClouds.length; i++) {
    const c = skyClouds[i];
    const a = c.baseAngle + elapsed * c.speed;
    c.group.position.x = Math.cos(a) * c.dist;
    c.group.position.z = Math.sin(a) * c.dist;
  }
  roomData.update(elapsed, dt);
  extraFeatures.update(dt, elapsed);
  communityCtrl?.updateJob?.(dt, elapsed);
  communityCtrl?.updateFarming?.(elapsed);

  if (inStudio) {
    placeStudio.update?.(dt, elapsed);
    ui.setInteractionPrompt(false);
    composer.render();
    return;
  }

  if (roomData.isObby) {
    const obbySec = obbyFinishSec !== null ? obbyFinishSec : (performance.now() - obbyStartTime) / 1000;
    ui.updateObbyHud(obbyCheckpoint, 6, obbySec);
  }

  // Context Prompt
  const jobPrompt = communityCtrl?.getActiveJobPrompt?.();
  if (jobPrompt) {
    ui.setInteractionPrompt(true, 'E', jobPrompt);
  } else if (vehicleCtrl?.isDriving()) {
    ui.setInteractionPrompt(false);
  } else if (decorateMode) {
    ui.setInteractionPrompt(true, 'Click / R', selectedFurnitureUid ? 'Click floor to move • R to Rotate' : 'Click furniture to select');
  } else if (character.seatedOn) {
    ui.setInteractionPrompt(true, 'E', `Stand Up from ${character.seatedOn.label}`);
  } else {
    const fishZone = findNearestZone(roomData.fishingSpots);
    const actionZone = findNearestZone(roomData.actionZones);
    const shopZone = findNearestZone(roomData.groceryZones);
    const aptZone = findNearestZone(roomData.apartmentZones);
    const nearSeat = findNearestSeat();

    if (fishZone) {
      const msg =
        fishingState === 'bite'
          ? '🐟 BITE! Reel In Fish!'
          : fishingState === 'waiting'
          ? 'Waiting for fish... (E to cancel)'
          : `Cast Fishing Line (${fishZone.label})`;
      ui.setInteractionPrompt(true, 'E', msg);
    } else if (actionZone) {
      const remMs = (actionZone.cooldownSec || 4) * 1000 - (performance.now() - (actionZone.lastUsedAt || -999999));
      const label = remMs > 400 ? `${actionZone.label} (${Math.ceil(remMs / 1000)}s)` : actionZone.label;
      ui.setInteractionPrompt(true, 'E', label);
    } else if (shopZone) {
      ui.setInteractionPrompt(true, 'E', `Shop Groceries (${shopZone.label})`);
    } else if (aptZone) {
      ui.setInteractionPrompt(true, 'E', 'Enter Apartment Lobby / Visit Friends');
    } else if (nearSeat) {
      ui.setInteractionPrompt(true, 'E', `Sit on ${nearSeat.label}`);
    } else {
      ui.setInteractionPrompt(false);
    }
  }

  const fastRender = Boolean(window.__COZY_FAST_PERF || (roomData.isRobloxPlace && (roomData.placeSpec?.parts?.length || 0) > 2500));
  if (fastRender) renderer.render(scene, camera);
  else composer.render();
}

function launchCustomOrRobloxPlace(spec, opts = {}) {
  character.root.visible = true;
  localPet.root.visible = true;
  controls.maxDistance = 24;
  if (roomData && roomData.dispose) roomData.dispose();
  if (spec && spec.format === 'roblox_v1') {
    roomData = buildRobloxPlace(scene, spec);
    const sp = spec.spawn || [0, 1.5, 4];
    character.velocityY = 0;
    character.isGrounded = false;
    character.root.position.set(sp[0], sp[1], sp[2]);
    localPet.root.position.set(sp[0] - 0.8, sp[1], sp[2] - 0.5);
  } else {
    roomData = buildCustomPlace(scene, spec);
    const sy = sampleTerrainHeight(spec, 0, 7.2);
    character.root.position.set(0, sy, 7.2);
    localPet.root.position.set(-0.8, sy, 6.8);
  }
  wireOutdoorCallbacks(roomData);
  applySkyPreset((spec && spec.skyPreset) || 'sakura');
  if (spec && spec.format === 'roblox_v1') {
    scene.fog.density = 0.0014;
  }
  ui.setObbyHudVisible(false);
  ui.setRoomUI({
    roomId: opts.roomId || (spec && spec.id) || 'custom_draft',
    serverInfo: { name: opts.serverName || `🌟 ${(spec && spec.name) || 'Custom Place'}` },
    house: null,
    isOwner: opts.isOwner !== undefined ? opts.isOwner : true,
  });
  applyCameraPreset('follow');
  ui.setActiveCamPreset('follow');
}

placeStudio = setupPlaceStudio({
  scene,
  canvas,
  camera,
  controls,
  raycaster,
  getRoomData: () => roomData,
  setRoomData: (rd) => { roomData = rd; },
  applySkyPreset,
  onEnterStudio: () => {
    vehicleCtrl?.exitVehicle();
    stopFishing();
    input.forward = false;
    input.backward = false;
    input.left = false;
    input.right = false;
    input.jump = false;
    input.sprint = false;
    input.flyDown = false;
    character.standUp();
    character.root.visible = false;
    localPet.root.visible = false;
    controls.maxDistance = 120;
    ui.closeAllPanels();
    ui.setObbyHudVisible(false);
  },
  onPlayCustomPlace: (spec) => {
    launchCustomOrRobloxPlace(spec);
    ui.showToast(`Playing "${(spec && spec.name) || 'My Custom Place'}"!`);
  },
  onExitStudio: () => {
    character.root.visible = true;
    localPet.root.visible = true;
    controls.maxDistance = 24;
    multiplayer.joinLobby();
  },
  accountClient,
  multiplayer,
  showToast: (msg, ms) => ui.showToast(msg, ms),
  openAccountModal: () => ui.openAccountModal(),
});

const extraFeatures = new ExtraFeaturesController({
  scene,
  camera,
  renderer,
  bloomPass,
  canvas,
  character,
  pet: localPet,
  musicPlayer,
  skyUniforms,
  applyCameraPreset,
  showToast: (msg, ms) => ui?.showToast(msg, ms),
  toggleFly,
});

petWorldCtrl = setupPetWorldController({
  pet: localPet,
  minigames,
  multiplayer,
  musicPlayer,
  onPetChanged: () => {
    if (multiplayer) multiplayer.sendPetUpdate();
    accountClient.queueSave({ pet: localPet.getSerializableState(), bag: gatherAccountState().bag });
  },
  onSaveAccount: () => {
    accountClient.queueSave({ pet: localPet.getSerializableState(), bag: gatherAccountState().bag });
  },
  showToast: (msg, ms) => ui?.showToast(msg, ms),
});

communityCtrl = setupCommunitySystems({
  scene,
  character,
  pet: localPet,
  minigames,
  vehicleCtrl,
  multiplayer,
  accountClient,
  musicPlayer,
  fishBag,
  groceryBag,
  ui,
  skyUniforms,
  extraFeatures,
  getRoomData: () => roomData,
  switchWorld: (id) => switchLocalOrNetworkPlace(id),
  openMyApartment: () => switchLocalOrNetworkPlace('my_apartment'),
  showToast: (msg, ms) => ui?.showToast(msg, ms),
});

function switchLocalOrNetworkPlace(id) {
  if (id === 'my_apartment') {
    if (multiplayer && multiplayer.ws && multiplayer.ws.readyState === WebSocket.OPEN) {
      multiplayer.joinMyHouse();
      return;
    }
    vehicleCtrl?.exitVehicle();
    stopFishing();
    character.standUp();
    roomData?.dispose?.();
    isHouseOwner = true;
    const offlineHouse = multiplayer?.myHouse || {
      code: 'LOCAL1',
      ownerName: character.displayName || 'Player',
      isPrivate: false,
      theme: { aesthetic: 'cutecore', layout: 'two_story', wallColor: '#f9c2d6', floorStyle: 'pink_tiles', trimColor: '#ffffff', lighting: 'sunset' },
      furniture: getStarterFurnitureForAesthetic('cutecore'),
    };
    if (!multiplayer.myHouse) {
      multiplayer.myHouse = offlineHouse;
      ui.setMyHouse(offlineHouse);
    }
    roomData = buildPlayerHouse(scene, offlineHouse);
    applyHouseLighting(offlineHouse.theme?.lighting || 'sunset');
    character.root.position.set(0, 0, 6.2);
    character.velocityY = 0;
    character.isGrounded = true;
    localPet.root.position.set(-0.8, 0, 5.8);
    ui.setObbyHudVisible(false);
    ui.setRoomUI({ roomId: `house:${offlineHouse.code}`, serverInfo: null, house: offlineHouse, isOwner: true });
    applyCameraPreset('follow');
    ui.setActiveCamPreset('follow');
    ui.showToast('Teleported to your Multi-Room Apartment!');
    return;
  }
  if (multiplayer && multiplayer.ws && multiplayer.ws.readyState === WebSocket.OPEN) {
    multiplayer.joinServer(id);
    return;
  }
  // Offline fallback (works inside standalone iOS/Android bundles without Python server!)
  vehicleCtrl?.exitVehicle();
  stopFishing();
  character.standUp();
  roomData?.dispose?.();
  const placeObj = getPlace(id);
  const isObby = Boolean(placeObj && placeObj.isObby) || String(id).startsWith('obby_');
  if (isObby) {
    roomData = buildObbyCourse(scene, placeObj);
    obbyCheckpoint = 0;
    obbyStartTime = performance.now();
    obbyFinishSec = null;
    character.root.position.set(0, 0.2, 0);
    localPet.root.position.set(-0.8, 0.2, -0.4);
    ui.setObbyHudVisible(true);
    applyPlaceLighting(placeObj);
  } else {
    roomData = buildOutdoorPlace(scene, id);
    wireOutdoorCallbacks(roomData);
    communityCtrl?.noteWorldVisit(id);
    communityCtrl?.updateIslandCropsInWorld();
    character.root.position.set(0, 0, 7.2);
    localPet.root.position.set(-0.8, 0, 6.8);
    ui.setObbyHudVisible(false);
    applyPlaceLighting(placeObj);
  }
  ui.setRoomUI({ roomId: id, serverInfo: { name: placeObj.name }, house: null, isOwner: false });
  applyCameraPreset('follow');
  ui.setActiveCamPreset('follow');
  ui.showToast(`Entered ${placeObj.name}!`);
}

accountClient.restoreSession().then((acc) => {
  if (acc) {
    applyRestoredAccount(acc);
    ui.showToast(`Welcome back, ${acc.displayName}! (Synced from Server)`, 3000);
  }
});

animate();
