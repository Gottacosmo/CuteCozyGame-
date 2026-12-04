import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  FURNITURE_CATALOG,
  FURNITURE_CATEGORIES,
  getFurnitureMeta,
  createFurnitureByType,
  registerSeatsForItem,
} from './furnitureCatalog.js';

export { FURNITURE_CATALOG, FURNITURE_CATEGORIES, getFurnitureMeta };

export const HOUSE_THEMES = {
  wallColors: [
    { id: 'blush', label: 'Blush Pink', color: '#f9c2d6' },
    { id: 'lavender', label: 'Soft Lavender', color: '#dccbff' },
    { id: 'cream', label: 'Cream White', color: '#fff2f7' },
    { id: 'mint', label: 'Pastel Mint', color: '#ccf5e6' },
    { id: 'peach', label: 'Peach Blossom', color: '#ffd3c4' },
  ],
  floorStyles: [
    { id: 'pink_tiles', label: 'Baby Pink Tiles' },
    { id: 'pastel_wood', label: 'Pastel Wood' },
    { id: 'checkered_cream', label: 'Pink Checkered' },
    { id: 'cloud_carpet', label: 'Fluffy Cloud' },
  ],
  trimColors: [
    { id: 'white', label: 'Crisp White', color: '#ffffff' },
    { id: 'lavender', label: 'Lavender', color: '#d8c2ff' },
    { id: 'hotpink', label: 'Bubblegum', color: '#ff8ec7' },
    { id: 'gold', label: 'Pastel Gold', color: '#ffe6b0' },
  ],
  lightingMoods: [
    { id: 'sunset', label: 'Rosy Sunset' },
    { id: 'cotton_candy', label: 'Cotton Candy' },
    { id: 'lavender', label: 'Dreamy Lavender' },
    { id: 'night', label: 'Starry Night' },
  ],
};

function plasticMat(color, roughness = 0.28, extra = {}) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.03,
    ...extra,
  });
}

function createSparkleTexture() {
  const size = 128;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  const cx = size / 2;
  const cy = size / 2;

  const radial = ctx.createRadialGradient(cx, cy, 2, cx, cy, cx);
  radial.addColorStop(0, 'rgba(255, 255, 255, 1)');
  radial.addColorStop(0.25, 'rgba(255, 168, 214, 0.85)');
  radial.addColorStop(0.6, 'rgba(255, 110, 185, 0.25)');
  radial.addColorStop(1, 'rgba(255, 110, 185, 0)');
  ctx.fillStyle = radial;
  ctx.fillRect(0, 0, size, size);

  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.beginPath();
  const outer = size * 0.44;
  const inner = size * 0.08;
  for (let i = 0; i < 8; i++) {
    const r = i % 2 === 0 ? outer : inner;
    const a = (i * Math.PI) / 4;
    const x = cx + Math.cos(a) * r;
    const y = cy + Math.sin(a) * r;
    if (i === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  }
  ctx.closePath();
  ctx.fill();

  const tex = new THREE.CanvasTexture(canvas);
  tex.needsUpdate = true;
  return tex;
}

function createFloorTexture(style = 'pink_tiles') {
  const size = 512;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (style === 'pastel_wood') {
    ctx.fillStyle = '#ffe5dc';
    ctx.fillRect(0, 0, size, size);
    const plankH = 64;
    for (let y = 0; y < size; y += plankH) {
      ctx.fillStyle = (y / plankH) % 2 === 0 ? '#ffe8e0' : '#ffded5';
      ctx.fillRect(0, y, size, plankH - 3);
      ctx.fillStyle = 'rgba(240, 180, 175, 0.45)';
      ctx.fillRect(0, y + plankH - 3, size, 3);
    }
  } else if (style === 'checkered_cream') {
    const step = 128;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const alt = (x / step + y / step) % 2 === 0;
        ctx.fillStyle = alt ? '#fff8fb' : '#ffcce2';
        ctx.fillRect(x, y, step, step);
      }
    }
  } else if (style === 'cloud_carpet') {
    ctx.fillStyle = '#ffeaf4';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.5)';
    for (let i = 0; i < 36; i++) {
      ctx.beginPath();
      ctx.arc((i * 73) % size, (i * 137) % size, 28, 0, Math.PI * 2);
      ctx.fill();
    }
  } else {
    const step = 128;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        const alt = (x / step + y / step) % 2 === 0;
        ctx.fillStyle = alt ? '#ffe4ef' : '#ffd8e7';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
      }
    }
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
    ctx.lineWidth = 3;
    for (let i = 0; i <= size; i += step) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(6, 6);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

function createSheerCurtain(width, height, mat) {
  const geo = new THREE.PlaneGeometry(width, height, 24, 10);
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i);
    const y = pos.getY(i);
    const normalizedY = (height / 2 - y) / height;
    const pleat = Math.sin(x * 18) * (0.06 + normalizedY * 0.05);
    const tiePinch = Math.exp(-Math.pow((normalizedY - 0.62) * 5.0, 2)) * 0.14;
    pos.setZ(i, pleat);
    pos.setX(i, x * (1 - tiePinch));
  }
  geo.computeVertexNormals();
  const mesh = new THREE.Mesh(geo, mat);
  mesh.receiveShadow = true;
  return mesh;
}

function addWindowAssembly(parent, width, height, position, rotationY, trimMat) {
  const winGroup = new THREE.Group();
  winGroup.position.copy(position);
  winGroup.rotation.y = rotationY;

  const sheerCurtainMat = new THREE.MeshPhysicalMaterial({
    color: 0xffb3d5,
    transparent: true,
    opacity: 0.48,
    roughness: 0.52,
    side: THREE.DoubleSide,
    depthWrite: false,
  });
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffeef6,
    transparent: true,
    opacity: 0.22,
    roughness: 0.06,
    depthWrite: false,
  });

  const topFrame = new THREE.Mesh(new RoundedBoxGeometry(width + 0.24, 0.14, 0.42, 3, 0.03), trimMat);
  topFrame.position.y = height / 2;
  const botSill = new THREE.Mesh(new RoundedBoxGeometry(width + 0.4, 0.18, 0.58, 3, 0.04), trimMat);
  botSill.position.y = -height / 2;
  winGroup.add(topFrame, botSill);

  [-width / 2, width / 2].forEach((x) => {
    const side = new THREE.Mesh(new RoundedBoxGeometry(0.14, height, 0.42, 3, 0.03), trimMat);
    side.position.x = x;
    winGroup.add(side);
  });

  const vMul = new THREE.Mesh(new THREE.BoxGeometry(0.07, height, 0.08), trimMat);
  const hMul = new THREE.Mesh(new THREE.BoxGeometry(width, 0.07, 0.08), trimMat);
  hMul.position.y = 0.35;
  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glassMat);
  winGroup.add(vMul, hMul, glass);

  const rodW = width + 1.05;
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, rodW, 10), trimMat);
  rod.rotation.z = Math.PI / 2;
  rod.position.set(0, height / 2 + 0.32, 0.28);
  winGroup.add(rod);

  const cW = width * 0.42;
  const cH = height + 0.75;
  const cL = createSheerCurtain(cW, cH, sheerCurtainMat);
  cL.position.set(-width / 2 - 0.1, 0.02, 0.28);
  const cR = createSheerCurtain(cW, cH, sheerCurtainMat);
  cR.position.set(width / 2 + 0.1, 0.02, 0.28);
  winGroup.add(cL, cR);

  parent.add(winGroup);
}

function addFairyLights(parent, W, D, H) {
  const wireMat = plasticMat(0xfff5fa, 0.4);
  const pinkBulb = new THREE.MeshStandardMaterial({ color: 0xff88c8, emissive: 0xff66b8, emissiveIntensity: 2.3 });
  const whiteBulb = new THREE.MeshStandardMaterial({ color: 0xfff5ea, emissive: 0xffe4cc, emissiveIntensity: 2.2 });
  const bulbGeo = new THREE.SphereGeometry(0.075, 10, 8);
  const hw = W / 2 - 0.6;
  const hd = D / 2 - 0.6;
  const strings = [
    [new THREE.Vector3(-hw, H - 0.35, -hd), new THREE.Vector3(hw, H - 0.35, hd)],
    [new THREE.Vector3(-hw, H - 0.35, hd), new THREE.Vector3(hw, H - 0.35, -hd)],
    [new THREE.Vector3(-hw, H - 0.35, -2.2), new THREE.Vector3(hw, H - 0.35, -2.2)],
    [new THREE.Vector3(-hw, H - 0.35, 3.0), new THREE.Vector3(hw, H - 0.35, 3.0)],
  ];

  strings.forEach(([pA, pB], sIdx) => {
    const pts = [];
    for (let i = 0; i <= 22; i++) {
      const t = i / 22;
      const p = new THREE.Vector3().lerpVectors(pA, pB, t);
      p.y -= Math.sin(t * Math.PI) * 0.72;
      pts.push(p);
    }
    const curve = new THREE.CatmullRomCurve3(pts);
    parent.add(new THREE.Mesh(new THREE.TubeGeometry(curve, 28, 0.014, 6, false), wireMat));

    for (let b = 1; b < 16; b++) {
      const pos = curve.getPoint(b / 16);
      const bulb = new THREE.Mesh(bulbGeo, (b + sIdx) % 2 === 0 ? pinkBulb : whiteBulb);
      bulb.position.set(pos.x, pos.y - 0.06, pos.z);
      parent.add(bulb);
    }
  });
}

function createSparkleEmitter(centerX, centerZ) {
  const count = 85;
  const positions = new Float32Array(count * 3);
  const meta = [];
  for (let i = 0; i < count; i++) {
    const px = centerX + (Math.random() - 0.5) * 4.6;
    const py = 0.35 + Math.random() * 4.2;
    const pz = centerZ + (Math.random() - 0.5) * 4.6;
    positions[i * 3] = px;
    positions[i * 3 + 1] = py;
    positions[i * 3 + 2] = pz;
    meta.push({
      baseX: px,
      baseZ: pz,
      speedY: 0.18 + Math.random() * 0.25,
      phase: Math.random() * Math.PI * 2,
      sway: 0.12 + Math.random() * 0.18,
    });
  }
  const geo = new THREE.BufferGeometry();
  geo.setAttribute('position', new THREE.BufferAttribute(positions, 3));
  const mat = new THREE.PointsMaterial({
    map: createSparkleTexture(),
    color: 0xffa6d5,
    size: 0.34,
    transparent: true,
    opacity: 0.85,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
  });
  const points = new THREE.Points(geo, mat);

  function update(elapsed) {
    const attr = geo.attributes.position;
    for (let i = 0; i < count; i++) {
      const m = meta[i];
      let y = attr.getY(i) + m.speedY * 0.016;
      if (y > 4.6) y = 0.35;
      attr.setXYZ(
        i,
        m.baseX + Math.sin(elapsed * 1.2 + m.phase) * m.sway,
        y,
        m.baseZ + Math.cos(elapsed * 1.0 + m.phase) * m.sway
      );
    }
    attr.needsUpdate = true;
    mat.opacity = 0.68 + Math.sin(elapsed * 2.2) * 0.18;
  }

  return { points, update };
}

/**
 * Builds the Grand Main Lobby (24 x 24) packed with furniture & hangouts.
 */
export function buildMainLobby(scene) {
  const roomGroup = new THREE.Group();
  roomGroup.name = 'MainLobby';
  scene.add(roomGroup);

  const seats = [];
  const colliders = [];
  const W = 24;
  const D = 24;
  const H = 6.4;
  const halfW = W / 2;
  const halfD = D / 2;

  const blushWallMat = plasticMat(0xf8bfd4, 0.38);
  const whiteTrimMat = plasticMat(0xffffff, 0.22);
  const floorMat = new THREE.MeshStandardMaterial({
    map: createFloorTexture('pink_tiles'),
    roughness: 0.22,
    metalness: 0.04,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, D), floorMat);
  floor.position.set(0, -0.15, 0);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.3, D + 0.6), plasticMat(0xffeaf2, 0.4));
  ceiling.position.set(0, H + 0.15, 0);
  roomGroup.add(ceiling);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, H, D), blushWallMat);
  rightWall.position.set(halfW + 0.175, H / 2, 0);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.35), blushWallMat);
  frontWall.position.set(0, H / 2, halfD + 0.175);
  frontWall.receiveShadow = true;
  roomGroup.add(frontWall);

  const backSegs = [
    { x: 0, y: 0.725, w: W, h: 1.45 },
    { x: 0, y: 5.625, w: W, h: 1.55 },
    { x: -9.8, y: 3.15, w: 4.4, h: 3.4 },
    { x: -2.6, y: 3.15, w: 1.8, h: 3.4 },
    { x: 7.4, y: 3.15, w: 9.2, h: 3.4 },
  ];
  backSegs.forEach((s) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, 0.35), blushWallMat);
    m.position.set(s.x, s.y, -halfD - 0.175);
    m.receiveShadow = true;
    roomGroup.add(m);
  });
  addWindowAssembly(roomGroup, 4.4, 3.4, new THREE.Vector3(-5.5, 3.15, -halfD), 0, whiteTrimMat);
  addWindowAssembly(roomGroup, 4.4, 3.4, new THREE.Vector3(0.5, 3.15, -halfD), 0, whiteTrimMat);

  const leftSegs = [
    { z: 0, y: 0.7, d: D, h: 1.4 },
    { z: 0, y: 5.65, d: D, h: 1.5 },
    { z: -8.0, y: 3.15, d: 8.0, h: 3.5 },
    { z: 8.0, y: 3.15, d: 8.0, h: 3.5 },
  ];
  leftSegs.forEach((s) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, s.h, s.d), blushWallMat);
    m.position.set(-halfW - 0.175, s.y, s.z);
    m.receiveShadow = true;
    roomGroup.add(m);
  });
  addWindowAssembly(roomGroup, 8.0, 3.5, new THREE.Vector3(-halfW, 3.15, 0), Math.PI / 2, whiteTrimMat);

  [
    { x: 0, y: 0.14, z: -halfD + 0.04, w: W, h: 0.28, d: 0.08 },
    { x: 0, y: 0.14, z: halfD - 0.04, w: W, h: 0.28, d: 0.08 },
    { x: -halfW + 0.04, y: 0.14, z: 0, w: 0.08, h: 0.28, d: D },
    { x: halfW - 0.04, y: 0.14, z: 0, w: 0.08, h: 0.28, d: D },
    { x: 0, y: H - 0.12, z: -halfD + 0.05, w: W, h: 0.24, d: 0.1 },
    { x: 0, y: H - 0.12, z: halfD - 0.05, w: W, h: 0.24, d: 0.1 },
    { x: -halfW + 0.05, y: H - 0.12, z: 0, w: 0.1, h: 0.24, d: D },
    { x: halfW - 0.05, y: H - 0.12, z: 0, w: 0.1, h: 0.24, d: D },
  ].forEach((t) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), whiteTrimMat);
    m.position.set(t.x, t.y, t.z);
    roomGroup.add(m);
  });

  // CENTERPIECE: Fluffy Pastel Pink Rug + Coffee Table + 6 Circle Beanbags
  const centerItems = [
    { uid: 'lobby-rug', type: 'rug_babypink', x: 0, z: 0, rotY: 0 },
    { uid: 'lobby-table', type: 'coffeetable_cream', x: 0, z: 0, rotY: 0 },
    // Boba & Dessert Cafe Zone
    { uid: 'lobby-boba', type: 'bobacounter_strawberry', x: -8.2, z: -9.5, rotY: 0 },
    { uid: 'lobby-cafe-tbl1', type: 'diningtable_babypink', x: -8.2, z: -4.8, rotY: 0 },
    { uid: 'lobby-cafe-ch1', type: 'diningchair_blush', x: -9.7, z: -4.8, rotY: Math.PI / 2 },
    { uid: 'lobby-cafe-ch2', type: 'diningchair_lavender', x: -6.7, z: -4.8, rotY: -Math.PI / 2 },
    { uid: 'lobby-plant-bl', type: 'plant_sakura', x: -10.8, z: -10.8, rotY: 0 },
    // Cozy Sofa & TV Lounge
    { uid: 'lobby-sofa', type: 'sofa_blush', x: -8.8, z: 6.4, rotY: Math.PI / 2 },
    { uid: 'lobby-tv', type: 'tvstand_cream', x: -4.4, z: 6.4, rotY: -Math.PI / 2 },
    { uid: 'lobby-loveseat', type: 'loveseat_lavender', x: -8.6, z: 10.2, rotY: 0.6 },
    { uid: 'lobby-books', type: 'bookshelf_cream', x: -11.4, z: 3.4, rotY: Math.PI / 2 },
    { uid: 'lobby-lamp', type: 'floorlamp_babypink', x: -10.8, z: 9.8, rotY: 0 },
    { uid: 'lobby-plush-1', type: 'plushie_strawberry', x: -10.6, z: 4.9, rotY: 0.9 },
    // Gaming & Vanity Corner
    { uid: 'lobby-gaming', type: 'gamingdesk_bubblegum', x: 9.8, z: 5.5, rotY: -Math.PI / 2 },
    { uid: 'lobby-vanity', type: 'vanity_blush', x: 9.8, z: 9.2, rotY: -Math.PI / 2 },
    { uid: 'lobby-dresser', type: 'dresser_lavender', x: 11.1, z: 3.0, rotY: -Math.PI / 2 },
    // Claw Machine Arcade
    { uid: 'lobby-claw-1', type: 'clawmachine_bubblegum', x: 11.1, z: -1.8, rotY: -Math.PI / 2 },
    { uid: 'lobby-claw-2', type: 'clawmachine_lavender', x: 11.1, z: 0.2, rotY: -Math.PI / 2 },
    { uid: 'lobby-claw-3', type: 'clawmachine_mint', x: 11.1, z: -3.8, rotY: -Math.PI / 2 },
    // Egg Chair, Piano & Plushies
    { uid: 'lobby-egg', type: 'eggchair_blush', x: 3.6, z: 9.6, rotY: Math.PI },
    { uid: 'lobby-piano', type: 'piano_babypink', x: -2.5, z: 11.0, rotY: Math.PI },
    { uid: 'lobby-armchair', type: 'armchair_mint', x: 6.2, z: 9.8, rotY: -2.4 },
    { uid: 'lobby-plant-fr', type: 'plant_sakura', x: 10.8, z: 10.8, rotY: 0 },
    { uid: 'lobby-plush-2', type: 'plushie_cloud', x: 5.6, z: -6.2, rotY: 0.3 },
    // Photo Booth Neon Heart Sign
    { uid: 'lobby-neon', type: 'neonsign_hotpink', x: 8.2, z: -11.7, rotY: 0 },
  ];

  // Circle of 6 alternating bubblegum pink & white beanbags
  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const bx = Math.cos(a) * 3.0;
    const bz = Math.sin(a) * 3.0;
    centerItems.push({
      uid: `lobby-bb-${i}`,
      type: i % 2 === 0 ? 'beanbag_bubblegum' : 'beanbag_cream',
      x: bx,
      z: bz,
      rotY: Math.atan2(-bx, -bz),
    });
  }

  centerItems.forEach((item) => {
    const mesh = createFurnitureByType(item.type);
    mesh.position.set(item.x, 0, item.z);
    mesh.rotation.y = item.rotY;
    roomGroup.add(mesh);
    registerSeatsForItem(item, mesh, seats);
    const meta = getFurnitureMeta(item.type);
    if (meta && meta.radius > 0) {
      colliders.push({ x: item.x, z: item.z, radius: meta.radius });
    }
  });

  // Photo Booth Stage & Bench
  const boothStage = new THREE.Mesh(
    new RoundedBoxGeometry(4.8, 0.1, 4.6, 4, 0.04),
    plasticMat(0xffd2e7, 0.45)
  );
  boothStage.position.set(8.2, 0.05, -8.5);
  roomGroup.add(boothStage);

  const boothBench = new THREE.Group();
  boothBench.position.set(8.2, 0, -10.2);
  const benchCush = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.28, 0.85, 4, 0.1), plasticMat(0xff80bf, 0.4));
  benchCush.position.y = 0.56;
  boothBench.add(benchCush);
  [-0.75, 0.75].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.45, 12), whiteTrimMat);
    leg.position.set(lx, 0.22, 0);
    boothBench.add(leg);
  });
  roomGroup.add(boothBench);
  seats.push({
    id: 'lobby-photobooth-bench',
    label: 'Photo Booth Bench',
    seatPos: new THREE.Vector3(8.2, 0.7, -10.2),
    facingAngle: 0,
    mesh: boothBench,
    baseScale: new THREE.Vector3(1, 1, 1),
  });

  addFairyLights(roomGroup, W, D, H);
  const sparkles = createSparkleEmitter(8.2, -8.8);
  roomGroup.add(sparkles.points);

  const cloudMat = plasticMat(0xffd4e8, 0.9, { emissive: 0xffa8ce, emissiveIntensity: 0.25 });
  [[-19, 4.5, -6], [-21, 6, 4], [-6, 5, -20], [3, 5.5, -21]].forEach(([cx, cy, cz]) => {
    const puff = new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 10), cloudMat);
    puff.scale.set(1.6, 0.65, 1.1);
    puff.position.set(cx, cy, cz);
    roomGroup.add(puff);
  });

  return {
    group: roomGroup,
    isHouse: false,
    isObby: false,
    seats,
    colliders,
    bounds: { minX: -halfW + 0.6, maxX: halfW - 0.6, minZ: -halfD + 0.6, maxZ: halfD - 0.6 },
    photoBoothCenter: new THREE.Vector3(8.2, 0, -8.8),
    update(elapsed) {
      sparkles.update(elapsed);
    },
    dispose() {
      scene.remove(roomGroup);
    },
  };
}

/**
 * Builds a customizable, fully-furnished Player House (20 x 18).
 */
export function buildPlayerHouse(scene, houseData) {
  const roomGroup = new THREE.Group();
  roomGroup.name = `PlayerHouse_${houseData.code}`;
  scene.add(roomGroup);

  const W = 20;
  const D = 18;
  const H = 6.0;
  const halfW = W / 2;
  const halfD = D / 2;

  const seats = [];
  const colliders = [];
  const furnitureMap = new Map();

  let theme = { ...(houseData.theme || {}) };
  let wallMat = plasticMat(theme.wallColor || '#f9c2d6', 0.38);
  let trimMat = plasticMat(theme.trimColor || '#ffffff', 0.22);
  let floorMat = new THREE.MeshStandardMaterial({
    map: createFloorTexture(theme.floorStyle || 'pink_tiles'),
    roughness: 0.24,
    metalness: 0.03,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, D), floorMat);
  floor.position.set(0, -0.15, 0);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.3, D + 0.5), plasticMat(0xffeef5, 0.4));
  ceiling.position.set(0, H + 0.15, 0);
  roomGroup.add(ceiling);

  function addWall(w, h, d, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    roomGroup.add(m);
  }

  addWall(0.35, H, D, halfW + 0.175, H / 2, 0);
  addWall(W, H, 0.35, 0, H / 2, halfD + 0.175);
  addWall(W, 1.45, 0.35, 0, 0.725, -halfD - 0.175);
  addWall(W, 1.35, 0.35, 0, 5.325, -halfD - 0.175);
  addWall(4.0, 3.2, 0.35, -8.0, 3.05, -halfD - 0.175);
  addWall(11.6, 3.2, 0.35, 4.2, 3.05, -halfD - 0.175);
  addWindowAssembly(roomGroup, 4.4, 3.2, new THREE.Vector3(-3.8, 3.05, -halfD), 0, trimMat);

  addWall(0.35, 1.4, D, -halfW - 0.175, 0.7, 0);
  addWall(0.35, 1.4, D, -halfW - 0.175, 5.3, 0);
  addWall(0.35, 3.2, 5.8, -halfW - 0.175, 3.0, -6.1);
  addWall(0.35, 3.2, 5.8, -halfW - 0.175, 3.0, 6.1);
  addWindowAssembly(roomGroup, 6.4, 3.2, new THREE.Vector3(-halfW, 3.0, 0), Math.PI / 2, trimMat);

  [
    { x: 0, y: 0.14, z: -halfD + 0.04, w: W, h: 0.28, d: 0.08 },
    { x: 0, y: 0.14, z: halfD - 0.04, w: W, h: 0.28, d: 0.08 },
    { x: -halfW + 0.04, y: 0.14, z: 0, w: 0.08, h: 0.28, d: D },
    { x: halfW - 0.04, y: 0.14, z: 0, w: 0.08, h: 0.28, d: D },
    { x: 0, y: H - 0.12, z: -halfD + 0.05, w: W, h: 0.24, d: 0.1 },
    { x: 0, y: H - 0.12, z: halfD - 0.05, w: W, h: 0.24, d: 0.1 },
    { x: -halfW + 0.05, y: H - 0.12, z: 0, w: 0.1, h: 0.24, d: D },
    { x: halfW - 0.05, y: H - 0.12, z: 0, w: 0.1, h: 0.24, d: D },
  ].forEach((t) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(t.w, t.h, t.d), trimMat);
    m.position.set(t.x, t.y, t.z);
    roomGroup.add(m);
  });

  addFairyLights(roomGroup, W, D, H);

  const selectionRing = new THREE.Mesh(
    new THREE.RingGeometry(0.9, 1.12, 32),
    new THREE.MeshBasicMaterial({ color: 0xff3e96, side: THREE.DoubleSide })
  );
  selectionRing.rotation.x = -Math.PI / 2;
  selectionRing.position.y = 0.03;
  selectionRing.visible = false;
  roomGroup.add(selectionRing);

  const furnitureGroup = new THREE.Group();
  roomGroup.add(furnitureGroup);

  function rebuildFurniture(list) {
    while (furnitureGroup.children.length > 0) {
      furnitureGroup.remove(furnitureGroup.children[0]);
    }
    seats.length = 0;
    colliders.length = 0;
    furnitureMap.clear();

    (list || []).forEach((item) => {
      const mesh = createFurnitureByType(item.type);
      mesh.position.set(item.x || 0, 0, item.z || 0);
      mesh.rotation.y = item.rotY || 0;
      mesh.userData.furnitureUid = item.uid;
      furnitureGroup.add(mesh);
      furnitureMap.set(item.uid, { item, mesh });

      registerSeatsForItem(item, mesh, seats);
      const meta = getFurnitureMeta(item.type);
      if (meta && meta.radius > 0) {
        colliders.push({ x: item.x, z: item.z, radius: meta.radius });
      }
    });
  }

  rebuildFurniture(houseData.furniture || []);

  function applyTheme(newTheme) {
    theme = { ...theme, ...newTheme };
    if (newTheme.wallColor) wallMat.color.set(newTheme.wallColor);
    if (newTheme.trimColor) trimMat.color.set(newTheme.trimColor);
    if (newTheme.floorStyle) {
      if (floorMat.map) floorMat.map.dispose();
      floorMat.map = createFloorTexture(newTheme.floorStyle);
      floorMat.needsUpdate = true;
    }
  }

  function setSelectedUid(uid) {
    if (!uid || !furnitureMap.has(uid)) {
      selectionRing.visible = false;
      return;
    }
    const { mesh } = furnitureMap.get(uid);
    selectionRing.position.set(mesh.position.x, 0.035, mesh.position.z);
    selectionRing.visible = true;
  }

  return {
    group: roomGroup,
    floorMesh: floor,
    furnitureGroup,
    isHouse: true,
    isObby: false,
    houseCode: houseData.code,
    seats,
    colliders,
    bounds: { minX: -halfW + 0.6, maxX: halfW - 0.6, minZ: -halfD + 0.6, maxZ: halfD - 0.6 },
    photoBoothCenter: new THREE.Vector3(1.8, 0, -7.8),
    applyTheme,
    rebuildFurniture,
    setSelectedUid,
    getFurnitureItem(uid) {
      const entry = furnitureMap.get(uid);
      return entry ? entry.item : null;
    },
    update() {},
    dispose() {
      scene.remove(roomGroup);
    },
  };
}

/**
 * Builds the 12-Checkpoint Pastel Sky Obby Course!
 * Includes static macaron platforms, moving platforms, spinning neon sweepers,
 * bouncy jelly pads, disappearing sugar tiles, and a Finish Trophy Podium.
 */
export function buildObbyCourse(scene) {
  const obbyGroup = new THREE.Group();
  obbyGroup.name = 'SkyObbyCourse';
  scene.add(obbyGroup);

  const platforms = []; // { x, y, z, hw, hh, hd, mesh, active, moving, bounce, checkpointIndex, isFinish, deltaX, deltaZ }
  const hazards = [];   // spinning neon bars
  const checkpoints = [];

  const pinkColors = [0xff8ec7, 0xffb8da, 0xd8c2ff, 0xffffff, 0xff6eb4, 0xa8f0d8];

  function addPlatform({
    x, y, z, w = 3.2, h = 0.5, d = 3.2,
    color = 0xffb8da, moving = null, bounce = false,
    blinking = false, blinkPhase = 0, checkpointIndex = null, isFinish = false,
  }) {
    const mat = plasticMat(color, 0.3, {
      transparent: blinking,
      opacity: 1,
      emissive: bounce ? 0xff3e96 : isFinish ? 0xffc864 : 0x000000,
      emissiveIntensity: bounce ? 1.1 : isFinish ? 0.6 : 0,
    });
    const mesh = new THREE.Mesh(new RoundedBoxGeometry(w, h, d, 3, 0.1), mat);
    mesh.position.set(x, y - h / 2, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    obbyGroup.add(mesh);

    const plat = {
      baseX: x, baseY: y, baseZ: z,
      x, y, z,
      hw: w / 2, hh: h, hd: d / 2,
      mesh, mat,
      active: true,
      moving,
      bounce,
      blinking,
      blinkPhase,
      checkpointIndex,
      isFinish,
      deltaX: 0,
      deltaZ: 0,
    };
    platforms.push(plat);

    if (checkpointIndex !== null) {
      const pad = new THREE.Mesh(
        new THREE.CylinderGeometry(0.95, 1.05, 0.14, 24),
        new THREE.MeshStandardMaterial({
          color: 0xffffff,
          emissive: isFinish ? 0xffd166 : 0xff4da6,
          emissiveIntensity: 1.6,
        })
      );
      pad.position.set(x, y + 0.08, z);
      obbyGroup.add(pad);
      checkpoints.push({ index: checkpointIndex, x, y: y + 0.15, z, padMat: pad.material });
    }
    return plat;
  }

  function addSweeper(x, y, z, length = 3.6, speed = 2.0) {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.7, 12), plasticMat(0xffffff, 0.2));
    pole.position.set(x, y + 0.35, z);
    obbyGroup.add(pole);

    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.13, 0.13, length, 12),
      new THREE.MeshStandardMaterial({ color: 0xff2e93, emissive: 0xff1c8a, emissiveIntensity: 2.2 })
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(x, y + 0.55, z);
    obbyGroup.add(bar);

    hazards.push({ x, y: y + 0.55, z, halfLen: length / 2, speed, mesh: bar, angle: 0 });
  }

  // Stage 0: Starting Cloud Plaza (Checkpoint 0)
  addPlatform({ x: 0, y: 0, z: 0, w: 7, h: 0.7, d: 7, color: 0xffe0ef, checkpointIndex: 0 });

  // Stage 1: Pastel Macaron Stepping Stones
  addPlatform({ x: 0, y: 0.4, z: -5.4, w: 2.8, d: 2.8, color: pinkColors[0] });
  addPlatform({ x: -2.2, y: 0.9, z: -9.2, w: 2.6, d: 2.6, color: pinkColors[2] });
  addPlatform({ x: 1.8, y: 1.4, z: -12.8, w: 2.6, d: 2.6, color: pinkColors[1] });
  addPlatform({ x: 0, y: 1.8, z: -17.0, w: 4.5, d: 4.5, color: 0xffeaf4, checkpointIndex: 1 });

  // Stage 2: Moving Cloud Platforms
  addPlatform({
    x: 0, y: 2.0, z: -22.5, w: 3.0, d: 3.0, color: pinkColors[2],
    moving: { axis: 'x', range: 3.2, speed: 1.35, phase: 0 },
  });
  addPlatform({
    x: 0, y: 2.4, z: -27.5, w: 3.0, d: 3.0, color: pinkColors[0],
    moving: { axis: 'x', range: 3.2, speed: 1.55, phase: Math.PI },
  });
  addPlatform({ x: 0, y: 2.7, z: -33.0, w: 4.6, d: 4.6, color: 0xffeaf4, checkpointIndex: 2 });

  // Stage 3: Bouncy Jelly Pad Ascent!
  addPlatform({ x: 0, y: 2.8, z: -38.0, w: 2.6, d: 2.6, color: 0xff3e96, bounce: true });
  addPlatform({ x: 0, y: 6.2, z: -43.5, w: 4.2, d: 4.2, color: pinkColors[5], checkpointIndex: 3 });

  // Stage 4: Spinning Neon Sweeper Bridge
  addPlatform({ x: 0, y: 6.2, z: -50.5, w: 3.6, d: 9.0, color: pinkColors[3] });
  addSweeper(0, 6.2, -48.5, 3.8, 2.0);
  addSweeper(0, 6.2, -52.5, 3.8, -2.3);
  addPlatform({ x: 0, y: 6.2, z: -57.5, w: 4.6, d: 4.6, color: 0xffeaf4, checkpointIndex: 4 });

  // Stage 5: Blinking Sugar Tiles
  addPlatform({ x: -1.8, y: 6.4, z: -62.5, w: 2.4, d: 2.4, color: pinkColors[0], blinking: true, blinkPhase: 0 });
  addPlatform({ x: 1.8, y: 6.6, z: -66.0, w: 2.4, d: 2.4, color: pinkColors[2], blinking: true, blinkPhase: 1.6 });
  addPlatform({ x: -1.5, y: 6.9, z: -69.5, w: 2.4, d: 2.4, color: pinkColors[1], blinking: true, blinkPhase: 0.8 });
  addPlatform({ x: 0, y: 7.2, z: -74.5, w: 4.8, d: 4.8, color: 0xffeaf4, checkpointIndex: 5 });

  // Stage 6: Final Bounce + Moving Bridge to Trophy Podium!
  addPlatform({ x: 0, y: 7.3, z: -79.5, w: 2.6, d: 2.6, color: 0xff3e96, bounce: true });
  addPlatform({
    x: 0, y: 10.6, z: -85.5, w: 3.2, d: 3.2, color: pinkColors[2],
    moving: { axis: 'z', range: 2.2, speed: 1.5, phase: 0 },
  });
  addPlatform({ x: 0, y: 11.0, z: -93.0, w: 8.0, d: 8.0, color: 0xfff0c4, checkpointIndex: 6, isFinish: true });

  // Decorative Giant Crown/Heart Trophy on Finish Podium
  const trophy = new THREE.Mesh(
    new THREE.OctahedronGeometry(1.1, 0),
    new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffaa00, emissiveIntensity: 0.9 })
  );
  trophy.position.set(0, 13.0, -94.8);
  obbyGroup.add(trophy);

  // Decorative floating pastel clouds around the obby sky
  const cloudMat = plasticMat(0xffd6eb, 0.9, { emissive: 0xffa8ce, emissiveIntensity: 0.25 });
  for (let i = 0; i < 14; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(2.6 + (i % 3), 12, 10), cloudMat);
    c.scale.set(1.6, 0.6, 1.2);
    c.position.set((i % 2 === 0 ? -1 : 1) * (10 + (i % 4) * 3), (i % 5) * 2.5 - 2, -i * 7);
    obbyGroup.add(c);
  }

  const sparkles = createSparkleEmitter(0, -93.0);
  sparkles.points.position.y = 11.0;
  obbyGroup.add(sparkles.points);

  return {
    group: obbyGroup,
    isHouse: false,
    isObby: true,
    seats: [],
    colliders: [],
    platforms,
    hazards,
    checkpoints,
    bounds: { minX: -40, maxX: 40, minZ: -115, maxZ: 20 },
    photoBoothCenter: new THREE.Vector3(0, 11.0, -93.0),
    update(elapsed, dt) {
      trophy.rotation.y = elapsed * 1.4;
      trophy.position.y = 13.0 + Math.sin(elapsed * 2.2) * 0.25;
      sparkles.update(elapsed);

      for (const p of platforms) {
        if (p.moving) {
          const prevX = p.x;
          const prevZ = p.z;
          const offset = Math.sin(elapsed * p.moving.speed + p.moving.phase) * p.moving.range;
          p.x = p.moving.axis === 'x' ? p.baseX + offset : p.baseX;
          p.z = p.moving.axis === 'z' ? p.baseZ + offset : p.baseZ;
          p.deltaX = p.x - prevX;
          p.deltaZ = p.z - prevZ;
          p.mesh.position.set(p.x, p.y - p.hh / 2, p.z);
        }
        if (p.blinking) {
          const wave = Math.sin(elapsed * 1.8 + p.blinkPhase);
          p.active = wave > -0.35;
          p.mat.opacity = p.active ? (wave < 0 ? 0.55 : 1.0) : 0.12;
        }
      }

      for (const h of hazards) {
        h.angle += h.speed * (dt || 0.016);
        h.mesh.rotation.y = h.angle;
      }
    },
    dispose() {
      scene.remove(obbyGroup);
    },
  };
}
