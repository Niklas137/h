// 3D-Arena: Uber Platz -> Übersicht -> Block -> Blick vom Platz -> Suite. Ohne Netzwerkzugriffe.
import * as THREE from 'three';
import { BLOECKE, belegung, zufall } from './arena-plan.js';
import { TEX } from './bilder.js';
import { V, C, klemm, rauschen } from './3d/grund.js';
import { baueEis } from './3d/eis.js';
import { baueTribuenen, blockNr, EXTRA } from './3d/tribuene.js';
import { baueRing, baueFahnen, MOTIV } from './3d/innen.js';
import { baueWuerfel } from './3d/wuerfel.js';
import { baueDach } from './3d/dach.js';
import { leseFiguren, publikum, person, sitzreihen } from './3d/publikum.js';
import { baueAussen, BRUNNEN } from './3d/aussen.js';
import { baueSuite, SUITE } from './3d/suite.js';
import { bildkette, spiegel } from './3d/bild.js';

const ease = (t) => (t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2), BL = Object.values(BLOECKE), MX = -5;

export function erstelleArena(canvas, { onHover = () => {}, onBlock = () => {}, onSitz = () => {}, ruhig = false } = {}) {
  /* ---------- Ausgabe und Güte ---------- */
  const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance', stencil: false }); if (!gl) throw new Error('Kein WebGL');
  const renderer = new THREE.WebGLRenderer({ canvas, context: gl }); const info = gl.getExtension('WEBGL_debug_renderer_info'), karte = info ? String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL)) : '';
  const schmal = Math.min(innerWidth, innerHeight) < 600, langsam = /swiftshader|llvmpipe|software/i.test(karte), wahl = window.EBB_GUETE; // 'hoch' oder 'niedrig' erzwingt eine Stufe
  const hoch = wahl ? wahl === 'hoch' : !langsam && !schmal, mittel = wahl ? wahl !== 'niedrig' : !langsam;
  let dpr = Math.min(devicePixelRatio || 1, hoch ? 2 : schmal ? 2 : 1.25); renderer.toneMapping = THREE.ACESFilmicToneMapping; renderer.toneMappingExposure = 1; renderer.info.autoReset = false;
  const kette = bildkette(renderer, { hof: mittel, proben: 4 }), eisSpiegel = mittel ? spiegel(renderer, hoch ? 768 : 384) : null;
  const scene = new THREE.Scene(), cam = new THREE.PerspectiveCamera(42, 1, .1, 4000); scene.background = C('#04060b');

  /* ---------- Gemeinsame Werte aller Materialien ---------- */
  const stand = new Uint8Array(64 * 4).fill(0), standT = new THREE.DataTexture(stand, 64, 1); for (let i = 0; i < 64; i++) stand[i * 4] = 189; standT.needsUpdate = true;
  const rausch = rauschen(), u = { uHalle: { value: 1 }, uDunst: { value: 0 }, uUeber: { value: 0 }, uRausch: { value: rausch }, uStand: { value: standT } };

  /* ---------- Szene ---------- */
  const halle = new THREE.Group(), eis = baueEis(u, { gross: hoch || mittel }), trib = baueTribuenen(u), ring = baueRing(u), wuerfel = baueWuerfel(u), dach = baueDach(u), fahnen = baueFahnen(u); halle.add(eis.gruppe, trib.gruppe, ring.gruppe, wuerfel.gruppe, fahnen.gruppe); dach.gruppe.add(wuerfel.ketten); scene.add(halle, dach.gruppe, ring.oben);
  if (eisSpiegel) { eis.eis.material.uniforms.uSpiegel.value = eisSpiegel.textur; eis.eis.material.uniforms.uSpiegelM.value = eisSpiegel.matrix; }
  const F = leseFiguren(TEX.figuren), leute = publikum(renderer, u, F, { gross: hoch || mittel }); halle.add(leute.gruppe);
  const suite = baueSuite(u); suite.position.set(SUITE.x, SUITE.y, SUITE.z); suite.visible = false; scene.add(suite);
  const aussen = baueAussen(u, { renderer, hoch, mittel, atlas: leute.atlas, spiegel: eisSpiegel }); scene.add(aussen.gruppe);
  const scheineAlle = [...trib.scheine, ...ring.scheine, ...dach.scheine, ...aussen.scheine];

  /* Sitze: Zustand 0 aus, 1 besetzt, 2 frei, 3 frei im gewählten Block, 4 Maus darüber, 5 gewählt */
  const RUECK = .13, sitze = [], ab = {}; for (const b of BL) { ab[b.name] = sitze.length; for (const p of b.plaetze) sitze.push({ x: p.x - p.dx * RUECK, y: p.y, z: p.z - p.dz * RUECK, w: Math.atan2(p.dx, p.dz), st: 0, b: blockNr[b.name], n: b.name }); } const eigene = sitze.length;
  for (const s of ring.sitze) sitze.push({ ...s, st: 0, b: EXTRA, extra: 1 }); const reihen = sitzreihen(u, sitze.length); halle.add(reihen.gruppe); reihen.setze(sitze);

  let spiel = { id: 'x', gegner: 'Gast', kurz: 'GST', farbe: '#223366' }, modus = 'uebersicht', aktiv = null, sitzIdx = -1, hoverB = null, hoverS = -1, filter = null; const auswahl = new Set(), frei = {};
  const sitzStand = (n, i) => { if (BLOECKE[n].rang === 'kurve') return 0; if (!frei[n][i]) return 1; if (auswahl.has(n + ':' + i)) return 5; if (n === aktiv && i === hoverS) return 4; return n === aktiv && modus === 'block' ? 3 : 2; }; // Stehtribüne ohne Sitze
  function faerben(n) { const b = BLOECKE[n], o = ab[n]; for (let i = 0; i < b.plaetze.length; i++) { const s = sitze[o + i], v = sitzStand(n, i); if (s.st !== v) { s.st = v; reihen.farbe(o + i); } } reihen.fertig(); }
  function fuellen() {
    const liste = []; for (const b of BL) { const f = (frei[b.name] = belegung(spiel.id, b.name)), r = zufall('p' + spiel.id + b.name), o = ab[b.name], fan = !!b.steh; b.plaetze.forEach((p, i) => { const q = person(r, { steht: b.steh, fan, gast: b.gast && spiel.farbe }), s = sitze[o + i]; const wo = r(); liste.push({ x: s.x + (b.steh ? (r() - .5) * .16 : 0), y: s.y, z: s.z + (b.steh ? (r() - .5) * .16 : 0), w: s.w + (r() - .5) * .34, b: s.b, p: q, n: b.name, i, f: f[i] ? (wo < .94 ? 1 : 2) : 0 }); }); }
    const r = zufall('extra' + spiel.id); for (const p of ring.leute) liste.push({ ...p, w: p.w + (r() - .5) * .3, b: EXTRA, p: person(r, { steht: p.steh, fan: false }), n: null }); leute.setze(liste);
    for (const n of Object.keys(BLOECKE)) { const b = BLOECKE[n], o = ab[n]; for (let i = 0; i < b.plaetze.length; i++) sitze[o + i].st = sitzStand(n, i); } for (let i = eigene; i < sitze.length; i++) sitze[i].st = 6; reihen.verteile();
    ring.band(spiel.gegner); wuerfel.zeigen(spiel); aussen.zeigen(spiel);
  }
  function licht() { // Helligkeit je Block: Filter und Maus
    for (const b of BL) { const i = blockNr[b.name] * 4, drin = !filter || filter.includes(b.name), h = b.name === hoverB && modus === 'uebersicht'; stand[i] = modus !== 'uebersicht' ? 189 : drin ? (h ? 255 : 189) : 42; stand[i + 1] = h ? 255 : 0; } stand[EXTRA * 4] = modus === 'uebersicht' && filter ? 110 : 189; standT.needsUpdate = true;
  }
  const klick = trib.klick;

  /* ---------- Kamera ---------- */
  const zustand = { pos: V(0, 0, 0), ziel: V(0, 0, 0), fov: 42 }, vU = V(0, 0, 0); let flug = null;
  const orbit = { a: 2.25, h: .82, d: 1.14, az: 2.25, hz: .82, dz: 1.14 }, blick = { yaw: 0, pitch: 0, yz: 0, pz: 0 }, schwenk = { x: 0, y: 0, z: 1, xz: 0, yz: 0, zz: 1 };
  const hochkant = () => cam.aspect < 1;
  const mitteB = (b) => V((b.mi[0] + b.ma[0]) / 2, (b.h0 + b.h1) / 2 + .6, (b.mi[1] + b.ma[1]) / 2);
  function orbitPose() { const r = (cam.aspect < 1 ? 172 / Math.pow(cam.aspect, .62) : 158 / Math.min(1.25, Math.pow(cam.aspect, .35))) * orbit.d, c = Math.cos(orbit.h), y = Math.sin(orbit.h); return { pos: V(Math.sin(orbit.a) * c * r + MX, y * r, Math.cos(orbit.a) * c * r), ziel: V(MX, hochkant() ? 2 : -2, 0), fov: 42 }; }
  function blockPose() {
    const b = BLOECKE[aktiv], f = 40 * Math.PI / 180, breite = Math.max(b.breite, 7) + 2.4, hoeheB = Math.hypot(Math.hypot(b.mi[0] - b.ma[0], b.mi[1] - b.ma[1]), b.h1 - b.h0) + 2.2;
    const d = Math.max(breite / 2 / Math.tan(f / 2) / cam.aspect, hoeheB * .5 / Math.tan(f / 2)) * 1.12 * schwenk.z, nx = b.blick[0], nz = b.blick[1], ne = .62;
    const ziel = mitteB(b); ziel.x += -nz * schwenk.x; ziel.z += nx * schwenk.x; ziel.y += schwenk.y - (hochkant() ? 1.2 : .9);
    return { pos: V(ziel.x + nx * Math.cos(ne) * d, ziel.y + Math.sin(ne) * d, ziel.z + nz * Math.cos(ne) * d), ziel, fov: 40 };
  }
  function blickPose(pos, basis, fov) { const yaw = Math.atan2(basis.x, basis.z) + blick.yaw, p = klemm(Math.asin(basis.y) + blick.pitch, -1.3, 1.3); return { pos, ziel: pos.clone().add(V(Math.sin(yaw) * Math.cos(p), Math.sin(p), Math.cos(yaw) * Math.cos(p)).multiplyScalar(20)), fov }; }
  let suitePos = 'lounge'; const SP = { lounge: [V(1.62, 1.98, 3.15), V(-1.1, 1.12, -2.6)], bar: [V(-1.45, 1.9, -1.45), V(.5, 1.18, 3.6)], fenster: [V(0, 1.55, -3.5), V(-4.4, -8.3, -34)] };
  // Uber Platz: über dem Ufer (Kamera eines Pressefotos nachgerechnet) oder in Augenhöhe am Brunnenfeld
  let platzOrt = 'ufer'; const platzPose = () => { const h = hochkant(); return platzOrt === 'brunnen' ? blickPose(V(-178.5, 1.45, 0), V(.983, h ? .13 : .165, 0).normalize(), h ? 78 : 58) : blickPose(V(h ? -334 : -329.4, h ? 50 : 44.1, h ? 1 : -.2), V(.9943, h ? -.135 : -.106, .0078).normalize(), h ? 58 : 41.4); };
  let foto = null; // freie Kamera für Vergleiche mit echten Fotos
  function pose() {
    if (modus === 'foto') return { pos: V(...foto.pos), ziel: V(...foto.ziel), fov: foto.fov };
    if (modus === 'platz') return platzPose(); if (modus === 'uebersicht') return orbitPose(); if (modus === 'block') return blockPose();
    if (modus === 'sitz') { const b = BLOECKE[aktiv], p = b.plaetze[sitzIdx], y = p.y + (b.steh ? 1.72 : 1.24) + (hochkant() ? .16 : .05), pos = V(p.x - p.dx * .05, y, p.z - p.dz * .05); return blickPose(pos, V(p.x * .12, y > 14 ? 1.5 : 1, p.z * .12).sub(pos).normalize(), hochkant() ? 74 : 60); }
    const [a, z] = SP[suitePos], pos = a.clone().add(suite.position); return blickPose(pos, z.clone().add(suite.position).sub(pos).normalize(), hochkant() ? 80 : 62);
  }
  function starteFlug(dauer = 1.7, hub, ueber) { // ueber: Punkt, an dem die Bahn vorbeizieht
    blick.yaw = blick.pitch = blick.yz = blick.pz = 0; Object.assign(schwenk, { x: 0, y: 0, z: 1, xz: 0, yz: 0, zz: 1 }); const z = pose(); if (ruhig) { flug = null; return; }
    const w = zustand.pos.distanceTo(z.pos); flug = { von: { pos: zustand.pos.clone(), ziel: zustand.ziel.clone(), fov: zustand.fov }, t: 0, dauer: w < 4 ? .7 : dauer, hub: hub ?? Math.min(6, w * .07), ueber };
  }
  let dachZiel = 0, dachO = 0; const innen = ([x, y, z]) => y < 27 && Math.abs(x) < 70 && Math.abs(z) < 52; // Dach: 0 geschlossen, 1 offen
  // Vor dem Block sind Dach und Würfel ausgeblendet. Umgeschaltet wird während der Fahrt außerhalb des Bildes, sonst löst sich der Würfel weich auf
  const kugel = new THREE.Sphere(V(0, 13.2, 0), 8.6), kegel = new THREE.Frustum(), mPV = new THREE.Matrix4(); let vorher = modus, da = 1;
  function sichtbar(dt) {
    const y = cam.position.y, drin = modus === 'sitz' || modus === 'suite' || (modus === 'foto' && innen(foto.pos)), draussen = modus === 'platz' || (modus === 'foto' && !drin) || modus === 'uebersicht' || (!!flug && y > 25), frueh = !!flug && flug.t < .45;
    aussen.gruppe.visible = draussen; halle.visible = drin || dachO > .01 || !draussen; dach.gruppe.visible = ring.oben.visible = (drin ? !frueh || vorher !== 'block' : frueh && (vorher === 'sitz' || vorher === 'suite')) && (!flug || y < 23); eis.netz.visible = dach.gruppe.visible;
    const soll = modus === 'block' ? 0 : 1, imBild = !!flug && kegel.setFromProjectionMatrix(mPV.multiplyMatrices(cam.projectionMatrix, cam.matrixWorldInverse)).intersectsSphere(kugel);
    if (!imBild) da = soll; else if (soll ? cam.position.distanceTo(kugel.center) > 26 : flug.t > .3) da = klemm(da + (soll ? dt : -dt) / .3, 0, 1); wuerfel.gruppe.visible = da > 0; wuerfel.weg.value = 1 - da;
    const offen = dach.gruppe.visible ? 0 : 1; u.uUeber.value = flug ? u.uUeber.value + (offen - u.uUeber.value) * (1 - Math.exp(-dt * 7)) : offen; u.uDunst.value = .0021 * (1 - u.uUeber.value); suite.visible = modus === 'suite'; ring.rueckwand.visible = !suite.visible;
  }
  const leer = (p) => p.f > 0; // freie Plätze: in Übersicht und Block leer, beim Blick vom Platz wie am Spieltag besetzt
  function zeige(neu) {
    vorher = modus; modus = neu; hoverS = -1; reihen.frei.value = modus === 'uebersicht' || modus === 'block' ? 1 : 0; canvas.style.cursor = 'grab'; dachZiel = modus === 'platz' ? 0 : modus === 'uebersicht' ? dachZiel : 1; licht();
    // nahe Sitze und Personen fein zeichnen
    if (modus === 'sitz') { const { pos: z, ziel } = pose(), vorn = ziel.clone().sub(z).normalize(), eigen = BLOECKE[aktiv].plaetze[sitzIdx], t = sitze[ab[aktiv] + sitzIdx]; leute.naehe(z, hoch ? 12 : 8, (p) => p.f === 2 || (p.n === aktiv && (p.i === sitzIdx || auswahl.has(p.n + ':' + p.i) || Math.hypot(p.x - eigen.x, p.z - eigen.z) < (BLOECKE[aktiv].plaetze[p.i]?.r === eigen.r ? 1.15 : .34))), (p) => { const x = p.x - z.x, t = p.z - z.z, d = Math.hypot(x, t); return d < 3.8 && x * vorn.x + t * vorn.z > d * .3; }); reihen.verteile((s) => Math.hypot(s.x - z.x, s.z - z.z) < 13, (s) => s === t); }
    else if (modus === 'block') { const n = blockNr[aktiv]; leute.naehe(null, 0, leer); reihen.verteile((s) => s.b === n && s.st > 0); }
    else if (modus === 'suite') { leute.naehe(suite.position, 9, (p) => p.f === 2 || (p.n === null && Math.abs(p.x - SUITE.x) < SUITE.halb + .1 && p.z > 35.7)); reihen.verteile((s) => Math.hypot(s.x - SUITE.x, s.z - SUITE.z) < 12, (s) => s.extra && Math.abs(s.x - SUITE.x) < SUITE.halb + .1 && s.z > 35.7); }
    else if (modus === 'foto') { const z = pose().pos; leute.naehe(z, 12, (p) => p.f === 2 || p.y > 8.1 && p.n === null && Math.hypot(p.x - z.x, p.z - z.z) < 2.5); reihen.verteile((s) => Math.hypot(s.x - z.x, s.z - z.z) < 13); }
    else { leute.naehe(null, 0, leer); reihen.verteile(); }
    if (aktiv) faerben(aktiv);
  }

  /* ---------- Eingabe ---------- */
  const ray = new THREE.Raycaster(), maus = new THREE.Vector2(), zeiger = new Map(), vP = V(0, 0, 0); let zug = null, kneif = 0;
  const rel = (e) => { const r = canvas.getBoundingClientRect(); return [e.clientX - r.left, e.clientY - r.top, r.width, r.height]; };
  function blockBei(e) { const [x, y, w, h] = rel(e); maus.set(x / w * 2 - 1, 1 - y / h * 2); ray.setFromCamera(maus, cam); const t = ray.intersectObjects(klick, false).filter((k) => !filter || filter.includes(k.object.userData.block))[0]; return t ? t.object.userData.block : null; }
  function sitzBei(e, touch) { const b = BLOECKE[aktiv], [x, y, w, h] = rel(e); let best = -1, bd = touch ? 30 : 20; if (b.steh) return -1; b.plaetze.forEach((p, i) => { if (!frei[aktiv][i]) return; vP.set(p.x, p.y + .55, p.z).project(cam); if (vP.z > 1) return; const d = Math.hypot((vP.x + 1) / 2 * w - x, (1 - vP.y) / 2 * h - y); if (d < bd) { bd = d; best = i; } }); return best; }
  const on = (n, f, o) => canvas.addEventListener(n, f, o);
  on('pointerdown', (e) => { canvas.setPointerCapture(e.pointerId); zeiger.set(e.pointerId, e); zug = { x: e.clientX, y: e.clientY, weg: 0 }; if (zeiger.size === 2) { const [a, b] = [...zeiger.values()]; kneif = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); } autoDreh = false; canvas.style.cursor = 'grabbing'; });
  on('pointermove', (e) => {
    if (zeiger.has(e.pointerId) && zug) {
      zeiger.set(e.pointerId, e);
      if (zeiger.size === 2) { const [a, b] = [...zeiger.values()], d = Math.hypot(a.clientX - b.clientX, a.clientY - b.clientY); zoom(kneif / d); kneif = d; zug.weg = 99; return; }
      const dx = e.clientX - zug.x, dy = e.clientY - zug.y; zug.x = e.clientX; zug.y = e.clientY; zug.weg += Math.abs(dx) + Math.abs(dy); if (zug.weg < 6) return;
      if (modus === 'uebersicht') { orbit.az -= dx * .005; orbit.hz = klemm(orbit.hz + dy * .004, .34, 1.35); }
      else if (modus === 'block') { const l = 11; schwenk.xz = klemm(schwenk.xz - dx * .022 * schwenk.z, -l, l); schwenk.yz = klemm(schwenk.yz + dy * .022 * schwenk.z, -7, 7); }
      else { const g = modus === 'platz' ? .5 : 1; blick.yz = klemm(blick.yz + dx * .0036 * g, -1.9 * g * g, 1.9 * g * g); blick.pz = klemm(blick.pz + dy * .003 * g, -.7 * g * g, .8 * g * g); }
      return;
    }
    if (e.pointerType === 'touch' || flug) return;
    if (modus === 'uebersicht') { const n = blockBei(e); if (n !== hoverB) { hoverB = n; licht(); } canvas.style.cursor = n ? 'pointer' : 'grab'; onHover(n ? { art: 'block', name: n, x: e.clientX, y: e.clientY } : null); }
    else if (modus === 'block') { const i = sitzBei(e); if (i !== hoverS) { hoverS = i; faerben(aktiv); } canvas.style.cursor = i >= 0 ? 'pointer' : 'grab'; onHover(i >= 0 ? { art: 'sitz', name: aktiv, i, x: e.clientX, y: e.clientY } : null); }
  });
  const ende = (e) => { const klickte = zug && zug.weg < 8 && zeiger.size === 1; zeiger.delete(e.pointerId); if (!zeiger.size) { zug = null; canvas.style.cursor = 'grab'; } if (!klickte || e.type !== 'pointerup' || flug) return; const touch = e.pointerType === 'touch'; if (modus === 'uebersicht') { const n = blockBei(e); if (n) onBlock(n); } else if (modus === 'block') { const i = sitzBei(e, touch); if (i >= 0) onSitz(aktiv, i); } };
  on('pointerup', ende); on('pointercancel', ende); on('pointerleave', () => { if (!zug) { if (hoverB) { hoverB = null; licht(); } onHover(null); } });
  function zoom(f) { if (modus === 'uebersicht') orbit.dz = klemm(orbit.dz * f, .42, 1.3); else if (modus === 'block') schwenk.zz = klemm(schwenk.zz * f, .4, 1.7); }
  on('wheel', (e) => { e.preventDefault(); autoDreh = false; zoom(Math.exp(e.deltaY * .0011)); }, { passive: false });

  /* ---------- Schleife ---------- */
  let uhr = 0, letzte = 0, lauft = false, autoDreh = !ruhig, raf = 0, dauerS = 0, dauerN = 0;
  function groesse() { const r = canvas.parentElement.getBoundingClientRect(); if (!r.width) return; renderer.setPixelRatio(dpr); renderer.setSize(r.width, r.height, false); cam.aspect = r.width / r.height; const w = canvas.width, h = canvas.height; kette.groesse(w, h); scheineAlle.forEach((s) => { s.material.uniforms.uH.value = h; }); }
  new ResizeObserver(groesse).observe(canvas.parentElement);
  function schritt(dt) {
    uhr += dt; const k = ruhig ? 1 : 1 - Math.exp(-dt * 9), zu = (o, a, b) => { o[a] += (o[b] - o[a]) * k; };
    if (autoDreh && modus === 'uebersicht' && !hoverB) orbit.az += dt * .045;
    zu(orbit, 'a', 'az'); zu(orbit, 'h', 'hz'); zu(orbit, 'd', 'dz'); zu(blick, 'yaw', 'yz'); zu(blick, 'pitch', 'pz'); zu(schwenk, 'x', 'xz'); zu(schwenk, 'y', 'yz'); zu(schwenk, 'z', 'zz');
    const z = pose();
    if (flug) { flug.t += dt / flug.dauer; const e = ease(Math.min(1, flug.t)); zustand.pos.lerpVectors(flug.von.pos, z.pos, e); if (flug.ueber) zustand.pos.addScaledVector(vU.copy(flug.von.pos).add(z.pos).multiplyScalar(-.5).add(flug.ueber), 2 * e * (1 - e)); zustand.pos.y += Math.sin(e * Math.PI) * flug.hub; zustand.ziel.lerpVectors(flug.von.ziel, z.ziel, e); zustand.fov = flug.von.fov + (z.fov - flug.von.fov) * e; if (flug.t >= 1) flug = null; } else { zustand.pos.copy(z.pos); zustand.ziel.copy(z.ziel); zustand.fov = z.fov; }
    cam.position.copy(zustand.pos); cam.lookAt(zustand.ziel); cam.fov = zustand.fov; cam.near = klemm((zustand.pos.y - 34) * .5, modus === 'platz' && zustand.pos.y < 20 ? .3 : .08, modus === 'platz' ? 4 : 30); cam.updateProjectionMatrix(); cam.updateMatrixWorld(); // weit weg: größere Nahgrenze, sonst flimmert das Eis
    dachO += (dachZiel - dachO) * (ruhig ? 1 : 1 - Math.exp(-dt * 2.6)); if (Math.abs(dachO - dachZiel) < .002) dachO = dachZiel; aussen.auf(dachO, uhr); sichtbar(dt);
    if (!ruhig) { eis.zeit.value = fahnen.zeit.value = aussen.zeit.value = uhr; ring.versatz.value.x = uhr * .006; wuerfel.vr.value.x = uhr * .02; }
    ring.versatz.value.y = wuerfel.vr.value.y = MOTIV(Math.floor(uhr / 11));
    renderer.info.reset(); const nass = eisSpiegel && aussen.gruppe.visible && dachO < .12 && cam.position.y < 70, spiegeln = eisSpiegel && !nass && cam.position.y < 40 && halle.visible; eis.eis.material.uniforms.uSpiegelK.value = spiegeln ? 1 : 0; aussen.brunnen.uSpK.value = nass ? 1 - dachO / .12 : 0; if (spiegeln) eisSpiegel.zeichne(scene, cam, 0); else if (nass) { const h = halle.visible; halle.visible = false; eisSpiegel.zeichne(scene, cam, BRUNNEN.y); halle.visible = h; }
    kette.zeichne(scene, cam, ruhig ? 0 : uhr);
  }
  function tick(t) {
    if (!lauft) return; raf = requestAnimationFrame(tick); const roh = (t - letzte) / 1000; letzte = t; schritt(Math.min(.05, roh));
    if (roh < .5) { dauerS += roh; dauerN++; } if (dauerN >= 45) { const m = dauerS / dauerN; dauerS = dauerN = 0; if (m > .034 && dpr > .8) { dpr = Math.max(.75, dpr * .78); groesse(); } }
  }
  groesse(); fuellen(); { const p = orbitPose(); zustand.pos.copy(p.pos); zustand.ziel.copy(p.ziel); } licht();

  const imBild = (v) => { v.project(cam); const r = canvas.getBoundingClientRect(); return [r.left + (v.x + 1) / 2 * r.width, r.top + (1 - v.y) / 2 * r.height]; };
  return {
    start() { if (lauft) return; lauft = true; letzte = performance.now(); raf = requestAnimationFrame(tick); }, stop() { lauft = false; cancelAnimationFrame(raf); },
    setSpiel(s) { spiel = s; fuellen(); licht(); },
    /** Uber Platz: 'ufer' oder 'brunnen'. sofort: ohne Flug dorthin springen */
    platz(ort = 'ufer', { sofort = false } = {}) { const a = aktiv, war = modus; platzOrt = ort; aktiv = null; hoverB = null; zeige('platz'); if (a) faerben(a); starteFlug(war === 'platz' ? 2.8 : 3.2, war === 'platz' ? 26 : 40); if (sofort) { const p = pose(); flug = null; dachO = 0; zustand.pos.copy(p.pos); zustand.ziel.copy(p.ziel); zustand.fov = p.fov; } },
    uebersicht({ dachAuf = true } = {}) { const a = aktiv, war = modus; aktiv = null; dachZiel = dachAuf ? 1 : 0; if (a) { const m = mitteB(BLOECKE[a]); orbit.a = orbit.az = Math.atan2(-m.x, -m.z); } if (war === 'platz') orbit.a = orbit.az = -1.9; orbit.dz = 1.14; zeige('uebersicht'); if (a) faerben(a); starteFlug(war === 'platz' ? 3.4 : 1.8, war === 'platz' ? 18 : undefined); },
    dachAuf() { dachZiel = 1; },
    block(n) { const a = aktiv; hoverB = null; aktiv = n; zeige('block'); if (a) faerben(a); starteFlug(1.9); },
    sitz(n, i) { const a = aktiv; hoverB = null; aktiv = n; sitzIdx = i; zeige('sitz'); if (a) faerben(a); starteFlug(1.9); },
    suite(p) { const a = aktiv; aktiv = null; suitePos = p; const war = modus; zeige('suite'); if (a) faerben(a); if (war === 'suite') starteFlug(1.2); else starteFlug(2.4, 0, V(SUITE.x, SUITE.y + 2, SUITE.z - 26)); }, // vom Eis her durch die Scheibe, nicht durch den Oberrang,
    setAuswahl(liste) { const alt = new Set([...auswahl].map((k) => k.split(':')[0])); auswahl.clear(); liste.forEach((k) => auswahl.add(k)); let neu = false; for (const n of new Set([...alt, ...liste.map((k) => k.split(':')[0])])) if (BLOECKE[n]) { if (BLOECKE[n].steh) neu = true; faerben(n); } if (neu) reihen.verteile(modus === 'block' ? (s) => s.b === blockNr[aktiv] && s.st > 0 : undefined); },
    setFilter(f) { filter = f; licht(); }, setHover(n) { hoverB = n; licht(); },
    blickrichtung() { const d = zustand.ziel.clone().sub(zustand.pos); return { x: zustand.pos.x, z: zustand.pos.z, w: Math.atan2(d.z, d.x) }; },
    bild(dt = 0, n = 1) { for (let i = 0; i < n; i++) schritt(dt); }, // für Prüfungen und Vorschaubilder
    foto(pos, ziel, fov, offen = 0) { foto = { pos, ziel, fov }; zeige('foto'); dachZiel = offen; schritt(0); },
    get modus() { return modus; }, get flug() { return !!flug; }, orbit,
    projiziere(n, i) { const p = BLOECKE[n].plaetze[i]; return imBild(V(p.x, p.y + .55, p.z)); }, projiziereBlock(n) { return imBild(mitteB(BLOECKE[n])); },
    zaehle() { const steh = BL.filter((b) => b.rang === 'kurve').reduce((s, b) => s + b.plaetze.length, 0), gesamt = eigene + Object.values(ring.zahl).reduce((s, n) => s + n); return { sitz: gesamt - steh, steh, gesamt }; }, // Plätze, die im Modell wirklich stehen, samt Barhockern der Suiten
    info: () => ({ ...renderer.info.render, karte }), teile: window.EBB_GUETE ? { THREE, scene, cam, renderer, u, leute, reihen, halle, dach, aussen, ring, wuerfel, eis, kette, suite } : null,
  };
}
