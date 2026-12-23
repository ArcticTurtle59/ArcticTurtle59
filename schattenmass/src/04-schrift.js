'use strict';
/* Eigene Pixelschrift: je Zeichen bis zu 9 Zeilen, 5 Bit pro Zeile (Basis 32). */
const GLYPH = {};
for (const t of ('A:ehhvhhh B:uhhuhhu C:ehggghe D:uhhhhhu E:vgguggv F:vgguggg G:ehgnhhe H:hhhvhhh I:s88888s J:72222ic K:hikokih L:ggggggv M:hrllhhh N:hplljhh O:ehhhhhe P:uhhuggg Q:ehhhlid R:uhhukih S:fgge11u ' +
  'T:v444444 U:hhhhhhe V:hhhhha4 W:hhhllrh X:hha4ahh Y:hha4444 Z:v1248gv a:00e1fhf b:gguhhhu c:00eggge d:11fhhhf e:00ehvge f:68s8888 g:00fhhhf1e h:gguhhhh i:g0ggggg j:4044444k8 k:ggikoki l:ggggggo m:00qllll n:00uhhhh o:00ehhhe p:00uhhhugg q:00fhhhf11 r:00moggg s:00fge1u t:88s8886 ' +
  'u:00hhhhf v:00hhha4 w:00hhlla x:00ha4ah y:00hhhhf1e z:00v248v Ä:a0ehvhh Ö:a0ehhhe Ü:a0hhhhe ä:a0e1fhf ö:a0ehhhe ü:a0hhhhf ß:ciikiik 0:ehjlphe 1:4c4444e 2:eh1248v 3:v2421he 4:26aiv22 5:vgu11he 6:68guhhe 7:v124888 8:ehhehhe 9:ehhf12c ' +
  '.:000000g ,:0000088g !:ggggg0g ?:eh12404 \':gg ":kk -:000s –:000v (:4888884 ):8444448 /:11248gg +:0044v44 %:pp248jj …:000000l „:00000aak “:kaa ×:00ha4ah >:g84248g *:04lel4 =:00v0v &:8kk8lid [:sggggggs ]:s444444s').split(' ')) {
  const ch = t[0], rows = [...t.slice(2)].map(c => parseInt(c, 32)); let or = 0; rows.forEach(r => or |= r);
  let l = 4; while (l > 0 && !(or >> l & 1)) l--; let r = 0; while (r < 4 && !(or >> r & 1)) r++;
  GLYPH[ch] = { rows, l, w: l - r + 1 };
}
GLYPH[':'] = { rows: [0, 0, 16, 0, 0, 16], l: 4, w: 1 };
const _tc = new Map();
function glyphCanvas(ch, col) {
  const k = ch + col; let c = _tc.get(k); if (c) return c;
  const g = GLYPH[ch]; const b = new Buf(g.w, 9); g.rows.forEach((r, y) => { for (let i = 0; i < g.w; i++) if (r >> (g.l - i) & 1) b.px(i, y, col); });
  c = b.canvas(); _tc.set(k, c); return c;
}
function textW(s, k = 1) { let w = 0; for (const c of s) w += (c === ' ' ? 3 : (GLYPH[c] || GLYPH['?']).w + 1); return (w - 1) * k; }
function text(g, s, x, y, col = '#fff6dc', o = {}) {
  const k = o.k || 1; if (o.c) x -= textW(s, k) / 2; if (o.r) x -= textW(s, k); x = Math.round(x); y = Math.round(y);
  const go = (dx, dy, cl) => { let X = x + dx; for (const ch of s) { if (ch === ' ') { X += 3 * k; continue; } const q = GLYPH[ch] ? ch : '?', c = glyphCanvas(q, cl); g.drawImage(c, X, y + dy, c.width * k, 9 * k); X += (c.width + 1) * k; } };
  if (o.o) for (const [a, b] of [[-1, 0], [1, 0], [0, -1], [0, 1], [1, 1], [-1, 1]]) go(a * k, b * k, o.o); else if (o.s !== 0) go(k, k, o.s || '#1a1430');
  go(0, 0, col);
}
function wrap(s, w) {
  const out = []; for (const para of s.split('\n')) { let l = ''; for (const t of para.split(' ')) { const n = l ? l + ' ' + t : t; if (textW(n) > w && l) { out.push(l); l = t; } else l = n; } out.push(l); } return out;
}
