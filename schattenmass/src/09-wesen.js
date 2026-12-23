'use strict';
/* Alles, was sich bewegt oder benutzt werden kann */
const RAUMTRUHE = { w2: 'docht', w3: 'schl', w5: 'schleuder', w7: 'bossschl', dielen: 'perle', ruine: 'perle' };
const GABEN = {
  knopf30: { s: () => S.knopf[2], n: '30 Knöpfe', t: 'In Kesselgrund zahlt man damit. Und näht sich ordentlich zu.', f: () => { sp.save.knopf += 30; } },
  docht: { s: () => S.dochtstueck, n: 'ein Dochtstück', f: () => { if (++sp.save.docht >= 3) { sp.save.docht = 0; sp.save.max += 2; sp.save.hp = sp.save.max; } }, t: () => sp.save.docht ? `Noch ${3 - sp.save.docht}, dann brennst du eine Flamme länger.` : 'Drei Stücke, eine neue Flamme! Deine Lebenskraft wächst.' },
  schl: { s: () => S.schluessel, n: 'einen Messingschlüssel', t: 'Er passt zu einem Tor im Wurzeluhrwerk.', f: () => { sp.save.schl++; } },
  bossschl: { s: () => S.bossschl, n: 'den Knopfschlüssel', t: 'Am Bart klebt schwarzes Garn. Er öffnet das Herz der Uhr.', f: () => { sp.save.bossschl = 1; } },
  tee: { s: () => S.tee, n: 'Hagebuttentee', t: 'Mit T trinken. Er hilft auch, wenn du umfällst.', f: () => { sp.save.tee = Math.min(3, sp.save.tee + 1); } },
  perle: { s: () => S.perle, n: 'eine Tauperle', t: () => ['', 'Noch zwei, dann öffnet sich die Uhreneiche.', 'Noch eine!', 'Alle drei! Die Wurzeltür der Uhreneiche wartet.'][sp.save.perlen] || '', f: () => { sp.save.perlen++; } },
  schleuder: { s: () => S.schleuder, n: 'die Funkenschleuder', t: 'Mit Q schleuderst du einen Funken. Er schaltet ferne Lampen AN und wieder AUS, verbrennt Garn und lässt Zahnwanzen erstarren.', f: () => { sp.save.schleuder = 1; } },
};
async function finde(was) { const G = GABEN[was]; J.haelt = G.s(); J.dir = 'down'; Ton.fx('fund'); G.f(); await sag('', `Du hast ${G.n} gefunden!\n${typeof G.t === 'function' ? G.t() : G.t}`); J.haelt = null; sichern(); }

const TYP = {
  npc(e) {
    const s = S[e.wer]; Object.assign(e, { w: 9, h: 9, fest: 1, massiv: 1, hoehe: 58, blick: 'down' });
    e.blass = () => F('docht') && (!F('ende') || e.wer === 'ottilie') && !!s.pale;
    e.nutzen = () => { if (Math.abs(J.x - e.x) > Math.abs(J.y - e.y)) e.blick = J.x > e.x ? 'right' : 'left'; else e.blick = J.y > e.y ? 'down' : 'up'; szene(() => reden(e.wer, e)).then(() => { e.blick = 'down'; }); };
    e.zeichne = () => { const p = e.blass(); let im = p ? s.pale : s[e.blick][e.weg ? (e.geh | 0) % 4 : e.blick === 'down' && s.blink && (sp.t + e.x) % 3.4 < .12 ? 0 : 0]; if (!p && e.blick === 'down' && s.blink && (sp.t + e.x) % 3.4 < .12) im = s.blink; if (!p) schatten(im, e.x, e.y, 2); bild(im, e.x, e.y + (p ? Math.sin(sp.t * 1.4 + e.x) * .8 : 0)); if (p && (sp.t + e.x) % 3 < 1.6) text(g, 'z', e.x - cx + 14, e.y - cy - 48 - ((sp.t + e.x) % 3) * 6, '#c4c8dc'); };
  },
  ottDraussen(e) { if (!F('stab') || F('docht') && !F('ottHeim')) { if (!F('docht')) return null; } if (F('docht')) return null; e.wer = 'ottilie'; TYP.npc(e); },
  schild(e) { Object.assign(e, { w: 14, h: 8, fest: 1, massiv: 1, hoehe: 50 }); e.nutzen = () => szene(() => sag('', e.text)); e.zeichne = () => { schatten(S.schild, e.x, e.y); bild(S.schild, e.x, e.y); }; },
  lampe(e) {
    Object.assign(e, { w: 6, h: 6, fest: 1, massiv: 1, my: 26, r: 12, lh: 60 }); e.fid = 'lampe' + Math.round(e.x); e.an = F(e.fid);
    e.treffer = () => { if (e.an) { Ton.fx('klirr'); return; } e.an = 1; setF(e.fid); Ton.fx('lampe'); sprueh(e.x, e.y - 58, 16, ['#ffd850', '#fffcc8', '#fc9c2c'], 70); sp.save.lampen = (sp.save.lampen || 0) + 1; if (sp.save.lampen < 4) toast(`${sp.save.lampen} von 4 Lampen brennen.`); else szene(ueberfall); };
    e.licht = () => e.an ? 104 : 0; e.zeichne = () => { schatten(S.lampe[0], e.x, e.y); bild(S.lampe[e.an ? 1 : 0], e.x, e.y); };
  },
  mittag(e) {
    Object.assign(e, { w: 15, h: 12, fest: 1, massiv: 1, hoehe: 88, reich: 48, lh: 52, lc: '255,220,120' }); const an = () => F('perlenSuche') || F('mittag'); e.licht = () => an() ? 78 : 0;
    e.nutzen = () => { if (F('mittag')) return groesse(e); if (e.erst && F('docht')) return szene(mittagSzene); szene(() => sag('', 'Ein alter Stein mit einer Sonne darauf. Dein Schatten zuckt kurz, als du ihn berührst.')); };
    e.zeichne = () => { schatten(S.mittag[0], e.x, e.y, 3); bild(S.mittag[an() ? 1 : 0], e.x, e.y); if (an() && Math.random() < .08) teil({ x: e.x - 14 + Math.random() * 28, y: e.y - 10, vy: -26, t: .9, c: '#ffd850' }); };
  },
  gras(e) {
    Object.assign(e, { w: 11, h: 9, my: 10, r: 9 });
    e.treffer = () => { if (e.ab) return; e.ab = 1; e.flach = 1; Ton.fx('schwung'); sprueh(e.x, e.y - 10, 7, ['#98c858', '#448c40', '#c8e078'], 80, { hoch: 40 }); if (Math.random() < .3) beute(e.x, e.y); };
    e.zeichne = () => { if (e.ab) bild(S.grasCut, e.x, e.y); else { const nah = Math.abs(J.x - e.x) < 16 && Math.abs(J.y - e.y) < 14; bild(S.gras[nah && J.bew ? (sp.t * 9 & 1) : (sp.t * 1.2 + e.x * .01) % 2 > 1 ? 1 : 0], e.x, e.y); } };
  },
  topf(e) { Object.assign(e, { w: 10, h: 12, fest: 1, massiv: 1, r: 11 }); e.treffer = () => { e.tot = 1; Ton.fx('klirr'); Ton.fx('treffer'); sprueh(e.x, e.y - 12, 12, ['#cc603c', '#6c2834', '#e89050', '#f4e4c0'], 110, { hoch: 40 }); beute(e.x, e.y); }; e.zeichne = () => { schatten(S.topf, e.x, e.y, 1); bild(S.topf, e.x, e.y); }; },
  truhe(e) {
    Object.assign(e, { w: 17, h: 18, fest: 1, massiv: 1, hoehe: 54, reich: 42 }); e.id = e.id || sp.K.id; e.inh = e.inh || RAUMTRUHE[sp.K.id]; e.auf = F('t_' + e.id); e.still = e.auf; if (sp.K.id === 'w5' && !e.auf && !F('wacheTot')) { e.versteckt = 1; e.fest = 0; e.still = 1; }
    e.nutzen = () => szene(async () => { e.auf = 1; e.still = 1; setF('t_' + e.id); Ton.fx('tuer'); sprueh(e.x, e.y - 24, 14, ['#ffd850', '#fffcc8'], 60, { hoch: 40 }); await warte(.35); await finde(e.inh); if (e.inh === 'schleuder') await schleuderSzene(); });
    e.zeichne = () => { if (e.versteckt) return; const s = (e.gross ? S.truheG : S.truhe)[e.auf ? 1 : 0]; schatten(s, e.x, e.y, 3); bild(s, e.x, e.y); };
  },
  fund(e) { if (F('t_' + e.id)) return null; Object.assign(e, { w: 6, h: 6, lh: 14, lc: '160,220,255' }); e.licht = () => 60; e.update = () => { if (dist(J.x, J.y, e.x, e.y) < 18 && !sp.sperre) { e.tot = 1; setF('t_' + e.id); szene(() => finde(e.was)); } }; e.zeichne = () => { const s = GABEN[e.was].s(); schatten(S.knopf[0], e.x, e.y, 0); bild(s, e.x, e.y - 5 + Math.sin(sp.t * 3) * 3); }; },
  beute(e) {
    Object.assign(e, { t0: 0, z: 6, vz: 90, w: 4, h: 4 }); e.update = dt => { e.t0 += dt; e.z += e.vz * dt; e.vz -= 420 * dt; if (e.z < 0) { e.z = 0; e.vz = Math.abs(e.vz) > 40 ? -e.vz * .4 : 0; } if (e.t0 > 9) e.tot = 1; const d = dist(J.x, J.y - 6, e.x, e.y); if (e.t0 > .25 && d < 46 && !J.klein) { e.x += (J.x - e.x) * dt * 7; e.y += (J.y - e.y) * dt * 7; } if (e.t0 > .25 && d < 15) { e.tot = 1; if (e.was === 'flamme') { sp.save.hp = Math.min(sp.save.max, sp.save.hp + 2); Ton.fx('flamme'); } else { sp.save.knopf += [1, 5, 10][e.n]; Ton.fx('knopf'); } } };
    e.zeichne = () => { if (e.t0 > 7 && (sp.t * 10 & 1)) return; const s = e.was === 'flamme' ? S.leben[2] : S.knopf[e.n]; schatten(s, e.x, e.y, 0); bild(s, e.x, e.y - e.z); };
  },
  funke(e) {
    Object.assign(e, { w: 4, h: 4, t0: 0, fliegt: 1, lh: 0 }); e.licht = () => 44; e.update = dt => {
      e.t0 += dt; const n = 3; for (let i = 0; i < n; i++) { e.x += e.vx * 330 * dt / n; e.y += e.vy * 330 * dt / n; for (const o of sp.ents) { if (o.tot || !o.treffer || o === e || o.t === 'gras') continue; if (Math.abs(o.x - e.x) < (o.r || 10) + 4 && Math.abs(o.y - (o.my || 10) - e.y) < (o.r || 10) + 7) { o.treffer(1, e.x - e.vx * 20, e.y - e.vy * 20, 'funke'); return aus(); } } if (sp.K.at(e.x, e.y) === FEST || sp.ents.some(o => o.fest && !o.treffer && !o.tot && Math.abs(o.x - e.x) < o.w && e.y > o.y - o.h - 8 && e.y < o.y)) return aus(); }
      if (Math.random() < .8) teil({ x: e.x, y: e.y, t: .25, c: Math.random() < .5 ? '#fc9c2c' : '#ffd850' }); if (e.t0 > .66) aus();
    }; const aus = () => { e.tot = 1; sprueh(e.x, e.y, 8, ['#ffd850', '#fc9c2c', '#fffcc8'], 80); }; e.zeichne = () => bild(S.funke[sp.t * 20 & 1], e.x, e.y);
  },
  /* --- Rätselteile --- */
  schale(e) {
    Object.assign(e, { w: 11, h: 14, fest: 1, massiv: 1, r: 11, my: 12, lh: 22, insel: sp.K.g[e.ty][e.tx] === 'o' }); if (e.ewig) e.lc = '150,210,255'; e.licht = () => e.an ? 96 : 0;
    e.treffer = () => { if (e.ewig) { Ton.fx('klirr'); toast('Eine ewige Lampe. Sie lässt sich nicht löschen.', 1.8); return; } e.schalte(); };
    e.schalte = () => { e.an = !e.an; if (e.an) { Ton.fx('lampe'); sprueh(e.x, e.y - 24, 12, ['#ffd850', '#fffcc8'], 60, { hoch: 30 }); } else { Ton.fx('brand'); for (let i = 0; i < 8; i++) teil({ x: e.x - 5 + Math.random() * 10, y: e.y - 22, vy: -24 - Math.random() * 20, t: .8, c: '#8a8aa8', s: 3 }); } lichtNeu(); if (typeof lampeGeschaltet === 'function') lampeGeschaltet(e); };
    e.zeichne = () => { if (e.insel) { g.fillStyle = '#50566a'; g.fillRect(e.x - 14 - cx, e.y - 16 - cy, 28, 15); g.fillStyle = '#747c8c'; g.fillRect(e.x - 14 - cx, e.y - 18 - cy, 28, 9); g.fillStyle = '#34384c'; g.fillRect(e.x - 12 - cx, e.y - 1 - cy, 24, 12); } else schatten(S.schale[0], e.x, e.y, 1); bild(S.schale[e.an ? 1 : 0], e.x, e.y); if (e.an) { const f = S.flamme[(sp.t * 9 + e.x | 0) % 4]; if (e.ewig) { if (!S.flammeB) S.flammeB = S.flamme.map(q => { const c = q.buf.tint('#58a8ff', .62).canvas(); c.ax = q.ax; c.ay = q.ay; return c; }); bild(S.flammeB[(sp.t * 9 + e.x | 0) % 4], e.x, e.y - 15); } else bild(f, e.x, e.y - 15); } };
  },
  saeule(e) { Object.assign(e, { w: 15, h: 26, fest: 1, massiv: 1 }); e.zeichne = () => { if (e.bruch) { g.fillStyle = '#a06c30'; g.fillRect(e.x - 14 - cx, e.y - 14 - cy, 28, 12); g.fillStyle = '#d0a044'; g.fillRect(e.x - 12 - cx, e.y - 16 - cy, 9, 6); g.fillRect(e.x + 3 - cx, e.y - 15 - cy, 7, 4); return; } schatten(S.saeule, e.x, e.y, 3); bild(S.saeule, e.x, e.y); }; },
  block(e) {
    Object.assign(e, { w: 16, h: 28, fest: 1, massiv: 1, ox: 0, oy: 0 }); e.setzen = (x, y) => { e.tx = x; e.ty = y; e.x = x * 32 + 16; e.y = y * 32 + 30; }; e.setzen(e.tx, e.ty);
    e.schieb = (dx, dy) => { const x = e.tx + dx, y = e.ty + dy; if (e.ox || e.oy || x < 1 || x > 18 || y < 2 || y > 10 || sp.K.g[y][x] !== '.' || sp.K.at(x * 32 + 16, y * 32 + 16) || sp.ents.some(o => !o.tot && o !== e && o.tx === x && o.ty === y && (o.fest || o.t === 'gitter') && !o.gegner)) return; e.setzen(x, y); e.ox = -dx * 32; e.oy = -dy * 32; Ton.fx('stein'); lichtNeu(); };
    e.update = dt => { const q = 130 * dt; e.ox -= Math.sign(e.ox) * Math.min(q, Math.abs(e.ox)); e.oy -= Math.sign(e.oy) * Math.min(q, Math.abs(e.oy)); }; e.zeichne = () => bild(S.block, e.x + e.ox, e.y + e.oy);
  },
  platte(e) { e.flach = 1; e.zeichne = () => { const d = sp.ents.some(b => b.t === 'block' && b.tx === e.tx && b.ty === e.ty && !b.ox && !b.oy); if (d && !e.d) Ton.fx('klirr'); e.d = d; bild(S.platte[d ? 1 : 0], e.x, e.y); }; },
  auge(e) { e.flach = 1; e.zeichne = () => { const w = traegt(e.tx, e.ty); if (w !== e.o) { if (e.o !== undefined) Ton.fx(w ? 'geloest' : 'nein'); e.o = w; } const x = e.x - cx, y = e.y - 13 - cy; g.fillStyle = '#1a1430'; g.beginPath(); g.ellipse(x, y, 14, 10, 0, 0, 7); g.fill(); g.fillStyle = w ? '#bc80b4' : '#5a5e78'; g.beginPath(); g.ellipse(x, y, 12, 8, 0, 0, 7); g.fill(); if (w) { g.fillStyle = '#fff092'; g.beginPath(); g.ellipse(x, y, 6, 6, 0, 0, 7); g.fill(); g.fillStyle = '#1a1430'; g.fillRect(x - 1, y - 5, 3, 10); } else { g.fillStyle = '#1a1430'; g.fillRect(x - 10, y, 20, 2); for (let i = -8; i < 10; i += 5) g.fillRect(x + i, y + 2, 1, 3); } }; },
  hebel(e) { Object.assign(e, { w: 9, h: 10, fest: 1, massiv: 1, reich: 30, hoehe: 34 }); e.nutzen = () => { e.u = !e.u; Ton.fx('tuer'); const l = sp.ents.filter(o => o.t === 'schale').pop(); l.schalte(); sp.kam = null; }; e.zeichne = () => { const x = e.x - cx, y = e.y - cy; g.fillStyle = '#2e3e68'; g.fillRect(x - 9, y - 9, 18, 9); g.fillStyle = '#5e7cb0'; g.fillRect(x - 9, y - 9, 18, 2); const s = e.u ? 7 : -7; g.fillStyle = '#d0a044'; for (let i = 0; i < 14; i++) g.fillRect(x + s * i / 14 - 1 | 0, y - 9 - i, 3, 2); g.fillStyle = '#dc6c54'; g.fillRect(x + s - 3, y - 27, 7, 6); g.fillStyle = '#f49c74'; g.fillRect(x + s - 3, y - 27, 4, 2); }; },
  spalt(e) { e.zeichne = () => { const x = e.tx * 32 - cx, y = e.ty * 32 - cy; g.fillStyle = '#302234'; g.fillRect(x, y, 32, 14); g.fillStyle = '#86664a'; g.fillRect(x, y + 13, 32, 2); g.fillStyle = '#44302f'; g.fillRect(x, y + 15, 7, 17); g.fillRect(x + 25, y + 15, 7, 17); g.fillStyle = '#0c0a1c'; g.globalAlpha = .75; g.fillRect(x + 7, y + 15, 18, 17); g.globalAlpha = 1; g.fillStyle = '#d0a044'; g.fillRect(x + 6, y + 14, 20, 1); }; },
  faden(e) { Object.assign(e, { w: 16, h: 30, fest: 1, massiv: 1, r: 17, my: 16 }); e.treffer = (d, x, y, a) => { if (a !== 'funke') { Ton.fx('nein'); toast('Zähes Garn. Nur Feuer kommt dagegen an.', 1.8); return; } for (const o of sp.ents) if (o.t === 'faden' && dist(o.x, o.y, e.x, e.y) < 40) { o.tot = 1; sprueh(o.x, o.y - 18, 22, ['#fc9c2c', '#ffd850', '#40306a', '#6c3c78'], 90, { hoch: 50 }); } Ton.fx('brand'); }; e.zeichne = () => { if (e.tx % 2) bild(S.faden, e.x + 16, e.y + 3); }; },
  tor(e) {
    if (F('tor_' + e.id)) return null; Object.assign(e, { w: 32, h: 40, fest: 1, massiv: 1, reich: 60, hoehe: 74 });
    e.nutzen = () => { const s = sp.save, ok = e.k === 'key' ? s.schl > 0 : s.bossschl; if (!ok) { Ton.fx('nein'); return szene(() => sag('', e.k === 'key' ? 'Das Tor ist verschlossen. Irgendwo hier liegt ein Messingschlüssel.' : 'Ein Schloss, groß wie ein Mantelknopf. Dahinter tickt etwas. Falsch herum.')); } if (e.k === 'key') s.schl--; else s.bossschl = 0; setF('tor_' + e.id); e.tot = 1; Ton.fx('tuer'); Ton.fx('geloest'); sprueh(e.x, e.y - 24, 20, ['#d0a044', '#f4d470', '#86664a'], 100); };
    e.zeichne = () => bild(S.tor[e.k], e.x, e.y);
  },
  gitterV(e) { if (F('r_' + sp.K.id)) return null; Object.assign(e, { w: 14, h: 64, fest: !e.zuerst, massiv: 1 }); e.auf = !!e.zuerst; e.zeichne = () => { if (!e.auf) bild(S.gitterV, e.x, e.y); }; e.oeffne = () => { e.tot = 1; sprueh(e.x, e.y - 30, 14, ['#d0a044', '#88a8d0'], 80); Ton.fx('tuer'); }; e.zu = () => { e.auf = false; e.fest = 1; Ton.fx('tuer'); }; },
  gitter(e) { if (F('r_' + sp.K.id)) return null; Object.assign(e, { w: 16, h: 30, fest: 1, massiv: 1 }); e.zeichne = () => { if (e.tx % 2) bild(S.gitterH, e.x + 16, e.y + 2); }; },
  rad(e) { Object.assign(e, { w: 13, h: 20, fliegt: 0, geist: 1 }); let [a, b] = e.v; e.update = dt => { if (sp.sperre) return; const h = bewege(e, a * 105 * dt, b * 105 * dt); if (h) { a = -a; b = -b; } if (dist(J.x, J.y - 8, e.x, e.y - 12) < (J.klein ? 20 : 25)) schaden(1, e.x, e.y, 230); }; e.zeichne = () => { schatten(S.zahnrad[0], e.x, e.y + 4, 3); bild(S.zahnrad[(sp.t * 14 | 0) % 4], e.x, e.y - 14); }; },
  wurzeltor(e) { Object.assign(e, { w: 4, h: 4, reich: 44, hoehe: 52 }); e.still = F('tor'); e.nutzen = () => szene(() => wurzeltorSzene(e)); e.zeichne = () => bild(S.wurzeltor[F('tor') ? 1 : 0], e.x, e.y); },
  ruinentor(e) { e.zeichne = () => { const x = e.x - cx, y = e.y - cy; if (!S.ruine) S.ruine = mk(88, 84, 44, 78, b => { const r = mulberry(4); steine(b, 6, 14, 76, 64, R.stone, 13, 8, r); b.ell(44, 48, 21, 20, [R.shadow[0]]); b.rect(23, 48, 42, 30, R.shadow[0]); for (let i = 0; i < 4; i++) b.rect(27 + i * 2, 74 - i * 6, 34 - i * 4, 4, R.stone[Math.max(0, 2 - i)]); for (let i = 0; i <= 10; i++) { const a = Math.PI * i / 10; b.ell(44 - Math.cos(a) * 24, 49 - Math.sin(a) * 23, 5, 5, R.stone, { b: .08 }); } b.ell(44, 21, 7, 7, R.brass); b.line(44, 21, 44, 16, INK); b.line(44, 21, 48, 23, INK); for (let i = 0; i < 60; i++) blatt(b, 6 + r() * 76, 12 + r() * r() * 26, RL.farn, 2 + (r() * 4 | 0), r); }); bild(S.ruine, e.x, e.y); }; },
  zweig(e) { e.flach = 1; e.zeichne = () => { const x = e.x - cx, y0 = 26.6 * 32 - cy, y1 = 31.2 * 32 - cy; for (let y = y0; y < y1; y++) { const o = Math.sin(y * .05 + cy * .05) * 2; g.fillStyle = '#44302f'; g.fillRect(x - 4 + o | 0, y | 0, 8, 1); g.fillStyle = '#86664a'; g.fillRect(x - 3 + o | 0, y | 0, 4, 1); } }; },
  /* --- Gegner --- */
  faedling(e) {
    gegner(e, 2, { r: 11, my: 11 }); e.p = Math.random(); e.update = dt => { stoss(e, dt); e.p -= dt; if (e.huepf > 0) { e.huepf -= dt; bewege(e, e.vx * dt, e.vy * dt); e.z = Math.sin(clamp(e.huepf / .4, 0, 1) * Math.PI) * 13; } else { e.z = 0; if (e.p <= 0) { const s = sieht(e, 210), a = s ? Math.atan2(J.y - e.y, J.x - e.x) : Math.random() * 6.28, v = s ? 118 : 60; e.vx = Math.cos(a) * v; e.vy = Math.sin(a) * v; e.huepf = .4; e.p = .75 + Math.random() * .5; } } beruehr(e, 1); };
    e.zeichne = () => { schatten(S.faedling[0], e.x, e.y, 1); bild(S.faedling[e.huepf > 0 ? 2 : e.p < .16 ? 1 : 0], e.x, e.y - (e.z || 0), { blitz: e.blitz > 0 }); };
  },
  wespe(e) {
    gegner(e, 2, { r: 11, my: 24, fliegt: 1 }); e.p = 1 + Math.random() * 1.4; e.a = Math.random() * 6.28; e.update = dt => { stoss(e, dt); const s = sieht(e, 240); e.p -= dt; if (e.st > 0) { e.st -= dt; bewege(e, e.vx * dt, e.vy * dt); if (e.st <= 0) e.p = 1.3 + Math.random(); } else if (e.droh > 0) { e.droh -= dt; if (e.droh <= 0) { const a = Math.atan2(J.y - e.y, J.x - e.x); e.vx = Math.cos(a) * 300; e.vy = Math.sin(a) * 300; e.st = .5; Ton.fx('schwung'); } } else if (s) { e.a += dt * 1.3; bewege(e, clamp(J.x + Math.cos(e.a) * 95 - e.x, -70, 70) * dt * 1.4, clamp(J.y + Math.sin(e.a) * 70 - e.y, -70, 70) * dt * 1.4); if (e.p <= 0) e.droh = .42; } else { e.a += dt; bewege(e, Math.cos(e.a) * 24 * dt, Math.sin(e.a) * 24 * dt); } beruehr(e, 1); };
    e.zeichne = () => { schatten(S.wespe[0], e.x, e.y, 0); const S0 = J.x > e.x === !(e.st > 0 && e.vx < 0) || e.st > 0 && e.vx > 0 ? S.wespe : S.wespeL; bild((e.st > 0 ? (e.vx > 0 ? S.wespe : S.wespeL) : J.x > e.x ? S.wespe : S.wespeL)[sp.t * 26 & 1], e.x + (e.droh > 0 ? Math.sin(sp.t * 60) * 2 : 0), e.y - 14 + Math.sin(sp.t * 5 + e.a) * 3, { blitz: e.blitz > 0 }); if (e.droh > 0) text(g, '!', e.x - cx, e.y - cy - 56, '#f49c74', { k: 2, c: 1, o: '#1a1430' }); };
  },
  klette(e) {
    gegner(e, 3, { r: 13, my: 13 }); e.p = 0; e.update = dt => { stoss(e, dt); if (e.roll) { const h = bewege(e, e.vx * dt, e.vy * dt); e.fr = (e.fr || 0) + dt * 18; if (h) { e.roll = 0; e.benommen = 1.5; sp.wackel = 4; Ton.fx('wumm'); sprueh(e.x, e.y - 10, 8, ['#f4b844', '#dc8830']); } } else if (e.benommen > 0) e.benommen -= dt; else if (e.droh > 0) { e.droh -= dt; if (e.droh <= 0) { e.roll = 1; Ton.fx('rolle'); } } else if (sieht(e, 260)) { const dx = J.x - e.x, dy = J.y - e.y; if (Math.abs(dx) < 17 || Math.abs(dy) < 15) { const h = Math.abs(dx) > Math.abs(dy); e.vx = h ? Math.sign(dx) * 250 : 0; e.vy = h ? 0 : Math.sign(dy) * 250; e.droh = .4; } } beruehr(e, e.benommen > 0 ? 0 : 1); };
    e.abwehr = () => !(e.benommen > 0); e.zeichne = () => { schatten(S.klette[0], e.x, e.y, 2); bild(S.klette[(e.fr | 0) % 4], e.x + (e.droh > 0 ? Math.sin(sp.t * 60) * 2 : 0), e.y, { blitz: e.blitz > 0 }); if (e.benommen > 0) sterne(e.x, e.y - 34); };
  },
  wanze(e) {
    gegner(e, 4, { r: 14, my: 14 }); e.dir = 'down'; e.p = 0; e.starr = 0; e.update = dt => { stoss(e, dt); if (e.starr > 0) { e.starr -= dt; return; } e.p -= dt; if (sieht(e, 260)) { const dx = J.x - e.x, dy = J.y - e.y; if (e.p <= 0) { e.dir = Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? 'right' : 'left') : dy > 0 ? 'down' : 'up'; e.p = .85; } const [a, b] = RI[e.dir], v = dist(J.x, J.y, e.x, e.y) < 90 ? 88 : 50; bewege(e, a * v * dt, b * v * dt); e.geh = (e.geh || 0) + dt * 8; } beruehr(e, 1); };
    e.abwehr = (x, y, art) => { if (e.starr > 0) return false; if (art === 'funke') { e.starr = 2.6; Ton.fx('klirr'); sprueh(e.x, e.y - 14, 10, ['#88a8d0', '#ffd850']); return true; } const [a, b] = RI[e.dir], dx = x - e.x, dy = y - e.y; return dx * a + dy * b > -2; };
    e.zeichne = () => { schatten(S.wanze.down[0], e.x, e.y, 2); bild(S.wanze[e.dir][(e.geh | 0) & 1], e.x + (e.starr > 0 ? Math.sin(sp.t * 50) : 0), e.y, { blitz: e.blitz > 0 }); if (e.starr > 0) sterne(e.x, e.y - 38); };
  },
  nadel(e) { Object.assign(e, { w: 6, h: 6, t0: 0 }); e.update = dt => { e.t0 += dt; e.x += e.vx * dt; e.y += e.vy * dt; if (sp.K.at(e.x, e.y) === FEST || e.t0 > 3) { e.tot = 1; sprueh(e.x, e.y, 4, ['#e6e8f2']); } if (dist(J.x, J.y - 12, e.x, e.y) < 13) { if (schaden(1, e.x, e.y)) e.tot = 1; } }; e.treffer = () => { e.tot = 1; Ton.fx('klirr'); sprueh(e.x, e.y, 5, ['#ffffff']); }; e.my = 0; e.zeichne = () => bild(S.nadelwurf[Math.round(Math.atan2(e.vy, e.vx) / (Math.PI / 8)) & 15], e.x, e.y); },
  knaeuel(e) { // Boss: erst Säulen, dann Licht nutzen
    gegner(e, 24, { r: 36, my: 42 }); e.w = 26; e.h = 34; e.hpM = 24; e.st = 'schlaf'; e.p = 0; e.fr = 0; e.phase = 1; e.zahl = 0; sp.boss = e; e.keineBeute = 1;
    const lampen = () => sp.ents.filter(o => o.t === 'schale'); e.betaeubt = s => { e.st = 'benommen'; e.p = s; e.vx = e.vy = 0; sp.wackel = 9; Ton.fx('wumm'); e.zahl = 0; };
    e.update = dt => {
      if (!e.wach) return; e.p -= dt; const v = e.phase === 1 ? 265 : 315;
      if (e.st === 'warte') { if (e.p <= 0) { e.st = 'droh'; e.p = e.phase === 1 ? .75 : .55; e.a = Math.atan2(J.y - e.y, J.x - e.x); Ton.fx('brumm'); } }
      else if (e.st === 'droh') { e.a = Math.atan2(J.y - e.y, J.x - e.x); if (e.p <= 0) { e.vx = Math.cos(e.a) * v; e.vy = Math.sin(e.a) * v; e.st = 'roll'; e.stoesse = 0; } }
      else if (e.st === 'roll') {
        e.fr += dt * 16; const n = 4; let hit = null; for (let i = 0; i < n && !hit; i++) { const x = e.x + e.vx * dt / n, y = e.y + e.vy * dt / n; const s = sp.ents.find(o => o.t === 'saeule' && !o.bruch && Math.abs(o.x - x) < 38 && y > o.y - 26 && y - 30 < o.y); if (s && e.phase === 1) { hit = s; break; } if (x < 58 || x > 582) { e.vx *= -1; hit = 'w'; } else e.x = x; if (y < 130 || y > 346) { e.vy *= -1; hit = 'w'; } else e.y = y; }
        if (hit && hit !== 'w') { hit.bruch = 1; hit.fest = 0; sprueh(hit.x, hit.y - 30, 30, ['#d0a044', '#a06c30', '#f4d470'], 160, { hoch: 60 }); e.betaeubt(4.2); if (!sp.ents.some(o => o.t === 'saeule' && !o.bruch)) e.saeulenNeu = 1; }
        else if (hit === 'w') { sp.wackel = 6; Ton.fx('wumm'); e.stoesse++; if (e.stoesse > (e.phase === 1 ? 1 : 2)) { e.st = 'warte'; e.p = e.phase === 1 ? 1.1 : .8; e.zahl++; if (e.phase === 2 || e.zahl > 2) nadeln(); if (e.zahl === 4) { e.zahl = 0; if (sp.ents.filter(o => o.t === 'faedling').length < 2) for (const q of [-1, 1]) sp.ents.push(wesen('faedling', clamp(e.x + q * 60, 60, 580), clamp(e.y + 20, 130, 330))); toast(e.phase === 1 ? 'Docht: „Lock ihn gegen eine Säule!“' : 'Docht: „Er löscht das Licht. Zünd es an und lock ihn hindurch!“', 4); } } }
        if (e.phase === 2 && e.st === 'roll') for (const l of lampen()) if (l.an && dist(l.x, l.y - 14, e.x, e.y - 20) < 60) { l.schalte(); sprueh(e.x, e.y - 40, 40, ['#fc9c2c', '#ffd850', '#e05c20'], 170, { hoch: 60 }); Ton.fx('brand'); e.betaeubt(4.4); break; }
      } else if (e.st === 'benommen' && e.p <= 0) { e.st = 'warte'; e.p = .5; if (e.saeulenNeu) { e.saeulenNeu = 0; for (const o of sp.ents) if (o.t === 'saeule') { o.bruch = 0; o.fest = 1; } sp.wackel = 6; toast('Die Säulen wachsen knirschend nach.'); } nadeln(); }
      if (e.phase === 1 && e.hp <= 12) { e.phase = 2; e.st = 'warte'; e.p = 2.6; szene(async () => { Ton.fx('brumm'); sp.wackel = 12; for (const o of sp.ents) if (o.t === 'saeule') { o.bruch = 1; o.fest = 0; } for (const l of lampen()) if (l.an) l.schalte(); sp.finster = .14; await sag('docht', 'Er verschluckt das Licht! Juna, Garn und Feuer vertragen sich nicht. Die vier Schalen in den Ecken ...'); }); }
      if (e.st !== 'benommen' && dist(J.x, J.y - 10, e.x, e.y - 26) < 46) schaden(e.st === 'roll' ? 2 : 1, e.x, e.y - 20, 280);
    };
    const nadeln = () => { const n = e.phase === 1 ? 6 : 10, o = Math.random(); for (let i = 0; i < n; i++) { const a = o + i / n * 6.283; sp.ents.push(wesen('nadel', e.x + Math.cos(a) * 40, e.y - 34 + Math.sin(a) * 40, { vx: Math.cos(a) * 135, vy: Math.sin(a) * 135 })); } Ton.fx('klirr'); };
    e.abwehr = () => e.st !== 'benommen'; e.stirb = () => { for (const o of sp.ents) if (o.gegner || o.t === 'nadel') o.tot = 1; sp.finster = 0; szene(bossEnde); };
    e.zeichne = () => { schatten(S.knaeuel[0], e.x, e.y - 2, 4); const f = (e.fr | 0) % 8, q = e.st === 'benommen' ? S.knaeuelDaze : e.phase === 2 || e.st === 'droh' ? S.knaeuelRage[f] : S.knaeuel[f]; bild(q, e.x + (e.st === 'droh' ? Math.sin(sp.t * 70) * 3 : 0), e.y + (e.st === 'schlaf' ? Math.sin(sp.t * 2) * 1.5 : 0), { blitz: e.blitz > 0 }); if (e.st === 'benommen') { sterne(e.x, e.y - 108); } };
  },
  frau(e) { e.zeichne = () => bild(S.nadel[(sp.t * 2 | 0) & 1], e.x, e.y + Math.sin(sp.t * 2) * 2, { a: e.a === undefined ? 1 : e.a }); },
  dochtlein(e) { Object.assign(e, { lh: 12 }); e.licht = () => 90; e.zeichne = () => bild(S.docht[(sp.t * 8 | 0) % 3], e.x, e.y + Math.sin(sp.t * 4) * 2); },
  spule(e) { e.licht = () => 70; e.lc = '190,130,220'; e.zeichne = () => { schatten(S.spule, e.x, e.y, 1); bild(S.spule, e.x, e.y - 6 + Math.sin(sp.t * 2.4) * 3); }; },
};
function sterne(x, y) { for (let i = 0; i < 3; i++) { const a = sp.t * 5 + i * 2.1; g.fillStyle = i ? '#f8c848' : '#fff092'; g.fillRect(x + Math.cos(a) * 15 - cx | 0, y + Math.sin(a) * 5 - cy | 0, 4, 4); } }
function gegner(e, hp, o) { Object.assign(e, { hp, w: 9, h: 10, gegner: 1, kx: 0, ky: 0 }, o); e.treffer = (d, x, y, art) => { if (e.abwehr && e.abwehr(x, y, art)) { Ton.fx('klirr'); sprueh(e.x + (x - e.x) * .4, e.y - e.my + (y - e.y) * .3, 5, ['#ffffff', '#c8f0ff'], 90); if (art === 'stab') { const a = Math.atan2(J.y - e.y, J.x - e.x); J.kx = Math.cos(a) * 150; J.ky = Math.sin(a) * 150; } return; } e.hp -= d; e.blitz = .12; sp.stopp = .045; Ton.fx('treffer'); sprueh(e.x, e.y - e.my, 7, ['#6c3c78', '#945898', '#fffcc8'], 120); const a = Math.atan2(e.y - y, e.x - x), k = e.hpM ? 0 : 260; e.kx = Math.cos(a) * k; e.ky = Math.sin(a) * k; if (e.hp <= 0) { if (e.stirb) return e.stirb(); e.tot = 1; Ton.fx('puff'); sprueh(e.x, e.y - e.my, 20, ['#40306a', '#6c3c78', '#bc80b4', '#1a1430'], 130, { hoch: 20 }); if (!e.keineBeute) beute(e.x, e.y); } }; }
function stoss(e, dt) { if (Math.abs(e.kx) + Math.abs(e.ky) > 10) { bewege(e, e.kx * dt, e.ky * dt); const k = Math.pow(.0006, dt); e.kx *= k; e.ky *= k; } }
const sieht = (e, r) => dist(e.x, e.y, J.x, J.y) < r && (!J.klein) && !sp.sperre;
function beruehr(e, n) { if (n && !J.klein && dist(e.x, e.y - e.my * .5, J.x, J.y - 8) < e.r + 7) schaden(n, e.x, e.y); }
function wesen(t, x, y, o = {}) { const e = Object.assign({}, o, { t, x, y }); if (e.w === undefined) e.w = 6; if (e.h === undefined) e.h = 6; return TYP[t](e) === null ? null : e; }
