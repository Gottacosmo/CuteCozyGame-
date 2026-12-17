/**
 * Fast 2D XZ Spatial Hash Grid for O(1) broad-phase queries over thousands of
 * colliders, trees, props, and imported .rblx platforms/boxes.
 */
export class SpatialHashGrid {
  constructor(cellSize = 8) {
    this.cellSize = cellSize;
    this.cells = new Map();
    this._querySeq = 0;
  }

  _key(cx, cz) {
    return (cx + 4096) * 8192 + (cz + 4096);
  }

  insertRect(obj, cx, cz, hw, hd) {
    const pad = Math.max(0.5, Math.abs(hw), Math.abs(hd));
    const minX = Math.floor((cx - pad) / this.cellSize);
    const maxX = Math.floor((cx + pad) / this.cellSize);
    const minZ = Math.floor((cz - pad) / this.cellSize);
    const maxZ = Math.floor((cz + pad) / this.cellSize);
    for (let x = minX; x <= maxX; x++) {
      for (let z = minZ; z <= maxZ; z++) {
        const k = this._key(x, z);
        let bucket = this.cells.get(k);
        if (!bucket) {
          bucket = [];
          this.cells.set(k, bucket);
        }
        bucket.push(obj);
      }
    }
  }

  insertCircle(obj, cx, cz, radius = 1) {
    this.insertRect(obj, cx, cz, radius, radius);
  }

  query(x, z, pad = 1.2) {
    const seq = ++this._querySeq;
    const minX = Math.floor((x - pad) / this.cellSize);
    const maxX = Math.floor((x + pad) / this.cellSize);
    const minZ = Math.floor((z - pad) / this.cellSize);
    const maxZ = Math.floor((z + pad) / this.cellSize);
    const results = [];
    for (let ix = minX; ix <= maxX; ix++) {
      for (let iz = minZ; iz <= maxZ; iz++) {
        const bucket = this.cells.get(this._key(ix, iz));
        if (!bucket) continue;
        for (let i = 0; i < bucket.length; i++) {
          const item = bucket[i];
          if (item._sqSeq === seq) continue;
          item._sqSeq = seq;
          results.push(item);
        }
      }
    }
    return results;
  }
}

export function invalidateRoomSpatialGrids(roomData) {
  if (!roomData) return;
  roomData._colGrid = null;
  roomData._boxGrid = null;
  roomData._platGrid = null;
  roomData._colGridCount = -1;
  roomData._boxGridCount = -1;
  roomData._platGridCount = -1;
}

export function ensureRoomSpatialGrids(roomData) {
  if (!roomData || roomData.isObby) return;
  const colLen = Array.isArray(roomData.colliders) ? roomData.colliders.length : -1;
  if ((!roomData._colGrid || roomData._colGridCount !== colLen) && colLen >= 0) {
    const cg = new SpatialHashGrid(6);
    for (let i = 0; i < colLen; i++) {
      const c = roomData.colliders[i];
      cg.insertCircle(c, c.x, c.z, c.radius || 1.0);
    }
    roomData._colGrid = cg;
    roomData._colGridCount = colLen;
  }
  const boxLen = Array.isArray(roomData.boxColliders) ? roomData.boxColliders.length : -1;
  if ((!roomData._boxGrid || roomData._boxGridCount !== boxLen) && boxLen >= 0) {
    const bg = new SpatialHashGrid(10);
    for (let i = 0; i < boxLen; i++) {
      const b = roomData.boxColliders[i];
      bg.insertRect(b, b.x, b.z, b.hw + 0.5, b.hd + 0.5);
    }
    roomData._boxGrid = bg;
    roomData._boxGridCount = boxLen;
  }
  const platLen = Array.isArray(roomData.platforms) ? roomData.platforms.length : -1;
  if ((!roomData._platGrid || roomData._platGridCount !== platLen) && platLen >= 0) {
    const pg = new SpatialHashGrid(12);
    for (let i = 0; i < platLen; i++) {
      const p = roomData.platforms[i];
      const diag = Math.hypot(p.hw || 1, p.hd || 1) + 0.6;
      pg.insertCircle(p, p.x, p.z, diag);
    }
    roomData._platGrid = pg;
    roomData._platGridCount = platLen;
  }
}
