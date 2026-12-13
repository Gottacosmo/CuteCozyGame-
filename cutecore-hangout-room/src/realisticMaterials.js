import * as THREE from 'three';

const TEX_CACHE = new Map();
const MAT_CACHE = new Map();

function seededRand(seed) {
  let s = (seed >>> 0) || 1;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function makeCanvasPair(size = 256) {
  const c = document.createElement('canvas');
  c.width = size;
  c.height = size;
  const b = document.createElement('canvas');
  b.width = size;
  b.height = size;
  return {
    c,
    ctx: c.getContext('2d'),
    b,
    btx: b.getContext('2d'),
  };
}

function finalizeTex(canvas, isColor = true, repX = 4, repY = 4) {
  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = isColor ? THREE.SRGBColorSpace : THREE.NoColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(repX, repY);
  tex.anisotropy = 4;
  tex.needsUpdate = true;
  return tex;
}

export function getPbrTexturePair(kind = 'concrete', baseColor = '#ffffff', repX = 4, repY = 4) {
  const key = `${kind}|${baseColor}|${repX}|${repY}`;
  if (TEX_CACHE.has(key)) return TEX_CACHE.get(key);

  const size = 128;
  const { c, ctx, b, btx } = makeCanvasPair(size);
  const rand = seededRand(kind.length * 997 + baseColor.length * 131);

  ctx.fillStyle = baseColor;
  ctx.fillRect(0, 0, size, size);
  btx.fillStyle = '#808080';
  btx.fillRect(0, 0, size, size);

  if (kind === 'grass') {
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const len = 2 + rand() * 5;
      const light = rand();
      ctx.fillStyle = light > 0.65 ? 'rgba(255,255,255,0.10)' : light < 0.35 ? 'rgba(20,55,22,0.16)' : 'rgba(90,150,70,0.12)';
      ctx.fillRect(x, y, 1.5, len);
      const bv = Math.round(105 + light * 90);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(x, y, 1.5, len);
    }
  } else if (kind === 'sand') {
    for (let y = 0; y < size; y += 2) {
      const wave = Math.sin((y / size) * Math.PI * 10) * 14 + 128;
      ctx.fillStyle = `rgba(255,255,255,${((wave - 114) / 28) * 0.08})`;
      ctx.fillRect(0, y, size, 2);
      const bv = Math.round(wave);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(0, y, size, 2);
    }
    for (let i = 0; i < 420; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.09)' : 'rgba(120,85,45,0.09)';
      ctx.fillRect(x, y, 1.5, 1.5);
    }
  } else if (kind === 'asphalt') {
    for (let i = 0; i < 850; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const v = rand();
      ctx.fillStyle = v > 0.72 ? 'rgba(255,255,255,0.08)' : v < 0.35 ? 'rgba(0,0,0,0.18)' : 'rgba(130,136,150,0.06)';
      ctx.fillRect(x, y, 1.5, 1.5);
      const bv = Math.round(90 + v * 95);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(x, y, 1.5, 1.5);
    }
  } else if (kind === 'cobble') {
    const step = 16;
    for (let row = 0; row < size / step; row++) {
      const off = (row % 2) * (step * 0.5);
      for (let col = -1; col <= size / step; col++) {
        const x = col * step + off;
        const y = row * step;
        const shade = 0.92 + rand() * 0.14;
        ctx.fillStyle = shade > 1 ? 'rgba(255,255,255,0.11)' : 'rgba(0,0,0,0.10)';
        ctx.fillRect(x + 2, y + 2, step - 4, step - 4);
        ctx.strokeStyle = 'rgba(40,35,32,0.34)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, step - 2, step - 2);
        btx.fillStyle = '#cfcfcf';
        btx.fillRect(x + 3, y + 3, step - 6, step - 6);
        btx.strokeStyle = '#3c3c3c';
        btx.lineWidth = 3;
        btx.strokeRect(x + 1, y + 1, step - 2, step - 2);
      }
    }
  } else if (kind === 'brick') {
    const rowH = 24;
    const colW = 52;
    for (let row = 0; row < Math.ceil(size / rowH); row++) {
      const off = (row % 2) * (colW / 2);
      for (let col = -1; col <= Math.ceil(size / colW); col++) {
        const x = col * colW + off;
        const y = row * rowH;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.07)' : 'rgba(0,0,0,0.08)';
        ctx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
        ctx.strokeStyle = 'rgba(235,228,220,0.28)';
        ctx.lineWidth = 2;
        ctx.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);
        btx.fillStyle = '#d4d4d4';
        btx.fillRect(x + 2, y + 2, colW - 4, rowH - 4);
        btx.strokeStyle = '#383838';
        btx.lineWidth = 2.5;
        btx.strokeRect(x + 1, y + 1, colW - 2, rowH - 2);
      }
    }
  } else if (kind === 'wood' || kind === 'bark') {
    const planks = kind === 'wood' ? 8 : 18;
    const step = size / planks;
    for (let p = 0; p < planks; p++) {
      const y = p * step;
      ctx.fillStyle = p % 2 === 0 ? 'rgba(255,255,255,0.06)' : 'rgba(0,0,0,0.07)';
      ctx.fillRect(0, y, size, step);
      for (let g = 0; g < 18; g++) {
        const gy = y + rand() * step;
        ctx.fillStyle = rand() > 0.5 ? 'rgba(55,30,12,0.11)' : 'rgba(255,240,220,0.05)';
        ctx.fillRect(0, gy, size, 1.4);
        btx.fillStyle = rand() > 0.5 ? '#666666' : '#a8a8a8';
        btx.fillRect(0, gy, size, 1.5);
      }
      if (kind === 'wood') {
        ctx.fillStyle = 'rgba(40,22,10,0.28)';
        ctx.fillRect(0, y + step - 2, size, 2);
        btx.fillStyle = '#303030';
        btx.fillRect(0, y + step - 2, size, 2);
      }
    }
  } else if (kind === 'marble') {
    for (let i = 0; i < 16; i++) {
      ctx.beginPath();
      ctx.strokeStyle = i % 2 === 0 ? 'rgba(255,255,255,0.22)' : 'rgba(130,115,125,0.14)';
      ctx.lineWidth = 1 + rand() * 2.5;
      let vx = rand() * size;
      let vy = rand() * size;
      ctx.moveTo(vx, vy);
      for (let s = 0; s < 5; s++) {
        vx += (rand() - 0.35) * 65;
        vy += (rand() - 0.35) * 65;
        ctx.lineTo(vx, vy);
      }
      ctx.stroke();
    }
    ctx.strokeStyle = 'rgba(150,135,145,0.22)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    ctx.beginPath();
    ctx.moveTo(size / 2, 0);
    ctx.lineTo(size / 2, size);
    ctx.moveTo(0, size / 2);
    ctx.lineTo(size, size / 2);
    ctx.stroke();
  } else if (kind === 'stone' || kind === 'rock') {
    for (let i = 0; i < 1400; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const s = 2 + rand() * 5;
      const v = rand();
      ctx.fillStyle = v > 0.6 ? 'rgba(255,255,255,0.09)' : 'rgba(0,0,0,0.11)';
      ctx.fillRect(x, y, s, s);
      const bv = Math.round(70 + v * 120);
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fillRect(x, y, s, s);
    }
  } else if (kind === 'foliage') {
    for (let i = 0; i < 650; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 3 + rand() * 7;
      ctx.beginPath();
      ctx.arc(x, y, r, 0, Math.PI * 2);
      ctx.fillStyle = rand() > 0.45 ? 'rgba(255,255,255,0.12)' : 'rgba(0,45,15,0.14)';
      ctx.fill();
      btx.beginPath();
      btx.arc(x, y, r, 0, Math.PI * 2);
      const bv = rand() > 0.5 ? 165 : 95;
      btx.fillStyle = `rgb(${bv},${bv},${bv})`;
      btx.fill();
    }
  } else if (kind === 'metal') {
    for (let y = 0; y < size; y++) {
      const l = 120 + Math.round(rand() * 24);
      ctx.fillStyle = `rgba(255,255,255,${rand() * 0.06})`;
      ctx.fillRect(0, y, size, 1);
      btx.fillStyle = `rgb(${l},${l},${l})`;
      btx.fillRect(0, y, size, 1);
    }
  } else if (kind === 'water') {
    for (let i = 0; i < 240; i++) {
      const x = rand() * size;
      const y = rand() * size;
      const r = 8 + rand() * 22;
      const grad = btx.createRadialGradient(x, y, 1, x, y, r);
      grad.addColorStop(0, 'rgba(235,235,235,0.75)');
      grad.addColorStop(0.5, 'rgba(130,130,130,0.5)');
      grad.addColorStop(1, 'rgba(85,85,85,0)');
      btx.fillStyle = grad;
      btx.beginPath();
      btx.arc(x, y, r, 0, Math.PI * 2);
      btx.fill();
    }
  } else {
    // Architectural Concrete
    for (let i = 0; i < 1200; i++) {
      const x = rand() * size;
      const y = rand() * size;
      ctx.fillStyle = rand() > 0.5 ? 'rgba(255,255,255,0.05)' : 'rgba(0,0,0,0.06)';
      ctx.fillRect(x, y, 2.5, 2.5);
    }
    ctx.strokeStyle = 'rgba(0,0,0,0.10)';
    ctx.lineWidth = 2;
    ctx.strokeRect(1, 1, size - 2, size - 2);
    btx.strokeStyle = '#484848';
    btx.lineWidth = 2;
    btx.strokeRect(1, 1, size - 2, size - 2);
  }

  const pair = {
    map: finalizeTex(c, true, repX, repY),
    bumpMap: finalizeTex(b, false, repX, repY),
  };
  TEX_CACHE.set(key, pair);
  return pair;
}

export function pbrMat(kind = 'concrete', color = '#ffffff', opts = {}) {
  const {
    roughness = kind === 'metal' ? 0.24 : kind === 'marble' ? 0.22 : kind === 'grass' ? 0.88 : kind === 'sand' ? 0.90 : 0.62,
    metalness = kind === 'metal' ? 0.78 : kind === 'asphalt' ? 0.08 : 0.04,
    bumpScale = kind === 'cobble' || kind === 'stone' || kind === 'brick' ? 0.045 : kind === 'wood' || kind === 'bark' ? 0.035 : 0.02,
    repX = 4,
    repY = 4,
    clone = false,
    ...rest
  } = opts;
  const cacheable = !clone && !rest.vertexColors && Object.keys(rest).length === 0;
  const key = cacheable ? `${kind}|${color}|${roughness}|${metalness}|${bumpScale}|${repX}|${repY}` : null;
  if (key && MAT_CACHE.has(key)) return MAT_CACHE.get(key);

  const { map, bumpMap } = getPbrTexturePair(kind, '#ffffff', repX, repY);
  const mat = new THREE.MeshStandardMaterial({
    color,
    map,
    bumpMap,
    bumpScale,
    roughness,
    metalness,
    envMapIntensity: kind === 'metal' ? 1.35 : 0.9,
    ...rest,
  });
  if (key) {
    mat._isSharedCached = true;
    MAT_CACHE.set(key, mat);
  }
  return mat;
}

/** Safely frees un-cached geometries & materials when unloading a world/place */
export function disposeObjectHierarchy(root) {
  if (!root || typeof root.traverse !== 'function') return;
  const disposedGeos = new Set();
  const disposedMats = new Set();
  root.traverse((obj) => {
    if (obj.geometry && !disposedGeos.has(obj.geometry)) {
      disposedGeos.add(obj.geometry);
      obj.geometry.dispose?.();
    }
    const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
    for (const m of mats) {
      if (!m || m._isSharedCached || disposedMats.has(m)) continue;
      disposedMats.add(m);
      m.dispose?.();
    }
  });
}

export function makeRealisticWaterMaterial(color = '#4cc4e0') {
  const { bumpMap } = getPbrTexturePair('water', '#ffffff', 6, 6);
  return {
    bumpMap,
    material: new THREE.MeshPhysicalMaterial({
      color,
      bumpMap,
      bumpScale: 0.045,
      transparent: true,
      opacity: 0.82,
      roughness: 0.06,
      metalness: 0.14,
      clearcoat: 1.0,
      clearcoatRoughness: 0.08,
      ior: 1.333,
      envMapIntensity: 1.5,
    }),
  };
}

let activePmrem = null;
const ENV_RT_CACHE = new Map();

export function updateSceneEnvironment(renderer, scene, { skyTop = '#7cb5ff', skyMid = '#ffb8db', skyHorizon = '#ffe4c9', groundColor = '#8cb88a' } = {}) {
  if (!renderer || !scene) return;
  const key = `${skyTop}|${skyMid}|${skyHorizon}|${groundColor}`;
  if (ENV_RT_CACHE.has(key)) {
    scene.environment = ENV_RT_CACHE.get(key).texture;
    if ('environmentIntensity' in scene) scene.environmentIntensity = 0.72;
    return;
  }
  if (!activePmrem) {
    activePmrem = new THREE.PMREMGenerator(renderer);
    activePmrem.compileEquirectangularShader();
  }
  const envScene = new THREE.Scene();
  const skyGeo = new THREE.SphereGeometry(20, 16, 12);
  const skyMat = new THREE.ShaderMaterial({
    side: THREE.BackSide,
    uniforms: {
      topColor: { value: new THREE.Color(skyTop) },
      midColor: { value: new THREE.Color(skyMid) },
      horizonColor: { value: new THREE.Color(skyHorizon) },
      groundColor: { value: new THREE.Color(groundColor) },
    },
    vertexShader: `
      varying vec3 vDir;
      void main() {
        vDir = normalize(position);
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: `
      uniform vec3 topColor;
      uniform vec3 midColor;
      uniform vec3 horizonColor;
      uniform vec3 groundColor;
      varying vec3 vDir;
      void main() {
        float y = vDir.y;
        vec3 up = mix(horizonColor, midColor, smoothstep(0.0, 0.25, y));
        up = mix(up, topColor, smoothstep(0.22, 0.78, y));
        vec3 col = y >= 0.0 ? up : mix(horizonColor * 0.9, groundColor * 0.75, smoothstep(0.0, -0.5, y));
        gl_FragColor = vec4(col, 1.0);
      }
    `,
  });
  envScene.add(new THREE.Mesh(skyGeo, skyMat));

  const sunOrb = new THREE.Mesh(
    new THREE.SphereGeometry(2.2, 12, 10),
    new THREE.MeshBasicMaterial({ color: '#fff8ea' })
  );
  sunOrb.position.set(-10, 6, -10);
  envScene.add(sunOrb);

  const nextRt = activePmrem.fromScene(envScene, 0.04);
  if (ENV_RT_CACHE.size >= 8) {
    const oldestKey = ENV_RT_CACHE.keys().next().value;
    ENV_RT_CACHE.get(oldestKey)?.dispose();
    ENV_RT_CACHE.delete(oldestKey);
  }
  ENV_RT_CACHE.set(key, nextRt);
  scene.environment = nextRt.texture;
  if ('environmentIntensity' in scene) scene.environmentIntensity = 0.72;
  skyGeo.dispose();
  skyMat.dispose();
  sunOrb.geometry.dispose();
  sunOrb.material.dispose();
}
