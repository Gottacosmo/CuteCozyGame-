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

export function ensureRoomSpatialGrids(roomData) {
  if (!roomData || roomData.isObby) return;
  if (!roomData._colGrid && Array.isArray(roomData.colliders)) {
    const cg = new SpatialHashGrid(6);
    for (let i = 0; i < roomData.colliders.length; i++) {
      const c = roomData.colliders[i];
      cg.insertCircle(c, c.x, c.z, c.radius || 1.0);
    }
    roomData._colGrid = cg;
  }
  if (!roomData._boxGrid && Array.isArray(roomData.boxColliders)) {
    const bg = new SpatialHashGrid(10);
    for (let i = 0; i < roomData.boxColliders.length; i++) {
      const b = roomData.boxColliders[i];
      bg.insertRect(b, b.x, b.z, b.hw + 0.5, b.hd + 0.5);
    }
    roomData._boxGrid = bg;
  }
  if (!roomData._platGrid && Array.isArray(roomData.platforms)) {
    const pg = new SpatialHashGrid(12);
    for (let i = 0; i < roomData.platforms.length; i++) {
      const p = roomData.platforms[i];
      const diag = Math.hypot(p.hw || 1, p.hd || 1) + 0.6;
      pg.insertCircle(p, p.x, p.z, diag);
    }
    roomData._platGrid = pg;
  }
}
