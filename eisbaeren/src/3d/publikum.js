// Zuschauer und Sitze. Ferne Zuschauer sind Bildkarten aus einem beim Start gerenderten Atlas, nahe sind echte 3D-Körper.
import * as THREE from 'three';
import { zufall } from '../arena-plan.js';
import { C, V, HALLENLICHT, leinwand, SCHRIFT, Sammler, klemm } from './grund.js';
import { NACHT } from './nacht.js';

/* ---------- Figuren lesen (werkzeuge/figuren.mjs) ---------- */
export function leseFiguren(b64) {
  const roh = Uint8Array.from(atob(b64), (c) => c.charCodeAt(0)), sicht = new DataView(roh.buffer), l = sicht.getUint32(0, true), kopf = JSON.parse(new TextDecoder().decode(roh.subarray(4, 4 + l))); let o = 4 + l; const F = {};
  for (const [n, nv, ni, kx, ky, kz] of kopf) {
    const P = new Float32Array(nv * 3), N = new Float32Array(nv * 3), T = new Float32Array(nv * 2), I = new Uint16Array(ni);
    for (let i = 0; i < nv; i++) { const q = o + i * 12; for (let k = 0; k < 3; k++) { P[i * 3 + k] = sicht.getInt16(q + k * 2, true) / 8000; N[i * 3 + k] = sicht.getInt8(q + 6 + k) / 127; } T[i * 2] = sicht.getUint8(q + 9) / 255; T[i * 2 + 1] = sicht.getUint8(q + 10); }
    o += nv * 12; for (let i = 0; i < ni; i++) I[i] = sicht.getUint16(o + i * 2, true); o += ni * 2;
    F[n] = { P: new THREE.BufferAttribute(P, 3), N: new THREE.BufferAttribute(N, 3), T: new THREE.BufferAttribute(T, 2), I: new THREE.BufferAttribute(I, 1), kopf: [kx, ky, kz] };
  } return F;
}
// Körper und Kopf je Spielart. Die ersten acht sitzen, die übrigen stehen.
export const ARTEN = [['s0', 'kurz'], ['s0', 'lang'], ['s1', 'muetze'], ['s2', 'kappe'], ['s3', 'kurz'], ['s1', 'glatze'], ['s3', 'muetze'], ['s2', 'dutt'], ['t0', 'kurz'], ['t0', 'muetze'], ['t1', 'kappe'], ['t2', 'muetze'], ['t3', 'lang'], ['t1', 'kurz']];
const SITZEN = 8, SPALTEN = 21, ZEILEN = 16, HOEHEN = [.09, .52, .96];
const HS = 1.92, YS = .72, HT = 2.2, YT = 1.05; // Ausschnitt je Kachel: Höhe und Mitte, sitzend und stehend

function atlas(renderer, F, gross) {
  const B = gross ? 2048 : 1024, rt = new THREE.WebGLRenderTarget(B, B, { count: 2, samples: 4, depthBuffer: true, generateMipmaps: true, minFilter: THREE.LinearMipmapLinearFilter, magFilter: THREE.LinearFilter, colorSpace: THREE.NoColorSpace });
  const sz = new THREE.Scene(), cam = new THREE.Camera(), mat = new THREE.RawShaderMaterial({ glslVersion: THREE.GLSL3, side: THREE.DoubleSide,
    vertexShader: `in vec3 position,normal; in vec2 teil; in vec4 iS; in vec4 iK; out vec3 vN; out vec2 vQ; out float vA; flat out float vT; uniform vec2 uR; void main(){ // iS: Spalte, Zeile, Azimut, Höhenwinkel; iK: Kopfversatz, Bildhöhe
      vec3 p=position+iK.xyz; float a=iS.z,e=iS.w; vec3 d=vec3(sin(a)*cos(e),sin(e),cos(a)*cos(e)),r=vec3(cos(a),0.,-sin(a)),u=cross(d,r); float h=abs(iK.w); p.y-=iK.w<0.?${YT}:${YS};
      vec2 q=vec2(dot(p,r)/(h*.75),dot(p,u)/h)+.5; vQ=q; q=(iS.xy+q)/uR; gl_Position=vec4(q*2.-1.,-dot(p,d)*.3,1.); vN=normal; vA=teil.x; vT=teil.y; }`,
    fragmentShader: `precision highp float; in vec3 vN; in vec2 vQ; in float vA; flat in float vT; layout(location=0) out vec4 A; layout(location=1) out vec4 Bb; void main(){ if(vQ.x<.006||vQ.x>.994||vQ.y<.006||vQ.y>.994) discard; vec3 n=normalize(vN); float v=max(dot(n,normalize(vec3(0.,-.12,1.))),0.); float o=max(n.y*.8+.2,0.);
      A=vec4(v*vA,o*vA,vA*(.35+.65*(.5+.5*n.z)),1.); float t=floor(vT+.5); Bb=t<.5?vec4(1.,0.,0.,0.):t<1.5?vec4(0.,1.,0.,0.):t<2.5?vec4(0.,0.,1.,0.):t<3.5?vec4(0.,0.,0.,0.):t<4.5?vec4(0.,0.,0.,1.):vec4(0.); }`, uniforms: { uR: { value: new THREE.Vector2(SPALTEN, ZEILEN) } } });
  ARTEN.forEach(([k, h], a) => { for (const [n, mitK] of [[k, 0], ['k_' + h, 1]]) { const f = F[n], g = new THREE.InstancedBufferGeometry(), S = new Float32Array(96), K = new Float32Array(96);
    for (let e = 0; e < 3; e++) for (let z = 0; z < 8; z++) { const i = e * 8 + z, t = a * 24 + i; S.set([t % SPALTEN, Math.floor(t / SPALTEN), z * Math.PI / 4, HOEHEN[e]], i * 4); const o = mitK ? F[k].kopf : [0, 0, 0]; K.set([...o, a < SITZEN ? HS : -HT], i * 4); }
    g.setAttribute('position', f.P); g.setAttribute('normal', f.N); g.setAttribute('teil', f.T); g.setIndex(f.I); g.setAttribute('iS', new THREE.InstancedBufferAttribute(S, 4)); g.setAttribute('iK', new THREE.InstancedBufferAttribute(K, 4)); g.instanceCount = 24; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; sz.add(m); } });
  const alt = renderer.getRenderTarget(), cc = renderer.getClearColor(new THREE.Color()), ca = renderer.getClearAlpha(); renderer.setRenderTarget(rt); renderer.setClearColor(0, 0); renderer.clear(); renderer.render(sz, cam); renderer.setRenderTarget(alt); renderer.setClearColor(cc, ca); sz.traverse((o) => o.geometry && o.geometry.dispose()); mat.dispose(); rt.textures.forEach((t) => { t.anisotropy = 4; }); return rt;
}

/* ---------- Kleidung ---------- */
const HAUT = ['#e6b795', '#d9a27e', '#efc9ad', '#b07850', '#85573a', '#5c3a26', '#e0ad88', '#edc3a4'], HAAR = ['#1d1410', '#3a271a', '#5b3f26', '#0f0d0c', '#8d6d3c', '#77736e', '#4b3020', '#2a1c14', '#b08d55', '#9a9996'], HOSE = ['#151a26', '#1f2c47', '#111318', '#2b2f38', '#3a362e', '#22314f'];
const FANJACKE = ['#4f1326', '#111a35', '#141f40', '#c9cdd4', '#0e121b', '#171a21', '#0e111c', '#10131a', '#12172a', '#1c2c58', '#0f1420', '#151a2c', '#0c0f16', '#181d2b'], ALLTAG = ['#101217', '#16191f', '#1c2027', '#262a33', '#1c2538', '#3a3733', '#262e2a', '#474b54', '#2c211e', '#3b2a26', '#6d685e', '#0d0f13', '#151c2a', '#7b8089', '#14161b', '#1a1c22', '#0f1115', '#1d212a'], SCHAL = ['#6b1a2e', '#b9bdc5', '#1a2b5a', '#16244c', '#1c2030', '#7c828c', '#16244c'], KAPPE = ['#14161c', '#3c1420', '#16244c', '#1c1f28', '#3a3f49', '#c5c9cf'];
const farbe = {}; const byte = (h) => farbe[h] || (farbe[h] = (() => { const c = C(h); return [c.r, c.g, c.b].map((v) => Math.round(255 * Math.sqrt(klemm(v, 0, 1)))); })()); // Wurzel gespeichert, im Shader quadriert
/** Zufällige, je Startwert feste Person */
export function person(r, { steht, fan, gast, anteil }) {
  const pick = (a) => a[Math.floor(r() * a.length)], art = steht ? SITZEN + (fan ? [0, 0, 1, 1, 4, 4, 5, 2, 0, 1, 3, 4][Math.floor(r() * 12)] : Math.floor(r() * 2)) : Math.floor(r() * SITZEN), istFan = r() < (anteil ?? (fan ? .62 : .26)), j = gast && r() < .72 ? gast : pick(istFan ? FANJACKE : ALLTAG), kopf = ARTEN[art][1];
  return { art, jacke: byte(j), haut: byte(pick(HAUT)), haar: byte(kopf === 'muetze' || kopf === 'kappe' ? pick(KAPPE) : pick(HAAR)), schal: byte(gast && r() < .7 ? gast : pick(SCHAL)), hose: byte(pick(HOSE)), trikot: istFan && !gast && (j === '#7d1a33' || j === '#6f1730' || j === '#16244c') && r() < .7 ? 1 + Math.floor(r() * 8) : 0, dreh: (r() - .5) * .5, gr: .94 + r() * .12, kipp: (r() - .5) * .5 };
}
const STAND = /* glsl */`uniform sampler2D uStand; vec4 stand(float b){ return texture2D(uStand,vec2((b+.5)/64.,.5)); }`;

/** Bildkarten aus dem Atlas, in der Halle oder draußen im Nachtlicht */
function kartenMaterial(u, rt, nacht) {
  const B = nacht ? 'uniform sampler2D uRausch; ' + NACHT : HALLENLICHT, L = nacht ? 'nachtlicht' : 'hallenlicht';
  return new THREE.ShaderMaterial({ alphaToCoverage: true, uniforms: { ...u, uA: { value: rt.textures[0] }, uB: { value: rt.textures[1] } },
    vertexShader: `${B} ${STAND} attribute vec4 iP,iQ,cJ,cH,cK,cS; varying vec2 vU; varying vec3 vV,vO,vR,vJ,vH,vK,vS; varying float vHose,vHell; varying vec3 vM;
      void main(){ float art=iQ.y; bool st=art>${SITZEN - .5}; float h=(st?${HT}:${HS})*iP.w,cy=(st?${YT}:${YS})*iP.w; vec3 m=iP.xyz+vec3(0.,cy,0.),z=cameraPosition-m; vM=m; float el=atan(z.y,length(z.xz)),az=atan(z.x,z.z)-iQ.x; z=normalize(z);
        float ke=el<.31?0.:el<.74?1.:2., ka=floor(mod(az/.7853982+.5+16.,8.)),t=art*24.+ke*8.+ka; vec2 k=vec2(mod(t,${SPALTEN}.),floor(t/${SPALTEN}.+.001)); vU=(k+position.xy*.985+.5)/vec2(${SPALTEN}.,${ZEILEN}.);
        vec3 r=normalize(vec3(z.z,0.,-z.x)+1e-5),o=cross(z,r); vec3 p=m+r*position.x*h*.75+o*position.y*h; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); vec4 t3=projectionMatrix*viewMatrix*vec4(p+z*.3,1.); gl_Position.z=t3.z/t3.w*gl_Position.w; // 30 cm vor, damit Stufen die Karte nicht anschneiden
        vec3 f=vec3(sin(iQ.x),0.,cos(iQ.x)); vV=${L}(m,normalize(f+vec3(0.,-.15,0.))); vO=${L}(m,vec3(0.,1.,0.)); vR=${L}(m,-f); vHell=${nacht ? '1.9' : 'stand(iQ.z).r*1.35'}; vJ=cJ.rgb*cJ.rgb; vH=cH.rgb*cH.rgb; vK=cK.rgb*cK.rgb; vS=cS.rgb*cS.rgb; vHose=cH.a; }`,
    fragmentShader: `${B} uniform sampler2D uA,uB; varying vec2 vU; varying vec3 vV,vO,vR,vJ,vH,vK,vS,vM; varying float vHose,vHell; void main(){ vec4 a=texture2D(uA,vU); if(a.a<.18) discard; vec4 b=texture2D(uB,vU)/a.a; vec3 q=a.rgb/a.a; float rest=max(0.,1.-dot(b,vec4(1.)));
        vec3 f=vJ*b.r+vH*b.g+vK*b.b+vS*b.a+vec3(.022,.028,.045)*(.6+vHose)*rest${nacht ? '+vec3(.013,.013,.015)' : ''}; vec3 c=${nacht ? 'ferne' : 'dunst'}(f*(vV*q.r*1.15+vO*q.g*.85+vR*q.b*.55)*vHell,vM); gl_FragColor=vec4(c,clamp((a.a-.45)/max(fwidth(a.a),.001)+.5,0.,1.));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }` });
}
export function publikum(renderer, u, F, { gross }) {
  const rt = atlas(renderer, F, gross), gruppe = new THREE.Group();
  const quad = new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3), ind = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1);
  const FELDER = [['iP', 4], ['iQ', 4], ['cJ', 4], ['cH', 4], ['cK', 4], ['cS', 4]]; // Ort+Größe | Winkel, Art, Block, Kopfdrehung | Farben (a: Hosenfarbe/Trikot)
  const matFern = kartenMaterial(u, rt, false);
  const nummern = leinwand(1024, 128, (x) => { ['18', '40', '77', '43', '93', '83', '9', '4'].forEach((n, i) => { x.font = `800 128px ${SCHRIFT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 9; x.strokeStyle = '#c9a45c'; x.strokeText(n, i * 128 + 64, 70); x.fillStyle = '#f4f2ea'; x.fillText(n, i * 128 + 64, 70); }); });
  const nahMat = (kopf) => new THREE.ShaderMaterial({ defines: kopf ? { KOPF: 1 } : {}, uniforms: { ...u, uNr: { value: nummern } },
    vertexShader: `${STAND} attribute vec2 teil; attribute vec4 iP,iQ,cJ,cH,cK,cS; attribute vec3 iO; varying vec3 vP,vN,vL,vF; varying float vA,vT,vNr,vHell; void main(){ vec3 p=position,n=normal; vL=position;
      #ifdef KOPF
      float w=iQ.w,cw=cos(w),sw=sin(w); p=vec3(p.x*cw+p.z*sw,p.y,p.z*cw-p.x*sw); n=vec3(n.x*cw+n.z*sw,n.y,n.z*cw-n.x*sw); p+=iO;
      #endif
      p*=iP.w; float a=iQ.x,c=cos(a),s=sin(a); p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s)+iP.xyz; vN=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s); vP=p; vA=teil.x; float t=teil.y; vT=t; vNr=cJ.a*255.; vHell=stand(iQ.z).r;
      vec3 f=t<.5?cJ.rgb*cJ.rgb:t<1.5?cH.rgb*cH.rgb:t<2.5?cK.rgb*cK.rgb:t<3.5?vec3(.022,.028,.045)*(.6+cH.a):t<4.5?cS.rgb*cS.rgb:vec3(.012); vF=f; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `${HALLENLICHT} uniform sampler2D uRausch,uNr; varying vec3 vP,vN,vL,vF; varying float vA,vT,vNr,vHell; void main(){ vec3 n=normalize(vN),f=vF,v=normalize(cameraPosition-vP); float g=0.;
      #ifdef KOPF
      if(vT<1.5){ f*=.94+.16*texture2D(uRausch,vL.xy*9.).r; vec2 e=vec2(abs(vL.x)-.031,vL.y-.012); if(vL.z>.05){ float au=smoothstep(.0155,.011,length(e*vec2(1.,2.3)))*smoothstep(.0065,.004,e.y),ir=smoothstep(.0072,.0056,length(e)); f=mix(f,mix(f*1.25,vec3(.33,.30,.28),.55),au*.75); f=mix(f,vec3(.03,.025,.022),ir*au); f*=1.-.5*smoothstep(.0035,.0012,abs(length(e*vec2(1.,2.1))-.0135))*step(0.,e.y); f*=1.-.55*smoothstep(.007,.003,abs(e.y-.026+abs(e.x)*.25))*step(abs(e.x),.021); f=mix(f,f*vec3(.80,.46,.44),smoothstep(.026,.018,abs(vL.x))*smoothstep(.011,.005,abs(vL.y+.056))); } f=mix(f,f*vec3(1.12,.86,.82),smoothstep(.05,.02,length(vec2(abs(vL.x)-.05,vL.y+.02)))*.35); g=.10; }
      else if(vT<2.5){ float s=texture2D(uRausch,vec2(atan(vL.x,vL.z)*2.2,vL.y*2.1)).r; f*=.55+.95*s; g=.22; }
      #else
      if(vT<.5){ f*=.80+.42*texture2D(uRausch,vL.xy*3.7+vL.z*2.9).r; if(vNr>.5&&vL.z<0.){ vec2 q=vec2(-vL.x/.30+.5,(vL.y-NR)/.27+.5); if(q.x>0.&&q.x<1.&&q.y>0.&&q.y<1.){ vec4 t=texture2D(uNr,vec2((vNr-1.+q.x)/8.,q.y)); f=mix(f,t.rgb*.75,t.a*smoothstep(-.3,-.7,(vN.y>.5?0.:-1.))); } } } else if(vT>3.5&&vT<4.5) f*=.65+.5*step(.5,fract(vL.y*16.))+.2*texture2D(uRausch,vL.xy*11.).r; else f*=.85+.3*texture2D(uRausch,vL.xz*6.+vL.y*4.).r;
      #endif
      vec3 li=(hallenlicht(vP,n)+vec3(.060,.064,.076)*(.6+.4*n.y))*vA; f=f*.94+vec3(.017,.018,.021); vec3 c=f*li*1.25; float r=pow(1.-max(dot(n,v),0.),3.); c+=hallenlicht(vP,normalize(reflect(-v,n)))*r*(.035+g*.2)*vA; gl_FragColor=vec4(dunst(c*vHell,vP),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const instanzen = (geo, namen, n) => { for (const [k, w] of namen) { const a = /^c/.test(k) ? new THREE.InstancedBufferAttribute(new Uint8Array(n * w), w, true) : new THREE.InstancedBufferAttribute(new Float32Array(n * w), w); a.setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, a); } return geo; };
  let fern = null, alle = []; const NAH = gross ? 320 : 150, nah = {};
  const setze = (g, k, p, o) => { const A = g.attributes, q = p.p; A.iP.array.set([p.x, p.y, p.z, q.gr], k * 4); A.iQ.array.set([p.w, q.art, p.b, q.kipp], k * 4); A.cJ.array.set([...q.jacke, q.trikot], k * 4); A.cH.array.set([...q.haut, q.hose[2]], k * 4); A.cK.array.set([...q.haar, 0], k * 4); A.cS.array.set([...q.schal, 0], k * 4); if (o) A.iO.array.set(o, k * 3); };
  const fertig = (g, n) => { g.instanceCount = n; for (const a of Object.values(g.attributes)) if (a.isInstancedBufferAttribute) a.needsUpdate = true; };
  for (const [n, f] of Object.entries(F)) { const kopf = n.startsWith('k_'), g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', f.P); g.setAttribute('normal', f.N); g.setAttribute('teil', f.T); g.setIndex(f.I); instanzen(g, [...FELDER, ['iO', 3]], NAH); g.instanceCount = 0; const mat = nahMat(kopf); if (!kopf) mat.defines.NR = (n[0] === 't' ? 1.24 : .80).toFixed(2); const m = new THREE.Mesh(g, mat); m.frustumCulled = false; m.visible = false; gruppe.add(m); nah[n] = m; }
  return { gruppe, atlas: rt,
    /** Liste aller Zuschauer: {x,y,z,w(inkel),b(lock),p(erson)} */
    setze(liste) {
      alle = liste; if (fern) { gruppe.remove(fern); fern.geometry.dispose(); } const g = new THREE.InstancedBufferGeometry(); g.setAttribute('position', quad); g.setIndex(ind); instanzen(g, FELDER, Math.max(1, liste.length)); fern = new THREE.Mesh(g, matFern); fern.frustumCulled = false; gruppe.add(fern); this.naehe(null);
    },
    /** Alles im Umkreis r um den Punkt m als 3D-Körper zeigen, den Rest als Bildkarten. ohne: blendet Personen aus, still: Arme unten statt Schal vor der Kamera */
    naehe(m, r = 11, ohne = () => false, still = () => false) {
      const N = new Set(); if (m) { alle.map((p, i) => [Math.hypot(p.x - m.x, (p.y + .9 - m.y) * 1.2, p.z - m.z), i]).filter(([d, i]) => d < r && !ohne(alle[i])).sort((a, b) => a[0] - b[0]).slice(0, NAH).forEach(([, i]) => N.add(i)); }
      const zahl = {}; let k = 0; alle.forEach((p, i) => { if (ohne(p)) return; if (!N.has(i)) { setze(fern.geometry, k++, p); return; } const [kb, kk] = ARTEN[p.p.art >= SITZEN && still(p) ? SITZEN + (p.p.art & 1) : p.p.art]; for (const [n, o] of [[kb, [0, 0, 0]], ['k_' + kk, F[kb].kopf]]) { zahl[n] = zahl[n] || 0; setze(nah[n].geometry, zahl[n]++, p, o); } });
      fertig(fern.geometry, k); for (const [n, me] of Object.entries(nah)) { fertig(me.geometry, zahl[n] || 0); me.visible = !!zahl[n]; }
    } };
}

/** Passanten draußen: Bildkarten plus weicher Schatten am Boden. liste: {x,y,z,w,p} */
export function strassenleute(N, rt, liste) {
  const n = liste.length, g = new THREE.InstancedBufferGeometry(), q = new THREE.BufferAttribute(new Float32Array([-.5, -.5, 0, .5, -.5, 0, .5, .5, 0, -.5, .5, 0]), 3), ind = new THREE.BufferAttribute(new Uint16Array([0, 1, 2, 0, 2, 3]), 1), gruppe = new THREE.Group(); g.setAttribute('position', q); g.setIndex(ind);
  const iP = new Float32Array(n * 4), iQ = new Float32Array(n * 4), F = { cJ: new Uint8Array(n * 4), cH: new Uint8Array(n * 4), cK: new Uint8Array(n * 4), cS: new Uint8Array(n * 4) };
  liste.forEach((p, k) => { const a = p.p; iP.set([p.x, p.y, p.z, a.gr], k * 4); iQ.set([p.w, a.art, 63, 0], k * 4); F.cJ.set([...a.jacke, 0], k * 4); F.cH.set([...a.haut, a.hose[2]], k * 4); F.cK.set([...a.haar, 0], k * 4); F.cS.set([...a.schal, 0], k * 4); });
  g.setAttribute('iP', new THREE.InstancedBufferAttribute(iP, 4)); g.setAttribute('iQ', new THREE.InstancedBufferAttribute(iQ, 4)); for (const [k, a] of Object.entries(F)) g.setAttribute(k, new THREE.InstancedBufferAttribute(a, 4, true)); g.instanceCount = n;
  const m = new THREE.Mesh(g, kartenMaterial(N, rt, true)); m.frustumCulled = false; m.layers.enable(1);
  const h = new THREE.InstancedBufferGeometry(); h.setAttribute('position', q); h.setIndex(ind); h.setAttribute('iP', g.attributes.iP); h.instanceCount = n;
  const s = new THREE.Mesh(h, new THREE.ShaderMaterial({ transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, side: THREE.DoubleSide, vertexShader: 'attribute vec4 iP; varying vec2 vU; void main(){ vU=position.xy*2.; vec3 p=iP.xyz+vec3(position.x*1.15,.03,position.y*1.15); gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }', fragmentShader: 'varying vec2 vU; void main(){ float d=length(vU); gl_FragColor=vec4(0.,0.,0.,.62*pow(max(0.,1.-d),1.5)); }' })); s.frustumCulled = false; s.renderOrder = 1; gruppe.add(s, m); return gruppe;
}

/* ---------- Sitze ---------- */
function sitzGeo(fein) { // Klappsitz, Fläche hochgeklappt; Ursprung Boden, Blick +z
  const s = new Sammler({ teil: 1 }); s.farbe('#ffffff'); const L = fein ? 7 : 2, w = .235, R = [];
  for (let i = 0; i <= L; i++) { const t = i / L * 2 - 1; R.push([t * w, -.055 * (1 - t * t)]); } // leicht gewölbte Lehne
  const lehne = (y0, y1, z0, z1, d) => { for (let i = 0; i < L; i++) { const a = R[i], b = R[i + 1], rund = (t) => 1 - .10 * Math.pow(Math.abs(t[0] / w), 6), n0 = [-a[0] * .9, .15, 1], n1 = [-b[0] * .9, .15, 1]; const p = (q, u, dd) => { const f = u ? y1 * rund(q) : y0; return [q[0], f, q[1] + (u ? z1 : z0) + dd]; };
    const vier = (A, B, C2, D, nA, nB, ao) => { for (const [q, n, o] of [[A, nA, ao[0]], [B, nB, ao[0]], [C2, nB, ao[1]], [A, nA, ao[0]], [C2, nB, ao[1]], [D, nA, ao[1]]]) { const l = Math.hypot(...n); s.punkt(q, n.map((v) => v / l), [o, o, o]); } };
    vier(p(a, 0, d), p(b, 0, d), p(b, 1, d), p(a, 1, d), n0, n1, [.55, 1]); vier(p(b, 0, 0), p(a, 0, 0), p(a, 1, 0), p(b, 1, 0), n1.map((v) => -v), n0.map((v) => -v), [.6, .95]); s.viereck(p(a, 1, d), p(b, 1, d), p(b, 1, 0), p(a, 1, 0), { n: [0, 1, 0] }); } };
  s.wert('teil', 0); lehne(.42, .86, -.19, -.27, .05); lehne(.40, .74, -.11, -.15, .05); // Lehne und hochgeklappte Sitzfläche
  s.wert('teil', 1); s.farbe('#ffffff'); if (fein) { s.quader(-.262, .34, -.25, -.238, .60, .05, { ao: .7 }); s.quader(.238, .34, -.25, .262, .60, .05, { ao: .7 }); s.quader(-.262, .58, -.22, -.238, .615, .10); s.quader(.238, .58, -.22, .262, .615, .10); } s.quader(-.03, .0, -.24, .03, .42, -.17, { ao: .4 }); return s.geometrie();
}
/** Zustand je Sitz: 0 aus, 1 besetzt, 2 frei, 3 frei im gewählten Block, 4 Maus darüber, 5 gewählt, 6 schwarzer Logensitz */
export function sitzreihen(u, anzahl) {
  const frei = { value: 1 }; // 1: freie Plätze hervorheben, 0: alle Sitze in ihrer echten Farbe
  const zf = ['#0a0a0a', '#18213c', '#5f7fc4', '#7fd6ff', '#ffffff', '#ffc22e', '#0d0e12'].map((h) => C(h));
  const mat = new THREE.ShaderMaterial({ uniforms: { ...u, uZ: { value: zf }, uFrei: frei },
    vertexShader: `${STAND} attribute vec3 color; attribute float teil; attribute vec4 iP; attribute vec2 iZ; uniform vec3 uZ[7]; uniform float uFrei; varying vec3 vP,vN,vF; varying float vL,vH; void main(){ float a=iP.w,c=cos(a),s=sin(a); vec3 p=position,n=normal; p=vec3(p.x*c+p.z*s,p.y,p.z*c-p.x*s)+iP.xyz; vN=vec3(n.x*c+n.z*s,n.y,n.z*c-n.x*s); vP=p; int z=int(iZ.x+.5); if(z==2&&uFrei<.5) z=1; vF=teil>.5?vec3(.03):uZ[z]; vF*=color.r; vec4 t=stand(iZ.y); vH=z>3&&z<6?1.:t.r; vL=teil>.5?0.:z==2?.05:z==3?.42:z>3&&z<6?.8:0.; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }`,
    fragmentShader: `${HALLENLICHT} uniform sampler2D uRausch; varying vec3 vP,vN,vF; varying float vL,vH; void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 v=normalize(cameraPosition-vP),li=hallenlicht(vP,n); vec3 c=vF*li*(.9+.3*texture2D(uRausch,vP.xy*2.3+vP.z).r)*1.3+vF*vL; float g=pow(max(dot(n,normalize(v+vec3(0.,.8,0.))),0.),18.); c+=li*g*.05; gl_FragColor=vec4(dunst(c*vH,vP),1.);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }`, side: THREE.DoubleSide });
  const bau = (fein, n) => { const g0 = sitzGeo(fein), g = new THREE.InstancedBufferGeometry(); for (const k of ['position', 'normal', 'color', 'teil']) g.setAttribute(k, g0.attributes[k]); g.setAttribute('iP', new THREE.InstancedBufferAttribute(new Float32Array(n * 4), 4)); g.setAttribute('iZ', new THREE.InstancedBufferAttribute(new Float32Array(n * 2), 2)); g.instanceCount = 0; const m = new THREE.Mesh(g, mat); m.frustumCulled = false; return m; };
  const NAHZ = 2200, fern = bau(false, anzahl), nah = bau(true, NAHZ), gruppe = new THREE.Group(); gruppe.add(fern, nah);
  let sitze = [], platz = []; // platz[i]: [Netz, Stelle] oder null
  const schreibe = (m, k, s) => { m.geometry.attributes.iP.array.set([s.x, s.y, s.z, s.w], k * 4); m.geometry.attributes.iZ.array.set([s.st, s.b], k * 2); };
  const neu = (m) => { m.geometry.attributes.iP.needsUpdate = m.geometry.attributes.iZ.needsUpdate = true; };
  return { gruppe, frei,
    setze(l) { sitze = l; }, /** istNah: Sitz fein zeigen, auch wenn besetzt. ohne: Sitz gar nicht zeigen */
    verteile(istNah = () => false, ohne = () => false) { let a = 0, b = 0; platz = sitze.map((s) => { if (!s.st || ohne(s)) return null; if (istNah(s) && b < NAHZ) { schreibe(nah, b, s); return [nah, b++]; } if (s.st === 1 || s.st === 6) return null; schreibe(fern, a, s); return [fern, a++]; }); fern.geometry.instanceCount = a; nah.geometry.instanceCount = b; neu(fern); neu(nah); },
    farbe(i) { const p = platz[i]; if (p) { p[0].geometry.attributes.iZ.array[p[1] * 2] = sitze[i].st; } }, fertig() { neu(fern); neu(nah); } };
}
