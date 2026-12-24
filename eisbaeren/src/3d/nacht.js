// Draußen zur Blauen Stunde: Lichtkarte am Boden, Himmel, Fassaden, Luftbild. Meter, y = Höhe über Straße (36,8 m NHN).
import * as THREE from 'three';
import { TEX } from '../bilder.js';
import { PLATZBILD, UMGEBUNG } from '../platz-daten.js';
import { zufall } from '../arena-plan.js';
import { leinwand } from './grund.js';

export const LICHTR = [-345, -270, 560, 540]; // Ausschnitt der Lichtkarte: x0, z0, Breite, Tiefe
const bildR = ([a, b, c, d]) => new THREE.Vector4(a, c, b - a, d - c);
function lade(url) { const t = new THREE.Texture(); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; if (url) { const i = new Image(); i.onload = () => { t.image = i; t.needsUpdate = true; t.userData.da = true; }; i.src = url; } return t; }

/** Fügt den gemeinsamen Werten alles für draußen hinzu */
export function nachtwerte(u, lichtkarte) {
  const p = lade(TEX.platz), q = lade(TEX.umgebung);
  return { ...u, uLicht: { value: lichtkarte }, uLichtR: { value: new THREE.Vector4(...LICHTR) }, uPlatz: { value: p }, uPlatzR: { value: bildR(PLATZBILD) }, uUmg: { value: q }, uUmgR: { value: bildR(UMGEBUNG) }, uAuf: { value: 0 }, uNacht: { value: 1 } };
}

export const NACHT = /* glsl */`
uniform sampler2D uLicht; uniform vec4 uLichtR; uniform float uAuf,uNacht;
vec3 himmel(vec3 d){ float h=clamp(d.y,0.,1.); return mix(vec3(.0012,.034,.100),vec3(.0004,.047,.214),smoothstep(.02,.36,h))+vec3(.010,.006,.003)*exp(-h*30.); }
vec3 lichtkarte(vec2 p){ vec3 c=texture2D(uLicht,(p-uLichtR.xy)/uLichtR.zw).rgb; return c*c*6.; }
vec3 nachtlicht(vec3 p, vec3 n){ // unten Streulicht der Stadt, oben Himmelslicht; dazu die Lichtkarte mit Abfall nach oben
  float y=max(p.y,0.); vec3 a=mix(vec3(.150,.118,.098),mix(vec3(.135,.150,.205),vec3(.135,.190,.330),n.y*.5+.5),smoothstep(1.5,20.,y));
  float f=n.y>.6?exp(-y*.11):(n.y<-.5?1.15:.95)/(1.+y*y*.013);
  return a+lichtkarte(p.xz+n.xz*2.4)*f;
}
vec3 ferne(vec3 c, vec3 p){ return mix(c,vec3(.036,.040,.062),1.-exp(-length(cameraPosition-p)*.00042)); }
#ifdef STUECK
void aufloesen(){ if(uAuf>.001){ float r=fract(52.9829189*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715)))); if(r<smoothstep(.25,.92,uAuf)) discard; } }
#endif
`;
const STUECK = '#define STUECK 1\n'; // nur im Fragmentteil: gl_FragCoord und discard
const LUFT = /* glsl */`uniform sampler2D uPlatz,uUmg; uniform vec4 uPlatzR,uUmgR;
vec3 luft(vec2 p){ vec2 a=(p-uPlatzR.xy)/uPlatzR.zw, b=(p-uUmgR.xy)/uUmgR.zw; vec3 A=texture2D(uPlatz,vec2(a.x,1.-a.y)).rgb, B=texture2D(uUmg,vec2(b.x,1.-b.y)).rgb;
  vec2 d=min(a,1.-a)*uPlatzR.zw, e=min(b,1.-b)*uUmgR.zw; vec3 c=mix(vec3(.115,.118,.122)*(.75+.5*texture2D(uRausch,p*.011).g),B,smoothstep(0.,5.,min(e.x,e.y))); return mix(c,A,smoothstep(0.,1.2,min(d.x,d.y))); }`;
const ENDE = '\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n';

/** Kleinteile: Eckfarbe im Nachtlicht plus Eigenleuchten (Attribut gl) */
export function dingMaterial(u, { karte = null, dach = false, seite = THREE.FrontSide, durchsichtig = false, glanz = 0, korn = .14 } = {}) {
  return new THREE.ShaderMaterial({ side: seite, transparent: durchsichtig, depthWrite: !durchsichtig, uniforms: { ...u, uKarte: { value: karte } }, defines: { ...(karte ? { KARTE: 1 } : {}), ...(dach ? { DACH: 1 } : {}), GLANZ: glanz.toFixed(3), KORN: korn.toFixed(3) },
    vertexShader: `attribute vec3 color,gl; varying vec3 vC,vG,vP,vN; varying vec2 vU; void main(){ vC=color; vG=gl; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal;
      #ifdef KARTE
      vU=uv;
      #endif
      gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: `${STUECK}uniform sampler2D uRausch,uKarte; ${NACHT} varying vec3 vC,vG,vP,vN; varying vec2 vU; void main(){
      #ifdef DACH
      aufloesen();
      #endif
      vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 a=vC,g=vG; float al=1.;
      #ifdef KARTE
      vec4 t=texture2D(uKarte,vU); a*=t.rgb; g*=t.rgb; al=t.a; if(al<.02) discard;
      #endif
      vec2 k=abs(n.y)>.6?vP.xz:(abs(n.x)>abs(n.z)?vP.zy:vP.xy); a*=1.+KORN*2.*(texture2D(uRausch,k*.31).r-.5);
      vec3 c=a*nachtlicht(vP,n)+g*uNacht; if(GLANZ>0.){ vec3 v=normalize(cameraPosition-vP); c+=himmel(reflect(-v,n))*GLANZ*(.25+.75*pow(1.-max(dot(n,v),0.),4.)); }
      gl_FragColor=vec4(ferne(c,vP),al);${ENDE}}` });
}

/** Boden: Luftbild, in Augenhöhe mit Pflaster ergänzt */
export function bodenMaterial(u) {
  return new THREE.ShaderMaterial({ uniforms: u, vertexShader: 'varying vec3 vP; void main(){ vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `uniform sampler2D uRausch; ${NACHT} ${LUFT} varying vec3 vP; void main(){ vec3 a=luft(vP.xz); float d=length(cameraPosition-vP);
      float nah=smoothstep(75.,12.,d)*step(-242.,vP.x)*step(vP.x,-86.)*step(abs(vP.z),66.); if(nah>0.){ vec2 q=vP.zx/vec2(.27,.17); q.x+=.5*mod(floor(q.y),2.); vec2 i=floor(q),f=fract(q); float w=fwidth(q.x)+fwidth(q.y),s=smoothstep(.0,.10+w,f.x)*smoothstep(1.,.90-w,f.x)*smoothstep(0.,.14+w,f.y)*smoothstep(1.,.86-w,f.y); float r=fract(sin(dot(i,vec2(12.98,78.23)))*43758.5); a=mix(a,a*(.62+.55*r)*mix(.45,1.12,s),nah*smoothstep(1.1,.25,w)); }
      a*=.86+.28*texture2D(uRausch,vP.xz*.09).r; float ko=texture2D(uRausch,vP.xz*.83).r*.6+texture2D(uRausch,vP.xz*2.7).r*.4; a*=mix(1.,.62+.76*ko,smoothstep(420.,60.,d)*step(-300.,vP.x)); vec3 li=nachtlicht(vec3(vP.x,0.,vP.z),vec3(0.,1.,0.)); vec3 v=normalize(cameraPosition-vP); float s=pow(1.-max(v.y,0.),5.); vec3 c=a*li+(himmel(reflect(-v,vec3(0.,1.,0.)))*.35+lichtkarte(vP.xz-v.xz*4.)*.10)*s*.35; gl_FragColor=vec4(ferne(c,vP),1.);${ENDE}}` });
}
/** Wasserfläche mit Himmel und Lichtstreifen */
export function wasserMaterial(u, zeit) {
  return new THREE.ShaderMaterial({ uniforms: { ...u, uZeit: zeit }, vertexShader: 'varying vec3 vP; void main(){ vP=position; gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uRausch; uniform float uZeit; ${NACHT} varying vec3 vP; void main(){ vec2 k=vP.xz; vec3 n=normalize(vec3((texture2D(uRausch,k*.045+uZeit*.004).r-.5)*.22+(texture2D(uRausch,k*.19-uZeit*.011).r-.5)*.14,1.,(texture2D(uRausch,k.yx*.05-uZeit*.005).r-.5)*.22+(texture2D(uRausch,k.yx*.21+uZeit*.009).r-.5)*.14)); vec3 v=normalize(cameraPosition-vP); float f=.03+.97*pow(1.-max(dot(n,v),0.),5.); vec3 r=reflect(-v,n); vec3 c=vec3(.0025,.0065,.011)+himmel(r)*f*.9;
      float s=texture2D(uRausch,vec2(k.y*.021,k.x*.0021)).r, g=texture2D(uRausch,vec2(k.y*.33,k.x*.13+uZeit*.02)).r; c+=vec3(1.,.62,.28)*smoothstep(.66,.80,s)*smoothstep(.42,.75,g)*.10*(smoothstep(-372.,-306.,vP.x)+smoothstep(-400.,-472.,vP.x)); gl_FragColor=vec4(ferne(c,vP),1.);${ENDE}}` });
}
/** Nasser Stein des Brunnenfelds: spiegelt Lichter und Türme */
export function brunnenMaterial(u, sp) {
  return new THREE.ShaderMaterial({ uniforms: { ...u, uSp: { value: sp ? sp.textur : null }, uSpM: { value: sp ? sp.matrix : new THREE.Matrix4() }, uSpK: { value: 0 } },
    vertexShader: 'uniform mat4 uSpM; varying vec3 vP; varying vec4 vS; void main(){ vP=position; vS=uSpM*vec4(position,1.); gl_Position=projectionMatrix*viewMatrix*vec4(position,1.); }',
    fragmentShader: `uniform sampler2D uRausch,uSp; uniform float uSpK; ${NACHT} varying vec3 vP; varying vec4 vS; const float TX[4]=float[4](-123.40,-136.20,-149.10,-162.60); float rn2(vec2 k){ return texture2D(uRausch,k*.31).r; } void main(){ vec2 k=vP.xz; vec3 v=normalize(cameraPosition-vP); float d=length(cameraPosition-vP);
      vec2 q=k/vec2(.62,.62); vec2 f=abs(fract(q)-.5); float w=max(fwidth(q.x),fwidth(q.y)); float fu=smoothstep(.5-.02-w,.5-.005,max(f.x,f.y))*smoothstep(.9,.2,w); float nass=smoothstep(.30,.58,texture2D(uRausch,k*.031+.2).g*.7+texture2D(uRausch,k*.13).r*.3+.10);
      vec2 g=vec2((k.x+166.9)/3.23,(k.y+8.72)/3.56), gi=floor(g+.5); float du=length((g-gi)*vec2(3.23,3.56)); float duese=(gi.x>-.5&&gi.x<15.5&&gi.y>-.5&&gi.y<5.5)?smoothstep(.13+w*.3,.07,du):0.;
      vec3 a=vec3(.062,.062,.064)*(1.-.45*fu)*(1.15-.45*nass)+vec3(.22)*duese; vec3 li=nachtlicht(vec3(k.x,0.,k.y),vec3(0.,1.,0.)); float fr=.045+.955*pow(1.-max(v.y,0.),4.2);
      vec2 r=(vec2(texture2D(uRausch,k*.11).r,texture2D(uRausch,k*.12+.37).r)-.5)*vec2(.010,.016)*(1.-.6*nass)+(vec2(texture2D(uRausch,k*.55).r,texture2D(uRausch,k*.5+.7).r)-.5)*vec2(.004,.008); vec2 s=vS.xy/vS.w+r*min(1.5,30./d); vec3 sp=vec3(0.),pl=vec3(0.);
      if(uSpK>.001) pl=(texture2D(uSp,s).rgb*2.+texture2D(uSp,s+vec2(0.,.008)).rgb+texture2D(uSp,s-vec2(0.,.008)).rgb+texture2D(uSp,s+vec2(0.,.018)).rgb+texture2D(uSp,s-vec2(0.,.018)).rgb)/6.;
      if(uSpK<.999) { // ohne Spiegelbild (keine Grafikkarte): Strahl gegen Front, Seitenbauten und Medientürme rechnen
        vec3 rd=reflect(-v,vec3(0.,1.,0.)); rd.xz+=r*1.4; rd.y+=(texture2D(uRausch,k*vec2(.55,.10)).r-.5)*.10; sp=himmel(rd)*vec3(.9,.8,.62); float hl=max(length(rd.xz),.05); vec2 o=vP.xz+vec2(16.,0.), e=rd.xz/hl;
        float ts=(25.-vP.z*sign(rd.z))/max(abs(rd.z),.001), ys=ts*rd.y, xs=vP.x+rd.x*ts; float lad=texture2D(uRausch,vec2(xs*.045,.3)).r; sp=mix(sp,mix(vec3(.62,.24,.06)*smoothstep(.30,.62,lad)*1.5,vec3(.030,.034,.042),smoothstep(3.6,5.4,ys)),smoothstep(20.,17.,ys)*smoothstep(-104.,-109.,xs));
        float b=dot(o,e), q2=b*b-dot(o,o)+5184.; if(q2>0.&&b<0.){ float s2=-b-sqrt(q2); vec2 h=o+e*s2; float wi=atan(h.y,-h.x), rn=texture2D(uRausch,vec2(wi*6.,s2*.02)+r*14.).r, y=s2*rd.y/hl, dh=35.-h.y*h.y/486.;
          vec3 f2=mix(vec3(.10,.07,.045),vec3(.40,.30,.19),smoothstep(3.5,5.5,y)); f2=mix(f2,vec3(.74,.43,.15)*(.45+rn),smoothstep(10.,12.5,y)); f2=mix(f2,vec3(.055,.036,.024),smoothstep(23.,25.5,y)); sp=mix(sp,f2,smoothstep(dh+1.5,dh-1.5,y)*(h.x+vP.x>0.?0.:1.)*step(s2,ts*hl+step(-104.,xs)*900.)); }
        for(int i=0;i<4;i++){ float tx=(TX[i]-vP.x)/max(rd.x,.001); vec2 h=vec2(abs(vP.z+rd.z*tx)-11.62,tx*rd.y); if(tx>0.) sp=mix(sp,mix(vec3(.060,.054,.050),vec3(.17,.16,.20)*(.5+rn2(k)),smoothstep(6.,6.6,h.y)*smoothstep(9.9,9.3,h.y)),smoothstep(1.35,1.05,abs(h.x))*smoothstep(10.9,10.3,h.y)); } }
      sp=mix(sp,pl,uSpK);
      vec3 c=a*li+sp*fr*mix(.42,1.05,nass)*(1.-.35*fu)+sp*mix(.012,.05,uSpK); gl_FragColor=vec4(ferne(c,vP),1.);${ENDE}}` });
}

/** Laub aus Blattkarten: Licht von unten scheint durch */
export function blattMaterial(u, karte, zeit) {
  return new THREE.ShaderMaterial({ side: THREE.DoubleSide, alphaToCoverage: true, uniforms: { ...u, uKarte: { value: karte }, uZeit: zeit },
    vertexShader: 'attribute vec3 color; uniform float uZeit; varying vec3 vC,vP,vN; varying vec2 vU; void main(){ vC=color; vU=uv; vec3 p=position; float w=max(p.y,0.)*.006; p.x+=sin(uZeit*1.1+p.z*.8+p.y*.5)*w; p.z+=sin(uZeit*1.4+p.x*.7+p.y*.4)*w; vP=p; vN=normal; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: `uniform sampler2D uRausch,uKarte; ${NACHT} varying vec3 vC,vP,vN; varying vec2 vU; void main(){ vec4 t=texture2D(uKarte,vU); float a=clamp((t.a-.40)/max(fwidth(t.a),.001)+.5,0.,1.); if(a<.04) discard; vec3 n=normalize(vN); vec3 w=lichtkarte(vP.xz+n.xz*1.6),w2=lichtkarte(vP.xz+n.xz*4.5); float y=max(vP.y,0.),f=1./(1.+y*y*.0075); vec3 li=nachtlicht(vP,n)*(.62+.5*max(n.y,0.))+vec3(.05,.075,.10)*max(n.y,0.)+(w*1.75+w2*.95)*f*(1.15-.55*n.y); vec3 c=vC*t.rgb*li*mix(vec3(.62,1.12,1.),vec3(1.),smoothstep(.10,.75,w.r*f)); gl_FragColor=vec4(ferne(c,vP),a);${ENDE}}` });
}

/** Himmel: Kuppel um die Kamera, Wolkenbänder aus dem Rauschen */
export function himmelKuppel(u) {
  const m = new THREE.Mesh(new THREE.SphereGeometry(10, 32, 20), new THREE.ShaderMaterial({ side: THREE.BackSide, depthWrite: false, depthTest: false, uniforms: u,
    vertexShader: 'varying vec3 vD; void main(){ vD=position; vec4 p=projectionMatrix*vec4(mat3(viewMatrix)*position,1.); gl_Position=p.xyww; }',
    fragmentShader: `uniform sampler2D uRausch; ${NACHT} varying vec3 vD; float wn(vec2 q){ return texture2D(uRausch,q).g*.50+texture2D(uRausch,q*2.13+.37).g*.25+texture2D(uRausch,q*4.7+.11).r*.25; }
      void main(){ vec3 d=normalize(vD); float h=max(d.y,0.); vec3 c=himmel(d); vec2 q=d.xz/(h+.13); q=vec2(q.x*.021+q.y*.010+.13,q.y*.040-q.x*.009+.52); vec2 w0=vec2(wn(q*1.3+.2),wn(q*1.3+.7))-.5; q+=w0*mix(.075,.022,smoothstep(.15,.6,h)); float n=wn(q),e=wn(q*3.1+w0*.3)*.6+texture2D(uRausch,q*13.).r*.4; n+=(e-.5)*mix(.18,.07,smoothstep(.15,.6,h));
      float w=smoothstep(.44,.64,n)*smoothstep(.008,.09,h)*mix(1.,.62,smoothstep(.3,.8,h)),kante=smoothstep(.09,.0,abs(n-.46)); vec3 dunkel=vec3(.0003,.0125,.052)+vec3(.0006,.013,.034)*smoothstep(.62,.40,e)+vec3(.010,.012,.016)*exp(-h*13.);
      c*=1.05+.50*smoothstep(.45,.27,n)*smoothstep(.03,.25,h); c=mix(c,dunkel,w*.90); c+=vec3(.0015,.022,.040)*kante*smoothstep(.02,.12,h)*.26; if(d.y<0.) c=mix(c,vec3(.003,.022,.055),min(1.,-d.y*14.));
      c+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)*.0025; gl_FragColor=vec4(c,1.);${ENDE}}` })); m.frustumCulled = false; m.renderOrder = -100; return m;
}

/* ---------- Fassaden ---------- */
export const ART = { haus: 0, hotel: 1, kino: 2, buero: 3, musik: 4, turm: 5, mall: 6, park: 7, glas: 8, stein: 9, treppe: 9, kubus: 11, ring: 12, hof: 13, oben: 14, blende: 15, dachhaut: 16, steinband: 17, schnitt: 18, fluegel: 19, ecke: 20 };
export const RASTER = { haus: 2.8, hotel: 2.36, kino: 1.2, buero: 4.9, musik: .92, turm: 1.36, mall: 2.4, park: 2.5, glas: 1.5 };
/** Innenräume hinter Glas: obere Hälfte 8 Läden (je 4,8 x 4,1 m), untere Hälfte 16 Zimmer */
const innenBild = () => leinwand(2048, 512, (x) => { const r = zufall('laden'), wahl = (a) => a[Math.floor(r() * a.length)];
  const N = [['CAFÉ', '#ffe9c4'], ['BURGER', '#ff5a3c'], ['BAR', '#ff3f6e'], ['PIZZA', '#ffb23c'], ['KIOSK', '#5ee08a'], ['SUSHI', '#ff4a4a'], ['BISTRO', '#ffe3a8'], ['GRILL', '#ff8a2c']];
  const mensch = (a, y, g, c) => { x.fillStyle = c; x.beginPath(); x.ellipse(a, y - g * .92, g * .062, g * .078, 0, 0, 7); x.fill(); x.beginPath(); x.roundRect(a - g * .125, y - g * .83, g * .25, g * .5, g * .07); x.fill(); x.fillRect(a - g * .1, y - g * .42, g * .08, g * .42); x.fillRect(a + g * .02, y - g * .42, g * .08, g * .42); };
  N.forEach(([wort, c], i) => { const X = i * 256, m = 256 / 4.8, Y = (y) => 256 - y * 256 / 4.1; x.save(); x.beginPath(); x.rect(X, 0, 256, 256); x.clip(); const g = x.createLinearGradient(0, Y(3.2), 0, Y(0)); const T = wahl([['#ffdf9e', '#d08a3c', '#6d3f1c'], ['#fff0cf', '#e0b06a', '#7c5630'], ['#ffd08a', '#b9682c', '#4d2814']]); g.addColorStop(0, T[0]); g.addColorStop(.45, T[1]); g.addColorStop(1, T[2]); x.fillStyle = g; x.fillRect(X, 0, 256, 256);
    x.fillStyle = 'rgba(40,20,10,.55)'; x.fillRect(X, Y(1.12), 256, 6); for (let k = 0; k < 3; k++) { const y = Y(1.55 + k * .42); x.fillStyle = 'rgba(60,30,14,.6)'; x.fillRect(X + 20, y, 216, 3); for (let a = X + 22; a < X + 232; a += 5 + r() * 6) { x.fillStyle = `hsla(${wahl([8, 28, 42, 100, 200])},${40 + r() * 40}%,${30 + r() * 45}%,.9)`; const h = 6 + r() * 12; x.fillRect(a, y - h, 3 + r() * 3, h); } }
    for (let k = 0; k < 5; k++) { const a = X + 26 + k * 51, y = Y(2.62 - (k % 2) * .16), q = x.createRadialGradient(a, y, 1, a, y, 30); q.addColorStop(0, 'rgba(255,250,225,1)'); q.addColorStop(.18, 'rgba(255,226,150,.75)'); q.addColorStop(1, 'rgba(255,190,90,0)'); x.fillStyle = q; x.fillRect(a - 30, y - 30, 60, 60); }
    for (let k = 0; k < 7; k++) mensch(X + 14 + r() * 228, Y(-.02) - r() * 10, (1.62 + r() * .22) * 256 / 4.1, wahl(['#1c1310', '#2a1c18', '#171a26', '#40201c', '#2b2a30'])); x.fillStyle = '#2a1a10'; for (let k = 0; k < 4; k++) { const a = X + 20 + k * 62; x.fillRect(a, Y(.74), 40, 4); x.fillRect(a + 18, Y(.74), 4, 48); }
    x.fillStyle = '#121212'; x.fillRect(X, Y(3.2), 256, 7); x.fillRect(X, Y(.1), 256, 8); for (const k of [0, 1.2, 2.4, 3.6, 4.8]) x.fillRect(X + k * m - 3, Y(3.2), 6, 256); x.fillRect(X + 1.8 * m - 2, Y(2.3), 4, 200); x.fillRect(X + 1.2 * m, Y(2.32), 1.2 * m, 4); x.fillStyle = '#15130f'; x.fillRect(X, 0, 256, Y(3.2)); x.font = '700 40px "Barlow Condensed", sans-serif'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = c; x.fillText(wort, X + 128, 29); x.restore(); });
  for (let i = 0; i < 16; i++) { const X = i * 128, y0 = 256; x.save(); x.beginPath(); x.rect(X, y0, 128, 256); x.clip(); const T = wahl([['#ffd593', '#c88538', '#6b4018'], ['#ffe6b8', '#d9a55c', '#8a5a2a'], ['#ffc67a', '#b06a2a', '#4f2b12'], ['#fff3d8', '#e2c48e', '#97774a']]), g = x.createLinearGradient(0, y0, 0, 512); g.addColorStop(0, T[0]); g.addColorStop(.5, T[1]); g.addColorStop(1, T[2]); x.fillStyle = g; x.fillRect(X, y0, 128, 256); const lx = X + 24 + r() * 80, ly = y0 + 50 + r() * 70, q = x.createRadialGradient(lx, ly, 2, lx, ly, 80); q.addColorStop(0, 'rgba(255,248,220,.95)'); q.addColorStop(.3, 'rgba(255,220,150,.5)'); q.addColorStop(1, 'rgba(255,190,100,0)'); x.fillStyle = q; x.fillRect(X, y0, 128, 256);
    x.fillStyle = 'rgba(50,26,12,.75)'; const h = 40 + r() * 50; x.fillRect(X + r() * 40, 512 - h, 50 + r() * 40, h); if (r() < .4) { x.fillStyle = 'rgba(60,32,16,.5)'; x.fillRect(X + 60 + r() * 30, y0 + 80, 26, 34); } if (r() < .3) mensch(X + 40 + r() * 50, 520, 190, 'rgba(30,18,14,.9)'); const v = r(); if (v < .75) { for (const [a, b] of [[0, 16 + r() * 26], [128 - 14 - r() * 26, 128]]) for (let k = a; k < b; k += 5) { x.fillStyle = k % 2 < 1 ? 'rgba(255,236,196,.8)' : 'rgba(214,170,110,.85)'; x.fillRect(X + k, y0, 5, 256); } } if (v > .8) { x.fillStyle = 'rgba(245,215,160,.92)'; x.fillRect(X, y0, 128, 60 + r() * 130); } x.restore(); }
});
/** Fassaden je Art (Attribut info: Art, Startwert, Höhe, Zellenbreite); waagerechte Flächen zeigen das Luftbild */
let innenKarte = null;
export function fassadenMaterial(u, { dach = false } = {}) {
  innenKarte = innenKarte || innenBild();
  return new THREE.ShaderMaterial({ uniforms: { ...u, uInnen: { value: innenKarte } }, side: THREE.DoubleSide, defines: dach ? { DACH: 1 } : {},
    vertexShader: 'attribute vec4 info; varying vec3 vP,vN; varying vec2 vU; varying float vY; flat varying vec4 vI; void main(){ vU=uv; vI=info; vY=position.y; vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=mat3(modelMatrix)*normal; gl_Position=projectionMatrix*viewMatrix*w; }',
    fragmentShader: `${STUECK}uniform sampler2D uRausch,uInnen; ${NACHT} ${LUFT} varying vec3 vP,vN; varying vec2 vU; varying float vY; flat varying vec4 vI;
      float h1(vec3 p){ p=fract(p*vec3(.1031,.1030,.0973)); p+=dot(p,p.yxz+33.33); return fract((p.x+p.y)*p.z); }
      float kas(float x,float a,float b,float w){ return smoothstep(a-w,a+w,x)*(1.-smoothstep(b-w,b+w,x)); }
      float fuge(float q,float b,float w){ return smoothstep(.5-b-w*.7,.5,abs(fract(q)-.5))*smoothstep(1.1,.25,w); }
      vec3 zimmer(vec2 q,float r,vec2 k){ vec2 s=vec2(1./16.,.5); return textureGrad(uInnen,vec2((floor(r*15.99)+clamp(q.x,.03,.97))*s.x,clamp(q.y,.02,.98)*s.y),dFdx(k)*s,dFdy(k)*s).rgb; }
      vec3 laden(vec2 q,float r,vec2 k){ vec2 s=vec2(1./8.,.5); return textureGrad(uInnen,vec2((floor(r*7.99)+clamp(q.x,.01,.99))*s.x,.5+clamp(q.y,.01,.99)*s.y),dFdx(k)*s,dFdy(k)*s).rgb; }
      void ziegel(vec2 q,float b,float h,out float j,out float st){ q.x+=.5*mod(floor(q.y),2.); vec2 f=abs(fract(q)-.5); float w=max(fwidth(q.x),fwidth(q.y)); w=min(w,2.); j=max(smoothstep(.5-b-w*.7,.5,f.x),smoothstep(.5-h-w*.7,.5,f.y))*smoothstep(.9,.25,w); st=mix(h1(vec3(floor(q),3.)),.5,smoothstep(.5,1.4,w)); }
      void main(){
        #ifdef DACH
        aufloesen();
        #endif
        float A=vI.x,S=vI.y,H=vI.z,Z=vI.w,y=vY; vec3 n=normalize(vN),v=normalize(cameraPosition-vP); if(dot(n,v)<0.) n=-n; vec3 li=nachtlicht(vP,n),c; vec3 sp=himmel(reflect(-v,n)); float fr=.05+.95*pow(1.-max(dot(n,v),0.),4.);
        if(A>17.5&&A<18.5){ // Schnittfläche der geöffneten Arena
          vec2 q=vP.xz; float s=smoothstep(.40,.50,abs(fract((q.x+q.y)*.42)-.5)); c=vec3(.020,.026,.040)+vec3(.030,.038,.056)*s*smoothstep(.9,.2,fwidth(q.x+q.y)); gl_FragColor=vec4(c*1.3,1.);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
          return; }
        if(A>15.5&&A<16.5){ // Dachhaut: helle Bahnen in Längsrichtung
          float q=vP.z/.62,s=fuge(q,.08,fwidth(q)); float g=smoothstep(.10+fwidth(vP.z),.03,abs(abs(vP.z)-16.2)); float r=texture2D(uRausch,vP.xz*vec2(.012,.05)).r; c=vec3(.46,.465,.46)*(.80+.34*r)*(1.-.30*s)*(1.-.35*g)*li; }
        else if(n.y>.55){ vec3 a=luft(vP.xz); a=mix(a,vec3(dot(a,vec3(.33))),.45); a=mix(a,vec3(.17,.18,.19),.42*step(6.,y)); if(length(vP.xz)>330.) a*=.75+1.1*fract(S*13.7); c=a*li*(A<.5?1.05:1.15)+a*vec3(.012); }
        else {
          float t=abs(n.x)>.5?vP.z:vP.x,wt=min(fwidth(t),4.),wx=min(fwidth(vU.x),4.)*.7+.004,wm=min(fwidth(y),9.)*.7+.004,xx=vU.x,fern=smoothstep(260.,760.,length(vP.xz-vec2(-90.,0.)));
          float gh=3.1,y0=0.,a=.24,b=.76,k0=.28,k1=.80,pl=.22,hell=1.; vec3 wand=vec3(.16,.14,.13),ton=vec3(1.),zus=vec3(0.); bool fen=true; float glas=0.;
          if(A<.5){ float s=fract(S*7.13); wand=s<.35?vec3(.20,.15,.12):s<.6?vec3(.30,.28,.25):s<.85?vec3(.17,.17,.18):vec3(.24,.19,.14); if(fract(S*3.7)<.3){ a=.06; b=.94; } if(fract(S*5.1)<.28) ton=vec3(.86,1.,1.3); pl=mix(pl,.13,fern); hell=mix(.85,.42,fern); zus+=wand*vec3(1.25,.70,.26)*exp(-y*.20)*(.35+.9*texture2D(uRausch,vec2(t*.011,S)).r)*mix(.55,1.,fern); wand*=mix(1.,1.35,fern); }
          else if(A<1.5){ gh=2.86; y0=4.3; a=.17; b=.52; k0=.13; k1=.84; pl=abs(n.x)>.5?.11:.40; wand=vec3(.150,.128,.120); hell=.80; if(abs(n.z)>.5) ton=vec3(1.1,.86,.52); }
          else if(A<2.5){ fen=false; float p=mix(h1(vec3(floor(xx),floor(y/2.9),4.)),.5,smoothstep(.7,1.6,wx)); wand=vec3(.235,.245,.26)*(.68+.55*p); wand*=1.-.40*fuge(xx,.02,wx*1.4); wand*=1.-.32*fuge(y/5.8,.02,wm*.2); float str=kas(fract(vP.x*.0588+.1),.5-.008,.5+.008,fwidth(vP.x)*.0588*.7+.001)*step(8.,y)*step(y,21.)*step(abs(n.x),.5); zus+=vec3(1.9,1.0,.34)*str+wand*vec3(.10,.085,.06); }
          else if(A<3.5){ gh=2.86; y0=4.3; a=abs(n.x)>.5?.16:.14; b=1.-a; k0=.13; k1=.86; pl=.13; hell=.80; wand=vec3(.125,.108,.102); float g=kas(fract(xx+.5),.5-.014,.5+.014,wx); zus+=vec3(2.5,1.30,.34)*g*kas(y,H-6.6,H-1.1,wm)*step(H,27.); }
          else if(A<4.5){ fen=false; wand=vec3(.40,.405,.40); float z=y-5.; if(n.z<-.5&&y>5.){ if(vP.x<-123.){ float s=fract(z/5.5),la=pow(1.-abs(fract(xx)-.5)*2.,2.6); la=mix(la,.29,smoothstep(.22,.62,wx)); float rw=step(z,16.5)*kas(s,.10,.92,wm*.2); zus+=vec3(.03,1.0,.27)*(la*1.75+.04)*rw*(.10+1.35*pow(s,1.7))+vec3(.135,.140,.080)*rw; wand*=.55+.5*la; } else if(vP.x<-111.5){ gh=5.5; y0=5.; } } if(n.x>.5||n.z>.5) wand*=.8+.35*mix(h1(vec3(floor(xx),floor(y/5.),2.)),.5,smoothstep(.7,1.6,wx)); wand*=1.-.3*fuge(xx*.33,.02,wx*.5); zus+=wand*vec3(.10,.10,.09); }
          else if(A<5.5){ // Stream Tower: Geschosse paarweise in hellen Rahmen, dazwischen Glas mit Deckenlicht
            fen=false; float Y=y-3.6,e2=floor(Y/3.93),ey=fract(Y/3.93),gy=fract(Y/7.86),wy=wm/3.93,q=t/1.36,w=min(fwidth(q),4.)*.7+.004,ix=floor(q),fx=fract(q),fl=h1(vec3(e2,7.,1.)),p=fl<.24?.04:fl<.48?.34:.80,r=h1(vec3(floor(ix*.5),e2,2.)),r2=h1(vec3(ix,e2,5.));
            float an=step(r,p),pane=mix(kas(fx,.05,.73,w),.62,smoothstep(.7,1.6,w)),de=smoothstep(.30,.92,ey); vec3 inn=mix(mix(vec3(.46,.48,.38),vec3(.62,.52,.34),step(.55,r2)),vec3(.70,.58,.10),step(.95,r2))*(.12+1.05*de*de)*(.22+1.05*r2*r2)+vec3(1.1,1.08,.95)*kas(ey,.80,.86,wy)*step(.4,r2); inn*=1.-.6*step(ey,.30+.22*r2);
            vec3 du=vec3(.013,.017,.018)+sp*fr*vec3(1.6,1.0,.62)+vec3(.013,.019,.020)*(1.-kas(fx,.05,.73,w)*.5); c=mix(du,inn,an*pane); c=mix(c,vec3(.05,.055,.06),kas(ey,-.1,.07,wy)); float ra=1.-smoothstep(.115-wy*.5,.115+wy*.5,gy); wand=vec3(.52,.54,.55); c=mix(c,wand*(li*vec3(1.05,.92,.66)+vec3(.045,.046,.044)),ra); zus=vec3(0.); wand=vec3(-1.); }
          else if(A<6.5){ fen=false; wand=y<6.2?vec3(.12):y<11.5?vec3(.42,.42,.43)*(.72+.28*step(.5,fract(y*1.6))):y<15.?vec3(.20,.035,.040):vec3(.36,.355,.35)*(.75+.25*step(.5,fract(y*.9))); zus+=vec3(.5,.4,.25)*kas(y,3.,5.,wm)*smoothstep(.45,.6,texture2D(uRausch,vec2(t*.013,.3)).r); }
          else if(A<7.5){ fen=false; float s=fract(y/2.85),o=kas(s,.42,.93,wm*.35),p2=step(.10,abs(fract(xx*.5)-.5)); wand=mix(vec3(.30,.30,.29),vec3(.05),o); zus+=vec3(.42,.36,.22)*o*p2*(.35+.65*texture2D(uRausch,vec2(t*.013,floor(y/2.85)*.3)).r)*step(y,H-1.)*.8; }
          else if(A<8.5){ gh=3.9; a=.03; b=.97; k0=.05; k1=.97; pl=.035; hell=.5; wand=vec3(.05,.075,.095); glas=.85; zus+=vec3(1.7,.85,.25)*(kas(y,57.5,58.3,wm)+kas(y,91.5,92.3,wm)+kas(y,122.5,123.,wm)*.6); }
          else if(A<9.5){ fen=false; float j,st; ziegel(vec2(t/1.25,y/.625),.018,.034,j,st); wand=vec3(.60,.55,.485)*(.90+.18*st)*(1.-.28*j); zus+=wand*vec3(.95,.66,.38)*.36*exp(-max(y-3.,0.)*.12); if(y>23.3) zus+=wand*vec3(.95,.55,.22)*.75*smoothstep(27.4,23.4,y); }
          else if(A<11.5){ fen=false; wand=vec3(.050,.052,.056)*(1.+.6*fuge(t*.55,.02,wt*.5)); glas=.12; }
          else if(A<12.5){ fen=false; wand=vec3(.24,.24,.235); float g=kas(y,3.2,4.9,wm)+kas(y,6.2,8.0,wm)+kas(y,9.4,11.2,wm),p=step(.06,abs(fract(t*.42)-.5)); wand=mix(wand,vec3(.03,.04,.045),g); zus+=vec3(.52,.50,.33)*g*p*(.25+.75*texture2D(uRausch,vec2(t*.02,floor(y/3.)*.21)).r); }
          else if(A<13.5){ fen=false; wand=vec3(.33,.33,.32)*(1.-.25*fuge(t*.8,.04,wt*.8)); }
          else if(A<14.5){ fen=false; wand=vec3(.045,.046,.050)*(1.+.9*fuge(t*1.7,.05,wt*1.7)); glas=.10; zus+=vec3(1.4,1.25,1.)*kas(y,H-2.1,H-1.9,wm)*.4; }
          else if(A<15.5){ // Blende der Dachlinse: bronzefarbene Kassetten, von unten angestrahlt
            fen=false; float w=min(fwidth(vU.x),4.),p=mix(h1(vec3(floor(vU.x/1.3),floor((y-26.)/1.55),5.)),.5,smoothstep(.8,2.4,w)); float f=fuge(vU.x/1.3,.03,w/1.3),fh=fuge((y-26.)/1.55,.03,min(fwidth(y),3.)/1.55),gr=fuge(vU.x/13.,.006,w/13.); wand=vec3(.060,.050,.043)*(.92+.16*p)*(1.-.30*max(f,fh))*(1.-.45*gr); float up=y-26.4,li2=.66+.34*cos(vU.x*.105); zus+=vec3(.205,.108,.046)*(.92+.16*p)*(.42+.80*exp(-pow((up-1.6)*.30,2.)))*li2*(1.-.28*max(f,fh))*(1.-.5*gr); glas=.05; }
          else if(A<17.5){ // Steinband, von der Lichtleiste auf dem Vordach angestrahlt
            fen=false; float j,st,g=y-4.6; ziegel(vec2(vU.x/1.28,(y-4.7)/.63),.014,.028,j,st); wand=vec3(.60,.575,.545)*(.93+.12*st)*(1.-.22*j); float bg=.66+.34*cos(vU.x*1.1424); zus+=wand*(vec3(1.5,.80,.28)*exp(-g*1.25)*bg*1.25+vec3(.10,.17,.235)*(.72+.28*exp(-g*.30))); }
          else if(A>19.5){ // Glasecke des Kinos: Foyers mit Treppe, Leuchtbildern und Lampen
            fen=false; float fy=(y-.2)/5.05,e=floor(fy),qy=fract(fy),wq=min(fwidth(fy),2.)*.7+.004; float g=kas(fract(xx),.035,.965,wx)*kas(qy,.07,.90,wq)*step(.9,y),s3=fuge(qy*4.,.02,min(fwidth(fy)*4.,4.));
            float m=texture2D(uRausch,vec2(t*.043+e*.31,y*.05)).r,m2=texture2D(uRausch,vec2(t*.26,y*.33+e*.17)).r; vec3 tn=e<.5?vec3(1.15,.68,.22):e<1.5?vec3(.22,.13,.055):e<2.5?vec3(.60,.36,.12):e<3.5?vec3(.42,.24,.09):vec3(.34,.17,.08);
            vec3 inn=tn*(.35+.55*m+.55*smoothstep(.45,.9,qy))*(.55+.9*m2); vec2 pq=vec2(t/1.55+e*.4,(y-1.4-e*5.05)/2.7); vec2 pi2=floor(pq),pf=fract(pq); float r=h1(vec3(pi2.x,e,3.)),po=step(e>2.5?.35:.72,r)*kas(pf.x,.10,.90,.03)*kas(pf.y,.05,.95,.02)*step(0.,pq.y)*step(pq.y,1.)*step(.5,e); vec3 pc=.5+.5*cos(6.283*(h1(vec3(pi2.x,e,8.))+vec3(0.,.33,.67))); pc=mix(vec3(dot(pc,vec3(.33))),pc,.75)*(.25+.9*texture2D(uRausch,pq*vec2(.21,.33)+r*7.).r); inn=mix(inn,pc*vec3(.62,.40,.30)*(e>2.5?1.25:.6),po);
            float tr=abs(qy*5.05-1.-abs(mod(t+e*5.05,10.1)-5.05)*.72); inn=mix(inn,vec3(.02),smoothstep(.34,.20,tr)*.8*step(e,3.5));
            wand=mix(vec3(.040,.045,.05),vec3(.015),g); zus+=inn*g*(1.-.45*s3); glas=.45; }
          else { fen=false; wand=vec3(.05,.06,.065); float q=t/1.02; float g=kas(fract(q),.05,.95,min(fwidth(q),2.)*.7+.004)*kas(fract(y/1.36),.05,.95,wm*.8),et=floor((y-4.)/4.1); wand=mix(vec3(.30,.31,.31),wand,g); zus+=vec3(.50,.60,.42)*g*(.22+.60*texture2D(uRausch,vec2(t*.031,et*.37)).r)*(.55+.6*fract((y-4.)/4.1)); glas=.35; }
          if(wand.r>=0.) c=wand*li;
          if(A<1.5||(A>2.5&&A<3.5)){ float zi=smoothstep(.40,.5,abs(fract(y*13.)-.5))*smoothstep(.8,.2,wm*13.); c*=(1.-.25*zi*step(.5,A))*(.86+.28*texture2D(uRausch,vec2(t,y)*.17).r); }
          if((A>.5&&A<1.5||A>2.5&&A<3.5)&&H>28.&&y>25.6){ // Glasgeschoss auf den beiden Kopfbauten: links Bar in Rot, rechts nur wenige Lampen
            fen=false; float q=t/1.9,g=kas(fract(q),.03,.97,min(fwidth(q),2.)*.7+.003)*kas(y,25.8,29.0,wm),m=texture2D(uRausch,vec2(t*.16,y*.21)).r,m2=texture2D(uRausch,vec2(t*.055,.3)).g; float se=A<1.5&&n.z>.5?1.:0.; vec2 lq=vec2(t/4.8,(y-25.6)/3.7); vec3 la2=laden(vec2(fract(lq.x),lq.y*.74),h1(vec3(floor(lq.x),2.,S*7.)),lq*vec2(1.,.74)); la2=la2*la2; float pk=A<1.5&&n.x<-.5?smoothstep(-33.5,-31.,vP.z)*smoothstep(-26.8,-29.5,vP.z):0.;
            vec3 in2=A<1.5?mix(la2*vec3(.20,.10,.06)+vec3(.010,.007,.007),la2*vec3(1.1,.16,.30)+vec3(.07,.006,.022),pk):la2*vec3(.045,.034,.022)+vec3(.007,.008,.010); in2=mix(in2,la2*vec3(.95,.62,.26)+vec3(.09,.055,.022),se); { float lz=h1(vec3(floor(lq.x*2.+.3),5.,S*11.)); in2+=vec3(2.,1.25,.6)*step(.62,lz)*smoothstep(.018+.6*fwidth(lq.x),.0,length((vec2(fract(lq.x*2.+.3)-.3-.4*fract(lz*9.),(lq.y-.38-.3*fract(lz*23.))*1.55))*.5))*(A<1.5?1.:.35); }
            c=mix(vec3(.10,.105,.11)*li,in2+sp*fr*.8,g); }
          if(fen&&y>y0){ float fy=(y-y0)/gh,wy=min(fwidth(fy),4.)*.7+.004,ix=floor(xx),iy=floor(fy),qx=fract(xx),qy=fract(fy),voll=smoothstep(.40,1.1,max(min(fwidth(xx),4.),wy)),m=kas(qx,a,b,wx)*kas(qy,k0,k1,wy),r=h1(vec3(ix,iy,S*91.+floor(n.x*3.)+floor(n.z*2.)*5.)),r2=h1(vec3(ix,iy,S*17.+3.)); if(iy*gh+y0+gh>H+.6) m*=0.;
            vec2 q=vec2((qx-a)/(b-a),(qy-k0)/(k1-k0)),kk=vec2(xx/(b-a),fy/(k1-k0)); if(A>2.5&&A<3.5){ q.x=fract(q.x*2.); kk.x*=2.; r2=fract(r2+floor((qx-a)/(b-a)*2.)*.37); } vec3 inn=zimmer(q,r2,kk)*ton*hell*(.55+.75*fract(r2*7.7)),du=vec3(.008,.010,.014)+sp*fr*(1.+glas*1.5)+himmel(vec3(0.,.3,0.))*.14*glas; vec3 fe=mix(du,inn,step(1.-pl,r));
            if(A>2.5&&A<3.5){ float ss=smoothstep(.030+wx,.012,abs((qx-a)/(b-a)-.5)); fe*=1.-.85*ss; } vec3 mittel=mix(c,mix(du,vec3(.62,.36,.14)*ton*hell,pl),(b-a)*(k1-k0)); c=mix(mix(c,fe,m),mittel,voll);
            if(A>.5&&A<1.5){ float la=kas(qx,.54,.80,wx)*kas(qy,k0,k1,wy)*(1.-voll); c=mix(c,vec3(.34,.33,.33)*li,la*.85); float led=step(abs(n.x)>.5?(vP.x<-230.&&vP.z>-42.?.77:.93):.78,h1(vec3(ix,iy,S*5.+9.)))*kas(qx,.55,.66,wx)*kas(qy,.10,.88,wy); c+=vec3(2.6,1.28,.36)*led*(1.-voll*.5); } }
          if(vP.x<-108.&&vP.x>-240.&&abs(vP.z)<82.&&A>.5&&A<4.5&&y<4.12&&(n.x<-.5||(n.z*vP.z<0.&&abs(vP.z)<48.))){ // Erdgeschoss mit Läden und Lokalen
            float q=t/4.8,id=floor(q),r=h1(vec3(id,1.,S*3.+floor(n.x)+2.)),r3=h1(vec3(id,4.,S*5.+floor(n.x)+2.)),str=n.x<-.5?1.:0.; vec2 k=vec2(q,y/4.1); float fl=n.z<-.5?1.-fract(q):fract(q); vec3 l=laden(vec2(fl,clamp(y,0.,4.1)/4.1),r,k); float hell2=r3<mix(.10,.16,str)?.07:r3<mix(.34,.40,str)?.45:1.; float schild=step(3.2,y)*step(.34,fract(r3*7.7)); vec3 lb=l*l*vec3(1.4,1.08,.70)*3.*hell2+vec3(.10,.055,.020)*hell2; lb=mix(lb,l*l*2.6*schild+vec3(.010),step(3.2,y)); float rand=kas(fract(q),.055,.945,min(fwidth(q),1.)*.6+.002)*step(.02,y); c=mix(vec3(.30,.27,.24)*li,lb,rand); }
          c+=zus*uNacht; if(glas>0.&&!fen) c+=sp*fr*glas;
        }
        gl_FragColor=vec4(ferne(c,vP),1.);${ENDE}}` });
}

/** Lichtkarte malen: (x,z,Radius,Farbe,Stärke) in Metern */
export function malLichtkarte(malen) {
  const W = 1024, H = Math.round(W * LICHTR[3] / LICHTR[2]), k = W / LICHTR[2];
  const t = leinwand(W, H, (x) => { x.fillStyle = '#000'; x.fillRect(0, 0, W, H); const X = (a) => (a - LICHTR[0]) * k, Z = (b) => (b - LICHTR[1]) * k;
    const fleck = (a, b, r, [cr, cg, cb], s = 1, art = 'lighter') => { x.globalCompositeOperation = art; const g = x.createRadialGradient(X(a), Z(b), 0, X(a), Z(b), r * k), f = (q) => (art === 'lighter' ? `rgb(${cr * s * q * .753 | 0},${cg * s * q * .753 | 0},${cb * s * q * .753 | 0})` : `rgba(${cr},${cg},${cb},${s * q})`); g.addColorStop(0, f(1)); g.addColorStop(.25, f(.72)); g.addColorStop(.5, f(.36)); g.addColorStop(.75, f(.11)); g.addColorStop(1, f(0)); x.fillStyle = g; x.fillRect(X(a - r), Z(b - r), 2 * r * k, 2 * r * k); };
    malen(fleck, (a, b, r, s) => fleck(a, b, r, [0, 0, 0], s, 'source-over')); x.globalCompositeOperation = 'source-over'; }, { srgb: false });
  t.flipY = false; t.wrapS = t.wrapT = THREE.ClampToEdgeWrapping; t.generateMipmaps = false; t.minFilter = THREE.LinearFilter; return t;
}
