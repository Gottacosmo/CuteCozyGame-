/**
 * Interactive 2D Canvas Clothes Maker for creating custom Shirt (Front/Back/Sleeves)
 * and Pants/Bottoms textures that wrap directly onto the 3D Roblox Avatar.
 */

const STAMP_TYPES = ['brush', 'eraser', 'fill', 'heart', 'star', 'bow'];

export class ClothesMaker {
  constructor({ canvasEl, onApply }) {
    this.canvas = canvasEl;
    this.ctx = canvasEl.getContext('2d');
    this.onApply = onApply;

    this.size = 160;
    this.canvas.width = this.size;
    this.canvas.height = this.size;

    this.activeLayer = 'shirtFront'; // 'shirtFront' | 'shirtBack' | 'sleeves' | 'pants'
    this.tool = 'brush'; // 'brush' | 'eraser' | 'fill' | 'heart' | 'star' | 'bow'
    this.color = '#ff3e96';
    this.brushSize = 10;
    this.isDrawing = false;
    this.lastPos = null;

    // Store offscreen 128x128 canvases per layer
    this.layers = {
      shirtFront: this._makeOffscreen('#ff9ec9'),
      shirtBack: this._makeOffscreen('#ff9ec9'),
      sleeves: this._makeOffscreen('#ffb8da'),
      pants: this._makeOffscreen('#ffffff'),
    };
    this.history = [];

    this._seedStarterGuides();
    this._bindEvents();
    this.renderEditor();
  }

  _makeOffscreen(fillColor) {
    const c = document.createElement('canvas');
    c.width = this.size;
    c.height = this.size;
    const ctx = c.getContext('2d');
    ctx.fillStyle = fillColor;
    ctx.fillRect(0, 0, this.size, this.size);
    return c;
  }

  _seedStarterGuides() {
    // Give Shirt Front a cute starter collar & heart so it looks wearable right away
    const sf = this.layers.shirtFront.getContext('2d');
    sf.fillStyle = '#ff9ec9';
    sf.fillRect(0, 0, this.size, this.size);
    sf.fillStyle = '#ffffff';
    sf.beginPath();
    sf.arc(this.size / 2, 0, 22, 0, Math.PI);
    sf.fill();
    this._drawStamp(sf, 'heart', this.size / 2, this.size * 0.52, 26, '#ffffff');

    const sb = this.layers.shirtBack.getContext('2d');
    sb.fillStyle = '#ff9ec9';
    sb.fillRect(0, 0, this.size, this.size);

    const sl = this.layers.sleeves.getContext('2d');
    sl.fillStyle = '#ffb8da';
    sl.fillRect(0, 0, this.size, this.size);
    sl.fillStyle = '#ffffff';
    sl.fillRect(0, this.size - 20, this.size, 10);

    const pt = this.layers.pants.getContext('2d');
    pt.fillStyle = '#fff5fa';
    pt.fillRect(0, 0, this.size, this.size);
    pt.fillStyle = '#ff7fbe';
    pt.fillRect(0, this.size - 24, this.size, 24);
  }

  _bindEvents() {
    const getPos = (e) => {
      const rect = this.canvas.getBoundingClientRect();
      const clientX = e.touches ? e.touches[0].clientX : e.clientX;
      const clientY = e.touches ? e.touches[0].clientY : e.clientY;
      return {
        x: ((clientX - rect.left) / rect.width) * this.size,
        y: ((clientY - rect.top) / rect.height) * this.size,
      };
    };

    const start = (e) => {
      e.preventDefault();
      this._pushUndo();
      const pos = getPos(e);

      if (this.tool === 'fill') {
        const lctx = this.layers[this.activeLayer].getContext('2d');
        lctx.fillStyle = this.color;
        lctx.fillRect(0, 0, this.size, this.size);
        this.renderEditor();
        return;
      }

      if (this.tool === 'heart' || this.tool === 'star' || this.tool === 'bow') {
        const lctx = this.layers[this.activeLayer].getContext('2d');
        this._drawStamp(lctx, this.tool, pos.x, pos.y, Math.max(16, this.brushSize * 2.2), this.color);
        this.renderEditor();
        return;
      }

      this.isDrawing = true;
      this.lastPos = pos;
      this._stroke(pos, pos);
    };

    const move = (e) => {
      if (!this.isDrawing) return;
      e.preventDefault();
      const pos = getPos(e);
      this._stroke(this.lastPos, pos);
      this.lastPos = pos;
    };

    const end = () => {
      this.isDrawing = false;
      this.lastPos = null;
    };

    this.canvas.addEventListener('mousedown', start);
    window.addEventListener('mousemove', move);
    window.addEventListener('mouseup', end);
    this.canvas.addEventListener('touchstart', start, { passive: false });
    window.addEventListener('touchmove', move, { passive: false });
    window.addEventListener('touchend', end);
  }

  _pushUndo() {
    const src = this.layers[this.activeLayer];
    const snap = document.createElement('canvas');
    snap.width = this.size;
    snap.height = this.size;
    snap.getContext('2d').drawImage(src, 0, 0);
    this.history.push({ layer: this.activeLayer, snap });
    if (this.history.length > 15) this.history.shift();
  }

  undo() {
    const last = this.history.pop();
    if (!last) return;
    const dst = this.layers[last.layer].getContext('2d');
    dst.clearRect(0, 0, this.size, this.size);
    dst.drawImage(last.snap, 0, 0);
    this.activeLayer = last.layer;
    this.renderEditor();
  }

  clearCurrentLayer() {
    this._pushUndo();
    const lctx = this.layers[this.activeLayer].getContext('2d');
    lctx.fillStyle = this.activeLayer === 'pants' ? '#fff8fc' : '#ffc6de';
    lctx.fillRect(0, 0, this.size, this.size);
    this.renderEditor();
  }

  _stroke(p1, p2) {
    const lctx = this.layers[this.activeLayer].getContext('2d');
    lctx.save();
    lctx.strokeStyle = this.tool === 'eraser' ? '#ffffff' : this.color;
    lctx.lineWidth = this.brushSize;
    lctx.lineCap = 'round';
    lctx.lineJoin = 'round';
    lctx.beginPath();
    lctx.moveTo(p1.x, p1.y);
    lctx.lineTo(p2.x, p2.y);
    lctx.stroke();
    lctx.restore();
    this.renderEditor();
  }

  _drawStamp(ctx, type, cx, cy, size, color) {
    ctx.save();
    ctx.translate(cx, cy);
    ctx.fillStyle = color;
    if (type === 'heart') {
      const s = size * 0.55;
      ctx.beginPath();
      ctx.moveTo(0, s * 0.7);
      ctx.bezierCurveTo(-s * 1.3, -s * 0.1, -s * 0.75, -s * 1.1, 0, -s * 0.35);
      ctx.bezierCurveTo(s * 0.75, -s * 1.1, s * 1.3, -s * 0.1, 0, s * 0.7);
      ctx.fill();
    } else if (type === 'star') {
      ctx.beginPath();
      for (let i = 0; i < 10; i++) {
        const r = i % 2 === 0 ? size * 0.6 : size * 0.25;
        const a = (i * Math.PI) / 5 - Math.PI / 2;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill();
    } else if (type === 'bow') {
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.lineTo(-size * 0.6, -size * 0.35);
      ctx.lineTo(-size * 0.6, size * 0.35);
      ctx.closePath();
      ctx.moveTo(0, 0);
      ctx.lineTo(size * 0.6, -size * 0.35);
      ctx.lineTo(size * 0.6, size * 0.35);
      ctx.closePath();
      ctx.fill();
      ctx.beginPath();
      ctx.arc(0, 0, size * 0.16, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.restore();
  }

  setLayer(layerId) {
    if (this.layers[layerId]) {
      this.activeLayer = layerId;
      this.renderEditor();
    }
  }

  setTool(toolId) {
    if (STAMP_TYPES.includes(toolId)) this.tool = toolId;
  }

  setColor(hex) {
    this.color = hex;
  }

  setBrushSize(sz) {
    this.brushSize = Number(sz) || 10;
  }

  renderEditor() {
    this.ctx.clearRect(0, 0, this.size, this.size);
    this.ctx.drawImage(this.layers[this.activeLayer], 0, 0);

    // Subtle dashed seam guides
    this.ctx.save();
    this.ctx.strokeStyle = 'rgba(92, 40, 68, 0.18)';
    this.ctx.setLineDash([4, 4]);
    this.ctx.lineWidth = 1;
    this.ctx.strokeRect(1, 1, this.size - 2, this.size - 2);
    this.ctx.restore();
  }

  exportOutfitUrls() {
    const shrink = (srcCanvas) => {
      const out = document.createElement('canvas');
      out.width = 96;
      out.height = 96;
      out.getContext('2d').drawImage(srcCanvas, 0, 0, 96, 96);
      return out.toDataURL('image/png');
    };
    return {
      customShirtFrontUrl: shrink(this.layers.shirtFront),
      customShirtBackUrl: shrink(this.layers.shirtBack),
      customSleeveUrl: shrink(this.layers.sleeves),
      customPantsUrl: shrink(this.layers.pants),
    };
  }

  applyToAvatar() {
    if (this.onApply) {
      this.onApply(this.exportOutfitUrls());
    }
  }
}
