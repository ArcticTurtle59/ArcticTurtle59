'use strict';
/* Pixel-Werkzeugkasten: Alle Grafiken im Spiel werden hiermit im Code gemalt. */
const TILE = 32, VW = 640, VH = 360;

function mulberry(a) {
  return function () {
    a |= 0; a = a + 0x6D2B79F5 | 0;
    let t = Math.imul(a ^ a >>> 15, 1 | a);
    t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t;
    return ((t ^ t >>> 14) >>> 0) / 4294967296;
  };
}
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const lerp = (a, b, t) => a + (b - a) * t;
const dist = (ax, ay, bx, by) => Math.hypot(ax - bx, ay - by);

function hash2(x, y, s) {
  let h = Math.imul(x | 0, 374761393) ^ Math.imul(y | 0, 668265263) ^ Math.imul(s | 0, 1274126177);
  h = Math.imul(h ^ h >>> 13, 1274126177);
  return ((h ^ h >>> 16) >>> 0) / 4294967296;
}
function noise2(x, y, s) {
  const xi = Math.floor(x), yi = Math.floor(y);
  let fx = x - xi, fy = y - yi;
  fx = fx * fx * (3 - 2 * fx); fy = fy * fy * (3 - 2 * fy);
  const a = hash2(xi, yi, s), b = hash2(xi + 1, yi, s), c = hash2(xi, yi + 1, s), d = hash2(xi + 1, yi + 1, s);
  return a + (b - a) * fx + (c - a) * fy + (a - b - c + d) * fx * fy;
}

/* Farben: '#rrggbb' -> 0xAABBGGRR */
const _cc = new Map();
function C(hex) {
  if (typeof hex === 'number') return hex;
  let v = _cc.get(hex);
  if (v === undefined) {
    const n = parseInt(hex.slice(1), 16);
    v = (0xff000000 | (n & 255) << 16 | (n >> 8 & 255) << 8 | n >> 16) >>> 0;
    _cc.set(hex, v);
  }
  return v;
}
function mixC(a, b, t) {
  a = C(a); b = C(b);
  const r = lerp(a & 255, b & 255, t) | 0, g = lerp(a >> 8 & 255, b >> 8 & 255, t) | 0, bl = lerp(a >> 16 & 255, b >> 16 & 255, t) | 0;
  return (0xff000000 | bl << 16 | g << 8 | r) >>> 0;
}
const ramp = s => s.split(' ').map(h => C('#' + h));

/* Farbrampen, jeweils dunkel -> hell */
const R = {
  skin: ramp('9c5444 c87c5c eaa57c fcc9a0 ffe2c2'),
  skinD: ramp('4e2c2c 74443a 9a6248 bc8260 d8a47e'),
  skinP: ramp('8a6670 b08a90 d4b0ac ecd0c6 fae6dc'),
  auburn: ramp('4a1c24 742c28 a4452c cc6836 ee9650'),
  coat: ramp('241c44 34305f 494a86 6668a8 8c90c8'),
  mustard: ramp('7c4418 b06c1c e09c2c f8c848 fff092'),
  boots: ramp('2c1a22 48282a 6c4032 8e5c40 b08058'),
  white: ramp('6c7090 989cb8 c4c8dc e6e8f2 ffffff'),
  grey: ramp('3c3e54 5a5e78 80869c aab0c0 d2d8e0'),
  teal: ramp('12343c 1c5054 2c7470 48a090 80ccb0'),
  leaf: ramp('17383a 1f5440 33743f 5a9a42 92c04c c8e068'),
  leaf2: ramp('1a3038 24483c 3c6838 6c8c38 a4b040 dcd864'),
  amber: ramp('4c2028 7c3428 b05828 dc8830 f4b844 ffe47c'),
  rust: ramp('401c30 6c2834 a03c34 cc603c e89050 fcc478'),
  bark: ramp('2a1c28 44302f 644838 86664a aa8a62'),
  stone: ramp('34384c 50566a 747c8c 9ca4ac c4cac8 e4e8dc'),
  slate: ramp('20284a 2e3e68 42588c 5e7cb0 88a8d0'),
  coral: ramp('501c34 802c3c b44444 dc6c54 f49c74'),
  plum: ramp('2c1840 482858 6c3c78 945898 bc80b4'),
  moss: ramp('1c3c34 2c5c3c 488044 74a44c acc860'),
  cream: ramp('8c7468 b89c80 dcc49c f4e4c0 fffae4'),
  brass: ramp('3e2424 6c4028 a06c30 d0a044 f4d470 fffcc0'),
  shadow: ramp('0c0a1c 181430 2a2048 40306a 60488c'),
  flame: ramp('a42c24 e05c20 fc9c2c ffd850 fffcc8'),
  blue: ramp('1c3068 2c50a0 4884d0 7cb8ec c8f0ff'),
  red: ramp('581428 8c1c30 c8343c ec6458 ffa48c'),
  wood: ramp('3a2230 5a3834 80543e a87a50 ccA070 e8c898'.toLowerCase()),
  shell: ramp('1c2440 28406c 34689c 4c9cc0 90d4dc'),
  shellR: ramp('3c1430 6c1c34 a4303c d85c44 fca068'),
  shellG: ramp('14342c 1c5438 308048 5cb054 a8dc70'),
  pumpkin: ramp('6c2820 a84820 dc7424 f8a03c ffd070'),
};
const INK = C('#1a1430');

class Buf {
  constructor(w, h) { this.w = w; this.h = h; this.d = new Uint32Array(w * h); }
  px(x, y, c) { x |= 0; y |= 0; if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.d[y * this.w + x] = C(c); return this; }
  get(x, y) { return x >= 0 && y >= 0 && x < this.w && y < this.h ? this.d[y * this.w + x] : 0; }
  rect(x, y, w, h, c) { c = C(c); for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.px(x + i, y + j, c); return this; }
  /* schattierte Ellipse; o.clip(x,y) begrenzt, o.b verschiebt Helligkeit */
  ell(cx, cy, rx, ry, rp, o = {}) {
    const b = o.b || 0, n = rp.length, clip = o.clip;
    for (let y = Math.floor(cy - ry); y <= cy + ry; y++) for (let x = Math.floor(cx - rx); x <= cx + rx; x++) {
      const nx = (x + .5 - cx) / rx, ny = (y + .5 - cy) / ry, r2 = nx * nx + ny * ny;
      if (r2 > 1 || clip && !clip(x, y)) continue;
      if (o.flat) { this.px(x, y, rp[o.flat]); continue; }
      const l = -nx * .42 - ny * .62 + Math.sqrt(1 - r2) * .62;
      this.px(x, y, rp[clamp(Math.floor((l * .62 + .36 + b) * n), 0, n - 1)]);
    }
    return this;
  }
  /* gefülltes Polygon, Schattierung von links hell nach rechts dunkel */
  poly(pts, rp, o = {}) {
    let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9;
    for (const [x, y] of pts) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    for (let y = Math.floor(y0); y <= y1; y++) for (let x = Math.floor(x0); x <= x1; x++) {
      let ins = false; const px = x + .5, py = y + .5;
      for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) {
        const [xi, yi] = pts[i], [xj, yj] = pts[j];
        if (yi > py !== yj > py && px < (xj - xi) * (py - yi) / (yj - yi) + xi) ins = !ins;
      }
      if (!ins) continue;
      if (!Array.isArray(rp)) { this.px(x, y, rp); continue; }
      const u = (x - x0) / Math.max(1, x1 - x0), v = (y - y0) / Math.max(1, y1 - y0);
      const l = o.v ? 1 - v : .86 - Math.abs(u - .32) * .95 - v * .18;
      this.px(x, y, rp[clamp(Math.floor((l + (o.b || 0)) * rp.length), 0, rp.length - 1)]);
    }
    return this;
  }
  line(x0, y0, x1, y1, c, th = 1) {
    const n = Math.ceil(Math.max(Math.abs(x1 - x0), Math.abs(y1 - y0))) || 1, o = (th - 1) / 2;
    for (let i = 0; i <= n; i++) {
      const x = Math.round(lerp(x0, x1, i / n) - o), y = Math.round(lerp(y0, y1, i / n) - o);
      for (let a = 0; a < th; a++) for (let b = 0; b < th; b++) this.px(x + a, y + b, c);
    }
    return this;
  }
  /* farbige Außenkontur: dunkle Variante der Nachbarfarbe */
  outline(k = .72, ink = INK) {
    const s = this.d.slice(), w = this.w, h = this.h;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      if (s[y * w + x]) continue;
      const c = y + 1 < h && s[(y + 1) * w + x] || x + 1 < w && s[y * w + x + 1] || x > 0 && s[y * w + x - 1] || y > 0 && s[(y - 1) * w + x];
      if (c) this.d[y * w + x] = mixC(c, ink, k);
    }
    return this;
  }
  blit(b, dx, dy, flip) {
    for (let y = 0; y < b.h; y++) for (let x = 0; x < b.w; x++) { const c = b.d[y * b.w + (flip ? b.w - 1 - x : x)]; if (c) this.px(dx + x, dy + y, c); }
    return this;
  }
  flip() { const r = new Buf(this.w, this.h); r.blit(this, 0, 0, true); return r; }
  tint(c, t) { const r = new Buf(this.w, this.h); for (let i = 0; i < this.d.length; i++) if (this.d[i]) r.d[i] = mixC(this.d[i], c, t); return r; }
  canvas() {
    const c = document.createElement('canvas'); c.width = this.w; c.height = this.h;
    const g = c.getContext('2d'), im = g.createImageData(this.w, this.h);
    new Uint32Array(im.data.buffer).set(this.d); g.putImageData(im, 0, 0); return c;
  }
}
/* Sprite = Canvas + Ankerpunkt (Fußpunkt) */
function mk(w, h, ax, ay, fn, noOutline) {
  const b = new Buf(w, h); fn(b); if (!noOutline) b.outline();
  const c = b.canvas(); c.ax = ax; c.ay = ay; c.buf = b; return c;
}
function mirrored(s) { const c = s.buf.flip().canvas(); c.ax = s.width - s.ax; c.ay = s.ay; return c; }
function whitened(s) { if (!s._w) { s._w = s.buf.tint('#ffffff', .85).canvas(); s._w.ax = s.ax; s._w.ay = s.ay; } return s._w; }
