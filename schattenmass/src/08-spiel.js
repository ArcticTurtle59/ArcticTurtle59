'use strict';
/* Spielmotor: Eingabe, Kollision, Kamera, Licht, Anzeige */
const TASTEN = { KeyW: 'hoch', ArrowUp: 'hoch', KeyS: 'runter', ArrowDown: 'runter', KeyA: 'links', ArrowLeft: 'links', KeyD: 'rechts', ArrowRight: 'rechts', Space: 'schlag', KeyJ: 'schlag', KeyE: 'nutzen', Enter: 'nutzen', ShiftLeft: 'rolle', ShiftRight: 'rolle', KeyK: 'rolle', KeyQ: 'funke', KeyL: 'funke', KeyT: 'tee', KeyR: 'rat', Escape: 'menue', KeyP: 'menue', KeyM: 'ton' };
const PADK = { 0: 'nutzen', 1: 'rolle', 2: 'schlag', 3: 'funke', 4: 'rat', 5: 'tee', 9: 'menue', 12: 'hoch', 13: 'runter', 14: 'links', 15: 'rechts' };
const ein = { an: {}, neu: {}, pad: {} };
function druck(a) { if (!ein.an[a]) ein.neu[a] = true; ein.an[a] = true; }
function pads() { const gp = [...(navigator.getGamepads ? navigator.getGamepads() : [])].find(Boolean); if (!gp) return; const n = {}; for (const i in PADK) if (gp.buttons[i] && gp.buttons[i].pressed) n[PADK[i]] = 1; const [x, y] = gp.axes; if (x < -.4) n.links = 1; if (x > .4) n.rechts = 1; if (y < -.4) n.hoch = 1; if (y > .4) n.runter = 1; for (const a in n) if (!ein.pad[a]) { druck(a); Ton.start(); } for (const a in ein.pad) if (!n[a]) ein.an[a] = false; ein.pad = n; }

const NEU = () => ({ f: {}, hp: 8, max: 8, knopf: 0, schl: 0, perlen: 0, stab: 0, schleuder: 0, bossschl: 0, tee: 0, docht: 0, zeit: 0, karte: 'haus', x: 6.3, y: 6, klein: false, z: {}, ziel: '' });
const sp = { save: NEU(), K: null, ents: [], teile: [], cam: { x: 0, y: 0 }, wackel: 0, blende: 1, blendZiel: 0, szene: 'titel', sperre: 0, dlg: null, menue: null, t: 0, timer: [], banner: null, toast: null, licht: null, truhe: null, dia: null, stopp: 0 };
const J = { t: 'juna', x: 0, y: 0, dir: 'down', klein: false, st: 'norm', zt: 0, inv: 0, kx: 0, ky: 0, lade: 0, cd: 0, geh: 0, druck: 0, combo: 0, z: 0 };
const F = k => sp.save.f[k], setF = (k, v = 1) => { sp.save.f[k] = v; };
const SPEICHER = 'schattenmass-1';
function sichern() { try { localStorage.setItem(SPEICHER, JSON.stringify(sp.save)); } catch (e) { /* ohne Speicher spielbar */ } }
function geladen() { try { const s = JSON.parse(localStorage.getItem(SPEICHER)); return s && s.f ? Object.assign(NEU(), s) : null; } catch (e) { return null; } }

/* ---------- Zeitsteuerung für Zwischenszenen ---------- */
const warte = s => new Promise(r => sp.timer.push({ t: s, r }));
async function szene(fn) { sp.sperre++; try { await fn(); } finally { sp.sperre--; } }
async function blende(zu) { sp.blendZiel = zu ? 1 : 0; await warte(.32); }
function geh(e, x, y, v = 80) { return new Promise(r => { e.weg = { x, y, v, r }; }); }
const toast = (s, t = 2.6) => { sp.toast = { s, t }; };

/* ---------- Karte laden ---------- */
function lade(id, tx, ty, dir) {
  const K = sp.K = karte(id); K.malen(); sp.ents = []; sp.teile = []; sp.licht = null; sp.stopp = 0; sp.augen = 0;
  J.x = tx * 32; J.y = ty * 32; J.dir = dir || J.dir; J.st = 'norm'; J.kx = J.ky = 0; J.inv = .6; J.z = 0; J.lade = 0; J.sicher = [J.x, J.y];
  for (const d of K.ents) { const e = wesen(d.t, d.x, d.y, d); if (e) sp.ents.push(e); }
  if (sp.save.z[id]) zustandLaden(sp.save.z[id]);
  Object.assign(sp.save, { karte: id, x: tx, y: ty, klein: J.klein }); lichtNeu(); raumStart(); kamera(1); wetterStart();
  if (sp.name !== K.name) { sp.banner = { s: K.name, t: 3 }; sp.name = K.name; } Ton.musik(musikFuer(K));
}
function musikFuer(K) { return K.id === 'w9' ? (F('boss') ? 'uhr' : null) : (K.id === 'dorf' || K.id === 'haus') && F('docht') && !F('ende') ? 'uhr' : K.musik; }
function wechsel(a) {
  if (sp.wechselt) return; sp.wechselt = 1; Ton.fx(a.zu === 'haus' || a.zu === 'laden' ? 'tuer' : 'schwung');
  szene(async () => {
    const id = sp.K.id; if (sp.K.raum) { if (a.fort) { sp.save.z[id] = zustand(); } }
    await blende(1); const aussen = ['dorf', 'wald', 'haus', 'laden']; J.klein = a.klein ? true : aussen.includes(a.zu) && aussen.includes(id) ? J.klein : false;
    lade(a.zu, a.sx, a.sy, a.dir); sichern(); sp.wechselt = 0; await blende(0);
  });
}
function zustand() { return { s: sp.ents.filter(e => e.t === 'schale').map(e => [e.tx, e.ty, e.an ? 1 : 0]), b: sp.ents.filter(e => e.t === 'block').map(e => [e.tx, e.ty]) }; }
function zustandLaden(z) { const s = sp.ents.filter(e => e.t === 'schale'), b = sp.ents.filter(e => e.t === 'block'); z.s.forEach((q, i) => { if (s[i]) s[i].an = !!q[2]; }); z.b.forEach((q, i) => { if (b[i]) b[i].setzen(q[0], q[1]); }); }
function lichtNeu() {
  const K = sp.K; if (!K.raum) { sp.licht = null; return; }
  const l = sp.ents.filter(e => e.t === 'schale' && e.tx !== undefined).map(e => ({ x: e.tx, y: e.ty, an: e.an })), w = sp.ents.filter(e => (e.t === 'block' || e.t === 'saeule' && !e.boss) && !e.tot).map(e => [e.tx, e.ty]);
  sp.licht = lichtRechnen(20, 12, (x, y) => K.g[y][x] === '#', l, w);
}
const traegt = (tx, ty) => sp.licht && sp.licht.dunkel.has(ty * 20 + tx);

/* ---------- Kollision ---------- */
function festAn(e, c) {
  if (c === FREI) return false; if (c === FEST) return true;
  if (e === J) return c === WASSER || c === SPALT && !J.klein || c === PFUETZE && J.klein;
  if (e.fliegt) return c === SPALT; return c !== PFUETZE;
}
function stoesst(e, x, y) {
  const w = e.w, h = e.h, K = sp.K; for (let yy = y - h; ; yy = Math.min(yy + 7, y - .1)) { for (let xx = x - w; ; xx = Math.min(xx + 7, x + w - .1)) { if (festAn(e, K.at(xx, yy))) return 'wand'; if (xx >= x + w - .11) break; } if (yy >= y - .11) break; }
  if (e.fliegt || e.geist) return null;
  for (const o of sp.ents) { if (o === e || !o.fest || o.tot) continue; if (e !== J && !o.massiv && o.gegner) continue; const f = (X, Y) => X + w > o.x - o.w && X - w < o.x + o.w && Y > o.y - o.h && Y - h < o.y; if (f(x, y) && !f(e.x, e.y)) return o; }
  if (e !== J && !e.gegner) { if (x + w > J.x - J.w && x - w < J.x + J.w && y > J.y - J.h && y - h < J.y) return J; }
  return null;
}
function bewege(e, dx, dy) {
  let hit = null; const n = Math.ceil(Math.max(Math.abs(dx), Math.abs(dy)) / 5) || 1;
  for (let i = 0; i < n; i++) { if (dx) { const s = stoesst(e, e.x + dx / n, e.y); if (!s) e.x += dx / n; else hit = { s, a: 'x' }; } if (dy) { const s = stoesst(e, e.x, e.y + dy / n); if (!s) e.y += dy / n; else hit = { s, a: 'y' }; } }
  return hit;
}
/* ---------- Teilchen ---------- */
function teil(o) { if (sp.teile.length < 420) sp.teile.push(Object.assign({ vx: 0, vy: 0, g: 0, t: .5, m: .5, c: '#ffffff', s: 2, z: 0 }, o, { m: o.t || .5 })); }
function sprueh(x, y, n, c, v = 90, o = {}) { for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, q = v * (.3 + Math.random() * .7); teil({ x, y, vx: Math.cos(a) * q, vy: Math.sin(a) * q * .7 - (o.hoch || 0), t: .3 + Math.random() * .4, c: Array.isArray(c) ? c[Math.random() * c.length | 0] : c, s: Math.random() < .5 ? 2 : 3, g: 120, ...o }); } }
function wetterStart() { sp.wetter = []; const K = sp.K; if (K.art === 'haus') return; const n = K.raum ? 26 : 34; for (let i = 0; i < n; i++) sp.wetter.push({ x: Math.random() * VW, y: Math.random() * VH, p: Math.random() * 6.28, q: Math.random() }); }

/* ---------- Schaden, Beute ---------- */
function schaden(n, x, y, stark = 190) {
  if (J.inv > 0 || sp.sperre || J.st === 'fall' || J.st === 'rolle') return false; sp.save.hp = Math.max(0, sp.save.hp - n); J.inv = 1.1; J.st = 'norm'; J.lade = 0; const a = Math.atan2(J.y - y, J.x - x); J.kx = Math.cos(a) * stark; J.ky = Math.sin(a) * stark; sp.wackel = 5; sp.stopp = .05; Ton.fx('aua'); sprueh(J.x, J.y - 18, 8, ['#ffd850', '#fc9c2c', '#e05c20']);
  if (sp.save.hp <= 0) ohnmacht(); return true;
}
function ohnmacht() {
  if (sp.save.tee > 0) { sp.save.tee--; sp.save.hp = Math.min(sp.save.max, 6); toast('Der Hagebuttentee rettet dich!'); Ton.fx('schluck'); J.inv = 2; return; }
  szene(async () => { J.liegt = 1; Ton.musik(null); Ton.fx('fall'); await warte(1.1); await blende(1); sp.dia = { s: ['Juna! Bleib bei mir. Atme.', 'Solange ich brenne, wirfst du auch einen Schatten.'], t: 0, fl: 1 }; await blende(0); await taste(); await blende(1); sp.dia = null; J.liegt = 0; sp.save.hp = sp.save.max; J.klein = false; const w = sp.K.id; if (/^w\d$/.test(w)) lade(w === 'w9' || w === 'w8' ? 'w8' : F('besucht_w2') ? 'w2' : 'w1', 10, 10.5, 'up'); else if (RAEUME[w]) lade(w, 10, 10.5, 'up'); else if (w === 'wald') lade('wald', 2, 21, 'right'); else lade(w, sp.save.x, sp.save.y, 'down'); sichern(); await blende(0); });
}
function beute(x, y) { const r = Math.random(); if (r < .34 || sp.save.hp <= 3 && r < .6) sp.ents.push(wesen('beute', x, y, { was: 'flamme' })); else if (r < .8) sp.ents.push(wesen('beute', x, y, { was: 'knopf', n: r > .74 ? 2 : r > .5 ? 1 : 0 })); }

/* ---------- Juna ---------- */
const RI = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] }, WI = { right: 0, down: Math.PI / 2, left: Math.PI, up: -Math.PI / 2 };
function junaUpdate(dt) {
  J.w = J.klein ? 4 : 8; J.h = J.klein ? 5 : 9; J.inv = Math.max(0, J.inv - dt); J.cd = Math.max(0, J.cd - dt); J.bew = false;
  if (J.weg) { const g = J.weg, d = dist(J.x, J.y, g.x, g.y), q = g.v * dt; if (d <= q) { J.x = g.x; J.y = g.y; J.weg = null; g.r(); } else { J.x += (g.x - J.x) / d * q; J.y += (g.y - J.y) / d * q; J.dir = Math.abs(g.x - J.x) > Math.abs(g.y - J.y) ? (g.x > J.x ? 'right' : 'left') : g.y > J.y ? 'down' : 'up'; J.geh += dt * 9; J.bew = true; } return; }
  if (sp.sperre || J.liegt) { ein.neu.schlag = false; J.lade = 0; return; }
  if (Math.abs(J.kx) + Math.abs(J.ky) > 8) { bewege(J, J.kx * dt, J.ky * dt); const k = Math.pow(.0008, dt); J.kx *= k; J.ky *= k; } else J.kx = J.ky = 0;
  if (J.st === 'fall') { J.zt += dt; if (J.zt > .55) { J.st = 'norm'; J.x = J.sicher[0]; J.y = J.sicher[1]; J.inv = 0; sp.save.hp = Math.max(0, sp.save.hp - 1); J.inv = 1.2; if (!sp.save.hp) ohnmacht(); } return; }
  let mx = (ein.an.rechts ? 1 : 0) - (ein.an.links ? 1 : 0), my = (ein.an.runter ? 1 : 0) - (ein.an.hoch ? 1 : 0);
  if (J.st === 'rolle') { J.zt += dt; bewege(J, J.rx * 265 * dt, J.ry * 265 * dt); if (J.zt > .3) { J.st = 'norm'; J.cd = .12; } else if (Math.random() < .3) teil({ x: J.x, y: J.y, vy: -12, t: .3, c: '#d8c8a0' }); }
  else {
    if (J.st === 'schlag' || J.st === 'wirbel') { const w = J.st === 'wirbel', D = w ? .42 : .25; J.zt += dt; schlagTreffer(w); if (J.zt >= D) { J.st = 'norm'; J.cd = w ? .15 : .03; } if (!w) { mx *= .25; my *= .25; } else mx = my = 0; }
    if (mx || my) {
      const l = Math.hypot(mx, my), v = J.klein ? 82 : J.lade > .3 ? 66 : 128, x0 = J.x, y0 = J.y; if (J.st === 'norm' && !(J.lade > .1)) { if (!(mx && my) || !((mx > 0 && J.dir === 'right') || (mx < 0 && J.dir === 'left') || (my > 0 && J.dir === 'down') || (my < 0 && J.dir === 'up'))) J.dir = Math.abs(mx) >= Math.abs(my) && mx ? (mx > 0 ? 'right' : 'left') : my > 0 ? 'down' : 'up'; }
      const hit = bewege(J, mx / l * v * dt, my / l * v * dt); J.bew = true; J.geh += dt * (J.klein ? 11 : 9);
      if (hit && !(mx && my)) { // um Ecken gleiten
        const o = hit.s, passt = o.schieb && !J.klein && (mx ? Math.abs(J.y - 5 - (o.y - 14)) < 14 : Math.abs(J.x - o.x) < 14);
        if (passt) { if (J.st === 'norm' && (J.druck += dt) > .2) { J.druck = 0; o.schieb(Math.sign(mx), Math.sign(my)); } }
        else {
          J.druck = 0; const st = v * dt * .8, weiten = J.klein ? [1, 3, 6] : [1, 4, 8, 13]; // schon kleine Versätze ausgleichen
          ecke: for (const off of weiten) for (const q of [-1, 1]) {
            if (mx && !stoesst(J, J.x + mx * 3, J.y + q * off) && !stoesst(J, J.x, J.y + q * Math.min(off, 2))) { bewege(J, 0, q * Math.min(st, off)); break ecke; }
            if (my && !stoesst(J, J.x + q * off, J.y + my * 3) && !stoesst(J, J.x + q * Math.min(off, 2), J.y)) { bewege(J, q * Math.min(st, off), 0); break ecke; }
          }
        }
      } else J.druck = 0;
    } else { J.druck = 0; J.geh = 0; }
    if (J.st === 'norm') aktionen(dt, mx, my);
  }
  boden(dt); ausgaenge();
}
function aktionen(dt, mx, my) {
  if (ein.neu.nutzen) { const o = naechstes(); if (o) { ein.neu.nutzen = false; o.nutzen(); return; } }
  if (ein.neu.rat && F('docht')) { ratGeben(); return; }
  if (ein.neu.tee && sp.save.tee > 0 && sp.save.hp < sp.save.max) { sp.save.tee--; sp.save.hp = Math.min(sp.save.max, sp.save.hp + 6); Ton.fx('schluck'); sprueh(J.x, J.y - 20, 12, ['#fc9c2c', '#ffd850'], 60, { hoch: 40 }); }
  if (J.klein) { if (ein.neu.schlag || ein.neu.funke) toast('So klein kannst du den Laternenstab nicht heben.', 1.6); return; }
  if (ein.neu.rolle && J.cd <= 0) { const [a, b] = mx || my ? [mx, my] : RI[J.dir], l = Math.hypot(a, b); J.rx = a / l; J.ry = b / l; J.st = 'rolle'; J.zt = 0; J.lade = 0; Ton.fx('rolle'); return; }
  if (ein.neu.funke && sp.save.schleuder && J.cd <= 0) { const [a, b] = RI[J.dir]; sp.ents.push(wesen('funke', J.x + a * 14, J.y - 8 + b * 10, { vx: a, vy: b })); J.cd = .34; Ton.fx('funke'); return; }
  if (!sp.save.stab) return;
  if (ein.neu.schlag && J.cd <= 0) { J.st = 'schlag'; J.zt = 0; J.combo ^= 1; J.getroffen = new Set(); J.lade = .001; Ton.fx('schwung'); return; }
  if (ein.an.schlag && J.lade > 0) { const v = J.lade; J.lade += dt; if (v < .75 && J.lade >= .75) { Ton.fx('laden'); sprueh(J.x, J.y - 18, 10, ['#ffd850', '#fffcc8'], 50); } } else { if (J.lade >= .75) { J.st = 'wirbel'; J.zt = 0; J.getroffen = new Set(); Ton.fx('lampe'); sp.wackel = 3; } J.lade = 0; }
}
function naechstes() { let b = null, bd = 1e9; const [a, c] = RI[J.dir]; for (const o of sp.ents) { if (!o.nutzen || o.tot || o.still) continue; const d = dist(J.x + a * 12, J.y - 4 + c * 12, o.x, o.y - o.h / 2), r = o.reich || 34 + (o.w || 0) * .4; if (d < r && d < bd) { bd = d; b = o; } } return b; }
function schlagTreffer(w) {
  const D = w ? .42 : .25, p = clamp(J.zt / D, 0, 1), s = J.combo ? 1 : -1; J.wi = w ? WI[J.dir] + p * 6.6 : WI[J.dir] + s * lerp(-1.35, 1.35, p * p * (3 - 2 * p)); const R0 = w ? 58 : 47;
  for (const o of sp.ents) { if (o.tot || !o.treffer || J.getroffen.has(o)) continue; const cy = o.y - (o.my || 10), d = dist(J.x, J.y - 14, o.x, cy); if (d > R0 + (o.r || 9)) continue; let da = Math.atan2(cy - J.y + 14, o.x - J.x) - (w ? 0 : WI[J.dir]); da = Math.atan2(Math.sin(da), Math.cos(da)); if (!w && Math.abs(da) > 1.35 && d > 18) continue; if (!w && p < .15) continue; J.getroffen.add(o); o.treffer(w ? 2 : 1, J.x, J.y, 'stab'); }
}
function boden() {
  const K = sp.K; if (J.st === 'rolle' && 0) return; const s = (x, y) => { const c = K.g[y >> 5] && K.g[y >> 5][x >> 5]; return c !== 'o' || traegt(x >> 5, y >> 5); };
  if (!s(J.x - 6, J.y - 3) && !s(J.x + 6, J.y - 3) && !s(J.x, J.y - 9) && !s(J.x, J.y + 1)) { J.st = 'fall'; J.zt = 0; J.lade = 0; Ton.fx('fall'); return; }
  const c = K.g[J.y - 3 >> 5] && K.g[J.y - 3 >> 5][J.x >> 5]; if (c !== 'o' && !J.kx) { const x = (J.x >> 5) * 32 + 16, y = (J.y - 3 >> 5) * 32 + 22, rand = [[1, 0], [-1, 0], [0, 1], [0, -1]].some(([a, b]) => (K.g[(y >> 5) + b] || [])[(x >> 5) + a] === 'o'); if (!K.raum) J.sicher = [J.x, J.y]; else if (!stoesst(J, x, y) && (!rand || !J.sicher)) J.sicher = [x, y]; else if (rand && !stoesst(J, x, y)) J.sicher = [x, y]; }
  if (c === 'p' && J.bew && Math.random() < .2) teil({ x: J.x, y: J.y, vy: -30, vx: (Math.random() - .5) * 60, g: 160, t: .3, c: '#c8f0ff' });
}
function ausgaenge() {
  for (const a of sp.K.aus) if (J.x > a.x && J.x < a.x + a.w && J.y - 2 > a.y && J.y - 4 < a.y + a.h) {
    if (a.nur === 'klein' && !J.klein) { continue; }
    if (a.braucht && !F(a.braucht)) { if (!a.cd || sp.t > a.cd) { a.cd = sp.t + 3; if (a.braucht === 'docht') szene(() => sag('juna', 'Nicht jetzt. Erst müssen die vier Lampen am Platz brennen.')); } continue; }
    wechsel(a); return;
  }
}
function groesse(e) {
  szene(async () => { const k = !J.klein; Ton.fx(k ? 'klein' : 'gross'); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.28; teil({ x: J.x + Math.cos(a) * 30, y: J.y - 14 + Math.sin(a) * 20, vx: -Math.cos(a) * 60 * (k ? 1 : -1), vy: -Math.sin(a) * 40 * (k ? 1 : -1), t: .5, c: ['#ffd850', '#fffcc8', '#bc80b4'][i % 3] }); } J.schrumpf = { k, t: 0 }; await warte(.45); J.klein = k; J.schrumpf = null; J.w = k ? 4 : 8; J.h = k ? 5 : 9; if (stoesst(J, J.x, J.y)) for (const [a, b] of [[0, 16], [0, 26], [20, 8], [-20, 8], [30, 16], [-30, 16]]) if (!stoesst(J, J.x + a, J.y + b)) { J.x += a; J.y += b; break; } });
}

/* ---------- Dialog ---------- */
function sag(wer, s, opt) { return new Promise(r => { const W = WER[wer] || {}; sp.dlg = { wer: W, z: wrap(s, W.f ? 430 : 520), n: 0, seite: 0, r, opt, wahl: 0 }; }); }
function dlgUpdate(dt) {
  const d = sp.dlg, sicht = d.z.slice(d.seite, d.seite + 3).join('').length; const v = Math.floor(d.n); d.n = Math.min(sicht, d.n + dt * (ein.an.nutzen || ein.an.schlag ? 110 : 52)); if (Math.floor(d.n) !== v && Math.floor(d.n) % 3 === 0) Ton.fx('text');
  const fertig = d.n >= sicht, letzte = d.seite + 3 >= d.z.length;
  if (d.opt && fertig && letzte) { if (ein.neu.hoch || ein.neu.links) { d.wahl = (d.wahl + d.opt.length - 1) % d.opt.length; Ton.fx('menu'); } if (ein.neu.runter || ein.neu.rechts) { d.wahl = (d.wahl + 1) % d.opt.length; Ton.fx('menu'); } }
  if (ein.neu.nutzen || ein.neu.schlag) { if (!fertig) d.n = sicht; else if (!letzte) { d.seite += 3; d.n = 0; } else { sp.dlg = null; ein.neu = {}; d.r(d.opt ? d.wahl : 0); } }
}
const taste = () => new Promise(r => { sp.aufTaste = r; });

/* ---------- Hauptschleife ---------- */
function update(dt) {
  sp.t += dt; const db = dt / .3; sp.blende = sp.blende < sp.blendZiel ? Math.min(sp.blendZiel, sp.blende + db) : Math.max(sp.blendZiel, sp.blende - db);
  for (const t of sp.timer) t.t -= dt; const f = sp.timer.filter(t => t.t <= 0); if (f.length) { sp.timer = sp.timer.filter(t => t.t > 0); f.forEach(t => t.r()); }
  if (ein.neu.ton) { toast(Ton.stumm() ? 'Ton aus' : 'Ton an', 1.2); }
  if (sp.aufTaste && (ein.neu.nutzen || ein.neu.schlag)) { const r = sp.aufTaste; sp.aufTaste = null; ein.neu = {}; r(); }
  if (sp.dia) { sp.dia.t += dt; return; }
  if (sp.szene === 'titel') { titelUpdate(dt); return; }
  if (sp.menue) { menueUpdate(); return; }
  if (sp.dlg) { dlgUpdate(dt); weltRuhig(dt); return; }
  if (sp.stopp > 0) { sp.stopp -= dt; return; }
  if (ein.neu.menue && !sp.sperre) { sp.menue = { w: 0 }; Ton.fx('menu'); return; }
  sp.save.zeit += dt; junaUpdate(dt);
  for (const e of sp.ents) { if (e.tot) continue; if (e.gegner && sp.sperre) { e.blitz = 0; continue; } e.blitz = Math.max(0, (e.blitz || 0) - dt); if (e.weg) { const g = e.weg, d = dist(e.x, e.y, g.x, g.y), q = g.v * dt; if (d <= q) { e.x = g.x; e.y = g.y; e.weg = null; g.r(); } else { e.x += (g.x - e.x) / d * q; e.y += (g.y - e.y) / d * q; e.geh = (e.geh || 0) + dt * 9; } } if (e.update) e.update(dt); }
  sp.ents = sp.ents.filter(e => !e.tot); raumLogik(dt); weltRuhig(dt); kamera(1 - Math.pow(.001, dt));
}
function weltRuhig(dt) {
  sp.wackel = Math.max(0, sp.wackel - dt * 16); for (const p of sp.teile) { p.t -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } sp.teile = sp.teile.filter(p => p.t > 0);
  if (sp.banner && (sp.banner.t -= dt) <= 0) sp.banner = null; if (sp.toast && (sp.toast.t -= dt) <= 0) sp.toast = null;
  for (const w of sp.wetter || []) { w.p += dt; w.x += (sp.K.wald ? -14 : 8) * dt * (.5 + w.q) + Math.sin(w.p) * .25; w.y += (sp.K.wald ? 16 : sp.K.raum ? -6 : -4) * dt * (.5 + w.q); if (w.x < -10) w.x += VW + 20; if (w.x > VW + 10) w.x -= VW + 20; if (w.y > VH + 10) w.y = -10; if (w.y < -10) w.y = VH + 10; }
}
function kamera(k) { const K = sp.K, W = K.w * 32, H = K.h * 32, z = sp.kam || { x: J.x, y: J.y - 14 }; const tx = W <= VW ? (W - VW) / 2 : clamp(z.x - VW / 2, 0, W - VW), ty = H <= VH ? (H - VH) / 2 : clamp(z.y - VH / 2, 0, H - VH); sp.cam.x = lerp(sp.cam.x, tx, k); sp.cam.y = lerp(sp.cam.y, ty, k); if (k === 1) { sp.cam.x = tx; sp.cam.y = ty; } }

/* ---------- Zeichnen ---------- */
let g, cx = 0, cy = 0;
function bild(s, x, y, o = {}) { if (!s) return; const im = o.blitz ? whitened(s) : s; if (o.a !== undefined) g.globalAlpha = o.a; g.drawImage(im, Math.round(x - s.ax) - cx, Math.round(y - s.ay) - cy); g.globalAlpha = 1; }
function schatten(s, x, y, i = 1) { if (sp.K.art === 'aussen' || sp.K.art === 'winz') { g.globalAlpha = .3; const c = wurf(s); g.drawImage(c, Math.round(x - c.ax) - cx, Math.round(y - c.ay) - cy); } else { g.globalAlpha = .34; const c = S.schatten[i]; g.drawImage(c, Math.round(x - c.ax) - cx, Math.round(y - c.ay) - cy); } g.globalAlpha = 1; }
const _gl = new Map();
function schein(r, c) { const k = r + c; let q = _gl.get(k); if (q) return q; q = document.createElement('canvas'); q.width = q.height = r * 2; const h = q.getContext('2d'), a = h.createRadialGradient(r, r, 0, r, r, r); a.addColorStop(0, `rgba(${c},1)`); a.addColorStop(.35, `rgba(${c},.62)`); a.addColorStop(.7, `rgba(${c},.2)`); a.addColorStop(1, `rgba(${c},0)`); h.fillStyle = a; h.fillRect(0, 0, r * 2, r * 2); _gl.set(k, q); return q; }
let dunkelCv, dg;
function zeichneWelt() {
  const K = sp.K, wx = sp.wackel ? (Math.random() - .5) * sp.wackel : 0, wy = sp.wackel ? (Math.random() - .5) * sp.wackel : 0; cx = Math.round(sp.cam.x + wx); cy = Math.round(sp.cam.y + wy);
  g.fillStyle = '#140e20'; g.fillRect(0, 0, VW, VH); g.drawImage(K.malen(), -cx, -cy);
  if (K.art === 'aussen' || K.art === 'winz') wasser(K); if (sp.licht) lichtFelder(K);
  const L = []; const sicht = (x, y, s) => x + 190 > cx && x - 190 < cx + VW && y > cy - 20 && y - (s ? s.height : 120) < cy + VH;
  for (const p of K.props) if (sicht(p.x, p.y, p.s)) L.push(p); for (const e of sp.ents) if (sicht(e.x, e.y - (e.z || 0))) L.push(e); L.push(J);
  L.sort((a, b) => (b.flach ? 1 : 0) - (a.flach ? 1 : 0) || a.y - b.y);
  for (const o of L) { if (o === J) junaZeichnen(); else if (o.s && !o.zeichne) { let a = 1; if (o.baum || o.haus || o.eiche) { const s = o.s, k = o.eiche ? 40 : 10; if (J.y < o.y - 4 && J.y > o.y - s.ay + k && Math.abs(J.x - o.x) < s.width / 2 - k) a = .42; } bild(o.s, o.x, o.y, { a }); if (o.haus && Math.random() < .03) teil({ x: o.x + (o.s === S.haus2 ? -60 : 50), y: o.y - o.s.ay + 26, vx: 8 + Math.random() * 6, vy: -16, t: 2, c: 'rgba(230,230,240,.35)', s: 4 + Math.random() * 3 }); } else if (o.zeichne) o.zeichne(); }
  for (const p of sp.teile) { g.globalAlpha = Math.min(1, p.t / p.m * 1.6); g.fillStyle = p.c; g.fillRect(Math.round(p.x) - cx, Math.round(p.y) - cy, p.s, p.s); } g.globalAlpha = 1;
  beleuchtung(K); atmosphaere(K);
  if (!sp.sperre && !sp.dlg) { const o = naechstes(); if (o) { const y = o.y - cy - (o.hoehe || 46) + Math.sin(sp.t * 5) * 2, x = Math.round(o.x - cx); g.fillStyle = '#1a1430'; g.fillRect(x - 8, y - 1, 16, 15); g.fillRect(x - 9, y, 18, 13); g.fillStyle = '#f8c848'; g.fillRect(x - 7, y + 1, 14, 11); g.fillStyle = '#fff092'; g.fillRect(x - 7, y + 1, 14, 2); text(g, 'E', x, y + 3, '#2c1a22', { c: 1, s: 0 }); } }
}
function wasser(K) { const t = sp.t; for (let y = Math.max(0, cy >> 5); y <= Math.min(K.h - 1, cy + VH >> 5); y++) for (let x = Math.max(0, cx >> 5); x <= Math.min(K.w - 1, cx + VW >> 5); x++) if (K.g[y][x] === 'w') { for (let i = 0; i < 3; i++) { const p = hash2(x, y, i) * 6.28 + t * (.8 + i * .2), a = Math.sin(p); if (a < .15) continue; g.globalAlpha = a * .55; g.fillStyle = i ? '#a8e0ec' : '#e8fcff'; const l = 4 + a * 7; g.fillRect(x * 32 + hash2(x, i, y) * 22 + Math.sin(t + i) * 3 - cx | 0, y * 32 + hash2(y, x, i + 5) * 28 - cy | 0, l | 0, 1); } g.globalAlpha = 1; } }
function lichtFelder(K) { // Schatten als begehbare Nahtstücke, Licht als weiche Bahnen
  const t = sp.t; for (const k of sp.licht.hell) { const x = (k % 20) * 32 - cx, y = (k / 20 | 0) * 32 - cy; g.globalAlpha = .11 + Math.sin(t * 5 + k) * .015; g.fillStyle = '#ffd880'; g.fillRect(x, y, 32, 32); }
  for (const k of sp.licht.dunkel) { const tx = k % 20, ty = k / 20 | 0, x = tx * 32 - cx, y = ty * 32 - cy, pit = K.g[ty][tx] === 'o'; g.globalAlpha = pit ? 1 : .5; g.fillStyle = pit ? '#33285c' : '#140c30'; g.fillRect(x, y, 32, 32); if (pit) { g.fillStyle = '#483a7c'; for (let i = 0; i < 4; i++) g.fillRect(x + (hash2(k, i, 1) * 26 | 0), y + ((hash2(k, i, 2) * 30 + t * 6) % 30 | 0), 5, 1); g.fillStyle = '#bc80b4'; const s = (a, b) => traegt(tx + a, ty + b); for (let i = 2; i < 32; i += 8) { if (!s(0, -1)) g.fillRect(x + i, y + 1, 5, 1); if (!s(0, 1)) g.fillRect(x + i, y + 30, 5, 1); if (!s(-1, 0)) g.fillRect(x + 1, y + i, 1, 5); if (!s(1, 0)) g.fillRect(x + 30, y + i, 1, 5); } } } g.globalAlpha = 1;
}
function abend() { return (sp.K.id === 'dorf') && !F('docht') ? .5 : sp.K.id === 'haus' && !F('docht') ? .3 : 0; }
function beleuchtung(K) {
  const d = Math.max(K.dunkel || 0, abend()) + (sp.finster || 0); if (d <= 0) return; if (!dunkelCv) { dunkelCv = document.createElement('canvas'); dunkelCv.width = VW; dunkelCv.height = VH; dg = dunkelCv.getContext('2d'); }
  dg.globalCompositeOperation = 'source-over'; dg.clearRect(0, 0, VW, VH); dg.fillStyle = `rgba(${K.raum ? '10,8,32' : '30,18,72'},${Math.min(.93, d)})`; dg.fillRect(0, 0, VW, VH); dg.globalCompositeOperation = 'destination-out';
  const L = [[J.x, J.y - 16, sp.save.stab ? 92 : 50, '255,214,140', .8]]; for (const [x, y, r] of K.lichter) L.push([x, y, r + 10, '255,200,110', .9]); for (const e of sp.ents) if (e.licht && !e.tot) { const q = e.licht(); if (q) L.push([e.x, e.y - (e.lh || 16), q, e.lc || '255,200,110', .95]); }
  if (K.art === 'haus') L.push([11.4 * 32, 3 * 32, 110, '255,160,80', .9], [13.8 * 32, 6.6 * 32, 90, '255,210,130', .9]);
  for (const l of L) { const r = Math.round((l[2] + Math.sin(sp.t * 7 + l[0]) * 1.5) / 2) * 2, c = schein(r, '0,0,0'); dg.globalAlpha = l[4]; dg.drawImage(c, l[0] - cx - r, l[1] - cy - r); } dg.globalAlpha = 1; g.drawImage(dunkelCv, 0, 0);
  g.globalCompositeOperation = 'lighter'; for (const l of L) { g.globalAlpha = .13; const r = l[2] * .85 & ~1, c = schein(r, l[3]); g.drawImage(c, l[0] - cx - r, l[1] - cy - r); } g.globalAlpha = 1; g.globalCompositeOperation = 'source-over';
}
function atmosphaere(K) {
  if (K.wald || K.winz && !K.raum) { g.globalCompositeOperation = 'lighter'; for (let i = 0; i < 5; i++) { const x = ((i * 190 - cx * .35 + 4000) % 950) - 160, a = .045 + Math.sin(sp.t * .5 + i * 2) * .022; g.fillStyle = `rgba(255,236,160,${a})`; g.beginPath(); g.moveTo(x + 150, 0); g.lineTo(x + 205 + i * 5, 0); g.lineTo(x + 45 + i * 8, VH); g.lineTo(x - 50, VH); g.fill(); } g.globalCompositeOperation = 'source-over'; }
  if (K.id === 'dorf' && F('docht')) { for (let i = 0; i < 3; i++) { const x = ((sp.t * 9 + i * 520 - cx * 1 + 9000) % 1560) - 460, y = i * 150 - (cy * 1 % 300); g.globalAlpha = .1; g.fillStyle = '#241c5c'; for (const [a, b, r, s] of [[0, 0, 150, 52], [90, -26, 110, 44], [-100, 14, 100, 34]]) { g.beginPath(); g.ellipse(x + a, y + b, r, s, 0, 0, 7); g.fill(); } g.globalAlpha = 1; } }
  for (const w of sp.wetter || []) { const x = w.x | 0, y = w.y | 0; if (K.wald) { g.fillStyle = w.q < .4 ? '#f4b844' : w.q < .7 ? '#dc6c3c' : '#c8d45c'; const s = Math.sin(w.p * 3); g.fillRect(x, y, s > 0 ? 3 : 2, s > 0 ? 2 : 3); } else if (K.raum || abend()) { const a = Math.sin(w.p * 1.7 + w.q * 9); if (a > 0) { g.globalAlpha = a * .7; g.fillStyle = K.raum ? '#d0a470' : '#d8f078'; g.fillRect(x, y, K.raum ? 1 : 2, K.raum ? 1 : 2); g.globalAlpha = 1; } } else if (w.q < .55) { g.globalAlpha = .55; g.fillStyle = '#fffbe0'; g.fillRect(x, y, 1, 1); g.globalAlpha = 1; } }
  if (!sp.vig) { const c = sp.vig = document.createElement('canvas'); c.width = VW; c.height = VH; const h = c.getContext('2d'), a = h.createRadialGradient(VW / 2, VH / 2, 190, VW / 2, VH / 2, 400); a.addColorStop(0, 'rgba(20,10,50,0)'); a.addColorStop(1, 'rgba(20,10,50,.42)'); h.fillStyle = a; h.fillRect(0, 0, VW, VH); } g.drawImage(sp.vig, 0, 0);
}
function junaZeichnen() {
  const f = J.bew ? (J.geh | 0) % 4 : 0, x = J.x, y = J.y; if (J.st === 'fall') { const k = 1 - J.zt / .55, s = S.juna.down[0], w = s.width * k, h = s.height * k; g.drawImage(s, x - w / 2 - cx, y - 20 - h / 2 + J.zt * 26 - cy, w, h); return; }
  if (J.inv > 0 && !sp.sperre && (sp.t * 18 | 0) % 2) return;
  if (J.liegt) { const s = S.juna.pale || S.juna.down[0]; g.save(); g.translate(Math.round(x - cx), Math.round(y - 8 - cy)); g.rotate(Math.PI / 2); g.drawImage(s, -24, -30); g.restore(); return; }
  if (J.klein) { const s = S.tiny[J.dir][f]; schatten(s, x, y, 0); bild(s, x, y); const b = Math.sin(sp.t * 4) * 2; g.fillStyle = '#1a1430'; g.fillRect(x - cx - 4 | 0, y - cy - 30 + b | 0, 8, 5); g.fillStyle = '#f8c848'; g.fillRect(x - cx - 3 | 0, y - cy - 29 + b | 0, 6, 2); g.fillRect(x - cx - 1 | 0, y - cy - 27 + b | 0, 2, 2); return; }
  if (J.schrumpf) { J.schrumpf.t += 1 / 60; const k = lerp(1, .32, Math.min(1, J.schrumpf.t / .45)), s = S.juna.down[0]; g.drawImage(s, Math.round(x - 24 * k - cx), Math.round(y - 50 * k - cy), 48 * k, 56 * k); return; }
  if (J.haelt) { bild(S.juna.hold, x, y); bild(J.haelt, x, y - 48); return; }
  if (J.st === 'rolle') { const s = S.roll[(J.zt * 22 | 0) % 4]; schatten(S.roll[0], x, y, 1); bild(s, x, y); return; }
  const wi = J.st === 'schlag' || J.st === 'wirbel', s = wi ? S.juna.sw[J.dir] : S.juna[J.dir][f]; schatten(s, x, y, 2);
  const stab = () => { const a = J.wi, i = Math.round(a / (Math.PI / 16)) & 31; bild(S.stab[i], x + Math.cos(a) * 9, y - 15 + Math.sin(a) * 7); }, bogen = () => { const e = J.wi, n = 9, d = J.st === 'wirbel' ? 1 : J.combo ? 1 : -1; for (let i = 1; i < n; i++) { const a = e - d * i * .13; g.globalAlpha = (1 - i / n) * .5; g.fillStyle = i < 3 ? '#fffcc8' : '#ffd850'; for (let r = 30; r < 48; r += 3) g.fillRect(x + Math.cos(a) * r - cx | 0, y - 15 + Math.sin(a) * r * .9 - cy | 0, 4, 4); } g.globalAlpha = 1; };
  if (wi && J.dir === 'up') { bogen(); stab(); } if (sp.save.stab && !wi && J.dir !== 'up') bild(S.stab[J.dir === 'left' ? 21 : 27], x + (J.dir === 'left' ? 2 : -2), y - 26 + (f & 1)); bild(s, x, y); if (sp.save.stab && !wi && J.dir === 'up') bild(S.stab[27], x - 2, y - 26 + (f & 1)); if (wi && J.dir !== 'up') { bogen(); stab(); }
  if (J.lade > .3) { const a = sp.t * 9, q = J.lade >= .75; for (let i = 0; i < (q ? 6 : 3); i++) { g.fillStyle = q ? '#fffcc8' : '#fc9c2c'; g.fillRect(x + Math.cos(a + i * 1.05) * 20 - cx | 0, y - 18 + Math.sin(a + i * 1.05) * 13 - cy | 0, 3, 3); } }
}
/* Rahmen mit Steppnaht */
function kasten(x, y, w, h, o = {}) { g.fillStyle = '#140c28'; g.fillRect(x + 2, y, w - 4, h); g.fillRect(x, y + 2, w, h - 4); g.fillStyle = o.c || '#2a2048'; g.fillRect(x + 2, y + 2, w - 4, h - 4); g.fillStyle = '#40306a'; g.fillRect(x + 3, y + 2, w - 6, 1); g.fillStyle = '#e09c2c'; for (let i = 7; i < w - 9; i += 8) { g.fillRect(x + i, y + 5, 5, 1); g.fillRect(x + i, y + h - 6, 5, 1); } for (let i = 7; i < h - 9; i += 8) { g.fillRect(x + 5, y + i, 1, 5); g.fillRect(x + w - 6, y + i, 1, 5); } }
function anzeige() {
  const s = sp.save; for (let i = 0; i < s.max / 2; i++) { const v = s.hp - i * 2, q = v >= 2 ? S.leben[2] : v === 1 ? S.lebenHalb : S.leben[0]; g.drawImage(q, 10 + (i % 10) * 16, 8 + (i / 10 | 0) * 17 + (s.hp <= 2 && v > 0 ? Math.sin(sp.t * 10) * 1.4 : 0)); }
  g.drawImage(S.knopf[2], 10, 28); text(g, String(s.knopf), 27, 31, '#fff6dc', { o: '#1a1430' }); let y = 46;
  if (/^w\d/.test(sp.K.id)) { if (s.schl) { g.drawImage(S.schluessel, 9, y); text(g, '×' + s.schl, 27, y + 6, '#fff6dc', { o: '#1a1430' }); y += 22; } if (s.bossschl) g.drawImage(S.bossschl, 7, y); } else if (F('perlenSuche') && !F('tor')) for (let i = 0; i < 3; i++) { g.globalAlpha = i < s.perlen ? 1 : .28; g.drawImage(S.perle, 8 + i * 17, y); g.globalAlpha = 1; }
  let x = VW - 38; const slot = (im, k, n) => { kasten(x, 8, 30, 30); g.drawImage(im, x + 15 - im.width / 2 | 0, 23 - im.height / 2 | 0); text(g, k, x + 25, 31, '#f8c848', { c: 1, o: '#1a1430' }); if (n) text(g, String(n), x + 5, 9, '#fff6dc', { o: '#1a1430' }); x -= 34; }; if (s.schleuder) slot(S.schleuder, 'Q'); if (s.tee) slot(S.tee, 'T', s.tee); if (F('docht')) slot(S.docht[(sp.t * 6 | 0) % 3], 'R');
  if (sp.banner) { const b = sp.banner, a = Math.min(1, b.t, (3 - b.t) * 3); g.globalAlpha = clamp(a, 0, 1); const w = textW(b.s, 2); g.fillStyle = 'rgba(20,12,40,.6)'; g.fillRect(VW / 2 - w / 2 - 22, 58, w + 44, 28); g.fillStyle = '#e09c2c'; for (let i = 0; i < w + 40; i += 8) { g.fillRect(VW / 2 - w / 2 - 20 + i, 60, 5, 1); g.fillRect(VW / 2 - w / 2 - 20 + i, 83, 5, 1); } text(g, b.s, VW / 2, 65, '#fff092', { k: 2, c: 1 }); g.globalAlpha = 1; }
  if (sp.toast) { const w = textW(sp.toast.s) + 28; g.globalAlpha = Math.min(1, sp.toast.t * 3); const ty = sp.boss && sp.boss.wach ? VH - 68 : VH - 44; kasten(VW / 2 - w / 2 | 0, ty, w | 0, 26); text(g, sp.toast.s, VW / 2, ty + 9, '#fff6dc', { c: 1 }); g.globalAlpha = 1; }
  if (sp.boss && !sp.boss.tot && sp.boss.wach) { const w = 260, x0 = VW / 2 - w / 2; text(g, 'DAS KNÄUEL', VW / 2, VH - 32, '#f49c74', { c: 1, o: '#1a1430' }); g.fillStyle = '#140c28'; g.fillRect(x0 - 2, VH - 20, w + 4, 9); g.fillStyle = '#482858'; g.fillRect(x0, VH - 18, w, 5); g.fillStyle = '#dc6c54'; g.fillRect(x0, VH - 18, w * sp.boss.hp / sp.boss.hpM, 5); g.fillStyle = '#f49c74'; g.fillRect(x0, VH - 18, w * sp.boss.hp / sp.boss.hpM, 1); }
}
function dlgZeichnen() {
  const d = sp.dlg, x = 32, y = VH - 98, w = VW - 64, h = 84; kasten(x, y, w, h); let tx = x + 18; if (d.wer.f) { const f = d.wer.f(); g.fillStyle = '#140c28'; g.fillRect(x + 12, y + 10, 66, 64); g.fillStyle = d.wer.bg || '#5e4c84'; g.fillRect(x + 13, y + 11, 64, 62); g.save(); g.beginPath(); g.rect(x + 13, y + 11, 64, 62); g.clip(); g.drawImage(f, x + 13, y + 11); g.restore(); tx = x + 90; }
  if (d.wer.n) { const nw = textW(d.wer.n) + 16; g.fillStyle = '#140c28'; g.fillRect(tx - 6, y - 9, nw, 17); g.fillStyle = '#e09c2c'; g.fillRect(tx - 5, y - 8, nw - 2, 15); g.fillStyle = '#f8c848'; g.fillRect(tx - 5, y - 8, nw - 2, 2); text(g, d.wer.n, tx + 2, y - 5, '#2c1a22', { s: 0 }); }
  let n = Math.floor(d.n); d.z.slice(d.seite, d.seite + 3).forEach((z, i) => { text(g, z.slice(0, Math.max(0, n)), tx, y + 17 + i * 15, '#fff6dc'); n -= z.length; });
  const fertig = d.n >= d.z.slice(d.seite, d.seite + 3).join('').length; if (fertig && d.opt && d.seite + 3 >= d.z.length) { let X = tx; d.opt.forEach((o, i) => { if (i === d.wahl) { g.fillStyle = '#e09c2c'; g.fillRect(X - 5, y + 61, textW(o) + 10, 14); } text(g, o, X, y + 64, i === d.wahl ? '#2c1a22' : '#c4c8dc', { s: i === d.wahl ? 0 : undefined }); X += textW(o) + 24; }); } else if (fertig && (sp.t * 2.4 | 0) % 2) { g.drawImage(S.knopf[1], x + w - 26, y + h - 23); }
}
function zeichnen() {
  g.imageSmoothingEnabled = false; if (sp.dia) { diaZeichnen(); } else if (sp.szene === 'titel') titelZeichnen(); else { zeichneWelt(); if (!sp.ohneAnzeige) anzeige(); if (sp.dlg) dlgZeichnen(); if (sp.menue) menueZeichnen(); }
  if (sp.blende > 0) { g.globalAlpha = sp.blende; g.fillStyle = '#140c28'; g.fillRect(0, 0, VW, VH); g.globalAlpha = 1; }
}
