import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { loadObjAvatarRig, PREMADE_OBJ_AVATARS } from './objAvatar.js';
import { ensureRoomSpatialGrids } from './spatialHash.js';

export const MAX_AVATAR_OBJ_BYTES = 10 * 1024 * 1024;
export { PREMADE_OBJ_AVATARS };

export const CUSTOMIZATION_OPTIONS = {
  skinTones: [
    { id: 'porcelain', label: 'Porcelain', color: '#ffe0d4' },
    { id: 'peach', label: 'Peach', color: '#ffcfb8' },
    { id: 'classicYellow', label: 'Roblox Classic', color: '#f5cd30' },
    { id: 'honey', label: 'Warm Honey', color: '#e8b88e' },
    { id: 'caramel', label: 'Caramel', color: '#c4835b' },
    { id: 'cocoa', label: 'Cocoa', color: '#845038' },
  ],
  hairStyles: [
    { id: 'twintails', label: 'Twin Tails' },
    { id: 'bob', label: 'Fluffy Bob' },
    { id: 'long', label: 'Long Waves' },
    { id: 'buns', label: 'Space Buns' },
    { id: 'spiky', label: 'Fluffy Spiky' },
  ],
  hairColors: [
    { id: 'strawberry', label: 'Strawberry', color: '#ff8ec4' },
    { id: 'bubblegum', label: 'Bubblegum', color: '#ff52a3' },
    { id: 'lavender', label: 'Lavender', color: '#c5a3ff' },
    { id: 'blonde', label: 'Blonde', color: '#ffe099' },
    { id: 'espresso', label: 'Dark Brown', color: '#4d323a' },
    { id: 'mint', label: 'Mint', color: '#9cf0d5' },
    { id: 'jetblack', label: 'Jet Black', color: '#222026' },
    { id: 'silver', label: 'Silver White', color: '#edf0f7' },
    { id: 'copper', label: 'Copper', color: '#c96b45' },
  ],
  topStyles: [
    { id: 'tee', label: 'Graphic Tee' },
    { id: 'hoodie', label: 'Cozy Hoodie' },
    { id: 'cardigan', label: 'Cardigan' },
    { id: 'sailor', label: 'Sailor Top' },
    { id: 'overalls', label: 'Overalls' },
  ],
  topColors: [
    { id: 'pink', label: 'Bubblegum', color: '#ff7fbe' },
    { id: 'babypink', label: 'Baby Pink', color: '#ffc2df' },
    { id: 'lavender', label: 'Lavender', color: '#cbb0ff' },
    { id: 'white', label: 'White', color: '#fff7fb' },
    { id: 'berry', label: 'Hot Pink', color: '#ff3e96' },
    { id: 'sky', label: 'Pastel Blue', color: '#a8d8ff' },
    { id: 'charcoal', label: 'Matte Black', color: '#2b2c33' },
    { id: 'sand', label: 'Cairo Sand', color: '#e6c598' },
    { id: 'sage', label: 'Zen Sage', color: '#8ab892' },
    { id: 'navy', label: 'Deep Navy', color: '#2c3d63' },
  ],
  sleeveStyles: [
    { id: 'long', label: 'Long Sleeves' },
    { id: 'short', label: 'Short Sleeves' },
    { id: 'striped', label: 'Striped Sleeves' },
  ],
  bottomStyles: [
    { id: 'skirt', label: 'Pleated Skirt' },
    { id: 'shorts', label: 'Cute Shorts' },
    { id: 'pants', label: 'Cozy Pants' },
  ],
  bottomColors: [
    { id: 'white', label: 'White', color: '#fff8fc' },
    { id: 'pink', label: 'Bubblegum', color: '#ff8ec7' },
    { id: 'lavender', label: 'Lavender', color: '#cbb0ff' },
    { id: 'denim', label: 'Pastel Denim', color: '#9bbcff' },
    { id: 'charcoal', label: 'Soft Dark', color: '#4b3648' },
  ],
  decals: [
    { id: 'heart', label: 'Heart' },
    { id: 'strawberry', label: 'Strawberry' },
    { id: 'star', label: 'Sparkle Star' },
    { id: 'kitty', label: 'Kitty Face' },
    { id: 'none', label: 'Plain' },
  ],
  expressions: [
    { id: 'smile', label: 'Classic :)' },
    { id: 'grin', label: 'Happy :D' },
    { id: 'silly', label: 'Silly :P' },
    { id: 'checkit', label: 'Check It' },
    { id: 'kawaii', label: 'Kawaii ^o^' },
    { id: 'wink', label: 'Wink ;)' },
    { id: 'chill', label: 'Cool B)' },
  ],
  accessories: [
    { id: 'baseballCap', label: 'Roblox Cap' },
    { id: 'crown', label: 'Gold Crown' },
    { id: 'catEars', label: 'Cat Ears' },
    { id: 'pinkBow', label: 'Ribbon Bow' },
    { id: 'glasses', label: 'Shades' },
    { id: 'wings', label: 'Wings' },
    { id: 'halo', label: 'Star Halo' },
    { id: 'headphones', label: 'Headphones' },
  ],
  headShapes: [
    { id: 'roblox', label: 'Roblox Cylinder' },
    { id: 'round', label: 'Chibi Round' },
    { id: 'blocky', label: 'Classic Block' },
  ],
  torsoShapes: [
    { id: 'slim', label: 'Slim Petite' },
    { id: 'classic', label: 'Classic Blocky' },
    { id: 'tapered', label: 'Hourglass' },
    { id: 'chubby', label: 'Plush Soft' },
  ],
  armShapes: [
    { id: 'slim', label: 'Slim Blocky' },
    { id: 'classic', label: 'Classic Blocky' },
    { id: 'rounded', label: 'Rounded Smooth' },
    { id: 'puffy', label: 'Puffy Sleeves' },
  ],
  legShapes: [
    { id: 'slim', label: 'Slim Blocky' },
    { id: 'classic', label: 'Classic Blocky' },
    { id: 'rounded', label: 'Rounded Smooth' },
    { id: 'flare', label: 'Leg Warmer Flare' },
  ],
};

// Classic Roblox cylinder-bevel head geometry (cached)
let cachedRobloxHeadGeo = null;
function getRobloxHeadGeometry() {
  if (cachedRobloxHeadGeo) return cachedRobloxHeadGeo;
  const pts = [];
  const r = 0.275;
  const halfH = 0.255;
  const bevel = 0.085;

  // Bottom center to bottom bevel
  pts.push(new THREE.Vector2(0, -halfH));
  pts.push(new THREE.Vector2(r - bevel, -halfH));
  const segs = 8;
  for (let i = 0; i <= segs; i++) {
    const a = -Math.PI / 2 + (i / segs) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        r - bevel + Math.cos(a) * bevel,
        -halfH + bevel + Math.sin(a) * bevel
      )
    );
  }
  // Vertical cylinder wall
  pts.push(new THREE.Vector2(r, halfH - bevel));
  // Top bevel to top center
  for (let i = 0; i <= segs; i++) {
    const a = (i / segs) * (Math.PI / 2);
    pts.push(
      new THREE.Vector2(
        r - bevel + Math.cos(a) * bevel,
        halfH - bevel + Math.sin(a) * bevel
      )
    );
  }
  pts.push(new THREE.Vector2(0, halfH));

  const geo = new THREE.LatheGeometry(pts, 28);
  // Rotate so UV seam is in the back (-Z) and U=0.5 faces +Z front!
  geo.rotateY(-Math.PI / 2);
  geo.computeVertexNormals();
  cachedRobloxHeadGeo = geo;
  return geo;
}

function shadeHex(hex, amount) {
  const c = new THREE.Color(hex);
  c.offsetHSL(0, 0, amount);
  return `#${c.getHexString()}`;
}

function createRobloxFaceDecalTexture(expression) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, size, size);

  const cx = 128;
  const cy = 124;
  const ink = '#1a151c';

  function drawRobloxOvalEye(ex, ey) {
    ctx.fillStyle = ink;
    ctx.beginPath();
    ctx.ellipse(ex, ey, 11, 18, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(ex - 3, ey - 6, 4.2, 0, Math.PI * 2);
    ctx.fill();
  }

  function drawHappyArc(ex, ey) {
    ctx.strokeStyle = ink;
    ctx.lineWidth = 7;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(ex, ey + 6, 15, Math.PI * 1.15, Math.PI * 1.85);
    ctx.stroke();
  }

  if (expression === 'kawaii') {
    ctx.fillStyle = 'rgba(255, 114, 174, 0.55)';
    ctx.beginPath();
    ctx.ellipse(cx - 58, cy + 28, 18, 10, 0, 0, Math.PI * 2);
    ctx.ellipse(cx + 58, cy + 28, 18, 10, 0, 0, Math.PI * 2);
    ctx.fill();
    drawHappyArc(cx - 34, cy - 12);
    drawHappyArc(cx + 34, cy - 12);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx - 10, cy + 24, 10, 0.1, Math.PI - 0.1);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 10, cy + 24, 10, 0.1, Math.PI - 0.1);
    ctx.stroke();
  } else if (expression === 'grin') {
    drawRobloxOvalEye(cx - 34, cy - 16);
    drawRobloxOvalEye(cx + 34, cy - 16);
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.beginPath();
    ctx.arc(cx, cy + 20, 28, 0.05, Math.PI - 0.05);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'silly') {
    drawRobloxOvalEye(cx - 34, cy - 16);
    drawRobloxOvalEye(cx + 34, cy - 16);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 16, 26, 0.2, Math.PI - 0.2);
    ctx.stroke();
    ctx.fillStyle = '#ff6b9d';
    ctx.beginPath();
    ctx.arc(cx + 14, cy + 40, 12, 0, Math.PI);
    ctx.fill();
    ctx.stroke();
  } else if (expression === 'checkit') {
    // Classic Roblox "Check It" raised eyebrow + confident smirk
    drawRobloxOvalEye(cx - 34, cy - 12);
    drawRobloxOvalEye(cx + 34, cy - 16);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.moveTo(cx - 50, cy - 36);
    ctx.lineTo(cx - 18, cy - 34);
    ctx.moveTo(cx + 18, cy - 42);
    ctx.lineTo(cx + 50, cy - 48);
    ctx.stroke();
    ctx.beginPath();
    ctx.arc(cx + 6, cy + 20, 24, 0.25, Math.PI * 0.8);
    ctx.stroke();
  } else if (expression === 'wink') {
    drawRobloxOvalEye(cx - 34, cy - 16);
    drawHappyArc(cx + 34, cy - 12);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 16, 24, 0.25, Math.PI - 0.25);
    ctx.stroke();
  } else if (expression === 'chill') {
    ctx.fillStyle = '#1d1824';
    ctx.fillRect(cx - 60, cy - 30, 52, 26);
    ctx.fillRect(cx + 8, cy - 30, 52, 26);
    ctx.fillRect(cx - 10, cy - 22, 20, 7);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.45)';
    ctx.fillRect(cx - 52, cy - 26, 16, 7);
    ctx.fillRect(cx + 16, cy - 26, 16, 7);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx + 4, cy + 18, 22, 0.2, Math.PI * 0.78);
    ctx.stroke();
  } else {
    // Classic iconic Roblox :) smile
    drawRobloxOvalEye(cx - 34, cy - 16);
    drawRobloxOvalEye(cx + 34, cy - 16);
    ctx.strokeStyle = ink;
    ctx.lineWidth = 6.5;
    ctx.lineCap = 'round';
    ctx.beginPath();
    ctx.arc(cx, cy + 14, 26, 0.22, Math.PI - 0.22);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function drawDecal(ctx, decal, cx, cy, size) {
  ctx.save();
  ctx.translate(cx, cy);
  if (decal === 'heart') {
    ctx.fillStyle = '#ff3e96';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 5;
    ctx.beginPath();
    const s = size * 0.55;
    ctx.moveTo(0, s * 0.65);
    ctx.bezierCurveTo(-s * 1.3, -s * 0.1, -s * 0.75, -s * 1.1, 0, -s * 0.35);
    ctx.bezierCurveTo(s * 0.75, -s * 1.1, s * 1.3, -s * 0.1, 0, s * 0.65);
    ctx.fill();
    ctx.stroke();
  } else if (decal === 'strawberry') {
    ctx.fillStyle = '#ff427c';
    ctx.beginPath();
    ctx.arc(0, 4, size * 0.42, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#7ed99b';
    ctx.beginPath();
    ctx.moveTo(-16, -14);
    ctx.lineTo(0, -28);
    ctx.lineTo(16, -14);
    ctx.closePath();
    ctx.fill();
    ctx.fillStyle = '#fff5b8';
    [[-8, 0], [8, 2], [0, 14], [-6, 18], [8, 16]].forEach(([sx, sy]) => {
      ctx.beginPath();
      ctx.arc(sx, sy, 2.5, 0, Math.PI * 2);
      ctx.fill();
    });
  } else if (decal === 'star') {
    ctx.fillStyle = '#fff3b0';
    ctx.strokeStyle = '#ff70b8';
    ctx.lineWidth = 4;
    ctx.beginPath();
    for (let i = 0; i < 10; i++) {
      const r = i % 2 === 0 ? size * 0.52 : size * 0.22;
      const a = (i * Math.PI) / 5 - Math.PI / 2;
      const x = Math.cos(a) * r;
      const y = Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  } else if (decal === 'kitty') {
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#ff66b2';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.ellipse(0, 4, size * 0.44, size * 0.34, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    // Ears
    [[-1, -1], [1, 1]].forEach(([s]) => {
      ctx.beginPath();
      ctx.moveTo(s * 12, -16);
      ctx.lineTo(s * 26, -34);
      ctx.lineTo(s * 30, -8);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
    });
    // Eyes & nose
    ctx.fillStyle = '#381e2c';
    ctx.beginPath();
    ctx.arc(-11, 2, 3.5, 0, Math.PI * 2);
    ctx.arc(11, 2, 3.5, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffb838';
    ctx.beginPath();
    ctx.ellipse(0, 9, 4.5, 3, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();
}

function createTorsoTextures(state, customShirtImg, customMadeImages = {}) {
  function makeFace(isFront) {
    const size = 256;
    const canvas = document.createElement('canvas');
    canvas.width = size;
    canvas.height = size;
    const ctx = canvas.getContext('2d');

    const paintedImg = isFront ? customMadeImages.shirtFront : customMadeImages.shirtBack;
    if (paintedImg) {
      ctx.drawImage(paintedImg, 0, 0, size, size);
      const tex = new THREE.CanvasTexture(canvas);
      tex.colorSpace = THREE.SRGBColorSpace;
      tex.needsUpdate = true;
      return tex;
    }

    ctx.fillStyle = state.topColor;
    ctx.fillRect(0, 0, size, size);

    // Subtle smooth-plastic shading border
    ctx.strokeStyle = shadeHex(state.topColor, -0.07);
    ctx.lineWidth = 8;
    ctx.strokeRect(4, 4, size - 8, size - 8);

    // Neckline cutout
    if (isFront) {
      ctx.fillStyle = state.headColor || state.skinTone;
      ctx.beginPath();
      ctx.arc(128, 0, 38, 0, Math.PI);
      ctx.fill();

      // White collar trim
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 7;
      ctx.beginPath();
      ctx.arc(128, 0, 40, 0.1, Math.PI - 0.1);
      ctx.stroke();
    }

    if (state.topStyle === 'hoodie' && isFront) {
      // Drawstrings + kangaroo pocket
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 6;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(108, 42);
      ctx.lineTo(108, 96);
      ctx.moveTo(148, 42);
      ctx.lineTo(148, 96);
      ctx.stroke();

      ctx.fillStyle = shadeHex(state.topColor, -0.08);
      ctx.beginPath();
      ctx.moveTo(46, 256);
      ctx.lineTo(66, 182);
      ctx.lineTo(190, 182);
      ctx.lineTo(210, 256);
      ctx.closePath();
      ctx.fill();
    } else if (state.topStyle === 'cardigan' && isFront) {
      // White button placket & cute buttons
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(116, 36, 24, 220);
      ctx.fillStyle = '#d8b8ff';
      [68, 118, 168, 218].forEach((by) => {
        ctx.beginPath();
        ctx.arc(128, by, 8, 0, Math.PI * 2);
        ctx.fill();
      });
    } else if (state.topStyle === 'sailor' && isFront) {
      // Sailor collar + ribbon bow
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.moveTo(36, 0);
      ctx.lineTo(128, 92);
      ctx.lineTo(220, 0);
      ctx.closePath();
      ctx.fill();
      ctx.fillStyle = '#ff4da6';
      ctx.beginPath();
      ctx.moveTo(128, 72);
      ctx.lineTo(96, 54);
      ctx.lineTo(96, 90);
      ctx.closePath();
      ctx.moveTo(128, 72);
      ctx.lineTo(160, 54);
      ctx.lineTo(160, 90);
      ctx.closePath();
      ctx.fill();
    } else if (state.topStyle === 'overalls' && isFront) {
      // Overalls bib & straps over shirt
      ctx.fillStyle = state.bottomColor;
      ctx.fillRect(62, 0, 26, 96);
      ctx.fillRect(168, 0, 26, 96);
      ctx.fillRect(58, 92, 140, 164);
      ctx.fillStyle = '#ffe680';
      ctx.beginPath();
      ctx.arc(75, 106, 7, 0, Math.PI * 2);
      ctx.arc(181, 106, 7, 0, Math.PI * 2);
      ctx.fill();
    }

    // Front graphic or custom uploaded shirt decal
    if (isFront) {
      if (customShirtImg) {
        ctx.drawImage(customShirtImg, 54, 68, 148, 148);
      } else if (state.decal !== 'none') {
        const decalY = state.topStyle === 'overalls' ? 170 : 132;
        drawDecal(ctx, state.decal, 128, decalY, 82);
      }
    }

    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  const frontMat = new THREE.MeshStandardMaterial({ map: makeFace(true), roughness: 0.34 });
  const backMat = new THREE.MeshStandardMaterial({ map: makeFace(false), roughness: 0.34 });
  const sideMat = new THREE.MeshStandardMaterial({ color: state.topColor, roughness: 0.34 });

  // BoxGeometry order: +X, -X, +Y, -Y, +Z (front), -Z (back)
  return [sideMat, sideMat, sideMat, sideMat, frontMat, backMat];
}

function createSleeveTexture(state, armSkinColor, customSleeveImg) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (customSleeveImg) {
    ctx.drawImage(customSleeveImg, 0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // Skin base
  ctx.fillStyle = armSkinColor || state.skinTone;
  ctx.fillRect(0, 0, size, size);

  if (state.sleeveStyle === 'short') {
    ctx.fillStyle = state.topColor;
    ctx.fillRect(0, 0, size, 105);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 96, size, 10);
  } else if (state.sleeveStyle === 'striped') {
    for (let y = 0; y < 210; y += 35) {
      ctx.fillStyle = (y / 35) % 2 === 0 ? state.topColor : '#ffffff';
      ctx.fillRect(0, y, size, 35);
    }
  } else {
    ctx.fillStyle = state.topColor;
    ctx.fillRect(0, 0, size, 212);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 198, size, 16);
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createLegTexture(state, legSkinColor, customPantsImg) {
  const size = 256;
  const canvas = document.createElement('canvas');
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext('2d');

  if (customPantsImg) {
    ctx.drawImage(customPantsImg, 0, 0, size, size);
    const tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    tex.needsUpdate = true;
    return tex;
  }

  // Base skin
  ctx.fillStyle = legSkinColor || state.skinTone;
  ctx.fillRect(0, 0, size, size);

  if (state.bottomStyle === 'skirt') {
    // Pleated skirt top + thigh-high white socks + pastel Mary Jane shoes
    ctx.fillStyle = state.bottomColor;
    ctx.fillRect(0, 0, size, 88);
    ctx.fillStyle = shadeHex(state.bottomColor, -0.1);
    for (let x = 24; x < size; x += 44) {
      ctx.fillRect(x, 0, 8, 88);
    }
    // White knee/thigh socks
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 128, size, 94);
    ctx.fillStyle = state.topColor;
    ctx.fillRect(0, 134, size, 12);
  } else if (state.bottomStyle === 'shorts') {
    ctx.fillStyle = state.bottomColor;
    ctx.fillRect(0, 0, size, 112);
    ctx.fillStyle = shadeHex(state.bottomColor, -0.1);
    ctx.fillRect(0, 102, size, 10);
    // Cute ankle socks
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 184, size, 38);
  } else {
    // Full cozy pants
    ctx.fillStyle = state.bottomColor;
    ctx.fillRect(0, 0, size, 218);
    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 204, size, 14);
  }

  // Cute shoes at the bottom
  ctx.fillStyle = state.topColor;
  ctx.fillRect(0, 216, size, 40);
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 244, size, 12);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

function createNameplateTexture(name, chatText, isSpeaking = false) {
  const w = 512;
  const h = 192;
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext('2d');
  ctx.clearRect(0, 0, w, h);

  // Chat bubble above name if present
  if (chatText) {
    ctx.font = '700 24px Nunito, sans-serif';
    const textW = Math.min(440, ctx.measureText(chatText).width + 36);
    const bx = (w - textW) / 2;
    const by = 14;
    const bh = 54;
    ctx.fillStyle = 'rgba(255, 246, 251, 0.96)';
    ctx.strokeStyle = '#ff7fbe';
    ctx.lineWidth = 4;
    ctx.beginPath();
    ctx.roundRect(bx, by, textW, bh, 22);
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#5c2844';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(chatText, w / 2, by + bh / 2, textW - 24);
  }

  // Roblox-style floating nameplate pill
  const label = isSpeaking ? `🎙 ${name}` : name;
  ctx.font = '700 25px Fredoka, Nunito, sans-serif';
  const nameW = Math.min(360, Math.max(120, ctx.measureText(label).width + 36));
  const nx = (w - nameW) / 2;
  const ny = 112;
  const nh = 44;

  ctx.fillStyle = isSpeaking ? 'rgba(255, 62, 150, 0.85)' : 'rgba(72, 28, 54, 0.56)';
  ctx.beginPath();
  ctx.roundRect(nx, ny, nameW, nh, 20);
  ctx.fill();

  ctx.fillStyle = '#ffffff';
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.fillText(label, w / 2, ny + nh / 2 + 1, nameW - 20);

  const tex = new THREE.CanvasTexture(canvas);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.needsUpdate = true;
  return tex;
}

export class RobloxAvatar {
  constructor(scene, options = {}) {
    this.scene = scene;
    this.isRemote = Boolean(options.isRemote);
    this.displayName = options.name || 'Player';
    this.root = new THREE.Group();
    this.root.name = this.isRemote ? `Remote_${this.displayName}` : 'LocalPlayer';
    this.root.position.set(0, 0, 5.2);
    this.scene.add(this.root);

    this.state = {
      skinTone: '#ffe0d4',
      headColor: null,
      leftArmColor: null,
      rightArmColor: null,
      leftLegColor: null,
      rightLegColor: null,
      headShape: 'roblox',
      torsoShape: 'slim',
      armShape: 'slim',
      legShape: 'slim',
      heightScale: 1.0,
      widthScale: 1.0,
      headScale: 1.0,
      hairStyle: 'twintails',
      hairColor: '#ff8ec4',
      topStyle: 'tee',
      topColor: '#ff7fbe',
      sleeveStyle: 'short',
      bottomStyle: 'skirt',
      bottomColor: '#fff8fc',
      decal: 'heart',
      objModelId: 'avatar_cute',
      customObjText: null,
      customObjTexUrl: null,
      objFlipFacing: null,
      customShirtDataUrl: null,
      customShirtFrontUrl: null,
      customShirtBackUrl: null,
      customSleeveUrl: null,
      customPantsUrl: null,
      expression: 'kawaii',
      accessories: ['catEars', 'pinkBow'],
      isFlying: false,
    };

    this._buildSeq = 0;
    this.activeEmote = null;
    this.emoteTimer = 0;
    this.isFlying = false;
    this.flyingMove = false;

    this._customShirtImg = null;
    this._customMadeImages = {
      shirtFront: null,
      shirtBack: null,
      sleeves: null,
      pants: null,
    };
    this.chatFilterFn = options.chatFilterFn || null;
    this.rawChatText = '';

    // Physics / animation state
    this.velocityY = 0;
    this.isGrounded = true;
    this.facingAngle = Math.PI;
    this.walkTime = 0;
    this.idleTime = Math.random() * 5;
    this.poseTimer = 0;
    this.currentAnim = 'idle';

    // Seat state
    this.seatedOn = null;

    // Remote interpolation targets
    this.remoteTargetPos = new THREE.Vector3(0, 0, 5.2);
    this.remoteTargetRotY = Math.PI;
    this.remoteAnim = 'idle';

    // Chat bubble & voice speaking state
    this.chatText = '';
    this.chatExpiresAt = 0;
    this.isSpeaking = false;
    this.titleBadge = '';
    this.speedMult = 1.0;
    this.jumpMult = 1.0;
    this.extraGravityMult = 1.0;
    this.autoSpin = false;
    this.autoHop = false;

    this.rig = {};
    this.heldItemType = null;
    this._buildAvatar();
  }

  _plastic(color, roughness = 0.34, extra = {}) {
    return new THREE.MeshStandardMaterial({
      color,
      roughness,
      metalness: 0.04,
      envMapIntensity: 0.92,
      ...extra,
    });
  }

  _plateLabel() {
    return this.titleBadge ? `[${this.titleBadge}] ${this.displayName}` : this.displayName;
  }

  setTitleBadge(title) {
    this.titleBadge = title || '';
    this._refreshNameplate();
  }

  _attachNameSprite(heightY = 2.15) {
    if (this.rig.nameSprite) {
      this.root.remove(this.rig.nameSprite);
    }
    const displayBubble = this.chatFilterFn ? this.chatFilterFn(this.chatText) : this.chatText;
    const spriteMat = new THREE.SpriteMaterial({
      map: createNameplateTexture(this._plateLabel(), displayBubble, this.isSpeaking),
      transparent: true,
      depthTest: false,
      depthWrite: false,
    });
    const nameSprite = new THREE.Sprite(spriteMat);
    nameSprite.position.set(0, heightY, 0);
    nameSprite.scale.set(2.15, 0.82, 1);
    nameSprite.renderOrder = 20;
    this.root.add(nameSprite);
    this.rig.nameSprite = nameSprite;
  }

  _createPlaceholderRig() {
    const bodyRoot = new THREE.Group();
    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 0.9;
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
    };
    torsoGroup.add(rig.head, rig.leftArm, rig.rightArm);
    bodyRoot.add(rig.leftLeg, rig.rightLeg);
    rig.rightArm.add(rig.heldGroup);
    return rig;
  }

  _clearCurrentRig() {
    if (this.rig?.bodyRoot) {
      if (this.rig.isObjRig) {
        this.rig.bodyRoot.traverse((obj) => {
          if (obj.geometry) obj.geometry.dispose?.();
          const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
          mats.forEach((m) => m?.dispose?.());
        });
      }
      this.root.remove(this.rig.bodyRoot);
    }
    if (this.rig?.nameSprite) {
      this.root.remove(this.rig.nameSprite);
    }
  }

  _buildAvatar() {
    const buildSeq = ++this._buildSeq;
    const useObj =
      this.state.objModelId &&
      this.state.objModelId !== 'procedural' &&
      (this.state.objModelId !== 'custom_obj' || this.state.customObjText);

    if (useObj) {
      if (!this.rig || !this.rig.bodyRoot) {
        this._buildProceduralAvatar();
      }
      this.root.rotation.y = this.facingAngle;

      loadObjAvatarRig({
        presetId: this.state.objModelId,
        customObjText: this.state.customObjText,
        customObjTexUrl: this.state.customObjTexUrl,
        flipFacingOverride: this.state.objFlipFacing,
        heightScale: this.state.heightScale,
        widthScale: this.state.widthScale,
        headScale: this.state.headScale,
      })
        .then((objRig) => {
          if (this._buildSeq !== buildSeq) {
            objRig.bodyRoot.traverse((o) => o.geometry?.dispose?.());
            return;
          }
          this._clearCurrentRig();
          this.rig = objRig;
          this.root.add(objRig.bodyRoot);
          this._attachHeldProp();
          this._syncWings();
          this._attachNameSprite((objRig.height || 1.85) + 0.42);
          this.root.rotation.y = this.facingAngle;
        })
        .catch((err) => {
          if (this._buildSeq !== buildSeq) return;
          console.warn('OBJ avatar load failed, falling back to procedural rig:', err);
          if (this.state.objModelId === 'custom_obj') {
            this.state.objModelId = 'avatar_cute';
          }
          this._buildProceduralAvatar();
        });
      return;
    }

    this._buildProceduralAvatar();
  }

  _buildProceduralAvatar() {
    this._clearCurrentRig();

    const hairMat = this._plastic(this.state.hairColor, 0.32);
    const whiteMat = this._plastic('#ffffff', 0.28);
    const lavMat = this._plastic('#d8c2ff', 0.3);

    const bodyRoot = new THREE.Group();
    const hScale = THREE.MathUtils.clamp(Number(this.state.heightScale) || 1.0, 0.75, 1.3);
    const wScale = THREE.MathUtils.clamp(Number(this.state.widthScale) || 1.0, 0.75, 1.3);
    bodyRoot.scale.set(wScale, hScale, wScale);
    this.root.add(bodyRoot);
    this.rig.bodyRoot = bodyRoot;

    // BODY PART DIMENSIONS BASED ON CUSTOM AVATAR STYLE
    const torsoShape = this.state.torsoShape || 'slim';
    const torsoDims =
      torsoShape === 'classic'
        ? { w: 0.68, h: 0.74, d: 0.34, r: 0.025 }
        : torsoShape === 'tapered'
        ? { w: 0.54, h: 0.72, d: 0.27, r: 0.05 }
        : torsoShape === 'chubby'
        ? { w: 0.70, h: 0.72, d: 0.38, r: 0.12 }
        : { w: 0.56, h: 0.72, d: 0.28, r: 0.025 };

    const torsoGroup = new THREE.Group();
    torsoGroup.position.y = 1.08;
    bodyRoot.add(torsoGroup);
    this.rig.torso = torsoGroup;

    const torsoMats = createTorsoTextures(this.state, this._customShirtImg, this._customMadeImages);
    let torsoMesh;
    if (torsoShape === 'tapered') {
      torsoMesh = new THREE.Mesh(
        new THREE.CylinderGeometry(torsoDims.w * 0.52, torsoDims.w * 0.44, torsoDims.h, 8),
        torsoMats[4]
      );
      torsoMesh.scale.set(1, 1, 0.56);
    } else {
      torsoMesh = new THREE.Mesh(
        new RoundedBoxGeometry(torsoDims.w, torsoDims.h, torsoDims.d, 2, torsoDims.r),
        torsoMats
      );
    }
    torsoMesh.castShadow = true;
    torsoMesh.receiveShadow = true;
    torsoGroup.add(torsoMesh);

    // Optional pleated skirt flare for extra cutecore silhouette
    if (this.state.bottomStyle === 'skirt' && !this._customMadeImages.pants) {
      const skirtFlare = new THREE.Mesh(
        new THREE.CylinderGeometry(torsoDims.w * 0.5, torsoDims.w * 0.72, 0.20, 20),
        this._plastic(this.state.bottomColor, 0.35)
      );
      skirtFlare.position.y = -0.38;
      skirtFlare.castShadow = true;
      torsoGroup.add(skirtFlare);
    }

    // CUSTOM HEAD SHAPE, CRISP ROBLOX FACE DECAL & SCALE
    const headPivot = new THREE.Group();
    headPivot.position.set(0, torsoDims.h / 2, 0);
    const hdScale = THREE.MathUtils.clamp(Number(this.state.headScale) || 1.0, 0.78, 1.32);
    headPivot.scale.setScalar(hdScale);
    torsoGroup.add(headPivot);
    this.rig.head = headPivot;

    const headTone = this.state.headColor || this.state.skinTone;
    const headBaseMat = this._plastic(headTone, 0.32);
    const faceTex = createRobloxFaceDecalTexture(this.state.expression);
    const faceDecalMat = new THREE.MeshStandardMaterial({
      map: faceTex,
      transparent: true,
      alphaTest: 0.04,
      roughness: 0.3,
      polygonOffset: true,
      polygonOffsetFactor: -1,
    });

    // Classic Roblox stud neck peg
    const neckPeg = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.07, 12), headBaseMat);
    neckPeg.position.y = 0.02;
    headPivot.add(neckPeg);

    const headShape = this.state.headShape || 'roblox';
    let headMesh;
    if (headShape === 'round') {
      headMesh = new THREE.Mesh(new THREE.SphereGeometry(0.245, 24, 18), headBaseMat);
      headMesh.position.y = 0.25;
      headMesh.scale.set(0.95, 0.92, 0.95);
      const faceArc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.24, 0.24, 0.24, 18, 1, true, -0.78, 1.56),
        faceDecalMat
      );
      faceArc.position.y = 0.25;
      headPivot.add(faceArc);
    } else if (headShape === 'blocky') {
      headMesh = new THREE.Mesh(new RoundedBoxGeometry(0.45, 0.43, 0.43, 2, 0.04), headBaseMat);
      headMesh.position.y = 0.24;
      const facePlane = new THREE.Mesh(new THREE.PlaneGeometry(0.36, 0.34), faceDecalMat);
      facePlane.position.set(0, 0.24, 0.218);
      headPivot.add(facePlane);
    } else {
      headMesh = new THREE.Mesh(getRobloxHeadGeometry(), headBaseMat);
      headMesh.position.y = 0.24;
      headMesh.scale.set(0.86, 0.86, 0.84);
      const faceArc = new THREE.Mesh(
        new THREE.CylinderGeometry(0.236, 0.236, 0.25, 20, 1, true, -0.78, 1.56),
        faceDecalMat
      );
      faceArc.position.y = 0.24;
      headPivot.add(faceArc);
    }
    headMesh.castShadow = true;
    headPivot.add(headMesh);

    // ROBLOX HAIR & ACCESSORIES (proportionally scaled to head)
    const hairGroup = new THREE.Group();
    hairGroup.position.y = 0.24;
    hairGroup.scale.setScalar(0.84);
    headPivot.add(hairGroup);

    // Sleek hair cap wrapping upper head
    const cap = new THREE.Mesh(
      new RoundedBoxGeometry(0.62, 0.26, 0.58, 3, 0.08),
      hairMat
    );
    cap.position.set(0, 0.19, -0.03);
    cap.castShadow = true;
    hairGroup.add(cap);

    // Bangs across forehead
    const bangs = new THREE.Mesh(
      new RoundedBoxGeometry(0.56, 0.13, 0.12, 2, 0.04),
      hairMat
    );
    bangs.position.set(0, 0.16, 0.24);
    hairGroup.add(bangs);

    // Back hair block
    const backHair = new THREE.Mesh(
      new RoundedBoxGeometry(0.6, 0.46, 0.16, 3, 0.05),
      hairMat
    );
    backHair.position.set(0, -0.02, -0.25);
    backHair.castShadow = true;
    hairGroup.add(backHair);

    if (this.state.hairStyle === 'twintails') {
      [-1, 1].forEach((side) => {
        const tie = new THREE.Mesh(new THREE.SphereGeometry(0.075, 10, 8), lavMat);
        tie.position.set(side * 0.34, 0.14, -0.06);
        hairGroup.add(tie);

        const tail = new THREE.Mesh(
          new RoundedBoxGeometry(0.18, 0.58, 0.18, 3, 0.06),
          hairMat
        );
        tail.position.set(side * 0.42, -0.1, -0.08);
        tail.rotation.z = side * 0.18;
        tail.castShadow = true;
        hairGroup.add(tail);
      });
    } else if (this.state.hairStyle === 'buns') {
      [-1, 1].forEach((side) => {
        const bun = new THREE.Mesh(new THREE.SphereGeometry(0.17, 14, 12), hairMat);
        bun.position.set(side * 0.28, 0.33, -0.03);
        bun.castShadow = true;
        hairGroup.add(bun);

        const ring = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.028, 8, 16), lavMat);
        ring.rotation.x = Math.PI / 2;
        ring.position.set(side * 0.28, 0.25, -0.03);
        hairGroup.add(ring);
      });
    } else if (this.state.hairStyle === 'long') {
      const longPanel = new THREE.Mesh(
        new RoundedBoxGeometry(0.62, 0.72, 0.16, 3, 0.06),
        hairMat
      );
      longPanel.position.set(0, -0.32, -0.24);
      longPanel.castShadow = true;
      hairGroup.add(longPanel);

      [-1, 1].forEach((side) => {
        const lock = new THREE.Mesh(
          new RoundedBoxGeometry(0.12, 0.46, 0.14, 2, 0.04),
          hairMat
        );
        lock.position.set(side * 0.3, -0.12, 0.06);
        hairGroup.add(lock);
      });
    } else if (this.state.hairStyle === 'spiky') {
      for (let i = -2; i <= 2; i++) {
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.24, 5), hairMat);
        spike.position.set(i * 0.11, 0.32, 0.04 + (i % 2) * 0.05);
        spike.rotation.z = -i * 0.16;
        hairGroup.add(spike);
      }
    } else {
      // Fluffy bob
      [-1, 1].forEach((side) => {
        const sidePuff = new THREE.Mesh(
          new RoundedBoxGeometry(0.14, 0.42, 0.38, 3, 0.06),
          hairMat
        );
        sidePuff.position.set(side * 0.31, -0.02, -0.04);
        hairGroup.add(sidePuff);
      });
    }

    // Accessories & Roblox Hats
    const accSet = new Set(this.state.accessories || []);
    if (accSet.has('baseballCap')) {
      const capMat = this._plastic('#3b6ee8', 0.35);
      const dome = new THREE.Mesh(new THREE.SphereGeometry(0.32, 16, 12, 0, Math.PI * 2, 0, Math.PI / 2), capMat);
      dome.position.set(0, 0.24, 0);
      const brim = new THREE.Mesh(new RoundedBoxGeometry(0.46, 0.05, 0.32, 2, 0.02), whiteMat);
      brim.position.set(0, 0.25, 0.28);
      hairGroup.add(dome, brim);
    }
    if (accSet.has('crown')) {
      const goldMat = this._plastic('#ffd24d', 0.22, { metalness: 0.45 });
      const baseRing = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 14), goldMat);
      baseRing.position.set(0, 0.36, 0);
      hairGroup.add(baseRing);
      for (let i = 0; i < 5; i++) {
        const a = (i / 5) * Math.PI * 2;
        const spike = new THREE.Mesh(new THREE.ConeGeometry(0.06, 0.16, 4), goldMat);
        spike.position.set(Math.cos(a) * 0.2, 0.48, Math.sin(a) * 0.2);
        hairGroup.add(spike);
      }
    }
    if (accSet.has('catEars')) {
      [-1, 1].forEach((side) => {
        const ear = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.2, 4), whiteMat);
        ear.position.set(side * 0.19, 0.38, 0.04);
        ear.rotation.z = -side * 0.22;
        ear.rotation.y = Math.PI / 4;
        hairGroup.add(ear);
      });
    }
    if (accSet.has('pinkBow')) {
      const bow = new THREE.Group();
      bow.position.set(0.22, 0.28, 0.16);
      bow.rotation.z = -0.25;
      const bowMat = this._plastic('#ff4da6', 0.28);
      const wL = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 8), bowMat);
      wL.rotation.z = -Math.PI / 2;
      wL.position.x = -0.065;
      const wR = new THREE.Mesh(new THREE.ConeGeometry(0.085, 0.15, 8), bowMat);
      wR.rotation.z = Math.PI / 2;
      wR.position.x = 0.065;
      const knot = new THREE.Mesh(new THREE.SphereGeometry(0.04, 8, 8), whiteMat);
      bow.add(wL, wR, knot);
      hairGroup.add(bow);
    }
    if (accSet.has('glasses')) {
      const fMat = this._plastic('#ff5cb0', 0.2);
      const lMat = new THREE.MeshPhysicalMaterial({
        color: 0xffb3da,
        transparent: true,
        opacity: 0.6,
        roughness: 0.1,
      });
      [-0.11, 0.11].forEach((gx) => {
        const rim = new THREE.Mesh(new THREE.TorusGeometry(0.08, 0.016, 8, 18), fMat);
        rim.position.set(gx, 0.0, 0.28);
        hairGroup.add(rim);
        const lens = new THREE.Mesh(new THREE.CircleGeometry(0.072, 16), lMat);
        lens.position.set(gx, 0.0, 0.278);
        hairGroup.add(lens);
      });
    }
    if (accSet.has('halo')) {
      const halo = new THREE.Mesh(
        new THREE.TorusGeometry(0.24, 0.022, 8, 24),
        new THREE.MeshStandardMaterial({
          color: 0xffe4f3,
          emissive: 0xff8ed0,
          emissiveIntensity: 1.8,
        })
      );
      halo.rotation.x = Math.PI / 2;
      halo.position.set(0, 0.5, -0.02);
      hairGroup.add(halo);
    }
    if (accSet.has('headphones')) {
      const hpMat = this._plastic('#ff8cc6', 0.25);
      const band = new THREE.Mesh(
        new THREE.TorusGeometry(0.32, 0.032, 8, 20, Math.PI),
        hpMat
      );
      band.position.set(0, 0.14, 0);
      hairGroup.add(band);
      [-0.33, 0.33].forEach((hx) => {
        const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.1, 0.1, 0.08, 16), whiteMat);
        cup.rotation.z = Math.PI / 2;
        cup.position.set(hx, 0.02, 0);
        hairGroup.add(cup);
      });
    }
    if (accSet.has('wings')) {
      [-1, 1].forEach((side) => {
        const wing = new THREE.Mesh(
          new RoundedBoxGeometry(0.34, 0.44, 0.06, 3, 0.03),
          whiteMat
        );
        wing.position.set(side * 0.25, 0.08, -0.18);
        wing.rotation.set(0.12, -side * 0.38, -side * 0.22);
        torsoGroup.add(wing);
      });
    }

    // CUSTOMIZABLE ARMS (shape + per-limb color + custom sleeves)
    const armShape = this.state.armShape || 'slim';
    const armW = armShape === 'classic' ? 0.30 : armShape === 'puffy' ? 0.31 : 0.24;
    const armD = armShape === 'classic' ? 0.30 : armShape === 'puffy' ? 0.31 : 0.26;
    const armGeo =
      armShape === 'rounded'
        ? new THREE.CapsuleGeometry(0.12, 0.48, 8, 12)
        : armShape === 'puffy'
        ? new RoundedBoxGeometry(armW, 0.72, armD, 3, 0.08)
        : new RoundedBoxGeometry(armW, 0.72, armD, 2, 0.02);

    const lArmMat = new THREE.MeshStandardMaterial({
      map: createSleeveTexture(this.state, this.state.leftArmColor, this._customMadeImages.sleeves),
      roughness: 0.34,
    });
    const rArmMat = new THREE.MeshStandardMaterial({
      map: createSleeveTexture(this.state, this.state.rightArmColor, this._customMadeImages.sleeves),
      roughness: 0.34,
    });
    const armOffset = torsoDims.w / 2 + armW / 2 + 0.01;

    this.rig.leftArm = new THREE.Group();
    this.rig.leftArm.position.set(-armOffset, 0.30, 0);
    const lArmMesh = new THREE.Mesh(armGeo, lArmMat);
    lArmMesh.position.y = -0.30;
    lArmMesh.castShadow = true;
    this.rig.leftArm.add(lArmMesh);
    torsoGroup.add(this.rig.leftArm);

    this.rig.rightArm = new THREE.Group();
    this.rig.rightArm.position.set(armOffset, 0.30, 0);
    const rArmMesh = new THREE.Mesh(armGeo, rArmMat);
    rArmMesh.position.y = -0.30;
    rArmMesh.castShadow = true;
    this.rig.rightArm.add(rArmMesh);

    // Held Prop Attachment (Fishing Rod or Grocery Snack)
    this.rig.heldGroup = new THREE.Group();
    this.rig.heldGroup.position.set(0, -0.64, 0.1);
    this.rig.rightArm.add(this.rig.heldGroup);
    this._attachHeldProp();

    torsoGroup.add(this.rig.rightArm);

    // CUSTOMIZABLE LEGS (shape + per-limb color + custom pants)
    const legShape = this.state.legShape || 'slim';
    const legW = legShape === 'classic' ? 0.31 : 0.25;
    const legD = legShape === 'classic' ? 0.31 : 0.27;
    const legGeo =
      legShape === 'rounded'
        ? new THREE.CapsuleGeometry(0.125, 0.48, 8, 12)
        : legShape === 'flare'
        ? new THREE.CylinderGeometry(0.12, 0.19, 0.72, 12)
        : new RoundedBoxGeometry(legW, 0.72, legD, 2, 0.02);

    const lLegMat = new THREE.MeshStandardMaterial({
      map: createLegTexture(this.state, this.state.leftLegColor, this._customMadeImages.pants),
      roughness: 0.34,
    });
    const rLegMat = new THREE.MeshStandardMaterial({
      map: createLegTexture(this.state, this.state.rightLegColor, this._customMadeImages.pants),
      roughness: 0.34,
    });
    const legOffset = legShape === 'classic' ? 0.17 : 0.145;

    this.rig.leftLeg = new THREE.Group();
    this.rig.leftLeg.position.set(-legOffset, 0.72, 0);
    const lLegMesh = new THREE.Mesh(legGeo, lLegMat);
    lLegMesh.position.y = -0.36;
    lLegMesh.castShadow = true;
    this.rig.leftLeg.add(lLegMesh);
    bodyRoot.add(this.rig.leftLeg);

    this.rig.rightLeg = new THREE.Group();
    this.rig.rightLeg.position.set(legOffset, 0.72, 0);
    const rLegMesh = new THREE.Mesh(legGeo, rLegMat);
    rLegMesh.position.y = -0.36;
    rLegMesh.castShadow = true;
    this.rig.rightLeg.add(rLegMesh);
    bodyRoot.add(this.rig.rightLeg);

    // Floating Nameplate & Chat Bubble Sprite
    this._syncWings();
    this._attachNameSprite(2.15 * hScale + (hdScale - 1) * 0.4);

    this.root.rotation.y = this.facingAngle;
  }

  setFlying(enabled) {
    const next = Boolean(enabled);
    if (this.isFlying === next) return;
    this.isFlying = next;
    this.state.isFlying = next;
    if (next) {
      if (this.seatedOn) this.standUp();
      this.isGrounded = false;
      this.velocityY = 0;
      if (this.root.position.y < 0.35) this.root.position.y += 0.35;
    }
    this._syncWings();
  }

  _syncWings() {
    if (!this.rig || !this.rig.torsoGroup) return;
    if (this.rig.wingsRoot && this.rig.wingsRoot.parent) {
      this.rig.wingsRoot.parent.remove(this.rig.wingsRoot);
    }
    this.rig.wingsRoot = null;
    this.rig.leftWing = null;
    this.rig.rightWing = null;

    if (!this.isFlying && !this.state.isFlying && this.remoteAnim !== 'fly') return;

    const wingsRoot = new THREE.Group();
    const mountY = this.rig.isObjRig ? 1.24 * ((this.rig.height || 1.85) / 1.85) : 0.14;
    const mountZ = this.rig.isObjRig ? -0.18 : -0.22;
    wingsRoot.position.set(0, mountY, mountZ);

    const outerMat = new THREE.MeshPhysicalMaterial({
      color: '#fff6fb',
      emissive: '#ffb8df',
      emissiveIntensity: 0.42,
      roughness: 0.22,
      metalness: 0.1,
      clearcoat: 0.85,
      envMapIntensity: 1.3,
    });
    const tipMat = new THREE.MeshPhysicalMaterial({
      color: '#ff96ce',
      emissive: '#ff5eb8',
      emissiveIntensity: 0.52,
      roughness: 0.2,
      clearcoat: 0.85,
      envMapIntensity: 1.3,
    });
    const trimMat = new THREE.MeshPhysicalMaterial({
      color: '#ffe29a',
      emissive: '#ffba42',
      emissiveIntensity: 0.4,
      metalness: 0.68,
      roughness: 0.2,
      clearcoat: 0.7,
    });

    const buildWingSide = (sideSign) => {
      const pivot = new THREE.Group();
      pivot.position.set(sideSign * 0.11, 0.04, 0);

      // Gold shoulder spine bar
      const spine = new THREE.Mesh(new RoundedBoxGeometry(0.76, 0.06, 0.06, 2, 0.02), trimMat);
      spine.position.set(sideSign * 0.36, 0.16, -0.02);
      spine.rotation.z = sideSign * 0.28;
      pivot.add(spine);

      // 4 layered sculpted feathers fanning downward
      const specs = [
        { len: 0.96, h: 0.19, y: 0.16, rot: 0.24, mat: outerMat },
        { len: 0.84, h: 0.17, y: 0.01, rot: 0.06, mat: tipMat },
        { len: 0.68, h: 0.15, y: -0.14, rot: -0.14, mat: outerMat },
        { len: 0.50, h: 0.13, y: -0.27, rot: -0.34, mat: tipMat },
      ];
      specs.forEach((f, idx) => {
        const blade = new THREE.Mesh(
          new RoundedBoxGeometry(f.len, f.h, 0.045, 2, 0.02),
          f.mat
        );
        blade.position.set(sideSign * (f.len * 0.52 + 0.04), f.y, -idx * 0.012);
        blade.rotation.z = sideSign * f.rot;
        blade.castShadow = true;
        pivot.add(blade);
      });

      return pivot;
    };

    const leftWing = buildWingSide(-1);
    const rightWing = buildWingSide(1);
    wingsRoot.add(leftWing, rightWing);
    this.rig.torsoGroup.add(wingsRoot);
    this.rig.wingsRoot = wingsRoot;
    this.rig.leftWing = leftWing;
    this.rig.rightWing = rightWing;
  }

  _refreshNameplate() {
    if (!this.rig.nameSprite) return;
    const mat = this.rig.nameSprite.material;
    if (mat.map) mat.map.dispose();
    const displayBubble = this.chatFilterFn ? this.chatFilterFn(this.chatText) : this.chatText;
    mat.map = createNameplateTexture(this._plateLabel(), displayBubble, this.isSpeaking);
    mat.needsUpdate = true;
  }

  setChatFilterFn(fn) {
    this.chatFilterFn = fn;
    this._refreshNameplate();
  }

  setHeldItem(type) {
    if (this.heldItemType === type) return;
    this.heldItemType = type;
    this._attachHeldProp();
  }

  _attachHeldProp() {
    if (!this.rig.heldGroup) return;
    while (this.rig.heldGroup.children.length > 0) {
      this.rig.heldGroup.remove(this.rig.heldGroup.children[0]);
    }
    if (this.heldItemType === 'fishing_rod') {
      const rod = new THREE.Mesh(
        new THREE.CylinderGeometry(0.018, 0.028, 1.5, 8),
        this._plastic('#8c5a3c', 0.5)
      );
      rod.rotation.x = Math.PI / 2.6;
      rod.position.set(0, 0.1, 0.65);
      const line = new THREE.Mesh(
        new THREE.CylinderGeometry(0.005, 0.005, 0.9, 6),
        this._plastic('#ffffff', 0.3)
      );
      line.position.set(0, -0.15, 1.32);
      const bobber = new THREE.Mesh(
        new THREE.SphereGeometry(0.06, 10, 8),
        this._plastic('#ff3e6c', 0.25)
      );
      bobber.position.set(0, -0.6, 1.32);
      this.rig.heldGroup.add(rod, line, bobber);
    } else if (this.heldItemType === 'grocery') {
      const bag = new THREE.Mesh(
        new RoundedBoxGeometry(0.24, 0.28, 0.16, 2, 0.02),
        this._plastic('#ffd4a8', 0.6)
      );
      bag.position.set(0, -0.04, 0.08);
      const bread = new THREE.Mesh(
        new THREE.CapsuleGeometry(0.05, 0.12, 6, 8),
        this._plastic('#e09b58', 0.5)
      );
      bread.position.set(0.03, 0.14, 0.08);
      this.rig.heldGroup.add(bag, bread);
    } else if (this.heldItemType === 'fruit') {
      const fruit = new THREE.Mesh(
        new THREE.SphereGeometry(0.13, 12, 10),
        this._plastic('#ff4f79', 0.3)
      );
      fruit.position.set(0, 0.02, 0.12);
      const leaf = new THREE.Mesh(
        new THREE.BoxGeometry(0.08, 0.03, 0.05),
        this._plastic('#4cb866', 0.45)
      );
      leaf.position.set(0.04, 0.15, 0.12);
      this.rig.heldGroup.add(fruit, leaf);
    } else if (this.heldItemType === 'marshmallow') {
      const stick = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.015, 0.72, 6),
        this._plastic('#8c5a3c', 0.7)
      );
      stick.rotation.x = Math.PI / 2.4;
      stick.position.set(0, 0.06, 0.34);
      const mallow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.065, 0.065, 0.11, 10),
        this._plastic('#fff3d6', 0.35)
      );
      mallow.rotation.x = Math.PI / 2.4;
      mallow.position.set(0, 0.16, 0.66);
      this.rig.heldGroup.add(stick, mallow);
    } else if (this.heldItemType === 'drink') {
      const cup = new THREE.Mesh(
        new THREE.CylinderGeometry(0.09, 0.07, 0.22, 12),
        this._plastic('#ff9ec4', 0.25)
      );
      cup.position.set(0, 0.02, 0.12);
      const lid = new THREE.Mesh(
        new THREE.CylinderGeometry(0.095, 0.095, 0.03, 12),
        this._plastic('#ffffff', 0.25)
      );
      lid.position.set(0, 0.14, 0.12);
      const straw = new THREE.Mesh(
        new THREE.CylinderGeometry(0.012, 0.012, 0.14, 6),
        this._plastic('#68e8d0', 0.3)
      );
      straw.position.set(0.02, 0.2, 0.12);
      this.rig.heldGroup.add(cup, lid, straw);
    } else if (this.heldItemType === 'bow') {
      const arc = new THREE.Mesh(
        new THREE.TorusGeometry(0.34, 0.022, 8, 18, Math.PI),
        this._plastic('#8c5838', 0.5)
      );
      arc.rotation.z = -Math.PI / 2;
      arc.position.set(0, 0.05, 0.2);
      const arrow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.01, 0.01, 0.56, 6),
        this._plastic('#f5e6c8', 0.4)
      );
      arrow.rotation.x = Math.PI / 2;
      arrow.position.set(0, 0.05, 0.28);
      this.rig.heldGroup.add(arc, arrow);
    } else if (this.heldItemType === 'gem') {
      const crystal = new THREE.Mesh(
        new THREE.OctahedronGeometry(0.14, 0),
        new THREE.MeshStandardMaterial({
          color: '#66f0ff',
          emissive: '#22c8ff',
          emissiveIntensity: 0.9,
          roughness: 0.15,
        })
      );
      crystal.position.set(0, 0.05, 0.12);
      this.rig.heldGroup.add(crystal);
    } else if (this.heldItemType) {
      // Extra 20+ Collectible Toys & Handheld Props
      const t = this.heldItemType;
      const toyGroup = new THREE.Group();
      const stickMat = this._plastic('#e8d2b8', 0.45);
      if (t === 'wand' || t === 'bubble_wand' || t === 'sparkler' || t === 'lollipop') {
        const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.018, 0.56, 8), stickMat);
        stem.rotation.x = Math.PI / 3;
        stem.position.set(0, 0.05, 0.22);
        const headCol = t === 'sparkler' ? '#ffe066' : t === 'lollipop' ? '#ff4d9e' : '#a8e6ff';
        const tip = new THREE.Mesh(
          t === 'lollipop' ? new THREE.CylinderGeometry(0.12, 0.12, 0.04, 14) : new THREE.OctahedronGeometry(0.11, 0),
          new THREE.MeshStandardMaterial({ color: headCol, emissive: headCol, emissiveIntensity: t === 'sparkler' ? 1.6 : 0.7, roughness: 0.2 })
        );
        tip.position.set(0, 0.18, 0.44);
        toyGroup.add(stem, tip);
      } else if (t === 'guitar') {
        const body = new THREE.Mesh(new RoundedBoxGeometry(0.32, 0.42, 0.09, 2, 0.04), this._plastic('#d96b98', 0.28));
        body.position.set(-0.08, 0.06, 0.2);
        body.rotation.z = 0.45;
        const neck = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.55, 0.05), this._plastic('#8c5838', 0.5));
        neck.position.set(0.06, 0.34, 0.22);
        neck.rotation.z = 0.45;
        toyGroup.add(body, neck);
      } else if (t === 'parasol' || t === 'umbrella') {
        const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.95, 8), this._plastic('#ffffff', 0.3));
        shaft.position.set(0, 0.36, 0.1);
        const cap = new THREE.Mesh(new THREE.ConeGeometry(0.58, 0.24, 10), this._plastic(t === 'parasol' ? '#ff9ed2' : '#6ec4ff', 0.4));
        cap.position.set(0, 0.82, 0.1);
        toyGroup.add(shaft, cap);
      } else if (t === 'camera' || t === 'book' || t === 'plushie') {
        const box = new THREE.Mesh(
          new RoundedBoxGeometry(0.24, 0.18, 0.12, 2, 0.03),
          this._plastic(t === 'camera' ? '#2c303a' : t === 'book' ? '#ff70a6' : '#ffd2e6', 0.35)
        );
        box.position.set(0, 0.02, 0.14);
        toyGroup.add(box);
        if (t === 'camera') {
          const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.08, 12), this._plastic('#99d6ff', 0.1, { metalness: 0.8 }));
          lens.rotation.x = Math.PI / 2;
          lens.position.set(0, 0.02, 0.21);
          toyGroup.add(lens);
        }
      } else if (t === 'balloon') {
        const str = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 0.85, 6), stickMat);
        str.position.set(0, 0.4, 0.12);
        const bal = new THREE.Mesh(new THREE.SphereGeometry(0.22, 12, 10), this._plastic('#ff5eb8', 0.18));
        bal.scale.set(0.95, 1.15, 0.95);
        bal.position.set(0, 0.92, 0.12);
        toyGroup.add(str, bal);
      } else if (t === 'lantern' || t === 'flashlight') {
        const glow = new THREE.Mesh(
          new THREE.CylinderGeometry(0.08, 0.09, 0.22, 10),
          new THREE.MeshStandardMaterial({ color: '#ffe699', emissive: '#ffaa33', emissiveIntensity: 1.6 })
        );
        glow.position.set(0, -0.05, 0.22);
        toyGroup.add(glow);
      } else if (t === 'sword' || t === 'flag') {
        const blade = new THREE.Mesh(
          new THREE.BoxGeometry(0.05, 0.86, 0.02),
          this._plastic(t === 'sword' ? '#dce8f5' : '#ff6eb4', 0.2, { metalness: t === 'sword' ? 0.8 : 0.1 })
        );
        blade.rotation.x = Math.PI / 3;
        blade.position.set(0, 0.24, 0.34);
        toyGroup.add(blade);
      } else {
        // microphone, skateboard, flower, donut, trophy, fan, coffee
        const prop = new THREE.Mesh(
          new THREE.TorusKnotGeometry(0.09, 0.03, 24, 6),
          new THREE.MeshStandardMaterial({ color: '#ffd166', emissive: '#ff8ec7', emissiveIntensity: 0.45, roughness: 0.25, metalness: 0.35 })
        );
        prop.position.set(0, 0.06, 0.16);
        toyGroup.add(prop);
      }
      this.rig.heldGroup.add(toyGroup);
    }
  }

  setSpeaking(speaking) {
    const next = Boolean(speaking);
    if (this.isSpeaking !== next) {
      this.isSpeaking = next;
      this._refreshNameplate();
    }
  }

  setDisplayName(name) {
    const clean = (name || '').trim().slice(0, 20) || 'Player';
    this.displayName = clean;
    this._refreshNameplate();
  }

  showChatBubble(text) {
    this.chatText = text.slice(0, 80);
    this.chatExpiresAt = performance.now() + 6500;
    this._refreshNameplate();
  }

  setCustomShirtImage(dataUrl) {
    this.state.customShirtDataUrl = dataUrl || null;
    if (!dataUrl) {
      this._customShirtImg = null;
      this._buildAvatar();
      return;
    }
    const img = new Image();
    img.onload = () => {
      this._customShirtImg = img;
      this._buildAvatar();
    };
    img.src = dataUrl;
  }

  setCustomMadeOutfit(urls) {
    const mapKeys = [
      ['customShirtFrontUrl', 'shirtFront'],
      ['customShirtBackUrl', 'shirtBack'],
      ['customSleeveUrl', 'sleeves'],
      ['customPantsUrl', 'pants'],
    ];
    let pending = 0;
    mapKeys.forEach(([stateKey, imgKey]) => {
      const url = urls ? urls[stateKey] : null;
      this.state[stateKey] = url || null;
      if (!url) {
        this._customMadeImages[imgKey] = null;
      } else {
        pending++;
        const img = new Image();
        img.onload = () => {
          this._customMadeImages[imgKey] = img;
          pending--;
          if (pending <= 0) this._buildAvatar();
        };
        img.src = url;
      }
    });
    if (pending === 0) this._buildAvatar();
  }

  clearCustomMadeOutfit() {
    this.setCustomMadeOutfit(null);
  }

  setCustomization(partial) {
    return this.applyCustomization(partial);
  }

  applyCustomization(partial) {
    const directKeys = [
      'skinTone', 'headColor', 'leftArmColor', 'rightArmColor', 'leftLegColor', 'rightLegColor',
      'headShape', 'torsoShape', 'armShape', 'legShape',
      'heightScale', 'widthScale', 'headScale',
      'hairStyle', 'hairColor', 'topStyle', 'topColor', 'sleeveStyle',
      'bottomStyle', 'bottomColor', 'decal', 'expression',
      'objModelId', 'customObjText', 'customObjTexUrl', 'objFlipFacing',
    ];
    const scaleOnlyKeys = new Set(['heightScale', 'widthScale', 'headScale']);
    const patchKeys = Object.keys(partial || {});
    const isScaleOnly = patchKeys.length > 0 && patchKeys.every((k) => scaleOnlyKeys.has(k));

    directKeys.forEach((k) => {
      if (partial[k] !== undefined) this.state[k] = partial[k];
    });
    if (partial.toggleAccessory) {
      const set = new Set(this.state.accessories);
      if (set.has(partial.toggleAccessory)) set.delete(partial.toggleAccessory);
      else set.add(partial.toggleAccessory);
      this.state.accessories = Array.from(set);
    }

    if (isScaleOnly && this.rig?.isObjRig && this.rig.bodyRoot) {
      const wScale = THREE.MathUtils.clamp(Number(this.state.widthScale) || 1.0, 0.72, 1.35);
      const hScale = THREE.MathUtils.clamp(Number(this.state.heightScale) || 1.0, 0.72, 1.35);
      const baseH = this.rig.baseHeight || 1.85;
      const yScale = (1.85 * hScale) / baseH;
      this.rig.bodyRoot.scale.set(wScale, yScale, wScale);
      if (this.rig.head) {
        this.rig.head.scale.setScalar(THREE.MathUtils.clamp(Number(this.state.headScale) || 1.0, 0.72, 1.4));
      }
      if (this.rig.nameSprite) {
        this.rig.nameSprite.position.y = 1.85 * hScale + 0.42;
      }
      return;
    }

    this._buildAvatar();
  }

  getSerializableState() {
    const copy = { ...this.state, accessories: [...this.state.accessories] };
    if (copy.objModelId !== 'custom_obj') {
      copy.customObjText = null;
      copy.customObjTexUrl = null;
    } else {
      if (copy.customObjText && copy.customObjText.length > MAX_AVATAR_OBJ_BYTES) copy.customObjText = null;
      if (copy.customObjTexUrl && copy.customObjTexUrl.length > 1024 * 1024) copy.customObjTexUrl = null;
    }
    return copy;
  }

  applySerializableState(data) {
    if (!data) return;
    Object.assign(this.state, data);
    if (!Array.isArray(this.state.accessories)) this.state.accessories = [];
    if (
      this.state.objModelId &&
      this.state.objModelId !== 'procedural' &&
      ((this.state.objModelId === 'custom_obj' && !this.state.customObjText) ||
        (this.state.objModelId !== 'custom_obj' && !PREMADE_OBJ_AVATARS.some((p) => p.id === this.state.objModelId)))
    ) {
      this.state.objModelId = 'avatar_cute';
    }
    if (data.customShirtDataUrl) {
      this.setCustomShirtImage(data.customShirtDataUrl);
    } else {
      this._customShirtImg = null;
    }
    if (data.isFlying !== undefined) this.isFlying = Boolean(data.isFlying);
    if (
      data.customShirtFrontUrl ||
      data.customShirtBackUrl ||
      data.customSleeveUrl ||
      data.customPantsUrl
    ) {
      this.setCustomMadeOutfit(data);
    } else {
      this._customMadeImages = { shirtFront: null, shirtBack: null, sleeves: null, pants: null };
      this._buildAvatar();
    }
  }

  randomize() {
    const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
    this.state.skinTone = pick(CUSTOMIZATION_OPTIONS.skinTones).color;
    this.state.hairStyle = pick(CUSTOMIZATION_OPTIONS.hairStyles).id;
    this.state.hairColor = pick(CUSTOMIZATION_OPTIONS.hairColors).color;
    this.state.topStyle = pick(CUSTOMIZATION_OPTIONS.topStyles).id;
    this.state.topColor = pick(CUSTOMIZATION_OPTIONS.topColors).color;
    this.state.sleeveStyle = pick(CUSTOMIZATION_OPTIONS.sleeveStyles).id;
    this.state.bottomStyle = pick(CUSTOMIZATION_OPTIONS.bottomStyles).id;
    this.state.bottomColor = pick(CUSTOMIZATION_OPTIONS.bottomColors).color;
    this.state.decal = pick(CUSTOMIZATION_OPTIONS.decals).id;
    this.state.expression = pick(CUSTOMIZATION_OPTIONS.expressions).id;
    this.state.accessories = CUSTOMIZATION_OPTIONS.accessories
      .filter(() => Math.random() > 0.58)
      .map((a) => a.id);
    this._buildAvatar();
  }

  sitOn(seat) {
    if (!seat) return;
    if (this.seatedOn && this.seatedOn !== seat) {
      this.seatedOn.mesh.scale.copy(this.seatedOn.baseScale);
    }
    this.seatedOn = seat;
    this.velocityY = 0;
    this.isGrounded = true;
    this.root.position.set(seat.seatPos.x, seat.seatPos.y - 0.52, seat.seatPos.z);
    this.facingAngle = seat.facingAngle;
    this.root.rotation.y = this.facingAngle;
    seat.mesh.scale.set(1.06, 0.88, 1.06);
    this.currentAnim = 'sit';
  }

  standUp() {
    if (!this.seatedOn) return;
    const seat = this.seatedOn;
    seat.mesh.scale.copy(seat.baseScale);
    this.seatedOn = null;
    const forward = new THREE.Vector3(Math.sin(this.facingAngle), 0, Math.cos(this.facingAngle));
    this.root.position.set(
      seat.seatPos.x + forward.x * 0.9,
      0.12,
      seat.seatPos.z + forward.z * 0.9
    );
    this.isGrounded = true;
    this.currentAnim = 'idle';
  }

  triggerPose() {
    this.poseTimer = 2.0;
    this.activeEmote = 'pose';
    this.emoteTimer = 2.0;
    if (this.isGrounded && !this.seatedOn) {
      this.velocityY = 3.2;
      this.isGrounded = false;
    }
  }

  triggerEmote(emoteName = 'wave') {
    this.activeEmote = emoteName;
    this.emoteTimer = emoteName === 'dance' ? 6.0 : 2.6;
    if (emoteName === 'cheer' && this.isGrounded && !this.seatedOn) {
      this.velocityY = 3.6;
      this.isGrounded = false;
    }
  }

  update(dt, input, cameraYaw, roomData, obbyCallbacks = null) {
    if (this.chatText && performance.now() > this.chatExpiresAt) {
      this.chatText = '';
      this._refreshNameplate();
    }

    const moveVec = new THREE.Vector2(0, 0);
    if (input.forward) moveVec.y -= 1;
    if (input.backward) moveVec.y += 1;
    if (input.left) moveVec.x -= 1;
    if (input.right) moveVec.x += 1;
    if (typeof input.analogX === 'number' && typeof input.analogY === 'number') {
      moveVec.x += input.analogX;
      moveVec.y += input.analogY;
    }

    const rawMag = moveVec.length();
    const isMovingInput = rawMag > 0.08;
    if (this.seatedOn && isMovingInput) {
      this.standUp();
    }

    if (this.poseTimer > 0) {
      this.poseTimer = Math.max(0, this.poseTimer - dt);
    }
    if (this.emoteTimer > 0) {
      this.emoteTimer = Math.max(0, this.emoteTimer - dt);
      if (this.emoteTimer <= 0) this.activeEmote = null;
    }
    if (isMovingInput || input.jump) {
      this.activeEmote = null;
      this.emoteTimer = 0;
    }

    if (this.seatedOn) {
      this.currentAnim = this.poseTimer > 0 ? 'pose' : 'sit';
      this._animateByName(dt, this.currentAnim);
      return;
    }

    this.boostTimer = Math.max(0, (this.boostTimer || 0) - dt);
    this._glideVel = this._glideVel || new THREE.Vector2(0, 0);
    const onIce = Boolean(
      !roomData.isObby &&
      roomData.isIceZone &&
      roomData.isIceZone(this.root.position.x, this.root.position.z)
    );

    this.flyingMove = isMovingInput || Boolean(input.jump) || Boolean(input.flyDown);

    if (this.isFlying) {
      if (isMovingInput) {
        const mag = Math.min(1, rawMag);
        moveVec.normalize();
        const sin = Math.sin(cameraYaw);
        const cos = Math.cos(cameraYaw);
        const worldX = moveVec.x * cos + moveVec.y * sin;
        const worldZ = -moveVec.x * sin + moveVec.y * cos;
        const flySpeed = (input.sprint ? 13.5 : 8.2) * mag;
        this.root.position.x += worldX * flySpeed * dt;
        this.root.position.z += worldZ * flySpeed * dt;

        const targetYaw = Math.atan2(worldX, worldZ);
        let diff = targetYaw - this.facingAngle;
        while (diff > Math.PI) diff -= Math.PI * 2;
        while (diff < -Math.PI) diff += Math.PI * 2;
        this.facingAngle += diff * Math.min(1, dt * 12);
        this.root.rotation.y = this.facingAngle;
        this.walkTime += dt * 10;
      }
      const liftDir = (input.jump ? 1 : 0) - (input.flyDown ? 1 : 0);
      this.root.position.y += liftDir * 6.8 * dt;
      const baseFloor = roomData.groundHeightAt
        ? roomData.groundHeightAt(this.root.position.x, this.root.position.z)
        : 0;
      const minFlyY = roomData.isObby ? -3 : baseFloor;
      this.root.position.y = THREE.MathUtils.clamp(this.root.position.y, minFlyY, 58);
      this.velocityY = 0;
      this.isGrounded = false;
    } else if (isMovingInput) {
      const mag = Math.min(1, rawMag);
      moveVec.normalize();
      const sin = Math.sin(cameraYaw);
      const cos = Math.cos(cameraYaw);
      const worldX = moveVec.x * cos + moveVec.y * sin;
      const worldZ = -moveVec.x * sin + moveVec.y * cos;

      const boostMult = (this.boostTimer > 0 ? 1.75 : 1.0) * (this.speedMult || 1.0);
      const speed = (input.sprint ? 6.2 : 4.4) * mag * boostMult;
      if (onIce) {
        const targetVx = worldX * speed * 1.28;
        const targetVz = worldZ * speed * 1.28;
        this._glideVel.x += (targetVx - this._glideVel.x) * Math.min(1, dt * 3.0);
        this._glideVel.y += (targetVz - this._glideVel.y) * Math.min(1, dt * 3.0);
        this.root.position.x += this._glideVel.x * dt;
        this.root.position.z += this._glideVel.y * dt;
      } else {
        this._glideVel.set(0, 0);
        this.root.position.x += worldX * speed * dt;
        this.root.position.z += worldZ * speed * dt;
      }

      const targetYaw = Math.atan2(worldX, worldZ);
      let diff = targetYaw - this.facingAngle;
      while (diff > Math.PI) diff -= Math.PI * 2;
      while (diff < -Math.PI) diff += Math.PI * 2;
      this.facingAngle += diff * Math.min(1, dt * 12);
      this.root.rotation.y = this.facingAngle;

      this.walkTime += dt * (input.sprint ? 12 : 8.5);
    } else if (onIce && this._glideVel.lengthSq() > 0.01) {
      this._glideVel.multiplyScalar(Math.max(0, 1 - dt * 1.15));
      this.root.position.x += this._glideVel.x * dt;
      this.root.position.z += this._glideVel.y * dt;
    } else {
      this._glideVel.set(0, 0);
    }

    if (!this.isFlying && input.jump && this.isGrounded) {
      this.velocityY = (roomData.isObby ? 7.2 : 5.9) * (this.jumpMult || 1.0);
      this.isGrounded = false;
      if (obbyCallbacks && obbyCallbacks.onJump) obbyCallbacks.onJump();
    } else if (!this.isFlying && this.autoHop && this.isGrounded) {
      this.velocityY = 4.6 * (this.jumpMult || 1.0);
      this.isGrounded = false;
    }

    const gravScale = (roomData.gravityScale || 1.0) * (this.extraGravityMult || 1.0);

    if (this.isFlying) {
      // Gravity suspended in Flight Mode; check checkpoints/hazards if landing gently
    } else if (roomData.isObby && Array.isArray(roomData.platforms)) {
      const prevY = this.root.position.y;
      this.velocityY -= 17.5 * gravScale * dt;
      const nextY = prevY + this.velocityY * dt;

      let landedPlat = null;
      let highestY = -999;

      for (const p of roomData.platforms) {
        if (!p.active) continue;
        const margin = 0.22;
        if (
          Math.abs(this.root.position.x - p.x) <= p.hw + margin &&
          Math.abs(this.root.position.z - p.z) <= p.hd + margin
        ) {
          if (this.velocityY <= 0 && prevY >= p.y - 0.35 && nextY <= p.y + 0.08 && p.y > highestY) {
            highestY = p.y;
            landedPlat = p;
          }
        }
      }

      if (landedPlat) {
        this.root.position.y = landedPlat.y;
        this.root.position.x += landedPlat.deltaX || 0;
        this.root.position.z += landedPlat.deltaZ || 0;

        if (landedPlat.bounce) {
          this.velocityY = landedPlat.bounceVel || 10.8;
          this.isGrounded = false;
          if (obbyCallbacks && obbyCallbacks.onBounce) obbyCallbacks.onBounce();
        } else {
          this.velocityY = 0;
          this.isGrounded = true;
        }

        if (landedPlat.checkpointIndex !== null && obbyCallbacks && obbyCallbacks.onCheckpoint) {
          obbyCallbacks.onCheckpoint(landedPlat.checkpointIndex, landedPlat.isFinish);
        }
      } else {
        this.root.position.y = nextY;
        this.isGrounded = false;
      }

      // Check spinning neon sweeper hazards
      if (Array.isArray(roomData.hazards) && obbyCallbacks && obbyCallbacks.onHazard) {
        for (const h of roomData.hazards) {
          if (Math.abs(this.root.position.y - (h.y - 0.55)) < 0.7) {
            const dx = this.root.position.x - h.x;
            const dz = this.root.position.z - h.z;
            const dist = Math.hypot(dx, dz);
            if (dist < h.halfLen + 0.25) {
              // Project onto bar axis (bar points along local X rotated by h.angle around Y)
              const bx = Math.cos(-h.angle);
              const bz = Math.sin(-h.angle);
              const perp = Math.abs(dx * -bz + dz * bx);
              if (perp < 0.32) {
                obbyCallbacks.onHazard();
                break;
              }
            }
          }
        }
      }

      // Fall off sky obby
      if (this.root.position.y < -6 && obbyCallbacks && obbyCallbacks.onFall) {
        obbyCallbacks.onFall();
      }
    } else if ((Array.isArray(roomData.platforms) && roomData.platforms.length > 0) || roomData.groundHeightAt) {
      ensureRoomSpatialGrids(roomData);
      const prevY = this.root.position.y;
      this.velocityY -= 16.8 * gravScale * dt;
      const nextY = prevY + this.velocityY * dt;
      const baseFloor = roomData.groundHeightAt
        ? roomData.groundHeightAt(this.root.position.x, this.root.position.z)
        : 0;

      let landedPlat = null;
      let highestY = baseFloor;

      const platList = roomData._platGrid
        ? roomData._platGrid.query(this.root.position.x, this.root.position.z, 2.0)
        : (roomData.platforms || []);
      for (const p of platList) {
        if (p.active === false) continue;
        const margin = 0.24;
        let lx = this.root.position.x - p.x;
        let lz = this.root.position.z - p.z;
        if (p.rotY) {
          const c = Math.cos(p.rotY);
          const s = Math.sin(p.rotY);
          const rx = lx * c - lz * s;
          const rz = lx * s + lz * c;
          lx = rx;
          lz = rz;
        }
        if (Math.abs(lx) <= p.hw + margin && Math.abs(lz) <= p.hd + margin) {
          if (this.velocityY <= 0 && prevY >= p.y - 0.48 && nextY <= p.y + 0.12 && p.y >= highestY) {
            highestY = p.y;
            landedPlat = p;
          }
        }
      }

      if (landedPlat) {
        this.root.position.y = landedPlat.y;
        if (landedPlat.hazard && roomData.onHazard) {
          roomData.onHazard();
        } else {
          if (landedPlat.checkpointIndex != null && roomData.onCheckpoint) {
            roomData.onCheckpoint(landedPlat.checkpointIndex, landedPlat.isFinish);
          }
          if (landedPlat.boost) {
            if (this.boostTimer <= 0.1 && roomData.onBoost) roomData.onBoost();
            this.boostTimer = 1.65;
          }
          if (landedPlat.bounce) {
            this.velocityY = landedPlat.bounceVel || 11.4;
            this.isGrounded = false;
            if (roomData.onBounce) roomData.onBounce();
          } else {
            this.velocityY = 0;
            this.isGrounded = true;
          }
        }
      } else if (nextY <= baseFloor) {
        this.root.position.y = baseFloor;
        this.velocityY = 0;
        this.isGrounded = true;
      } else {
        this.root.position.y = nextY;
        this.isGrounded = false;
      }

      if (typeof roomData.fallResetY === 'number' && this.root.position.y < roomData.fallResetY && roomData.onFall) {
        roomData.onFall();
      }
    } else {
      const distFromCenter = Math.hypot(this.root.position.x, this.root.position.z);
      const groundY = distFromCenter < 3.4 ? 0.1 : 0;

      if (!this.isGrounded || this.root.position.y > groundY) {
        this.velocityY -= 16.5 * gravScale * dt;
        this.root.position.y += this.velocityY * dt;
        if (this.root.position.y <= groundY) {
          this.root.position.y = groundY;
          this.velocityY = 0;
          this.isGrounded = true;
        }
      } else {
        this.root.position.y = groundY;
      }
    }

    // Room & furniture collisions (accelerated via O(1) spatial hash grid, 2 solver passes)
    ensureRoomSpatialGrids(roomData);
    const charRadius = 0.42;
    const { bounds, colliders } = roomData;
    const nearbyCols = roomData._colGrid
      ? roomData._colGrid.query(this.root.position.x, this.root.position.z, 3.5)
      : colliders;
    const nearbyBoxes = Array.isArray(roomData.boxColliders)
      ? (roomData._boxGrid
          ? roomData._boxGrid.query(this.root.position.x, this.root.position.z, 3.5)
          : roomData.boxColliders)
      : [];

    for (let pass = 0; pass < 2; pass++) {
      this.root.position.x = THREE.MathUtils.clamp(this.root.position.x, bounds.minX, bounds.maxX);
      this.root.position.z = THREE.MathUtils.clamp(this.root.position.z, bounds.minZ, bounds.maxZ);

      for (const col of nearbyCols) {
        if (typeof col.y === 'number' && Math.abs(col.y - this.root.position.y) > 2.2) continue;
        const dx = this.root.position.x - col.x;
        const dz = this.root.position.z - col.z;
        const dist = Math.hypot(dx, dz);
        const minDist = col.radius + charRadius;
        if (dist < minDist) {
          if (dist > 0.0001) {
            const push = (minDist - dist) / dist;
            this.root.position.x += dx * push;
            this.root.position.z += dz * push;
          } else {
            this.root.position.z += minDist;
          }
        }
      }

      const py = this.root.position.y;
      for (const bc of nearbyBoxes) {
        if (py >= bc.topY - 0.08 || py + 1.55 <= bc.bottomY) continue;
        const dx = this.root.position.x - bc.x;
        const dz = this.root.position.z - bc.z;
        const cos = Math.cos(bc.rotY || 0);
        const sin = Math.sin(bc.rotY || 0);
        const lx = dx * cos - dz * sin;
        const lz = dx * sin + dz * cos;
        const ex = bc.hw + charRadius;
        const ez = bc.hd + charRadius;
        if (Math.abs(lx) < ex && Math.abs(lz) < ez) {
          const ox = ex - Math.abs(lx);
          const oz = ez - Math.abs(lz);
          let plx = 0;
          let plz = 0;
          if (ox < oz) plx = lx >= 0 ? ox : -ox;
          else plz = lz >= 0 ? oz : -oz;
          const wCos = Math.cos(-(bc.rotY || 0));
          const wSin = Math.sin(-(bc.rotY || 0));
          this.root.position.x += plx * wCos - plz * wSin;
          this.root.position.z += plx * wSin + plz * wCos;
        }
      }
    }
    this.root.position.x = THREE.MathUtils.clamp(this.root.position.x, bounds.minX, bounds.maxX);
    this.root.position.z = THREE.MathUtils.clamp(this.root.position.z, bounds.minZ, bounds.maxZ);

    if (this.autoSpin) {
      this.facingAngle += dt * 4.2;
      this.root.rotation.y = this.facingAngle;
    }

    if (this.emoteTimer > 0 && this.activeEmote) this.currentAnim = this.activeEmote;
    else if (this.isFlying) this.currentAnim = 'fly';
    else if (this.poseTimer > 0) this.currentAnim = 'pose';
    else if (!this.isGrounded) this.currentAnim = 'jump';
    else if (isMovingInput) this.currentAnim = input.sprint ? 'run' : 'walk';
    else this.currentAnim = 'idle';

    this._animateByName(dt, this.currentAnim);
  }

  updateRemote(dt) {
    if (this.chatText && performance.now() > this.chatExpiresAt) {
      this.chatText = '';
      this._refreshNameplate();
    }

    const shouldHaveWings = this.isFlying || this.state.isFlying || this.remoteAnim === 'fly';
    if (shouldHaveWings !== Boolean(this.rig && this.rig.wingsRoot)) {
      this._syncWings();
    }

    this.root.position.lerp(this.remoteTargetPos, Math.min(1, dt * 12));

    let diff = this.remoteTargetRotY - this.facingAngle;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    this.facingAngle += diff * Math.min(1, dt * 12);
    this.root.rotation.y = this.facingAngle;

    if (this.remoteAnim === 'walk' || this.remoteAnim === 'run') {
      this.walkTime += dt * (this.remoteAnim === 'run' ? 12 : 8.5);
    }
    this._animateByName(dt, this.remoteAnim);
  }

  _animateByName(dt, anim) {
    this.idleTime += dt;
    if (!this.rig || !this.rig.bodyRoot) return;

    if (this.rig.leftWing && this.rig.rightWing) {
      const freq = this.flyingMove || anim === 'fly' ? 10.5 : 6.2;
      const flap = Math.sin(this.idleTime * freq) * 0.56 + 0.34;
      this.rig.leftWing.rotation.y = flap;
      this.rig.rightWing.rotation.y = -flap;
      this.rig.leftWing.rotation.z = flap * 0.2;
      this.rig.rightWing.rotation.z = -flap * 0.2;
    }

    if (anim === 'fly') {
      this.rig.bodyRoot.rotation.x = this.flyingMove ? 0.22 : 0.06;
      this.rig.bodyRoot.position.y = Math.sin(this.idleTime * 3.4) * 0.09;
      this.rig.leftArm.rotation.x = -0.3;
      this.rig.rightArm.rotation.x = -0.3;
      this.rig.leftArm.rotation.z = -0.32;
      this.rig.rightArm.rotation.z = 0.32;
      this.rig.leftLeg.rotation.x = 0.25 + Math.sin(this.idleTime * 3.4) * 0.08;
      this.rig.rightLeg.rotation.x = 0.36 - Math.sin(this.idleTime * 3.4) * 0.08;
      this.rig.head.rotation.z = Math.sin(this.idleTime * 2.0) * 0.04;
      return;
    }

    if (anim === 'spin') {
      this.rig.bodyRoot.rotation.x = 0;
      this.rig.bodyRoot.rotation.y += dt * 7.5;
      this.rig.bodyRoot.position.y = Math.abs(Math.sin(this.idleTime * 6)) * 0.08;
      this.rig.leftArm.rotation.z = -0.95;
      this.rig.rightArm.rotation.z = 0.95;
      this.rig.leftArm.rotation.x = 0;
      this.rig.rightArm.rotation.x = 0;
      this.rig.leftLeg.rotation.x = 0.15;
      this.rig.rightLeg.rotation.x = -0.15;
      return;
    }

    this.rig.bodyRoot.rotation.y = THREE.MathUtils.lerp(this.rig.bodyRoot.rotation.y, 0, dt * 12);

    if (anim === 'sit') {
      this.rig.bodyRoot.rotation.x = 0;
      this.rig.bodyRoot.position.y = 0;
      this.rig.leftLeg.rotation.x = -Math.PI * 0.46;
      this.rig.rightLeg.rotation.x = -Math.PI * 0.46;
      this.rig.leftArm.rotation.x = -0.35;
      this.rig.rightArm.rotation.x = -0.35;
      this.rig.leftArm.rotation.z = -0.08;
      this.rig.rightArm.rotation.z = 0.08;
      this.rig.head.rotation.z = Math.sin(this.idleTime * 1.4) * 0.03;
      return;
    }

    if (anim === 'wave') {
      this.rig.bodyRoot.rotation.x = 0;
      this.rig.leftArm.rotation.x = 0;
      this.rig.leftArm.rotation.z = -0.08;
      this.rig.rightArm.rotation.x = -2.4;
      this.rig.rightArm.rotation.z = 0.25 + Math.sin(this.idleTime * 11) * 0.35;
      this.rig.leftLeg.rotation.x = 0;
      this.rig.rightLeg.rotation.x = 0;
      this.rig.head.rotation.z = Math.sin(this.idleTime * 4) * 0.07;
      return;
    }

    if (anim === 'dance') {
      const t = this.idleTime * 7.2;
      this.rig.bodyRoot.rotation.x = 0.04;
      this.rig.bodyRoot.position.y = Math.abs(Math.sin(t)) * 0.12;
      this.rig.leftArm.rotation.x = -1.35 + Math.sin(t) * 0.7;
      this.rig.rightArm.rotation.x = -1.35 - Math.sin(t) * 0.7;
      this.rig.leftArm.rotation.z = -0.35 - Math.cos(t) * 0.25;
      this.rig.rightArm.rotation.z = 0.35 + Math.cos(t) * 0.25;
      this.rig.leftLeg.rotation.x = Math.sin(t) * 0.48;
      this.rig.rightLeg.rotation.x = -Math.sin(t) * 0.48;
      this.rig.head.rotation.z = Math.sin(t * 0.5) * 0.14;
      return;
    }

    if (anim === 'pose' || anim === 'cheer') {
      this.rig.bodyRoot.rotation.x = 0;
      this.rig.leftArm.rotation.x = -2.45;
      this.rig.rightArm.rotation.x = -2.45;
      this.rig.leftArm.rotation.z = -0.35 - Math.sin(this.idleTime * 10) * 0.16;
      this.rig.rightArm.rotation.z = 0.35 + Math.sin(this.idleTime * 10) * 0.16;
      this.rig.leftLeg.rotation.x = Math.sin(this.idleTime * 8) * 0.16;
      this.rig.rightLeg.rotation.x = -Math.sin(this.idleTime * 8) * 0.16;
      this.rig.head.rotation.z = Math.sin(this.idleTime * 5) * 0.07;
      return;
    }

    if (['spin', 'backflip', 'bow', 'jumpjack', 'karate', 'ballet', 'moonwalk', 'dab', 'float', 'meditate', 'clap', 'salute', 'shy', 'sleepy', 'flex', 'disco', 'freeze', 'ninja', 'pirate', 'superhero', 'skate', 'hype'].includes(anim)) {
      const t = this.idleTime;
      this.rig.bodyRoot.rotation.x = 0;
      if (anim === 'spin' || anim === 'ballet' || anim === 'disco') {
        this.rig.bodyRoot.rotation.y = (t * (anim === 'disco' ? 6 : 8)) % (Math.PI * 2);
        this.rig.leftArm.rotation.z = -1.1;
        this.rig.rightArm.rotation.z = 1.1;
        this.rig.bodyRoot.position.y = Math.abs(Math.sin(t * 6)) * 0.14;
      } else if (anim === 'backflip') {
        this.rig.bodyRoot.rotation.x = -(t * 7.5) % (Math.PI * 2);
        this.rig.bodyRoot.position.y = Math.abs(Math.sin(t * 3.75)) * 0.85;
      } else if (anim === 'bow' || anim === 'shy' || anim === 'sleepy') {
        this.rig.bodyRoot.rotation.x = anim === 'bow' ? 0.65 : 0.15;
        this.rig.head.rotation.z = Math.sin(t * 3) * 0.12;
        this.rig.leftArm.rotation.x = -0.25;
        this.rig.rightArm.rotation.x = -0.25;
      } else if (anim === 'float' || anim === 'meditate') {
        this.rig.bodyRoot.position.y = 0.45 + Math.sin(t * 2.4) * 0.16;
        this.rig.leftLeg.rotation.x = -0.9;
        this.rig.rightLeg.rotation.x = -0.9;
        this.rig.leftArm.rotation.x = -0.7;
        this.rig.rightArm.rotation.x = -0.7;
      } else if (anim === 'dab' || anim === 'superhero' || anim === 'ninja') {
        this.rig.bodyRoot.rotation.x = 0.25;
        this.rig.leftArm.rotation.x = -2.2;
        this.rig.rightArm.rotation.x = 0.5;
        this.rig.leftArm.rotation.z = -0.9;
      } else if (anim === 'clap') {
        this.rig.leftArm.rotation.x = -1.2;
        this.rig.rightArm.rotation.x = -1.2;
        this.rig.leftArm.rotation.z = 0.22 + Math.sin(t * 14) * 0.18;
        this.rig.rightArm.rotation.z = -0.22 - Math.sin(t * 14) * 0.18;
      } else {
        this.rig.leftArm.rotation.x = -1.6 + Math.sin(t * 10) * 0.8;
        this.rig.rightArm.rotation.x = -1.6 - Math.sin(t * 10) * 0.8;
        this.rig.leftLeg.rotation.x = Math.sin(t * 10) * 0.45;
        this.rig.rightLeg.rotation.x = -Math.sin(t * 10) * 0.45;
        this.rig.bodyRoot.position.y = Math.abs(Math.sin(t * 10)) * 0.18;
      }
      return;
    }

    if (anim === 'jump') {
      this.rig.bodyRoot.rotation.x = 0;
      this.rig.leftArm.rotation.x = -2.1;
      this.rig.rightArm.rotation.x = -2.1;
      this.rig.leftArm.rotation.z = -0.25;
      this.rig.rightArm.rotation.z = 0.25;
      this.rig.leftLeg.rotation.x = 0.28;
      this.rig.rightLeg.rotation.x = -0.28;
      return;
    }

    if (anim === 'walk' || anim === 'run') {
      const isRun = anim === 'run';
      const amp = isRun ? 0.92 : 0.72;
      const swing = Math.sin(this.walkTime) * amp;
      this.rig.bodyRoot.rotation.x = isRun ? 0.08 : 0.02;
      this.rig.leftLeg.rotation.x = swing;
      this.rig.rightLeg.rotation.x = -swing;
      this.rig.leftArm.rotation.x = -swing * 0.84;
      this.rig.rightArm.rotation.x = swing * 0.84;
      this.rig.leftArm.rotation.z = -0.05;
      this.rig.rightArm.rotation.z = 0.05;
      this.rig.bodyRoot.position.y = Math.abs(Math.sin(this.walkTime)) * (isRun ? 0.065 : 0.04);
      this.rig.head.rotation.z = Math.sin(this.walkTime) * 0.035;
      return;
    }

    // Classic gentle breathing idle
    const breath = Math.sin(this.idleTime * 2.2);
    this.rig.bodyRoot.rotation.x = THREE.MathUtils.lerp(this.rig.bodyRoot.rotation.x, 0, dt * 10);
    this.rig.leftLeg.rotation.x = THREE.MathUtils.lerp(this.rig.leftLeg.rotation.x, 0, dt * 10);
    this.rig.rightLeg.rotation.x = THREE.MathUtils.lerp(this.rig.rightLeg.rotation.x, 0, dt * 10);
    this.rig.leftArm.rotation.x = THREE.MathUtils.lerp(this.rig.leftArm.rotation.x, 0, dt * 10);
    this.rig.rightArm.rotation.x = THREE.MathUtils.lerp(this.rig.rightArm.rotation.x, 0, dt * 10);
    this.rig.leftArm.rotation.z = -0.05 - breath * 0.025;
    this.rig.rightArm.rotation.z = 0.05 + breath * 0.025;
    this.rig.bodyRoot.position.y = breath * 0.012;
    this.rig.head.rotation.z = Math.sin(this.idleTime * 1.1) * 0.025;
  }

  dispose() {
    this.scene.remove(this.root);
    if (this.seatedOn) {
      this.seatedOn.mesh.scale.copy(this.seatedOn.baseScale);
      this.seatedOn = null;
    }
  }
}
