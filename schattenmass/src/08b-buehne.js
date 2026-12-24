'use strict';
/* Bühne: malt die Welt in Ebenen (Farbe, Oberfläche, Hindernisse, Anzeige) und übergibt sie dem Grafikkern */
let g, gF, gN, gO, gU, cF, cN, cO, cU, cx = 0, cy = 0, LICHT = [], HEISS = [], RINGE = [], leucht = 0;
function buehneBauen() { const mach = () => { const c = document.createElement('canvas'); c.width = VW; c.height = VH; return c; }; [cF, cN, cO, cU] = [mach(), mach(), mach(), mach()]; [gF, gN, gO, gU] = [cF, cN, cO, cU].map(c => { const q = c.getContext('2d'); q.imageSmoothingEnabled = false; return q; }); g = gF; }
const licht = (x, y, z, r, c, i = 1, s = 1) => LICHT.push({ x, y, z, r, c, i, s });
const LF = { warm: [1, .72, .38], feuer: [1, .56, .22], blau: [.42, .66, 1], gold: [1, .82, .45], violett: [.76, .46, .95], mond: [.55, .68, 1] };

/* ---------- Oberfläche eines Sprites: Wölbung vom Rand her plus Relief aus der Malerei ---------- */
const GLUT = new Set([R.flame[2], R.flame[3], R.flame[4]]), HELLF = new Set(['#ffd850', '#fffcc8', '#fc9c2c', '#e05c20', '#ffffff', '#fff092', '#ffe068', '#f4d470'].map(C));
function pixel(s) { if (s.buf) return s.buf; const d = s.getContext('2d').getImageData(0, 0, s.width, s.height), b = new Buf(s.width, s.height); b.d = new Uint32Array(d.data.buffer.slice(0)); for (let i = 0; i < b.d.length; i++) if (b.d[i] >>> 24 < 128) b.d[i] = 0; return s.buf = b; }
function relief(s) {
  if (s._r) return s._r; const b = pixel(s), w = b.w, h = b.h, d = b.d, n = w * h, D = new Float32Array(n), cap = Math.max(3, Math.min(13, Math.min(w, h) * .24)), out = new Uint16Array(n), H = c => (c & 255) * .3 + (c >> 8 & 255) * .59 + (c >> 16 & 255) * .11;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; D[i] = !d[i] ? 0 : Math.min(cap, (x ? D[i - 1] : 0) + 1, (y ? D[i - w] : 0) + 1, (x && y ? D[i - w - 1] : 0) + 1.41, (y && x < w - 1 ? D[i - w + 1] : 0) + 1.41); }
  for (let y = h - 1; y >= 0; y--) for (let x = w - 1; x >= 0; x--) { const i = y * w + x; if (d[i]) D[i] = Math.min(D[i], (x < w - 1 ? D[i + 1] : 0) + 1, (y < h - 1 ? D[i + w] : 0) + 1, (x < w - 1 && y < h - 1 ? D[i + w + 1] : 0) + 1.41, (y < h - 1 && x ? D[i + w - 1] : 0) + 1.41); }
  for (let i = 0; i < n; i++) { const t = 1 - D[i] / cap; D[i] = Math.sqrt(Math.max(0, 1 - t * t)) * cap * 46 + (d[i] ? H(d[i]) * .62 : 0); }
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x; if (!d[i]) continue; const l = D[x ? i - 1 : i], r = D[x < w - 1 ? i + 1 : i], o = D[y ? i - w : i], u = D[y < h - 1 ? i + w : i]; out[i] = clamp(128 + (u - o) * .5, 0, 255) << 8 | clamp(128 + (l - r) * .5, 0, 255); }
  return s._r = out;
}
/* art 0 = stehend, 1 = stehend und Glut leuchtet, 2 = liegt am Boden, 3 = alles leuchtet */
function flaeche(s, art = 0) { const k = '_f' + art; if (s[k]) return s[k]; const b = pixel(s), r = relief(s), o = new Buf(b.w, b.h); for (let y = 0; y < b.h; y++) { const z = clamp(Math.round(s.ay - y), 1, 200); for (let x = 0; x < b.w; x++) { const i = y * b.w + x, c = b.d[i]; if (c) o.d[i] = (0xff000000 | (art === 3 || art === 1 && GLUT.has(c) ? 235 : art === 2 ? 240 : z) << 16 | r[i]) >>> 0; } } return s[k] = o.canvas(); }
/* ---------- Wind ---------- */
function boe(x, y) { return clamp(noise2(x * .0052 - sp.t * .42, y * .0052 + sp.t * .09, 31) * 1.35 - .2 + (sp.regen || 0) * .3, 0, 1); }
function verformt(s, fn) { const b = pixel(s), w = b.w, h = b.h, n = new Buf(w, h), m = s._r ? s._r : relief(s), o = new Buf(w, h); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const X = x - fn(x, y), i = y * w + X; if (X < 0 || X >= w) continue; const c = b.d[i]; if (!c) continue; n.d[y * w + x] = c; o.d[y * w + x] = (0xff000000 | (GLUT.has(c) && s.glut ? 235 : clamp(Math.round(s.ay - y), 1, 200)) << 16 | m[i]) >>> 0; } const c = n.canvas(); c.ax = s.ax; c.ay = s.ay; c._f0 = c._f1 = o.canvas(); return c; }
function baumWind(s, x, y) { // zwei Windstärken mit je 8 Bildern: Krone schwingt, Laub raschelt
  const st = boe(x, y) > .52 ? 1 : 0, k = Math.floor(sp.t * (st ? 7.5 : 4.5) + x * .021) & 7, W = s._w8 || (s._w8 = {}), key = st * 8 + k; if (W[key]) return W[key]; const A = (st ? 2.3 : 1.1) * (s.weht || 1), p = k * Math.PI / 4;
  return W[key] = verformt(s, (X, Y) => { const h = clamp((s.ay - Y) / s.ay, 0, 1), q = noise2(X * .085, Y * .1, 4) * 12.6; return Math.round(Math.sin(p + h * 1.1) * A * Math.pow(h, 1.25) + (h > .28 ? Math.sin(p + q) * (st ? .95 : .62) : 0)); });
}
function halmWind(s, x, y, druck = 0) { const k = clamp(Math.round((Math.sin(sp.t * 2.7 + x * .06 + y * .03) * .55 + .7) * boe(x, y) * 3.2 * (s.weht || 1) + druck), -6, 6), W = s._b || (s._b = {}); return W[k] || (W[k] = k ? verformt(s, (X, Y) => { const h = clamp((s.ay - Y) / s.ay, 0, 1); return Math.round(k * Math.pow(h, 1.6)); }) : s); }

/* ---------- Bildbefehle ---------- */
function bild(s, x, y, o = {}) {
  if (!s) return; const X = Math.round(x - s.ax) - cx, Y = Math.round(y - s.ay) - cy; if (X > VW || Y > VH || X + s.width < 0 || Y + s.height < 0) return; if (o.a !== undefined) gF.globalAlpha = o.a; gF.drawImage(o.blitz ? whitened(s) : s, X, Y); gF.globalAlpha = 1;
  if (g === gF && !(o.a < .7)) gN.drawImage(flaeche(s, o.blitz ? 3 : o.f !== undefined ? o.f : 1), X, Y);
}
function klecks(x, y, w, h, c, l) { gF.fillStyle = c; gF.fillRect(x, y, w, h); if (l) { gN.fillStyle = 'rgb(128,128,235)'; gN.fillRect(x, y, w, h); } }
/* Kontaktschatten am Fuß plus langer Sonnenschatten in der Schattenebene */
function schatten(s, x, y, i = 1) { const a = sp.szene === 'titel' || sp.K && (sp.K.art === 'aussen' || sp.K.art === 'winz'), c = S.schatten[i]; gF.globalAlpha = a ? .2 : .36; gF.drawImage(c, Math.round(x - c.ax) - cx, Math.round(y - c.ay) - cy); gF.globalAlpha = 1; if (a) { const q = wurf(s, .42, '#00ff00'); gO.drawImage(q, Math.round(x - q.ax) - cx, Math.round(y - q.ay) - cy); } }
const _gl = new Map();
function schein(r, c) { const k = r + c; let q = _gl.get(k); if (q) return q; q = document.createElement('canvas'); q.width = q.height = r * 2; const h = q.getContext('2d'), a = h.createRadialGradient(r, r, 0, r, r, r); a.addColorStop(0, `rgba(${c},1)`); a.addColorStop(.35, `rgba(${c},.62)`); a.addColorStop(.7, `rgba(${c},.2)`); a.addColorStop(1, `rgba(${c},0)`); h.fillStyle = a; h.fillRect(0, 0, r * 2, r * 2); _gl.set(k, q); return q; }
/* Feuer zeichnen: b = Name der Simulation */
function feuer(b, x, y, o = {}) { const f = FEUER.hol(b), c = f.cv; f.wind = (boe(x, y) - .3) * (o.drin ? 0 : .8); const X = Math.round(x - c.ax) - cx, Y = Math.round(y - c.ay) - cy; gF.drawImage(c, X, Y); gN.drawImage(c.n, X, Y); if (o.heiss !== 0) HEISS.push([x - cx, y - cy - c.height * .45, c.width * .42, c.height * 1.15]); return f; }
function glutfunken(x, y, r, n = .3, blau) { if (Math.random() < n) teil({ x: x + (Math.random() - .5) * r, y: y - Math.random() * 6, vx: (Math.random() - .5) * 12 + (sp.K && !sp.K.raum && sp.K.art !== 'haus' ? boe(x, y) * 16 : 0), vy: -28 - Math.random() * 38, g: -8, t: .7 + Math.random() * 1.1, c: blau ? '#ffffff' : ['#ffd850', '#fc9c2c', '#fffcc8'][Math.random() * 3 | 0], s: 1, irr: 1 }); }
/* ---------- Rauch ---------- */
function rauch(x, y, o = {}) { if (!sp.rauch) sp.rauch = []; if (sp.rauch.length < 90) sp.rauch.push({ x, y, vx: (Math.random() - .5) * 4, vy: -15 - Math.random() * 6, r: 3, w: 5.5, t: 0, m: 2.6 + Math.random(), a: .42, p: Math.random() * 9, ...o }); }
function rauchBild(r) { r = clamp(Math.round(r), 2, 18); const B = S.puff || (S.puff = {}); return B[r] || (B[r] = mk(r * 2 + 2, r * 2 + 2, r + 1, r + 1, b => { const rp = ramp('6c6c88 8c8ca4 acacc0 cccad8 e8e6ee'); for (let y = -r; y <= r; y++) for (let x = -r; x <= r; x++) { const n = noise2((x + 40) / 3.4, (y + 40) / 3.4, r) * .5, q = Math.hypot(x, y) / r + n - .2; if (q < .92) b.px(r + 1 + x, r + 1 + y, rp[clamp(Math.floor((.62 - x / r * .22 - y / r * .4) * 5), 0, 4)]); } }, 1)); }
function rauchUpdate(dt) { for (const p of sp.rauch || []) { p.t += dt; p.r += p.w * dt; p.vx += (6 + boe(p.x, p.y) * 34 - p.vx) * dt * .8; p.x += (p.vx + Math.sin(p.p + p.t * 3) * 3) * dt; p.y += p.vy * dt; } if (sp.rauch) sp.rauch = sp.rauch.filter(p => p.t < p.m); }

/* ---------- Tageszeit und Wetter ---------- */
const abendlich = () => sp.K && (sp.K.id === 'dorf' || sp.K.id === 'haus' || sp.K.id === 'laden') && !F('docht');
const regnet = () => F('perlenSuche') && sp.save.perlen >= 2 && !F('tor') && (sp.K.id === 'dorf' || sp.K.id === 'wald');
function stimmung(K) {
  const o = { amb: [.5, .56, .7], sonne: [.66, .57, .42], wolke: 1, strahl: 0, wind: 1, nebel: 0, nebelF: [.62, .68, .82], schattenT: [.94, .97, 1.08], lichtT: [1.03, 1.01, .95], saett: 1.03, vig: .3, regen: 0, kontrast: .22, bluehen: 1, schaerfe: 1 };
  if (K.raum) { Object.assign(o, K.winz ? { amb: [.70, .60, .56], schattenT: [1, .94, 1.02] } : { amb: [.74, .70, .82], schattenT: [.94, .96, 1.10] }, { sonne: [0, 0, 0], wolke: 0, wind: 0, nebel: K.winz ? .08 : .12, nebelF: K.winz ? [.5, .4, .3] : [.34, .38, .6], vig: .5, schaerfe: .5 }); if (sp.finster) { o.amb = o.amb.map(v => v * .66); o.vig = .62; } }
  else if (K.art === 'haus') Object.assign(o, abendlich() ? { amb: [.36, .32, .47] } : { amb: [.52, .49, .55] }, { sonne: [0, 0, 0], wolke: 0, wind: 0, vig: .5, schaerfe: .25 });
  else if (K.id === 'winz') Object.assign(o, { amb: [.33, .47, .50], sonne: [.52, .52, .30], strahl: 1, nebel: .34, nebelF: [.42, .66, .6], wolke: .5, wind: .45, saett: 1.08, schattenT: [.9, 1, 1.06] });
  else if (K.wald) Object.assign(o, { amb: [.42, .49, .58], sonne: [.80, .63, .36], strahl: .8, nebel: .2, nebelF: [.66, .70, .66] });
  else if (abendlich()) Object.assign(o, F('geraubt') ? { amb: [.27, .27, .52], sonne: [.10, .10, .22] } : { amb: [.40, .35, .58], sonne: [.46, .26, .22] }, { wolke: .4, nebel: .16, nebelF: [.46, .38, .62], schattenT: [.94, .9, 1.14], lichtT: [1.06, 1, .9], bluehen: 1.15 });
  else if (F('ende')) Object.assign(o, { amb: [.50, .50, .62], sonne: [.80, .60, .34], lichtT: [1.06, 1.01, .92], strahl: .25 }); else Object.assign(o, { nebel: .2, saett: .98, amb: [.52, .58, .72], sonne: [.60, .54, .44] });
  if (regnet()) Object.assign(o, { amb: [.56, .61, .73], sonne: [.20, .21, .24], strahl: 0, regen: 1, nebel: .3, nebelF: [.5, .56, .66], wolke: .3, saett: .94, schattenT: [.9, .97, 1.1] });
  return o;
}
function stimmungNeu(hart) { const z = stimmung(sp.K), a = sp.st; if (!a || hart) { sp.st = z; } else for (const k in z) a[k] = Array.isArray(z[k]) ? z[k].map((v, i) => lerp(a[k][i], v, .02)) : lerp(a[k], z[k], .02); sp.regen = sp.st.regen; }

/* ---------- Welt ---------- */
const HALME = { boden: 1 };
function zeichneWelt() {
  const K = sp.K, wx = sp.wackel ? (Math.random() - .5) * sp.wackel : 0, wy = sp.wackel ? (Math.random() - .5) * sp.wackel : 0; cx = Math.round(sp.cam.x + wx); cy = Math.round(sp.cam.y + wy); LICHT = []; HEISS = []; RINGE = []; g = gF; const aussen = K.art === 'aussen' || K.art === 'winz'; K.malen();
  gF.fillStyle = '#0c0818'; gF.fillRect(0, 0, VW, VH); gN.fillStyle = 'rgb(128,128,0)'; gN.fillRect(0, 0, VW, VH); gO.globalCompositeOperation = 'source-over'; gO.fillStyle = '#000'; gO.fillRect(0, 0, VW, VH);
  gF.drawImage(K.bild, -cx, -cy); gN.drawImage(K.flaeche, -cx, -cy); gO.drawImage(K.hinder, -cx, -cy); gO.globalCompositeOperation = 'lighten';
  if (typeof fischeZeichnen === 'function') fischeZeichnen(K); if (sp.licht) lichtFelder(K);
  const L = [], sicht = (x, y, s) => x + 200 > cx && x - 200 < cx + VW && y > cy - 24 && y - (s ? s.height : 130) < cy + VH; for (const p of K.props) if (sicht(p.x, p.y, p.s)) L.push(p); for (const e of sp.ents) if (sicht(e.x, e.y - (e.z || 0))) L.push(e); for (const e of sp.tiere || []) if (sicht(e.x, e.y)) L.push(e); L.push(J);
  L.sort((a, b) => (b.flach ? 1 : 0) - (a.flach ? 1 : 0) || a.y - b.y);
  for (const o of L) {
    if (o === J) { junaZeichnen(); continue; }
    if (o.fest && !o.tot && o.w > 5 && !o.durchlaessig || o.gegner) { gO.fillStyle = `rgb(${o.hs || 40},0,0)`; gO.beginPath(); gO.ellipse(o.x + (o.ox || 0) - cx, o.y + (o.oy || 0) - (o.t === 'block' ? 14 : 5) - cy, Math.min(o.w, 17) - 1, o.t === 'block' ? 13 : 5, 0, 0, 7); gO.fill(); }
    if (o.zeichne) { o.zeichne(); continue; } if (!o.s) continue; let s = o.s, a = 1;
    if (o.baum || o.haus || o.eiche) { const k = o.eiche ? 40 : 10, hinter = J.y < o.y - 4 && J.y > o.y - s.ay + k && Math.abs(J.x - o.x) < s.width / 2 - k; o.sicht = lerp(o.sicht === undefined ? 1 : o.sicht, hinter ? .36 : 1, .12); if (o.sicht < .985) a = o.sicht; }
    if (s.wind === 1) s = baumWind(s, o.x, o.y); else if (s.wind === 2) { const d = o.x - J.x, nah = Math.abs(d) < 18 && Math.abs(o.y - J.y) < 12 && !J.klein; o.druck = lerp(o.druck || 0, nah ? Math.sign(d || 1) * 4.5 : 0, .16); s = halmWind(s, o.x, o.y, o.druck); }
    if (aussen && !o.flach && !o.haus && !o.baum) { const c = S.schatten[s.width > 60 ? 4 : s.width > 34 ? 2 : 1]; gF.globalAlpha = .16; gF.drawImage(c, Math.round(o.x - c.ax) - cx, Math.round(o.y - c.ay) - cy); gF.globalAlpha = 1; }
    bild(s, o.x, o.y, { a, f: o.flach ? 2 : o.haus ? (abendlich() ? 1 : 0) : 1 });
    if (o.haus && s.rauch && Math.random() < .14 && !sp.dlg) rauch(o.x + s.rauch[0], o.y + s.rauch[1]); if (o.eiche && typeof eicheLeben === 'function') eicheLeben(o);
  }
  for (const p of sp.rauch || []) bild(rauchBild(p.r), p.x, p.y, { a: Math.min(1, p.t * 3) * (1 - p.t / p.m) * p.a });
  for (const p of sp.teile) { const a = Math.min(1, p.t / p.m * 1.6), x = Math.round(p.x + (p.irr ? Math.sin(p.t * 9 + p.m * 40) * 2.2 : 0)) - cx, y = Math.round(p.y) - cy; gF.globalAlpha = a; klecks(x, y, p.s, p.s, p.c, a > .35 && p.c[0] === '#' && HELLF.has(C(p.c))); } gF.globalAlpha = 1;
  wetterZeichnen(K); lichterSammeln(K); g = gU;
  if (!sp.sperre && !sp.dlg) { const o = naechstes(); if (o) { const y = Math.round(o.y - cy - (o.hoehe || 46) + Math.sin(sp.t * 5) * 2), x = Math.round(o.x - cx); g.fillStyle = '#1a1430'; g.fillRect(x - 8, y - 1, 16, 15); g.fillRect(x - 9, y, 18, 13); g.fillStyle = '#f8c848'; g.fillRect(x - 7, y + 1, 14, 11); g.fillStyle = '#fff092'; g.fillRect(x - 7, y + 1, 14, 2); text(g, 'E', x, y + 3, '#2c1a22', { c: 1, s: 0 }); } }
}
function lichterSammeln(K) {
  const nacht = K.raum || K.art === 'haus' || abendlich(), fl = (x) => .94 + Math.sin(sp.t * 8.3 + x) * .035 + Math.sin(sp.t * 19 + x * 2) * .025; const hell = K.raum ? 1 : abendlich() ? .95 : .4;
  if (!J.liegt) { const st = sp.save.stab && !J.klein; licht(J.x + (J.dir === 'left' ? -9 : 9), J.y - 2, st ? 30 : 16, st ? 128 : 66, LF.warm, (st ? 1.02 : .5) * (nacht ? 1 : .22) * fl(1)); }
  if (abendlich() || K.art === 'haus') for (const [x, y, r] of K.lichter) licht(x, y + 12, 20, r * 1.7, LF.warm, .8, 0);
  if (K.raum && !K.winz && !sp.finster) for (const x of [176, 304, 432, 560]) if (K.g[0][x >> 5] === '#' && K.g[1][x >> 5] === '#') { const p = .8 + Math.sin(sp.t * 1.6 + x) * .2; klecks(x - 2 - cx, 33 - cy, 4, 4, p > .8 ? '#fcb050' : '#e07838', 1); licht(x, 58, 34, 104, LF.feuer, .5 * p, 0); }
  for (const e of sp.ents) if (e.licht && !e.tot) { const r = e.licht(); if (r) licht(e.x, e.y, e.lh || 16, r * 1.35, e.lf || LF.warm, (e.li || 1.1) * (e.flacker ? e.flacker() : fl(e.x)) * (nacht || e.immer ? 1 : hell), e.ls === undefined ? 1 : e.ls); }
}
function lichtFelder(K) { // Licht als warme Bahnen, Schatten als begehbarer, vernähter Stoff
  const t = sp.t; gF.globalCompositeOperation = 'lighter'; for (const k of sp.licht.hell) { gF.globalAlpha = .13 + Math.sin(t * 5 + k) * .012; gF.fillStyle = '#ffcf78'; gF.fillRect((k % 20) * 32 - cx, (k / 20 | 0) * 32 - cy, 32, 32); } gF.globalCompositeOperation = 'source-over';
  for (const k of sp.licht.dunkel) {
    const tx = k % 20, ty = k / 20 | 0, x = tx * 32 - cx, y = ty * 32 - cy, pit = K.g[ty][tx] === 'o', s = (a, b) => traegt(tx + a, ty + b); gF.globalAlpha = pit ? 1 : .52; gF.fillStyle = pit ? '#3a2c66' : '#140c30'; gF.fillRect(x, y, 32, 32); gF.globalAlpha = 1; if (pit) { gN.fillStyle = 'rgb(128,128,240)'; gN.fillRect(x, y, 32, 32); }
    // wehende Fasern
    for (let i = 0; i < (pit ? 9 : 4); i++) { const p = (hash2(k, i, 2) * 30 + t * (4 + i % 3 * 3)) % 30, w = 4 + (i % 3) * 3, X = x + hash2(k, i, 1) * 24 + Math.sin(t * 1.4 + i + p * .2) * 2.4; gF.globalAlpha = Math.sin(p / 30 * 3.14) * (pit ? .8 : .4); gF.fillStyle = i % 3 ? '#54428c' : '#7058ac'; gF.fillRect(X | 0, y + p | 0, w, 1); } gF.globalAlpha = 1;
    const c = pit ? '#d8a0ec' : '#8a62a8'; for (let i = 2; i < 32; i += 8) { const l = pit && (i / 8 + (t * 3 | 0)) % 4 < 1; if (!s(0, -1)) klecks(x + i, y + 1, 5, 1, c, l); if (!s(0, 1)) klecks(x + i, y + 30, 5, 1, c, l); if (!s(-1, 0)) klecks(x + 1, y + i, 1, 5, c, l); if (!s(1, 0)) klecks(x + 30, y + i, 1, 5, c, l); }
  }
}
/* Blätter, Glühwürmchen, Staub, Pollen */
function wetterZeichnen(K) {
  if (!S.laub) S.laub = [['#dc6c3c', '#8c3428'], ['#f4b844', '#a86428'], ['#c8d45c', '#6c8c38']].map(([a, b]) => [[[0, 1], [1, 0], [1, 1], [2, 1], [2, 0], [3, 1]], [[0, 0], [1, 0], [1, 1], [2, 1], [2, 2]], [[1, 0], [1, 1], [0, 1], [1, 2]], [[0, 2], [1, 1], [1, 2], [2, 0], [2, 1]]].map(f => mk(5, 4, 2, 2, q => f.forEach(([x, y], i) => q.px(x, y, i % 3 ? a : b)), 1)));
  const nachts = abendlich(); for (const w of sp.wetter || []) {
    if (K.wald && !regnet()) { const s = S.laub[w.q * 3 | 0][(w.p * 3.4 | 0) & 3]; bild(s, w.x + cx + Math.sin(w.p * 1.8) * 9, w.y + cy, { f: 0 }); }
    else if (K.id === 'dorf' && nachts || K.id === 'winz') { const a = Math.sin(w.p * 1.7 + w.q * 9); if (a > .1 && w.q < .7) { gF.globalAlpha = a; klecks(w.x + Math.sin(w.p) * 12 | 0, w.y + Math.cos(w.p * .7) * 9 | 0, a > .7 ? 2 : 1, a > .7 ? 2 : 1, K.id === 'winz' ? '#a8f4d0' : '#d8f878', a > .4); gF.globalAlpha = 1; } }
    else if (w.q < .6 && !regnet()) { const a = Math.sin(w.p * .8 + w.q * 9); if (a > 0) { gF.globalAlpha = a * .5; klecks(w.x | 0, w.y | 0, 1, 1, K.raum ? '#d8c4a8' : '#fffbe0'); gF.globalAlpha = 1; } }
  }
}
/* ---------- Juna ---------- */
const SCHAL = { p: null };
function schalUpdate(dt) { // Stoffband aus Kettengliedern
  const n = 8, l = 2.7, r = { left: 1, right: -1, up: 0, down: 0 }[J.dir], ax = J.x + r * 4, ay = J.y - 19 + (J.st === 'rolle' ? 8 : 0); if (!SCHAL.p || dist(SCHAL.p[0].x, SCHAL.p[0].y, ax, ay) > 60) SCHAL.p = Array.from({ length: n }, (_, i) => ({ x: ax, y: ay + i * l, a: ax, b: ay + i * l })); const P = SCHAL.p, aussen = sp.K && !sp.K.raum && sp.K.art !== 'haus', w = sp.szene === 'titel' ? .45 + Math.sin(sp.t * .7) * .2 : aussen ? boe(J.x, J.y) : .06;
  P[0].x = ax; P[0].y = ay; for (let i = 1; i < n; i++) { const q = P[i], vx = (q.x - q.a) * .86, vy = (q.y - q.b) * .86; q.a = q.x; q.b = q.y; q.x += vx + (w * 52 + Math.sin(sp.t * 7 - i * .8) * (10 + w * 42) * (J.bew || w > .3 ? 1 : .15)) * dt * dt * 26 + r * dt * 9; q.y += vy + (105 - w * 80 + Math.cos(sp.t * 8 - i) * w * 46) * dt * dt * 9; }
  for (let k = 0; k < 4; k++) for (let i = 1; i < n; i++) { const a = P[i - 1], b = P[i], dx = b.x - a.x, dy = b.y - a.y, d = Math.hypot(dx, dy) || 1, f = (d - l) / d * (i === 1 ? 1 : .5); b.x -= dx * f; b.y -= dy * f; if (i > 1) { a.x += dx * f; a.y += dy * f; } }
}
function schalZeichnen() { const P = SCHAL.p; if (!P) return; for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], w = i > 6 ? 3 : 4; for (let t = 0; t < 1; t += .34) { const x = Math.round(lerp(a.x, b.x, t)) - cx, y = Math.round(lerp(a.y, b.y, t)) - cy, q = Math.sin(sp.t * 7 - (i + t) * 1.1); gF.fillStyle = '#4c2420'; gF.fillRect(x - 2, y - 2, w + 1, w + 1); } } for (let i = 1; i < P.length; i++) { const a = P[i - 1], b = P[i], w = i > 6 ? 2 : 3; for (let t = 0; t < 1; t += .34) { const x = Math.round(lerp(a.x, b.x, t)) - cx, y = Math.round(lerp(a.y, b.y, t)) - cy, q = Math.sin(sp.t * 7 - (i + t) * 1.1); gF.fillStyle = q > .3 ? '#f8c848' : q > -.5 ? '#e09c2c' : '#b06c1c'; gF.fillRect(x - 1, y - 1, w, w); gF.fillStyle = q > .3 ? '#fff092' : '#f8c848'; gF.fillRect(x - 1, y - 1, w, 1); gN.fillStyle = 'rgb(128,168,20)'; gN.fillRect(x - 1, y - 1, w, w); } } }
function atmend(s, x, y, t = 0) { // ruhige Figuren atmen: Oberkörper hebt sich um einen Pixel
  if (Math.sin(sp.t * 2.4 + t) < .1) return bild(s, x, y); const X = Math.round(x - s.ax) - cx, Y = Math.round(y - s.ay) - cy, h = 40, n = flaeche(s, 1); gF.drawImage(s, 0, h, s.width, s.height - h, X, Y + h, s.width, s.height - h); gN.drawImage(n, 0, h, s.width, s.height - h, X, Y + h, s.width, s.height - h); gF.drawImage(s, 0, 0, s.width, h, X, Y + 1, s.width, h); gN.drawImage(n, 0, 0, s.width, h, X, Y + 1, s.width, h);
}
function schwungBogen() { // Leuchtspur des Laternenstabs
  const w = J.st === 'wirbel', d = w || J.combo ? 1 : -1, D = w ? .42 : .25, k = clamp(J.zt / D, 0, 1), L = w ? 3.6 : Math.min(2.2, k * 3.4), R0 = 22, R1 = w ? 56 : 48; gF.save(); for (let a = 0; a < L; a += .035) { const u = a / L, an = J.wi - d * a, r1 = R1 - u * 5, r0 = lerp(R0 + 6, r1 - 2, Math.pow(u, .7)), c = Math.cos(an), s = Math.sin(an); gF.globalAlpha = (1 - u) * (1 - k * k * .6) * .95; for (let r = r0; r < r1; r += 1.8) { const v = (r - r0) / (r1 - r0); klecks(Math.round(J.x + c * r - cx), Math.round(J.y - 15 + s * r * .88 - cy), 2, 2, v > .82 ? '#fffcc8' : v > .5 ? '#ffd850' : v > .22 ? '#fc9c2c' : '#e05c20', u < .5 && v > .4); } } gF.restore(); gF.globalAlpha = 1;
}
function junaZeichnen() {
  const f = J.bew ? (J.geh * 2 | 0) % 8 : 0, x = J.x, y = J.y; if (J.st === 'fall') { const k = 1 - J.zt / .55, s = S.juna.down[0], w = s.width * k, h = s.height * k; gF.drawImage(s, x - w / 2 - cx, y - 20 - h / 2 + J.zt * 26 - cy, w, h); return; }
  if (J.inv > 0 && !sp.sperre && (sp.t * 18 | 0) % 2) return; gO.fillStyle = 'rgb(38,0,0)'; gO.beginPath(); gO.ellipse(x - cx, y - 4 - cy, J.klein ? 3 : 7, J.klein ? 2 : 4, 0, 0, 7); gO.fill();
  if (J.liegt) { const s = S.juna.pale || S.juna.down[0]; for (const [q, im] of [[gF, s], [gN, flaeche(s, 2)]]) { q.save(); q.translate(Math.round(x - cx), Math.round(y - 8 - cy)); q.rotate(Math.PI / 2); q.drawImage(im, -24, -30); q.restore(); } return; }
  if (J.klein) { const s = S.tiny[J.dir][f >> 1]; schatten(s, x, y, 0); bild(s, x, y); const b = Math.sin(sp.t * 4) * 2; gF.fillStyle = '#1a1430'; gF.fillRect(x - cx - 4 | 0, y - cy - 30 + b | 0, 8, 5); klecks(x - cx - 3 | 0, y - cy - 29 + b | 0, 6, 2, '#f8c848', 1); klecks(x - cx - 1 | 0, y - cy - 27 + b | 0, 2, 2, '#f8c848', 1); return; }
  if (J.schrumpf) { J.schrumpf.t += 1 / 60; const k = lerp(1, .32, Math.min(1, J.schrumpf.t / .45)), s = S.juna.down[0]; gF.drawImage(s, Math.round(x - 24 * k - cx), Math.round(y - 50 * k - cy), 48 * k, 56 * k); gN.drawImage(flaeche(s), Math.round(x - 24 * k - cx), Math.round(y - 50 * k - cy), 48 * k, 56 * k); return; }
  if (J.haelt) { schatten(S.juna.hold, x, y, 2); bild(S.juna.hold, x, y); const a = sp.t * 1.4; for (let i = 0; i < 10; i++) { const w = a + i * .628, r = 13 + (i & 1) * 5; for (let q = 9; q < r + 6; q += 2) klecks(x + Math.cos(w) * q - cx | 0, y - 56 + Math.sin(w) * q - cy | 0, 1, 1, '#ffd850', 1); } bild(J.haelt, x, y - 48); return; }
  if (J.st === 'rolle') { const s = S.roll[(J.zt * 22 | 0) % 4]; schatten(S.roll[0], x, y, 1); schalZeichnen(); bild(s, x, y); return; }
  const wi = J.st === 'schlag' || J.st === 'wirbel', s = wi ? S.juna.sw[J.dir] : S.juna[J.dir][f]; schatten(s, x, y, 2); if (J.dir !== 'up') schalZeichnen();
  const stab = () => { const a = J.wi, i = Math.round(a / (Math.PI / 16)) & 31; bild(S.stab[i], x + Math.cos(a) * 9, y - 15 + Math.sin(a) * 7); }, wipp = [0, -1, -1, 0, 0, -1, -1, 0][f], halt = i => bild(S.stab[i], x + (J.dir === 'left' ? 2 : -2), y - 26 + wipp);
  if (wi && J.dir === 'up') { schwungBogen(); stab(); } if (sp.save.stab && !wi && J.dir !== 'up') halt(J.dir === 'left' ? 21 : 27); if (J.bew || wi) bild(s, x, y); else atmend(sp.t % 4.2 < .13 && J.dir === 'down' ? S.juna.blink : s, x, y); if (J.dir === 'up') schalZeichnen(); if (sp.save.stab && !wi && J.dir === 'up') halt(27); if (wi && J.dir !== 'up') { schwungBogen(); stab(); }
  if (J.lade > .3) { const a = sp.t * 9, q = J.lade >= .75, r = q ? 21 : 26 - J.lade * 10; for (let i = 0; i < (q ? 8 : 4); i++) klecks(x + Math.cos(a + i * (q ? .785 : 1.57)) * r - cx | 0, y - 18 + Math.sin(a + i * (q ? .785 : 1.57)) * r * .62 - cy | 0, 2, 2, q ? '#fffcc8' : '#fc9c2c', 1); if (q) licht(x, y, 20, 90, LF.gold, .8, 0); }
}
/* ---------- Ausgabe ---------- */
function zeichnen() {
  gU.clearRect(0, 0, VW, VH); sp.nur = 0; sp.ueber = null; if (sp.dia) diaZeichnen(); else if (sp.szene === 'titel') titelZeichnen(); else { zeichneWelt(); g = gU; if (!sp.ohneAnzeige) anzeige(); if (sp.dlg) dlgZeichnen(); if (sp.menue) menueZeichnen(); }
  g = gU; if (sp.blende > 0) { g.globalAlpha = sp.blende; g.fillStyle = '#0c0818'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
}
function ausgeben(cv, h) {
  const s = sp.ueber || sp.st || stimmungLeer, M = [J.x - cx, J.y - cy]; let L = LICHT.map(l => ({ ...l, x: l.x - cx, y: l.y - cy })).filter(l => l.x > -l.r && l.y > -l.r && l.x < VW + l.r && l.y < VH + l.r); if (L.length > 24) L = L.sort((a, b) => dist(a.x, a.y, ...M) - a.r - dist(b.x, b.y, ...M) + b.r);
  if (GLB.ok) GLB.zeige({ farbe: cF, flaeche: cN, hinder: cO, ui: cU, cam: [cx, cy], zeit: sp.t, lichter: sp.guete === 0 ? L.slice(0, 9) : L, schritte: sp.guete === 0 ? 7 : 16, heiss: HEISS, ringe: RINGE.map(r => [r[0] - cx, r[1] - cy, r[2], r[3]]), nur: sp.nur, weiss: Math.max(0, sp.weiss || 0), ...s });
  else { // Ersatz ohne Grafikkarte: einfache Dunkelheit mit Lichtkreisen
    const am = s.amb[0] + s.sonne[0]; h.imageSmoothingEnabled = false; if (am < .95 && !sp.nur) { gO.globalCompositeOperation = 'source-over'; gO.clearRect(0, 0, VW, VH); gO.fillStyle = `rgba(12,8,36,${1 - am})`; gO.fillRect(0, 0, VW, VH); gO.globalCompositeOperation = 'destination-out'; for (const l of L) { const r = l.r & ~1; gO.globalAlpha = Math.min(1, l.i); gO.drawImage(schein(r, '0,0,0'), l.x - r, l.y - r); } gO.globalAlpha = 1; gO.globalCompositeOperation = 'source-over'; gF.drawImage(cO, 0, 0); }
    if (sp.weiss > 0) { gF.globalAlpha = Math.min(1, sp.weiss); gF.fillStyle = '#fffbe8'; gF.fillRect(0, 0, VW, VH); gF.globalAlpha = 1; } h.drawImage(cF, 0, 0, cv.width, cv.height); h.drawImage(cU, 0, 0, cv.width, cv.height);
  }
}
const stimmungLeer = { amb: [1, 1, 1], sonne: [0, 0, 0], vig: .4, saett: 1.06 };
