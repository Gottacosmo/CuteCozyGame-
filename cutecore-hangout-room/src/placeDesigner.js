import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { createFurnitureByType, getFurnitureMeta, registerSeatsForItem } from './furnitureCatalog.js';
import { pbrMat, makeRealisticWaterMaterial, disposeObjectHierarchy } from './realisticMaterials.js';
import { buildDrivableCarRig, registerDrivableVehicle } from './vehicles.js';
import { buildPlaceBackdrop } from './terrainAndBackdrop.js';

export const TERRAIN_GRID = 44;
export const TERRAIN_SIZE = 92;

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

export const STUDIO_MATERIAL_PRESETS = [
  { id: 'plastic', label: 'Smooth Plastic', pbr: 'concrete', roughness: 0.42, metalness: 0.05 },
  { id: 'wood', label: 'Warm Wood', pbr: 'wood', roughness: 0.56, metalness: 0.04 },
  { id: 'marble', label: 'Polished Marble', pbr: 'marble', roughness: 0.18, metalness: 0.06 },
  { id: 'metal', label: 'Brushed Metal', pbr: 'metal', roughness: 0.24, metalness: 0.85 },
  { id: 'glass', label: 'Tinted Glass', pbr: 'marble', roughness: 0.06, metalness: 0.12, opacity: 0.42 },
  { id: 'neon', label: 'Neon Glow', pbr: 'concrete', roughness: 0.22, metalness: 0.05, emissive: 1.5 },
  { id: 'brick', label: 'Masonry Brick', pbr: 'brick', roughness: 0.78, metalness: 0.02 },
  { id: 'grass', label: 'Lush Foilage/Grass', pbr: 'grass', roughness: 0.86, metalness: 0.02 },
  { id: 'asphalt', label: 'Asphalt Road', pbr: 'asphalt', roughness: 0.84, metalness: 0.04 },
];

export const DESIGNER_PROPS = [
  // Build Primitives & Architecture
  { id: 'block', label: '🧱 Part Block', cat: 'build', defaultColor: '#ffb3d8', defaultBehavior: 'platform', defaultMat: 'plastic' },
  { id: 'wedge', label: '📐 Ramp Wedge', cat: 'build', defaultColor: '#9ce0ff', defaultBehavior: 'platform', defaultMat: 'plastic' },
  { id: 'cylinder', label: '⚪ Pillar Cylinder', cat: 'build', defaultColor: '#f5e4d8', defaultBehavior: 'platform', defaultMat: 'marble' },
  { id: 'sphere', label: '🔮 Orb Sphere', cat: 'build', defaultColor: '#cbb0ff', defaultBehavior: 'static', defaultMat: 'glass' },
  { id: 'floor_slab', label: '🟫 Floor Slab', cat: 'build', defaultColor: '#d9b589', defaultBehavior: 'platform', defaultMat: 'wood' },
  { id: 'wall', label: '🧱 House Wall', cat: 'build', defaultColor: '#f8dce6', defaultBehavior: 'platform', defaultMat: 'brick' },
  { id: 'window_wall', label: '🪟 Window Wall', cat: 'build', defaultColor: '#eef0f4', defaultBehavior: 'platform', defaultMat: 'concrete' },
  { id: 'doorway', label: '🚪 Doorway Frame', cat: 'build', defaultColor: '#f5e4d8', defaultBehavior: 'static', defaultMat: 'wood' },
  { id: 'stairs', label: '🪜 Walkable Stairs', cat: 'build', defaultColor: '#d9b589', defaultBehavior: 'platform', defaultMat: 'wood' },
  { id: 'roof_gable', label: '🔺 Gable Roof', cat: 'build', defaultColor: '#c46c8e', defaultBehavior: 'platform', defaultMat: 'wood' },
  { id: 'archway', label: '🏛️ Stone Archway', cat: 'build', defaultColor: '#f2ece1', defaultBehavior: 'static', defaultMat: 'marble' },
  { id: 'glass_panel', label: '🧊 Glass Panel', cat: 'build', defaultColor: '#a8e8ff', defaultBehavior: 'platform', defaultMat: 'glass' },
  { id: 'fence', label: '🚧 Picket Fence', cat: 'build', defaultColor: '#ffffff', defaultBehavior: 'static', defaultMat: 'wood' },

  // Drivable Vehicles
  { id: 'drivable_car', label: '🚗 Drivable Sedan', cat: 'vehicles', defaultColor: '#ff5eb8', defaultBehavior: 'drivable', defaultMat: 'metal' },
  { id: 'drivable_sport', label: '🏎️ Drivable Roadster', cat: 'vehicles', defaultColor: '#5ec8f2', defaultBehavior: 'drivable', defaultMat: 'metal' },

  // Gameplay & VFX
  { id: 'bounce_pad', label: '🟣 Bounce Pad', cat: 'gameplay', defaultColor: '#ff5eb8', defaultBehavior: 'bounce', defaultMat: 'neon' },
  { id: 'boost_strip', label: '⚡ Speed Boost', cat: 'gameplay', defaultColor: '#00e5ff', defaultBehavior: 'boost', defaultMat: 'neon' },
  { id: 'checkpoint_pad', label: '🏁 Checkpoint Pad', cat: 'gameplay', defaultColor: '#66f2b2', defaultBehavior: 'checkpoint', defaultMat: 'neon' },
  { id: 'hazard_block', label: '🔥 Lava Hazard', cat: 'gameplay', defaultColor: '#ff4242', defaultBehavior: 'hazard', defaultMat: 'neon' },
  { id: 'glow_crystal', label: '💎 Glow Crystal', cat: 'gameplay', defaultColor: '#66e8ff', defaultBehavior: 'static', defaultMat: 'neon' },
  { id: 'neon_ring', label: '⭕ Neon Ring Portal', cat: 'gameplay', defaultColor: '#ff71ce', defaultBehavior: 'static', defaultMat: 'neon' },

  // Nature & Landscape
  { id: 'sakura_tree', label: '🌸 Sakura Tree', cat: 'nature', defaultColor: '#ffb3d8', defaultBehavior: 'static', defaultMat: 'plastic' },
  { id: 'pine_tree', label: '🌲 Pine Tree', cat: 'nature', defaultColor: '#356947', defaultBehavior: 'static', defaultMat: 'plastic' },
  { id: 'palm_tree', label: '🌴 Palm Tree', cat: 'nature', defaultColor: '#4cb866', defaultBehavior: 'static', defaultMat: 'plastic' },
  { id: 'autumn_tree', label: '🍁 Autumn Tree', cat: 'nature', defaultColor: '#d9763d', defaultBehavior: 'static', defaultMat: 'plastic' },
  { id: 'boulder_rock', label: '🪨 Granite Boulder', cat: 'nature', defaultColor: '#888d96', defaultBehavior: 'platform', defaultMat: 'marble' },
  { id: 'bush_cluster', label: '🌿 Flowering Bush', cat: 'nature', defaultColor: '#5cb868', defaultBehavior: 'static', defaultMat: 'grass' },
  { id: 'pond_fountain', label: '⛲ Stone Fountain', cat: 'nature', defaultColor: '#ece6df', defaultBehavior: 'static', defaultMat: 'marble' },
  { id: 'campfire_pit', label: '🔥 Cozy Campfire', cat: 'nature', defaultColor: '#ff8a3d', defaultBehavior: 'static', defaultMat: 'wood' },

  // Houses & Furniture
  { id: 'cabin_house', label: '🏠 Cozy Walk-in Cottage', cat: 'furniture', defaultColor: '#ffe0ec', defaultBehavior: 'static', defaultMat: 'brick' },
  { id: 'modern_villa', label: '🏡 Modern Glass Villa', cat: 'furniture', defaultColor: '#eef0f4', defaultBehavior: 'static', defaultMat: 'plastic' },
  { id: 'lamp_post', label: '💡 Street Lamp', cat: 'furniture', defaultColor: '#ffe4a8', defaultBehavior: 'static', defaultMat: 'metal' },
  { id: 'park_bench', label: '🪑 Park Bench', cat: 'furniture', defaultColor: '#ff9ecb', defaultBehavior: 'static', defaultMat: 'wood' },
  { id: 'cafe_table', label: '☂️ Cafe Umbrella Set', cat: 'furniture', defaultColor: '#ff8ec7', defaultBehavior: 'static', defaultMat: 'marble' },
  { id: 'sofa_cream', label: '🛋️ Bouclé Sofa', cat: 'furniture', defaultColor: null, defaultBehavior: 'static', defaultMat: 'plastic' },
  { id: 'beanbag_blush', label: '🩷 Beanbag', cat: 'furniture', defaultColor: null, defaultBehavior: 'static', defaultMat: 'plastic' },
  { id: 'fireplace_cream', label: '🔥 Fireplace', cat: 'furniture', defaultColor: null, defaultBehavior: 'static', defaultMat: 'marble' },
  { id: 'diningtable_warm_oak', label: '🍽️ Dining Set', cat: 'furniture', defaultColor: null, defaultBehavior: 'static', defaultMat: 'wood' },
  { id: 'bobacounter_blush', label: '🧋 Cafe Counter', cat: 'furniture', defaultColor: null, defaultBehavior: 'static', defaultMat: 'marble' },
  { id: 'bookshelf_cream', label: '📚 Bookshelf', cat: 'furniture', defaultColor: null, defaultBehavior: 'static', defaultMat: 'wood' },
  { id: 'canopybed_blush', label: '🛏️ Canopy Bed', cat: 'furniture', defaultColor: null, defaultBehavior: 'static', defaultMat: 'wood' },
];

const CUSTOM_TEX_CACHE = new Map();
const CUSTOM_GEO_CACHE = new Map();
const objLoader = new OBJLoader();
const texLoader = new THREE.TextureLoader();

export function generateTerrainPreset(preset = 'hills', placeSpec = null) {
  const n = TERRAIN_GRID + 1;
  const count = n * n;
  const heights = new Array(count).fill(0);
  const colors = new Array(count * 3);
  const green = new THREE.Color('#8cd98e');
  const hillTint = new THREE.Color('#6db874');
  const sand = new THREE.Color('#ebd096');
  const rock = new THREE.Color('#8d93a1');
  const snow = new THREE.Color('#f4f9ff');
  const c = new THREE.Color();

  for (let iz = 0; iz < n; iz++) {
    for (let ix = 0; ix < n; ix++) {
      const idx = iz * n + ix;
      const nx = (ix / TERRAIN_GRID - 0.5) * 2;
      const nz = (iz / TERRAIN_GRID - 0.5) * 2;
      const dist = Math.hypot(nx, nz);
      let h = 0;

      if (preset === 'hills') {
        const ridge = dist > 0.52 ? (dist - 0.52) * 5.4 * (0.65 + 0.35 * Math.sin(nx * 5 + nz * 4)) : 0;
        const gentle = Math.sin(nx * 3.1) * Math.cos(nz * 2.8) * 1.15 * Math.min(1, dist * 1.3);
        h = ridge + gentle;
      } else if (preset === 'island') {
        const dome = Math.max(-2.6, 3.8 - dist * dist * 5.6 + Math.sin(nx * 5) * Math.cos(nz * 5) * 0.65);
        h = dome;
      } else if (preset === 'valley') {
        const wall = Math.pow(Math.abs(nx), 1.8) * 9.5 + Math.max(0, Math.sin(nz * 4) * 1.8);
        h = Math.max(-0.5, wall - 0.6);
      } else if (preset === 'crater') {
        const ring = Math.exp(-Math.pow((dist - 0.52) / 0.16, 2)) * 5.2;
        const basin = dist < 0.36 ? -1.4 * (1 - dist / 0.36) : 0;
        h = ring + basin + Math.sin(nx * 8) * Math.cos(nz * 8) * 0.25;
      } else if (preset === 'river') {
        const riverCurve = Math.sin(nz * 3.0) * 0.25;
        const riverDist = Math.abs(nx - riverCurve);
        h = riverDist < 0.16 ? -2.2 : (riverDist - 0.16) * 4.5 + Math.cos(nz * 4) * 0.6;
      } else if (preset === 'waterfall') {
        const cliff = nz < -0.1 ? 7.2 + Math.sin(nx * 4) * 1.1 : -1.5 + Math.cos(nx * 3) * 0.5;
        const chute = Math.abs(nx) < 0.18 && nz < -0.1 ? -2.4 : 0;
        h = cliff + chute;
      } else if (preset === 'caves') {
        const ridge = Math.sin(nx * 4.5) * Math.cos(nz * 4.5) * 4.2 + 2.5;
        const sink = dist < 0.28 ? -4.2 * (1 - dist / 0.28) : 0;
        h = ridge + sink;
      } else if (preset === 'biome_multi') {
        h = (nx * 4.2) + Math.sin(nz * 4) * 2.1 + Math.cos(nx * 6) * 0.8;
      } else {
        // flat
        h = 0;
      }

      heights[idx] = Number(h.toFixed(3));
      c.copy(green);
      if (h < 0.15) c.lerp(sand, 0.72);
      else if (h > 6.5) c.lerp(snow, 0.78);
      else if (h > 3.2) c.lerp(rock, 0.58);
      else if (h > 1.2) c.lerp(hillTint, 0.5);
      colors[idx * 3] = Number(c.r.toFixed(3));
      colors[idx * 3 + 1] = Number(c.g.toFixed(3));
      colors[idx * 3 + 2] = Number(c.b.toFixed(3));
    }
  }

  if (placeSpec) {
    placeSpec.heights = heights;
    placeSpec.colors = colors;
  }
  return { heights, colors };
}

export function createDefaultPlaceSpec(name = 'My Dream Place') {
  const { heights, colors } = generateTerrainPreset('hills');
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
      { uid: 'dp1', name: 'Cozy Cottage', kind: 'cabin_house', x: -8, yOffset: 0, z: -10, rotY: 0.25, scale: 1.0, color: '#ffe0ec', material: 'brick', collidable: true, castShadow: true },
      { uid: 'dp2', name: 'Sakura Blossom', kind: 'sakura_tree', x: 7, yOffset: 0, z: -9, rotY: 0.4, scale: 1.1, color: '#ffb3d8', collidable: true, castShadow: true },
      { uid: 'dp3', name: 'Bounce Pad', kind: 'bounce_pad', x: 5, yOffset: 0, z: 3, rotY: 0, scale: 1.0, color: '#ff5eb8', behavior: 'bounce', material: 'neon' },
      { uid: 'dp4', name: 'Cruiser Sedan', kind: 'drivable_car', x: -6, yOffset: 0, z: 6, rotY: 0.6, scale: 1.0, color: '#5ec8f2', behavior: 'drivable', castShadow: true },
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
    objects: Array.isArray(raw.objects)
      ? raw.objects.map((o) => ({
          rotX: 0,
          rotY: 0,
          rotZ: 0,
          scale: 1,
          yOffset: 0,
          collidable: true,
          castShadow: true,
          opacity: 1,
          ...o,
        }))
      : base.objects,
    uploadedModels: raw.uploadedModels && typeof raw.uploadedModels === 'object' ? { ...raw.uploadedModels } : {},
  };

  // Smoothly resample legacy 36x36 heightmaps up to 44x44 if loading older saves!
  const rawGrid = Number(raw.gridSize) || 0;
  const rawLen = Array.isArray(raw.heights) ? raw.heights.length : 0;
  if (rawLen === count) {
    out.heights = raw.heights.slice();
    out.colors = Array.isArray(raw.colors) && raw.colors.length === count * 3 ? raw.colors.slice() : base.colors;
  } else if (rawGrid > 2 && rawLen === (rawGrid + 1) * (rawGrid + 1)) {
    const srcN = rawGrid + 1;
    const hOut = new Array(count).fill(0);
    const cOut = new Array(count * 3).fill(0.7);
    for (let iz = 0; iz < n; iz++) {
      for (let ix = 0; ix < n; ix++) {
        const sx = Math.min(srcN - 1, Math.round((ix / TERRAIN_GRID) * rawGrid));
        const sz = Math.min(srcN - 1, Math.round((iz / TERRAIN_GRID) * rawGrid));
        const sIdx = sz * srcN + sx;
        const dIdx = iz * n + ix;
        hOut[dIdx] = raw.heights[sIdx] || 0;
        if (Array.isArray(raw.colors) && raw.colors.length >= (sIdx + 1) * 3) {
          cOut[dIdx * 3] = raw.colors[sIdx * 3];
          cOut[dIdx * 3 + 1] = raw.colors[sIdx * 3 + 1];
          cOut[dIdx * 3 + 2] = raw.colors[sIdx * 3 + 2];
        }
      }
    }
    out.heights = hOut;
    out.colors = cOut;
  } else {
    out.heights = base.heights;
    out.colors = base.colors;
  }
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

function makePropMaterial(objSpec, fallbackColor, defaultPreset = 'plastic') {
  const matId = objSpec.material || defaultPreset;
  const preset = STUDIO_MATERIAL_PRESETS.find((m) => m.id === matId) || STUDIO_MATERIAL_PRESETS[0];
  const color = objSpec.color || fallbackColor || '#ffffff';
  const roughness = objSpec.roughness !== undefined ? Number(objSpec.roughness) : preset.roughness;
  const metalness = objSpec.metalness !== undefined ? Number(objSpec.metalness) : preset.metalness;
  const opacity = objSpec.opacity !== undefined ? Number(objSpec.opacity) : (preset.opacity ?? 1.0);
  const transparent = opacity < 0.99;

  if (matId === 'neon') {
    return new THREE.MeshStandardMaterial({
      color,
      emissive: color,
      emissiveIntensity: preset.emissive || 1.45,
      roughness,
      metalness,
      transparent,
      opacity,
    });
  }

  return pbrMat(preset.pbr, color, {
    roughness,
    metalness,
    transparent,
    opacity,
    repX: 1,
    repY: 1,
  });
}

function applyNonUniformScale(mesh, objSpec) {
  const uni = THREE.MathUtils.clamp(Number(objSpec.scale) || 1.0, 0.1, 12);
  const sx = THREE.MathUtils.clamp(Number(objSpec.scaleX) || uni, 0.1, 20);
  const sy = THREE.MathUtils.clamp(Number(objSpec.scaleY) || uni, 0.1, 20);
  const sz = THREE.MathUtils.clamp(Number(objSpec.scaleZ) || uni, 0.1, 20);
  mesh.scale.set(sx, sy, sz);
  return { sx, sy, sz };
}

function createPropMesh(objSpec, placeSpec) {
  const kind = objSpec.kind || 'block';
  const meta = DESIGNER_PROPS.find((p) => p.id === kind);
  const tintColor = objSpec.color || meta?.defaultColor || null;
  const castShadow = objSpec.castShadow !== false;
  const collidable = objSpec.collidable !== false;
  const behavior = objSpec.behavior && objSpec.behavior !== 'auto'
    ? objSpec.behavior
    : (meta?.defaultBehavior || 'static');

  if (kind === 'drivable_car' || kind === 'drivable_sport') {
    const rig = buildDrivableCarRig({
      color: tintColor || (kind === 'drivable_sport' ? '#5ec8f2' : '#ff5eb8'),
      label: objSpec.name || (kind === 'drivable_sport' ? 'Studio Roadster' : 'Studio Sedan'),
      isSport: kind === 'drivable_sport',
    });
    const { sx, sz } = applyNonUniformScale(rig.group, objSpec);
    return {
      mesh: rig.group,
      radius: 1.9 * Math.max(sx, sz),
      drivableRig: rig,
      behavior: 'drivable',
    };
  }

  if (kind === 'custom_obj') {
    const modelDef = placeSpec.uploadedModels && placeSpec.uploadedModels[objSpec.modelId];
    const g = new THREE.Group();
    if (!modelDef || !modelDef.objText) {
      const ph = new THREE.Mesh(new THREE.BoxGeometry(1.5, 1.5, 1.5), makePropMaterial(objSpec, '#cccccc'));
      ph.position.y = 0.75;
      g.add(ph);
      applyNonUniformScale(g, objSpec);
      return { mesh: g, radius: 1.0, behavior };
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
        color: objSpec.color || '#ffffff',
        map: tex || null,
        roughness: objSpec.roughness ?? 0.5,
        metalness: objSpec.metalness ?? 0.05,
        side: THREE.DoubleSide,
      });
      child.castShadow = castShadow;
      child.receiveShadow = true;
    });
    g.add(parsedClone);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 1.15 * Math.max(sx, sz) : 0, behavior };
  }

  // Furniture props from furnitureCatalog.js
  if (
    kind.startsWith('sofa_') ||
    kind.startsWith('beanbag_') ||
    kind.startsWith('fireplace_') ||
    kind.startsWith('diningtable_') ||
    kind.startsWith('bobacounter_') ||
    kind.startsWith('bookshelf_') ||
    kind.startsWith('canopybed_')
  ) {
    const f = createFurnitureByType(kind);
    if (objSpec.color || objSpec.material) {
      f.traverse((c) => {
        if (c.isMesh && c.material && c.material.color) {
          c.material = c.material.clone();
          if (objSpec.color) c.material.color.lerp(new THREE.Color(objSpec.color), 0.55);
          if (objSpec.opacity !== undefined && objSpec.opacity < 0.99) {
            c.material.transparent = true;
            c.material.opacity = objSpec.opacity;
          }
          c.castShadow = castShadow;
        }
      });
    }
    const { sx, sz } = applyNonUniformScale(f, objSpec);
    const fMeta = getFurnitureMeta(kind);
    return { mesh: f, radius: collidable ? (fMeta.radius || 0.8) * Math.max(sx, sz) : 0, furnitureType: kind, behavior };
  }

  const g = new THREE.Group();
  const sMat = (c, r = 0.6) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0.05 });
  const customMat = makePropMaterial(objSpec, tintColor, meta?.defaultMat || 'plastic');

  // Building Primitives & Architecture
  if (kind === 'block' || kind === 'floor_slab' || kind === 'glass_panel') {
    const dims = kind === 'floor_slab' ? [4.0, 0.35, 4.0] : kind === 'glass_panel' ? [3.2, 2.6, 0.16] : [2.0, 2.0, 2.0];
    const m = new THREE.Mesh(new RoundedBoxGeometry(dims[0], dims[1], dims[2], 2, 0.04), customMat);
    m.position.y = dims[1] / 2;
    m.castShadow = castShadow;
    m.receiveShadow = true;
    g.add(m);
    const { sx, sy, sz } = applyNonUniformScale(g, objSpec);
    return {
      mesh: g,
      radius: 0,
      boxHalf: collidable ? { hw: (dims[0] * sx) / 2, hd: (dims[2] * sz) / 2, h: dims[1] * sy } : null,
      behavior,
    };
  }

  if (kind === 'wedge') {
    const shape = new THREE.Shape();
    shape.moveTo(-1, 0);
    shape.lineTo(1, 0);
    shape.lineTo(1, 2);
    shape.closePath();
    const geo = new THREE.ExtrudeGeometry(shape, { depth: 2, bevelEnabled: false });
    geo.translate(0, 0, -1);
    const m = new THREE.Mesh(geo, customMat);
    m.castShadow = castShadow;
    m.receiveShadow = true;
    g.add(m);
    const { sx, sy, sz } = applyNonUniformScale(g, objSpec);
    return {
      mesh: g,
      radius: 0,
      boxHalf: collidable ? { hw: sx, hd: sz, h: 1.4 * sy } : null,
      behavior,
    };
  }

  if (kind === 'cylinder') {
    const m = new THREE.Mesh(new THREE.CylinderGeometry(0.9, 0.9, 3.0, 18), customMat);
    m.position.y = 1.5;
    m.castShadow = castShadow;
    m.receiveShadow = true;
    g.add(m);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 0.9 * Math.max(sx, sz) : 0, behavior };
  }

  if (kind === 'sphere') {
    const m = new THREE.Mesh(new THREE.SphereGeometry(1.15, 18, 14), customMat);
    m.position.y = 1.15;
    m.castShadow = castShadow;
    g.add(m);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 1.15 * Math.max(sx, sz) : 0, behavior };
  }

  if (kind === 'wall' || kind === 'window_wall') {
    const m = new THREE.Mesh(new RoundedBoxGeometry(4.0, 3.2, 0.34, 2, 0.03), customMat);
    m.position.y = 1.6;
    m.castShadow = castShadow;
    m.receiveShadow = true;
    g.add(m);
    if (kind === 'window_wall') {
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.9, 1.45, 0.38),
        new THREE.MeshPhysicalMaterial({ color: '#cceeff', transparent: true, opacity: 0.42, roughness: 0.06 })
      );
      glass.position.y = 1.75;
      g.add(glass);
    }
    const { sx, sy, sz } = applyNonUniformScale(g, objSpec);
    return {
      mesh: g,
      radius: 0,
      boxHalf: collidable ? { hw: 2.0 * sx, hd: 0.2 * sz, h: 3.2 * sy } : null,
      behavior,
    };
  }

  if (kind === 'doorway') {
    const jambL = new THREE.Mesh(new THREE.BoxGeometry(0.9, 3.2, 0.34), customMat);
    jambL.position.set(-1.55, 1.6, 0);
    const jambR = jambL.clone();
    jambR.position.x = 1.55;
    const lintel = new THREE.Mesh(new THREE.BoxGeometry(4.0, 0.85, 0.34), customMat);
    lintel.position.set(0, 2.78, 0);
    [jambL, jambR, lintel].forEach((m) => { m.castShadow = castShadow; m.receiveShadow = true; });
    g.add(jambL, jambR, lintel);
    applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: 0, behavior: 'static' };
  }

  if (kind === 'stairs') {
    for (let i = 0; i < 6; i++) {
      const step = new THREE.Mesh(new THREE.BoxGeometry(2.6, 0.32, 0.52), customMat);
      step.position.set(0, 0.16 + i * 0.32, 1.25 - i * 0.5);
      step.castShadow = castShadow;
      step.receiveShadow = true;
      g.add(step);
    }
    const { sx, sy, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: 0, boxHalf: collidable ? { hw: 1.3 * sx, hd: 1.5 * sz, h: 1.9 * sy } : null, behavior: 'platform' };
  }

  if (kind === 'roof_gable') {
    const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 2.1, 4), customMat);
    roof.rotation.y = Math.PI / 4;
    roof.position.y = 1.05;
    roof.castShadow = castShadow;
    g.add(roof);
    const { sx, sy, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: 0, boxHalf: collidable ? { hw: 2.4 * sx, hd: 2.4 * sz, h: 1.8 * sy } : null, behavior };
  }

  if (kind === 'archway') {
    const p1 = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.34, 3.0, 10), customMat);
    p1.position.set(-1.8, 1.5, 0);
    const p2 = p1.clone(); p2.position.x = 1.8;
    const arch = new THREE.Mesh(new THREE.TorusGeometry(1.8, 0.28, 10, 24, Math.PI), customMat);
    arch.position.y = 3.0;
    g.add(p1, p2, arch);
    applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: 0, behavior: 'static' };
  }

  if (kind === 'fence') {
    const rail1 = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.12, 0.08), customMat);
    rail1.position.y = 0.85;
    const rail2 = rail1.clone(); rail2.position.y = 0.35;
    g.add(rail1, rail2);
    for (let px = -1.4; px <= 1.41; px += 0.56) {
      const picket = new THREE.Mesh(new RoundedBoxGeometry(0.22, 1.15, 0.08, 1, 0.02), customMat);
      picket.position.set(px, 0.58, 0);
      picket.castShadow = castShadow;
      g.add(picket);
    }
    const { sx, sy, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: 0, boxHalf: collidable ? { hw: 1.7 * sx, hd: 0.25 * sz, h: 1.2 * sy } : null, behavior };
  }

  // Gameplay & Interactive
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
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: 0, behavior: 'bounce', bounceRadius: 1.55 * Math.max(sx, sz) };
  }

  if (kind === 'boost_strip') {
    const col = tintColor || '#00e5ff';
    const base = new THREE.Mesh(new RoundedBoxGeometry(2.6, 0.12, 6.0, 2, 0.03), sMat('#181c2e', 0.4));
    base.position.y = 0.06;
    const glow = new THREE.Mesh(new THREE.BoxGeometry(2.0, 0.05, 5.2), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.8 }));
    glow.position.y = 0.14;
    g.add(base, glow);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: 0, behavior: 'boost', boxHalf: { hw: 1.3 * sx, hd: 3.0 * sz, h: 0.2 } };
  }

  if (kind === 'checkpoint_pad') {
    const col = tintColor || '#66f2b2';
    const base = new THREE.Mesh(new THREE.CylinderGeometry(1.4, 1.5, 0.16, 16), sMat('#ffffff', 0.35));
    base.position.y = 0.08;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 2.4, 8), sMat('#cfd5e2', 0.3));
    pole.position.set(0.95, 1.2, 0);
    const flag = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.58, 0.06), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.9 }));
    flag.position.set(1.45, 2.05, 0);
    g.add(base, pole, flag);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: 0, behavior: 'checkpoint', boxHalf: { hw: 1.45 * sx, hd: 1.45 * sz, h: 0.2 } };
  }

  if (kind === 'hazard_block') {
    const col = tintColor || '#ff4242';
    const m = new THREE.Mesh(
      new RoundedBoxGeometry(2.8, 0.45, 2.8, 2, 0.06),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.45, roughness: 0.3 })
    );
    m.position.y = 0.225;
    g.add(m);
    const { sx, sy, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: 0, behavior: 'hazard', boxHalf: { hw: 1.4 * sx, hd: 1.4 * sz, h: 0.45 * sy } };
  }

  if (kind === 'glow_crystal') {
    const col = tintColor || '#66e8ff';
    const cMat = new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.1, roughness: 0.2 });
    const spire = new THREE.Mesh(new THREE.OctahedronGeometry(0.95, 0), cMat);
    spire.scale.set(0.8, 1.7, 0.8);
    spire.position.y = 1.4;
    const sub = new THREE.Mesh(new THREE.OctahedronGeometry(0.55, 0), cMat);
    sub.position.set(0.65, 0.6, 0.4);
    g.add(spire, sub);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 0.85 * Math.max(sx, sz) : 0, behavior };
  }

  if (kind === 'neon_ring') {
    const col = tintColor || '#ff71ce';
    const torus = new THREE.Mesh(new THREE.TorusGeometry(2.1, 0.16, 12, 28), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.7 }));
    torus.position.y = 2.3;
    const base = new THREE.Mesh(new RoundedBoxGeometry(3.2, 0.26, 1.1, 2, 0.05), sMat('#222638', 0.4));
    base.position.y = 0.13;
    g.add(torus, base);
    applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: 0, behavior };
  }

  // Trees & Nature
  if (kind === 'sakura_tree' || kind === 'pine_tree' || kind === 'palm_tree' || kind === 'autumn_tree') {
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
        cone.castShadow = castShadow;
        g.add(cone);
      });
    } else {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.32, 2.5, 8), sMat('#785243', 0.8));
      trunk.position.y = 1.25;
      const leafCol = tintColor || (kind === 'autumn_tree' ? '#d9763d' : '#ffb3d8');
      const crown = new THREE.Mesh(new THREE.SphereGeometry(1.7, 12, 10), sMat(leafCol, 0.68));
      crown.position.y = 3.2;
      crown.castShadow = castShadow;
      g.add(trunk, crown);
    }
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 0.65 * Math.max(sx, sz) : 0, behavior };
  }

  if (kind === 'boulder_rock' || kind === 'bush_cluster') {
    const isRock = kind === 'boulder_rock';
    const rock = new THREE.Mesh(new THREE.DodecahedronGeometry(1.15, isRock ? 0 : 1), makePropMaterial(objSpec, isRock ? '#888d96' : '#5cb868', isRock ? 'marble' : 'grass'));
    rock.scale.set(1.25, 0.8, 1.1);
    rock.position.y = 0.65;
    rock.castShadow = castShadow;
    g.add(rock);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 1.1 * Math.max(sx, sz) : 0, behavior };
  }

  if (kind === 'pond_fountain') {
    const rim = new THREE.Mesh(new THREE.CylinderGeometry(2.2, 2.4, 0.48, 16), customMat);
    rim.position.y = 0.24;
    const pool = new THREE.Mesh(new THREE.CylinderGeometry(1.9, 1.9, 0.14, 16), new THREE.MeshPhysicalMaterial({ color: '#5cd4ee', transparent: true, opacity: 0.8, roughness: 0.08 }));
    pool.position.y = 0.34;
    const spire = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.42, 1.4, 12), customMat);
    spire.position.y = 0.9;
    g.add(rim, pool, spire);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 2.2 * Math.max(sx, sz) : 0, behavior };
  }

  if (kind === 'campfire_pit') {
    const ring = new THREE.Mesh(new THREE.TorusGeometry(0.85, 0.2, 8, 12), sMat('#757a85', 0.85));
    ring.rotation.x = Math.PI / 2;
    ring.position.y = 0.18;
    const flame = new THREE.Mesh(new THREE.ConeGeometry(0.55, 1.2, 8), new THREE.MeshStandardMaterial({ color: tintColor || '#ff8a3d', emissive: '#ff6622', emissiveIntensity: 1.8 }));
    flame.position.y = 0.65;
    g.add(ring, flame);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 0.9 * Math.max(sx, sz) : 0, behavior };
  }

  if (kind === 'cabin_house' || kind === 'modern_villa') {
    const isModern = kind === 'modern_villa';
    const walls = new THREE.Mesh(new RoundedBoxGeometry(5.6, 3.6, 4.8, 2, 0.08), customMat);
    walls.position.y = 1.8;
    walls.castShadow = castShadow;
    const roof = isModern
      ? new THREE.Mesh(new RoundedBoxGeometry(6.2, 0.36, 5.4, 2, 0.04), sMat('#2d313c', 0.4))
      : new THREE.Mesh(new THREE.ConeGeometry(4.4, 2.2, 4), sMat('#d65a88', 0.5));
    if (!isModern) roof.rotation.y = Math.PI / 4;
    roof.position.y = isModern ? 3.78 : 4.7;
    const door = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.1, 0.14), sMat('#8c5a3c', 0.6));
    door.position.set(0, 1.05, 2.42);
    const winL = new THREE.Mesh(new THREE.BoxGeometry(1.25, 1.15, 0.12), new THREE.MeshPhysicalMaterial({ color: '#cceeff', emissive: '#fff0c4', emissiveIntensity: 0.4, roughness: 0.1 }));
    winL.position.set(-1.65, 2.0, 2.42);
    const winR = winL.clone(); winR.position.x = 1.65;
    g.add(walls, roof, door, winL, winR);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 2.9 * Math.max(sx, sz) : 0, behavior };
  }

  if (kind === 'park_bench') {
    const seat = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.14, 0.72, 2, 0.04), customMat);
    seat.position.y = 0.48;
    const back = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.52, 0.12, 2, 0.04), customMat);
    back.position.set(0, 0.82, -0.3);
    [-0.85, 0.85].forEach((lx) => {
      const leg = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.46, 0.62), sMat('#363842', 0.4));
      leg.position.set(lx, 0.23, 0);
      g.add(leg);
    });
    g.add(seat, back);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 0.9 * Math.max(sx, sz) : 0, behavior };
  }

  if (kind === 'cafe_table') {
    const top = new THREE.Mesh(new THREE.CylinderGeometry(0.75, 0.75, 0.08, 16), sMat('#faf6f2', 0.2));
    top.position.y = 0.78;
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.06, 2.8, 8), sMat('#282b33', 0.4));
    pole.position.y = 1.4;
    const canopy = new THREE.Mesh(new THREE.ConeGeometry(1.6, 0.55, 8), customMat);
    canopy.position.y = 2.85;
    g.add(top, pole, canopy);
    const { sx, sz } = applyNonUniformScale(g, objSpec);
    return { mesh: g, radius: collidable ? 0.95 * Math.max(sx, sz) : 0, behavior };
  }

  // lamp_post default
  const col = tintColor || '#ffe4a8';
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 3.6, 8), sMat('#363842', 0.4));
  pole.position.y = 1.8;
  const bulb = new THREE.Mesh(new THREE.SphereGeometry(0.28, 12, 10), new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.8 }));
  bulb.position.y = 3.75;
  g.add(pole, bulb);
  const { sx, sz } = applyNonUniformScale(g, objSpec);
  return { mesh: g, radius: collidable ? 0.35 * Math.max(sx, sz) : 0, behavior };
}

export function createPreviewPropMesh(objSpec, placeSpec) {
  const built = createPropMesh(objSpec, placeSpec);
  built.mesh.traverse((c) => {
    if (c.isMesh && c.material) {
      c.material = c.material.clone();
      c.material.transparent = true;
      c.material.opacity = Math.min(c.material.opacity ?? 1, 0.55);
      c.castShadow = false;
    }
  });
  return built.mesh;
}

export function buildCustomPlace(scene, rawSpec) {
  const placeSpec = normalizePlaceSpec(rawSpec);
  const group = new THREE.Group();
  group.name = `CustomPlace_${placeSpec.id || 'draft'}`;
  scene.add(group);

  const n = placeSpec.gridSize + 1;
  const half = placeSpec.size / 2;

  // Dynamic vertex-colored PBR Terrain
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
    bumpScale: 0.034,
    repX: 20,
    repY: 20,
  });
  const terrainMesh = new THREE.Mesh(terrainGeo, terrainMat);
  terrainMesh.receiveShadow = true;
  terrainMesh.castShadow = true;
  group.add(terrainMesh);

  // Add subtle distant 3D scenic backdrop ring around custom studio places too!
  const animatedObjects = [];
  const backdropPlace = {
    id: placeSpec.skyPreset === 'nordic' ? 'nordic_pine' : placeSpec.skyPreset === 'cyberpunk' ? 'cyberpunk_city' : placeSpec.skyPreset === 'cairo' ? 'cairo_oasis' : 'sakura_pond',
    waterColor: placeSpec.waterEnabled ? placeSpec.waterColor : null,
  };
  buildPlaceBackdrop(group, backdropPlace, animatedObjects);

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

  // Placed Objects + Seats + Colliders + Platforms + Vehicles
  const objectsGroup = new THREE.Group();
  group.add(objectsGroup);

  const seats = [];
  const colliders = [];
  const boxColliders = [];
  const platforms = [];
  const actionZones = [];
  const vehicles = [];
  const objectMeshMap = new Map();
  let selectedUid = null;

  const selRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 1.35, 28),
    new THREE.MeshBasicMaterial({ color: '#ff3e96', side: THREE.DoubleSide })
  );
  selRing.rotation.x = -Math.PI / 2;
  selRing.visible = false;
  group.add(selRing);

  const channelDoorRefs = new Map();
  let studioScoreCount = 0;
  let studioChallengeStartMs = null;

  function rebuildObjects() {
    while (objectsGroup.children.length > 0) objectsGroup.remove(objectsGroup.children[0]);
    objectMeshMap.clear();
    channelDoorRefs.clear();
    seats.length = 0;
    colliders.length = 0;
    boxColliders.length = 0;
    platforms.length = 0;
    actionZones.length = 0;
    vehicles.length = 0;
    selRing.visible = false;

    for (const objSpec of placeSpec.objects) {
      if (objSpec.hidden) continue;
      const groundY = sampleTerrainHeight(placeSpec, objSpec.x, objSpec.z);
      const y = groundY + (Number(objSpec.yOffset) || 0);
      const built = createPropMesh(objSpec, placeSpec);
      built.mesh.position.set(objSpec.x, y, objSpec.z);
      built.mesh.rotation.set(
        Number(objSpec.rotX) || 0,
        Number(objSpec.rotY) || 0,
        Number(objSpec.rotZ) || 0,
        'YXZ'
      );
      built.mesh.traverse((c) => {
        c.userData.placeObjectUid = objSpec.uid;
      });
      built.mesh.userData.placeObjectUid = objSpec.uid;
      objectsGroup.add(built.mesh);
      objectMeshMap.set(objSpec.uid, built.mesh);

      if (built.drivableRig) {
        const collider = { x: objSpec.x, z: objSpec.z, radius: built.radius || 1.9 };
        colliders.push(collider);
        registerDrivableVehicle({ vehicles, actionZones }, built.drivableRig, {
          x: objSpec.x,
          z: objSpec.z,
          rotY: Number(objSpec.rotY) || 0,
          collider,
          baseY: y,
        });
      } else if (built.radius > 0) {
        colliders.push({ x: objSpec.x, z: objSpec.z, radius: built.radius });
      }

      if (built.boxHalf && objSpec.collidable !== false) {
        const boxEntry = {
          x: objSpec.x,
          z: objSpec.z,
          hw: built.boxHalf.hw,
          hd: built.boxHalf.hd,
          rotY: Number(objSpec.rotY) || 0,
          bottomY: y,
          topY: y + built.boxHalf.h,
        };
        boxColliders.push(boxEntry);
        if (built.behavior === 'door') {
          const ch = String(objSpec.channel || 'ch1');
          if (!channelDoorRefs.has(ch)) channelDoorRefs.set(ch, []);
          channelDoorRefs.get(ch).push({ mesh: built.mesh, baseY: y, boxEntry, opened: false });
        }
        if (built.behavior === 'platform' || built.behavior === 'boost' || built.behavior === 'hazard' || built.behavior === 'checkpoint') {
          platforms.push({
            x: objSpec.x,
            y: y + built.boxHalf.h,
            z: objSpec.z,
            hw: built.boxHalf.hw,
            hd: built.boxHalf.hd,
            rotY: Number(objSpec.rotY) || 0,
            active: true,
            boost: built.behavior === 'boost',
            hazard: built.behavior === 'hazard',
            checkpointIndex: built.behavior === 'checkpoint' ? 1 : null,
          });
        }
      } else if (built.behavior === 'door') {
        const ch = String(objSpec.channel || 'ch1');
        if (!channelDoorRefs.has(ch)) channelDoorRefs.set(ch, []);
        channelDoorRefs.get(ch).push({ mesh: built.mesh, baseY: y, boxEntry: null, opened: false });
      }

      if (built.behavior === 'switch' || built.behavior === 'trigger_zone') {
        const ch = String(objSpec.channel || 'ch1');
        actionZones.push({
          id: `logic_${objSpec.uid}`,
          x: objSpec.x,
          z: objSpec.z,
          radius: 2.6,
          kind: 'studio_logic',
          label: built.behavior === 'switch' ? `🔘 Toggle Switch [${ch}]` : `⚡ Activate Trigger [${ch}]`,
          cooldownSec: 0.6,
          lastUsedAt: -999999,
          onTrigger: () => {
            const doors = channelDoorRefs.get(ch) || [];
            doors.forEach((d) => {
              d.opened = !d.opened;
              d.mesh.position.y = d.opened ? d.baseY + 4.2 : d.baseY;
              if (d.boxEntry) d.boxEntry.bottomY = d.opened ? d.baseY + 99 : d.baseY;
            });
            studioChallengeStartMs = studioChallengeStartMs || performance.now();
            return {
              toast: doors.length ? `🔓 Channel [${ch}] toggled (${doors.length} door(s))!` : `⚡ Triggered logic channel [${ch}]!`,
              sfx: 'checkpoint',
            };
          },
        });
      } else if (built.behavior === 'score_coin') {
        actionZones.push({
          id: `score_${objSpec.uid}`,
          x: objSpec.x,
          z: objSpec.z,
          radius: 2.2,
          kind: 'studio_logic',
          label: `🪙 Collect Score Orb (+10 Pts)`,
          cooldownSec: 15,
          lastUsedAt: -999999,
          onTrigger: () => {
            studioScoreCount += 10;
            return { toast: `🪙 Score: ${studioScoreCount} pts (+1 ★)!`, rewardStars: 1, sfx: 'pop' };
          },
        });
      } else if (built.behavior === 'timer_goal') {
        actionZones.push({
          id: `goal_${objSpec.uid}`,
          x: objSpec.x,
          z: objSpec.z,
          radius: 2.6,
          kind: 'studio_logic',
          label: `⏱️ Finish Quest / Timer Goal`,
          cooldownSec: 8,
          lastUsedAt: -999999,
          onTrigger: () => {
            const elapsedSec = studioChallengeStartMs ? ((performance.now() - studioChallengeStartMs) / 1000).toFixed(1) : '0.0';
            studioChallengeStartMs = null;
            return { toast: `🏁 Quest Complete in ${elapsedSec}s! Final Score: ${studioScoreCount} (+3 ★)`, rewardStars: 3, sfx: 'win' };
          },
        });
      } else if (built.behavior === 'npc_quest') {
        const msg = objSpec.channel || 'Welcome! Explore this custom creation!';
        actionZones.push({
          id: `npc_${objSpec.uid}`,
          x: objSpec.x,
          z: objSpec.z,
          radius: 2.8,
          kind: 'studio_logic',
          label: `💬 Talk to ${objSpec.name || 'NPC'} (+3 ★)`,
          cooldownSec: 12,
          lastUsedAt: -999999,
          onTrigger: () => ({ toast: `💬 ${objSpec.name || 'NPC'}: "${msg}" (+3 ★)`, rewardStars: 3, pose: true, sfx: 'checkpoint' }),
        });
      } else if ((built.behavior === 'boat' || built.behavior === 'plane') && !built.drivableRig) {
        const craftCol = { x: objSpec.x, z: objSpec.z, radius: 1.9 };
        colliders.push(craftCol);
        const craftGroup = new THREE.Group();
        const cloneVisual = built.mesh.clone();
        cloneVisual.position.set(0, 0.25, 0);
        craftGroup.add(cloneVisual);
        group.add(craftGroup);
        registerDrivableVehicle({ vehicles, actionZones }, {
          group: craftGroup,
          label: built.behavior === 'boat' ? `⛵ ${objSpec.name || 'Custom Boat'}` : `✈️ ${objSpec.name || 'Jet Craft'}`,
          frontPivots: [],
          wheelSpinMeshes: [],
          headLights: [],
          tailLights: [],
          driverSeatLocal: new THREE.Vector3(0, built.behavior === 'plane' ? 1.1 : 0.7, 0),
        }, { x: objSpec.x, z: objSpec.z, rotY: Number(objSpec.rotY) || 0, collider: craftCol, baseY: y });
      }

      if (built.behavior === 'bounce') {
        platforms.push({
          x: objSpec.x,
          y: y + 0.28,
          z: objSpec.z,
          hw: built.bounceRadius || 1.6,
          hd: built.bounceRadius || 1.6,
          active: true,
          bounce: true,
          bounceVel: 12.2,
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
    if (obj && !obj.hidden) {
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
          placeSpec.heights[idx] = THREE.MathUtils.clamp(placeSpec.heights[idx] + strength * falloff * 0.55, -8, 22);
        } else if (mode === 'lower') {
          placeSpec.heights[idx] = THREE.MathUtils.clamp(placeSpec.heights[idx] - strength * falloff * 0.55, -8, 22);
        } else if (mode === 'noise') {
          const bump = Math.sin(vx * 0.7 + vz * 0.5) * Math.cos(vx * 0.4 - vz * 0.8);
          placeSpec.heights[idx] = THREE.MathUtils.clamp(placeSpec.heights[idx] + bump * strength * falloff * 0.65, -8, 22);
        } else if (mode === 'flatten') {
          placeSpec.heights[idx] += (avgH - placeSpec.heights[idx]) * Math.min(1, falloff * strength * 0.65);
        } else if (mode === 'smooth') {
          placeSpec.heights[idx] += (avgH - placeSpec.heights[idx]) * Math.min(1, falloff * strength * 0.38);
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
    waterMesh,
    objectsGroup,
    objectMeshMap,
    seats,
    colliders,
    boxColliders,
    platforms,
    fishingSpots: [],
    groceryZones: [],
    apartmentZones: [],
    actionZones,
    vehicles,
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
      for (const fn of animatedObjects) fn(elapsed);
      if (waterMesh.visible) {
        waterMesh.position.y = Number(placeSpec.waterHeight ?? -0.35) + Math.sin(elapsed * 1.6) * 0.025;
        if (waterBump) {
          waterBump.offset.x = elapsed * 0.035;
          waterBump.offset.y = elapsed * 0.022;
        }
      }
    },
    dispose() {
      disposeObjectHierarchy(group);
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
  const lines = [`# Exported from CozyVerse Studio Pro: ${placeSpec.name || 'Custom Place'}`];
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
