'use strict';
/* Lichtregel (von Spiel UND Prüfprogramm genutzt):
   Jede brennende Lampe strahlt in vier Richtungen, bis zu 9 Kacheln weit. Trifft der Strahl eine Säule oder
   einen Block, liegen bis zu 6 Kacheln dahinter im Schatten. Direktes Licht einer anderen Lampe löscht Schatten.
   Schatten über einem Abgrund trägt. */
function lichtRechnen(w, h, wand, lampen, werfer) {
  const hell = new Set(), dunkel = new Set(), W = new Set(werfer.map(([x, y]) => y * w + x)), La = new Set(lampen.map(l => l.y * w + l.x));
  for (const l of lampen) if (l.an) for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
    let x = l.x, y = l.y, s = 0;
    for (let i = 0; i < 9 && !s; i++) { x += dx; y += dy; const k = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || wand(x, y) || La.has(k)) { s = -1; break; } if (W.has(k)) s = 1; else hell.add(k); }
    if (s === 1) for (let i = 0; i < 6; i++) { x += dx; y += dy; const k = y * w + x; if (x < 0 || y < 0 || x >= w || y >= h || wand(x, y) || W.has(k) || La.has(k)) break; dunkel.add(k); }
  }
  for (const k of hell) dunkel.delete(k); return { hell, dunkel };
}
/* Räume: # Wand . Boden o Abgrund P Säule B Block L/l Lampe aus/an E ewige Lampe A Schattenauge
   S Druckplatte N Mittagsstein G Spalt H Hebel C Truhe K große Truhe F Fadenwand t Topf
   f Garnkobold w Nadelwespe k Klette z Zahnwanze r Zahnrad */
const RAEUME = {
  w1: { name: 'Wurzelpforte', n: 'w2', s: 'wald', plan: `
#########..#########
#########..#########
#t................t#
#..................#
#oooooooooooooooooo#
#oooooooooooooooooo#
#oooooooooooooooooo#
#..................#
#.....P............#
#..................#
#t....L...........t#
#########..#########` },
  w2: { name: 'Pendelhalle', s: 'w1', w: 'w3', e: 'w4', n: 'w6', nTor: 'key', plan: `
#########..#########
#########..#########
#...........#.....C#
#..N........G......#
#...........#......#
.....f......########
....................
#..................#
#..oooo......oooo..#
#..oooo..f...oooo..#
#t................t#
#########..#########` },
  w3: { name: 'Saal der zwei Lichter', e: 'w2', plan: `
####################
####################
#....oooo..........#
#....oooo..........#
#....oooo........E.#
#....oooo...........
#.C..oooo....B......
#....oooo..........#
#E...oooo........E.#
#....oooo......w...#
#t...oooo..w......t#
####################` },
  w4: { name: 'Die schlafenden Augen', w: 'w2', e: 'w5', eTor: 1, augen: 1, plan: `
####################
####################
#..................#
#..................#
#..E.....A.........#
....................
...B.....A..........
#.............B....#
#..................#
#..................#
#........E........t#
####################` },
  w5: { name: 'Zahnradwache', w: 'w4', wTor: 1, plan: `
####################
####################
#............oooooo#
#..........z.oooooo#
#............oooooo#
.............oooLoo#
......C......oooooo#
#............oooooo#
#..........z.oooooo#
#............oooooo#
#t...........oooooo#
####################` },
  w6: { name: 'Kreuz der Schatten', s: 'w2', n: 'w8', w: 'w7', plan: `
#########..#########
#########..#########
#..................#
#oooooooooooooolo###
#..oooo..P...oooL###
...oooo....P.ooo####
...oooooooooooooo###
#oooooooooooooooo###
#..................#
#......P...........#
#......L...L.......#
#########..#########` },
  w7: { name: 'Kammer des kleinen Lichts', e: 'w6', plan: `
####################
####################
#....ooooo.......N.#
#....ooooo....r....#
#....ooooo.........#
#....ooooo...B......
#K...ooooo..........
#....ooooo.z...#####
#....ooooo.....#H..#
#....ooooo.....G..L#
#....ooooo..r..#...#
####################` },
  w8: { name: 'Fadenkammer', s: 'w6', n: 'w9', nTor: 'boss', plan: `
#########..#########
#########..#########
#t................t#
#t................t#
########.FF.########
#..................#
#..k............k..#
#..................#
########.FF.########
#......w....w......#
#..................#
#########..#########` },
  w9: { name: 'Das Herz der Uhr', s: 'w8', plan: `
####################
####################
#..................#
#.L..............L.#
#....R........R....#
#..................#
#..................#
#..................#
#....R........R....#
#.L..............L.#
#..................#
#########..#########` },
  ruine: { name: 'Versunkene Sternwarte', s: 'wald', platten: 1, plan: `
####################
####################
#.....#......#.....#
#.....#..C...#.....#
#.....#......#.....#
#.....###ii###.....#
#..................#
#...S....##....S...#
#......B.##.B......#
#........##........#
#..................#
#########..#########` },
  dielen: { name: 'Unter den Dielen', s: 'dorf', winz: 1, plan: `
####################
####################
#.......#C.#.......#
#.......#..#.......#
#.......#ii#.......#
#..................#
#L................L#
#..................#
#..................#
#........L.........#
#..................#
#########..#########` },
  gang: { name: 'Schneckengang', s: 'winz', winz: 1, plan: `
####################
####################
#t................t#
#....oo......oo....#
#....oo......oo....#
#..................#
#..................#
#....oo......oo....#
#....oo......oo....#
#..................#
#t................t#
#########..#########` },
};
const raumPlan = id => RAEUME[id].plan.trim().split('\n');
const GEGNER = { f: 'faedling', w: 'wespe', k: 'klette', z: 'wanze' };
function baueRaum(id) {
  const D = RAEUME[id], P = raumPlan(id), W = 20, H = 12;
  const K = new Karte(id, D.name, W, H, '#', { art: 'uhr', musik: id === 'w9' ? null : D.winz ? 'winz' : 'uhr', dunkel: id === 'dielen' ? .44 : .36, raum: 1, winz: D.winz });
  P.forEach((z, y) => [...z].forEach((c, x) => {
    const m = { x: x * 32 + 16, y: y * 32 + 28, tx: x, ty: y }, e = (t, o) => K.ents.push({ t, ...m, ...o });
    K.g[y][x] = c === '#' ? '#' : c === 'o' ? 'o' : '.';
    if (c === 'P') e('saeule'); if (c === 'R') e('saeule', { boss: 1 }); if (c === 'B') e('block'); if (c === 'A') e('auge'); if (c === 'S') e('platte'); if (c === 'N') e('mittag'); if (c === 'F') e('faden'); if (c === 't') e('topf'); if (c === 'H') e('hebel');
    if (c === 'r') e('rad', { v: y < 6 ? [0, 1] : [1, 0] }); if (c === 'i') e('gitter'); if (GEGNER[c]) e(GEGNER[c]);
    if (c === 'L' || c === 'l' || c === 'E') { e('schale', { an: c !== 'L', ewig: c === 'E' }); if (P[y].slice(x - 2, x).includes('oo') || P[y].slice(x + 1, x + 3).includes('oo')) K.g[y][x] = 'o'; }
    if (c === 'C' || c === 'K') e('truhe', { gross: c === 'K' });
    if (c === 'G') { K.sperr(x * 32, y * 32, 32, 32, SPALT); e('spalt'); }
  }));
  const go = (zu, seite) => { if (zu === 'wald') return id === 'ruine' ? ['wald', 24, 35.2] : ['wald', 45, 13.4]; if (zu === 'dorf') return ['dorf', 16.4, 26.6]; if (zu === 'winz') return ['winz', 29, 7.4]; return [zu, ...{ n: [10, 10.6], s: [10, 2.7], w: [18.2, 6.4], e: [1.8, 6.4] }[seite]]; };
  const vor = { w1: 'n', w2: 'nwe', w3: '', w4: 'e', w5: '', w6: 'nw', w7: '', w8: 'n', w9: '' }[id] || '';
  if (D.n) { const [z, x, y] = go(D.n, 'n'); K.ausgang(9, 0, 2, .8, z, x, y, 'up', { fort: vor.includes('n') }); if (D.nTor) K.ent('tor', 10, 1.9, { k: D.nTor, id: id + 'n' }); }
  if (D.s) { const [z, x, y] = go(D.s, 's'); K.ausgang(9, 11.3, 2, .7, z, x, y, 'down', { klein: ['w1', 'dielen', 'gang'].includes(id) && z !== 'winz' }); }
  if (D.w) { const [z, x, y] = go(D.w, 'w'); K.ausgang(0, 5, .6, 2, z, x, y, 'left', { fort: vor.includes('w') }); if (D.wTor) K.ent('gitterV', .5, 7, { zuerst: 1 }); }
  if (D.e) { const [z, x, y] = go(D.e, 'e'); K.ausgang(19.4, 5, .6, 2, z, x, y, 'right', { fort: vor.includes('e') }); if (D.eTor) K.ent('gitterV', 19.5, 7); }
  return K.fertig();
}
/* ---------- Außenwelt ---------- */
const r_ = (s) => mulberry(s);
function streuen(K, sd, n, arten, frei) { const r = r_(sd); for (let i = 0; i < n; i++) { const x = 1 + r() * (K.w - 2), y = 1 + r() * (K.h - 2), tx = x | 0, ty = y | 0; if (K.g[ty][tx] !== 'g' || frei && !frei(x, y)) continue; if (K.aus.some(a => dist(x * 32, y * 32, a.x + a.w / 2, a.y + a.h / 2) < 76) || K.ents.some(e => e.t !== 'gras' && dist(x * 32, y * 32, e.x, e.y) < 44)) continue; let ok = 1; for (let a = -1; a < 2; a++) for (let b = -1; b < 2; b++) if (!'g'.includes((K.g[ty + a] || [])[tx + b] || 'T')) ok = 0; if (!ok || K.at(x * 32, y * 32) || K.at(x * 32 - 20, y * 32) || K.at(x * 32 + 20, y * 32)) continue; const [s, box] = arten[r() * arten.length | 0]; K.prop(S[s], x, y, box); } }
const KARTEN = {
  haus() {
    const K = new Karte('haus', 'Lampenwerkstatt', 20, 12, 'v', { art: 'haus', musik: 'dorf', dunkel: .16, tapete: R.teal });
    K.feld(3, 1, 14, 10, '#').feld(4, 3, 12, 7, 'h').feld(7, 5, 6, 3, 'r').feld(9, 10, 2, 1, 'h');
    K.prop(S.bett, 4.9, 5.4, [40, 48]).prop(S.regal, 7.6, 3.3, [64, 14]).prop(S.werkbank, 14.3, 3.75, [92, 24]).prop(S.tisch, 13.9, 7.5, [60, 24]).prop(S.fass, 4.6, 9.7, [28, 14]).prop(S.kiste, 15.3, 9.8, [32, 18]).prop(S.pflanze, 14.2, 9.75, [20, 10]).prop(S.hocker, 12.3, 7.7, [20, 10]).prop(S.garnkorb, 6, 7.4, [24, 12]);
    K.prop(S.fenster[0], 5, 2.62, null, { fenster: 1 }).prop(S.bild2, 9.05, 2.1, null).prop(S.bild1, 12.75, 1.98, null).prop(S.kraeuter, 14.6, 1.95, null); K.sperr(9.5 * 32, 3 * 32, 88, 18);
    K.ent('kamin', 10.8, 3.55).ent('standuhr', 16.3 - 1, 5.9).ent('katze', 8.4, 5.1).ent('kerze', 14.22, 7.5, { z0: 34 }).ent('haengelampe', 5.8, 9.2);
    K.ausgang(9, 10.6, 2, .5, 'dorf', 9, 11.7, 'down'); K.ent('npc', 11, 6.2, { wer: 'ottilie' }); return K.fertig();
  },
  laden() {
    const K = new Karte('laden', 'Knopf & Kram', 20, 12, 'v', { art: 'haus', musik: 'dorf', dunkel: .12, tapete: R.coral });
    K.feld(4, 1, 12, 10, '#').feld(5, 3, 10, 7, 'h').feld(8, 7, 4, 2, 'r').feld(9, 10, 2, 1, 'h');
    K.prop(S.fenster[0], 10, 2.6, null, { fenster: 1 }).prop(S.bild1, 11.6, 2.1, null).prop(S.garnkorb, 13.6, 7.2, [24, 12]).prop(S.pflanze, 5.7, 7, [20, 10]); K.ent('ofen', 14.35, 5.4).ent('haengelampe', 7.4, 7.6).ent('haengelampe', 12.4, 7.6);
    K.prop(S.regal, 6.2, 3.3, [64, 14]).prop(S.regal, 13, 3.3, [64, 14]).prop(S.theke, 10, 5.9, [128, 26]).prop(S.fass, 5.6, 9.6, [28, 14]).prop(S.kiste, 14.3, 9.6, [32, 18]);
    K.ausgang(9, 10.6, 2, .5, 'dorf', 35, 10.7, 'down'); K.ent('npc', 10, 4.9, { wer: 'pia', reich: 70 }); return K.fertig();
  },
  dorf() {
    const K = new Karte('dorf', 'Kesselgrund', 46, 34, 'g', { musik: 'dorf' });
    K.feld(0, 0, 46, 3, 'T').feld(0, 31, 46, 3, 'T').feld(0, 0, 2, 34, 'T').feld(44, 0, 2, 34, 'T').feld(2, 3, 3, 3, 'T').feld(39, 3, 5, 2, 'T').feld(2, 28, 3, 3, 'T').feld(17, 3, 9, 2, 'T');
    K.weg([[22, 16.5], [46, 16.5]], 1.2, 'd').weg([[22, 16], [14, 13], [9, 12]], 1, 'd').weg([[23, 15], [30, 12], [35, 11]], 1, 'd').weg([[21, 18], [15, 22], [11, 28.6]], 1, 'd').weg([[24, 18], [31, 22], [35, 27.4]], 1, 'd').weg([[22, 15], [22, 7]], .9, 'd');
    K.kreis(22, 16.5, 5.4, 's', 4.4).kreis(23, 27, 4.4, 'w', 2.7).feld(22, 27, 2, 4, 'g').feld(22, 27, 2, 3, 'b').feld(38, 20, 5, 4, 'f');
    K.haus(S.haus1, 9, 11, 6, { zu: 'haus', sx: 10, sy: 9.6, dir: 'up' }).haus(S.haus2, 35, 10, 6, { zu: 'laden', sx: 10, sy: 9.6, dir: 'up' }).haus(S.haus3, 11, 27.6, 6).haus(S.haus4, 35, 27, 5);
    K.prop(S.sonnenuhr, 22, 17.6, [128, 52]).prop(S.brunnen, 29, 19.8, [72, 34]);
    for (const [x, y] of [[17, 12.8], [27, 12.8], [17, 20.6], [27.2, 21.8]]) K.ent('lampe', x, y);
    // Bäckergarten: für Große ist der Zaun zu, für Kleine ist eine Latte locker
    for (let i = 0; i < 4; i++) K.prop(S.zaun, 14.9 + i, 23.4, i === 1 ? null : [32, 12]); for (let i = 0; i < 5; i++) K.prop(S.zaunV, 18.5, 24.1 + i, [10, 34]); for (let i = 0; i < 4; i++) K.prop(S.zaun, 14.9 + i, 28.2, [32, 12]);
    K.sperr(13.8 * 32, 23 * 32, 22, 14).sperr(13.8 * 32, 23 * 32, 8, 48).sperr(13.8 * 32, 27.7 * 32, 22, 16).sperr(18.3 * 32, 23 * 32, 10, 5.4 * 32); K.sperr(15.4 * 32, 23 * 32, 32, 14, SPALT); K.feld(14, 24, 4, 1, 'f'); for (const x of [15, 16.1, 17.2]) K.prop(S.kuerbis, x, 25.2, [26, 10]);
    K.prop(S.loch, 14.75, 27.2, null, { flach: 0 }); K.ausgang(14.4, 26.5, .8, .5, 'dielen', 10, 10.5, 'up', { nur: 'klein' });
    K.ent('mittag', 19.8, 24).ent('schild', 15.6, 22.6, { text: 'Bruno Krustes Kürbisgarten.\nBetreten nur für Leute unter einer Handbreit Größe. (Ha, ha.)' }).ent('schild', 41.5, 14.7, { text: 'Osten: Laubrausch.\nBitte vor der Dämmerung zurück sein. Die Lampen brennen nur im Dorf.' });
    for (let i = 0; i < 6; i++) K.prop(S.kuerbis, 38.6 + (i % 3) * 1.7, 21.3 + (i / 3 | 0) * 1.7, [28, 12]); for (let i = 0; i < 5; i++) K.prop(S.zaun, 38.5 + i, 19.6, [32, 12]); K.prop(S.sonnenblume, 37.4, 21, null).prop(S.sonnenblume, 37.5, 23, null).prop(S.sonnenblume, 43.4, 21.6, null);
    for (const [s, x, y] of [['schilf', 18.8, 26], ['schilf', 27.4, 27.6], ['schilf', 19.4, 28.8]]) K.prop(S[s], x, y, null); K.prop(S.seerose, 20.6, 27.2, null, { flach: 1 }).prop(S.seerose, 25.6, 26.6, null, { flach: 1 });
    for (const [s, x, y, b] of [['rosen', 5, 11.4, [36, 14]], ['rosen', 12.9, 11.6, [36, 14]], ['busch', 30.9, 10.4, [36, 14]], ['busch', 39.2, 10.4, [36, 14]], ['fass', 6, 28.2, [26, 14]], ['stumpf', 27, 8, [34, 18]], ['stein', 7, 18, [34, 18]], ['stamm', 36, 14.6, [92, 22]]]) K.prop(S[s], x, y, b);
    for (const [i, x, y] of [[1, 13, 7], [3, 16, 7], [0, 28, 6], [2, 40.6, 12.4], [5, 4, 15], [1, 4, 20], [4, 6, 23], [3, 41, 28], [0, 30, 29.4], [6, 13.6, 17.4]]) K.prop(S.baum[i], x, y, [26, 16], { baum: 1 });
    K.ent('lagerfeuer', 29.4, 24.6).prop(S.sitzstamm, 27.8, 25.2, [40, 12]).prop(S.sitzstamm, 31.2, 25, [40, 12]).ent('truhe', 22.4, 6.6, { inh: 'knopf30', id: 'dorfN' }).ent('truhe', 23, 29.9, { inh: 'docht', id: 'steg' });
    K.ent('npc', 11.8, 29.2, { wer: 'bruno' }).ent('npc', 36.6, 22.6, { wer: 'hinnerk' }).ent('npc', 18.6, 18.8, { wer: 'lotte' }).ent('npc', 25.8, 13.6, { wer: 'emil' }).ent('ottDraussen', 13, 14.2);
    streuen(K, 5, 210, [['gras'], ['blume1'], ['blume2'], ['blume3'], ['blume4'], ['lupine'], ['pilz'], ['stein2', [22, 8]], ['farn']].filter(a => a[0] !== 'gras')); const r = r_(8); for (let i = 0; i < 40; i++) { const x = 3 + r() * 40, y = 5 + r() * 25; if (K.g[y | 0][x | 0] === 'g' && !K.at(x * 32, y * 32)) K.ent('gras', x, y); }
    K.ausgang(45.4, 15, .6, 3, 'wald', 1.6, 21, 'right', { braucht: 'docht' }); return K.fertig();
  },
  wald() {
    const K = new Karte('wald', 'Laubrausch', 58, 44, 'T', { musik: 'wald', pal: 'wald', wald: 1 });
    K.weg([[0, 21], [7, 21], [14, 20]], 2.2, 'g').kreis(14, 20, 5, 'g').weg([[14, 20], [27, 19]], 2, 'g').kreis(28, 19, 6, 'g', 5).weg([[28, 19], [37, 15], [44, 13]], 2.3, 'g').kreis(45, 14, 8.5, 'g', 6).weg([[14, 20], [13, 9]], 2, 'g').kreis(13, 8, 4.6, 'g', 3.6).weg([[27, 20], [24, 34]], 2, 'g').kreis(24, 35, 6, 'g', 4.6).weg([[24, 34], [40, 32]], 2, 'g').kreis(43, 31, 8.5, 'g', 6.4).weg([[45, 14], [44, 30]], 2, 'g');
    K.weg([[0, 21], [7, 21], [14, 20], [27, 19], [37, 15], [44, 14]], .9, 'd').weg([[14, 20], [13, 9]], .7, 'd').weg([[27, 20], [24, 34]], .8, 'd').weg([[24, 34], [36, 32]], .7, 'd').kreis(24, 34, 3, 's', 2);
    K.kreis(33.4, 21.2, 2.8, 'g', 2.4);
    K.kreis(44, 32, 5.8, 'w', 4).kreis(44, 32, 1.7, 'g', 1.3).kreis(31, 21.6, 1.6, 'p', 1).kreis(33.6, 16.8, 1.4, 'p', 1);
    K.prop(S.eiche, 45, 11.6, [150, 40], { eiche: 1 }); for (let y = 6; y < 10; y++) for (let x = 41; x < 49; x++) K.g[y][x] = 'T';
    K.props = K.props; K.ent('wurzeltor', 45, 12.2); K.ausgang(44.6, 11.6, .8, .6, 'w1', 10, 10.5, 'up', { nur: 'klein', braucht: 'tor' });
    K.ent('mittag', 28, 17.4, { erst: 1 }).ent('mittag', 40.4, 15.6).ent('mittag', 47.6, 26.2);
    K.prop(S.stamm, 31.6, 24, [92, 20]).prop(S.loch, 33.2, 20.6); K.ausgang(32.8, 20, .8, .5, 'winz', 18, 22.4, 'up', { nur: 'klein' });
    K.ent('lagerfeuer', 16, 17.5, { kessel: 1 }).prop(S.sitzstamm, 16.1, 15.9, [40, 12]);
    K.ent('ruinentor', 24, 33.4); K.sperr(23.2 * 32, 31.8 * 32, 52, 46); K.ausgang(23.5, 33.3, 1, .5, 'ruine', 10, 10.5, 'up');
    for (const [x, y] of [[20.4, 33], [27.8, 33], [20.8, 36.6], [27.4, 36.8]]) K.prop(S.saeule, x, y, [34, 16]);
    // Zweigsteg zur Insel: trägt nur Kleine
    K.sperr(43.6 * 32, 27 * 32, 24, 4 * 32, SPALT); K.ent('zweig', 44, 31).ent('fund', 44, 32.4, { was: 'docht', id: 'insel' });
    K.ent('schild', 5, 19.6, { text: 'LAUBRAUSCH\nNorden: Weiler Brombeck (verlassen). Osten: Uhreneiche.' }).ent('schild', 21.2, 35.4, { text: 'Hier maß man einst die Nächte.\nZwei Gewichte halten den Himmel im Lot.' }).ent('schild', 41.6, 14.8, { text: 'Die Uhreneiche. Seit gestern steht sie auf zwölf.' });
    K.ent('truhe', 13, 6.8, { inh: 'knopf30', id: 'waldN' }).ent('truhe', 50.6, 16.4, { inh: 'tee', id: 'waldO' });
    for (const [t, x, y] of [['faedling', 14, 17], ['faedling', 16.6, 22], ['faedling', 12, 9], ['klette', 14.6, 8], ['wespe', 26, 26], ['wespe', 23, 30], ['klette', 25, 37], ['faedling', 33, 33], ['wespe', 38, 27], ['faedling', 48, 18], ['wespe', 36, 14], ['klette', 50, 33]]) K.ent(t, x, y);
    for (const [s, x, y, b] of [['fels', 10.6, 22.8, [54, 26]], ['stumpf', 17.4, 18, [34, 18]], ['fels', 23.6, 16.6, [54, 26]], ['stein', 31.6, 15.6, [34, 18]], ['stamm', 48.8, 19, [92, 22]], ['fels', 20.6, 38.4, [54, 26]], ['stumpf', 39, 35.6, [34, 18]], ['beere', 11, 18, [36, 14]], ['beere', 25, 22.6, [36, 14]], ['busch', 39, 18.8, [36, 14]]]) K.prop(S[s], x, y, b);
    for (const [x, y] of [[38.6, 30], [49.6, 34], [40, 34.8], [48.4, 29]]) K.prop(S.schilf, x, y); K.prop(S.seerose, 41, 32, null, { flach: 1 }).prop(S.seerose, 47.4, 32.6, null, { flach: 1 });
    streuen(K, 7, 420, [['farn'], ['farn'], ['pilz'], ['pilz'], ['blume4'], ['lupine'], ['stein2', [22, 8]], ['blume2']]); const r = r_(18); for (let i = 0; i < 150; i++) { const x = 3 + r() * 52, y = 4 + r() * 36; if (K.g[y | 0][x | 0] === 'g' && !K.at(x * 32, y * 32) && dist(x, y, 45, 13) > 3) K.ent('gras', x, y); }
    K.ausgang(0, 19, .5, 4, 'dorf', 44.2, 16.6, 'left'); return K.fertig();
  },
  winz() {
    const K = new Karte('winz', 'Unterlaub', 38, 26, 'H', { art: 'winz', pal: 'winz', musik: 'winz', winz: 1 });
    K.kreis(18, 14, 10, 'g', 7).kreis(28, 9, 6, 'g', 5).kreis(8, 11, 5, 'g', 4.4).weg([[18, 14], [18, 25]], 1.8, 'g').weg([[18, 14], [28, 9]], 2.2, 'g').weg([[18, 14], [8, 12]], 2, 'g');
    K.weg([[18, 25], [18, 14], [11, 12.6], [8, 12]], .9, 'd').weg([[18, 14], [28, 9.4]], .9, 'd').kreis(18, 14.6, 2.6, 'd', 1.8).kreis(23, 17.6, 3, 'w', 1.8);
    K.prop(S.schnecke[0], 14, 10.6, [120, 40]).prop(S.schnecke[1], 22, 10.8, [120, 40]).prop(S.schnecke[2], 7.4, 10.4, [120, 40]);
    K.prop(S.eichel, 11.4, 16.8, [28, 14]).prop(S.eichel, 26, 13.6, [28, 14]).prop(S.riesenpilz[0], 10, 14.6, [22, 12], { baum: 1 }).prop(S.riesenpilz[1], 31.4, 11, [22, 12], { baum: 1 }).prop(S.riesenpilz[0], 25.4, 7.4, [22, 12], { baum: 1 }).prop(S.blatt[0], 15.4, 19, null, { flach: 1 }).prop(S.blatt[1], 21.6, 14, null, { flach: 1 }).prop(S.blatt[0], 29.6, 11.4, null, { flach: 1 });
    K.prop(S.loch, 29, 6.4, [30, 10]); K.sperr(28.7 * 32, 6 * 32, 20, 14, FREI); K.ausgang(28.5, 5.9, 1, .8, 'gang', 10, 10.5, 'up');
    K.ent('lagerfeuer', 14.9, 16.2).prop(S.sitzstamm, 14.7, 17.9, [40, 12]).ent('npc', 18, 12.4, { wer: 'brumm' }).ent('npc', 13, 15.4, { wer: 'zirp' }).ent('npc', 25.6, 10.6, { wer: 'mohn' }).ent('npc', 8.6, 12.6, { wer: 'tupf' }).ent('truhe', 5, 12.6, { inh: 'knopf30', id: 'winzW' });
    streuen(K, 9, 90, [['pilz'], ['stein2', [22, 8]], ['blatt0'], ['farn']].filter(a => a[0] !== 'blatt0')); K.ausgang(16, 25.3, 4, .7, 'wald', 33.2, 21.4, 'down', { klein: 1 }); return K.fertig();
  },
};
const _karten = {};
function karte(id) { return _karten[id] || (_karten[id] = KARTEN[id] ? KARTEN[id]() : baueRaum(id)); }
