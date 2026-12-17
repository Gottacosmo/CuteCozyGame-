import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import {
  FURNITURE_CATALOG,
  FURNITURE_CATEGORIES,
  getFurnitureMeta,
  createFurnitureByType,
  registerSeatsForItem,
} from './furnitureCatalog.js';
import { AESTHETICS, getAesthetic } from './aesthetics.js';
import { getPbrTexturePair, disposeObjectHierarchy } from './realisticMaterials.js';
import { invalidateRoomSpatialGrids } from './spatialHash.js';

export { FURNITURE_CATALOG, FURNITURE_CATEGORIES, getFurnitureMeta, AESTHETICS, getAesthetic };

export const HOUSE_THEMES = {
  wallColors: [
    { id: 'blush', label: 'Blush Pink', color: '#f9c2d6' },
    { id: 'minimal', label: 'Minimal White', color: '#f2f0ec' },
    { id: 'cairo', label: 'Cairo Sandstone', color: '#e8c796' },
    { id: 'cyber', label: 'Cyber Slate', color: '#1d2133' },
    { id: 'academia', label: 'Forest Study', color: '#2d3b32' },
    { id: 'lavender', label: 'Soft Lavender', color: '#dccbff' },
    { id: 'kyoto', label: 'Shoji Cream', color: '#f2ece1' },
    { id: 'gothic', label: 'Gothic Plum', color: '#291c2e' },
  ],
  floorStyles: [
    { id: 'pink_tiles', label: 'Baby Pink Tiles' },
    { id: 'concrete', label: 'Minimalist Concrete' },
    { id: 'terracotta', label: 'Cairo Terracotta' },
    { id: 'pastel_wood', label: 'Warm Oak Wood' },
    { id: 'dark_wood', label: 'Walnut Herringbone' },
    { id: 'tatami', label: 'Kyoto Tatami' },
    { id: 'cybergrid', label: 'Cyber Neon Grid' },
    { id: 'dark_marble', label: 'Gothic Marble' },
  ],
  trimColors: [
    { id: 'white', label: 'Crisp White', color: '#ffffff' },
    { id: 'charcoal', label: 'Matte Black', color: '#2c2c2c' },
    { id: 'lapis', label: 'Cairo Lapis', color: '#2d5c88' },
    { id: 'cyan', label: 'Cyber Cyan', color: '#00e5ff' },
    { id: 'brass', label: 'Antique Brass', color: '#b89352' },
    { id: 'crimson', label: 'Gothic Crimson', color: '#9e2a4b' },
  ],
  layouts: [
    { id: 'two_story', label: '2-Story Multi-Room' },
    { id: 'multiroom', label: 'Multi-Room (1F)' },
    { id: 'studio', label: 'Open Studio' },
  ],
  lightingMoods: AESTHETICS.map((a) => ({ id: a.lighting, label: a.name })),
};

function plasticMat(color, roughness = 0.34, extra = {}) {
  const { bumpMap } = getPbrTexturePair('concrete', '#ffffff', 3, 3);
  return new THREE.MeshStandardMaterial({
    color,
    bumpMap,
    bumpScale: 0.012,
    roughness,
    metalness: 0.05,
    envMapIntensity: 0.95,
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
      ctx.fillStyle = 'rgba(200, 140, 120, 0.35)';
      ctx.fillRect(0, y + plankH - 3, size, 3);
    }
  } else if (style === 'dark_wood') {
    ctx.fillStyle = '#4a3222';
    ctx.fillRect(0, 0, size, size);
    for (let y = 0; y < size; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? '#523827' : '#422c1e';
      ctx.fillRect(0, y, size, 61);
    }
  } else if (style === 'concrete') {
    ctx.fillStyle = '#e5e2dc';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(120, 120, 120, 0.2)';
    ctx.lineWidth = 3;
    ctx.strokeRect(2, 2, size - 4, size - 4);
    ctx.strokeRect(256, 0, 256, 512);
    ctx.strokeRect(0, 256, 512, 256);
  } else if (style === 'terracotta') {
    ctx.fillStyle = '#d89a6a';
    ctx.fillRect(0, 0, size, size);
    const step = 128;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.fillStyle = (x / step + y / step) % 2 === 0 ? '#dd9f6e' : '#c98756';
        ctx.fillRect(x + 3, y + 3, step - 6, step - 6);
        ctx.strokeStyle = '#f2dcb8';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 14, y + 14, step - 28, step - 28);
      }
    }
  } else if (style === 'cybergrid' || style === 'vapor_grid') {
    ctx.fillStyle = style === 'cybergrid' ? '#121524' : '#261242';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = style === 'cybergrid' ? '#00e5ff' : '#ff71ce';
    ctx.lineWidth = 4;
    for (let i = 0; i <= size; i += 64) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, size);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(size, i);
      ctx.stroke();
    }
  } else if (style === 'tatami') {
    ctx.fillStyle = '#d6cfa6';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#473325';
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, 250, 504);
    ctx.strokeRect(258, 4, 250, 504);
  } else if (style === 'sand_tile') {
    ctx.fillStyle = '#f5e4cb';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = 'rgba(61, 184, 176, 0.25)';
    ctx.lineWidth = 4;
    for (let i = 0; i <= size; i += 128) {
      ctx.strokeRect(i, 0, 128, 512);
    }
  } else if (style === 'space_metal') {
    ctx.fillStyle = '#202636';
    ctx.fillRect(0, 0, size, size);
    ctx.strokeStyle = '#66d9ff';
    ctx.lineWidth = 2;
    for (let y = 0; y < size; y += 128) {
      for (let x = 0; x < size; x += 128) {
        ctx.strokeRect(x + 6, y + 6, 116, 116);
      }
    }
  } else if (style === 'dark_marble') {
    const step = 128;
    for (let y = 0; y < size; y += step) {
      for (let x = 0; x < size; x += step) {
        ctx.fillStyle = (x / step + y / step) % 2 === 0 ? '#1d1522' : '#2c1f33';
        ctx.fillRect(x, y, step, step);
      }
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
    color: 0xf4fbff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.04,
    metalness: 0.1,
    clearcoat: 1.0,
    envMapIntensity: 1.5,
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

function addFairyLights(parent, W, D, H, bulbColors = ['#ff88c8', '#fff5ea']) {
  const wireMat = plasticMat(0xfff5fa, 0.4);
  const bulbA = new THREE.MeshStandardMaterial({ color: bulbColors[0], emissive: bulbColors[0], emissiveIntensity: 2.2 });
  const bulbB = new THREE.MeshStandardMaterial({ color: bulbColors[1], emissive: bulbColors[1], emissiveIntensity: 2.1 });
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
      const bulb = new THREE.Mesh(bulbGeo, (b + sIdx) % 2 === 0 ? bulbA : bulbB);
      bulb.position.set(pos.x, pos.y - 0.06, pos.z);
      parent.add(bulb);
    }
  });
}

function addOutdoorScenery(parent, sceneryType) {
  const g = new THREE.Group();
  parent.add(g);

  if (sceneryType === 'cairo_pyramids') {
    // Golden desert dunes + iconic Great Pyramids + palm trees visible outside!
    const sand = new THREE.Mesh(new THREE.PlaneGeometry(160, 160), plasticMat('#e6b87a', 0.9));
    sand.rotation.x = -Math.PI / 2;
    sand.position.y = -0.85;
    g.add(sand);

    const pyrMat = plasticMat('#d9a45b', 0.85);
    [[-24, 6, -34, 14], [-8, 4.5, -42, 11], [-36, 4, -14, 10]].forEach(([px, py, pz, r]) => {
      const pyr = new THREE.Mesh(new THREE.ConeGeometry(r, py * 2, 4), pyrMat);
      pyr.position.set(px, py - 0.8, pz);
      pyr.rotation.y = Math.PI / 4;
      g.add(pyr);
    });
    // Oasis palms
    [[-16, -6], [-18, 5], [-4, -18]].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.3, 5, 8), plasticMat('#8f5d38', 0.8));
      trunk.position.set(tx, 2.2, tz);
      const top = new THREE.Mesh(new THREE.SphereGeometry(1.6, 10, 8), plasticMat('#4f8c54', 0.7));
      top.scale.set(1.5, 0.5, 1.5);
      top.position.set(tx, 4.8, tz);
      g.add(trunk, top);
    });
  } else if (sceneryType === 'neon_city' || sceneryType === 'city_clean') {
    const isNeon = sceneryType === 'neon_city';
    [[-22, 14, -22], [-26, 18, -8], [-22, 12, 6], [-8, 16, -24], [4, 20, -26]].forEach(([bx, bh, bz], idx) => {
      const b = new THREE.Mesh(
        new THREE.BoxGeometry(5, bh, 5),
        plasticMat(isNeon ? '#1a1e33' : '#dce0e6', 0.5)
      );
      b.position.set(bx, bh / 2 - 2, bz);
      g.add(b);
      if (isNeon) {
        const strip = new THREE.Mesh(
          new THREE.BoxGeometry(5.1, 0.35, 5.1),
          new THREE.MeshStandardMaterial({
            color: idx % 2 === 0 ? '#00e5ff' : '#ff2e93',
            emissive: idx % 2 === 0 ? '#00e5ff' : '#ff2e93',
            emissiveIntensity: 2.0,
          })
        );
        strip.position.set(bx, bh - 2.8, bz);
        g.add(strip);
      }
    });
  } else if (sceneryType === 'space_planet') {
    const planet = new THREE.Mesh(
      new THREE.SphereGeometry(8.5, 24, 18),
      new THREE.MeshStandardMaterial({ color: '#7094ff', emissive: '#223880', emissiveIntensity: 0.7 })
    );
    planet.position.set(-28, 10, -32);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(13, 1.2, 8, 42),
      new THREE.MeshStandardMaterial({ color: '#a8e6ff', emissive: '#66d9ff', emissiveIntensity: 0.8 })
    );
    ring.position.copy(planet.position);
    ring.rotation.set(1.2, 0.3, 0.2);
    g.add(planet, ring);
  } else if (sceneryType === 'pine_mountains' || sceneryType === 'autumn_trees' || sceneryType === 'bamboo' || sceneryType === 'palms') {
    const leafCol =
      sceneryType === 'pine_mountains'
        ? '#3f6e52'
        : sceneryType === 'autumn_trees'
        ? '#c96f3b'
        : sceneryType === 'bamboo'
        ? '#77b874'
        : '#48a868';
    [[-18, -8], [-20, 2], [-17, 10], [-6, -19], [4, -20]].forEach(([tx, tz]) => {
      const trunk = new THREE.Mesh(
        new THREE.CylinderGeometry(0.22, 0.32, 6, 8),
        plasticMat(sceneryType === 'bamboo' ? '#84c47d' : '#6e4730', 0.8)
      );
      trunk.position.set(tx, 2.5, tz);
      const foliage = new THREE.Mesh(
        sceneryType === 'pine_mountains' ? new THREE.ConeGeometry(2.2, 5.5, 8) : new THREE.SphereGeometry(1.9, 10, 8),
        plasticMat(leafCol, 0.75)
      );
      foliage.position.set(tx, 5.5, tz);
      g.add(trunk, foliage);
    });
  } else if (sceneryType === 'vapor_sun') {
    const sun = new THREE.Mesh(
      new THREE.CircleGeometry(11, 32),
      new THREE.MeshBasicMaterial({ color: '#ff71ce', fog: false })
    );
    sun.position.set(-32, 10, -34);
    sun.lookAt(0, 3, 0);
    g.add(sun);
  } else if (sceneryType === 'moon_manor') {
    const moon = new THREE.Mesh(
      new THREE.SphereGeometry(5.5, 20, 16),
      new THREE.MeshBasicMaterial({ color: '#efe6ff', fog: false })
    );
    moon.position.set(-32, 14, -30);
    g.add(moon);
  } else {
    const cloudMat = plasticMat(0xffd4e8, 0.9, { emissive: 0xffa8ce, emissiveIntensity: 0.25 });
    [[-19, 4.5, -6], [-21, 6, 4], [-6, 5, -20], [3, 5.5, -21]].forEach(([cx, cy, cz]) => {
      const puff = new THREE.Mesh(new THREE.SphereGeometry(2.1, 14, 10), cloudMat);
      puff.scale.set(1.6, 0.65, 1.1);
      puff.position.set(cx, cy, cz);
      g.add(puff);
    });
  }
  return g;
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
 * Returns a fully-furnished starter furniture list tailored to any of the 11 aesthetics.
 */
export function getStarterFurnitureForAesthetic(aestheticId = 'cutecore') {
  const aes = getAesthetic(aestheticId);
  const ed = aes.editionKey || 'blush';
  return [
    // 1F Center Living Hall (18 pieces)
    { uid: 'f1', type: `rug_${ed}`, x: 1.5, z: -4.6, y: 0, rotY: 0.0 },
    { uid: 'f2', type: `sofa_${ed}`, x: 1.5, z: -2.8, y: 0, rotY: 3.14 },
    { uid: 'f3', type: `coffeetable_${ed}`, x: 1.5, z: -4.8, y: 0, rotY: 0.0 },
    { uid: 'f4', type: `tvstand_${ed}`, x: 1.5, z: -7.0, y: 0, rotY: 0.0 },
    { uid: 'f5', type: `armchair_${ed}`, x: 3.9, z: -4.7, y: 0, rotY: -1.57 },
    { uid: 'f6', type: `armchair_${ed}`, x: -0.9, z: -4.7, y: 0, rotY: 1.57 },
    { uid: 'f7', type: `sidetable_${ed}`, x: 3.4, z: -2.8, y: 0, rotY: 0.0 },
    { uid: 'f8', type: `fireplace_${ed}`, x: -2.0, z: -8.9, y: 0, rotY: 0.0 },
    { uid: 'f9', type: `floorlamp_${ed}`, x: -4.1, z: -8.8, y: 0, rotY: 0.0 },
    { uid: 'f10', type: `neonsign_${ed}`, x: 1.8, z: -9.7, y: 0, rotY: 0.0 },
    { uid: 'f11', type: `indoor_tree_${ed}`, x: 4.1, z: -8.9, y: 0, rotY: 0.0 },
    { uid: 'f12', type: `plushie_${ed}`, x: 3.5, z: -7.1, y: 0, rotY: -0.4 },
    { uid: 'f13', type: `beanbag_${ed}`, x: 3.6, z: 5.2, y: 0, rotY: -2.4 },
    { uid: 'f14', type: `eggchair_${ed}`, x: 3.6, z: 7.9, y: 0, rotY: -2.8 },
    { uid: 'f15', type: `sidetable_${ed}`, x: 1.8, z: 8.8, y: 0, rotY: 3.14 },
    { uid: 'f16', type: `console_${ed}`, x: -0.5, z: 9.0, y: 0, rotY: 3.14 },
    { uid: 'f17', type: `plant_${ed}`, x: -4.2, z: 8.8, y: 0, rotY: 0.0 },
    { uid: 'f18', type: `chandelier_${ed}`, x: 2.2, z: 2.8, y: 0, rotY: 0.0 },

    // 1F West Kitchen & Cafe Wing (17 pieces)
    { uid: 'f19', type: `kitchenette_${ed}`, x: -9.6, z: -8.9, y: 0, rotY: 0.0 },
    { uid: 'f20', type: `fridge_${ed}`, x: -6.6, z: -8.9, y: 0, rotY: 0.0 },
    { uid: 'f21', type: `plant_${ed}`, x: -11.2, z: -8.9, y: 0, rotY: 0.0 },
    { uid: 'f22', type: `bobacounter_${ed}`, x: -10.5, z: -3.9, y: 0, rotY: 1.57 },
    { uid: 'f23', type: `barstool_${ed}`, x: -9.1, z: -4.7, y: 0, rotY: -1.57 },
    { uid: 'f24', type: `barstool_${ed}`, x: -9.1, z: -3.1, y: 0, rotY: -1.57 },
    { uid: 'f25', type: `rug_${ed}`, x: -8.6, z: 4.5, y: 0, rotY: 0.0 },
    { uid: 'f26', type: `diningtable_${ed}`, x: -8.6, z: 4.5, y: 0, rotY: 0.0 },
    { uid: 'f27', type: `diningchair_${ed}`, x: -10.1, z: 4.5, y: 0, rotY: 1.57 },
    { uid: 'f28', type: `diningchair_${ed}`, x: -7.1, z: 4.5, y: 0, rotY: -1.57 },
    { uid: 'f29', type: `diningchair_${ed}`, x: -8.6, z: 3.1, y: 0, rotY: 0.0 },
    { uid: 'f30', type: `diningchair_${ed}`, x: -8.6, z: 5.9, y: 0, rotY: 3.14 },
    { uid: 'f31', type: `indoor_tree_${ed}`, x: -11.0, z: 8.8, y: 0, rotY: 0.0 },
    { uid: 'f32', type: `aquarium_${ed}`, x: -6.8, z: 8.9, y: 0, rotY: 3.14 },
    { uid: 'f33', type: `floorlamp_${ed}`, x: -11.2, z: 0.4, y: 0, rotY: 0.0 },
    { uid: 'f34', type: `sidetable_${ed}`, x: -11.0, z: 2.0, y: 0, rotY: 1.57 },
    { uid: 'f35', type: `plushie_${ed}`, x: -6.4, z: 2.6, y: 0, rotY: -0.7 },

    // 1F East Study, Music & Arcade Wing (15 pieces -> 50 total on 1F)
    { uid: 'f36', type: `bookshelf_${ed}`, x: 7.4, z: -9.0, y: 0, rotY: 0.0 },
    { uid: 'f37', type: `bookshelf_${ed}`, x: 10.2, z: -9.0, y: 0, rotY: 0.0 },
    { uid: 'f38', type: `floorlamp_${ed}`, x: 6.1, z: -8.9, y: 0, rotY: 0.0 },
    { uid: 'f39', type: `gamingdesk_${ed}`, x: 8.6, z: -6.2, y: 0, rotY: -1.57 },
    { uid: 'f40', type: `armchair_${ed}`, x: 7.2, z: -6.2, y: 0, rotY: 1.57 },
    { uid: 'f41', type: `plushie_${ed}`, x: 6.3, z: -3.0, y: 0, rotY: 0.8 },
    { uid: 'f42', type: `rug_${ed}`, x: 8.3, z: 5.5, y: 0, rotY: 0.0 },
    { uid: 'f43', type: `loveseat_${ed}`, x: 6.7, z: 5.6, y: 0, rotY: 1.57 },
    { uid: 'f44', type: `coffeetable_${ed}`, x: 8.4, z: 5.6, y: 0, rotY: 0.0 },
    { uid: 'f45', type: `piano_${ed}`, x: 10.6, z: 3.4, y: 0, rotY: -1.57 },
    { uid: 'f46', type: `clawmachine_${ed}`, x: 10.7, z: 7.5, y: 0, rotY: -1.57 },
    { uid: 'f47', type: `clawmachine_${ed}`, x: 9.0, z: 8.7, y: 0, rotY: 3.14 },
    { uid: 'f48', type: `plant_${ed}`, x: 6.2, z: 8.8, y: 0, rotY: 0.0 },
    { uid: 'f49', type: `sidetable_${ed}`, x: 6.8, z: 3.8, y: 0, rotY: 0.0 },
    { uid: 'f50', type: `chandelier_${ed}`, x: 8.8, z: 1.2, y: 0, rotY: 0.0 },

    // 2F Loft & Master Suite (14 pieces -> 64 total)
    { uid: 'f51', type: `sectional_${ed}`, x: -8.2, z: -6.8, y: 4.2, rotY: 0.0 },
    { uid: 'f52', type: `rug_${ed}`, x: -7.5, z: -4.5, y: 4.2, rotY: 0.0 },
    { uid: 'f53', type: `coffeetable_${ed}`, x: -7.5, z: -4.5, y: 4.2, rotY: 0.0 },
    { uid: 'f54', type: `tvstand_${ed}`, x: -7.5, z: -1.8, y: 4.2, rotY: 3.14 },
    { uid: 'f55', type: `beanbag_${ed}`, x: -10.5, z: -2.2, y: 4.2, rotY: 0.6 },
    { uid: 'f56', type: `aquarium_${ed}`, x: 0.3, z: -8.9, y: 4.2, rotY: 0.0 },
    { uid: 'f57', type: `eggchair_${ed}`, x: -2.8, z: -7.7, y: 4.2, rotY: 0.3 },
    { uid: 'f58', type: `indoor_tree_${ed}`, x: -10.9, z: -8.9, y: 4.2, rotY: 0.0 },
    { uid: 'f59', type: `neonsign_${ed}`, x: -4.5, z: -9.6, y: 4.2, rotY: 0.0 },
    { uid: 'f60', type: `canopybed_${ed}`, x: 7.7, z: -6.6, y: 4.2, rotY: 0.0 },
    { uid: 'f61', type: `sidetable_${ed}`, x: 5.4, z: -7.6, y: 4.2, rotY: 0.0 },
    { uid: 'f62', type: `vanity_${ed}`, x: 10.6, z: 3.4, y: 4.2, rotY: -1.57 },
    { uid: 'f63', type: `dresser_${ed}`, x: 10.7, z: -2.0, y: 4.2, rotY: -1.57 },
    { uid: 'f64', type: `bathtub_${ed}`, x: 5.8, z: 7.5, y: 4.2, rotY: 1.57 },
  ];
}

/**
 * Builds any of the 11 themed Public Lobbies (24 x 24) packed with matching furniture & scenery.
 */
export function buildMainLobby(scene, aestheticId = 'cutecore') {
  const aes = getAesthetic(aestheticId);
  const ed = aes.editionKey || 'blush';
  const isDefaultCute = aes.id === 'cutecore';

  const roomGroup = new THREE.Group();
  roomGroup.name = `Lobby_${aes.id}`;
  scene.add(roomGroup);

  const seats = [];
  const colliders = [];
  const W = 24;
  const D = 24;
  const H = 6.4;
  const halfW = W / 2;
  const halfD = D / 2;

  const wallMat = plasticMat(aes.wallColor, 0.38);
  const trimMat = plasticMat(aes.trimColor, 0.22);
  const floorMat = new THREE.MeshStandardMaterial({
    map: createFloorTexture(aes.floorStyle),
    roughness: 0.24,
    metalness: 0.04,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, D), floorMat);
  floor.position.set(0, -0.15, 0);
  floor.receiveShadow = true;
  roomGroup.add(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W + 0.6, 0.3, D + 0.6), plasticMat(aes.wallColor, 0.45));
  ceiling.position.set(0, H + 0.15, 0);
  roomGroup.add(ceiling);

  const rightWall = new THREE.Mesh(new THREE.BoxGeometry(0.35, H, D), wallMat);
  rightWall.position.set(halfW + 0.175, H / 2, 0);
  rightWall.receiveShadow = true;
  roomGroup.add(rightWall);

  const frontWall = new THREE.Mesh(new THREE.BoxGeometry(W, H, 0.35), wallMat);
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
    const m = new THREE.Mesh(new THREE.BoxGeometry(s.w, s.h, 0.35), wallMat);
    m.position.set(s.x, s.y, -halfD - 0.175);
    m.receiveShadow = true;
    roomGroup.add(m);
  });
  addWindowAssembly(roomGroup, 4.4, 3.4, new THREE.Vector3(-5.5, 3.15, -halfD), 0, trimMat);
  addWindowAssembly(roomGroup, 4.4, 3.4, new THREE.Vector3(0.5, 3.15, -halfD), 0, trimMat);

  const leftSegs = [
    { z: 0, y: 0.7, d: D, h: 1.4 },
    { z: 0, y: 5.65, d: D, h: 1.5 },
    { z: -8.0, y: 3.15, d: 8.0, h: 3.5 },
    { z: 8.0, y: 3.15, d: 8.0, h: 3.5 },
  ];
  leftSegs.forEach((s) => {
    const m = new THREE.Mesh(new THREE.BoxGeometry(0.35, s.h, s.d), wallMat);
    m.position.set(-halfW - 0.175, s.y, s.z);
    m.receiveShadow = true;
    roomGroup.add(m);
  });
  addWindowAssembly(roomGroup, 8.0, 3.5, new THREE.Vector3(-halfW, 3.15, 0), Math.PI / 2, trimMat);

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

  // CENTERPIECE & THEMED ZONES
  const centerItems = [
    { uid: 'lobby-rug', type: isDefaultCute ? 'rug_babypink' : `rug_${ed}`, x: 0, z: 0, rotY: 0 },
    { uid: 'lobby-table', type: isDefaultCute ? 'coffeetable_cream' : `coffeetable_${ed}`, x: 0, z: 0, rotY: 0 },
    { uid: 'lobby-boba', type: isDefaultCute ? 'bobacounter_strawberry' : `bobacounter_${ed}`, x: -8.2, z: -9.5, rotY: 0 },
    { uid: 'lobby-cafe-tbl1', type: `diningtable_${ed}`, x: -8.2, z: -4.8, rotY: 0 },
    { uid: 'lobby-cafe-ch1', type: `diningchair_${ed}`, x: -9.7, z: -4.8, rotY: Math.PI / 2 },
    { uid: 'lobby-cafe-ch2', type: `diningchair_${ed}`, x: -6.7, z: -4.8, rotY: -Math.PI / 2 },
    { uid: 'lobby-plant-bl', type: `plant_${ed}`, x: -10.8, z: -10.8, rotY: 0 },
    { uid: 'lobby-sofa', type: `sofa_${ed}`, x: -8.8, z: 6.4, rotY: Math.PI / 2 },
    { uid: 'lobby-tv', type: `tvstand_${ed}`, x: -4.4, z: 6.4, rotY: -Math.PI / 2 },
    { uid: 'lobby-loveseat', type: `loveseat_${ed}`, x: -8.6, z: 10.2, rotY: 0.6 },
    { uid: 'lobby-books', type: `bookshelf_${ed}`, x: -11.4, z: 3.4, rotY: Math.PI / 2 },
    { uid: 'lobby-lamp', type: `floorlamp_${ed}`, x: -10.8, z: 9.8, rotY: 0 },
    { uid: 'lobby-gaming', type: `gamingdesk_${ed}`, x: 9.8, z: 5.5, rotY: -Math.PI / 2 },
    { uid: 'lobby-vanity', type: `vanity_${ed}`, x: 9.8, z: 9.2, rotY: -Math.PI / 2 },
    { uid: 'lobby-dresser', type: `dresser_${ed}`, x: 11.1, z: 3.0, rotY: -Math.PI / 2 },
    { uid: 'lobby-claw-1', type: `clawmachine_${ed}`, x: 11.1, z: -1.8, rotY: -Math.PI / 2 },
    { uid: 'lobby-claw-2', type: `clawmachine_${ed}`, x: 11.1, z: 0.2, rotY: -Math.PI / 2 },
    { uid: 'lobby-egg', type: `eggchair_${ed}`, x: 3.6, z: 9.6, rotY: Math.PI },
    { uid: 'lobby-piano', type: `piano_${ed}`, x: -2.5, z: 11.0, rotY: Math.PI },
    { uid: 'lobby-armchair', type: `armchair_${ed}`, x: 6.2, z: 9.8, rotY: -2.4 },
    { uid: 'lobby-plant-fr', type: `plant_${ed}`, x: 10.8, z: 10.8, rotY: 0 },
    { uid: 'lobby-neon', type: isDefaultCute ? 'neonsign_hotpink' : `neonsign_${ed}`, x: 8.2, z: -11.7, rotY: 0 },
  ];

  for (let i = 0; i < 6; i++) {
    const a = (i / 6) * Math.PI * 2 + Math.PI / 6;
    const bx = Math.cos(a) * 3.0;
    const bz = Math.sin(a) * 3.0;
    centerItems.push({
      uid: `lobby-bb-${i}`,
      type: isDefaultCute ? (i % 2 === 0 ? 'beanbag_bubblegum' : 'beanbag_cream') : `beanbag_${ed}`,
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
    plasticMat(aes.accentColor, 0.45)
  );
  boothStage.position.set(8.2, 0.05, -8.5);
  roomGroup.add(boothStage);

  const boothBench = new THREE.Group();
  boothBench.position.set(8.2, 0, -10.2);
  const benchCush = new THREE.Mesh(new RoundedBoxGeometry(2.0, 0.28, 0.85, 4, 0.1), plasticMat(aes.trimColor, 0.4));
  benchCush.position.y = 0.56;
  boothBench.add(benchCush);
  [-0.75, 0.75].forEach((lx) => {
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.06, 0.45, 12), trimMat);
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

  addFairyLights(roomGroup, W, D, H, aes.bulbColors);
  const sparkles = createSparkleEmitter(8.2, -8.8);
  roomGroup.add(sparkles.points);
  addOutdoorScenery(roomGroup, aes.scenery);

  return {
    group: roomGroup,
    isHouse: false,
    isObby: false,
    aestheticId: aes.id,
    seats,
    colliders,
    bounds: { minX: -halfW + 0.6, maxX: halfW - 0.6, minZ: -halfD + 0.6, maxZ: halfD - 0.6 },
    photoBoothCenter: new THREE.Vector3(8.2, 0, -8.8),
    update(elapsed) {
      sparkles.update(elapsed);
    },
    dispose() {
      disposeObjectHierarchy(roomGroup);
      scene.remove(roomGroup);
    },
  };
}

/**
 * Builds a customizable, Multi-Room & 2-Story Player Apartment.
 */
export function buildPlayerHouse(scene, houseData) {
  const roomGroup = new THREE.Group();
  roomGroup.name = `PlayerHouse_${houseData.code}`;
  scene.add(roomGroup);

  let theme = { ...(houseData.theme || {}) };
  const layout = theme.layout || 'two_story'; // 'two_story' | 'multiroom' | 'studio'
  const hasMultiRoom = layout !== 'studio';
  const hasSecondFloor = layout === 'two_story';

  const W = 24;
  const D = 20;
  const H = hasSecondFloor ? 9.2 : 6.8;
  const SECOND_Y = 4.2;
  const halfW = W / 2;
  const halfD = D / 2;

  const seats = [];
  const colliders = [];
  const boxColliders = [];
  const platforms = [];
  const floorMeshes = [];
  const upperFloorMeshes = [];
  let slabMat = null;
  const furnitureMap = new Map();

  const initialAes = getAesthetic(theme.aesthetic || 'cutecore');
  let wallMat = plasticMat(theme.wallColor || initialAes.wallColor, 0.38);
  let trimMat = plasticMat(theme.trimColor || initialAes.trimColor, 0.22);
  let floorMat = new THREE.MeshStandardMaterial({
    map: createFloorTexture(theme.floorStyle || initialAes.floorStyle),
    roughness: 0.24,
    metalness: 0.03,
  });

  const floor = new THREE.Mesh(new THREE.BoxGeometry(W, 0.3, D), floorMat);
  floor.position.set(0, -0.15, 0);
  floor.receiveShadow = true;
  roomGroup.add(floor);
  floorMeshes.push(floor);

  const ceiling = new THREE.Mesh(new THREE.BoxGeometry(W + 0.5, 0.3, D + 0.5), plasticMat(0xffeef5, 0.4));
  ceiling.position.set(0, H + 0.15, 0);
  roomGroup.add(ceiling);

  function addWall(w, h, d, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), wallMat);
    m.position.set(x, y, z);
    m.receiveShadow = true;
    roomGroup.add(m);
    return m;
  }

  // East & Front outer walls
  addWall(0.35, H, D, halfW + 0.175, H / 2, 0);
  addWall(W, H, 0.35, 0, H / 2, halfD + 0.175);

  // Back wall with picture window
  addWall(W, 1.45, 0.35, 0, 0.725, -halfD - 0.175);
  addWall(W, H - 4.65, 0.35, 0, (H + 4.65) / 2, -halfD - 0.175);
  addWall(5.0, 3.2, 0.35, -halfW + 2.5, 3.05, -halfD - 0.175);
  addWall(W - 9.4, 3.2, 0.35, halfW - (W - 9.4) / 2, 3.05, -halfD - 0.175);
  addWindowAssembly(roomGroup, 4.4, 3.2, new THREE.Vector3(-halfW + 7.2, 3.05, -halfD), 0, trimMat);

  // West wall with large panoramic window
  addWall(0.35, 1.4, D, -halfW - 0.175, 0.7, 0);
  addWall(0.35, H - 4.6, D, -halfW - 0.175, (H + 4.6) / 2, 0);
  addWall(0.35, 3.2, 6.2, -halfW - 0.175, 3.0, -halfD + 3.1);
  addWall(0.35, 3.2, 6.2, -halfW - 0.175, 3.0, halfD - 3.1);
  addWindowAssembly(roomGroup, 6.4, 3.2, new THREE.Vector3(-halfW, 3.0, 0), Math.PI / 2, trimMat);

  // Baseboards & Crown Trim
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

  // Interior Partition Archways (Creates 3 Distinct Ground-Floor Rooms: Kitchen Wing, Living Hall, Study/Trophy Wing)
  if (hasMultiRoom) {
    const partH = hasSecondFloor ? SECOND_Y : H;
    const addPartitionWallWithArch = (wx) => {
      // Back segment (z: -10 to -2)
      addWall(0.32, partH, 8.0, wx, partH / 2, -6.0);
      boxColliders.push({ x: wx, z: -6.0, hw: 0.2, hd: 4.0, rotY: 0, bottomY: 0, topY: partH });
      // Front segment (z: 2.5 to 10)
      addWall(0.32, partH, 7.5, wx, partH / 2, 6.25);
      boxColliders.push({ x: wx, z: 6.25, hw: 0.2, hd: 3.75, rotY: 0, bottomY: 0, topY: partH });
      // Open doorway lintel above z: -2..2.5 (4.5m wide archway!)
      const lintelH = Math.max(0.7, partH - 2.9);
      addWall(0.34, lintelH, 4.5, wx, partH - lintelH / 2, 0.25);
      const archTrim = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.16, 4.55), trimMat);
      archTrim.position.set(wx, 2.92, 0.25);
      roomGroup.add(archTrim);
    };
    addPartitionWallWithArch(-5.2);
    addPartitionWallWithArch(5.2);
  }

  // Second Floor Loft + Walkable Staircase + Glass Safety Railings + 2F Bedroom Divider
  if (hasSecondFloor) {
    slabMat = new THREE.MeshStandardMaterial({
      map: createFloorTexture(theme.floorStyle || initialAes.floorStyle),
      roughness: 0.26,
      metalness: 0.04,
    });
    const slabH = 0.24;

    // Back 2F Loft Span (x: -12..12, z: -10..0.5 -> 24 x 10.5)
    const upperBack = new THREE.Mesh(new THREE.BoxGeometry(W, slabH, 10.5), slabMat);
    upperBack.position.set(0, SECOND_Y - slabH / 2, -4.75);
    upperBack.receiveShadow = true;
    upperBack.castShadow = true;
    roomGroup.add(upperBack);
    floorMeshes.push(upperBack);
    upperFloorMeshes.push(upperBack);
    platforms.push({ x: 0, y: SECOND_Y, z: -4.75, hw: W / 2, hd: 5.25, active: true });

    // East 2F Suite Wing (x: 3.5..12, z: 0.5..10 -> 8.5 x 9.5)
    const upperEast = new THREE.Mesh(new THREE.BoxGeometry(8.5, slabH, 9.5), slabMat);
    upperEast.position.set(7.75, SECOND_Y - slabH / 2, 5.25);
    upperEast.receiveShadow = true;
    upperEast.castShadow = true;
    roomGroup.add(upperEast);
    floorMeshes.push(upperEast);
    upperFloorMeshes.push(upperEast);
    platforms.push({ x: 7.75, y: SECOND_Y, z: 5.25, hw: 4.25, hd: 4.75, active: true });

    // 2F Upstairs Room Archway Wall (separating 2F Master Bedroom East & 2F Lounge West at x = 3.5)
    const upWallH = H - SECOND_Y;
    addWall(0.3, upWallH, 4.2, 3.5, SECOND_Y + upWallH / 2, -7.9);
    boxColliders.push({ x: 3.5, z: -7.9, hw: 0.18, hd: 2.1, rotY: 0, bottomY: SECOND_Y, topY: H });
    addWall(0.3, upWallH, 2.2, 3.5, SECOND_Y + upWallH / 2, -0.6);
    boxColliders.push({ x: 3.5, z: -0.6, hw: 0.18, hd: 1.1, rotY: 0, bottomY: SECOND_Y, topY: H });
    addWall(0.32, upWallH - 2.6, 4.1, 3.5, H - (upWallH - 2.6) / 2, -3.75);

    // Glass Balcony Safety Railings overlooking Atrium (leaving opening at staircase x: -4.5..-1.5)
    const railGlass = new THREE.MeshPhysicalMaterial({
      color: '#e6f7ff',
      transparent: true,
      opacity: 0.36,
      roughness: 0.08,
      metalness: 0.1,
    });
    // South railing of Back Loft (x: -1.2..3.5 at z=0.4) & (x: -12..-4.6 at z=0.4)
    [
      { x: 1.15, z: 0.4, w: 4.7, d: 0.1 },
      { x: -8.3, z: 0.4, w: 7.4, d: 0.1 },
      { x: 3.55, z: 5.25, w: 0.1, d: 9.5 },
    ].forEach((rl) => {
      const glass = new THREE.Mesh(new THREE.BoxGeometry(rl.w, 1.05, rl.d), railGlass);
      glass.position.set(rl.x, SECOND_Y + 0.52, rl.z);
      const cap = new THREE.Mesh(new THREE.BoxGeometry(rl.w + 0.08, 0.08, rl.d + 0.08), trimMat);
      cap.position.set(rl.x, SECOND_Y + 1.06, rl.z);
      roomGroup.add(glass, cap);
      boxColliders.push({ x: rl.x, z: rl.z, hw: rl.w / 2, hd: rl.d / 2, rotY: 0, bottomY: SECOND_Y, topY: SECOND_Y + 1.4 });
    });

    // Walkable Staircase (12 smooth steps climbing from z = 6.28 -> 0.56 at x = -2.85)
    const stepMat = plasticMat('#f3d5b5', 0.42);
    const numSteps = 12;
    const stepW = 2.6;
    const stepD = 0.52;
    for (let s = 1; s <= numSteps; s++) {
      const sy = (s / numSteps) * SECOND_Y;
      const sz = 6.8 - s * stepD;
      const mesh = new THREE.Mesh(new RoundedBoxGeometry(stepW, 0.24, stepD + 0.12, 2, 0.03), stepMat);
      mesh.position.set(-2.85, sy - 0.12, sz);
      mesh.castShadow = true;
      mesh.receiveShadow = true;
      roomGroup.add(mesh);
      platforms.push({ x: -2.85, y: sy, z: sz, hw: stepW / 2, hd: stepD * 0.72, active: true });
    }
    // Staircase side stringers / under-stair hitbox (prevents clipping sideways through upper stairs)
    const railPost = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 1.0, 8), trimMat);
    railPost.position.set(-1.5, 0.5, 6.1);
    roomGroup.add(railPost);
    boxColliders.push({ x: -2.85, z: 2.35, hw: 1.32, hd: 2.1, rotY: 0, bottomY: 0, topY: 1.65 });
  }

  addFairyLights(roomGroup, W, D, H, initialAes.bulbColors);
  let sceneryGroup = addOutdoorScenery(roomGroup, initialAes.scenery);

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

  // Built-in Achievement & Trophy Room Shelf (East Wall)
  const trophyGroup = new THREE.Group();
  trophyGroup.position.set(halfW - 0.85, 0, -2.5);
  const shelfBase = new THREE.Mesh(new RoundedBoxGeometry(1.1, 0.9, 5.2, 2, 0.05), plasticMat('#ffffff', 0.35));
  shelfBase.position.y = 0.45;
  trophyGroup.add(shelfBase);
  const trophyGold = new THREE.MeshStandardMaterial({ color: '#ffd447', emissive: '#996600', emissiveIntensity: 0.35, metalness: 0.85, roughness: 0.2 });
  ['#ff5eb8', '#00e5ff', '#ffd447', '#48e585', '#b882ff'].forEach((gemCol, ti) => {
    const tz = -1.8 + ti * 0.9;
    const ped = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.22, 0.14, 12), trimMat);
    ped.position.set(0, 0.97, tz);
    const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.08, 0.32, 12), trophyGold);
    cup.position.set(0, 1.2, tz);
    const gem = new THREE.Mesh(new THREE.OctahedronGeometry(0.11, 0), new THREE.MeshStandardMaterial({ color: gemCol, emissive: gemCol, emissiveIntensity: 0.9 }));
    gem.position.set(0, 1.44, tz);
    trophyGroup.add(ped, cup, gem);
  });
  roomGroup.add(trophyGroup);
  boxColliders.push({ x: halfW - 0.85, z: -2.5, hw: 0.58, hd: 2.62, rotY: 0, bottomY: 0, topY: 1.65 });
  const staticBoxCount = boxColliders.length;

  let roomApi = null;

  function rebuildFurniture(list) {
    while (furnitureGroup.children.length > 0) {
      const child = furnitureGroup.children[0];
      disposeObjectHierarchy(child);
      furnitureGroup.remove(child);
    }
    seats.length = 0;
    colliders.length = 0;
    boxColliders.length = staticBoxCount;
    furnitureMap.clear();

    (list || []).forEach((item) => {
      const wantsUpper = Number(item.y) > 2.0;
      if (wantsUpper && !hasSecondFloor) return;
      const iy = hasSecondFloor && wantsUpper ? SECOND_Y : 0;
      const mesh = createFurnitureByType(item.type);
      mesh.position.set(item.x || 0, iy, item.z || 0);
      mesh.rotation.y = item.rotY || 0;
      mesh.userData.furnitureUid = item.uid;
      furnitureGroup.add(mesh);
      furnitureMap.set(item.uid, { item, mesh });

      const prevLen = seats.length;
      registerSeatsForItem(item, mesh, seats);
      for (let i = prevLen; i < seats.length; i++) {
        seats[i].seatPos.y += iy;
      }
      const meta = getFurnitureMeta(item.type);
      if (meta) {
        if (meta.box) {
          boxColliders.push({
            x: item.x || 0,
            z: item.z || 0,
            hw: meta.box.hw,
            hd: meta.box.hd,
            rotY: item.rotY || 0,
            bottomY: iy,
            topY: iy + meta.box.h,
          });
        } else if (meta.radius > 0) {
          colliders.push({ x: item.x || 0, y: iy, z: item.z || 0, radius: meta.radius });
        }
      }
    });
    if (roomApi) invalidateRoomSpatialGrids(roomApi);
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
      if (slabMat) {
        if (slabMat.map) slabMat.map.dispose();
        slabMat.map = createFloorTexture(newTheme.floorStyle);
        slabMat.needsUpdate = true;
      }
    }
    if (newTheme.aesthetic) {
      const aes = getAesthetic(newTheme.aesthetic);
      if (sceneryGroup) {
        disposeObjectHierarchy(sceneryGroup);
        roomGroup.remove(sceneryGroup);
      }
      sceneryGroup = addOutdoorScenery(roomGroup, aes.scenery);
    }
  }

  function setSelectedUid(uid) {
    if (!uid || !furnitureMap.has(uid)) {
      selectionRing.visible = false;
      return;
    }
    const { mesh } = furnitureMap.get(uid);
    selectionRing.position.set(mesh.position.x, mesh.position.y + 0.035, mesh.position.z);
    selectionRing.visible = true;
  }

  roomApi = {
    group: roomGroup,
    floorMesh: floor,
    floorMeshes,
    upperFloorMeshes,
    furnitureGroup,
    isHouse: true,
    isObby: false,
    layout,
    hasSecondFloor,
    secondFloorY: SECOND_Y,
    houseCode: houseData.code,
    seats,
    colliders,
    boxColliders,
    platforms,
    groundHeightAt: () => 0,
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
      disposeObjectHierarchy(roomGroup);
      scene.remove(roomGroup);
    },
  };
  return roomApi;
}

/**
 * Builds the 12-Checkpoint Pastel Sky Obby Course!
 * Includes static macaron platforms, moving platforms, spinning neon sweepers,
 * bouncy jelly pads, disappearing sugar tiles, and a Finish Trophy Podium.
 */
export function buildObbyCourse(scene, placeObj = null) {
  const obbyGroup = new THREE.Group();
  obbyGroup.name = placeObj ? `Obby_${placeObj.id}` : 'SkyObbyCourse';
  scene.add(obbyGroup);

  const platforms = []; // { x, y, z, hw, hh, hd, mesh, active, moving, bounce, checkpointIndex, isFinish, deltaX, deltaZ }
  const hazards = [];   // spinning neon bars
  const checkpoints = [];

  const accentCol = new THREE.Color(placeObj?.wallAccent || '#ff3e96');
  const midCol = new THREE.Color(placeObj?.skyMid || '#ffb8dd');
  const topCol = new THREE.Color(placeObj?.skyTop || '#8ec5ff');
  const obbyIdx = Number(placeObj?.obbyIndex || 0);
  const signDir = obbyIdx % 2 === 0 ? 1 : -1;
  const xSpread = 1.0 + (obbyIdx % 4) * 0.28;
  const spdMult = 1.0 + (obbyIdx % 5) * 0.14;

  const pinkColors = [
    accentCol.getHex(),
    midCol.getHex(),
    topCol.getHex(),
    0xffffff,
    accentCol.clone().lerp(new THREE.Color('#ffffff'), 0.4).getHex(),
    midCol.clone().lerp(accentCol, 0.5).getHex(),
  ];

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

  // Stage 0: Starting Plaza (Checkpoint 0)
  addPlatform({ x: 0, y: 0, z: 0, w: 7, h: 0.7, d: 7, color: pinkColors[4], checkpointIndex: 0 });

  // Stage 1: Themed Zigzag Stepping Stones
  addPlatform({ x: 0, y: 0.4, z: -5.4, w: 2.8, d: 2.8, color: pinkColors[0] });
  addPlatform({ x: -2.2 * signDir * xSpread, y: 0.9, z: -9.2, w: 2.6, d: 2.6, color: pinkColors[2] });
  addPlatform({ x: 1.9 * signDir * xSpread, y: 1.4, z: -12.8, w: 2.6, d: 2.6, color: pinkColors[1] });
  if (obbyIdx > 0 && obbyIdx % 2 === 1) {
    addPlatform({ x: -1.6 * signDir, y: 1.7, z: -15.2, w: 2.4, d: 2.4, color: pinkColors[5] });
  }
  addPlatform({ x: 0, y: 1.8, z: -17.8, w: 4.5, d: 4.5, color: pinkColors[3], checkpointIndex: 1 });

  // Stage 2: Moving Bridges
  addPlatform({
    x: 0, y: 2.0, z: -23.0, w: 3.0, d: 3.0, color: pinkColors[2],
    moving: { axis: 'x', range: 3.2 * xSpread, speed: 1.35 * spdMult, phase: 0 },
  });
  addPlatform({
    x: 0, y: 2.4, z: -28.0, w: 3.0, d: 3.0, color: pinkColors[0],
    moving: { axis: 'x', range: 3.2 * xSpread, speed: 1.55 * spdMult, phase: Math.PI },
  });
  addPlatform({ x: 0, y: 2.7, z: -33.2, w: 4.6, d: 4.6, color: pinkColors[3], checkpointIndex: 2 });

  // Stage 3: Bouncy Launch Ascent
  addPlatform({ x: 0, y: 2.8, z: -38.0, w: 2.6, d: 2.6, color: accentCol.getHex(), bounce: true });
  addPlatform({ x: 0, y: 6.2, z: -43.5, w: 4.2, d: 4.2, color: pinkColors[5], checkpointIndex: 3 });

  // Stage 4: Spinning Sweeper Bridge (Extra laser bar on advanced stages!)
  addPlatform({ x: 0, y: 6.2, z: -50.5, w: 3.6, d: 9.2, color: pinkColors[3] });
  addSweeper(0, 6.2, -48.2, 3.8, 2.0 * spdMult);
  if (obbyIdx % 3 === 1) addSweeper(0, 6.2, -50.5, 3.9, -2.6 * spdMult);
  addSweeper(0, 6.2, -52.8, 3.8, -2.3 * spdMult);
  addPlatform({ x: 0, y: 6.2, z: -57.5, w: 4.6, d: 4.6, color: pinkColors[4], checkpointIndex: 4 });

  // Stage 5: Blinking Rhythm Tiles
  addPlatform({ x: -1.8 * signDir, y: 6.4, z: -62.5, w: 2.4, d: 2.4, color: pinkColors[0], blinking: true, blinkPhase: 0 });
  addPlatform({ x: 1.8 * signDir, y: 6.6, z: -66.0, w: 2.4, d: 2.4, color: pinkColors[2], blinking: true, blinkPhase: 1.6 });
  addPlatform({ x: -1.5 * signDir, y: 6.9, z: -69.5, w: 2.4, d: 2.4, color: pinkColors[1], blinking: true, blinkPhase: 0.8 });
  addPlatform({ x: 0, y: 7.2, z: -74.5, w: 4.8, d: 4.8, color: pinkColors[3], checkpointIndex: 5 });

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

  // Checkpoint Checkered Arches (CP 1..6)
  checkpoints.forEach((cp, idx) => {
    if (idx === 0) return;
    const archGroup = new THREE.Group();
    archGroup.position.set(cp.x, cp.y, cp.z);
    const col = pinkColors[idx % pinkColors.length];
    [-1.9, 1.9].forEach((px) => {
      const colMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(0.12, 0.14, 3.0, 10),
        plasticMat(0xffffff, 0.25)
      );
      colMesh.position.set(px, 1.5, 0);
      const orb = new THREE.Mesh(
        new THREE.SphereGeometry(0.22, 10, 10),
        new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 1.2 })
      );
      orb.position.set(px, 3.1, 0);
      archGroup.add(colMesh, orb);
    });
    const banner = new THREE.Mesh(
      new RoundedBoxGeometry(4.2, 0.36, 0.26, 2, 0.06),
      new THREE.MeshStandardMaterial({ color: col, emissive: col, emissiveIntensity: 0.85 })
    );
    banner.position.set(0, 3.0, 0);
    archGroup.add(banner);
    obbyGroup.add(archGroup);
  });

  // Side Scenic Sky Hangout Decks with real Cozy Furniture
  const obbySeats = [];
  const obbyColliders = [];
  [
    { x: -6.2, y: 2.7, z: -33.0, furn: 'sofa_blush', rug: 'rug_babypink' },
    { x: 6.2, y: 6.2, z: -57.5, furn: 'beanbag_lavender', rug: 'rug_lavender' },
    { x: -6.5, y: 11.0, z: -93.0, furn: 'sofa_cream', rug: 'rug_blush' },
  ].forEach((island, idx) => {
    addPlatform({ x: island.x, y: island.y, z: island.z, w: 4.8, d: 4.8, color: 0xfff0f7 });
    const rMesh = createFurnitureByType(island.rug);
    rMesh.position.set(island.x, island.y + 0.01, island.z);
    obbyGroup.add(rMesh);
    const fMesh = createFurnitureByType(island.furn);
    fMesh.position.set(island.x, island.y, island.z);
    fMesh.rotation.y = island.x < 0 ? Math.PI / 2 : -Math.PI / 2;
    obbyGroup.add(fMesh);
    const prevS = obbySeats.length;
    registerSeatsForItem({ uid: `obby-seat-${idx}`, type: island.furn, x: island.x, z: island.z, rotY: fMesh.rotation.y }, fMesh, obbySeats);
    for (let s = prevS; s < obbySeats.length; s++) obbySeats[s].seatPos.y += island.y;
    const lp = createFurnitureByType('floorlamp_blush');
    lp.position.set(island.x + (island.x < 0 ? -1.4 : 1.4), island.y, island.z - 1.4);
    obbyGroup.add(lp);
  });

  // Rotating Golden Star Crystals & Rainbow Guide Pillars along the course
  const starMeshes = [];
  for (let i = 0; i < 18; i++) {
    const pz = -i * 5.2 - 3;
    const py = i * 0.6 + 1.8;
    const side = i % 2 === 0 ? -4.2 : 4.2;
    const star = new THREE.Mesh(
      new THREE.OctahedronGeometry(0.42, 0),
      new THREE.MeshStandardMaterial({ color: 0xffe066, emissive: 0xffaa33, emissiveIntensity: 1.1 })
    );
    star.position.set(side * 0.7, py + 0.4, pz);
    obbyGroup.add(star);
    starMeshes.push(star);

    const pillar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.16, 0.2, 2.4, 8),
      new THREE.MeshStandardMaterial({ color: pinkColors[i % pinkColors.length], emissive: pinkColors[i % pinkColors.length], emissiveIntensity: 0.55 })
    );
    pillar.position.set(side * 1.45, py - 1.5, pz);
    obbyGroup.add(pillar);
  }

  // Lush Fluffy Pastel Clouds framing the Sky Course (32 clouds)
  const cloudMat = plasticMat(0xffd6eb, 0.9, { emissive: 0xffa8ce, emissiveIntensity: 0.25 });
  for (let i = 0; i < 32; i++) {
    const c = new THREE.Mesh(new THREE.SphereGeometry(2.4 + (i % 4) * 0.65, 12, 10), cloudMat);
    c.scale.set(1.7, 0.62, 1.25);
    c.position.set((i % 2 === 0 ? -1 : 1) * (8 + (i % 5) * 3.2), (i % 6) * 2.2 - 2.5, -i * 3.2);
    obbyGroup.add(c);
  }

  const sparkles = createSparkleEmitter(0, -93.0);
  sparkles.points.position.y = 11.0;
  obbyGroup.add(sparkles.points);

  return {
    group: obbyGroup,
    isHouse: false,
    isObby: true,
    gravityScale: placeObj?.id === 'obby_space' ? 0.55 : 1.0,
    seats: obbySeats,
    colliders: obbyColliders,
    platforms,
    hazards,
    checkpoints,
    bounds: { minX: -40, maxX: 40, minZ: -115, maxZ: 20 },
    photoBoothCenter: new THREE.Vector3(0, 11.0, -93.0),
    update(elapsed, dt) {
      trophy.rotation.y = elapsed * 1.4;
      trophy.position.y = 13.0 + Math.sin(elapsed * 2.2) * 0.25;
      starMeshes.forEach((st, idx) => {
        st.rotation.y = elapsed * 1.8 + idx;
        st.position.y += Math.sin(elapsed * 2.4 + idx) * 0.004;
      });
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
      disposeObjectHierarchy(obbyGroup);
      scene.remove(obbyGroup);
    },
  };
}
