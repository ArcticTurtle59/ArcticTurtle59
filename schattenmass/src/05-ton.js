'use strict';
/* Musik und Geräusche, komplett synthetisch. Alle Melodien sind eigens für das Spiel geschrieben. */
const Ton = (() => {
  let ac, master, mus, sfx, echo, cur = null, next = 0, step = 0, timer, noiseBuf, mute = false;
  const N = { C: 0, D: 2, E: 4, F: 5, G: 7, A: 9, H: 11, B: 11 };
  const freq = n => { const m = /^([A-H])([#b]?)(\d)$/.exec(n); return 440 * Math.pow(2, (N[m[1]] + (m[2] === '#' ? 1 : m[2] === 'b' ? -1 : 0) + (m[3] - 4) * 12 - 9) / 12); };
  const CH = { '': [0, 4, 7], m: [0, 3, 7], '7': [0, 4, 10], M: [0, 4, 11], s: [0, 5, 7], o: [0, 3, 6] };
  const chord = c => { const m = /^([A-H][#b]?)(.*)$/.exec(c), r = freq(m[1] + '3'); return CH[m[2]].map(i => r * Math.pow(2, i / 12)); };
  const mel = s => { const o = []; let t = 0; for (const k of s.trim().split(/\s+/)) { if (k === '|') continue; const [n, l] = k.split(':'); if (n !== '-') o.push([t, freq(n), +l]); t += +l; } o.len = t; return o; };
  const T = {
    dorf: { bpm: 126, bar: 12, lead: 'flute', arp: 'walzer', ch: 'G Em C D G Hm C D Em C G Hm Am C D D'.split(' '),
      m: 'D5:4 H4:2 G4:2 A4:4 | H4:6 E5:4 D5:2 | C5:4 E5:4 G5:4 | F#5:6 D5:6 | H5:4 A5:2 G5:2 D5:4 | F#5:6 D5:4 H4:2 | C5:2 D5:2 E5:4 C5:4 | A4:10 -:2 | G5:4 F#5:2 E5:2 H4:4 | C5:4 E5:4 A5:4 | G5:6 D5:4 H4:2 | D5:6 F#5:6 | E5:4 C5:2 A4:2 C5:4 | E5:4 G5:4 E5:4 | F#5:8 A5:4 | D5:10 -:2' },
    wald: { bpm: 104, bar: 16, lead: 'flute', arp: 'lauf', ch: 'Dm C Dm Am Hb F C Dm Dm C Gm Am Hb C Dm Dm'.replace(/Hb/g, 'Hb').split(' '),
      m: 'A4:6 D5:2 F5:4 E5:4 | E5:6 C5:2 G4:8 | A4:4 D5:4 A5:6 G5:2 | E5:12 -:4 | F5:6 D5:2 F5:4 G5:4 | A5:8 F5:4 C5:4 | E5:6 F5:2 G5:4 E5:4 | D5:12 -:4 | D5:2 E5:2 F5:4 A5:8 | G5:6 E5:2 C5:8 | D5:4 G5:4 Hb5:6 A5:2 | A5:8 E5:8 | D5:4 F5:4 Hb5:4 A5:4 | G5:6 E5:2 C5:4 E5:4 | D5:14 -:2 | -:16' },
    winz: { bpm: 138, bar: 16, lead: 'pluck', arp: 'hopp', ch: 'F G F G Am G F C F G Em Am Dm G C C'.split(' '),
      m: 'C5:2 A4:2 C5:2 F5:4 E5:2 D5:4 | H4:2 D5:2 G5:4 F#5:2 G5:2 D5:4 | A5:2 G5:2 F5:2 C5:4 F5:2 A5:4 | G5:4 D5:4 H4:4 -:4 | C5:2 E5:2 A5:4 G5:2 E5:2 C5:4 | D5:2 G5:2 H5:4 A5:2 G5:2 D5:4 | A5:3 A5:3 F5:2 C5:4 A4:4 | G4:4 C5:4 E5:4 -:4 | F5:2 A5:2 C6:4 A5:2 F5:2 C5:4 | H5:2 G5:2 D5:4 G5:4 H5:4 | G5:2 E5:2 H4:4 E5:4 G5:4 | E5:4 C5:4 A4:4 -:4 | D5:2 F5:2 A5:2 F5:2 D5:4 F5:4 | G5:2 F5:2 D5:2 H4:2 G4:4 H4:4 | C5:6 E5:2 G5:4 E5:4 | C5:8 -:8' },
    uhr: { bpm: 92, bar: 16, lead: 'glas', arp: 'tick', ch: 'Em Em C Hm Em F#o G Hm'.split(' '),
      m: 'H4:6 E5:2 G5:8 | F#5:4 E5:4 H4:8 | C5:6 E5:2 G5:4 A5:4 | F#5:12 -:4 | G5:4 H5:4 E5:8 | A5:4 F#5:4 C5:8 | H4:4 D5:4 G5:4 D5:4 | F#5:10 -:6' },
    kampf: { bpm: 158, bar: 16, lead: 'saw', arp: 'jagd', ch: 'Cm Cm Ab G Cm Eb Fm G7'.split(' '),
      m: 'G4:3 C5:3 Eb5:2 D5:4 C5:4 | G5:3 Eb5:3 C5:2 G4:8 | Ab4:3 C5:3 Eb5:2 Ab5:4 G5:4 | F5:4 D5:4 H4:8 | C5:2 D5:2 Eb5:2 G5:2 C6:4 H5:4 | Hb5:3 G5:3 Eb5:2 Hb4:8 | Ab5:2 G5:2 F5:4 C5:4 Ab4:4 | G4:4 H4:4 D5:4 F5:4' },
    nadel: { bpm: 112, bar: 12, lead: 'glas', arp: 'walzer', ch: 'Am E Am Dm F E Am E'.split(' '),
      m: 'A4:4 C5:4 E5:4 | G#5:8 E5:4 | A5:4 E5:4 C5:4 | D5:8 F5:4 | A5:4 G#5:2 A5:2 F5:4 | E5:8 H4:4 | C5:4 H4:4 A4:4 | G#4:10 -:2' },
  };
  function osc(type, f, t, d, v, out, o = {}) {
    const a = ac.createOscillator(), g = ac.createGain(); a.type = type; a.frequency.setValueAtTime(f, t); if (o.to) a.frequency.exponentialRampToValueAtTime(o.to, t + d);
    g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(v, t + (o.a || .008)); g.gain.exponentialRampToValueAtTime(o.s ? v * o.s : .0004, t + d * (o.s ? .8 : 1)); if (o.s) g.gain.linearRampToValueAtTime(.0001, t + d);
    if (o.vib) { const l = ac.createOscillator(), lg = ac.createGain(); l.frequency.value = 5.2; lg.gain.value = f * .007; l.connect(lg).connect(a.frequency); l.start(t + .1); l.stop(t + d + .05); }
    a.connect(g).connect(out); a.start(t); a.stop(t + d + .05);
  }
  function noise(t, d, v, f, out, q = 1, to) { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = noiseBuf; s.loop = true; b.type = 'bandpass'; b.frequency.setValueAtTime(f, t); if (to) b.frequency.exponentialRampToValueAtTime(to, t + d); b.Q.value = q; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0004, t + d); s.connect(b).connect(g).connect(out); s.start(t, Math.random()); s.stop(t + d + .02); }
  function lead(k, f, t, d) {
    if (k === 'flute') { osc('triangle', f, t, d, .17, mus, { a: .03, s: .7, vib: 1 }); osc('sine', f * 2, t, d, .035, mus, { a: .04, s: .5 }); }
    if (k === 'pluck') { osc('triangle', f, t, Math.min(d, .35), .2, mus); osc('square', f, t, .09, .03, mus); }
    if (k === 'glas') { osc('sine', f, t, d + .5, .15, mus); osc('sine', f * 3.01, t, .4, .035, mus); }
    if (k === 'saw') { osc('sawtooth', f, t, d, .06, mus, { s: .6 }); osc('square', f / 2, t, d, .04, mus, { s: .5 }); }
  }
  function tick() {
    if (!cur) return; const s16 = 60 / cur.bpm / 4;
    if (next < ac.currentTime - .5) next = ac.currentTime + .05;
    while (next < ac.currentTime + .18) {
      const total = cur.ch.length * cur.bar, p = step % total, b = p % cur.bar, c = cur.cc[Math.floor(p / cur.bar)], t = next;
      for (const [q, f, l] of cur.mm) if (q === p) lead(cur.lead, f, t, l * s16 * .94);
      const bass = (f, d, v = .16) => osc('triangle', f, t, d * s16, v, mus, { a: .01 });
      const A = cur.arp;
      if (A === 'walzer') { if (b === 0) bass(c[0] / 2, 5); if (b === 4 || b === 8) for (const f of c) osc('triangle', f, t, .22, .045, mus); }
      if (A === 'lauf') { if (b === 0) bass(c[0] / 2, 8); if (b === 10) bass(c[2] / 2, 5, .1); if (b % 2 === 0) osc('triangle', c[[0, 1, 2, 1, 0, 2, 1, 2][b / 2]] * (b > 7 ? 2 : 1), t, .3, .05, mus); }
      if (A === 'hopp') { if (b % 8 === 0) bass(c[0] / 2, 2.4); if (b % 8 === 4) { for (const f of c) osc('triangle', f, t, .12, .055, mus); } if (b % 4 === 2) noise(t, .04, .05, 6500, mus, 2); }
      if (A === 'tick') { if (b === 0) bass(c[0] / 2, 14, .13); if (b % 4 === 0) noise(t, .025, .14, b % 8 ? 2400 : 3400, mus, 9); if (b % 8 === 6) osc('sine', c[b > 8 ? 2 : 1] * 2, t, .5, .04, mus); }
      if (A === 'jagd') { if (b % 2 === 0) osc('square', c[0] / 2 * (b % 8 === 6 ? 1.5 : 1), t, .11, .06, mus); if (b % 8 === 0) osc('sine', 120, t, .14, .3, mus, { to: 45 }); if (b % 8 === 4) noise(t, .12, .13, 1800, mus, .8); if (b % 2) noise(t, .03, .04, 7000, mus, 2); }
      step++; next += s16;
    }
  }
  const run = (ns, dt, type, v, d = .18) => ns.forEach((n, i) => osc(type, freq(n), ac.currentTime + i * dt, d, v, sfx));
  const FX = {
    schwung: t => noise(t, .14, .22, 900, sfx, 1.2, 3200), treffer: t => { noise(t, .1, .35, 1400, sfx, .8); osc('square', 240, t, .1, .1, sfx, { to: 90 }); },
    klirr: t => { osc('square', 1900, t, .07, .06, sfx); osc('sine', 2900, t, .2, .08, sfx); }, aua: t => { osc('sawtooth', 420, t, .22, .13, sfx, { to: 130 }); noise(t, .1, .2, 600, sfx); },
    puff: t => { noise(t, .26, .3, 700, sfx, .7, 200); osc('triangle', 500, t, .2, .1, sfx, { to: 1100 }); }, knopf: t => { osc('sine', 1180, t, .07, .12, sfx); osc('sine', 1570, t + .06, .16, .12, sfx); },
    flamme: () => run(['E5', 'A5', 'C#6'], .06, 'sine', .13), text: t => osc('triangle', 520 + Math.random() * 90, t, .035, .045, sfx), rolle: t => noise(t, .24, .16, 500, sfx, .8, 1100),
    lampe: t => { noise(t, .3, .2, 1000, sfx, .6, 3000); osc('sine', 660, t + .05, .4, .09, sfx); osc('sine', 990, t + .12, .45, .07, sfx); }, klein: () => run(['A5', 'F#5', 'D5', 'H4', 'G4', 'E4'], .06, 'triangle', .14), gross: () => run(['E4', 'G4', 'H4', 'D5', 'F#5', 'A5'], .06, 'triangle', .14),
    tuer: t => { noise(t, .3, .3, 260, sfx, 1); osc('triangle', 90, t, .25, .25, sfx, { to: 60 }); }, geloest: () => run(['D5', 'A5', 'G5', 'D6'], .11, 'triangle', .16, .4), fund: () => { run(['G4', 'C5', 'D5', 'G5'], .12, 'triangle', .17, .35); setTimeout(() => ac && [['H5'], ['D6'], ['G5']].forEach(([n]) => osc('sine', freq(n), ac.currentTime, 1, .09, sfx)), 480); },
    funke: t => { noise(t, .16, .15, 3000, sfx, 1.5, 900); osc('sawtooth', 900, t, .13, .05, sfx, { to: 300 }); }, brand: t => noise(t, .6, .25, 1200, sfx, .5, 400), stein: t => noise(t, .3, .3, 180, sfx, .8), wumm: t => { osc('sine', 130, t, .4, .5, sfx, { to: 35 }); noise(t, .3, .35, 300, sfx, .5); },
    flatter: t => { for (let i = 0; i < 5; i++) noise(t + i * .055, .04, .1, 1500, sfx, 1.4); osc('sine', 3200, t + .05, .07, .03, sfx, { to: 4200 }); }, husch: t => noise(t, .3, .09, 2600, sfx, .8, 1200), gack: t => { osc('square', 620, t, .06, .035, sfx, { to: 480 }); osc('square', 700, t + .1, .13, .04, sfx, { to: 420 }); }, schnurr: t => { for (let i = 0; i < 26; i++) noise(t + i * .042, .03, .16 * Math.sin(i / 26 * 3.14), 150, sfx, 2); },
    fall: t => osc('triangle', 700, t, .5, .16, sfx, { to: 90 }), menu: t => osc('triangle', 700, t, .05, .1, sfx), nein: t => { osc('square', 180, t, .1, .06, sfx); osc('square', 150, t + .1, .14, .06, sfx); }, laden: t => osc('sine', 500, t, .3, .08, sfx, { to: 1000 }), brumm: t => osc('sawtooth', 70, t, .6, .16, sfx, { to: 50 }), schluck: () => run(['C5', 'E5', 'G5', 'C6'], .08, 'sine', .13),
  };
  return {
    start() {
      if (ac) { ac.resume(); return; } const A = window.AudioContext || window.webkitAudioContext; if (!A) return;
      ac = new A(); master = ac.createGain(); master.gain.value = mute ? 0 : .8; const comp = ac.createDynamicsCompressor(); master.connect(comp).connect(ac.destination);
      mus = ac.createGain(); mus.gain.value = .75; sfx = ac.createGain(); sfx.gain.value = .8; mus.connect(master); sfx.connect(master);
      echo = ac.createDelay(.6); echo.delayTime.value = .29; const fb = ac.createGain(); fb.gain.value = .28; const wet = ac.createGain(); wet.gain.value = .22; mus.connect(echo); echo.connect(fb).connect(echo); echo.connect(wet).connect(master);
      noiseBuf = ac.createBuffer(1, ac.sampleRate, ac.sampleRate); const d = noiseBuf.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
      next = ac.currentTime + .1; timer = setInterval(tick, 45);
    },
    musik(k) { const n = k ? T[k] : null; if (n === cur) return; if (n && !n.mm) { n.mm = mel(n.m); n.cc = n.ch.map(chord); } cur = n; step = 0; if (ac) next = ac.currentTime + .15; },
    /* Klangkulisse: Feuerknistern, Wind, Regen, Vögel, Grillen, Tropfen */
    kulisse(o) {
      if (!ac || ac.state !== 'running') return; const t = ac.currentTime; if (!this.b) { this.b = {}; for (const [k, f, q, ty] of [['wind', 380, .5, 'bandpass'], ['regen', 1900, .3, 'highpass'], ['glut', 320, .6, 'lowpass'], ['wasser', 780, .9, 'bandpass']]) { const n = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); n.buffer = noiseBuf; n.loop = true; b.type = ty; b.frequency.value = f; b.Q.value = q; g.gain.value = 0; n.connect(b).connect(g).connect(sfx); n.start(); this.b[k] = { g, b }; } }
      const s = (k, v) => this.b[k].g.gain.setTargetAtTime(v, t, .35); s('wind', o.wind * .05); s('regen', o.regen * .06); s('glut', o.feuer * .10); s('wasser', o.wasser * .022); this.b.wind.b.frequency.setTargetAtTime(260 + o.boe * 520, t, .5);
      if (Math.random() < o.feuer * .30) noise(t + Math.random() * .05, .012 + Math.random() * .03, o.feuer * (.08 + Math.random() * .3), 1100 + Math.random() * 3600, sfx, 3);
      if (o.voegel && Math.random() < .012) { const f = 2300 + Math.random() * 1500, n = 2 + Math.random() * 4 | 0, v = .012 + Math.random() * .014; for (let i = 0; i < n; i++) osc('sine', f * (1 + (i % 2) * .12), t + i * .11, .08, v, sfx, { to: f * (i % 2 ? .86 : 1.22) }); }
      if (o.grillen && Math.random() < .05) for (let i = 0; i < 3; i++) osc('sine', 4300, t + i * .045, .03, .008, sfx); if (o.tropfen && Math.random() < .009) { const f = 900 + Math.random() * 700; osc('sine', f, t, .1, .03, mus, { to: f * 1.7 }); }
    },
    fx(k) { if (ac && FX[k]) FX[k](ac.currentTime); },
    stumm() { mute = !mute; if (master) master.gain.value = mute ? 0 : .8; return mute; },
    pause(p) { if (ac) p ? ac.suspend() : ac.resume(); },
    pruefen() { const r = {}; for (const k in T) { const m = mel(T[k].m); T[k].ch.map(chord); r[k] = m.len === T[k].ch.length * T[k].bar; } return r; },
  };
})();
