'use strict';
/* Figuren: Menschen, Käferleute, Gegner */
const EYE = C('#241a38'), EYEW = C('#ffffff');

/* s = Maßstab (1 = Spielfigur, 2.x = Dialogporträt) */
function drawHead(b, cx, cy, s, p, dir, blink) {
  const e = (x, y, rx, ry, r, o) => b.ell(cx + x * s, cy + y * s, rx * s, ry * s, r, o);
  const box = (x, y, w, h, c) => b.rect(Math.round(cx + x * s), Math.round(cy + y * s), Math.max(1, Math.round(w * s)), Math.max(1, Math.round(h * s)), c);
  const H = p.hair, S = p.skin, curls = p.style === 'curly';
  const back = () => {
    if (p.style === 'bun') { e(0, -10, 4.5, 4, H); e(0, -1, 10.5, 10, H); }
    else if (p.style === 'long') { e(0, 3, 11, 12, H); }
    else if (p.style === 'bald') { e(0, 1, 10, 7, H); }
    else e(0, -1, 10.8, 10, H);
    if (curls) for (const [x, y, r] of [[-9, 3, 3.6], [9, 3, 3.6], [-10, -2, 3.8], [10, -2, 3.8], [-8, -7, 4], [8, -7, 4], [-3, -10, 4], [4, -10, 4]]) e(x, y, r, r, H);
  };
  if (dir === 'up') {
    e(-9, 2, 2, 2.6, S); e(9, 2, 2, 2.6, S); back();
    if (curls) for (const [x, y, r] of [[-5, 4, 4], [1, 6, 4], [6, 3, 4], [0, -2, 5], [-6, -3, 4], [6, -4, 4]]) e(x, y, r, r, H);
    else { e(0, 1, 10, 9.5, H); if (p.style === 'bald') e(0, -3, 9, 6.5, S); }
  } else {
    back();
    const sd = dir === 'side' ? 2 : 0;
    if (!sd) { e(-9.4, 2.4, 1.8, 2.4, S, { b: -.1 }); e(9.4, 2.4, 1.8, 2.4, S, { b: -.2 }); }
    e(sd * .6, 1.4, 9, 8.4, S, { b: .16 });
    if (sd) { e(-5, 3, 1.9, 2.4, S, { b: -.05 }); }
    // Augen
    const ex = sd ? [1.6, 7] : [-5.2, 3.2];
    for (const x of ex) {
      if (blink || p.closed) box(x, 3.4, 2.2, .8, EYE);
      else { box(x, .8, 2, 3.8, EYE); box(x, .8, 1, 1.2, EYEW); if (s > 1.6) { box(x + .5, 3, 1.2, 1.2, p.iris || C('#5a6ab0')); box(x - .3, .1, 2.6, .6, H[0]); } }
    }
    if (p.glasses) for (const x of ex) { box(x - 1.2, -.2, 4.6, .8, R.brass[4]); box(x - 1.2, 5, 4.6, .8, R.brass[2]); box(x - 1.6, 0, .8, 5, R.brass[3]); box(x + 3.2, 0, .8, 5, R.brass[2]); }
    if (!p.beard) {
      box(sd ? .2 : -7, 5.4, 2.4, 1.2, mixC(S[3], '#f0605c', .42)); if (!sd) box(4.8, 5.4, 2.4, 1.2, mixC(S[2], '#f0605c', .42));
      box(sd ? 5 : -.8, 6.6, 1.8, .8, S[0]); if (s > 1.6) box(sd ? 6 : -.4, 3.8, 1.2, .8, S[1]);
    } else { e(sd, 7.6, 6.4, 5, p.beard); e(sd - 3, 5, 3.4, 1.8, p.beard, { b: .15 }); e(sd + 3, 5, 3.4, 1.8, p.beard, { b: .1 }); box(sd - 1, 6.8, 2, .8, S[0]); }
    // Pony
    if (p.style !== 'bald') {
      if (curls) for (const [x, y, r] of [[-7, -4, 3.6], [-3, -6, 4], [2, -6.4, 4], [6.6, -4.4, 3.6], [sd ? -8 : 0, sd ? 1 : -7, 3.4]]) e(x, y, r, r * .92, H, { b: .06 });
      else {
        e(-2, -5.4, 8.6, 4.4, H, { b: .08 }); e(6, -4.4, 4.6, 4, H);
        if (p.style === 'long') { e(-9, 3, 2.2, 7, H); e(9.4, 3, 2.2, 7, H, { b: -.1 }); }
        if (sd) e(-7.4, 0, 3.6, 7, H);
      }
    } else e(-3, -5, 4, 2, S, { b: .4 });
  }
  if (p.hat === 'straw') { e(0, -4, 14, 4, R.mustard, { b: -.05 }); e(0, -8, 8, 5, R.mustard, { b: .08 }); for (let i = -7; i < 8; i += .5) box(i, -5.6 + Math.abs(i) * -.05, .6, 1.6, R.coral[2]); }
  if (p.hat === 'baker') { e(-3, -11, 6, 5, R.white); e(4, -11, 6, 5, R.white); e(0, -13, 6, 5, R.white, { b: .1 }); box(-8, -8, 16, 3, R.white[2]); }
  if (p.hat === 'scarf') { e(0, -5, 10.6, 6, p.hatR || R.coral); e(9, 0, 3, 3, p.hatR || R.coral); }
  if (p.hat === 'cap') { e(0, -6, 10, 5.6, p.hatR || R.teal); e(dir === 'side' ? 6 : 0, -2.4, 8, 2, p.hatR || R.teal, { b: -.15 }); }
  if (p.band && dir !== 'up') { for (let i = -8; i < 9; i += .5) box(i, -5.8 + i * i * .035, .8, 1.4, R.brass[i < 0 ? 4 : 3]); e(0, -5.4, 2.4, 2.4, R.blue); }
}

/* Ganzer Körper. pose: {f:Schrittphase 0-3, arm:'swing'|'up'|null, sleep} */
function drawPerson(p, dir, pose = {}) {
  return mk(48, 56, 24, 50, b => {
    const f = pose.f | 0, ph = Math.sin(f * Math.PI / 4), w = p.wide || 0, lift = [Math.round(Math.max(0, ph) * 3.4), Math.round(Math.max(0, -ph) * 3.4)], bob = Math.abs(ph) > .6 ? -1 : 0;
    const L = p.legs || R.boots, T = p.trousers || R.grey, Y = bob, sd = dir === 'side', K = p.coat;
    if (p.dress) b.poly([[17 - w, 38], [31 + w, 38], [33 + w, 49 - lift[0] / 3], [15 - w, 49]], K, { b: -.12 });
    else if (sd) {
      const sw = Math.round(ph * 5), hb = f && f < 4 ? 0 : f ? Math.round(Math.cos(f * Math.PI / 4) * .5 + 1.5) : 0, vb = f && f < 4 ? 2 : 0; // Schwungbein hebt sich
      const bein = (o, hoch, t, d) => { for (let i = 0; i < 7 - hoch; i++) b.rect(22 + o * i / 6, 39 + i, 4, 1, t); b.ell(24.5 + o, 47.4 - hoch, 4, 2.6, L, d); };
      bein(-sw, hb, T[1], { b: -.1 }); bein(sw, vb, T[2]);
    } else {
      b.rect(18, 40, 4, 6 - lift[0], T[2]); b.ell(20, 47.4 - lift[0], 3.2, 2.7, L);
      b.rect(26, 40, 4, 6 - lift[1], T[1]); b.ell(28, 47.4 - lift[1], 3.2, 2.7, L);
    }
    const sw = Math.round(ph * 2.4), arm = pose.arm;
    const hand = (x, y) => b.ell(x, y, 2, 2, p.skin, { b: .05 });
    if (sd) { // hinterer Arm
      if (arm === 'swing') { b.ell(30, 34 + Y, 4, 2.6, K, { b: -.2 }); hand(34, 34 + Y); }
      else if (arm !== 'up') { b.ell(26 + sw * 1.6, 36 + Y, 2.6, 4.4, K, { b: -.25 }); }
    }
    // Rumpf
    if (sd) b.poly([[19, 30 + Y], [29, 30 + Y], [31 + w, 42 + Y], [17 - w, 42 + Y]], K);
    else b.poly([[17 - w, 30 + Y], [31 + w, 30 + Y], [33 + w, 42 + Y], [15 - w, 42 + Y]], K);
    if (!p.dress) b.rect(sd ? 18 - w : 16 - w, 41 + Y, sd ? 13 + w * 2 : 17 + w * 2, 1, K[0]);
    if (p.belt) b.rect(sd ? 19 : 17, 37 + Y, sd ? 11 : 15, 2, R.boots[2]).rect(sd ? 27 : 23, 37 + Y, 2, 2, R.brass[4]);
    if (p.apron && dir !== 'up') b.poly([[sd ? 24 : 19, 33 + Y], [29, 33 + Y], [sd ? 32 : 30, 44 + Y], [sd ? 23 : 18, 44 + Y]], R.white);
    if (dir === 'down' && !p.apron) { b.line(24, 32 + Y, 24, 40 + Y, K[1]); if (p.buttons) for (const y of [33, 36, 39]) b.px(25, y + Y, R.brass[5]); }
    // Arme
    if (arm === 'up') { b.ell(16 - w, 26 + Y, 2.6, 5, K); b.ell(32 + w, 26 + Y, 2.6, 5, K, { b: -.1 }); hand(16 - w, 20 + Y); hand(32 + w, 20 + Y); }
    else if (sd) {
      if (arm === 'swing') { b.ell(28, 35 + Y, 5, 2.8, K); hand(33, 35 + Y); }
      else { b.ell(23 - sw * 1.6, 36 + Y, 2.8, 4.8, K, { b: .05 }); hand(23 - sw * 2.2, 40.6 + Y); }
    } else {
      const s = arm === 'swing' ? (dir === 'down' ? 1 : -1) : 0;
      if (s) { b.ell(18 - w, 36 + Y + s * 2, 2.8, 4.5, K); b.ell(30 + w, 36 + Y + s * 2, 2.8, 4.5, K, { b: -.1 }); hand(20 - w, 40 + Y + s); hand(28 + w, 40 + Y + s); }
      else { b.ell(15.2 - w, 36 + Y + sw, 2.8, 4.8, K); b.ell(32.8 + w, 36 + Y - sw, 2.8, 4.8, K, { b: -.12 }); hand(15 - w, 40.6 + Y + sw); hand(33 + w, 40.6 + Y - sw); }
    }
    if (p.scarf) {
      const t = bob ? 1 : 0, W = p.wehend;
      if (dir === 'up' && !W) { b.poly([[21, 32 + Y], [26, 32 + Y], [28 + t, 42 + Y], [23 + t, 43 + Y]], p.scarf); }
      if (sd && !W) { b.poly([[12 - t * 2, 32 + Y + t], [20, 30 + Y], [20, 34 + Y], [12 - t * 2, 37 + Y + t]], p.scarf); }
      b.ell(24, 31 + Y, 7.6, 3, p.scarf);
      if (dir === 'down' && !W) b.poly([[27, 32 + Y], [31, 32 + Y], [31 + t, 39 + Y], [27 + t, 39 + Y]], p.scarf, { b: -.1 });
    }
    drawHead(b, 24, 19.5 + Y + (p.short || 0), 1, p, dir, pose.blink);
  });
}

const PEOPLE = {
  juna: { skin: R.skin, hair: R.auburn, style: 'curly', coat: R.coat, scarf: R.mustard, wehend: 1, belt: 1, buttons: 1, trousers: R.wood, band: 1, iris: C('#3c8c74') },
  ottilie: { skin: R.skinP, hair: R.white, style: 'bun', coat: R.plum, dress: 1, scarf: R.teal, glasses: 1, wide: 1 },
  pia: { skin: R.skinD, hair: R.shadow, style: 'long', coat: R.coral, dress: 1, apron: 1, hat: 'scarf', hatR: R.mustard },
  bruno: { skin: R.skin, hair: R.wood, style: 'short', coat: R.cream, apron: 1, hat: 'baker', wide: 2, beard: R.wood },
  hinnerk: { skin: R.skinP, hair: R.grey, style: 'bald', coat: R.teal, beard: R.white, wide: 1, hat: 'straw', trousers: R.boots },
  lotte: { skin: R.skin, hair: R.mustard, style: 'long', coat: R.shellG, dress: 1, short: 2 },
  emil: { skin: R.skinD, hair: R.bark, style: 'curly', coat: R.red, trousers: R.slate, short: 2, hat: 'cap', hatR: R.slate },
};

/* Käferleute aus Unterlaub */
function drawBeetle(sh, dir, f, o = {}) {
  return mk(48, 56, 24, 50, b => {
    const y = f & 1 ? -1 : 0, up = dir === 'up';
    for (const s of [-1, 1]) { b.ell(24 + s * 5, 47.5 - (f === (s < 0 ? 1 : 3) ? 2 : 0), 3.4, 2.4, R.shadow); b.line(24 + s * 10, 36 + y, 24 + s * 14, 40 + y, R.shadow[2], 2); b.line(24 + s * 14, 40 + y, 24 + s * 13, 43 + y, R.shadow[2], 2); }
    b.ell(24, 37 + y, 11.5, 11, sh);
    if (!up) { b.ell(24, 39 + y, 7, 8, R.cream); for (const j of [36, 40, 44]) b.line(19, j + y, 29, j + y, R.cream[1]); if (o.vest) { b.poly([[14, 31 + y], [20, 30 + y], [18, 44 + y], [13, 42 + y]], o.vest); b.poly([[28, 30 + y], [34, 31 + y], [35, 42 + y], [30, 44 + y]], o.vest, { b: -.1 }); } }
    else { b.line(24, 28 + y, 24, 47 + y, sh[0]); for (const [x, j] of [[18, 34], [30, 34], [18, 41], [30, 41]]) b.ell(x, j + y, 2.2, 2.2, R.shadow); }
    b.ell(24, 23 + y, 10, 8.6, o.head || sh, { b: -.05 });
    if (!up) { for (const s of [-1, 1]) { b.ell(24 + s * 4.6, 23 + y, 3.6, 4, R.white, { b: .3 }); b.rect(23 + s * 4 + (s < 0 ? 0 : 0), 22 + y, 2, 4, EYE); b.px(23 + s * 4, 22 + y, EYEW); } b.line(22, 29 + y, 25, 29 + y, INK); }
    if (o.horn) { for (const s of [-1, 1]) { b.line(24 + s * 5, 16 + y, 24 + s * 9, 9 + y, sh[2], 3); b.line(24 + s * 9, 9 + y, 24 + s * 5, 4 + y, sh[3], 2); b.line(24 + s * 9, 9 + y, 24 + s * 12, 6 + y, sh[2], 2); } }
    else for (const s of [-1, 1]) { b.line(24 + s * 4, 16 + y, 24 + s * 8, 9 + y, R.shadow[2]); b.ell(24 + s * 8.5, 8.5 + y, 1.8, 1.8, o.tip || R.mustard); }
    if (o.brow && !up) { b.ell(19, 18 + y, 4, 1.8, R.white); b.ell(29, 18 + y, 4, 1.8, R.white); b.ell(24, 30 + y, 6, 3, R.white); }
    if (o.leafhat) { b.ell(24, 14 + y, 10, 3.4, R.moss); b.line(24, 13 + y, 27, 7 + y, R.moss[1], 2); }
  });
}

/* Frau Nadelschwarz, die Schattenschneiderin */
function drawNadel(f, up) {
  return mk(72, 92, 36, 86, b => {
    const S = R.shadow, sw = f ? 1 : 0;
    b.poly([[28, 38], [44, 38], [58 + sw, 84], [50, 80], [44, 87], [36, 81], [28, 87], [22, 80], [13 - sw, 84]], S, { b: .02 });
    for (let i = 0; i < 6; i++) { const y = 46 + i * 6; b.line(20 + (5 - i) * 1.6 + 1, y + 4, 31, y, R.plum[2]); b.line(50 - (5 - i) * 1 - 1, y + 5, 41, y + 1, R.plum[1]); }
    for (let i = 0; i < 9; i++) b.px(36, 42 + i * 4, R.white[3]), b.px(37, 43 + i * 4, R.white[1]);
    // Arme: links Schere, rechts Nadel
    b.line(28, 42, 16, 54 + sw, S[2], 4); b.line(16, 54 + sw, 22, 62, S[3], 3); b.line(44, 42, 58, 48 - sw, S[2], 4); b.ell(59, 47 - sw, 2.6, 2.6, R.skinP);
    b.line(60, 66 - sw, 63, 18 - sw, R.white[3], 2); b.line(62, 66 - sw, 64, 30 - sw, R.white[1]); b.px(63, 21 - sw, INK); b.line(61, 24 - sw, 50, 34, R.coral[3]);
    b.ell(22, 63, 2.6, 2.6, R.skinP);
    // Kragen + Kopf
    b.poly([[22, 42], [30, 31], [42, 31], [50, 42], [36, 47]], R.plum);
    b.ell(36, 24, 9, 10.5, R.skinP, { b: .12 }); b.ell(36, 15, 11, 7, R.white, { b: -.1 }); b.ell(27, 21, 3, 8, R.white, { b: -.12 }); b.ell(45, 21, 3, 8, R.white, { b: -.2 });
    b.ell(36, 8, 7, 6, R.white, { b: -.05 }); b.line(24, 4, 48, 11, R.brass[4]); b.line(26, 13, 47, 3, R.brass[3]); b.ell(24, 4, 2, 2, R.coral); b.ell(47, 3, 2, 2, R.coral);
    b.rect(31, 24, 4, 2, EYE); b.rect(38, 24, 4, 2, EYE); b.px(32, 24, R.coral[4]); b.px(39, 24, R.coral[4]); b.line(30, 22, 34, 23, R.shadow[0]); b.line(42, 22, 38, 23, R.shadow[0]);
    b.line(34, 30, 38, 30, R.coral[1]); b.px(39, 29, R.coral[1]);
  });
}

/* Gegner */
function drawFaedling(f, big) { // Garnkobold
  return mk(36, 36, 18, 32, b => {
    const s = [[11, 10], [12.5, 8.5], [9.6, 11.6]][f], cy = 32 - s[1];
    b.ell(18, cy, s[0], s[1], R.shadow, { b: .02 });
    for (let i = 0; i < 5; i++) { const a = i * .62 + .3; for (let t = -1; t < 1; t += .06) { const x = 18 + Math.cos(a) * s[0] * t * .86 + Math.sin(a) * (1 - t * t) * 5, y = cy + Math.sin(a) * s[1] * t * .86 - Math.cos(a) * (1 - t * t) * 4; b.px(x, y, i & 1 ? R.shadow[4] : R.plum[2]); } }
    b.line(18, cy - s[1], 22, cy - s[1] - 5, R.plum[3]); b.line(22, cy - s[1] - 5, 26, cy - s[1] - 3, R.plum[3]);
    for (const e of [-1, 1]) { b.ell(18 + e * 4.6, cy, 3.6, 3.6, big ? R.brass : R.coral, { b: .1 }); b.px(16.6 + e * 4.6, cy, INK); b.px(19 + e * 4.6, cy, INK); b.px(17.8 + e * 4.6, cy - 1, INK); }
    b.line(14, cy + 6, 22, cy + 6, R.white[2]); for (let i = 14; i < 23; i += 2) b.line(i, cy + 5, i, cy + 7, R.white[3]);
  });
}
function drawWespe(f) {
  return mk(44, 36, 20, 26, b => {
    const w = f ? 1 : 0;
    b.ell(17, 9 + w * 3, 6, 5.4 - w * 2, R.white, { b: .1 }); b.ell(25, 9 + w * 3, 6, 5.4 - w * 2, R.white, { b: .02 });
    b.ell(18, 19, 7, 5.6, R.mustard); b.rect(13, 14, 2, 10, R.shadow[1]); b.rect(18, 14, 2, 11, R.shadow[1]);
    b.ell(26, 18, 5.4, 5, R.plum); b.ell(28, 17, 2.2, 2.6, R.red, { b: .1 }); b.px(28, 16, EYEW);
    b.line(31, 20, 42, 23, R.white[4]); b.line(31, 21, 40, 23, R.white[1]); b.line(11, 20, 6, 22, R.plum[2], 2); b.line(27, 13, 31, 9, R.shadow[2]);
  });
}
function drawKlette(f) { // rollende Klette
  return mk(40, 40, 20, 35, b => {
    const a0 = f * .39;
    for (let i = 0; i < 14; i++) { const a = a0 + i * Math.PI / 7; b.line(20 + Math.cos(a) * 9, 22 + Math.sin(a) * 9, 20 + Math.cos(a) * 15, 22 + Math.sin(a) * 14, i % 2 ? R.amber[3] : R.amber[4], 2); }
    b.ell(20, 22, 11, 11, R.rust); for (let i = 0; i < 9; i++) { const a = a0 + i * 2.4, r = 3 + i * .7; b.px(20 + Math.cos(a) * r, 22 + Math.sin(a) * r, R.amber[5]); }
    b.rect(14, 19, 4, 5, EYE); b.rect(22, 19, 4, 5, EYE); b.px(14, 19, EYEW); b.px(22, 19, EYEW); b.line(13, 17, 18, 19, INK); b.line(27, 17, 22, 19, INK); b.rect(17, 27, 6, 2, INK); b.px(18, 27, EYEW); b.px(21, 27, EYEW);
  });
}
function drawZahnwanze(dir, f) { // Messingkäfer mit Schild vorn
  return mk(48, 44, 24, 38, b => {
    const w = f ? 1 : -1;
    for (const s of [-1, 1]) for (let i = 0; i < 3; i++) b.line(24 + s * 10, 26 + i * 4, 24 + s * 16, 28 + i * 4 + (i % 2 ? w : -w), R.brass[1], 2);
    if (dir === 'up') plate(); b.ell(24, 25, 13, 11, R.brass, { b: -.08 });
    b.line(24, 15, 24, 35, R.brass[1]); b.ell(24, 25, 5, 5, R.brass, { b: .15 }); b.ell(24, 25, 2, 2, R.coral, { b: .2 });
    for (let i = 0; i < 8; i++) { const a = i * .785 + f * .4; b.rect(24 + Math.cos(a) * 6 - 1, 25 + Math.sin(a) * 6 - 1, 2, 2, R.brass[4]); }
    function plate() { b.ell(24, 16, 14, 7, R.slate, { b: .05 }); b.ell(24, 15, 9, 3, R.slate, { b: .2 }); }
    if (dir === 'down') { b.ell(24, 33, 14, 7, R.slate, { b: .1 }); b.rect(17, 31, 4, 3, R.flame[3]); b.rect(27, 31, 4, 3, R.flame[3]); b.line(12, 36, 36, 36, R.slate[1]); }
    if (dir === 'side') { b.ell(36, 26, 7, 12, R.slate, { b: .05 }); b.rect(37, 21, 3, 4, R.flame[3]); b.line(41, 18, 41, 34, R.slate[1]); }
  });
}
function drawKnaeuel(f, mood) { // Boss: das Knäuel
  return mk(120, 116, 60, 106, b => {
    const cx = 60, cy = 62, r = 42, a0 = f * Math.PI / 8, rnd = mulberry(7);
    b.ell(cx, cy, r, r, R.shadow, { b: -.05 });
    for (let i = 0; i < 26; i++) {
      const a = a0 + rnd() * 6.28, off = (rnd() - .5) * 1.5 * r, col = [R.shadow[3], R.plum[1], R.shadow[4], R.plum[2], R.shadow[2]][i % 5], lit = [R.plum[3], R.plum[2]][i & 1];
      for (let t = -1; t <= 1; t += .012) {
        const h = Math.sqrt(Math.max(0, r * r - off * off)), u = t * h, v = off + (1 - t * t) * 9 * (off > 0 ? 1 : -1);
        if (u * u + v * v > r * r * .97) continue;
        const x = cx + Math.cos(a) * u - Math.sin(a) * v, y = cy + Math.sin(a) * u + Math.cos(a) * v, L = (cx - x) * .42 + (cy - y) * .62;
        const c = L > 14 ? lit : L < -18 ? R.shadow[1] : col; b.px(x, y, c); b.px(x, y + 1, mixC(c, INK, .35));
      }
    }
    for (let i = 0; i < 5; i++) { const a = a0 + i * 1.257 + .3; const x = cx + Math.cos(a) * (r - 4), y = cy + Math.sin(a) * (r - 4), X = cx + Math.cos(a) * (r + 13), Y = cy + Math.sin(a) * (r + 13); b.line(x, y, X, Y, R.white[2], 2); b.line(x, y, X, Y, R.white[4]); b.ell(X, Y, 3, 3, i & 1 ? R.coral : R.mustard); }
    const E = mood === 'daze' ? R.grey : mood === 'rage' ? R.red : R.mustard;
    for (const s of [-1, 1]) {
      const ex = cx + s * 15, ey = cy - 2; b.ell(ex, ey, 11, 11, E, { b: .06 }); b.ell(ex, ey, 7.6, 7.6, E, { b: -.2 });
      if (mood === 'daze') { b.line(ex - 4, ey - 4, ex + 4, ey + 4, INK, 2); b.line(ex + 4, ey - 4, ex - 4, ey + 4, INK, 2); }
      else { for (const [x, y] of [[-3, -3], [2, -3], [-3, 2], [2, 2]]) b.rect(ex + x, ey + y, 2, 2, INK); b.line(ex - s * 10, ey - 5, ex + s * 9, ey - 13, INK, 3); }
    }
    b.line(cx - 17, cy + 20, cx + 17, cy + 20, R.white[1]); for (let i = -16; i <= 16; i += 4) b.line(cx + i, cy + 16, cx + i + 1, cy + 24, R.white[3], 2);
  });
}
/* Docht, die Laternenflamme */
function drawDocht(f, mood) {
  return mk(28, 34, 14, 28, b => {
    const s = [0, 1, -1][f % 3];
    b.poly([[14 + s * 2, 1], [20, 11], [23, 19], [19, 27], [9, 27], [5, 19], [8, 11]], [R.flame[1], R.flame[1], R.flame[2], R.flame[2]]);
    b.ell(14, 19, 8, 8.6, [R.flame[2], R.flame[2], R.flame[3], R.flame[3]]); b.ell(14, 21, 5.4, 5.6, [R.flame[3], R.flame[4]]);
    b.rect(10, 17, 2, 4, EYE); b.rect(16, 17, 2, 4, EYE); if (mood) b.ell(14, 24, 2, 1.6, [EYE]); else b.rect(13, 23, 3, 1, EYE);
  });
}
function portrait(p) { return mk(64, 64, 0, 0, b => drawHead(b, 32, 34, 2.15, p, 'down')); }
