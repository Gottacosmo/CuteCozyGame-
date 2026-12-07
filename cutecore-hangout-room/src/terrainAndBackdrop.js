import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { pbrMat } from './realisticMaterials.js';

function hash2D(ix, iz) {
  const n = Math.sin(ix * 127.1 + iz * 311.7) * 43758.5453123;
  return n - Math.floor(n);
}

function valueNoise2D(x, z) {
  const ix = Math.floor(x);
  const iz = Math.floor(z);
  const fx = x - ix;
  const fz = z - iz;
  const ux = fx * fx * (3 - 2 * fx);
  const uz = fz * fz * (3 - 2 * fz);
  const a = hash2D(ix, iz);
  const b = hash2D(ix + 1, iz);
  const c = hash2D(ix, iz + 1);
  const d = hash2D(ix + 1, iz + 1);
  return a + (b - a) * ux + (c - a) * uz + (a - b - c + d) * ux * uz;
}

function fbm2D(x, z, octaves = 3) {
  let sum = 0;
  let amp = 0.5;
  let freq = 1;
  for (let i = 0; i < octaves; i++) {
    sum += (valueNoise2D(x * freq, z * freq) * 2 - 1) * amp;
    freq *= 2.04;
    amp *= 0.48;
  }
  return sum;
}

function smoothstep(edge0, edge1, x) {
  const t = THREE.MathUtils.clamp((x - edge0) / Math.max(0.0001, edge1 - edge0), 0, 1);
  return t * t * (3 - 2 * t);
}

/**
 * Deterministic sculpted terrain height at world (x, z) for any built-in place.
 * Keeps building pads, pools, paths, and roads cleanly level while creating walkable
 * rolling hills outside core zones and dramatic 3D mountain/dune/coastal backgrounds.
 */
export function getBiomeTerrainHeight(place, x, z) {
  const id = typeof place === 'string' ? place : place?.id || 'lobby';
  if (id === 'obby_sky') return -18;

  const r = Math.hypot(x, z);
  const boxDist = Math.max(Math.abs(x), Math.abs(z));

  if (id === 'lobby') {
    // Crisp flat courtyard (-32..32), scenic pastel meadows & foothills beyond
    const outer = smoothstep(32.5, 48, boxDist);
    const far = smoothstep(52, 125, r);
    const n1 = fbm2D(x * 0.032 + 1.3, z * 0.032 - 0.7, 3);
    const hills = Math.max(0, n1 + 0.35) * 6.5 * outer + (Math.max(0, n1 + 0.55) * 24 + 5.5) * far;
    return outer > 0 ? hills - 0.12 * (1 - outer) : -0.18;
  }

  if (id === 'neighborhood' || id === 'sunset_speedway') {
    // Level plateau inside roads/racetrack infield, rolling mountains beyond
    const outer = smoothstep(56, 74, boxDist);
    if (outer <= 0.001) return 0;
    const far = smoothstep(72, 140, r);
    const n1 = fbm2D(x * 0.025 + 4.2, z * 0.025 + 1.9, 3);
    return (Math.max(0, n1 + 0.42) * 9.0) * outer + (Math.max(0, n1 + 0.55) * 28.0 + 4.5) * far;
  }

  if (id === 'tropical_beach' || id === 'vaporwave_pier') {
    // Ocean slopes gently under water north of z = -10; sandy dunes & coastal cliffs on south/flanks
    const seaBlend = smoothstep(-6, -24, z);
    const seabed = -2.2 * seaBlend + fbm2D(x * 0.04, z * 0.04, 2) * 0.45 * seaBlend;
    const padFlat = smoothstep(26, 40, Math.max(Math.abs(x), Math.max(0, z + 4)));
    const dunes = Math.max(0, fbm2D(x * 0.036 + 7.1, z * 0.036, 3) + 0.35) * 7.5 * padFlat * (1 - seaBlend * 0.85);
    const cliffFar = z > 18 ? smoothstep(46, 128, r) * (Math.max(0, fbm2D(x * 0.022, z * 0.022, 3) + 0.6) * 24) : 0;
    return seabed + dunes + cliffFar;
  }

  const isUrban = ['city_market', 'cyberpunk_city', 'apartments', 'paris_cafe', 'minimalist_plaza', 'skate_park'].includes(id);
  if (isUrban) {
    // Flat city blocks & plazas inside 34m, surrounding lush metro park hills / highway berms outside
    const berm = smoothstep(34.5, 48, boxDist);
    if (berm <= 0.001) return 0;
    const far = smoothstep(55, 130, r);
    const n1 = fbm2D(x * 0.028 - 2.1, z * 0.028 + 3.4, 3);
    return Math.max(0, n1 + 0.45) * 5.2 * berm + Math.max(0, n1 + 0.52) * 20.0 * far;
  }

  if (id === 'space_outpost') {
    // Lunar cratered regolith: flat landing pad at center, rimmed craters walkable from r=23..44 & towering caldera ridge!
    const padFlat = smoothstep(21, 34, r);
    const midRoll = fbm2D(x * 0.055 + 9.2, z * 0.055 - 4.1, 3);
    // Procedural impact crater rings
    const c1 = Math.exp(-Math.pow((Math.hypot(x - 32, z - 28) - 10) / 3.8, 2)) * 2.4;
    const c2 = Math.exp(-Math.pow((Math.hypot(x + 34, z - 24) - 12) / 4.2, 2)) * 2.8;
    const craterRim = smoothstep(40, 88, r) * (12 + Math.max(0, fbm2D(x * 0.03, z * 0.03, 3) + 0.35) * 24);
    return (midRoll * 2.1 + c1 + c2) * padFlat + craterRim;
  }

  if (id === 'cairo_oasis') {
    // Golden desert dunes around flat central bazaar/oasis pond (lake around (-16,-4))
    const oasisDip = Math.exp(-((x + 16) ** 2 + (z + 4) ** 2) / 145) * 0.32;
    const coreFlat = smoothstep(23, 37, r);
    const duneWave = (Math.sin(x * 0.09 + z * 0.06) * 0.5 + 0.5) * 3.8 + fbm2D(x * 0.035 + 2.5, z * 0.035, 3) * 2.6;
    const farDunes = smoothstep(42, 128, r) * (6.5 + Math.max(0, fbm2D(x * 0.024, z * 0.024, 3) + 0.4) * 26);
    return Math.max(-0.25, duneWave * coreFlat + farDunes - oasisDip);
  }

  // Natural/Park Biomes (sakura_pond, cherry_park, nordic_pine, kyoto_garden, sunflower_farm, academia_quad, starlight_camp, hot_springs, winter_rink, gothic_manor, carnival_fair)
  // Keep central pond/deck/landmark corridors gentle while letting hillside slopes rise inside 24..42m and alpine mountains outside 42m
  const coreFlat = smoothstep(23.5, 36.5, r);
  // Keep small water channels near y=0 where pond/river exists
  const pondKeepFlat = ['sakura_pond', 'cherry_park', 'nordic_pine', 'starlight_camp'].includes(id)
    ? 1 - 0.72 * Math.exp(-((x + 16) ** 2 + (z + 12) ** 2) / 210)
    : id === 'kyoto_garden'
    ? 1 - 0.75 * Math.exp(-((z + 13) ** 2) / 64)
    : 1;

  const isAlpine = ['nordic_pine', 'winter_rink', 'hot_springs', 'kyoto_garden'].includes(id);
  const slopeAmp = isAlpine ? 6.2 : 4.2;
  const mtnAmp = isAlpine ? 34.0 : 23.0;

  const hillNoise = fbm2D(x * 0.042 + 5.7, z * 0.042 - 3.1, 3);
  const walkHills = Math.max(-0.35, hillNoise + 0.32) * slopeAmp * coreFlat * pondKeepFlat;
  const farPeaks = smoothstep(41, 132, r) * (3.2 + Math.max(0, fbm2D(x * 0.024 - 1.7, z * 0.024 + 2.9, 3) + 0.45) * mtnAmp);

  return walkHills + farPeaks;
}

/**
 * Builds high-resolution vertex-colored PBR terrain for built-in places.
 */
export function buildPlaceTerrain(group, place, groundKind = 'grass') {
  const GRID = 112;
  const SIZE = 280;
  const geo = new THREE.PlaneGeometry(SIZE, SIZE, GRID, GRID);
  geo.rotateX(-Math.PI / 2);

  const pos = geo.attributes.position;
  const count = pos.count;
  const colors = new Float32Array(count * 3);

  const baseCol = new THREE.Color(place.groundColor || '#8cd98e');
  const shoreCol = new THREE.Color(
    place.id === 'space_outpost' ? '#636a7d'
    : place.id === 'cairo_oasis' ? '#c99b5b'
    : place.id === 'cyberpunk_city' ? '#1c2238'
    : place.id === 'gothic_manor' ? '#362e45'
    : '#e5cf9c'
  );
  const cliffCol = new THREE.Color(
    place.id === 'cairo_oasis' ? '#b37a4c'
    : place.id === 'vaporwave_pier' ? '#4d2380'
    : place.id === 'cyberpunk_city' ? '#242c4a'
    : place.id === 'space_outpost' ? '#585e70'
    : '#767a84'
  );
  const lushHillCol = baseCol.clone().lerp(
    new THREE.Color(
      place.id === 'sakura_pond' || place.id === 'cherry_park' ? '#7ac97e'
      : place.id === 'academia_quad' ? '#a67b4b'
      : place.id === 'sunflower_farm' ? '#82bf56'
      : place.id === 'nordic_pine' ? '#cfdceb'
      : '#5bb366'
    ),
    0.36
  );
  const peakSnowCol = new THREE.Color(
    place.id === 'cairo_oasis' ? '#f2ce8d'
    : place.id === 'space_outpost' ? '#b8c4db'
    : place.id === 'cyberpunk_city' ? '#31447a'
    : place.id === 'vaporwave_pier' ? '#ff85d0'
    : '#f4f8ff'
  );

  // First pass: assign sculpted height
  for (let i = 0; i < count; i++) {
    const vx = pos.getX(i);
    const vz = pos.getZ(i);
    const h = getBiomeTerrainHeight(place, vx, vz);
    pos.setY(i, h);
  }
  pos.needsUpdate = true;
  geo.computeVertexNormals();

  // Second pass: slope + elevation + subtle noise shading
  const norm = geo.attributes.normal;
  const tmpCol = new THREE.Color();
  const hasWater = Boolean(place.waterColor);
  const snowStart = ['nordic_pine', 'winter_rink', 'hot_springs'].includes(place.id) ? 8.5 : 14.5;

  for (let i = 0; i < count; i++) {
    const vx = pos.getX(i);
    const vy = pos.getY(i);
    const vz = pos.getZ(i);
    const ny = norm.getY(i); // 1 = flat, < 0.78 = cliff slope
    const micro = hash2D(Math.round(vx * 0.5), Math.round(vz * 0.5)) * 0.08 - 0.04;

    tmpCol.copy(baseCol);

    // Subtle elevation meadow tint
    if (vy > 0.6) {
      tmpCol.lerp(lushHillCol, smoothstep(0.6, 5.5, vy) * 0.65);
    }

    // Shoreline blend near water
    if (hasWater && vy < 0.35 && vy > -3.5) {
      const wBlend = 1 - smoothstep(-0.3, 0.38, vy);
      tmpCol.lerp(shoreCol, wBlend * 0.72);
    }

    // Steep rock/cliff faces
    const slope = 1 - ny;
    if (slope > 0.08) {
      tmpCol.lerp(cliffCol, smoothstep(0.08, 0.28, slope) * 0.85);
    }

    // Mountain summit snow / crest highlight
    if (vy > snowStart) {
      tmpCol.lerp(peakSnowCol, smoothstep(snowStart, snowStart + 9.0, vy) * 0.88);
    }

    colors[i * 3] = THREE.MathUtils.clamp(tmpCol.r + micro, 0, 1);
    colors[i * 3 + 1] = THREE.MathUtils.clamp(tmpCol.g + micro, 0, 1);
    colors[i * 3 + 2] = THREE.MathUtils.clamp(tmpCol.b + micro, 0, 1);
  }

  geo.setAttribute('color', new THREE.BufferAttribute(colors, 3));

  const terrainMat = pbrMat(groundKind, '#ffffff', {
    vertexColors: true,
    roughness: ['winter_rink', 'nordic_pine'].includes(place.id) ? 0.72 : 0.88,
    metalness: 0.03,
    bumpScale: 0.036,
    repX: 42,
    repY: 42,
  });

  const terrainMesh = new THREE.Mesh(geo, terrainMat);
  terrainMesh.receiveShadow = true;
  group.add(terrainMesh);
  return terrainMesh;
}

/**
 * Builds rich 3D panoramic distant horizons for every place:
 * distant skylines, mountain ranges, pyramids/mesas, islands, pagodas, moons,
 * and floating ambient atmosphere particles (petals, snow, stars, embers).
 */
export function buildPlaceBackdrop(group, place, animatedObjects) {
  const id = place.id;
  if (id === 'obby_sky') {
    // Sky clouds & distant floating islands under the obby!
    const islandMat = pbrMat('grass', '#ffc2df', { roughness: 0.85 });
    const rockMat = pbrMat('stone', '#cbb0ff', { roughness: 0.88 });
    for (let i = 0; i < 12; i++) {
      const a = (i / 12) * Math.PI * 2;
      const dist = 46 + (i % 3) * 18;
      const y = -8 - (i % 4) * 5;
      const isl = new THREE.Mesh(new THREE.CylinderGeometry(7 + (i % 3) * 3, 2.5, 4.5, 7), rockMat);
      isl.position.set(Math.cos(a) * dist, y, Math.sin(a) * dist);
      const top = new THREE.Mesh(new THREE.CylinderGeometry(7.3 + (i % 3) * 3, 7 + (i % 3) * 3, 0.8, 7), islandMat);
      top.position.set(Math.cos(a) * dist, y + 2.4, Math.sin(a) * dist);
      group.add(isl, top);
    }
    return;
  }

  const isUrban = ['city_market', 'cyberpunk_city', 'apartments', 'paris_cafe', 'neighborhood', 'skate_park', 'lobby'].includes(id);
  const isCoastal = ['tropical_beach', 'vaporwave_pier'].includes(id);
  const isDesert = id === 'cairo_oasis';
  const isSpace = id === 'space_outpost';
  const isNight = ['cyberpunk_city', 'gothic_manor', 'space_outpost', 'starlight_camp', 'vaporwave_pier'].includes(id);

  // 1) Distant City Skyline Silhouette Ring (Urban / Suburb / Lobby Horizon)
  if (isUrban) {
    const skyCount = id === 'neighborhood' ? 42 : 56;
    const bMat = new THREE.MeshStandardMaterial({
      color: id === 'cyberpunk_city' ? '#121830' : '#7382a3',
      roughness: 0.55,
      metalness: 0.25,
    });
    const winColor = id === 'cyberpunk_city' ? '#00e5ff' : id === 'neighborhood' ? '#fff3c4' : '#ffe4f0';
    const wMat = new THREE.MeshBasicMaterial({ color: winColor });

    const bGeo = new THREE.BoxGeometry(1, 1, 1);
    const inst = new THREE.InstancedMesh(bGeo, bMat, skyCount);
    const beaconGeo = new THREE.BoxGeometry(0.92, 0.08, 0.92);
    const beaconInst = new THREE.InstancedMesh(beaconGeo, wMat, skyCount);
    const dummy = new THREE.Object3D();

    for (let i = 0; i < skyCount; i++) {
      const a = (i / skyCount) * Math.PI * 2 + (hash2D(i, 11) - 0.5) * 0.09;
      const dist = (id === 'neighborhood' ? 92 : 76) + hash2D(i, 23) * 44;
      const w = 7 + hash2D(i, 31) * 9;
      const d = 7 + hash2D(i, 37) * 9;
      const h = (id === 'city_market' || id === 'cyberpunk_city' ? 28 : 16) + hash2D(i, 41) * 44;
      const bx = Math.cos(a) * dist;
      const bz = Math.sin(a) * dist;
      const by = getBiomeTerrainHeight(place, bx, bz);

      dummy.position.set(bx, by + h * 0.5 - 2, bz);
      dummy.rotation.set(0, -a, 0);
      dummy.scale.set(w, h, d);
      dummy.updateMatrix();
      inst.setMatrixAt(i, dummy.matrix);

      dummy.position.set(bx, by + h - 3.6, bz);
      dummy.scale.set(w * 1.02, 1.3, d * 1.02);
      dummy.updateMatrix();
      beaconInst.setMatrixAt(i, dummy.matrix);
    }
    inst.instanceMatrix.needsUpdate = true;
    beaconInst.instanceMatrix.needsUpdate = true;
    group.add(inst, beaconInst);
  }

  // 2) Coastal Archipelago Islands & Distant Sailboats / Synthwave Pillars
  if (isCoastal) {
    const islMat = pbrMat('sand', id === 'vaporwave_pier' ? '#512888' : '#70b878', { roughness: 0.78 });
    const peakMat = pbrMat('stone', id === 'vaporwave_pier' ? '#ff71ce' : '#7b8779', { roughness: 0.85 });
    for (let i = 0; i < 8; i++) {
      const a = -Math.PI * 0.88 + (i / 7) * Math.PI * 0.76; // arc across north ocean horizon
      const dist = 68 + (i % 3) * 28;
      const ix = Math.cos(a) * dist;
      const iz = Math.sin(a) * dist;
      const mtn = new THREE.Mesh(new THREE.ConeGeometry(12 + (i % 3) * 6, 16 + (i % 2) * 10, 7), i % 2 === 0 ? islMat : peakMat);
      mtn.position.set(ix, 5, iz);
      group.add(mtn);
    }
    if (id === 'vaporwave_pier') {
      // Iconic retro neon horizon grid over sea
      const grid = new THREE.GridHelper(220, 44, '#ff71ce', '#01cdfe');
      grid.position.set(0, 0.22, -60);
      group.add(grid);
    }
  }

  // 3) Distant Horizon Mountains / Desert Pyramids / Gothic Moon / Space Nebula Moons
  if (!isUrban && !isCoastal) {
    const peakColor = isDesert ? '#d49e5e'
      : isSpace ? '#49526b'
      : id === 'gothic_manor' ? '#2c223b'
      : id === 'sakura_pond' || id === 'cherry_park' ? '#9cb4db'
      : '#7d93ad';
    const peakMat = new THREE.MeshStandardMaterial({ color: peakColor, roughness: 0.9, flatShading: true });
    const count = 24;
    const peakGeo = new THREE.ConeGeometry(1, 1, isDesert ? 4 : 6);
    const peaks = new THREE.InstancedMesh(peakGeo, peakMat, count);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < count; i++) {
      const a = (i / count) * Math.PI * 2;
      const dist = 115 + hash2D(i, 71) * 48;
      const rad = 18 + hash2D(i, 73) * 20;
      const h = (isDesert ? 28 : 34) + hash2D(i, 79) * 34;
      dummy.position.set(Math.cos(a) * dist, h * 0.42 - 2, Math.sin(a) * dist);
      dummy.rotation.set(0, hash2D(i, 83) * Math.PI, 0);
      dummy.scale.set(rad, h, rad);
      dummy.updateMatrix();
      peaks.setMatrixAt(i, dummy.matrix);
    }
    peaks.instanceMatrix.needsUpdate = true;
    group.add(peaks);
  }

  // Night Sky Starfield & Celestial Moon / Planet Backdrop
  if (isNight || id === 'gothic_manor' || id === 'nordic_pine') {
    const starCount = 280;
    const starPos = new Float32Array(starCount * 3);
    for (let i = 0; i < starCount; i++) {
      const theta = hash2D(i, 101) * Math.PI * 2;
      const phi = hash2D(i, 103) * Math.PI * 0.44 + 0.06;
      const rad = 260;
      starPos[i * 3] = Math.cos(theta) * Math.cos(phi) * rad;
      starPos[i * 3 + 1] = Math.sin(phi) * rad;
      starPos[i * 3 + 2] = Math.sin(theta) * Math.cos(phi) * rad;
    }
    const sGeo = new THREE.BufferGeometry();
    sGeo.setAttribute('position', new THREE.BufferAttribute(starPos, 3));
    const stars = new THREE.Points(sGeo, new THREE.PointsMaterial({ color: '#ffffff', size: 1.9, fog: false }));
    group.add(stars);

    if (id === 'gothic_manor' || id === 'starlight_camp') {
      const moon = new THREE.Mesh(
        new THREE.SphereGeometry(14, 24, 24),
        new THREE.MeshBasicMaterial({ color: id === 'gothic_manor' ? '#f5dcff' : '#e8f0ff', fog: false })
      );
      moon.position.set(40, 88, -170);
      group.add(moon);
    }
    if (isSpace) {
      const gasGiant = new THREE.Mesh(
        new THREE.SphereGeometry(22, 24, 24),
        new THREE.MeshBasicMaterial({ color: '#ff96d5', fog: false })
      );
      gasGiant.position.set(130, 82, -165);
      group.add(gasGiant);
    }
  }

  // 4) Ambient Atmospheric Particles (Petals / Snowflakes / Fireflies / Neon Sparkles)
  const pCount = 140;
  const pPos = new Float32Array(pCount * 3);
  const pVel = [];
  for (let i = 0; i < pCount; i++) {
    pPos[i * 3] = (hash2D(i, 211) - 0.5) * 90;
    pPos[i * 3 + 1] = 1.5 + hash2D(i, 223) * 16;
    pPos[i * 3 + 2] = (hash2D(i, 227) - 0.5) * 90;
    pVel.push({
      speedY: 0.35 + hash2D(i, 229) * 0.55,
      sway: 0.6 + hash2D(i, 233) * 1.4,
      phase: hash2D(i, 239) * Math.PI * 2,
    });
  }
  const pGeo = new THREE.BufferGeometry();
  pGeo.setAttribute('position', new THREE.BufferAttribute(pPos, 3));

  const isWinter = ['nordic_pine', 'winter_rink'].includes(id);
  const isPetals = ['sakura_pond', 'cherry_park', 'lobby', 'kyoto_garden'].includes(id);
  const pColor = isWinter ? '#ffffff'
    : isPetals ? '#ffb8db'
    : id === 'cyberpunk_city' ? '#00e5ff'
    : id === 'vaporwave_pier' ? '#ff71ce'
    : id === 'cairo_oasis' ? '#ffe099'
    : '#fff0a8';
  const pMat = new THREE.PointsMaterial({
    color: pColor,
    size: isWinter ? 0.36 : isPetals ? 0.42 : 0.28,
    transparent: true,
    opacity: 0.85,
  });
  const pts = new THREE.Points(pGeo, pMat);
  group.add(pts);

  animatedObjects.push((el) => {
    const arr = pGeo.attributes.position.array;
    for (let i = 0; i < pCount; i++) {
      const v = pVel[i];
      if (isPetals || isWinter || id === 'cyberpunk_city') {
        arr[i * 3 + 1] -= 0.016 * v.speedY;
        arr[i * 3] += Math.sin(el * 1.1 + v.phase) * 0.014 * v.sway;
        if (arr[i * 3 + 1] < 0.4) arr[i * 3 + 1] = 17.5;
      } else {
        // Gentle floating fireflies / sunlit pollen
        arr[i * 3 + 1] += Math.sin(el * 1.4 + v.phase) * 0.008;
        arr[i * 3] += Math.cos(el * 0.9 + v.phase) * 0.01;
      }
    }
    pGeo.attributes.position.needsUpdate = true;
  });
}
