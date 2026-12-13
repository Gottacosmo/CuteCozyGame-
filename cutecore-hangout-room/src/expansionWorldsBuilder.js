import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbrMat } from './realisticMaterials.js';
import { buildDrivableCarRig, registerDrivableVehicle } from './vehicles.js';

const MALL_AWNING_CACHE = new Map();

function mat(color, roughness = 0.52, kind = 'smooth') {
  if (kind === 'smooth') {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.04, envMapIntensity: 0.9 });
  }
  return pbrMat(kind, color, { roughness, bumpScale: kind === 'marble' ? 0.004 : 0.012, repX: 2, repY: 2 });
}

function stallTrimMat(color) {
  if (MALL_AWNING_CACHE.has(color)) return MALL_AWNING_CACHE.get(color);
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 32, 64);
  ctx.fillStyle = '#fffafc';
  ctx.fillRect(32, 0, 32, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.52, metalness: 0.05 });
  m._isSharedCached = true;
  MALL_AWNING_CACHE.set(color, m);
  return m;
}

function glowMat(color, intensity = 1.4) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.22,
  });
}

function addPlat(group, platforms, boxColliders, { x, y, z, hw, hd, h = 0.4, color = '#ffffff', boost = false, hazard = false, checkpointIndex = null }) {
  const m = new THREE.Mesh(
    new RoundedBoxGeometry(hw * 2, h, hd * 2, 2, 0.06),
    boost || hazard ? glowMat(color, 1.3) : mat(color, 0.4)
  );
  m.position.set(x, y - h / 2, z);
  m.receiveShadow = true;
  m.castShadow = true;
  group.add(m);
  platforms.push({ x, y, z, hw, hd, rotY: 0, active: true, boost, hazard, checkpointIndex });
  boxColliders.push({ x, z, hw, hd, rotY: 0, bottomY: y - h, topY: y });
  return m;
}

export function buildCreatorMallWorld(group, { platforms, boxColliders, colliders, actionZones, animatedObjects }) {
  const floor = new THREE.Mesh(new THREE.BoxGeometry(56, 0.25, 52), mat('#fff5fa', 0.25, 'marble'));
  floor.position.set(0, -0.12, 0);
  floor.receiveShadow = true;
  group.add(floor);

  // Upper 2nd Story Balcony Ring
  addPlat(group, platforms, boxColliders, { x: 0, y: 4.5, z: -16, hw: 22, hd: 6, h: 0.5, color: '#ffd8ec' });
  addPlat(group, platforms, boxColliders, { x: -16, y: 4.5, z: 0, hw: 6, hd: 16, h: 0.5, color: '#ffd8ec' });
  addPlat(group, platforms, boxColliders, { x: 16, y: 4.5, z: 0, hw: 6, hd: 16, h: 0.5, color: '#ffd8ec' });

  // Escalator Stepped Ramps up to 2nd Floor
  for (let s = 0; s < 8; s++) {
    addPlat(group, platforms, boxColliders, {
      x: 0, y: (s + 1) * 0.56, z: -3 - s * 1.1, hw: 2.2, hd: 0.8, h: 0.56, color: '#00e5ff', boost: s % 3 === 0,
    });
  }

  // 8 Rentable Creator Mall Booths (4 Ground, 4 Upper Deck)
  const booths = [
    [-18, 12, 0, '#ff5eb8'], [-8, 12, 0, '#7ed4ff'], [8, 12, 0, '#ffd447'], [18, 12, 0, '#9cf0c5'],
    [-16, -15, 4.5, '#c5a3ff'], [-5, -15, 4.5, '#ff85c0'], [5, -15, 4.5, '#00e5ff'], [16, -15, 4.5, '#ff9642'],
  ];
  booths.forEach(([bx, bz, by, col], idx) => {
    const bg = new THREE.Group();
    bg.position.set(bx, by, bz);
    const desk = new THREE.Mesh(new RoundedBoxGeometry(3.4, 1.0, 1.3, 2, 0.06), mat('#ffffff', 0.25, 'smooth'));
    desk.position.y = 0.5;
    const shelf = new THREE.Mesh(new RoundedBoxGeometry(3.0, 0.22, 0.65, 2, 0.04), mat('#e6c29f', 0.45, 'wood'));
    shelf.position.set(0, 1.12, -0.2);
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.5, 8), mat('#ffffff', 0.22, 'smooth'));
    pL.position.set(-1.55, 1.3, -0.5);
    const pR = pL.clone();
    pR.position.x = 1.55;
    const canopy = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.24, 1.6, 2, 0.05), stallTrimMat(col));
    canopy.position.set(0, 2.48, 0);
    const arch = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.16, 0.24, 2, 0.04), glowMat(col, 0.9));
    arch.position.set(0, 2.74, 0.65);
    bg.add(desk, shelf, pL, pR, canopy, arch);
    group.add(bg);
    if (by < 1) colliders.push({ x: bx, z: bz, radius: 1.6 });
    animatedObjects.push((el) => { arch.position.y = 2.6 + Math.sin(el * 2 + idx) * 0.06; });
    actionZones.push({
      id: `mall-booth-${idx}`,
      x: bx,
      z: bz + 1.8,
      radius: 2.6,
      kind: 'open_marketplace',
      label: `🛍️ Mall Creator Booth #${idx + 1} (Buy & List UGC)`,
      cooldownSec: 0.4,
      lastUsedAt: -999999,
    });
  });
}

export function buildThemeParkWorld(group, { platforms, boxColliders, colliders, actionZones, animatedObjects }) {
  // Rainbow Ferris Wheel
  const wheelGroup = new THREE.Group();
  wheelGroup.position.set(-18, 11.5, -18);
  const rim = new THREE.Mesh(new THREE.TorusGeometry(9, 0.35, 10, 32), glowMat('#ff5eb8', 1.1));
  wheelGroup.add(rim);
  const gondolas = [];
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const g = new THREE.Mesh(new RoundedBoxGeometry(1.4, 1.6, 1.4, 2, 0.08), mat(['#ff85c0', '#7ed4ff', '#ffd447', '#9cf0c5'][i % 4], 0.35));
    g.position.set(Math.cos(a) * 9, Math.sin(a) * 9, 0);
    wheelGroup.add(g);
    gondolas.push(g);
  }
  const standL = new THREE.Mesh(new THREE.CylinderGeometry(0.4, 0.5, 13, 8), mat('#ffffff', 0.4));
  standL.position.set(-18, 6.5, -19.2);
  standL.rotation.z = 0.25;
  const standR = standL.clone();
  standR.rotation.z = -0.25;
  group.add(wheelGroup, standL, standR);

  // Roller Coaster Oval Track + Animated Coaster Train
  const trackPoints = [];
  for (let i = 0; i < 36; i++) {
    const t = (i / 36) * Math.PI * 2;
    trackPoints.push(new THREE.Vector3(Math.cos(t) * 20, 3.2 + Math.sin(t * 2) * 2.2, Math.sin(t) * 16));
  }
  const curve = new THREE.CatmullRomCurve3(trackPoints, true);
  const rail = new THREE.Mesh(new THREE.TubeGeometry(curve, 96, 0.32, 8, true), glowMat('#00e5ff', 0.9));
  group.add(rail);
  const coasterCar = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.9, 2.8, 2, 0.1), mat('#ff3e96', 0.3));
  group.add(coasterCar);

  animatedObjects.push((el) => {
    wheelGroup.rotation.z = el * 0.28;
    gondolas.forEach((g) => { g.rotation.z = -wheelGroup.rotation.z; });
    const pt = curve.getPointAt((el * 0.06) % 1);
    const ptAhead = curve.getPointAt((el * 0.06 + 0.02) % 1);
    coasterCar.position.copy(pt).add(new THREE.Vector3(0, 0.65, 0));
    coasterCar.lookAt(ptAhead.x, ptAhead.y + 0.65, ptAhead.z);
  });

  // Bounce & Carnival Kiosk
  addPlat(group, platforms, boxColliders, { x: 0, y: 0.4, z: 0, hw: 2.4, hd: 2.4, h: 0.4, color: '#ff5eb8' });
  platforms[platforms.length - 1].bounce = true;
  platforms[platforms.length - 1].bounceVel = 15.5;
  colliders.push({ x: -18, z: -18, radius: 2.5 });
  actionZones.push({
    id: 'park-prize-booth',
    x: 0,
    z: -12,
    radius: 3.0,
    kind: 'stargaze',
    label: '🎡 Claim Carnival Ride Ticket & Candy (+6 ★)',
    cooldownSec: 15,
    lastUsedAt: -999999,
    onTrigger: () => ({ toast: '🎢 Rode the CozyVerse Coaster & Ferris Wheel! (+6 ★)', rewardStars: 6, holdItem: 'lollipop', sfx: 'win' }),
  });
}

export function buildDeepReefWorld(group, { colliders, actionZones, animatedObjects, fishingSpots, vehicles }) {
  // Glowing Cyan Coral Arches & Sunken Ruins
  for (let i = 0; i < 8; i++) {
    const a = (i / 8) * Math.PI * 2;
    const rx = Math.cos(a) * 18;
    const rz = Math.sin(a) * 18;
    const coral = new THREE.Mesh(new THREE.TorusGeometry(2.6, 0.42, 8, 18, Math.PI), glowMat(['#ff5eb8', '#00e5ff', '#70ffcb', '#ffd447'][i % 4], 0.8));
    coral.position.set(rx, 0.2, rz);
    coral.rotation.y = a + Math.PI / 2;
    group.add(coral);
    colliders.push({ x: rx, z: rz, radius: 1.8 });
  }

  // Sunken Marble Ruin Temple & Treasure Chest
  for (let k = 0; k < 4; k++) {
    const ang = (k / 4) * Math.PI * 2 + 0.7;
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.65, 5.2, 10), mat('#8bbac7', 0.65));
    col.position.set(Math.cos(ang) * 7, 2.6, -10 + Math.sin(ang) * 7);
    group.add(col);
  }
  const chest = new THREE.Mesh(new RoundedBoxGeometry(1.8, 1.1, 1.2, 2, 0.08), glowMat('#ffd447', 1.1));
  chest.position.set(0, 0.6, -10);
  group.add(chest);
  animatedObjects.push((el) => { chest.rotation.y = Math.sin(el * 1.4) * 0.15; });
  actionZones.push({
    id: 'sunken-treasure',
    x: 0,
    z: -10,
    radius: 3.0,
    kind: 'stargaze',
    label: '💎 Open Sunken Ruin Treasure (+7 ★)',
    cooldownSec: 18,
    lastUsedAt: -999999,
    onTrigger: () => ({ toast: '💎 Found Sunken Reef Pearls! (+7 ★)', rewardStars: 7, sfx: 'win' }),
  });

  // Drivable Deep-Sea Submarine
  const subRig = buildDrivableCarRig({ color: '#ffd447', label: 'Deep-Sea Submarine', isSport: true });
  const subDome = new THREE.Mesh(new THREE.SphereGeometry(0.95, 14, 10), glowMat('#00e5ff', 0.55));
  subDome.position.set(0, 1.25, 0.1);
  subRig.group.add(subDome);
  group.add(subRig.group);
  const subCol = { x: 8, z: 6, radius: 1.9 };
  colliders.push(subCol);
  registerDrivableVehicle({ vehicles, actionZones }, subRig, { x: 8, z: 6, rotY: 0, collider: subCol });

  fishingSpots.push({ x: -10, z: 12, radius: 3.5, label: 'Deep-Sea Trench Abyssal Fishing' });
}

export function buildObbyTowerWorld(group, { platforms, boxColliders, actionZones, animatedObjects }) {
  // 24 Rising Vertical Tower Stages + Rising Hazard Laser/Lava Ring
  for (let i = 0; i < 24; i++) {
    const a = i * 0.68;
    const rad = i === 23 ? 0 : 7.5;
    const px = Math.cos(a) * rad;
    const pz = Math.sin(a) * rad;
    const py = 1.4 + i * 1.35;
    const isCp = i === 5 || i === 11 || i === 17 || i === 23;
    addPlat(group, platforms, boxColliders, {
      x: px,
      y: py,
      z: pz,
      hw: isCp ? 3.0 : 2.1,
      hd: isCp ? 3.0 : 2.1,
      h: 0.45,
      color: isCp ? '#48e585' : (i % 2 === 0 ? '#ff5eb8' : '#7b68ff'),
      checkpointIndex: isCp ? i : null,
    });
  }
  const waveRing = new THREE.Mesh(new THREE.CylinderGeometry(16, 16, 0.4, 32), glowMat('#ff4a2b', 1.6));
  waveRing.position.set(0, 1.2, 0);
  group.add(waveRing);
  animatedObjects.push((el) => {
    waveRing.position.y = 0.6 + ((el * 0.45) % 24);
  });
  actionZones.push({
    id: 'tower-summit-crown',
    x: 0,
    z: 0,
    radius: 3.8,
    kind: 'stargaze',
    label: '👑 Obby Tower Summit Reward (+15 ★)',
    cooldownSec: 20,
    lastUsedAt: -999999,
    onTrigger: () => ({ toast: '👑 Conquered the High-Stakes Obby Tower! (+15 ★)', rewardStars: 15, sfx: 'win' }),
  });
}

export function buildMysteryManorWorld(group, { colliders, actionZones }) {
  // Mansion Great Hall + 4 Investigation Task Stations + Voting Table
  const table = new THREE.Mesh(new RoundedBoxGeometry(6, 1.0, 3.2, 2, 0.1), mat('#4b2e3b', 0.55));
  table.position.set(0, 0.5, 0);
  const bell = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.65, 0.35, 16), glowMat('#ff3b5c', 1.6));
  bell.position.set(0, 1.15, 0);
  group.add(table, bell);
  colliders.push({ x: 0, z: 0, radius: 2.8 });

  const tasks = [
    [-16, -12, '🔌 Rewire Manor Fuse Box'],
    [16, -12, '📚 Sort Ancient Library Books'],
    [-16, 12, '🕰️ Tune Grand Clocktower'],
    [16, 12, '🍵 Brew Midnight Tea Task'],
  ];
  tasks.forEach(([tx, tz, lbl], idx) => {
    const term = new THREE.Mesh(new RoundedBoxGeometry(1.8, 1.6, 1.2, 2, 0.08), glowMat('#b86bff', 1.1));
    term.position.set(tx, 0.8, tz);
    group.add(term);
    colliders.push({ x: tx, z: tz, radius: 1.2 });
    actionZones.push({
      id: `manor-task-${idx}`,
      x: tx,
      z: tz + 1.8,
      radius: 2.4,
      kind: 'stargaze',
      label: `${lbl} (+4 ★)`,
      cooldownSec: 15,
      lastUsedAt: -999999,
      onTrigger: () => ({ toast: `✅ Completed Manor Deduction Task! (+4 ★)`, rewardStars: 4, sfx: 'checkpoint' }),
    });
  });

  actionZones.push({
    id: 'manor-meeting',
    x: 0,
    z: 3.5,
    radius: 3.0,
    kind: 'stargaze',
    label: '🕵️ Call Mystery Meeting & Accuse Saboteur (+6 ★)',
    cooldownSec: 18,
    lastUsedAt: -999999,
    onTrigger: () => {
      const roles = ['No Saboteurs near the Library!', 'Clocktower Clue found!', 'Unmasked the Manor Saboteur! (+6 ★)'];
      return { toast: roles[Math.floor(Math.random() * roles.length)], rewardStars: 6, sfx: 'win' };
    },
  });
}

export function buildTradingPlazaWorld(group, { colliders, actionZones, animatedObjects }) {
  const stage = new THREE.Mesh(new THREE.CylinderGeometry(8.5, 9.5, 0.8, 32), mat('#fff5e4', 0.35));
  stage.position.set(0, 0.4, -14);
  const podium = new THREE.Mesh(new RoundedBoxGeometry(2.4, 1.4, 1.5, 2, 0.08), glowMat('#ffd447', 0.9));
  podium.position.set(0, 1.5, -14);
  group.add(stage, podium);
  colliders.push({ x: 0, z: -14, radius: 3.0 });
  animatedObjects.push((el) => { podium.rotation.y = Math.sin(el) * 0.12; });

  actionZones.push({
    id: 'plaza-auction-stage',
    x: 0,
    z: -5,
    radius: 3.6,
    kind: 'open_auctions',
    label: '🔨 Open Live Auction House & Trading Plaza',
    cooldownSec: 0.4,
    lastUsedAt: -999999,
  });

  [-14, -6, 6, 14].forEach((tx, idx) => {
    const tbl = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.9, 1.8, 2, 0.08), mat('#ffffff', 0.38));
    tbl.position.set(tx, 0.45, 8);
    group.add(tbl);
    colliders.push({ x: tx, z: 8, radius: 1.5 });
    actionZones.push({
      id: `trade-tbl-${idx}`,
      x: tx,
      z: 10.2,
      radius: 2.3,
      kind: 'open_pets_trade',
      label: `🤝 Trading Table #${idx + 1} (Trade Pets & Bids)`,
      cooldownSec: 0.4,
      lastUsedAt: -999999,
    });
  });
}

export function buildAcademyCampusWorld(group, { colliders, actionZones, seats }) {
  const classes = [
    { x: -16, z: -14, col: '#ff85c0', title: '🎨 Art Studio Class (+4 ★)', item: 'book' },
    { x: 16, z: -14, col: '#7ed4ff', title: '💻 Studio Coding & Logic Lab (+5 ★)', item: 'gem' },
    { x: -16, z: 14, col: '#ffd447', title: '🏎️ Physics & Racing Class (+5 ★)', item: 'trophy' },
    { x: 16, z: 14, col: '#9cf0c5', title: '🤸 Obby PE Gym Class (+5 ★)', item: 'trophy' },
  ];
  classes.forEach((cl, idx) => {
    const roomFloor = new THREE.Mesh(new RoundedBoxGeometry(11, 0.28, 9, 2, 0.06), mat(cl.col, 0.5));
    roomFloor.position.set(cl.x, 0.14, cl.z);
    const desk = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.9, 1.2, 2, 0.05), mat('#ffffff', 0.4));
    desk.position.set(cl.x, 0.65, cl.z);
    group.add(roomFloor, desk);
    colliders.push({ x: cl.x, z: cl.z, radius: 1.5 });
    seats.push({
      id: `campus-seat-${idx}`,
      label: `Classroom Desk #${idx + 1}`,
      seatPos: new THREE.Vector3(cl.x, 0.55, cl.z + 1.8),
      facingAngle: Math.PI,
      mesh: desk,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
    actionZones.push({
      id: `class-${idx}`,
      x: cl.x,
      z: cl.z + 2.4,
      radius: 2.8,
      kind: 'stargaze',
      label: cl.title,
      cooldownSec: 12,
      lastUsedAt: -999999,
      onTrigger: () => ({ toast: `🎓 A+ Grade earned! Report Card updated (+5 ★)`, rewardStars: 5, holdItem: cl.item, sfx: 'win' }),
    });
  });

  actionZones.push({
    id: 'campus-graduation',
    x: 0,
    z: 0,
    radius: 3.2,
    kind: 'stargaze',
    label: '🎓 Claim Academy Honor Graduate Title & Crown (+8 ★)',
    cooldownSec: 25,
    lastUsedAt: -999999,
    onTrigger: () => ({ toast: '🎓 Graduated from CozyVerse Academy! (+8 ★)', rewardStars: 8, pose: true, sfx: 'win' }),
  });
}
