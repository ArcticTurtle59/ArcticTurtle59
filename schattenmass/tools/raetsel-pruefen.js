/* Beweist per Breitensuche, dass jedes Raumrätsel lösbar ist – und dass es ohne den gedachten Trick nicht geht. */
const fs = require('fs'), vm = require('vm'), path = require('path');
const ctx = vm.createContext({ console }); vm.runInContext(fs.readFileSync(path.join(__dirname, '../src/01-buf.js'), 'utf8') + fs.readFileSync(path.join(__dirname, '../src/07-karten.js'), 'utf8').replace(/const KARTEN = \{[\s\S]*$/, '') + ';this.X={lichtRechnen,RAEUME,raumPlan}', ctx);
const { lichtRechnen, raumPlan } = ctx.X, W = 20;
function loese(id, start, ziel, o = {}) {
  const P = raumPlan(id), at = (x, y) => (P[y] || '')[x] || '#', wand = (x, y) => '#i'.includes(at(x, y)), L = [], B = [], S = [], A = [];
  P.forEach((z, y) => [...z].forEach((c, x) => { if ('LlE'.includes(c)) L.push({ x, y, an: c !== 'L', ewig: c === 'E' }); if (c === 'B') B.push([x, y]); if (c === 'S') S.push([x, y]); if (c === 'A') A.push([x, y]); }));
  const P0 = []; P.forEach((z, y) => [...z].forEach((c, x) => { if ('P'.includes(c)) P0.push([x, y]); }));
  const pit = (x, y) => at(x, y) === 'o' || 'Ll'.includes(at(x, y)) && at(x - 1, y) === 'o', key = s => s.p + '|' + s.b + '|' + s.l + '|' + s.k;
  const st = { p: start.join(), b: B.map(b => b.join()).join(';'), l: L.map(l => +l.an).join(''), k: 0 }, Q = [st], seen = new Map([[key(st), null]]);
  let n = 0;
  while (Q.length && n++ < 4e6) {
    const s = Q.shift(), [px, py] = s.p.split(',').map(Number), bl = s.b ? s.b.split(';').map(b => b.split(',').map(Number)) : [], la = L.map((l, i) => ({ ...l, an: s.l[i] === '1' }));
    const li = lichtRechnen(W, 12, (x, y) => wand(x, y), la, [...P0, ...bl]), tr = (x, y) => li.dunkel.has(y * W + x);
    if (ziel.platten ? S.every(q => bl.some(b => b[0] === q[0] && b[1] === q[1])) : ziel.augen ? A.every(q => tr(q[0], q[1])) : px === ziel[0] && py === ziel[1]) { const w = []; let k = key(s); while (seen.get(k)) { const v = seen.get(k); w.unshift(v[1]); k = v[0]; } return { schritte: w.length, aktionen: w.filter(a => a.length > 1) }; }
    const add = (t, a) => { const k = key(t); if (!seen.has(k)) { seen.set(k, [key(s), a]); Q.push(t); } };
    const block = (x, y) => bl.findIndex(b => b[0] === x && b[1] === y), fest = (x, y) => wand(x, y) || 'PLlENHCKi'.includes(at(x, y)) || at(x, y) === 'G' && !s.k;
    for (const [dx, dy, d] of [[1, 0, '>'], [-1, 0, '<'], [0, 1, 'v'], [0, -1, '^']]) {
      const x = px + dx, y = py + dy; if (at(x, y) === undefined || y < 0 || x < 0 || x >= W || y > 11) continue; const bi = block(x, y);
      if (bi >= 0) { const X = x + dx, Y = y + dy; if (s.k || o.ohneBlock || fest(X, Y) || at(X, Y) === 'G' || pit(X, Y) || block(X, Y) >= 0 || Y < 2 || Y > 10 || X < 1 || X > 18) continue; const nb = bl.map((b, i) => (i === bi ? [X, Y] : b).join()).join(';'); add({ ...s, p: x + ',' + y, b: nb }, 'schieben' + d); continue; }
      if (fest(x, y) || pit(x, y) && !tr(x, y)) continue; add({ ...s, p: x + ',' + y }, d);
    }
    const tog = (i, a) => { const l = s.l.split(''); l[i] = l[i] === '1' ? '0' : '1'; const la2 = L.map((q, j) => ({ ...q, an: l[j] === '1' })), l2 = lichtRechnen(W, 12, wand, la2, [...P0, ...bl]); if (pit(px, py) && !l2.dunkel.has(py * W + px)) return; add({ ...s, l: l.join('') }, a); };
    if (!s.k && !o.ohneLampe) L.forEach((l, i) => { if (l.ewig) return; const near = Math.abs(l.x - px) + Math.abs(l.y - py) === 1; if (near) tog(i, 'lampe' + i); else if (o.schleuder && (l.x === px || l.y === py)) { const d = Math.abs(l.x - px) + Math.abs(l.y - py); if (d > 6) return; const dx = Math.sign(l.x - px), dy = Math.sign(l.y - py); for (let q = 1; q < d; q++) if (fest(px + dx * q, py + dy * q) || block(px + dx * q, py + dy * q) >= 0) return; tog(i, 'funke' + i); } });
    for (const [dx, dy] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) { if (at(px + dx, py + dy) === 'N') add({ ...s, k: 1 - s.k }, 'groesse'); if (at(px + dx, py + dy) === 'H') tog(L.length - 1, 'hebel'); }
  }
  return null;
}
let ok = 1; const T = (n, r, soll) => { const g = !!r === soll; ok &= g; console.log((g ? '✓' : '✗ FEHLER'), n, r ? `lösbar, ${r.schritte} Schritte: ${r.aktionen.join(' ')}` : 'nicht lösbar'); };
T('w1 mit Lampe', loese('w1', [10, 10], [9, 3]), true); T('w1 ohne Lampe', loese('w1', [10, 10], [9, 3], { ohneLampe: 1 }), false);
T('w3 Truhe', loese('w3', [18, 6], [3, 6]), true); T('w3 ohne Block', loese('w3', [18, 6], [3, 6], { ohneBlock: 1 }), false); T('w3 zurück', loese('w3', [18, 6], [4, 4]), true);
T('w4 Augen', loese('w4', [1, 6], { augen: 1 }), true);
T('w6 Westtür', loese('w6', [10, 10], [1, 5], { schleuder: 1 }), true); T('w6 Nordtür', loese('w6', [9, 10], [9, 1], { schleuder: 1 }), true);
T('w6 ohne Schleuder West', loese('w6', [9, 10], [1, 5]), false); T('w6 ohne Schleuder Nord', loese('w6', [9, 10], [9, 1]), false);
T('w7 Truhe', loese('w7', [18, 6], [2, 6], { schleuder: 1 }), true); T('w7 ohne Block', loese('w7', [18, 6], [2, 6], { schleuder: 1, ohneBlock: 1 }), false);
T('w2 Nische klein', loese('w2', [10, 10], [17, 3]), true);
T('ruine Platten', loese('ruine', [10, 10], { platten: 1 }), true);
process.exit(ok ? 0 : 1);
