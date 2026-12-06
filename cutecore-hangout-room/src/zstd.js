/**
 * Lightweight pure-JS RFC 8878 Zstandard (Zstd) decompressor.
 * Supports Raw, RLE, and Compressed Zstd blocks (Huffman literals + FSE sequences)
 * for decoding modern binary Roblox (.rbxl / .rbxm / .rblx) chunks in the browser.
 */

const LL_DIST = [
  4, 3, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 2, 1, 1, 1,
  2, 2, 2, 2, 2, 2, 2, 2, 2, 3, 2, 1, 1, 1, 1, 1,
  -1, -1, -1, -1,
];
const ML_DIST = [
  1, 4, 3, 2, 2, 2, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, 1, -1, -1,
  -1, -1, -1, -1, -1,
];
const OF_DIST = [
  1, 1, 1, 1, 1, 1, 2, 2, 2, 1, 1, 1, 1, 1, 1, 1,
  1, 1, 1, 1, 1, 1, 1, 1, -1, -1, -1, -1, -1,
];

const LL_BITS = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  1, 1, 1, 1, 2, 2, 3, 3, 4, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
];
const LL_BASE = [
  0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15,
  16, 18, 20, 22, 24, 28, 32, 40, 48, 64, 128, 256, 512, 1024, 2048, 4096, 8192, 16384, 32768, 65536,
];

const ML_BITS = [
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0,
  1, 1, 1, 1, 2, 2, 3, 3, 4, 4, 5, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16,
];
const ML_BASE = [
  3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18,
  19, 20, 21, 22, 23, 24, 25, 26, 27, 28, 29, 30, 31, 32, 33, 34,
  35, 37, 39, 41, 43, 47, 51, 59, 67, 83, 99, 131, 259, 515, 1027, 2051, 4099, 8195, 16387, 32771, 65539,
];

function buildFseTable(norm, tableLog) {
  const size = 1 << tableLog;
  const symbol = new Uint8Array(size);
  const numBits = new Uint8Array(size);
  const newStateBase = new Uint16Array(size);
  const nextState = new Int32Array(norm.length);

  let highThreshold = size;
  for (let s = 0; s < norm.length; s++) {
    if (norm[s] === -1) {
      symbol[--highThreshold] = s;
      nextState[s] = 1;
    } else {
      nextState[s] = norm[s];
    }
  }

  let pos = 0;
  const step = (size >>> 1) + (size >>> 3) + 3;
  const mask = size - 1;
  for (let s = 0; s < norm.length; s++) {
    for (let i = 0; i < norm[s]; i++) {
      symbol[pos] = s;
      do {
        pos = (pos + step) & mask;
      } while (pos >= highThreshold);
    }
  }

  for (let i = 0; i < size; i++) {
    const s = symbol[i];
    const occ = nextState[s]++;
    const bits = tableLog - (31 - Math.clz32(occ));
    numBits[i] = bits;
    newStateBase[i] = (occ << bits) - size;
  }

  return { tableLog, symbol, numBits, newStateBase, isRle: false };
}

function makeRleFseTable(sym) {
  return {
    isRle: true,
    rleSym: sym,
    tableLog: 0,
    symbol: new Uint8Array([sym]),
    numBits: new Uint8Array([0]),
    newStateBase: new Uint16Array([0]),
  };
}

const DEFAULT_LL_TABLE = buildFseTable(LL_DIST, 6);
const DEFAULT_ML_TABLE = buildFseTable(ML_DIST, 6);
const DEFAULT_OF_TABLE = buildFseTable(OF_DIST, 5);

// Forward LSB bitstream reader for FSE NCount headers
class ForwardBitReader {
  constructor(src, start, end) {
    this.src = src;
    this.pos = start;
    this.end = end;
    this.bitBuf = 0;
    this.bitCount = 0;
  }
  ensure(n) {
    while (this.bitCount < n && this.pos < this.end) {
      this.bitBuf |= this.src[this.pos++] << this.bitCount;
      this.bitCount += 8;
    }
  }
  peek(n) {
    if (n === 0) return 0;
    this.ensure(n);
    return this.bitBuf & ((1 << n) - 1);
  }
  consume(n) {
    this.bitBuf >>>= n;
    this.bitCount = Math.max(0, this.bitCount - n);
  }
  read(n) {
    const v = this.peek(n);
    this.consume(n);
    return v;
  }
  bytesConsumed() {
    return this.pos - Math.floor(this.bitCount / 8);
  }
}

// Backward MSB bitstream reader used by Huffman streams and FSE sequence streams
class ReverseBitReader {
  constructor(src, start, end) {
    this.src = src;
    this.start = start;
    this.bytePos = end - 1;
    if (end <= start) throw new Error('Empty reverse bitstream');
    const lastByte = src[this.bytePos];
    if (lastByte === 0) throw new Error('Invalid reverse bitstream padding');
    const highestBit = 31 - Math.clz32(lastByte);
    this.bitContainer = lastByte & ((1 << highestBit) - 1);
    this.bitCount = highestBit;
  }
  reload() {
    while (this.bitCount <= 24 && this.bytePos > this.start) {
      this.bytePos--;
      this.bitContainer = (this.bitContainer << 8) | this.src[this.bytePos];
      this.bitCount += 8;
    }
  }
  readBits(n) {
    if (n === 0) return 0;
    this.reload();
    if (n > this.bitCount) {
      const avail = this.bitCount;
      const val = avail > 0 ? (this.bitContainer & ((1 << avail) - 1)) << (n - avail) : 0;
      this.bitContainer = 0;
      this.bitCount = 0;
      return val;
    }
    this.bitCount -= n;
    const val = (this.bitContainer >>> this.bitCount) & ((1 << n) - 1);
    this.bitContainer &= (1 << this.bitCount) - 1;
    return val;
  }
  peekBits(n) {
    if (n === 0) return 0;
    this.reload();
    if (this.bitCount >= n) {
      return (this.bitContainer >>> (this.bitCount - n)) & ((1 << n) - 1);
    }
    return (this.bitContainer << (n - this.bitCount)) & ((1 << n) - 1);
  }
  skipBits(n) {
    this.reload();
    if (n <= this.bitCount) {
      this.bitCount -= n;
      this.bitContainer &= (1 << this.bitCount) - 1;
    } else {
      this.bitCount = 0;
      this.bitContainer = 0;
    }
  }
  done() {
    return this.bytePos <= this.start && this.bitCount === 0;
  }
}

function readFseNCountTable(src, start, end, maxSym) {
  const br = new ForwardBitReader(src, start, end);
  const accuracyLog = br.read(4) + 5;
  const remainingTarget = 1 << accuracyLog;
  let remaining = remainingTarget + 1;
  let threshold = 1 << accuracyLog;
  let nbBits = accuracyLog + 1;

  const norm = [];
  let previous0 = false;
  while (remaining > 1 && norm.length <= maxSym) {
    if (previous0) {
      let repeats = 0;
      while (true) {
        const extra = br.read(2);
        repeats += extra;
        if (extra !== 3) break;
      }
      for (let i = 0; i < repeats && norm.length <= maxSym; i++) norm.push(0);
    }
    const maxVal = (2 * threshold - 1) - remaining;
    let val = br.peek(nbBits - 1);
    if (val < maxVal) {
      br.consume(nbBits - 1);
    } else {
      val = br.read(nbBits);
      if (val >= threshold) val -= maxVal;
    }
    const freq = val - 1;
    remaining -= freq < 0 ? -freq : freq;
    norm.push(freq);
    previous0 = freq === 0;
    while (remaining < threshold) {
      nbBits--;
      threshold >>>= 1;
    }
  }
  const bytesRead = br.bytesConsumed() - start;
  return { table: buildFseTable(norm, accuracyLog), bytesRead };
}

function buildHuffmanDecoder(weights) {
  const numSyms = weights.length;
  let weightSum = 0;
  for (let i = 0; i < numSyms; i++) {
    if (weights[i] > 0) weightSum += 1 << (weights[i] - 1);
  }
  const maxBits = (31 - Math.clz32(weightSum)) + 1;
  const lastWeightBits = 31 - Math.clz32((1 << maxBits) - weightSum) + 1;

  const numBits = new Uint8Array(numSyms + 1);
  for (let i = 0; i < numSyms; i++) {
    numBits[i] = weights[i] > 0 ? maxBits + 1 - weights[i] : 0;
  }
  numBits[numSyms] = maxBits + 1 - lastWeightBits;

  const tableSize = 1 << maxBits;
  const symbols = new Uint8Array(tableSize);
  const symBits = new Uint8Array(tableSize);

  const bitCounts = new Uint16Array(maxBits + 2);
  for (let i = 0; i <= numSyms; i++) {
    if (numBits[i] > 0) bitCounts[numBits[i]]++;
  }
  const rank = new Uint16Array(maxBits + 2);
  let cur = 0;
  for (let b = maxBits; b >= 1; b--) {
    rank[b] = cur;
    cur += bitCounts[b] * (1 << (maxBits - b));
  }
  for (let s = 0; s <= numSyms; s++) {
    const b = numBits[s];
    if (b === 0) continue;
    const span = 1 << (maxBits - b);
    const startIdx = rank[b];
    rank[b] += span;
    for (let j = 0; j < span; j++) {
      symbols[startIdx + j] = s;
      symBits[startIdx + j] = b;
    }
  }
  return { maxBits, symbols, symBits };
}

function decodeHuffmanStream(src, start, end, out, outStart, regenLen, huff) {
  const br = new ReverseBitReader(src, start, end);
  const { maxBits, symbols, symBits } = huff;
  for (let i = 0; i < regenLen; i++) {
    const idx = br.peekBits(maxBits);
    const s = symbols[idx];
    br.skipBits(symBits[idx]);
    out[outStart + i] = s;
  }
}

function readVarSize(src, p, nBytes) {
  let v = 0;
  for (let i = 0; i < nBytes; i++) v += src[p + i] * Math.pow(256, i);
  return v;
}

export function decompressZstd(src) {
  let pos = 0;
  const outChunks = [];

  while (pos + 4 <= src.length) {
    const magic =
      (src[pos] | (src[pos + 1] << 8) | (src[pos + 2] << 16) | (src[pos + 3] << 24)) >>> 0;
    pos += 4;

    if (magic >= 0x184d2a50 && magic <= 0x184d2a5f) {
      const skipSize =
        (src[pos] | (src[pos + 1] << 8) | (src[pos + 2] << 16) | (src[pos + 3] << 24)) >>> 0;
      pos += 4 + skipSize;
      continue;
    }

    if (magic !== 0xfd2fb528) {
      throw new Error('Invalid Zstd frame magic');
    }

    const fhd = src[pos++];
    const fcsFlag = (fhd >>> 6) & 3;
    const singleSeg = ((fhd >>> 5) & 1) !== 0;
    const checksumFlag = ((fhd >>> 2) & 1) !== 0;
    const dictFlag = fhd & 3;

    if (!singleSeg) pos++; // Window_Descriptor
    const dictBytes = [0, 1, 2, 4][dictFlag];
    pos += dictBytes;
    const fcsBytes = fcsFlag === 0 ? (singleSeg ? 1 : 0) : (1 << fcsFlag);
    const frameContentSize = fcsBytes > 0 ? readVarSize(src, pos, fcsBytes) : 0;
    pos += fcsBytes;

    let frameOut = new Uint8Array(Math.max(4096, frameContentSize || 65536));
    let outPos = 0;
    const ensureOut = (need) => {
      if (outPos + need <= frameOut.length) return;
      let cap = frameOut.length;
      while (cap < outPos + need) cap *= 2;
      const next = new Uint8Array(cap);
      next.set(frameOut.subarray(0, outPos));
      frameOut = next;
    };

    let prevHuff = null;
    let prevLL = DEFAULT_LL_TABLE;
    let prevOF = DEFAULT_OF_TABLE;
    let prevML = DEFAULT_ML_TABLE;
    let repOffset1 = 1;
    let repOffset2 = 4;
    let repOffset3 = 8;

    let lastBlock = 0;
    while (!lastBlock && pos + 3 <= src.length) {
      const bh = src[pos] | (src[pos + 1] << 8) | (src[pos + 2] << 16);
      pos += 3;
      lastBlock = bh & 1;
      const blockType = (bh >>> 1) & 3;
      const blockSize = bh >>> 3;

      if (blockType === 0) {
        ensureOut(blockSize);
        frameOut.set(src.subarray(pos, pos + blockSize), outPos);
        outPos += blockSize;
        pos += blockSize;
      } else if (blockType === 1) {
        const b = src[pos++];
        ensureOut(blockSize);
        frameOut.fill(b, outPos, outPos + blockSize);
        outPos += blockSize;
      } else if (blockType === 2) {
        const blockStart = pos;
        const blockEnd = pos + blockSize;
        let bp = blockStart;

        // 1. Literals Section
        const lb0 = src[bp];
        const lType = lb0 & 3;
        const sizeFmt = (lb0 >>> 2) & 3;
        let litRegenSize = 0;
        let litCompSize = 0;
        let literals = null;

        if (lType === 0 || lType === 1) {
          if (sizeFmt === 0 || sizeFmt === 2) {
            litRegenSize = lb0 >>> 3;
            bp += 1;
          } else if (sizeFmt === 1) {
            litRegenSize = (lb0 >>> 4) | (src[bp + 1] << 4);
            bp += 2;
          } else {
            litRegenSize = (lb0 >>> 4) | (src[bp + 1] << 4) | (src[bp + 2] << 12);
            bp += 3;
          }
          if (lType === 0) {
            literals = src.subarray(bp, bp + litRegenSize);
            bp += litRegenSize;
          } else {
            literals = new Uint8Array(litRegenSize);
            literals.fill(src[bp++]);
          }
        } else {
          const singleStream = sizeFmt === 0;
          if (sizeFmt <= 1) {
            const val = src[bp] | (src[bp + 1] << 8) | (src[bp + 2] << 16);
            litRegenSize = (val >>> 4) & 0x3ff;
            litCompSize = (val >>> 14) & 0x3ff;
            bp += 3;
          } else if (sizeFmt === 2) {
            const val =
              (src[bp] | (src[bp + 1] << 8) | (src[bp + 2] << 16) | (src[bp + 3] << 24)) >>> 0;
            litRegenSize = (val >>> 4) & 0x3fff;
            litCompSize = (val >>> 18) & 0x3fff;
            bp += 4;
          } else {
            const val =
              (src[bp] | (src[bp + 1] << 8) | (src[bp + 2] << 16) | (src[bp + 3] << 24)) >>> 0;
            litRegenSize = (val >>> 4) & 0x3ffff;
            litCompSize = ((val >>> 22) | (src[bp + 4] << 10)) & 0x3ffff;
            bp += 5;
          }
          const litEnd = bp + litCompSize;
          if (lType === 2) {
            const hHeader = src[bp++];
            const weights = [];
            if (hHeader >= 128) {
              const numWeights = hHeader - 127;
              const numBytes = Math.ceil(numWeights / 2);
              for (let i = 0; i < numBytes; i++) {
                const byte = src[bp++];
                weights.push(byte >>> 4);
                if (weights.length < numWeights) weights.push(byte & 0x0f);
              }
            } else {
              const fseStart = bp;
              const fseEnd = bp + hHeader;
              const { table: wTable, bytesRead } = readFseNCountTable(src, fseStart, fseEnd, 255);
              const rbr = new ReverseBitReader(src, fseStart + bytesRead, fseEnd);
              let s1 = rbr.readBits(wTable.tableLog);
              let s2 = rbr.readBits(wTable.tableLog);
              while (true) {
                weights.push(wTable.symbol[s1]);
                if (wTable.numBits[s1] > 0) s1 = wTable.newStateBase[s1] + rbr.readBits(wTable.numBits[s1]);
                else if (rbr.done()) { weights.push(wTable.symbol[s2]); break; }
                if (rbr.done() && weights.length >= 2) {
                  weights.push(wTable.symbol[s2]);
                  break;
                }
                weights.push(wTable.symbol[s2]);
                if (wTable.numBits[s2] > 0) s2 = wTable.newStateBase[s2] + rbr.readBits(wTable.numBits[s2]);
                if (rbr.done() && wTable.numBits[s1] === 0 && wTable.numBits[s2] === 0) break;
              }
              bp = fseEnd;
            }
            prevHuff = buildHuffmanDecoder(weights);
          }

          literals = new Uint8Array(litRegenSize);
          if (singleStream) {
            decodeHuffmanStream(src, bp, litEnd, literals, 0, litRegenSize, prevHuff);
          } else {
            const s1Len = src[bp] | (src[bp + 1] << 8);
            const s2Len = src[bp + 2] | (src[bp + 3] << 8);
            const s3Len = src[bp + 4] | (src[bp + 5] << 8);
            let sp = bp + 6;
            const partLen = Math.floor((litRegenSize + 3) / 4);
            const lens = [
              partLen,
              partLen,
              partLen,
              litRegenSize - partLen * 3,
            ];
            const compLens = [s1Len, s2Len, s3Len, litEnd - (sp + s1Len + s2Len + s3Len)];
            let oPos = 0;
            for (let k = 0; k < 4; k++) {
              decodeHuffmanStream(src, sp, sp + compLens[k], literals, oPos, lens[k], prevHuff);
              sp += compLens[k];
              oPos += lens[k];
            }
          }
          bp = litEnd;
        }

        // 2. Sequences Section
        let numSeq = src[bp++];
        if (numSeq >= 128 && numSeq < 255) {
          numSeq = ((numSeq - 128) << 8) + src[bp++];
        } else if (numSeq === 255) {
          numSeq = (src[bp] | (src[bp + 1] << 8)) + 0x7f00;
          bp += 2;
        }

        let litCursor = 0;
        if (numSeq > 0) {
          const modes = src[bp++];
          const llMode = (modes >>> 6) & 3;
          const ofMode = (modes >>> 4) & 3;
          const mlMode = (modes >>> 2) & 3;

          const pickTable = (mode, defTable, prevTable, maxS) => {
            if (mode === 0) return defTable;
            if (mode === 1) return makeRleFseTable(src[bp++]);
            if (mode === 2) {
              const res = readFseNCountTable(src, bp, blockEnd, maxS);
              bp += res.bytesRead;
              return res.table;
            }
            return prevTable;
          };

          prevLL = pickTable(llMode, DEFAULT_LL_TABLE, prevLL, 35);
          prevOF = pickTable(ofMode, DEFAULT_OF_TABLE, prevOF, 31);
          prevML = pickTable(mlMode, DEFAULT_ML_TABLE, prevML, 52);

          const rbr = new ReverseBitReader(src, bp, blockEnd);
          let llState = prevLL.isRle ? 0 : rbr.readBits(prevLL.tableLog);
          let ofState = prevOF.isRle ? 0 : rbr.readBits(prevOF.tableLog);
          let mlState = prevML.isRle ? 0 : rbr.readBits(prevML.tableLog);

          for (let i = 0; i < numSeq; i++) {
            const ofCode = prevOF.symbol[ofState];
            const mlCode = prevML.symbol[mlState];
            const llCode = prevLL.symbol[llState];

            const ofVal = (1 << ofCode) + (ofCode > 0 ? rbr.readBits(ofCode) : 0);
            const mlVal = ML_BASE[mlCode] + (ML_BITS[mlCode] > 0 ? rbr.readBits(ML_BITS[mlCode]) : 0);
            const llVal = LL_BASE[llCode] + (LL_BITS[llCode] > 0 ? rbr.readBits(LL_BITS[llCode]) : 0);

            if (i < numSeq - 1) {
              if (!prevLL.isRle) llState = prevLL.newStateBase[llState] + rbr.readBits(prevLL.numBits[llState]);
              if (!prevML.isRle) mlState = prevML.newStateBase[mlState] + rbr.readBits(prevML.numBits[mlState]);
              if (!prevOF.isRle) ofState = prevOF.newStateBase[ofState] + rbr.readBits(prevOF.numBits[ofState]);
            }

            let offset;
            if (ofVal > 3) {
              offset = ofVal - 3;
              repOffset3 = repOffset2;
              repOffset2 = repOffset1;
              repOffset1 = offset;
            } else {
              const repIdx = llVal === 0 ? ofVal : ofVal - 1;
              if (repIdx === 0) offset = repOffset1;
              else if (repIdx === 1) offset = repOffset2;
              else if (repIdx === 2) offset = repOffset3;
              else offset = repOffset1 - 1;

              if (repIdx === 1) {
                repOffset2 = repOffset1;
                repOffset1 = offset;
              } else if (repIdx >= 2) {
                if (repIdx === 2) repOffset3 = repOffset2;
                else repOffset3 = repOffset2;
                repOffset2 = repOffset1;
                repOffset1 = offset;
              }
            }

            ensureOut(llVal + mlVal);
            if (llVal > 0) {
              frameOut.set(literals.subarray(litCursor, litCursor + llVal), outPos);
              outPos += llVal;
              litCursor += llVal;
            }
            let mp = outPos - offset;
            for (let k = 0; k < mlVal; k++) {
              frameOut[outPos++] = frameOut[mp++];
            }
          }
        }

        const remLit = literals.length - litCursor;
        if (remLit > 0) {
          ensureOut(remLit);
          frameOut.set(literals.subarray(litCursor), outPos);
          outPos += remLit;
        }
        pos = blockEnd;
      } else {
        throw new Error('Reserved Zstd block type');
      }
    }

    if (checksumFlag) pos += 4;
    outChunks.push(frameOut.subarray(0, outPos));
  }

  if (outChunks.length === 1) return outChunks[0];
  let total = 0;
  for (const c of outChunks) total += c.length;
  const merged = new Uint8Array(total);
  let off = 0;
  for (const c of outChunks) {
    merged.set(c, off);
    off += c.length;
  }
  return merged;
}
