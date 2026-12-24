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
  prop(s, tx, ty, box, o = {}) { const x = tx * 32, y = ty * 32; this.props.push({ s, x, y, box, ...o }); if (box) this.sperr(x - box[0] / 2, y - box[1], box[0], box[1], o.code || FEST); return this; }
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
  malen() { if (this.bild) return this.bild; const a = this.arbeit || (this.arbeit = this.malenG()); while (!a.next().done); return this.bild; }
  /* malt in Häppchen, damit die Welt schon im Hintergrund entstehen kann */
  * malenG() {
    const W = this.w * 32, H = this.h * 32, b = new Buf(W, H), aussen = this.art === 'aussen' || this.art === 'winz'; this.hoch = new Uint8Array(W * H);
    if (aussen) yield* this.bodenAussen(b, W, H); else if (this.art === 'haus') this.bodenHaus(b, W, H); else this.bodenUhr(b, W, H); yield;
    // Oberfläche: Helligkeit als Relief, dazu Höhe oder Material
    const n = new Buf(W, H), d = b.d, k = aussen ? .55 : .85, hell = c => (c & 255) * .3 + (c >> 8 & 255) * .59 + (c >> 16 & 255) * .11;
    for (let y = 0; y < H; y++) { if (y % 24 === 0) yield; for (let x = 0; x < W; x++) { const i = y * W + x, l = x ? hell(d[i - 1]) : 0, r = x < W - 1 ? hell(d[i + 1]) : l, o = y ? hell(d[i - W]) : 0, u = y < H - 1 ? hell(d[i + W]) : o; n.d[i] = (0xff000000 | this.hoch[i] << 16 | clamp(128 + (u - o) * k, 0, 255) << 8 | clamp(128 + (l - r) * k, 0, 255)) >>> 0; } }
    this.flaeche = n.canvas(); this.hoch = null; yield;
    // Hindernisse: Rot = Höhe, Grün = Sonnenschatten, Blau = Baumschatten
    const hi = document.createElement('canvas'); hi.width = W; hi.height = H; const q = hi.getContext('2d'); q.fillStyle = '#000'; q.fillRect(0, 0, W, H); q.globalCompositeOperation = 'lighten';
    if (!aussen) { q.fillStyle = '#f00'; for (let y = 0; y < this.h; y++) for (let x = 0; x < this.w; x++) if ('#v'.includes(this.g[y][x])) q.fillRect(x * 32, y * 32, 32, 32); }
    for (const p of this.props) if (!p.flach) {
      if (aussen) { const c = wurf(p.s, p.haus ? .3 : .42, p.baum || p.eiche ? '#0000ff' : '#00ff00'); q.drawImage(c, Math.round(p.x - c.ax), Math.round(p.y - c.ay)); }
      const rw = p.haus ? p.s.width / 2 - 20 : p.eiche ? 62 : p.baum ? 7 : p.box ? p.box[0] / 2 - 2 : 0; if (!rw) continue; q.fillStyle = `rgb(${Math.min(250, p.s.ay)},0,0)`;
      if (p.haus) q.fillRect(p.x - rw, p.y - 70, rw * 2, 64); else { q.beginPath(); q.ellipse(p.x, p.y - (p.box ? p.box[1] / 2 : 5), rw, p.box ? Math.max(4, p.box[1] / 2 - 1) : 5, 0, 0, 7); q.fill(); }
    }
    this.hinder = hi; const cv = b.canvas();
    if (!GLB.ok || !aussen) { const g = cv.getContext('2d'); for (const p of this.props) if (!p.flach) { const c = aussen ? wurf(p.s, p.haus ? .3 : .42) : S.schatten[p.s.width > 60 ? 4 : p.s.width > 34 ? 3 : 2]; g.globalAlpha = .3; g.drawImage(c, Math.round(p.x - c.ax), Math.round(p.y - c.ay)); } g.globalAlpha = 1; }
    return this.bild = cv;
  }
  * bodenAussen(b, W, H) {
    const P = PAL[this.pal], d = b.d, G = this.g, w = this.w, h = this.h, map = c => c === 'T' || c === 'H' ? 'g' : c;
    const cc = this.g.map(r => r.map(map)), A = [], big = this.art === 'winz' ? 2.2 : 1;
    for (let y = 0; y < H; y++) { if (y % 6 === 0) yield; for (let x = 0; x < W; x++) {
      const wx = x + (noise2(x / 13, y / 13, 1) - .5) * 15 + (noise2(x / 4, y / 4, 2) - .5) * 4, wy = y + (noise2(x / 13, y / 13, 5) - .5) * 15 + (noise2(x / 4, y / 4, 6) - .5) * 4;
      const fx = wx / 32 - .5, fy = wy / 32 - .5, xi = Math.floor(fx), yi = Math.floor(fy), u = fx - xi, v = fy - yi;
      const X0 = clamp(xi, 0, w - 1), X1 = clamp(xi + 1, 0, w - 1), Y0 = clamp(yi, 0, h - 1), Y1 = clamp(yi + 1, 0, h - 1);
      const a = cc[Y0][X0], e = cc[Y0][X1], f = cc[Y1][X0], k = cc[Y1][X1]; let c = a, m = 1;
      if (a !== e || a !== f || a !== k) { const q = [[a, (1 - u) * (1 - v)], [e, u * (1 - v)], [f, (1 - u) * v], [k, u * v]], t = {}; for (const [n, z] of q) t[n] = (t[n] || 0) + z; let b1 = -1, b2 = -1; for (const n in t) { if (t[n] > b1) { b2 = b1; b1 = t[n]; c = n; } else if (t[n] > b2) b2 = t[n]; } m = b1 - b2; }
      if (cc[y >> 5][x >> 5] === 'b') { c = 'b'; m = 1; }
      d[y * W + x] = this.farbe(c, m, x, y, P, big, t => cc[Y0][X0] === t || cc[Y0][X1] === t || cc[Y1][X0] === t || cc[Y1][X1] === t); this.hoch[y * W + x] = this.k;
    } }
    const r = mulberry(77), n = this.w * this.h * 2.2; // Grasbüschel und Blümchen
    for (let i = 0; i < n; i++) { const x = r() * W | 0, y = r() * H | 0; if (cc[y >> 5][x >> 5] !== 'g' || cc[Math.min(h - 1, y + 5 >> 5)][x >> 5] !== 'g') continue; const q = r(); if (q < .82) { const L = this.art === 'winz' ? 8 : 4; for (const s of [-1, 0, 1]) b.line(x + s * 2, y, x + s * 3, y - L + Math.abs(s) * 2, P.blatt[q < .4 ? 0 : 1]); for (let j = -L - 1; j < 0; j++) for (let k = -5; k < 6; k++) { const q = (y + j) * W + x + k; if (y + j > 0 && x + k > 0 && x + k < W && this.hoch[q] === 240) this.hoch[q] = 245; } } else if (q < .93 && big === 1) { const c = [R.white, R.coral, R.mustard, R.plum][r() * 4 | 0]; b.px(x, y - 1, c[3]).px(x - 1, y, c[3]).px(x + 1, y, c[4]).px(x, y + 1, c[2]).px(x, y, R.mustard[4]); } else b.ell(x, y, 2.6 * big, 1.8 * big, R.stone); }
  }
  farbe(c, m, x, y, P, big, nah) {
    this.k = c === 'w' ? 255 : c === 'p' && m >= .16 ? 250 : 240; if (c === 'w') { if (GLB.ok) return C('#347cb0'); if (m < .1) return C('#b8e4ec'); const q = noise2(x / 13, y / 5, 21) * .7 + noise2(x / 5, y / 2, 22) * .3; return C(q > .7 ? '#8cd0e0' : q > .52 ? '#4c98c4' : m < .3 ? '#3c88b8' : '#2c6ca4'); } const n = noise2(x / 34 / big, y / 26 / big, 9) * .75 + noise2(x / 7, y / 5, 10) * .35;
    if (c === 'g') { if (m < .16 && nah('w')) return m < .07 ? R.bark[1] : R.leaf[2]; if (m < .1 && (nah('d') || nah('s'))) return P.gras[0]; return P.gras[clamp(Math.floor(n * 5 - .3), 0, 4)]; }
    if (c === 'd') { if (nah('w') && m < .12) return P.rand; if (m < .13) return P.rand; const h = hash2(x >> 1, y >> 1, 4); if (h > .985) return P.weg[3]; if (h < .012) return P.rand; return P.weg[clamp(Math.floor(n * 4 - .1), 0, 3)]; }
    if (c === 's' || c === 'p' && nah('s')) { let b1 = 9e9, b2 = 9e9, id = 0; const gx = Math.floor(x / 13), gy = Math.floor(y / 11); for (let j = -1; j < 2; j++) for (let i = -1; i < 2; i++) { const X = (gx + i + .2 + hash2(gx + i, gy + j, 1) * .6) * 13, Y = (gy + j + .2 + hash2(gx + i, gy + j, 2) * .6) * 11, q = Math.hypot(x - X, (y - Y) * 1.15); if (q < b1) { b2 = b1; b1 = q; id = hash2(gx + i, gy + j, 3); } else if (q < b2) b2 = q; } const e = b2 - b1; if (m < .1) return R.stone[1]; if (e < 1.5) return C('#8a7c74'); const v = id * 1.5 + (e < 3 ? -.4 : 0); return [C('#a89c90'), C('#b8ac9c'), C('#c8bca8')][clamp(Math.floor(v + .6), 0, 2)]; }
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
      else if (c === '#') { const below = G[ty + 1] && G[ty + 1][tx], b2 = G[ty + 2] && G[ty + 2][tx]; const face = below && below !== '#' ? 32 + (y & 31) : b2 && b2 !== '#' && b2 !== 'v' ? (y & 31) : -1; if (face >= 0) { this.hoch[y * W + x] = 65 - face; q = face < 4 ? R.wood[4] : face < 7 ? R.wood[2] : face > 58 ? R.wood[1] : face > 46 ? (face === 47 ? R.wood[5] : x % 16 === 0 ? R.wood[1] : R.wood[3]) : (x >> 2) % 4 === 0 ? P[1] : ((x + (face >> 3) * 8) % 16 < 3 && face % 8 < 3) ? P[3] : P[2]; } else q = (x % 32 < 2 || y % 32 < 2) ? R.boots[0] : R.boots[1]; }
      b.d[y * W + x] = C(q);
    }
  }
  bodenUhr(b, W, H) { // Dungeon: Wurzelholz, Schiefer und Messing
    const G = this.g, winz = this.winz, fl = winz ? ramp('4c3430 6c4c3c 7c5844 8c664c 9a7456 b08a66') : ramp('2c3044 3c4256 484e62 565c6e 666c7a 80848c'), wl = ramp('1c1422 2c2028 44302f 5f4639 7c5c46 9c7a58'), hw = this.h, r = mulberry(this.w * 7 + (this.id || '').charCodeAt(1) * 13), putz = ramp('241c34 2e2640 3a304c 483c58');
    const wall = (x, y) => !G[y] || G[y][x] === undefined || G[y][x] === '#', boden = (x, y) => !wall(x, y) && G[y][x] !== 'o', put = (x, y, q, z) => { if (x >= 0 && y >= 0 && x < W && y < H) { b.d[y * W + x] = C(q); if (z !== undefined) this.hoch[y * W + x] = z; } };
    const zahn = (x, y, X, Y, R0, dreh = 0) => { const dx = x - X, dy = y - Y, e = Math.hypot(dx, dy), a = Math.atan2(dy, dx) + dreh, z = Math.floor(a * R0 / 5) & 1; if (e > R0 + 3 || e > R0 && !z) return 0; if (e > R0 - 3) return 3; if (e > R0 * .72) return 2; if (e < R0 * .2) return e < R0 * .1 ? 1 : 3; const s = Math.abs(((a * 5 / 6.2832) % 1 + 1) % 1 - .5) * e * 1.25; return s < 2.2 ? 2 : 0; };
    const mx = W / 2, my = (H + 64) / 2, ring = !winz && /^(w[2489]|ruine)$/.test(this.id || '');
    for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
      const tx = x >> 5, ty = y >> 5, lx = x & 31, ly = y & 31, c = G[ty][tx]; let q;
      if (c === '#') {
        const u1 = !wall(tx, ty + 1) && ty + 1 < hw, u2 = !u1 && ty + 2 < hw && !wall(tx, ty + 2) && wall(tx, ty + 1);
        if (u1 || u2) { // Wandfläche: oben Sims und Rohr, unten Sockel; dazwischen Wurzelholz und Mauerwerk
          const f = u2 ? ly : 32 + ly, z = 65 - f, allein = u1 && !(ty > 0 && wall(tx, ty - 1)); this.hoch[y * W + x] = z; const n = noise2(x / 5, y / 26, 3) + Math.sin(x / 5.5 + noise2(x / 20, y / 18, 2) * 5) * .22, saeule = tx % 4 === 3 && lx > 5 && lx < 27;
          if (f < 3) q = R.brass[4]; else if (f < 6) q = R.brass[2]; else if (f < 8) q = wl[0]; else if (f > 61) q = wl[0]; else if (f > 56) q = f === 57 ? wl[5] : wl[2 + (n > .6 ? 1 : 0)]; else if (f > 53) q = f === 54 ? R.brass[4] : R.brass[2]; else if (f < 13 && f > 8) q = f === 9 ? R.brass[3] : f === 12 ? R.brass[0] : lx < 3 ? R.brass[4] : R.brass[1];
          else if (saeule) { const u = (lx - 6) / 20; q = wl[clamp(Math.floor((.78 - Math.abs(u - .32) * 1.3 + (n - .5) * .7) * 5), 0, 5)]; if (f === 22 || f === 46) q = R.brass[3]; else if (f === 23 || f === 47) q = R.brass[1]; }
          else { const row = Math.floor(f / 9), k = (x + row * 13) % 26, m = noise2(x / 6, y / 6, 11); q = f % 9 === 0 || k === 0 ? putz[0] : f % 9 === 1 || k === 1 ? putz[3] : putz[m > .68 ? 2 : m < .3 ? 0 : 1]; if (noise2(x / 9, y / 22, 12) > .69) q = wl[2 + (n > .55 ? 1 : 0)]; }
          if (allein && f < 36) q = f < 34 ? R.brass[4] : R.brass[2];
          if (tx % 4 === 1 && !allein) { const g = zahn(x, y, tx * 32 + 16, (u2 ? ty : ty - 1) * 32 + 34, 13); if (g) q = R.brass[g === 3 && lx + f < 48 ? 4 : g]; if (Math.hypot(lx - 16, f - 34) < 3) q = R.flame[2]; }
        } else { const n = noise2(x / 11, y / 11, 5) * .7 + noise2(x / 4, y / 4, 6) * .3; q = n > .62 ? C('#2c2032') : n > .4 ? C('#241a2c') : C('#1c1426'); const kl = !wall(tx - 1, ty) && tx > 0, kr = !wall(tx + 1, ty) && tx < this.w - 1, ko = ty > 0 && !wall(tx, ty - 1); if (kl && lx < 6) q = lx < 1 ? wl[0] : lx < 3 ? R.brass[2] : wl[3]; if (kr && lx > 25) q = lx > 30 ? wl[0] : lx > 28 ? R.brass[3] : wl[3]; if (ko && ly < 6) q = ly < 1 ? wl[5] : ly < 3 ? R.brass[2] : wl[2]; }
      } else if (c === 'o') { // Abgrund: Kante, Mauer, darunter langsam verschwindendes Räderwerk
        const top = G[ty - 1] && G[ty - 1][tx] !== 'o', tief = top ? ly : 32; if (tief < 20) { const m = noise2(x / 5, y / 5, 13); q = tief < 2 ? fl[0] : tief % 7 === 0 || (x + (tief / 7 | 0) * 11) % 19 === 0 ? putz[0] : mixC(putz[m > .6 ? 3 : 2], '#0c0818', tief / 22); } else { q = C('#0c0818'); for (const [X, Y, R0, f] of [[W * .22, H * .42, 58, '#1a1434'], [W * .52, H * .5, 84, '#150f2a'], [W * .8, H * .44, 66, '#1c1638'], [W * .38, H * .72, 40, '#201840']]) { const g = zahn(x, y, X, Y, R0, .3); if (g) q = g === 3 ? mixC(f, '#4c4080', .16) : C(f); } if (hash2(x, y, 3) > .9985) q = C('#584a88'); }
      } else {
        if (winz) { const k = (y + 3) % 40, o = Math.floor((y + 3) / 40) * 71, n = noise2((x + o) / 60, y / 4, 4); q = k < 2 ? fl[0] : k < 4 ? fl[5] : fl[clamp(1 + Math.floor(n * 4), 1, 4)]; const e = Math.hypot((x + o) % 210 - 90, (k - 20) * 2.4); if (e < 26) q = fl[e < 8 ? 0 : (e / 5 | 0) & 1 ? 2 : 3]; if ((x + o) % 320 < 2) q = fl[0]; const g = Math.hypot(x % 160 - 80, k - 20); if (g < 5) q = g < 2 ? R.slate[4] : R.slate[2]; }
        else {
          const v = hash2(tx, ty, 2), n = noise2(x / 7, y / 7, 7) * .6 + noise2(x / 2.6, y / 2.6, 8) * .4; let i = 2 + (v > .7 ? 1 : v < .16 ? -1 : 0) + (n > .7 ? 1 : n < .27 ? -1 : 0); if (lx < 1 || ly < 1) i = 0; else if (lx < 2 || ly < 2) i = 5; else if (lx > 30 || ly > 30) i = 1; else if (lx < 3 || ly < 3) i = Math.max(3, i); q = fl[clamp(i, 0, 5)];
          if (hash2(tx, ty, 5) > .8 && i) { const a = hash2(tx, ty, 6) * 3, k = Math.abs((lx - 16) * Math.sin(a) + (ly - 16) * Math.cos(a) + (noise2(x / 4, y / 4, 3) - .5) * 9); if (k < .7) q = fl[0]; else if (k < 1.6) q = fl[4]; }
          if (ring) { const e = Math.hypot(x - mx, (y - my) * 1.02), a = Math.atan2(y - my, x - mx) / 6.2832 * 12 + 12.5; if (e > 96 && e < 99 || e > 76 && e < 78) q = R.brass[e % 1 > .5 ? 3 : 2]; else if (e > 80 && e < 93 && Math.abs(a % 1 - .5) < (Math.floor(a) % 3 ? .035 : .08)) q = R.brass[3]; else if (e > 78 && e < 96 && i > 0) q = fl[Math.max(0, i - 1)]; }
          else if ((tx + ty) % 2 === 0 && v > .8) { const e = Math.abs(lx - 16) + Math.abs(ly - 16); if (e < 10 && e > 7) q = R.brass[lx < 16 ? 3 : 2]; else if (e < 4) q = R.brass[e < 2 ? 4 : 2]; }
        }
        // Rand: Messingleiste an den Mauern, Moos in den Winkeln, Schatten am Mauerfuß
        const dl = wall(tx - 1, ty) ? lx : 99, dr = wall(tx + 1, ty) ? 31 - lx : 99, du = wall(tx, ty + 1) ? 31 - ly : 99, dd = Math.min(dl, dr, du), dO = wall(tx, ty - 1) ? ly : 99, al = Math.min(dd, dO); if (!winz && al > 6 && al < 9) q = al < 8 ? R.brass[3] : R.brass[1];
        const kante = !boden(tx, ty - 1) || !boden(tx - 1, ty) || !boden(tx + 1, ty) || !boden(tx, ty + 1), mo = noise2(x / 9, y / 9, 9) * .65 + noise2(x / 3, y / 3, 10) * .35 + (kante ? .1 : 0) - Math.min(al, 24) * .004; if (!winz && mo > .69) q = R.moss[mo > .76 ? 3 : mo > .72 ? 2 : 1];
        if (dO < 12) q = mixC(q, INK, .6 - dO * .05); if (dl < 6) q = mixC(q, INK, .4 - dl * .06); if (G[ty + 1] && G[ty + 1][tx] === 'o' && ly > 26) q = ly > 30 ? R.brass[1] : ly > 28 ? R.brass[3] : fl[1]; if (G[ty][tx - 1] === 'o' && lx < 3) q = R.brass[2]; if (G[ty][tx + 1] === 'o' && lx > 28) q = R.brass[2];
      }
      b.d[y * W + x] = C(q);
    }
    // Wurzeln, die aus den Mauern wachsen
    if (!winz) for (let i = 0; i < 9; i++) { let tx = 1 + r() * (this.w - 2) | 0, ty = 2; if (!wall(tx, 1) || !boden(tx, 2)) continue; let x = tx * 32 + r() * 32, y = 34 + r() * 10, a = 1.57 + (r() - .5) * .5, d = 5 + r() * 2; const L = 40 + r() * 60; for (let k = 0; k < L; k++) { a += (r() - .5) * .34 + (1.57 - a) * .02; x += Math.cos(a); y += Math.sin(a); d *= .985; if (y > 64 && !boden(x >> 5, y >> 5)) break; const h = y < 64 ? clamp(65 - (y | 0), 1, 60) : undefined; for (let j = -d / 2; j < d / 2; j++) put(Math.round(x + j), Math.round(y), wl[clamp(Math.floor(4.4 - (j / d + .5) * 3.4 + (noise2(k / 4, j, i) - .5) * 1.6), 0, 5)], h); if (y > 64) put(Math.round(x + d / 2), Math.round(y), mixC(b.get(Math.round(x + d / 2), Math.round(y)) || INK, INK, .5)); if (r() < .05) for (let j = 0; j < 7; j++) put(Math.round(x + j * (r() < .5 ? 1 : -1)), Math.round(y + j * .7), wl[2]); } }
    // Schutt und Schrauben
    if (!winz) for (let i = 0; i < 46; i++) { const x = r() * W | 0, y = r() * H | 0; if (!boden(x >> 5, y >> 5)) continue; if (i % 4) b.ell(x, y, 1 + r() * 1.8, 1 + r(), fl.slice(1)); else { b.ell(x, y, 2, 1.6, R.brass); b.px(x, y, R.brass[0]); } }
  }
}
/* schräger Wurfschatten aus der Silhouette eines Sprites */
function wurf(s, k = .42, farbe = '#140c28') {
  const key = '_s' + k + farbe; if (s[key]) return s[key]; const h = Math.ceil(s.ay * k) + 2, sh = .85, w = s.width + Math.ceil(h * sh), b = new Buf(w, h + 3), c = C(farbe);
  for (let j = 0; j < h; j++) { const sy = Math.round(s.ay - 1 - j / k); if (sy < 0) break; for (let x = 0; x < s.width; x++) if (s.buf ? s.buf.get(x, sy) : 0) b.px(x + Math.round(j * sh), h - j, c); }
  const cv = b.canvas(); cv.ax = s.ax; cv.ay = h; return s[key] = cv;
}
