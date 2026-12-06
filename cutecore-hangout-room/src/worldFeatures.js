import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbrMat } from './realisticMaterials.js';
import { getBiomeTerrainHeight } from './terrainAndBackdrop.js';

function gMat(color, intensity = 1.3) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.25,
  });
}

function addHotAirBalloon(parent, animatedObjects, { cx = 18, cz = -22, yBase = 26, colorA = '#ff7eb8', colorB = '#fff3b8' }) {
  const g = new THREE.Group();
  g.position.set(cx, yBase, cz);

  const envA = pbrMat('concrete', colorA, { roughness: 0.52, repX: 2, repY: 2 });
  const envB = pbrMat('concrete', colorB, { roughness: 0.52, repX: 2, repY: 2 });
  const wood = pbrMat('wood', '#8c5a3c', { roughness: 0.65 });

  const env = new THREE.Mesh(new THREE.SphereGeometry(2.6, 14, 12), envA);
  env.scale.set(1, 1.24, 1);
  env.position.y = 3.2;
  const band = new THREE.Mesh(new THREE.TorusGeometry(2.55, 0.22, 8, 20), envB);
  band.rotation.x = Math.PI / 2;
  band.position.y = 3.2;
  const basket = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.9, 1.15, 2, 0.06), wood);
  basket.position.y = -0.3;
  const burner = new THREE.Mesh(new THREE.SphereGeometry(0.24, 8, 8), gMat('#ffaa33', 2.0));
  burner.position.y = 0.6;
  g.add(env, band, basket, burner);

  [[-0.45, -0.45], [0.45, -0.45], [-0.45, 0.45], [0.45, 0.45]].forEach(([rx, rz]) => {
    const rope = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.5, 5), wood);
    rope.position.set(rx, 0.7, rz);
    g.add(rope);
  });

  parent.add(g);
  animatedObjects.push((el) => {
    const a = el * 0.14;
    g.position.x = cx + Math.cos(a) * 14;
    g.position.z = cz + Math.sin(a) * 14;
    g.position.y = yBase + Math.sin(el * 0.7) * 1.4;
    g.rotation.y = -a;
  });
}

function addVendingMachine(parent, colliders, actionZones, { x, z, rotY = 0, accent = '#ff6eb4' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const shellMat = new THREE.MeshPhysicalMaterial({ color: accent, roughness: 0.24, metalness: 0.4, clearcoat: 0.85 });
  const glassMat = new THREE.MeshPhysicalMaterial({ color: '#e6f9ff', emissive: '#dff6ff', emissiveIntensity: 0.42, roughness: 0.08, clearcoat: 1.0 });

  const body = new THREE.Mesh(new RoundedBoxGeometry(1.15, 2.05, 0.82, 2, 0.06), shellMat);
  body.position.y = 1.025;
  body.castShadow = true;
  const display = new THREE.Mesh(new RoundedBoxGeometry(0.84, 1.05, 0.06, 2, 0.03), glassMat);
  display.position.set(-0.06, 1.32, 0.41);
  const slot = new THREE.Mesh(new RoundedBoxGeometry(0.68, 0.28, 0.08, 2, 0.02), pbrMat('metal', '#222630'));
  slot.position.set(-0.06, 0.42, 0.41);
  g.add(body, display, slot);

  parent.add(g);
  colliders.push({ x, z, radius: 0.85 });
  actionZones.push({
    id: `vending-${x.toFixed(1)}-${z.toFixed(1)}`,
    x,
    z,
    radius: 2.3,
    kind: 'drink',
    label: '🥤 Grab Chilled Melon Soda',
    cooldownSec: 10,
    lastUsedAt: -999999,
    onTrigger: () => ({
      toast: '🥤 Dispensed an ice-cold sparkling soda! (+1 ★)',
      rewardStars: 1,
      holdItem: 'drink',
      sfx: 'pop',
    }),
  });
}

function addWishingBellArch(parent, animatedObjects, colliders, actionZones, { x, z, rotY = 0, woodColor = '#9b5c3e' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const woodMat = pbrMat('wood', woodColor, { roughness: 0.58 });
  const brassMat = pbrMat('metal', '#f4c862', { roughness: 0.2, metalness: 0.88, repX: 1, repY: 1 });

  [-1.05, 1.05].forEach((px) => {
    const col = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.13, 2.7, 10), woodMat);
    col.position.set(px, 1.35, 0);
    col.castShadow = true;
    g.add(col);
  });
  const topBeam = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.2, 0.24, 2, 0.04), woodMat);
  topBeam.position.y = 2.68;
  const bell = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.44, 14), brassMat);
  bell.position.y = 2.25;
  g.add(topBeam, bell);

  parent.add(g);
  colliders.push({ x, z, radius: 1.15 });

  let ringUntil = 0;
  animatedObjects.push((el) => {
    bell.rotation.z = performance.now() < ringUntil ? Math.sin(el * 18) * 0.4 : Math.sin(el * 1.4) * 0.05;
  });

  actionZones.push({
    id: `bell-${x.toFixed(1)}-${z.toFixed(1)}`,
    x,
    z,
    radius: 2.5,
    kind: 'stargaze',
    label: '🔔 Ring Golden Wishing Bell',
    cooldownSec: 14,
    lastUsedAt: -999999,
    onTrigger: () => {
      ringUntil = performance.now() + 2600;
      return {
        toast: '🔔 *Clang-chime!* Good fortune echoes across the sky! (+2 ★)',
        rewardStars: 2,
        pose: true,
        sfx: 'checkpoint',
      };
    },
  });
}

function addArtEaselStation(parent, colliders, actionZones, { x, z, rotY = 0, paletteCol = '#ff8ec7' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const wood = pbrMat('wood', '#a8744c', { roughness: 0.62 });

  const backLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.7, 6), wood);
  backLeg.position.set(0, 0.82, -0.35);
  backLeg.rotation.x = -0.32;
  const frontL = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 1.75, 6), wood);
  frontL.position.set(-0.28, 0.84, 0.14);
  frontL.rotation.x = 0.18;
  const frontR = frontL.clone();
  frontR.position.x = 0.28;

  const canvas = new THREE.Mesh(
    new THREE.BoxGeometry(0.84, 0.66, 0.05),
    new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.7 })
  );
  canvas.position.set(0, 1.25, 0.08);
  const paintBlob = new THREE.Mesh(new THREE.SphereGeometry(0.16, 8, 8), gMat(paletteCol, 0.35));
  paintBlob.scale.set(1.6, 1.0, 0.2);
  paintBlob.position.set(0, 1.25, 0.11);
  g.add(backLeg, frontL, frontR, canvas, paintBlob);

  parent.add(g);
  colliders.push({ x, z, radius: 0.72 });
  actionZones.push({
    id: `easel-${x.toFixed(1)}-${z.toFixed(1)}`,
    x,
    z,
    radius: 2.3,
    kind: 'stargaze',
    label: '🎨 Paint Plein-Air Landscape',
    cooldownSec: 16,
    lastUsedAt: -999999,
    onTrigger: () => ({
      toast: '🎨 Sketched a lovely landscape masterpiece! (+2 ★)',
      rewardStars: 2,
      pose: true,
      sfx: 'win',
    }),
  });
}

function addChessParkTable(parent, seats, colliders, { x, z, rotY = 0 }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;
  const stone = pbrMat('marble', '#eae4dc', { roughness: 0.35 });
  const darkS = pbrMat('stone', '#3c4048', { roughness: 0.5 });

  const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.74, 10), stone);
  ped.position.y = 0.37;
  const top = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.08, 1.15, 2, 0.03), stone);
  top.position.y = 0.76;
  const board = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.02, 0.76), darkS);
  board.position.y = 0.81;
  g.add(ped, top, board);

  [-0.86, 0.86].forEach((sz, idx) => {
    const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.24, 0.44, 12), stone);
    stool.position.set(0, 0.22, sz);
    g.add(stool);
    const wp = new THREE.Vector3(0, 0.46, sz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, 0, z));
    seats.push({
      id: `chess-${x.toFixed(1)}-${z.toFixed(1)}-${idx}`,
      label: 'Park Chess Stool',
      seatPos: wp,
      facingAngle: rotY + (sz > 0 ? Math.PI : 0),
      mesh: stool,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  });

  parent.add(g);
  colliders.push({ x, z, radius: 1.05 });
}

function addSpinningWindvane(parent, animatedObjects, colliders, { x, z, accent = '#ff8ec7' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  const metal = pbrMat('metal', '#cfd5de', { roughness: 0.24, metalness: 0.82 });
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.14, 4.2, 10), metal);
  pole.position.y = 2.1;
  pole.castShadow = true;

  const rotor = new THREE.Group();
  rotor.position.set(0, 4.1, 0);
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(new RoundedBoxGeometry(0.24, 1.25, 0.04, 2, 0.02), pbrMat('concrete', i % 2 === 0 ? accent : '#ffffff'));
    blade.position.set(Math.cos((i * Math.PI) / 2) * 0.65, Math.sin((i * Math.PI) / 2) * 0.65, 0.15);
    blade.rotation.z = (i * Math.PI) / 2;
    rotor.add(blade);
  }
  g.add(pole, rotor);
  parent.add(g);
  colliders.push({ x, z, radius: 0.55 });
  animatedObjects.push((el) => {
    rotor.rotation.z = el * 1.8;
  });
}

/**
 * Adds 10+ additional rich landmarks, interactive props, & kinetic features per place
 * across ALL 45 non-obby open-world places (450+ extra world objects & interactions total!).
 */
export function addExtraWorldThings(parent, place, { seats, colliders, actionZones, animatedObjects }) {
  const lim = place.id === 'lobby' ? 27.5 : 37.5;
  const isFree = (px, pz, r = 2.0) => {
    if (Math.abs(px) > lim || Math.abs(pz) > lim) return false;
    if (Math.hypot(px, pz - 7.2) < 4.5) return false;
    for (const c of colliders) {
      if (Math.hypot(px - c.x, pz - c.z) < (c.radius || 1.0) + r) return false;
    }
    return true;
  };
  const find = (cands, r = 1.9) => cands.find(([x, z]) => isFree(x, z, r)) || null;

  // 1. Drifting Overhead Hot Air Balloon
  addHotAirBalloon(parent, animatedObjects, {
    cx: place.id === 'lobby' ? -8 : 14,
    cz: -16,
    yBase: 26,
    colorA: place.wallAccent || '#ff7eb8',
    colorB: '#fff6d6',
  });

  // 2. Chilled Soda Vending Machine
  const vm = find([[7.2, 16.5], [-7.2, 16.5], [17.5, -2.5], [-17.5, -2.5], [14, 7]], 1.6);
  if (vm) addVendingMachine(parent, colliders, actionZones, { x: vm[0], z: vm[1], rotY: 0, accent: place.wallAccent || '#ff6eb4' });

  // 3. Golden Wishing Bell Arch
  const bell = find([[-16, -21], [16, -21], [21, 14], [-21, 14], [0, -24]], 1.8);
  if (bell) addWishingBellArch(parent, animatedObjects, colliders, actionZones, { x: bell[0], z: bell[1], rotY: 0.4 });

  // 4. Plein-Air Art Easel Station
  const easel = find([[-11.5, 4.5], [11.5, 4.5], [-18, 9], [18, 9], [5.5, -18]], 1.4);
  if (easel) addArtEaselStation(parent, colliders, actionZones, { x: easel[0], z: easel[1], rotY: -0.35, paletteCol: place.wallAccent || '#ff8ec7' });

  // 5. Park Chess & Checkers Table
  const chess = find([[8.8, 18.5], [-8.8, 18.5], [19, -11], [-19, -11], [0, 19.5]], 1.7);
  if (chess) addChessParkTable(parent, seats, colliders, { x: chess[0], z: chess[1], rotY: 0.25 });

  // 6. Spinning Architectural Windvane
  const vane = find([[26, -24], [-26, 24], [25, 22], [-25, -24]], 1.4);
  if (vane) addSpinningWindvane(parent, animatedObjects, colliders, { x: vane[0], z: vane[1], accent: place.wallAccent || '#ff8ec7' });

  // 7. 4 Extra Cozy Lantern Bollards & Planter Urns along walkable borders
  let extras = 0;
  for (let i = 0; i < 24 && extras < 4; i++) {
    const a = i * 2.39996 + 2.1;
    const rad = Math.min(lim - 1.4, 15 + (i % 5) * 3.8);
    const lx = Math.cos(a) * rad;
    const lz = Math.sin(a) * rad;
    if (!isFree(lx, lz, 1.0)) continue;
    const urn = new THREE.Group();
    const gy = place.id === 'lobby' && Math.max(Math.abs(lx), Math.abs(lz)) <= 32 ? 0 : getBiomeTerrainHeight(place, lx, lz);
    urn.position.set(lx, gy, lz);
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.42, 0.56, 10), pbrMat('marble', '#ebe5df'));
    ped.position.y = 0.28;
    const shrub = new THREE.Mesh(new THREE.SphereGeometry(0.45, 10, 8), pbrMat('foliage', '#4ca65a'));
    shrub.position.y = 0.85;
    const crown = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 6), gMat(place.wallAccent || '#ff9ed2', 1.2));
    crown.position.y = 1.32;
    urn.add(ped, shrub, crown);
    parent.add(urn);
    colliders.push({ x: lx, z: lz, radius: 0.52 });
    extras++;
  }
}
