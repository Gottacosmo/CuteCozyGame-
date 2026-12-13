import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { getPlace } from './places.js';
import { createFurnitureByType, getFurnitureMeta, registerSeatsForItem } from './furnitureCatalog.js';
import { pbrMat, makeRealisticWaterMaterial, disposeObjectHierarchy } from './realisticMaterials.js';
import { addRealisticObjectsSuite, addRealisticSedanCar } from './placeProps.js';
import { addExtraWorldThings } from './worldFeatures.js';
import { buildNeighborhoodWorld } from './neighborhoodBuilder.js';
import {
  buildLobbySocialHubs,
  buildCozyIslandWorld,
  buildConcertArenaWorld,
  buildSharedStreetWorld,
  buildClubhouseWorld,
} from './newWorldsBuilder.js';
import {
  buildCreatorMallWorld,
  buildThemeParkWorld,
  buildDeepReefWorld,
  buildObbyTowerWorld,
  buildMysteryManorWorld,
  buildTradingPlazaWorld,
  buildAcademyCampusWorld,
} from './expansionWorldsBuilder.js';
import { buildPlaceTerrain, buildPlaceBackdrop, getBiomeTerrainHeight } from './terrainAndBackdrop.js';

let _currentTerrainYAt = () => 0;

function createLobbyTileTexture() {
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#fff5ee';
  ctx.fillRect(0, 0, 256, 256);
  const colors = ['#fff5ee', '#ffeef6', '#f7eaf2', '#fdf2ea'];
  const step = 64;
  for (let y = 0; y < 256; y += step) {
    for (let x = 0; x < 256; x += step) {
      ctx.fillStyle = colors[((x / step) + (y / step)) % colors.length];
      ctx.fillRect(x, y, step, step);
      ctx.strokeStyle = 'rgba(235, 198, 214, 0.45)';
      ctx.lineWidth = 2;
      ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(14, 14);
  return tex;
}

function mat(color, roughness = 0.55, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.05,
    ...extra,
  });
}

function glowMat(color, intensity = 1.6) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.25,
  });
}

function placeOutdoorFurniture(parent, type, x, z, rotY, seats, colliders, baseY = 0, uidSuffix = '') {
  const mesh = createFurnitureByType(type);
  mesh.position.set(x, baseY, z);
  mesh.rotation.y = rotY;
  parent.add(mesh);

  const meta = getFurnitureMeta(type);
  if (meta.radius > 0) {
    colliders.push({ x, z, radius: meta.radius * 0.78 });
  }
  const prevLen = seats.length;
  registerSeatsForItem({ uid: `out-${type}-${x.toFixed(1)}-${z.toFixed(1)}${uidSuffix}`, type, x, z, rotY }, mesh, seats);
  for (let i = prevLen; i < seats.length; i++) {
    seats[i].seatPos.y += baseY;
  }
  return mesh;
}

function addPlatformBox(parent, platforms, { x, y, z, w, h, d, color, roughness = 0.65, boost = false, bounce = false, bounceVel = 10.6 }) {
  const mesh = new THREE.Mesh(
    new RoundedBoxGeometry(w, h, d, 2, Math.min(0.08, h * 0.25)),
    mat(color, roughness)
  );
  mesh.position.set(x, y - h / 2, z);
  mesh.receiveShadow = true;
  mesh.castShadow = true;
  parent.add(mesh);
  platforms.push({ x, y, z, hw: w / 2, hd: d / 2, active: true, boost, bounce, bounceVel });
  return mesh;
}

function addHangoutDeck(parent, platforms, seats, colliders, { x, z, w = 8.4, d = 6.8, h = 0.28, deckColor = '#c99765', trimColor = '#8c5a3c', items = [] }) {
  addPlatformBox(parent, platforms, { x, y: h, z, w, h, d, color: deckColor, roughness: 0.7 });
  const border = new THREE.Mesh(
    new THREE.BoxGeometry(w + 0.28, h * 0.55, d + 0.28),
    mat(trimColor, 0.75)
  );
  border.position.set(x, h * 0.28, z);
  parent.add(border);

  // Corner warm string-light posts on deck
  [[-w / 2 + 0.25, -d / 2 + 0.25], [w / 2 - 0.25, -d / 2 + 0.25]].forEach(([ox, oz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.07, 2.5, 8), mat(trimColor, 0.6));
    post.position.set(x + ox, h + 1.25, z + oz);
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), glowMat('#ffe4a8', 1.8));
    bulb.position.set(x + ox, h + 2.55, z + oz);
    parent.add(post, bulb);
  });

  items.forEach((it, idx) => {
    placeOutdoorFurniture(parent, it.type, x + (it.dx || 0), z + (it.dz || 0), it.rotY || 0, seats, colliders, h, `-d${idx}`);
  });
}

function addWalkableSteps(parent, platforms, { x, z, steps = 4, w = 3.2, stepDepth = 0.9, totalH = 1.4, dir = 'z', color = '#d9b589' }) {
  const stepH = totalH / steps;
  for (let i = 0; i < steps; i++) {
    const topY = (i + 1) * stepH;
    const offset = i * stepDepth;
    const sx = dir === 'x' ? x + offset : dir === '-x' ? x - offset : x;
    const sz = dir === 'z' ? z + offset : dir === '-z' ? z - offset : z;
    const bw = dir === 'x' || dir === '-x' ? stepDepth : w;
    const bd = dir === 'z' || dir === '-z' ? stepDepth : w;
    addPlatformBox(parent, platforms, { x: sx, y: topY, z: sz, w: bw, h: topY, d: bd, color, roughness: 0.72 });
  }
}

function addArchedBridge(parent, platforms, colliders, { x, z, rotY = 0, len = 10.5, width = 3.2, plankColor = '#c94b4b', railColor = '#a83232' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const segments = 9;
  const segLen = len / segments;
  for (let i = 0; i < segments; i++) {
    const t = i / (segments - 1);
    const arcY = Math.sin(t * Math.PI) * 0.88 + 0.24;
    const localZ = (t - 0.5) * (len - segLen);
    const plank = new THREE.Mesh(new RoundedBoxGeometry(width, 0.22, segLen + 0.08, 2, 0.03), mat(plankColor, 0.6));
    plank.position.set(0, arcY - 0.11, localZ);
    plank.castShadow = true;
    plank.receiveShadow = true;
    g.add(plank);

    // Compute world position for platform box
    const cos = Math.cos(rotY);
    const sin = Math.sin(rotY);
    const wx = x + localZ * sin;
    const wz = z + localZ * cos;
    const hw = Math.abs(rotY) > 0.7 ? segLen * 0.6 : width / 2;
    const hd = Math.abs(rotY) > 0.7 ? width / 2 : segLen * 0.6;
    platforms.push({ x: wx, y: arcY, z: wz, hw, hd, active: true });

    if (i % 2 === 0 || i === segments - 1) {
      [-width / 2 + 0.14, width / 2 - 0.14].forEach((rx) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.9, 8), mat(railColor, 0.55));
        post.position.set(rx, arcY + 0.4, localZ);
        const cap = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), glowMat('#ffe8b8', 1.2));
        cap.position.set(rx, arcY + 0.9, localZ);
        g.add(post, cap);
      });
    }
  }
  parent.add(g);
}

function addBouncePad(parent, platforms, animatedObjects, { x, z, radius = 1.65, y = 0.22, color = '#ff5eb8', rimColor = '#ffffff', bounceVel = 11.4 }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const frame = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius * 1.08, y, 20), mat(rimColor, 0.35));
  frame.position.y = y / 2;
  const pad = new THREE.Mesh(
    new THREE.CylinderGeometry(radius * 0.84, radius * 0.84, 0.08, 20),
    glowMat(color, 0.95)
  );
  pad.position.y = y + 0.03;
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(radius * 0.65, 0.05, 8, 24),
    glowMat('#ffffff', 1.4)
  );
  ring.rotation.x = Math.PI / 2;
  ring.position.y = y + 0.08;
  g.add(frame, pad, ring);
  parent.add(g);

  platforms.push({ x, y: y + 0.06, z, hw: radius * 0.95, hd: radius * 0.95, active: true, bounce: true, bounceVel });
  animatedObjects.push((el) => {
    ring.scale.setScalar(0.95 + Math.sin(el * 4.5 + x) * 0.06);
  });
}

function addBoostStrip(parent, platforms, animatedObjects, { x, z, w = 2.6, d = 6.5, color = '#00e5ff' }) {
  const base = addPlatformBox(parent, platforms, { x, y: 0.07, z, w, h: 0.07, d, color: '#1b2138', roughness: 0.3, boost: true });
  const chevrons = [];
  for (let i = -2; i <= 2; i++) {
    const ch = new THREE.Mesh(new THREE.BoxGeometry(w * 0.72, 0.03, 0.35), glowMat(color, 1.8));
    ch.position.set(x, 0.09, z + i * 1.15);
    parent.add(ch);
    chevrons.push(ch);
  }
  animatedObjects.push((el) => {
    chevrons.forEach((c, idx) => {
      c.material.emissiveIntensity = 1.0 + Math.max(0, Math.sin(el * 6 - idx * 0.9)) * 1.6;
    });
  });
  return base;
}

function addBench(parent, x, z, rotY, color, trimColor, seats, colliders) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const seat = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.14, 0.72, 3, 0.04), mat(color, 0.45));
  seat.position.y = 0.48;
  seat.castShadow = true;
  const back = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.52, 0.12, 3, 0.04), mat(color, 0.45));
  back.position.set(0, 0.82, -0.3);
  [-0.85, 0.85].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.62), mat(trimColor, 0.35));
    leg.position.set(lx, 0.23, 0);
    g.add(leg);
  });
  g.add(seat, back);
  parent.add(g);

  seats.push({
    id: `bench-${x.toFixed(1)}-${z.toFixed(1)}`,
    label: 'Park Bench',
    seatPos: new THREE.Vector3(x, 0.54, z),
    facingAngle: rotY,
    mesh: g,
    baseScale: new THREE.Vector3(1, 1, 1),
  });
  colliders.push({ x, z, radius: 0.9 });
}

function addDirectionSign(parent, x, z, rotY, arrows = [], colliders = null) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const post = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.12, 2.9, 8), mat('#754f34', 0.75));
  post.position.y = 1.45;
  post.castShadow = true;
  g.add(post);

  arrows.forEach((arr, idx) => {
    const dir = arr.dir >= 0 ? 1 : -1;
    const py = 2.45 - idx * 0.48;
    const board = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.34, 0.09, 2, 0.03), mat(arr.color || '#ffd9ec', 0.38));
    board.position.set(dir * 0.42, py, 0);
    const tip = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.34, 4), mat(arr.tipColor || '#ff6eb4', 0.35));
    tip.rotation.z = dir > 0 ? -Math.PI / 2 : Math.PI / 2;
    tip.rotation.x = Math.PI / 4;
    tip.position.set(dir * 1.24, py, 0);
    g.add(board, tip);
  });

  parent.add(g);
  if (colliders) colliders.push({ x, z, radius: 0.4 });
}

function addGrassAndFlowers(parent, count, radiusMin, radiusMax, grassColor = '#5dbb63', flowerColors = ['#ff9ecb', '#ffe875', '#ffffff']) {
  const grassGeo = new THREE.ConeGeometry(0.09, 0.42, 4);
  const grassM = mat(grassColor, 0.8);
  const petalMList = flowerColors.map((c) => mat(c, 0.55));
  const stemM = mat('#4da356', 0.75);
  const centerM = mat('#ffe066', 0.4);
  const flowerGeo = new THREE.SphereGeometry(0.12, 7, 6);

  for (let i = 0; i < count; i++) {
    const a = (i * 2.39996) % (Math.PI * 2);
    const r = radiusMin + ((i * 17.3) % 1) * (radiusMax - radiusMin);
    const x = Math.cos(a) * r;
    const z = Math.sin(a) * r;
    if (Math.abs(x) < 4.5 && Math.abs(z - 7) < 4.5) continue;

    const cluster = new THREE.Group();
    cluster.position.set(x, _currentTerrainYAt(x, z), z);
    for (let b = 0; b < 3; b++) {
      const blade = new THREE.Mesh(grassGeo, grassM);
      blade.position.set((b - 1) * 0.14, 0.2, (b % 2) * 0.1);
      blade.rotation.z = (b - 1) * 0.18;
      cluster.add(blade);
    }
    if (i % 3 === 0) {
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.36, 5), stemM);
      stem.position.set(0.18, 0.18, -0.08);
      const bloom = new THREE.Mesh(flowerGeo, petalMList[i % petalMList.length]);
      bloom.scale.set(1.2, 0.65, 1.2);
      bloom.position.set(0.18, 0.38, -0.08);
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.05, 6, 5), centerM);
      bud.position.set(0.18, 0.42, -0.08);
      cluster.add(stem, bloom, bud);
    }
    parent.add(cluster);
  }
}

function addTree(parent, x, z, style = 'sakura', colliders = null) {
  const g = new THREE.Group();
  g.position.set(x, _currentTerrainYAt(x, z), z);
  const barkMat = pbrMat('bark', style === 'palm' ? '#8c623d' : '#664636', { roughness: 0.88, repX: 1, repY: 3 });

  if (style === 'palm') {
    const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 0.45, 8), barkMat);
    rootFlare.position.y = 0.22;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 4.6, 10), barkMat);
    trunk.position.y = 2.3;
    trunk.rotation.z = 0.08;
    trunk.castShadow = true;
    g.add(rootFlare, trunk);
    const frondMat = pbrMat('foliage', '#46ab5e', { roughness: 0.58, repX: 2, repY: 1 });
    for (let i = 0; i < 7; i++) {
      const a = (i / 7) * Math.PI * 2;
      const leaf = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.1, 0.55, 2, 0.04), frondMat);
      leaf.position.set(Math.cos(a) * 1.0 - 0.15, 4.55, Math.sin(a) * 1.0);
      leaf.rotation.y = -a;
      leaf.rotation.z = -0.28;
      leaf.castShadow = true;
      g.add(leaf);
    }
  } else if (style === 'pine') {
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.34, 1.9, 10), barkMat);
    trunk.position.y = 0.95;
    trunk.castShadow = true;
    g.add(trunk);
    const pineNeedle = pbrMat('foliage', '#2f6142', { roughness: 0.78, repX: 2, repY: 2 });
    const snowMat = pbrMat('stone', '#edf5fc', { roughness: 0.82, repX: 2, repY: 2 });
    [2.3, 3.45, 4.5].forEach((cy, idx) => {
      const cone = new THREE.Mesh(
        new THREE.ConeGeometry(1.9 - idx * 0.4, 2.05, 11),
        idx === 2 ? snowMat : pineNeedle
      );
      cone.position.y = cy;
      cone.castShadow = true;
      cone.receiveShadow = true;
      g.add(cone);
    });
  } else if (style === 'bamboo') {
    const bamMat = pbrMat('wood', '#6eb863', { roughness: 0.42, repX: 1, repY: 3 });
    const leafMat = pbrMat('foliage', '#569c4d', { roughness: 0.68, repX: 2, repY: 2 });
    for (let i = 0; i < 4; i++) {
      const stalk = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 5.2, 8), bamMat);
      stalk.position.set(((i % 2) - 0.5) * 0.45, 2.6, (Math.floor(i / 2) - 0.5) * 0.45);
      stalk.castShadow = true;
      g.add(stalk);
    }
    const crown = new THREE.Mesh(new THREE.SphereGeometry(1.3, 12, 10), leafMat);
    crown.scale.set(1.3, 0.65, 1.3);
    crown.position.y = 5.1;
    crown.castShadow = true;
    g.add(crown);
  } else {
    const leafCol =
      style === 'sakura'
        ? '#ffa8d2'
        : style === 'autumn'
        ? '#d9763d'
        : style === 'neon'
        ? '#ff4dc4'
        : '#4ea85a';
    const leafMat = pbrMat('foliage', leafCol, { roughness: 0.72, repX: 2, repY: 2 });
    const rootFlare = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.48, 0.45, 8), barkMat);
    rootFlare.position.y = 0.22;
    const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.31, 2.7, 10), barkMat);
    trunk.position.y = 1.35;
    trunk.castShadow = true;
    const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.4, 7), barkMat);
    b1.position.set(0.45, 2.55, 0.15);
    b1.rotation.z = -0.58;
    const b2 = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.16, 1.3, 7), barkMat);
    b2.position.set(-0.4, 2.45, -0.2);
    b2.rotation.z = 0.54;
    const crown1 = new THREE.Mesh(new THREE.SphereGeometry(1.65, 12, 10), leafMat);
    crown1.position.set(0, 3.55, 0);
    crown1.castShadow = true;
    const crown2 = new THREE.Mesh(new THREE.SphereGeometry(1.22, 10, 8), leafMat);
    crown2.position.set(0.95, 3.1, 0.42);
    crown2.castShadow = true;
    const crown3 = new THREE.Mesh(new THREE.SphereGeometry(1.12, 10, 8), leafMat);
    crown3.position.set(-0.88, 3.05, -0.35);
    crown3.castShadow = true;
    g.add(rootFlare, trunk, b1, b2, crown1, crown2, crown3);
  }

  parent.add(g);
  if (colliders) colliders.push({ x, z, radius: 0.6 });
  return g;
}

function addLampPost(parent, x, z, glowColor = '#ffe4a8') {
  const g = new THREE.Group();
  g.position.set(x, _currentTerrainYAt(x, z), z);
  const ironMat = pbrMat('metal', '#292d36', { roughness: 0.34, metalness: 0.78, repX: 1, repY: 1 });
  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.24, 0.5, 10), ironMat);
  base.position.y = 0.25;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.1, 3.6, 10), ironMat);
  pole.position.y = 2.0;
  pole.castShadow = true;
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.04, 0.42, 8), ironMat);
  arm.position.set(0, 3.75, 0);
  const lanternCap = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.22, 8), ironMat);
  lanternCap.position.y = 4.24;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), glowMat(glowColor, 1.9));
  bulb.position.y = 3.98;
  g.add(base, pole, arm, lanternCap, bulb);
  parent.add(g);
}

function addFruitHarvestZone(
  parent,
  animatedObjects,
  actionZones,
  colliders,
  { x, z, treeStyle = 'green', fruitColor = '#ff3b5c', fruitEmoji = '🍎', fruitName = 'Crisp Apple', holdItem = 'fruit', rewardStars = 2, isCrystal = false }
) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  if (isCrystal) {
    const baseRock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.1, 0), mat('#555d75', 0.85));
    baseRock.scale.set(1.2, 0.7, 1.2);
    baseRock.position.y = 0.4;
    g.add(baseRock);
  } else if (treeStyle === 'bush') {
    const bush = new THREE.Mesh(new THREE.SphereGeometry(1.15, 10, 8), mat('#3f8f4e', 0.75));
    bush.scale.set(1.25, 0.85, 1.25);
    bush.position.y = 0.7;
    g.add(bush);
  } else if (treeStyle === 'patch') {
    const mound = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.2, 12), mat('#694b34', 0.85));
    mound.position.y = 0.1;
    g.add(mound);
  } else {
    addTree(parent, x, z, treeStyle, colliders);
  }

  // Interactive harvestable 3D orbs around waist/chest height so players can clearly see & grab them
  const harvestGroup = new THREE.Group();
  harvestGroup.position.set(x, 0, z);
  const items = [];
  for (let i = 0; i < 3; i++) {
    const a = (i / 3) * Math.PI * 2 + 0.3;
    const mesh = isCrystal
      ? new THREE.Mesh(new THREE.OctahedronGeometry(0.28, 0), glowMat(fruitColor, 1.4))
      : new THREE.Mesh(new THREE.SphereGeometry(0.23, 10, 10), mat(fruitColor, 0.3, { emissive: fruitColor, emissiveIntensity: 0.2 }));
    mesh.position.set(Math.cos(a) * 0.95, isCrystal ? 0.95 + i * 0.15 : 1.35 + (i % 2) * 0.35, Math.sin(a) * 0.95);
    harvestGroup.add(mesh);
    items.push(mesh);
  }
  parent.add(g);
  parent.add(harvestGroup);

  const ring = new THREE.Mesh(new THREE.RingGeometry(1.3, 1.55, 24), glowMat(fruitColor, 1.1));
  ring.rotation.x = -Math.PI / 2;
  ring.position.set(x, 0.04, z);
  parent.add(ring);

  if (isCrystal || treeStyle === 'bush') colliders.push({ x, z, radius: 0.9 });

  let readyAt = 0;
  animatedObjects.push((el) => {
    const now = performance.now();
    const s = now >= readyAt ? 1 : 0.18;
    items.forEach((m, idx) => {
      m.scale.setScalar(s);
      m.rotation.y = el * 1.4 + idx;
      m.position.y += Math.sin(el * 2.5 + idx) * 0.002;
    });
  });

  actionZones.push({
    id: `fruit-${fruitName}-${x.toFixed(1)}-${z.toFixed(1)}`,
    x,
    z,
    radius: 3.1,
    kind: 'pick_fruit',
    label: `Harvest ${fruitEmoji} ${fruitName}`,
    cooldownSec: 16,
    lastUsedAt: -999999,
    onTrigger: () => {
      readyAt = performance.now() + 16000;
      return {
        toast: `Picked ${fruitEmoji} ${fruitName}! (+${rewardStars} ★)`,
        rewardStars,
        holdItem,
        bagItem: { id: `pick_${fruitName.toLowerCase().replace(/\s+/g, '_')}`, emoji: fruitEmoji, label: fruitName, cost: 0 },
        sfx: isCrystal ? 'checkpoint' : 'pop',
      };
    },
  });
}

function addArcheryRange(parent, animatedObjects, actionZones, colliders, { x, z, rotY = 0, theme = 'archery', label = 'Shoot Bullseye Target' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  // Shooting line stand & quiver
  const stand = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.9, 0.5, 2, 0.04), mat('#8c5838', 0.65));
  stand.position.set(0, 0.45, 3.6);
  const bowProp = new THREE.Mesh(new THREE.TorusGeometry(0.38, 0.04, 8, 16, Math.PI), mat('#d99b52', 0.45));
  bowProp.position.set(0, 1.15, 3.6);
  g.add(stand, bowProp);

  // Target Board 7m down-range
  const targetGroup = new THREE.Group();
  targetGroup.position.set(0, 1.55, -3.5);
  const postL = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.09, 2.0, 8), mat('#754f34', 0.7));
  postL.position.set(-0.6, -0.75, 0);
  const postR = postL.clone();
  postR.position.x = 0.6;
  targetGroup.add(postL, postR);

  const ringCols = theme === 'snowball' ? ['#d64545', '#ffffff', '#6eb5ff'] : ['#ff385c', '#ffffff', '#ff385c'];
  ringCols.forEach((c, idx) => {
    const disc = new THREE.Mesh(
      new THREE.CylinderGeometry(1.05 - idx * 0.34, 1.05 - idx * 0.34, 0.14 + idx * 0.03, 24),
      mat(c, 0.4)
    );
    disc.rotation.x = Math.PI / 2;
    disc.position.z = idx * 0.04;
    targetGroup.add(disc);
  });
  g.add(targetGroup);

  // Animated projectile arrow
  const arrow = new THREE.Group();
  const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 1.0, 6), mat('#f2dfb8', 0.4));
  shaft.rotation.x = Math.PI / 2;
  const head = new THREE.Mesh(new THREE.ConeGeometry(0.07, 0.2, 6), mat('#ff385c', 0.3));
  head.rotation.x = -Math.PI / 2;
  head.position.z = -0.55;
  arrow.add(shaft, head);
  arrow.visible = false;
  g.add(arrow);

  parent.add(g);
  colliders.push({ x, z, radius: 0.9 });

  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const standX = x + 3.6 * sin;
  const standZ = z + 3.6 * cos;

  let shotStart = -1;
  animatedObjects.push((el) => {
    targetGroup.position.x = Math.sin(el * 1.6) * 0.85;
    if (shotStart >= 0) {
      const t = (performance.now() - shotStart) / 360;
      if (t <= 1) {
        arrow.visible = true;
        arrow.position.set(0, 1.45 + Math.sin(t * Math.PI) * 0.35, 3.4 - t * 6.8);
      } else {
        targetGroup.rotation.x = Math.sin((t - 1) * 28) * Math.max(0, 0.25 * (1.8 - t));
        if (t > 1.8) {
          arrow.visible = false;
          targetGroup.rotation.x = 0;
          shotStart = -1;
        }
      }
    }
  });

  actionZones.push({
    id: `archery-${x.toFixed(1)}-${z.toFixed(1)}`,
    x: standX,
    z: standZ,
    radius: 3.0,
    kind: 'shoot_target',
    label,
    cooldownSec: 4,
    lastUsedAt: -999999,
    onTrigger: () => {
      shotStart = performance.now();
      const bullseye = Math.abs(targetGroup.position.x) < 0.45;
      const pts = bullseye ? 4 : 2;
      return {
        toast: bullseye ? `🎯 BULLSEYE!! (+${pts} ★)` : `🏹 Direct Hit! (+${pts} ★)`,
        rewardStars: pts,
        holdItem: theme === 'snowball' ? 'fruit' : 'bow',
        sfx: bullseye ? 'win' : 'pop',
      };
    },
  });
}

function addCampfirePit(parent, animatedObjects, actionZones, seats, colliders, { x, z }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const stone = new THREE.Mesh(new THREE.DodecahedronGeometry(0.32, 0), mat('#7b7f87', 0.85));
    stone.position.set(Math.cos(a) * 1.15, 0.22, Math.sin(a) * 1.15);
    g.add(stone);
  }
  const ember = new THREE.Mesh(new THREE.CylinderGeometry(0.85, 0.9, 0.14, 14), glowMat('#ff4814', 1.5));
  ember.position.y = 0.08;
  const flame = new THREE.Mesh(new THREE.ConeGeometry(0.65, 1.35, 8), glowMat('#ff9436', 2.2));
  flame.position.y = 0.72;
  const light = new THREE.PointLight('#ff8438', 3.4, 20, 1.5);
  light.position.y = 1.6;
  g.add(ember, flame, light);

  // 4 cozy log benches circling the fire
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.3;
    const lx = x + Math.cos(a) * 2.9;
    const lz = z + Math.sin(a) * 2.9;
    const log = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.38, 0.56, 10), mat('#754c32', 0.8));
    log.position.set(lx, 0.28, lz);
    parent.add(log);
    seats.push({
      id: `firelog-${i}-${x.toFixed(1)}`,
      label: 'Campfire Stump',
      seatPos: new THREE.Vector3(lx, 0.55, lz),
      facingAngle: Math.atan2(x - lx, z - lz),
      mesh: log,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
    colliders.push({ x: lx, z: lz, radius: 0.45 });
  }

  parent.add(g);
  colliders.push({ x, z, radius: 1.25 });

  animatedObjects.push((el) => {
    flame.scale.set(0.95 + Math.cos(el * 9) * 0.08, 0.88 + Math.sin(el * 12) * 0.18, 0.95 + Math.cos(el * 9) * 0.08);
    light.intensity = 3.0 + Math.sin(el * 11) * 0.6;
  });

  actionZones.push({
    id: `campfire-${x.toFixed(1)}-${z.toFixed(1)}`,
    x,
    z,
    radius: 3.4,
    kind: 'roast_marshmallow',
    label: 'Toast 🍡 Golden Marshmallow',
    cooldownSec: 8,
    lastUsedAt: -999999,
    onTrigger: () => ({
      toast: '🍡 Toasted a gooey golden s’more! (+2 ★)',
      rewardStars: 2,
      holdItem: 'marshmallow',
      bagItem: { id: 'smore', emoji: '🍡', label: 'Toasted S’more', cost: 0 },
      sfx: 'pop',
    }),
  });
}

function addMusicStage(parent, platforms, animatedObjects, actionZones, colliders, { x, z, rotY = 0, accent = '#ff6ec7', edition = 'blush', mode = 'dj' }) {
  addPlatformBox(parent, platforms, { x, y: 0.45, z, w: 6.4, h: 0.45, d: 4.8, color: '#242738', roughness: 0.3 });

  const eqBars = [];
  for (let i = -2; i <= 2; i++) {
    const bar = new THREE.Mesh(new THREE.BoxGeometry(0.5, 1.4, 0.3), glowMat(accent, 1.6));
    bar.position.set(x + i * 0.9, 1.2, z - 1.9);
    parent.add(bar);
    eqBars.push(bar);
  }

  if (mode === 'piano') {
    const piano = createFurnitureByType(`piano_${edition}`);
    piano.position.set(x, 0.45, z);
    piano.rotation.y = rotY;
    parent.add(piano);
  } else {
    const booth = new THREE.Mesh(new RoundedBoxGeometry(2.6, 1.1, 0.9, 2, 0.05), mat('#1a1d2b', 0.25));
    booth.position.set(x, 1.0, z - 0.5);
    const strip = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.12, 0.94), glowMat(accent, 2.0));
    strip.position.set(x, 1.45, z - 0.5);
    parent.add(booth, strip);
  }
  colliders.push({ x, z: z - 0.8, radius: 1.3 });

  let pulseUntil = 0;
  animatedObjects.push((el) => {
    const boost = performance.now() < pulseUntil ? 1.85 : 1.0;
    eqBars.forEach((b, idx) => {
      b.scale.y = (0.35 + Math.abs(Math.sin(el * (3.5 * boost) + idx * 1.1)) * 0.9) * boost;
    });
  });

  actionZones.push({
    id: `stage-${x.toFixed(1)}-${z.toFixed(1)}`,
    x,
    z: z + 1.2,
    radius: 3.6,
    kind: 'play_music',
    label: mode === 'piano' ? 'Play 🎹 Outdoor Piano' : 'Spin 🎧 Live DJ Set',
    cooldownSec: 6,
    lastUsedAt: -999999,
    onTrigger: () => {
      pulseUntil = performance.now() + 5000;
      return {
        toast: mode === 'piano' ? '🎹 Played a dreamy melody for the crowd! (+2 ★)' : '🎧 Dropped an upbeat remix! (+2 ★)',
        rewardStars: 2,
        pose: true,
        sfx: 'win',
      };
    },
  });
}

function addTelescopeStation(parent, animatedObjects, actionZones, colliders, { x, z, rotY = 0 }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 1.1, 0.22, 16), mat('#cfd6e6', 0.45));
  base.position.y = 0.11;
  const tripod = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.28, 1.35, 6), mat('#3a3e4d', 0.4));
  tripod.position.y = 0.85;
  const tube = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.1, 1.45, 12), mat('#d9a84e', 0.22, { metalness: 0.7 }));
  tube.rotation.x = Math.PI / 3.2;
  tube.position.set(0, 1.6, 0.1);
  g.add(base, tripod, tube);
  parent.add(g);
  colliders.push({ x, z, radius: 0.75 });

  const skies = [
    '🔭 Spotted the Orion Nebula shimmering bright!',
    '🔭 Discovered Saturn’s icy rings in crystal focus!',
    '🔭 Caught a shooting star streaking across the cosmos!',
    '🔭 Spotted the Pleiades star cluster!',
  ];
  let idx = 0;

  animatedObjects.push((el) => {
    tube.rotation.y = Math.sin(el * 0.4) * 0.25;
  });

  actionZones.push({
    id: `tele-${x.toFixed(1)}-${z.toFixed(1)}`,
    x,
    z,
    radius: 2.8,
    kind: 'stargaze',
    label: 'Peer Through 🔭 Telescope',
    cooldownSec: 8,
    lastUsedAt: -999999,
    onTrigger: () => {
      const msg = skies[idx % skies.length];
      idx++;
      return { toast: `${msg} (+2 ★)`, rewardStars: 2, sfx: 'checkpoint' };
    },
  });
}

function addSnackStand(parent, actionZones, seats, colliders, { x, z, rotY = 0, awningColor = '#ff70b3', emoji = '🍹', itemName = 'Tropical Smoothie' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const counter = new THREE.Mesh(new RoundedBoxGeometry(3.4, 1.05, 1.2, 2, 0.04), mat('#fff7f2', 0.35));
  counter.position.y = 0.525;
  const top = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.14, 1.35, 2, 0.03), mat('#d9ab7e', 0.45));
  top.position.y = 1.1;
  g.add(counter, top);

  [-1.55, 1.55].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 2.7, 8), mat('#8c5a3c', 0.6));
    post.position.set(px, 1.35, -0.45);
    g.add(post);
  });
  const awning = new THREE.Mesh(new RoundedBoxGeometry(3.8, 0.35, 1.9, 2, 0.06), mat(awningColor, 0.45));
  awning.position.set(0, 2.75, 0.05);
  awning.rotation.x = 0.16;
  const cupProp = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.11, 0.35, 10), glowMat(awningColor, 0.7));
  cupProp.position.set(0.8, 1.35, 0.1);
  g.add(awning, cupProp);
  parent.add(g);

  colliders.push({ x, z, radius: 1.65 });

  // Add 2 stools in front
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  [-0.95, 0.95].forEach((lx, i) => {
    const sx = x + lx * cos + 1.35 * sin;
    const sz = z - lx * sin + 1.35 * cos;
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.22, 0.62, 12), mat(awningColor, 0.35));
    stool.position.set(sx, 0.31, sz);
    parent.add(stool);
    seats.push({
      id: `stand-stool-${x}-${i}`,
      label: `${itemName} Barstool`,
      seatPos: new THREE.Vector3(sx, 0.65, sz),
      facingAngle: rotY + Math.PI,
      mesh: stool,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  });

  actionZones.push({
    id: `snack-${itemName}-${x.toFixed(1)}`,
    x: x + 1.8 * sin,
    z: z + 1.8 * cos,
    radius: 3.3,
    kind: 'order_snack',
    label: `Order ${emoji} ${itemName}`,
    cooldownSec: 6,
    lastUsedAt: -999999,
    onTrigger: () => ({
      toast: `Got fresh ${emoji} ${itemName}! (+1 ★)`,
      rewardStars: 1,
      holdItem: 'drink',
      bagItem: { id: `snack_${itemName.toLowerCase().replace(/\s+/g, '_')}`, emoji, label: itemName, cost: 0 },
      sfx: 'pop',
    }),
  });
}

function addTreasureChest(parent, animatedObjects, actionZones, colliders, { x, z, name = 'Golden Relic Chest' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const base = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.72, 1.0, 2, 0.05), mat('#7a4b2c', 0.6));
  base.position.y = 0.36;
  const trim = new THREE.Mesh(new THREE.BoxGeometry(1.54, 0.12, 1.04), glowMat('#f2c14e', 0.8));
  trim.position.y = 0.7;
  const lid = new THREE.Mesh(new RoundedBoxGeometry(1.52, 0.42, 1.02, 2, 0.08), mat('#945c36', 0.55));
  lid.position.set(0, 0.92, 0);
  const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.24, 0), glowMat('#66f0ff', 1.6));
  gem.position.set(0, 0.78, 0);
  g.add(base, trim, lid, gem);
  parent.add(g);
  colliders.push({ x, z, radius: 0.95 });

  let openUntil = 0;
  animatedObjects.push((el) => {
    const isOpen = performance.now() < openUntil;
    lid.rotation.x = isOpen ? -0.95 : 0;
    lid.position.y = isOpen ? 1.15 : 0.92;
    lid.position.z = isOpen ? -0.32 : 0;
    gem.rotation.y = el * 2.2;
    gem.visible = !isOpen;
  });

  actionZones.push({
    id: `chest-${x.toFixed(1)}-${z.toFixed(1)}`,
    x,
    z,
    radius: 3.1,
    kind: 'open_treasure',
    label: `Open 💎 ${name}`,
    cooldownSec: 24,
    lastUsedAt: -999999,
    onTrigger: () => {
      openUntil = performance.now() + 8000;
      return {
        toast: `💎 Found Hidden Treasure inside ${name}! (+5 ★)`,
        rewardStars: 5,
        holdItem: 'gem',
        sfx: 'win',
      };
    },
  });
}

function addArcadePod(parent, animatedObjects, actionZones, colliders, { x, z, rotY = 0, accent = '#00e5ff' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  [-1.2, 0, 1.2].forEach((cx, idx) => {
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.95, 2.25, 0.9, 2, 0.05), mat('#1f243b', 0.35));
    body.position.set(cx, 1.125, 0);
    const col = [accent, '#ff5eb8', '#ffe066'][idx % 3];
    const screen = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.72, 0.08), glowMat(col, 1.8));
    screen.position.set(cx, 1.48, 0.45);
    const marquee = new THREE.Mesh(new THREE.BoxGeometry(0.84, 0.28, 0.1), glowMat(col, 2.0));
    marquee.position.set(cx, 2.06, 0.45);
    g.add(body, screen, marquee);
  });
  parent.add(g);
  colliders.push({ x, z, radius: 1.7 });

  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  actionZones.push({
    id: `arcade-${x.toFixed(1)}-${z.toFixed(1)}`,
    x: x + 2.0 * sin,
    z: z + 2.0 * cos,
    radius: 3.5,
    kind: 'open_minigames',
    label: 'Play 🕹️ Arcade Minigames',
    cooldownSec: 1,
    lastUsedAt: -999999,
    onTrigger: () => ({ openMinigames: true, sfx: 'pop' }),
  });
}

function addHotSpringPool(parent, animatedObjects, actionZones, seats, colliders, { x, z, radius = 4.6, stoneColor = '#7d7a74', waterColor = '#70e0eb' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(radius + 0.55, radius + 0.75, 0.55, 28), mat(stoneColor, 0.85));
  rim.position.y = 0.275;
  const water = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius, 0.48, 28),
    new THREE.MeshPhysicalMaterial({ color: waterColor, transparent: true, opacity: 0.78, roughness: 0.1, emissive: '#2da8b8', emissiveIntensity: 0.2 })
  );
  water.position.y = 0.29;
  g.add(rim, water);

  const steamPuffs = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(0.42, 8, 8),
      mat('#ffffff', 0.9, { transparent: true, opacity: 0.35 })
    );
    puff.position.set(Math.cos(a) * (radius * 0.45), 0.8 + i * 0.2, Math.sin(a) * (radius * 0.45));
    g.add(puff);
    steamPuffs.push(puff);
  }

  // Submerged perimeter soaking seats
  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + 0.4;
    const bx = x + Math.cos(a) * (radius - 0.8);
    const bz = z + Math.sin(a) * (radius - 0.8);
    const bench = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.24, 0.6, 2, 0.04), mat('#b88b5e', 0.6));
    bench.position.set(bx, 0.28, bz);
    bench.rotation.y = Math.atan2(x - bx, z - bz);
    parent.add(bench);
    seats.push({
      id: `spring-seat-${x.toFixed(1)}-${i}`,
      label: 'Warm Hot Spring Bench',
      seatPos: new THREE.Vector3(bx, 0.35, bz),
      facingAngle: Math.atan2(x - bx, z - bz),
      mesh: bench,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  }

  parent.add(g);

  animatedObjects.push((el) => {
    steamPuffs.forEach((p, idx) => {
      const t = ((el * 0.4 + idx * 0.22) % 1);
      p.position.y = 0.65 + t * 2.1;
      p.scale.setScalar(0.6 + t * 0.9);
      p.material.opacity = (1 - t) * 0.38;
    });
  });

  actionZones.push({
    id: `spring-${x.toFixed(1)}-${z.toFixed(1)}`,
    x,
    z,
    radius: radius + 1.8,
    kind: 'soak_springs',
    label: 'Relax in ♨️ Mineral Hot Spring',
    cooldownSec: 10,
    lastUsedAt: -999999,
    onTrigger: () => ({
      toast: '♨️ Rejuvenated by warm mountain mineral waters! (+2 ★)',
      rewardStars: 2,
      pose: true,
      sfx: 'checkpoint',
    }),
  });
}

function addFishingDock(parent, platforms, x, z, rotY, woodColor, fishingSpots) {
  const dock = new THREE.Group();
  dock.position.set(x, 0, z);
  dock.rotation.y = rotY;
  const deck = new THREE.Mesh(new RoundedBoxGeometry(3.4, 0.26, 4.6, 2, 0.04), mat(woodColor, 0.65));
  deck.position.y = 0.16;
  deck.receiveShadow = true;
  dock.add(deck);
  [[-1.4, -1.8], [1.4, -1.8], [-1.4, 1.8], [1.4, 1.8]].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 1.1, 8), mat('#7a5338', 0.7));
    post.position.set(px, 0.45, pz);
    dock.add(post);
  });
  const sign = new THREE.Mesh(new RoundedBoxGeometry(1.4, 0.65, 0.12, 2, 0.03), mat('#fff5fa', 0.3));
  sign.position.set(0, 1.25, -1.7);
  dock.add(sign);
  parent.add(dock);

  const wideX = Math.abs(rotY) > 0.7;
  platforms.push({ x, y: 0.29, z, hw: wideX ? 2.3 : 1.7, hd: wideX ? 1.7 : 2.3, active: true });
  fishingSpots.push({ x, z, radius: 4.1, label: 'Fishing Dock' });
}

function addGroceryStoreBuilding(parent, x, z, accentColor, groceryZones, colliders) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const backWall = new THREE.Mesh(new THREE.BoxGeometry(10, 5.2, 0.5), mat('#fff8f2', 0.4));
  backWall.position.set(0, 2.6, -4.5);
  const leftWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 9), mat('#fff8f2', 0.4));
  leftWall.position.set(-4.75, 2.6, 0);
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.5, 5.2, 9), mat('#fff8f2', 0.4));
  rightWall.position.set(4.75, 2.6, 0);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(10.8, 0.5, 9.8, 2, 0.08), mat(accentColor, 0.35));
  roof.position.set(0, 5.35, 0);
  const sign = new THREE.Mesh(new RoundedBoxGeometry(5.6, 1.1, 0.3, 2, 0.06), glowMat(accentColor, 1.1));
  sign.position.set(0, 5.1, 4.75);
  g.add(backWall, leftWall, rightWall, roof, sign);

  [-2.8, 0, 2.8].forEach((sx, idx) => {
    const shelf = new THREE.Mesh(new RoundedBoxGeometry(2.0, 2.4, 0.8, 2, 0.04), mat('#f2ece6', 0.3));
    shelf.position.set(sx, 1.2, -3.2);
    g.add(shelf);
    for (let row = 0; row < 3; row++) {
      const box = new THREE.Mesh(
        new THREE.BoxGeometry(1.6, 0.38, 0.45),
        mat(['#ff7eb6', '#ffd166', '#72e6b0', '#70c1ff'][(idx + row) % 4], 0.4)
      );
      box.position.set(sx, 0.65 + row * 0.65, -2.9);
      g.add(box);
    }
  });

  const counter = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.05, 1.0, 2, 0.05), mat(accentColor, 0.35));
  counter.position.set(2.4, 0.525, 1.6);
  g.add(counter);

  parent.add(g);
  colliders.push({ x: x - 4.75, z, radius: 1.2 }, { x: x + 4.75, z, radius: 1.2 }, { x: x + 2.4, z: z + 1.6, radius: 1.3 });
  groceryZones.push({ x, z: z + 2.0, radius: 5.5, label: 'Fresh Grocery Market' });
}

function addApartmentTower(parent, x, z, accentColor, apartmentZones, colliders) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const tower = new THREE.Mesh(new RoundedBoxGeometry(14, 18, 10, 3, 0.15), mat('#f7f2f5', 0.4));
  tower.position.set(0, 9, 0);
  tower.castShadow = true;
  g.add(tower);

  const roofTrim = new THREE.Mesh(new RoundedBoxGeometry(14.8, 0.6, 10.8, 2, 0.08), mat(accentColor, 0.35));
  roofTrim.position.set(0, 18.2, 0);
  g.add(roofTrim);

  const door = new THREE.Mesh(new RoundedBoxGeometry(3.8, 3.6, 0.4, 2, 0.06), glowMat(accentColor, 0.95));
  door.position.set(0, 1.8, 5.05);
  g.add(door);

  for (let floor = 1; floor <= 4; floor++) {
    for (let col = -2; col <= 2; col++) {
      if (col === 0) continue;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.7, 1.8, 0.15), glowMat('#ffd9ec', 0.65));
      win.position.set(col * 2.5, floor * 3.4 + 1.4, 5.02);
      g.add(win);
    }
  }

  parent.add(g);
  colliders.push({ x, z, radius: 6.8 });
  apartmentZones.push({ x, z: z + 6.8, radius: 4.5, label: 'Apartment Lobby & Visit Friends' });
}

function addCityBuilding(parent, { x, z, w = 9, h = 16, d = 9, bodyColor = '#e6eaf2', accentColor = '#ff8ec7', trimColor = '#ffffff', windowColor = '#ffe4f2', hasAwning = false, hasClock = false, colliders }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const facadeMat = pbrMat(h > 17 ? 'concrete' : 'brick', bodyColor, {
    roughness: h > 17 ? 0.55 : 0.68,
    repX: 3,
    repY: Math.max(2, Math.round(h / 4)),
  });
  const trimStone = pbrMat('stone', trimColor, { roughness: 0.42, repX: 2, repY: 1 });
  const roofMetal = pbrMat('metal', '#545c6b', { roughness: 0.35, metalness: 0.65, repX: 1, repY: 1 });
  const winGlassMat = new THREE.MeshPhysicalMaterial({
    color: windowColor,
    emissive: windowColor,
    emissiveIntensity: 0.48,
    roughness: 0.08,
    metalness: 0.25,
    clearcoat: 1.0,
    envMapIntensity: 1.55,
  });

  // Ground-floor architectural granite plinth
  const plinth = new THREE.Mesh(new RoundedBoxGeometry(w + 0.3, 0.7, d + 0.3, 2, 0.06), trimStone);
  plinth.position.y = 0.35;
  plinth.receiveShadow = true;
  g.add(plinth);

  const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.1), facadeMat);
  body.position.set(0, h / 2, 0);
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  // Horizontal floor cornice ledges + rooftop parapet
  const roof = new THREE.Mesh(new RoundedBoxGeometry(w + 0.55, 0.52, d + 0.55, 2, 0.08), mat(accentColor, 0.35));
  roof.position.set(0, h + 0.26, 0);
  g.add(roof);

  // Rooftop HVAC unit & vent pipes
  const hvac = new THREE.Mesh(new RoundedBoxGeometry(w * 0.26, 0.9, d * 0.24, 2, 0.04), roofMetal);
  hvac.position.set(-w * 0.2, h + 0.95, -d * 0.18);
  g.add(hvac);

  // Illuminated storefront marquee & glass doors
  const marquee = new THREE.Mesh(new RoundedBoxGeometry(w * 0.65, 0.65, 0.25, 2, 0.05), glowMat(accentColor, 1.35));
  marquee.position.set(0, Math.min(h - 1.2, 4.6), d / 2 + 0.14);
  g.add(marquee);

  const door = new THREE.Mesh(new RoundedBoxGeometry(2.7, 3.1, 0.22, 2, 0.05), winGlassMat);
  door.position.set(0, 1.55, d / 2 + 0.06);
  g.add(door);

  if (hasAwning) {
    const awning = new THREE.Mesh(new RoundedBoxGeometry(w * 0.82, 0.26, 1.85, 2, 0.06), mat(accentColor, 0.45));
    awning.position.set(0, 3.45, d / 2 + 0.88);
    awning.rotation.x = 0.22;
    awning.castShadow = true;
    g.add(awning);
  }

  // Front & Side Framed Windows + Stone Sills
  const floors = Math.max(1, Math.floor((h - 3.6) / 3.1));
  for (let fl = 0; fl < floors; fl++) {
    const wy = 4.5 + fl * 3.0;
    const belt = new THREE.Mesh(new THREE.BoxGeometry(w + 0.14, 0.14, d + 0.14), trimStone);
    belt.position.y = wy - 0.85;
    g.add(belt);
    for (let cx = -1; cx <= 1; cx++) {
      if (Math.abs(cx * (w * 0.28)) > w * 0.38) continue;
      const win = new THREE.Mesh(new THREE.BoxGeometry(1.35, 1.45, 0.12), winGlassMat);
      win.position.set(cx * (w * 0.28), wy, d / 2 + 0.05);
      g.add(win);
    }
  }

  if (hasClock) {
    const spire = new THREE.Mesh(new THREE.ConeGeometry(w * 0.45, 5.5, 4), mat(accentColor, 0.4));
    spire.rotation.y = Math.PI / 4;
    spire.position.set(0, h + 3.0, 0);
    g.add(spire);
    [[0, 0, d / 2 + 0.14, 0], [0, 0, -d / 2 - 0.14, Math.PI], [w / 2 + 0.14, 0, 0, Math.PI / 2], [-w / 2 - 0.14, 0, 0, -Math.PI / 2]].forEach(([cx, _, cz, ry]) => {
      const dial = new THREE.Mesh(new THREE.CircleGeometry(1.4, 20), glowMat('#fff6d6', 1.2));
      dial.position.set(cx, h - 2.6, cz);
      dial.rotation.y = ry;
      g.add(dial);
    });
  }

  parent.add(g);
  if (colliders) colliders.push({ x, z, radius: Math.max(w, d) * 0.56 });
  return g;
}

function addGazebo(parent, platforms, seats, colliders, { x, z, color = '#ffffff', accent = '#ff8ec7', edition = 'cream' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const base = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.6, 0.24, 16), mat(color, 0.5));
  base.position.y = 0.12;
  base.receiveShadow = true;
  g.add(base);
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 3.4, 8), mat(color, 0.45));
    pil.position.set(Math.cos(a) * 2.8, 1.8, Math.sin(a) * 2.8);
    g.add(pil);
  }
  const roof = new THREE.Mesh(new THREE.ConeGeometry(3.8, 1.5, 6), mat(accent, 0.42));
  roof.position.y = 4.25;
  const pendant = new THREE.Mesh(new THREE.SphereGeometry(0.3, 10, 10), glowMat('#ffe8a8', 1.8));
  pendant.position.y = 3.25;
  g.add(roof, pendant);
  parent.add(g);

  platforms.push({ x, y: 0.24, z, hw: 3.1, hd: 3.1, active: true });
  placeOutdoorFurniture(parent, `coffeetable_${edition}`, x, z, 0, seats, colliders, 0.24, '-gaz');
  placeOutdoorFurniture(parent, `beanbag_${edition}`, x - 1.5, z + 0.6, 0.9, seats, colliders, 0.24, '-gaz1');
  placeOutdoorFurniture(parent, `beanbag_${edition}`, x + 1.5, z - 0.6, -2.1, seats, colliders, 0.24, '-gaz2');
}

function addBiomeRichEnrichment(parent, place, { seats, colliders, platforms, actionZones, animatedObjects, hasWater }) {
  const isSafe = (px, pz, minClear = 2.5) => {
    if (Math.hypot(px, pz - 7.2) < 4.5) return false;
    if (Math.abs(px) < 4.5 && Math.abs(pz) < 4.5) return false;
    for (const c of colliders) {
      if (Math.hypot(px - c.x, pz - c.z) < (c.radius || 1.1) + minClear) return false;
    }
    return true;
  };

  const ed =
    place.id === 'cyberpunk_city' ? 'cyber_cyan'
    : place.id === 'nordic_pine' || place.id === 'winter_rink' ? 'warm_oak'
    : place.id === 'cairo_oasis' ? 'cairo_sand'
    : place.id === 'gothic_manor' ? 'gothic_velvet'
    : place.id === 'space_outpost' ? 'space_chrome'
    : place.id === 'kyoto_garden' || place.id === 'hot_springs' ? 'zen_sage'
    : place.id === 'academia_quad' ? 'academia_oak'
    : 'cream';

  // 1. Pick clearest corner for a scenic Covered Gazebo Pavilion
  const gazeboCandidates = [[-22, 22], [22, -22], [23, 21], [-23, -22], [0, 23], [-24, 2]];
  for (const [gx, gz] of gazeboCandidates) {
    if (isSafe(gx, gz, 3.8)) {
      addGazebo(parent, platforms, seats, colliders, { x: gx, z: gz, accent: place.wallAccent || '#ff8ec7', edition: ed });
      break;
    }
  }

  // 2. Sculpted Biome Landmark Monument + Interactive Action
  const monCandidates = [[0, -6], [-7, 11], [7, 11], [0, 17], [-12, 0], [12, 0]];
  for (const [mx, mz] of monCandidates) {
    if (isSafe(mx, mz, 2.8)) {
      const mGroup = new THREE.Group();
      mGroup.position.set(mx, 0, mz);
      const step1 = new THREE.Mesh(new THREE.CylinderGeometry(2.1, 2.3, 0.25, 16), mat('#e8e2dc', 0.55));
      step1.position.y = 0.125;
      const step2 = new THREE.Mesh(new THREE.CylinderGeometry(1.3, 1.5, 0.35, 16), mat(place.wallAccent || '#ff8ec7', 0.45));
      step2.position.y = 0.42;
      const pillar = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.56, 1.6, 12), mat('#ffffff', 0.35));
      pillar.position.y = 1.35;
      const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.62, 0), glowMat(place.wallAccent || '#ff8ec7', 1.4));
      gem.position.y = 2.65;
      mGroup.add(step1, step2, pillar, gem);
      parent.add(mGroup);
      colliders.push({ x: mx, z: mz, radius: 1.9 });
      animatedObjects.push((el) => {
        gem.rotation.y = el * 1.4;
        gem.position.y = 2.65 + Math.sin(el * 2.2) * 0.14;
      });
      actionZones.push({
        id: `monument-${place.id}`,
        x: mx,
        z: mz,
        radius: 3.4,
        kind: 'stargaze',
        label: `Touch ✨ ${place.name} Monument`,
        cooldownSec: 12,
        lastUsedAt: -999999,
        onTrigger: () => ({
          toast: `✨ Touched the ${place.name} Monument! (+2 ★)`,
          rewardStars: 2,
          pose: true,
          sfx: 'checkpoint',
        }),
      });
      break;
    }
  }

  // 3. 16 Ornate Biome Lanterns / Festive Light Poles around perimeter & paths
  let lampsPlaced = 0;
  for (let i = 0; i < 64 && lampsPlaced < 16; i++) {
    const a = i * 2.39996 + 0.15;
    const rad = i % 2 === 0 ? 18.5 : 27.5;
    const lx = Math.cos(a) * rad;
    const lz = Math.sin(a) * rad;
    if (!isSafe(lx, lz, 1.2)) continue;
    addLampPost(parent, lx, lz, place.wallAccent || '#ffe4a8');
    const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.42, 0.22, 10), mat(place.pathColor || '#d8d2cb', 0.6));
    baseRing.position.set(lx, _currentTerrainYAt(lx, lz) + 0.11, lz);
    parent.add(baseRing);
    lampsPlaced++;
  }

  // 4. 28 Biome Environmental Props (Planter Boxes, Rocks, Hedges, Lily Pads / Crystals / Crates)
  const isSciFi = ['cyberpunk_city', 'space_outpost', 'vaporwave_pier'].includes(place.id);
  const isWinter = ['nordic_pine', 'winter_rink'].includes(place.id);
  const propColors = isSciFi
    ? ['#00e5ff', '#ff2e93', '#7898ff']
    : isWinter
    ? ['#ffffff', '#a8e0ff', '#5d8a68']
    : ['#ff9ecb', '#ffe082', '#70d69b', '#b8a8ff'];

  let propsPlaced = 0;
  for (let i = 0; i < 72 && propsPlaced < 28; i++) {
    const a = i * 2.39996 + 0.4;
    const rad = 9.5 + (i % 9) * 3.1;
    const px = Math.cos(a) * rad;
    const pz = Math.sin(a) * rad;
    if (!isSafe(px, pz, 1.15)) continue;

    const pGroup = new THREE.Group();
    pGroup.position.set(px, _currentTerrainYAt(px, pz), pz);
    const col = propColors[i % propColors.length];

    if (i % 4 === 0) {
      // Planter Bed with Blooming Bush
      const box = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.42, 0.9, 2, 0.05), mat('#d9c2ad', 0.7));
      box.position.y = 0.21;
      const bush = new THREE.Mesh(new THREE.SphereGeometry(0.55, 8, 8), mat(isSciFi ? '#2b3659' : '#58b366', 0.72));
      bush.scale.set(1.2, 0.75, 0.9);
      bush.position.y = 0.56;
      const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.18, 6, 6), glowMat(col, isSciFi ? 1.1 : 0.2));
      bloom.position.set(0.25, 0.85, 0);
      pGroup.add(box, bush, bloom);
    } else if (i % 4 === 1) {
      // Sculpted Rock / Crystal / Snowdrift Cluster
      const r1 = new THREE.Mesh(
        new THREE.DodecahedronGeometry(0.62, 0),
        mat(isWinter ? '#eef6fc' : isSciFi ? '#343c59' : '#858a94', 0.82)
      );
      r1.scale.set(1.25, 0.7, 1.0);
      r1.position.y = 0.28;
      const r2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.38, 0), glowMat(col, isSciFi ? 0.9 : 0.05));
      r2.position.set(0.45, 0.2, 0.22);
      pGroup.add(r1, r2);
    } else if (i % 4 === 2) {
      // Glowing Mini Bollard / Shrine Lantern / Crate Stack
      const c1 = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.72, 0.75, 2, 0.05), mat(isSciFi ? '#1f2640' : '#b88354', 0.55));
      c1.position.y = 0.36;
      const c2 = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.46, 0.46, 2, 0.04), glowMat(col, 0.45));
      c2.position.set(0.12, 0.95, 0);
      c2.rotation.y = 0.4;
      pGroup.add(c1, c2);
    } else {
      // Ornate Garden Hedge / Sign Marker / Bollard Post
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 1.1, 8), mat('#ffffff', 0.4));
      post.position.y = 0.55;
      const top = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 8), glowMat(col, 0.75));
      top.position.y = 1.18;
      pGroup.add(post, top);
    }
    parent.add(pGroup);
    propsPlaced++;
  }

  // 5. Water Surface Floating Lily Pads / Glow Buoys (if water present) OR Extra Sculpture Hedge Ring
  if (hasWater) {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const lx = -16 + Math.cos(a) * (4.2 + (i % 3) * 1.9);
      const lz = -13 + Math.sin(a) * (4.2 + (i % 3) * 1.9);
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.65, 0.65, 0.06, 12),
        mat(isWinter ? '#dff3ff' : isSciFi ? '#ff71ce' : '#5ac974', 0.45)
      );
      pad.position.set(lx, 0.14, lz);
      const bud = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), glowMat(place.wallAccent || '#ffb8da', 0.9));
      bud.position.set(lx, 0.25, lz);
      parent.add(pad, bud);
    }
  } else {
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const rx = Math.cos(a) * 32;
      const rz = Math.sin(a) * 32;
      if (!isSafe(rx, rz, 1.2)) continue;
      const hedge = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.95, 0.9, 2, 0.1), mat(isSciFi ? '#232b47' : '#57ab60', 0.7));
      hedge.position.set(rx, 0.47, rz);
      hedge.rotation.y = a + Math.PI / 2;
      parent.add(hedge);
    }
  }

  // 6. Extra Cozy Rest Benches + Bonus Interactive Star Cache
  let benchesAdded = 0;
  for (const [bx, bz, rot] of [[-8.5, 16, 0.2], [8.5, 16, -0.2], [-22, -6, 1.57], [22, 6, -1.57]]) {
    if (benchesAdded < 3 && isSafe(bx, bz, 1.8)) {
      addBench(parent, bx, bz, rot, place.wallAccent || '#ff9ecb', '#ffffff', seats, colliders);
      benchesAdded++;
    }
  }

  // Bonus Spinning Star Cache Collectible in an open pocket
  for (const [sx, sz] of [[19, -20], [-19, 19], [20, 19], [-20, -19], [8, -15]]) {
    if (isSafe(sx, sz, 2.0)) {
      const starMesh = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.55, 0),
        glowMat('#ffe066', 1.6)
      );
      starMesh.position.set(sx, 1.25, sz);
      const ring = new THREE.Mesh(new THREE.RingGeometry(0.95, 1.2, 24), glowMat('#ffe066', 1.1));
      ring.rotation.x = -Math.PI / 2;
      ring.position.set(sx, 0.04, sz);
      parent.add(starMesh, ring);

      let starReadyAt = 0;
      animatedObjects.push((el) => {
        const up = performance.now() >= starReadyAt;
        starMesh.scale.setScalar(up ? 1.0 : 0.2);
        starMesh.rotation.y = el * 2.1;
        starMesh.position.y = 1.25 + Math.sin(el * 2.8) * 0.18;
      });
      actionZones.push({
        id: `starcache-${place.id}`,
        x: sx,
        z: sz,
        radius: 2.8,
        kind: 'pick_fruit',
        label: 'Collect ⭐ Hidden World Star',
        cooldownSec: 20,
        lastUsedAt: -999999,
        onTrigger: () => {
          starReadyAt = performance.now() + 20000;
          return {
            toast: `⭐ Found the ${place.name} Hidden Star! (+3 ★)`,
            rewardStars: 3,
            holdItem: 'gem',
            sfx: 'win',
          };
        },
      });
      break;
    }
  }
}

/**
 * Builds any of the 21 Giant Outdoor Open-World Places (84 x 84), each with
 * bespoke terrain, furnished hangout decks, grass/flowers/fruit orchards,
 * directional signposts, walkable platforms/trampolines, and interactive actions.
 */
export function buildOutdoorPlace(scene, placeId) {
  const place = getPlace(placeId);
  const group = new THREE.Group();
  group.name = `Place_${place.id}`;
  scene.add(group);

  const seats = [];
  const colliders = [];
  const boxColliders = [];
  const platforms = [];
  const fishingSpots = [];
  const groceryZones = [];
  const apartmentZones = [];
  const actionZones = [];
  const vehicles = [];
  const animatedObjects = [];
  let waterMesh = null;
  let customBounds = null;
  let gravityScale = 1.0;
  let isIceZoneFn = null;

  const terrainYAt = (x, z) =>
    place.id === 'lobby' && Math.max(Math.abs(x), Math.abs(z)) <= 32
      ? 0
      : getBiomeTerrainHeight(place, x, z);
  _currentTerrainYAt = terrainYAt;

  const SIZE = 96;
  const HALF = SIZE / 2;

  const groundKind =
    ['cairo_oasis', 'tropical_beach'].includes(place.id) ? 'sand'
    : ['city_market', 'cyberpunk_city', 'skate_park'].includes(place.id) ? 'asphalt'
    : ['minimalist_plaza', 'paris_cafe', 'lobby'].includes(place.id) ? 'marble'
    : ['gothic_manor', 'space_outpost', 'winter_rink', 'nordic_pine'].includes(place.id) ? 'stone'
    : 'grass';

  // Sculpted 3D Biome Terrain + Slope/Elevation Vertex Shading + Distant 3D Horizon Panorama
  buildPlaceTerrain(group, place, groundKind);
  buildPlaceBackdrop(group, place, animatedObjects);

  // Tactile PBR Stone / Asphalt Path Builder
  const addPath = (x, z, w, d, col = place.pathColor) => {
    const pKind = col === '#343844' || col === '#252b42' ? 'asphalt' : 'cobble';
    const p = new THREE.Mesh(
      new THREE.BoxGeometry(w, 0.05, d),
      pbrMat(pKind, col, { repX: Math.max(2, Math.round(w / 2.5)), repY: Math.max(2, Math.round(d / 2.5)) })
    );
    p.position.set(x, 0.025, z);
    p.receiveShadow = true;
    group.add(p);
  };

  switch (place.id) {
    case 'lobby': {
      customBounds = { minX: -30.5, maxX: 30.5, minZ: -30.5, maxZ: 30.5 };

      // House-styled Open-Sky Atrium Floor (top surface flush at y = 0.000)
      const floorMat = new THREE.MeshStandardMaterial({
        map: createLobbyTileTexture(),
        roughness: 0.34,
        metalness: 0.03,
      });
      const floorTile = new THREE.Mesh(new THREE.BoxGeometry(64, 0.3, 64), floorMat);
      floorTile.position.set(0, -0.15, 0);
      floorTile.receiveShadow = true;
      group.add(floorTile);

      // House-style Perimeter Molding & Low Open Courtyard Balustrades
      [[-31.8, 0, 0.5, 64.4], [31.8, 0, 0.5, 64.4], [0, -31.8, 64.4, 0.5], [0, 31.8, 64.4, 0.5]].forEach(([bx, bz, bw, bd]) => {
        const trimBase = new THREE.Mesh(new THREE.BoxGeometry(bw + 0.16, 0.24, bd + 0.16), mat('#ffffff', 0.3));
        trimBase.position.set(bx, 0.12, bz);
        const rail = new THREE.Mesh(new RoundedBoxGeometry(bw, 0.9, bd, 2, 0.05), mat('#f9d0e2', 0.4));
        rail.position.set(bx, 0.55, bz);
        group.add(trimBase, rail);
      });
      for (let i = -3; i <= 3; i++) {
        [[-31.6, i * 10], [31.6, i * 10], [i * 10, -31.6], [i * 10, 31.6]].forEach(([px, pz]) => {
          const col = new THREE.Mesh(new THREE.BoxGeometry(0.75, 4.2, 0.75), mat('#ffffff', 0.3));
          col.position.set(px, 2.1, pz);
          const orb = new THREE.Mesh(new THREE.SphereGeometry(0.32, 10, 8), glowMat('#ff8ec7', 1.5));
          orb.position.set(px, 4.4, pz);
          group.add(col, orb);
        });
      }

      // Raised Stone-Rim Atrium Fountain (above y=0 floor, no clipping!)
      const rimBowl = new THREE.Mesh(new THREE.CylinderGeometry(5.9, 6.2, 0.48, 32), mat('#ffffff', 0.35));
      rimBowl.position.set(0, 0.24, -3.5);
      const basinFloor = new THREE.Mesh(new THREE.CylinderGeometry(5.45, 5.45, 0.18, 32), mat('#cbe8f2', 0.4));
      basinFloor.position.set(0, 0.1, -3.5);
      waterMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(5.5, 5.5, 0.16, 32),
        new THREE.MeshPhysicalMaterial({ color: '#70e0eb', transparent: true, opacity: 0.82, roughness: 0.08 })
      );
      waterMesh.position.set(0, 0.36, -3.5);
      group.add(rimBowl, basinFloor, waterMesh);
      colliders.push({ x: 0, z: -3.5, radius: 5.8 });

      // House Zone 1 (NW): Cozy Living Room Lounge Deck
      addHangoutDeck(group, platforms, seats, colliders, {
        x: -14, z: -13, w: 12.0, d: 10.0, deckColor: '#f5dec9', trimColor: '#ff9ecb',
        items: [
          { type: 'rug_babypink', dx: 0, dz: 0, rotY: 0 },
          { type: 'sectional_blush', dx: -2.0, dz: -2.0, rotY: 0.15 },
          { type: 'coffeetable_cream', dx: -0.4, dz: 0.5, rotY: 0 },
          { type: 'fireplace_cream', dx: 3.6, dz: -1.8, rotY: -1.57 },
          { type: 'tvstand_blush', dx: 3.6, dz: 2.0, rotY: -1.57 },
          { type: 'armchair_lavender', dx: -3.2, dz: 2.2, rotY: 0.9 },
          { type: 'indoor_tree_blush', dx: -4.6, dz: -3.4, rotY: 0 },
          { type: 'floorlamp_blush', dx: 4.4, dz: -3.4, rotY: 0 },
        ],
      });

      // House Zone 2 (NE): Open Kitchenette & Boba Bar Deck
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 14, z: -13, w: 12.0, d: 10.0, deckColor: '#f5dec9', trimColor: '#d8c2ff',
        items: [
          { type: 'rug_cream', dx: 0, dz: 0, rotY: 0 },
          { type: 'kitchenette_cream', dx: -2.6, dz: -3.0, rotY: 0 },
          { type: 'fridge_cream', dx: 1.5, dz: -3.0, rotY: 0 },
          { type: 'bobacounter_blush', dx: 2.2, dz: 1.6, rotY: Math.PI },
          { type: 'diningtable_warm_oak', dx: -2.4, dz: 1.6, rotY: 0 },
          { type: 'diningchair_peach', dx: -4.0, dz: 1.6, rotY: 1.57 },
          { type: 'diningchair_peach', dx: -0.8, dz: 1.6, rotY: -1.57 },
        ],
      });

      // House Zone 3 (SW): Bedroom, Vanity & Reading Sanctuary
      addHangoutDeck(group, platforms, seats, colliders, {
        x: -14, z: 12, w: 11.2, d: 9.2, deckColor: '#f7dce8', trimColor: '#ff8ec7',
        items: [
          { type: 'rug_lavender', dx: 0, dz: 0, rotY: 0 },
          { type: 'canopybed_blush', dx: -2.5, dz: -1.8, rotY: 0 },
          { type: 'vanity_blush', dx: 3.0, dz: -2.2, rotY: -0.4 },
          { type: 'bookshelf_cream', dx: 3.4, dz: 2.2, rotY: -1.57 },
          { type: 'eggchair_cream', dx: -3.4, dz: 2.4, rotY: 0.8 },
          { type: 'beanbag_bubblegum', dx: 0.4, dz: 2.6, rotY: 3.0 },
        ],
      });

      // Interactive Lobby Features: Music Stage, Arcade Hall, Snack Bar, Bounce Pad, Orchard, Telescope & Arrows
      addMusicStage(group, platforms, animatedObjects, actionZones, colliders, { x: 14, z: 12, mode: 'piano', accent: '#ff8ec7', edition: 'blush' });
      addArcadePod(group, animatedObjects, actionZones, colliders, { x: 16, z: 2.5, rotY: -1.57, accent: '#ff5eb8' });
      addSnackStand(group, actionZones, seats, colliders, { x: -16, z: 1.5, rotY: 1.57, awningColor: '#ff8ec7', emoji: '🧋', itemName: 'Lobby Berry Boba' });
      addBouncePad(group, platforms, animatedObjects, { x: 0, z: 17.5, radius: 2.0, color: '#ff5eb8', bounceVel: 12.2 });
      addBoostStrip(group, platforms, animatedObjects, { x: 0, z: -15, w: 3.4, d: 8.5, color: '#ff8ec7' });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: -24, z: -24, treeStyle: 'sakura', fruitColor: '#ff427b', fruitEmoji: '🍒', fruitName: 'Atrium Cherries' });
      addTelescopeStation(group, animatedObjects, actionZones, colliders, { x: 24, z: -24, rotY: -0.6 });
      addDirectionSign(group, 4.2, 6.2, -0.3, [
        { label: 'Lounge', color: '#ffe0ef', tipColor: '#ff5eb8', dir: -1 },
        { label: 'Arcade', color: '#e3f7ff', tipColor: '#00bcd4', dir: 1 },
      ], colliders);
      buildLobbySocialHubs(group, { colliders, actionZones, animatedObjects });
      break;
    }

    case 'sakura_pond': {
      addPath(0, 8, 5.2, 34, '#f7e6df');
      addPath(0, -10, 44, 4.6, '#f7e6df');
      // Winding cherry river + island pond
      const wMat = new THREE.MeshPhysicalMaterial({ color: place.waterColor, transparent: true, opacity: 0.78, roughness: 0.1 });
      waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(12, 12, 0.14, 36), wMat);
      waterMesh.position.set(-16, 0.06, -15);
      const stream = new THREE.Mesh(new THREE.BoxGeometry(8.5, 0.12, 62), wMat);
      stream.position.set(-16, 0.05, -8);
      group.add(waterMesh, stream);

      addArchedBridge(group, platforms, colliders, { x: -16, z: 4, rotY: Math.PI / 2, len: 11.5, width: 3.4, plankColor: '#f7c8dc', railColor: '#ff7eb6' });
      addFishingDock(group, platforms, -8.5, -15, Math.PI / 2, '#d9ab7e', fishingSpots);
      addFishingDock(group, platforms, -16, -2.5, 0, '#d9ab7e', fishingSpots);

      // Sakura Hangout Deck
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 11, z: -2, w: 9.5, d: 7.4, deckColor: '#f0cbb5', trimColor: '#c78c72',
        items: [
          { type: 'rug_blush', dx: 0, dz: 0.2, rotY: 0 },
          { type: 'sectional_blush', dx: -1.4, dz: -1.6, rotY: 0.2 },
          { type: 'coffeetable_blush', dx: -0.6, dz: 0.4, rotY: 0 },
          { type: 'beanbag_bubblegum', dx: 2.3, dz: -0.8, rotY: -0.5 },
          { type: 'bobacounter_blush', dx: 2.1, dz: 2.0, rotY: Math.PI },
          { type: 'floorlamp_blush', dx: -3.6, dz: -2.4, rotY: 0 },
        ],
      });

      addMusicStage(group, platforms, animatedObjects, actionZones, colliders, { x: 14, z: -18, mode: 'piano', accent: '#ff8ec7', edition: 'blush' });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: -4, z: -21, treeStyle: 'sakura', fruitColor: '#ff427b', fruitEmoji: '🍒', fruitName: 'Sweet Cherries' });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: 22, z: 12, treeStyle: 'sakura', fruitColor: '#ff96b8', fruitEmoji: '🍑', fruitName: 'Sakura Peach' });
      addDirectionSign(group, 3.2, 6.5, 0.2, [
        { label: 'Fishing', color: '#ffe0ef', tipColor: '#ff5eb8', dir: -1 },
        { label: 'Orchard', color: '#e0f7fa', tipColor: '#4db6ac', dir: 1 },
      ], colliders);
      addGrassAndFlowers(group, 75, 9, 34, '#6cc970', ['#ffb3d8', '#ffffff', '#ffe875']);
      [[-24, 18], [26, -12], [25, 18], [-25, -24], [8, 22]].forEach(([tx, tz]) => addTree(group, tx, tz, 'sakura', colliders));
      break;
    }

    case 'city_market': {
      // Sunset City with 10 Distinct Named Buildings & Bustling Avenues!
      addPath(0, 0, 11.5, 78, '#343844');
      addPath(0, 0, 78, 11.5, '#343844');
      for (let i = -3; i <= 3; i++) {
        const s1 = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.05, 3.0), mat('#f2f4f8', 0.5));
        s1.position.set(i * 1.6, 0.03, 9.2);
        const s2 = s1.clone();
        s2.position.z = -9.2;
        group.add(s1, s2);
      }

      // 1. Fresh Grocery Market (working store!)
      addGroceryStoreBuilding(group, 15, -14, '#ff6eb4', groceryZones, colliders);
      // 2. Cyber-Pink Arcade Hall
      addCityBuilding(group, { x: -16, z: -15, w: 10, h: 14, d: 9, bodyColor: '#1f243b', accentColor: '#ff5eb8', windowColor: '#75e8ff', hasAwning: true, colliders });
      addArcadePod(group, animatedObjects, actionZones, colliders, { x: -10, z: -12, rotY: 0.7, accent: '#ff5eb8' });
      // 3. Rosy Boba & Pastry Cafe
      addCityBuilding(group, { x: -16, z: 14, w: 9.5, h: 10, d: 8.5, bodyColor: '#fff2f7', accentColor: '#ff8ec7', windowColor: '#ffe0ec', hasAwning: true, colliders });
      addSnackStand(group, actionZones, seats, colliders, { x: -10.5, z: 11, rotY: 0.7, awningColor: '#ff8ec7', emoji: '🧋', itemName: 'City Milk Tea' });
      // 4. CozyVerse Grand Hotel
      addCityBuilding(group, { x: -29, z: -26, w: 11, h: 26, d: 10, bodyColor: '#f7e6ee', accentColor: '#d870a8', windowColor: '#fff0c4', hasAwning: true, colliders });
      // 5. Skyline Residences Tower
      addCityBuilding(group, { x: 29, z: -26, w: 10, h: 23, d: 9.5, bodyColor: '#dce6f2', accentColor: '#7c9ce0', windowColor: '#dff4ff', colliders });
      // 6. City Public Library
      addCityBuilding(group, { x: -29, z: 25, w: 10, h: 12, d: 9, bodyColor: '#e8dfd5', accentColor: '#b87d63', windowColor: '#fff5d6', hasAwning: true, colliders });
      addMusicStage(group, platforms, animatedObjects, actionZones, colliders, { x: -29, z: 16, mode: 'piano', accent: '#b87d63', edition: 'cream' });
      // 7. Starlight Music & DJ Club
      addCityBuilding(group, { x: 29, z: 24, w: 10, h: 15, d: 9, bodyColor: '#26213b', accentColor: '#00e5ff', windowColor: '#ff71ce', colliders });
      // 8. Pastel Fashion Boutique
      addCityBuilding(group, { x: 28, z: -9, w: 9, h: 11, d: 8, bodyColor: '#ffd9ec', accentColor: '#ff52a3', windowColor: '#ffffff', hasAwning: true, colliders });
      // 9. Sunny Pet Care Salon
      addCityBuilding(group, { x: -29, z: -9, w: 9, h: 9.5, d: 8, bodyColor: '#d4f5e9', accentColor: '#48b89f', windowColor: '#ffffff', hasAwning: true, colliders });
      // 10. Grand City Clocktower
      addCityBuilding(group, { x: 0, z: -28, w: 8.5, h: 28, d: 8.5, bodyColor: '#c9d4e3', accentColor: '#f2b84b', windowColor: '#ffe9b8', hasClock: true, colliders });

      // Traffic Signals at Intersection + City Boost Taxi Lane + Bounce Plaza
      [[-6.5, -6.5], [6.5, -6.5], [-6.5, 6.5], [6.5, 6.5]].forEach(([tx, tz], idx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 3.8, 8), mat('#2d313b', 0.4));
        pole.position.set(tx, 1.9, tz);
        const light = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.9, 0.4), glowMat(idx % 2 === 0 ? '#66f2a2' : '#ff5c7a', 1.5));
        light.position.set(tx, 3.5, tz);
        group.add(pole, light);
      });
      addBoostStrip(group, platforms, animatedObjects, { x: 0, z: -12, w: 3.2, d: 9.0, color: '#00e5ff' });
      addBouncePad(group, platforms, animatedObjects, { x: 0, z: 16, radius: 1.8, color: '#ff6eb4', bounceVel: 12.2 });

      // Urban Pocket Park Hangout Deck
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 15, z: 13, w: 8.8, d: 7.0, deckColor: '#d9d4ce', trimColor: '#585c69',
        items: [
          { type: 'rug_slate_min', dx: 0, dz: 0, rotY: 0 },
          { type: 'sofa_mint', dx: -1.2, dz: -1.7, rotY: 0 },
          { type: 'armchair_peach', dx: 2.2, dz: -0.2, rotY: -1.4 },
          { type: 'coffeetable_cream', dx: -0.2, dz: 0.4, rotY: 0 },
          { type: 'indoor_tree_warm_oak', dx: -3.2, dz: 2.1, rotY: 0 },
        ],
      });
      addDirectionSign(group, 4.8, 5.2, -0.3, [
        { label: 'Grocery', color: '#ffd9ec', tipColor: '#ff4f9e', dir: 1 },
        { label: 'Arcade', color: '#d6f5ff', tipColor: '#00bcd4', dir: -1 },
      ], colliders);
      [[-4.5, 16], [4.5, 16], [-18, -2], [18, -2]].forEach(([lx, lz]) => addLampPost(group, lx, lz, '#ffe4b8'));
      break;
    }

    case 'neighborhood': {
      customBounds = { minX: -62, maxX: 62, minZ: -62, maxZ: 62 };
      buildNeighborhoodWorld(group, {
        seats,
        colliders,
        boxColliders,
        platforms,
        groceryZones,
        apartmentZones,
        actionZones,
        vehicles,
        animatedObjects,
      });
      break;
    }

    case 'apartments': {
      addPath(0, 6, 8, 36, '#ebe5df');
      addApartmentTower(group, 0, -22, '#cbb0ff', apartmentZones, colliders);

      // Courtyard Pool + Hangout Terrace
      const pool = new THREE.Mesh(
        new THREE.BoxGeometry(10, 0.14, 7),
        new THREE.MeshPhysicalMaterial({ color: '#6fd6f5', transparent: true, opacity: 0.8, roughness: 0.08 })
      );
      pool.position.set(-15, 0.08, -6);
      waterMesh = pool;
      group.add(pool);

      addHangoutDeck(group, platforms, seats, colliders, {
        x: 15, z: -4, w: 9.2, d: 7.4, deckColor: '#e8d7c5', trimColor: '#9c78b8',
        items: [
          { type: 'rug_lavender', dx: 0, dz: 0, rotY: 0 },
          { type: 'sectional_cream', dx: -1.1, dz: -1.5, rotY: 0.15 },
          { type: 'fireplace_cream', dx: 2.8, dz: 0, rotY: -1.57 },
          { type: 'coffeetable_lavender', dx: 0.1, dz: 0.5, rotY: 0 },
          { type: 'beanbag_lavender', dx: -2.6, dz: 1.9, rotY: 0.8 },
        ],
      });
      addBouncePad(group, platforms, animatedObjects, { x: -15, z: 10, radius: 2.1, color: '#cbb0ff', bounceVel: 12.2 });
      addSnackStand(group, actionZones, seats, colliders, { x: 14, z: 12, rotY: -0.6, awningColor: '#cbb0ff', emoji: '🥯', itemName: 'Lobby Bagel & Latte' });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: -24, z: -18, treeStyle: 'green', fruitColor: '#ff5252', fruitEmoji: '🍎', fruitName: 'Courtyard Apple' });
      addDirectionSign(group, -4.5, 4.5, 0.2, [
        { label: 'Bounce', color: '#efe3ff', tipColor: '#9c6ade', dir: -1 },
        { label: 'Lounge', color: '#ffe4f2', tipColor: '#ff70b3', dir: 1 },
      ], colliders);
      addGrassAndFlowers(group, 60, 10, 34, '#6fc977', ['#d4bfff', '#ffb8da', '#ffffff']);
      [[-24, 18], [24, 18], [24, -18], [-8, 22]].forEach(([tx, tz]) => addTree(group, tx, tz, 'green', colliders));
      break;
    }

    case 'cairo_oasis': {
      // Golden sand dunes (stepped walkable platforms!) + Great Pyramids + turquoise oasis lagoon
      const pyrMat = mat('#dba75e', 0.82);
      [[-24, 12, -38, 18], [22, 9, -36, 14], [32, 6, -20, 10]].forEach(([px, py, pz, r]) => {
        const pyr = new THREE.Mesh(new THREE.ConeGeometry(r, py * 2, 4), pyrMat);
        pyr.position.set(px, py, pz);
        pyr.rotation.y = Math.PI / 4;
        pyr.castShadow = true;
        group.add(pyr);
      });
      addWalkableSteps(group, platforms, { x: -10, z: -26, steps: 5, w: 5.0, stepDepth: 1.1, totalH: 2.2, dir: '-z', color: '#d49d56' });

      waterMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(11, 11, 0.14, 32),
        new THREE.MeshPhysicalMaterial({ color: place.waterColor, transparent: true, opacity: 0.82, roughness: 0.1 })
      );
      waterMesh.position.set(-16, 0.06, -4);
      group.add(waterMesh);
      addFishingDock(group, platforms, -5.5, -4, Math.PI / 2, '#b8864b', fishingSpots);

      // Bedouin Shaded Carpet Hangout
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 13, z: -4, w: 9.0, d: 7.4, deckColor: '#d49d62', trimColor: '#8c5a2b',
        items: [
          { type: 'rug_cairo_sand', dx: 0, dz: 0, rotY: 0 },
          { type: 'sofa_cairo_sand', dx: -1.4, dz: -1.6, rotY: 0.1 },
          { type: 'loveseat_terracotta', dx: 2.1, dz: 0, rotY: -1.57 },
          { type: 'coffeetable_cairo_sand', dx: -0.2, dz: 0.4, rotY: 0 },
          { type: 'plant_cairo_sand', dx: -3.2, dz: 2.1, rotY: 0 },
        ],
      });

      addTreasureChest(group, animatedObjects, actionZones, colliders, { x: -11, z: -28, name: 'Pharaoh’s Sun Chest' });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: 16, z: 14, treeStyle: 'palm', fruitColor: '#d98a2b', fruitEmoji: '🥭', fruitName: 'Desert Mango' });
      addSnackStand(group, actionZones, seats, colliders, { x: -12, z: 15, rotY: 0.6, awningColor: '#2d5c88', emoji: '🫖', itemName: 'Spiced Mint Tea' });
      addDirectionSign(group, 2, 5, 0.1, [
        { label: 'Oasis', color: '#ffe5b8', tipColor: '#2d5c88', dir: -1 },
        { label: 'Bazaar', color: '#f5d2a4', tipColor: '#c96f4b', dir: 1 },
      ], colliders);
      [[-24, 16], [24, 16], [26, -10], [8, 22], [-4, -18]].forEach(([tx, tz]) => addTree(group, tx, tz, 'palm', colliders));
      break;
    }

    case 'tropical_beach': {
      waterMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(180, 68),
        new THREE.MeshPhysicalMaterial({ color: place.waterColor, transparent: true, opacity: 0.78, roughness: 0.08 })
      );
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.set(0, 0.08, -36);
      group.add(waterMesh);
      addFishingDock(group, platforms, 0, -14.5, 0, '#d9ab7e', fishingSpots);

      // Beachfront Cabana Hangout Deck
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 13, z: 2, w: 9.0, d: 7.2, deckColor: '#e0ba84', trimColor: '#9e6b43',
        items: [
          { type: 'rug_mint', dx: 0, dz: 0, rotY: 0 },
          { type: 'daybed_mint', dx: -1.8, dz: -1.4, rotY: 0.25 },
          { type: 'beanbag_peach', dx: 2.2, dz: -1.2, rotY: -0.4 },
          { type: 'eggchair_cream', dx: 2.4, dz: 1.6, rotY: -2.2 },
          { type: 'coffeetable_warm_oak', dx: -0.2, dz: 0.6, rotY: 0 },
        ],
      });

      addSnackStand(group, actionZones, seats, colliders, { x: -13, z: 0, rotY: 0.5, awningColor: '#ff9678', emoji: '🍹', itemName: 'Pineapple Tiki Shake' });
      addBouncePad(group, platforms, animatedObjects, { x: -14, z: 13, radius: 1.9, color: '#ff9678', bounceVel: 12.0 });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: 22, z: 14, treeStyle: 'palm', fruitColor: '#75492b', fruitEmoji: '🥥', fruitName: 'Island Coconut' });
      addTreasureChest(group, animatedObjects, actionZones, colliders, { x: -24, z: -2, name: 'Sunken Tide Chest' });
      addDirectionSign(group, 4.5, 6.2, -0.2, [
        { label: 'Tiki Bar', color: '#ffe5cc', tipColor: '#ff7043', dir: -1 },
        { label: 'Cabana', color: '#d4f7ee', tipColor: '#26a69a', dir: 1 },
      ], colliders);
      [[-24, 16], [24, -4], [12, 22], [-20, 20]].forEach(([tx, tz]) => addTree(group, tx, tz, 'palm', colliders));
      break;
    }

    case 'kyoto_garden': {
      // Stepping stone winding path + Crimson Torii Gate
      const torii = new THREE.Group();
      torii.position.set(0, 0, -2);
      [-2.2, 2.2].forEach((tx) => {
        const pil = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 5.4, 12), mat('#d63e3e', 0.45));
        pil.position.set(tx, 2.7, 0);
        torii.add(pil);
      });
      const topBeam = new THREE.Mesh(new RoundedBoxGeometry(6.6, 0.45, 0.5, 2, 0.06), mat('#d63e3e', 0.4));
      topBeam.position.y = 5.45;
      const subBeam = new THREE.Mesh(new THREE.BoxGeometry(5.2, 0.3, 0.35), mat('#3b2a22', 0.5));
      subBeam.position.y = 4.4;
      torii.add(topBeam, subBeam);
      group.add(torii);
      colliders.push({ x: -2.2, z: -2, radius: 0.4 }, { x: 2.2, z: -2, radius: 0.4 });

      waterMesh = new THREE.Mesh(
        new THREE.BoxGeometry(72, 0.14, 9.5),
        new THREE.MeshPhysicalMaterial({ color: place.waterColor, transparent: true, opacity: 0.78, roughness: 0.1 })
      );
      waterMesh.position.set(0, 0.06, -13);
      group.add(waterMesh);
      addArchedBridge(group, platforms, colliders, { x: 0, z: -13, rotY: 0, len: 12, width: 3.4, plankColor: '#d94848', railColor: '#a82c2c' });
      addFishingDock(group, platforms, -13, -7.2, 0, '#b58d63', fishingSpots);

      // Cedar Zen Tea Pavilion Hangout
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 15, z: -26, w: 8.6, d: 6.8, deckColor: '#9c714c', trimColor: '#543c2c',
        items: [
          { type: 'rug_zen_sage', dx: 0, dz: 0, rotY: 0 },
          { type: 'sofa_zen_sage', dx: -1.1, dz: -1.4, rotY: 0.1 },
          { type: 'coffeetable_zen_sage', dx: 0, dz: 0.6, rotY: 0 },
          { type: 'indoor_tree_zen_sage', dx: 2.8, dz: -1.8, rotY: 0 },
        ],
      });
      addSnackStand(group, actionZones, seats, colliders, { x: -14, z: -26, rotY: 0.4, awningColor: '#7ea885', emoji: '🍵', itemName: 'Ceremonial Matcha' });
      addArcheryRange(group, animatedObjects, actionZones, colliders, { x: 18, z: 4, rotY: -Math.PI / 2, label: 'Shoot 🏹 Zen Kyudo Target' });
      addGrassAndFlowers(group, 65, 8, 32, '#62ab58', ['#ffffff', '#ffd6e6']);
      [[-20, 12], [-24, 18], [24, -18], [-22, -24], [10, 20]].forEach(([tx, tz]) => addTree(group, tx, tz, 'bamboo', colliders));
      break;
    }

    case 'cyberpunk_city': {
      addPath(0, 0, 14, 78, '#101424');
      addPath(0, 0, 78, 14, '#101424');
      [[-24, 22, -22], [24, 25, -22], [-24, 19, 22], [24, 22, 22]].forEach(([bx, bh, bz], idx) => {
        const b = new THREE.Mesh(new RoundedBoxGeometry(9.5, bh, 9.5, 2, 0.1), mat('#151a2e', 0.35));
        b.position.set(bx, bh / 2, bz);
        const neon = new THREE.Mesh(new THREE.BoxGeometry(9.7, 0.55, 9.7), glowMat(idx % 2 === 0 ? '#00e5ff' : '#ff2e93', 2.2));
        neon.position.set(bx, bh - 2.4, bz);
        group.add(b, neon);
        colliders.push({ x: bx, z: bz, radius: 5.8 });
      });

      // Speed boost strips & cyber bounce pads
      addBoostStrip(group, platforms, animatedObjects, { x: 0, z: -4, w: 3.4, d: 10, color: '#00e5ff' });
      addBoostStrip(group, platforms, animatedObjects, { x: -12, z: 0, w: 6, d: 3.0, color: '#ff2e93' });
      addBouncePad(group, platforms, animatedObjects, { x: 16, z: 10, radius: 1.8, color: '#00e5ff', bounceVel: 12.6 });

      addMusicStage(group, platforms, animatedObjects, actionZones, colliders, { x: 0, z: -22, mode: 'dj', accent: '#00e5ff', edition: 'cyber_cyan' });
      addArcadePod(group, animatedObjects, actionZones, colliders, { x: -14, z: -13, rotY: 0.45, accent: '#00e5ff' });
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 15, z: -11, w: 8.6, d: 6.8, deckColor: '#1f2540', trimColor: '#00e5ff',
        items: [
          { type: 'rug_cyber_cyan', dx: 0, dz: 0, rotY: 0 },
          { type: 'sectional_cyber_cyan', dx: -1.0, dz: -1.4, rotY: 0.1 },
          { type: 'gamingdesk_cyber_cyan', dx: 2.3, dz: 1.0, rotY: -1.57 },
          { type: 'floorlamp_cyber_cyan', dx: -3.2, dz: -2.2, rotY: 0 },
        ],
      });
      addSnackStand(group, actionZones, seats, colliders, { x: -14, z: 13, rotY: -0.5, awningColor: '#ff2e93', emoji: '⚡', itemName: 'Neon Cyber Fizz' });
      addDirectionSign(group, 4.8, 4.8, -0.3, [
        { label: 'DJ Stage', color: '#1b2038', tipColor: '#00e5ff', dir: 1 },
        { label: 'Arcade', color: '#1b2038', tipColor: '#ff2e93', dir: -1 },
      ], colliders);
      break;
    }

    case 'minimalist_plaza': {
      // Architectural Reflecting Pool with walkable floating stone pads
      waterMesh = new THREE.Mesh(
        new THREE.BoxGeometry(20, 0.12, 12),
        new THREE.MeshPhysicalMaterial({ color: place.waterColor, transparent: true, opacity: 0.8, roughness: 0.06 })
      );
      waterMesh.position.set(0, 0.06, -15);
      group.add(waterMesh);
      [-5.5, 0, 5.5].forEach((sx) => {
        addPlatformBox(group, platforms, { x: sx, y: 0.2, z: -15, w: 2.6, h: 0.2, d: 2.6, color: '#f5f2eb', roughness: 0.35 });
      });

      // Minimalist Sculpture Archway
      const arch = new THREE.Mesh(new THREE.TorusGeometry(6.2, 0.55, 16, 40, Math.PI), mat('#f2efe9', 0.22, { metalness: 0.25 }));
      arch.position.set(0, 0, -24);
      group.add(arch);

      addHangoutDeck(group, platforms, seats, colliders, {
        x: 15, z: -1, w: 9.2, d: 7.4, deckColor: '#d4cfc7', trimColor: '#363636',
        items: [
          { type: 'rug_slate_min', dx: 0, dz: 0, rotY: 0 },
          { type: 'sectional_cream', dx: -1.1, dz: -1.4, rotY: 0.1 },
          { type: 'coffeetable_slate_min', dx: 0, dz: 0.6, rotY: 0 },
          { type: 'fireplace_slate_min', dx: 2.8, dz: 0, rotY: -1.57 },
          { type: 'indoor_tree_warm_oak', dx: -3.2, dz: 2.2, rotY: 0 },
        ],
      });
      addMusicStage(group, platforms, animatedObjects, actionZones, colliders, { x: -14, z: 2, mode: 'piano', accent: '#3d4047', edition: 'slate_min' });
      addSnackStand(group, actionZones, seats, colliders, { x: -14, z: -14, rotY: 0.5, awningColor: '#3d4047', emoji: '☕', itemName: 'Artisan Oat Latte' });
      addDirectionSign(group, 4.5, 5.0, 0.2, [
        { label: 'Gallery', color: '#f2efe9', tipColor: '#2c2c2c', dir: -1 },
        { label: 'Lounge', color: '#e6e2da', tipColor: '#757575', dir: 1 },
      ], colliders);
      [[-24, 16], [24, 16], [24, -18], [-24, -22]].forEach(([tx, tz]) => addTree(group, tx, tz, 'green', colliders));
      break;
    }

    case 'nordic_pine': {
      waterMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(12.5, 12.5, 0.14, 34),
        new THREE.MeshPhysicalMaterial({ color: place.waterColor, transparent: true, opacity: 0.8, roughness: 0.12 })
      );
      waterMesh.position.set(-15, 0.06, -15);
      group.add(waterMesh);
      addFishingDock(group, platforms, -5.5, -15, Math.PI / 2, '#9e6c45', fishingSpots);

      addCampfirePit(group, animatedObjects, actionZones, seats, colliders, { x: 0, z: -1 });
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 15, z: -4, w: 9.0, d: 7.2, deckColor: '#a6764c', trimColor: '#5c3c24',
        items: [
          { type: 'rug_warm_oak', dx: 0, dz: 0, rotY: 0 },
          { type: 'sofa_warm_oak', dx: -1.1, dz: -1.5, rotY: 0 },
          { type: 'coffeetable_warm_oak', dx: 0, dz: 0.4, rotY: 0 },
          { type: 'armchair_cream', dx: 2.3, dz: 0.2, rotY: -1.57 },
          { type: 'bunkbed_warm_oak', dx: -2.4, dz: 2.0, rotY: 1.57 },
        ],
      });
      addTelescopeStation(group, animatedObjects, actionZones, colliders, { x: -12, z: 14, rotY: 0.5 });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: 14, z: 14, treeStyle: 'bush', fruitColor: '#4c7ef2', fruitEmoji: '🫐', fruitName: 'Alpine Blueberries' });
      [[-24, 16], [24, 18], [26, -16], [-26, -2], [-22, -26], [8, -24]].forEach(([tx, tz]) => addTree(group, tx, tz, 'pine', colliders));
      break;
    }

    case 'gothic_manor': {
      addPath(0, -4, 4.8, 42, '#4a405e');
      // Gothic Stone Gazebo Hangout
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 14, z: -4, w: 8.8, d: 7.2, deckColor: '#3b304d', trimColor: '#781d3c',
        items: [
          { type: 'rug_gothic_velvet', dx: 0, dz: 0, rotY: 0 },
          { type: 'sofa_gothic_velvet', dx: -1.2, dz: -1.5, rotY: 0.1 },
          { type: 'chandelier_gothic_velvet', dx: 2.6, dz: -2.0, rotY: 0 },
          { type: 'fireplace_gothic_velvet', dx: 2.6, dz: 0.5, rotY: -1.57 },
        ],
      });
      // Courtyard Fountain
      const fount = new THREE.Mesh(new THREE.CylinderGeometry(3.2, 3.6, 0.7, 20), mat('#4b425e', 0.7));
      fount.position.set(-13, 0.35, -10);
      waterMesh = new THREE.Mesh(new THREE.CylinderGeometry(2.7, 2.7, 0.55, 20), glowMat('#7842b8', 0.45));
      waterMesh.position.set(-13, 0.42, -10);
      group.add(fount, waterMesh);
      colliders.push({ x: -13, z: -10, radius: 3.4 });

      addMusicStage(group, platforms, animatedObjects, actionZones, colliders, { x: 0, z: -22, mode: 'piano', accent: '#c94c78', edition: 'gothic_velvet' });
      addTelescopeStation(group, animatedObjects, actionZones, colliders, { x: -14, z: 12, rotY: 0.6 });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: -21, z: -16, treeStyle: 'patch', fruitColor: '#c466ff', fruitEmoji: '🍄', fruitName: 'Moonlit Glowshroom', isCrystal: true });
      [[-24, 16], [24, 18], [24, -18], [-25, 2]].forEach(([tx, tz]) => addLampPost(group, tx, tz, '#c89eff'));
      break;
    }

    case 'space_outpost': {
      gravityScale = 0.42; // REAL LOW-GRAVITY MOON JUMPING!!

      // Transparent Hydroponic Biodome
      const dome = new THREE.Mesh(
        new THREE.SphereGeometry(9.5, 24, 16, 0, Math.PI * 2, 0, Math.PI / 2),
        new THREE.MeshPhysicalMaterial({ color: '#9ee8ff', transparent: true, opacity: 0.28, roughness: 0.08 })
      );
      dome.position.set(14, 0, -14);
      group.add(dome);

      // Orbiting blue ringed planet in sky
      const planet = new THREE.Mesh(new THREE.SphereGeometry(9.5, 24, 18), glowMat('#5885ff', 0.5));
      planet.position.set(-34, 24, -46);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(14, 0.8, 6, 36), glowMat('#99d6ff', 0.5));
      ring.rotation.x = Math.PI / 2.6;
      ring.position.copy(planet.position);
      group.add(planet, ring);

      addHangoutDeck(group, platforms, seats, colliders, {
        x: 14, z: -14, w: 8.6, d: 6.8, deckColor: '#333b52', trimColor: '#66d9ff',
        items: [
          { type: 'rug_space_chrome', dx: 0, dz: 0, rotY: 0 },
          { type: 'sofa_space_chrome', dx: -1.1, dz: -1.4, rotY: 0 },
          { type: 'aquarium_space_chrome', dx: 2.4, dz: -1.2, rotY: -0.6 },
          { type: 'indoor_tree_mint', dx: -2.9, dz: 1.8, rotY: 0 },
        ],
      });

      // Crater Moon-Bounce Pads
      addBouncePad(group, platforms, animatedObjects, { x: 0, z: -6, radius: 2.0, color: '#66d9ff', bounceVel: 9.2 });
      addBouncePad(group, platforms, animatedObjects, { x: -14, z: 4, radius: 2.0, color: '#a882ff', bounceVel: 9.2 });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: -16, z: -16, isCrystal: true, fruitColor: '#66f0ff', fruitEmoji: '💎', fruitName: 'Lunar Star Crystal', holdItem: 'gem', rewardStars: 4 });
      addTelescopeStation(group, animatedObjects, actionZones, colliders, { x: -12, z: 16, rotY: 0.4 });
      addArcadePod(group, animatedObjects, actionZones, colliders, { x: 14, z: 10, rotY: -0.6, accent: '#66d9ff' });
      addDirectionSign(group, 4.5, 4.8, -0.3, [
        { label: 'Biodome', color: '#242b40', tipColor: '#66d9ff', dir: 1 },
        { label: 'Crystals', color: '#242b40', tipColor: '#a882ff', dir: -1 },
      ], colliders);
      break;
    }

    case 'vaporwave_pier': {
      waterMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(180, 74),
        new THREE.MeshPhysicalMaterial({ color: '#230d47', transparent: true, opacity: 0.85, roughness: 0.12 })
      );
      waterMesh.rotation.x = -Math.PI / 2;
      waterMesh.position.set(0, 0.08, -36);
      group.add(waterMesh);

      // Giant Retro Sun on Horizon
      const sun = new THREE.Mesh(new THREE.CircleGeometry(14, 32), glowMat('#ff71ce', 1.4));
      sun.position.set(0, 14, -52);
      group.add(sun);

      // Walkable Neon Boardwalk Pier stretching over grid ocean
      addPlatformBox(group, platforms, { x: 0, y: 0.28, z: -12, w: 9.0, h: 0.28, d: 30, color: '#ff71ce', roughness: 0.35 });
      addBoostStrip(group, platforms, animatedObjects, { x: 0, z: -10, w: 3.0, d: 10, color: '#01cdfe' });
      addMusicStage(group, platforms, animatedObjects, actionZones, colliders, { x: 0, z: -24, mode: 'dj', accent: '#01cdfe', edition: 'galaxy' });
      addArcadePod(group, animatedObjects, actionZones, colliders, { x: -14, z: 6, rotY: 0.5, accent: '#ff71ce' });
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 15, z: 4, w: 8.6, d: 6.8, deckColor: '#452175', trimColor: '#01cdfe',
        items: [
          { type: 'rug_galaxy', dx: 0, dz: 0, rotY: 0 },
          { type: 'sofa_galaxy', dx: -1.1, dz: -1.4, rotY: 0 },
          { type: 'coffeetable_lavender', dx: 0, dz: 0.5, rotY: 0 },
          { type: 'neonsign_cyber_cyan', dx: 2.5, dz: 0, rotY: -1.57 },
        ],
      });
      [[-10, 14], [10, 14], [-18, -2], [18, -2]].forEach(([tx, tz]) => addTree(group, tx, tz, 'palm', colliders));
      break;
    }

    case 'academia_quad': {
      addPath(0, 0, 5.2, 68, '#b87d63');
      addPath(0, -10, 62, 5.2, '#b87d63');
      // Clocktower Monument
      const clock = new THREE.Mesh(new RoundedBoxGeometry(6, 17, 6, 2, 0.08), mat('#9e4e3f', 0.7));
      clock.position.set(0, 8.5, -24);
      const face = new THREE.Mesh(new THREE.CircleGeometry(1.5, 20), glowMat('#fff2cc', 0.9));
      face.position.set(0, 14, -20.95);
      group.add(clock, face);
      colliders.push({ x: 0, z: -24, radius: 3.4 });

      addHangoutDeck(group, platforms, seats, colliders, {
        x: 14, z: -4, w: 9.0, d: 7.4, deckColor: '#8c6239', trimColor: '#4a321d',
        items: [
          { type: 'rug_academia_oak', dx: 0, dz: 0, rotY: 0 },
          { type: 'bookshelf_academia_oak', dx: -3.2, dz: -2.0, rotY: 0 },
          { type: 'armchair_emerald', dx: -0.6, dz: -1.5, rotY: 0.2 },
          { type: 'fireplace_academia_oak', dx: 2.8, dz: -0.5, rotY: -1.57 },
          { type: 'gamingdesk_academia_oak', dx: 1.5, dz: 2.0, rotY: Math.PI },
        ],
      });
      addArcheryRange(group, animatedObjects, actionZones, colliders, { x: -16, z: -4, rotY: 0, label: 'Practice 🏹 Varsity Archery' });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: -14, z: 16, treeStyle: 'autumn', fruitColor: '#e63b3b', fruitEmoji: '🍎', fruitName: 'Autumn Honeycrisp' });
      addSnackStand(group, actionZones, seats, colliders, { x: 14, z: 14, rotY: -0.5, awningColor: '#2e4739', emoji: '☕', itemName: 'Library Chai Latte' });
      addGrassAndFlowers(group, 65, 8, 34, '#7d9c54', ['#d9763d', '#ffe082']);
      [[-24, 16], [24, 16], [26, -16], [-24, -20], [10, 22]].forEach(([tx, tz]) => addTree(group, tx, tz, 'autumn', colliders));
      break;
    }

    case 'carnival_fair': {
      addPath(0, 2, 6, 50, '#ffd9e8');
      // Giant Spinning Ferris Wheel
      const wheelGroup = new THREE.Group();
      wheelGroup.position.set(0, 12, -24);
      const ring = new THREE.Mesh(new THREE.TorusGeometry(9, 0.3, 10, 32), glowMat('#ff52a3', 1.1));
      wheelGroup.add(ring);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const cab = new THREE.Mesh(new RoundedBoxGeometry(1.6, 1.6, 1.6, 2, 0.15), mat(['#ff8ec7', '#cbb0ff', '#a8f0d8', '#ffe082'][i % 4], 0.3));
        cab.position.set(Math.cos(a) * 9, Math.sin(a) * 9, 0);
        wheelGroup.add(cab);
      }
      group.add(wheelGroup);
      animatedObjects.push((el) => { wheelGroup.rotation.z = el * 0.38; });

      addBouncePad(group, platforms, animatedObjects, { x: -14, z: -4, radius: 2.3, color: '#ff52a3', bounceVel: 13.0 });
      addArcheryRange(group, animatedObjects, actionZones, colliders, { x: 16, z: -6, rotY: -0.4, label: 'Play 🎯 Carnival Ring Toss' });
      addArcadePod(group, animatedObjects, actionZones, colliders, { x: -15, z: 12, rotY: 0.4, accent: '#ff52a3' });
      addGroceryStoreBuilding(group, 15, 14, '#ff52a3', groceryZones, colliders);
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 0, z: -8, w: 7.5, d: 5.8, deckColor: '#f5d2df', trimColor: '#ff52a3',
        items: [
          { type: 'rug_bubblegum', dx: 0, dz: 0, rotY: 0 },
          { type: 'sofa_bubblegum', dx: 0, dz: -1.4, rotY: 0 },
          { type: 'plushie_hotpink', dx: 2.4, dz: 0.8, rotY: -0.6 },
        ],
      });
      addGrassAndFlowers(group, 50, 12, 34, '#7cd17e', ['#ff8ec7', '#ffe082', '#a8e6ff']);
      break;
    }

    case 'starlight_camp': {
      waterMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(11.5, 11.5, 0.14, 32),
        new THREE.MeshPhysicalMaterial({ color: place.waterColor, transparent: true, opacity: 0.8, roughness: 0.12 })
      );
      waterMesh.position.set(-16, 0.06, -15);
      group.add(waterMesh);
      addFishingDock(group, platforms, -5.5, -15, Math.PI / 2, '#9c6e46', fishingSpots);

      addCampfirePit(group, animatedObjects, actionZones, seats, colliders, { x: 0, z: -2 });
      // Illuminated A-Frame Tents
      [[14, -14, -0.4], [18, 8, -1.2]].forEach(([tx, tz, tr]) => {
        const tent = new THREE.Mesh(new THREE.ConeGeometry(3.2, 3.0, 4), glowMat('#ffaa5c', 0.35));
        tent.position.set(tx, 1.5, tz);
        tent.rotation.y = tr + Math.PI / 4;
        group.add(tent);
        colliders.push({ x: tx, z: tz, radius: 2.3 });
      });

      addHangoutDeck(group, platforms, seats, colliders, {
        x: 13, z: 0, w: 7.4, d: 6.2, deckColor: '#7a5234', trimColor: '#4f331e',
        items: [
          { type: 'rug_terracotta', dx: 0, dz: 0, rotY: 0 },
          { type: 'beanbag_terracotta', dx: -1.4, dz: -0.8, rotY: 0.4 },
          { type: 'beanbag_peach', dx: 1.4, dz: 0.8, rotY: -0.5 },
        ],
      });
      addTelescopeStation(group, animatedObjects, actionZones, colliders, { x: -12, z: 14, rotY: 0.5 });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: 6, z: -19, treeStyle: 'bush', fruitColor: '#4c7ef2', fruitEmoji: '🫐', fruitName: 'Midnight Berries' });
      [[-24, 16], [24, 16], [25, -18], [-25, 2], [-22, -26]].forEach(([tx, tz]) => addTree(group, tx, tz, 'pine', colliders));
      break;
    }

    case 'paris_cafe': {
      addPath(0, 0, 12, 68, '#d9d2c7');
      // Mini Lattice Eiffel Landmark
      const eiffel = new THREE.Group();
      eiffel.position.set(0, 0, -22);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 3.6, 17, 4), mat('#b59066', 0.4, { metalness: 0.5 }));
      tower.position.y = 8.5;
      tower.rotation.y = Math.PI / 4;
      const tip = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 10), glowMat('#ffe4a8', 1.8));
      tip.position.y = 17.5;
      eiffel.add(tower, tip);
      group.add(eiffel);
      colliders.push({ x: 0, z: -22, radius: 2.6 });

      addHangoutDeck(group, platforms, seats, colliders, {
        x: -14, z: -2, w: 9.2, d: 8.0, deckColor: '#e8dfd5', trimColor: '#e66789',
        items: [
          { type: 'rug_peach', dx: 0, dz: 0, rotY: 0 },
          { type: 'diningtable_cream', dx: -1.6, dz: -1.2, rotY: 0 },
          { type: 'diningchair_peach', dx: -2.8, dz: -1.2, rotY: 1.57 },
          { type: 'diningchair_peach', dx: -0.4, dz: -1.2, rotY: -1.57 },
          { type: 'loveseat_blush', dx: 2.0, dz: 1.4, rotY: -0.7 },
        ],
      });
      addGroceryStoreBuilding(group, 15, -14, '#e66789', groceryZones, colliders);
      addSnackStand(group, actionZones, seats, colliders, { x: 14, z: 8, rotY: -0.5, awningColor: '#e66789', emoji: '🥐', itemName: 'Warm Butter Croissant' });
      addMusicStage(group, platforms, animatedObjects, actionZones, colliders, { x: -14, z: 16, mode: 'piano', accent: '#e66789', edition: 'peach' });
      addGrassAndFlowers(group, 50, 10, 34, '#6eb86f', ['#ff6b98', '#ffffff', '#ffd6e6']);
      break;
    }

    case 'cherry_park': {
      // Rolling walkable hill terraces + cozy picnic blankets
      addPlatformBox(group, platforms, { x: 0, y: 0.45, z: -12, w: 14, h: 0.45, d: 10, color: '#97d68d', roughness: 0.85 });
      waterMesh = new THREE.Mesh(
        new THREE.BoxGeometry(10, 0.12, 62),
        new THREE.MeshPhysicalMaterial({ color: place.waterColor, transparent: true, opacity: 0.78, roughness: 0.1 })
      );
      waterMesh.position.set(-18, 0.06, -8);
      group.add(waterMesh);
      addFishingDock(group, platforms, -11.5, -14, Math.PI / 2, '#f2c8d8', fishingSpots);

      addHangoutDeck(group, platforms, seats, colliders, {
        x: 0, z: -12, w: 9.0, d: 7.0, h: 0.52, deckColor: '#f7dce8', trimColor: '#ff8ec7',
        items: [
          { type: 'rug_babypink', dx: 0, dz: 0, rotY: 0 },
          { type: 'beanbag_babypink', dx: -2.0, dz: -1.2, rotY: 0.5 },
          { type: 'beanbag_peach', dx: 2.0, dz: -1.0, rotY: -0.5 },
          { type: 'coffeetable_babypink', dx: 0, dz: 0.5, rotY: 0 },
          { type: 'plushie_blush', dx: 0, dz: -2.0, rotY: 0 },
        ],
      });

      addArcheryRange(group, animatedObjects, actionZones, colliders, { x: 16, z: 0, rotY: -0.5, label: 'Play 🏹 Lawn Target Toss' });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: 15, z: -18, treeStyle: 'sakura', fruitColor: '#ff9678', fruitEmoji: '🍑', fruitName: 'Blush Peach' });
      addSnackStand(group, actionZones, seats, colliders, { x: 13, z: 14, rotY: -0.6, awningColor: '#ff8ec7', emoji: '🍓', itemName: 'Berry Picnic Basket' });
      addGrassAndFlowers(group, 95, 7, 35, '#72c975', ['#ffb8da', '#fff59d', '#ffffff']);
      [[-25, 16], [24, 16], [26, -16], [-25, -24]].forEach(([tx, tz]) => addTree(group, tx, tz, 'sakura', colliders));
      break;
    }

    case 'hot_springs': {
      addHotSpringPool(group, animatedObjects, actionZones, seats, colliders, { x: -13, z: -10, radius: 5.2, stoneColor: '#7d7a74', waterColor: '#75e0ea' });
      addHotSpringPool(group, animatedObjects, actionZones, seats, colliders, { x: 13, z: -12, radius: 4.4, stoneColor: '#8c8378', waterColor: '#8ce8dc' });

      addHangoutDeck(group, platforms, seats, colliders, {
        x: 0, z: -2, w: 8.6, d: 6.4, deckColor: '#b88f69', trimColor: '#69492f',
        items: [
          { type: 'rug_zen_sage', dx: 0, dz: 0, rotY: 0 },
          { type: 'daybed_zen_sage', dx: -1.5, dz: -1.0, rotY: 0.2 },
          { type: 'bathtub_cream', dx: 2.3, dz: -0.5, rotY: -1.57 },
        ],
      });
      addSnackStand(group, actionZones, seats, colliders, { x: 14, z: 10, rotY: -0.5, awningColor: '#ffaa66', emoji: '🍵', itemName: 'Warm Yuzu Tea' });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: -14, z: 12, treeStyle: 'bamboo', fruitColor: '#ffbe42', fruitEmoji: '🍊', fruitName: 'Mountain Yuzu' });
      [[-24, 16], [24, 16], [26, -18], [-25, -22], [0, -24]].forEach(([tx, tz]) => addTree(group, tx, tz, 'bamboo', colliders));
      break;
    }

    case 'skate_park': {
      // Concrete Skate Bowl & Walkable Ramps, Rails, Boost Pads, Trampolines!
      addWalkableSteps(group, platforms, { x: -14, z: -10, steps: 5, w: 4.5, stepDepth: 1.0, totalH: 2.0, dir: '-z', color: '#8f94a3' });
      addPlatformBox(group, platforms, { x: -14, y: 2.0, z: -16.5, w: 4.5, h: 2.0, d: 4.0, color: '#ff6e40', roughness: 0.45 });
      addWalkableSteps(group, platforms, { x: 14, z: -10, steps: 5, w: 4.5, stepDepth: 1.0, totalH: 2.0, dir: '-z', color: '#8f94a3' });
      addPlatformBox(group, platforms, { x: 14, y: 2.0, z: -16.5, w: 4.5, h: 2.0, d: 4.0, color: '#ff6e40', roughness: 0.45 });

      addBoostStrip(group, platforms, animatedObjects, { x: -14, z: -4, w: 3.0, d: 6.5, color: '#ff6e40' });
      addBoostStrip(group, platforms, animatedObjects, { x: 14, z: -4, w: 3.0, d: 6.5, color: '#ff6e40' });
      addBouncePad(group, platforms, animatedObjects, { x: 0, z: -14, radius: 2.2, color: '#ff6e40', bounceVel: 13.2 });

      addMusicStage(group, platforms, animatedObjects, actionZones, colliders, { x: 0, z: -26, mode: 'dj', accent: '#ff6e40', edition: 'slate_min' });
      addArcadePod(group, animatedObjects, actionZones, colliders, { x: -15, z: 12, rotY: 0.5, accent: '#ff6e40' });
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 15, z: 12, w: 8.6, d: 6.6, deckColor: '#9195a3', trimColor: '#ff6e40',
        items: [
          { type: 'rug_terracotta', dx: 0, dz: 0, rotY: 0 },
          { type: 'sofa_slate_min', dx: -1.1, dz: -1.4, rotY: 0 },
          { type: 'beanbag_hotpink', dx: 2.2, dz: -0.6, rotY: -0.6 },
        ],
      });
      break;
    }

    case 'sunflower_farm': {
      addPath(0, 0, 5.5, 58, '#d9b582');
      // Red Barn & Spinning Windmill
      const barn = new THREE.Mesh(new RoundedBoxGeometry(11, 7, 9, 2, 0.1), mat('#d64545', 0.65));
      barn.position.set(16, 3.5, -20);
      group.add(barn);
      colliders.push({ x: 16, z: -20, radius: 5.8 });

      const blades = new THREE.Group();
      blades.position.set(-16, 9, -22);
      const tower = new THREE.Mesh(new THREE.CylinderGeometry(0.8, 1.5, 9, 8), mat('#f2ece1', 0.7));
      tower.position.set(-16, 4.5, -22);
      for (let b = 0; b < 4; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.7, 5.5, 0.15), mat('#ffffff', 0.4));
        blade.rotation.z = (b * Math.PI) / 2;
        blades.add(blade);
      }
      group.add(tower, blades);
      animatedObjects.push((el) => { blades.rotation.z = el * 1.1; });
      colliders.push({ x: -16, z: -22, radius: 1.8 });

      // Duck Pond + Dock
      waterMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(9, 9, 0.14, 28),
        new THREE.MeshPhysicalMaterial({ color: place.waterColor, transparent: true, opacity: 0.8, roughness: 0.1 })
      );
      waterMesh.position.set(-16, 0.06, -4);
      group.add(waterMesh);
      addFishingDock(group, platforms, -7.5, -4, Math.PI / 2, '#d9ab7e', fishingSpots);

      addGroceryStoreBuilding(group, 16, 13, '#d94848', groceryZones, colliders);
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: -12, z: 14, treeStyle: 'patch', fruitColor: '#ffd43b', fruitEmoji: '🌻', fruitName: 'Golden Sunflower' });
      addFruitHarvestZone(group, animatedObjects, actionZones, colliders, { x: 2, z: -18, treeStyle: 'patch', fruitColor: '#ff7b29', fruitEmoji: '🎃', fruitName: 'Farm Pumpkin' });
      addHangoutDeck(group, platforms, seats, colliders, {
        x: 13, z: -4, w: 8.2, d: 6.4, deckColor: '#d9ab7e', trimColor: '#8c5a3c',
        items: [
          { type: 'rug_warm_oak', dx: 0, dz: 0, rotY: 0 },
          { type: 'loveseat_warm_oak', dx: 0, dz: -1.2, rotY: 0 },
          { type: 'armchair_terracotta', dx: 2.3, dz: 0.4, rotY: -1.5 },
        ],
      });
      addGrassAndFlowers(group, 85, 7, 35, '#8bc34a', ['#ffeb3b', '#ff9800', '#ffffff']);
      break;
    }

    case 'winter_rink': {
      // Giant Central Ice Skating Rink with authentic GLIDING physics!
      const rinkR = 12.5;
      waterMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(rinkR, rinkR, 0.1, 40),
        new THREE.MeshPhysicalMaterial({ color: '#c4ecff', roughness: 0.04, metalness: 0.12, clearcoat: 1.0 })
      );
      waterMesh.position.set(0, 0.05, -8);
      const border = new THREE.Mesh(new THREE.TorusGeometry(rinkR, 0.25, 10, 40), mat('#78bfff', 0.4));
      border.rotation.x = Math.PI / 2;
      border.position.set(0, 0.16, -8);
      group.add(waterMesh, border);
      isIceZoneFn = (px, pz) => Math.hypot(px, pz + 8) <= rinkR - 0.3;

      // Snowman Landmarks
      [[-14, -18], [14, -18]].forEach(([sx, sz]) => {
        const s1 = new THREE.Mesh(new THREE.SphereGeometry(0.9, 12, 10), mat('#ffffff', 0.7));
        s1.position.set(sx, 0.8, sz);
        const s2 = new THREE.Mesh(new THREE.SphereGeometry(0.62, 12, 10), mat('#ffffff', 0.7));
        s2.position.set(sx, 2.0, sz);
        const scarf = new THREE.Mesh(new THREE.TorusGeometry(0.45, 0.1, 8, 16), mat('#ff4f79', 0.5));
        scarf.rotation.x = Math.PI / 2;
        scarf.position.set(sx, 1.5, sz);
        group.add(s1, s2, scarf);
        colliders.push({ x: sx, z: sz, radius: 1.0 });
      });

      addSnackStand(group, actionZones, seats, colliders, { x: -16, z: 2, rotY: 0.5, awningColor: '#6eb5ff', emoji: '☕', itemName: 'Peppermint Hot Cocoa' });
      addCampfirePit(group, animatedObjects, actionZones, seats, colliders, { x: 16, z: -2 });
      addArcheryRange(group, animatedObjects, actionZones, colliders, { x: 16, z: 12, rotY: -0.6, theme: 'snowball', label: 'Toss ❄️ Snowball Target' });
      addHangoutDeck(group, platforms, seats, colliders, {
        x: -16, z: 14, w: 8.2, d: 6.4, deckColor: '#b59272', trimColor: '#6eb5ff',
        items: [
          { type: 'rug_cream', dx: 0, dz: 0, rotY: 0 },
          { type: 'sofa_cream', dx: 0, dz: -1.3, rotY: 0 },
          { type: 'fireplace_cream', dx: 2.6, dz: 0, rotY: -1.57 },
        ],
      });
      [[-25, 16], [25, 16], [24, -20], [-24, -20]].forEach(([tx, tz]) => addTree(group, tx, tz, 'pine', colliders));
      break;
    }

    case 'sunset_speedway': {
      customBounds = { minX: -54, maxX: 54, minZ: -54, maxZ: 54 };
      const trackMat = pbrMat('asphalt', '#292d38', { roughness: 0.78, repX: 16, repY: 16 });
      const curbRed = pbrMat('concrete', '#ff3b5c', { roughness: 0.65 });
      const curbWhite = pbrMat('concrete', '#f7f8fc', { roughness: 0.65 });
      const stripeYel = new THREE.MeshStandardMaterial({ color: '#ffd447', roughness: 0.45 });

      // Wide 12m Asphalt Grand Prix Circuit Loop (+/-36m x +/-32m) + Diagonal Chicane Connector
      const trackRects = [
        [0, 32, 84, 12],
        [0, -32, 84, 12],
        [-36, 0, 12, 76],
        [36, 0, 12, 76],
        [-14, 0, 8, 54], // Pit Lane & Drift Straight!
      ];
      trackRects.forEach(([tx, tz, tw, td]) => {
        const road = new THREE.Mesh(new THREE.BoxGeometry(tw, 0.1, td), trackMat);
        road.position.set(tx, 0.05, tz);
        road.receiveShadow = true;
        group.add(road);
      });

      // Red & White Rumble Curbs around inner & outer corners + Lane Striping
      for (let i = -38; i <= 38; i += 4) {
        const cMat = Math.abs(Math.floor(i / 4)) % 2 === 0 ? curbRed : curbWhite;
        const cTop = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.14, 0.75), cMat);
        cTop.position.set(i, 0.07, -38.2);
        const cBot = cTop.clone(); cBot.position.z = 38.2;
        const dash1 = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.02, 0.2), stripeYel);
        dash1.position.set(i, 0.11, -32);
        const dash2 = dash1.clone(); dash2.position.z = 32;
        group.add(cTop, cBot, dash1, dash2);
      }
      for (let j = -32; j <= 32; j += 4) {
        const cMat = Math.abs(Math.floor(j / 4)) % 2 === 0 ? curbRed : curbWhite;
        const cL = new THREE.Mesh(new THREE.BoxGeometry(0.75, 0.14, 3.8), cMat);
        cL.position.set(-42.2, 0.07, j);
        const cR = cL.clone(); cR.position.x = 42.2;
        const dashL = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.02, 2.0), stripeYel);
        dashL.position.set(-36, 0.11, j);
        const dashR = dashL.clone(); dashR.position.x = 36;
        group.add(cL, cR, dashL, dashR);
      }

      // Checkered Start/Finish Gantry Arch over Main Straight (z = +32, x = +6)
      const gantry = new THREE.Group();
      gantry.position.set(6, 0, 32);
      const steelM = pbrMat('metal', '#dce2ec', { roughness: 0.25, metalness: 0.85 });
      [-6.5, 6.5].forEach((gz) => {
        const tower = new THREE.Mesh(new THREE.BoxGeometry(0.65, 6.2, 0.65), steelM);
        tower.position.set(0, 3.1, gz);
        tower.castShadow = true;
        gantry.add(tower);
      });
      const beam = new THREE.Mesh(new RoundedBoxGeometry(1.1, 1.15, 13.8, 2, 0.06), mat('#1f2433', 0.4));
      beam.position.set(0, 5.8, 0);
      const greenLight = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.35, 9.5), glowMat('#48e585', 1.9));
      greenLight.position.set(0, 5.8, 0);
      gantry.add(beam, greenLight);
      for (let k = -5; k <= 5; k++) {
        const ch = new THREE.Mesh(new THREE.BoxGeometry(2.2, 0.03, 1.0), k % 2 === 0 ? curbWhite : mat('#141720', 0.6));
        ch.position.set(0, 0.11, k * 1.05);
        gantry.add(ch);
      }
      group.add(gantry);
      colliders.push({ x: 6, z: 25.5, radius: 0.6 }, { x: 6, z: 38.5, radius: 0.6 });

      // 4 Nitro Boost Pads placed along straights & backstretch!
      addBoostStrip(group, platforms, animatedObjects, { x: -12, z: -32, w: 4.5, d: 3.5, color: '#00e5ff' });
      addBoostStrip(group, platforms, animatedObjects, { x: 16, z: -32, w: 4.5, d: 3.5, color: '#ff427b' });
      addBoostStrip(group, platforms, animatedObjects, { x: 36, z: 0, w: 3.5, d: 6.5, color: '#00e5ff' });
      addBoostStrip(group, platforms, animatedObjects, { x: -36, z: 0, w: 3.5, d: 6.5, color: '#ffd447' });

      // 6 Staggered F1/GT Starting Grid Drivable Race Cars at the Start Line!
      const gridCars = [
        [2, 34, -Math.PI / 2, '#ff427b', 'Turbo GT #01', true],
        [-2, 30, -Math.PI / 2, '#00e5ff', 'Apex Aero #07', true],
        [-7, 34, -Math.PI / 2, '#ffd447', 'Sunburst V8 #22', false],
        [-11, 30, -Math.PI / 2, '#48e585', 'Emerald RS #88', true],
        [-16, 34, -Math.PI / 2, '#b882ff', 'Nebula Coupe #14', false],
        [-20, 30, -Math.PI / 2, '#ff6e40', 'Blaze GT #99', true],
      ];
      gridCars.forEach(([cx, cz, ry, col, label, isSport]) => {
        addRealisticSedanCar(group, colliders, actionZones, {
          x: cx,
          z: cz,
          rotY: ry,
          color: col,
          label,
          vehicles,
          isSport,
        });
      });

      actionZones.push({
        id: 'speedway-lap-finish',
        x: 6,
        z: 32,
        radius: 5.5,
        kind: 'stargaze',
        label: '🏁 Checkered Flag — Complete Speedway Lap! (+5 ★)',
        cooldownSec: 18,
        lastUsedAt: -999999,
        onTrigger: () => ({
          toast: '🏆 Crossed the Sunset Speedway Finish Line! Fast lap bonus (+5 ★)',
          rewardStars: 5,
          sfx: 'win',
        }),
      });
      actionZones.push({
        id: 'speedway-gp-garage',
        x: -14,
        z: 18,
        radius: 3.4,
        kind: 'open_grand_prix',
        label: '🏎️ Grand Prix League, Car Tuning Garage & Leaderboard',
        cooldownSec: 0.4,
        lastUsedAt: -999999,
      });
      break;
    }

    case 'cozy_island': {
      customBounds = { minX: -44, maxX: 44, minZ: -44, maxZ: 44 };
      const res = buildCozyIslandWorld(group, { colliders, actionZones, animatedObjects, fishingSpots });
      if (res?.waterMesh) waterMesh = res.waterMesh;
      break;
    }

    case 'concert_arena': {
      customBounds = { minX: -40, maxX: 40, minZ: -38, maxZ: 38 };
      const res = buildConcertArenaWorld(group, { colliders, actionZones, animatedObjects, seats });
      group.userData.triggerConcertFx = res.triggerConcertFx;
      break;
    }

    case 'shared_street': {
      customBounds = { minX: -32, maxX: 32, minZ: -58, maxZ: 54 };
      buildSharedStreetWorld(group, { colliders, boxColliders, platforms, seats, actionZones, animatedObjects });
      break;
    }

    case 'clubhouse': {
      customBounds = { minX: -24, maxX: 24, minZ: -20, maxZ: 20 };
      buildClubhouseWorld(group, { colliders, actionZones, seats });
      break;
    }

    case 'creator_mall': {
      customBounds = { minX: -28, maxX: 28, minZ: -26, maxZ: 26 };
      buildCreatorMallWorld(group, { platforms, boxColliders, colliders, actionZones, animatedObjects });
      break;
    }

    case 'theme_park': {
      customBounds = { minX: -36, maxX: 36, minZ: -36, maxZ: 36 };
      buildThemeParkWorld(group, { platforms, boxColliders, colliders, actionZones, animatedObjects });
      break;
    }

    case 'deep_reef': {
      customBounds = { minX: -36, maxX: 36, minZ: -36, maxZ: 36 };
      buildDeepReefWorld(group, { colliders, actionZones, animatedObjects, fishingSpots, vehicles });
      break;
    }

    case 'obby_tower': {
      customBounds = { minX: -22, maxX: 22, minZ: -22, maxZ: 22 };
      buildObbyTowerWorld(group, { platforms, boxColliders, actionZones, animatedObjects });
      break;
    }

    case 'mystery_manor': {
      customBounds = { minX: -26, maxX: 26, minZ: -24, maxZ: 24 };
      buildMysteryManorWorld(group, { colliders, actionZones });
      break;
    }

    case 'trading_plaza': {
      customBounds = { minX: -26, maxX: 26, minZ: -24, maxZ: 24 };
      buildTradingPlazaWorld(group, { colliders, actionZones, animatedObjects });
      break;
    }

    case 'academy_campus': {
      customBounds = { minX: -28, maxX: 28, minZ: -26, maxZ: 26 };
      buildAcademyCampusWorld(group, { colliders, actionZones, seats });
      break;
    }

    default: {
      // Safety fallback if any new place ID appears
      addPath(0, 0, 5.5, 48, place.pathColor);
      addGrassAndFlowers(group, 50, 8, 30, '#62ba69', ['#ff9ecb', '#ffffff']);
      break;
    }
  }

  if (place.id !== 'sunset_speedway') {
    addBiomeRichEnrichment(group, place, {
      seats,
      colliders,
      platforms,
      actionZones,
      animatedObjects,
      hasWater: Boolean(waterMesh) && place.id !== 'lobby',
    });

    addRealisticObjectsSuite(group, place, {
      seats,
      colliders,
      platforms,
      actionZones,
      animatedObjects,
      hasWater: Boolean(waterMesh) && place.id !== 'lobby',
      vehicles,
      terrainYAt,
    });

    addExtraWorldThings(group, place, {
      seats,
      colliders,
      actionZones,
      animatedObjects,
    });
  }

  _currentTerrainYAt = () => 0;

  let waterBumpMap = null;
  if (waterMesh && place.id !== 'winter_rink' && place.waterColor) {
    const rw = makeRealisticWaterMaterial(place.waterColor);
    waterMesh.material = rw.material;
    waterBumpMap = rw.bumpMap;
  }

  const waterBaseY = waterMesh ? waterMesh.position.y : 0.06;

  return {
    group,
    isHouse: false,
    isObby: false,
    isOutdoor: true,
    place,
    seats,
    colliders,
    boxColliders,
    platforms,
    fishingSpots,
    groceryZones,
    apartmentZones,
    actionZones,
    vehicles,
    gravityScale,
    isIceZone: isIceZoneFn,
    groundHeightAt: terrainYAt,
    onBounce: null,
    onBoost: null,
    bounds: customBounds || { minX: -HALF + 2, maxX: HALF - 2, minZ: -HALF + 2, maxZ: HALF - 2 },
    photoBoothCenter: new THREE.Vector3(0, 0, 0),
    triggerConcertFx(fxKind, value) {
      group.userData.triggerConcertFx?.(fxKind, value);
    },
    update(elapsed) {
      for (const fn of animatedObjects) fn(elapsed);
      if (waterMesh && place.id !== 'winter_rink') {
        waterMesh.position.y = waterBaseY + Math.sin(elapsed * 1.6) * 0.022;
        if (waterBumpMap) {
          waterBumpMap.offset.x = elapsed * 0.035;
          waterBumpMap.offset.y = elapsed * 0.022;
        }
      }
    },
    dispose() {
      disposeObjectHierarchy(group);
      scene.remove(group);
    },
  };
}
