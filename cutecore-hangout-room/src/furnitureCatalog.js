import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

// Cached procedural PBR textures so every piece looks realistic & loads fast
const texCache = new Map();

function getWoodTexture(baseHex, grainHex) {
  const key = `wood_${baseHex}_${grainHex}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = grainHex;
  ctx.globalAlpha = 0.25;
  for (let i = 0; i < 42; i++) {
    ctx.lineWidth = 1 + (i % 3);
    ctx.beginPath();
    const y = (i / 42) * 256;
    ctx.moveTo(0, y);
    ctx.bezierCurveTo(80, y + Math.sin(i) * 8, 170, y - Math.cos(i) * 8, 256, y);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

function getFabricTexture(baseHex) {
  const key = `fab_${baseHex}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = 128;
  c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 128, 128);
  ctx.fillStyle = 'rgba(255,255,255,0.08)';
  for (let y = 0; y < 128; y += 4) {
    ctx.fillRect(0, y, 128, 1);
  }
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  for (let x = 0; x < 128; x += 4) {
    ctx.fillRect(x, 0, 1, 128);
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(3, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

function getMarbleTexture(baseHex, veinHex) {
  const key = `marble_${baseHex}_${veinHex}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, 256, 256);
  ctx.strokeStyle = veinHex;
  ctx.globalAlpha = 0.28;
  for (let i = 0; i < 10; i++) {
    ctx.lineWidth = 1.5 + (i % 2);
    ctx.beginPath();
    ctx.moveTo((i * 37) % 256, 0);
    ctx.bezierCurveTo(60 + i * 15, 90, 180 - i * 10, 170, (i * 53 + 90) % 256, 256);
    ctx.stroke();
  }
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

function getRugPatternTexture(mainHex, accentHex, trimHex) {
  const key = `rug_${mainHex}_${accentHex}_${trimHex}`;
  if (texCache.has(key)) return texCache.get(key);
  const c = document.createElement('canvas');
  c.width = 256;
  c.height = 256;
  const ctx = c.getContext('2d');
  ctx.fillStyle = mainHex;
  ctx.fillRect(0, 0, 256, 256);

  ctx.strokeStyle = trimHex;
  ctx.lineWidth = 12;
  ctx.beginPath();
  ctx.arc(128, 128, 108, 0, Math.PI * 2);
  ctx.stroke();

  ctx.strokeStyle = accentHex;
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.arc(128, 128, 86, 0, Math.PI * 2);
  ctx.stroke();

  // Woven diamond/star medallion
  ctx.fillStyle = accentHex;
  ctx.globalAlpha = 0.55;
  ctx.beginPath();
  for (let i = 0; i < 16; i++) {
    const r = i % 2 === 0 ? 52 : 24;
    const a = (i * Math.PI) / 8;
    const x = 128 + Math.cos(a) * r;
    const y = 128 + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  texCache.set(key, tex);
  return tex;
}

function fabricMat(color) {
  return new THREE.MeshPhysicalMaterial({
    map: getFabricTexture(color),
    roughness: 0.88,
    metalness: 0.0,
    sheen: 0.45,
    sheenRoughness: 0.75,
    sheenColor: new THREE.Color('#ffffff'),
  });
}

function woodMat(color, grain = '#4a3121') {
  return new THREE.MeshStandardMaterial({
    map: getWoodTexture(color, grain),
    roughness: 0.55,
    metalness: 0.04,
  });
}

function marbleMat(color, vein = '#999999') {
  return new THREE.MeshPhysicalMaterial({
    map: getMarbleTexture(color, vein),
    roughness: 0.16,
    metalness: 0.02,
    clearcoat: 0.5,
    clearcoatRoughness: 0.15,
  });
}

function metalMat(color = '#d4af37', roughness = 0.25) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.84,
  });
}

function glassMat(tint = '#eef8ff', opacity = 0.34) {
  return new THREE.MeshPhysicalMaterial({
    color: tint,
    transparent: true,
    opacity,
    roughness: 0.06,
    metalness: 0.0,
    clearcoat: 0.8,
    depthWrite: false,
  });
}

function plasticMat(color, roughness = 0.3, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.04,
    ...extra,
  });
}

function createHeartCurve(scale = 0.064) {
  const points = [];
  for (let i = 0; i <= 48; i++) {
    const t = (i / 48) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y = 13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t);
    points.push(new THREE.Vector3(x * scale, y * scale, 0));
  }
  return new THREE.CatmullRomCurve3(points, true);
}

// 20 Distinct Realistic Material & Color Editions
const EDITIONS = [
  { id: 'blush', label: 'Blush Velvet', main: '#f29bc0', accent: '#fff7fa', trim: '#d8c2ff', wood: '#e5c6b3', metal: '#e0b973' },
  { id: 'bubblegum', label: 'Bubblegum Satin', main: '#ff70b3', accent: '#ffffff', trim: '#ffc2df', wood: '#f0d8ce', metal: '#e8c2d6' },
  { id: 'babypink', label: 'Pastel Rose', main: '#ffc2df', accent: '#ffffff', trim: '#ff8ec7', wood: '#edd9ce', metal: '#d9b589' },
  { id: 'hotpink', label: 'Vibrant Berry', main: '#e63e8c', accent: '#fff0f7', trim: '#ffffff', wood: '#52343d', metal: '#d4af37' },
  { id: 'lavender', label: 'Soft Lavender', main: '#c5a8f5', accent: '#fcfaff', trim: '#e6d8ff', wood: '#ded6e8', metal: '#c9c4d6' },
  { id: 'cream', label: 'Warm Bouclé', main: '#f7f3ed', accent: '#e6dfd5', trim: '#c7b8a8', wood: '#c99c72', metal: '#b89456' },
  { id: 'slate_min', label: 'Minimalist Slate', main: '#3d4047', accent: '#f0eee9', trim: '#999da6', wood: '#bfa386', metal: '#242529' },
  { id: 'warm_oak', label: 'Scandi Oak', main: '#d9cfc1', accent: '#f7f5f0', trim: '#82947f', wood: '#c99765', metal: '#2e2f33' },
  { id: 'cairo_sand', label: 'Cairo Sandstone', main: '#d49d62', accent: '#f7ebd7', trim: '#2d5c88', wood: '#9e6b3b', metal: '#d4a448' },
  { id: 'cyber_cyan', label: 'Cyberpunk Cyan', main: '#1e2438', accent: '#00e5ff', trim: '#ff2e93', wood: '#161926', metal: '#00d2eb' },
  { id: 'academia_oak', label: 'Academia Walnut', main: '#2e4739', accent: '#d9ccb4', trim: '#b89352', wood: '#593b28', metal: '#b58d45' },
  { id: 'zen_sage', label: 'Kyoto Zen Sage', main: '#7ea885', accent: '#f2ede2', trim: '#543c2c', wood: '#704d34', metal: '#473629' },
  { id: 'space_chrome', label: 'Orbital Chrome', main: '#3c465c', accent: '#dce8f5', trim: '#66d9ff', wood: '#2d3445', metal: '#b8c4d4' },
  { id: 'gothic_velvet', label: 'Gothic Crimson', main: '#781d3c', accent: '#231829', trim: '#b8b0c4', wood: '#261b24', metal: '#8e8699' },
  { id: 'navy_brass', label: 'Midnight Navy', main: '#25395c', accent: '#f2efe9', trim: '#d4af37', wood: '#6e4930', metal: '#d4af37' },
  { id: 'emerald', label: 'Emerald Velvet', main: '#25664f', accent: '#f7f3eb', trim: '#d4b468', wood: '#5e3d28', metal: '#c9a350' },
  { id: 'terracotta', label: 'Terracotta Clay', main: '#c96f4b', accent: '#faf1e6', trim: '#e0b889', wood: '#875436', metal: '#363330' },
  { id: 'mint', label: 'Coastal Mint', main: '#8fd9c4', accent: '#ffffff', trim: '#f2b8a2', wood: '#d9c2a3', metal: '#c9d4d1' },
  { id: 'peach', label: 'Apricot Linen', main: '#f0b299', accent: '#fff8f2', trim: '#e08970', wood: '#c79b73', metal: '#c79f61' },
  { id: 'galaxy', label: 'Twilight Plum', main: '#694da8', accent: '#efe6ff', trim: '#ff8ec7', wood: '#3b2e54', metal: '#d1b5ff' },
];

// 35 Rich Furniture Families -> 35 * 20 = 700 distinct realistic furniture items!
const FAMILIES = [
  { id: 'sofa', label: 'Tufted 3-Seat Sofa', category: 'Seating', radius: 1.05, box: { hw: 1.4, hd: 0.54, h: 1.05 }, seatType: 'sofa' },
  { id: 'sectional', label: 'L-Sectional Sofa', category: 'Seating', radius: 1.3, box: { hw: 1.55, hd: 1.05, h: 1.05 }, seatType: 'sofa' },
  { id: 'loveseat', label: 'Rolled-Arm Loveseat', category: 'Seating', radius: 0.85, box: { hw: 1.0, hd: 0.5, h: 1.0 }, seatType: 'loveseat' },
  { id: 'armchair', label: 'Lounge Accent Chair', category: 'Seating', radius: 0.56, box: { hw: 0.52, hd: 0.5, h: 1.0 }, seatType: 'chair' },
  { id: 'beanbag', label: 'Stitched Beanbag', category: 'Seating', radius: 0.62, seatType: 'beanbag' },
  { id: 'eggchair', label: 'Woven Egg Swing', category: 'Seating', radius: 0.65, seatType: 'egg' },
  { id: 'diningchair', label: 'Spindle Dining Chair', category: 'Seating', radius: 0.36, box: { hw: 0.32, hd: 0.34, h: 1.0 }, seatType: 'chair' },
  { id: 'barstool', label: 'Brass-Ring Barstool', category: 'Seating', radius: 0.34, seatType: 'stool' },
  { id: 'canopybed', label: 'Draped Canopy Bed', category: 'Beds', radius: 1.35, box: { hw: 1.15, hd: 1.25, h: 2.3 }, seatType: 'bed' },
  { id: 'bunkbed', label: 'Double Bunk Bed', category: 'Beds', radius: 1.25, box: { hw: 1.12, hd: 1.18, h: 2.2 }, seatType: 'bed' },
  { id: 'daybed', label: 'Upholstered Daybed', category: 'Beds', radius: 1.1, box: { hw: 1.2, hd: 0.68, h: 1.1 }, seatType: 'bed' },
  { id: 'coffeetable', label: 'Marble & Wood Coffee Table', category: 'Tables', radius: 0.9, box: { hw: 0.88, hd: 0.52, h: 0.55 }, seatType: null },
  { id: 'diningtable', label: 'Set Dining Table', category: 'Tables', radius: 1.05, box: { hw: 1.05, hd: 0.68, h: 0.85 }, seatType: null },
  { id: 'sidetable', label: 'Fluted Nightstand & Lamp', category: 'Tables', radius: 0.42, box: { hw: 0.38, hd: 0.38, h: 0.8 }, seatType: null },
  { id: 'console', label: 'Mirror Console Table', category: 'Tables', radius: 0.62, box: { hw: 0.9, hd: 0.32, h: 1.5 }, seatType: null },
  { id: 'kitchenette', label: 'Kitchen Stove & Sink', category: 'Kitchen & Bath', radius: 1.0, box: { hw: 1.15, hd: 0.48, h: 1.9 }, seatType: null },
  { id: 'fridge', label: 'Double-Door Fridge', category: 'Kitchen & Bath', radius: 0.62, box: { hw: 0.54, hd: 0.48, h: 2.1 }, seatType: null },
  { id: 'bathtub', label: 'Soaking Clawfoot Tub', category: 'Kitchen & Bath', radius: 0.95, box: { hw: 0.52, hd: 1.02, h: 0.85 }, seatType: 'bed' },
  { id: 'bobacounter', label: 'Espresso & Pastry Bar', category: 'Arcade & Cafe', radius: 1.1, box: { hw: 1.45, hd: 0.55, h: 2.1 }, seatType: 'boba' },
  { id: 'clawmachine', label: 'Arcade Claw Cabinet', category: 'Arcade & Cafe', radius: 0.6, box: { hw: 0.55, hd: 0.52, h: 2.0 }, seatType: null },
  { id: 'piano', label: 'Upright Acoustic Piano', category: 'Arcade & Cafe', radius: 0.82, box: { hw: 0.92, hd: 0.45, h: 1.3 }, seatType: 'piano' },
  { id: 'aquarium', label: 'Glowing Reef Aquarium', category: 'Arcade & Cafe', radius: 0.72, box: { hw: 0.95, hd: 0.4, h: 1.6 }, seatType: null },
  { id: 'vanity', label: 'Lit Hollywood Vanity', category: 'Storage & Desks', radius: 0.68, box: { hw: 0.86, hd: 0.38, h: 1.8 }, seatType: 'vanity' },
  { id: 'gamingdesk', label: 'Dual-Screen Pro Desk', category: 'Storage & Desks', radius: 0.88, box: { hw: 1.12, hd: 0.46, h: 1.65 }, seatType: 'desk' },
  { id: 'bookshelf', label: 'Étagère Bookcase', category: 'Storage & Desks', radius: 0.62, box: { hw: 0.78, hd: 0.28, h: 2.1 }, seatType: null },
  { id: 'dresser', label: '6-Drawer Chest', category: 'Storage & Desks', radius: 0.66, box: { hw: 0.82, hd: 0.36, h: 1.2 }, seatType: null },
  { id: 'fireplace', label: 'Stone Hearth Fireplace', category: 'Living & Decor', radius: 0.82, box: { hw: 1.05, hd: 0.44, h: 2.0 }, seatType: null },
  { id: 'tvstand', label: 'Slatted Media Credenza', category: 'Living & Decor', radius: 0.78, box: { hw: 1.12, hd: 0.34, h: 1.8 }, seatType: null },
  { id: 'plushie', label: 'Sculpted Teddy Bear', category: 'Living & Decor', radius: 0.44, seatType: null },
  { id: 'rug', label: 'Woven Medallion Rug', category: 'Rugs & Plants', radius: 0, seatType: null },
  { id: 'plant', label: 'Ceramic Potted Monstera', category: 'Rugs & Plants', radius: 0.4, seatType: null },
  { id: 'indoor_tree', label: 'Tall Indoor Fiddle Tree', category: 'Rugs & Plants', radius: 0.46, seatType: null },
  { id: 'floorlamp', label: 'Arched Shade Floor Lamp', category: 'Lights & Neon', radius: 0.32, seatType: null },
  { id: 'chandelier', label: 'Crystal Globe Stand', category: 'Lights & Neon', radius: 0.38, seatType: null },
  { id: 'neonsign', label: 'Acrylic Neon Wall Art', category: 'Lights & Neon', radius: 0, seatType: null },
];

export const FURNITURE_CATEGORIES = [
  'All',
  'Seating',
  'Beds',
  'Tables',
  'Kitchen & Bath',
  'Storage & Desks',
  'Arcade & Cafe',
  'Living & Decor',
  'Rugs & Plants',
  'Lights & Neon',
];

export const FURNITURE_CATALOG = [];
const CATALOG_MAP = new Map();

for (const fam of FAMILIES) {
  for (const ed of EDITIONS) {
    const id = `${fam.id}_${ed.id}`;
    const entry = {
      id,
      family: fam.id,
      label: `${ed.label} ${fam.label}`,
      category: fam.category,
      radius: fam.radius,
      box: fam.box || null,
      seatType: fam.seatType,
      colors: ed,
    };
    FURNITURE_CATALOG.push(entry);
    CATALOG_MAP.set(id, entry);
  }
}

const LEGACY_ALIASES = {
  pastel_sofa: 'sofa_blush',
  beanbag_pink: 'beanbag_bubblegum',
  beanbag_white: 'beanbag_cream',
  coffee_table: 'coffeetable_cream',
  fluffy_rug: 'rug_babypink',
  canopy_bed: 'canopybed_blush',
  boba_counter: 'bobacounter_blush',
  vanity_mirror: 'vanity_blush',
  gaming_desk: 'gamingdesk_bubblegum',
  tv_stand: 'tvstand_cream',
  bookshelf: 'bookshelf_cream',
  claw_machine: 'clawmachine_bubblegum',
  egg_chair: 'eggchair_blush',
  blossom_plant: 'plant_babypink',
  floor_lamp: 'floorlamp_cream',
  neon_heart: 'neonsign_hotpink',
};

function resolveItemSpec(type) {
  const mapped = LEGACY_ALIASES[type] || type;
  return CATALOG_MAP.get(mapped) || CATALOG_MAP.get('sofa_cream');
}

export function getFurnitureMeta(type) {
  return resolveItemSpec(type);
}

function addThrowPillow(parent, x, y, z, rotY, color) {
  const p = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.36, 0.14, 4, 0.06), fabricMat(color));
  p.position.set(x, y, z);
  p.rotation.set(-0.24, rotY, 0.08);
  p.castShadow = true;
  parent.add(p);
}

function addVaseWithFlowers(parent, x, y, z, vaseCol, flowerCol) {
  const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.12, 0.28, 16), marbleMat(vaseCol, '#cccccc'));
  vase.position.set(x, y + 0.14, z);
  parent.add(vase);
  [[-0.04, 0.03], [0.05, -0.02], [0, 0.06]].forEach(([fx, fz]) => {
    const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.24, 6), plasticMat('#4d8a55', 0.6));
    stem.position.set(x + fx, y + 0.34, z + fz);
    const bloom = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), plasticMat(flowerCol, 0.5));
    bloom.position.set(x + fx, y + 0.45, z + fz);
    parent.add(stem, bloom);
  });
}

export function createFurnitureByType(type) {
  const spec = resolveItemSpec(type);
  const { family, colors } = spec;

  const fabMain = fabricMat(colors.main);
  const fabTrim = fabricMat(colors.trim);
  const fabAcc = fabricMat(colors.accent);
  const wood = woodMat(colors.wood);
  const metal = metalMat(colors.metal);
  const marble = marbleMat(colors.accent, colors.trim);
  const glass = glassMat('#eef8ff', 0.32);

  const g = new THREE.Group();

  switch (family) {
    case 'sofa': {
      // Turned tapered legs
      [[-1.25, -0.42], [1.25, -0.42], [-1.25, 0.42], [1.25, 0.42]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.028, 0.18, 10), wood);
        leg.position.set(lx, 0.09, lz);
        g.add(leg);
      });
      // Lower wooden plinth + upholstered base
      const plinth = new THREE.Mesh(new RoundedBoxGeometry(2.76, 0.08, 1.06, 2, 0.02), wood);
      plinth.position.y = 0.2;
      const frame = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.22, 1.08, 3, 0.06), fabMain);
      frame.position.y = 0.33;
      frame.castShadow = true;
      // 3 distinct tufted seat cushions
      [-0.82, 0, 0.82].forEach((cx) => {
        const cush = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.16, 0.86, 4, 0.06), fabMain);
        cush.position.set(cx, 0.48, 0.06);
        cush.castShadow = true;
        const backC = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.48, 0.22, 4, 0.08), fabMain);
        backC.position.set(cx, 0.76, -0.28);
        backC.rotation.x = -0.14;
        backC.castShadow = true;
        g.add(cush, backC);
      });
      const backFrame = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.74, 0.2, 3, 0.06), fabMain);
      backFrame.position.set(0, 0.66, -0.44);
      // Tapered armrests
      [-1.3, 1.3].forEach((ax) => {
        const arm = new THREE.Mesh(new RoundedBoxGeometry(0.22, 0.52, 1.04, 4, 0.07), fabMain);
        arm.position.set(ax, 0.56, 0);
        arm.castShadow = true;
        g.add(arm);
      });
      // Draped throw blanket over left arm + throw pillows
      const blanket = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.36, 0.56, 3, 0.05), fabTrim);
      blanket.position.set(-1.31, 0.62, 0.12);
      addThrowPillow(g, -0.95, 0.68, -0.14, 0.35, colors.trim);
      addThrowPillow(g, 0.95, 0.68, -0.14, -0.35, colors.accent);
      g.add(plinth, frame, backFrame, blanket);
      break;
    }

    case 'sectional': {
      const mainSofa = createFurnitureByType(`sofa_${colors.id || 'cream'}`);
      // Chaise extension on right side
      const chaiseBase = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.34, 1.95, 3, 0.07), fabMain);
      chaiseBase.position.set(0.9, 0.26, 0.52);
      chaiseBase.castShadow = true;
      const chaiseCush = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.16, 1.85, 4, 0.06), fabMain);
      chaiseCush.position.set(0.9, 0.48, 0.52);
      g.add(mainSofa, chaiseBase, chaiseCush);
      break;
    }

    case 'loveseat': {
      [[-0.9, -0.38], [0.9, -0.38], [-0.9, 0.38], [0.9, 0.38]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.025, 0.18, 10), metal);
        leg.position.set(lx, 0.09, lz);
        g.add(leg);
      });
      const base = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.34, 0.98, 4, 0.08), fabMain);
      base.position.y = 0.32;
      base.castShadow = true;
      const back = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.66, 0.26, 4, 0.1), fabMain);
      back.position.set(0, 0.68, -0.36);
      [-0.92, 0.92].forEach((ax) => {
        const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.95, 14), fabMain);
        roll.rotation.x = Math.PI / 2;
        roll.position.set(ax, 0.56, 0);
        g.add(roll);
      });
      addThrowPillow(g, -0.55, 0.64, -0.14, 0.25, colors.trim);
      addThrowPillow(g, 0.55, 0.64, -0.14, -0.25, colors.accent);
      g.add(base, back);
      break;
    }

    case 'armchair': {
      [[-0.36, -0.34], [0.36, -0.34], [-0.36, 0.34], [0.36, 0.34]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.024, 0.24, 10), wood);
        leg.position.set(lx, 0.12, lz);
        g.add(leg);
      });
      const shell = new THREE.Mesh(new RoundedBoxGeometry(0.92, 0.26, 0.88, 3, 0.07), wood);
      shell.position.y = 0.32;
      const cush = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.18, 0.8, 4, 0.07), fabMain);
      cush.position.y = 0.48;
      cush.castShadow = true;
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.88, 0.58, 0.2, 4, 0.09), fabMain);
      back.position.set(0, 0.72, -0.34);
      back.rotation.x = -0.15;
      [-0.4, 0.4].forEach((ax) => {
        const arm = new THREE.Mesh(new RoundedBoxGeometry(0.14, 0.38, 0.78, 3, 0.06), fabMain);
        arm.position.set(ax, 0.56, 0);
        g.add(arm);
      });
      addThrowPillow(g, 0, 0.68, -0.14, 0, colors.trim);
      g.add(shell, cush, back);
      break;
    }

    case 'beanbag': {
      const bodyGeo = new THREE.SphereGeometry(0.76, 24, 18);
      bodyGeo.scale(1.05, 0.58, 1.05);
      const body = new THREE.Mesh(bodyGeo, fabMain);
      body.position.y = 0.36;
      body.castShadow = true;
      const backGeo = new THREE.SphereGeometry(0.55, 20, 14);
      backGeo.scale(1.06, 0.88, 0.72);
      const back = new THREE.Mesh(backGeo, fabMain);
      back.position.set(0, 0.64, -0.32);
      back.rotation.x = -0.22;
      const piping = new THREE.Mesh(new THREE.TorusGeometry(0.73, 0.02, 8, 28), fabTrim);
      piping.rotation.x = Math.PI / 2;
      piping.position.y = 0.34;
      const gather = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 8), fabTrim);
      gather.position.set(0, 1.08, -0.42);
      g.add(body, back, piping, gather);
      break;
    }

    case 'eggchair': {
      const baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.62, 0.045, 10, 28), metal);
      baseRing.rotation.x = Math.PI / 2;
      baseRing.position.y = 0.05;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 2.35, 12), metal);
      pole.position.set(0, 1.2, -0.58);
      const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.7, 10), metal);
      arm.rotation.x = Math.PI / 2;
      arm.position.set(0, 2.32, -0.25);
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.74, 22, 18, 0, Math.PI * 1.42), wood);
      pod.rotation.y = Math.PI * 0.79;
      pod.position.set(0, 1.08, 0);
      pod.castShadow = true;
      const cush = new THREE.Mesh(new THREE.SphereGeometry(0.54, 18, 14), fabMain);
      cush.scale.set(1.0, 0.42, 0.94);
      cush.position.set(0, 0.64, 0.06);
      addThrowPillow(g, 0, 0.92, -0.22, 0, colors.trim);
      g.add(baseRing, pole, arm, pod, cush);
      break;
    }

    case 'diningchair': {
      [[-0.22, -0.22], [0.22, -0.22], [-0.22, 0.22], [0.22, 0.22]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.02, 0.46, 10), wood);
        leg.position.set(lx, 0.23, lz);
        g.add(leg);
      });
      const seatFrame = new THREE.Mesh(new RoundedBoxGeometry(0.54, 0.06, 0.52, 2, 0.02), wood);
      seatFrame.position.y = 0.46;
      const pad = new THREE.Mesh(new RoundedBoxGeometry(0.48, 0.07, 0.46, 3, 0.03), fabMain);
      pad.position.y = 0.51;
      pad.castShadow = true;
      // Curved wishbone backrest + spindles
      [-0.2, 0, 0.2].forEach((sx) => {
        const spindle = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.44, 8), wood);
        spindle.position.set(sx, 0.7, -0.22);
        g.add(spindle);
      });
      const topRail = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.08, 0.08, 3, 0.03), wood);
      topRail.position.set(0, 0.94, -0.22);
      g.add(seatFrame, pad, topRail);
      break;
    }

    case 'barstool': {
      const footRing = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.018, 8, 22), metal);
      footRing.rotation.x = Math.PI / 2;
      footRing.position.y = 0.26;
      [0, 1, 2, 3].forEach((i) => {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.018, 0.72, 8), metal);
        leg.position.set(Math.cos(a) * 0.2, 0.35, Math.sin(a) * 0.2);
        leg.rotation.z = Math.cos(a) * 0.08;
        leg.rotation.x = -Math.sin(a) * 0.08;
        g.add(leg);
      });
      const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.23, 0.1, 20), fabMain);
      seat.position.y = 0.74;
      seat.castShadow = true;
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.24, 0.08, 3, 0.04), fabMain);
      back.position.set(0, 0.88, -0.2);
      g.add(footRing, seat, back);
      break;
    }

    case 'canopybed': {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(2.35, 0.26, 3.05, 3, 0.05), wood);
      frame.position.y = 0.22;
      frame.castShadow = true;
      const headboard = new THREE.Mesh(new RoundedBoxGeometry(2.35, 1.05, 0.14, 3, 0.05), fabAcc);
      headboard.position.set(0, 0.75, -1.46);
      const mattress = new THREE.Mesh(new RoundedBoxGeometry(2.14, 0.26, 2.82, 4, 0.07), fabAcc);
      mattress.position.y = 0.45;
      const duvet = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.16, 1.92, 4, 0.07), fabMain);
      duvet.position.set(0, 0.56, 0.42);
      const runner = new THREE.Mesh(new RoundedBoxGeometry(2.22, 0.04, 0.55, 2, 0.02), fabTrim);
      runner.position.set(0, 0.65, 1.0);
      [-0.56, 0.56].forEach((px) => {
        const pil = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.18, 0.46, 4, 0.08), fabAcc);
        pil.position.set(px, 0.66, -1.04);
        const pil2 = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.16, 0.38, 4, 0.07), fabTrim);
        pil2.position.set(px, 0.69, -0.82);
        pil2.rotation.x = 0.2;
        g.add(pil, pil2);
      });
      // 4 canopy posts + top frame + corner drapes
      [[-1.12, -1.46], [1.12, -1.46], [-1.12, 1.46], [1.12, 1.46]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.055, 2.7, 10), wood);
        post.position.set(px, 1.35, pz);
        const drape = new THREE.Mesh(
          new THREE.CylinderGeometry(0.14, 0.24, 2.2, 10, 1, true),
          glassMat(colors.accent, 0.48)
        );
        drape.position.set(px, 1.55, pz);
        g.add(post, drape);
      });
      const topCanopy = new THREE.Mesh(new RoundedBoxGeometry(2.32, 0.08, 3.0, 2, 0.03), glassMat(colors.accent, 0.6));
      topCanopy.position.y = 2.68;
      g.add(frame, headboard, mattress, duvet, runner, topCanopy);
      break;
    }

    case 'bunkbed': {
      [[-1.05, -1.35], [1.05, -1.35], [-1.05, 1.35], [1.05, 1.35]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new RoundedBoxGeometry(0.12, 2.6, 0.12, 2, 0.02), wood);
        post.position.set(px, 1.3, pz);
        g.add(post);
      });
      [0.38, 1.65].forEach((by, idx) => {
        const deck = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.14, 2.7, 2, 0.03), wood);
        deck.position.y = by;
        const matt = new THREE.Mesh(new RoundedBoxGeometry(1.98, 0.2, 2.58, 3, 0.06), fabAcc);
        matt.position.y = by + 0.16;
        const blank = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.08, 1.65, 3, 0.04), idx === 0 ? fabMain : fabTrim);
        blank.position.set(0, by + 0.26, 0.45);
        const pil = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.16, 0.44, 3, 0.07), fabAcc);
        pil.position.set(0, by + 0.3, -0.95);
        g.add(deck, matt, blank, pil);
      });
      // Safety rail + ladder
      const rail = new THREE.Mesh(new RoundedBoxGeometry(0.06, 0.28, 2.4, 2, 0.02), wood);
      rail.position.set(-1.05, 2.05, 0);
      [-1.08, -0.62].forEach((lx) => {
        const lSide = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 2.1, 8), metal);
        lSide.position.set(lx, 1.05, 1.42);
        g.add(lSide);
      });
      [0.4, 0.85, 1.3, 1.75].forEach((ry) => {
        const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.48, 8), metal);
        rung.rotation.z = Math.PI / 2;
        rung.position.set(-0.85, ry, 1.42);
        g.add(rung);
      });
      g.add(rail);
      break;
    }

    case 'daybed': {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(2.24, 0.28, 1.24, 3, 0.06), wood);
      frame.position.y = 0.22;
      const pad = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.2, 1.14, 4, 0.06), fabMain);
      pad.position.y = 0.45;
      const back = new THREE.Mesh(new RoundedBoxGeometry(2.24, 0.62, 0.16, 3, 0.06), fabMain);
      back.position.set(0, 0.68, -0.54);
      [-0.86, 0.86].forEach((bx) => {
        const bolster = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.13, 0.9, 14), fabTrim);
        bolster.rotation.x = Math.PI / 2;
        bolster.position.set(bx, 0.64, 0);
        g.add(bolster);
      });
      g.add(frame, pad, back);
      break;
    }

    case 'coffeetable': {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.28, 1.24, 0.08, 36), marble);
      top.position.y = 0.56;
      top.castShadow = true;
      const shelf = new THREE.Mesh(new THREE.CylinderGeometry(0.95, 0.95, 0.05, 28), wood);
      shelf.position.y = 0.22;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.54, 10), metal);
        leg.position.set(Math.cos(a) * 0.85, 0.27, Math.sin(a) * 0.85);
        g.add(leg);
      }
      // Realistic table props: wooden tray, ceramic mugs, stacked books & flower vase!
      const tray = new THREE.Mesh(new RoundedBoxGeometry(0.65, 0.04, 0.44, 2, 0.015), wood);
      tray.position.set(-0.28, 0.62, 0.12);
      const mug1 = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.055, 0.14, 14), plasticMat(colors.main, 0.25));
      mug1.position.set(-0.38, 0.71, 0.1);
      const book1 = new THREE.Mesh(new RoundedBoxGeometry(0.38, 0.05, 0.28, 2, 0.01), plasticMat(colors.trim, 0.45));
      book1.position.set(0.34, 0.62, -0.2);
      addVaseWithFlowers(g, 0.24, 0.6, 0.26, colors.accent, colors.main);
      g.add(top, shelf, tray, mug1, book1);
      break;
    }

    case 'diningtable': {
      const top = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.1, 1.38, 3, 0.04), wood);
      top.position.y = 0.78;
      top.castShadow = true;
      [[-0.95, -0.52], [0.95, -0.52], [-0.95, 0.52], [0.95, 0.52]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.035, 0.75, 10), wood);
        leg.position.set(lx, 0.375, lz);
        g.add(leg);
      });
      const runner = new THREE.Mesh(new RoundedBoxGeometry(2.28, 0.02, 0.42, 2, 0.01), fabTrim);
      runner.position.y = 0.84;
      // Place settings: ceramic plates + goblets
      [[-0.6, -0.4], [0.6, -0.4], [-0.6, 0.4], [0.6, 0.4]].forEach(([px, pz]) => {
        const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.15, 0.025, 18), plasticMat('#ffffff', 0.2));
        plate.position.set(px, 0.84, pz);
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.03, 0.14, 12), glass);
        cup.position.set(px + 0.18, 0.9, pz);
        g.add(plate, cup);
      });
      addVaseWithFlowers(g, 0, 0.84, 0, colors.accent, colors.main);
      g.add(top, runner);
      break;
    }

    case 'sidetable': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.54, 0.64, 3, 0.04), wood);
      body.position.y = 0.42;
      body.castShadow = true;
      [[-0.3, -0.24], [0.3, -0.24], [-0.3, 0.24], [0.3, 0.24]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.02, 0.16, 8), metal);
        leg.position.set(lx, 0.08, lz);
        g.add(leg);
      });
      [0.32, 0.54].forEach((dy) => {
        const dFace = new THREE.Mesh(new RoundedBoxGeometry(0.66, 0.18, 0.04, 2, 0.015), fabAcc);
        dFace.position.set(0, dy, 0.32);
        const pull = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.025, 0.04, 1, 0.01), metal);
        pull.position.set(0, dy, 0.35);
        g.add(dFace, pull);
      });
      // Ceramic table lamp on top
      const lBase = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.11, 0.2, 14), marble);
      lBase.position.set(-0.14, 0.79, -0.08);
      const lShade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.14, 0.2, 0.22, 16),
        new THREE.MeshStandardMaterial({ color: '#fff8ee', emissive: '#ffcf94', emissiveIntensity: 0.7 })
      );
      lShade.position.set(-0.14, 0.98, -0.08);
      g.add(body, lBase, lShade);
      break;
    }

    case 'console': {
      const top = new THREE.Mesh(new RoundedBoxGeometry(1.8, 0.08, 0.52, 2, 0.02), marble);
      top.position.y = 0.84;
      [[-0.78, -0.18], [0.78, -0.18], [-0.78, 0.18], [0.78, 0.18]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.82, 0.05), metal);
        leg.position.set(lx, 0.41, lz);
        g.add(leg);
      });
      const mirrorFrame = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.04, 10, 32), metal);
      mirrorFrame.position.set(0, 1.56, -0.2);
      const mirrorGlass = new THREE.Mesh(new THREE.CircleGeometry(0.52, 28), plasticMat('#eef7ff', 0.05, { metalness: 0.5 }));
      mirrorGlass.position.set(0, 1.56, -0.2);
      addVaseWithFlowers(g, -0.5, 0.88, 0, colors.accent, colors.main);
      g.add(top, mirrorFrame, mirrorGlass);
      break;
    }

    case 'kitchenette': {
      const cabinets = new THREE.Mesh(new RoundedBoxGeometry(2.9, 0.92, 0.92, 2, 0.03), wood);
      cabinets.position.y = 0.46;
      cabinets.castShadow = true;
      const counter = new THREE.Mesh(new RoundedBoxGeometry(2.98, 0.08, 0.98, 2, 0.02), marble);
      counter.position.y = 0.96;
      // Stainless sink basin + gooseneck faucet
      const sink = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.04, 0.56), metal);
      sink.position.set(-0.75, 1.0, 0.04);
      const faucetStem = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.34, 8), metal);
      faucetStem.position.set(-0.75, 1.16, -0.28);
      const spout = new THREE.Mesh(new THREE.TorusGeometry(0.1, 0.02, 8, 12, Math.PI), metal);
      spout.position.set(-0.75, 1.32, -0.18);
      spout.rotation.y = Math.PI / 2;
      // Induction stovetop + pan
      const stove = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.03, 0.62), plasticMat('#1e2026', 0.2));
      stove.position.set(0.65, 1.01, 0);
      const pan = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.16, 0.06, 16), metal);
      pan.position.set(0.55, 1.05, -0.08);
      // Cabinet doors & brass handles
      [-0.95, 0, 0.95].forEach((dx) => {
        const door = new THREE.Mesh(new RoundedBoxGeometry(0.84, 0.72, 0.04, 2, 0.01), fabAcc);
        door.position.set(dx, 0.46, 0.46);
        const hdl = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.22, 8), metal);
        hdl.position.set(dx + 0.3, 0.6, 0.5);
        g.add(door, hdl);
      });
      g.add(cabinets, counter, sink, faucetStem, spout, stove, pan);
      break;
    }

    case 'fridge': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.12, 2.25, 0.98, 3, 0.06), plasticMat(colors.accent, 0.22));
      body.position.y = 1.125;
      body.castShadow = true;
      const topDoor = new THREE.Mesh(new RoundedBoxGeometry(1.04, 1.28, 0.06, 3, 0.03), plasticMat(colors.main, 0.25));
      topDoor.position.set(0, 1.52, 0.49);
      const botDoor = new THREE.Mesh(new RoundedBoxGeometry(1.04, 0.76, 0.06, 3, 0.03), plasticMat(colors.main, 0.25));
      botDoor.position.set(0, 0.45, 0.49);
      [1.45, 0.52].forEach((hy) => {
        const handle = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.5, 10), metal);
        handle.position.set(-0.38, hy, 0.56);
        g.add(handle);
      });
      g.add(body, topDoor, botDoor);
      break;
    }

    case 'bathtub': {
      const tubOuter = new THREE.Mesh(new RoundedBoxGeometry(2.15, 0.72, 1.12, 5, 0.28), plasticMat('#ffffff', 0.16));
      tubOuter.position.y = 0.48;
      tubOuter.castShadow = true;
      const water = new THREE.Mesh(
        new RoundedBoxGeometry(1.85, 0.12, 0.86, 3, 0.15),
        glassMat('#8ce4ff', 0.68)
      );
      water.position.y = 0.74;
      const caddy = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.04, 1.18, 2, 0.01), wood);
      caddy.position.set(0.15, 0.86, 0);
      const candle = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.1, 10), plasticMat(colors.main, 0.4, { emissive: '#ffaa44', emissiveIntensity: 0.7 }));
      candle.position.set(0.15, 0.93, 0.12);
      [[-0.8, -0.38], [0.8, -0.38], [-0.8, 0.38], [0.8, 0.38]].forEach(([fx, fz]) => {
        const foot = new THREE.Mesh(new THREE.SphereGeometry(0.09, 10, 8), metal);
        foot.position.set(fx, 0.09, fz);
        g.add(foot);
      });
      const faucet = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 0.96, 8), metal);
      faucet.position.set(-0.98, 0.48, 0);
      g.add(tubOuter, water, caddy, candle, faucet);
      break;
    }

    case 'fireplace': {
      const hearth = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.18, 0.92, 2, 0.03), marble);
      hearth.position.y = 0.09;
      const mantel = new THREE.Mesh(new RoundedBoxGeometry(2.15, 1.55, 0.72, 2, 0.04), wood);
      mantel.position.set(0, 0.92, -0.05);
      mantel.castShadow = true;
      const firebox = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.95, 0.45), plasticMat('#1a181c', 0.8));
      firebox.position.set(0, 0.65, 0.14);
      const embers = new THREE.Mesh(
        new THREE.ConeGeometry(0.28, 0.55, 7),
        new THREE.MeshStandardMaterial({ color: '#ff9436', emissive: '#ff5511', emissiveIntensity: 2.3 })
      );
      embers.position.set(0, 0.46, 0.16);
      const fireLight = new THREE.PointLight('#ff8833', 2.0, 7, 1.7);
      fireLight.position.set(0, 0.75, 0.65);
      const frame = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.85, 0.06, 2, 0.02), metal);
      frame.position.set(0, 2.25, -0.05);
      const art = new THREE.Mesh(new THREE.PlaneGeometry(1.0, 0.72), plasticMat(colors.main, 0.5));
      art.position.set(0, 2.25, -0.015);
      g.add(hearth, mantel, firebox, embers, fireLight, frame, art);
      break;
    }

    case 'aquarium': {
      const stand = new THREE.Mesh(new RoundedBoxGeometry(1.9, 0.88, 0.72, 2, 0.03), wood);
      stand.position.y = 0.44;
      stand.castShadow = true;
      const tank = new THREE.Mesh(new THREE.BoxGeometry(1.82, 0.92, 0.64), glassMat('#7be2ff', 0.42));
      tank.position.y = 1.34;
      const sand = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.1, 0.58), plasticMat('#ebd39d', 0.9));
      sand.position.y = 0.93;
      const topHood = new THREE.Mesh(
        new RoundedBoxGeometry(1.88, 0.1, 0.68, 2, 0.02),
        new THREE.MeshStandardMaterial({ color: '#20242c', emissive: '#5ce1ff', emissiveIntensity: 0.7 })
      );
      topHood.position.y = 1.84;
      [[-0.4, 1.32, 0.1], [0.3, 1.48, -0.1], [0.05, 1.18, 0.05]].forEach(([fx, fy, fz], idx) => {
        const fish = new THREE.Mesh(new THREE.SphereGeometry(0.065, 8, 8), plasticMat(['#ff7e47', '#ffd166', '#ff70b8'][idx], 0.3));
        fish.scale.set(1.6, 0.9, 0.6);
        fish.position.set(fx, fy, fz);
        g.add(fish);
      });
      g.add(stand, tank, sand, topHood);
      break;
    }

    case 'indoor_tree': {
      const basket = new THREE.Mesh(new THREE.CylinderGeometry(0.36, 0.28, 0.52, 16), wood);
      basket.position.y = 0.26;
      basket.castShadow = true;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.08, 1.55, 8), woodMat('#6e4c36', '#3d281a'));
      trunk.position.y = 1.2;
      [[0, 2.25, 0, 0.52], [-0.35, 1.95, 0.2, 0.38], [0.32, 2.05, -0.18, 0.36], [0.1, 2.55, 0.15, 0.34]].forEach(([lx, ly, lz, lr], idx) => {
        const leaf = new THREE.Mesh(
          new THREE.SphereGeometry(lr, 12, 10),
          plasticMat(colors.main === '#f29bc0' || colors.main === '#ff70b3' ? '#ffb8d8' : idx % 2 === 0 ? '#5ca864' : '#4a8f52', 0.68)
        );
        leaf.scale.set(1.2, 0.75, 1.1);
        leaf.position.set(lx, ly, lz);
        leaf.castShadow = true;
        g.add(leaf);
      });
      g.add(basket, trunk);
      break;
    }

    case 'chandelier': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.08, 18), metal);
      base.position.y = 0.04;
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.04, 2.3, 10), metal);
      stem.position.y = 1.18;
      g.add(base, stem);
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2;
        const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.45, 8), metal);
        arm.rotation.z = Math.PI / 3;
        arm.rotation.y = a;
        arm.position.set(Math.cos(a) * 0.18, 2.15, Math.sin(a) * 0.18);
        const globe = new THREE.Mesh(
          new THREE.SphereGeometry(0.11, 12, 10),
          new THREE.MeshStandardMaterial({ color: '#fffbf2', emissive: '#ffdfad', emissiveIntensity: 1.5 })
        );
        globe.position.set(Math.cos(a) * 0.34, 2.3, Math.sin(a) * 0.34);
        g.add(arm, globe);
      }
      break;
    }

    case 'vanity': {
      const desk = new THREE.Mesh(new RoundedBoxGeometry(1.55, 0.22, 0.72, 3, 0.03), wood);
      desk.position.y = 0.72;
      desk.castShadow = true;
      [-0.65, 0.65].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.025, 0.64, 10), metal);
        leg.position.set(lx, 0.32, 0);
        g.add(leg);
      });
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.44, 0.04, 10, 28),
        new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: colors.trim, emissiveIntensity: 1.5 })
      );
      ring.position.set(0, 1.36, -0.24);
      const mirror = new THREE.Mesh(new THREE.CircleGeometry(0.41, 24), plasticMat('#eef7ff', 0.06, { metalness: 0.45 }));
      mirror.position.set(0, 1.36, -0.24);
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.44, 18), fabMain);
      stool.position.set(0, 0.22, 0.68);
      g.add(desk, ring, mirror, stool);
      break;
    }

    case 'gamingdesk': {
      const top = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.08, 0.92, 2, 0.02), wood);
      top.position.y = 0.78;
      top.castShadow = true;
      [-0.92, 0.92].forEach((lx) => {
        const frame = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.74, 0.8), metal);
        frame.position.set(lx, 0.37, 0);
        g.add(frame);
      });
      // Dual Monitors + PC Tower
      [-0.36, 0.36].forEach((mx, idx) => {
        const mon = new THREE.Mesh(
          new RoundedBoxGeometry(0.68, 0.44, 0.04, 2, 0.02),
          new THREE.MeshStandardMaterial({ color: '#1b1d24', emissive: idx === 0 ? colors.main : colors.trim, emissiveIntensity: 1.1 })
        );
        mon.position.set(mx, 1.16, -0.28);
        mon.rotation.y = idx === 0 ? 0.15 : -0.15;
        g.add(mon);
      });
      const pc = new THREE.Mesh(new RoundedBoxGeometry(0.26, 0.52, 0.48, 2, 0.02), glassMat(colors.trim, 0.55));
      pc.position.set(0.84, 1.08, -0.12);
      const cSeat = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.12, 0.56, 3, 0.05), fabMain);
      cSeat.position.set(0, 0.48, 0.78);
      const cBack = new THREE.Mesh(new RoundedBoxGeometry(0.56, 0.78, 0.12, 3, 0.05), fabMain);
      cBack.position.set(0, 0.88, 1.04);
      const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.42, 8), metal);
      cPole.position.set(0, 0.22, 0.78);
      g.add(top, pc, cSeat, cBack, cPole);
      break;
    }

    case 'bookshelf': {
      [[-0.75, -0.2], [0.75, -0.2], [-0.75, 0.2], [0.75, 0.2]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.BoxGeometry(0.05, 2.35, 0.05), metal);
        post.position.set(px, 1.175, pz);
        g.add(post);
      });
      [0.35, 0.95, 1.55, 2.15].forEach((sy, idx) => {
        const shelf = new THREE.Mesh(new RoundedBoxGeometry(1.56, 0.06, 0.46, 2, 0.015), wood);
        shelf.position.y = sy;
        shelf.castShadow = true;
        g.add(shelf);
        for (let b = 0; b < 5; b++) {
          const bk = new THREE.Mesh(
            new RoundedBoxGeometry(0.11, 0.34, 0.3, 2, 0.015),
            plasticMat((b + idx) % 2 === 0 ? colors.main : colors.trim, 0.45)
          );
          bk.position.set(-0.48 + b * 0.22, sy + 0.2, 0);
          g.add(bk);
        }
      });
      break;
    }

    case 'dresser': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.65, 1.12, 0.66, 3, 0.04), wood);
      body.position.y = 0.64;
      body.castShadow = true;
      g.add(body);
      [0.32, 0.64, 0.96].forEach((dy) => {
        [-0.38, 0.38].forEach((dx) => {
          const df = new THREE.Mesh(new RoundedBoxGeometry(0.72, 0.26, 0.04, 2, 0.015), fabAcc);
          df.position.set(dx, dy, 0.33);
          const pull = new THREE.Mesh(new THREE.BoxGeometry(0.2, 0.025, 0.04), metal);
          pull.position.set(dx, dy, 0.36);
          g.add(df, pull);
        });
      });
      break;
    }

    case 'bobacounter': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.0, 0.95, 3, 0.05), wood);
      body.position.y = 0.5;
      body.castShadow = true;
      const top = new THREE.Mesh(new RoundedBoxGeometry(3.38, 0.1, 1.12, 2, 0.03), marble);
      top.position.y = 1.04;
      // Realistic Chrome Espresso Machine + Glass Pastry Dome
      const esp = new THREE.Mesh(new RoundedBoxGeometry(0.55, 0.46, 0.42, 2, 0.04), metal);
      esp.position.set(-0.65, 1.32, -0.05);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), glass);
      dome.position.set(0.45, 1.1, 0.05);
      const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.12, 16), plasticMat(colors.main, 0.45));
      cake.position.set(0.45, 1.16, 0.05);
      [-0.85, 0.85].forEach((sx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.68, 10), metal);
        pole.position.set(sx, 0.34, 0.95);
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.25, 0.1, 16), fabMain);
        seat.position.set(sx, 0.7, 0.95);
        g.add(pole, seat);
      });
      g.add(body, top, esp, dome, cake);
      break;
    }

    case 'clawmachine': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.95, 1.05, 3, 0.05), plasticMat(colors.main, 0.25));
      base.position.y = 0.475;
      base.castShadow = true;
      const glassBox = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.15, 0.96), glass);
      glassBox.position.y = 1.52;
      const cap = new THREE.Mesh(
        new RoundedBoxGeometry(1.18, 0.28, 1.08, 3, 0.05),
        new THREE.MeshStandardMaterial({ color: colors.main, emissive: colors.trim, emissiveIntensity: 1.2 })
      );
      cap.position.y = 2.22;
      for (let i = 0; i < 6; i++) {
        const plush = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), i % 2 === 0 ? fabTrim : fabAcc);
        plush.position.set((i % 3 - 1) * 0.25, 1.08 + Math.floor(i / 3) * 0.22, ((i * 7) % 3 - 1) * 0.18);
        g.add(plush);
      }
      g.add(base, glassBox, cap);
      break;
    }

    case 'piano': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(2.15, 1.25, 0.68, 2, 0.04), wood);
      body.position.y = 0.625;
      body.castShadow = true;
      const keyBed = new THREE.Mesh(new RoundedBoxGeometry(1.98, 0.14, 0.44, 2, 0.02), wood);
      keyBed.position.set(0, 0.74, 0.42);
      // Real white & black piano keys
      for (let k = 0; k < 14; k++) {
        const wk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.05, 0.34), plasticMat('#ffffff', 0.15));
        wk.position.set(-0.82 + k * 0.125, 0.82, 0.44);
        g.add(wk);
        if (k % 7 !== 2 && k % 7 !== 6 && k < 13) {
          const bk = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.06, 0.2), plasticMat('#18181c', 0.2));
          bk.position.set(-0.76 + k * 0.125, 0.85, 0.36);
          g.add(bk);
        }
      }
      const bench = new THREE.Mesh(new RoundedBoxGeometry(1.12, 0.46, 0.46, 3, 0.04), fabMain);
      bench.position.set(0, 0.23, 0.96);
      g.add(body, keyBed, bench);
      break;
    }

    case 'rug': {
      const rugMat = new THREE.MeshPhysicalMaterial({
        map: getRugPatternTexture(colors.main, colors.accent, colors.trim),
        roughness: 0.92,
        sheen: 0.35,
      });
      const disc = new THREE.Mesh(new THREE.CylinderGeometry(3.3, 3.35, 0.06, 36), rugMat);
      disc.position.y = 0.03;
      disc.receiveShadow = true;
      g.add(disc);
      break;
    }

    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.48, 16), marble);
      pot.position.y = 0.24;
      pot.castShadow = true;
      const soil = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.06, 14), plasticMat('#3d2b1f', 0.95));
      soil.position.y = 0.46;
      g.add(pot, soil);
      for (let i = 0; i < 8; i++) {
        const a = (i / 8) * Math.PI * 2;
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.02, 0.72, 6), plasticMat('#467a48', 0.6));
        stem.position.set(Math.cos(a) * 0.16, 0.75, Math.sin(a) * 0.16);
        stem.rotation.z = -Math.cos(a) * 0.35;
        stem.rotation.x = Math.sin(a) * 0.35;
        const leaf = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.025, 0.44, 2, 0.01), plasticMat(i % 2 === 0 ? '#4e9151' : '#3d7840', 0.45));
        leaf.position.set(Math.cos(a) * 0.34, 1.02 + (i % 2) * 0.14, Math.sin(a) * 0.34);
        leaf.rotation.y = -a;
        leaf.rotation.x = 0.3;
        g.add(stem, leaf);
      }
      break;
    }

    case 'floorlamp': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.28, 0.08, 18), marble);
      base.position.y = 0.04;
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.045, 2.35, 10), metal);
      pole.position.y = 1.2;
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.26, 0.38, 0.46, 20),
        new THREE.MeshStandardMaterial({ color: colors.accent, emissive: '#ffdfab', emissiveIntensity: 0.75, roughness: 0.5 })
      );
      shade.position.y = 2.45;
      g.add(base, pole, shade);
      break;
    }

    case 'neonsign': {
      const plaque = new THREE.Mesh(new RoundedBoxGeometry(2.5, 2.2, 0.06, 3, 0.1), glass);
      plaque.position.y = 2.8;
      const outer = new THREE.Mesh(
        new THREE.TubeGeometry(createHeartCurve(0.064), 48, 0.05, 10, true),
        new THREE.MeshStandardMaterial({ color: colors.main, emissive: colors.main, emissiveIntensity: 2.5 })
      );
      outer.position.set(0, 2.84, 0.08);
      const light = new THREE.PointLight(colors.main, 2.0, 7, 1.6);
      light.position.set(0, 2.84, 0.6);
      g.add(plaque, outer, light);
      break;
    }

    case 'plushie': {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.42, 16, 14), fabMain);
      body.position.y = 0.42;
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.34, 16, 14), fabMain);
      head.position.y = 0.98;
      const snout = new THREE.Mesh(new THREE.SphereGeometry(0.13, 12, 10), fabAcc);
      snout.position.set(0, 0.94, 0.3);
      [-0.2, 0.2].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.13, 10, 8), fabTrim);
        ear.position.set(ex, 1.26, 0);
        g.add(ear);
      });
      g.add(body, head, snout);
      break;
    }

    case 'tvstand': {
      [[-0.95, -0.22], [0.95, -0.22], [-0.95, 0.22], [0.95, 0.22]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.02, 0.16, 8), metal);
        leg.position.set(lx, 0.08, lz);
        g.add(leg);
      });
      const consoleMesh = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.46, 0.58, 2, 0.03), wood);
      consoleMesh.position.y = 0.39;
      consoleMesh.castShadow = true;
      const tvFrame = new THREE.Mesh(new RoundedBoxGeometry(1.9, 1.08, 0.06, 2, 0.02), plasticMat('#18191f', 0.25));
      tvFrame.position.set(0, 1.24, 0);
      const tvScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.78, 0.96),
        new THREE.MeshStandardMaterial({ color: colors.accent, emissive: colors.main, emissiveIntensity: 0.85 })
      );
      tvScreen.position.set(0, 1.24, 0.035);
      const tvNeck = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.14, 0.08), metal);
      tvNeck.position.set(0, 0.68, 0);
      g.add(consoleMesh, tvFrame, tvScreen, tvNeck);
      break;
    }
  }

  return g;
}

export function registerSeatsForItem(item, mesh, seats) {
  const meta = resolveItemSpec(item.type);
  if (!meta.seatType) return;

  const rot = item.rotY || 0;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const worldPt = (lx, ly, lz) =>
    new THREE.Vector3(
      item.x + lx * cos + lz * sin,
      ly,
      item.z - lx * sin + lz * cos
    );

  if (meta.seatType === 'beanbag') {
    seats.push({ id: item.uid, label: meta.label, seatPos: worldPt(0, 0.52, 0), facingAngle: rot, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
  } else if (meta.seatType === 'sofa') {
    [-0.65, 0.65].forEach((sx, idx) => {
      seats.push({ id: `${item.uid}-${idx}`, label: meta.label, seatPos: worldPt(sx, 0.56, 0.08), facingAngle: rot, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
    });
  } else if (meta.seatType === 'loveseat') {
    seats.push({ id: item.uid, label: meta.label, seatPos: worldPt(0, 0.54, 0.08), facingAngle: rot, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
  } else if (meta.seatType === 'chair') {
    seats.push({ id: item.uid, label: meta.label, seatPos: worldPt(0, 0.54, 0.04), facingAngle: rot, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
  } else if (meta.seatType === 'stool') {
    seats.push({ id: item.uid, label: meta.label, seatPos: worldPt(0, 0.78, 0), facingAngle: rot, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
  } else if (meta.seatType === 'bed') {
    seats.push({ id: item.uid, label: meta.label, seatPos: worldPt(0, 0.66, 0.2), facingAngle: rot, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
  } else if (meta.seatType === 'boba') {
    [-0.85, 0.85].forEach((sx, idx) => {
      seats.push({ id: `${item.uid}-stool-${idx}`, label: 'Cafe Barstool', seatPos: worldPt(sx, 0.78, 0.95), facingAngle: rot + Math.PI, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
    });
  } else if (meta.seatType === 'vanity') {
    seats.push({ id: item.uid, label: 'Vanity Stool', seatPos: worldPt(0, 0.48, 0.68), facingAngle: rot + Math.PI, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
  } else if (meta.seatType === 'desk') {
    seats.push({ id: item.uid, label: 'Desk Chair', seatPos: worldPt(0, 0.58, 0.78), facingAngle: rot + Math.PI, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
  } else if (meta.seatType === 'egg') {
    seats.push({ id: item.uid, label: meta.label, seatPos: worldPt(0, 0.72, 0.06), facingAngle: rot, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
  } else if (meta.seatType === 'piano') {
    seats.push({ id: item.uid, label: 'Piano Bench', seatPos: worldPt(0, 0.5, 0.96), facingAngle: rot + Math.PI, mesh, baseScale: new THREE.Vector3(1, 1, 1) });
  }
}
