import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';

import { buildMainLobby, buildPlayerHouse, buildObbyCourse } from './room.js';
import { RobloxAvatar } from './character.js';
import { CutePet } from './pet.js';
import { VoiceChatManager } from './voice.js';
import { MultiplayerClient } from './multiplayer.js';
import { DreamyMusicPlayer } from './audio.js';
import { MinigamesManager } from './minigames.js';
import { filterChatText } from './moderation.js';
import { setupUI } from './ui.js';

const canvas = document.getElementById('scene-canvas');

const renderer = new THREE.WebGLRenderer({
  canvas,
  antialias: true,
  preserveDrawingBuffer: true,
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.04;

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xffc9df);
scene.fog = new THREE.FogExp2(0xffd0e3, 0.013);

const camera = new THREE.PerspectiveCamera(
  52,
  window.innerWidth / window.innerHeight,
  0.1,
  180
);
camera.position.set(0, 3.6, 11.2);

const controls = new OrbitControls(camera, canvas);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.maxDistance = 16;
controls.minDistance = 2.0;
controls.maxPolarAngle = Math.PI * 0.49;
controls.minPolarAngle = 0.22;
controls.target.set(0, 1.2, 6.2);

// Cotton-Candy Sky Dome
let skyUniforms = null;
function createSunsetSkyDome() {
  const skyGeo = new THREE.SphereGeometry(105, 32, 24);
  skyUniforms = {
    topColor: { value: new THREE.Color(0xb89cff) },
    midColor: { value: new THREE.Color(0xff9ec9) },
    horizonColor: { value: new THREE.Color(0xffcfb3) },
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
    new THREE.SphereGeometry(4.4, 24, 24),
    new THREE.MeshBasicMaterial({ color: 0xffe4d1, fog: false })
  );
  sunDisc.position.set(-52, 16, -46);
  scene.add(sunDisc);
}
createSunsetSkyDome();

// Rosy Dreamy Lighting
const ambientLight = new THREE.AmbientLight(0xffbed8, 0.85);
scene.add(ambientLight);

const hemiLight = new THREE.HemisphereLight(0xffb4d6, 0xf79dc4, 1.05);
hemiLight.position.set(0, 14, 0);
scene.add(hemiLight);

const sunLight = new THREE.DirectionalLight(0xffd2c6, 1.65);
sunLight.position.set(-18, 9.5, -15);
sunLight.castShadow = true;
sunLight.shadow.mapSize.set(2048, 2048);
sunLight.shadow.camera.near = 1;
sunLight.shadow.camera.far = 55;
sunLight.shadow.camera.left = -15;
sunLight.shadow.camera.right = 15;
sunLight.shadow.camera.top = 15;
sunLight.shadow.camera.bottom = -15;
sunLight.shadow.bias = -0.0005;
scene.add(sunLight);

const interiorFill = new THREE.PointLight(0xffcfe6, 0.9, 28, 1.4);
interiorFill.position.set(0, 4.6, 2.5);
scene.add(interiorFill);

function applyLightingMood(mood) {
  if (mood === 'night') {
    scene.background.set(0x2d1c3e);
    scene.fog.color.set(0x3a244f);
    ambientLight.color.set(0xb89cff);
    ambientLight.intensity = 0.65;
    hemiLight.color.set(0xc9a8ff);
    hemiLight.groundColor.set(0x72498a);
    hemiLight.intensity = 0.75;
    sunLight.color.set(0xbfa6ff);
    sunLight.intensity = 0.7;
    skyUniforms.topColor.value.set(0x1f1438);
    skyUniforms.midColor.value.set(0x4b2a68);
    skyUniforms.horizonColor.value.set(0x884c8f);
  } else if (mood === 'lavender') {
    scene.background.set(0xe4d2ff);
    scene.fog.color.set(0xe6d4ff);
    ambientLight.color.set(0xdcc6ff);
    ambientLight.intensity = 0.9;
    hemiLight.color.set(0xd7bdff);
    hemiLight.groundColor.set(0xf5b3d8);
    hemiLight.intensity = 1.05;
    sunLight.color.set(0xffd9f2);
    sunLight.intensity = 1.45;
    skyUniforms.topColor.value.set(0x9a7eff);
    skyUniforms.midColor.value.set(0xd3b8ff);
    skyUniforms.horizonColor.value.set(0xffcbe6);
  } else if (mood === 'cotton_candy') {
    scene.background.set(0xffd6ec);
    scene.fog.color.set(0xffdcf0);
    ambientLight.color.set(0xffcfe8);
    ambientLight.intensity = 1.05;
    hemiLight.color.set(0xffc2e4);
    hemiLight.groundColor.set(0xd8e8ff);
    hemiLight.intensity = 1.15;
    sunLight.color.set(0xfff0f5);
    sunLight.intensity = 1.75;
    skyUniforms.topColor.value.set(0xa9d4ff);
    skyUniforms.midColor.value.set(0xffb5dd);
    skyUniforms.horizonColor.value.set(0xffe5f2);
  } else {
    // Rosy Sunset (default)
    scene.background.set(0xffc9df);
    scene.fog.color.set(0xffd0e3);
    ambientLight.color.set(0xffbed8);
    ambientLight.intensity = 0.85;
    hemiLight.color.set(0xffb4d6);
    hemiLight.groundColor.set(0xf79dc4);
    hemiLight.intensity = 1.05;
    sunLight.color.set(0xffd2c6);
    sunLight.intensity = 1.65;
    skyUniforms.topColor.value.set(0xb89cff);
    skyUniforms.midColor.value.set(0xff9ec9);
    skyUniforms.horizonColor.value.set(0xffcfb3);
  }
}

// Bloom Post-Processing
const composer = new EffectComposer(renderer);
composer.addPass(new RenderPass(scene, camera));
const bloomPass = new UnrealBloomPass(
  new THREE.Vector2(window.innerWidth, window.innerHeight),
  0.34,
  0.55,
  0.86
);
composer.addPass(bloomPass);
composer.addPass(new OutputPass());

// Initial Main Lobby, Local Slim Roblox Avatar & Cute Pet
let roomData = buildMainLobby(scene);
let isHouseOwner = false;
let decorateMode = false;
let selectedFurnitureUid = null;

const randomTag = Math.floor(1000 + Math.random() * 9000);
const character = new RobloxAvatar(scene, { name: `Cutie_${randomTag}` });
character.root.position.set(0, 0, 7.2);

const localPet = new CutePet(scene, { species: 'bunny', color: '#ffc2df', name: 'Mochi' });
localPet.root.position.set(-0.8, 0, 6.8);

const musicPlayer = new DreamyMusicPlayer();

// Floating Sunlit Pink Dust Motes
const moteCount = 65;
const motePositions = new Float32Array(moteCount * 3);
const motePhases = [];
for (let i = 0; i < moteCount; i++) {
  motePositions[i * 3] = (Math.random() - 0.5) * 18;
  motePositions[i * 3 + 1] = 0.5 + Math.random() * 4.5;
  motePositions[i * 3 + 2] = (Math.random() - 0.5) * 18;
  motePhases.push(Math.random() * Math.PI * 2);
}
const moteGeo = new THREE.BufferGeometry();
moteGeo.setAttribute('position', new THREE.BufferAttribute(motePositions, 3));
const moteMat = new THREE.PointsMaterial({
  color: 0xffd9eb,
  size: 0.08,
  transparent: true,
  opacity: 0.55,
  depthWrite: false,
  blending: THREE.AdditiveBlending,
});
scene.add(new THREE.Points(moteGeo, moteMat));

// Camera Presets
let cameraMode = 'follow';
const prevCharPos = character.root.position.clone();

function applyCameraPreset(mode) {
  cameraMode = mode;
  if (mode === 'overview') {
    controls.target.set(0, 1.3, -0.5);
    camera.position.set(-9.5, 5.6, 9.8);
  } else if (mode === 'photobooth') {
    const pbc = roomData.photoBoothCenter;
    controls.target.set(pbc.x, 2.0, pbc.z - 1.5);
    camera.position.set(pbc.x - 2.0, 2.4, pbc.z + 3.5);
  } else {
    const p = character.root.position;
    controls.target.set(p.x, p.y + 1.2, p.z);
    camera.position.set(p.x, p.y + 2.8, p.z + 4.4);
  }
}

let multiplayer = null;
let ui = null;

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
  onAvatarChanged: () => multiplayer && multiplayer.sendAvatarUpdate(),
  onPetChanged: () => multiplayer && multiplayer.sendPetUpdate(),
  onSendChat: (text) => multiplayer && multiplayer.sendChat(text),
  onChatFilterChanged: (enabled) => {
    if (multiplayer) {
      multiplayer.setChatFilterFn((t) => filterChatText(t, enabled));
    }
  },
  onJoinServer: (serverId) => multiplayer && multiplayer.joinServer(serverId),
  onCreateServer: (name, mood) => multiplayer && multiplayer.createPublicServer(name, mood),
  onVisitMyHouse: () => multiplayer && multiplayer.joinMyHouse(),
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
    const forward = new THREE.Vector3(
      Math.sin(character.facingAngle),
      0,
      Math.cos(character.facingAngle)
    );
    const px = THREE.MathUtils.clamp(
      character.root.position.x + forward.x * 1.8,
      roomData.bounds.minX + 0.6,
      roomData.bounds.maxX - 0.6
    );
    const pz = THREE.MathUtils.clamp(
      character.root.position.z + forward.z * 1.8,
      roomData.bounds.minZ + 0.6,
      roomData.bounds.maxZ - 0.6
    );
    const uid = 'f_' + Math.random().toString(36).slice(2, 9);
    selectedFurnitureUid = uid;
    multiplayer.decorateHouse('add', {
      item: { uid, type: typeId, x: Number(px.toFixed(2)), z: Number(pz.toFixed(2)), rotY: 0 },
    });
    ui.setSelectedFurnitureVisible(true);
  },
  onRotateSelectedFurniture: () => {
    if (!selectedFurnitureUid || !roomData.getFurnitureItem) return;
    const item = roomData.getFurnitureItem(selectedFurnitureUid);
    if (!item) return;
    const nextRot = Number(((item.rotY || 0) + Math.PI / 4).toFixed(3));
    multiplayer.decorateHouse('update', {
      item: { uid: item.uid, x: item.x, z: item.z, rotY: nextRot },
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
      for (const remoteId of multiplayer.remotePlayers.keys()) {
        voiceManager.connectToPeer(remoteId);
      }
    }
  },
  onJoinObby: () => multiplayer && multiplayer.joinServer('obby-sky'),
  onObbyRespawn: () => respawnAtObbyCheckpoint(),
  onObbyExit: () => multiplayer && multiplayer.joinLobby(),
});

const minigames = new MinigamesManager({
  musicPlayer,
  onStarsChange: (n) => ui.setStarsCount(n),
});

let obbyCheckpoint = 0;
let obbyStartTime = performance.now();
let obbyFinishSec = null;

function respawnAtObbyCheckpoint() {
  if (!roomData.isObby || !roomData.checkpoints) return;
  const cp = roomData.checkpoints.find((c) => c.index === obbyCheckpoint) || roomData.checkpoints[0];
  character.velocityY = 0;
  character.isGrounded = true;
  if (cp) {
    character.root.position.set(cp.x, cp.y + 0.1, cp.z);
  } else {
    character.root.position.set(0, 0.2, 0);
  }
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
        ui.showToast(`Obby Complete in ${obbyFinishSec.toFixed(1)}s! +10 Cutie Stars!`);
      } else {
        musicPlayer.playSfx('checkpoint');
        ui.showToast(`Checkpoint ${idx} / 6 reached!`);
      }
    }
  },
  onHazard: () => {
    musicPlayer.playSfx('miss');
    respawnAtObbyCheckpoint();
  },
  onFall: () => {
    musicPlayer.playSfx('miss');
    respawnAtObbyCheckpoint();
  },
};

multiplayer = new MultiplayerClient({
  scene,
  localAvatar: character,
  localPet,
  getRoomData: () => roomData,
  voiceManager,
  chatFilterFn: (t) => filterChatText(t, ui.isModerationEnabled()),
  onStatusChange: (status) => ui.setNetworkStatus(status),
  onChatMessage: (sender, text, isSystem) => ui.addChatMessage(sender, text, isSystem),
  onMyHouseSync: (house) => ui.setMyHouse(house),
  onServersUpdated: (servers, currentRoomId) => ui.setServersList(servers, currentRoomId),
  onJoinError: (msg) => ui.showToast(msg, 3800),
  onRoomChanged: ({ roomId, serverInfo, house, isOwner }) => {
    character.standUp();
    roomData.dispose();
    selectedFurnitureUid = null;
    decorateMode = false;
    ui.setSelectedFurnitureVisible(false);

    if (!house) {
      isHouseOwner = false;
      const isObby = roomId === 'obby-sky' || Boolean(serverInfo && serverInfo.isObby);
      if (isObby) {
        roomData = buildObbyCourse(scene);
        obbyCheckpoint = 0;
        obbyStartTime = performance.now();
        obbyFinishSec = null;
        character.root.position.set(0, 0.2, 0);
        localPet.root.position.set(-0.8, 0.2, -0.4);
        ui.setObbyHudVisible(true);
      } else {
        roomData = buildMainLobby(scene);
        character.root.position.set(0, 0, 7.2);
        localPet.root.position.set(-0.8, 0, 6.8);
        ui.setObbyHudVisible(false);
      }
      applyLightingMood((serverInfo && serverInfo.mood) || 'sunset');
      ui.showToast(`Joined ${(serverInfo && serverInfo.name) || 'Main Lobby'}!`);
    } else {
      isHouseOwner = Boolean(isOwner);
      roomData = buildPlayerHouse(scene, house);
      ui.setObbyHudVisible(false);
      applyLightingMood((house.theme && house.theme.lighting) || 'sunset');
      character.root.position.set(0, 0, 6.2);
      localPet.root.position.set(-0.8, 0, 5.8);
      ui.showToast(`Entered ${house.ownerName}'s House (${house.code})`);
    }
    character.facingAngle = Math.PI;
    character.root.rotation.y = Math.PI;
    ui.setRoomUI({ roomId, serverInfo, house, isOwner });
    applyCameraPreset('follow');
    ui.setActiveCamPreset('follow');
  },
  onHouseUpdated: (house) => {
    if (roomData.isHouse && house && roomData.houseCode === house.code) {
      if (house.theme && roomData.applyTheme) {
        roomData.applyTheme(house.theme);
        applyLightingMood(house.theme.lighting || 'sunset');
      }
    }
  },
  onHouseFurniture: (furniture) => {
    if (roomData.isHouse && roomData.rebuildFurniture) {
      character.standUp();
      roomData.rebuildFurniture(furniture);
      if (selectedFurnitureUid && roomData.setSelectedUid) {
        roomData.setSelectedUid(selectedFurnitureUid);
      }
    }
  },
});

// Input Handling
const input = {
  forward: false,
  backward: false,
  left: false,
  right: false,
  sprint: false,
  jump: false,
  analogX: 0,
  analogY: 0,
};

// Mobile Touch Controls (auto-enabled on touch screens + manual toggle)
const mobileControlsEl = document.getElementById('mobile-controls');
const toggleMobileBtn = document.getElementById('toggle-mobile-btn');
const joystickEl = document.getElementById('touch-joystick');
const joystickKnobEl = document.getElementById('joystick-knob');
const touchJumpBtn = document.getElementById('touch-jump-btn');
const touchSprintBtn = document.getElementById('touch-sprint-btn');
const touchSitBtn = document.getElementById('touch-sit-btn');
const touchPoseBtn = document.getElementById('touch-pose-btn');

let mobileControlsOn =
  window.matchMedia('(pointer: coarse)').matches ||
  'ontouchstart' in window ||
  window.innerWidth <= 840;

function syncMobileControlsUI() {
  mobileControlsEl.classList.toggle('hidden', !mobileControlsOn);
  toggleMobileBtn.classList.toggle('voice-btn', mobileControlsOn);
  toggleMobileBtn.classList.toggle('live', mobileControlsOn);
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
touchJumpBtn.addEventListener('pointerup', () => {
  input.jump = false;
});
touchJumpBtn.addEventListener('pointercancel', () => {
  input.jump = false;
});

touchSprintBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  input.sprint = !input.sprint;
  touchSprintBtn.classList.toggle('active', input.sprint);
});

touchSitBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (character.seatedOn) {
    character.standUp();
  } else {
    const seat = findNearestSeat();
    if (seat) character.sitOn(seat);
    else ui.showToast('Walk closer to a chair or beanbag to sit!', 1800);
  }
});

touchPoseBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  if (isNearPhotoBooth()) takePhotoBoothSnapshot();
  else character.triggerPose();
});

function findNearestSeat(maxDist = 1.85) {
  let nearest = null;
  let bestDist = maxDist;
  const p = character.root.position;
  for (const seat of roomData.seats) {
    const d = Math.hypot(p.x - seat.seatPos.x, p.z - seat.seatPos.z);
    if (d < bestDist) {
      bestDist = d;
      nearest = seat;
    }
  }
  return nearest;
}

function isNearPhotoBooth() {
  return character.root.position.distanceTo(roomData.photoBoothCenter) < 3.8;
}

function takePhotoBoothSnapshot() {
  character.triggerPose();
  window.setTimeout(() => {
    composer.render();
    ui.showPolaroid(canvas.toDataURL('image/png'));
  }, 160);
}

character.setChatFilterFn((t) => filterChatText(t, ui.isModerationEnabled()));

window.addEventListener('keydown', (e) => {
  if (e.target && ['INPUT', 'TEXTAREA', 'SELECT'].includes(e.target.tagName)) return;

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
      input.jump = true;
      if (character.seatedOn) character.standUp();
      e.preventDefault();
      break;
    case 'KeyE': {
      if (character.seatedOn) {
        character.standUp();
      } else {
        const seat = findNearestSeat();
        if (seat) character.sitOn(seat);
      }
      break;
    }
    case 'KeyP': {
      if (isNearPhotoBooth()) takePhotoBoothSnapshot();
      else character.triggerPose();
      break;
    }
    case 'KeyR': {
      if (decorateMode && selectedFurnitureUid && roomData.getFurnitureItem) {
        const item = roomData.getFurnitureItem(selectedFurnitureUid);
        if (item) {
          multiplayer.decorateHouse('update', {
            item: {
              uid: item.uid,
              x: item.x,
              z: item.z,
              rotY: Number(((item.rotY || 0) + Math.PI / 4).toFixed(3)),
            },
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
  }
});

// Pointer Click: Decorate Furniture (if in Decorate Mode) OR Sit on Seat
const raycaster = new THREE.Raycaster();
const pointerDownPos = new THREE.Vector2();

canvas.addEventListener('pointerdown', (e) => {
  pointerDownPos.set(e.clientX, e.clientY);
});

canvas.addEventListener('pointerup', (e) => {
  if (Math.hypot(e.clientX - pointerDownPos.x, e.clientY - pointerDownPos.y) > 6) {
    return;
  }
  const ndc = new THREE.Vector2(
    (e.clientX / window.innerWidth) * 2 - 1,
    -(e.clientY / window.innerHeight) * 2 + 1
  );
  raycaster.setFromCamera(ndc, camera);

  // Decorate Mode interaction inside owner's house
  if (decorateMode && roomData.isHouse && isHouseOwner) {
    const furnHits = raycaster.intersectObjects(roomData.furnitureGroup.children, true);
    if (furnHits.length > 0) {
      let obj = furnHits[0].object;
      while (obj && !obj.userData.furnitureUid) {
        obj = obj.parent;
      }
      if (obj && obj.userData.furnitureUid) {
        selectedFurnitureUid = obj.userData.furnitureUid;
        roomData.setSelectedUid(selectedFurnitureUid);
        ui.setSelectedFurnitureVisible(true);
        return;
      }
    }

    if (selectedFurnitureUid && roomData.floorMesh) {
      const floorHits = raycaster.intersectObject(roomData.floorMesh, false);
      if (floorHits.length > 0) {
        const pt = floorHits[0].point;
        const item = roomData.getFurnitureItem(selectedFurnitureUid);
        if (item) {
          const nx = THREE.MathUtils.clamp(pt.x, roomData.bounds.minX + 0.6, roomData.bounds.maxX - 0.6);
          const nz = THREE.MathUtils.clamp(pt.z, roomData.bounds.minZ + 0.6, roomData.bounds.maxZ - 0.6);
          multiplayer.decorateHouse('update', {
            item: {
              uid: item.uid,
              x: Number(nx.toFixed(2)),
              z: Number(nz.toFixed(2)),
              rotY: item.rotY || 0,
            },
          });
          return;
        }
      }
    }
  }

  // Normal Seat click-to-sit
  for (const seat of roomData.seats) {
    const hits = raycaster.intersectObject(seat.mesh, true);
    if (hits.length > 0) {
      if (character.seatedOn === seat) character.standUp();
      else character.sitOn(seat);
      break;
    }
  }
});

// Resize handler
window.addEventListener('resize', () => {
  const w = window.innerWidth;
  const h = window.innerHeight;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
  composer.setSize(w, h);
  bloomPass.setSize(w, h);
});

// Main Animation Loop
const clock = new THREE.Clock();
const camForward = new THREE.Vector3();

function animate() {
  requestAnimationFrame(animate);

  const dt = Math.min(clock.getDelta(), 0.05);
  const elapsed = clock.elapsedTime;

  camera.getWorldDirection(camForward);
  const cameraYaw = Math.atan2(camForward.x, camForward.z) + Math.PI;

  prevCharPos.copy(character.root.position);
  character.update(dt, input, cameraYaw, roomData, roomData.isObby ? obbyCallbacks : null);
  localPet.update(dt, character.root.position, character.facingAngle);
  multiplayer.update(dt);

  if (cameraMode === 'follow') {
    const dx = character.root.position.x - prevCharPos.x;
    const dy = character.root.position.y - prevCharPos.y;
    const dz = character.root.position.z - prevCharPos.z;
    camera.position.x += dx;
    camera.position.y += dy;
    camera.position.z += dz;

    const targetPos = new THREE.Vector3(
      character.root.position.x,
      character.root.position.y + 1.15,
      character.root.position.z
    );
    controls.target.lerp(targetPos, Math.min(1, dt * 10));
  }

  camera.position.x = THREE.MathUtils.clamp(camera.position.x, roomData.bounds.minX, roomData.bounds.maxX);
  camera.position.z = THREE.MathUtils.clamp(camera.position.z, roomData.bounds.minZ, roomData.bounds.maxZ);
  camera.position.y = THREE.MathUtils.clamp(
    camera.position.y,
    roomData.isObby ? -4 : 0.55,
    roomData.isObby ? 26 : 5.85
  );

  controls.update();
  roomData.update(elapsed, dt);

  if (roomData.isObby) {
    const obbySec = obbyFinishSec !== null ? obbyFinishSec : (performance.now() - obbyStartTime) / 1000;
    ui.updateObbyHud(obbyCheckpoint, 6, obbySec);
  }

  const mAttr = moteGeo.attributes.position;
  for (let i = 0; i < moteCount; i++) {
    const ph = motePhases[i];
    mAttr.setXY(
      i,
      mAttr.getX(i) + Math.cos(elapsed * 0.4 + ph) * 0.0015,
      mAttr.getY(i) + Math.sin(elapsed * 0.6 + ph) * 0.002
    );
  }
  mAttr.needsUpdate = true;

  if (decorateMode) {
    ui.setInteractionPrompt(
      true,
      'Click / R',
      selectedFurnitureUid
        ? 'Click floor to move item  •  R to Rotate'
        : 'Click any furniture to select & move it'
    );
  } else if (character.seatedOn) {
    if (isNearPhotoBooth()) {
      ui.setInteractionPrompt(true, 'E / P', 'E: Stand Up  •  P: Take Photo');
    } else {
      ui.setInteractionPrompt(true, 'E', `Stand Up from ${character.seatedOn.label}`);
    }
  } else {
    const nearSeat = findNearestSeat();
    if (nearSeat) {
      ui.setInteractionPrompt(true, 'E', `Sit on ${nearSeat.label}`);
    } else if (isNearPhotoBooth()) {
      ui.setInteractionPrompt(true, 'P', 'Strike a Pose & Snap Polaroid!');
    } else {
      ui.setInteractionPrompt(false);
    }
  }

  composer.render();
}

animate();
