'use strict';
/* Grafikkern (WebGL2). Das Spiel malt drei Ebenen in 640x360: Farbe, Oberfläche (Normale + Höhe/Material), Hindernisse.
   Hier werden daraus Licht, Schatten, Wasser, Hitzeflimmern, Leuchten und Farbstimmung.
   Oberfläche: R,G = Normale; B = Höhe über dem Boden in Pixeln (0-200) oder Material:
   255 Wasser, 253 ferner See, 250 Pfütze, 247 Glanz auf dem See, 246 Himmel, 245 Wiese, 240 Boden, 235 selbstleuchtend */
const GLB = (() => {
  const W = 640, H = 360, NL = 24; let gl, P = {}, T = {}, F = {}, vao, ok = false, cv;
  const VS = `#version 300 es
in vec2 p; out vec2 uv; void main(){ uv=p*.5+.5; gl_Position=vec4(p,0.,1.); }`;
  const KOPF = `#version 300 es
precision highp float; precision highp int; in vec2 uv; out vec4 o;
float h2(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float ns(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h2(i),h2(i+vec2(1,0)),f.x),mix(h2(i+vec2(0,1)),h2(i+vec2(1,1)),f.x),f.y); }
float fb(vec2 p){ return ns(p)*.55+ns(p*2.03+7.1)*.3+ns(p*4.1+3.7)*.15; }
`;
  const LICHT = KOPF + `
uniform sampler2D tA,tN,tO; uniform vec2 cam; uniform float zeit,wolke,strahl,wind,regen,nebel,nur; uniform vec3 amb,sonne,nebelF; uniform int nL,nH,nR,nS;
uniform vec4 lP[${NL}]; uniform vec4 lF[${NL}]; uniform vec4 heiss[10]; uniform vec4 ringe[12];
ivec2 lim(ivec2 q){ return clamp(q,ivec2(0),ivec2(${W - 1},${H - 1})); }
vec4 A(ivec2 q){ q=lim(q); return texelFetch(tA,ivec2(q.x,${H - 1}-q.y),0); }
vec4 N(ivec2 q){ q=lim(q); return texelFetch(tN,ivec2(q.x,${H - 1}-q.y),0); }
float code(ivec2 q){ return floor(N(q).b*255.+.5); }
bool nass(ivec2 q){ return code(q)>246.5; }
vec3 hind(vec2 q){ return texture(tO,vec2(q.x/${W}.,1.-q.y/${H}.)).rgb; }
float schatt(vec2 a,vec2 b,float az,float bz,float j){ vec2 d=b-a; float L=length(d); if(L<8.) return 1.; float s=0.; float S=float(nS); float t0=min(5./L,.5),t1=max(1.-11./L,t0);
  for(int i=0;i<nS;i++){ float t=mix(t0,t1,(float(i)+j)/S); s=max(s,smoothstep(2.,16.,hind(a+d*t).r*255.-mix(az,bz,t))*smoothstep(0.,.05,t)); } return 1.-s*.84; }
void main(){
  ivec2 q=ivec2(uv*vec2(${W},${H})); q.y=${H - 1}-q.y; vec2 p=vec2(q),w=floor(p+cam); vec2 s=vec2(0.);
  for(int i=0;i<nH;i++){ vec4 h=heiss[i]; vec2 d=p-h.xy; d.y=-d.y; if(abs(d.x)<h.z&&d.y>0.&&d.y<h.w){ float k=(1.-abs(d.x)/h.z)*(1.-d.y/h.w)*smoothstep(0.,6.,d.y); s.x+=sin(d.y*.42-zeit*9.+sin(zeit*3.+d.x*.2))*1.7*k; } }
  ivec2 qq=q+ivec2(round(s)); float c=code(qq);
  if(c==245.){ float g=ns(w*.021+vec2(-zeit*.55,zeit*.12))*wind; float o1=round(sin(zeit*3.2+w.x*.11+w.y*.07)*g*1.5); ivec2 r=qq+ivec2(int(o1),0); if(code(r)==245.) qq=r; }
  vec4 n4=N(qq); vec3 a=A(qq).rgb; c=floor(n4.b*255.+.5); vec2 n2=(n4.rg*255.-128.)/127.; bool wa=c>248.; float glanz=0.; vec3 eigen=vec3(0.);
  if(wa){
    bool see=c==253.; float tief=c>252.?1.:.35; float d=48.; for(int i=1;i<48;i++) if(!nass(qq-ivec2(0,i))){ d=float(i); break; }
    float e=9.; for(int k=0;k<12;k++){ float an=float(k)*.5236; vec2 di=vec2(cos(an),sin(an)); for(int r=1;r<8;r+=2) if(!nass(qq+ivec2(round(di*float(r))))){ e=min(e,float(r)); break; } }
    vec2 ww=w*vec2(1.,1.9); float r1=fb(ww*.045+vec2(zeit*.22,zeit*.1)),r2=fb(ww*.07-vec2(zeit*.17,-zeit*.13)); float wel=r1+r2-1.; float ring=0.;
    for(int i=0;i<nR;i++){ vec2 di=(p-ringe[i].xy)*vec2(1.,1.7); float R=ringe[i].z*34.; float l=length(di); ring+=(1.-ringe[i].z)*ringe[i].w*smoothstep(3.2,0.,abs(l-R)); }
    vec3 f0=vec3(.10,.27,.43),f1=vec3(.14,.40,.58),f2=vec3(.22,.55,.70),f3=vec3(.42,.76,.82); float t=wel*1.5+.42-min(d,40.)*.006+(8.-min(e,8.))*.045; vec3 b=t<.28?f0:t<.5?f1:t<.74?f2:f3; b=mix(b,f1,.35); if(c==250.) b=mix(b,a*.75+vec3(.03,.08,.13),.5);
    vec3 fl=a-vec3(52.,124.,176.)/255.; if(c==255.) b=mix(b,a*.8+b*.2,step(.05,dot(fl,fl)*4.)*.6);
    ivec2 rq=qq-ivec2(int(round(wel*7.*min(d/9.,1.)+ring*3.)),int(2.*d)-1); vec3 re=vec3(.46,.66,.84); float hr=0.; if(rq.y>=0&&!nass(rq)){ re=A(rq).rgb; float cr=code(rq); hr=(cr>0.&&cr<240.)||cr==246.?1.:.25; } b=mix(b,re*vec3(.72,.86,.96),(.2+.36*hr)*(1.-smoothstep(28.,48.,see?d*.5:d))*(c==250.?1.25:see?1.7:1.));
    float ka=abs(ns(ww*.085+zeit*.3)-ns(ww*.085+vec2(5.)-zeit*.26)); if(ka<.022&&tief>.5) b+=vec3(.10,.17,.17); float fu=h2(floor(w/vec2(2.,1.))+floor(zeit*2.2+h2(floor(w/6.))*9.)); if(fu>.9965) glanz=1.;
    float sch=3.1+sin(zeit*1.5+ns(w*.06)*9.)*1.5; if(e<sch&&c==255.) b=mix(b,vec3(.80,.94,.96),(e<sch-1.6?.3:.72)*(.55+.45*step(.4,ns(w*vec2(.16,.2)+zeit*.35)))); b+=ring*vec3(.4,.45,.45); if(regen>0.){ vec2 zf=floor(w/14.); float ph=fract(zeit*1.7+h2(zf)*7.); vec2 mi=(zf+.5+(vec2(h2(zf+3.),h2(zf+8.))-.5)*.6)*14.; float l=length((w-mi)*vec2(1.,1.7)); b+=regen*.3*(1.-ph)*step(abs(l-ph*7.),.8); }
    a=b; n2=vec2(wel*.9,wel*.6); c=0.;
  }
  if(nur>.5){ o=vec4(a,c==235.?1.:0.); return; }
  if(c==246.||c==247.){ o=vec4(a,0.); return; }
  if(c==235.){ o=vec4(a*1.2+a*a*.42,1.); return; }
  bool boden=c>239.||c==0.; float ho=boden?0.:c; float z=sqrt(max(.06,1.-dot(n2,n2))); vec3 nr=boden?vec3(n2.x,-n2.y,z):normalize(vec3(n2.x,z*.8,n2.y+.28)); vec3 P=vec3(p.x,p.y+ho,ho);
  float wo=1.-wolke*smoothstep(.5,.66,fb((w+vec2(0.,ho))*vec2(.0042,.0062)-vec2(zeit*.028,zeit*.009)))*.52; vec3 l=amb*(boden?1.:.94+.1*n2.y); float so=max(0.,dot(nr,normalize(vec3(-.52,.3,.78)))); vec2 wg=vec2(sin(zeit*1.7+w.y*.05),cos(zeit*1.3+w.x*.04))*(.6+wind)*1.6; vec3 sq=hind(P.xy); float sb=hind(P.xy+wg).b; sb*=.72+.28*smoothstep(.3,.62,ns((w+wg*2.)*.13)); float ss=1.-max(sq.g,sb)*(boden?.66:.36);
  l+=sonne*(boden?(.62+so*.5):(.5+so*.62))*wo*ss;
  float j=h2(p+.37); for(int i=0;i<nL;i++){ vec3 d=vec3(lP[i].xy,lP[i].z)-P; float di=length(d*vec3(1.,1.18,.8)); if(di>lP[i].w) continue; float at=1.-di/lP[i].w; at=at*at*(1.+.9*at); float nd=dot(nr,normalize(d+vec3(0.,.01,boden?16.:.02))); nd=max(0.,(nd+.42)/1.42); float sh=lF[i].w>0.?schatt(P.xy,lP[i].xy,ho,lP[i].z,j):1.; l+=lF[i].rgb*at*nd*sh; if(wa&&at>.12){ glanz+=0.; eigen+=lF[i].rgb*at*at*.25*step(.62,ns(w*vec2(.12,.5)+zeit)); } }
  int by=(q.x&3)+((q.y&3)<<2); float ba[16]=float[16](0.,8.,2.,10.,12.,4.,14.,6.,3.,11.,1.,9.,15.,7.,13.,5.); vec3 lq=floor(l*14.+ba[by]/16.)/14.; l=mix(l,lq,.16);
  float mx=max(l.r,max(l.g,l.b)); if(mx>1.02) l*=(1.02+(1.-exp(-(mx-1.02)*1.1))*.5)/mx;
  vec3 r=a*l+eigen; r+=glanz*vec3(1.4,1.5,1.35)*min(1.,dot(l,vec3(.4)));
  if(regen>0.){ r*=mix(vec3(1.),vec3(.74,.82,.94),regen); vec2 rp=vec2(p.x+p.y*.23+floor(zeit*60.)*3.,p.y-floor(zeit*60.)*9.); vec2 zz=floor(vec2(rp.x/3.,rp.y/26.)); if(h2(zz)>.94&&fract(rp.y/26.)<.5&&fract(rp.x/3.)<.34) r+=vec3(.17,.21,.26)*regen; }
  if(strahl>0.){ float u=(p.x+cam.x*.45)+(p.y)*.62; float st=smoothstep(.56,.86,ns(vec2(u*.021,zeit*.09))*.7+ns(vec2(u*.055+9.,zeit*.14))*.42)*(1.-p.y/520.); r+=strahl*st*vec3(.30,.25,.13)*(boden?1.:.8); }
  if(nebel>0.){ float f=fb((w+vec2(0.,ho*1.6))*vec2(.009,.017)+vec2(zeit*.05,-zeit*.012)); f=smoothstep(.42,.9,f)*nebel*(1.-min(ho,60.)/90.); r=mix(r,nebelF*(.35+l*.75),f); }
  o=vec4(clamp(r,0.,6.),0.);
}`;
  const HELL = KOPF + `uniform sampler2D t; void main(){ vec4 c=texture(t,uv); float m=max(c.r,max(c.g,c.b)); o=vec4(c.rgb*smoothstep(.92,1.55,m)*(.55+.45*c.a)+c.rgb*c.a*.35,1.); }`;
  const WEICH = KOPF + `uniform sampler2D t; uniform vec2 r; void main(){ vec3 s=texture(t,uv).rgb*.227; s+=(texture(t,uv+r*1.385).rgb+texture(t,uv-r*1.385).rgb)*.316; s+=(texture(t,uv+r*3.23).rgb+texture(t,uv-r*3.23).rgb)*.0703; o=vec4(s,1.); }`;
  const ENDE = KOPF + `
uniform sampler2D tS,tB1,tB2,tB3,tK,tU; uniform float zeit,weiss,schaerfe,vig,saett,kontrast,bluehen; uniform vec3 schattenT,lichtT; uniform vec2 aus;
void main(){ vec2 px=uv*vec2(${W}.,${H}.); vec2 fw=vec2(${W}.,${H}.)/aus; vec2 f=fract(px); vec2 u2=(floor(px)+clamp(f/fw,0.,.5)+clamp((f-1.)/fw+.5,0.,.5))/vec2(${W}.,${H}.); vec3 c=texture(tS,u2).rgb;
  float dof=smoothstep(.30,.56,abs(uv.y-.47))*schaerfe; c=mix(c,texture(tK,uv).rgb,dof*.72);
  c+=(texture(tB1,uv).rgb*.42+texture(tB2,uv).rgb*.5+texture(tB3,uv).rgb*.55)*bluehen;
  c=c/(1.+max(vec3(0.),c-.82)*.55); float L=dot(c,vec3(.3,.59,.11)); c=mix(vec3(L),c,saett); c=mix(c*schattenT,c*lichtT,smoothstep(0.,.85,L)); c=clamp(c,0.,1.); c=mix(c,c*c*(3.-2.*c),kontrast);
  vec2 v=(uv-.5)*vec2(1.12,1.); c*=1.-vig*smoothstep(.12,.52,dot(v,v)*1.25); c=mix(c,vec3(1.,.98,.92),clamp(weiss,0.,1.)); vec4 ui=texture(tU,u2); c=c*(1.-ui.a)+ui.rgb; c+=(h2(uv*aus+zeit)-.5)/255.; o=vec4(c,1.); }`;
  function prog(fs) { const m = (t, s) => { const x = gl.createShader(t); gl.shaderSource(x, s); gl.compileShader(x); if (!gl.getShaderParameter(x, gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(x)); return x; }; const q = gl.createProgram(); gl.attachShader(q, m(gl.VERTEX_SHADER, VS)); gl.attachShader(q, m(gl.FRAGMENT_SHADER, fs)); gl.bindAttribLocation(q, 0, 'p'); gl.linkProgram(q); if (!gl.getProgramParameter(q, gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(q)); const u = {}, n = gl.getProgramParameter(q, gl.ACTIVE_UNIFORMS); for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(q, i).name.replace(/\[0\]$/, ''); u[a] = gl.getUniformLocation(q, a); } return { q, u }; }
  const tex = lin => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); const f = lin ? gl.LINEAR : gl.NEAREST; gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, f); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE); return t; };
  function ziel(w, h) { const t = tex(true), f = gl.createFramebuffer(); if (fl) gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA16F, w, h, 0, gl.RGBA, gl.HALF_FLOAT, null); else gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA8, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null); gl.bindFramebuffer(gl.FRAMEBUFFER, f); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, t, 0); return { t, f, w, h }; }
  let fl = false;
  function init(canvas) {
    cv = canvas; gl = cv.getContext('webgl2', { alpha: false, antialias: false, powerPreference: 'high-performance', preserveDrawingBuffer: !!window.TEST }); if (!gl) return false; fl = !!gl.getExtension('EXT_color_buffer_float') || !!gl.getExtension('EXT_color_buffer_half_float');
    try { P.l = prog(LICHT); P.h = prog(HELL); P.w = prog(WEICH); P.e = prog(ENDE); } catch (e) { console.log('Grafikkern: ' + e.message); return false; }
    const b = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    T = { a: tex(0), n: tex(0), o: tex(1), u: tex(1) }; F = { s: ziel(W, H), k: ziel(320, 180), k2: ziel(320, 180), b1: ziel(320, 180), c1: ziel(320, 180), b2: ziel(160, 90), c2: ziel(160, 90), b3: ziel(80, 45), c3: ziel(80, 45) };
    cv.addEventListener('webglcontextlost', e => e.preventDefault()); cv.addEventListener('webglcontextrestored', () => init(cv)); return ok = true;
  }
  const lad = (t, c, pm) => { gl.bindTexture(gl.TEXTURE_2D, t); gl.pixelStorei(gl.UNPACK_FLIP_Y_WEBGL, true); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, !!pm); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); };
  function lauf(p, z, tx, u) { gl.bindFramebuffer(gl.FRAMEBUFFER, z ? z.f : null); gl.viewport(0, 0, z ? z.w : cv.width, z ? z.h : cv.height); gl.useProgram(p.q); let i = 0; for (const k in tx) { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, tx[k]); gl.uniform1i(p.u[k], i++); } gl.activeTexture(gl.TEXTURE0); for (const k in u) { const v = u[k], l = p.u[k]; if (l === undefined) continue; if (typeof v === 'number') gl.uniform1f(l, v); else if (v.i !== undefined) gl.uniform1i(l, v.i); else if (v.v4) gl.uniform4fv(l, v.v4); else if (v.length === 2) gl.uniform2fv(l, v); else gl.uniform3fv(l, v); } gl.drawArrays(gl.TRIANGLES, 0, 3); }
  function wisch(a, b, r = 1) { lauf(P.w, b, { t: a.t }, { r: [r / a.w, 0] }); lauf(P.w, a, { t: b.t }, { r: [0, r / a.h] }); }
  function kopie(a, b) { lauf(P.w, b, { t: a.t }, { r: [.5 / a.w, .5 / a.h] }); }
  const l4 = new Float32Array(NL * 4), f4 = new Float32Array(NL * 4), h4 = new Float32Array(40), r4 = new Float32Array(48);
  /* S: Szene {farbe, flaeche, hinder, ui, cam, zeit, amb, sonne, lichter, heiss, ringe, ...} */
  function zeige(S) {
    if (gl.isContextLost()) return; lad(T.a, S.farbe); lad(T.n, S.flaeche); lad(T.o, S.hinder); lad(T.u, S.ui, 1);
    const L = S.lichter.slice(0, NL); L.forEach((l, i) => { l4.set([l.x, l.y, l.z, l.r], i * 4); f4.set([l.c[0] * l.i, l.c[1] * l.i, l.c[2] * l.i, l.s === 0 ? 0 : 1], i * 4); }); const Hz = S.heiss.slice(0, 10), Ri = S.ringe.slice(0, 12); Hz.forEach((q, i) => h4.set(q, i * 4)); Ri.forEach((q, i) => r4.set(q, i * 4));
    lauf(P.l, F.s, { tA: T.a, tN: T.n, tO: T.o }, { cam: S.cam, zeit: S.zeit % 1000, wolke: S.wolke || 0, strahl: S.strahl || 0, wind: S.wind || 0, regen: S.regen || 0, nebel: S.nebel || 0, nebelF: S.nebelF || [.5, .5, .7], nur: S.nur ? 1 : 0, amb: S.amb, sonne: S.sonne, nS: { i: S.schritte || 16 }, nL: { i: L.length }, nH: { i: Hz.length }, nR: { i: Ri.length }, lP: { v4: l4 }, lF: { v4: f4 }, heiss: { v4: h4 }, ringe: { v4: r4 } });
    kopie(F.s, F.k); wisch(F.k, F.k2, .8); lauf(P.h, F.b1, { t: F.s.t }, {}); wisch(F.b1, F.c1); kopie(F.b1, F.b2); wisch(F.b2, F.c2, 1.2); kopie(F.b2, F.b3); wisch(F.b3, F.c3, 1.4);
    lauf(P.e, null, { tS: F.s.t, tB1: F.b1.t, tB2: F.b2.t, tB3: F.b3.t, tK: F.k.t, tU: T.u }, { zeit: S.zeit % 97, weiss: S.weiss || 0, schaerfe: S.schaerfe === undefined ? 1 : S.schaerfe, vig: S.vig === undefined ? .5 : S.vig, saett: S.saett || 1.08, kontrast: S.kontrast === undefined ? .22 : S.kontrast, bluehen: S.bluehen === undefined ? 1 : S.bluehen, schattenT: S.schattenT || [1, 1, 1], lichtT: S.lichtT || [1, 1, 1], aus: [cv.width, cv.height] });
  }
  return { init, zeige, aus() { ok = false; }, get ok() { return ok; } };
})();
