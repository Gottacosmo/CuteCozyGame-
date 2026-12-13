import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbrMat } from './realisticMaterials.js';
import { buildPrebuiltHouse } from './neighborhoodBuilder.js';

const AWNING_MAT_CACHE = new Map();

function mat(color, roughness = 0.56, kind = 'smooth') {
  if (kind === 'smooth') {
    return new THREE.MeshStandardMaterial({ color, roughness, metalness: 0.04, envMapIntensity: 0.9 });
  }
  return pbrMat(kind, color, { roughness, bumpScale: kind === 'marble' ? 0.004 : 0.012, repX: 2, repY: 2 });
}

function awningMat(color) {
  if (AWNING_MAT_CACHE.has(color)) return AWNING_MAT_CACHE.get(color);
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = color;
  ctx.fillRect(0, 0, 32, 64);
  ctx.fillStyle = '#fff9fc';
  ctx.fillRect(32, 0, 32, 64);
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 1);
  const m = new THREE.MeshStandardMaterial({ map: tex, roughness: 0.68, metalness: 0.02 });
  m._isSharedCached = true;
  AWNING_MAT_CACHE.set(color, m);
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

function addKiosk(group, colliders, actionZones, { x, z, rotY = 0, color = '#ff8ec7', icon = '✨', title, kind, extra = {} }) {
  const k = new THREE.Group();
  k.position.set(x, 0, z);
  k.rotation.y = rotY;
  const base = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.05, 1.5, 2, 0.08), mat('#ffffff', 0.35));
  base.position.y = 0.52;
  base.castShadow = true;
  const trim = new THREE.Mesh(new RoundedBoxGeometry(2.74, 0.2, 1.62, 2, 0.05), mat(color, 0.35));
  trim.position.y = 1.05;
  const signPostL = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.5, 8), mat('#fff5fa', 0.3));
  signPostL.position.set(-1.1, 1.8, -0.5);
  const signPostR = signPostL.clone();
  signPostR.position.x = 1.1;
  const banner = new THREE.Mesh(new RoundedBoxGeometry(2.5, 0.62, 0.16, 2, 0.05), glowMat(color, 0.65));
  banner.position.set(0, 2.35, -0.5);
  k.add(base, trim, signPostL, signPostR, banner);
  group.add(k);
  colliders.push({ x, z, radius: 1.55 });
  actionZones.push({
    id: `kiosk_${kind}_${Math.round(x)}_${Math.round(z)}`,
    x: x + Math.sin(rotY) * 1.4,
    z: z + Math.cos(rotY) * 1.4,
    radius: 2.6,
    kind,
    label: `${icon} ${title}`,
    cooldownSec: 0.4,
    lastUsedAt: -999999,
    ...extra,
  });
}

export function buildLobbySocialHubs(group, { colliders, actionZones, animatedObjects }) {
  // 1. Central Plaza Community Terminals
  addKiosk(group, colliders, actionZones, {
    x: -7.5, z: -20.5, rotY: 0, color: '#ff5eb8', icon: '🛍️',
    title: 'Open Creator Marketplace', kind: 'open_marketplace',
  });
  addKiosk(group, colliders, actionZones, {
    x: -2.5, z: -20.5, rotY: 0, color: '#8f72ff', icon: '🏆',
    title: 'Weekly Contests & Top 10 Badges', kind: 'open_contests',
  });
  addKiosk(group, colliders, actionZones, {
    x: 2.5, z: -20.5, rotY: 0, color: '#00bcd4', icon: '📸',
    title: 'CozyGram Social Feed', kind: 'open_cozygram',
  });
  addKiosk(group, colliders, actionZones, {
    x: 7.5, z: -20.5, rotY: 0, color: '#48c774', icon: '🎮',
    title: 'Quick Play Party Queue', kind: 'open_party_queue',
  });

  // 2. 6 Player-Run Storefront Booths along East/West Promenade
  const boothColors = ['#ff85c0', '#7ed4ff', '#ffd166', '#9cf0c5', '#c5a3ff', '#ff9f6e'];
  const boothCoords = [
    [-25.5, -6, Math.PI / 2],
    [-25.5, 0, Math.PI / 2],
    [-25.5, 6, Math.PI / 2],
    [25.5, -6, -Math.PI / 2],
    [25.5, 0, -Math.PI / 2],
    [25.5, 6, -Math.PI / 2],
  ];
  boothCoords.forEach(([bx, bz, ry], idx) => {
    const col = boothColors[idx % boothColors.length];
    const boothId = `booth_${idx + 1}`;
    const bg = new THREE.Group();
    bg.position.set(bx, 0, bz);
    bg.rotation.y = ry;
    const counter = new THREE.Mesh(new RoundedBoxGeometry(3.4, 1.05, 1.35, 2, 0.08), mat('#ffffff', 0.28, 'smooth'));
    counter.position.y = 0.52;
    const shelf = new THREE.Mesh(new RoundedBoxGeometry(3.1, 0.9, 0.55, 2, 0.05), mat('#e3ba98', 0.52, 'wood'));
    shelf.position.set(0, 0.95, -0.95);
    const awning = new THREE.Mesh(new RoundedBoxGeometry(3.7, 0.25, 2.5, 2, 0.06), awningMat(col));
    awning.position.set(0, 2.55, -0.15);
    awning.rotation.x = 0.14;
    const pL = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.5, 8), mat('#ffffff', 0.25, 'smooth'));
    pL.position.set(-1.6, 1.25, 0.5);
    const pR = pL.clone();
    pR.position.x = 1.6;
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.26, 0), glowMat(col, 1.2));
    gem.position.set(0, 2.95, 0.2);
    bg.add(counter, shelf, awning, pL, pR, gem);
    group.add(bg);
    colliders.push({ x: bx, z: bz, radius: 1.85 });
    animatedObjects.push((el) => { gem.rotation.y = el * 1.8 + idx; });
    actionZones.push({
      id: `shop_${boothId}`,
      x: bx + Math.sin(ry) * 1.9,
      z: bz + Math.cos(ry) * 1.9,
      radius: 2.5,
      kind: 'open_player_shop',
      label: `🏪 Open Storefront #${idx + 1} (Claim / Stock / Shop)`,
      cooldownSec: 0.4,
      lastUsedAt: -999999,
      boothId,
    });
  });
}

export function buildCozyIslandWorld(group, { colliders, actionZones, animatedObjects, fishingSpots }) {
  // Island landmass above turquoise sea
  const sea = new THREE.Mesh(
    new THREE.CylinderGeometry(64, 64, 0.2, 48),
    new THREE.MeshPhysicalMaterial({ color: '#36c7d9', transparent: true, opacity: 0.86, roughness: 0.1 })
  );
  sea.position.set(0, -0.08, 0);
  group.add(sea);

  const sand = new THREE.Mesh(new THREE.CylinderGeometry(36, 39, 0.5, 42), mat('#f5dfa6', 0.88, 'sand'));
  sand.position.set(0, 0.02, 0);
  sand.receiveShadow = true;
  const meadow = new THREE.Mesh(new THREE.CylinderGeometry(28.5, 31, 0.36, 40), mat('#7dcf6b', 0.84, 'grass'));
  meadow.position.set(0, 0.18, 0);
  meadow.receiveShadow = true;
  group.add(sand, meadow);

  // Homestead Barn & Farmers Market Stall
  const barn = new THREE.Mesh(new RoundedBoxGeometry(7.2, 4.6, 6.0, 2, 0.1), mat('#e05858', 0.6));
  barn.position.set(-14, 2.4, -14);
  barn.castShadow = true;
  const roof = new THREE.Mesh(new THREE.ConeGeometry(5.6, 2.8, 4), mat('#613b2c', 0.7));
  roof.rotation.y = Math.PI / 4;
  roof.position.set(-14, 6.0, -14);
  group.add(barn, roof);
  colliders.push({ x: -14, z: -14, radius: 4.1 });

  addKiosk(group, colliders, actionZones, {
    x: 12, z: -12, rotY: -0.4, color: '#ff9642', icon: '🧺',
    title: 'Sunday Farmers Market (Sell Harvest Crates for ★)', kind: 'open_island_panel',
  });

  // 12 Interactive Farm Plots (3x4 Grid in Front Pasture)
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 4; col++) {
      const idx = row * 4 + col;
      const px = -6.0 + col * 4.0;
      const pz = -3.0 + row * 4.2;
      const soil = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.25, 2.6, 2, 0.05), mat('#6b4730', 0.92));
      soil.position.set(px, 0.42, pz);
      const cropNode = new THREE.Group();
      cropNode.position.set(px, 0.56, pz);
      group.add(soil, cropNode);
      actionZones.push({
        id: `farm-plot-${idx}`,
        x: px,
        z: pz,
        radius: 2.0,
        kind: 'farm_plot',
        plotIdx: idx,
        cropNode,
        label: `🌱 Island Farm Plot #${idx + 1} (Plant / Water / Harvest)`,
        cooldownSec: 0.4,
        lastUsedAt: -999999,
      });
    }
  }

  // Cute Farm Animals (Cow, Sheep, Chicken, Honeybee Hive)
  const animals = [
    { x: -12, z: -5, col: '#ffffff', spot: '#322b28', name: 'Dairy Cow', prod: 'Fresh Milk 🥛' },
    { x: -8, z: -8, col: '#fff7f0', spot: '#ffb8db', name: 'Cloud Sheep', prod: 'Soft Wool 🧶' },
    { x: -16, z: -7, col: '#ffe078', spot: '#ff6e40', name: 'Cozy Hen', prod: 'Golden Egg 🥚' },
    { x: 15, z: 4, col: '#ffd447', spot: '#2b2218', name: 'Honey Hive', prod: 'Wild Honey 🍯' },
  ];
  animals.forEach((an, i) => {
    const ag = new THREE.Group();
    ag.position.set(an.x, 0.65, an.z);
    const body = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.85, 1.4, 3, 0.2), mat(an.col, 0.7));
    const head = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.68, 0.68, 3, 0.16), mat(an.spot, 0.6));
    head.position.set(0, 0.52, 0.68);
    ag.add(body, head);
    group.add(ag);
    colliders.push({ x: an.x, z: an.z, radius: 1.0 });
    animatedObjects.push((el) => {
      ag.position.y = 0.68 + Math.abs(Math.sin(el * 2.5 + i)) * 0.14;
      ag.rotation.y = Math.sin(el * 0.7 + i) * 0.6;
    });
    actionZones.push({
      id: `animal-${i}`,
      x: an.x,
      z: an.z,
      radius: 2.4,
      kind: 'farm_animal',
      animalName: an.name,
      produce: an.prod,
      label: `🐄 Feed ${an.name} & Collect ${an.prod}`,
      cooldownSec: 12,
      lastUsedAt: -999999,
    });
  });

  // Wooden Fishing Pier extending over sea
  const pier = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.3, 12, 2, 0.04), mat('#b37a4c', 0.68, 'wood'));
  pier.position.set(0, 0.38, 34);
  group.add(pier);
  fishingSpots.push({ x: 0, z: 39.5, radius: 3.6, label: 'Island Tropical Pier' });

  return { waterMesh: sea };
}

export function buildConcertArenaWorld(group, { colliders, actionZones, animatedObjects, seats }) {
  // Arena dark shimmer floor
  const arenaFloor = new THREE.Mesh(new THREE.CylinderGeometry(44, 44, 0.25, 48), mat('#181326', 0.32));
  arenaFloor.position.set(0, -0.02, 0);
  arenaFloor.receiveShadow = true;
  group.add(arenaFloor);

  // Raised Neon Concert Stage (North Side)
  const stageDeck = new THREE.Mesh(new RoundedBoxGeometry(24, 1.4, 12, 2, 0.08), mat('#241a3d', 0.35));
  stageDeck.position.set(0, 0.7, -18);
  const stageTrim = new THREE.Mesh(new THREE.BoxGeometry(24.3, 0.22, 12.3), glowMat('#ff3ea5', 1.6));
  stageTrim.position.set(0, 1.38, -18);
  const screenMat = glowMat('#7047ff', 1.25);
  const backdrop = new THREE.Mesh(new RoundedBoxGeometry(20, 8.5, 0.6, 2, 0.1), screenMat);
  backdrop.position.set(0, 5.8, -23.5);
  group.add(stageDeck, stageTrim, backdrop);
  colliders.push({ x: 0, z: -22, radius: 4.5 });

  // Animated Synchronized Laser Beams
  const lasers = [];
  const laserCols = ['#ff3ea5', '#00e5ff', '#ffd447', '#9b72ff', '#48ff9c', '#ff6e40'];
  for (let i = 0; i < 6; i++) {
    const lMat = new THREE.MeshBasicMaterial({
      color: laserCols[i],
      transparent: true,
      opacity: 0.42,
      side: THREE.DoubleSide,
    });
    const beam = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 1.45, 22, 12, 1, true), lMat);
    beam.position.set(-10 + i * 4, 11.2, -18);
    group.add(beam);
    lasers.push({ beam, mat: lMat, phase: i * 0.9 });
  }

  let lightMode = 'rainbow';
  let fireworkBurstUntil = 0;
  const fwGroup = new THREE.Group();
  fwGroup.position.set(0, 13, -18);
  const fwParticles = [];
  for (let i = 0; i < 36; i++) {
    const pm = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.28, 0),
      glowMat(laserCols[i % laserCols.length], 2.0)
    );
    const phi = Math.acos(1 - (2 * (i + 0.5)) / 36);
    const theta = Math.PI * (1 + Math.sqrt(5)) * i;
    pm.userData.dir = new THREE.Vector3(Math.sin(phi) * Math.cos(theta), Math.cos(phi), Math.sin(phi) * Math.sin(theta));
    pm.visible = false;
    fwGroup.add(pm);
    fwParticles.push(pm);
  }
  group.add(fwGroup);

  animatedObjects.push((el) => {
    lasers.forEach((l, idx) => {
      l.beam.rotation.z = Math.sin(el * 2.2 + l.phase) * 0.52;
      l.beam.rotation.x = Math.cos(el * 1.7 + l.phase) * 0.38 + 0.35;
      if (lightMode === 'rainbow') {
        l.mat.color.setHSL(((el * 0.18 + idx * 0.15) % 1), 0.9, 0.62);
      }
    });
    if (el < fireworkBurstUntil) {
      const t = 1 - (fireworkBurstUntil - el) / 2.2;
      fwParticles.forEach((p) => {
        p.visible = true;
        p.position.copy(p.userData.dir).multiplyScalar(t * 14);
        p.scale.setScalar(Math.max(0.1, 1.3 - t));
      });
    } else {
      fwParticles.forEach((p) => { p.visible = false; });
    }
  });

  // VIP Seating Arcs facing stage
  [-14, -7, 0, 7, 14].forEach((sx, si) => {
    const bench = new THREE.Mesh(new RoundedBoxGeometry(4.5, 0.6, 1.3, 2, 0.06), mat('#ff8ec7', 0.45));
    bench.position.set(sx, 0.35, 10 + Math.abs(sx) * 0.18);
    group.add(bench);
    seats.push({
      id: `arena-seat-${si}`,
      label: `Arena VIP Lounge #${si + 1}`,
      seatPos: new THREE.Vector3(sx, 0.72, 10 + Math.abs(sx) * 0.18),
      facingAngle: Math.PI,
      mesh: bench,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  });

  // DJ Stage Booth Control & Event Drop Kiosks
  addKiosk(group, colliders, actionZones, {
    x: 0, z: -10, rotY: 0, color: '#00e5ff', icon: '🎛️',
    title: 'Live Concert DJ & Event Console', kind: 'open_concert_controls',
  });
  addKiosk(group, colliders, actionZones, {
    x: 10, z: -8, rotY: -0.5, color: '#ffd447', icon: '🎁',
    title: 'Claim Arena Live Event Drop (+8 ★)', kind: 'stargaze',
    extra: {
      cooldownSec: 20,
      onTrigger: () => ({ toast: '🎁 Grabbed an exclusive Concert Glowstick & (+8 ★)!', rewardStars: 8, holdItem: 'sparkler', sfx: 'win' }),
    },
  });

  return {
    triggerConcertFx(fxKind, value) {
      if (fxKind === 'lights') {
        lightMode = value === 'rainbow' ? 'rainbow' : 'solid';
        const col = value === 'cyber' ? '#00e5ff' : value === 'gold' ? '#ffd447' : '#ff3ea5';
        screenMat.color.set(col);
        screenMat.emissive.set(col);
        if (lightMode === 'solid') lasers.forEach((l) => l.mat.color.set(col));
      } else if (fxKind === 'fireworks') {
        fireworkBurstUntil = performance.now() / 1000 + 2.2;
      }
    },
  };
}

export function buildSharedStreetWorld(group, { colliders, boxColliders, platforms, seats, actionZones, animatedObjects }) {
  const streetAsphalt = new THREE.Mesh(new THREE.BoxGeometry(10, 0.12, 106), pbrMat('asphalt', '#2f3440', { repX: 2, repY: 18 }));
  streetAsphalt.position.set(0, 0.06, 0);
  streetAsphalt.receiveShadow = true;
  const curbL = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.08, 106), mat('#e6dfd8', 0.7));
  curbL.position.set(-6.1, 0.04, 0);
  const curbR = curbL.clone();
  curbR.position.x = 6.1;
  group.add(streetAsphalt, curbL, curbR);

  // 15 Neighbor House Lots along Shared Street (7 West + 7 East + 1 Grand Cul-de-sac Head)
  const lots = [];
  for (let i = 0; i < 7; i++) lots.push({ x: -18, z: -42 + i * 14, rotY: Math.PI / 2 });
  for (let i = 0; i < 7; i++) lots.push({ x: 18, z: -42 + i * 14, rotY: -Math.PI / 2 });
  lots.push({ x: 0, z: -50, rotY: 0 });

  lots.forEach((lp, idx) => {
    buildPrebuiltHouse(group, colliders, boxColliders, platforms, seats, actionZones, animatedObjects, {
      lotNum: idx + 1,
      x: lp.x,
      z: lp.z,
      rotY: lp.rotY,
      styleIdx: idx + 2,
    });
    // Interactive Glowing Doorbell right at street edge
    const dbX = lp.x + Math.sin(lp.rotY) * 6.2;
    const dbZ = lp.z + Math.cos(lp.rotY) * 6.2;
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 1.15, 8), mat('#ffffff', 0.4));
    post.position.set(dbX, 0.57, dbZ);
    const bell = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), glowMat('#ffd447', 1.4));
    bell.position.set(dbX, 1.2, dbZ);
    group.add(post, bell);
    actionZones.push({
      id: `doorbell-lot-${idx + 1}`,
      x: dbX,
      z: dbZ,
      radius: 2.1,
      kind: 'street_doorbell',
      lotNum: idx + 1,
      label: `🔔 Ring Neighbor Lot #${idx + 1} Doorbell`,
      cooldownSec: 4,
      lastUsedAt: -999999,
    });
  });
}

export function buildClubhouseWorld(group, { colliders, actionZones, seats }) {
  const plaza = new THREE.Mesh(new RoundedBoxGeometry(36, 0.24, 30, 2, 0.08), mat('#fff2f8', 0.36));
  plaza.position.set(0, 0.12, 0);
  plaza.receiveShadow = true;
  group.add(plaza);

  const archL = new THREE.Mesh(new THREE.BoxGeometry(1.2, 6, 1.2), mat('#9b72cf', 0.4));
  archL.position.set(-7, 3, -12);
  const archR = archL.clone();
  archR.position.x = 7;
  const archTop = new THREE.Mesh(new RoundedBoxGeometry(16, 1.2, 1.4, 2, 0.08), glowMat('#ff8ec7', 0.75));
  archTop.position.set(0, 6.2, -12);
  group.add(archL, archR, archTop);

  [-5, 0, 5].forEach((sx, i) => {
    const sofa = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.75, 1.4, 3, 0.12), mat('#ffb3d8', 0.55));
    sofa.position.set(sx, 0.48, -2);
    group.add(sofa);
    seats.push({
      id: `club-seat-${i}`,
      label: `Club Lounge Sofa #${i + 1}`,
      seatPos: new THREE.Vector3(sx, 0.85, -2),
      facingAngle: 0,
      mesh: sofa,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  });

  addKiosk(group, colliders, actionZones, {
    x: 0, z: -7.5, rotY: 0, color: '#9b72cf', icon: '🛡️',
    title: 'Open Clubs, Bank & Shared Clubhouse', kind: 'open_clubs',
  });
}
