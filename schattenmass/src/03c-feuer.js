'use strict';
/* Echtes Feuer: kleine Strömungssimulation (Auftrieb, Wirbel, Druckausgleich, Abkühlung), 1 Zelle = 1 Pixel */
class Feuer {
  constructor(w, h, o = {}) {
    Object.assign(this, { w, h, breite: .3, hitze: 1, auftrieb: 92, kuehl: 1.05, wirbel: 11, blau: 0, spitz: 1, fuss: 2, dehnung: 9 }, o); const n = w * h; this.u = new Float32Array(n); this.v = new Float32Array(n); this.T = new Float32Array(n); this.a = new Float32Array(n); this.b = new Float32Array(n); this.p = new Float32Array(n); this.c = new Float32Array(n);
    this.r = mulberry(o.seed || 1); this.t = this.r() * 50; this.wind = 0; this.glut = .5; this.cv = document.createElement('canvas'); this.cv.width = w; this.cv.height = h; this.cv.ax = w / 2; this.cv.ay = h - (o.unter || 1); this.g = this.cv.getContext('2d'); this.im = this.g.createImageData(w, h); this.px = new Uint32Array(this.im.data.buffer);
    const N = this.cv.n = document.createElement('canvas'); N.width = w; N.height = h; this.gn = N.getContext('2d'); this.in = this.gn.createImageData(w, h); this.pn = new Uint32Array(this.in.data.buffer);
    this.farben = o.blau ? ramp('1c2868 2c50b0 3c84e0 6cb8fc a8e0ff e4f8ff ffffff') : ramp('6c1c28 a42c20 dc5018 f88420 ffb834 ffe068 fffad0'); for (let i = 0; i < 50; i++) this.schritt(1 / 40);
  }
  adv(q, z, dt) { const { w, h, u, v } = this; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; let X = x - u[i] * dt, Y = y - v[i] * dt; X = X < .5 ? .5 : X > w - 1.5 ? w - 1.5 : X; Y = Y < .5 ? .5 : Y > h - 1.5 ? h - 1.5 : Y; const a = X | 0, b = Y | 0, s = X - a, t = Y - b, k = b * w + a; z[i] = (q[k] * (1 - s) + q[k + 1] * s) * (1 - t) + (q[k + w] * (1 - s) + q[k + w + 1] * s) * t; } }
  schritt(dt) {
    const { w, h, u, v, T, p, c } = this, n = w * h, r = this.r; this.t += dt; const mitte = w / 2, B = w * this.breite, basis = h - 2;
    // Brennstoff: flackernde Glutnester statt gleichmäßiger Linie
    for (let k = 0; k < this.fuss; k++) for (let x = 1; x < w - 1; x++) { const d = Math.abs(x - mitte) / B; if (d > 1) continue; const q = noise2(x * .3 + Math.sin(this.t * .9) * 1.2, this.t * 2.6, 5) * .8 + noise2(x * .13, this.t * 1.5, 9) * .6, s = (1 - d * d * .75) * this.hitze * clamp(q * 1.9 - .42, 0, 1.12), i = (basis - k) * w + x; T[i] = Math.max(T[i], s); v[i] -= s * 18 * dt * 10; }
    // Wirbelstärke
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; c[i] = (v[i + 1] - v[i - 1] - u[i + w] + u[i - w]) * .5; }
    for (let y = 2; y < h - 2; y++) for (let x = 2; x < w - 2; x++) { const i = y * w + x, gx = Math.abs(c[i + 1]) - Math.abs(c[i - 1]), gy = Math.abs(c[i + w]) - Math.abs(c[i - w]), l = Math.hypot(gx, gy) + 1e-4, H = 1 - y / h; u[i] += this.wirbel * gy / l * c[i] * dt + this.wind * H * dt * 60 + ((noise2(x * .16, y * .13 + this.t * 5, 3) - .5) * 150 + (noise2(x * .05 + 7, y * .06 + this.t * 2.6, 8) - .5) * 230 * H) * dt * (T[i] > .04 ? 1 : 0); v[i] += -this.wirbel * gx / l * c[i] * dt - T[i] * this.auftrieb * dt * 6; u[i] += (mitte - x) * T[i] * this.spitz * dt * (1.2 + H * 2); }
    // Druckausgleich
    const div = this.a; p.fill(0); for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; div[i] = -.5 * (u[i + 1] - u[i - 1] + v[i + w] - v[i - w]) + T[i] * this.dehnung * (T[i] < .8 ? 1 : .4); } // Hitze dehnt sich aus
    for (let k = 0; k < 10; k++) for (let y = 1; y < h - 1; y++) { let i = y * w + 1; for (let x = 1; x < w - 1; x++, i++) p[i] = (div[i] + p[i - 1] + p[i + 1] + p[i - w] + p[i + w]) * .25; }
    for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x; u[i] = (u[i] - .5 * (p[i + 1] - p[i - 1])) * .985; v[i] = (v[i] - .5 * (p[i + w] - p[i - w])) * .985; }
    this.adv(u, this.a, dt); this.adv(v, this.b, dt); const nu = this.a, nv = this.b; this.a = this.u; this.b = this.v; this.u = nu; this.v = nv; this.adv(T, this.c, dt); const nt = this.c; this.c = this.T; this.T = nt;
    let s = 0; for (let y = 1; y < h - 1; y++) for (let x = 1; x < w - 1; x++) { const i = y * w + x, H = 1 - y / h, rand = Math.abs(x - mitte) / (w / 2); let q = nt[i]; q -= dt * this.kuehl * (.42 + H * .9 + H * H * H * 4.2 + rand * .7 + (q < .3 ? .55 : 0)); nt[i] = q > 0 ? q : 0; s += q > .2 ? q : 0; } this.glut += (clamp(s / (w * h * .13), .3, 1.5) - this.glut) * .3; this.wind *= .94;
  }
  malen() {
    const { w, h, T, px, pn, farben } = this, E = C('#8080eb'); for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const i = y * w + x, dr = ((x & 1) ^ (y & 1)) * .012, q = T[i] + dr; const e = q - (1 - y / h) * .1, k = q <= .15 ? -1 : e > .93 ? 6 : e > .74 ? 5 : e > .55 ? 4 : e > .38 ? 3 : e > .25 ? 2 : e > .16 ? 1 : 0; px[i] = k < 0 ? 0 : farben[k]; pn[i] = k < 0 ? 0 : E; } this.g.putImageData(this.im, 0, 0); this.gn.putImageData(this.in, 0, 0);
  }
}
const FEUER = {
  L: null, t: 0,
  init() { this.L = { kamin: new Feuer(58, 46, { breite: .36, seed: 3, kuehl: 1.15, fuss: 3, spitz: .6 }), lager: new Feuer(56, 74, { breite: .4, seed: 5, kuehl: 1.12, fuss: 3, auftrieb: 84, spitz: .8, dehnung: 11 }), fackel0: new Feuer(26, 42, { breite: .3, seed: 7, kuehl: 1.2 }), fackel1: new Feuer(26, 42, { breite: .3, seed: 11, kuehl: 1.2 }), fackel2: new Feuer(26, 42, { breite: .3, seed: 17, kuehl: 1.2 }), blau: new Feuer(26, 42, { breite: .3, seed: 13, kuehl: 1.25, blau: 1 }), ofen: new Feuer(30, 24, { breite: .36, seed: 19, kuehl: 1.4 }), kerze: new Feuer(12, 18, { breite: .16, seed: 23, kuehl: 1.05, wirbel: 5, fuss: 1 }) }; for (const k in this.L) this.L[k].malen(); },
  /* nur Feuer rechnen, die gerade gezeigt werden */
  update(dt) { this.t += dt; if (this.t < 1 / 32) return; const d = Math.min(this.t, 1 / 24); this.t = 0; for (const k in this.L) { const f = this.L[k]; if (f.gesehen > 0) { f.gesehen--; f.schritt(d); f.malen(); } } },
  hol(k) { const f = this.L[k]; f.gesehen = 6; return f; },
};
