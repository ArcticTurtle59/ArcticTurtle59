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
  Object.assign(sp.save, { karte: id, x: tx, y: ty, klein: J.klein }); lichtNeu(); raumStart(); kamera(1); wetterStart(); sp.rauch = []; SCHAL.p = null; stimmungNeu(1); if (typeof tiereStart === 'function') tiereStart(K);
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
function wetterStart() { sp.wetter = []; const K = sp.K; if (K.art === 'haus') return; const n = K.raum ? 26 : 46; for (let i = 0; i < n; i++) sp.wetter.push({ x: Math.random() * VW, y: Math.random() * VH, p: Math.random() * 6.28, q: Math.random() }); }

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
  if (sp.dia) { sp.dia.t += dt; FEUER.update(dt); rauchUpdate(dt); for (const p of sp.teile) { p.t -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } sp.teile = sp.teile.filter(p => p.t > 0); return; }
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
  FEUER.update(dt); schalUpdate(dt); rauchUpdate(dt); stimmungNeu(); if (typeof tiereUpdate === 'function') tiereUpdate(dt);
  sp.wackel = Math.max(0, sp.wackel - dt * 16); for (const p of sp.teile) { p.t -= dt; p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt; } sp.teile = sp.teile.filter(p => p.t > 0);
  if (sp.banner && (sp.banner.t -= dt) <= 0) sp.banner = null; if (sp.toast && (sp.toast.t -= dt) <= 0) sp.toast = null;
  for (const w of sp.wetter || []) { w.p += dt; w.x += (sp.K.wald ? -14 : 8) * dt * (.5 + w.q) + Math.sin(w.p) * .25; w.y += (sp.K.wald ? 16 : sp.K.raum ? -6 : -4) * dt * (.5 + w.q); if (w.x < -10) w.x += VW + 20; if (w.x > VW + 10) w.x -= VW + 20; if (w.y > VH + 10) w.y = -10; if (w.y < -10) w.y = VH + 10; }
}
function kamera(k) { const K = sp.K, W = K.w * 32, H = K.h * 32, z = sp.kam || { x: J.x, y: J.y - 14 }; const tx = W <= VW ? (W - VW) / 2 : clamp(z.x - VW / 2, 0, W - VW), ty = H <= VH ? (H - VH) / 2 : clamp(z.y - VH / 2, 0, H - VH); sp.cam.x = lerp(sp.cam.x, tx, k); sp.cam.y = lerp(sp.cam.y, ty, k); if (k === 1) { sp.cam.x = tx; sp.cam.y = ty; } }

/* Rahmen mit Steppnaht */
function kasten(x, y, w, h, o = {}) { g.fillStyle = '#140c28'; g.fillRect(x + 2, y, w - 4, h); g.fillRect(x, y + 2, w, h - 4); g.fillStyle = o.c || '#2a2048'; g.fillRect(x + 2, y + 2, w - 4, h - 4); g.fillStyle = '#40306a'; g.fillRect(x + 3, y + 2, w - 6, 1); g.fillStyle = '#e09c2c'; for (let i = 7; i < w - 9; i += 8) { g.fillRect(x + i, y + 5, 5, 1); g.fillRect(x + i, y + h - 6, 5, 1); } for (let i = 7; i < h - 9; i += 8) { g.fillRect(x + 5, y + i, 1, 5); g.fillRect(x + w - 6, y + i, 1, 5); } }
function anzeige() {
  const s = sp.save; for (let i = 0; i < s.max / 2; i++) { const v = s.hp - i * 2, q = v >= 2 ? S.leben[2] : v === 1 ? S.lebenHalb : S.leben[0]; g.drawImage(q, 10 + (i % 10) * 16, 8 + (i / 10 | 0) * 17 + (s.hp <= 2 && v > 0 ? Math.sin(sp.t * 10) * 1.4 : 0)); }
  g.drawImage(S.knopf[2], 10, 28); text(g, String(s.knopf), 27, 31, '#fff6dc', { o: '#1a1430' }); let y = 46;
  if (/^w\d/.test(sp.K.id)) { if (s.schl) { g.drawImage(S.schluessel, 9, y); text(g, '×' + s.schl, 27, y + 6, '#fff6dc', { o: '#1a1430' }); y += 22; } if (s.bossschl) g.drawImage(S.bossschl, 7, y); } else if (F('perlenSuche') && !F('tor')) for (let i = 0; i < 3; i++) { g.globalAlpha = i < s.perlen ? 1 : .28; g.drawImage(S.perle, 8 + i * 17, y); g.globalAlpha = 1; }
  let x = VW - 38; const slot = (im, k, n) => { kasten(x, 8, 30, 30); g.drawImage(im, x + 15 - im.width / 2 | 0, 23 - im.height / 2 | 0); text(g, k, x + 25, 31, '#f8c848', { c: 1, o: '#1a1430' }); if (n) text(g, String(n), x + 5, 9, '#fff6dc', { o: '#1a1430' }); x -= 34; }; if (s.schleuder) slot(S.schleuder, 'Q'); if (s.tee) slot(S.tee, 'T', s.tee); if (F('docht')) slot(S.docht[(sp.t * 6 | 0) % 3], 'R');
  if (sp.banner) { const b = sp.banner, a = Math.min(1, b.t, (3 - b.t) * 3); g.globalAlpha = clamp(a, 0, 1); const w = textW(b.s, 2); g.fillStyle = 'rgba(20,12,40,.6)'; g.fillRect(VW / 2 - w / 2 - 22, 10, w + 44, 28); g.fillStyle = '#e09c2c'; for (let i = 0; i < w + 40; i += 8) { g.fillRect(VW / 2 - w / 2 - 20 + i, 12, 5, 1); g.fillRect(VW / 2 - w / 2 - 20 + i, 35, 5, 1); } text(g, b.s, VW / 2, 17, '#fff092', { k: 2, c: 1 }); g.globalAlpha = 1; }
  if (sp.toast) { const w = textW(sp.toast.s) + 28; g.globalAlpha = Math.min(1, sp.toast.t * 3); const ty = sp.boss && sp.boss.wach ? VH - 68 : VH - 44; kasten(VW / 2 - w / 2 | 0, ty, w | 0, 26); text(g, sp.toast.s, VW / 2, ty + 9, '#fff6dc', { c: 1 }); g.globalAlpha = 1; }
  if (sp.boss && !sp.boss.tot && sp.boss.wach) { const w = 260, x0 = VW / 2 - w / 2; text(g, 'DAS KNÄUEL', VW / 2, VH - 32, '#f49c74', { c: 1, o: '#1a1430' }); g.fillStyle = '#140c28'; g.fillRect(x0 - 2, VH - 20, w + 4, 9); g.fillStyle = '#482858'; g.fillRect(x0, VH - 18, w, 5); g.fillStyle = '#dc6c54'; g.fillRect(x0, VH - 18, w * sp.boss.hp / sp.boss.hpM, 5); g.fillStyle = '#f49c74'; g.fillRect(x0, VH - 18, w * sp.boss.hp / sp.boss.hpM, 1); }
}
function dlgZeichnen() {
  const d = sp.dlg, x = 32, y = VH - 98, w = VW - 64, h = 84; kasten(x, y, w, h); let tx = x + 18; if (d.wer.f) { const f = d.wer.f(); g.fillStyle = '#140c28'; g.fillRect(x + 12, y + 10, 66, 64); g.fillStyle = d.wer.bg || '#5e4c84'; g.fillRect(x + 13, y + 11, 64, 62); g.save(); g.beginPath(); g.rect(x + 13, y + 11, 64, 62); g.clip(); g.drawImage(f, x + 13, y + 11); g.restore(); tx = x + 90; }
  if (d.wer.n) { const nw = textW(d.wer.n) + 16; g.fillStyle = '#140c28'; g.fillRect(tx - 6, y - 9, nw, 17); g.fillStyle = '#e09c2c'; g.fillRect(tx - 5, y - 8, nw - 2, 15); g.fillStyle = '#f8c848'; g.fillRect(tx - 5, y - 8, nw - 2, 2); text(g, d.wer.n, tx + 2, y - 5, '#2c1a22', { s: 0 }); }
  let n = Math.floor(d.n); d.z.slice(d.seite, d.seite + 3).forEach((z, i) => { text(g, z.slice(0, Math.max(0, n)), tx, y + 17 + i * 15, '#fff6dc'); n -= z.length; });
  const fertig = d.n >= d.z.slice(d.seite, d.seite + 3).join('').length; if (fertig && d.opt && d.seite + 3 >= d.z.length) { let X = tx; d.opt.forEach((o, i) => { if (i === d.wahl) { g.fillStyle = '#e09c2c'; g.fillRect(X - 5, y + 61, textW(o) + 10, 14); } text(g, o, X, y + 64, i === d.wahl ? '#2c1a22' : '#c4c8dc', { s: i === d.wahl ? 0 : undefined }); X += textW(o) + 24; }); } else if (fertig && (sp.t * 2.4 | 0) % 2) { g.drawImage(S.knopf[1], x + w - 26, y + h - 23); }
}
