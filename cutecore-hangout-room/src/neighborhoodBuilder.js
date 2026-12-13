import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbrMat } from './realisticMaterials.js';
import { addRealisticCafeSet, addRealisticSedanCar } from './placeProps.js';

export const NEIGHBORHOOD_HOUSE_COUNT = 30;

export const HOUSE_STYLES = [
  { name: 'Pastel Cottage', wall: '#f8dce6', roof: '#c46c8e', trim: '#ffffff', door: '#ff6eb4', gable: true },
  { name: 'Brick Colonial', wall: '#c46d5e', roof: '#3d404a', trim: '#f5efe8', door: '#2d4c73', gable: true },
  { name: 'Modern Glass Villa', wall: '#eef0f4', roof: '#2d313c', trim: '#b8c0cc', door: '#ff8ec7', gable: false },
  { name: 'Sage Craftsman', wall: '#b8d4be', roof: '#6b4e3d', trim: '#fff7ee', door: '#a85a3a', gable: true },
  { name: 'Sunny Bungalow', wall: '#f7e5bd', roof: '#8c4c38', trim: '#ffffff', door: '#45a8b8', gable: true },
  { name: 'Lavender Manor', wall: '#e2d6f8', roof: '#4e3f6e', trim: '#ffffff', door: '#b882ff', gable: false },
];

function glowM(color, intensity = 1.4) {
  return new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: intensity, roughness: 0.25 });
}

// Shared interior geometries to keep 30 walk-in houses silky smooth at 60 FPS
const SHARED_FLOOR_GEO = new THREE.BoxGeometry(7.7, 0.24, 6.0);
const SHARED_BACK_WALL_GEO = new THREE.BoxGeometry(7.7, 4.3, 0.26);
const SHARED_SIDE_WALL_GEO = new THREE.BoxGeometry(0.26, 4.3, 5.9);
const SHARED_SOFA_GEO = new RoundedBoxGeometry(2.1, 0.56, 0.88, 2, 0.08);
const SHARED_BED_GEO = new RoundedBoxGeometry(1.75, 0.45, 2.25, 2, 0.08);
const SHARED_TABLE_GEO = new RoundedBoxGeometry(1.15, 0.38, 0.72, 2, 0.04);

function addLocalBoxCollider(boxColliders, { originX, originZ, rotY, lx, lz, w, d, bottomY = 0, topY = 4.4 }) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const wx = originX + lx * cos + lz * sin;
  const wz = originZ - lx * sin + lz * cos;
  boxColliders.push({
    x: wx,
    z: wz,
    hw: w / 2,
    hd: d / 2,
    rotY,
    bottomY,
    topY,
  });
}

function addLocalPlatform(platforms, { originX, originZ, rotY, lx, lz, w, d, y }) {
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const wx = originX + lx * cos + lz * sin;
  const wz = originZ - lx * sin + lz * cos;
  platforms.push({
    x: wx,
    z: wz,
    y,
    hw: w / 2,
    hd: d / 2,
    rotY,
    active: true,
  });
}

function addShopBuilding(parent, colliders, { x, z, rotY = 0, w = 10, h = 6.2, d = 7.5, wallCol, accentCol, trimCol = '#ffffff', label = 'Shop' }) {
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const wallM = pbrMat('brick', wallCol, { roughness: 0.68, repX: 3, repY: 2 });
  const trimM = pbrMat('stone', trimCol, { roughness: 0.42, repX: 2, repY: 1 });
  const glassM = new THREE.MeshPhysicalMaterial({
    color: '#dff6ff',
    emissive: '#fff4de',
    emissiveIntensity: 0.28,
    roughness: 0.06,
    metalness: 0.12,
    transparent: true,
    opacity: 0.56,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
  });

  const base = new THREE.Mesh(new RoundedBoxGeometry(w + 0.4, 0.4, d + 0.4, 2, 0.04), trimM);
  base.position.y = 0.2;
  const body = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 2, 0.08), wallM);
  body.position.y = h / 2;
  body.castShadow = true;
  body.receiveShadow = true;
  const roof = new THREE.Mesh(new RoundedBoxGeometry(w + 0.5, 0.45, d + 0.5, 2, 0.05), pbrMat('metal', accentCol, { roughness: 0.35, metalness: 0.45 }));
  roof.position.y = h + 0.22;
  const marquee = new THREE.Mesh(new RoundedBoxGeometry(w * 0.72, 0.72, 0.24, 2, 0.04), glowM(accentCol, 1.3));
  marquee.position.set(0, 4.3, d / 2 + 0.12);
  const awning = new THREE.Mesh(new RoundedBoxGeometry(w * 0.86, 0.24, 1.6, 2, 0.05), pbrMat('concrete', accentCol, { roughness: 0.75 }));
  awning.position.set(0, 3.35, d / 2 + 0.8);
  awning.rotation.x = 0.2;
  const winL = new THREE.Mesh(new THREE.BoxGeometry(2.6, 2.2, 0.12), glassM);
  winL.position.set(-w * 0.27, 1.85, d / 2 + 0.05);
  const winR = winL.clone();
  winR.position.x = w * 0.27;
  const door = new THREE.Mesh(new THREE.BoxGeometry(1.9, 2.7, 0.14), glassM);
  door.position.set(0, 1.35, d / 2 + 0.06);

  g.add(base, body, roof, marquee, awning, winL, winR, door);
  parent.add(g);
  colliders.push({ x, z, radius: Math.max(w, d) * 0.56 });
  return { group: g, label };
}

export function buildPrebuiltHouse(
  parent,
  colliders,
  boxColliders,
  platforms,
  seats,
  actionZones,
  animatedObjects,
  { lotNum, x, z, rotY, styleIdx, onClaimHouse }
) {
  const st = HOUSE_STYLES[styleIdx % HOUSE_STYLES.length];
  const g = new THREE.Group();
  g.position.set(x, 0, z);
  g.rotation.y = rotY;

  const wallMat = pbrMat(st.gable ? 'brick' : 'concrete', st.wall, { roughness: 0.68, repX: 2, repY: 2, clone: true });
  const roofMat = pbrMat(st.gable ? 'wood' : 'metal', st.roof, { roughness: 0.58, repX: 2, repY: 2, clone: true });
  const trimMat = pbrMat('concrete', st.trim, { roughness: 0.42, repX: 1, repY: 1 });
  const doorMat = pbrMat('wood', st.door, { roughness: 0.42, repX: 1, repY: 1 });
  const floorMat = pbrMat('wood', '#d9b589', { roughness: 0.48, repX: 2, repY: 2 });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: '#d8f2ff',
    emissive: '#fff1cc',
    emissiveIntensity: 0.18,
    roughness: 0.05,
    transparent: true,
    opacity: 0.34,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
  });

  // Lawn, Driveway, Front Walkway
  const lawn = new THREE.Mesh(new THREE.BoxGeometry(10.6, 0.08, 11.4), pbrMat('grass', '#68b86a', { roughness: 0.88, repX: 3, repY: 3 }));
  lawn.position.set(0, 0.04, 0.4);
  lawn.receiveShadow = true;
  const drive = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.1, 6.2), pbrMat('concrete', '#cfc9c2', { roughness: 0.78, repX: 2, repY: 3 }));
  drive.position.set(3.2, 0.05, 3.0);
  drive.receiveShadow = true;
  const walkway = new THREE.Mesh(new THREE.BoxGeometry(1.5, 0.1, 4.2), pbrMat('cobble', '#e5ded5', { repX: 1, repY: 2 }));
  walkway.position.set(-1.1, 0.05, 3.7);
  g.add(lawn, drive, walkway);

  // Walkable Interior Floor Slab (top at y = 0.24) + Porch Pad
  const floor = new THREE.Mesh(SHARED_FLOOR_GEO, floorMat);
  floor.position.set(-0.6, 0.12, -1.2);
  floor.receiveShadow = true;
  const porch = new THREE.Mesh(new RoundedBoxGeometry(3.6, 0.24, 1.8, 2, 0.04), trimMat);
  porch.position.set(-1.1, 0.12, 2.25);
  porch.receiveShadow = true;
  g.add(floor, porch);

  addLocalPlatform(platforms, { originX: x, originZ: z, rotY, lx: -0.6, lz: -1.2, w: 7.7, d: 6.0, y: 0.24 });
  addLocalPlatform(platforms, { originX: x, originZ: z, rotY, lx: -1.1, lz: 2.25, w: 3.6, d: 1.8, y: 0.24 });

  // Hollow Walk-In Perimeter Walls (leaving real 1.65m doorway at lx = -1.1, lz = +1.72!)
  const backWall = new THREE.Mesh(SHARED_BACK_WALL_GEO, wallMat);
  backWall.position.set(-0.6, 2.38, -4.05);
  backWall.castShadow = true;
  backWall.receiveShadow = true;

  const leftWall = new THREE.Mesh(SHARED_SIDE_WALL_GEO, wallMat);
  leftWall.position.set(-4.32, 2.38, -1.18);
  leftWall.castShadow = true;
  leftWall.receiveShadow = true;

  const rightWall = new THREE.Mesh(SHARED_SIDE_WALL_GEO, wallMat);
  rightWall.position.set(3.12, 2.38, -1.18);
  rightWall.castShadow = true;
  rightWall.receiveShadow = true;

  // Front Wall left & right of open doorway + upper doorway lintel
  const frontLeft = new THREE.Mesh(new THREE.BoxGeometry(2.55, 4.3, 0.26), wallMat);
  frontLeft.position.set(-3.18, 2.38, 1.72);
  frontLeft.castShadow = true;

  const frontRight = new THREE.Mesh(new THREE.BoxGeometry(3.45, 4.3, 0.26), wallMat);
  frontRight.position.set(1.5, 2.38, 1.72);
  frontRight.castShadow = true;

  const frontHeader = new THREE.Mesh(new THREE.BoxGeometry(1.85, 1.9, 0.26), wallMat);
  frontHeader.position.set(-1.1, 3.58, 1.72);
  g.add(backWall, leftWall, rightWall, frontLeft, frontRight, frontHeader);

  // Real perimeter wall boxColliders so doorway stays open to walk right inside!
  addLocalBoxCollider(boxColliders, { originX: x, originZ: z, rotY, lx: -0.6, lz: -4.05, w: 7.7, d: 0.36 });
  addLocalBoxCollider(boxColliders, { originX: x, originZ: z, rotY, lx: -4.32, lz: -1.18, w: 0.36, d: 5.9 });
  addLocalBoxCollider(boxColliders, { originX: x, originZ: z, rotY, lx: 3.12, lz: -1.18, w: 0.36, d: 5.9 });
  addLocalBoxCollider(boxColliders, { originX: x, originZ: z, rotY, lx: -3.18, lz: 1.72, w: 2.55, d: 0.36 });
  addLocalBoxCollider(boxColliders, { originX: x, originZ: z, rotY, lx: 1.5, lz: 1.72, w: 3.45, d: 0.36 });

  // Attached Garage + Roll-up Door (side bay collider)
  const garage = new THREE.Mesh(new RoundedBoxGeometry(3.1, 3.2, 4.8, 2, 0.06), wallMat);
  garage.position.set(3.9, 1.6, -1.0);
  garage.castShadow = true;
  const gDoor = new THREE.Mesh(new RoundedBoxGeometry(2.45, 2.3, 0.12, 2, 0.03), trimMat);
  gDoor.position.set(3.9, 1.18, 1.42);
  g.add(garage, gDoor);
  addLocalBoxCollider(boxColliders, { originX: x, originZ: z, rotY, lx: 3.9, lz: -1.0, w: 3.1, d: 4.8 });

  // Roof + Stone Chimney + Warm Ceiling Lamp Inside!
  if (st.gable) {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(6.1, 2.5, 4), roofMat);
    roof.rotation.y = Math.PI / 4;
    roof.scale.set(1.06, 1, 0.88);
    roof.position.set(-0.6, 5.75, -1.2);
    roof.castShadow = true;
    const gRoof = new THREE.Mesh(new THREE.ConeGeometry(2.8, 1.25, 4), roofMat);
    gRoof.rotation.y = Math.PI / 4;
    gRoof.position.set(3.9, 3.8, -1.0);
    g.add(roof, gRoof);
  } else {
    const flatRoof = new THREE.Mesh(new RoundedBoxGeometry(8.2, 0.42, 6.5, 2, 0.06), roofMat);
    flatRoof.position.set(-0.6, 4.72, -1.2);
    flatRoof.castShadow = true;
    g.add(flatRoof);
  }
  const chimney = new THREE.Mesh(new RoundedBoxGeometry(0.75, 2.2, 0.75, 2, 0.04), pbrMat('brick', '#9c5244'));
  chimney.position.set(-3.1, 5.5, -2.6);
  const ceilingLight = new THREE.Mesh(new THREE.SphereGeometry(0.28, 10, 8), glowM('#fff0c4', 1.9));
  ceilingLight.position.set(-0.6, 4.1, -1.2);
  g.add(chimney, ceilingLight);

  // See-through Front Windows + Porch Lantern
  const porchLight = new THREE.Mesh(new THREE.SphereGeometry(0.14, 8, 8), glowM('#ffe4a8', 1.7));
  porchLight.position.set(-0.08, 2.45, 1.9);
  const win1 = new THREE.Mesh(new RoundedBoxGeometry(1.45, 1.35, 0.12, 2, 0.02), glassMat);
  win1.position.set(-3.1, 2.0, 1.84);
  const win2 = new THREE.Mesh(new RoundedBoxGeometry(1.45, 1.2, 0.12, 2, 0.02), glassMat);
  win2.position.set(-3.1, 3.6, 1.84);
  const win3 = win2.clone();
  win3.position.x = 1.2;
  g.add(porchLight, win1, win2, win3);

  // Hinged Walk-In Front Door (starts open at 70° on half the homes, toggleable anytime!)
  let doorOpen = lotNum % 2 === 1;
  const doorPivot = new THREE.Group();
  doorPivot.position.set(-1.72, 0.24, 1.72);
  const doorPanel = new THREE.Mesh(new RoundedBoxGeometry(1.22, 2.34, 0.11, 2, 0.02), doorMat);
  doorPanel.position.set(0.61, 1.17, 0);
  const handle = new THREE.Mesh(new THREE.SphereGeometry(0.06, 6, 6), glowM('#ffd447', 1.0));
  handle.position.set(1.08, 1.08, 0.08);
  doorPivot.add(doorPanel, handle);
  doorPivot.rotation.y = doorOpen ? -Math.PI * 0.45 : 0;
  g.add(doorPivot);

  animatedObjects.push(() => {
    const targetRot = doorOpen ? -Math.PI * 0.46 : 0;
    doorPivot.rotation.y += (targetRot - doorPivot.rotation.y) * 0.14;
  });

  // Interior Starter Furniture inside every home (Rug, Sittable Living Sofa, Coffee Table, Bed)
  const rug = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.03, 2.2), pbrMat('concrete', st.door, { roughness: 0.85 }));
  rug.position.set(0.7, 0.255, -1.3);
  const sofa = new THREE.Mesh(SHARED_SOFA_GEO, pbrMat('concrete', '#fff3f7', { roughness: 0.72 }));
  sofa.position.set(1.2, 0.52, -2.6);
  const table = new THREE.Mesh(SHARED_TABLE_GEO, floorMat);
  table.position.set(0.8, 0.42, -1.2);
  const bed = new THREE.Mesh(SHARED_BED_GEO, pbrMat('concrete', st.wall, { roughness: 0.75 }));
  bed.position.set(-2.9, 0.46, -2.5);
  const lamp = new THREE.Mesh(new THREE.SphereGeometry(0.2, 8, 8), glowM('#ffd480', 1.5));
  lamp.position.set(-3.6, 1.35, -3.5);
  g.add(rug, sofa, table, bed, lamp);

  // Register sittable living room sofa seat in world coordinates!
  const cos = Math.cos(rotY);
  const sin = Math.sin(rotY);
  const toWorld = (lx, lz) => [x + lx * cos + lz * sin, z - lx * sin + lz * cos];
  const [sx, sz] = toWorld(1.2, -2.5);
  seats.push({
    id: `nh-sofa-${lotNum}`,
    label: `Lot #${lotNum} Living Sofa`,
    seatPos: new THREE.Vector3(sx, 0.78, sz),
    facingAngle: rotY,
    mesh: sofa,
    baseScale: new THREE.Vector3(1, 1, 1),
  });

  // Curbside Mailbox + House Status Lamp
  const mbPost = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.9, 6), trimMat);
  mbPost.position.set(-2.3, 0.45, 5.2);
  const mbOrb = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.24, 0.46, 2, 0.04), glowM('#ffb8db', 0.55));
  mbOrb.position.set(-2.3, 0.95, 5.2);
  g.add(mbPost, mbOrb);

  parent.add(g);

  // Interaction 1: Doorway Open/Close + Claim/Customize inside/front porch
  const [px, pz] = toWorld(-1.1, 3.0);
  actionZones.push({
    id: `nh-door-${lotNum}`,
    x: px,
    z: pz,
    radius: 2.4,
    kind: 'stargaze',
    label: `🚪 Open/Close Door & Claim Lot #${lotNum}`,
    cooldownSec: 0.6,
    lastUsedAt: -999999,
    onTrigger: () => {
      doorOpen = !doorOpen;
      return {
        toast: `🚪 ${doorOpen ? 'Opened' : 'Closed'} Lot #${lotNum} front door! Walk inside or style at mailbox!`,
        sfx: 'pop',
      };
    },
  });

  const [mx, mz] = toWorld(-2.3, 5.2);
  actionZones.push({
    id: `nh-house-${lotNum}`,
    x: mx,
    z: mz,
    radius: 2.4,
    kind: 'stargaze',
    label: `🏡 Claim & Restyle Lot #${lotNum} (${st.name})`,
    cooldownSec: 1.2,
    lastUsedAt: -999999,
    onTrigger: () => {
      const nextPalette = HOUSE_STYLES[(lotNum + Math.floor(Math.random() * HOUSE_STYLES.length)) % HOUSE_STYLES.length];
      wallMat.color.set(nextPalette.wall);
      roofMat.color.set(nextPalette.roof);
      mbOrb.material.emissive.set('#66f2b2');
      mbOrb.material.emissiveIntensity = 1.8;
      doorOpen = true;
      if (onClaimHouse) onClaimHouse(lotNum, nextPalette.name);
      return {
        toast: `🏡 Claimed & restyled Lot #${lotNum} (${nextPalette.name})! Door unlocked — walk right inside! (+2 ★)`,
        rewardStars: 2,
        pose: true,
        sfx: 'win',
      };
    },
  });
}

export function buildNeighborhoodWorld(
  parent,
  { seats, colliders, boxColliders = [], platforms, groceryZones, apartmentZones, actionZones, vehicles = [], animatedObjects }
) {
  // Paved Roads & Concrete Sidewalks (Outer loop +/-40m, Central Plaza)
  const asphalt = pbrMat('asphalt', '#343844', { roughness: 0.82, repX: 12, repY: 12 });
  const sidewalk = pbrMat('concrete', '#ddd7d0', { roughness: 0.72, repX: 16, repY: 16 });
  const stripeM = new THREE.MeshStandardMaterial({ color: '#ffd966', roughness: 0.5 });

  const roads = [
    [0, -40, 100, 9.5], [0, 40, 100, 9.5], [-40, 0, 9.5, 89], [40, 0, 9.5, 89],
    [0, -18, 72, 7.5], [0, 18, 72, 7.5], [-20, 0, 7.5, 72], [20, 0, 7.5, 72],
  ];
  roads.forEach(([rx, rz, rw, rd]) => {
    const sw = new THREE.Mesh(new THREE.BoxGeometry(rw + 2.6, 0.08, rd + 2.6), sidewalk);
    sw.position.set(rx, 0.04, rz);
    sw.receiveShadow = true;
    const rdMesh = new THREE.Mesh(new THREE.BoxGeometry(rw, 0.11, rd), asphalt);
    rdMesh.position.set(rx, 0.055, rz);
    rdMesh.receiveShadow = true;
    parent.add(sw, rdMesh);
  });

  for (let i = -42; i <= 42; i += 6) {
    const s1 = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.02, 0.18), stripeM);
    s1.position.set(i, 0.12, -40);
    const s2 = s1.clone(); s2.position.z = 40;
    const s3 = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.02, 2.6), stripeM);
    s3.position.set(-40, 0.12, i);
    const s4 = s3.clone(); s4.position.x = 40;
    parent.add(s1, s2, s3, s4);
  }

  // Central Town Green Park & Real Estate Hub
  const townSquare = new THREE.Mesh(new RoundedBoxGeometry(28, 0.14, 24, 2, 0.05), pbrMat('cobble', '#ebe4dc', { repX: 6, repY: 6 }));
  townSquare.position.set(0, 0.07, 0);
  townSquare.receiveShadow = true;
  parent.add(townSquare);

  // SHOPS & WORKPLACES DISTRICT
  actionZones.push({
    id: 'maplecrest-career-center',
    x: 0,
    z: 0,
    radius: 3.6,
    kind: 'open_career_sim',
    label: '💼 Maplecrest Career Hub, Rent Leases & Recipe Kitchen',
    cooldownSec: 0.4,
    lastUsedAt: -999999,
  });
  addShopBuilding(parent, colliders, { x: -10, z: -10, rotY: 0, w: 9.5, h: 6.4, d: 7, wallCol: '#f2c4cf', accentCol: '#ff5eb8', label: 'FreshMart Grocery' });
  groceryZones.push({ x: -10, z: -5.5, radius: 4.0, label: 'FreshMart Neighborhood Grocery' });
  actionZones.push({
    id: 'job-cashier',
    x: -13.5,
    z: -5.5,
    radius: 3.0,
    kind: 'stargaze',
    label: '💼 Work Grocery Cashier Shift (+6 ★)',
    cooldownSec: 12,
    lastUsedAt: -999999,
    onTrigger: () => ({ toast: '💼 Worked a FreshMart Cashier shift! Earned paycheck (+6 ★)', rewardStars: 6, pose: true, sfx: 'win' }),
  });

  addShopBuilding(parent, colliders, { x: 10, z: -10, rotY: 0, w: 9.5, h: 6.2, d: 7, wallCol: '#d6efff', accentCol: '#59b8ff', label: 'Paws & Whiskers Pet Shop' });
  actionZones.push({
    id: 'shop-pets-care',
    x: 10,
    z: -5.5,
    radius: 3.2,
    kind: 'stargaze',
    label: '🐾 Adopt / Treat Shop Pets (+4 ★)',
    cooldownSec: 10,
    lastUsedAt: -999999,
    onTrigger: () => ({ toast: '🐾 Gave treats to adorable puppies & kitties! (+4 ★)', rewardStars: 4, pose: true, sfx: 'checkpoint' }),
  });
  actionZones.push({
    id: 'job-groomer',
    x: 13.5,
    z: -5.5,
    radius: 3.0,
    kind: 'stargaze',
    label: '💼 Work Pet Groomer Shift (+6 ★)',
    cooldownSec: 12,
    lastUsedAt: -999999,
    onTrigger: () => ({ toast: '💼 Brushed & pampered neighborhood pets! (+6 ★)', rewardStars: 6, pose: true, sfx: 'win' }),
  });

  for (let i = 0; i < 4; i++) {
    const petCol = ['#ffd2e6', '#fff8ee', '#d9b8ff', '#ffe29e'][i];
    const pup = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.38, 0.58, 3, 0.12), pbrMat('foliage', petCol));
    pup.position.set(7.5 + i * 1.4, 0.25, -4.0);
    parent.add(pup);
    animatedObjects.push((el) => {
      pup.position.y = 0.24 + Math.abs(Math.sin(el * 4.5 + i)) * 0.18;
      pup.rotation.y = Math.sin(el * 1.4 + i) * 0.8;
    });
  }

  addShopBuilding(parent, colliders, { x: -10, z: 10, rotY: Math.PI, w: 9, h: 6.0, d: 6.8, wallCol: '#fff0e2', accentCol: '#f2994b', label: 'Velvet Bakery & Cafe' });
  addRealisticCafeSet(parent, seats, colliders, actionZones, { x: -10, z: 5.2, rotY: 0, umbrellaColor: '#ff9678', uid: '-nbcafe' });
  actionZones.push({
    id: 'job-barista',
    x: -13.2,
    z: 5.6,
    radius: 3.0,
    kind: 'drink',
    label: '💼 Work Bakery Barista Shift (+5 ★)',
    cooldownSec: 12,
    lastUsedAt: -999999,
    onTrigger: () => ({ toast: '💼 Brewed lattes & baked croissants! (+5 ★)', rewardStars: 5, holdItem: 'coffee', sfx: 'win' }),
  });

  addShopBuilding(parent, colliders, { x: 10, z: 10, rotY: Math.PI, w: 9.5, h: 6.8, d: 7, wallCol: '#e4e0dc', accentCol: '#9b72cf', label: 'Oakwood Real Estate & Build Co.' });
  apartmentZones.push({ x: 10, z: 5.5, radius: 3.8, label: 'Open Custom House / Apartment Manager' });
  actionZones.push({
    id: 'job-architect',
    x: 13.5,
    z: 5.5,
    radius: 3.0,
    kind: 'stargaze',
    label: '💼 Work Home Architect Shift (+7 ★)',
    cooldownSec: 14,
    lastUsedAt: -999999,
    onTrigger: () => ({ toast: '💼 Drafted custom suburban home blueprints! (+7 ★)', rewardStars: 7, pose: true, sfx: 'win' }),
  });

  addShopBuilding(parent, colliders, { x: -29, z: -10, rotY: Math.PI / 2, w: 8.5, h: 5.6, d: 6.5, wallCol: '#d9f2df', accentCol: '#4cb87a', label: 'Blossom Florist' });
  addShopBuilding(parent, colliders, { x: 29, z: -10, rotY: -Math.PI / 2, w: 8.5, h: 5.8, d: 6.5, wallCol: '#dde8f5', accentCol: '#3d7ec9', label: 'Express Parcel Hub' });
  actionZones.push({
    id: 'job-delivery',
    x: 24.5,
    z: -10,
    radius: 3.4,
    kind: 'stargaze',
    label: '📦 Work Neighborhood Delivery Run (+8 ★)',
    cooldownSec: 15,
    lastUsedAt: -999999,
    onTrigger: () => ({ toast: '📦 Delivered packages across 30 walk-in houses! (+8 ★)', rewardStars: 8, holdItem: 'grocery', sfx: 'win' }),
  });

  // 30 WALK-IN PREBUILT HOUSES (Lots #1 .. #30)
  const lotPositions = [];
  [-48, -36, -24, -12, 0, 12, 24, 36, 48].forEach((hx) => lotPositions.push({ x: hx, z: -52, rotY: 0 }));
  [-48, -36, -24, -12, 0, 12, 24, 36, 48].forEach((hx) => lotPositions.push({ x: hx, z: 52, rotY: Math.PI }));
  [-28, -16, -4, 8, 20, 32].forEach((hz) => lotPositions.push({ x: -52, z: hz, rotY: Math.PI / 2 }));
  [-28, -16, -4, 8, 20, 32].forEach((hz) => lotPositions.push({ x: 52, z: hz, rotY: -Math.PI / 2 }));

  lotPositions.forEach((lp, idx) => {
    buildPrebuiltHouse(
      parent,
      colliders,
      boxColliders,
      platforms,
      seats,
      actionZones,
      animatedObjects,
      {
        lotNum: idx + 1,
        x: lp.x,
        z: lp.z,
        rotY: lp.rotY,
        styleIdx: idx,
      }
    );
  });

  // 8 Truly DRIVABLE Street Cars along Maplecrest Avenues
  const carSpots = [
    [-26, 38, Math.PI / 2, '#ff5eb8', 'Blush Coupe', false],
    [26, 38, -Math.PI / 2, '#5ec8f2', 'Sky Sedan', false],
    [-26, -38, Math.PI / 2, '#f5cd30', 'Sunny Taxi', false],
    [26, -38, -Math.PI / 2, '#4cb87a', 'Emerald EV', false],
    [-38, 12, 0, '#9a70ff', 'Lavender SUV', false],
    [38, 12, Math.PI, '#ff705e', 'Sport Roadster', true],
    [-4, -37, Math.PI / 2, '#ffffff', 'Family Van', false],
    [6, 37, -Math.PI / 2, '#2d3548', 'Midnight GT', true],
  ];
  carSpots.forEach(([cx, cz, ry, col, label, isSport]) => {
    addRealisticSedanCar(parent, colliders, actionZones, {
      x: cx,
      z: cz,
      rotY: ry,
      color: col,
      label,
      vehicles,
      isSport,
    });
  });
}
