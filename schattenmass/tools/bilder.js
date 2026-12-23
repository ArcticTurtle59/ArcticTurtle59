/* Macht Bildschirmfotos aller Karten: node tools/bilder.js <ordner> [karte:x:y ...] */
const { chromium } = require('playwright'), path = require('path');
(async () => {
  const b = await chromium.launch(), p = await b.newPage({ viewport: { width: 1280, height: 720 } }); p.on('pageerror', e => console.log('FEHLER', e.message, (e.stack || '').split('\n').slice(1, 4).join(' | ')));
  await p.addInitScript(() => { window.TEST = 1; }); await p.goto('file://' + path.resolve(__dirname, '../index.html'));
  console.log('Musik', JSON.stringify(await p.evaluate(() => SM.Ton.pruefen())));
  const out = process.argv[2]; await p.evaluate(() => { for (let i = 0; i < 60; i++) SM.schritt(); SM.zeige(); }); await p.screenshot({ path: out + '/titel.png' });
  for (const a of process.argv.slice(3)) { const [id, x, y, fl] = a.split(':'); await p.evaluate(([id, x, y, fl]) => { const { sp, J } = SM; sp.szene = 'spiel'; sp.save.stab = 1; sp.save.f = {}; for (const f of (fl || 'docht,stab,h_w1').split(',')) sp.save.f[f] = 1; J.klein = (fl || '').includes('klein'); SM.lade(id, +x, +y, 'down'); sp.blende = 0; for (let i = 0; i < 30; i++) SM.schritt(); SM.zeige(); }, [id, x, y, fl]); await p.screenshot({ path: `${out}/${id}-${x}-${y}.png` }); }
  await b.close();
})();
