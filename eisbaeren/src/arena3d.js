// 3D-Arena: Übersicht -> Block -> Blick vom Platz -> Suite. Ohne Netzwerkzugriffe.
import * as THREE from 'three';
import { BLOECKE, REIHENFOLGE, belegung, hoehe, zufall } from './arena-plan.js';

const V = (x, y, z) => new THREE.Vector3(x, y, z);
const C = (h) => new THREE.Color(h);
const FARBE = {
  nacht: '#070b16', beton: '#2a3040', treppe: '#8b93a6', sitz: '#1b2338', frei: '#8fe3ff', gewaehlt: '#ffc83d', frei0: '#46597d',
  weinrot: '#7d1a33', navy: '#16244a', eis: '#eaf4fb',
};
const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2);

/* ---------- Geometrie-Helfer ---------- */
function merge(teile) { // teile: [geometry, part, ao]
  const pos = [], nor = [], col = [], part = [];
  for (const [g0, p, ao = 1] of teile) {
    const g = g0.index ? g0.toNonIndexed() : g0; const P = g.attributes.position, N = g.attributes.normal;
    g.computeBoundingBox(); const y0 = g.boundingBox.min.y, y1 = g.boundingBox.max.y;
    for (let i = 0; i < P.count; i++) {
      pos.push(P.getX(i), P.getY(i), P.getZ(i)); nor.push(N.getX(i), N.getY(i), N.getZ(i));
      const a = ao * (.62 + .38 * (P.getY(i) - y0) / Math.max(.01, y1 - y0)); col.push(a, a, a); part.push(p);
    }
  }
  const g = new THREE.BufferGeometry();
  g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('normal', new THREE.Float32BufferAttribute(nor, 3));
  g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.setAttribute('part', new THREE.Float32BufferAttribute(part, 1));
  return g;
}
const box = (w, h, d, x, y, z, rx = 0) => new THREE.BoxGeometry(w, h, d).rotateX(rx).translate(x, y, z);
const sph = (r, a, b, x, y, z, sy = 1, t0 = 0, t1 = Math.PI) => new THREE.SphereGeometry(r, a, b, 0, Math.PI * 2, t0, t1).scale(1, sy, 1).translate(x, y, z);
const glied = (r0, r1, a, b, seg = 6) => { // Zylinder von Punkt a nach b
  const d = b.clone().sub(a), g = new THREE.CylinderGeometry(r1, r0, d.length(), seg, 1, false);
  g.applyQuaternion(new THREE.Quaternion().setFromUnitVectors(V(0, 1, 0), d.normalize())); const m = a.clone().add(b).multiplyScalar(.5);
  return g.translate(m.x, m.y, m.z);
};
// part: 0 Oberteil, 1 Haut, 2 Haar/Mütze, 3 Hose
function mensch(steht, fein) {
  const h = steht ? .88 : .46, t = [];
  if (fein) {
    t.push([new THREE.CylinderGeometry(.2, .16, .52, 9, 2).scale(1.12, 1, .72).translate(0, h + .28, 0), 0]);
    t.push([sph(.205, 9, 4, 0, h + .53, 0, .42, 0, Math.PI / 2).scale(1.1, 1, .72), 0]);
    t.push([new THREE.CylinderGeometry(.05, .06, .1, 6).translate(0, h + .64, 0), 1]);
    t.push([sph(.1, 12, 9, 0, h + .775, .012, 1.2), 1]);
    t.push([new THREE.SphereGeometry(.113, 14, 9, 0, Math.PI * 2, 0, Math.PI * .6).scale(1, 1.16, 1.04).rotateX(-.5).translate(0, h + .795, -.006), 2]);
    t.push([new THREE.TorusGeometry(.085, .035, 5, 9).rotateX(Math.PI / 2 - .1).translate(0, h + .6, .01), 2]);
    for (const s of [-1, 1]) {
      const sch = V(s * .23, h + .48, 0), ell = V(s * .29, h + .22, .1), hand = steht ? V(s * .16, h + .3, .3) : V(s * .13, h + .1, .32);
      t.push([glied(.062, .055, sch, ell), 0], [glied(.052, .042, ell, hand), 0], [sph(.05, 6, 5, hand.x, hand.y, hand.z), 1]);
      if (steht) t.push([glied(.07, .095, V(s * .1, .04, 0), V(s * .1, h + .06, 0)), 3]);
      else t.push([glied(.095, .075, V(s * .1, h + .06, 0), V(s * .12, h + .05, .42)), 3], [glied(.05, .068, V(s * .12, .05, .46), V(s * .12, h + .06, .42)), 3]);
    }
  } else {
    t.push([new THREE.CylinderGeometry(.27, .19, .58, 5, 1, true).scale(1, 1, .62).translate(0, h + .29, 0), 0]);
    t.push([new THREE.ConeGeometry(.27, .1, 5, 1, true).scale(1, 1, .62).translate(0, h + .62, 0), 0]);
    t.push([new THREE.IcosahedronGeometry(.125, 0).scale(1, 1.15, 1).translate(0, h + .77, .015), 1]);
    t.push([new THREE.IcosahedronGeometry(.135, 0).scale(1, .95, 1).translate(0, h + .83, -.035), 2]);
    t.push([steht ? box(.32, .88, .2, 0, .44, 0) : box(.34, .16, .44, 0, h + .04, .2), 3]);
  }
  return merge(t);
}
function spielerGeo() {
  const t = [];
  t.push([new THREE.CylinderGeometry(.32, .24, .62, 8).scale(1.1, 1, .7).rotateX(.32).translate(0, 1.18, .08), 0]);
  t.push([sph(.16, 10, 8, 0, 1.63, .24, 1.05), 2], [sph(.12, 8, 6, 0, 1.58, .3), 1]);
  for (const s of [-1, 1]) {
    t.push([glied(.11, .17, V(s * .22, .34, .06), V(s * .15, .92, -.03), 7), 3], [glied(.09, .12, V(s * .24, .08, -.02), V(s * .22, .4, .08), 7), 0]);
    t.push([box(.09, .07, .34, s * .24, .05, .03), 3], [glied(.1, .1, V(s * .33, 1.38, .1), V(s * .3, 1.02, .4), 6), 0], [sph(.09, 6, 5, s * .26, 1, .46), 3]);
  }
  t.push([glied(.022, .022, V(-.3, 1.12, .4), V(.42, .05, 1.35), 5), 3], [box(.07, .09, .34, .47, .05, 1.48), 3]);
  return merge(t);
}
function sitzGeo() {
  return merge([[box(.45, .07, .4, 0, .42, .04), 0], [box(.45, .44, .06, 0, .66, -.19, -.14), 0, 1.05], [box(.05, .4, .22, 0, .2, -.02), 0, .5]]);
}
function teilMaterial(farbe = '#ffffff') {
  const m = new THREE.MeshLambertMaterial({ vertexColors: true, color: farbe });
  m.onBeforeCompile = (s) => {
    s.vertexShader = s.vertexShader.replace('#include <common>', '#include <common>\nattribute float part;attribute vec3 iA;attribute vec3 iB;attribute vec3 iC;attribute vec3 iD;')
      .replace('#include <color_vertex>', '#include <color_vertex>\nvColor.xyz *= part<.5?iA:(part<1.5?iB:(part<2.5?iC:iD));');
  };
  return m;
}
function band(pfad, y0, y1, { offen = false, uvLaenge = 1, aussen = false } = {}) { // senkrechter Streifen entlang [x,z]-Pfad
  const pos = [], uv = [], n = offen ? pfad.length - 1 : pfad.length; let l = 0;
  for (let i = 0; i < n; i++) {
    let a = pfad[i], b = pfad[(i + 1) % pfad.length]; const d = Math.hypot(b[0] - a[0], b[1] - a[1]); const u0 = l / uvLaenge, u1 = (l + d) / uvLaenge; l += d;
    const p = [[a, y0, u0, 0], [b, y0, u1, 0], [b, y1, u1, 1], [a, y0, u0, 0], [b, y1, u1, 1], [a, y1, u0, 1]]; if (aussen) p.reverse();
    for (const [q, y, u, v] of p) { pos.push(q[0], y, q[1]); uv.push(u, v); }
  }
  const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); g.computeVertexNormals(); g.userData.laenge = l; return g;
}
function rundRechteck(hx, hz, r, seg = 10) {
  const p = []; for (const [cx, cz, a0] of [[hx - r, hz - r, 0], [-hx + r, hz - r, 1], [-hx + r, -hz + r, 2], [hx - r, -hz + r, 3]])
    for (let i = 0; i <= seg; i++) { const a = (a0 + i / seg) * Math.PI / 2; p.push([cx + Math.cos(a) * r, cz + Math.sin(a) * r]); } return p;
}
const flaeche = (pfad, y, mat) => { const s = new THREE.Shape(pfad.map(([x, z]) => new THREE.Vector2(x, -z))); const g = new THREE.ShapeGeometry(s); g.rotateX(-Math.PI / 2).translate(0, y, 0); return new THREE.Mesh(g, mat); };
function leinwand(w, h, malen) { const c = document.createElement('canvas'); c.width = w; c.height = h; const x = c.getContext('2d'); malen(x, w, h); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8; t.userData = { x, w, h }; return t; }
const SCHRIFT = '"Barlow Condensed", "Arial Narrow", sans-serif';

function eisTextur() {
  return leinwand(2048, 1024, (x, w, h) => {
    const m = w / 60, X = (v) => (v + 30) * m, Z = (v) => (v + 15) * (h / 30), k = h / 30;
    const g = x.createRadialGradient(w / 2, h / 2, 60, w / 2, h / 2, w * .6); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#d5e7f2'); x.fillStyle = g; x.fillRect(0, 0, w, h);
    x.globalAlpha = .1; x.strokeStyle = '#7fa6bf'; const r = zufall('eis'); for (let i = 0; i < 500; i++) { x.beginPath(); const a = r() * w, b = r() * h; x.moveTo(a, b); x.quadraticCurveTo(a + (r() - .5) * 200, b + (r() - .5) * 120, a + (r() - .5) * 380, b + (r() - .5) * 200); x.stroke(); } x.globalAlpha = 1;
    const linie = (v, b, f) => { x.fillStyle = f; x.fillRect(X(v) - b * m / 2, 0, b * m, h); };
    linie(-26, .09, '#c8203c'); linie(26, .09, '#c8203c'); linie(-8.8, .32, '#1c4fa8'); linie(8.8, .32, '#1c4fa8'); linie(0, .32, '#c8203c');
    const kreis = (a, b, rad, f, voll) => { x.beginPath(); x.ellipse(X(a), Z(b), rad * m, rad * k, 0, 0, 7); if (voll) { x.fillStyle = f; x.fill(); } else { x.strokeStyle = f; x.lineWidth = 3; x.stroke(); } };
    for (const a of [-20, 20]) for (const b of [-7, 7]) { kreis(a, b, 4.5, '#c8203c'); kreis(a, b, .32, '#c8203c', 1); }
    for (const a of [-7, 7]) for (const b of [-7, 7]) kreis(a, b, .3, '#c8203c', 1);
    kreis(0, 0, 4.5, '#1c4fa8');
    for (const s of [-1, 1]) { x.beginPath(); x.ellipse(X(s * 26), Z(0), 1.8 * m, 1.8 * k, 0, s < 0 ? -Math.PI / 2 : Math.PI / 2, s < 0 ? Math.PI / 2 : Math.PI * 1.5); x.fillStyle = '#a9d4ef'; x.fill(); x.strokeStyle = '#c8203c'; x.stroke(); }
    x.fillStyle = '#7d1a33'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 ${2.6 * k}px ${SCHRIFT}`; x.fillText('BERLIN', w / 2, h / 2 + 4);
    x.fillStyle = 'rgba(22,36,74,.8)'; x.font = `800 ${2.1 * k}px ${SCHRIFT}`; x.fillText('EISBÄREN', X(-14.4), h / 2); x.fillText('EISBÄREN', X(14.4), h / 2);
  });
}
function bandTextur(gegner) {
  return leinwand(4096, 64, (x, w, h) => {
    x.fillStyle = '#0a1330'; x.fillRect(0, 0, w, h); const t = ['EISBÄREN BERLIN', 'UBER ARENA', `BERLIN GEGEN ${gegner.toUpperCase()}`, 'HARTMUT-NICKEL-KURVE'];
    const b = w / 8; for (let i = 0; i < 8; i++) { x.fillStyle = i % 2 ? '#f2f6fb' : '#8b1b38'; x.fillRect(i * b, 0, b, h); x.fillStyle = i % 2 ? '#12204a' : '#fff'; x.font = `800 46px ${SCHRIFT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t[i % 4], (i + .5) * b, h / 2 + 3, b - 30); }
  });
}
const personFarben = (r, fan) => {
  const pick = (a) => a[Math.floor(r() * a.length)];
  const hemd = r() < (fan ? .82 : .5) ? pick(['#7d1a33', '#8f2340', '#1b2c5a', '#7d1a33', '#cfd5de', '#152247', '#222a3f']) : pick(['#1c1f26', '#30343d', '#4a4f5a', '#3e5a4b', '#5b4636', '#7b8190', '#22384f', '#a34a3a']);
  return [hemd, pick(['#e9bd9d', '#dba583', '#f0cbb0', '#b57a55', '#8a5a3d', '#5e3b28', '#e3b18f']), pick(r() < .2 ? ['#7d1a33', '#16244a', '#5c1326', '#aab2c0'] : ['#2a1c14', '#4a3222', '#6e4c2c', '#16120f', '#9c7840', '#6f6d6b', '#5a3a28', '#33231a', '#1f1713']), pick(['#1d2433', '#2a3650', '#15171c', '#3b3f49', '#4a4334'])];
};

/* ---------- Arena ---------- */
export function erstelleArena(canvas, { onHover = () => {}, onBlock = () => {}, onSitz = () => {}, onHinweis = () => {}, ruhig = false } = {}) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance' });
  renderer.toneMapping = THREE.NeutralToneMapping; renderer.toneMappingExposure = 1;
  let dpr = Math.min(window.devicePixelRatio || 1, 2);
  const scene = new THREE.Scene(); scene.background = C(FARBE.nacht); scene.fog = new THREE.Fog(FARBE.nacht, 260, 520);
  const cam = new THREE.PerspectiveCamera(42, 1, .08, 700);

  scene.add(new THREE.HemisphereLight('#dbe8ff', '#4a4260', 2.3));
  const key = new THREE.DirectionalLight('#ffffff', 1.5); key.position.set(-20, 60, 30); scene.add(key);
  const rim = new THREE.DirectionalLight('#8fb6ff', .7); rim.position.set(40, 30, -50); scene.add(rim);
  const eislicht = new THREE.PointLight('#dff1ff', 900, 75, 1.7); eislicht.position.set(0, 13, 0); scene.add(eislicht);

  let spiel = { id: 'x', gegner: 'Gäste', kurz: 'GST', farbe: '#d8b400' };
  const auswahl = new Set(); // "block:index"
  let modus = 'uebersicht', aktiv = null, sitzIdx = -1, hoverB = null, hoverS = -1, filter = null;

  /* Eis, Bande, Tore */
  const eisPfad = rundRechteck(30, 15, 8.5, 12);
  const eis = flaeche(eisPfad, .02, new THREE.MeshBasicMaterial({ map: eisTextur() }));
  { const P = eis.geometry.attributes.position, uv = eis.geometry.attributes.uv; for (let i = 0; i < P.count; i++) uv.setXY(i, (P.getX(i) + 30) / 60, 1 - (P.getZ(i) + 15) / 30); } eis.material.color.set('#e4eef5'); scene.add(eis);
  scene.add(flaeche(rundRechteck(47, 35, 26, 16), -.02, new THREE.MeshLambertMaterial({ color: '#161b28' })));
  const DS = THREE.DoubleSide;
  scene.add(new THREE.Mesh(band(eisPfad, 0, .2), new THREE.MeshBasicMaterial({ color: '#d9ad1f', side: DS })));
  scene.add(new THREE.Mesh(band(eisPfad, .2, 1.0), new THREE.MeshLambertMaterial({ color: '#f5f7fa', side: DS, emissive: '#55606e' })));
  scene.add(new THREE.Mesh(band(eisPfad, 1.0, 1.1), new THREE.MeshBasicMaterial({ color: '#7d1a33', side: DS })));
  const glas = new THREE.Mesh(band(eisPfad, 1.1, 2.6), new THREE.MeshBasicMaterial({ color: '#bfe3f5', transparent: true, opacity: .07, side: DS, depthWrite: false })); scene.add(glas);
  scene.add(new THREE.Mesh(band(eisPfad, 2.56, 2.6), new THREE.MeshBasicMaterial({ color: '#dfeffa', transparent: true, opacity: .5, side: DS })));
  const rot = new THREE.MeshLambertMaterial({ color: '#d5203c', emissive: '#4a0710' }), netz = new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: .28, side: DS, depthWrite: false });
  for (const s of [-1, 1]) {
    const g = new THREE.Group(); const st = (a, b) => g.add(new THREE.Mesh(glied(.045, .045, a, b, 8), rot));
    st(V(0, 0, -.92), V(0, 1.22, -.92)); st(V(0, 0, .92), V(0, 1.22, .92)); st(V(0, 1.22, -.92), V(0, 1.22, .92)); st(V(.95, .04, -.7), V(.95, .04, .7)); st(V(0, .04, -.92), V(.95, .04, -.7)); st(V(0, .04, .92), V(.95, .04, .7));
    g.add(new THREE.Mesh(band([[0, -.92], [.95, -.7], [.95, .7], [0, .92]], 0, 1.2, { offen: true }), netz)); g.scale.x = s; g.position.x = s * 26; scene.add(g);
  }
  // Spieler- und Strafbänke
  const bankMat = new THREE.MeshLambertMaterial({ color: '#222a3d' });
  for (const [x0, x1, z] of [[-14, -.6, -16.2], [.6, 14, -16.2], [-7.2, -.6, 16.2], [.6, 7.2, 16.2]]) { const w = x1 - x0, b = new THREE.Mesh(new THREE.BoxGeometry(w, .5, .4), bankMat); b.position.set((x0 + x1) / 2, .4, z); scene.add(b); const r = new THREE.Mesh(new THREE.BoxGeometry(w, 1, .08), bankMat); r.position.set((x0 + x1) / 2, .6, z + Math.sign(z) * .9); scene.add(r); }

  /* Tribünen */
  const slabMat = new THREE.MeshLambertMaterial({ vertexColors: true, side: DS }), slabDunkel = new THREE.MeshLambertMaterial({ vertexColors: true, side: DS, color: '#666c78' });
  const sitzG = sitzGeo(), G = { fein: [mensch(false, true), mensch(true, true)], grob: [mensch(false, false), mensch(true, false)] };
  const mHell = teilMaterial(), mDunkel = teilMaterial('#7c8394');
  const sHell = new THREE.MeshLambertMaterial({ vertexColors: true }), sDunkel = new THREE.MeshLambertMaterial({ vertexColors: true, color: '#7c8394' });
  const teile = {}, klick = [];
  const buehne = new THREE.Group(); scene.add(buehne);
  const mixP = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  const cB = C(FARBE.beton), cT = C(FARBE.treppe), cR = C('#1c2130'), cG = C('#8f7d4a');

  for (const b of Object.values(BLOECKE)) {
    const pos = [], col = [];
    const quad = (a, b2, c, d, f) => { for (const p of [a, b2, c, a, c, d]) { pos.push(...p); col.push(f.r, f.g, f.b); } };
    const P = (p, y) => [p[0], y, p[1]];
    for (let r = 0; r < b.reihen; r++) {
      const t0 = r / b.reihen, t1 = (r + 1) / b.reihen, y = hoehe(b, r), yv = r ? hoehe(b, r - 1) : Math.max(-.02, y - (b.rang === 'oben' ? .7 : .6));
      const A0 = mixP(b.ia, b.aa, t0), B0 = mixP(b.ib, b.ab, t0), A1 = mixP(b.ia, b.aa, t1), B1 = mixP(b.ib, b.ab, t1), w = Math.hypot(A0[0] - B0[0], A0[1] - B0[1]) || 1, e = Math.min(.45, .6 / w);
      const seg = [[0, e, cT], [e, 1 - e, cB], [1 - e, 1, cT]];
      for (const [u, v, f] of seg) { const a = mixP(A0, B0, u), c = mixP(A0, B0, v), a1 = mixP(A1, B1, u), c1 = mixP(A1, B1, v); quad(P(a, y), P(c, y), P(c1, y), P(a1, y), f); quad(P(a, yv), P(c, yv), P(c, y), P(a, y), f === cT ? cG : cR); }
      quad(P(A0, y), P(A1, y), P(A1, Math.max(-.02, y - 1.4)), P(A0, Math.max(-.02, y - 1.4)), cR); quad(P(B0, y), P(B1, y), P(B1, Math.max(-.02, y - 1.4)), P(B0, Math.max(-.02, y - 1.4)), cR);
    }
    const yo = hoehe(b, b.reihen - 1); quad(P(b.aa, yo - 2), P(b.ab, yo - 2), P(b.ab, yo + 1), P(b.aa, yo + 1), cR);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); g.setAttribute('color', new THREE.Float32BufferAttribute(col, 3)); g.computeVertexNormals();
    const slab = new THREE.Mesh(g, slabMat); buehne.add(slab);
    // unsichtbare Klickfläche und Hervorhebung
    const hy0 = hoehe(b, 0) + .9, hy1 = yo + 1; const hg = new THREE.BufferGeometry();
    hg.setAttribute('position', new THREE.Float32BufferAttribute([...P(b.ia, hy0), ...P(b.ib, hy0), ...P(b.ab, hy1), ...P(b.ia, hy0), ...P(b.ab, hy1), ...P(b.aa, hy1)], 3));
    const hm = new THREE.Mesh(hg, new THREE.MeshBasicMaterial({ color: '#ffffff', transparent: true, opacity: 0, side: DS, depthWrite: false })); hm.userData.block = b.name; buehne.add(hm); klick.push(hm);
    const rand = new THREE.LineLoop(new THREE.BufferGeometry().setFromPoints([b.ia, b.ib].map((p) => V(p[0], hy0, p[1])).concat([b.ab, b.aa].map((p) => V(p[0], hy1, p[1])))), new THREE.LineBasicMaterial({ color: '#ffffff', transparent: true })); rand.visible = false; buehne.add(rand);
    teile[b.name] = { b, slab, hm, rand, mitte: V((b.mi[0] + b.ma[0]) / 2, (hy0 + hy1) / 2 - .4, (b.mi[1] + b.ma[1]) / 2), sitze: null, leute: null };
  }

  const suiteMitte = V(5.3, 5, 27);
  const M4 = new THREE.Matrix4(), Q = new THREE.Quaternion(), YA = V(0, 1, 0), S1 = V(1, 1, 1), cc = new THREE.Color();
  function fuellen() {
    for (const t of Object.values(teile)) {
      const { b } = t, frei = belegung(spiel.id, b.name), r = zufall('p' + spiel.id + b.name);
      if (!t.sitze && !b.steh) {
        t.sitze = new THREE.InstancedMesh(sitzG, sHell, b.plaetze.length);
        b.plaetze.forEach((p, i) => { Q.setFromAxisAngle(YA, Math.atan2(p.dx, p.dz)); t.sitze.setMatrixAt(i, M4.compose(V(p.x, p.y, p.z), Q, S1)); });
        t.sitze.computeBoundingSphere(); buehne.add(t.sitze);
      }
      if (t.leute) { for (const m of [t.leute, t.leuteFein]) { buehne.remove(m); m.geometry.dispose(); m.dispose(); } }
      const da = []; b.plaetze.forEach((_, i) => { if (!frei[i] && !(b.aus && r() < .5)) da.push(i); });
      const farb = [0, 1, 2, 3].map(() => new Float32Array(da.length * 3)); const mats = [];
      da.forEach((i, k) => {
        const p = b.plaetze[i], f = personFarben(r, b.rang === 'kurve' || b.steh); if (b.gast && r() < .7) f[0] = spiel.farbe;
        f.forEach((h, j) => { cc.set(h); farb[j].set([cc.r, cc.g, cc.b], k * 3); });
        Q.setFromAxisAngle(YA, Math.atan2(p.dx, p.dz) + (r() - .5) * .5); const s = .93 + r() * .14;
        mats.push(new THREE.Matrix4().compose(V(p.x + p.dx * .05, p.y + (b.steh && r() < .3 ? .03 : 0), p.z + p.dz * .05), Q, V(s, s, s)));
      });
      const bauen = (g0) => {
        const g = new THREE.BufferGeometry(); for (const n of ['position', 'normal', 'color', 'part']) g.setAttribute(n, g0.attributes[n]);
        ['iA', 'iB', 'iC', 'iD'].forEach((n, j) => g.setAttribute(n, new THREE.InstancedBufferAttribute(farb[j], 3)));
        const im = new THREE.InstancedMesh(g, mHell, Math.max(1, da.length)); im.count = da.length; mats.forEach((m, k) => im.setMatrixAt(k, m)); im.computeBoundingSphere(); buehne.add(im); return im;
      };
      t.leute = bauen(G.grob[b.steh ? 1 : 0]); t.leuteFein = bauen(G.fein[b.steh ? 1 : 0]); t.leuteFein.visible = false; t.da = da; t.mats = mats; t.frei = frei;
      faerben(b.name);
    }
    scene.userData.ribbon.map.dispose(); scene.userData.ribbon.map = ribbonTex(); anzeige(true);
  }
  function faerben(name) {
    const t = teile[name]; if (!t.sitze) return; const an = name === aktiv && modus === 'block';
    for (let i = 0; i < t.b.plaetze.length; i++) {
      const g = auswahl.has(name + ':' + i); cc.set(g ? FARBE.gewaehlt : t.frei[i] ? (an ? (i === hoverS ? '#ffffff' : FARBE.frei) : FARBE.frei0) : FARBE.sitz); t.sitze.setColorAt(i, cc);
    }
    t.sitze.instanceColor.needsUpdate = true;
  }
  function licht() { // Hell/Dunkel und Detailstufe je Block
    for (const [n, t] of Object.entries(teile)) {
      const nah = modus === 'sitz' || modus === 'suite';
      const hell = nah || (modus === 'block' ? n === aktiv : !filter || filter.includes(n));
      t.slab.material = hell ? slabMat : slabDunkel; if (t.sitze) t.sitze.material = hell ? sHell : sDunkel; if (!t.leute) continue;
      t.leute.material = t.leuteFein.material = hell ? mHell : mDunkel;
      const m = modus === 'suite' ? suiteMitte : aktiv && teile[aktiv].mitte; const fein = modus !== 'uebersicht' && m && m.distanceTo(t.mitte) < (modus === 'block' ? 16 : 13);
      t.leuteFein.visible = !!fein; t.leute.visible = !fein;
      t.rand.visible = n === hoverB && modus === 'uebersicht'; t.hm.material.opacity = n === hoverB && modus === 'uebersicht' ? .34 : 0;
    }
  }

  /* Suitenring, LED-Band, Wände */
  const obenPfad = []; for (const n of REIHENFOLGE.oben) { const b = BLOECKE[n]; obenPfad.push(n > '411' ? null : null); }
  obenPfad.length = 0;
  for (const n of REIHENFOLGE.oben) { const b = BLOECKE[n]; const paarP = [b.ia, b.ib]; const l = obenPfad.at(-1); if (l && Math.hypot(l[0] - paarP[0][0], l[1] - paarP[0][1]) > Math.hypot(l[0] - paarP[1][0], l[1] - paarP[1][1])) paarP.reverse(); else if (!l && paarP[0][0] < paarP[1][0]) paarP.reverse(); obenPfad.push(...paarP); }
  const suiteTex = leinwand(512, 256, (x, w, h) => {
    x.fillStyle = '#0c0f18'; x.fillRect(0, 0, w, h); for (let e = 0; e < 2; e++) for (let i = 0; i < 4; i++) {
      const g = x.createLinearGradient(0, e * 128, 0, e * 128 + 128); g.addColorStop(0, '#ffdca0'); g.addColorStop(1, '#8c5a2a'); x.fillStyle = g; x.fillRect(i * 128 + 5, e * 128 + 18, 118, 92); x.fillStyle = 'rgba(30,16,8,.72)'; for (let k = 0; k < 4; k++) { const a = i * 128 + 16 + k * 27 + (i + k + e) % 3 * 4; x.beginPath(); x.arc(a, e * 128 + 70, 6, 0, 7); x.fill(); x.fillRect(a - 8, e * 128 + 76, 16, 36); } x.fillStyle = '#0c0f18'; x.fillRect(i * 128 + 62, e * 128 + 18, 4, 92);
    }
  }); suiteTex.wrapS = THREE.RepeatWrapping;
  const suiteMat = new THREE.MeshBasicMaterial({ map: suiteTex, side: DS, color: '#d8d0c4' }); const suitenWand = {};
  for (let i = 0; i < obenPfad.length - 1; i++) { const g = band([obenPfad[i], obenPfad[i + 1]], 9.9, 14.7, { offen: true, uvLaenge: 11 }); const me = new THREE.Mesh(g, suiteMat); buehne.add(me); if (i % 2 === 0) suitenWand[REIHENFOLGE.oben[i / 2]] = me; }
  let ribbonTex = () => { const t = bandTextur(spiel.gegner); t.wrapS = THREE.RepeatWrapping; return t; };
  const vor = (p) => { const l = Math.hypot(...p) || 1; return [p[0] - p[0] / l * .12, p[1] - p[1] / l * .12]; };
  const ribbon = new THREE.Mesh(band(obenPfad.map(vor), 14.7, 15.7, { offen: true, uvLaenge: -62 }), new THREE.MeshBasicMaterial({ map: ribbonTex(), side: DS })); scene.userData.ribbon = ribbon.material; buehne.add(ribbon);
  // Ostseite: Restaurant-Ebenen über 211 bis 213
  const ost = []; for (let i = 0; i <= 14; i++) { const a = -1.12 + 2.24 * i / 14; ost.push([17 + Math.cos(a) * 34.4, Math.sin(a) * 38]); }
  const restMat = new THREE.MeshBasicMaterial({ map: suiteTex, side: DS, color: '#b9b2c9' });
  buehne.add(new THREE.Mesh(band(ost, 11.6, 14.9, { offen: true, uvLaenge: 11 }), restMat), new THREE.Mesh(band(ost.map(([x, z]) => [x + 2.4, z * 1.04]), 15.8, 19, { offen: true, uvLaenge: 11 }), restMat));
  buehne.add(new THREE.Mesh(band(ost.map(vor), 14.9, 15.8, { offen: true, uvLaenge: 62 }), ribbon.material));
  const wandMat = new THREE.MeshLambertMaterial({ color: '#0d1220', side: DS });
  const ostWand = new THREE.Mesh(band(ost.map(([x, z]) => [x + 3, z * 1.05]), 19, 27, { offen: true }), wandMat); ostWand.visible = false;
  buehne.add(ostWand, new THREE.Mesh(band(ost.map(([x, z]) => [x + .3, z]), 9, 11.6, { offen: true }), wandMat));

  /* Videowürfel */
  const wuerfel = new THREE.Group(); const wTex = leinwand(768, 432, () => {}); const wMat = new THREE.MeshBasicMaterial({ map: wTex }), dunkel = new THREE.MeshLambertMaterial({ color: '#10141f' });
  for (let i = 0; i < 4; i++) { const p = new THREE.Mesh(new THREE.PlaneGeometry(i % 2 ? 6.6 : 8.2, 4.4), wMat); const a = i * Math.PI / 2; const d = i % 2 ? 4.2 : 3.4; p.position.set(Math.sin(a) * d, 0, Math.cos(a) * d); p.rotation.y = a; wuerfel.add(p); }
  wuerfel.add(new THREE.Mesh(new THREE.BoxGeometry(8.3, 5, 6.7), dunkel)); const unt = new THREE.Mesh(new THREE.CylinderGeometry(3.4, 3.4, .8, 32, 1, true), ribbon.material); unt.position.y = -3.1; wuerfel.add(unt); wuerfel.position.y = 19.5; buehne.add(wuerfel);
  let wZeit = -1;
  function anzeige(neu) {
    const s = Math.floor(uhr); if (!neu && s === wZeit) return; wZeit = s; const { x, w, h } = wTex.userData; const rest = 1200 - (s % 1200);
    x.fillStyle = '#0b1534'; x.fillRect(0, 0, w, h); x.fillStyle = '#7d1a33'; x.fillRect(0, 0, w / 2, 250); x.fillStyle = spiel.farbe; x.fillRect(w / 2, 0, w / 2, 250); x.fillStyle = 'rgba(0,0,0,.28)'; x.fillRect(w / 2, 0, w / 2, 250);
    x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 74px ${SCHRIFT}`; x.fillText('EBB', w / 4, 58); x.fillText(spiel.kurz, w * .75, 58); x.font = `800 150px ${SCHRIFT}`; x.fillText('0', w / 4, 168); x.fillText('0', w * .75, 168);
    x.font = `800 120px ${SCHRIFT}`; x.fillText(`${String(Math.floor(rest / 60)).padStart(2, '0')}:${String(rest % 60).padStart(2, '0')}`, w / 2, 330); x.font = `700 38px ${SCHRIFT}`; x.fillStyle = '#9fc4ea'; x.fillText('1. DRITTEL', w / 2, 404); wTex.needsUpdate = true;
  }

  /* Spieler auf dem Eis */
  const sg = spielerGeo(), nS = 14; const sFarb = [0, 1, 2, 3].map(() => new Float32Array(nS * 3)); let spielerM;
  const heim = [[-24.6, 0], [-14, -5], [-14, 5], [-2, -7], [-1.4, 0], [-2, 7], [24.6, 0], [13, -5], [13, 5], [4, -7], [1.4, 0], [4, 7], [6, -11.5], [-9, 11.5]];
  function spielerBauen() {
    if (spielerM) scene.remove(spielerM);
    for (let i = 0; i < nS; i++) { const f = i < 6 ? ['#7d1a33', '#e3b18f', '#1f7a4d', '#16244a'] : i < 12 ? ['#f2f4f7', '#e3b18f', '#15171c', spiel.farbe] : ['#e8eaee', '#e3b18f', '#111111', '#111318']; f.forEach((h, j) => { cc.set(h); sFarb[j].set([cc.r, cc.g, cc.b], i * 3); }); }
    const g = sg.clone(); ['iA', 'iB', 'iC', 'iD'].forEach((n, j) => g.setAttribute(n, new THREE.InstancedBufferAttribute(sFarb[j].slice(), 3)));
    spielerM = new THREE.InstancedMesh(g, mHell, nS); spielerM.frustumCulled = false; scene.add(spielerM);
  }
  const schatten = new THREE.InstancedMesh(new THREE.CircleGeometry(.55, 14).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ color: '#4d6a80', transparent: true, opacity: .35, depthWrite: false }), nS); schatten.frustumCulled = false; scene.add(schatten);
  const puck = new THREE.Mesh(new THREE.CylinderGeometry(.09, .09, .05, 12), new THREE.MeshBasicMaterial({ color: '#0a0a0a' })); scene.add(puck);
  const pS = heim.map(() => V(0, 0, 0)); const ort = (i, t) => { const [x, z] = heim[i]; const tor = i % 6 === 0 && i < 12; const ax = tor ? .25 : i > 11 ? 5 : 6.5, az = tor ? .7 : i > 11 ? .8 : 4.6; const schub = tor || i > 11 ? 0 : Math.sin(t * .23) * 7; return [Math.max(-27, Math.min(27, x + schub + Math.sin(t * (.42 + i * .013) + i * 2.1) * ax)), Math.max(-12.6, Math.min(12.6, z + Math.cos(t * (.5 + i * .017) + i * 1.3) * az))]; };
  function spielen(t) {
    for (let i = 0; i < nS; i++) { const a = ort(i, t), b = ort(i, t + .08); let w = Math.atan2(b[0] - a[0], b[1] - a[1]); if (i % 6 === 0 && i < 12) w = i ? -Math.PI / 2 : Math.PI / 2; pS[i].set(a[0], .02, a[1]); Q.setFromAxisAngle(YA, w); spielerM.setMatrixAt(i, M4.compose(pS[i], Q, S1)); schatten.setMatrixAt(i, M4.makeTranslation(a[0], .035, a[1])); }
    spielerM.instanceMatrix.needsUpdate = schatten.instanceMatrix.needsUpdate = true;
    const folge = [4, 2, 5, 3, 9, 7, 10, 11, 8, 1]; const k = t / 1.7, a = folge[Math.floor(k) % 10], b = folge[(Math.floor(k) + 1) % 10], f = Math.min(1, Math.max(0, (k % 1 - .45) / .55)); puck.position.lerpVectors(pS[a], pS[b], f); puck.position.y = .06;
  }

  /* Fahnen in der Kurve */
  const fahnen = []; { const r = zufall('fahnen'); for (let i = 0; i < 18; i++) { const n = REIHENFOLGE.kurve[i % 6], b = BLOECKE[n], p = b.plaetze[Math.floor((.35 + r() * .6) * b.plaetze.length)]; const g = new THREE.Group(); const st = new THREE.Mesh(new THREE.CylinderGeometry(.02, .02, 2.6, 5).translate(0, 1.3, 0), dunkel); const pl = new THREE.PlaneGeometry(1.7, 1.1, 6, 1).translate(.87, 2, 0); const t = new THREE.Mesh(pl, new THREE.MeshLambertMaterial({ color: ['#8b1b38', '#f0f3f7', '#1a2c5e'][i % 3], side: DS, emissive: ['#2a0610', '#333333', '#060c20'][i % 3] })); g.add(st, t); g.position.set(p.x, p.y + 1.5, p.z); g.userData = { f: 1 + r(), p: r() * 6, w: r() * 6 }; g.rotation.y = g.userData.w; buehne.add(g); fahnen.push(g); } }

  /* Gebäudehülle */
  const huelle = new THREE.Group(); scene.add(huelle); const HX = 73, HZ = 54.5, MX = -5;
  const huellP = (a, sx = HX, sz = HZ, e = 3.2) => { const c = Math.cos(a), s = Math.sin(a), k = Math.pow(Math.pow(Math.abs(c), e) + Math.pow(Math.abs(s), e), -1 / e); return [MX + c * k * sx, s * k * sz]; };
  const lamMat = new THREE.MeshLambertMaterial({ color: '#c9dcf0', transparent: true, opacity: .9, emissive: '#1d3350' });
  const nL = 260, lam = new THREE.InstancedMesh(new THREE.BoxGeometry(.28, 1, 1.5), lamMat, nL);
  for (let i = 0; i < nL; i++) { const a = i / nL * Math.PI * 2, p = huellP(a), q = huellP(a + .01); Q.setFromAxisAngle(YA, Math.atan2(q[0] - p[0], q[1] - p[1]) + Math.PI / 2); const h = 24.5 + Math.cos(a) * -2.5; lam.setMatrixAt(i, M4.compose(V(p[0], h / 2 - 2, p[1]), Q, V(1, h, 1))); } lam.computeBoundingSphere(); huelle.add(lam);
  const ledTex = leinwand(2048, 256, (x, w, h) => { const g = x.createLinearGradient(0, 0, w, 0); g.addColorStop(0, '#12204a'); g.addColorStop(.5, '#8b1b38'); g.addColorStop(1, '#12204a'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#fff'; x.font = `800 190px ${SCHRIFT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('EISBÄREN BERLIN', w / 2, h / 2 + 10); x.fillStyle = 'rgba(0,0,0,.18)'; for (let i = 0; i < w; i += 8) x.fillRect(i, 0, 2, h); });
  const ledP = []; for (let i = 0; i <= 40; i++) ledP.push(huellP(Math.PI - .62 + 1.24 * i / 40, HX + 1.2, HZ + 1.2)); const ledG = band(ledP, 7, 19, { offen: true }); { const uv = ledG.attributes.uv, l = ledG.userData.laenge; for (let i = 0; i < uv.count; i++) uv.setX(i, 1 - uv.getX(i) / l); }
  const led = new THREE.Mesh(ledG, new THREE.MeshBasicMaterial({ map: ledTex, side: THREE.BackSide, transparent: true })); led.material.map.wrapS = THREE.RepeatWrapping; huelle.add(led);
  const boden = flaeche(Array.from({ length: 80 }, (_, i) => huellP(i / 80 * Math.PI * 2, HX + 60, HZ + 60, 2.2)), -2.1, new THREE.MeshBasicMaterial({ color: '#0a1020' })); scene.add(boden);
  scene.add(flaeche(Array.from({ length: 80 }, (_, i) => huellP(i / 80 * Math.PI * 2)), -2, new THREE.MeshBasicMaterial({ color: '#0c1222' })));
  const dach = new THREE.Group(); huelle.add(dach); const tr = new THREE.MeshLambertMaterial({ color: '#dce9f7', transparent: true, emissive: '#2b4468' }), pan = new THREE.MeshBasicMaterial({ color: '#5d7ea6', transparent: true, opacity: .2, side: DS, depthWrite: false });
  { const nR = 84, stufen = [[1, 23.6], [.86, 27.4], [.7, 30], [.56, 31.4], [.44, 32]]; const seg = []; const pp = [], id = [];
    for (let i = 0; i < nR; i++) for (let s = 0; s < stufen.length; s++) { const a = i / nR * Math.PI * 2, q = huellP(a, HX * stufen[s][0], HZ * stufen[s][0], 3.2 - s * .1), y = stufen[s][1] + (s ? 0 : Math.cos(a) * -2.5); pp.push(q[0], y, q[1]); }
    const at = (i, s) => V(...pp.slice(((i % nR) * stufen.length + s) * 3, ((i % nR) * stufen.length + s) * 3 + 3));
    for (let i = 0; i < nR; i++) for (let s = 0; s < stufen.length; s++) { if (s < stufen.length - 1) { seg.push([at(i, s), at(i, s + 1), .2]); const o = (a, b) => (a % nR) * stufen.length + b; id.push(o(i, s), o(i + 1, s), o(i + 1, s + 1), o(i, s), o(i + 1, s + 1), o(i, s + 1)); } seg.push([at(i, s), at(i + 1, s), s === stufen.length - 1 ? .5 : .14]); }
    const im = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 1), tr, seg.length); seg.forEach(([a, b, d], i) => { const v = b.clone().sub(a), l = v.length(); Q.setFromUnitVectors(V(0, 0, 1), v.normalize()); im.setMatrixAt(i, M4.compose(a.clone().add(b).multiplyScalar(.5), Q, V(d, d * 1.6, l))); }); im.computeBoundingSphere(); dach.add(im);
    const g = new THREE.BufferGeometry(); g.setAttribute('position', new THREE.Float32BufferAttribute(pp, 3)); g.setIndex(id); dach.add(new THREE.Mesh(g, pan)); }
  // Innenansicht: dunkle Decke mit Lichttraversen
  const decke = new THREE.Group(); scene.add(decke); decke.add(flaeche(Array.from({ length: 60 }, (_, i) => huellP(i / 60 * Math.PI * 2)), 29.5, new THREE.MeshBasicMaterial({ color: '#0b0f1a', side: DS })));
  const trav = new THREE.MeshLambertMaterial({ color: '#39435a' }), lampe = new THREE.MeshBasicMaterial({ color: '#f4f9ff' });
  for (let i = -5; i <= 5; i++) { const t = new THREE.Mesh(new THREE.BoxGeometry(.5, .9, 96), trav); t.position.set(i * 10 - 2, 28.4, 0); decke.add(t); for (const z of [-19, -13, 13, 19]) { if (Math.abs(i) > 3) continue; const l = new THREE.Mesh(new THREE.BoxGeometry(2.4, .15, .5), lampe); l.position.set(i * 10 - 2, 27.8, z); decke.add(l); } }
  for (const z of [-30, 0, 30]) { const t = new THREE.Mesh(new THREE.BoxGeometry(120, .7, .4), trav); t.position.set(-2, 28.3, z); decke.add(t); } decke.visible = false;

  /* Suite */
  const suite = new THREE.Group(); suite.visible = false; scene.add(suite); const SX = 5.3, SZ = 41.2, SY = 10.5; suite.position.set(SX, SY, SZ);
  { const holz = leinwand(512, 512, (x, w, h) => { const r = zufall('holz'); for (let i = 0; i < 16; i++) { const l = 24 + r() * 9; x.fillStyle = `hsl(26,38%,${l}%)`; x.fillRect(i * 32, 0, 32, h); x.fillStyle = 'rgba(0,0,0,.5)'; x.fillRect(i * 32, 0, 4, h); x.fillStyle = 'rgba(255,220,170,.06)'; for (let k = 0; k < 5; k++) x.fillRect(i * 32 + 6 + r() * 22, 0, 1.5, h); } });
    const parkett = leinwand(512, 512, (x, w, h) => { const r = zufall('boden'); for (let i = 0; i < 8; i++) for (let k = 0; k < 4; k++) { x.fillStyle = `hsl(30,34%,${36 + r() * 9}%)`; x.fillRect(i * 64, k * 128 + (i % 2) * 64 - 64, 63, 127); x.fillRect(i * 64, 448 + (i % 2) * 64, 63, 127); } }); parkett.wrapS = parkett.wrapT = THREE.RepeatWrapping; parkett.repeat.set(2, 2);
    const L = (c, e) => new THREE.MeshLambertMaterial(typeof c === 'string' ? { color: c, emissive: e || '#000000' } : { map: c, side: DS });
    const add = (g, m, x = 0, y = 0, z = 0) => { const o = new THREE.Mesh(g, m); o.position.set(x, y, z); suite.add(o); return o; };
    const leder = L('#4a1420', '#120406'), dunkelL = L('#241a17', '#0a0605'), messing = L('#c79a52', '#3a2508'), stein = L('#efe9df', '#3a352c'), hw = L(holz), rahmen = L('#0d0f14');
    add(new THREE.BoxGeometry(9.4, .1, 8.4), L(parkett), 0, -.05, 0); add(new THREE.BoxGeometry(9.4, .1, 8.4), L('#8a6a48', '#2a1d10'), 0, 3.15, 0);
    add(new THREE.BoxGeometry(.12, 3.2, 8.4), hw, -4.7, 1.6, 0); add(new THREE.BoxGeometry(.12, 3.2, 8.4), hw, 4.7, 1.6, 0); add(new THREE.BoxGeometry(9.4, 3.2, .12), hw, 0, 1.6, 4.2);
    for (const x of [-4.6, -1.55, 1.55, 4.6]) add(new THREE.BoxGeometry(.09, 3.1, .12), rahmen, x, 1.55, -4.2); add(new THREE.BoxGeometry(9.4, .14, .14), rahmen, 0, 3.05, -4.2); add(new THREE.BoxGeometry(9.4, .34, .16), rahmen, 0, .17, -4.2);
    add(new THREE.BoxGeometry(6.6, .08, .62), stein, -.6, 1.06, -2.7); add(new THREE.BoxGeometry(6.3, 1, .08), hw, -.6, .52, -2.55);
    for (let i = 0; i < 5; i++) { const x = -3.2 + i * 1.3; add(new THREE.CylinderGeometry(.24, .22, .1, 18), leder, x, .74, -1.85); add(new THREE.CylinderGeometry(.25, .25, .3, 18, 1, true, -1, 2), new THREE.MeshLambertMaterial({ color: '#4a1420', side: DS }), x, .92, -1.85); add(new THREE.CylinderGeometry(.03, .03, .7, 8), messing, x, .36, -1.85); add(new THREE.CylinderGeometry(.22, .24, .04, 18), messing, x, .02, -1.85); }
    for (let i = 0; i < 3; i++) { const x = -2.4 + i * 1.8; add(new THREE.CylinderGeometry(.008, .008, .9, 5), rahmen, x, 2.7, -2.7); add(new THREE.ConeGeometry(.2, .24, 20, 1, true), new THREE.MeshLambertMaterial({ color: '#e0b56c', side: DS, emissive: '#8a5a1c' }), x, 2.2, -2.7); add(new THREE.SphereGeometry(.07, 10, 8), new THREE.MeshBasicMaterial({ color: '#fff0c8' }), x, 2.12, -2.7); }
    const sofa = (x, z, w, a) => { const g = new THREE.Group(); const p = (gg, m, X, Y, Z) => { const o = new THREE.Mesh(gg, m); o.position.set(X, Y, Z); g.add(o); }; p(new THREE.BoxGeometry(w, .3, .9), leder, 0, .3, 0); p(new THREE.BoxGeometry(w, .55, .22), leder, 0, .62, -.38); for (const s of [-1, 1]) p(new THREE.BoxGeometry(.2, .5, .9), leder, s * (w / 2 - .1), .4, 0); for (let i = 0; i < Math.round(w / .8); i++) p(new THREE.BoxGeometry(w / Math.round(w / .8) - .24, .12, .6), dunkelL, (i + .5) * w / Math.round(w / .8) - w / 2, .5, .08); g.position.set(x, 0, z); g.rotation.y = a; suite.add(g); };
    sofa(3.8, 1.2, 3, -Math.PI / 2); sofa(1.2, 3.5, 2.4, Math.PI); add(new THREE.CylinderGeometry(.55, .55, .05, 32), stein, 1.9, .42, 1.3); add(new THREE.CylinderGeometry(.05, .25, .4, 16), messing, 1.9, .2, 1.3); add(new THREE.CylinderGeometry(1.9, 1.9, .015, 40), L('#3a2f33'), 1.9, .01, 1.4);
    for (const x of [-2.6, 2.6]) add(new THREE.BoxGeometry(.08, .03, 6.4), new THREE.MeshBasicMaterial({ color: '#ffe6b8' }), x, 3.08, .4);
    // Ledersessel auf dem Balkon
    add(new THREE.BoxGeometry(9.4, .12, 2.2), L('#262b38'), 0, -.28, -5.3); add(new THREE.BoxGeometry(9.4, .05, .06), messing, 0, .72, -6.3); add(new THREE.PlaneGeometry(9.4, .9), new THREE.MeshBasicMaterial({ color: '#bfe3f5', transparent: true, opacity: .1, side: DS }), 0, .25, -6.3);
    for (let i = 0; i < 4; i++) { const x = -2.7 + i * 1.8; add(new THREE.BoxGeometry(.62, .16, .6), leder, x, .16, -5.3); add(new THREE.BoxGeometry(.62, .62, .14), leder, x, .5, -4.98); }
    const pl = new THREE.PointLight('#ffd9a0', 26, 11, 1.6); pl.position.set(0, 2.6, .8); suite.add(pl); }

  /* ---------- Kamera ---------- */
  const zustand = { pos: V(0, 0, 0), ziel: V(0, 0, 0), fov: 42 }; let flug = null;
  const orbit = { a: 2.25, h: .82, d: 1.14, az: 2.25, hz: .82, dz: 1.14 }; const blick = { yaw: 0, pitch: 0, yz: 0, pz: 0, basis: V(0, 0, -1) }; const schwenk = { x: 0, y: 0, z: 1, xz: 0, yz: 0, zz: 1 };
  const hoch = () => cam.aspect < 1;
  function orbitPose() { const r = (cam.aspect < 1 ? 172 / Math.pow(cam.aspect, .62) : 158 / Math.min(1.25, Math.pow(cam.aspect, .35))) * orbit.d; const c = Math.cos(orbit.h), y = Math.sin(orbit.h); return { pos: V(Math.sin(orbit.a) * c * r + MX, y * r, Math.cos(orbit.a) * c * r), ziel: V(MX, hoch() ? 2 : -4, 0), fov: 42 }; }
  function blockPose() {
    const t = teile[aktiv], b = t.b, f = 40 * Math.PI / 180; const breite = Math.max(Math.hypot(b.aa[0] - b.ab[0], b.aa[1] - b.ab[1]), 7) + 2.4, hoeheB = Math.hypot(Math.hypot(b.mi[0] - b.ma[0], b.mi[1] - b.ma[1]), hoehe(b, b.reihen - 1) - b.h0) + 2.2;
    const d = Math.max(breite / 2 / Math.tan(f / 2) / cam.aspect, hoeheB * .5 / Math.tan(f / 2)) * 1.12 * schwenk.z; const nx = b.blick[0], nz = b.blick[1]; const ne = .62;
    const ziel = t.mitte.clone(); ziel.x += -nz * schwenk.x; ziel.z += nx * schwenk.x; ziel.y += schwenk.y - (hoch() ? 1.2 : .9);
    return { pos: V(ziel.x + nx * Math.cos(ne) * d, ziel.y + Math.sin(ne) * d, ziel.z + nz * Math.cos(ne) * d), ziel, fov: 40 };
  }
  function blickPose(pos, basis, fov) { const yaw = Math.atan2(basis.x, basis.z) + blick.yaw, p = Math.asin(basis.y) + blick.pitch; return { pos, ziel: pos.clone().add(V(Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)).multiplyScalar(20)), fov }; }
  let suitePos = 'lounge'; const SP = { lounge: [V(-3.2, 1.62, 3.3), V(.9, .85, -5)], bar: [V(-.8, 1.62, -.6), V(-.3, .7, -9)], fenster: [V(0, 1.35, -4.85), V(-.2, -3.4, -26)] };
  function pose() {
    if (modus === 'uebersicht') return orbitPose(); if (modus === 'block') return blockPose();
    if (modus === 'sitz') { const p = teile[aktiv].b.plaetze[sitzIdx], y = p.y + (teile[aktiv].b.steh ? 1.76 : 1.42) + (hoch() ? .16 : 0); const pos = V(p.x + p.dx * .1, y, p.z + p.dz * .1); return blickPose(pos, V(p.x * .12, y > 14 ? 1.5 : 1, p.z * .12).sub(pos).normalize(), hoch() ? 74 : 60); }
    const [a, z] = SP[suitePos], pos = a.clone().add(suite.position); return blickPose(pos, z.clone().add(suite.position).sub(pos).normalize(), hoch() ? 80 : 62);
  }
  function starteFlug(dauer = 1.7) {
    blick.yaw = blick.pitch = blick.yz = blick.pz = 0; Object.assign(schwenk, { x: 0, y: 0, z: 1, xz: 0, yz: 0, zz: 1 }); const z = pose();
    if (ruhig) { flug = null; return; } const von = { pos: zustand.pos.clone(), ziel: zustand.ziel.clone(), fov: zustand.fov }; const w = von.pos.distanceTo(z.pos); flug = { von, t: 0, dauer: w < 4 ? .7 : dauer, hub: Math.min(6, w * .07) };
  }
  let huelleZiel = 1, dachZiel = 1, huelleO = 1, dachO = 1;
  function zeige(neu) {
    const alt = aktiv, war = modus; modus = neu; hoverS = -1; canvas.style.cursor = 'grab';
    const innen = modus === 'sitz' || modus === 'suite'; huelleZiel = modus === 'uebersicht' ? 1 : 0; if (modus !== 'uebersicht') dachZiel = 0;
    decke.visible = ostWand.visible = innen; wuerfel.visible = modus !== 'block'; suite.visible = modus === 'suite'; if (suitenWand['419']) suitenWand['419'].visible = modus !== 'suite';
    licht(); for (const n of new Set([alt, aktiv, war && aktiv])) if (n) faerben(n); versteckeEigenen();
  }
  let versteckt = null;
  function versteckeEigenen() { // eigener Sitz und Vordermann-Kollisionen ausblenden
    if (versteckt) { versteckt.t.sitze && versteckt.t.sitze.setMatrixAt(versteckt.i, versteckt.m); versteckt.t.sitze && (versteckt.t.sitze.instanceMatrix.needsUpdate = true); versteckt = null; }
    const t = aktiv && teile[aktiv]; if (modus !== 'sitz' || !t.sitze) return; const m = new THREE.Matrix4(); t.sitze.getMatrixAt(sitzIdx, m); versteckt = { t, i: sitzIdx, m: m.clone() }; t.sitze.setMatrixAt(sitzIdx, new THREE.Matrix4().makeScale(0, 0, 0)); t.sitze.instanceMatrix.needsUpdate = true;
  }

  /* ---------- Eingabe ---------- */
  const ray = new THREE.Raycaster(), maus = new THREE.Vector2(); const zeiger = new Map(); let zug = null, kneif = 0;
  const rel = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
  function blockBei(e) { const [x, y, w, h] = rel(e); maus.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(maus, cam); const t = ray.intersectObjects(klick, false).filter((k) => !filter || filter.includes(k.object.userData.block))[0]; return t ? t.object.userData.block : null; }
  const vP = V(0, 0, 0);
  function sitzBei(e, touch) {
    const t = teile[aktiv], [x, y, w, h] = rel(e); let best = -1, bd = touch ? 30 : 20; if (t.b.steh) return -1;
    t.b.plaetze.forEach((p, i) => { if (!t.frei[i]) return; vP.set(p.x, p.y + .55, p.z).project(cam); if (vP.z > 1) return; const d = Math.hypot((vP.x + 1) / 2 * w - x, (1 - vP.y) / 2 * h - y); if (d < bd) { bd = d; best = i; } }); return best;
  }
  const on = (n, f, o) => canvas.addEventListener(n, f, o);
  on('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); zeiger.set(e.pointerId, e); zug = { x: e.clientX, y: e.clientY, weg: 0 }; if (zeiger.size === 2) { const [a, b] = [...zeiger.values()]; kneif = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } autoDreh = false; canvas.style.cursor = 'grabbing'; });
  on('pointermove', (e) => {
    if (zeiger.has(e.pointerId) && zug) {
      zeiger.set(e.pointerId, e);
      if (zeiger.size === 2) { const [a, b] = [...zeiger.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoom(kneif / d); kneif = d; zug.weg = 99; return; }
      const dx = e.clientX - zug.x, dy = e.clientY - zug.y; zug.x = e.clientX; zug.y = e.clientY; zug.weg += Math.abs(dx) + Math.abs(dy); if (zug.weg < 6) return;
      if (modus === 'uebersicht') { orbit.az -= dx * .005; orbit.hz = Math.max(.34, Math.min(1.35, orbit.hz + dy * .004)); }
      else if (modus === 'block') { const l = 11, b = teile[aktiv].b; schwenk.xz = Math.max(-l, Math.min(l, schwenk.xz - dx * .022 * schwenk.z)); schwenk.yz = Math.max(-7, Math.min(7, schwenk.yz + dy * .022 * schwenk.z)); }
      else { blick.yz = Math.max(-1.9, Math.min(1.9, blick.yz + dx * .0036)); blick.pz = Math.max(-.7, Math.min(.8, blick.pz + dy * .003)); }
      return;
    }
    if (e.pointerType === 'touch' || flug) return;
    if (modus === 'uebersicht') { const n = blockBei(e); if (n !== hoverB) { hoverB = n; licht(); } canvas.style.cursor = n ? 'pointer' : 'grab'; onHover(n ? { art: 'block', name: n, x: e.clientX, y: e.clientY } : null); }
    else if (modus === 'block') { const i = sitzBei(e); if (i !== hoverS) { hoverS = i; faerben(aktiv); } canvas.style.cursor = i >= 0 ? 'pointer' : 'grab'; onHover(i >= 0 ? { art: 'sitz', name: aktiv, i, x: e.clientX, y: e.clientY } : null); }
  });
  const ende = (e) => { const klickte = zug && zug.weg < 8 && zeiger.size === 1; zeiger.delete(e.pointerId); if (!zeiger.size) { zug = null; canvas.style.cursor = 'grab'; } if (!klickte || e.type !== 'pointerup' || flug) return; const touch = e.pointerType === 'touch'; if (modus === 'uebersicht') { const n = blockBei(e); if (n) onBlock(n); } else if (modus === 'block') { const i = sitzBei(e, touch); if (i >= 0) onSitz(aktiv, i); } };
  on('pointerup', ende); on('pointercancel', ende); on('pointerleave', () => { if (!zug) { if (hoverB) { hoverB = null; licht(); } onHover(null); } });
  function zoom(f) { if (modus === 'uebersicht') orbit.dz = Math.max(.42, Math.min(1.3, orbit.dz * f)); else if (modus === 'block') schwenk.zz = Math.max(.4, Math.min(1.7, schwenk.zz * f)); }
  on('wheel', (e) => { e.preventDefault(); autoDreh = false; zoom(Math.exp(e.deltaY * .0011)); }, { passive: false });

  /* ---------- Schleife ---------- */
  let uhr = 0, letzte = 0, lauft = false, autoDreh = !ruhig, raf = 0, dauerS = 0, dauerN = 0;
  function groesse() { const r = canvas.parentElement.getBoundingClientRect(); if (!r.width) return; renderer.setPixelRatio(dpr); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; }
  const ro = new ResizeObserver(groesse); ro.observe(canvas.parentElement);
  function schritt(dt) {
    uhr += dt; const k = ruhig ? 1 : 1 - Math.exp(-dt * 9);
    if (autoDreh && modus === 'uebersicht' && !hoverB) orbit.az += dt * .045;
    orbit.a += (orbit.az - orbit.a) * k; orbit.h += (orbit.hz - orbit.h) * k; orbit.d += (orbit.dz - orbit.d) * k; blick.yaw += (blick.yz - blick.yaw) * k; blick.pitch += (blick.pz - blick.pitch) * k; schwenk.x += (schwenk.xz - schwenk.x) * k; schwenk.y += (schwenk.yz - schwenk.y) * k; schwenk.z += (schwenk.zz - schwenk.z) * k;
    const z = pose();
    if (flug) { flug.t += dt / flug.dauer; const e = ease(Math.min(1, flug.t)); zustand.pos.lerpVectors(flug.von.pos, z.pos, e); zustand.pos.y += Math.sin(e * Math.PI) * flug.hub; zustand.ziel.lerpVectors(flug.von.ziel, z.ziel, e); zustand.fov = flug.von.fov + (z.fov - flug.von.fov) * e; if (flug.t >= 1) flug = null; } else { zustand.pos.copy(z.pos); zustand.ziel.copy(z.ziel); zustand.fov = z.fov; }
    cam.position.copy(zustand.pos); cam.lookAt(zustand.ziel); cam.fov = zustand.fov; cam.near = Math.max(.08, Math.min(30, (zustand.pos.y - 34) * .5)); cam.updateProjectionMatrix(); // weit weg: größere Nahgrenze, sonst flimmert das Eis
    const kk = ruhig ? 1 : 1 - Math.exp(-dt * 3.2); huelleO += (Math.min(huelleZiel, dachZiel ? 1 : .3) - huelleO) * kk; dachO += (dachZiel - dachO) * kk;
    huelle.visible = huelleO > .02; dach.visible = dachO > .02; lamMat.opacity = .9 * huelleO; led.material.opacity = huelleO; tr.opacity = dachO; pan.opacity = .2 * dachO; lamMat.depthWrite = huelleO > .6; tr.depthWrite = dachO > .6;
    if (!ruhig || !spielerM.userData.an) { spielen(uhr + 20); spielerM.userData.an = true; }
    if (!ruhig) { scene.userData.ribbon.map.offset.x = uhr * .012; for (const f of fahnen) f.rotation.set(Math.sin(uhr * f.userData.f * 1.6 + f.userData.p) * .3, f.userData.w + Math.sin(uhr * f.userData.f + f.userData.p) * .6, Math.sin(uhr * f.userData.f * 2 + f.userData.p) * .45); }
    anzeige(); renderer.render(scene, cam);
  }
  function tick(t) {
    if (!lauft) return; raf = requestAnimationFrame(tick); const roh = (t - letzte) / 1000; letzte = t; const dt = Math.min(.05, roh); schritt(dt);
    if (roh < .5) { dauerS += roh; dauerN++; } if (dauerN >= 45) { const m = dauerS / dauerN; dauerS = dauerN = 0; if (m > .034 && dpr > .8) { dpr = Math.max(.75, dpr * .78); groesse(); } }
  }
  spielerBauen(); groesse(); fuellen(); Object.assign(zustand, { pos: orbitPose().pos, ziel: orbitPose().ziel }); licht();

  return {
    start() { if (lauft) return; lauft = true; letzte = performance.now(); raf = requestAnimationFrame(tick); }, stop() { lauft = false; cancelAnimationFrame(raf); },
    setSpiel(s) { spiel = s; spielerBauen(); fuellen(); licht(); },
    uebersicht({ dachAuf = true } = {}) { aktiv && faerben(aktiv); const a = aktiv; aktiv = null; dachZiel = dachAuf ? 0 : 1; if (a) { const m = teile[a].mitte; orbit.a = orbit.az = Math.atan2(-m.x, -m.z); } orbit.dz = 1.14; zeige('uebersicht'); if (a) faerben(a); starteFlug(1.8); },
    dachAuf() { dachZiel = 0; },
    block(n) { const a = aktiv; hoverB = null; aktiv = n; zeige('block'); if (a) faerben(a); starteFlug(1.9); },
    sitz(n, i) { const a = aktiv; hoverB = null; aktiv = n; sitzIdx = i; zeige('sitz'); if (a) faerben(a); starteFlug(1.9); },
    suite(p) { aktiv = null; suitePos = p; const war = modus; zeige('suite'); starteFlug(war === 'suite' ? 1.2 : 2.1); },
    setAuswahl(liste) { const alt = new Set([...auswahl].map((k) => k.split(':')[0])); auswahl.clear(); liste.forEach((k) => auswahl.add(k)); for (const n of new Set([...alt, ...liste.map((k) => k.split(':')[0])])) if (teile[n]) faerben(n); },
    setFilter(f) { filter = f; licht(); }, setHover(n) { hoverB = n; licht(); },
    blickrichtung() { const d = zustand.ziel.clone().sub(zustand.pos); return { x: zustand.pos.x, z: zustand.pos.z, w: Math.atan2(d.z, d.x) }; },
    bild(dt = 0, n = 1) { for (let i = 0; i < n; i++) schritt(dt); }, // für Prüfungen und Vorschaubilder
    get modus() { return modus; }, get flug() { return !!flug; }, orbit,
    projiziere(n, i) { const p = teile[n].b.plaetze[i]; const v = V(p.x, p.y + .55, p.z).project(cam); const r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
    projiziereBlock(n) { const v = teile[n].mitte.clone().project(cam); const r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; },
    info: () => renderer.info.render,
  };
}
