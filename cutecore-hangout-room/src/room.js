import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';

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

export const FURNITURE_CATALOG = [
  { id: 'pastel_sofa', label: 'Pastel Sofa', radius: 1.15 },
  { id: 'beanbag_pink', label: 'Pink Beanbag', radius: 0.72 },
  { id: 'beanbag_white', label: 'White Beanbag', radius: 0.72 },
  { id: 'coffee_table', label: 'Milkshake Table', radius: 1.35 },
  { id: 'fluffy_rug', label: 'Fluffy Pink Rug', radius: 0 },
  { id: 'canopy_bed', label: 'Canopy Bed', radius: 1.55 },
  { id: 'boba_counter', label: 'Boba & Cake Bar', radius: 1.25 },
  { id: 'vanity_mirror', label: 'Heart Vanity', radius: 0.75 },
  { id: 'gaming_desk', label: 'Pink Gaming Desk', radius: 1.05 },
  { id: 'tv_stand', label: 'Cozy TV Stand', radius: 0.85 },
  { id: 'bookshelf', label: 'Pastel Bookshelf', radius: 0.7 },
  { id: 'claw_machine', label: 'Claw Machine', radius: 0.7 },
  { id: 'egg_chair', label: 'Hanging Egg Chair', radius: 0.75 },
  { id: 'blossom_plant', label: 'Blossom Plant', radius: 0.45 },
  { id: 'floor_lamp', label: 'Pastel Floor Lamp', radius: 0.35 },
  { id: 'neon_heart', label: 'Heart Neon Sign', radius: 0 },
];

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
    // Baby pink smooth plastic tiles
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

function createHeartCurve(scale = 0.085) {
  const points = [];
  const steps = 64;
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

function createStrawberryMilkshake() {
  const group = new THREE.Group();
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.42,
    roughness: 0.08,
    depthWrite: false,
  });
  const shakeMat = plasticMat(0xff8ec4, 0.22, { emissive: 0xff70b5, emissiveIntensity: 0.06 });
  const creamMat = plasticMat(0xfff9fc, 0.45);
  const strawPinkMat = plasticMat(0xff4da0, 0.25);
  const strawWhiteMat = plasticMat(0xffffff, 0.25);

  const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.075, 0.27, 20), glassMat);
  cup.position.y = 0.15;
  group.add(cup);

  const liquid = new THREE.Mesh(new THREE.CylinderGeometry(0.098, 0.07, 0.21, 18), shakeMat);
  liquid.position.y = 0.14;
  group.add(liquid);

  const swirl = new THREE.Mesh(new THREE.TorusGeometry(0.062, 0.03, 10, 18), creamMat);
  swirl.rotation.x = Math.PI / 2;
  swirl.position.y = 0.27;
  group.add(swirl);

  const peak = new THREE.Mesh(new THREE.ConeGeometry(0.04, 0.065, 14), creamMat);
  peak.position.y = 0.32;
  group.add(peak);

  for (let i = 0; i < 5; i++) {
    const seg = new THREE.Mesh(
      new THREE.CylinderGeometry(0.011, 0.011, 0.042, 8),
      i % 2 === 0 ? strawPinkMat : strawWhiteMat
    );
    seg.position.set(0.03, 0.24 + i * 0.04, 0.01);
    seg.rotation.z = -0.2;
    group.add(seg);
  }
  return group;
}

function createBeanbagChair(isPink) {
  const group = new THREE.Group();
  const mainMat = plasticMat(isPink ? 0xff77bb : 0xfff8fc, 0.42);
  const accentMat = plasticMat(0xd9c2ff, 0.35);

  const baseGeo = new THREE.SphereGeometry(0.78, 24, 18);
  baseGeo.scale(1.05, 0.56, 1.05);
  const baseMesh = new THREE.Mesh(baseGeo, mainMat);
  baseMesh.position.y = 0.36;
  baseMesh.castShadow = true;
  baseMesh.receiveShadow = true;
  group.add(baseMesh);

  const backGeo = new THREE.SphereGeometry(0.58, 20, 16);
  backGeo.scale(1.08, 0.85, 0.72);
  const backMesh = new THREE.Mesh(backGeo, mainMat);
  backMesh.position.set(0, 0.64, -0.32);
  backMesh.rotation.x = -0.22;
  backMesh.castShadow = true;
  group.add(backMesh);

  const seam = new THREE.Mesh(new THREE.TorusGeometry(0.74, 0.025, 8, 28), accentMat);
  seam.rotation.x = Math.PI / 2;
  seam.position.y = 0.32;
  group.add(seam);

  return group;
}

function createFluffyRug() {
  const rugGroup = new THREE.Group();
  const rugFluffMat = plasticMat(0xffc3dc, 0.94, { metalness: 0.0 });
  const rugInnerMat = plasticMat(0xffd6e8, 0.96, { metalness: 0.0 });

  const rugOuter = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.5, 0.08, 44), rugFluffMat);
  rugOuter.position.y = 0.04;
  rugOuter.receiveShadow = true;
  rugGroup.add(rugOuter);

  const rugInner = new THREE.Mesh(new THREE.CylinderGeometry(2.4, 2.45, 0.1, 36), rugInnerMat);
  rugInner.position.y = 0.05;
  rugInner.receiveShadow = true;
  rugGroup.add(rugInner);

  const tuftCount = 40;
  for (let i = 0; i < tuftCount; i++) {
    const a = (i / tuftCount) * Math.PI * 2;
    const tuft = new THREE.Mesh(
      new THREE.SphereGeometry(0.26, 10, 8),
      i % 2 === 0 ? rugFluffMat : rugInnerMat
    );
    tuft.scale.set(1.15, 0.38, 1.15);
    tuft.position.set(Math.cos(a) * 3.35, 0.05, Math.sin(a) * 3.35);
    tuft.receiveShadow = true;
    rugGroup.add(tuft);
  }
  return rugGroup;
}

function createCoffeeTable() {
  const tableGroup = new THREE.Group();
  const whiteMat = plasticMat(0xffffff, 0.22);
  const lavMat = plasticMat(0xd8c2ff, 0.3);

  const tableTop = new THREE.Mesh(new THREE.CylinderGeometry(1.36, 1.32, 0.11, 36), whiteMat);
  tableTop.position.y = 0.58;
  tableTop.castShadow = true;
  tableTop.receiveShadow = true;
  tableGroup.add(tableTop);

  const tableRim = new THREE.Mesh(new THREE.TorusGeometry(1.34, 0.024, 8, 42), lavMat);
  tableRim.rotation.x = Math.PI / 2;
  tableRim.position.y = 0.58;
  tableGroup.add(tableRim);

  for (let i = 0; i < 4; i++) {
    const a = (i / 4) * Math.PI * 2 + Math.PI / 4;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.048, 0.54, 14), whiteMat);
    leg.position.set(Math.cos(a) * 0.88, 0.27, Math.sin(a) * 0.88);
    leg.castShadow = true;
    tableGroup.add(leg);
  }

  [
    [0.5, 0.4],
    [-0.52, 0.34],
    [0.42, -0.48],
    [-0.44, -0.44],
  ].forEach(([sx, sz], idx) => {
    const shake = createStrawberryMilkshake();
    shake.position.set(sx, 0.64, sz);
    shake.rotation.y = idx * 1.3;
    tableGroup.add(shake);
  });

  const plate = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.24, 0.03, 20), lavMat);
  plate.position.set(0, 0.65, 0);
  tableGroup.add(plate);
  return tableGroup;
}

function createPastelSofa() {
  const g = new THREE.Group();
  const pinkMat = plasticMat(0xff96ca, 0.4);
  const whiteMat = plasticMat(0xffffff, 0.3);
  const lavMat = plasticMat(0xd8c2ff, 0.35);

  const base = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.45, 1.15, 4, 0.12), pinkMat);
  base.position.y = 0.28;
  base.castShadow = true;
  base.receiveShadow = true;
  g.add(base);

  const back = new THREE.Mesh(new RoundedBoxGeometry(2.8, 0.85, 0.32, 4, 0.1), pinkMat);
  back.position.set(0, 0.72, -0.44);
  back.castShadow = true;
  g.add(back);

  [-1.26, 1.26].forEach((ax) => {
    const arm = new THREE.Mesh(new RoundedBoxGeometry(0.28, 0.62, 1.12, 4, 0.1), whiteMat);
    arm.position.set(ax, 0.48, 0);
    arm.castShadow = true;
    g.add(arm);
  });

  [-0.75, 0.75].forEach((px, i) => {
    const pillow = new THREE.Mesh(
      new RoundedBoxGeometry(0.45, 0.38, 0.16, 4, 0.06),
      i === 0 ? lavMat : whiteMat
    );
    pillow.position.set(px, 0.65, -0.2);
    pillow.rotation.set(-0.25, i === 0 ? 0.2 : -0.2, 0);
    g.add(pillow);
  });
  return g;
}

function createCanopyBed() {
  const g = new THREE.Group();
  const whiteMat = plasticMat(0xffffff, 0.25);
  const pinkMat = plasticMat(0xffadd5, 0.45);
  const blanketMat = plasticMat(0xff7ec0, 0.5);
  const lavMat = plasticMat(0xd8c2ff, 0.4);

  const frame = new THREE.Mesh(new RoundedBoxGeometry(2.3, 0.32, 3.0, 4, 0.08), whiteMat);
  frame.position.y = 0.22;
  frame.castShadow = true;
  g.add(frame);

  const mattress = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.28, 2.8, 4, 0.08), pinkMat);
  mattress.position.y = 0.48;
  mattress.castShadow = true;
  g.add(mattress);

  const blanket = new THREE.Mesh(new RoundedBoxGeometry(2.14, 0.14, 1.85, 4, 0.06), blanketMat);
  blanket.position.set(0, 0.58, 0.45);
  g.add(blanket);

  [-0.55, 0.55].forEach((px) => {
    const pillow = new THREE.Mesh(new RoundedBoxGeometry(0.75, 0.18, 0.48, 4, 0.08), lavMat);
    pillow.position.set(px, 0.68, -0.98);
    g.add(pillow);
  });

  // 4 Canopy Posts + Sheer Top Drape
  [
    [-1.08, -1.42],
    [1.08, -1.42],
    [-1.08, 1.42],
    [1.08, 1.42],
  ].forEach(([px, pz]) => {
    const post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 2.7, 12), whiteMat);
    post.position.set(px, 1.35, pz);
    post.castShadow = true;
    g.add(post);
  });

  const canopyRoof = new THREE.Mesh(
    new RoundedBoxGeometry(2.3, 0.12, 3.0, 3, 0.04),
    plasticMat(0xffcbe4, 0.4, { transparent: true, opacity: 0.78 })
  );
  canopyRoof.position.y = 2.68;
  g.add(canopyRoof);
  return g;
}

function createBobaCounter() {
  const g = new THREE.Group();
  const whiteMat = plasticMat(0xffffff, 0.24);
  const pinkMat = plasticMat(0xff94c9, 0.35);
  const lavMat = plasticMat(0xd8c2ff, 0.32);

  const body = new THREE.Mesh(new RoundedBoxGeometry(3.2, 1.0, 0.95, 4, 0.08), pinkMat);
  body.position.y = 0.5;
  body.castShadow = true;
  body.receiveShadow = true;
  g.add(body);

  const top = new THREE.Mesh(new RoundedBoxGeometry(3.38, 0.12, 1.12, 3, 0.04), whiteMat);
  top.position.y = 1.04;
  top.castShadow = true;
  g.add(top);

  // Tiered Cake Stand
  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.12, 0.2, 20), lavMat);
  stand.position.set(-0.7, 1.18, 0);
  g.add(stand);
  const cake = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.22, 0.18, 20), plasticMat(0xfff5fa, 0.4));
  cake.position.set(-0.7, 1.34, 0);
  g.add(cake);

  // Two Boba Cups
  [0.2, 0.75].forEach((bx) => {
    const boba = createStrawberryMilkshake();
    boba.position.set(bx, 1.1, 0.08);
    g.add(boba);
  });

  // Two attached barstools in front (+Z)
  [-0.85, 0.85].forEach((sx) => {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.68, 12), whiteMat);
    pole.position.set(sx, 0.34, 0.95);
    g.add(pole);
    const seat = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.1, 20), lavMat);
    seat.position.set(sx, 0.7, 0.95);
    seat.castShadow = true;
    g.add(seat);
  });

  return g;
}

function createVanityMirror() {
  const g = new THREE.Group();
  const whiteMat = plasticMat(0xffffff, 0.22);
  const pinkMat = plasticMat(0xffa6d1, 0.35);

  const desk = new THREE.Mesh(new RoundedBoxGeometry(1.5, 0.12, 0.72, 3, 0.04), whiteMat);
  desk.position.y = 0.76;
  desk.castShadow = true;
  g.add(desk);

  [-0.62, 0.62].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.74, 12), pinkMat);
    leg.position.set(lx, 0.37, 0);
    g.add(leg);
  });

  // Glowing Heart Mirror Frame
  const ring = new THREE.Mesh(
    new THREE.TorusGeometry(0.45, 0.045, 12, 32),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xff94cd,
      emissiveIntensity: 1.8,
      roughness: 0.2,
    })
  );
  ring.position.set(0, 1.38, -0.24);
  g.add(ring);

  const mirrorGlass = new THREE.Mesh(
    new THREE.CircleGeometry(0.42, 28),
    plasticMat(0xffeef8, 0.08, { metalness: 0.35 })
  );
  mirrorGlass.position.set(0, 1.38, -0.24);
  g.add(mirrorGlass);

  // Vanity stool
  const stool = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.3, 0.45, 20), pinkMat);
  stool.position.set(0, 0.225, 0.68);
  stool.castShadow = true;
  g.add(stool);
  return g;
}

function createGamingDesk() {
  const g = new THREE.Group();
  const whiteMat = plasticMat(0xffffff, 0.22);
  const pinkMat = plasticMat(0xff7ec0, 0.32);
  const lavMat = plasticMat(0xd8c2ff, 0.32);

  const top = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.12, 0.9, 3, 0.04), whiteMat);
  top.position.y = 0.8;
  top.castShadow = true;
  g.add(top);

  [-0.85, 0.85].forEach((lx) => {
    const side = new THREE.Mesh(new RoundedBoxGeometry(0.12, 0.78, 0.82, 2, 0.03), pinkMat);
    side.position.set(lx, 0.39, 0);
    g.add(side);
  });

  // Glowing pink monitor
  const screen = new THREE.Mesh(
    new RoundedBoxGeometry(1.05, 0.62, 0.06, 3, 0.03),
    new THREE.MeshStandardMaterial({
      color: 0xffd2ea,
      emissive: 0xff77be,
      emissiveIntensity: 1.4,
      roughness: 0.15,
    })
  );
  screen.position.set(0, 1.24, -0.25);
  g.add(screen);

  // Pastel keyboard
  const kb = new THREE.Mesh(
    new RoundedBoxGeometry(0.55, 0.04, 0.2, 2, 0.01),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xe6b8ff,
      emissiveIntensity: 0.9,
    })
  );
  kb.position.set(0, 0.88, 0.12);
  g.add(kb);

  // Gaming chair
  const cSeat = new THREE.Mesh(new RoundedBoxGeometry(0.62, 0.14, 0.58, 3, 0.06), pinkMat);
  cSeat.position.set(0, 0.48, 0.78);
  cSeat.castShadow = true;
  g.add(cSeat);
  const cBack = new THREE.Mesh(new RoundedBoxGeometry(0.58, 0.78, 0.14, 3, 0.06), lavMat);
  cBack.position.set(0, 0.88, 1.04);
  cBack.castShadow = true;
  g.add(cBack);
  const cPole = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.44, 10), whiteMat);
  cPole.position.set(0, 0.22, 0.78);
  g.add(cPole);
  return g;
}

function createTvStand() {
  const g = new THREE.Group();
  const whiteMat = plasticMat(0xffffff, 0.25);
  const pinkMat = plasticMat(0xffa6d1, 0.35);

  const consoleMesh = new THREE.Mesh(new RoundedBoxGeometry(2.1, 0.52, 0.6, 3, 0.06), whiteMat);
  consoleMesh.position.y = 0.28;
  consoleMesh.castShadow = true;
  g.add(consoleMesh);

  const tvFrame = new THREE.Mesh(new RoundedBoxGeometry(1.85, 1.05, 0.08, 3, 0.04), pinkMat);
  tvFrame.position.set(0, 1.15, 0);
  g.add(tvFrame);

  const tvScreen = new THREE.Mesh(
    new THREE.PlaneGeometry(1.7, 0.9),
    new THREE.MeshStandardMaterial({
      color: 0xffe0f2,
      emissive: 0xd8a8ff,
      emissiveIntensity: 1.1,
    })
  );
  tvScreen.position.set(0, 1.15, 0.045);
  g.add(tvScreen);
  return g;
}

function createBookshelf() {
  const g = new THREE.Group();
  const whiteMat = plasticMat(0xffffff, 0.25);
  const body = new THREE.Mesh(new RoundedBoxGeometry(1.6, 2.4, 0.48, 3, 0.05), whiteMat);
  body.position.y = 1.2;
  body.castShadow = true;
  g.add(body);

  [0.55, 1.15, 1.75].forEach((sy, idx) => {
    for (let b = 0; b < 5; b++) {
      const book = new THREE.Mesh(
        new RoundedBoxGeometry(0.14, 0.34, 0.32, 2, 0.02),
        plasticMat([0xff8ec7, 0xd8c2ff, 0xffd1e6, 0xa8e6cf, 0xffb3ba][(b + idx) % 5], 0.35)
      );
      book.position.set(-0.5 + b * 0.22, sy + 0.18, 0.14);
      g.add(book);
    }
  });
  return g;
}

function createClawMachine() {
  const g = new THREE.Group();
  const pinkMat = plasticMat(0xff7ec0, 0.25);
  const whiteMat = plasticMat(0xffffff, 0.22);
  const glassMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.32,
    roughness: 0.08,
    depthWrite: false,
  });

  const base = new THREE.Mesh(new RoundedBoxGeometry(1.15, 0.95, 1.05, 3, 0.06), pinkMat);
  base.position.y = 0.475;
  base.castShadow = true;
  g.add(base);

  const glass = new THREE.Mesh(new THREE.BoxGeometry(1.06, 1.15, 0.96), glassMat);
  glass.position.y = 1.52;
  g.add(glass);

  const cap = new THREE.Mesh(
    new RoundedBoxGeometry(1.18, 0.28, 1.08, 3, 0.06),
    new THREE.MeshStandardMaterial({
      color: 0xff8ec7,
      emissive: 0xff4da6,
      emissiveIntensity: 1.3,
    })
  );
  cap.position.y = 2.22;
  g.add(cap);

  // Plushie balls inside
  for (let i = 0; i < 6; i++) {
    const plush = new THREE.Mesh(
      new THREE.SphereGeometry(0.14, 12, 10),
      plasticMat([0xffb3d8, 0xffffff, 0xd8c2ff][i % 3], 0.45)
    );
    plush.position.set((i % 3 - 1) * 0.25, 1.08 + Math.floor(i / 3) * 0.22, ((i * 7) % 3 - 1) * 0.18);
    g.add(plush);
  }

  const joy = new THREE.Mesh(new THREE.SphereGeometry(0.06, 10, 8), whiteMat);
  joy.position.set(-0.22, 0.98, 0.52);
  g.add(joy);
  return g;
}

function createEggChair() {
  const g = new THREE.Group();
  const whiteMat = plasticMat(0xffffff, 0.28);
  const pinkMat = plasticMat(0xff99cc, 0.42);

  const base = new THREE.Mesh(new THREE.CylinderGeometry(0.65, 0.72, 0.08, 24), whiteMat);
  base.position.y = 0.04;
  g.add(base);

  const stand = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 2.35, 12), whiteMat);
  stand.position.set(0, 1.18, -0.58);
  g.add(stand);

  const pod = new THREE.Mesh(
    new THREE.SphereGeometry(0.75, 22, 18, 0, Math.PI * 1.45),
    whiteMat
  );
  pod.rotation.y = Math.PI * 0.78;
  pod.position.set(0, 1.05, 0);
  pod.castShadow = true;
  g.add(pod);

  const cushion = new THREE.Mesh(new THREE.SphereGeometry(0.55, 18, 14), pinkMat);
  cushion.scale.set(1.0, 0.45, 0.95);
  cushion.position.set(0, 0.64, 0.05);
  g.add(cushion);
  return g;
}

function createBlossomPlant() {
  const g = new THREE.Group();
  const pot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.32, 0.24, 0.48, 18),
    plasticMat(0xffffff, 0.26)
  );
  pot.position.y = 0.24;
  pot.castShadow = true;
  g.add(pot);

  const trunk = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.08, 0.95, 10),
    plasticMat(0xc48b9f, 0.5)
  );
  trunk.position.y = 0.85;
  g.add(trunk);

  [
    [0, 1.48, 0, 0.46],
    [-0.28, 1.3, 0.14, 0.34],
    [0.26, 1.35, -0.1, 0.32],
  ].forEach(([bx, by, bz, br], idx) => {
    const puff = new THREE.Mesh(
      new THREE.SphereGeometry(br, 14, 12),
      plasticMat(idx % 2 === 0 ? 0xffb3d9 : 0xffd1e8, 0.55)
    );
    puff.position.set(bx, by, bz);
    puff.castShadow = true;
    g.add(puff);
  });
  return g;
}

function createFloorLamp() {
  const g = new THREE.Group();
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.07, 2.5, 12), plasticMat(0xffffff, 0.25));
  pole.position.y = 1.25;
  g.add(pole);
  const shade = new THREE.Mesh(
    new THREE.CylinderGeometry(0.28, 0.42, 0.48, 22),
    new THREE.MeshStandardMaterial({
      color: 0xffd0e6,
      emissive: 0xff8ec7,
      emissiveIntensity: 0.9,
      roughness: 0.35,
    })
  );
  shade.position.y = 2.55;
  g.add(shade);
  return g;
}

function createNeonHeartSign() {
  const g = new THREE.Group();
  const plaque = new THREE.Mesh(
    new RoundedBoxGeometry(2.5, 2.2, 0.08, 4, 0.12),
    plasticMat(0xfff4fa, 0.18)
  );
  plaque.position.y = 2.8;
  g.add(plaque);

  const outer = new THREE.Mesh(
    new THREE.TubeGeometry(createHeartCurve(0.064), 68, 0.052, 12, true),
    new THREE.MeshStandardMaterial({
      color: 0xff2e93,
      emissive: 0xff1c8a,
      emissiveIntensity: 2.8,
      roughness: 0.15,
    })
  );
  outer.position.set(0, 2.84, 0.09);
  g.add(outer);

  const inner = new THREE.Mesh(
    new THREE.TubeGeometry(createHeartCurve(0.042), 56, 0.03, 10, true),
    new THREE.MeshStandardMaterial({
      color: 0xe6c8ff,
      emissive: 0xd09cff,
      emissiveIntensity: 2.0,
      roughness: 0.15,
    })
  );
  inner.position.set(0, 2.84, 0.08);
  g.add(inner);

  const light = new THREE.PointLight(0xff4da6, 2.6, 8, 1.6);
  light.position.set(0, 2.84, 0.6);
  g.add(light);
  return g;
}

function createPianoCorner() {
  const g = new THREE.Group();
  const pinkMat = plasticMat(0xff99cc, 0.25);
  const whiteMat = plasticMat(0xffffff, 0.2);

  const body = new THREE.Mesh(new RoundedBoxGeometry(2.1, 1.15, 0.72, 3, 0.05), pinkMat);
  body.position.y = 0.575;
  body.castShadow = true;
  g.add(body);

  const keys = new THREE.Mesh(new RoundedBoxGeometry(1.85, 0.12, 0.34, 2, 0.02), whiteMat);
  keys.position.set(0, 0.78, 0.44);
  g.add(keys);

  const bench = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.46, 0.48, 3, 0.06), whiteMat);
  bench.position.set(0, 0.23, 0.96);
  bench.castShadow = true;
  g.add(bench);
  return g;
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

  const topFrame = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.24, 0.14, 0.42, 3, 0.03),
    trimMat
  );
  topFrame.position.y = height / 2;
  winGroup.add(topFrame);

  const botSill = new THREE.Mesh(
    new RoundedBoxGeometry(width + 0.4, 0.18, 0.58, 3, 0.04),
    trimMat
  );
  botSill.position.y = -height / 2;
  winGroup.add(botSill);

  [-width / 2, width / 2].forEach((x) => {
    const side = new THREE.Mesh(new RoundedBoxGeometry(0.14, height, 0.42, 3, 0.03), trimMat);
    side.position.x = x;
    winGroup.add(side);
  });

  const vMul = new THREE.Mesh(new THREE.BoxGeometry(0.07, height, 0.08), trimMat);
  const hMul = new THREE.Mesh(new THREE.BoxGeometry(width, 0.07, 0.08), trimMat);
  hMul.position.y = 0.35;
  winGroup.add(vMul, hMul);

  const glass = new THREE.Mesh(new THREE.PlaneGeometry(width, height), glassMat);
  winGroup.add(glass);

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
  const pinkBulb = new THREE.MeshStandardMaterial({
    color: 0xff88c8,
    emissive: 0xff66b8,
    emissiveIntensity: 2.3,
  });
  const whiteBulb = new THREE.MeshStandardMaterial({
    color: 0xfff5ea,
    emissive: 0xffe4cc,
    emissiveIntensity: 2.2,
  });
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

function createFurnitureByType(type) {
  switch (type) {
    case 'pastel_sofa':
      return createPastelSofa();
    case 'beanbag_pink':
      return createBeanbagChair(true);
    case 'beanbag_white':
      return createBeanbagChair(false);
    case 'coffee_table':
      return createCoffeeTable();
    case 'fluffy_rug':
      return createFluffyRug();
    case 'canopy_bed':
      return createCanopyBed();
    case 'boba_counter':
      return createBobaCounter();
    case 'vanity_mirror':
      return createVanityMirror();
    case 'gaming_desk':
      return createGamingDesk();
    case 'tv_stand':
      return createTvStand();
    case 'bookshelf':
      return createBookshelf();
    case 'claw_machine':
      return createClawMachine();
    case 'egg_chair':
      return createEggChair();
    case 'blossom_plant':
      return createBlossomPlant();
    case 'floor_lamp':
      return createFloorLamp();
    case 'neon_heart':
      return createNeonHeartSign();
    default:
      return createBeanbagChair(true);
  }
}

function registerSeatsForItem(item, mesh, seats) {
  const rot = item.rotY || 0;
  const cos = Math.cos(rot);
  const sin = Math.sin(rot);
  const worldPt = (lx, ly, lz) =>
    new THREE.Vector3(
      item.x + lx * cos + lz * sin,
      ly,
      item.z - lx * sin + lz * cos
    );

  if (item.type === 'beanbag_pink' || item.type === 'beanbag_white') {
    seats.push({
      id: item.uid,
      label: item.type === 'beanbag_pink' ? 'Pink Beanbag' : 'White Beanbag',
      seatPos: worldPt(0, 0.52, 0),
      facingAngle: rot,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (item.type === 'pastel_sofa') {
    [-0.65, 0.65].forEach((sx, idx) => {
      seats.push({
        id: `${item.uid}-${idx}`,
        label: 'Pastel Sofa',
        seatPos: worldPt(sx, 0.56, 0.08),
        facingAngle: rot,
        mesh,
        baseScale: new THREE.Vector3(1, 1, 1),
      });
    });
  } else if (item.type === 'canopy_bed') {
    seats.push({
      id: item.uid,
      label: 'Canopy Bed',
      seatPos: worldPt(0, 0.66, 0.2),
      facingAngle: rot,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (item.type === 'boba_counter') {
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
  } else if (item.type === 'vanity_mirror') {
    seats.push({
      id: item.uid,
      label: 'Vanity Stool',
      seatPos: worldPt(0, 0.48, 0.68),
      facingAngle: rot + Math.PI,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (item.type === 'gaming_desk') {
    seats.push({
      id: item.uid,
      label: 'Gaming Chair',
      seatPos: worldPt(0, 0.58, 0.78),
      facingAngle: rot + Math.PI,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  } else if (item.type === 'egg_chair') {
    seats.push({
      id: item.uid,
      label: 'Hanging Egg Chair',
      seatPos: worldPt(0, 0.72, 0.06),
      facingAngle: rot,
      mesh,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  }
}

/**
 * Builds the Grand Main Lobby (24 x 24) with tons of cutecore furniture!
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
  const lavMat = plasticMat(0xd8c2ff, 0.3);
  const floorMat = new THREE.MeshStandardMaterial({
    map: createFloorTexture('pink_tiles'),
    roughness: 0.22,
    metalness: 0.04,
  });

  // Floor & Ceiling
  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, D), floorMat);
  floor.position.set(0, -0.15, 0);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.3, D + 0.6), plasticMat(0xffeaf2, 0.4));
  ceiling.position.set(0, H + 0.15, 0);
  roomGroup.add(ceiling);

  // Solid Right & Front Walls
  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, H, D), blushWallMat);
  rightWall.position.set(halfW + 0.175, H / 2, 0);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.35), blushWallMat);
  frontWall.position.set(0, H / 2, halfD + 0.175);
  frontWall.receiveShadow = true;
  roomGroup.add(frontWall);

  // Back wall with 2 large windows (leaving right corner for Photo Booth)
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

  // Left wall with large panoramic window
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

  // Baseboards & Crown Molding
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
  roomGroup.add(createFluffyRug());
  const centerTable = createCoffeeTable();
  roomGroup.add(centerTable);
  colliders.push({ x: 0, z: 0, radius: 1.45 });

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const bx = Math.cos(a) * 3.0;
    const bz = Math.sin(a) * 3.0;
    const isPink = i % 2 === 0;
    const bb = createBeanbagChair(isPink);
    bb.position.set(bx, 0, bz);
    const facingAngle = Math.atan2(-bx, -bz);
    bb.rotation.y = facingAngle;
    roomGroup.add(bb);
    seats.push({
      id: `lobby-bb-${i}`,
      label: isPink ? 'Bubblegum Beanbag' : 'White Beanbag',
      seatPos: new THREE.Vector3(bx, 0.52, bz),
      facingAngle,
      mesh: bb,
      baseScale: new THREE.Vector3(1, 1, 1),
    });
  }

  // PHOTO BOOTH CORNER (x = 8.2, z = -8.2)
  const boothStage = new THREE.Mesh(
    new RoundedBoxGeometry(4.8, 0.1, 4.6, 4, 0.04),
    plasticMat(0xffd2e7, 0.45)
  );
  boothStage.position.set(8.2, 0.05, -8.5);
  roomGroup.add(boothStage);

  const heartSign = createNeonHeartSign();
  heartSign.position.set(8.2, 0, -11.7);
  roomGroup.add(heartSign);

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

  // EXTRA LOBBY FURNITURE ZONES!
  const lobbyItems = [
    // Boba & Dessert Cafe Corner (Back-Left)
    { uid: 'lobby-boba', type: 'boba_counter', x: -8.2, z: -9.5, rotY: 0 },
    { uid: 'lobby-boba-plant', type: 'blossom_plant', x: -10.6, z: -10.6, rotY: 0 },
    // Cozy Sofa & Reading Lounge (Front-Left)
    { uid: 'lobby-sofa', type: 'pastel_sofa', x: -8.8, z: 6.4, rotY: Math.PI / 2 },
    { uid: 'lobby-tv', type: 'tv_stand', x: -4.4, z: 6.4, rotY: -Math.PI / 2 },
    { uid: 'lobby-books', type: 'bookshelf', x: -11.4, z: 3.4, rotY: Math.PI / 2 },
    { uid: 'lobby-lamp', type: 'floor_lamp', x: -10.6, z: 9.8, rotY: 0 },
    // Gaming & Vanity Corner (Right / Front-Right)
    { uid: 'lobby-gaming', type: 'gaming_desk', x: 9.8, z: 5.5, rotY: -Math.PI / 2 },
    { uid: 'lobby-vanity', type: 'vanity_mirror', x: 9.8, z: 9.2, rotY: -Math.PI / 2 },
    // Claw Machines & Arcade Corner (Right Wall)
    { uid: 'lobby-claw-1', type: 'claw_machine', x: 11.1, z: -1.8, rotY: -Math.PI / 2 },
    { uid: 'lobby-claw-2', type: 'claw_machine', x: 11.1, z: 0.4, rotY: -Math.PI / 2 },
    // Hanging Egg Swing & Piano Corner (Front)
    { uid: 'lobby-egg', type: 'egg_chair', x: 3.6, z: 9.6, rotY: Math.PI },
    { uid: 'lobby-plant-fr', type: 'blossom_plant', x: 10.6, z: 10.6, rotY: 0 },
  ];

  lobbyItems.forEach((item) => {
    const mesh = createFurnitureByType(item.type);
    mesh.position.set(item.x, 0, item.z);
    mesh.rotation.y = item.rotY;
    roomGroup.add(mesh);
    registerSeatsForItem(item, mesh, seats);
    const meta = FURNITURE_CATALOG.find((c) => c.id === item.type);
    if (meta && meta.radius > 0) {
      colliders.push({ x: item.x, z: item.z, radius: meta.radius });
    }
  });

  // Mini Pink Piano + Sittable Bench
  const piano = createPianoCorner();
  piano.position.set(-2.5, 0, 11.2);
  piano.rotation.y = Math.PI;
  roomGroup.add(piano);
  colliders.push({ x: -2.5, z: 11.2, radius: 1.0 });
  seats.push({
    id: 'lobby-piano-bench',
    label: 'Piano Bench',
    seatPos: new THREE.Vector3(-2.5, 0.48, 10.24),
    facingAngle: 0,
    mesh: piano,
    baseScale: new THREE.Vector3(1, 1, 1),
  });

  // Fairy lights & Photo Booth Sparkles
  addFairyLights(roomGroup, W, D, H);
  const sparkles = createSparkleEmitter(8.2, -8.8);
  roomGroup.add(sparkles.points);

  // Outdoor Cotton-Candy Clouds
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
    seats,
    colliders,
    bounds: {
      minX: -halfW + 0.6,
      maxX: halfW - 0.6,
      minZ: -halfD + 0.6,
      maxZ: halfD - 0.6,
    },
    photoBoothCenter: new THREE.Vector3(8.2, 0, -8.8),
    lightingMood: 'sunset',
    update(elapsed) {
      sparkles.update(elapsed);
    },
    dispose() {
      scene.remove(roomGroup);
    },
  };
}

/**
 * Builds a customizable, fully-furnished Player House (20 x 18) with Decorate Mode support!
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
  const furnitureMap = new Map(); // uid -> { item, mesh }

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
  floor.name = 'HouseFloor';
  roomGroup.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.3, D + 0.5), plasticMat(0xffeef5, 0.4));
  ceiling.position.set(0, H + 0.15, 0);
  roomGroup.add(ceiling);

  const wallMeshes = [];
  const trimMeshes = [];

  function addWall(w, h, d, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    roomGroup.add(m);
    wallMeshes.push(m);
  }

  // Right, Front, Back, Left walls with cozy windows
  addWall(0.35, H, D, halfW + 0.175, H / 2, 0);
  addWall(W, H, 0.35, 0, H / 2, halfD + 0.175);

  // Back wall with 1 large window on left side
  addWall(W, 1.45, 0.35, 0, 0.725, -halfD - 0.175);
  addWall(W, 1.35, 0.35, 0, 5.325, -halfD - 0.175);
  addWall(4.0, 3.2, 0.35, -8.0, 3.05, -halfD - 0.175);
  addWall(11.6, 3.2, 0.35, 4.2, 3.05, -halfD - 0.175);
  addWindowAssembly(roomGroup, 4.4, 3.2, new THREE.Vector3(-3.8, 3.05, -halfD), 0, trimMat);

  // Left wall with large window
  addWall(0.35, 1.4, D, -halfW - 0.175, 0.7, 0);
  addWall(0.35, 1.4, D, -halfW - 0.175, 5.3, 0);
  addWall(0.35, 3.2, 5.8, -halfW - 0.175, 3.0, -6.1);
  addWall(0.35, 3.2, 5.8, -halfW - 0.175, 3.0, 6.1);
  addWindowAssembly(roomGroup, 6.4, 3.2, new THREE.Vector3(-halfW, 3.0, 0), Math.PI / 2, trimMat);

  // Trim baseboards & crown molding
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
    trimMeshes.push(m);
  });

  addFairyLights(roomGroup, W, D, H);

  // Selection highlight ring for Decorate Mode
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
      const meta = FURNITURE_CATALOG.find((c) => c.id === item.type);
      if (meta && meta.radius > 0) {
        colliders.push({ x: item.x, z: item.z, radius: meta.radius });
      }
    });
  }

  rebuildFurniture(houseData.furniture || []);

  function applyTheme(newTheme) {
    theme = { ...theme, ...newTheme };
    if (newTheme.wallColor) {
      wallMat.color.set(newTheme.wallColor);
    }
    if (newTheme.trimColor) {
      trimMat.color.set(newTheme.trimColor);
    }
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
    houseCode: houseData.code,
    seats,
    colliders,
    bounds: {
      minX: -halfW + 0.6,
      maxX: halfW - 0.6,
      minZ: -halfD + 0.6,
      maxZ: halfD - 0.6,
    },
    photoBoothCenter: new THREE.Vector3(1.8, 0, -7.8),
    lightingMood: theme.lighting || 'sunset',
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
