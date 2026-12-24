// Gemeinsames Werkzeug der 3D-Szene: Geometriesammler, Texturen, Lichtmodell der Halle, Nachtlicht draußen.
import * as THREE from 'three';
import { zufall } from '../arena-plan.js';

export const V = (x, y, z) => new THREE.Vector3(x, y, z);
export const C = (h) => new THREE.Color(h);
export const SCHRIFT = '"Barlow Condensed", "Arial Narrow", sans-serif', SCHRIFT2 = 'Barlow, "Segoe UI", sans-serif';
export const klemm = (v, a, b) => Math.max(a, Math.min(b, v));
export const mix = (a, b, t) => a + (b - a) * t;
export const mixP = (a, b, t) => [mix(a[0], b[0], t), mix(a[1], b[1], t)];

/** Sammelt Dreiecke mit Farbe und Zusatzwerten in EIN Netz (ein Zeichenaufruf). */
export class Sammler {
  constructor(extra = {}) { this.pos = []; this.nor = []; this.col = []; this.ex = Object.fromEntries(Object.entries(extra).map(([k, n]) => [k, { n, d: [], v: new Array(n).fill(0) }])); this.f = [1, 1, 1]; }
  farbe(c, k = 1) { const q = c.isColor ? c : C(c); this.f = [q.r * k, q.g * k, q.b * k]; return this; }
  wert(n, ...v) { this.ex[n].v = v; return this; }
  punkt(p, n, f = this.f) { this.pos.push(p[0], p[1], p[2]); this.nor.push(n[0], n[1], n[2]); this.col.push(f[0], f[1], f[2]); for (const e of Object.values(this.ex)) e.d.push(...e.v); }
  dreieck(a, b, c, n) { n = n || normale(a, b, c); this.punkt(a, n); this.punkt(b, n); this.punkt(c, n); return this; }
  /** Viereck a,b,c,d gegen den Uhrzeigersinn von vorn. ao: Helligkeit je Ecke. uv: je Ecke, falls Zusatzwert 'uv' vorhanden. */
  viereck(a, b, c, d, { ao, uv, n } = {}) {
    const nn = n || normale(a, b, c), P = [a, b, c, d], f = this.f, e = this.ex.uv;
    for (const i of [0, 1, 2, 0, 2, 3]) { if (e && uv) e.v = uv[i]; this.punkt(P[i], nn, ao ? [f[0] * ao[i], f[1] * ao[i], f[2] * ao[i]] : f); } return this;
  }
  /** wie viereck, dreht die Reihenfolge so, dass die Vorderseite nach n zeigt */
  zu(a, b, c, d, n, o = {}) { const m = normale(a, b, c); if (m[0] * n[0] + m[1] * n[1] + m[2] * n[2] >= 0) return this.viereck(a, b, c, d, o); const t = (q) => q && [q[0], q[3], q[2], q[1]]; return this.viereck(a, d, c, b, { ...o, ao: t(o.ao), uv: t(o.uv) }); }
  quader(x0, y0, z0, x1, y1, z1, { ao = 1, ohne = '' } = {}) {
    const q = (n, a, b, c, d) => { if (!ohne.includes(n)) this.viereck(a, b, c, d, { ao: n === 'u' ? [.5, .5, .5, .5] : n === 'o' ? undefined : [ao, ao, 1, 1] }); };
    q('v', [x0, y0, z1], [x1, y0, z1], [x1, y1, z1], [x0, y1, z1]); q('h', [x1, y0, z0], [x0, y0, z0], [x0, y1, z0], [x1, y1, z0]);
    q('r', [x1, y0, z1], [x1, y0, z0], [x1, y1, z0], [x1, y1, z1]); q('l', [x0, y0, z0], [x0, y0, z1], [x0, y1, z1], [x0, y1, z0]);
    q('o', [x0, y1, z1], [x1, y1, z1], [x1, y1, z0], [x0, y1, z0]); q('u', [x0, y0, z0], [x1, y0, z0], [x1, y0, z1], [x0, y0, z1]); return this;
  }
  /** Balken mit rechteckigem Querschnitt von a nach b */
  balken(a, b, w, h = w) {
    const A = V(...a), B = V(...b), d = B.clone().sub(A); if (d.lengthSq() < 1e-8) return this; d.normalize(); const s = V(0, 1, 0).cross(d); if (s.lengthSq() < 1e-4) s.set(1, 0, 0); s.normalize(); const o = d.clone().cross(s);
    const e = (P, i, j) => [P.x + s.x * w / 2 * i + o.x * h / 2 * j, P.y + s.y * w / 2 * i + o.y * h / 2 * j, P.z + s.z * w / 2 * i + o.z * h / 2 * j];
    const K = [[-1, -1], [1, -1], [1, 1], [-1, 1]]; for (let k = 0; k < 4; k++) { const u = K[k], v = K[(k + 1) % 4]; this.viereck(e(A, ...v), e(A, ...u), e(B, ...u), e(B, ...v)); }
    this.viereck(e(A, -1, -1), e(A, 1, -1), e(A, 1, 1), e(A, -1, 1)); this.viereck(e(B, 1, -1), e(B, -1, -1), e(B, -1, 1), e(B, 1, 1)); return this;
  }
  rohr(a, b, r, seg = 6) { // offener Zylinder mit weichen Normalen
    const A = V(...a), B = V(...b), d = B.clone().sub(A).normalize(); const s = Math.abs(d.y) > .95 ? V(1, 0, 0) : V(0, 1, 0).cross(d).normalize(), o = d.clone().cross(s);
    for (let i = 0; i < seg; i++) { const n = [i, i + 1].map((k) => { const w = k / seg * Math.PI * 2; return s.clone().multiplyScalar(Math.cos(w)).addScaledVector(o, Math.sin(w)); }); const p = (P, m) => [P.x + m.x * r, P.y + m.y * r, P.z + m.z * r], N = n.map((m) => [m.x, m.y, m.z]);
      const L = [[p(A, n[0]), N[0]], [p(A, n[1]), N[1]], [p(B, n[1]), N[1]], [p(B, n[0]), N[0]]]; for (const k of [0, 1, 2, 0, 2, 3]) this.punkt(L[k][0], L[k][1]); } return this;
  }
  /** Senkrechtes Band entlang eines [x,z]-Wegs. Vorderseite links vom Weg (aussen=true: rechts). */
  band(weg, y0, y1, { aussen = false, zu = false, ao, uv0 = 0, uvM = 1, h0, h1 } = {}) {
    const n = zu ? weg.length : weg.length - 1; let l = 0;
    for (let i = 0; i < n; i++) { const a = weg[i], b = weg[(i + 1) % weg.length], d = Math.hypot(b[0] - a[0], b[1] - a[1]); if (d < 1e-5) continue; const u0 = uv0 + l * uvM, u1 = uv0 + (l + d) * uvM; l += d;
      const ya = h0 ? h0(a, i) : y0, yb = h0 ? h0(b, i + 1) : y0, za = h1 ? h1(a, i) : y1, zb = h1 ? h1(b, i + 1) : y1;
      const P = [[a[0], ya, a[1]], [b[0], yb, b[1]], [b[0], zb, b[1]], [a[0], za, a[1]]], T = [[u0, 0], [u1, 0], [u1, 1], [u0, 1]], O = ao ? [ao[0], ao[0], ao[1], ao[1]] : undefined;
      if (aussen) this.viereck(P[1], P[0], P[3], P[2], { uv: [T[1], T[0], T[3], T[2]], ao: O }); else this.viereck(P[0], P[1], P[2], P[3], { uv: T, ao: O }); } this.laenge = l; return this;
  }
  /** Ebene Fläche aus einem [x,z]-Vieleck */
  flaeche(weg, y, { unten = false, loecher = [] } = {}) {
    const p = weg.map(([x, z]) => new THREE.Vector2(x, z)), lo = loecher.map((l) => l.map(([x, z]) => new THREE.Vector2(x, z))); const alle = [...p, ...lo.flat()], hoch = typeof y === 'function' ? y : () => y;
    for (const [a, b, c] of THREE.ShapeUtils.triangulateShape(p, lo)) { const q = [a, b, c].map((i) => [alle[i].x, hoch(alle[i].x, alle[i].y), alle[i].y]); let n = normale(...q); if ((n[1] < 0) !== unten) { q.reverse(); n = normale(...q); } this.dreieck(...q, n); } return this;
  }
  geometrie() {
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(this.pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(this.nor, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(this.col, 3));
    for (const [k, e] of Object.entries(this.ex)) g.setAttribute(k, new THREE.Float32BufferAttribute(e.d, e.n)); return g;
  }
  netz(mat) { const m = new THREE.Mesh(this.geometrie(), mat); this.pos = this.nor = this.col = null; return m; }
}
export function normale(a, b, c) { const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]]; const n = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...n) || 1; return [n[0] / l, n[1] / l, n[2] / l]; }

export function rundRechteck(hx, hz, r, seg = 10) { const p = []; for (const [cx, cz, a0] of [[hx - r, hz - r, 0], [-hx + r, hz - r, 1], [-hx + r, -hz + r, 2], [hx - r, -hz + r, 3]]) for (let i = 0; i <= seg; i++) { const a = (a0 + i / seg) * Math.PI / 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return p; }
/** Weg in gleiche Schritte teilen, liefert Punkte mit Richtung und Lauflänge */
export function teilen(weg, schritt, zu = false) {
  const p = zu ? [...weg, weg[0]] : weg, L = [0]; for (let i = 1; i < p.length; i++) L.push(L[i - 1] + Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1])); const g = L.at(-1), n = Math.max(1, Math.round(g / schritt)), out = []; let k = 1;
  for (let i = 0; i <= n - (zu ? 1 : 0); i++) { const s = g * i / n; while (k < p.length - 1 && L[k] < s) k++; const t = (s - L[k - 1]) / ((L[k] - L[k - 1]) || 1), d = Math.hypot(p[k][0] - p[k - 1][0], p[k][1] - p[k - 1][1]) || 1; out.push({ x: mix(p[k - 1][0], p[k][0], t), z: mix(p[k - 1][1], p[k][1], t), dx: (p[k][0] - p[k - 1][0]) / d, dz: (p[k][1] - p[k - 1][1]) / d, s }); } return out;
}
/** Weg um d nach innen (zum Ursprung) versetzen */
export const einwaerts = (weg, d, mx = 0, mz = 0) => weg.map(([x, z]) => { const l = Math.hypot(x - mx, z - mz) || 1; return [x - (x - mx) / l * d, z - (z - mz) / l * d]; });

export function leinwand(w, h, malen, { wdh = false, srgb = true } = {}) {
  const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); malen(x, w, h); const t = new THREE.CanvasTexture(c); if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; if (wdh) t.wrapS = t.wrapT = THREE.RepeatWrapping; t.userData = { x, w, h }; return t;
}
/** Kachelbares Rauschen: r fein, g grob, b Striche */
export const rauschen = () => leinwand(256, 256, (x, w, h) => {
  const r = zufall('rauschen'), d = x.createImageData(w, h), G = [8, 32, 96].map((n) => ({ n, v: Float32Array.from({ length: n * n }, r) }));
  const s = ({ n, v }, a, b) => { const u = a / w * n, q = b / h * n, i = Math.floor(u), j = Math.floor(q), f = u - i, g = q - j, k = (p, l) => v[((l + n) % n) * n + (p + n) % n]; const F = f * f * (3 - 2 * f), H = g * g * (3 - 2 * g); return mix(mix(k(i, j), k(i + 1, j), F), mix(k(i, j + 1), k(i + 1, j + 1), F), H); };
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) { const o = (j * w + i) * 4, a = s(G[0], i, j), b = s(G[1], i, j), c = s(G[2], i, j); d.data[o] = 255 * (.25 * a + .35 * b + .4 * c); d.data[o + 1] = 255 * a; d.data[o + 2] = 255 * (.6 * b + .4 * r()); d.data[o + 3] = 255; } x.putImageData(d, 0, 0);
}, { wdh: true, srgb: false });

/* ---------- Licht ---------- */
// In der Halle: das Eis ist die größte helle Fläche und wirft Licht auf die unteren Reihen; die Scheinwerfer an den Traversen zielen aufs Eis,
// auf die Ränge fällt nur Streulicht. Helligkeitsverhältnisse an einem Vereinsfoto vom Oktober 2026 gemessen. Übersicht ohne Dach (uUeber 1): Ränge heller.
export const HALLENLICHT = /* glsl */`
uniform float uHalle,uDunst,uUeber; // uHalle 1 = Spielbetrieb, uDunst = Trübung je Meter
vec3 dunst(vec3 c, vec3 p){ return mix(c,vec3(.011,.015,.024)*uHalle,1.-exp(-length(cameraPosition-p)*uDunst)); }
vec3 hallenlicht(vec3 p, vec3 n){
  vec3 q=vec3(clamp(p.x,-25.,25.),0.,clamp(p.z,-11.,11.)), l=q-p; float d=length(l)+.001, e=max(d-7.,0.), hoch=clamp((p.y+1.2)/d*2.2,0.,1.); l/=d;
  float eis=(max(dot(n,l),0.)*.82+mix(.06,.2,uUeber))*mix((.6+.4*hoch)*62./(47.+e*e),(.25+.75*hoch)*651./(620.+d*d),uUeber); // im Spiel hell an der Bande, schnell abfallend
  vec3 s=normalize(vec3(p.x*.45,23.,p.z*.35)-p); float r=length(p.xz*vec2(.8,1.)), vorn=max(dot(n,s),0.)*.85+.15;
  float traverse=smoothstep(16.,24.,p.y)*exp(-pow((p.y-24.)*.16,2.));
  eis*=mix(1.-.15*smoothstep(27.,46.,abs(p.x)),1.,uUeber); // Kurzseiten liegen etwas dunkler
  float spiel=vorn*mix(1.05,.40,smoothstep(13.,24.,r))*(1.-.50*smoothstep(28.,46.,r))*(1.-.70*smoothstep(10.5,15.,p.y))+.20*traverse, frei=vorn*mix(1.05,.95,smoothstep(15.,50.,r))+.55*traverse;
  spiel+=pow(max(n.y,0.),1.5)*.62*smoothstep(12.,22.,r)*(1.-.75*smoothstep(28.,44.,r))*(1.-.8*smoothstep(7.,15.,p.y)); // Streulicht der Traversen von oben: Haare, Schultern, Stufen
  float band=exp(-pow((p.y-11.1)*.42,2.))*smoothstep(24.,40.,r)*.16;
  return (vec3(.90,.96,1.06)*eis+vec3(1.,.965,.90)*mix(spiel,frei,uUeber)*.62+vec3(.55,.62,.95)*band+vec3(.046,.060,.084)*mix(.55,3.2,uUeber)+vec3(.018,.048,.075)*smoothstep(13.,19.,p.y)*(1.-uUeber))*uHalle;
}`;
/** Eigenes Material für alles Feste in der Halle: Eckfarben, optional Karte und Leuchten */
export function hallenMaterial(u, { karte = null, leuchtet = 0, seite = THREE.FrontSide, durchsichtig = false, deck = 1, koernung = .16, glanz = 0, bloecke = false } = {}) {
  return new THREE.ShaderMaterial({ side: seite, transparent: durchsichtig, depthWrite: !durchsichtig,
    uniforms: { ...u, uKarte: { value: karte }, uLeucht: { value: leuchtet }, uDeck: { value: deck } }, defines: { ...(karte ? { KARTE: 1 } : {}), ...(bloecke ? { BLOECKE: 1 } : {}), KORN: koernung.toFixed(3), GLANZ: glanz.toFixed(3) },
    vertexShader: /* glsl */`attribute vec3 color; varying vec3 vC,vP,vN; varying vec2 vU; varying vec2 vB;
      #ifdef BLOECKE
      attribute float block; uniform sampler2D uStand;
      #endif
      void main(){ vC=color; vB=vec2(1.,0.);
      #ifdef BLOECKE
      vB=texture2D(uStand,vec2((block+.5)/64.,.5)).rg;
      #endif
       vec4 w=modelMatrix*vec4(position,1.); vP=w.xyz; vN=normalize(mat3(modelMatrix)*normal);
      #ifdef KARTE
      vU=uv;
      #endif
      gl_Position=projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */`${HALLENLICHT} uniform sampler2D uRausch,uKarte; uniform float uLeucht,uDeck; varying vec3 vC,vP,vN; varying vec2 vU; varying vec2 vB;
      void main(){ vec3 n=normalize(vN); if(!gl_FrontFacing) n=-n; vec3 a=vC; float al=uDeck;
      #ifdef KARTE
      vec4 t=texture2D(uKarte,vU); a*=t.rgb; al*=t.a;
      #endif
      vec2 k=abs(n.y)>.6?vP.xz:(abs(n.x)>abs(n.z)?vP.zy:vP.xy); a*=1.+KORN*2.*(texture2D(uRausch,k*.43).r-.5)+KORN*(texture2D(uRausch,k*.057).g-.5);
      vec3 c=a*hallenlicht(vP,n)+a*uLeucht;
      if(GLANZ>0.){ vec3 v=normalize(cameraPosition-vP),h=normalize(v+normalize(vec3(0.,20.,0.)-vP)); c+=vec3(.8,.85,1.)*GLANZ*pow(max(dot(n,h),0.),24.)*uHalle; }
      #ifdef BLOECKE
      c=c*vB.x*1.35+vec3(.30,.52,.80)*vB.y*(.10+a);
      #endif
      gl_FragColor=vec4(dunst(c,vP),al);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
}
/** Selbstleuchtende Fläche (LED, Lampen, Räume): Eckfarbe mal optionaler Karte mal Stärke */
export function leuchtMaterial({ karte = null, staerke = 1, seite = THREE.FrontSide, additiv = false, durchsichtig = false, punkte = 0, tiefe = true, versatz = null } = {}) {
  return new THREE.ShaderMaterial({ side: seite, transparent: additiv || durchsichtig, depthWrite: tiefe && !(additiv || durchsichtig), blending: additiv ? THREE.AdditiveBlending : THREE.NormalBlending,
    uniforms: { uKarte: { value: karte }, uS: { value: staerke }, uV: versatz || { value: new THREE.Vector2() }, uDeck: { value: 1 } }, defines: { ...(karte ? { KARTE: 1 } : {}), PUNKTE: punkte.toFixed(1) },
    vertexShader: `attribute vec3 color; varying vec3 vC; varying vec2 vU; uniform vec2 uV; void main(){ vC=color;
      #ifdef KARTE
      vU=uv+uV;
      #endif
      gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.); }`,
    fragmentShader: `uniform sampler2D uKarte; uniform float uS,uDeck; varying vec3 vC; varying vec2 vU; void main(){ vec4 c=vec4(vC*uS,uDeck);
      #ifdef KARTE
      vec4 t=texture2D(uKarte,vU); c*=t; if(PUNKTE>0.){ vec2 g=vU*vec2(PUNKTE,1.)*1.; }
      #endif
      gl_FragColor=c;
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
}
/** Weicher Lichtschein als Punktwolke: p [x,y,z,groesse(m),r,g,b,...] */
export function scheine(liste, { deck = 1 } = {}) {
  const n = liste.length / 7, g = new THREE.BufferGeometry(), P = new Float32Array(n * 3), S = new Float32Array(n), F = new Float32Array(n * 3);
  for (let i = 0; i < n; i++) { P.set(liste.slice(i * 7, i * 7 + 3), i * 3); S[i] = liste[i * 7 + 3]; F.set(liste.slice(i * 7 + 4, i * 7 + 7), i * 3); }
  g.setAttribute('position', new THREE.BufferAttribute(P, 3)); g.setAttribute('gr', new THREE.BufferAttribute(S, 1)); g.setAttribute('color', new THREE.BufferAttribute(F, 3));
  const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, blending: THREE.AdditiveBlending, uniforms: { uH: { value: 800 }, uDeck: { value: deck } },
    vertexShader: 'attribute float gr; attribute vec3 color; uniform float uH; varying vec3 vC; void main(){ vC=color; vec4 v=modelViewMatrix*vec4(position,1.); gl_Position=projectionMatrix*v; float s=gr*uH*projectionMatrix[1][1]*.5/max(.1,-v.z); gl_PointSize=min(s,240.); vC*=min(1.,s/2.); gl_PointSize=max(gl_PointSize,2.); }',
    fragmentShader: `uniform float uDeck; varying vec3 vC; void main(){ float d=length(gl_PointCoord-.5)*2.; float a=max(0.,1.-d); a=a*a*a*.55+smoothstep(.22,.05,d)*.9; gl_FragColor=vec4(vC*a*uDeck,a);
      #include <tonemapping_fragment>
      #include <colorspace_fragment>
      }` });
  const o = new THREE.Points(g, m); o.frustumCulled = false; return o;
}
/** Zylinder/Kasten usw. aus three.js in den Sammler übernehmen */
export function dazu(s, geo, m4) { const g = geo.index ? geo.toNonIndexed() : geo; if (m4) g.applyMatrix4(m4); const P = g.attributes.position, N = g.attributes.normal; for (let i = 0; i < P.count; i++) s.punkt([P.getX(i), P.getY(i), P.getZ(i)], [N.getX(i), N.getY(i), N.getZ(i)]); return s; }
