import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';

export const PREMADE_OBJ_AVATARS = [
  {
    id: 'noob_classic',
    name: 'Classic Noob',
    emoji: '🟨',
    desc: 'Classic Roblox Noob (Mapped Noob Texture)',
    objUrl: 'assets/avatars/Noon.obj',
    flipFacing: false,
    baseRotateY: Math.PI / 2,
  },
];

const TEXTURE_CACHE = new Map();
const OBJ_TEXT_CACHE = new Map();
const texLoader = new THREE.TextureLoader();
const objLoader = new OBJLoader();

function getCachedTexture(url) {
  if (!url) return null;
  if (TEXTURE_CACHE.has(url)) return TEXTURE_CACHE.get(url);
  const tex = texLoader.load(url);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.ClampToEdgeWrapping;
  tex.wrapT = THREE.ClampToEdgeWrapping;
  TEXTURE_CACHE.set(url, tex);
  return tex;
}

async function fetchObjTextCached(url) {
  if (OBJ_TEXT_CACHE.has(url)) return OBJ_TEXT_CACHE.get(url);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`Failed to load OBJ (${res.status}): ${url}`);
  const txt = await res.text();
  OBJ_TEXT_CACHE.set(url, txt);
  return txt;
}

function makeMaterialForMesh(presetId, _meshName, _matName, customTexUrl) {
  if (presetId === 'noob_classic') {
    const tex = getCachedTexture('assets/avatars/Noob_diff.png');
    return new THREE.MeshStandardMaterial({
      map: tex,
      roughness: 0.48,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
  }

  // Custom uploaded .OBJ
  if (customTexUrl) {
    const tex = getCachedTexture(customTexUrl);
    return new THREE.MeshStandardMaterial({
      map: tex,
      alphaTest: 0.15,
      roughness: 0.48,
      metalness: 0.04,
      side: THREE.DoubleSide,
    });
  }
  return new THREE.MeshStandardMaterial({
    color: '#efe9e4',
    roughness: 0.52,
    metalness: 0.04,
    side: THREE.DoubleSide,
  });
}

function splitSingleGeometryIntoLimbs(geometry, material, targetH) {
  const nonIndexed = geometry.index ? geometry.toNonIndexed() : geometry;
  const posAttr = nonIndexed.attributes.position;
  const normAttr = nonIndexed.attributes.normal;
  const uvAttr = nonIndexed.attributes.uv;

  const buckets = {
    head: { pos: [], norm: [], uv: [] },
    torso: { pos: [], norm: [], uv: [] },
    leftArm: { pos: [], norm: [], uv: [] },
    rightArm: { pos: [], norm: [], uv: [] },
    leftLeg: { pos: [], norm: [], uv: [] },
    rightLeg: { pos: [], norm: [], uv: [] },
  };

  for (let i = 0; i < posAttr.count; i += 3) {
    const cx = (posAttr.getX(i) + posAttr.getX(i + 1) + posAttr.getX(i + 2)) / 3;
    const cy = (posAttr.getY(i) + posAttr.getY(i + 1) + posAttr.getY(i + 2)) / 3;
    const ny = cy / targetH;

    let part = 'torso';
    if (ny >= 0.72) part = 'head';
    else if (ny >= 0.36 && ny < 0.74 && cx < -0.18 * targetH) part = 'leftArm';
    else if (ny >= 0.36 && ny < 0.74 && cx > 0.18 * targetH) part = 'rightArm';
    else if (ny < 0.44 && cx <= 0) part = 'leftLeg';
    else if (ny < 0.44 && cx > 0) part = 'rightLeg';

    const b = buckets[part];
    for (let k = 0; k < 3; k++) {
      const idx = i + k;
      b.pos.push(posAttr.getX(idx), posAttr.getY(idx), posAttr.getZ(idx));
      if (normAttr) b.norm.push(normAttr.getX(idx), normAttr.getY(idx), normAttr.getZ(idx));
      if (uvAttr) b.uv.push(uvAttr.getX(idx), uvAttr.getY(idx));
    }
  }

  const out = {};
  for (const [part, data] of Object.entries(buckets)) {
    out[part] = [];
    if (data.pos.length === 0) continue;
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(data.pos, 3));
    if (data.norm.length) g.setAttribute('normal', new THREE.Float32BufferAttribute(data.norm, 3));
    else g.computeVertexNormals();
    if (data.uv.length) g.setAttribute('uv', new THREE.Float32BufferAttribute(data.uv, 2));
    g.computeBoundingBox();
    out[part].push({ geometry: g, material, box: g.boundingBox.clone() });
  }
  return out;
}

function classifyMeshPart(presetId, meshName, box, targetH) {
  const center = new THREE.Vector3();
  box.getCenter(center);
  const cx = center.x;
  const ny = center.y / targetH;
  const topY = box.max.y / targetH;
  const name = meshName || '';

  if (presetId === 'noob_classic') {
    if (name === 'Noob6') return 'head';
    if (name === 'Noob1') return 'torso';
    if (name === 'Noob3' || name === 'Noob5') return cx < 0 ? 'leftArm' : 'rightArm';
    if (name === 'Noob2' || name === 'Noob4') return cx < 0 ? 'leftLeg' : 'rightLeg';
  }

  // Generic spatial classification for custom multi-mesh uploaded .OBJ models
  if (ny >= 0.72) return 'head';
  if (Math.abs(cx) >= 0.16 * targetH && ny >= 0.35 && ny < 0.76) {
    return cx < 0 ? 'leftArm' : 'rightArm';
  }
  if (topY <= 0.52 && Math.abs(cx) > 0.01) {
    return cx < 0 ? 'leftLeg' : 'rightLeg';
  }
  return 'torso';
}

function buildPivotedRigFromParsedObj(parsedGroup, { presetId, customTexUrl, baseRotateY, flipFacing, targetH }) {
  const totalBox = new THREE.Box3().setFromObject(parsedGroup);
  const rawSize = new THREE.Vector3();
  const rawCenter = new THREE.Vector3();
  totalBox.getSize(rawSize);
  totalBox.getCenter(rawCenter);

  const scale = targetH / Math.max(0.05, rawSize.y);
  const items = [];
  const totalYaw = (baseRotateY || 0) + (flipFacing ? Math.PI : 0);

  parsedGroup.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;
    const geo = child.geometry.clone();
    geo.translate(-rawCenter.x, -totalBox.min.y, -rawCenter.z);
    geo.scale(scale, scale, scale);
    if (totalYaw) geo.rotateY(totalYaw);
    if (!geo.attributes.normal) geo.computeVertexNormals();
    geo.computeBoundingBox();

    const meshName = child.name || child.parent?.name || '';
    const matName = Array.isArray(child.material) ? (child.material[0]?.name || '') : (child.material?.name || '');
    const material = makeMaterialForMesh(presetId, meshName, matName, customTexUrl);
    items.push({ meshName, matName, geometry: geo, material, box: geo.boundingBox.clone() });
  });

  if (items.length === 0) {
    throw new Error('OBJ file contained no renderable meshes.');
  }

  let partBuckets;
  if (items.length === 1) {
    partBuckets = splitSingleGeometryIntoLimbs(items[0].geometry, items[0].material, targetH);
  } else {
    partBuckets = { head: [], torso: [], leftArm: [], rightArm: [], leftLeg: [], rightLeg: [] };
    for (const it of items) {
      const part = classifyMeshPart(presetId, it.meshName, it.box, targetH);
      partBuckets[part].push(it);
    }
  }

  const unionBox = (list) => {
    if (!list || list.length === 0) return null;
    const b = new THREE.Box3();
    list.forEach((it) => b.union(it.box));
    return b;
  };

  const headBox = unionBox(partBuckets.head);
  const lArmBox = unionBox(partBuckets.leftArm);
  const rArmBox = unionBox(partBuckets.rightArm);
  const lLegBox = unionBox(partBuckets.leftLeg);
  const rLegBox = unionBox(partBuckets.rightLeg);

  const pivots = {
    torso: new THREE.Vector3(0, 0, 0),
    head: headBox
      ? new THREE.Vector3(0, Math.min(headBox.min.y + 0.04, 0.72 * targetH), 0)
      : new THREE.Vector3(0, 0.72 * targetH, 0),
    leftArm: lArmBox
      ? new THREE.Vector3(lArmBox.max.x - 0.06, lArmBox.max.y - 0.08, (lArmBox.min.z + lArmBox.max.z) / 2)
      : new THREE.Vector3(-0.24 * targetH, 0.67 * targetH, 0),
    rightArm: rArmBox
      ? new THREE.Vector3(rArmBox.min.x + 0.06, rArmBox.max.y - 0.08, (rArmBox.min.z + rArmBox.max.z) / 2)
      : new THREE.Vector3(0.24 * targetH, 0.67 * targetH, 0),
    leftLeg: lLegBox
      ? new THREE.Vector3((lLegBox.min.x + lLegBox.max.x) / 2, lLegBox.max.y - 0.04, (lLegBox.min.z + lLegBox.max.z) / 2)
      : new THREE.Vector3(-0.11 * targetH, 0.42 * targetH, 0),
    rightLeg: rLegBox
      ? new THREE.Vector3((rLegBox.min.x + rLegBox.max.x) / 2, rLegBox.max.y - 0.04, (rLegBox.min.z + rLegBox.max.z) / 2)
      : new THREE.Vector3(0.11 * targetH, 0.42 * targetH, 0),
  };

  const bodyRoot = new THREE.Group();
  const torsoGroup = new THREE.Group();
  bodyRoot.add(torsoGroup);

  const rig = {
    bodyRoot,
    torsoGroup,
    head: new THREE.Group(),
    leftArm: new THREE.Group(),
    rightArm: new THREE.Group(),
    leftLeg: new THREE.Group(),
    rightLeg: new THREE.Group(),
    heldGroup: new THREE.Group(),
    isObjRig: true,
    height: targetH,
  };

  const mountPart = (partKey, targetGroup) => {
    const pv = pivots[partKey];
    if (partKey !== 'torso') {
      targetGroup.position.copy(pv);
      torsoGroup.add(targetGroup);
    }
    for (const it of partBuckets[partKey]) {
      const m = new THREE.Mesh(it.geometry, it.material);
      m.position.set(-pv.x, -pv.y, -pv.z);
      m.castShadow = true;
      m.receiveShadow = true;
      targetGroup.add(m);
    }
  };

  mountPart('torso', torsoGroup);
  mountPart('head', rig.head);
  mountPart('leftArm', rig.leftArm);
  mountPart('rightArm', rig.rightArm);
  mountPart('leftLeg', rig.leftLeg);
  mountPart('rightLeg', rig.rightLeg);

  const handOffsetY = rArmBox ? rArmBox.min.y - pivots.rightArm.y + 0.08 : -0.45 * targetH;
  rig.heldGroup.position.set(0, handOffsetY, 0.08);
  rig.rightArm.add(rig.heldGroup);

  return rig;
}

export async function loadObjAvatarRig({
  presetId,
  customObjText = null,
  customObjTexUrl = null,
  flipFacingOverride = null,
  heightScale = 1.0,
}) {
  const premade = PREMADE_OBJ_AVATARS.find((p) => p.id === presetId);
  const rawText = premade ? await fetchObjTextCached(premade.objUrl) : customObjText;
  if (!rawText) throw new Error('No .OBJ model source provided.');

  const parsed = objLoader.parse(rawText);
  const flipFacing =
    typeof flipFacingOverride === 'boolean'
      ? flipFacingOverride
      : premade
      ? premade.flipFacing
      : false;
  const baseRotateY = premade ? (premade.baseRotateY || 0) : 0;
  const targetH = 1.85 * THREE.MathUtils.clamp(heightScale || 1.0, 0.72, 1.35);

  return buildPivotedRigFromParsedObj(parsed, {
    presetId: premade ? premade.id : 'custom_obj',
    customTexUrl: customTexUrl,
    baseRotateY,
    flipFacing,
    targetH,
  });
}
