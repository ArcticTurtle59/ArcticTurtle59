/* Randfälle: Ohnmacht, Abgrund, Speichern/Laden, Menü, Kauf, Tempo in Echtzeit */
const { chromium } = require('playwright'), path = require('path'), url = 'file://' + path.resolve(__dirname, '../index.html');
(async () => {
  const b = await chromium.launch(), c = await b.newContext({ viewport: { width: 1280, height: 720 } }); let ok = true; const T = (n, v) => { ok = ok && !!v; console.log(v ? '✓' : '✗ FEHLER', n); };
  const p = await c.newPage(); p.on('pageerror', e => { ok = false; console.log('FEHLER', e.message); }); await p.addInitScript(() => { window.TEST = 1; }); await p.goto(url);
  const r = await p.evaluate(async () => {
    const { sp, J, ein, druck, schritt, lade } = SM, R = {}, t = async (n, dlg = true) => { for (let i = 0; i < n; i++) { if (dlg && (sp.dlg || sp.dia)) ein.neu.nutzen = true; schritt(); await 0; await 0; await 0; await 0; } }, tippe = async a => { druck(a); await t(1, false); ein.an[a] = false; await t(3, false); };
    sp.szene = 'spiel'; for (const f of ['stab', 'docht', 'mittag', 'perlenSuche', 'tor', 'h_w1', 'besucht_w2']) SM.setF(f); sp.save.stab = 1; lade('w1', 10, 8, 'up'); await t(60); const h0 = sp.save.hp; ein.an.hoch = true; await t(45); ein.an = {}; await t(70); R['Abgrund kostet eine halbe Flamme und setzt zurück'] = sp.save.hp === h0 - 1 && J.st === 'norm' && !SM.stoesst(J, J.x, J.y);
    lade('w5', 10, 6, 'up'); sp.save.hp = 1; J.inv = 0; const w = sp.ents.find(e => e.t === 'wanze'); w.x = J.x + 6; w.y = J.y; let fiel = 0, i = 0; while (i++ < 1500 && !(fiel && !sp.sperre)) { await t(1); if (J.liegt) fiel = 1; } R['Ohnmacht führt zur Pendelhalle mit voller Kraft'] = sp.K.id === 'w2' && sp.save.hp === sp.save.max && !J.liegt || JSON.stringify([sp.K.id, sp.save.hp, sp.save.max, sp.sperre, J.liegt, fiel, i]);
    await tippe('menue'); R['Menü öffnet'] = !!sp.menue; await tippe('menue'); R['Menü schließt'] = !sp.menue; lade('w3', 18, 6.4, 'left'); await t(20); const bl = sp.ents.find(e => e.t === 'block'); bl.schieb(-1, 0); await t(30); await tippe('menue'); await tippe('runter'); await tippe('nutzen'); await t(90); R['Raum zurücksetzen'] = sp.ents.find(e => e.t === 'block').tx === 13;
    lade('laden', 10, 7.4, 'up'); sp.save.knopf = 20; await t(40); await tippe('nutzen'); await t(500); R['Kauf im Laden'] = sp.save.tee === 1 && sp.save.knopf === 5 || JSON.stringify([sp.save.tee, sp.save.knopf, !!sp.dlg]); sp.dlg = null; sp.sperre = 0;
    for (const id of [...Object.keys(SM.KARTEN), ...Object.keys(SM.RAEUME)]) { lade(id, 10, 8, 'down'); J.klein = false; sp.sperre = 0; await t(5); SM.zeige(); } R['Alle 17 Karten laden und zeichnen'] = Object.keys(SM.KARTEN).length + Object.keys(SM.RAEUME).length === 17;
    sp.save.perlen = 2; lade('wald', 14, 21, 'down'); localStorage.setItem('schattenmass-1', JSON.stringify(sp.save)); return R;
  });
  for (const k in r) T(k + (r[k] === true ? '' : ' ' + r[k]), r[k] === true);
  const q = await c.newPage(); q.on('pageerror', e => { ok = false; console.log('FEHLER', e.message); }); await q.goto(url); await q.waitForTimeout(600); await q.keyboard.press('Enter'); await q.waitForTimeout(1800);
  T('Weiterspielen nach Neuladen', await q.evaluate(() => SM.sp.szene === 'spiel' && SM.sp.K.id === 'wald' && SM.sp.save.perlen === 2)); const x0 = await q.evaluate(() => SM.J.x); await q.keyboard.down('d'); await q.waitForTimeout(700); await q.keyboard.up('d'); T('Echte Tastatur bewegt Juna', await q.evaluate(x => SM.J.x > x + 20, x0));
  const ms = await q.evaluate(() => { const t = performance.now(); for (let i = 0; i < 200; i++) { SM.schritt(); SM.zeichnen(); } return (performance.now() - t) / 200; }); T(`Rechenzeit pro Bild ohne Grafikkarte ${ms.toFixed(1)} ms (Ziel unter 10)`, ms < 10);
  await q.evaluate(() => { SM.ohneKarte(); SM.lade('dorf', 22, 20, 'down'); for (let i = 0; i < 30; i++) { SM.schritt(); SM.zeige(); } }); T('Ersatzdarstellung ohne Grafikkarte läuft', true); if (process.argv[2]) await q.screenshot({ path: process.argv[2] + '/ersatz.png' });
  await b.close(); process.exit(ok ? 0 : 1);
})();
