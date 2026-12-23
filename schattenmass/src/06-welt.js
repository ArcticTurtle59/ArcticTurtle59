'use strict';
/* Kartenaufbau: Boden wird pixelweise mit weichen Übergängen gemalt, Kollision in 8er-Zellen. */
const FREI = 0, FEST = 1, WASSER = 2, SPALT = 3, GRUBE = 4, PFUETZE = 5;
const PAL = {
  aussen: { gras: ramp('4c8c48 58984a 64a54e 70b054 7cba5a'), blatt: ramp('3c7844 8ccc64 a0d870'), weg: ramp('b08450 bc905a c89c64 d4aa70'), rand: C('#8a6440') },
  wald: { gras: ramp('3c7450 447e50 4c8a50 569652 62a254'), blatt: ramp('2c6048 78b858 c8a850'), weg: ramp('94704c a07a54 ac865c b89266'), rand: C('#6c4c3c') },
  winz: { gras: ramp('2c5c54 326658 387258 407e5a 4a8a5c'), blatt: ramp('244c50 60a468 88c878'), weg: ramp('7c5444 885e4a 946a50 a0765a'), rand: C('#54383c') },
};
class Karte {
  constructor(id, name, w, h, base, o = {}) {
    Object.assign(this, { id, name, w, h, art: 'aussen', pal: 'aussen', musik: 'dorf', dunkel: 0 }, o);
    this.g = Array.from({ length: h }, () => Array(w).fill(base)); this.props = []; this.ents = []; this.aus = []; this.cw = w * 4; this.ch = h * 4; this.sol = new Uint8Array(this.cw * this.ch); this.lichter = [];
  }
  setze(x, y, c) { if (x >= 0 && y >= 0 && x < this.w && y < this.h) this.g[y][x] = c; return this; }
  feld(x, y, w, h, c) { for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) this.setze(x + i, y + j, c); return this; }
  kreis(cx, cy, r, c, ry) { ry = ry || r; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if (((x + .5 - cx) / r) ** 2 + ((y + .5 - cy) / ry) ** 2 <= 1) this.g[y][x] = c; return this; }
  weg(pts, b, c) { for (let i = 1; i < pts.length; i++) { const [a, d] = pts[i - 1], [e, f] = pts[i], n = Math.ceil(Math.hypot(e - a, f - d) * 3); for (let k = 0; k <= n; k++) { const x = lerp(a, e, k / n), y = lerp(d, f, k / n); for (let yy = 0; yy < this.h; yy++) if (Math.abs(yy + .5 - y) <= b) for (let xx = Math.max(0, Math.floor(x - b)); xx <= x + b && xx < this.w; xx++) if (Math.hypot(xx + .5 - x, yy + .5 - y) <= b) this.g[yy][xx] = c; } } return this; }
  sperr(x, y, w, h, c = FEST) { for (let j = Math.floor(y / 8); j < Math.ceil((y + h) / 8); j++) for (let i = Math.floor(x / 8); i < Math.ceil((x + w) / 8); i++) if (i >= 0 && j >= 0 && i < this.cw && j < this.ch) this.sol[j * this.cw + i] = c; return this; }
  at(px, py) { const i = px >> 3, j = py >> 3; return i < 0 || j < 0 || i >= this.cw || j >= this.ch ? FEST : this.sol[j * this.cw + i]; }
  /* Requisite: Position in Kacheln = Fußpunkt; box = [Breite, Tiefe] in Pixeln */
  prop(s, tx, ty, box, o = {}) { const x = tx * 32, y = ty * 32; this.props.push({ s, x, y, ...o }); if (box) this.sperr(x - box[0] / 2, y - box[1], box[0], box[1], o.code || FEST); return this; }
  haus(s, tx, ty, wT, ziel) { const x = tx * 32, y = ty * 32, w = wT * 32; this.props.push({ s, x, y, haus: 1 }); this.sperr(x - w / 2 + 4, y - 104, w - 8, 104); this.lichter.push([x - w / 2 + 34, y - 28, 50], [x + w / 2 - 34, y - 28, 50]); if (ziel) { this.sperr(x - 12, y - 16, 24, 16, FREI); this.aus.push({ x: x - 16, y: y - 18, w: 32, h: 19, ...ziel }); } return this; }
  ent(t, tx, ty, o = {}) { this.ents.push({ t, x: tx * 32, y: ty * 32, ...o }); return this; }
  ausgang(x, y, w, h, zu, sx, sy, dir, o = {}) { this.aus.push({ x: x * 32, y: y * 32, w: w * 32, h: h * 32, zu, sx, sy, dir, ...o }); return this; }
  fertig() { // Kollision aus Bodenzeichen + Bäume setzen
    const r = mulberry(this.w * 31 + this.h);
    const CODE = { T: FEST, H: FEST, '#': FEST, v: FEST, w: WASSER, o: GRUBE, p: PFUETZE };
    for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) {
      const c = this.g[y][x], k = CODE[c]; if (k) { for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { const q = (y * 4 + j) * this.cw + x * 4 + i; if (!this.sol[q]) this.sol[q] = k; } }
      if (c === 'T' && (x + (y & 1)) % 2 === 0) { const t = r(), arr = this.pal === 'wald' ? (t < .3 ? S.tanne[r() * 2 | 0] : S.baum[[0, 1, 3, 1, 2, 4][r() * 6 | 0]]) : S.baum[[0, 1, 3, 0, 2][r() * 5 | 0]]; this.props.push({ s: arr, x: x * 32 + 16 + (r() - .5) * 12, y: y * 32 + 28 + (r() - .5) * 6, baum: 1 }); }
      if (c === 'H' && (x + (y & 1)) % 2 === 0) { const t = r(); this.props.push({ s: t < .82 ? S.halm[r() * 3 | 0] : S.riesenpilz[r() * 2 | 0], x: x * 32 + 16 + (r() - .5) * 14, y: y * 32 + 30, baum: 1 }); }
    }
    this.props.sort((a, b) => a.y - b.y); return this;
  }
  malen() {
    if (this.bild) return this.bild; const W = this.w * 32, H = this.h * 32, b = new Buf(W, H), d = b.d;
    if (this.art === 'aussen' || this.art === 'winz') this.bodenAussen(b, W, H); else if (this.art === 'haus') this.bodenHaus(b, W, H); else this.bodenUhr(b, W, H);
    const cv = b.canvas(), g = cv.getContext('2d');
    if (this.art === 'aussen' || this.art === 'winz') { // lange Schatten aller festen Dinge in einer Ebene
      const s = document.createElement('canvas'); s.width = W; s.height = H; const q = s.getContext('2d');
      for (const p of this.props) if (!p.flach) { const c = wurf(p.s, p.haus ? .3 : .42); q.drawImage(c, Math.round(p.x - c.ax), Math.round(p.y - c.ay)); }
      g.globalAlpha = .3; g.drawImage(s, 0, 0); g.globalAlpha = 1;
    } else for (const p of this.props) if (!p.flach) { const c = S.schatten[p.s.width > 60 ? 4 : p.s.width > 34 ? 3 : 2]; g.globalAlpha = .3; g.drawImage(c, Math.round(p.x - c.ax), Math.round(p.y - c.ay)); g.globalAlpha = 1; }
    return this.bild = cv;
  }
  bodenAussen(b, W, H) {
    const P = PAL[this.pal], d = b.d, G = this.g, w = this.w, h = this.h, map = c => c === 'T' || c === 'H' ? 'g' : c;
    const cc = this.g.map(r => r.map(map)), A = [], big = this.art === 'winz' ? 2.2 : 1;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const wx = x + (noise2(x / 13, y / 13, 1) - .5) * 15 + (noise2(x / 4, y / 4, 2) - .5) * 4, wy = y + (noise2(x / 13, y / 13, 5) - .5) * 15 + (noise2(x / 4, y / 4, 6) - .5) * 4;
      const fx = wx / 32 - .5, fy = wy / 32 - .5, xi = Math.floor(fx), yi = Math.floor(fy), u = fx - xi, v = fy - yi;
      const X0 = clamp(xi, 0, w - 1), X1 = clamp(xi + 1, 0, w - 1), Y0 = clamp(yi, 0, h - 1), Y1 = clamp(yi + 1, 0, h - 1);
      const a = cc[Y0][X0], e = cc[Y0][X1], f = cc[Y1][X0], k = cc[Y1][X1]; let c = a, m = 1;
      if (a !== e || a !== f || a !== k) { const q = [[a, (1 - u) * (1 - v)], [e, u * (1 - v)], [f, (1 - u) * v], [k, u * v]], t = {}; for (const [n, z] of q) t[n] = (t[n] || 0) + z; let b1 = -1, b2 = -1; for (const n in t) { if (t[n] > b1) { b2 = b1; b1 = t[n]; c = n; } else if (t[n] > b2) b2 = t[n]; } m = b1 - b2; }
      if (cc[y >> 5][x >> 5] === 'b') { c = 'b'; m = 1; }
      d[y * W + x] = this.farbe(c, m, x, y, P, big, t => cc[Y0][X0] === t || cc[Y0][X1] === t || cc[Y1][X0] === t || cc[Y1][X1] === t);
    }
    const r = mulberry(77), n = this.w * this.h * 2.2; // Grasbüschel und Blümchen
    for (let i = 0; i < n; i++) { const x = r() * W | 0, y = r() * H | 0; if (cc[y >> 5][x >> 5] !== 'g' || cc[Math.min(h - 1, y + 5 >> 5)][x >> 5] !== 'g') continue; const q = r(); if (q < .82) { const L = this.art === 'winz' ? 8 : 4; for (const s of [-1, 0, 1]) b.line(x + s * 2, y, x + s * 3, y - L + Math.abs(s) * 2, P.blatt[q < .4 ? 0 : 1]); } else if (q < .93 && big === 1) { const c = [R.white, R.coral, R.mustard, R.plum][r() * 4 | 0]; b.px(x, y - 1, c[3]).px(x - 1, y, c[3]).px(x + 1, y, c[4]).px(x, y + 1, c[2]).px(x, y, R.mustard[4]); } else b.ell(x, y, 2.6 * big, 1.8 * big, R.stone); }
  }
  farbe(c, m, x, y, P, big, nah) {
    const n = noise2(x / 34 / big, y / 26 / big, 9) * .75 + noise2(x / 7, y / 5, 10) * .35;
    if (c === 'g') { if (m < .16 && nah('w')) return m < .07 ? R.bark[1] : R.leaf[2]; if (m < .1 && (nah('d') || nah('s'))) return P.gras[0]; return P.gras[clamp(Math.floor(n * 5 - .3), 0, 4)]; }
    if (c === 'd') { if (nah('w') && m < .12) return P.rand; if (m < .13) return P.rand; const h = hash2(x >> 1, y >> 1, 4); if (h > .985) return P.weg[3]; if (h < .012) return P.rand; return P.weg[clamp(Math.floor(n * 4 - .1), 0, 3)]; }
    if (c === 's' || c === 'p' && nah('s')) { let b1 = 9e9, b2 = 9e9, id = 0; const gx = Math.floor(x / 13), gy = Math.floor(y / 11); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = (gx + i + .2 + hash2(gx + i, gy + j, 1) * .6) * 13, Y = (gy + j + .2 + hash2(gx + i, gy + j, 2) * .6) * 11, q = Math.hypot(x - X, (y - Y) * 1.15); if (q < b1) { b2 = b1; b1 = q; id = hash2(gx + i, gy + j, 3); } else if (q < b2) b2 = q; } const e = b2 - b1; if (m < .1) return R.stone[1]; if (e < 1.5) return C('#8a7c74'); const v = id * 1.5 + (e < 3 ? -.4 : 0); return [C('#a89c90'), C('#b8ac9c'), C('#c8bca8')][clamp(Math.floor(v + .6), 0, 2)]; }
    if (c === 'w') { if (m < .1) return C('#c4f0ec'); if (m < .22) return C('#6cc4d4'); if (m < .3) return C('#4ca8c8'); const q = noise2(x / 22, y / 7, 12) * .7 + noise2(x / 9, y / 4, 13) * .4; return q > .78 ? C('#58b0d0') : q > .46 ? C('#3c8cbc') : C('#347cb0'); }
    if (c === 'p') { if (m < .16) return P.rand; const q = noise2(x / 16, y / 6, 14); return m < .3 ? C('#4c84a4') : q > .66 ? C('#8cc8dc') : C('#5c9cbc'); }
    if (c === 'f') { const k = (y + Math.sin(x / 19) * 1.5) % 16; return k < 3 ? C('#5c3c34') : k < 7 ? C('#74503c') : k < 13 ? C('#8c6448') : C('#a07850'); }
    if (c === 'b') { const k = y % 11; return k === 0 ? R.wood[0] : k === 1 ? R.wood[4] : hash2(x >> 3, y / 11 | 0, 2) > .8 ? R.wood[2] : R.wood[3]; }
    return INK;
  }
  bodenHaus(b, W, H) {
    const G = this.g, P = this.tapete || R.teal;
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const tx = x >> 5, ty = y >> 5, c = G[ty][tx]; let q = INK;
      if (c === 'h' || c === 'r') { const row = y >> 3, k = (x + row * 37) % 72; q = y % 8 === 0 ? R.wood[1] : k === 0 ? R.wood[1] : R.wood[2 + (hash2(Math.floor((x + row * 37) / 72), row, 1) > .55 ? 1 : 0)]; if (y % 8 === 1 && q !== R.wood[1]) q = R.wood[3]; if (c === 'r') { const e = (X, Y) => G[ty + Y] && G[ty + Y][tx + X] !== 'r', lx = x & 31, ly = y & 31, ed = Math.min(e(-1, 0) ? lx : 99, e(1, 0) ? 31 - lx : 99, e(0, -1) ? ly : 99, e(0, 1) ? 31 - ly : 99); q = ed < 2 ? R.mustard[2] : ed < 4 ? R.coral[1] : ed === 6 ? R.mustard[3] : (x + y) % 16 < 2 || (x - y + 1600) % 16 < 2 ? R.coral[3] : R.coral[2]; } if (G[ty - 1] && G[ty - 1][tx] === '#' && (y & 31) < 5) q = mixC(q, INK, .4); }
      else if (c === '#') { const below = G[ty + 1] && G[ty + 1][tx], b2 = G[ty + 2] && G[ty + 2][tx]; const face = below && below !== '#' ? 32 + (y & 31) : b2 && b2 !== '#' && b2 !== 'v' ? (y & 31) : -1; if (face >= 0) { q = face < 4 ? R.wood[4] : face < 7 ? R.wood[2] : face > 58 ? R.wood[1] : face > 46 ? (face === 47 ? R.wood[5] : x % 16 === 0 ? R.wood[1] : R.wood[3]) : (x >> 2) % 4 === 0 ? P[1] : ((x + (face >> 3) * 8) % 16 < 3 && face % 8 < 3) ? P[3] : P[2]; } else q = (x % 32 < 2 || y % 32 < 2) ? R.boots[0] : R.boots[1]; }
      b.d[y * W + x] = C(q);
    }
  }
  bodenUhr(b, W, H) { // Dungeon: Wurzelholz, Schiefer und Messing
    const G = this.g, fl = this.winz ? ramp('6c4c3c 7c5844 8c664c 9a7456') : ramp('343c58 3c4664 445070 4e5c7c'), wl = R.bark;
    const wall = (x, y) => !G[y] || G[y][x] === undefined || G[y][x] === '#';
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const tx = x >> 5, ty = y >> 5, lx = x & 31, ly = y & 31, c = G[ty][tx]; let q;
      if (c === '#') {
        const below = !wall(tx, ty + 1) && ty + 1 < this.h;
        if (below) { const n = noise2(x / 5, y / 26, 3) + Math.sin(x / 5.5 + noise2(x / 20, y / 18, 2) * 5) * .22; q = ly < 3 ? R.brass[4] : ly < 5 ? R.brass[2] : ly > 28 ? wl[0] : ly > 25 ? R.brass[2] : wl[clamp(Math.floor(n * 4), 0, 3)]; if (tx % 4 === 1) { const e = Math.hypot(lx - 16, ly - 15); if (e < 9 && e > 5 || e < 11 && e >= 9 && Math.floor(Math.atan2(ly - 15, lx - 16) * 2.55 + 9) % 2) q = ly + lx < 28 ? R.brass[4] : R.brass[3]; else if (e < 2.5) q = R.coral[2]; } }
        else { const n = noise2(x / 11, y / 11, 5) * .7 + noise2(x / 4, y / 4, 6) * .3; q = n > .62 ? C('#3a2a38') : n > .4 ? C('#302234') : C('#281c30'); if (!wall(tx - 1, ty) && lx < 4 || !wall(tx + 1, ty) && lx > 27 || !wall(tx, ty - 1) && ly < 4 && ty > 0) q = lx < 2 || lx > 29 || ly < 2 ? wl[1] : wl[3]; }
      } else if (c === 'o') { const top = G[ty - 1] && G[ty - 1][tx] !== 'o'; q = top && ly < 14 ? (ly < 2 ? fl[0] : wl[clamp(2 - (ly >> 3) + (noise2(x / 4, y / 9, 1) > .5 ? 1 : 0), 0, 3)]) : hash2(x, y, 3) > .997 ? C('#3c3060') : C('#0e0a1c'); }
      else {
        if (this.winz) { const k = (y + 3) % 40; q = k < 2 ? fl[0] : k < 4 ? fl[3] : fl[clamp(Math.floor(noise2(x / 60, y / 4, 4) * 4), 1, 3)]; if (Math.hypot(x % 160 - 80, k - 20) < 4) q = R.slate[2]; }
        else { const v = hash2(tx, ty, 2), n = noise2(x / 6, y / 6, 7); let i = 1 + (v > .5 ? 1 : 0) + (n > .74 ? 1 : n < .22 ? -1 : 0); q = fl[clamp(i, 0, 3)]; if (lx === 0 || ly === 0) q = C('#2a3048'); else if (lx === 1 || ly === 1) q = fl[3]; if ((tx + ty) % 2 === 0 && v > .8) { const e = Math.abs(lx - 16) + Math.abs(ly - 16); if (e < 9 && e > 6) q = R.brass[2]; else if (e < 3) q = R.brass[3]; } if (hash2(tx, ty, 8) > .84) { const z = noise2(x / 5, y / 5, 9); if (z > .6 && lx > 2 && ly > 2) q = R.moss[1 + (z > .72 ? 1 : 0)]; } }
        if (wall(tx, ty - 1) && ly < 9) q = mixC(q, INK, .5 - ly * .05); if (wall(tx - 1, ty) && lx < 5) q = mixC(q, INK, .3);
      }
      b.d[y * W + x] = C(q);
    }
  }
}
/* schräger Wurfschatten aus der Silhouette eines Sprites */
function wurf(s, k = .42) {
  const key = '_s' + k; if (s[key]) return s[key]; const h = Math.ceil(s.ay * k) + 2, sh = .85, w = s.width + Math.ceil(h * sh), b = new Buf(w, h + 3), c = C('#140c28');
  for (let j = 0; j < h; j++) { const sy = Math.round(s.ay - 1 - j / k); if (sy < 0) break; for (let x = 0; x < s.width; x++) if (s.buf ? s.buf.get(x, sy) : 0) b.px(x + Math.round(j * sh), h - j, c); }
  const cv = b.canvas(); cv.ax = s.ax; cv.ay = h; return s[key] = cv;
}
