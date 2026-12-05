import * as THREE from 'three';

export const MAX_ROBLOX_UPLOAD_BYTES = 1000 * 1024 * 1024;
const ROBLOX_SCALE = 0.36; // ~5.1 stud Roblox character -> 1.85m CozyVerse character

const BRICK_COLORS = {
  1: '#f2f3f3', 2: '#a1a5a2', 3: '#f9e999', 5: '#d7c59a', 6: '#c2dab8', 9: '#e8bac8',
  11: '#80bbdb', 12: '#cb8442', 18: '#cc8e69', 21: '#c4281c', 22: '#c470a0', 23: '#0d69ac',
  24: '#f5cd30', 26: '#1b2a35', 27: '#6d6e6c', 28: '#287f47', 29: '#a1c48c', 36: '#f3cf9b',
  37: '#4b974b', 38: '#a05f35', 40: '#c1be42', 41: '#cd544b', 42: '#c1dff0', 43: '#7bb6e8',
  44: '#f7f18d', 45: '#b4d2e4', 47: '#d9856c', 50: '#ece8de', 100: '#eec4b6', 101: '#da867a',
  102: '#6e99ca', 103: '#c7c1b7', 104: '#6b327c', 105: '#e29b40', 106: '#da8541', 107: '#008f9c',
  108: '#685c43', 110: '#435493', 111: '#bfb7b1', 112: '#6874ac', 113: '#e5adc8', 115: '#c7d23c',
  116: '#55a5af', 118: '#b7d7d5', 119: '#a4bd47', 120: '#d9e4a7', 121: '#e7ac58', 123: '#d36f4c',
  124: '#923978', 125: '#eab892', 126: '#a5a5cb', 127: '#dcbe81', 128: '#ae7a59', 131: '#9ca3a8',
  133: '#d5733d', 134: '#d8dd56', 135: '#74869d', 136: '#877c90', 137: '#e09864', 138: '#958a73',
  140: '#203a56', 141: '#27462d', 143: '#cfe2f7', 145: '#7988a1', 147: '#957977', 148: '#575857',
  149: '#161d32', 150: '#ababab', 151: '#789082', 153: '#957977', 154: '#7b2e2f', 157: '#fff67b',
  158: '#e1a4c2', 168: '#756c62', 176: '#97695b', 178: '#b48455', 179: '#898788', 180: '#d7a94b',
  190: '#f9d62e', 191: '#e8ab2d', 192: '#694028', 193: '#cf6024', 194: '#a3a2a5', 195: '#4667a4',
  196: '#23478b', 198: '#8e4285', 199: '#635f62', 200: '#828a5d', 208: '#e5e4df', 209: '#b08e44',
  212: '#9fc3e9', 213: '#6c81b7', 216: '#904c2a', 217: '#7c5c46', 218: '#96709f', 219: '#6b629b',
  220: '#a7a9ce', 221: '#cd6298', 222: '#e4adc8', 223: '#dc9095', 224: '#f0d5a0', 225: '#ebb87f',
  226: '#fdea8d', 232: '#7dbbdd', 268: '#342b75', 301: '#506d54', 302: '#5b5d69', 303: '#0010b0',
  304: '#2c651d', 305: '#527cae', 306: '#335882', 307: '#102adc', 308: '#3d1585', 309: '#348e40',
  310: '#5b9a4c', 311: '#9fa1ac', 312: '#592259', 313: '#1f801d', 314: '#9fadc0', 315: '#0989cf',
  316: '#7b007b', 317: '#7c9c6b', 318: '#8aab85', 319: '#b9c4b1', 320: '#cacbd1', 321: '#a75e9b',
  322: '#7b2f7b', 323: '#94be81', 324: '#a8bd99', 325: '#dfdecf', 327: '#970000', 328: '#b1e5a6',
  329: '#98c2db', 330: '#ff98dc', 331: '#ff5959', 332: '#750000', 333: '#efB838', 334: '#f8d96d',
  335: '#e7e7ec', 336: '#c7d4e4', 337: '#ff9494', 338: '#be6862', 339: '#562424', 340: '#f1e7c7',
  341: '#fef3bb', 342: '#e0b2d0', 343: '#d490bd', 344: '#965555', 345: '#8f4c2a', 346: '#d3be96',
  347: '#e2f99a', 348: '#edeae2', 349: '#e9dada', 350: '#883e3e', 351: '#bc9b5d', 352: '#c7ac78',
  353: '#cab89b', 354: '#bbb3b2', 355: '#6c584b', 356: '#a0844f', 357: '#958988', 358: '#aba89e',
  359: '#af9483', 360: '#966766', 361: '#564236', 362: '#7e683f', 363: '#69665c', 364: '#5a4c42',
  365: '#6a3909', 1001: '#f8f8f8', 1002: '#cdcdcd', 1003: '#111111', 1004: '#ff0000',
  1005: '#ffb000', 1006: '#b480ff', 1007: '#a34b4b', 1008: '#c1be42', 1009: '#ffff00',
  1010: '#0000ff', 1011: '#002060', 1012: '#2154b9', 1013: '#04afec', 1014: '#aa5500',
  1015: '#aa00aa', 1016: '#ff66cc', 1017: '#ffaf00', 1018: '#12eed4', 1019: '#00ffff',
  1020: '#00ff00', 1021: '#3a7d15', 1022: '#7f8e64', 1023: '#8c5b9f', 1024: '#afddff',
  1025: '#ffc9c9', 1026: '#b1a7ff', 1027: '#9ff3e9', 1028: '#ccffcc', 1029: '#ffffcc',
  1030: '#ffcc99', 1031: '#6225d1', 1032: '#ff00bf',
};

// Standard 24 axis-aligned Roblox CFrame orientation matrices (orientId - 1)
const CFRAME_ORIENTATIONS = [
  [1,0,0, 0,1,0, 0,0,1], [1,0,0, 0,0,-1, 0,1,0], [1,0,0, 0,-1,0, 0,0,-1], [1,0,0, 0,0,1, 0,-1,0],
  [0,1,0, 1,0,0, 0,0,-1], [0,0,1, 1,0,0, 0,1,0], [0,-1,0, 1,0,0, 0,0,1], [0,0,-1, 1,0,0, 0,-1,0],
  [0,0,1, 0,1,0, -1,0,0], [0,1,0, 0,0,1, -1,0,0], [0,0,-1, 0,-1,0, -1,0,0], [0,-1,0, 0,0,-1, -1,0,0],
  [-1,0,0, 0,1,0, 0,0,-1], [-1,0,0, 0,0,1, 0,1,0], [-1,0,0, 0,-1,0, 0,0,1], [-1,0,0, 0,0,-1, 0,-1,0],
  [0,-1,0, -1,0,0, 0,0,-1], [0,0,-1, -1,0,0, 0,1,0], [0,1,0, -1,0,0, 0,0,1], [0,0,1, -1,0,0, 0,-1,0],
  [0,0,-1, 0,1,0, 1,0,0], [0,1,0, 0,0,-1, 1,0,0], [0,0,1, 0,-1,0, 1,0,0], [0,-1,0, 0,0,1, 1,0,0],
];

function colorToHex(r, g, b) {
  const clampByte = (v) => Math.max(0, Math.min(255, Math.round(v)));
  const hr = clampByte(r).toString(16).padStart(2, '0');
  const hg = clampByte(g).toString(16).padStart(2, '0');
  const hb = clampByte(b).toString(16).padStart(2, '0');
  return `#${hr}${hg}${hb}`;
}

function brickColorToHex(id) {
  return BRICK_COLORS[id] || '#a3a2a5';
}

function matrixToEulerYZX(r00, r01, r02, r10, r11, r12, r20, r21, r22) {
  const m = new THREE.Matrix4().set(
    r00, r01, r02, 0,
    r10, r11, r12, 0,
    r20, r21, r22, 0,
    0, 0, 0, 1
  );
  const e = new THREE.Euler().setFromRotationMatrix(m, 'XYZ');
  return [Number(e.x.toFixed(4)), Number(e.y.toFixed(4)), Number(e.z.toFixed(4))];
}

// Pure-JS LZ4 Block Decompressor for binary Roblox (.rbxl / .rbxm) chunks
function decompressLZ4Block(src, uncompLen) {
  const dst = new Uint8Array(uncompLen);
  let sp = 0;
  let dp = 0;
  while (sp < src.length && dp < uncompLen) {
    const token = src[sp++];
    let litLen = token >>> 4;
    if (litLen === 15) {
      let b;
      do {
        b = src[sp++];
        litLen += b;
      } while (b === 255 && sp < src.length);
    }
    for (let i = 0; i < litLen && sp < src.length && dp < uncompLen; i++) {
      dst[dp++] = src[sp++];
    }
    if (sp >= src.length || dp >= uncompLen) break;
    const offset = src[sp++] | (src[sp++] << 8);
    if (offset === 0) break;
    let matchLen = (token & 0x0f) + 4;
    if (matchLen === 19) {
      let b;
      do {
        b = src[sp++];
        matchLen += b;
      } while (b === 255 && sp < src.length);
    }
    let mp = dp - offset;
    for (let i = 0; i < matchLen && dp < uncompLen; i++) {
      dst[dp++] = dst[mp++];
    }
  }
  return dst;
}

class BinReader {
  constructor(bytes) {
    this.b = bytes;
    this.v = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    this.p = 0;
  }
  u8() { return this.b[this.p++]; }
  u16LE() { const val = this.v.getUint16(this.p, true); this.p += 2; return val; }
  u32LE() { const val = this.v.getUint32(this.p, true); this.p += 4; return val; }
  i32LE() { const val = this.v.getInt32(this.p, true); this.p += 4; return val; }
  f32LE() { const val = this.v.getFloat32(this.p, true); this.p += 4; return val; }
  str() {
    const len = this.u32LE();
    const slice = this.b.subarray(this.p, this.p + len);
    this.p += len;
    return new TextDecoder('utf-8', { fatal: false }).decode(slice);
  }
  interleavedU32(count) {
    const out = new Uint32Array(count);
    const start = this.p;
    for (let i = 0; i < count; i++) {
      out[i] =
        ((this.b[start + i] << 24) >>> 0) |
        (this.b[start + count + i] << 16) |
        (this.b[start + count * 2 + i] << 8) |
        this.b[start + count * 3 + i];
    }
    this.p += count * 4;
    return out;
  }
  interleavedI32(count) {
    const raw = this.interleavedU32(count);
    const out = new Int32Array(count);
    for (let i = 0; i < count; i++) {
      const u = raw[i];
      out[i] = (u >>> 1) ^ -(u & 1);
    }
    return out;
  }
  referents(count) {
    const deltas = this.interleavedI32(count);
    const out = new Int32Array(count);
    let acc = 0;
    for (let i = 0; i < count; i++) {
      acc += deltas[i];
      out[i] = acc;
    }
    return out;
  }
  robloxF32Array(count) {
    const raw = this.interleavedU32(count);
    const out = new Float32Array(count);
    const tmp = new DataView(new ArrayBuffer(4));
    for (let i = 0; i < count; i++) {
      const u = raw[i];
      const ieee = ((u >>> 1) | ((u & 1) << 31)) >>> 0;
      tmp.setUint32(0, ieee, false);
      out[i] = tmp.getFloat32(0, false);
    }
    return out;
  }
}

function parseBinaryRoblox(bytes, filename) {
  const reader = new BinReader(bytes);
  reader.p = 14; // skip '<roblox!\x89\xff\r\n\x1a\n'
  reader.u16LE(); // version
  const classCount = reader.i32LE();
  const instanceCount = reader.i32LE();
  reader.p += 8; // reserved

  const classes = new Map();
  const instances = new Map(); // ref -> { ref, className, props, children, parentRef }

  while (reader.p + 16 <= bytes.length) {
    const tag = String.fromCharCode(bytes[reader.p], bytes[reader.p + 1], bytes[reader.p + 2], bytes[reader.p + 3]);
    reader.p += 4;
    const compLen = reader.u32LE();
    const uncompLen = reader.u32LE();
    reader.u32LE(); // reserved

    const rawSlice = bytes.subarray(reader.p, reader.p + (compLen > 0 ? compLen : uncompLen));
    reader.p += compLen > 0 ? compLen : uncompLen;

    if (tag.startsWith('END')) break;

    let payload = rawSlice;
    if (compLen > 0) {
      if (rawSlice[0] === 0x28 && rawSlice[1] === 0xb5 && rawSlice[2] === 0x2f && rawSlice[3] === 0xfd) {
        throw new Error('This binary .rbxl uses Zstd compression. In Roblox Studio, use File -> Save to File As -> "Roblox XML Place Files (*.rbxlx)" and upload the .rbxlx (or uncompressed/LZ4 .rbxl)!',);
      }
      payload = decompressLZ4Block(rawSlice, uncompLen);
    }

    const cr = new BinReader(payload);
    if (tag === 'INST') {
      const classIdx = cr.u32LE();
      const className = cr.str();
      const isService = cr.u8();
      const count = cr.u32LE();
      const refs = cr.referents(count);
      const list = [];
      for (let i = 0; i < count; i++) {
        const inst = { ref: refs[i], className, isService: Boolean(isService), props: {}, children: [], parentRef: -1 };
        instances.set(refs[i], inst);
        list.push(inst);
      }
      classes.set(classIdx, { className, list });
    } else if (tag === 'PROP') {
      const classIdx = cr.u32LE();
      const propName = cr.str();
      const typeId = cr.u8();
      const cls = classes.get(classIdx);
      if (!cls) continue;
      const N = cls.list.length;
      const wanted = [
        'Name', 'Size', 'size', 'CFrame', 'Color3uint8', 'Color', 'BrickColor',
        'Transparency', 'Shape', 'shape', 'CanCollide', 'Brightness', 'Range',
        'ActionText', 'ObjectText', 'Source',
      ].includes(propName);

      if (!wanted) continue;

      try {
        if (typeId === 0x01) {
          for (let i = 0; i < N; i++) cls.list[i].props[propName] = cr.str();
        } else if (typeId === 0x02) {
          for (let i = 0; i < N; i++) cls.list[i].props[propName] = cr.u8() !== 0;
        } else if (typeId === 0x03) {
          const arr = cr.interleavedI32(N);
          for (let i = 0; i < N; i++) cls.list[i].props[propName] = arr[i];
        } else if (typeId === 0x04) {
          const arr = cr.robloxF32Array(N);
          for (let i = 0; i < N; i++) cls.list[i].props[propName] = arr[i];
        } else if (typeId === 0x0b) {
          const arr = cr.interleavedU32(N);
          for (let i = 0; i < N; i++) cls.list[i].props[propName] = arr[i];
        } else if (typeId === 0x0c) {
          const rA = cr.robloxF32Array(N);
          const gA = cr.robloxF32Array(N);
          const bA = cr.robloxF32Array(N);
          for (let i = 0; i < N; i++) {
            cls.list[i].props[propName] = colorToHex(rA[i] * 255, gA[i] * 255, bA[i] * 255);
          }
        } else if (typeId === 0x0e) {
          const xA = cr.robloxF32Array(N);
          const yA = cr.robloxF32Array(N);
          const zA = cr.robloxF32Array(N);
          for (let i = 0; i < N; i++) cls.list[i].props[propName] = [xA[i], yA[i], zA[i]];
        } else if (typeId === 0x10) {
          const rots = [];
          for (let i = 0; i < N; i++) {
            const oid = cr.u8();
            if (oid === 0) {
              rots.push([
                cr.f32LE(), cr.f32LE(), cr.f32LE(),
                cr.f32LE(), cr.f32LE(), cr.f32LE(),
                cr.f32LE(), cr.f32LE(), cr.f32LE(),
              ]);
            } else {
              rots.push(CFRAME_ORIENTATIONS[(oid - 1) % 24] || CFRAME_ORIENTATIONS[0]);
            }
          }
          const px = cr.robloxF32Array(N);
          const py = cr.robloxF32Array(N);
          const pz = cr.robloxF32Array(N);
          for (let i = 0; i < N; i++) {
            const rm = rots[i];
            cls.list[i].props[propName] = {
              pos: [px[i], py[i], pz[i]],
              rot: matrixToEulerYZX(rm[0], rm[1], rm[2], rm[3], rm[4], rm[5], rm[6], rm[7], rm[8]),
            };
          }
        } else if (typeId === 0x12) {
          const arr = cr.interleavedU32(N);
          for (let i = 0; i < N; i++) cls.list[i].props[propName] = arr[i];
        } else if (typeId === 0x1a) {
          const rB = cr.b.subarray(cr.p, cr.p + N);
          const gB = cr.b.subarray(cr.p + N, cr.p + N * 2);
          const bB = cr.b.subarray(cr.p + N * 2, cr.p + N * 3);
          for (let i = 0; i < N; i++) {
            cls.list[i].props[propName] = colorToHex(rB[i], gB[i], bB[i]);
          }
        }
      } catch {
        // Ignore individual exotic property variants
      }
    } else if (tag === 'PRNT') {
      cr.u8(); // version
      const count = cr.u32LE();
      const children = cr.referents(count);
      const parents = cr.referents(count);
      for (let i = 0; i < count; i++) {
        const ch = instances.get(children[i]);
        const pa = instances.get(parents[i]);
        if (ch) {
          ch.parentRef = parents[i];
          if (pa) pa.children.push(ch);
        }
      }
    }
  }

  return buildImportedSpecFromTree(Array.from(instances.values()), filename, classCount || instanceCount);
}

function parseXmlRoblox(xmlText, filename) {
  const parser = new DOMParser();
  const doc = parser.parseFromString(xmlText, 'text/xml');
  const root = doc.querySelector('roblox');
  if (!root) {
    throw new Error('Invalid Roblox XML file: missing <roblox> root tag.');
  }

  const allInstances = [];
  let nextRef = 1;

  function readFloatTag(parent, tag) {
    const el = Array.from(parent.children).find((c) => c.tagName === tag);
    return el ? Number(el.textContent) || 0 : 0;
  }

  function walkItem(itemEl, parentRef) {
    const ref = nextRef++;
    const className = itemEl.getAttribute('class') || 'Instance';
    const inst = { ref, className, isService: false, props: {}, children: [], parentRef };

    for (const ch of Array.from(itemEl.children)) {
      if (ch.tagName === 'Properties') {
        for (const p of Array.from(ch.children)) {
          const pname = p.getAttribute('name') || '';
          const tag = p.tagName;
          if (tag === 'string' || tag === 'ProtectedString') {
            inst.props[pname] = p.textContent || '';
          } else if (tag === 'bool') {
            inst.props[pname] = p.textContent.trim().toLowerCase() === 'true';
          } else if (tag === 'float' || tag === 'double') {
            inst.props[pname] = Number(p.textContent) || 0;
          } else if (tag === 'int' || tag === 'int64' || tag === 'token') {
            inst.props[pname] = Number(p.textContent) || 0;
          } else if (tag === 'Color3uint8') {
            const val = Number(p.textContent) >>> 0;
            inst.props[pname] = colorToHex((val >>> 16) & 255, (val >>> 8) & 255, val & 255);
          } else if (tag === 'Color3') {
            const r = readFloatTag(p, 'R');
            const g = readFloatTag(p, 'G');
            const b = readFloatTag(p, 'B');
            inst.props[pname] = colorToHex(r > 1 ? r : r * 255, g > 1 ? g : g * 255, b > 1 ? b : b * 255);
          } else if (tag === 'Vector3') {
            inst.props[pname] = [readFloatTag(p, 'X'), readFloatTag(p, 'Y'), readFloatTag(p, 'Z')];
          } else if (tag === 'CoordinateFrame') {
            const x = readFloatTag(p, 'X');
            const y = readFloatTag(p, 'Y');
            const z = readFloatTag(p, 'Z');
            const r00 = readFloatTag(p, 'R00'); const r01 = readFloatTag(p, 'R01'); const r02 = readFloatTag(p, 'R02');
            const r10 = readFloatTag(p, 'R10'); const r11 = readFloatTag(p, 'R11'); const r12 = readFloatTag(p, 'R12');
            const r20 = readFloatTag(p, 'R20'); const r21 = readFloatTag(p, 'R21'); const r22 = readFloatTag(p, 'R22');
            const detCheck = Math.abs(r00) + Math.abs(r11) + Math.abs(r22);
            inst.props[pname] = {
              pos: [x, y, z],
              rot: detCheck > 0.001 ? matrixToEulerYZX(r00, r01, r02, r10, r11, r12, r20, r21, r22) : [0, 0, 0],
            };
          }
        }
      } else if (ch.tagName === 'Item') {
        const childInst = walkItem(ch, ref);
        inst.children.push(childInst);
      }
    }

    allInstances.push(inst);
    return inst;
  }

  for (const ch of Array.from(root.children)) {
    if (ch.tagName === 'Item') walkItem(ch, -1);
  }

  return buildImportedSpecFromTree(allInstances, filename);
}

function resolveInstColor(props) {
  if (typeof props.Color3uint8 === 'string') return props.Color3uint8;
  if (typeof props.Color === 'string') return props.Color;
  if (typeof props.BrickColor === 'number') return brickColorToHex(props.BrickColor);
  return '#a3a2a5';
}

function buildImportedSpecFromTree(instances, filename) {
  const partClasses = new Set([
    'Part', 'WedgePart', 'CornerWedgePart', 'TrussPart',
    'SpawnLocation', 'Seat', 'VehicleSeat', 'MeshPart', 'UnionOperation',
  ]);

  const rawParts = [];
  const rawLights = [];
  const rawPrompts = [];
  let spawnCandidate = null;
  let minY = 999999;

  for (const inst of instances) {
    if (!partClasses.has(inst.className)) continue;
    const cf = inst.props.CFrame || { pos: [0, 0, 0], rot: [0, 0, 0] };
    const size = inst.props.size || inst.props.Size || [4, 1, 2];
    const [sx, sy, sz] = size.map((v) => Math.max(0.2, Number(v) || 1));
    const [px, py, pz] = cf.pos.map((v) => Number(v) || 0);
    const transp = Number(inst.props.Transparency) || 0;
    if (transp >= 0.99 && inst.className !== 'SpawnLocation') continue;

    const name = String(inst.props.Name || inst.className);
    const low = name.toLowerCase();
    const childScriptsText = (inst.children || [])
      .filter((c) => c.className === 'Script' || c.className === 'LocalScript')
      .map((c) => `${c.props.Name || ''} ${c.props.Source || ''}`)
      .join(' ')
      .toLowerCase();

    const isHazard =
      /kill|lava|acid|laser|spike|hazard|death/.test(low) ||
      /takedamage|health\s*=\s*0|breakjoints/.test(childScriptsText);
    const isBounce = /bounce|jump|trampoline|spring/.test(low);
    const isBoost = /speed|boost|conveyor/.test(low);
    const isCheckpoint = /checkpoint|stage|win|finish|trophy/.test(low) || inst.className === 'SpawnLocation';
    const isWater = /\bwater\b|river|pool|ocean/.test(low) && transp > 0.1;

    minY = Math.min(minY, py - sy / 2);

    const partObj = {
      name,
      cls: inst.className,
      pos: [px, py, pz],
      size: [sx, sy, sz],
      rot: cf.rot || [0, 0, 0],
      color: resolveInstColor(inst.props),
      transparency: transp,
      shape: Number(inst.props.Shape ?? inst.props.shape ?? 1),
      canCollide: inst.props.CanCollide !== false,
      isSeat: inst.className === 'Seat' || inst.className === 'VehicleSeat',
      isSpawn: inst.className === 'SpawnLocation',
      isHazard,
      isBounce,
      isBoost,
      isCheckpoint,
      isWater,
    };

    if (inst.className === 'SpawnLocation' && !spawnCandidate) {
      spawnCandidate = [px, py + sy / 2, pz];
    }

    // Collect attached Lights & ProximityPrompt / ClickDetector children!
    for (const ch of inst.children || []) {
      if (ch.className === 'PointLight' || ch.className === 'SpotLight') {
        rawLights.push({
          pos: [px, py, pz],
          color: typeof ch.props.Color === 'string' ? ch.props.Color : '#ffe8c2',
          intensity: Math.min(4, Math.max(0.5, Number(ch.props.Brightness) || 1.5)),
          range: Math.min(35, Math.max(4, (Number(ch.props.Range) || 12) * ROBLOX_SCALE)),
        });
      } else if (ch.className === 'ProximityPrompt' || ch.className === 'ClickDetector') {
        rawPrompts.push({
          pos: [px, py, pz],
          label: String(ch.props.ActionText || ch.props.ObjectText || `Interact with ${name}`).slice(0, 32),
        });
      }
    }

    rawParts.push(partObj);
  }

  if (rawParts.length === 0) {
    throw new Error('No 3D Roblox Parts found inside this file.');
  }

  // Center XZ around average of active non-baseplate parts & anchor base near y=0
  const anchorParts = rawParts.filter((p) => p.size[0] < 300 && p.size[2] < 300);
  const srcList = anchorParts.length > 0 ? anchorParts : rawParts;
  let sumX = 0;
  let sumZ = 0;
  for (const p of srcList) {
    sumX += p.pos[0];
    sumZ += p.pos[2];
  }
  const cx = sumX / srcList.length;
  const cz = sumZ / srcList.length;
  const yOffset = Number.isFinite(minY) && minY < 99999 ? -minY : 0;

  const capParts = rawParts.slice(0, 10000).map((p) => ({
    ...p,
    pos: [
      Number(((p.pos[0] - cx) * ROBLOX_SCALE).toFixed(3)),
      Number(((p.pos[1] + yOffset) * ROBLOX_SCALE).toFixed(3)),
      Number(((p.pos[2] - cz) * ROBLOX_SCALE).toFixed(3)),
    ],
    size: [
      Number((Math.min(180, p.size[0]) * ROBLOX_SCALE).toFixed(3)),
      Number((Math.min(120, p.size[1]) * ROBLOX_SCALE).toFixed(3)),
      Number((Math.min(180, p.size[2]) * ROBLOX_SCALE).toFixed(3)),
    ],
  }));

  const spawn = spawnCandidate
    ? [
        Number(((spawnCandidate[0] - cx) * ROBLOX_SCALE).toFixed(2)),
        Number(((spawnCandidate[1] + yOffset) * ROBLOX_SCALE + 0.1).toFixed(2)),
        Number(((spawnCandidate[2] - cz) * ROBLOX_SCALE).toFixed(2)),
      ]
    : [0, 1.5, 4];

  const lights = rawLights.slice(0, 24).map((l) => ({
    ...l,
    pos: [
      Number(((l.pos[0] - cx) * ROBLOX_SCALE).toFixed(2)),
      Number(((l.pos[1] + yOffset) * ROBLOX_SCALE).toFixed(2)),
      Number(((l.pos[2] - cz) * ROBLOX_SCALE).toFixed(2)),
    ],
  }));

  const prompts = rawPrompts.slice(0, 40).map((pr) => ({
    ...pr,
    pos: [
      Number(((pr.pos[0] - cx) * ROBLOX_SCALE).toFixed(2)),
      Number(((pr.pos[1] + yOffset) * ROBLOX_SCALE).toFixed(2)),
      Number(((pr.pos[2] - cz) * ROBLOX_SCALE).toFixed(2)),
    ],
  }));

  const cleanName = String(filename || 'Roblox Place')
    .replace(/\.(rbxlx|rbxl|rbxmx|rbxm|rblx|rbx)$/i, '')
    .trim()
    .slice(0, 34) || 'Roblox Place';

  return {
    format: 'roblox_v1',
    id: null,
    name: cleanName,
    skyPreset: 'sakura',
    spawn,
    parts: capParts,
    lights,
    prompts,
    isPublic: false,
  };
}

export async function parseRobloxUpload(file) {
  if (file && file.size > MAX_ROBLOX_UPLOAD_BYTES) {
    throw new Error('Roblox file exceeds the 1000 MB upload limit!');
  }
  const buf = await file.arrayBuffer();
  const bytes = new Uint8Array(buf);
  const magic = String.fromCharCode(...bytes.subarray(0, 8));
  if (magic === '<roblox!') {
    return parseBinaryRoblox(bytes, file.name);
  }
  const text = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
  return parseXmlRoblox(text, file.name);
}

let cachedStudTex = null;
function getRobloxStudTexture() {
  if (cachedStudTex) return cachedStudTex;
  const c = document.createElement('canvas');
  c.width = 64;
  c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, 64, 64);
  ctx.fillStyle = 'rgba(0,0,0,0.06)';
  ctx.beginPath();
  ctx.arc(16, 16, 8, 0, Math.PI * 2);
  ctx.arc(48, 16, 8, 0, Math.PI * 2);
  ctx.arc(16, 48, 8, 0, Math.PI * 2);
  ctx.arc(48, 48, 8, 0, Math.PI * 2);
  ctx.fill();
  const tex = new THREE.CanvasTexture(c);
  tex.colorSpace = THREE.SRGBColorSpace;
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  cachedStudTex = tex;
  return tex;
}

function createWedgeGeometry(w, h, d) {
  const hw = w / 2;
  const hh = h / 2;
  const hd = d / 2;
  const pos = new Float32Array([
    // Left (-X)
    -hw, -hh, -hd,  -hw, -hh, hd,  -hw, hh, hd,
    // Right (+X)
    hw, -hh, -hd,   hw, hh, hd,    hw, -hh, hd,
    // Back (+Z)
    -hw, -hh, hd,   hw, -hh, hd,   hw, hh, hd,
    -hw, -hh, hd,   hw, hh, hd,   -hw, hh, hd,
    // Bottom (-Y)
    -hw, -hh, -hd,  hw, -hh, -hd,  hw, -hh, hd,
    -hw, -hh, -hd,  hw, -hh, hd,  -hw, -hh, hd,
    // Sloped Top (-Z,-Y -> +Z,+Y)
    -hw, -hh, -hd,  hw, hh, hd,    hw, -hh, -hd,
    -hw, -hh, -hd, -hw, hh, hd,    hw, hh, hd,
  ]);
  const uv = new Float32Array([
    0,0, 1,0, 1,1,  0,0, 1,1, 1,0,
    0,0, 1,0, 1,1,  0,0, 1,1, 0,1,
    0,0, 1,0, 1,1,  0,0, 1,1, 0,1,
    0,0, 1,1, 1,0,  0,0, 0,1, 1,1,
  ]);
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.BufferAttribute(pos, 3));
  g.setAttribute('uv', new THREE.BufferAttribute(uv, 2));
  g.computeVertexNormals();
  return g;
}

export function buildRobloxPlace(scene, spec) {
  const group = new THREE.Group();
  group.name = `RobloxPlace_${spec.name || 'Imported'}`;
  scene.add(group);

  const seats = [];
  const colliders = [];
  const boxColliders = [];
  const platforms = [];
  const actionZones = [];
  const animatedObjects = [];
  const matCache = new Map();
  const studTex = getRobloxStudTexture();

  let minX = -38;
  let maxX = 38;
  let minZ = -38;
  let maxZ = 38;
  let lowestPartY = 0;

  function getMat(color, transp, isEmissive, isWater) {
    const key = `${color}_${transp.toFixed(2)}_${isEmissive ? 1 : 0}_${isWater ? 1 : 0}`;
    if (matCache.has(key)) return matCache.get(key);
    let m;
    if (isWater) {
      m = new THREE.MeshPhysicalMaterial({ color, transparent: true, opacity: 0.72, roughness: 0.1 });
    } else if (isEmissive) {
      m = new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 1.15, roughness: 0.3 });
    } else {
      m = new THREE.MeshStandardMaterial({
        color,
        map: studTex,
        transparent: transp > 0.02,
        opacity: Math.max(0.05, 1 - transp),
        roughness: 0.45,
        metalness: 0.05,
      });
    }
    matCache.set(key, m);
    return m;
  }

  let checkpointCounter = 1;

  for (let i = 0; i < (spec.parts || []).length; i++) {
    const p = spec.parts[i];
    const [w, h, d] = p.size;
    const [x, y, z] = p.pos;
    const [rx, ry, rz] = p.rot || [0, 0, 0];

    minX = Math.min(minX, x - w / 2 - 4);
    maxX = Math.max(maxX, x + w / 2 + 4);
    minZ = Math.min(minZ, z - d / 2 - 4);
    maxZ = Math.max(maxZ, z + d / 2 + 4);
    lowestPartY = Math.min(lowestPartY, y - h / 2);

    let geo;
    if (p.cls === 'WedgePart') {
      geo = createWedgeGeometry(w, h, d);
    } else if (p.shape === 0) {
      geo = new THREE.SphereGeometry(Math.max(w, h, d) / 2, 16, 12);
    } else if (p.shape === 2) {
      geo = new THREE.CylinderGeometry(h / 2, h / 2, w, 16);
      geo.rotateZ(Math.PI / 2);
    } else {
      geo = new THREE.BoxGeometry(w, h, d);
    }

    const material = getMat(p.color, p.transparency || 0, p.isHazard || p.isBounce || p.isBoost, p.isWater);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(x, y, z);
    mesh.rotation.set(rx, ry, rz);
    mesh.castShadow = h < 15;
    mesh.receiveShadow = true;
    group.add(mesh);

    const topY = y + h / 2;
    const botY = y - h / 2;

    if (p.cls === 'WedgePart' && p.canCollide !== false) {
      // Split Roblox WedgePart slope into 4 smooth walkable staircase steps along local Z
      const steps = 4;
      for (let s = 0; s < steps; s++) {
        const frac = (s + 1) / steps;
        const localZ = ((s + 0.5) / steps - 0.5) * d;
        const wx = x + localZ * Math.sin(ry);
        const wz = z + localZ * Math.cos(ry);
        platforms.push({
          x: wx,
          y: botY + h * frac,
          z: wz,
          hw: w / 2,
          hd: d / (steps * 2),
          rotY: ry,
          active: true,
        });
      }
      continue;
    }

    if (p.canCollide !== false && !p.isWater) {
      const mostlyFlat = Math.abs(rx) < 0.28 && Math.abs(rz) < 0.28;
      if (mostlyFlat) {
        platforms.push({
          x,
          y: topY,
          z,
          hw: w / 2,
          hd: d / 2,
          rotY: ry,
          active: true,
          hazard: p.isHazard,
          bounce: p.isBounce,
          bounceVel: 11.8,
          boost: p.isBoost,
          checkpointIndex: p.isCheckpoint && !p.isSpawn ? checkpointCounter++ : null,
          isFinish: /finish|win|trophy/.test(p.name.toLowerCase()),
        });
      }
      // Solid wall collider when thicker/taller than a walkable step
      if (h > 0.72 && !p.isSeat && !p.isHazard && !p.isBounce && !p.isBoost) {
        boxColliders.push({
          x,
          z,
          bottomY: botY,
          topY,
          hw: w / 2,
          hd: d / 2,
          rotY: ry,
        });
      }
    }

    if (p.isSeat) {
      seats.push({
        id: `rbx-seat-${i}`,
        label: p.name || 'Roblox Seat',
        seatPos: new THREE.Vector3(x, topY, z),
        facingAngle: ry + Math.PI,
        mesh,
        baseScale: new THREE.Vector3(1, 1, 1),
      });
    }
  }

  for (const l of spec.lights || []) {
    const pl = new THREE.PointLight(l.color || '#ffe8c2', l.intensity || 1.5, l.range || 16, 1.4);
    pl.position.set(l.pos[0], l.pos[1], l.pos[2]);
    group.add(pl);
  }

  for (let i = 0; i < (spec.prompts || []).length; i++) {
    const pr = spec.prompts[i];
    const orb = new THREE.Mesh(
      new THREE.RingGeometry(0.65, 0.85, 20),
      new THREE.MeshBasicMaterial({ color: '#ff5eb8', side: THREE.DoubleSide })
    );
    orb.rotation.x = -Math.PI / 2;
    orb.position.set(pr.pos[0], pr.pos[1] + 0.08, pr.pos[2]);
    group.add(orb);
    actionZones.push({
      id: `rbx-prompt-${i}`,
      x: pr.pos[0],
      z: pr.pos[2],
      radius: 3.0,
      kind: 'stargaze',
      label: pr.label || 'Interact',
      cooldownSec: 5,
      lastUsedAt: -999999,
      onTrigger: () => ({
        toast: `✨ Triggered "${pr.label}"! (+2 ★)`,
        rewardStars: 2,
        pose: true,
        sfx: 'checkpoint',
      }),
    });
  }

  const spawn = Array.isArray(spec.spawn) ? spec.spawn : [0, 1.5, 4];
  let activeCheckpointPos = [...spawn];
  const reachedCheckpoints = new Set();

  const clampedBounds = {
    minX: Math.max(-140, minX),
    maxX: Math.min(140, maxX),
    minZ: Math.max(-140, minZ),
    maxZ: Math.min(140, maxZ),
  };

  return {
    group,
    isHouse: false,
    isObby: false,
    isOutdoor: true,
    isRobloxPlace: true,
    placeSpec: spec,
    spawnPos: activeCheckpointPos,
    seats,
    colliders,
    boxColliders,
    platforms,
    fishingSpots: [],
    groceryZones: [],
    apartmentZones: [],
    actionZones,
    fallResetY: Math.min(-10, lowestPartY - 8),
    onBounce: null,
    onBoost: null,
    onHazard: null,
    onFall: null,
    onCheckpoint: null,
    getCheckpointPos: () => activeCheckpointPos,
    setCheckpointPos: (pos) => { activeCheckpointPos = pos; },
    markCheckpoint: (idx) => {
      if (reachedCheckpoints.has(idx)) return false;
      reachedCheckpoints.add(idx);
      return true;
    },
    bounds: clampedBounds,
    photoBoothCenter: new THREE.Vector3(spawn[0], spawn[1], spawn[2]),
    update(elapsed) {
      for (const fn of animatedObjects) fn(elapsed);
    },
    dispose() {
      scene.remove(group);
    },
  };
}
