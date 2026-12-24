'use strict';
/* Verfeinerte Umgebung: Laub aus Einzelblättern, Rinde, Mauerwerk, Fachwerk, Pflanzen */
const RL = { // 8-stufige Laubrampen: Schatten kühl, Licht warm
  linde: ramp('10283c 163c42 1f5642 32743e 4f9440 7ab448 aed058 e0ec84'),
  apfel: ramp('142c34 1c443a 2c6038 487c36 6c9a38 98b844 c8d45c f0f090'),
  ahorn: ramp('38142c 5c1c30 882c30 b44430 d8642c f08c34 fcb84c ffe484'),
  gold: ramp('3c1c2c 64302c 90482c b8682c d88c2c f0b03c fcd45c fff094'),
  birke: ramp('1c3838 2c5440 447240 6c9040 98ac40 c4c44c e8dc64 fcf4a0'),
  tanne: ramp('0c2034 10303c 164644 205e4c 307854 4c9460 78b074 b0d098'),
  farn: ramp('123430 1c4c38 2c6c3c 448c40 68ac48 98c858 c8e078 f0f8b0'),
};
const BLATT = [[[0, 0, 1], [1, 0, 1], [2, 0, 0], [0, 1, 0], [1, 1, 0], [2, 1, -1], [1, 2, -2]], [[1, 0, 1], [0, 1, 1], [1, 1, 0], [2, 1, 0], [1, 2, 0], [2, 2, -1], [3, 2, -2]], [[0, 0, 1], [1, 0, 1], [2, 0, 0], [3, 0, 0], [1, 1, 0], [2, 1, -1], [3, 1, -2]], [[2, 0, 1], [1, 1, 1], [2, 1, 0], [3, 1, 0], [0, 2, 0], [1, 2, -1], [2, 2, -2]]];
function blatt(b, x, y, rp, k, r) { for (const [i, j, s] of BLATT[r() * 4 | 0]) b.px(x + i - 1, y + j - 1, rp[clamp(k + s, 0, rp.length - 1)]); }
/* Krone aus Laubmassen -> Büscheln -> Blättern */
function krone(b, massen, rp, r, o = {}) {
  let x0 = 1e9, x1 = -1e9, y0 = 1e9, y1 = -1e9; for (const [x, y, a, c] of massen) { x0 = Math.min(x0, x - a); x1 = Math.max(x1, x + a); y0 = Math.min(y0, y - c); y1 = Math.max(y1, y + c); }
  const L = (nx, ny) => -nx * .45 - ny * .75, gx = (x0 + x1) / 2, gy = (y0 + y1) / 2, gw = (x1 - x0) / 2, gh = (y1 - y0) / 2, T = o.t || 8.5;
  for (const [mx, my, rx, ry] of massen) {
    b.ell(mx, my + 1, rx * .84, ry * .82, [rp[0], rp[1], rp[1]]);
    for (let i = 0; i < (rx + ry) * 7; i++) { const a = r() * 6.283, q = .5 + r() * .46; blatt(b, mx + Math.cos(a) * rx * q, my + Math.sin(a) * ry * q, rp, 1 + (r() < .4 ? 1 : 0) + (Math.sin(a) < -.3 ? 1 : 0), r); }
    const tufts = [], n = Math.round(rx * ry / (T * T) * 2.7);
    for (let i = 0; i < n; i++) { const a = r() * 6.283, q = Math.sqrt(r()) * .88; tufts.push([Math.cos(a) * q, Math.sin(a) * q]); }
    tufts.sort((p, q) => L(p[0], p[1]) - L(q[0], q[1]));
    for (const [u, v] of tufts) {
      const cx = mx + u * rx, cy = my + v * ry, tr = T * (.75 + r() * .5), base = L(u, v) * .42 + L((cx - gx) / gw, (cy - gy) / gh) * .34;
      const blaetter = []; for (let i = 0; i < tr * tr * .5; i++) { const a = r() * 6.283, q = Math.sqrt(r()); blaetter.push([Math.cos(a) * q, Math.sin(a) * q]); }
      blaetter.sort((p, q) => L(p[0], p[1]) - L(q[0], q[1]));
      for (const [p, q] of blaetter) { const l = base + L(p, q) * .4 + (r() - .5) * .16; blatt(b, cx + p * tr, cy + q * tr * .8, rp, clamp(Math.floor((l + .62) * 5.4) + 1, 1, 6), r); }
    }
  }
}
/* Stamm mit Rindenstruktur, Wurzeln und Moos */
function stamm(b, x, yt, yb, wt, wb, rp, r, o = {}) {
  const sd = r() * 99, bend = o.bend || 0;
  for (const [dx, len] of o.wurzeln || [[-1, 1], [1, 1], [-.4, .7], [.5, .8]]) for (let t = 0; t < 1; t += .02) { const X = x + dx * (wb * .3 + t * wb * .85), Y = yb - 9 + t * (9 + len * 4), w = (1 - t) * wb * .32 + 1; for (let i = -w; i <= w; i++) b.px(X + i, Y, rp[i < -w * .4 ? 3 : i < w * .3 ? 2 : 1]); }
  for (let y = yt; y < yb; y++) {
    const t = (y - yt) / (yb - yt), fl = Math.pow(t, 5) * wb * .35, w = lerp(wt, wb, t * t) / 2 + fl, cx = x + Math.sin(t * 3.14) * bend;
    for (let i = Math.floor(cx - w); i <= cx + w; i++) { const u = (i + .5 - cx) / w; if (Math.abs(u) > 1) continue; const g = noise2(i * .42 + Math.sin(y * .07) * 1.5, y * .085, sd), h = noise2(i * .9, y * .3, sd + 3); let l = .62 - u * .42 - (y < yt + 14 ? .22 * (1 - (y - yt) / 14) : 0) + (g - .5) * .62 + (h - .5) * .18; b.px(i, y, rp[clamp(Math.floor(l * rp.length), 0, rp.length - 1)]); }
  }
  for (let i = 0; i < (o.ast || 1); i++) { const y = lerp(yt + 12, yb - 14, r()), X = x + (r() - .5) * wt * .4; b.ell(X, y, 3, 4, [rp[0]]); b.ell(X, y, 1.6, 2.4, [rp[2]]); b.px(X - 2, y - 3, rp[4]); }
  if (o.moos !== 0) for (let i = 0; i < wb * 1.6; i++) { const X = x - wb * .55 + r() * wb * .6, Y = yb - 2 - r() * r() * (yb - yt) * .5; b.rect(X, Y, 2, 1, R.moss[1 + (r() * 3.4 | 0)]); }
}
function zweig(b, x, y, X, Y, w, rp) { const n = Math.hypot(X - x, Y - y); for (let i = 0; i <= n; i++) { const t = i / n, k = Math.max(1, w * (1 - t * .8)), cx = lerp(x, X, t) + Math.sin(t * 3) * 2, cy = lerp(y, Y, t); for (let j = 0; j < k; j++) b.px(cx + j - k / 2, cy, rp[j < k * .35 ? 3 : j < k * .7 ? 2 : 1]); } }
function streu(b, x, y, w, rp, r, n) { for (let i = 0; i < n; i++) { const a = (r() - .5) * 2; blatt(b, x + a * w, y - r() * 4 + Math.abs(a) * -2, rp, 3 + (r() * 3 | 0), r); } }

function baumLinde(seed, rp, o = {}) {
  return mk(120, 142, 60, 132, b => {
    const r = mulberry(seed), j = () => (r() - .5) * 7;
    stamm(b, 60, 74, 130, 15, 21, R.bark, r, { bend: j() * .7, ast: 2 });
    zweig(b, 58, 92, 28, 66, 8, R.bark); zweig(b, 63, 88, 92, 64, 8, R.bark); zweig(b, 60, 84, 58, 58, 7, R.bark);
    krone(b, [[60 + j(), 30, 34, 24], [27, 48 + j(), 24, 21], [93, 47 + j(), 24, 21], [60, 54, 36, 24], [36 + j(), 68, 24, 17], [84 + j(), 67, 24, 17], [60 + j(), 76, 20, 12]], rp, r);
    if (o.frucht) for (let i = 0; i < 13; i++) { const a = r() * 6.28, q = Math.sqrt(r()) * .86, x = 60 + Math.cos(a) * q * 46, y = 54 + Math.sin(a) * q * 32; b.ell(x, y, 3, 3, o.frucht, { b: .06 }); b.px(x, y - 3, R.bark[1]); }
    streu(b, 60, 134, 30, rp, r, 7);
  });
}
function baumBirke(seed) {
  return mk(96, 146, 48, 136, b => {
    const r = mulberry(seed), W = ramp('4c4860 807c8c b4b0b4 dcd8d0 f8f4e8');
    stamm(b, 48, 44, 134, 8, 12, W, r, { bend: 4, ast: 1, wurzeln: [[-1, .6], [1, .6]] });
    for (let i = 0; i < 15; i++) { const y = 66 + r() * 62, s = r() < .5 ? -1 : 1; b.rect(48 + s * 2 + (s < 0 ? -3 : 0) + 2, y, 3 + r() * 3, 1 + (r() < .4 ? 1 : 0), INK); }
    zweig(b, 50, 82, 24, 60, 4, W); zweig(b, 52, 74, 74, 52, 4, W); zweig(b, 52, 94, 72, 80, 3, W);
    krone(b, [[48, 22, 19, 18], [29, 43, 19, 15], [67, 41, 20, 15], [48, 52, 23, 16], [25, 65, 16, 11], [72, 63, 17, 12], [70, 82, 11, 8]], RL.birke, r, { t: 6.5 });
    streu(b, 48, 137, 22, RL.birke, r, 6);
  });
}
function baumTanne(seed) {
  return mk(100, 158, 50, 148, b => {
    const r = mulberry(seed), rp = RL.tanne; stamm(b, 50, 110, 147, 10, 14, R.bark, r, { ast: 0 });
    for (let k = 0; k < 7; k++) {
      const yb = 128 - k * 17.5, w = 45 - k * 5.6, h = 27;
      const st = []; for (let i = 0; i < w * 9; i++) { const u = (r() * 2 - 1), t = Math.sqrt(r()); st.push([u, t]); } st.sort((p, q) => p[1] < q[1] ? 1 : -1);
      for (const [u, t] of st) { const x = 50 + u * w * t, y = yb - h + t * h - Math.abs(u) * 5 * t + Math.sin(u * 17 + k) * 2.4 * t, l = .5 - u * .36 - t * .22 + (r() - .5) * .3 + k * .02, c = clamp(Math.floor(l * 8), 0, 7), s = u < 0 ? -1 : 1; b.line(x, y, x + s * (2 + r() * 3), y + 3 + r() * 2, rp[c]); if (c > 3) b.px(x, y, rp[Math.min(7, c + 1)]); }
      if (k < 5 && r() < .8) { const x = 50 + (r() - .5) * w; b.ell(x, yb - 4, 2, 3.4, R.amber, { b: -.1 }); }
    }
    b.line(50, 2, 50, 12, rp[5]); b.px(49, 5, rp[6]);
  });
}
function dieEiche() { // Uhreneiche, das Wahrzeichen des Waldes
  return mk(372, 340, 186, 318, b => {
    const r = mulberry(4711), B = ramp('241828 3c2830 583c38 785440 987050 bc9468');
    stamm(b, 186, 130, 312, 104, 128, B, r, { bend: 5, ast: 5, wurzeln: [[-1, 1.5], [-.75, 2], [1, 1.5], [.72, 2.2], [-.3, 1.6], [.34, 1.8]] });
    for (const [x, y, w] of [[60, 120, 34], [312, 116, 34], [120, 90, 26], [252, 84, 26]]) zweig(b, x < 186 ? 160 : 212, 190, x, y, w, B);
    krone(b, [[186, 54, 84, 46], [92, 84, 62, 44], [282, 82, 62, 44], [186, 100, 88, 42], [50, 122, 44, 30], [322, 120, 44, 30], [116, 142, 46, 25], [258, 141, 46, 25], [186, 146, 34, 16]], RL.gold, r, { t: 11 });
    // Zifferblatt
    b.ell(186, 214, 25, 25, R.brass, { b: -.05 }); b.ell(186, 214, 21, 21, R.brass, { b: .2 }); b.ell(186, 214, 19, 19, [C('#d8c8a4'), C('#f0e4c4'), C('#fcf4dc')], { b: .2 });
    for (let i = 0; i < 12; i++) { const s = Math.sin(i * .5236), c = Math.cos(i * .5236); if (i % 3) b.rect(185.5 + s * 16, 213.5 + c * 16, 1, 1, R.boots[1]); else b.line(186 + s * 13, 214 + c * 13, 186 + s * 17, 214 + c * 17, R.boots[0], 2); }
    b.line(186, 214, 186, 201, INK, 2); b.line(186, 214, 195, 219, INK, 2); b.ell(186, 214, 2.4, 2.4, R.coral); for (let i = 0; i < 9; i++) b.px(174 + i, 203 - Math.sin(i / 3) * 3, EYEW);
    // Baumpilze, Efeu, Laternchen
    for (const [x, y] of [[138, 236], [143, 246], [236, 226], [232, 238], [240, 247]]) { b.ell(x, y, 8, 4, R.cream, { clip: (X, Y) => Y <= y + 1 }); b.rect(x - 6, y + 1, 12, 1, R.cream[0]); }
    for (let i = 0; i < 5; i++) { let x = 146 + i * 7, y = 306; for (let k = 0; k < 24 + r() * 22; k++) { x += (r() - .5) * 2.4; y -= 2; b.px(x, y, R.leaf[1]); if (k % 2) blatt(b, x + (r() - .5) * 6, y, RL.linde, 3 + (r() * 3 | 0), r); } }
    for (const [x, y, l] of [[78, 150, 26], [292, 148, 30], [128, 162, 20]]) { b.line(x, y, x, y + l, R.boots[1]); laternchen(b, x, y + l); }
    streu(b, 186, 320, 130, RL.gold, r, 46);
  });
}
function laternchen(b, x, y) { b.rect(x - 4, y, 9, 2, R.slate[1]); b.rect(x - 3, y + 2, 7, 9, R.flame[3]); b.rect(x - 1, y + 4, 3, 6, R.flame[4]); b.rect(x - 4, y + 11, 9, 2, R.slate[1]); b.px(x - 3, y, R.slate[3]); b.rect(x - 4, y + 2, 1, 9, R.slate[0]); b.rect(x + 4, y + 2, 1, 9, R.slate[0]); }

/* Materialien */
function holz(b, x, y, w, h, rp = R.wood, hoch = false, k = 3) { const s = x * 7 + y * 13; for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const a = hoch ? j : i, q = hoch ? i : j, W = hoch ? w : h; const g = noise2(a * .07, q * .85, s); let c = k + (g > .7 ? -1 : g < .24 ? 1 : 0); if (q === 0) c++; if (q === W - 1) c -= 2; b.px(x + i, y + j, rp[clamp(c, 0, rp.length - 1)]); } }
function steine(b, x, y, w, h, rp, bw, bh, r) { b.rect(x, y, w, h, rp[0]); for (let j = 0, q = 0; j < h; j += bh, q++) for (let i = -(q & 1) * bw / 2; i < w; ) { const W = bw * (.7 + r() * .6) | 0, k = 2 + (r() * 2 | 0); for (let v = 0; v < bh - 1; v++) for (let u = 0; u < W - 1; u++) { const X = i + u, Y = j + v; if (X < 0 || X >= w || Y >= h || (u === 0 || u === W - 2) && (v === 0 || v === bh - 2)) continue; const n = noise2((x + X) / 3, (y + Y) / 3, 4); b.px(x + X, y + Y, rp[clamp(k + (v === 0 || u === 0 ? 1 : v === bh - 2 || u === W - 2 ? -1 : 0) + (n > .78 ? 1 : n < .16 ? -1 : 0), 0, rp.length - 1)]); } i += W; } }
function ranke(b, x, y, n, r, rp, bl) { for (let k = 0; k < n; k++) { x += (r() - .5) * 3; y -= 1.6; b.px(x, y, rp[1]); if (r() < .75) blatt(b, x + (r() - .5) * 8, y + (r() - .5) * 4, rp, 2 + (r() * 4 | 0), r); if (bl && r() < .1) { const X = x + (r() - .5) * 8; b.rect(X, y, 2, 2, bl[3]); b.px(X, y, bl[4]); } } }

function hausNeu(o) { const s = hausMalen(o), w = o.w * 32; s.rauch = [(o.kamin ?? w * .76) + (o.kaminw || 17) / 2 + 18 - s.ax, 21 + 0 - s.ay]; return s; }
function hausMalen(o) {
  const w = o.w * 32, wH = 60, rH = o.rh || 76, H = wH + rH + 40, PW = w + 36;
  return mk(PW, H + 8, PW / 2, H, b => {
    const r = mulberry(o.seed), x0 = 18, y1 = H - 1, yw = y1 - wH, P = o.wand || R.cream, D = o.tuer || R.teal, F = o.fach || R.boots, X0 = x0 + 6, X1 = x0 + w - 6;
    // Putz mit Flecken und freiliegendem Mauerwerk
    for (let y = yw - 10; y < y1; y++) for (let x = X0; x < X1; x++) { const n = noise2(x / 9, y / 6, o.seed) * .7 + noise2(x / 3, y / 3, 5) * .3, u = (x - X0) / (X1 - X0); let k = 3 + (n > .66 ? 1 : n < .32 ? -1 : 0) - (u > .86 ? 1 : 0); if (y < yw + 13) k -= y < yw + 9 ? 2 : 1; b.px(x, y, P[clamp(k, 0, 4)]); }
    for (let i = 0; i < 3; i++) { const cx = X0 + 20 + r() * (w - 60), cy = yw + 22 + r() * 18; for (let j = -1; j < 2; j++) for (let k = -1; k < 2; k++) if (r() < .72) { const X = cx + k * 9 + (j & 1) * 4, Y = cy + j * 5; b.rect(X, Y, 8, 4, R.rust[2]); b.rect(X, Y, 8, 1, R.rust[3]); b.rect(X, Y + 3, 8, 1, R.rust[1]); } }
    // Feldsteinsockel
    steine(b, X0 - 1, y1 - 13, X1 - X0 + 2, 13, R.stone, 11, 6, r);
    // Fachwerk mit Holzmaserung, Streben, Holznägeln
    const T = ramp('2c1a22 48282a 643a30 7e4e3a 9c6a4a'), dx = x0 + (o.door ?? w / 2);
    holz(b, X0, yw + 10, X1 - X0, 5, T, false, 2);
    const pf = [X0, X1 - 6, dx - 23, dx + 18]; for (const x of pf) holz(b, x, yw + 6, 6, wH - 18, T, true, 2);
    for (const [a, c] of [[X0 + 6, dx - 24], [dx + 24, X1 - 7]]) { if (c - a < 26) continue; b.line(a, y1 - 16, a + 11, yw + 16, T[2], 3); b.line(a, y1 - 17, a + 11, yw + 15, T[3]); b.line(c, y1 - 16, c - 11, yw + 16, T[2], 3); b.line(c, y1 - 17, c - 11, yw + 15, T[3]); }
    for (const x of pf) for (const y of [yw + 12, y1 - 17]) b.rect(x + 2, y, 2, 2, T[0]);
    // Tür: Steinbogen, Bretter, Eisenbänder, Klopfer
    for (let i = 0; i <= 12; i++) { const a = Math.PI * i / 12, X = dx - Math.cos(a) * 18, Y = y1 - 33 - Math.sin(a) * 13; b.ell(X, Y, 4, 3.6, R.stone, { b: .04 }); } for (const s of [-1, 1]) for (let y = 0; y < 5; y++) b.ell(dx + s * 18, y1 - 4 - y * 7, 4.4, 3.8, R.stone, { b: s < 0 ? .05 : -.08 });
    b.ell(dx, y1 - 33, 15, 11, [INK]); b.rect(dx - 15, y1 - 33, 30, 33, INK); for (let i = 0; i < 5; i++) for (let y = 0; y < 44; y++) for (let k = 0; k < 5; k++) { const X = dx - 13 + i * 5.4 + k, Y = y1 - y; if (Y < y1 - 33 && ((X - dx) / 13) ** 2 + ((Y - y1 + 33) / 9) ** 2 > 1) continue; const g = noise2(X, Y * .12, i); b.px(X, Y, D[clamp((k === 0 ? 3 : k === 4 ? 1 : 2) + (g > .72 ? 1 : g < .2 ? -1 : 0), 0, 4)]); }
    for (const y of [y1 - 31, y1 - 10]) { b.rect(dx - 13, y, 21, 2, R.slate[1]); b.rect(dx - 13, y, 21, 1, R.slate[3]); b.ell(dx + 8, y + 1, 2.4, 2.4, R.slate); } b.ell(dx + 8, y1 - 19, 2.4, 2.4, R.brass, { b: .1 }); b.rect(dx - 4, y1 - 36, 7, 5, R.flame[3]); b.rect(dx - 1, y1 - 36, 1, 5, INK);
    b.rect(dx - 20, y1 - 3, 40, 5, R.stone[4]); b.rect(dx - 20, y1 - 3, 40, 1, R.stone[5]); b.rect(dx - 20, y1 + 1, 40, 1, R.stone[1]); b.rect(dx - 15, y1 + 2, 30, 4, R.stone[3]); b.rect(dx - 15, y1 + 5, 30, 1, R.stone[1]);
    // Fenster: Sprossen, Vorhang, Läden, Blumenkasten
    for (const q of o.win) {
      const x = x0 + q, y = y1 - 44; b.rect(x - 11, y - 1, 22, 24, T[1]); b.rect(x - 9, y + 1, 18, 20, R.flame[2]); for (let j = 0; j < 20; j++) for (let i = 0; i < 18; i++) { const g = Math.hypot(i - 9, j - 13) / 13; b.px(x - 9 + i, y + 1 + j, g < .5 ? R.flame[4] : g < .85 ? R.flame[3] : R.flame[2]); }
      for (let j = 0; j < 15; j++) { const g = 5 - j * .26; for (let i = 0; i < g; i++) { b.px(x - 9 + i, y + 1 + j, i % 2 ? R.white[3] : R.white[2]); b.px(x + 8 - i, y + 1 + j, i % 2 ? R.white[2] : R.white[1]); } }
      b.rect(x - 1, y, 2, 22, T[2]); b.rect(x - 9, y + 9, 18, 2, T[2]); b.line(x + 3, y + 7, x + 6, y + 3, EYEW); b.rect(x - 12, y - 3, 24, 3, T[3]); b.rect(x - 12, y - 3, 24, 1, T[4]);
      for (const s of [-1, 1]) { const X = s < 0 ? x - 19 : x + 12; b.rect(X, y - 1, 7, 24, D[1]); for (let j = 0; j < 7; j++) { b.rect(X + 1, y + j * 3 + 1, 5, 2, D[3]); b.rect(X + 1, y + j * 3 + 2, 5, 1, D[2]); } b.rect(X, y - 1, 7, 1, D[4]); }
      holz(b, x - 13, y + 23, 26, 7, R.wood, false, 3); for (let i = 0; i < 26; i++) blatt(b, x - 12 + r() * 24, y + 19 + r() * 5, RL.farn, 3 + (r() * 3 | 0), r); const BL = [R.coral, R.white, R.mustard, R.plum]; for (let i = 0; i < 9; i++) { const X = x - 12 + i * 2.8, Y = y + 17 + r() * 5, c = BL[(i + o.seed) % 4]; b.rect(X, Y, 3, 2, c[3]); b.px(X + 1, Y - 1, c[4]); b.px(X + 1, Y + 1, c[2]); }
    }
    // Dach: einzelne Biberschwanzziegel
    const K = o.dach, rows = Math.floor(rH / 7), gB = yw + 12, half = t => lerp(w * .36, w / 2 + 13, Math.pow(t, .82)), mid = PW / 2;
    for (let i = 0; i < rows; i++) {
      const t = i / (rows - 1), y = gB - 5 - (rows - 1 - i) * 7, h = half(t), sag = X => Math.round(Math.sin((X - mid + h) / (h * 2) * Math.PI) * 2.4);
      for (let c = Math.floor(-h / 9) - 1; c <= h / 9 + 1; c++) {
        const cx = mid + c * 9 + (i & 1 ? 4 : 0), v = r(), u = (cx - mid + h) / (h * 2); let l = 1.02 - t * .28 - Math.max(0, u - .5) * .62 - (u < .08 ? .16 : 0) + (v - .5) * .34; const alt = v > .955;
        for (let yy = 0; yy < 11; yy++) for (let xx = 0; xx < 9; xx++) { const X = cx + xx; if (X < mid - h || X > mid + h) continue; if (yy > 7 && Math.abs(xx - 4) > 4.6 - (yy - 7) * 1.1) continue; let k = l * K.length - 1 + (xx < 2 && yy < 7 ? .8 : xx > 7 ? -1.1 : 0) + (yy > 8 ? -1.3 : yy > 6 ? .55 : 0) + (noise2(X / 2, (y + yy) / 2, 8) > .78 ? -.6 : 0); const c0 = K[clamp(Math.round(k), 0, K.length - 1)]; b.px(X, y + yy + sag(X), alt ? mixC(c0, R.stone[clamp(Math.round(k) - 1, 0, 5)], .45) : c0); }
      }
    }
    for (let x = mid - half(1); x <= mid + half(1); x++) { const s = Math.round(Math.sin((x - mid + half(1)) / (half(1) * 2) * Math.PI) * 2.4); b.px(x, gB + 6 + s, mixC(K[0], INK, .4)); }
    for (let i = 0; i < 26; i++) { const x = mid - half(1) + r() * w * .7, t = .45 + r() * .5; if (b.get(x - 3, gB - (1 - t) * rH) && b.get(x + 3, gB - (1 - t) * rH)) blatt(b, x, gB - (1 - t) * rH, R.moss.concat([R.moss[4], R.moss[4], R.moss[4]]), 1 + (r() * 3 | 0), r); }
    // First
    const yt = gB - 5 - (rows - 1) * 7; for (let x = mid - half(0) - 2; x < mid + half(0); x += 9) { b.ell(x + 5, yt + 1, 6, 4.4, K, { b: .12 }); b.px(x + 8, yt + 3, K[0]); }
    // Gaube
    if (o.gaube) { const gx = x0 + o.gaube, gy = gB - rH * .5; b.poly([[gx - 13, gy - 6], [gx, gy - 19], [gx + 13, gy - 6], [gx + 13, gy + 15], [gx - 13, gy + 15]], P, { b: -.05 }); b.rect(gx - 7, gy - 4, 14, 14, T[1]); b.rect(gx - 5, gy - 2, 10, 10, R.flame[3]); b.rect(gx - 3, gy + 1, 6, 6, R.flame[4]); b.rect(gx - 1, gy - 2, 1, 10, T[2]); b.rect(gx - 5, gy + 2, 10, 1, T[2]); holz(b, gx - 9, gy + 10, 18, 3, T, false, 3); for (let i = 0; i < 18; i++) for (const s of [-1, 1]) for (let j = 0; j < 6; j++) b.px(gx + s * i, gy - 21 + i + j, K[clamp((s < 0 ? 4 : 2) - (j > 3 ? 1 : 0) - (i % 5 === 4 ? 1 : 0) + (j === 0 ? 1 : 0), 0, K.length - 1)]); }
    // Schornstein mit Ziegeln
    const cx = x0 + (o.kamin ?? w * .76), cw = o.kaminw || 17; steine(b, cx, yt - 13, cw, 30, R.rust.slice(0, 5), 8, 5, r); for (let y = 0; y < 30; y++) { b.px(cx + cw - 1, yt - 13 + y, R.rust[0]); b.px(cx + cw - 2, yt - 13 + y, R.rust[1]); } b.rect(cx - 2, yt - 17, cw + 4, 5, R.stone[3]); b.rect(cx - 2, yt - 17, cw + 4, 1, R.stone[5]); b.rect(cx - 2, yt - 13, cw + 4, 1, R.stone[1]); b.rect(cx + 3, yt - 19, cw - 6, 3, R.rust[2]);
    // Efeu
    if (o.efeu) for (let i = 0; i < o.efeu; i++) ranke(b, X0 + 1 + r() * 20, y1 - 2, 26 + r() * 26, r, RL.linde, o.bl); if (o.efeuR) for (let i = 0; i < o.efeuR; i++) ranke(b, X1 - 2 - r() * 20, y1 - 2, 22 + r() * 24, r, RL.linde, o.bl);
    // Laterne neben der Tür, Schild
    b.line(dx - 25, y1 - 40, dx - 25, y1 - 37, R.slate[1]); laternchen(b, dx - 25, y1 - 37);
    if (o.schild) { const x = dx + 25, y = yw + 13; b.line(x, y, x + 20, y, R.slate[1], 2); b.line(x + 1, y + 7, x + 7, y, R.slate[2]); b.px(x + 4, y + 3, R.slate[4]); b.line(x + 6, y, x + 6, y + 4, R.slate[1]); b.line(x + 17, y, x + 17, y + 4, R.slate[1]); holz(b, x + 1, y + 4, 21, 17, R.wood, false, 3); b.rect(x + 1, y + 4, 1, 17, R.wood[5]); const X = x + 11, Y = y + 12; if (o.schild === 'lampe') laternchen(b, X, Y - 6); if (o.schild === 'knopf') { b.ell(X, Y, 6.6, 6.6, R.coral); b.ell(X, Y, 4.6, 4.6, [R.coral[2]]); for (const [i, j] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) b.px(X + i, Y + j, INK); } if (o.schild === 'brot') { b.ell(X, Y + 1, 8, 5, R.pumpkin, { b: -.05 }); for (const i of [-4, 0, 4]) b.line(X + i - 1, Y - 2, X + i + 1, Y + 1, R.cream[3]); } if (o.schild === 'blume') { for (const [i, j] of [[0, -3], [3, 0], [0, 3], [-3, 0]]) b.ell(X + i, Y + j, 2.6, 2.6, R.plum, { b: .1 }); b.ell(X, Y, 2, 2, R.mustard); } }
    if (o.markise) { const x = x0 + o.markise, y = y1 - 52; for (let i = 0; i < 44; i++) for (let j = 0; j < 13; j++) { const s = (i >> 2) & 1, X = x - 22 + i - (j > 6 ? 0 : 0); if (j > 10 && (i & 3) % 3 === 0) continue; b.px(X, y + j, (s ? R.coral : R.white)[clamp(4 - (j >> 2), 1, 4)]); } }
    // Kleinkram am Sockel
    for (const [k, q] of o.deko || []) { const x = x0 + q, y = y1 + 3; if (k === 'holz') { for (let j = 0; j < 3; j++) for (let i = 0; i < 4 - j; i++) { const X = x + i * 9 + j * 4.5, Y = y - 5 - j * 7; b.ell(X, Y, 4.8, 4.2, R.bark); b.ell(X, Y, 3.6, 3, [R.cream[1], R.cream[2]]); b.ell(X, Y, 1.4, 1.2, [R.wood[2]]); } } if (k === 'sack') { for (const i of [0, 13]) { b.ell(x + i, y - 8, 7.6, 9, R.cream, { b: -.12 }); b.rect(x + i - 3, y - 18, 6, 3, R.cream[2]); b.rect(x + i - 3, y - 16, 6, 1, R.coral[2]); b.line(x + i - 2, y - 8, x + i + 2, y - 8, R.cream[0]); } } if (k === 'korb') { b.ell(x, y - 6, 9, 6.4, R.wood); for (let i = -7; i < 8; i += 3) b.line(x + i, y - 9, x + i, y - 2, R.wood[1]); for (let i = 0; i < 6; i++) b.ell(x - 6 + i * 2.5, y - 11 - (i & 1) * 2, 2.8, 2.8, i % 2 ? R.red : R.shellG); } if (k === 'topf') { b.poly([[x - 6, y - 9], [x + 6, y - 9], [x + 4, y], [x - 4, y]], R.rust); b.rect(x - 7, y - 11, 14, 3, R.rust[3]); for (let i = 0; i < 40; i++) blatt(b, x + (r() - .5) * 15, y - 13 - r() * 12, RL.farn, 2 + (r() * 4 | 0), r); for (let i = 0; i < 5; i++) b.ell(x - 6 + r() * 12, y - 14 - r() * 10, 1.8, 1.8, R.coral); } }
  });
}
function windig() { // was im Wind lebt: 1 = Baumkrone, 2 = biegsame Pflanze
  for (const s of [...S.baum, ...S.tanne, S.eiche]) s.wind = 1; for (const s of S.tanne) s.weht = .7; S.eiche.weht = .8; S.eiche.glut = 1; for (const s of [S.busch, S.beere, S.rosen]) { s.wind = 1; s.weht = .5; }
  for (const k of ['farn', 'blume1', 'blume2', 'blume3', 'blume4', 'lupine', 'sonnenblume', 'schilf']) S[k].wind = 2; for (const s of [...S.halm, S.gras[0]]) s.wind = 2; for (const s of S.halm) s.weht = 1.5;
}
function buildUmgebung() {
  S.baum = [baumLinde(3, RL.linde), baumLinde(18, RL.apfel, { frucht: R.red }), baumLinde(23, RL.ahorn), baumBirke(5), baumLinde(41, RL.gold), baumBirke(12), baumLinde(57, RL.linde)]; S.tanne = [baumTanne(4), baumTanne(9)]; S.eiche = dieEiche();
  S.haus1 = hausNeu({ w: 6, seed: 2, dach: R.slate, win: [38, 154], schild: 'lampe', tuer: R.coral, gaube: 60, efeu: 4, deko: [['holz', 134], ['topf', 60]] });
  S.haus2 = hausNeu({ w: 6, seed: 5, dach: R.coral, win: [38, 154], schild: 'knopf', kamin: 28, markise: 154, efeuR: 3, bl: R.white, deko: [['korb', 126], ['sack', 24]] });
  S.haus3 = hausNeu({ w: 6, seed: 9, dach: R.rust, win: [36, 156], schild: 'brot', tuer: R.shellG, rh: 84, kaminw: 26, gaube: 66, deko: [['sack', 130], ['holz', 30]] });
  S.haus4 = hausNeu({ w: 5, seed: 12, dach: R.plum, win: [32, 128], schild: 'blume', tuer: R.mustard, efeu: 8, efeuR: 6, bl: R.plum, deko: [['topf', 28], ['topf', 126]] });
  // Büsche & Pflanzen
  const busch = (rp, sd, fn) => mk(52, 46, 26, 41, b => { const r = mulberry(sd); b.ell(26, 39, 17, 4, [R.bark[0]]); krone(b, [[26, 20, 19, 14], [14, 28, 12, 10], [38, 28, 12, 10], [26, 32, 16, 8]], rp, r, { t: 6 }); fn && fn(b, r); });
  S.busch = busch(RL.linde, 5); S.beere = busch(RL.apfel, 6, (b, r) => { for (let i = 0; i < 14; i++) { const x = 9 + r() * 34, y = 13 + r() * 22; b.ell(x, y, 2.3, 2.3, R.red, { b: .08 }); b.px(x - 1, y - 1, EYEW); } });
  S.rosen = busch(RL.farn, 7, (b, r) => { for (let i = 0; i < 10; i++) { const x = 9 + r() * 34, y = 11 + r() * 23; b.ell(x, y, 3.4, 3, R.coral, { b: .05 }); b.ell(x, y, 1.4, 1.2, [R.coral[1]]); } });
  const halme = (sway, sd) => mk(42, 44, 21, 40, b => { const r = mulberry(sd), H = []; for (let i = 0; i < 40; i++) H.push([3 + r() * 36, 32 + r() * 8, 13 + r() * 18, (r() - .5) * 9]); H.sort((p, q) => p[1] - q[1]); for (const [x, y, h, t] of H) { const k = 2 + (r() * 3 | 0) + (y > 36 ? 1 : 0); for (let j = 0; j < h; j++) { const u = j / h, X = x + t * u * u + sway * u * u; b.px(X, y - j, RL.farn[clamp(k + (u > .75 ? 2 : u > .4 ? 1 : u < .15 ? -1 : 0), 0, 7)]); if (u < .5) b.px(X + 1, y - j, RL.farn[clamp(k - 1, 0, 7)]); } } for (let i = 0; i < 3; i++) { const x = 9 + i * 12; b.rect(x + sway, 12 + i % 2 * 4, 2, 5, R.mustard[3]); b.px(x + sway, 12 + i % 2 * 4, R.mustard[4]); } });
  S.gras = [halme(0, 12), halme(2.4, 12)]; S.farn = mk(56, 44, 28, 38, b => { for (const k of [0, 8, 1, 7, 2, 6, 3, 5, 4]) { const a = Math.PI * (k + .5) / 9, L = 24 - Math.abs(k - 4), c = 3 + (k < 4 ? 1 : 0) - (k > 6 ? 1 : 0); for (let t = 0; t < 1; t += .035) { const x = 28 - Math.cos(a) * L * t, y = 37 - Math.sin(a) * 30 * t + t * t * 13, w = Math.sin(Math.min(1, t * 1.15) * 3.1) * 5; b.px(x, y, RL.farn[1]); if (Math.round(t / .035) % 2) { b.line(x, y, x - 1, y - w, RL.farn[c + (t > .55 ? 2 : 1)]); b.line(x, y, x + 1, y + w * .8, RL.farn[c - (t > .55 ? 0 : 1)]); } } } });
  const blume = (n, c, sd) => S[n] = mk(30, 32, 15, 28, b => { const r = mulberry(sd); for (let i = 0; i < 12; i++) blatt(b, 5 + r() * 20, 20 + r() * 7, RL.farn, 2 + (r() * 4 | 0), r); for (const [x, y] of [[7, 14], [15, 8], [23, 13], [11, 19], [20, 20]]) { b.line(x, y, x + (15 - x) * .15, 27, RL.farn[2]); for (const [i, j, k] of [[-2, -1, 4], [1, -1, 3], [-2, 1, 3], [1, 1, 2], [0, -2, 4], [0, 2, 2]]) b.rect(x + i, y + j, 2, 1, c[k]); b.rect(x, y, 1, 1, R.mustard[4]); b.px(x + 1, y, R.rust[3]); } });
  blume('blume1', R.coral, 1); blume('blume2', R.white, 2); blume('blume3', R.mustard, 3); blume('blume4', R.plum, 4);
  S.lupine = mk(34, 50, 17, 45, b => { const r = mulberry(9); for (let i = 0; i < 16; i++) blatt(b, 6 + r() * 22, 34 + r() * 9, RL.farn, 2 + (r() * 4 | 0), r); for (const [x, h, c] of [[9, 26, R.plum], [18, 36, R.blue], [26, 24, R.coral]]) { b.line(x, 44, x, 44 - h, RL.farn[3]); for (let y = 0; y < h * .62; y++) { const w = 1 + y / h * 5; for (let i = -w; i <= w; i++) if ((i + y) & 1 || y % 3) b.px(x + i, 44 - h + y, c[clamp((i < 0 ? 4 : 3) - (y % 3 === 2 ? 2 : 0), 1, 4)]); } } });
  S.sonnenblume = mk(34, 62, 17, 57, b => { b.line(17, 57, 17, 18, RL.farn[3], 2); for (const [x, y, s] of [[17, 44, -1], [18, 36, 1]]) for (let i = 0; i < 9; i++) b.line(x + s * i, y - Math.sin(i / 3) * 4, x + s * i, y + 3 - i * .2, RL.farn[4 + (i & 1)]); for (let i = 0; i < 16; i++) { const a = i * .3927; b.line(17 + Math.cos(a) * 6, 14 + Math.sin(a) * 6, 17 + Math.cos(a) * 12, 14 + Math.sin(a) * 12, i & 1 ? R.mustard[3] : R.amber[3], 2); } b.ell(17, 14, 6.4, 6.4, R.boots); for (let i = 0; i < 12; i++) b.px(13 + i * 3 % 9, 10 + i % 8, R.wood[3]); });
  S.pilz = mk(38, 36, 19, 32, b => { for (const [x, y, s] of [[13, 30, 1], [26, 31, .72], [20, 32, .45]]) { b.poly([[x - 3 * s, y - 13 * s], [x + 3 * s, y - 13 * s], [x + 4 * s, y], [x - 4 * s, y]], R.cream); b.ell(x, y - 13 * s, 11 * s, 9 * s, R.amber, { clip: (X, Y) => Y < y - 10 * s, b: .02 }); b.rect(x - 9 * s, y - 11 * s, 18 * s, 2, R.cream[1]); for (let i = -8; i < 9; i += 2) b.px(x + i * s, y - 10 * s, R.cream[0]); b.ell(x - 4 * s, y - 18 * s, 2.4 * s, 1.4 * s, [R.amber[5]]); } });
  const fels = (w, h, sd) => mk(w + 12, h + 12, (w + 12) / 2, h + 7, b => { const r = mulberry(sd), cx = (w + 12) / 2, cy = h / 2 + 6, fl = []; for (let i = 0; i < 9; i++) fl.push([cx + (r() - .5) * w * .8, cy + (r() - .5) * h * .8, (r() - .5) * .3]); for (let y = 0; y < h + 12; y++) for (let x = 0; x < w + 12; x++) { const nx = (x - cx) / (w / 2), ny = (y - cy) / (h / 2), wob = noise2(x / 6, y / 6, sd) * .22; if (Math.pow(Math.abs(nx), 2.4) + Math.pow(Math.abs(ny), 2.4) + wob > 1.08) continue; let b1 = 1e9, b2 = 1e9, q = 0; for (const f of fl) { const e = Math.hypot(x - f[0], (y - f[1]) * 1.2); if (e < b1) { b2 = b1; b1 = e; q = f[2]; } else if (e < b2) b2 = e; } let l = .5 - nx * .24 - ny * .38 + q + (noise2(x / 2, y / 2, sd + 2) - .5) * .16; if (b2 - b1 < 1.1) l -= .28; b.px(x, y, R.stone[clamp(Math.floor(l * 6), 0, 5)]); } for (let i = 0; i < w * .9; i++) { const x = cx + (r() - .5) * w * .8, y = cy - h * .3 + r() * h * .3; if (b.get(x, y)) b.rect(x, y, 2, 1, R.moss[2 + (r() * 3 | 0)]); } });
  S.stein = fels(34, 26, 3); S.fels = fels(58, 46, 8); S.stein2 = fels(24, 16, 14);
  S.stumpf = mk(52, 44, 26, 38, b => { const r = mulberry(3); stamm(b, 26, 14, 37, 30, 32, R.bark, r, { ast: 1 }); b.ell(26, 14, 16, 8, R.bark, { b: .1 }); b.ell(26, 13.6, 14, 6.6, R.cream, { b: -.02 }); for (const k of [11, 8, 5, 2]) for (let a = 0; a < 6.3; a += .06) b.px(26 + Math.cos(a) * k, 13.6 + Math.sin(a) * k * .47, R.wood[3]); b.line(26, 13, 37, 16, R.wood[2]); });
  S.stamm = mk(104, 52, 52, 45, b => { const r = mulberry(5); for (let y = 0; y < 30; y++) for (let x = 0; x < 86; x++) { const v = (y - 15) / 15, e = Math.sqrt(1 - v * v) * 7; if (x < 8 - e) continue; const g = noise2(x * .09, y * .55, 3); b.px(6 + x, 12 + y, R.bark[clamp(Math.floor((.6 - v * .38 + (g - .5) * .6) * 5), 0, 4)]); } b.ell(91, 27, 9, 15, R.cream, { b: -.12 }); b.ell(91, 27, 6.6, 11.6, [R.bark[0]]); b.ell(92, 28, 5, 9, [R.shadow[0]]); for (let i = 0; i < 90; i++) blatt(b, 14 + r() * 64, 12 + r() * r() * 12, R.moss.concat([R.moss[4], R.moss[4], R.moss[4]]), 1 + (r() * 4 | 0), r); for (const x of [30, 38, 62]) { b.rect(x, 5, 2, 7, R.cream[3]); b.ell(x + 1, 5, 4, 3, R.coral, { clip: (X, Y) => Y < 6 }); } });
  S.schilf = mk(40, 60, 20, 54, b => { const r = mulberry(4); for (let i = 0; i < 18; i++) { const x = 5 + r() * 30, h = 26 + r() * 22, t = (r() - .5) * 8; for (let j = 0; j < h; j++) b.px(x + t * (j / h) ** 2, 53 - j, RL.farn[clamp(2 + (r() * 2 | 0) + (j / h * 3 | 0), 0, 7)]); if (i % 3 === 0) { b.rect(x + t - 1, 53 - h, 3, 9, R.boots[2]); b.rect(x + t - 1, 53 - h, 1, 9, R.boots[4]); } } });
  S.seerose = mk(44, 24, 22, 14, b => { for (const [x, y, q] of [[13, 14, 10], [31, 11, 9]]) { b.ell(x, y, q, q * .55, RL.farn.slice(2, 7)); b.poly([[x, y], [x + q, y - 3], [x + q, y + 2]], 0); b.line(x, y, x - q + 2, y, RL.farn[2]); b.line(x, y, x - 3, y - q * .5, RL.farn[2]); } for (const [i, j, k] of [[-4, 0, 2], [4, 0, 2], [-2, -3, 4], [2, -3, 3], [0, -4, 4], [0, 0, 3]]) b.ell(17 + i, 8 + j, 2.4, 2.4, R.coral, { b: k * .05 }); b.rect(16, 6, 2, 2, R.mustard[4]); });
  // Zäune, Schilder, Laternen
  S.zaun = mk(34, 34, 17, 29, b => { holz(b, 0, 12, 34, 5, R.wood, false, 3); holz(b, 0, 21, 34, 4, R.wood, false, 2); for (const x of [2, 13, 24]) { holz(b, x, 5, 7, 24, R.wood, true, 3); b.rect(x + 1, 3, 5, 2, R.wood[4]); b.rect(x + 2, 2, 3, 1, R.wood[5]); b.px(x + 3, 14, R.slate[1]); b.px(x + 3, 22, R.slate[1]); b.rect(x, 26, 3, 2, R.moss[2]); } });
  S.zaunV = mk(14, 46, 7, 40, b => { holz(b, 5, 4, 5, 34, R.wood, true, 3); holz(b, 3, 5, 8, 12, R.wood, true, 3); b.rect(4, 3, 6, 2, R.wood[5]); b.rect(4, 15, 6, 1, R.wood[1]); });
  S.schild = mk(42, 42, 21, 37, b => { const r = mulberry(1); holz(b, 18, 18, 6, 19, R.wood, true, 2); holz(b, 3, 4, 35, 8, R.wood, false, 4); holz(b, 4, 12, 34, 8, R.wood, false, 3); b.rect(3, 4, 1, 8, R.wood[5]); for (const y of [8, 15]) for (let x = 8; x < 33; x += 1) if (r() < .72) b.px(x, y + (r() < .2 ? 1 : 0), R.wood[0]); for (const [x, y] of [[5, 7], [35, 7], [6, 15], [35, 15]]) b.px(x, y, R.slate[3]); for (let i = 0; i < 12; i++) blatt(b, 14 + r() * 14, 34 + r() * 3, RL.farn, 3 + (r() * 3 | 0), r); });
  const lampe = on => mk(40, 88, 20, 82, b => { b.ell(20, 80, 10, 4.4, R.stone); b.ell(20, 77, 7, 3.4, R.slate); b.rect(18, 32, 5, 45, R.slate[1]); b.rect(18, 32, 2, 45, R.slate[3]); b.px(18, 40, R.slate[4]); for (const y of [36, 56, 70]) { b.ell(20.5, y, 4.4, 2.4, R.brass); } b.line(12, 40, 17, 46, R.slate[2]); b.line(28, 40, 23, 46, R.slate[2]); b.ell(11, 39, 2, 2, R.brass); b.ell(29, 39, 2, 2, R.brass); b.poly([[10, 12], [31, 12], [27, 32], [14, 32]], on ? [R.flame[2], R.flame[3], R.flame[3], R.flame[4]] : [R.slate[0], R.slate[1], R.slate[2], R.slate[3]]); if (on) { b.ell(20.5, 23, 4.4, 7.4, [R.flame[4]]); b.ell(20.5, 25, 2, 4, [EYEW]); } else b.line(14, 16, 16, 27, R.slate[4]); b.line(10, 12, 14, 32, R.slate[0]); b.line(30, 12, 26, 32, R.slate[0]); b.line(17, 12, 18, 32, R.slate[1]); b.line(24, 12, 23, 32, R.slate[1]); b.rect(12, 31, 17, 3, R.brass[2]); b.rect(12, 31, 17, 1, R.brass[4]); b.poly([[7, 12], [34, 12], [25, 4], [16, 4]], R.slate); b.rect(7, 11, 27, 2, R.slate[1]); b.ell(20.5, 3, 2.4, 2.4, R.brass, { b: .1 }); });
  S.lampe = [lampe(0), lampe(1)];
  // Gefäße, Kisten, Truhen
  S.topf = mk(32, 36, 16, 31, b => { b.ell(16, 20, 12, 11, R.rust); for (let y = 16; y < 24; y++) for (let x = 3; x < 30; x++) if (b.get(x, y)) { const k = (x + y) % 6; if (y === 16 || y === 23) b.px(x, y, R.cream[2]); else if (k < 2) b.px(x, y, x < 16 ? R.teal[4] : R.teal[3]); } b.rect(10, 5, 13, 6, R.rust[2]); b.rect(10, 5, 3, 6, R.rust[4]); b.ell(16, 5, 8.6, 3.2, R.rust, { b: .14 }); b.ell(16, 5, 6, 1.8, [R.shadow[0]]); b.line(6, 14, 8, 11, R.rust[5]); });
  S.fass = mk(36, 46, 18, 41, b => { for (let y = 0; y < 34; y++) { const w = 13 + Math.sin(y / 34 * 3.14) * 3.4; for (let x = -w; x <= w; x++) { const u = x / w, g = noise2((18 + x) * .6, y * .1, 3), s = Math.floor((x + 40) / 5.4) % 2; b.px(18 + x, 7 + y, R.wood[clamp(Math.floor((.62 - Math.abs(u + .3) * .5 + (g - .5) * .4) * 6) - (Math.floor(x + 40) % 5 === 0 ? 1 : 0), 0, 5)]); } } for (const y of [13, 32]) for (let x = 2; x < 34; x++) for (let j = 0; j < 4; j++) if (b.get(x, y + j)) b.px(x, y + j, R.slate[clamp((x < 12 ? 3 : x < 24 ? 2 : 1) + (j === 0 ? 1 : j === 3 ? -1 : 0), 0, 4)]); b.ell(18, 8, 13, 4.6, R.wood, { b: .08 }); b.ell(18, 8, 10.4, 3.2, [R.wood[3]]); for (let x = 9; x < 28; x += 4) b.line(x, 6, x, 10, R.wood[2]); b.ell(18, 26, 2, 2, R.boots); });
  S.kiste = mk(40, 44, 20, 39, b => { for (let i = 0; i < 4; i++) holz(b, 3, 4 + i * 3, 34, 3, R.wood, false, 4); for (let i = 0; i < 4; i++) holz(b, 3, 17 + i * 5.5 | 0, 34, 6, R.wood, false, 2); for (let i = 0; i < 22; i++) { const x = 6 + i * 1.3, y = 37 - i * .85; b.rect(x, y - 3, 2, 5, R.wood[3]); b.px(x, y - 3, R.wood[5]); } holz(b, 3, 15, 34, 4, R.wood, false, 4); holz(b, 3, 35, 34, 4, R.wood, false, 3); holz(b, 3, 16, 5, 23, R.wood, true, 3); holz(b, 32, 16, 5, 23, R.wood, true, 3); for (const x of [5, 34]) for (const y of [17, 36]) b.px(x, y, R.slate[4]); });
  const truhe = (op, gr) => mk(48, 50, 24, 43, b => { const W = gr ? R.plum : R.wood, M = R.brass; for (let i = 0; i < 3; i++) holz(b, 5, 23 + i * 7, 38, 7, W, false, 2); b.rect(5, 22, 38, 2, W[0]); for (const x of [5, 38]) { b.rect(x, 22, 5, 21, M[2]); b.rect(x, 22, 1, 21, M[4]); b.rect(x + 4, 22, 1, 21, M[1]); for (const y of [26, 33, 40]) b.rect(x + 2, y, 1, 1, M[5]); } b.rect(5, 41, 38, 2, M[1]); if (op) { b.rect(5, 4, 38, 14, W[1]); b.rect(7, 6, 34, 10, W[0]); b.rect(5, 3, 38, 2, M[4]); b.rect(7, 15, 34, 9, R.shadow[0]); b.rect(10, 19, 28, 5, gr ? R.plum[1] : R.coral[1]); for (let i = 12; i < 36; i += 5) b.px(i, 20, M[4]); } else { for (let y = 0; y < 16; y++) for (let x = 5; x < 43; x++) { const v = y / 16; if (y < 3 && (x < 8 - y || x > 39 + y)) continue; const g = noise2(x * .08, y * .8, 6); b.px(x, 7 + y, W[clamp(Math.floor((.98 - v * .62 + (g - .5) * .3) * W.length), 0, W.length - 1)]); } for (const x of [5, 38]) { b.rect(x, 9, 5, 14, M[3]); b.rect(x, 9, 1, 14, M[5]); b.rect(x + 4, 9, 1, 14, M[1]); } b.rect(5, 20, 38, 3, M[2]); b.rect(5, 20, 38, 1, M[4]); b.poly([[18, 17], [30, 17], [30, 27], [24, 31], [18, 27]], M, { b: .05 }); if (gr) { b.ell(24, 23, 4.6, 4.6, R.coral); for (const [i, j] of [[-2, -2], [1, -2], [-2, 1], [1, 1]]) b.px(24 + i, 23 + j, INK); } else { b.ell(24, 22, 2, 2, [INK]); b.rect(23, 23, 2, 4, INK); } } });
  S.truhe = [truhe(0), truhe(1)]; S.truheG = [truhe(0, 1), truhe(1, 1)];
  S.brunnen = mk(92, 112, 46, 102, b => { const r = mulberry(6); b.ell(46, 84, 38, 18, R.stone, { b: -.15 }); for (let q = 0; q < 3; q++) for (let i = 0; i < 17; i++) { const a = Math.PI * (i + (q & 1) * .5) / 16; b.ell(46 + Math.cos(a) * 36, 74 + q * 7 + Math.sin(a) * 15, 5, 4, R.stone, { b: Math.cos(a) * -.16 + (r() - .5) * .12 }); } b.ell(46, 70, 40, 18, R.stone, { b: .1 }); b.ell(46, 69, 32, 13, [R.stone[1]]); b.ell(46, 71, 30, 11, R.blue, { b: -.08 }); for (const [x, y, l] of [[30, 70, 9], [48, 75, 12], [54, 66, 7]]) b.line(x, y, x + l, y, R.blue[4]); for (const x of [9, 77]) holz(b, x, 28, 7, 44, R.wood, true, 3); holz(b, 14, 40, 64, 5, R.wood, false, 3); b.line(44, 45, 44, 56, R.cream[2]); b.line(47, 45, 47, 56, R.cream[1]); holz(b, 39, 56, 14, 11, R.wood, true, 3); b.rect(38, 58, 16, 2, R.slate[3]); for (let i = 0; i < 6; i++) { const y = 4 + i * 5, w = 8 + i * 7.6; for (let c = -w; c < w; c += 8) for (let v = 0; v < 8; v++) for (let u = 0; u < 7; u++) if (c + u < w) b.px(46 + c + u, y + v, R.slate[clamp((c < 0 ? 4 : 2) - (u > 5 ? 1 : 0) - (v > 5 ? 1 : 0) + (v === 0 ? 1 : 0), 0, 4)]); } for (let i = 0; i < 20; i++) blatt(b, 8 + r() * 22, 92 + r() * 8, RL.farn, 2 + (r() * 4 | 0), r); });
  S.sonnenuhr = mk(152, 128, 76, 110, b => { const r = mulberry(8); for (const [y, rx, ry] of [[88, 70, 33], [78, 58, 27]]) { b.ell(76, y + 9, rx, ry, R.stone, { b: -.18 }); b.ell(76, y, rx, ry, R.stone, { b: .06 }); for (let i = 0; i < 26; i++) { const a = i * .2417; b.line(76 + Math.cos(a) * rx * .84, y + Math.sin(a) * ry * .84, 76 + Math.cos(a) * (rx - 1), y + Math.sin(a) * (ry - 1), R.stone[1]); if (Math.sin(a) > .1) b.line(76 + Math.cos(a) * rx, y + Math.sin(a) * ry, 76 + Math.cos(a) * rx, y + 8 + Math.sin(a) * ry, R.stone[1]); } } b.ell(76, 77, 47, 21, R.brass, { b: -.05 }); b.ell(76, 76, 44, 19, [C('#dcc8a0'), C('#ecdcb8'), C('#f8ecd0')], { b: .15 }); for (let i = 0; i < 24; i++) { const a = i * .2618, c = Math.cos(a), s = Math.sin(a); b.line(76 + c * (i % 2 ? 40 : 35), 76 + s * (i % 2 ? 17 : 15), 76 + c * 42, 76 + s * 18, R.boots[i % 2 ? 2 : 1]); } for (let a = 0; a < 6.3; a += .03) b.px(76 + Math.cos(a) * 28, 76 + Math.sin(a) * 12, R.mustard[1]); b.poly([[76, 78], [112, 69], [108, 75]], [C('#b09878')]); b.poly([[70, 79], [80, 79], [77, 12], [75, 12]], R.brass); b.poly([[77, 14], [80, 79], [99, 76]], [R.brass[1], R.brass[2], R.brass[2], R.brass[3]]); for (const y of [36, 52, 66]) b.ell(85 - (66 - y) * .12, y, 2.6, 3, [R.brass[0]]); b.ell(76, 9, 6, 6, R.brass, { b: .1 }); for (let i = 0; i < 8; i++) { const a = i * .785; b.line(76 + Math.cos(a) * 6, 9 + Math.sin(a) * 6, 76 + Math.cos(a) * 8.6, 9 + Math.sin(a) * 8.6, R.brass[4]); } b.ell(76, 9, 3, 3, R.flame, { b: .2 }); for (let i = 0; i < 26; i++) { const a = 1.6 + r() * 1.6; blatt(b, 76 + Math.cos(a) * 68, 94 + Math.sin(a) * 32, RL.farn, 2 + (r() * 4 | 0), r); } });
  // Mittagsstein: Sonnenscheibe aus Stein auf gestuftem Sockel
  const mittag = on => mk(84, 92, 42, 80, b => {
    const r = mulberry(11), F = on ? R.flame : R.grey; b.ell(42, 76, 36, 12, R.stone, { b: -.18 }); b.ell(42, 72, 34, 11, R.stone, { b: .06 });
    steine(b, 20, 58, 44, 15, R.stone, 12, 7, r); b.rect(17, 54, 50, 5, R.stone[4]); b.rect(17, 54, 50, 1, R.stone[5]); b.rect(17, 58, 50, 1, R.stone[1]);
    for (let i = 0; i < 12; i++) { const q = i * .5236 + .26, c = Math.cos(q), t = Math.sin(q); b.poly([[42 + c * 22 - t * 5, 31 + t * 22 + c * 5], [42 + c * 31, 31 + t * 31], [42 + c * 22 + t * 5, 31 + t * 22 - c * 5]], [R.stone[clamp(Math.round(3 - c - t * 1.4), 1, 5)]]); }
    b.ell(42, 31, 25, 25, R.stone, { b: -.06 }); b.ell(42, 31, 21, 21, R.stone, { b: -.24 }); b.ell(42, 31, 18, 18, R.stone, { b: .06 });
    for (let i = 0; i < 24; i++) { const q = i * .2618; b.line(42 + Math.cos(q) * (i % 2 ? 15 : 12), 31 + Math.sin(q) * (i % 2 ? 15 : 12), 42 + Math.cos(q) * 17, 31 + Math.sin(q) * 17, on ? R.flame[3] : R.stone[1]); }
    b.ell(42, 31, 9, 9, R.stone, { b: -.3 }); b.ell(42, 31, 7.4, 7.4, F, { b: .1 }); b.ell(42, 31, 3.4, 3.4, [on ? EYEW : F[1]]); b.line(56, 14, 60, 24, R.stone[0]); b.line(60, 24, 57, 33, R.stone[0]);
    for (let i = 0; i < 60; i++) blatt(b, 14 + r() * 56, 68 + r() * 10, R.moss.concat([R.moss[4], R.moss[4], R.moss[4]]), 1 + (r() * 4 | 0), r); for (let i = 0; i < 16; i++) blatt(b, 20 + r() * 12, 40 + r() * 16, R.moss.concat([R.moss[4], R.moss[4], R.moss[4]]), 1 + (r() * 3 | 0), r);
  });
  S.mittag = [mittag(0), mittag(1)];
  S.kuerbis = mk(42, 40, 21, 35, b => { const r = mulberry(3); for (let i = 0; i < 16; i++) blatt(b, 4 + r() * 34, 28 + r() * 7, RL.farn, 2 + (r() * 4 | 0), r); for (const [x, w, k] of [[9, 8, -.05], [33, 8, -.18], [15, 8, .02], [27, 8, -.08], [21, 8, .05]]) b.ell(x, 22, w, 11, R.pumpkin, { b: k }); for (const x of [12, 18, 25, 30]) b.line(x, 14, x, 30, R.pumpkin[1]); b.line(21, 12, 24, 5, R.moss[1], 4); b.line(20, 12, 23, 5, R.moss[3]); b.line(24, 6, 31, 9, R.moss[2]); });
  windig();
}
