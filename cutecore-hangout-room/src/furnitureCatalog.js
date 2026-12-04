import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

function plasticMat(color, roughness = 0.28, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.03,
    ...extra,
  });
}

function createHeartCurve(scale = 0.064) {
  const points = [];
  const steps = 48;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const x = 16 * Math.pow(Math.sin(t), 3);
    const y =
      13 * Math.cos(t) -
      5 * Math.cos(2 * t) -
      2 * Math.cos(3 * t) -
      Math.cos(4 * t);
    points.push(new THREE.Vector3(x * scale, y * scale, 0));
  }
  return new THREE.CatmullRomCurve3(points, true);
}

// 20 Cutecore Color & Theme Editions
const EDITIONS = [
  { id: 'blush', label: 'Blush Pink', main: '#ff9ec9', accent: '#ffffff', trim: '#ffd6e8' },
  { id: 'bubblegum', label: 'Bubblegum', main: '#ff6eb4', accent: '#fff5fa', trim: '#ffc2df' },
  { id: 'babypink', label: 'Baby Pink', main: '#ffc2df', accent: '#ffffff', trim: '#ff8ec7' },
  { id: 'hotpink', label: 'Hot Pink', main: '#ff3e96', accent: '#ffe4f2', trim: '#ffffff' },
  { id: 'lavender', label: 'Soft Lavender', main: '#cbb0ff', accent: '#ffffff', trim: '#e8dcff' },
  { id: 'lilac', label: 'Dreamy Lilac', main: '#b993ff', accent: '#fff0f8', trim: '#ffb8da' },
  { id: 'cream', label: 'Cream White', main: '#fff8fc', accent: '#ff9ec9', trim: '#d8c2ff' },
  { id: 'vanilla', label: 'Vanilla Pearl', main: '#fff3e6', accent: '#ffb3d6', trim: '#ffffff' },
  { id: 'strawberry', label: 'Strawberry Milk', main: '#ff85b8', accent: '#fff2f7', trim: '#ff477e' },
  { id: 'peach', label: 'Peach Sorbet', main: '#ffc2ad', accent: '#fff9f5', trim: '#ff94b8' },
  { id: 'mint', label: 'Pastel Mint', main: '#a8f0d8', accent: '#ffffff', trim: '#ffb8da' },
  { id: 'sky', label: 'Cotton Sky', main: '#b3dcff', accent: '#ffffff', trim: '#ffc2df' },
  { id: 'berry', label: 'Berry Velvet', main: '#d9488b', accent: '#ffd6eb', trim: '#ffffff' },
  { id: 'rose', label: 'Rose Quartz', main: '#f4a7c4', accent: '#fff5f9', trim: '#e2c8ff' },
  { id: 'lemon', label: 'Lemon Sugar', main: '#fff0a8', accent: '#ffffff', trim: '#ff9ec9' },
  { id: 'sakura', label: 'Sakura Blossom', main: '#ffb8d8', accent: '#ffeef6', trim: '#f279b2' },
  { id: 'cloud', label: 'Fluffy Cloud', main: '#f5f0ff', accent: '#d8c2ff', trim: '#ffb8da' },
  { id: 'cocoa', label: 'Mocha Bear', main: '#d8b4a0', accent: '#fff5ee', trim: '#ff9ec9' },
  { id: 'caramel', label: 'Caramel Latte', main: '#f0c9a8', accent: '#ffffff', trim: '#ffb3d6' },
  { id: 'galaxy', label: 'Starry Velvet', main: '#8c69d9', accent: '#ffd6f2', trim: '#ff8ec7' },
  { id: 'slate_min', label: 'Minimalist Slate', main: '#383a40', accent: '#f3f2ef', trim: '#d6d2ca' },
  { id: 'cairo_sand', label: 'Cairo Sandstone', main: '#d8a66c', accent: '#f7ead7', trim: '#2d5c88' },
  { id: 'cyber_cyan', label: 'Cyberpunk Cyan', main: '#00d9ff', accent: '#1b1f33', trim: '#ff2e93' },
  { id: 'academia_oak', label: 'Academia Walnut', main: '#5c4030', accent: '#2f4538', trim: '#c9a45c' },
  { id: 'zen_sage', label: 'Kyoto Zen Sage', main: '#8ab892', accent: '#f4efe6', trim: '#543c2c' },
  { id: 'space_chrome', label: 'Orbital Chrome', main: '#7a92b8', accent: '#262d3d', trim: '#66d9ff' },
  { id: 'gothic_velvet', label: 'Gothic Crimson', main: '#8c2345', accent: '#241929', trim: '#c8c0d4' },
];

// 22 Distinct Furniture Families -> 22 * 20 = 440 Furniture Items (+ 16 classic aliases = 456!)
const FAMILIES = [
  { id: 'sofa', label: 'Plush Sofa', category: 'Seating', radius: 1.15, seatType: 'sofa' },
  { id: 'loveseat', label: 'Heart Loveseat', category: 'Seating', radius: 0.95, seatType: 'loveseat' },
  { id: 'beanbag', label: 'Cozy Beanbag', category: 'Seating', radius: 0.72, seatType: 'beanbag' },
  { id: 'armchair', label: 'Ribbon Armchair', category: 'Seating', radius: 0.68, seatType: 'chair' },
  { id: 'eggchair', label: 'Hanging Egg Chair', category: 'Seating', radius: 0.75, seatType: 'egg' },
  { id: 'diningchair', label: 'Cafe Chair', category: 'Seating', radius: 0.45, seatType: 'chair' },
  { id: 'canopybed', label: 'Canopy Bed', category: 'Beds', radius: 1.55, seatType: 'bed' },
  { id: 'daybed', label: 'Plush Daybed', category: 'Beds', radius: 1.25, seatType: 'bed' },
  { id: 'coffeetable', label: 'Milkshake Table', category: 'Tables', radius: 1.32, seatType: null },
  { id: 'diningtable', label: 'Dessert Table', category: 'Tables', radius: 1.1, seatType: null },
  { id: 'sidetable', label: 'Cloud Nightstand', category: 'Tables', radius: 0.5, seatType: null },
  { id: 'vanity', label: 'Heart Vanity', category: 'Storage & Desks', radius: 0.75, seatType: 'vanity' },
  { id: 'gamingdesk', label: 'Gaming Desk', category: 'Storage & Desks', radius: 1.05, seatType: 'desk' },
  { id: 'bookshelf', label: 'Pastel Bookshelf', category: 'Storage & Desks', radius: 0.7, seatType: null },
  { id: 'dresser', label: 'Kawaii Dresser', category: 'Storage & Desks', radius: 0.75, seatType: null },
  { id: 'bobacounter', label: 'Boba & Cake Bar', category: 'Arcade & Cafe', radius: 1.25, seatType: 'boba' },
  { id: 'clawmachine', label: 'Claw Machine', category: 'Arcade & Cafe', radius: 0.7, seatType: null },
  { id: 'piano', label: 'Cutie Piano', category: 'Arcade & Cafe', radius: 0.95, seatType: 'piano' },
  { id: 'rug', label: 'Fluffy Round Rug', category: 'Rugs & Plants', radius: 0, seatType: null },
  { id: 'plant', label: 'Blossom Plant', category: 'Rugs & Plants', radius: 0.45, seatType: null },
  { id: 'floorlamp', label: 'Glow Floor Lamp', category: 'Lights & Neon', radius: 0.35, seatType: null },
  { id: 'neonsign', label: 'Heart Neon Sign', category: 'Lights & Neon', radius: 0, seatType: null },
  { id: 'plushie', label: 'Giant Plushie', category: 'Plushies & Decor', radius: 0.55, seatType: null },
  { id: 'tvstand', label: 'Cozy TV Stand', category: 'Plushies & Decor', radius: 0.85, seatType: null },
];

export const FURNITURE_CATEGORIES = [
  'All',
  'Seating',
  'Beds',
  'Tables',
  'Storage & Desks',
  'Arcade & Cafe',
  'Rugs & Plants',
  'Lights & Neon',
  'Plushies & Decor',
];

export const FURNITURE_CATALOG = [];
const CATALOG_MAP = new Map();

// Build 24 * 20 = 480 distinct items!
for (const fam of FAMILIES) {
  for (const ed of EDITIONS) {
    const id = `${fam.id}_${ed.id}`;
    const entry = {
      id,
      family: fam.id,
      label: `${ed.label} ${fam.label}`,
      category: fam.category,
      radius: fam.radius,
      seatType: fam.seatType,
      colors: ed,
    };
    FURNITURE_CATALOG.push(entry);
    CATALOG_MAP.set(id, entry);
  }
}

// Register classic legacy aliases so starter houses & lobby work seamlessly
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
  blossom_plant: 'plant_sakura',
  floor_lamp: 'floorlamp_babypink',
  neon_heart: 'neonsign_hotpink',
};

function resolveItemSpec(type) {
  const mapped = LEGACY_ALIASES[type] || type;
  return CATALOG_MAP.get(mapped) || CATALOG_MAP.get('beanbag_bubblegum');
}

function createMilkshakeMesh(mainColor, accentColor) {
  const g = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    depthWrite: false,
  });
  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.27, 16), glassMat);
  cup.position.y = 0.15;
  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.095, 0.068, 0.2, 16), plasticMat(mainColor, 0.22));
  liquid.position.y = 0.14;
  const cream = new THREE.Mesh(new THREE.SphereGeometry(0.08, 12, 10), plasticMat(accentColor, 0.45));
  cream.position.y = 0.28;
  const straw = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 8), plasticMat('#ff4da6', 0.25));
  straw.position.set(0.03, 0.34, 0.01);
  straw.rotation.z = -0.2;
  g.add(cup, liquid, cream, straw);
  return g;
}

export function getFurnitureMeta(type) {
  return resolveItemSpec(type);
}

export function createFurnitureByType(type) {
  const spec = resolveItemSpec(type);
  const { family, colors } = spec;
  const mainMat = plasticMat(colors.main, 0.36);
  const accMat = plasticMat(colors.accent, 0.28);
  const trimMat = plasticMat(colors.trim, 0.3);

  const g = new THREE.Group();

  switch (family) {
    case 'sofa': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.45, 1.15, 4, 0.12), mainMat);
      base.position.y = 0.28;
      base.castShadow = true;
      const back = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.85, 0.32, 4, 0.1), mainMat);
      back.position.set(0, 0.72, -0.44);
      back.castShadow = true;
      [-1.26, 1.26].forEach((ax) => {
        const arm = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.62, 1.12, 4, 0.1), accMat);
        arm.position.set(ax, 0.48, 0);
        g.add(arm);
      });
      [-0.75, 0.75].forEach((px, i) => {
        const pil = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.36, 0.16, 3, 0.06), i === 0 ? trimMat : accMat);
        pil.position.set(px, 0.65, -0.2);
        pil.rotation.set(-0.25, i === 0 ? 0.2 : -0.2, 0);
        g.add(pil);
      });
      g.add(base, back);
      break;
    }

    case 'loveseat': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.44, 1.05, 4, 0.12), mainMat);
      base.position.y = 0.26;
      base.castShadow = true;
      const back = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.82, 0.28, 4, 0.12), trimMat);
      back.position.set(0, 0.7, -0.4);
      const heart = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), accMat);
      heart.position.set(0, 0.7, -0.2);
      g.add(base, back, heart);
      break;
    }

    case 'beanbag': {
      const baseGeo = new THREE.SphereGeometry(0.76, 22, 16);
      baseGeo.scale(1.05, 0.56, 1.05);
      const baseMesh = new THREE.Mesh(baseGeo, mainMat);
      baseMesh.position.y = 0.36;
      baseMesh.castShadow = true;
      const backGeo = new THREE.SphereGeometry(0.56, 18, 14);
      backGeo.scale(1.08, 0.85, 0.72);
      const backMesh = new THREE.Mesh(backGeo, mainMat);
      backMesh.position.set(0, 0.64, -0.32);
      backMesh.rotation.x = -0.22;
      const seam = new THREE.Mesh(new THREE.TorusGeometry(0.72, 0.024, 8, 24), trimMat);
      seam.rotation.x = Math.PI / 2;
      seam.position.y = 0.32;
      g.add(baseMesh, backMesh, seam);
      break;
    }

    case 'armchair': {
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.42, 0.92, 4, 0.1), mainMat);
      seat.position.y = 0.28;
      seat.castShadow = true;
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.95, 0.72, 0.24, 4, 0.1), trimMat);
      back.position.set(0, 0.68, -0.35);
      [-0.42, 0.42].forEach((ax) => {
        const arm = new THREE.Mesh(new RoundedBoxGeometry(0.18, 0.52, 0.88, 3, 0.07), accMat);
        arm.position.set(ax, 0.42, 0);
        g.add(arm);
      });
      g.add(seat, back);
      break;
    }

    case 'eggchair': {
      const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.08, 22), accMat);
      base.position.y = 0.04;
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.35, 10), accMat);
      stand.position.set(0, 1.18, -0.58);
      const pod = new THREE.Mesh(new THREE.SphereGeometry(0.75, 20, 16, 0, Math.PI * 1.45), accMat);
      pod.rotation.y = Math.PI * 0.78;
      pod.position.set(0, 1.05, 0);
      pod.castShadow = true;
      const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.55, 16, 12), mainMat);
      cushion.scale.set(1.0, 0.45, 0.95);
      cushion.position.set(0, 0.64, 0.05);
      g.add(base, stand, pod, cushion);
      break;
    }

    case 'diningchair': {
      const seat = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.12, 0.6, 3, 0.04), mainMat);
      seat.position.y = 0.48;
      seat.castShadow = true;
      const back = new THREE.Mesh(new RoundedBoxGeometry(0.6, 0.56, 0.1, 3, 0.04), trimMat);
      back.position.set(0, 0.8, -0.25);
      [[-0.24, -0.24], [0.24, -0.24], [-0.24, 0.24], [0.24, 0.24]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.46, 8), accMat);
        leg.position.set(lx, 0.23, lz);
        g.add(leg);
      });
      g.add(seat, back);
      break;
    }

    case 'canopybed': {
      const frame = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.32, 3.0, 4, 0.08), accMat);
      frame.position.y = 0.22;
      frame.castShadow = true;
      const mattress = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.28, 2.8, 4, 0.08), trimMat);
      mattress.position.y = 0.48;
      const blanket = new THREE.Mesh(new RoundedBoxGeometry(2.14, 0.14, 1.85, 4, 0.06), mainMat);
      blanket.position.set(0, 0.58, 0.45);
      [-0.55, 0.55].forEach((px) => {
        const pil = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.18, 0.48, 4, 0.08), accMat);
        pil.position.set(px, 0.68, -0.98);
        g.add(pil);
      });
      [[-1.08, -1.42], [1.08, -1.42], [-1.08, 1.42], [1.08, 1.42]].forEach(([px, pz]) => {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 10), accMat);
        post.position.set(px, 1.35, pz);
        g.add(post);
      });
      const canopy = new THREE.Mesh(
        new RoundedBoxGeometry(2.3, 0.12, 3.0, 3, 0.04),
        plasticMat(colors.trim, 0.4, { transparent: true, opacity: 0.8 })
      );
      canopy.position.y = 2.68;
      g.add(frame, mattress, blanket, canopy);
      break;
    }

    case 'daybed': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.38, 1.3, 4, 0.08), accMat);
      base.position.y = 0.22;
      const pad = new THREE.Mesh(new RoundedBoxGeometry(2.05, 0.2, 1.18, 4, 0.07), mainMat);
      pad.position.y = 0.48;
      const rail = new THREE.Mesh(new RoundedBoxGeometry(2.2, 0.58, 0.18, 3, 0.06), trimMat);
      rail.position.set(0, 0.62, -0.58);
      g.add(base, pad, rail);
      break;
    }

    case 'coffeetable': {
      const top = new THREE.Mesh(new THREE.CylinderGeometry(1.34, 1.3, 0.11, 32), accMat);
      top.position.y = 0.58;
      top.castShadow = true;
      const rim = new THREE.Mesh(new THREE.TorusGeometry(1.32, 0.024, 8, 36), trimMat);
      rim.rotation.x = Math.PI / 2;
      rim.position.y = 0.58;
      for (let i = 0; i < 4; i++) {
        const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.54, 10), accMat);
        leg.position.set(Math.cos(a) * 0.88, 0.27, Math.sin(a) * 0.88);
        g.add(leg);
      }
      [[0.48, 0.38], [-0.5, 0.34], [0.42, -0.46], [-0.42, -0.42]].forEach(([sx, sz]) => {
        const shake = createMilkshakeMesh(colors.main, colors.accent);
        shake.position.set(sx, 0.64, sz);
        g.add(shake);
      });
      g.add(top, rim);
      break;
    }

    case 'diningtable': {
      const top = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.12, 1.35, 3, 0.05), accMat);
      top.position.y = 0.78;
      top.castShadow = true;
      const runner = new THREE.Mesh(new RoundedBoxGeometry(2.12, 0.02, 0.44, 2, 0.01), mainMat);
      runner.position.y = 0.85;
      [[-0.85, -0.5], [0.85, -0.5], [-0.85, 0.5], [0.85, 0.5]].forEach(([lx, lz]) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 0.76, 10), trimMat);
        leg.position.set(lx, 0.38, lz);
        g.add(leg);
      });
      const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.2, 18), mainMat);
      cake.position.y = 0.96;
      g.add(top, runner, cake);
      break;
    }

    case 'sidetable': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(0.78, 0.66, 0.68, 3, 0.06), mainMat);
      body.position.y = 0.36;
      body.castShadow = true;
      const drawer = new THREE.Mesh(new RoundedBoxGeometry(0.64, 0.22, 0.06, 2, 0.02), accMat);
      drawer.position.set(0, 0.45, 0.34);
      const lamp = new THREE.Mesh(
        new THREE.SphereGeometry(0.16, 12, 10),
        new THREE.MeshStandardMaterial({ color: colors.trim, emissive: colors.main, emissiveIntensity: 1.2 })
      );
      lamp.position.y = 0.86;
      g.add(body, drawer, lamp);
      break;
    }

    case 'vanity': {
      const desk = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.12, 0.72, 3, 0.04), accMat);
      desk.position.y = 0.76;
      desk.castShadow = true;
      [-0.62, 0.62].forEach((lx) => {
        const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.74, 10), mainMat);
        leg.position.set(lx, 0.37, 0);
        g.add(leg);
      });
      const ring = new THREE.Mesh(
        new THREE.TorusGeometry(0.45, 0.045, 10, 28),
        new THREE.MeshStandardMaterial({ color: '#ffffff', emissive: colors.main, emissiveIntensity: 1.8 })
      );
      ring.position.set(0, 1.38, -0.24);
      const mirror = new THREE.Mesh(
        new THREE.CircleGeometry(0.42, 24),
        plasticMat(0xffeef8, 0.08, { metalness: 0.35 })
      );
      mirror.position.set(0, 1.38, -0.24);
      const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.45, 18), mainMat);
      stool.position.set(0, 0.225, 0.68);
      g.add(desk, ring, mirror, stool);
      break;
    }

    case 'gamingdesk': {
      const top = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.12, 0.9, 3, 0.04), accMat);
      top.position.y = 0.8;
      top.castShadow = true;
      [-0.85, 0.85].forEach((lx) => {
        const side = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.78, 0.82, 2, 0.03), mainMat);
        side.position.set(lx, 0.39, 0);
        g.add(side);
      });
      const screen = new THREE.Mesh(
        new RoundedBoxGeometry(1.05, 0.62, 0.06, 3, 0.03),
        new THREE.MeshStandardMaterial({ color: colors.trim, emissive: colors.main, emissiveIntensity: 1.4 })
      );
      screen.position.set(0, 1.24, -0.25);
      const cSeat = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.14, 0.58, 3, 0.06), mainMat);
      cSeat.position.set(0, 0.48, 0.78);
      const cBack = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.78, 0.14, 3, 0.06), trimMat);
      cBack.position.set(0, 0.88, 1.04);
      const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.44, 10), accMat);
      cPole.position.set(0, 0.22, 0.78);
      g.add(top, screen, cSeat, cBack, cPole);
      break;
    }

    case 'bookshelf': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.6, 2.4, 0.48, 3, 0.05), accMat);
      body.position.y = 1.2;
      body.castShadow = true;
      g.add(body);
      [0.55, 1.15, 1.75].forEach((sy, idx) => {
        for (let b = 0; b < 5; b++) {
          const book = new THREE.Mesh(
            new RoundedBoxGeometry(0.14, 0.34, 0.32, 2, 0.02),
            b % 2 === idx % 2 ? mainMat : trimMat
          );
          book.position.set(-0.5 + b * 0.22, sy + 0.18, 0.14);
          g.add(book);
        }
      });
      break;
    }

    case 'dresser': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(1.65, 1.15, 0.68, 3, 0.06), mainMat);
      body.position.y = 0.58;
      body.castShadow = true;
      g.add(body);
      [0.32, 0.76].forEach((dy) => {
        const dFront = new THREE.Mesh(new RoundedBoxGeometry(1.42, 0.32, 0.06, 2, 0.02), accMat);
        dFront.position.set(0, dy, 0.34);
        const knob = new THREE.Mesh(new THREE.SphereGeometry(0.05, 8, 8), trimMat);
        knob.position.set(0, dy, 0.39);
        g.add(dFront, knob);
      });
      break;
    }

    case 'bobacounter': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.0, 0.95, 4, 0.08), mainMat);
      body.position.y = 0.5;
      body.castShadow = true;
      const top = new THREE.Mesh(new RoundedBoxGeometry(3.38, 0.12, 1.12, 3, 0.04), accMat);
      top.position.y = 1.04;
      const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.12, 0.2, 16), trimMat);
      stand.position.set(-0.7, 1.18, 0);
      const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.18, 16), accMat);
      cake.position.set(-0.7, 1.34, 0);
      [0.2, 0.75].forEach((bx) => {
        const boba = createMilkshakeMesh(colors.main, colors.accent);
        boba.position.set(bx, 1.1, 0.08);
        g.add(boba);
      });
      [-0.85, 0.85].forEach((sx) => {
        const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.68, 10), accMat);
        pole.position.set(sx, 0.34, 0.95);
        const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 16), trimMat);
        seat.position.set(sx, 0.7, 0.95);
        g.add(pole, seat);
      });
      g.add(body, top, stand, cake);
      break;
    }

    case 'clawmachine': {
      const base = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.95, 1.05, 3, 0.06), mainMat);
      base.position.y = 0.475;
      base.castShadow = true;
      const glass = new THREE.Mesh(
        new THREE.BoxGeometry(1.06, 1.15, 0.96),
        new THREE.MeshPhysicalMaterial({ color: 0xffffff, transparent: true, opacity: 0.32, roughness: 0.08, depthWrite: false })
      );
      glass.position.y = 1.52;
      const cap = new THREE.Mesh(
        new RoundedBoxGeometry(1.18, 0.28, 1.08, 3, 0.06),
        new THREE.MeshStandardMaterial({ color: colors.main, emissive: colors.main, emissiveIntensity: 1.3 })
      );
      cap.position.y = 2.22;
      for (let i = 0; i < 6; i++) {
        const plush = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), i % 2 === 0 ? trimMat : accMat);
        plush.position.set((i % 3 - 1) * 0.25, 1.08 + Math.floor(i / 3) * 0.22, ((i * 7) % 3 - 1) * 0.18);
        g.add(plush);
      }
      g.add(base, glass, cap);
      break;
    }

    case 'piano': {
      const body = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.15, 0.72, 3, 0.05), mainMat);
      body.position.y = 0.575;
      body.castShadow = true;
      const keys = new THREE.Mesh(new RoundedBoxGeometry(1.85, 0.12, 0.34, 2, 0.02), accMat);
      keys.position.set(0, 0.78, 0.44);
      const bench = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.46, 0.48, 3, 0.06), trimMat);
      bench.position.set(0, 0.23, 0.96);
      g.add(body, keys, bench);
      break;
    }

    case 'rug': {
      const outer = new THREE.Mesh(new THREE.CylinderGeometry(3.35, 3.45, 0.08, 36), plasticMat(colors.main, 0.95));
      outer.position.y = 0.04;
      outer.receiveShadow = true;
      const inner = new THREE.Mesh(new THREE.CylinderGeometry(2.35, 2.4, 0.1, 30), plasticMat(colors.trim, 0.95));
      inner.position.y = 0.05;
      inner.receiveShadow = true;
      g.add(outer, inner);
      for (let i = 0; i < 32; i++) {
        const a = (i / 32) * Math.PI * 2;
        const tuft = new THREE.Mesh(new THREE.SphereGeometry(0.26, 8, 6), i % 2 === 0 ? mainMat : trimMat);
        tuft.scale.set(1.15, 0.38, 1.15);
        tuft.position.set(Math.cos(a) * 3.3, 0.05, Math.sin(a) * 3.3);
        g.add(tuft);
      }
      break;
    }

    case 'plant': {
      const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.24, 0.48, 16), accMat);
      pot.position.y = 0.24;
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.08, 0.95, 8), plasticMat('#c48b9f', 0.5));
      trunk.position.y = 0.85;
      [[0, 1.48, 0, 0.46], [-0.28, 1.3, 0.14, 0.34], [0.26, 1.35, -0.1, 0.32]].forEach(([bx, by, bz, br], idx) => {
        const puff = new THREE.Mesh(new THREE.SphereGeometry(br, 12, 10), idx % 2 === 0 ? mainMat : trimMat);
        puff.position.set(bx, by, bz);
        g.add(puff);
      });
      g.add(pot, trunk);
      break;
    }

    case 'floorlamp': {
      const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.5, 10), accMat);
      pole.position.y = 1.25;
      const shade = new THREE.Mesh(
        new THREE.CylinderGeometry(0.28, 0.42, 0.48, 18),
        new THREE.MeshStandardMaterial({ color: colors.trim, emissive: colors.main, emissiveIntensity: 1.0 })
      );
      shade.position.y = 2.55;
      g.add(pole, shade);
      break;
    }

    case 'neonsign': {
      const plaque = new THREE.Mesh(new RoundedBoxGeometry(2.5, 2.2, 0.08, 4, 0.12), accMat);
      plaque.position.y = 2.8;
      const outer = new THREE.Mesh(
        new THREE.TubeGeometry(createHeartCurve(0.064), 52, 0.052, 10, true),
        new THREE.MeshStandardMaterial({ color: colors.main, emissive: colors.main, emissiveIntensity: 2.7 })
      );
      outer.position.set(0, 2.84, 0.09);
      const inner = new THREE.Mesh(
        new THREE.TubeGeometry(createHeartCurve(0.042), 44, 0.03, 8, true),
        new THREE.MeshStandardMaterial({ color: colors.trim, emissive: colors.trim, emissiveIntensity: 2.0 })
      );
      inner.position.set(0, 2.84, 0.08);
      const light = new THREE.PointLight(colors.main, 2.4, 8, 1.6);
      light.position.set(0, 2.84, 0.6);
      g.add(plaque, outer, inner, light);
      break;
    }

    case 'plushie': {
      const body = new THREE.Mesh(new THREE.SphereGeometry(0.45, 16, 14), mainMat);
      body.position.y = 0.44;
      body.castShadow = true;
      const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 16, 14), mainMat);
      head.position.y = 1.02;
      [-0.2, 0.2].forEach((ex) => {
        const ear = new THREE.Mesh(new THREE.SphereGeometry(0.14, 10, 8), trimMat);
        ear.position.set(ex, 1.32, 0);
        g.add(ear);
      });
      const bow = new THREE.Mesh(new RoundedBoxGeometry(0.24, 0.12, 0.08, 2, 0.03), accMat);
      bow.position.set(0, 0.72, 0.38);
      g.add(body, head, bow);
      break;
    }

    case 'tvstand': {
      const consoleMesh = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.52, 0.6, 3, 0.06), accMat);
      consoleMesh.position.y = 0.28;
      const tvFrame = new THREE.Mesh(new RoundedBoxGeometry(1.85, 1.05, 0.08, 3, 0.04), mainMat);
      tvFrame.position.set(0, 1.15, 0);
      const tvScreen = new THREE.Mesh(
        new THREE.PlaneGeometry(1.7, 0.9),
        new THREE.MeshStandardMaterial({ color: colors.trim, emissive: colors.main, emissiveIntensity: 1.1 })
      );
      tvScreen.position.set(0, 1.15, 0.045);
      g.add(consoleMesh, tvFrame, tvScreen);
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
    seats.push({
      id: item.uid,
      label: meta.label,
      seatPos: worldPt(0, 0.52, 0),
      facingAngle: rot,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (meta.seatType === 'sofa') {
    [-0.65, 0.65].forEach((sx, idx) => {
      seats.push({
        id: `${item.uid}-${idx}`,
        label: meta.label,
        seatPos: worldPt(sx, 0.56, 0.08),
        facingAngle: rot,
        mesh,
        baseScale: new THREE.Vector3(1, 1, 1),
      });
    });
  } else if (meta.seatType === 'loveseat') {
    seats.push({
      id: item.uid,
      label: meta.label,
      seatPos: worldPt(0, 0.54, 0.08),
      facingAngle: rot,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (meta.seatType === 'chair') {
    seats.push({
      id: item.uid,
      label: meta.label,
      seatPos: worldPt(0, 0.54, 0.04),
      facingAngle: rot,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (meta.seatType === 'bed') {
    seats.push({
      id: item.uid,
      label: meta.label,
      seatPos: worldPt(0, 0.66, 0.2),
      facingAngle: rot,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (meta.seatType === 'boba') {
    [-0.85, 0.85].forEach((sx, idx) => {
      seats.push({
        id: `${item.uid}-stool-${idx}`,
        label: 'Boba Barstool',
        seatPos: worldPt(sx, 0.78, 0.95),
        facingAngle: rot + Math.PI,
        mesh,
        baseScale: new THREE.Vector3(1, 1, 1),
      });
    });
  } else if (meta.seatType === 'vanity') {
    seats.push({
      id: item.uid,
      label: 'Vanity Stool',
      seatPos: worldPt(0, 0.48, 0.68),
      facingAngle: rot + Math.PI,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (meta.seatType === 'desk') {
    seats.push({
      id: item.uid,
      label: 'Gaming Chair',
      seatPos: worldPt(0, 0.58, 0.78),
      facingAngle: rot + Math.PI,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (meta.seatType === 'egg') {
    seats.push({
      id: item.uid,
      label: meta.label,
      seatPos: worldPt(0, 0.72, 0.06),
      facingAngle: rot,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (meta.seatType === 'piano') {
    seats.push({
      id: item.uid,
      label: 'Piano Bench',
      seatPos: worldPt(0, 0.5, 0.96),
      facingAngle: rot + Math.PI,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  }
}
