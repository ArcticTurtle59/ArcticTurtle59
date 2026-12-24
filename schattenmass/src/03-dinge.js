'use strict';
/* Umgebung: Bäume, Häuser, Requisiten, Gegenstände */
function foliage(b, cx, cy, rx, ry, rp, rnd, n, size) {
  const L = [];
  for (let i = 0; i < n; i++) { const a = rnd() * 6.283, r = Math.sqrt(rnd()); L.push([Math.cos(a) * r, Math.sin(a) * r]); }
  L.sort((p, q) => (q[0] * .35 + q[1] * .8) - (p[0] * .35 + p[1] * .8));
  b.ell(cx, cy, rx * .96, ry * .96, [rp[0], rp[1]]);
  for (const [x, y] of L) {
    const l = -x * .32 - y * .52, s = size * (.75 + rnd() * .5), k = clamp(Math.floor((l + .62) * 3), 0, rp.length - 3);
    const px = cx + x * rx * .9, py = cy + y * ry * .9, rr = [rp[Math.max(0, k - 1)], rp[k], rp[k + 1], rp[k + 2]];
    b.ell(px, py, s, s * .8, rr, { b: .04 });
    for (let i = 0; i < 4; i++) { const a = rnd() * 6.283; b.rect(px + Math.cos(a) * s * .8, py + Math.sin(a) * s * .62, 2, 1, rr[2 + (a > 3.1 ? 1 : 0)]); }
  }
}
const S = {}; // alle Sprites
function buildSprites() {
  // Menschen
  for (const k in PEOPLE) {
    const P = PEOPLE[k], o = S[k] = {};
    for (const d of ['down', 'up', 'side']) o[d] = [0, 1, 2, 3, 4, 5, 6, 7].map(f => drawPerson(P, d, { f }));
    o.left = o.side.map(mirrored); o.right = o.side; o.blink = drawPerson(P, 'down', { blink: 1 }); o.face = portrait(P);
    o.hold = drawPerson(P, 'down', { arm: 'up' });
    if (k === 'juna') { o.sw = {}; for (const d of ['down', 'up', 'side']) o.sw[d] = drawPerson(P, d, { arm: 'swing' }); o.sw.right = o.sw.side; o.sw.left = mirrored(o.sw.side); }
    // schattenlos: blass und schläfrig
    o.pale = (() => { const q = drawPerson({ ...P, closed: 1 }, 'down'); const c = q.buf.tint('#c4cce4', .5).canvas(); c.ax = q.ax; c.ay = q.ay; return c; })();
    o.paleFace = (() => { const c = portrait({ ...P, closed: 1 }).buf.tint('#c4cce4', .5).canvas(); return c; })();
  }
  const roll = mk(36, 36, 18, 32, b => { b.ell(18, 20, 11, 11, R.coat); b.ell(13, 14, 7, 7, R.auburn); b.ell(22, 24, 6, 5, R.boots); b.ell(17, 19, 9, 2.4, R.mustard); });
  S.roll = [0, 1, 2, 3].map(q => { const c = document.createElement('canvas'); c.width = c.height = 36; const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.translate(18, 18); g.rotate(q * Math.PI / 2); g.drawImage(roll, -18, -18); c.ax = 18; c.ay = 33; return c; });
  // winzige Juna in der großen Welt
  const tiny = (d, f) => mk(14, 18, 7, 16, b => { const y = f & 1 ? -1 : 0; b.rect(4, 13, 2, 3 - (f === 1 ? 1 : 0), R.boots[2]); b.rect(8, 13, 2, 3 - (f === 3 ? 1 : 0), R.boots[1]); b.rect(4, 9 + y, 6, 5, R.coat[2]); b.rect(4, 9 + y, 2, 5, R.coat[3]); b.rect(3, 8 + y, 8, 2, R.mustard[3]); b.ell(7, 5 + y, 4.6, 4.4, R.auburn); if (d !== 'up') { b.rect(4, 5 + y, 6, 3, R.skin[3]); if (d === 'side') b.rect(8, 5 + y, 1, 2, EYE); else { b.rect(5, 5 + y, 1, 2, EYE); b.rect(8, 5 + y, 1, 2, EYE); } } });
  S.tiny = {}; for (const d of ['down', 'up', 'side']) S.tiny[d] = [0, 1, 2, 3].map(f => tiny(d, f)); S.tiny.right = S.tiny.side; S.tiny.left = S.tiny.side.map(mirrored);
  const bt = (n, sh, o) => { S[n] = { down: [0, 1, 2, 3].map(f => drawBeetle(sh, 'down', f, o)), up: [0].map(f => drawBeetle(sh, 'up', f, o)) }; S[n].left = S[n].right = S[n].down; const h = S[n].down[0].buf, p = new Buf(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const c = h.get(8 + (x >> 1), 3 + (y >> 1)); if (c) p.px(x, y, c); } S[n].face = p.canvas(); };
  bt('brumm', R.shell, { horn: 1, brow: 1, vest: R.coral }); bt('zirp', R.shellG, { tip: R.coral, vest: R.mustard }); bt('mohn', R.shellR, { head: R.shadow }); bt('tupf', R.mustard, { leafhat: 1, tip: R.shellG });
  S.nadel = [drawNadel(0), drawNadel(1)];
  S.nadelFace = (() => { const p = new Buf(64, 64), h = S.nadel[0].buf; for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const c = h.get(20 + (x >> 1), 1 + (y >> 1)); if (c) p.px(x, y, c); } return p.canvas(); })();
  S.faedling = [0, 1, 2].map(f => drawFaedling(f)); S.wespe = [drawWespe(0), drawWespe(1)]; S.wespeL = S.wespe.map(mirrored); S.klette = [0, 1, 2, 3].map(f => drawKlette(f));
  S.wanze = {}; for (const d of ['down', 'up', 'side']) S.wanze[d] = [drawZahnwanze(d, 0), drawZahnwanze(d, 1)]; S.wanze.right = S.wanze.side; S.wanze.left = S.wanze.side.map(mirrored);
  S.knaeuel = [0, 1, 2, 3, 4, 5, 6, 7].map(f => drawKnaeuel(f)); S.knaeuelRage = [0, 1, 2, 3, 4, 5, 6, 7].map(f => drawKnaeuel(f, 'rage')); S.knaeuelDaze = drawKnaeuel(0, 'daze');
  S.docht = [0, 1, 2].map(f => drawDocht(f)); S.dochtFace = (() => { const h = drawDocht(0, 1).buf, p = new Buf(64, 64); for (let y = 0; y < 64; y++) for (let x = 0; x < 64; x++) { const c = h.get(-2 + (x >> 1), 1 + (y >> 1)); if (c) p.px(x, y, c); } return p.canvas(); })();
  // Laternenstab in 32 Winkeln
  S.stab = []; for (let i = 0; i < 32; i++) { const a = i * Math.PI / 16; S.stab.push(mk(96, 96, 48, 48, b => { const c = Math.cos(a), s = Math.sin(a); b.line(48 + c * 5, 48 + s * 5, 48 + c * 29, 48 + s * 29, R.wood[3], 3); b.line(48 + c * 5, 47 + s * 5, 48 + c * 29, 47 + s * 29, R.wood[4]); const x = 48 + c * 34, y = 48 + s * 34; b.ell(x, y, 6.4, 6.4, R.brass); b.ell(x, y, 4.2, 4.2, [R.flame[2], R.flame[3], R.flame[4]], { b: .2 }); })); }
  // Kleinkram
  const torch = on => mk(28, 38, 14, 33, b => { b.ell(14, 31, 8, 3.6, R.brass, { b: -.1 }); b.rect(12, 18, 4, 13, R.brass[2]); b.rect(12, 18, 1, 13, R.brass[4]); b.ell(14, 17, 9, 5, R.brass); b.ell(14, 15, 7, 2.6, [on ? R.flame[2] : R.shadow[1]]); });
  S.schale = [torch(0), torch(1)];
  S.flamme = [0, 1, 2, 3].map(f => mk(20, 26, 10, 24, b => { const s = [0, 2, 0, -2][f]; b.poly([[10 + s, 1], [15, 10], [17, 17], [13, 24], [7, 24], [3, 17], [6, 10]], [R.flame[1]]); b.poly([[10 + s / 2, 8], [14, 15], [12, 23], [8, 23], [6, 15]], [R.flame[3]]); b.ell(10, 20, 2.4, 3.4, [R.flame[4]]); }, 1));
  S.loch = mk(32, 26, 16, 24, b => { b.ell(16, 20, 14, 16, R.stone, { clip: (x, y) => y < 24 }); b.ell(16, 22, 9, 12, [R.shadow[0]], { clip: (x, y) => y < 24 }); }, 0);
  S.wurzeltor = [0, 1].map(o => mk(40, 40, 20, 36, b => { b.ell(20, 26, 18, 22, R.bark, { clip: (x, y) => y < 36 }); b.ell(20, 28, 11, 15, [o ? R.shadow[0] : R.brass[2]], { clip: (x, y) => y < 36 }); if (!o) { b.line(20, 14, 20, 35, R.brass[1]); for (const [x, y] of [[14, 24], [26, 24], [20, 18]]) b.ell(x, y, 2.6, 2.6, [R.shadow[1]]); } }));
  // Unterlaub (Winzwelt)
  S.halm = [0, 1, 2].map(k => mk(60, 130, 30, 122, b => { const r = mulberry(k * 7 + 1); for (let i = 0; i < 4; i++) { const x = 18 + i * 8, t = (r() - .5) * 36, h = 70 + r() * 45, L = i % 2 ? R.leaf : R.leaf2; for (let j = 0; j < h; j++) { const u = j / h, w = 9 * (1 - u * .9) * (.8 + u * .3), X = x + t * u * u; for (let q = 0; q < w; q++) b.px(X - w / 2 + q, 122 - j, L[q < w * .3 ? 4 : q < w * .55 ? 3 : q < w * .8 ? 2 : 1]); } } }));
  // Schneckenhäuser der Käferleute
  S.schnecke = [R.coral, R.shell, R.amber].map((rp, k) => mk(140, 136, 70, 126, b => {
    b.ell(70, 116, 62, 11, R.bark, { b: -.05 }); b.ell(74, 66, 58, 56, rp);
    for (let t = 0; t < 17; t += .012) { const r = 54 * Math.exp(-t * .115), x = 78 + Math.cos(t + .9) * r * .98, y = 62 + Math.sin(t + .9) * r * .95; b.rect(x, y, r > 24 ? 3 : 2, r > 24 ? 3 : 2, rp[0]); b.rect(x - 2, y - 2, 2, 1, rp[4]); }
    for (let i = 0; i < 26; i++) { const a = i * .242 + .2; b.line(78 + Math.cos(a) * 45, 62 + Math.sin(a) * 43, 78 + Math.cos(a) * 51, 62 + Math.sin(a) * 49, rp[1]); }
    b.poly([[18, 80], [66, 80], [70, 126], [14, 126]], R.cream); b.ell(42, 82, 26, 13, R.cream, { b: .05 }); b.rect(30, 94, 24, 32, R.boots[1]); b.ell(42, 95, 12, 10, [R.boots[1]]); b.rect(33, 96, 18, 30, R.wood[2]); b.ell(42, 96, 9, 7, [R.wood[2]]); b.line(42, 90, 42, 125, R.wood[1]); b.ell(48, 111, 2, 2, R.brass);
    b.ell(94, 92, 8, 9, R.boots); b.ell(94, 92, 6, 7, R.flame, { b: .1 }); b.line(94, 85, 94, 99, R.boots[1], 2); for (let i = 0; i < 5; i++) b.ell(10 + i * 3, 124 - i % 2 * 3, 4, 3, R.moss); b.ell(120, 120, 9, 5, R.moss);
  }));
  // Schirmlinge: Lamellen und Ringe statt Punkte
  S.riesenpilz = [R.amber, R.teal].map((rp, k) => mk(92, 104, 46, 96, b => { const r = mulberry(k + 2); for (let y = 44; y < 96; y++) { const t = (y - 44) / 52, w = 7 + t * t * 5; for (let x = -w; x <= w; x++) { const n = noise2((46 + x) * .5, y * .1, 3); b.px(46 + x, y, R.cream[clamp(Math.floor((.8 - (x / w) * .3 + (n - .5) * .5 - (t < .16 ? .4 : 0)) * 5), 0, 4)]); } } b.ell(46, 62, 12, 4, R.cream, { b: -.1 }); b.ell(46, 42, 41, 10, [R.cream[0]]); for (let i = -38; i < 39; i += 3) b.line(46 + i * .3, 51, 46 + i, 42, R.cream[2]); for (let y = 6; y < 44; y++) for (let x = 2; x < 90; x++) { const u = (x - 46) / 43, v = (y - 42) / 36, q = u * u + v * v; if (q > 1 || v > .02 + (1 - u * u) * .1) continue; const n = noise2(x / 5, y / 4, k), ring = Math.sin(Math.sqrt(q) * 17 + n * 1.6); let l = .52 - u * .34 - v * .32 + (ring > .55 ? -.18 : 0) + (n - .5) * .16 - (q > .82 ? .12 : 0); b.px(x, y, rp[clamp(Math.floor(l * rp.length), 0, rp.length - 1)]); } for (let i = 0; i < 18; i++) blatt(b, 34 + r() * 24, 90 + r() * 6, RL.farn, 2 + (r() * 4 | 0), r); }));
  S.blatt = [R.amber, R.rust].map(rp => mk(76, 44, 38, 30, b => { b.ell(38, 22, 32, 15, rp); b.line(4, 26, 72, 18, rp[1], 2); for (let i = 0; i < 6; i++) { b.line(14 + i * 9, 24 - i, 20 + i * 9, 12 - i * .2, rp[1]); b.line(14 + i * 9, 24 - i, 22 + i * 9, 33 - i, rp[1]); } }));
  S.eichel = mk(44, 52, 22, 46, b => { b.ell(22, 32, 15, 17, R.amber); b.ell(22, 18, 18, 10, R.bark); for (let i = 0; i < 12; i++) b.ell(8 + i * 2.6, 14 + (i % 3) * 4, 2, 1.6, R.bark, { b: .2 }); b.line(22, 9, 24, 2, R.bark[2], 3); });
  // Dungeon
  S.block = mk(36, 42, 18, 37, b => { b.rect(2, 12, 32, 26, R.brass[2]); b.rect(2, 2, 32, 20, R.brass[4]); b.rect(4, 4, 28, 16, R.brass[3]); b.rect(2, 22, 32, 2, R.brass[1]); b.ell(18, 12, 7, 5.4, R.brass, { b: .1 }); b.ell(18, 12, 3, 2, [R.brass[1]]); for (const x of [5, 28]) for (const y of [26, 33]) b.rect(x, y, 3, 3, R.brass[4]); });
  S.platte = [0, 1].map(o => mk(32, 32, 16, 28, b => { b.rect(2, 3 + o, 28, 26 - o, R.slate[1]); b.rect(4, 4 + o, 24, 22 - o, o ? R.slate[2] : R.slate[4]); b.rect(6, 6 + o, 20, 18 - o, o ? R.slate[1] : R.slate[3]); b.ell(16, 15, 6, 5, o ? R.flame : R.slate, { b: .1 }); }));
  S.zahnrad = [0, 1, 2, 3].map(f => mk(52, 52, 26, 26, b => { for (let i = 0; i < 8; i++) { const a = i * .785 + f * .196; b.line(26 + Math.cos(a) * 14, 26 + Math.sin(a) * 14, 26 + Math.cos(a) * 22, 26 + Math.sin(a) * 22, i % 2 ? R.stone[3] : R.stone[4], 6); } b.ell(26, 26, 18, 18, R.stone); b.ell(26, 26, 12, 12, R.stone, { b: -.2 }); b.ell(26, 26, 6, 6, R.coral); }));
  S.faden = mk(68, 56, 34, 50, b => { const r = mulberry(3); for (let i = 0; i < 34; i++) { const x = r() * 66, X = r() * 66; for (let t = 0; t < 1; t += .015) b.px(lerp(x, X, t) + Math.sin(t * 3.1) * 5, 2 + t * 48, i % 3 ? R.shadow[2 + i % 2] : R.plum[2]); } for (const x of [16, 34, 52]) { b.ell(x, 26, 4.4, 4.4, R.coral); b.px(x - 2, 25, INK); b.px(x + 1, 25, INK); } });
  const tor = (k) => mk(68, 60, 34, 56, b => { b.rect(2, 2, 64, 54, R.brass[1]); b.rect(5, 5, 58, 51, k === 'boss' ? R.plum[2] : R.wood[2]); for (let x = 5; x < 63; x += 10) { b.rect(x, 5, 2, 51, k === 'boss' ? R.plum[1] : R.wood[1]); b.rect(x + 2, 5, 1, 51, k === 'boss' ? R.plum[3] : R.wood[3]); } b.rect(2, 12, 64, 4, R.brass[3]); b.rect(2, 42, 64, 4, R.brass[3]); if (k === 'key') { b.ell(34, 29, 9, 9, R.brass); b.rect(32, 25, 4, 5, INK); b.rect(33, 29, 2, 5, INK); } if (k === 'boss') { b.ell(34, 29, 13, 13, R.coral); for (const [x, y] of [[-5, -5], [2, -5], [-5, 2], [2, 2]]) b.rect(34 + x, 29 + y, 3, 3, INK); } if (k === 'zu') { b.ell(34, 29, 11, 11, R.brass); for (let i = 0; i < 8; i++) b.rect(33 + Math.cos(i * .785) * 13, 28 + Math.sin(i * .785) * 13, 3, 3, R.brass[4]); b.ell(34, 29, 4, 4, [R.brass[1]]); } });
  S.tor = { key: tor('key'), zu: tor('zu'), boss: tor('boss') };
  S.saeule = mk(44, 76, 22, 68, b => { b.ell(22, 64, 18, 8, R.brass, { b: -.1 }); b.rect(9, 14, 26, 50, R.brass[2]); b.rect(9, 14, 6, 50, R.brass[4]); b.rect(15, 14, 6, 50, R.brass[3]); b.rect(31, 14, 4, 50, R.brass[1]); b.ell(22, 14, 17, 7, R.brass, { b: .1 }); b.rect(6, 34, 32, 5, R.slate[3]); b.rect(6, 38, 32, 1, R.slate[1]); });
  // Möbel
  S.bett = mk(44, 68, 22, 62, b => { b.rect(3, 4, 38, 58, R.wood[2]); b.rect(3, 2, 38, 8, R.wood[4]); b.rect(6, 10, 32, 48, R.white[3]); b.ell(22, 17, 12, 6, R.white, { b: .2 }); b.rect(6, 26, 32, 33, R.coral[2]); for (let i = 0; i < 4; i++) b.rect(6 + i * 9, 26, 4, 33, R.coral[3]); b.rect(6, 26, 32, 4, R.white[4]); });
  S.tisch = mk(68, 50, 34, 44, b => { b.rect(6, 26, 5, 18, R.wood[1]); b.rect(57, 26, 5, 18, R.wood[1]); b.ell(34, 20, 32, 14, R.wood, { b: .05 }); b.ell(34, 18, 28, 11, [R.wood[4]]); b.ell(24, 16, 6, 3.4, R.white); b.rect(43, 9, 4, 9, R.cream[3]); b.rect(43, 9, 1, 9, R.cream[4]); b.ell(45, 18, 5, 2, R.brass); b.rect(12, 18, 9, 5, R.shellG[2]); b.rect(12, 18, 9, 1, R.shellG[4]); });
  S.regal = mk(68, 72, 34, 66, b => { b.rect(2, 2, 64, 64, R.wood[1]); b.rect(5, 5, 58, 58, R.boots[0]); const r = mulberry(8); for (const y of [22, 42, 62]) { b.rect(4, y, 60, 3, R.wood[3]); for (let x = 7; x < 58;) { const q = r(); if (q < .7) { const h = 10 + r() * 5 | 0, c = [R.coral, R.teal, R.mustard, R.plum, R.slate][r() * 5 | 0]; b.rect(x, y - h, 4, h, c[2]); b.rect(x, y - h, 1, h, c[4]); x += 5; } else { b.ell(x + 5, y - 5, 4.6, 5, R.brass); x += 11; } } } b.rect(2, 2, 64, 3, R.wood[4]); });
  S.ofen = mk(56, 72, 28, 66, b => { b.rect(4, 14, 48, 52, R.stone[2]); for (let y = 16; y < 64; y += 9) for (let x = 4; x < 50; x += 12) b.rect(x + (y % 2) * 5, y, 11, 8, R.stone[3]); b.rect(18, 0, 20, 16, R.stone[2]); b.ell(28, 48, 15, 14, [R.shadow[0]]); b.ell(28, 55, 10, 7, R.flame); b.rect(4, 62, 48, 4, R.stone[1]); });
  S.theke = mk(132, 48, 66, 42, b => { b.rect(2, 12, 128, 30, R.wood[2]); b.rect(2, 6, 128, 10, R.wood[4]); b.rect(2, 6, 128, 2, R.wood[5]); for (let x = 6; x < 126; x += 20) b.rect(x, 20, 16, 18, R.wood[3]); });
  // Gegenstände
  S.knopf = [R.blue, R.coral, R.mustard].map(rp => mk(14, 14, 7, 12, b => { b.ell(7, 7, 5, 5, rp); b.px(5, 6, INK); b.px(8, 6, INK); b.px(5, 8, INK); b.px(8, 8, INK); }));
  const lf = v => mk(16, 18, 8, 16, b => { const F = v ? R.flame : R.grey; b.poly([[8, 1], [12, 6], [14, 11], [11, 16], [5, 16], [2, 11], [4, 6]], v ? [F[1], F[2]] : [C('#2c2844'), C('#383454')]); if (v === 2) { b.ell(8, 11.5, 3.6, 4, [F[3], F[4]], { b: .1 }); } if (v === 1) b.ell(5.6, 11.5, 2.4, 3.6, [F[3]]); });
  S.leben = [lf(0), lf(1), lf(2)];
  S.lebenHalb = mk(16, 18, 8, 16, b => { b.poly([[8, 1], [12, 6], [14, 11], [11, 16], [5, 16], [2, 11], [4, 6]], [C('#2c2844'), C('#383454')]); b.poly([[8, 1], [8, 16], [5, 16], [2, 11], [4, 6]], [R.flame[2]]); b.poly([[8, 7], [8, 15], [5, 14], [4, 11]], [R.flame[3]]); });
  S.schluessel = mk(16, 22, 8, 20, b => { b.ell(8, 6, 5, 5, R.brass); b.ell(8, 6, 2, 2, [R.brass[0]]); b.rect(7, 10, 3, 10, R.brass[3]); b.rect(10, 14, 3, 2, R.brass[4]); b.rect(10, 18, 3, 2, R.brass[4]); });
  S.bossschl = mk(20, 26, 10, 24, b => { b.ell(10, 8, 7, 7, R.coral); for (const [x, y] of [[-3, -2], [1, -2], [-3, 1], [1, 1]]) b.px(10 + x, 8 + y, INK); b.rect(9, 14, 3, 10, R.brass[4]); b.rect(12, 18, 4, 2, R.brass[4]); b.rect(12, 22, 4, 2, R.brass[3]); });
  S.perle = mk(20, 22, 10, 19, b => { b.poly([[10, 1], [14, 8], [6, 8]], R.blue); b.ell(10, 12, 7, 7, R.blue, { b: .1 }); b.ell(7.6, 9.6, 1.8, 2, [EYEW]); });
  S.dochtstueck = mk(20, 22, 10, 19, b => { b.line(5, 17, 9, 11, R.cream[3], 4); b.line(9, 11, 14, 7, R.cream[4], 4); b.ell(15, 5, 3.4, 4, R.flame); b.rect(4, 14, 5, 2, R.coral[3]); });
  S.tee = mk(20, 22, 10, 19, b => { b.ell(9, 13, 6.6, 6, R.shellG); b.ell(9, 8, 6, 2, [R.amber[3]]); b.line(15, 11, 17, 13, R.shellG[3], 2); b.line(17, 13, 15, 16, R.shellG[2], 2); b.line(8, 5, 9, 1, R.white[2]); });
  S.schleuder = mk(30, 28, 15, 24, b => { b.line(15, 24, 15, 14, R.wood[3], 4); b.line(15, 14, 7, 6, R.wood[3], 4); b.line(15, 14, 23, 6, R.wood[2], 4); b.line(7, 5, 15, 11, R.coral[3]); b.line(23, 5, 15, 11, R.coral[3]); b.ell(15, 10, 4, 4, R.flame, { b: .2 }); });
  S.spule = mk(34, 38, 17, 34, b => { b.ell(17, 30, 12, 4.4, R.wood); b.rect(9, 9, 16, 20, R.shadow[2]); for (let y = 10; y < 29; y += 3) { b.line(9, y, 24, y + 2, R.plum[3]); b.line(9, y + 1, 24, y + 3, R.shadow[4]); } b.ell(17, 8, 12, 4.4, R.wood, { b: .1 }); b.ell(17, 7, 3, 1.4, [INK]); });
  S.funke = [0, 1].map(f => mk(18, 18, 9, 9, b => { b.ell(9, 9, 5 + f, 5 + f, R.flame, { b: .25 }); for (let i = 0; i < 4; i++) { const a = i * 1.57 + f * .78; b.line(9, 9, 9 + Math.cos(a) * 8, 9 + Math.sin(a) * 8, R.flame[4]); } }, 1));
  S.nadelwurf = []; for (let i = 0; i < 16; i++) { const a = i * Math.PI / 8; S.nadelwurf.push(mk(32, 32, 16, 16, b => { const c = Math.cos(a), s = Math.sin(a); b.line(16 - c * 11, 16 - s * 11, 16 + c * 12, 16 + s * 12, R.white[3], 2); b.line(16 - c * 11, 16 - s * 11, 16 + c * 12, 16 + s * 12, EYEW); b.ell(16 - c * 12, 16 - s * 12, 2.6, 2.6, R.coral); })); }
  S.gitterV = mk(28, 80, 14, 74, b => { for (const x of [3, 12, 21]) { b.rect(x, 4, 4, 70, R.brass[2]); b.rect(x, 4, 1, 70, R.brass[4]); } for (const y of [16, 40, 62]) { b.rect(1, y, 26, 5, R.slate[2]); b.rect(1, y, 26, 1, R.slate[4]); } });
  S.gitterH = mk(68, 40, 34, 34, b => { for (let x = 3; x < 66; x += 10) { b.rect(x, 3, 4, 32, R.brass[2]); b.rect(x, 3, 1, 32, R.brass[4]); } for (const y of [10, 25]) { b.rect(1, y, 66, 4, R.slate[2]); b.rect(1, y, 66, 1, R.slate[4]); } });
  S.schatten = [6, 10, 14, 22, 40].map(r => { const c = mk(r * 2 + 2, r + 2, r + 1, r / 2 + 1, b => b.ell(r + 1, r / 2 + 1, r, r / 2, [C('#140c28')]), 1); return c; });
  buildUmgebung(); buildStube();
}
