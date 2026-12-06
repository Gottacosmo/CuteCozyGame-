import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbrMat, makeRealisticWaterMaterial } from './realisticMaterials.js';

function gMat(color, intensity = 1.4) {
  return new THREE.MeshStandardMaterial({
    color,
    emissive: color,
    emissiveIntensity: intensity,
    roughness: 0.25,
  });
}

/** Clearcoat PBR Sedan / City Car with tinted glass, mirrors, headlights & alloy wheels */
export function addRealisticSedanCar(parent, colliders, actionZones, { x, z, rotY = 0, color = '#d6456b', label = 'City Coupe' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const paintMat = new THREE.MeshPhysicalMaterial({
    color,
    roughness: 0.16,
    metalness: 0.52,
    clearcoat: 1.0,
    clearcoatRoughness: 0.06,
    envMapIntensity: 1.4,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#1b2638',
    roughness: 0.06,
    metalness: 0.15,
    clearcoat: 1.0,
    transparent: true,
    opacity: 0.78,
    envMapIntensity: 1.6,
  });
  const chromeMat = pbrMat('metal', '#e4e8ee', { roughness: 0.18, metalness: 0.88, repX: 1, repY: 1 });
  const tireMat = pbrMat('asphalt', '#1d1f24', { roughness: 0.88, metalness: 0.04, repX: 1, repY: 1 });

  const chassis = new THREE.Mesh(new RoundedBoxGeometry(1.95, 0.56, 4.35, 3, 0.12), paintMat);
  chassis.position.y = 0.56;
  chassis.castShadow = true;
  chassis.receiveShadow = true;
  g.add(chassis);

  const cabin = new THREE.Mesh(new RoundedBoxGeometry(1.68, 0.54, 2.25, 3, 0.16), paintMat);
  cabin.position.set(0, 1.04, -0.15);
  cabin.castShadow = true;
  g.add(cabin);

  const windshield = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.42, 2.32, 2, 0.08), glassMat);
  windshield.position.set(0, 1.01, -0.15);
  g.add(windshield);

  const grille = new THREE.Mesh(new RoundedBoxGeometry(1.05, 0.24, 0.08, 2, 0.03), chromeMat);
  grille.position.set(0, 0.5, 2.18);
  const bumperF = new THREE.Mesh(new RoundedBoxGeometry(1.92, 0.14, 0.18, 2, 0.04), chromeMat);
  bumperF.position.set(0, 0.32, 2.15);
  const bumperB = bumperF.clone();
  bumperB.position.z = -2.15;
  g.add(grille, bumperF, bumperB);

  // Headlights & Taillights
  [-0.68, 0.68].forEach((ox) => {
    const hl = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.14, 0.06, 2, 0.02), gMat('#fff6d6', 1.8));
    hl.position.set(ox, 0.6, 2.17);
    const tl = new THREE.Mesh(new RoundedBoxGeometry(0.34, 0.14, 0.06, 2, 0.02), gMat('#ff2e4c', 1.6));
    tl.position.set(ox, 0.62, -2.17);
    const mir = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.1, 0.12, 2, 0.03), paintMat);
    mir.position.set(ox * 1.38, 0.92, 0.68);
    g.add(hl, tl, mir);
  });

  // Wheels + Alloy Rims
  const wheelGeo = new THREE.CylinderGeometry(0.34, 0.34, 0.24, 16);
  wheelGeo.rotateZ(Math.PI / 2);
  const rimGeo = new THREE.CylinderGeometry(0.2, 0.2, 0.26, 12);
  rimGeo.rotateZ(Math.PI / 2);
  [[-0.92, 1.32], [0.92, 1.32], [-0.92, -1.32], [0.92, -1.32]].forEach(([wx, wz]) => {
    const wheel = new THREE.Mesh(wheelGeo, tireMat);
    wheel.position.set(wx, 0.34, wz);
    wheel.castShadow = true;
    const rim = new THREE.Mesh(rimGeo, chromeMat);
    rim.position.set(wx, 0.34, wz);
    g.add(wheel, rim);
  });

  parent.add(g);
  colliders.push({ x, z, radius: 1.95 });

  if (actionZones) {
    actionZones.push({
      id: `car-${x.toFixed(1)}-${z.toFixed(1)}`,
      x,
      z,
      radius: 3.1,
      kind: 'stargaze',
      label: `🚗 Beep Horn (${label})`,
      cooldownSec: 6,
      lastUsedAt: -999999,
      onTrigger: () => ({
        toast: `🚗 Beep beep! Admired the ${label} (+1 ★)`,
        rewardStars: 1,
        sfx: 'pop',
      }),
    });
  }
}

/** Realistic marble-top Bistro Cafe table set with umbrella, chairs & espresso cups */
export function addRealisticCafeSet(parent, seats, colliders, actionZones, { x, z, rotY = 0, umbrellaColor = '#ff8ec7', uid = '' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const ironMat = pbrMat('metal', '#282b33', { roughness: 0.42, metalness: 0.72, repX: 1, repY: 1 });
  const marbleMat = pbrMat('marble', '#faf6f2', { roughness: 0.18, repX: 1, repY: 1 });
  const woodMat = pbrMat('wood', '#a8744c', { roughness: 0.52, repX: 1, repY: 1 });
  const fabricMat = pbrMat('concrete', umbrellaColor, { roughness: 0.85, metalness: 0.0, repX: 2, repY: 2 });

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.34, 0.08, 12), ironMat);
  base.position.y = 0.04;
  const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.72, 10), ironMat);
  stem.position.y = 0.4;
  const top = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.06, 20), marbleMat);
  top.position.y = 0.77;
  top.castShadow = true;
  top.receiveShadow = true;

  // Umbrella pole + 8-rib canopy
  const uPole = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.032, 2.35, 8), ironMat);
  uPole.position.y = 1.9;
  const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.55, 0.56, 8), fabricMat);
  canopy.position.y = 2.95;
  canopy.castShadow = true;
  const finial = new THREE.Mesh(new THREE.SphereGeometry(0.06, 8, 8), ironMat);
  finial.position.y = 3.25;
  g.add(base, stem, top, uPole, canopy, finial);

  // Ceramic Espresso Cups & Croissant Plate
  const cupMat = new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.15 });
  const coffeeMat = new THREE.MeshStandardMaterial({ color: '#4a2a14', roughness: 0.12 });
  [-0.24, 0.24].forEach((ox, idx) => {
    const saucer = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.07, 0.02, 12), cupMat);
    saucer.position.set(ox, 0.81, idx === 0 ? 0.14 : -0.14);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.042, 0.08, 10), cupMat);
    cup.position.set(ox, 0.85, idx === 0 ? 0.14 : -0.14);
    const crema = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.01, 10), coffeeMat);
    crema.position.set(ox, 0.89, idx === 0 ? 0.14 : -0.14);
    g.add(saucer, cup, crema);
  });

  // Two Bistro Chairs with walkable seats
  [[-0.95, 0, Math.PI / 2], [0.95, 0, -Math.PI / 2]].forEach(([cx, cz, ry], idx) => {
    const cg = new THREE.Group();
    cg.position.set(cx, 0, cz);
    cg.rotation.y = ry;
    const seat = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.06, 0.46, 2, 0.02), woodMat);
    seat.position.y = 0.46;
    seat.castShadow = true;
    const back = new THREE.Mesh(new RoundedBoxGeometry(0.44, 0.42, 0.05, 2, 0.02), woodMat);
    back.position.set(0, 0.72, -0.2);
    cg.add(seat, back);
    [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]].forEach(([lx, lz]) => {
      const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.02, 0.46, 6), ironMat);
      leg.position.set(lx, 0.23, lz);
      cg.add(leg);
    });
    g.add(cg);

    const worldPos = new THREE.Vector3(cx, 0.49, cz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, 0, z));
    seats.push({
      id: `cafe-${x.toFixed(1)}-${z.toFixed(1)}-${idx}${uid}`,
      label: 'Cafe Bistro Chair',
      seatPos: worldPos,
      facingAngle: rotY + ry,
      mesh: seat,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  });

  parent.add(g);
  colliders.push({ x, z, radius: 1.05 });

  if (actionZones) {
    actionZones.push({
      id: `cafe-sip-${x.toFixed(1)}-${z.toFixed(1)}${uid}`,
      x,
      z,
      radius: 2.3,
      kind: 'drink',
      label: '☕ Enjoy Outdoor Espresso',
      cooldownSec: 12,
      lastUsedAt: -999999,
      onTrigger: () => ({
        toast: '☕ Sipped fresh outdoor espresso & pastry! (+1 ★)',
        rewardStars: 1,
        holdItem: 'boba',
        sfx: 'pop',
      }),
    });
  }
}

/** Realistic 2-tier Stone Courtyard Fountain with shimmering animated water jets */
export function addRealisticWaterFountain(parent, animatedObjects, colliders, actionZones, { x, z, stoneColor = '#ece6df', waterColor = '#5cd4ee' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);

  const stoneMat = pbrMat('marble', stoneColor, { roughness: 0.34, repX: 3, repY: 3 });
  const { material: waterMat, bumpMap: waterBump } = makeRealisticWaterMaterial(waterColor);

  const coping = new THREE.Mesh(new THREE.CylinderGeometry(3.15, 3.35, 0.48, 12), stoneMat);
  coping.position.y = 0.24;
  coping.castShadow = true;
  coping.receiveShadow = true;

  const poolFloor = new THREE.Mesh(new THREE.CylinderGeometry(2.75, 2.75, 0.14, 12), pbrMat('cobble', '#75a3b0', { roughness: 0.4 }));
  poolFloor.position.y = 0.14;

  const waterPool = new THREE.Mesh(new THREE.CylinderGeometry(2.78, 2.78, 0.18, 16), waterMat);
  waterPool.position.y = 0.35;

  const col1 = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.65, 1.35, 12), stoneMat);
  col1.position.y = 0.9;
  const bowl1 = new THREE.Mesh(new THREE.CylinderGeometry(1.45, 0.65, 0.34, 14), stoneMat);
  bowl1.position.y = 1.55;
  bowl1.castShadow = true;

  const col2 = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.32, 0.95, 10), stoneMat);
  col2.position.y = 2.05;
  const crown = new THREE.Mesh(new THREE.SphereGeometry(0.26, 12, 10), stoneMat);
  crown.position.y = 2.6;

  // Animated crystal water jet streams
  const jetMat = new THREE.MeshPhysicalMaterial({
    color: '#d8f7ff',
    emissive: '#9beeff',
    emissiveIntensity: 0.45,
    transparent: true,
    opacity: 0.72,
    roughness: 0.05,
  });
  const jets = [];
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2;
    const stream = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.065, 1.15, 6), jetMat);
    stream.position.set(Math.cos(a) * 0.62, 1.05, Math.sin(a) * 0.62);
    stream.rotation.z = -Math.cos(a) * 0.36;
    stream.rotation.x = Math.sin(a) * 0.36;
    g.add(stream);
    jets.push(stream);
  }
  const topPlume = new THREE.Mesh(new THREE.ConeGeometry(0.24, 0.95, 10), jetMat);
  topPlume.position.y = 3.05;
  g.add(coping, poolFloor, waterPool, col1, bowl1, col2, crown, topPlume);

  parent.add(g);
  colliders.push({ x, z, radius: 3.15 });

  animatedObjects.push((el) => {
    waterBump.offset.x = el * 0.04;
    waterBump.offset.y = el * 0.03;
    topPlume.scale.y = 0.88 + Math.sin(el * 6.5) * 0.14;
    jets.forEach((j, idx) => {
      j.scale.y = 0.9 + Math.sin(el * 5.2 + idx) * 0.12;
    });
  });

  if (actionZones) {
    actionZones.push({
      id: `fountain-wish-${x.toFixed(1)}-${z.toFixed(1)}`,
      x,
      z,
      radius: 4.1,
      kind: 'stargaze',
      label: '🪙 Toss Wish Coin into Fountain',
      cooldownSec: 15,
      lastUsedAt: -999999,
      onTrigger: () => ({
        toast: '🪙 Tossed a lucky wish coin into the fountain! (+2 ★)',
        rewardStars: 2,
        pose: true,
        sfx: 'win',
      }),
    });
  }
}

/** Realistic Architectural Timber Pergola with climbing greenery, Edison lights & slatted bench */
export function addRealisticPergola(parent, platforms, seats, colliders, { x, z, rotY = 0, woodColor = '#8c5a3c', accentColor = '#5ab868' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const woodMat = pbrMat('wood', woodColor, { roughness: 0.62, repX: 2, repY: 2 });
  const stoneMat = pbrMat('cobble', '#d8d2ca', { roughness: 0.72, repX: 3, repY: 3 });
  const leafMat = pbrMat('foliage', accentColor, { roughness: 0.75, repX: 2, repY: 2 });

  const deck = new THREE.Mesh(new RoundedBoxGeometry(5.6, 0.2, 4.4, 2, 0.04), stoneMat);
  deck.position.y = 0.1;
  deck.receiveShadow = true;
  g.add(deck);

  [[-2.4, -1.8], [2.4, -1.8], [-2.4, 1.8], [2.4, 1.8]].forEach(([px, pz]) => {
    const plinth = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.45, 0.42, 2, 0.04), stoneMat);
    plinth.position.set(px, 0.42, pz);
    const post = new THREE.Mesh(new RoundedBoxGeometry(0.24, 2.75, 0.24, 2, 0.03), woodMat);
    post.position.set(px, 1.82, pz);
    post.castShadow = true;
    g.add(plinth, post);
  });

  // Roof beams + cross rafters
  [-1.8, 1.8].forEach((bz) => {
    const beam = new THREE.Mesh(new RoundedBoxGeometry(5.8, 0.2, 0.22, 2, 0.03), woodMat);
    beam.position.set(0, 3.22, bz);
    beam.castShadow = true;
    g.add(beam);
  });
  for (let i = -3; i <= 3; i++) {
    const rafter = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.14, 4.4, 2, 0.02), woodMat);
    rafter.position.set(i * 0.78, 3.36, 0);
    rafter.castShadow = true;
    g.add(rafter);
    if (i % 2 === 0) {
      const vine = new THREE.Mesh(new THREE.SphereGeometry(0.42, 8, 6), leafMat);
      vine.scale.set(1.4, 0.55, 2.6);
      vine.position.set(i * 0.78, 3.45, (i % 4 === 0 ? 0.6 : -0.6));
      g.add(vine);
    }
  }

  // Hanging Edison warm lights
  [-1.3, 0, 1.3].forEach((lx) => {
    const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), gMat('#ffe6a6', 1.8));
    bulb.position.set(lx, 3.05, 0);
    g.add(bulb);
  });

  // Back slatted cedar bench inside pergola
  const bSeat = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.1, 0.64, 2, 0.02), woodMat);
  bSeat.position.set(0, 0.64, -1.1);
  const bBack = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.45, 0.1, 2, 0.02), woodMat);
  bBack.position.set(0, 0.96, -1.38);
  g.add(bSeat, bBack);

  const worldSeat = new THREE.Vector3(0, 0.69, -1.05).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, 0, z));
  seats.push({
    id: `pergola-${x.toFixed(1)}-${z.toFixed(1)}`,
    label: 'Pergola Cedar Bench',
    seatPos: worldSeat,
    facingAngle: rotY,
    mesh: bSeat,
    baseScale: new THREE.Vector3(1, 1, 1),
  });

  platforms.push({ x, y: 0.2, z, hw: 2.7, hd: 2.1, active: true });
  parent.add(g);
}

/** Realistic Stratified Boulder / Granite Cliff Outcrop */
export function addRealisticRockOutcrop(parent, colliders, { x, z, scale = 1.0, rockColor = '#7d828c', accentColor = '#4e8c56' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.scale.setScalar(scale);

  const stoneMat = pbrMat('stone', rockColor, { roughness: 0.86, repX: 2, repY: 2 });
  const accentMat = pbrMat('foliage', accentColor, { roughness: 0.82, repX: 2, repY: 2 });

  const b1 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.95, 1), stoneMat);
  b1.scale.set(1.35, 0.82, 1.15);
  b1.position.set(0, 0.46, 0);
  b1.rotation.set(0.2, 0.5, 0.1);
  b1.castShadow = true;
  b1.receiveShadow = true;

  const b2 = new THREE.Mesh(new THREE.DodecahedronGeometry(0.62, 1), stoneMat);
  b2.scale.set(1.1, 0.72, 0.95);
  b2.position.set(0.75, 0.3, 0.38);
  b2.castShadow = true;

  const moss = new THREE.Mesh(new THREE.DodecahedronGeometry(0.55, 1), accentMat);
  moss.scale.set(1.3, 0.28, 1.05);
  moss.position.set(-0.08, 1.02, 0.05);
  g.add(b1, b2, moss);

  parent.add(g);
  if (colliders) colliders.push({ x, z, radius: 1.1 * scale });
}

/** Realistic Glass Neighborhood Guide Kiosk + Interactive Stamp Zone */
export function addRealisticInfoKiosk(parent, colliders, actionZones, { x, z, rotY = 0, title = 'Explore', color = '#ff8ec7' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const metalMat = pbrMat('metal', '#313642', { roughness: 0.34, metalness: 0.75, repX: 1, repY: 1 });
  const boardMat = new THREE.MeshStandardMaterial({ color: '#fff9f2', emissive: '#ffeedd', emissiveIntensity: 0.38, roughness: 0.3 });
  const roofMat = pbrMat('wood', '#6e4c3a', { roughness: 0.65, repX: 1, repY: 1 });

  [-0.78, 0.78].forEach((px) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.075, 2.35, 10), metalMat);
    post.position.set(px, 1.175, 0);
    post.castShadow = true;
    g.add(post);
  });

  const frame = new THREE.Mesh(new RoundedBoxGeometry(1.52, 1.15, 0.14, 2, 0.03), metalMat);
  frame.position.y = 1.48;
  const poster = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.98, 0.16), boardMat);
  poster.position.y = 1.48;
  const headerBar = new THREE.Mesh(new THREE.BoxGeometry(1.36, 0.2, 0.17), gMat(color, 0.75));
  headerBar.position.set(0, 1.84, 0);
  const roof = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.16, 0.68, 2, 0.04), roofMat);
  roof.position.y = 2.38;
  roof.castShadow = true;
  g.add(frame, poster, headerBar, roof);

  parent.add(g);
  colliders.push({ x, z, radius: 0.9 });

  if (actionZones) {
    actionZones.push({
      id: `kiosk-${x.toFixed(1)}-${z.toFixed(1)}`,
      x,
      z,
      radius: 2.5,
      kind: 'stargaze',
      label: `🗺️ Read ${title} Guide Map`,
      cooldownSec: 18,
      lastUsedAt: -999999,
      onTrigger: () => ({
        toast: `🗺️ Discovered local landmarks at the ${title} Kiosk! (+1 ★)`,
        rewardStars: 1,
        sfx: 'pop',
      }),
    });
  }
}

/** Realistic Brushed-Steel Bike Rack + Parked Road Bicycle */
export function addRealisticBicycleRack(parent, colliders, actionZones, { x, z, rotY = 0, bikeColor = '#ff5eb8' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const steelMat = pbrMat('metal', '#d0d5dd', { roughness: 0.22, metalness: 0.85, repX: 1, repY: 1 });
  const pad = new THREE.Mesh(new RoundedBoxGeometry(2.4, 0.08, 1.1, 2, 0.03), pbrMat('concrete', '#cfd2d8', { repX: 2, repY: 1 }));
  pad.position.y = 0.04;
  g.add(pad);

  [-0.75, 0, 0.75].forEach((rx) => {
    const hoop = new THREE.Mesh(new THREE.TorusGeometry(0.32, 0.025, 8, 16, Math.PI), steelMat);
    hoop.position.set(rx, 0.08, 0);
    g.add(hoop);
  });

  // Parked bicycle against center hoop
  const tireMat = pbrMat('asphalt', '#1e2024', { roughness: 0.88, repX: 1, repY: 1 });
  const frameMat = new THREE.MeshPhysicalMaterial({ color: bikeColor, metalness: 0.6, roughness: 0.2, clearcoat: 0.9 });
  [[-0.38], [0.38]].forEach(([wx]) => {
    const tire = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.035, 8, 18), tireMat);
    tire.position.set(0.06, 0.32, wx);
    tire.rotation.y = Math.PI / 2;
    g.add(tire);
  });
  const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.78, 8), frameMat);
  bar.rotation.x = Math.PI / 2;
  bar.position.set(0.06, 0.56, 0);
  const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.42, 8), steelMat);
  handle.rotation.z = Math.PI / 2;
  handle.position.set(0.06, 0.84, 0.34);
  g.add(bar, handle);

  parent.add(g);
  colliders.push({ x, z, radius: 1.05 });

  if (actionZones) {
    actionZones.push({
      id: `bike-${x.toFixed(1)}-${z.toFixed(1)}`,
      x,
      z,
      radius: 2.3,
      kind: 'stargaze',
      label: '🚲 Ring Bicycle Bell',
      cooldownSec: 8,
      lastUsedAt: -999999,
      onTrigger: () => ({
        toast: '🚲 *Ring-ring!* Ready for a scenic ride! (+1 ★)',
        rewardStars: 1,
        sfx: 'pop',
      }),
    });
  }
}

/** Realistic Cedar Picnic Table with checkered runner & fruit bowl */
export function addRealisticPicnicTable(parent, seats, colliders, { x, z, rotY = 0, woodColor = '#b57b4a' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const woodMat = pbrMat('wood', woodColor, { roughness: 0.6, repX: 2, repY: 2 });
  const steelMat = pbrMat('metal', '#3a3f4a', { roughness: 0.45, metalness: 0.7, repX: 1, repY: 1 });

  const tableTop = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.08, 0.96, 2, 0.02), woodMat);
  tableTop.position.y = 0.76;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  const cloth = new THREE.Mesh(
    new THREE.BoxGeometry(0.65, 0.015, 0.98),
    new THREE.MeshStandardMaterial({ color: '#ff8eb8', roughness: 0.85 })
  );
  cloth.position.y = 0.805;
  const bowl = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.12, 12), new THREE.MeshStandardMaterial({ color: '#fff8ee', roughness: 0.2 }));
  bowl.position.set(0, 0.87, 0);
  g.add(tableTop, cloth, bowl);

  [-0.78, 0.78].forEach((bz, idx) => {
    const bench = new THREE.Mesh(new RoundedBoxGeometry(2.05, 0.07, 0.34, 2, 0.02), woodMat);
    bench.position.set(0, 0.44, bz);
    bench.castShadow = true;
    g.add(bench);
    const worldPos = new THREE.Vector3(0, 0.48, bz).applyAxisAngle(new THREE.Vector3(0, 1, 0), rotY).add(new THREE.Vector3(x, 0, z));
    seats.push({
      id: `picnic-${x.toFixed(1)}-${z.toFixed(1)}-${idx}`,
      label: 'Picnic Bench',
      seatPos: worldPos,
      facingAngle: rotY + (bz > 0 ? Math.PI : 0),
      mesh: bench,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  });

  [-0.75, 0.75].forEach((lx) => {
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.08, 0.74, 1.45, 2, 0.02), steelMat);
    leg.position.set(lx, 0.37, 0);
    g.add(leg);
  });

  parent.add(g);
  colliders.push({ x, z, radius: 1.25 });
}

/** Realistic Wooden Rowboat gently bobbing on lakes/beaches/rivers */
export function addRealisticRowboat(parent, animatedObjects, { x, z, y = 0.14, rotY = 0, hullColor = '#9b6238' }) {
  const g = new THREE.Group();
  g.position.set(x, y, z);
  g.rotation.y = rotY;

  const woodMat = pbrMat('wood', hullColor, { roughness: 0.56, repX: 2, repY: 1 });
  const trimMat = pbrMat('wood', '#e8d8c3', { roughness: 0.48, repX: 1, repY: 1 });

  const hull = new THREE.Mesh(new RoundedBoxGeometry(1.45, 0.42, 3.3, 3, 0.18), woodMat);
  hull.castShadow = true;
  const seat1 = new THREE.Mesh(new RoundedBoxGeometry(1.18, 0.06, 0.34, 2, 0.02), trimMat);
  seat1.position.set(0, 0.2, 0.45);
  const seat2 = seat1.clone();
  seat2.position.z = -0.55;
  const oar1 = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.025, 1.9, 6), trimMat);
  oar1.rotation.x = Math.PI / 2;
  oar1.rotation.z = 0.14;
  oar1.position.set(0.75, 0.24, -0.1);
  const oar2 = oar1.clone();
  oar2.position.x = -0.75;
  oar2.rotation.z = -0.14;
  g.add(hull, seat1, seat2, oar1, oar2);
  parent.add(g);

  animatedObjects.push((el) => {
    g.position.y = y + Math.sin(el * 1.9 + x) * 0.04;
    g.rotation.z = Math.sin(el * 1.4 + z) * 0.035;
    g.rotation.x = Math.cos(el * 1.2 + x) * 0.025;
  });
}

/** Roadside Detail Cluster: Fire Hydrant / Brass Postbox / Slatted Waste Bin / Cast-Iron Bollards */
export function addRealisticStreetCluster(parent, colliders, { x, z, rotY = 0, variant = 0, accent = '#ff6ec7' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const metalMat = pbrMat('metal', '#333842', { roughness: 0.34, metalness: 0.78, repX: 1, repY: 1 });
  const woodMat = pbrMat('wood', '#a87246', { roughness: 0.58, repX: 1, repY: 1 });

  if (variant % 3 === 0) {
    // Classic Cast-Iron Hydrant + Corner Bollards
    const hydMat = new THREE.MeshPhysicalMaterial({ color: '#d93848', roughness: 0.28, metalness: 0.35, clearcoat: 0.7 });
    const cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.2, 0.65, 12), hydMat);
    cyl.position.y = 0.325;
    const cap = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 8), hydMat);
    cap.position.y = 0.66;
    const nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 8), hydMat);
    nozzle.rotation.z = Math.PI / 2;
    nozzle.position.y = 0.46;
    g.add(cyl, cap, nozzle);
  } else if (variant % 3 === 1) {
    // Timber & Steel Recycling Bin + Flower Bollard
    const bin = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.26, 0.84, 12), woodMat);
    bin.position.y = 0.42;
    const rim = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.03, 8, 16), metalMat);
    rim.rotation.x = Math.PI / 2;
    rim.position.y = 0.84;
    const dome = new THREE.Mesh(new THREE.ConeGeometry(0.32, 0.2, 12), metalMat);
    dome.position.y = 0.96;
    g.add(bin, rim, dome);
  } else {
    // Express Mailbox / Parcel Post + Cobblestone Base
    const boxMat = new THREE.MeshPhysicalMaterial({ color: accent, roughness: 0.32, metalness: 0.45, clearcoat: 0.6 });
    const leg = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.7, 0.14, 2, 0.02), metalMat);
    leg.position.y = 0.35;
    const body = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.56, 0.38, 2, 0.08), boxMat);
    body.position.y = 0.92;
    body.castShadow = true;
    g.add(leg, body);
  }

  parent.add(g);
  if (colliders) colliders.push({ x, z, radius: 0.48 });
}

/** Realistic Ambient Sky Birds / Floating Butterflies / Drones / Koi / Embers */
export function addRealisticAmbientLife(parent, animatedObjects, { biomeId, hasWater, maxR = 32 }) {
  const isSciFi = ['cyberpunk_city', 'space_outpost', 'vaporwave_pier'].includes(biomeId);
  const isWinter = ['nordic_pine', 'winter_rink'].includes(biomeId);
  const wingCol = isSciFi ? '#00e5ff' : isWinter ? '#dff6ff' : '#fff4d6';

  const movers = [];
  for (let i = 0; i < 10; i++) {
    const a = (i / 10) * Math.PI * 2;
    const r = 8 + (i % 4) * (maxR * 0.18);
    const yBase = i < 4 ? 11 + (i % 3) * 2.5 : 1.4 + (i % 3) * 0.7;
    const unit = new THREE.Group();

    if (i < 4) {
      // Circling Birds / Neon Drones
      const mat = new THREE.MeshStandardMaterial({
        color: isSciFi ? '#00e5ff' : '#ffffff',
        emissive: isSciFi ? '#00e5ff' : '#fff3de',
        emissiveIntensity: isSciFi ? 1.4 : 0.2,
        roughness: 0.4,
      });
      const wL = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.12), mat);
      wL.position.x = -0.18;
      const wR = wL.clone();
      wR.position.x = 0.18;
      unit.add(wL, wR);
      movers.push({ unit, wL, wR, angle: a, rad: r, yBase, speed: 0.35 + (i % 3) * 0.08, high: true });
    } else {
      // Fluttering Butterflies / Glow Motes
      const moteMat = new THREE.MeshStandardMaterial({
        color: wingCol,
        emissive: i % 2 === 0 ? '#ffd875' : '#ff9ed2',
        emissiveIntensity: 1.2,
        roughness: 0.3,
      });
      const speck = new THREE.Mesh(new THREE.OctahedronGeometry(0.08, 0), moteMat);
      unit.add(speck);
      movers.push({ unit, angle: a, rad: r * 0.75, yBase, speed: 0.55 + (i % 4) * 0.12, high: false });
    }
    parent.add(unit);
  }

  animatedObjects.push((el) => {
    for (const m of movers) {
      const theta = m.angle + el * m.speed * (m.high ? 1 : 0.6);
      const x = Math.cos(theta) * m.rad;
      const z = Math.sin(theta) * m.rad;
      m.unit.position.set(x, m.yBase + Math.sin(el * 2.4 + m.angle) * (m.high ? 0.55 : 0.35), z);
      m.unit.rotation.y = -theta;
      if (m.wL && m.wR) {
        const flap = Math.sin(el * 9 + m.angle) * 0.42;
        m.wL.rotation.z = flap;
        m.wR.rotation.z = -flap;
      }
    }
  });
}

/**
 * Installs a rich suite of realistic multi-part objects, architecture & interactive features
 * across ALL 23 places (+300 realistic objects/features total!) without colliding with existing scenery.
 */
export function addRealisticObjectsSuite(
  parent,
  place,
  { seats, colliders, platforms, actionZones, animatedObjects, hasWater }
) {
  const boundLimit = place.id === 'lobby' ? 27.5 : 36.5;

  const isFree = (px, pz, minClear = 2.6) => {
    if (Math.abs(px) > boundLimit || Math.abs(pz) > boundLimit) return false;
    if (Math.hypot(px, pz - 7.2) < 4.6) return false;
    if (Math.abs(px) < 4.4 && Math.abs(pz) < 4.4) return false;
    for (const c of colliders) {
      if (Math.hypot(px - c.x, pz - c.z) < (c.radius || 1.1) + minClear) return false;
    }
    return true;
  };

  const findSlot = (candidates, clear = 2.6) => {
    for (const cand of candidates) {
      if (isFree(cand[0], cand[1], clear)) return cand;
    }
    return null;
  };

  // 1. Marble Wish Fountain (except lobby/cyberpunk which have bespoke centerpieces; placed in clearest plaza)
  if (place.id !== 'lobby') {
    const fSlot = findSlot([[9.5, -6], [-9.5, -6], [10, 9.5], [-10, 9.5], [0, -14], [14, -14]], 3.6);
    if (fSlot) {
      addRealisticWaterFountain(parent, animatedObjects, colliders, actionZones, {
        x: fSlot[0],
        z: fSlot[1],
        stoneColor: place.id === 'cairo_oasis' ? '#e5c896' : '#eee9e3',
        waterColor: place.waterColor || '#5cd4ee',
      });
    }
  }

  // 2. Architectural Timber Pergola with climbing vines, Edison lights & seat
  const pSlot = findSlot([[-20, 4, 0.2], [20, 4, -0.2], [18, -19, -0.6], [-18, -19, 0.6], [0, 22, 0]], 3.2);
  if (pSlot) {
    addRealisticPergola(parent, platforms, seats, colliders, {
      x: pSlot[0],
      z: pSlot[1],
      rotY: pSlot[2] || 0,
      woodColor: place.id === 'cyberpunk_city' ? '#2c334d' : '#8c5a3c',
      accentColor: place.id === 'sakura_pond' || place.id === 'cherry_park' ? '#ffb3d8' : '#58b366',
    });
  }

  // 3. Two Realistic Outdoor Cafe Dining Sets with striped umbrellas
  const cafeColors = ['#ff8ec7', '#6ec4e8', '#f2b84b', '#b898ff'];
  let cafesPlaced = 0;
  for (const [cx, cz, ry] of [
    [-7.5, -1.5, 0.3], [7.5, -1.5, -0.3], [-12.5, 19, 0.1], [12.5, 19, -0.1], [-22, -11, 1.2], [22, -11, -1.2],
  ]) {
    if (cafesPlaced >= 2) break;
    if (isFree(cx, cz, 2.0)) {
      addRealisticCafeSet(parent, seats, colliders, actionZones, {
        x: cx,
        z: cz,
        rotY: ry,
        umbrellaColor: cafeColors[cafesPlaced % cafeColors.length],
        uid: `-${cafesPlaced}`,
      });
      cafesPlaced++;
    }
  }

  // 4. Clearcoat Coupe Car (urban/road places) OR Wooden Rowboat (water places) + Cedar Picnic Table
  const isUrban = ['city_market', 'apartments', 'cyberpunk_city', 'paris_cafe', 'skate_park', 'lobby', 'minimalist_plaza'].includes(place.id);
  if (isUrban) {
    const carSlot = findSlot([[9.5, 22, -1.57], [-9.5, 22, 1.57], [22, 11, 0], [-22, -15, 0.2], [11, -21, 1.57]], 2.7);
    if (carSlot) {
      addRealisticSedanCar(parent, colliders, actionZones, {
        x: carSlot[0],
        z: carSlot[1],
        rotY: carSlot[2],
        color: place.wallAccent || '#ff5eb8',
        label: place.id === 'cyberpunk_city' ? 'Neon GT Coupe' : 'Pastel Roadster',
      });
    }
  } else if (hasWater) {
    const boatSlot = findSlot([[-14, -10, 0.5], [-19, -15, -0.7], [-12, -16, 1.1]], 0.5);
    if (boatSlot) {
      addRealisticRowboat(parent, animatedObjects, {
        x: boatSlot[0],
        z: boatSlot[1],
        y: 0.15,
        rotY: boatSlot[2],
      });
    }
  }

  // 5. Realistic Picnic Table + Glass Neighborhood Guide Kiosk + Steel Bicycle Rack
  const picSlot = findSlot([[13, 21, 0.4], [-13, 21, -0.4], [24, 14, -0.8], [-24, 14, 0.8], [0, 26, 0]], 2.1);
  if (picSlot) {
    addRealisticPicnicTable(parent, seats, colliders, { x: picSlot[0], z: picSlot[1], rotY: picSlot[2] });
  }

  const kioskSlot = findSlot([[-4.6, 10.5, 0.25], [4.6, 10.5, -0.25], [-8.5, 4.5, 0.8], [8.5, 4.5, -0.8]], 1.5);
  if (kioskSlot) {
    addRealisticInfoKiosk(parent, colliders, actionZones, {
      x: kioskSlot[0],
      z: kioskSlot[1],
      rotY: kioskSlot[2],
      title: place.name.split(' ')[0],
      color: place.wallAccent || '#ff8ec7',
    });
  }

  const bikeSlot = findSlot([[5.6, 13.5, -0.4], [-5.6, 13.5, 0.4], [15, -5, -1.2], [-15, -5, 1.2]], 1.7);
  if (bikeSlot) {
    addRealisticBicycleRack(parent, colliders, actionZones, {
      x: bikeSlot[0],
      z: bikeSlot[1],
      rotY: bikeSlot[2],
      bikeColor: place.wallAccent || '#ff5eb8',
    });
  }

  // 6. Four Multi-Boulder Granite Cliffs / Mineral Outcrops
  let rocksAdded = 0;
  for (let i = 0; i < 24 && rocksAdded < 4; i++) {
    const a = i * 2.39996 + 0.9;
    const rad = Math.min(boundLimit - 1.5, 19 + (i % 5) * 3.4);
    const rx = Math.cos(a) * rad;
    const rz = Math.sin(a) * rad;
    if (!isFree(rx, rz, 1.8)) continue;
    addRealisticRockOutcrop(parent, colliders, {
      x: rx,
      z: rz,
      scale: 0.85 + (i % 3) * 0.22,
      rockColor: place.id === 'cairo_oasis' ? '#c9a679' : '#7b808a',
      accentColor: ['nordic_pine', 'winter_rink'].includes(place.id) ? '#eef6fc' : '#4e9158',
    });
    rocksAdded++;
  }

  // 7. Four Detailed Street Clusters (Hydrants, Bins, Postboxes)
  let clustersAdded = 0;
  for (let i = 0; i < 28 && clustersAdded < 4; i++) {
    const a = i * 2.39996 + 1.4;
    const rad = Math.min(boundLimit - 2.0, 11.5 + (i % 6) * 2.9);
    const sx = Math.cos(a) * rad;
    const sz = Math.sin(a) * rad;
    if (!isFree(sx, sz, 1.2)) continue;
    addRealisticStreetCluster(parent, colliders, {
      x: sx,
      z: sz,
      rotY: a,
      variant: clustersAdded,
      accent: place.wallAccent || '#ff5eb8',
    });
    clustersAdded++;
  }

  // 8. Living Sky Birds & Glowing Fluttering Ambient Life
  addRealisticAmbientLife(parent, animatedObjects, {
    biomeId: place.id,
    hasWater,
    maxR: boundLimit,
  });

  // 9. 1,000 Batched Instanced Realistic Environmental Objects per Place (in <= 8 GPU draw calls!)
  add1000InstancedBiomeObjects(parent, place, { colliders });
}

export const PLACE_INSTANCED_OBJECT_COUNT = 1000;

export function add1000InstancedBiomeObjects(parent, place, { colliders = [] } = {}) {
  const isSciFi = ['cyberpunk_city', 'space_outpost', 'vaporwave_pier'].includes(place.id);
  const isDesert = ['cairo_oasis', 'tropical_beach'].includes(place.id);
  const isWinter = ['nordic_pine', 'winter_rink'].includes(place.id);
  const isUrban = ['city_market', 'apartments', 'neighborhood', 'lobby', 'minimalist_plaza', 'paris_cafe'].includes(place.id);

  let s = 1337;
  for (let i = 0; i < place.id.length; i++) s = (s * 33 + place.id.charCodeAt(i)) >>> 0;
  const rand = () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };

  const minR = place.id === 'lobby' ? 33.5 : 8.5;
  const maxR = place.id === 'neighborhood' ? 68 : 48;
  const pickSpot = (padR = 0.8) => {
    for (let attempt = 0; attempt < 6; attempt++) {
      const a = rand() * Math.PI * 2;
      const r = minR + Math.sqrt(rand()) * (maxR - minR);
      const x = Math.cos(a) * r;
      const z = Math.sin(a) * r;
      if (Math.hypot(x, z - 7.2) < 4.5) continue;
      let ok = true;
      for (let i = 0; i < Math.min(colliders.length, 48); i++) {
        const c = colliders[i];
        if (Math.hypot(x - c.x, z - c.z) < (c.radius || 1) + padR) { ok = false; break; }
      }
      if (ok) return [x, z];
    }
    const a = rand() * Math.PI * 2;
    const r = minR + rand() * (maxR - minR);
    return [Math.cos(a) * r, Math.sin(a) * r];
  };

  const dummy = new THREE.Object3D();
  const tmpCol = new THREE.Color();

  const buildBatch = (count, geo, material, placeFn) => {
    if (!count) return;
    const im = new THREE.InstancedMesh(geo, material, count);
    im.receiveShadow = true;
    for (let i = 0; i < count; i++) {
      placeFn(dummy, tmpCol, i);
      dummy.updateMatrix();
      im.setMatrixAt(i, dummy.matrix);
      im.setColorAt(i, tmpCol);
    }
    im.instanceMatrix.needsUpdate = true;
    if (im.instanceColor) im.instanceColor.needsUpdate = true;
    im.computeBoundingSphere();
    parent.add(im);
  };

  // 1) 260 Wind-Swept Grass / Dune Reeds / Urban Edge Tufts
  const grassPal = isSciFi ? ['#00e5ff', '#b898ff'] : isDesert ? ['#b8a062', '#8db872'] : isWinter ? ['#cce6f5', '#7ea38e'] : ['#52b35e', '#72cc72', '#469e52'];
  buildBatch(
    260,
    new THREE.ConeGeometry(0.11, 0.5, 4),
    pbrMat('foliage', '#ffffff', { roughness: 0.85, repX: 1, repY: 1 }),
    (d, c, i) => {
      const [x, z] = pickSpot(0.2);
      const sc = 0.7 + rand() * 0.9;
      d.position.set(x, 0.24 * sc, z);
      d.rotation.set((rand() - 0.5) * 0.22, rand() * Math.PI, (rand() - 0.5) * 0.22);
      d.scale.set(sc, sc, sc);
      c.set(grassPal[i % grassPal.length]);
    }
  );

  // 2) 180 Wildflowers / Glow Caps / Blossom Clusters
  const flPal = isSciFi ? ['#00e5ff', '#ff4dc4', '#a855f7'] : ['#ff8ec7', '#ffe066', '#ffffff', '#cba8ff'];
  buildBatch(
    180,
    new THREE.SphereGeometry(0.14, 7, 6),
    new THREE.MeshStandardMaterial({ color: '#ffffff', roughness: 0.45, emissive: isSciFi ? '#442255' : '#000000' }),
    (d, c, i) => {
      const [x, z] = pickSpot(0.2);
      const sc = 0.65 + rand() * 0.85;
      d.position.set(x, 0.28 * sc, z);
      d.rotation.set(0, rand() * Math.PI, 0);
      d.scale.set(sc * 1.25, sc * 0.7, sc * 1.25);
      c.set(flPal[i % flPal.length]);
    }
  );

  // 3) 180 Shrubs & Boxwoods
  const shrubCol = isSciFi ? '#2b3659' : isDesert ? '#6a9e68' : isWinter ? '#dfeefa' : '#4a9e56';
  buildBatch(
    180,
    new THREE.DodecahedronGeometry(0.48, 1),
    pbrMat('foliage', '#ffffff', { roughness: 0.78, repX: 1, repY: 1 }),
    (d, c) => {
      const [x, z] = pickSpot(0.5);
      const sc = 0.65 + rand() * 0.8;
      d.position.set(x, 0.34 * sc, z);
      d.rotation.set(0, rand() * Math.PI, 0);
      d.scale.set(sc * 1.25, sc * 0.8, sc * 1.15);
      c.set(shrubCol);
    }
  );

  // 4) 140 Stratified Granite Rocks & Boulders
  const rockCol = isDesert ? '#c9a475' : isSciFi ? '#343c59' : '#7f848e';
  buildBatch(
    140,
    new THREE.DodecahedronGeometry(0.42, 0),
    pbrMat('stone', '#ffffff', { roughness: 0.86, repX: 1, repY: 1 }),
    (d, c) => {
      const [x, z] = pickSpot(0.45);
      const sc = 0.55 + rand() * 1.15;
      d.position.set(x, 0.22 * sc, z);
      d.rotation.set(rand(), rand(), rand());
      d.scale.set(sc * 1.3, sc * 0.72, sc * 1.1);
      c.set(rockCol);
    }
  );

  // 5) 120 Stepping Stones & Cobble Pavers
  buildBatch(
    120,
    new THREE.CylinderGeometry(0.42, 0.46, 0.08, 8),
    pbrMat('cobble', '#ffffff', { roughness: 0.7, repX: 1, repY: 1 }),
    (d, c) => {
      const [x, z] = pickSpot(0.15);
      const sc = 0.7 + rand() * 0.7;
      d.position.set(x, 0.035, z);
      d.rotation.set(0, rand() * Math.PI, 0);
      d.scale.set(sc, 1, sc * 0.85);
      c.set(place.pathColor || '#d8d2cb');
    }
  );

  // 6) 70 Architectural Timber Stakes / Garden Bollards
  buildBatch(
    70,
    new THREE.CylinderGeometry(0.08, 0.1, 0.85, 8),
    pbrMat(isUrban ? 'metal' : 'wood', '#ffffff', { roughness: 0.48, repX: 1, repY: 1 }),
    (d, c) => {
      const [x, z] = pickSpot(0.35);
      d.position.set(x, 0.42, z);
      d.rotation.set(0, rand() * Math.PI, 0);
      d.scale.set(1, 0.85 + rand() * 0.4, 1);
      c.set(isUrban ? '#444b57' : '#8c5e3c');
    }
  );

  // 7) 50 Perimeter Canopy Trees (50 trunks + 50 lush foliage crowns)
  const trunkMat = pbrMat('bark', '#6b4938', { roughness: 0.88, repX: 1, repY: 2 });
  const leafMat = pbrMat('foliage', '#ffffff', { roughness: 0.72, repX: 2, repY: 2 });
  const treeCoords = [];
  for (let i = 0; i < 50; i++) {
    const a = (i / 50) * Math.PI * 2 + (rand() - 0.5) * 0.08;
    const r = (place.id === 'neighborhood' ? 56 : 39) + rand() * 11;
    const tx = Math.cos(a) * r;
    const tz = Math.sin(a) * r;
    const sc = 0.85 + rand() * 0.55;
    treeCoords.push({ x: tx, z: tz, sc });
    if (r < 42) colliders.push({ x: tx, z: tz, radius: 0.65 * sc });
  }
  buildBatch(50, new THREE.CylinderGeometry(0.2, 0.34, 2.8, 8), trunkMat, (d, c, i) => {
    const t = treeCoords[i];
    d.position.set(t.x, 1.4 * t.sc, t.z);
    d.rotation.set(0, rand() * Math.PI, 0);
    d.scale.set(t.sc, t.sc, t.sc);
    c.set('#ffffff');
  });
  buildBatch(50, new THREE.DodecahedronGeometry(1.75, 1), leafMat, (d, c, i) => {
    const t = treeCoords[i];
    d.position.set(t.x, 3.55 * t.sc, t.z);
    d.rotation.set(rand() * 0.4, rand() * Math.PI, rand() * 0.4);
    d.scale.set(t.sc * 1.12, t.sc * 0.9, t.sc * 1.12);
    c.set(
      place.id === 'sakura_pond' || place.id === 'cherry_park'
        ? '#ffa8d2'
        : isWinter
        ? '#dbeeff'
        : isDesert
        ? '#58aa62'
        : isSciFi
        ? '#ff5eb8'
        : '#4ea85a'
    );
  });
}
