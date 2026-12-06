import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { createFurnitureByType, getFurnitureMeta, registerSeatsForItem } from './furnitureCatalog.js';
import { pbrMat, makeRealisticWaterMaterial } from './realisticMaterials.js';

export const TERRAIN_GRID = 36;
export const TERRAIN_SIZE = 76;

export const STUDIO_SKY_PRESETS = [
  { id: 'sakura', name: 'Sakura Sky', skyTop: '#7cb5ff', skyMid: '#ffb8db', skyHorizon: '#ffe4c9', fogHex: '#ffdceb', sunHex: '#ffe3cf', ambientHex: '#ffd8e8' },
  { id: 'sunset', name: 'Golden Sunset', skyTop: '#4e85d6', skyMid: '#ff9678', skyHorizon: '#ffe099', fogHex: '#f5cb98', sunHex: '#ffd594', ambientHex: '#ffe0b5' },
  { id: 'tropical', name: 'Tropical Lagoon', skyTop: '#3da2db', skyMid: '#8ee3ef', skyHorizon: '#ffe4a8', fogHex: '#d8f2f5', sunHex: '#fff3d6', ambientHex: '#e6f7f5' },
  { id: 'nordic', name: 'Alpine Snow', skyTop: '#648bbf', skyMid: '#b5cde8', skyHorizon: '#ffe5cc', fogHex: '#d4dfed', sunHex: '#ffe3bd', ambientHex: '#e8eff7' },
  { id: 'cyberpunk', name: 'Cyber Night', skyTop: '#070917', skyMid: '#1d1845', skyHorizon: '#5c2270', fogHex: '#181b36', sunHex: '#9ee8ff', ambientHex: '#596ea8' },
  { id: 'vaporwave', name: '80s Vaporwave', skyTop: '#2e1666', skyMid: '#b556bd', skyHorizon: '#ff9e7d', fogHex: '#c47ae0', sunHex: '#ffd1f2', ambientHex: '#e8b3ff' },
  { id: 'space', name: 'Outer Space', skyTop: '#03050a', skyMid: '#101730', skyHorizon: '#2a3461', fogHex: '#11172b', sunHex: '#d6ecff', ambientHex: '#8ca8d8' },
  { id: 'cairo', name: 'Cairo Dunes', skyTop: '#4576bf', skyMid: '#eb9d68', skyHorizon: '#ffe2a6', fogHex: '#f5cb98', sunHex: '#ffd594', ambientHex: '#ffe0b5' },
];

export const DESIGNER_PROPS = [
  { id: 'sakura_tree', label: '🌸 Sakura Tree', defaultColor: '#ffb3d8' },
  { id: 'pine_tree', label: '🌲 Pine Tree', defaultColor: '#356947' },
  { id: 'palm_tree', label: '🌴 Palm Tree', defaultColor: '#4cb866' },
  { id: 'cabin_house', label: '🏠 Cozy House', defaultColor: '#f5d0dc' },
  { id: 'glow_crystal', label: '💎 Glow Crystal', defaultColor: '#66e8ff' },
  { id: 'bounce_pad', label: '🟣 Bounce Pad', defaultColor: '#ff5eb8' },
  { id: 'lamp_post', label: '💡 Street Lamp', defaultColor: '#ffe4a8' },
  { id: 'sofa_cream', label: '🛋️ Bouclé Sofa', defaultColor: null },
  { id: 'beanbag_blush', label: '🩷 Beanbag', defaultColor: null },
  { id: 'fireplace_cream', label: '🔥 Fireplace', defaultColor: null },
  { id: 'diningtable_warm_oak', label: '🍽️ Dining Set', defaultColor: null },
  { id: 'bobacounter_blush', label: '🧋 Cafe Counter', defaultColor: null },
];

const CUSTOM_TEX_CACHE = new Map();
const CUSTOM_GEO_CACHE = new Map();
const objLoader = new OBJLoader();
const texLoader = new THREE.TextureLoader();

export function createDefaultPlaceSpec(name = 'My Dream Place') {
  const n = TERRAIN_GRID + 1;
  const count = n * n;
  const heights = new Array(count).fill(0);
  const colors = new Array(count * 3);
  const c = new THREE.Color('#8cd98e');

  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const idx = iz * n + ix;
      const nx = (ix / TERRAIN_GRID - 0.5) * 2;
      const nz = (iz / TERRAIN_GRID - 0.5) * 2;
      const dist = Math.hypot(nx, nz);
      // Gentle scenic ridge around outer edges so starter terrain feels sculpted
      const h = dist > 0.62 ? Math.max(0, (dist - 0.62) * 3.8 * (0.65 + 0.35 * Math.sin(nx * 5 + nz * 4))) : 0;
      heights[idx] = Number(h.toFixed(3));
      const shade = dist > 0.72 ? 0.92 : 1.0;
      colors[idx * 3] = Number((c.r * shade).toFixed(3));
      colors[idx * 3 + 1] = Number((c.g * shade).toFixed(3));
      colors[idx * 3 + 2] = Number((c.b * shade).toFixed(3));
    }
  }

  return {
    id: null,
    name,
    skyPreset: 'sakura',
    waterEnabled: true,
    waterHeight: -0.35,
    waterColor: '#5ec8f2',
    gridSize: TERRAIN_GRID,
    size: TERRAIN_SIZE,
    heights,
    colors,
    objects: [
      { uid: 'dp1', kind: 'cabin_house', x: -8, yOffset: 0, z: -10, rotY: 0.25, scale: 1.0, color: '#ffe0ec' },
      { uid: 'dp2', kind: 'sakura_tree', x: 7, yOffset: 0, z: -9, rotY: 0.4, scale: 1.1, color: '#ffb3d8' },
      { uid: 'dp3', kind: 'bounce_pad', x: 5, yOffset: 0, z: 3, rotY: 0, scale: 1.0, color: '#ff5eb8' },
      { uid: 'dp4', kind: 'sofa_cream', x: -5, yOffset: 0, z: 2, rotY: 0.5, scale: 1.0, color: null },
    ],
    uploadedModels: {},
    isPublic: false,
  };
}

export function normalizePlaceSpec(raw) {
  const base = createDefaultPlaceSpec(raw?.name || 'Custom Place');
  if (!raw || typeof raw !== 'object') return base;
  const n = TERRAIN_GRID + 1;
  const count = n * n;
  const out = {
    ...base,
    ...raw,
    gridSize: TERRAIN_GRID,
    size: TERRAIN_SIZE,
    objects: Array.isArray(raw.objects) ? raw.objects.map((o) => ({ ...o })) : base.objects,
    uploadedModels: raw.uploadedModels && typeof raw.uploadedModels === 'object' ? { ...raw.uploadedModels } : {},
  };
  if (!Array.isArray(out.heights) || out.heights.length !== count) out.heights = base.heights;
  if (!Array.isArray(out.colors) || out.colors.length !== count * 3) out.colors = base.colors;
  return out;
}

export function sampleTerrainHeight(placeSpec, worldX, worldZ) {
  const grid = placeSpec.gridSize || TERRAIN_GRID;
  const size = placeSpec.size || TERRAIN_SIZE;
  const n = grid + 1;
  const half = size / 2;

  const fx = THREE.MathUtils.clamp(((worldX + half) / size) * grid, 0, grid - 0.0001);
  const fz = THREE.MathUtils.clamp(((worldZ + half) / size) * grid, 0, grid - 0.0001);
  const ix = Math.floor(fx);
  const iz = Math.floor(fz);
  const tx = fx - ix;
  const tz = fz - iz;

  const h = placeSpec.heights;
  const h00 = h[iz * n + ix] || 0;
  const h10 = h[iz * n + ix + 1] || 0;
  const h01 = h[(iz + 1) * n + ix] || 0;
  const h11 = h[(iz + 1) * n + ix + 1] || 0;

  const h0 = h00 * (1 - tx) + h10 * tx;
  const h1 = h01 * (1 - tx) + h11 * tx;
  return h0 * (1 - tz) + h1 * tz;
}

function getOrLoadCustomTexture(url) {
  if (!url) return null;
  if (CUSTOM_TEX_CACHE.has(url)) return CUSTOM_TEX_CACHE.get(url);
  const tex = texLoader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  CUSTOM_TEX_CACHE.set(url, tex);
  return tex;
}

function createPropMesh(objSpec, placeSpec) {
  const kind = objSpec.kind;
  const tintColor = objSpec.color;
  const scale = THREE.MathUtils.clamp(Number(objSpec.scale) || 1.0, 0.25, 4.5);

  if (kind === 'custom_obj') {
    const modelDef = placeSpec.uploadedModels && placeSpec.uploadedModels[objSpec.modelId];
    const g = new THREE.Group();
    if (!modelDef || !modelDef.objText) {
      const ph = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), new THREE.MeshStandardMaterial({ color: '#cccccc' }));
      ph.position.y = 0.75;
      g.add(ph);
      return { mesh: g, radius: 1.0 * scale };
    }

    const cacheKey = `${objSpec.modelId}::${modelDef.objText.length}`;
    let parsedClone;
    if (CUSTOM_GEO_CACHE.has(cacheKey)) {
      parsedClone = CUSTOM_GEO_CACHE.get(cacheKey).clone();
    } else {
      const parsed = objLoader.parse(modelDef.objText);
      const box = new THREE.Box3().setFromObject(parsed);
      const size = new THREE.Vector3();
      const center = new THREE.Vector3();
      box.getSize(size);
      box.getCenter(center);
      const normScale = 3.0 / Math.max(0.05, Math.max(size.x, size.y, size.z));
      const container = new THREE.Group();
      parsed.traverse((child) => {
        if (!child.isMesh || !child.geometry) return;
        const geo = child.geometry.clone();
        geo.translate(-center.x, -box.min.y, -center.z);
        geo.scale(normScale, normScale, normScale);
        if (!geo.attributes.normal) geo.computeVertexNormals();
        container.add(new THREE.Mesh(geo));
      });
      CUSTOM_GEO_CACHE.set(cacheKey, container);
      parsedClone = container.clone();
    }

    const tex = modelDef.texDataUrl ? getOrLoadCustomTexture(modelDef.texDataUrl) : null;
    parsedClone.traverse((child) => {
      if (!child.isMesh) return;
      child.material = new THREE.MeshStandardMaterial({
        color: tintColor || '#ffffff',
        map: tex || null,
        roughness: 0.5,
        metalness: 0.05,
        side: THREE.DoubleSide,
      });
      child.castShadow = true;
      child.receiveShadow = true;
    });
    parsedClone.scale.setScalar(scale);
    g.add(parsedClone);
    return { mesh: g, radius: 1.15 * scale };
  }

  // Furniture props from furnitureCatalog.js
  if (
    kind.startsWith('sofa_') ||
    kind.startsWith('beanbag_') ||
    kind.startsWith('fireplace_') ||
    kind.startsWith('diningtable_') ||
    kind.startsWith('bobacounter_')
  ) {
    const f = createFurnitureByType(kind);
    if (tintColor) {
      f.traverse((c) => {
        if (c.isMesh && c.material && c.material.color) {
          c.material = c.material.clone();
          c.material.color.lerp(new THREE.Color(tintColor), 0.55);
        }
      });
    }
    f.scale.setScalar(scale);
    const meta = getFurnitureMeta(kind);
    return { mesh: f, radius: (meta.radius || 0.8) * scale, furnitureType: kind };
  }

  const g = new THREE.Group();
  const sMat = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.05 });

  if (kind === 'sakura_tree' || kind === 'pine_tree' || kind === 'palm_tree') {
    if (kind === 'palm_tree') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.28, 4.4, 8), sMat('#9c6b43', 0.8));
      trunk.position.y = 2.2;
      trunk.rotation.z = 0.07;
      g.add(trunk);
      const leafCol = tintColor || '#4cb866';
      for (let i = 0; i < 6; i++) {
        const a = (i / 6) * Math.PI * 2;
        const leaf = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.12, 0.55, 2, 0.04), sMat(leafCol, 0.6));
        leaf.position.set(Math.cos(a) * 0.9, 4.35, Math.sin(a) * 0.9);
        leaf.rotation.y = -a;
        leaf.rotation.z = -0.25;
        g.add(leaf);
      }
    } else if (kind === 'pine_tree') {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.28, 1.8, 8), sMat('#69452c', 0.85));
      trunk.position.y = 0.9;
      g.add(trunk);
      const leafCol = tintColor || '#356947';
      [2.2, 3.4, 4.4].forEach((cy, idx) => {
        const cone = new THREE.Mesh(new THREE.ConeGeometry(1.75 - idx * 0.36, 1.9, 9), sMat(leafCol, 0.72));
        cone.position.y = cy;
        cone.castShadow = true;
        g.add(cone);
      });
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.5, 8), sMat('#785243', 0.8));
      trunk.position.y = 1.25;
      const leafCol = tintColor || '#ffb3d8';
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.7, 12, 10), sMat(leafCol, 0.68));
      crown.position.y = 3.2;
      crown.castShadow = true;
      g.add(trunk, crown);
    }
    g.scale.setScalar(scale);
    return { mesh: g, radius: 0.65 * scale };
  }

  if (kind === 'cabin_house') {
    const bodyCol = tintColor || '#ffe0ec';
    const walls = new THREE.Mesh(new RoundedBoxGeometry(4.4, 3.0, 4.0, 2, 0.08), sMat(bodyCol, 0.55));
    walls.position.y = 1.5;
    walls.castShadow = true;
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.5, 2.1, 4), sMat('#d65a88', 0.5));
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 4.0;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.0, 1.8, 0.14), sMat('#8c5a3c', 0.6));
    door.position.set(0, 0.9, 2.02);
    g.add(walls, roof, door);
    g.scale.setScalar(scale);
    return { mesh: g, radius: 2.3 * scale };
  }

  if (kind === 'glow_crystal') {
    const col = tintColor || '#66e8ff';
    const cMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9, roughness: 0.2 });
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), cMat);
    spire.scale.set(0.8, 1.7, 0.8);
    spire.position.y = 1.4;
    const sub = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), cMat);
    sub.position.set(0.65, 0.6, 0.4);
    g.add(spire, sub);
    g.scale.setScalar(scale);
    return { mesh: g, radius: 0.85 * scale };
  }

  if (kind === 'bounce_pad') {
    const col = tintColor || '#ff5eb8';
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.6, 1.7, 0.22, 20), sMat('#ffffff', 0.3));
    base.position.y = 0.11;
    const pad = new THREE.Mesh(
      new THREE.CylinderGeometry(1.32, 1.32, 0.08, 20),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.95 })
    );
    pad.position.y = 0.24;
    g.add(base, pad);
    g.scale.setScalar(scale);
    return { mesh: g, radius: 0, isBounce: true, bounceRadius: 1.55 * scale };
  }

  // lamp_post default
  const col = tintColor || '#ffe4a8';
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 8), sMat('#363842', 0.4));
  pole.position.y = 1.8;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.8 }));
  bulb.position.y = 3.75;
  g.add(pole, bulb);
  g.scale.setScalar(scale);
  return { mesh: g, radius: 0.35 * scale };
}

export function buildCustomPlace(scene, rawSpec) {
  const placeSpec = normalizePlaceSpec(rawSpec);
  const group = new THREE.Group();
  group.name = `CustomPlace_${placeSpec.id || 'draft'}`;
  scene.add(group);

  const n = placeSpec.gridSize + 1;
  const half = placeSpec.size / 2;

  // Build dynamic vertex-colored terrain geometry
  const terrainGeo = new THREE.PlaneGeometry(placeSpec.size, placeSpec.size, placeSpec.gridSize, placeSpec.gridSize);
  terrainGeo.rotateX(-Math.PI / 2);

  const posAttr = terrainGeo.attributes.position;
  const colorArr = new Float32Array(n * n * 3);
  terrainGeo.setAttribute('color', new THREE.BufferAttribute(colorArr, 3));

  function syncTerrainGeometry() {
    for (let i = 0; i < n * n; i++) {
      posAttr.setY(i, placeSpec.heights[i] || 0);
      colorArr[i * 3] = placeSpec.colors[i * 3] ?? 0.55;
      colorArr[i * 3 + 1] = placeSpec.colors[i * 3 + 1] ?? 0.85;
      colorArr[i * 3 + 2] = placeSpec.colors[i * 3 + 2] ?? 0.56;
    }
    posAttr.needsUpdate = true;
    terrainGeo.attributes.color.needsUpdate = true;
    terrainGeo.computeVertexNormals();
    terrainGeo.computeBoundingSphere();
  }
  syncTerrainGeometry();

  const terrainMat = pbrMat('grass', '#ffffff', {
    vertexColors: true,
    roughness: 0.85,
    metalness: 0.03,
    bumpScale: 0.032,
    repX: 16,
    repY: 16,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  group.add(terrainMesh);

  // Realistic animated water plane
  const { material: waterMat, bumpMap: waterBump } = makeRealisticWaterMaterial(placeSpec.waterColor || '#5ec8f2');
  const waterMesh = new THREE.Mesh(new THREE.PlaneGeometry(placeSpec.size * 1.4, placeSpec.size * 1.4), waterMat);
  waterMesh.rotation.x = -Math.PI / 2;
  waterMesh.visible = Boolean(placeSpec.waterEnabled);
  waterMesh.position.y = Number(placeSpec.waterHeight ?? -0.35);
  group.add(waterMesh);

  function syncWater() {
    waterMesh.visible = Boolean(placeSpec.waterEnabled);
    waterMesh.position.y = Number(placeSpec.waterHeight ?? -0.35);
    waterMat.color.set(placeSpec.waterColor || '#5ec8f2');
  }

  // Placed Objects + Seats + Colliders + Bounce Platforms
  const objectsGroup = new THREE.Group();
  group.add(objectsGroup);

  const seats = [];
  const colliders = [];
  const platforms = [];
  let selectedUid = null;

  const selRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.35, 28),
    new THREE.MeshBasicMaterial({ color: '#ff3e96', side: THREE.DoubleSide })
  );
  selRing.rotation.x = -Math.PI / 2;
  selRing.visible = false;
  group.add(selRing);

  function rebuildObjects() {
    while (objectsGroup.children.length > 0) objectsGroup.remove(objectsGroup.children[0]);
    seats.length = 0;
    colliders.length = 0;
    platforms.length = 0;
    selRing.visible = false;

    for (const objSpec of placeSpec.objects) {
      const groundY = sampleTerrainHeight(placeSpec, objSpec.x, objSpec.z);
      const y = groundY + (Number(objSpec.yOffset) || 0);
      const built = createPropMesh(objSpec, placeSpec);
      built.mesh.position.set(objSpec.x, y, objSpec.z);
      built.mesh.rotation.y = objSpec.rotY || 0;
      built.mesh.traverse((c) => {
        c.userData.placeObjectUid = objSpec.uid;
      });
      built.mesh.userData.placeObjectUid = objSpec.uid;
      objectsGroup.add(built.mesh);

      if (built.radius > 0) {
        colliders.push({ x: objSpec.x, z: objSpec.z, radius: built.radius });
      }
      if (built.isBounce) {
        platforms.push({
          x: objSpec.x,
          y: y + 0.28,
          z: objSpec.z,
          hw: built.bounceRadius,
          hd: built.bounceRadius,
          active: true,
          bounce: true,
          bounceVel: 11.8,
        });
      }
      if (built.furnitureType) {
        const prevLen = seats.length;
        registerSeatsForItem({ uid: objSpec.uid, type: built.furnitureType, x: objSpec.x, z: objSpec.z, rotY: objSpec.rotY || 0 }, built.mesh, seats);
        for (let i = prevLen; i < seats.length; i++) seats[i].seatPos.y += y;
      }

      if (objSpec.uid === selectedUid) {
        selRing.position.set(objSpec.x, y + 0.08, objSpec.z);
        selRing.visible = true;
      }
    }
  }
  rebuildObjects();

  function setSelectedUid(uid) {
    selectedUid = uid || null;
    selRing.visible = false;
    if (!selectedUid) return;
    const obj = placeSpec.objects.find((o) => o.uid === selectedUid);
    if (obj) {
      const gy = sampleTerrainHeight(placeSpec, obj.x, obj.z) + (Number(obj.yOffset) || 0);
      selRing.position.set(obj.x, gy + 0.08, obj.z);
      selRing.visible = true;
    }
  }

  function applyBrushStroke(worldX, worldZ, { mode = 'raise', radius = 5.0, strength = 0.4, colorHex = '#ff9ecb' }) {
    const brushCol = new THREE.Color(colorHex || '#8cd98e');
    const step = placeSpec.size / placeSpec.gridSize;
    let avgH = 0;
    let avgCount = 0;

    if (mode === 'flatten' || mode === 'smooth') {
      for (let iz = 0; iz < n; iz++) {
        for (let ix = 0; ix < n; ix++) {
          const vx = -half + ix * step;
          const vz = -half + iz * step;
          if (Math.hypot(vx - worldX, vz - worldZ) <= radius) {
            avgH += placeSpec.heights[iz * n + ix];
            avgCount++;
          }
        }
      }
      if (avgCount > 0) avgH /= avgCount;
    }

    for (let iz = 0; iz < n; iz++) {
      for (let ix = 0; ix < n; ix++) {
        const vx = -half + ix * step;
        const vz = -half + iz * step;
        const d = Math.hypot(vx - worldX, vz - worldZ);
        if (d > radius) continue;

        const falloff = Math.pow(1 - d / radius, 1.5);
        const idx = iz * n + ix;

        if (mode === 'raise') {
          placeSpec.heights[idx] = THREE.MathUtils.clamp(placeSpec.heights[idx] + strength * falloff * 0.45, -6, 18);
        } else if (mode === 'lower') {
          placeSpec.heights[idx] = THREE.MathUtils.clamp(placeSpec.heights[idx] - strength * falloff * 0.45, -6, 18);
        } else if (mode === 'flatten') {
          placeSpec.heights[idx] += (avgH - placeSpec.heights[idx]) * Math.min(1, falloff * strength * 0.6);
        } else if (mode === 'smooth') {
          placeSpec.heights[idx] += (avgH - placeSpec.heights[idx]) * Math.min(1, falloff * strength * 0.35);
        } else if (mode === 'paint') {
          const blend = Math.min(1, falloff * (0.25 + strength * 0.65));
          placeSpec.colors[idx * 3] = placeSpec.colors[idx * 3] * (1 - blend) + brushCol.r * blend;
          placeSpec.colors[idx * 3 + 1] = placeSpec.colors[idx * 3 + 1] * (1 - blend) + brushCol.g * blend;
          placeSpec.colors[idx * 3 + 2] = placeSpec.colors[idx * 3 + 2] * (1 - blend) + brushCol.b * blend;
        }
      }
    }

    syncTerrainGeometry();
    if (mode !== 'paint') rebuildObjects();
  }

  return {
    group,
    isHouse: false,
    isObby: false,
    isOutdoor: true,
    isCustomPlace: true,
    placeSpec,
    terrainMesh,
    objectsGroup,
    seats,
    colliders,
    platforms,
    fishingSpots: [],
    groceryZones: [],
    apartmentZones: [],
    actionZones: [],
    onBounce: null,
    onBoost: null,
    bounds: { minX: -half + 2, maxX: half - 2, minZ: -half + 2, maxZ: half - 2 },
    photoBoothCenter: new THREE.Vector3(0, sampleTerrainHeight(placeSpec, 0, 0), 0),
    groundHeightAt: (x, z) => sampleTerrainHeight(placeSpec, x, z),
    syncTerrainGeometry,
    syncWater,
    rebuildObjects,
    setSelectedUid,
    applyBrushStroke,
    update(elapsed) {
      if (waterMesh.visible) {
        waterMesh.position.y = Number(placeSpec.waterHeight ?? -0.35) + Math.sin(elapsed * 1.6) * 0.025;
        if (waterBump) {
          waterBump.offset.x = elapsed * 0.035;
          waterBump.offset.y = elapsed * 0.022;
        }
      }
    },
    dispose() {
      scene.remove(group);
    },
  };
}

function triggerFileDownload(filename, content, mime = 'application/octet-stream') {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadPlaceJson(placeSpec) {
  const slug = (placeSpec.name || 'my-place').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-place';
  triggerFileDownload(`${slug}.cozyplace.json`, JSON.stringify(placeSpec, null, 2), 'application/json');
}

export function exportPlaceAsObj(placeSpec, roomData) {
  const slug = (placeSpec.name || 'my-place').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'my-place';
  const lines = [`# Exported from CozyVerse Place Studio: ${placeSpec.name || 'Custom Place'}`];
  let vertOffset = 1;
  let normOffset = 1;

  const appendMesh = (mesh, objName) => {
    mesh.updateMatrixWorld(true);
    const geo = mesh.geometry;
    if (!geo || !geo.attributes.position) return;
    const pos = geo.attributes.position;
    const norm = geo.attributes.normal;
    const colorAttr = geo.attributes.color;
    const v = new THREE.Vector3();
    const nMat = new THREE.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const nv = new THREE.Vector3();

    lines.push(`o ${objName}`);
    for (let i = 0; i < pos.count; i++) {
      v.fromBufferAttribute(pos, i).applyMatrix4(mesh.matrixWorld);
      if (colorAttr) {
        lines.push(`v ${v.x.toFixed(4)} ${v.y.toFixed(4)} ${v.z.toFixed(4)} ${colorAttr.getX(i).toFixed(3)} ${colorAttr.getY(i).toFixed(3)} ${colorAttr.getZ(i).toFixed(3)}`);
      } else {
        lines.push(`v ${v.x.toFixed(4)} ${v.y.toFixed(4)} ${v.z.toFixed(4)}`);
      }
    }
    if (norm) {
      for (let i = 0; i < norm.count; i++) {
        nv.fromBufferAttribute(norm, i).applyMatrix3(nMat).normalize();
        lines.push(`vn ${nv.x.toFixed(4)} ${nv.y.toFixed(4)} ${nv.z.toFixed(4)}`);
      }
    }
    const idx = geo.index;
    const triCount = idx ? idx.count : pos.count;
    for (let i = 0; i < triCount; i += 3) {
      const a = (idx ? idx.getX(i) : i) + vertOffset;
      const b = (idx ? idx.getX(i + 1) : i + 1) + vertOffset;
      const c = (idx ? idx.getX(i + 2) : i + 2) + vertOffset;
      if (norm) {
        const na = (idx ? idx.getX(i) : i) + normOffset;
        const nb = (idx ? idx.getX(i + 1) : i + 1) + normOffset;
        const nc = (idx ? idx.getX(i + 2) : i + 2) + normOffset;
        lines.push(`f ${a}//${na} ${b}//${nb} ${c}//${nc}`);
      } else {
        lines.push(`f ${a} ${b} ${c}`);
      }
    }
    vertOffset += pos.count;
    if (norm) normOffset += norm.count;
  };

  if (roomData?.terrainMesh) appendMesh(roomData.terrainMesh, 'Terrain');
  if (roomData?.objectsGroup) {
    let idx = 0;
    roomData.objectsGroup.traverse((child) => {
      if (child.isMesh) appendMesh(child, `Prop_${idx++}`);
    });
  }

  triggerFileDownload(`${slug}.obj`, lines.join('\n'), 'text/plain');
}
