// Innenraum der Uber Arena: Tribünen, Umlauf, LED-Band, Suiten, Kurvengalerie, Videowürfel, Tragwerk.
// Grundriss: offizieller Saalplan Eishockey. Höhen: aus einem Innenfoto mit rekonstruierter Kamera gemessen (siehe README).
import * as THREE from 'three';
import { BLOECKE, hoehe, zufall } from '../arena-plan.js';
import { C, SCHRIFT, SCHRIFT2, Sammler, mix, mixP, leinwand, hallenMaterial, leuchtMaterial, scheine } from './grund.js';

/* ---------- Umlaufende Linie: LED-Band und Vorderkante des Oberrangs ---------- */
const HX = 52.3, HZ = 37, RR = 30, CX = HX - RR, CZ = HZ - RR;
/** Punkte alle ~1,1 m mit Außennormale, Start rechts (Kurve), dann über +z, -x, -z */
export const RUND = (() => {
  const p = [], ger = (x0, z0, x1, z1, nx, nz) => { const n = Math.round(Math.hypot(x1 - x0, z1 - z0) / 1.1); for (let i = 0; i < n; i++) p.push({ x: mix(x0, x1, i / n), z: mix(z0, z1, i / n), nx, nz }); };
  const bog = (cx, cz, a0) => { for (let i = 0; i < 42; i++) { const a = (a0 + i / 42) * Math.PI / 2; p.push({ x: cx + Math.cos(a) * RR, z: cz + Math.sin(a) * RR, nx: Math.cos(a), nz: Math.sin(a) }); } };
  ger(HX, 0, HX, CZ, 1, 0); bog(CX, CZ, 0); ger(CX, HZ, -CX, HZ, 0, 1); bog(-CX, CZ, 1); ger(-HX, CZ, -HX, -CZ, -1, 0); bog(-CX, -CZ, 2); ger(-CX, -HZ, CX, -HZ, 0, -1); bog(CX, -CZ, 3); ger(HX, -CZ, HX, 0, 1, 0);
  let l = 0; p.forEach((q, i) => { if (i) l += Math.hypot(q.x - p[i - 1].x, q.z - p[i - 1].z); q.s = l; }); return p;
})();
export const UMFANG = RUND.at(-1).s + 1.1;
export const weg = (stueck, d = 0) => stueck.map((q) => [q.x + q.nx * d, q.z + q.nz * d]);
/** Zusammenhängende Abschnitte, für die test gilt (auch über den Anfang hinweg) */
export function stuecke(test) { const a = RUND.map(test), start = a.findIndex((v, i) => !v && a[(i + 1) % a.length]); if (start < 0) return a[0] ? [[...RUND, RUND[0]]] : []; const out = []; let s = null; for (let k = 1; k <= RUND.length; k++) { const i = (start + k) % RUND.length; if (a[i]) (s = s || []).push(RUND[i]); else if (s) { out.push(s); s = null; } } if (s) out.push(s); return out; }
const TRIB = 32.6; // Ende des Oberrangs zur Kurve hin
const obenRing = (q) => q.x < 27.7, kurvenRing = (q) => q.x >= TRIB - .6; // Suiten enden an der ersten Kabine
/** Punkt der Ringlinie nach Lauf c ab Kurvenmitte (Meter, + nach +z), dazu Wege zwischen zwei Läufen */
const ringPunkt = (c) => { const a = Math.abs(c), t = c < 0 ? -1 : 1; if (a <= CZ) return { x: HX, z: c, nx: 1, nz: 0 }; const w = Math.min((a - CZ) / RR, Math.PI / 2), nx = Math.cos(w), nz = Math.sin(w); return { x: CX + nx * RR, z: t * (CZ + nz * RR), nx, nz: t * nz }; };
const zug = (a, b) => { const n = Math.max(1, Math.round(Math.abs(b - a) / 1.1)); return Array.from({ length: n + 1 }, (_, i) => ringPunkt(mix(a, b, i / n))); };
export const blockNr = Object.fromEntries(Object.keys(BLOECKE).map((n, i) => [n, i])); export const EXTRA = 60; // Platz 60 der Helligkeitstabelle: alles ohne Block

const P3 = (p, y) => [p[0], y, p[1]];
const kante = (b, s, t, ein = 0) => { const a = s ? mixP(b.ib, b.ab, t) : mixP(b.ia, b.aa, t), c = s ? mixP(b.ia, b.aa, t) : mixP(b.ib, b.ab, t), d = Math.hypot(c[0] - a[0], c[1] - a[1]) || 1; return mixP(a, c, ein / d); };
const GANG = .55;

const nah = (p, q) => Math.hypot(p[0] - q[0], p[1] - q[1]);
/** Treppen zwischen benachbarten Blöcken: Kanten suchen, die aufeinanderliegen. Liefert [Kante, Gegenkante oder null] */
export function gaenge() {
  const offen = Object.values(BLOECKE).flatMap((b) => [0, 1].map((k) => ({ b, k, i: k ? b.ib : b.ia, a: k ? b.ab : b.aa }))), paare = [];
  for (const e of offen) { if (e.weg) continue; let best = null, bd = 1.4; for (const f of offen) { if (f === e || f.weg || f.b === e.b || f.b.rang !== e.b.rang) continue; const d = nah(e.i, f.i) + nah(e.a, f.a); if (d < bd) { bd = d; best = f; } } e.weg = true; if (best) best.weg = true; paare.push([e, best]); }
  return paare;
}

/* ---------- Tribünen ---------- */
export function baueTribuenen(u) {
  const s = new Sammler({ block: 1 }), auf = [0, 1, 0], liste = Object.values(BLOECKE), klick = [];
  const TRITT = '#4a4f5b', SETZ = '#2e323c', TREPPE = '#858a94', NASE = '#c8ccd2';
  const paare = gaenge();
  for (const b of liste) {
    s.wert('block', blockNr[b.name]); const R = b.reihen, n = [b.blick[0], 0, b.blick[1]];
    for (let r = 0; r < R; r++) { const y = hoehe(b, r), v = r ? hoehe(b, r - 1) : Math.min(b.h0 - .3, b.rang === 'oben' ? 14.9 : b.h0 > 4 ? 4.2 : 0), A0 = kante(b, 0, r / R, GANG), B0 = kante(b, 1, r / R, GANG), A1 = kante(b, 0, (r + 1) / R, GANG), B1 = kante(b, 1, (r + 1) / R, GANG);
      s.farbe(SETZ).zu(P3(A0, v), P3(B0, v), P3(B0, y), P3(A0, y), n, { ao: [.35, .35, 1, 1] }); s.farbe(TRITT).zu(P3(A0, y), P3(B0, y), P3(B1, y), P3(A1, y), auf, { ao: [1, 1, .45, .45] });
      const w = r + 1 < R ? hoehe(b, r + 1) : y; for (const [p, q, k] of [[A0, A1, -1], [B0, B1, 1]]) { const m = [(b.ib[0] - b.ia[0]) * k, 0, (b.ib[1] - b.ia[1]) * k]; s.farbe(SETZ, .8).zu(P3(p, y - .75), P3(q, y - .75), P3(q, y), P3(p, y), m); if (w > y) s.zu(P3(q, y), P3(q, w), P3(q, w), P3(q, y), m); } }
    // unsichtbare Fläche für die Auswahl mit der Maus
    const h0 = b.h0 + 1.1, h1 = hoehe(b, R - 1) + 1.1, k = new Sammler(); k.zu(P3(b.ia, h0), P3(b.ib, h0), P3(b.ab, h1), P3(b.aa, h1), auf); const m = new THREE.Mesh(k.geometrie(), new THREE.MeshBasicMaterial()); m.userData.block = b.name; m.updateMatrixWorld(); klick.push(m);
  }
  for (const [e, f] of paare) {
    const b = e.b, R = b.reihen, n = [b.blick[0], 0, b.blick[1]]; s.wert('block', blockNr[b.name]); const P = (t) => kante(b, e.k, t, GANG), Q = (t) => (f ? kante(f.b, f.k, t, GANG) : kante(b, e.k, t, -.12));
    for (let r = 0; r < R; r++) { const y = hoehe(b, r), v = r ? (hoehe(b, r - 1) + y) / 2 : Math.min(b.h0 - .3, y - .2), w = r + 1 < R ? (y + hoehe(b, r + 1)) / 2 : y; const t0 = r / R, tm = (r + .5) / R, t1 = (r + 1) / R;
      const stufe = (a, c, y0, y1) => { const A = P(a), B = Q(a), A1 = P(c), B1 = Q(c), nk = .06 / b.schritt / R * 1; s.farbe(TREPPE, .42).zu(P3(A, y0), P3(B, y0), P3(B, y1), P3(A, y1), n, { ao: [.6, .6, 1, 1] }); s.farbe(TREPPE, .62).zu(P3(A, y1), P3(B, y1), P3(B1, y1), P3(A1, y1), auf, { ao: [1, 1, .72, .72] }); s.farbe(NASE, .5).zu(P3(A, y1 + .004), P3(B, y1 + .004), P3(Q(a + nk), y1 + .004), P3(P(a + nk), y1 + .004), auf); };
      stufe(t0, tm, v, y); stufe(tm, t1, y, w); }
    if (f) { s.farbe(b.rang === 'oben' ? '#8f959f' : '#dfe3e8'); const M = (t) => mixP(P(t), Q(t), .5); let vor = null; for (let r = 1; r < R; r += 3) { const p = M((r + .5) / R), y = hoehe(b, r); s.balken(P3(p, y), P3(p, y + .95), .045); if (vor) s.balken(vor, P3(p, y + .95), .045); vor = P3(p, y + .95); } }
  }
  // Keil zwischen 406/407 und 415/416: breite Treppe
  for (const [a, b] of [['406', '407'], ['416', '415']]) { const A = BLOECKE[a], B = BLOECKE[b]; let ka = 0, kb = 0, d = 99; for (const i of [0, 1]) for (const j of [0, 1]) { const q = nah(i ? A.ib : A.ia, j ? B.ib : B.ia); if (q < d) { d = q; ka = i; kb = j; } } s.wert('block', EXTRA); const R = 24; for (let r = 0; r < R; r++) { const y = 15.3 + r * .27, L = (t) => kante(A, ka, t, 0), M = (t) => kante(B, kb, t, 0), n = [A.blick[0] + B.blick[0], 0, A.blick[1] + B.blick[1]]; const p = L(r / R), q = M(r / R), p1 = L((r + 1) / R), q1 = M((r + 1) / R); s.farbe(TREPPE, .4).zu(P3(p, y - .27), P3(q, y - .27), P3(q, y), P3(p, y), n); s.farbe(TREPPE, .7).zu(P3(p, y), P3(q, y), P3(q1, y), P3(p1, y), auf, { ao: [1, 1, .6, .6] }); } }
  const netz = s.netz(hallenMaterial(u, { bloecke: true, koernung: .2 })); netz.name = 'tribuenen'; return { netz, klick };
}

/* ---------- Schilder: alle Beschriftungen in einer Karte ---------- */
function schilder(liste, { feld = [256, 96], spalten = 8, groesse = 78, farbe = '#fff', s = SCHRIFT, g = 700 } = {}) {
  const z = Math.ceil(liste.length / spalten), t = leinwand(spalten * feld[0], z * feld[1], (x) => liste.forEach((e, i) => { const [txt, f] = Array.isArray(e) ? e : [e, farbe]; x.fillStyle = f; x.font = `${g} ${groesse}px ${s}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, (i % spalten + .5) * feld[0], (Math.floor(i / spalten) + .54) * feld[1], feld[0] - 8); }));
  return { t, uv(e) { const i = liste.findIndex((q) => (Array.isArray(q) ? q[0] : q) === e), a = i % spalten, b = Math.floor(i / spalten); return [[a / spalten, 1 - (b + 1) / z], [(a + 1) / spalten, 1 - (b + 1) / z], [(a + 1) / spalten, 1 - b / z], [a / spalten, 1 - b / z]]; } };
}
/** Schild der Breite w, Höhe h mit Mitte p und Blickrichtung (nx,nz) */
const schild = (s, p, nx, nz, w, h, uv, neig = 0) => { const l = Math.hypot(nx, nz); nx /= l; nz /= l; const rx = nz, rz = -nx, c = Math.cos(neig), q = Math.sin(neig); const e = (i, j) => [p[0] + rx * w / 2 * i + nx * -q * h / 2 * j, p[1] + c * h / 2 * j, p[2] + rz * w / 2 * i + nz * -q * h / 2 * j]; s.zu(e(-1, -1), e(1, -1), e(1, 1), e(-1, 1), [nx, 0, nz], { uv }); };

/* ---------- Umlauf, Suiten, Kurve, Wände ---------- */
export function baueRing(u) {
  const g = new THREE.Group(), s = new Sammler(), li = new Sammler(), h = new Sammler(), hl = new Sammler(), lampenOben = [], raum = new Sammler({ uv: 2 }), luecke = new Sammler({ uv: 2 }), DS = THREE.DoubleSide, r = zufall('ring'), leute = [], sitze = [], lichter = [];
  const alle = [...RUND, RUND[0]], tribT = stuecke(obenRing), kurvT = stuecke(kurvenRing);
  const WARM = C('#ffc27a'), HELL = '#a3a4a2', WAND = '#14171f', WAND2 = '#1f232d';
  const boden = (st, d0, d1, y, f, k = 1, unten = false) => { s.farbe(f, k); for (let i = 1; i < st.length; i++) { const [a, b] = [st[i - 1], st[i]].map((q) => [q.x + q.nx * d0, q.z + q.nz * d0]), [c, d] = [st[i], st[i - 1]].map((q) => [q.x + q.nx * d1, q.z + q.nz * d1]); s.zu(P3(a, y), P3(b, y), P3(c, y), P3(d, y), [0, unten ? -1 : 1, 0]); } };
  /* Umlauf hinter dem Unterrang */
  boden(alle, -1.5, 7, 8.2, '#3a3f4a'); boden(alle, -6.4, -1.5, 5.9, '#23262e'); s.farbe('#2c313c').band(weg(alle, -1.5), 5.9, 8.2); boden(alle, -.1, 7, 10.2, '#1b1e26', 1, true); for (const st of stuecke((q) => !(q.nz === -1 && q.x > -21.6 && q.x < 17.4))) s.farbe('#39404f').band(weg(st, 1.2), 8.2, 10.2, { ao: [1, .75] });
  // Event-Suiten unter dem LED-Band an der Haupttribüne: Holzräume, davor drei Reihen schwarze Sitze über der letzten Tribünenreihe
  const laengs = (z) => stuecke((q) => q.nz === z && Math.abs(q.x) < 22.4)[0];
  { const x0 = -21.4, x1 = 17.2, Z = (a, b) => [Math.min(-a, -b), Math.max(-a, -b)], st = RUND.filter((q) => q.nz === -1 && q.x > x0 && q.x < x1);
    raum.farbe('#ffffff').band(weg(st, 3.6), 8.2, 10.2, { uv0: .13, uvM: 1 / 22 }); for (let x = x0; x <= x1 + .1; x += 5.52) { const [a, b] = Z(36.95, 40.7); s.farbe('#77706a').quader(x - .16, 7.0, a, x + .16, 10.2, b); s.farbe('#b9b6b0').rohr([x + .5, 8.2, -37.25], [x + .5, 10.2, -37.25], .17, 10); for (const o of [1.6, 3.9]) { lichter.push(x + o, 10.02, -38.4, .8, 1, .74, .42); li.farbe('#ffd9a0', 1.7).quader(x + o - .12, 10.1, -38.52, x + o + .12, 10.2, -38.28, { ohne: 'o' }); } }
    for (let k = 0; k < 3; k++) { const z = 34.55 + k * .95, y = 6.95 + k * .42, [a, b] = Z(z - .48, z + .48); s.farbe('#3b3f49').quader(x0, 5.6, a, x1, y, b, { ao: .5 }); for (let x = x0 + .6; x < x1 - .4; x += .6) { if ((x - x0) % 5.52 < .5) continue; const w = 0; sitze.push({ x, y, z: -z, w }); if (r() < .72) leute.push({ x, y, z: -z, w, steh: false }); } }
    s.farbe('#c6c5c0').quader(x0, 6.2, -34.05, x1, 7.62, -33.93); s.farbe('#e3e3e0').quader(x0, 7.62, -34.1, x1, 7.68, -33.88); }
  for (let x = -21; x < 21; x += .62) if (r() < .4) leute.push({ x, y: 8.2, z: 36.5 + r() * 1.5, w: Math.PI, steh: true }); // Gegengerade: offener Umlauf mit Stehenden
  // Treppen von der letzten Reihe hinauf zum Umlauf
  for (const [e, f] of gaenge()) { const b = e.b; if (b.rang === 'oben' || b.steh || /^10/.test(b.name)) continue; const y0 = hoehe(b, b.reihen - 1), n = Math.ceil((8.2 - y0) / .17), m = f ? mixP(e.a, f.a, .5) : e.a, q = RUND.reduce((a, c) => (nah([c.x, c.z], m) < nah([a.x, a.z], m) ? c : a)), l = Math.max(.5, nah([q.x - q.nx * 1.5, q.z - q.nz * 1.5], m)), ax = -b.blick[0], az = -b.blick[1];
    for (let k = 0; k < n; k++) { const P = (d, t) => [m[0] + ax * d - az * t, m[1] + az * d + ax * t], d0 = k / n * l, d1 = (k + 1) / n * l, y = y0 + (k + 1) * (8.2 - y0) / n; s.farbe('#6d727c').zu(P3(P(d0, -.62), y - .2), P3(P(d0, .62), y - .2), P3(P(d0, .62), y), P3(P(d0, -.62), y), [-ax, 0, -az]); s.farbe('#858a94').zu(P3(P(d0, -.62), y), P3(P(d0, .62), y), P3(P(d1, .62), y), P3(P(d1, -.62), y), [0, 1, 0]); } }
  // Geländer an der Vorderkante des Umlaufs, offen an den Treppen
  const tore = gaenge().filter(([e]) => e.b.rang !== 'oben').map(([e, f]) => (f ? mixP(e.a, f.a, .5) : e.a)).map((p) => RUND.reduce((a, q) => { const w = [q.x - q.nx * 1.35, q.z - q.nz * 1.35]; return nah(w, p) < nah(a, p) ? w : a; }, [0, 0]));
  s.farbe('#a7abb2'); for (const st of stuecke((q) => !(q.nz === -1 && q.x > -22 && q.x < 18))) { const g0 = (q, y) => [q.x - q.nx * 1.35, y, q.z - q.nz * 1.35]; for (let i = 1; i < st.length; i++) { const a = g0(st[i - 1], 9.2), c = g0(st[i], 9.2), m = [(a[0] + c[0]) / 2, (a[2] + c[2]) / 2]; if (tore.some((t) => nah(t, m) < 1.05)) continue; for (const y of [8.72, 9.2]) s.balken(g0(st[i - 1], y), g0(st[i], y), .045); for (const e of i % 2 ? [st[i]] : [st[i - 1], st[i]]) s.balken(g0(e, 8.2), g0(e, 9.2), .045); } }
  /* LED-Band: Rückseite und Decke; die Anzeige selbst kommt unten */
  s.farbe('#0c0e13').band(weg(alle, .02), 10.12, 10.2).band(weg(alle, .02), 11.0, 11.06);
  /* Suitenebene 11,0 bis 14,3 */
  for (const st of tribT) {
    boden(st, 0, 7.4, 11.02, '#4b4038'); boden(st, -.02, 7.4, 14.3, '#d9d2c4', .8, true); s.farbe(HELL).band(weg(st, .05), 11.02, 11.5, { ao: [.8, 1] }); s.farbe('#d5d9de').band(weg(st, .1), 11.92, 11.98); s.farbe(HELL, .9).band(weg(st, .16), 11.02, 11.5, { aussen: true });
    { // Rückwand, warm beleuchtet. Das Stück hinter der begehbaren Suite ist ein eigenes Netz und verschwindet beim Blick in die Suite
      const w = weg(st, 6.2), i0 = w.findIndex(([x, z], i) => z > 0 && x > 4.7 && x < 10.5 && w[i - 1] && !(w[i - 1][0] > 4.7 && w[i - 1][0] < 10.5)); if (i0 < 0) raum.farbe('#ffffff').band(w, 11.05, 14.25, { uvM: 1 / 22 }); else { let i1 = i0; while (w[i1 + 1] && w[i1 + 1][0] > 4.7 && w[i1 + 1][0] < 10.5) i1++; const a = i0 - 1, b = i1 + 1, l = (n) => w.slice(1, n + 1).reduce((q, p, i) => q + Math.hypot(p[0] - w[i][0], p[1] - w[i][1]), 0); raum.farbe('#ffffff').band(w.slice(0, a + 1), 11.05, 14.25, { uvM: 1 / 22 }).band(w.slice(b), 11.05, 14.25, { uvM: 1 / 22, uv0: l(b) / 22 }); luecke.farbe('#ffffff').band(w.slice(a, b + 1), 11.05, 14.25, { uvM: 1 / 22, uv0: l(a) / 22 }); }
    }
    s.farbe(HELL).band(weg(st, 0), 14.3, 15.22, { ao: [.72, 1] }); boden(st, 0, .5, 15.22, HELL); s.farbe('#0e1016').band(weg(st, .1), 15.95, 16.02).band(weg(st, .1), 15.6, 15.63);
    let n = 0; for (let i = 0; i < st.length; i++) { const q = st[i]; if (i % 5 === 0) { const a = [q.x + q.nx * .25, q.z + q.nz * .25], b = [q.x + q.nx * 6.2, q.z + q.nz * 6.2]; const tx = -q.nz * .09, tz = q.nx * .09; for (const k of [1, -1]) s.farbe('#8d8f94').zu([a[0] + tx * k, 11, a[1] + tz * k], [b[0] + tx * k, 11, b[1] + tz * k], [b[0] + tx * k, 14.3, b[1] + tz * k], [a[0] + tx * k, 14.3, a[1] + tz * k], [tx * k, 0, tz * k], { ao: [.8, .5, .6, 1] }); s.farbe('#a2a5ab').zu([a[0] - tx, 11, a[1] - tz], [a[0] + tx, 11, a[1] + tz], [a[0] + tx, 14.3, a[1] + tz], [a[0] - tx, 14.3, a[1] - tz], [-q.nx, 0, -q.nz]); n++; continue; }
      if (i % 5 === 3) { lichter.push(q.x + q.nx * 3.4, 14.18, q.z + q.nz * 3.4, 1.0, 1, .78, .48); li.farbe('#ffd9a0', 1.6); li.quader(q.x + q.nx * 3.4 - .3, 14.16, q.z + q.nz * 3.4 - .3, q.x + q.nx * 3.4 + .3, 14.26, q.z + q.nz * 3.4 + .3, { ohne: 'o' }); }
      const w = Math.atan2(-q.nx, -q.nz); for (const [d, y] of [[.75, 11.05], [1.65, 11.3]]) for (const o of [-.28, .28]) { const x = q.x + q.nx * d - q.nz * o, z = q.z + q.nz * d + q.nx * o; sitze.push({ x, y, z, w }); if (r() < .62) leute.push({ x, y, z, w, steh: false }); } if (r() < .5) leute.push({ x: q.x + q.nx * (3 + r()), y: 11.05, z: q.z + q.nz * (3 + r()), w: w + (r() - .5) * 2, steh: true }); }
    boden(st, 1.25, 2.15, 11.29, '#3c3530'); s.farbe('#3c3530').band(weg(st, 1.2), 11.0, 11.29);
  }
  /* Ecken zwischen Tribüne und Kurve: Einfahrt der Eismaschine, Wand unter 215 und 209 mit Fantuch */
  for (const n of ['215', '209']) { const b = BLOECKE[n], t = Math.sign(b.mi[1]), A = b.ia, B = b.ib, bl = [b.blick[0], 0, b.blick[1]], P = (k, d = 0) => { const p = mixP(A, B, k); return [p[0] + bl[0] * d, p[1] + bl[2] * d]; };
    s.farbe('#59606d').zu(P3(P(-.12, .06), 3.9), P3(P(1.12, .06), 3.9), P3(P(1.12, .06), 5.35), P3(P(-.12, .06), 5.35), bl); for (const [a, c] of [[-.12, .14], [.86, 1.12]]) s.zu(P3(P(a, .06), 0), P3(P(c, .06), 0), P3(P(c, .06), 3.95), P3(P(a, .06), 3.95), bl, { ao: [.5, .5, 1, 1] });
    const tief = [[P(.14), P(.14, -9)], [P(.86, -9), P(.86)]]; s.farbe('#474c58'); for (const [a, c] of tief) s.zu(P3(a, 0), P3(c, 0), P3(c, 3.9), P3(a, 3.9), [P(.5)[0] - a[0], 0, P(.5)[1] - a[1]], { ao: [.8, .8, 1, 1] }); s.farbe('#6a707c').zu(P3(P(.14, -9), 0), P3(P(.86, -9), 0), P3(P(.86, -9), 3.9), P3(P(.14, -9), 3.9), bl, { ao: [.9, .9, 1.2, 1.2] }); li.farbe('#fff1d8', 1.5); for (const d of [-2, -5, -8]) { const p = P(.5, d); li.quader(p[0] - .8, 3.82, p[1] - .15, p[0] + .8, 3.88, p[1] + .15); lichter.push(p[0], 3.7, p[1], 1.3, .9, .86, .75); }
    s.farbe('#e6e9ec'); for (const k of [.13, .87]) s.balken(P3(P(k, .12), 0), P3(P(k, .12), 3.95), .22, .12); s.balken(P3(P(.13, .12), 3.95), P3(P(.87, .12), 3.95), .16, .12); s.farbe('#2f343f').flaeche([P(-.2, .3), P(1.2, .3), P(1.05, 9.5), P(-.05, 9.5)], .005); s.farbe('#a7abb2'); for (const y of [5.85, 6.3]) s.balken(P3(P(-.1, .05), y), P3(P(1.1, .05), y), .05); }
  /* Kurvenseite: Galerie hinter dem LED-Band, darüber eine dunkle Blende für die Banner. Kabinen, Zugang, Säulen, Lichtstreifen und Banner liegen, wo zwei Fotos (November 2023 und Oktober 2026)
     sie an der Ecke über Block 214 übereinstimmend zeigen; die Ecke über Block 210 ist gespiegelt */
  for (const st of kurvT) {
    boden(st, 0, 9.5, 11.02, '#3a332d'); boden(st, -.02, 9.5, 14.4, '#3a3f49', .8, true); boden(st, 7.4, 9.5, 14.75, WAND); s.farbe('#3a4354').band(weg(st, 7.5), 14.7, 23.6, { ao: [1, .82] }); h.farbe('#3a4354').band(weg(st, 7.5), 23.6, 31, { ao: [.82, .6] });
    s.farbe('#2b3547').band(weg(st, .3), 13.88, 17.05, { ao: [.85, 1] }); boden(st, .3, 1.1, 17.05, '#20262f'); boden(st, .3, 1.1, 13.88, '#2b3547', .7, true); s.farbe('#20262f').band(weg(st, 1.1), 13.88, 17.05, { aussen: true });
    const mitte = zug(-27.4, 27.4); raum.farbe('#ffd9b0', .95).band(weg(mitte, 9.2), 11.05, 14.35, { uv0: .4, uvM: 1 / 26 }); li.farbe('#ffb457', 1.5).band(weg(zug(-26.6, 26.6), 1.9), 13.8, 13.92);
    for (const c of [2.7, 11, 19.2, 27.4]) for (const t of [-1, 1]) { const q = ringPunkt(c * t); s.farbe('#b9b3a6').rohr([q.x + q.nx, 11, q.z + q.nz], [q.x + q.nx, 14.4, q.z + q.nz], .3, 12); }
    zug(-26.4, 26.4).forEach((q, i) => { if (i % 3 === 0) lichter.push(q.x + q.nx * 2.2, 13.8, q.z + q.nz * 2.2, 1.1, 1, .72, .4); const w = Math.atan2(-q.nx, -q.nz); for (const o of [-.3, .3]) for (const d of [.55, 1.3, 2.4]) if (r() < (d < 1 ? .92 : .6)) leute.push({ x: q.x + q.nx * d - q.nz * o + (r() - .5) * .2, y: 11.05, z: q.z + q.nz * d + q.nx * o, w: w + (r() - .5) * .5, steh: true }); });
  }
  for (const t of [-1, 1]) {
    const Z = (a, b) => (t > 0 ? zug(a, b) : zug(-b, -a)), O = (c, d, y) => { const q = ringPunkt(t * c); return [q.x + q.nx * d, y, q.z + q.nz * d]; }, W = '#c3c7cd';
    const quer = (S, c, d0, d1, y0, y1) => { const q = ringPunkt(t * c); S.zu(O(c, d0, y0), O(c, d1, y0), O(c, d1, y1), O(c, d0, y1), [-q.nz, 0, q.nx]); };
    const [K0, K1] = [44.03, 49.64], ka = Z(K0, K1); // Anschluss unter dem Oberrang
    boden(ka, 0, 3.2, 11.02, '#4b4038'); boden(ka, -.02, 3.2, 14.3, '#d9d2c4', .6, true); s.farbe(HELL).band(weg(ka, 0), 14.3, 15.22, { ao: [.72, 1] }); boden(ka, 0, .5, 15.22, HELL); s.farbe('#0e1016').band(weg(ka, .1), 15.95, 16.02).band(weg(ka, .1), 15.6, 15.63);
    for (const [a, b, fa, fb] of [[K0, K1, 44.35, 47.2], [35.35, 40.5, 37.75, 40.3]]) { // Kabinen mit dunklem Fenster
      const V = (x, y) => weg(Z(x, y), 1.1); s.farbe(W).band(V(a, b), 11.02, 12.42, { ao: [.75, 1] }).band(V(a, b), 13.64, 14.3); if (fa - a > .1) s.band(V(a, fa), 12.42, 13.64); s.band(V(fb, b), 12.42, 13.64); li.farbe('#2a3644', .42).band(weg(Z(fa, fb), 1.28), 12.42, 13.64);
      for (const c of [fa, (fa + fb) / 2, fb]) s.farbe('#23272f').balken(O(c, 1.12, 12.42), O(c, 1.12, 13.64), .08); for (const y of [12.42, 13.64]) for (let i = 0; i < 3; i++) s.balken(O(mix(fa, fb, i / 3), 1.12, y), O(mix(fa, fb, (i + 1) / 3), 1.12, y), .05); s.farbe('#9da2aa'); quer(s, a, 1.1, 3.4, 11.02, 14.3); quer(s, b, 1.1, 3.4, 11.02, 14.3); }
    s.farbe('#8b9098').band(weg(Z(40.5, K0), 2.9), 11.02, 14.3, { ao: [.7, .95] }); s.farbe('#23262d').zu(O(41.5, 2.85, 11.02), O(42.7, 2.85, 11.02), O(42.7, 2.85, 13.1), O(41.5, 2.85, 13.1), [-1, 0, -t]); s.farbe('#7d8189').quader(...(() => { const p = O(43.4, .75, 0); return [p[0] - .4, 11.02, p[2] - .4, p[0] + .4, 17.6, p[2] + .4]; })());
    raum.farbe('#ffe0b4', 1.55).band(weg(Z(31, 35.35), 3.4), 11.05, 14.3, { uv0: .12, uvM: 1 / 22 }); li.farbe('#a8703a', .42); quer(li, 31, 1.2, 3.4, 11.02, 14.3); quer(li, 33.3, 2, 3.4, 11.02, 14.3); quer(li, 35.3, 1.2, 3.4, 11.02, 14.3); // beleuchteter Raum
    s.farbe('#211b17').band(weg(Z(27.4, 31), 3.4), 11.02, 14.3); for (const [c, d, y, f] of [[29.8, 2, 13.25, 1], [28.9, 2.4, 13.35, 1], [32.1, 2, 13.8, 1.5], [34.4, 2, 13.8, 1.5]]) { const p = O(c, d, y); li.farbe(f > 1 ? '#ffd9a0' : '#ff9440', 1.7).quader(p[0] - .12, y - .12, p[2] - .12, p[0] + .12, y + .12, p[2] + .12); lichter.push(...p, .7 * f, 1, f > 1 ? .74 : .5, f > 1 ? .42 : .18); }
    s.farbe('#0c0e13'); const gl = Z(0, K1); for (let i = 1; i < gl.length; i++) s.balken([gl[i - 1].x, 12.05, gl[i - 1].z], [gl[i].x, 12.05, gl[i].z], .06); for (let i = 0; i < gl.length; i += 2) s.balken([gl[i].x, 11, gl[i].z], [gl[i].x, 12.05, gl[i].z], .04);
    for (const q of Z(28, 48.5)) for (const o of [-.28, .28]) if (r() < .42) leute.push({ x: q.x + q.nx * .55 - q.nz * o, y: 11.05, z: q.z + q.nz * .55 + q.nx * o, w: Math.atan2(-q.nx, -q.nz) + (r() - .5) * .5, steh: true });
  }
  // Abschluss des Oberrangs zur Kurve
  for (const t of [-1, 1]) { s.farbe(WAND2).zu([TRIB, 11, t * 36.9], [TRIB, 11, t * 48.6], [TRIB, 23.6, t * 48.6], [TRIB, 18.4, t * 36.9], [1, 0, 0], { ao: [.8, .8, .7, .7] }); h.farbe(WAND2).zu([TRIB, 18.4, t * 36.9], [TRIB, 23.6, t * 48.6], [TRIB, 29, t * 48.6], [TRIB, 29, t * 36.9], [1, 0, 0], { ao: [.7, .7, .6, .6] }); s.farbe(WAND2, .8).zu([TRIB - .3, 15, t * 37.1], [TRIB - .3, 15, t * 48.6], [TRIB - .3, 24.5, t * 48.6], [TRIB - .3, 17.6, t * 37.1], [-1, 0, 0]); s.farbe(WAND2).quader(TRIB - .3, 15, Math.min(t * 37, t * 37.2), TRIB, 17.6, Math.max(t * 37, t * 37.2)); }
  /* Rückwand des Oberrangs mit Blocknummern */
  const o = (n, k) => BLOECKE[n][k], AUS = [[TRIB, -48.4], [-32.8, -48.3], [-42.6, -42.8], [-53, -38.6], [-60.6, -29.1], [-65.9, -18.5], [-68.8, -6.7]]; const aussen = [...AUS, ...AUS.map(([x, z]) => [x, -z]).reverse()].reverse(); // läuft von +z über -x nach -z
  const hoeheW = ([x, z]) => 25.2 + Math.max(0, -x - 45) * .16; s.farbe('#1c2028'); for (let i = 1; i < aussen.length; i++) { const a = aussen[i - 1], b = aussen[i], n = [b[1] - a[1], 0, -(b[0] - a[0])]; const f = (p) => (Math.abs(p[1]) > 48 ? 21.0 : 20.8 + Math.max(0, -p[0] - 45) * .17); s.zu(P3(a, f(a) - .6), P3(b, f(b) - .6), P3(b, hoeheW(b)), P3(a, hoeheW(a)), [-n[0], 0, -n[2]].map((v) => v), { ao: [.9, .9, .8, .8] }); }
  // helle, geneigte Deckenplatte über den obersten Reihen
  const plE = (p, d, y) => { const l = Math.hypot(p[0] + 2, p[1]); return [p[0] - (p[0] + 2) / l * d, y, p[1] - p[1] / l * d]; };
  for (const t of [-1, 1]) { h.farbe('#c9ccd0', .2).zu([-33, 24.6, t * 48.2], [TRIB, 24.6, t * 48.2], [TRIB, 26.6, t * 42.6], [-31, 26.6, t * 42.6], [0, -1, -t], { ao: [.75, .75, 1, 1] }); h.farbe('#23262e').zu([-31, 26.6, t * 42.6], [TRIB, 26.6, t * 42.6], [TRIB, 27.7, t * 42.6], [-31, 27.7, t * 42.6], [0, 0, -t]); for (let x = -28; x < 32; x += 6.4) { hl.farbe('#fff3dc', 2).quader(x - .14, 25.5, Math.min(t * 45.3, t * 45.6), x + .14, 25.62, Math.max(t * 45.3, t * 45.6)); lampenOben.push(x, 25.4, t * 45.4, 1.3, 1, .93, .8); } }
  const nummern = [...Object.keys(BLOECKE).filter((n) => /^[24]\d\d$/.test(n))], sn = schilder(nummern.map((n) => [n, '#aeb6c4']), { feld: [160, 80], groesse: 76 }), N = new Sammler({ uv: 2 }); N.farbe('#ffffff', .8);
  for (const n of nummern) { const b = BLOECKE[n], [bx, bz] = b.blick; if (b.rang === 'oben') { const y = Math.max(22.7, hoehe(b, b.reihen - 1) + 2.4), d = 1.05; schild(N, [b.ma[0] - bx * d, y, b.ma[1] - bz * d], bx, bz, 2.7, 1.35, sn.uv(n)); } else if (b.h0 > 4) { const q = RUND.reduce((a, c) => (Math.hypot(c.x - b.ma[0], c.z - b.ma[1]) < Math.hypot(a.x - b.ma[0], a.z - b.ma[1]) ? c : a)); schild(N, [q.x + q.nx * 1.12, 9.45, q.z + q.nz * 1.12], -q.nx, -q.nz, 2.1, 1.05, sn.uv(n)); } }
  g.add(N.netz(hallenMaterial(u, { karte: sn.t, durchsichtig: true, koernung: 0, leuchtet: .22 })));
  // Notausgänge
  const NA = new Sammler(); NA.farbe('#27d07a', 1.5); for (const n of ['402', '404', '406', '408', '410', '412', '414', '416', '418', '420']) { const b = BLOECKE[n], q = kante(b, 1, 1, 0); NA.quader(q[0] - .4, 21.9 + (b.reihen > 12 ? 2.3 : 0), q[1] - b.blick[1] * .3 - .4, q[0] + .4, 22.2 + (b.reihen > 12 ? 2.3 : 0), q[1] - b.blick[1] * .3 + .4); } for (const q of RUND.filter((_, i) => i % 34 === 9)) NA.quader(q.x + q.nx - .25, 9.85, q.z + q.nz - .25, q.x + q.nx + .25, 10.02, q.z + q.nz + .25); g.add(NA.netz(leuchtMaterial()));

  const raumK = leinwand(2048, 300, (x, w, h) => { // Suitenrückwände: Holz, Türen, Schränke, Bildschirme, Wandlampen, vier Räume je Karte
    for (let k = 0; k < 4; k++) { const X = k * 512, v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#c98a48'); v.addColorStop(.5, '#9a6231'); v.addColorStop(1, '#4a2c16'); x.fillStyle = v; x.fillRect(X, 0, 512, h); for (let i = 0; i < 12; i++) { x.fillStyle = `rgba(${r() < .5 ? '30,14,4' : '255,190,110'},${.05 + r() * .12})`; x.fillRect(X + i * 43, 0, 41, h); x.fillStyle = 'rgba(20,8,2,.5)'; x.fillRect(X + i * 43 + 41, 0, 2, h); }
      x.fillStyle = '#1b120c'; x.fillRect(X + 60 + k * 14, h * .32, 92, h * .68); x.fillStyle = '#e8c08a'; x.fillRect(X + 66 + k * 14, h * .34, 80, 5); x.fillStyle = '#0b0d12'; x.fillRect(X + 230, h * .22, 118, 74); x.fillStyle = ['#5a7fc0', '#8a2a44', '#c9d6e4', '#33507e'][k]; x.fillRect(X + 235, h * .22 + 5, 108, 64); x.fillStyle = '#2a1a10'; x.fillRect(X + 205, h * .66, 190, h * .34); x.fillStyle = '#d8b98a'; x.fillRect(X + 200, h * .64, 200, 7); for (let i = 0; i < 9; i++) { x.fillStyle = ['#e9e2d0', '#7aa3b8', '#b7452f', '#d8c06a'][Math.floor(r() * 4)]; x.fillRect(X + 210 + i * 20, h * .64 - 16 - r() * 10, 7, 20); }
      for (const a of [185, 420, 470]) { const l = x.createRadialGradient(X + a, h * .3, 0, X + a, h * .3, 90); l.addColorStop(0, 'rgba(255,226,160,.95)'); l.addColorStop(.12, 'rgba(255,200,120,.55)'); l.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = l; x.fillRect(X + a - 90, 0, 180, h); } x.fillStyle = 'rgba(8,5,4,.55)'; for (let i = 0; i < 3; i++) { const a = X + r() * 480, b = 20 + r() * 12; x.beginPath(); x.ellipse(a, h * .62, b * .5, b * .6, 0, 0, 7); x.fill(); x.fillRect(a - b, h * .70, b * 2, h * .3); } } }, { wdh: true }); const rm = leuchtMaterial({ karte: raumK, staerke: .2, seite: DS }), rueckwand = luecke.netz(rm); g.add(raum.netz(rm), rueckwand);
  const warm = li.netz(leuchtMaterial({ seite: DS })); warm.layers.enable(1); g.add(warm);

  /* Banner der Kurve, gesperrte Nummern */
  const bk = leinwand(2048, 512, (x, w, h) => {
    x.fillStyle = '#131417'; x.fillRect(0, 0, w, 236); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '70,72,78'},${.05 + r() * .09})`; x.fillRect(r() * w, 0, 10 + r() * 60, 236); }
    x.font = `800 232px ${SCHRIFT}`; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#a3a29c'; for (const [t, a, b] of [['HARTMUT', 395, 700], ['NICKEL', 1130, 560], ['KURVE', 1745, 500]]) x.fillText(t, a, 126, b); for (const a of [768, 1433]) { x.save(); x.translate(a, 120); x.transform(1, 0, -.12, 1, 0, 0); x.fillRect(-31, -34, 62, 74); x.restore(); }
    for (let k = 0; k < 2; k++) { const X = k * 1024; x.fillStyle = '#8f959d'; x.fillRect(X, 250, 1010, 262); const F = ['#1b2748', '#6e1a2e', '#e8e8e4', '#15181e', '#2d5fa8', '#c9a24c', '#31533c']; for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const a = X + 60 + i * 110 + (r() - .5) * 20, b = 296 + j * 82; x.fillStyle = F[Math.floor(r() * 7)]; x.beginPath(); if (r() < .5) x.ellipse(a, b, 34, 31, 0, 0, 7); else x.roundRect(a - 42, b - 26, 84, 52, 8); x.fill(); x.strokeStyle = '#f1efe9'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#f1efe9'; x.fillRect(a - 18, b - 3, 36, 6); } }
  });
  const B = new Sammler({ uv: 2 }), tuch = (S, c0, c1, y0, y1, [u0, u1, v0, v1], d = .2, steig = [0, 0]) => { const n = Math.max(1, Math.round((c1 - c0) / 1.8)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, P = (k, o) => { const q = ringPunkt(mix(c0, c1, k)), e = d + Math.sin(k * 29) * .03; return [q.x + q.nx * e, (o ? y1 : y0) + steig[o] * k, q.z + q.nz * e]; }, q = ringPunkt(mix(c0, c1, (a + b) / 2)), U = (k) => mix(u0, u1, k);
    S.zu(P(a, 0), P(b, 0), P(b, 1), P(a, 1), [-q.nx, 0, -q.nz], { uv: [[U(a), v0], [U(b), v0], [U(b), v1], [U(a), v1]] }); } }; B.farbe('#ffffff', .95);
  tuch(B, -21.2, 4.9, 13.9, 16.95, [0, 1, 1 - 236 / 512, 1], .2, [.25, .4]); tuch(B, -28.6, -21.3, 13.85, 16.85, [0, .49, 0, .5]); tuch(B, 5.1, 12.6, 14.15, 17.4, [.5, .99, 0, .5]); g.add(B.netz(hallenMaterial(u, { karte: bk, koernung: .05, leuchtet: .1, seite: DS })));
  const tk = leinwand(1024, 300, (x, w, h) => { const v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#0b0d14'); v.addColorStop(.27, '#0b0d14'); v.addColorStop(.28, '#1c3f7d'); v.addColorStop(1, '#132a57'); x.fillStyle = v; x.fillRect(0, 0, w, h); x.fillStyle = '#eef1f6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 66px ${SCHRIFT}`; x.fillText('HARTMUT-NICKEL-KURVE', w / 2, 44); x.font = `800 176px ${SCHRIFT}`; x.fillText('BERLIN', w / 2, 200); });
  const tq = new Sammler({ uv: 2 }); tq.farbe('#ffffff', .95); for (const n of ['215', '209']) { const b = BLOECKE[n], p = mixP(b.ia, b.ib, .5); schild(tq, [p[0] + b.blick[0] * .32, 4.75, p[1] + b.blick[1] * .32], b.blick[0], b.blick[1], 7.4, 2.15, [[0, 0], [1, 0], [1, 1], [0, 1]], -.16); } g.add(tq.netz(hallenMaterial(u, { karte: tk, koernung: .05, leuchtet: .06, seite: DS })));
  const NR = [['FELSKI', '11'], ['USTORF', '14'], ['BEAUFAIT', '19'], ['PEDERSON', '20'], ['BUSCH', '26'], ['WALKER', '27'], ['ZEPP', '72'], ['DON JACKSON', '']], nk = leinwand(1200, 230, (x) => { x.fillStyle = '#0b0d14'; x.fillRect(0, 0, 1200, 230); NR.forEach(([n, z], i) => { const X = (i + .5) * 150; x.fillStyle = '#1b2f63'; x.fillRect(X - 71, 0, 142, 230); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#e6e8ec';
    if (z) { x.font = `800 29px ${SCHRIFT}`; x.fillText(n, X, 33, 130); x.font = `800 176px ${SCHRIFT}`; x.fillText(z, X, 171, 126); } else { x.font = `800 38px ${SCHRIFT}`; x.fillText('DON', X, 62); x.fillText('JACKSON', X, 104, 130); x.font = `600 24px ${SCHRIFT}`; x.fillText('TRAINER', X, 134); }
    x.fillRect(X - 71, 184, 142, 46); x.fillStyle = '#3a4152'; for (let k = 0; k < 9; k++) if (k !== 4) x.fillRect(X - 58 + k * 8.6, 200, 5.6, 13); x.fillRect(X - 58 + 4 * 8.6, 206, 5.6, 2.5); x.beginPath(); x.arc(X + 48, 207, 8, 0, 7); x.fill(); }); });
  const bn = new Sammler({ uv: 2 }); bn.farbe('#ffffff', .95); NR.forEach((_, i) => { const c = i < 6 ? -43.45 + i * 1.825 : -31.96 + (i - 6) * 1.66; tuch(bn, c, c + (i < 6 ? 1.72 : 1.6), 13.85, 16.65, [(i * 150 + 4) / 1200, (i * 150 + 146) / 1200, 0, 1], .16); }); g.add(bn.netz(hallenMaterial(u, { karte: nk, koernung: .04, leuchtet: .13, seite: DS })));

  g.add(s.netz(hallenMaterial(u, { seite: DS, koernung: .14 })));

  /* LED-Band */
  const versatz = { value: new THREE.Vector2() }, bandTex = leinwand(4096, 288, () => {}, { wdh: true }), L = new Sammler({ uv: 2 }); L.farbe('#ffffff').band(weg(alle, -.02), 10.2, 11.0, { uvM: 3 / UMFANG }); viertel(L); const led = L.netz(leuchtMaterial({ karte: bandTex, staerke: 1.05, versatz })); led.layers.enable(1); g.add(led);
  const oben = new THREE.Group(), so = scheine(lampenOben); oben.add(h.netz(hallenMaterial(u, { seite: DS, koernung: .14 })), hl.netz(leuchtMaterial({ seite: DS })), so);
  const gluehen = scheine(lichter); gluehen.layers.enable(1); g.add(gluehen);
  return { gruppe: g, oben, rueckwand, leute, sitze, versatz, scheine: [gluehen, so],
    band(gegner) { motive(bandTex, gegner, 5, .74); } };
}
/** Vier Motive übereinander, je Zeile ein Text rundum wiederholt. Das erste ist auf einem Vereinsfoto vom Oktober 2026 zu sehen. */
function motive(t, gegner, je, gr) { const { x, w, h } = t.userData, z = h / 4, M = [['BESTELL MIT UBER EATS DIREKT IN DER UBER ARENA', '#08bd62', '#0a120d', 500], ['EISBÄREN BERLIN', '#7d1a33', '#fff', 800], ['GASAG', '#e9ebf4', '#1c2f6b', 800], [`BERLIN GEGEN ${gegner.toUpperCase()}`, '#1b2d66', '#fff', 800]];
  M.forEach(([s, f, c, g], j) => { x.fillStyle = f; x.fillRect(0, j * z, w, z + 1); x.fillStyle = c; x.font = `${g} ${z * gr}px ${SCHRIFT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; const n = j === 0 ? je : je * 2; for (let i = 0; i < n; i++) x.fillText(s, (i + .5) * w / n, (j + .55) * z, w / n - 30); }); t.needsUpdate = true; }
const viertel = (S) => { const d = S.ex.uv.d; for (let i = 1; i < d.length; i += 2) d[i] = .004 + d[i] * .242; }; // Ausschnitt: eine von vier Zeilen
export const MOTIV = (nr) => ((3 - nr % 4) % 4 + 4) % 4 / 4; // Versatz in v für Motiv nr (0 oben)

/* ---------- Videowürfel ---------- */
export function baueWuerfel(u) {
  const g = new THREE.Group(), s = new Sammler(), DS = THREE.DoubleSide, A = 6.5, K = 2.95; // Achteck: Halbmaß 6,5 m, breite Seiten 5,9 m
  const ecken = [[K, A], [-K, A], [-A, K], [-A, -K], [-K, -A], [K, -A], [A, -K], [A, K]], Y0 = 12.2, Y1 = 16.6; // gegen den Uhrzeigersinn von oben gesehen über +z
  s.farbe('#0a0b0e'); ecken.forEach((a, i) => { const b = ecken[(i + 1) % 8], n = [a[0] + b[0], 0, a[1] + b[1]]; s.zu(P3(a, Y0), P3(b, Y0), P3(b, Y1), P3(a, Y1), n); s.farbe('#23262d'); s.balken(P3(a, Y0), P3(a, Y1), .16); s.balken(P3(a, Y0), P3(b, Y0), .16); s.balken(P3(a, Y1), P3(b, Y1), .16); s.farbe('#0a0b0e'); }); s.flaeche(ecken, Y1).flaeche(ecken, Y0, { unten: true });
  // offenes Fachwerk an der Unterseite, Aufhängung oben
  const ring = (rad, y, n = 24) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 2 * Math.PI) * rad, y, Math.sin(i / n * 2 * Math.PI) * rad]); s.farbe('#2c3038');
  for (const [rad, y] of [[6.1, 10.95], [4.1, 11.1], [2.2, 11.1]]) { const p = ring(rad, y); for (let i = 1; i < p.length; i++) s.balken(p[i - 1], p[i], .12); } const a = ring(6.1, 10.95, 12), b = ring(2.2, 11.1, 12), c = ring(4.1, 11.9, 12); for (let i = 0; i < 12; i++) { s.balken(a[i], b[i], .11); s.balken(a[i], c[i], .08); s.balken(b[i], c[i], .08); s.balken(c[i], a[i + 1], .08); }
  for (const [x, z] of [[4, 4], [-4, 4], [4, -4], [-4, -4]]) s.balken([x, Y1, z], [x * .9, 27, z * .9], .05); s.farbe('#3b404a').quader(-3.2, Y1, -3.2, 3.2, Y1 + .5, 3.2);
  const korpus = s.netz(hallenMaterial(u, { seite: DS, koernung: .04, glanz: .1 })); korpus.layers.enable(1); g.add(korpus);
  /* Schirme: breite Seiten Querformat, Diagonalen Hochformat */
  const breit = leinwand(1024, 700, () => {}), hoch = leinwand(620, 768, () => {}), kopf = leinwand(1024, 128, (x) => { x.fillStyle = '#0a0b0e'; x.fillRect(0, 0, 1024, 128); x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = `600 84px ${SCHRIFT2}`; const w1 = x.measureText('Uber').width; x.font = `400 84px ${SCHRIFT2}`; const w2 = x.measureText(' Arena').width, X = 512 - (w1 + w2) / 2; x.font = `600 84px ${SCHRIFT2}`; x.fillText('Uber', X, 68); x.font = `400 84px ${SCHRIFT2}`; x.fillText(' Arena', X + w1, 68); });
  const netz = (karte, st) => { const q = new Sammler({ uv: 2 }); q.farbe('#ffffff'); return { q, fertig() { const m = q.netz(leuchtMaterial({ karte, staerke: st })); m.layers.enable(1); g.add(m); } }; }, W = netz(breit, 1.15), H = netz(hoch, 1.15), Kp = netz(kopf, 1), UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
  ecken.forEach((p, i) => { const q = ecken[(i + 1) % 8], nx = p[0] + q[0], nz = p[1] + q[1], l = Math.hypot(nx, nz), d = .09, br = Math.hypot(q[0] - p[0], q[1] - p[1]), m = [(p[0] + q[0]) / 2 + nx / l * d, 0, (p[1] + q[1]) / 2 + nz / l * d], gerade = !(i % 2); const Z = gerade ? W : H; m[1] = 13.95; schild(Z.q, m, nx, nz, gerade ? 5.35 : 3.05, gerade ? 3.2 : 3.2, UV); m[1] = 16.05; schild(Kp.q, m, nx, nz, br * .92, .72, gerade ? UV : [[.12, 0], [.88, 0], [.88, 1], [.12, 1]]); }); W.fertig(); H.fertig(); Kp.fertig();
  /* LED-Ring darunter */
  const vr = { value: new THREE.Vector2() }, rt = leinwand(2048, 512, () => {}, { wdh: true }), R = new Sammler({ uv: 2 }), kr = ring(6.35, 0, 48).map((p) => [p[0], p[2]]).reverse(); R.farbe('#ffffff').band(kr, 10.84, 12.04, { uvM: 2 / (2 * Math.PI * 6.35) }); viertel(R); const ri = R.netz(leuchtMaterial({ karte: rt, staerke: 1.1, versatz: vr })); ri.layers.enable(1); g.add(ri);
  const wappen = (x, a, b, r, f, t, tf = '#fff') => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = f; x.fill(); x.lineWidth = r * .1; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = tf; x.font = `800 ${r * .9}px ${SCHRIFT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, a, b + r * .06, r * 1.7); };
  g.position.y = -.5; // Höhe aus dem Vereinsfoto vom Oktober 2026: Schirme 11,7 bis 15 m, Ring 10,3 bis 11,5 m
  return { gruppe: g, vr,
    zeigen({ gegner, kurz, farbe }) { motive(rt, gegner, 1, .7);
      { const { x, w, h } = breit.userData, v = x.createLinearGradient(0, 0, w, h); v.addColorStop(0, '#6f1730'); v.addColorStop(.49, '#8d2140'); v.addColorStop(.5, farbe); v.addColorStop(1, '#0c1226'); x.fillStyle = v; x.fillRect(0, 0, w, h); x.fillStyle = 'rgba(255,255,255,.07)'; for (let i = 0; i < 9; i++) { x.beginPath(); x.moveTo(i * 150 - 200, h); x.lineTo(i * 150 + 120, 0); x.lineTo(i * 150 + 170, 0); x.lineTo(i * 150 - 150, h); x.fill(); } wappen(x, w * .25, h * .4, 128, '#5a1024', 'BER'); wappen(x, w * .75, h * .4, 128, farbe, kurz); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 104px ${SCHRIFT}`; x.fillText('VS', w / 2, h * .41); x.font = `800 74px ${SCHRIFT}`; x.fillText('EISBÄREN BERLIN', w * .25, h * .74, w * .44); x.fillText(gegner.toUpperCase(), w * .75, h * .74, w * .44); x.fillStyle = 'rgba(5,8,18,.75)'; x.fillRect(0, h - 92, w, 92); x.fillStyle = '#ffd9a0'; x.font = `700 48px ${SCHRIFT}`; x.fillText('WILLKOMMEN IN DER UBER ARENA', w / 2, h - 43); breit.needsUpdate = true; }
      { const { x, w, h } = hoch.userData; x.fillStyle = '#16306f'; x.fillRect(0, 0, w, h); x.fillStyle = '#c4162c'; x.fillRect(0, 0, w, h * .3); x.fillStyle = '#fff'; x.fillRect(0, 0, w * .24, h * .3); x.fillRect(w * .76, 0, w * .24, h * .3); wappen(x, w * .12, h * .15, 58, '#6f1730', 'BER'); wappen(x, w * .88, h * .15, 58, farbe, kurz); x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 190px ${SCHRIFT}`; x.fillText('0:0', w / 2, h * .16); x.font = `800 210px ${SCHRIFT}`; x.fillText('20:00', w / 2, h * .5); x.font = `600 66px ${SCHRIFT}`; x.fillText('1. Drittel', w / 2, h * .68); x.font = `800 104px ${SCHRIFT}`; x.fillText('GASAG', w / 2, h * .88); hoch.needsUpdate = true; }
    } };
}

/* ---------- Tragwerk und Decke (nur in der Halle sichtbar) ---------- */
export function baueDach(u) {
  const g = new THREE.Group(), s = new Sammler(), hell = new Sammler(), lampe = new Sammler(), sch = [], DS = THREE.DoubleSide, STAHL = '#3f454f', SILBER = '#8d939c';
  const dach = (z) => 32.6 - .0021 * z * z; // Unterkante der Dachhaut
  // Fachwerk zwischen zwei Punkten: Gurte, Pfosten, wechselnde Streben, zwei Ebenen
  const fw = (q, a, b, hoeheF, n, { dick = .22, tief = 1.1, f = STAHL } = {}) => { const d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...d), nx = -d[1] / l * tief / 2, nz = d[0] / l * tief / 2; q.farbe(f); const pt = (i, e, o) => { const t = i / n, x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), z = mix(a[2], b[2], t); return [x + nx * e, o ? hoeheF(x, y, z) : y, z + nz * e]; };
    for (let i = 0; i < n; i++) { for (const e of [-1, 1]) { q.balken(pt(i, e, 0), pt(i + 1, e, 0), dick * 1.3); q.balken(pt(i, e, 1), pt(i + 1, e, 1), dick * 1.3); q.balken(pt(i, e, i % 2), pt(i + 1, e, (i + 1) % 2), dick * .8); if (i % 2 === 0) q.balken(pt(i, e, 0), pt(i, e, 1), dick * .8); } if (i % 2) q.balken(pt(i, -1, 0), pt(i, 1, 0), dick * .7); } };
  /* zwei Hauptbinder quer zur Halle bei x = -33 und +34,5 */
  for (const x of [-33, 34.5]) { fw(s, [x, 18.3, -47], [x, 18.3, 47], () => 22.6, 18, { dick: .34, tief: 2.6 }); fw(s, [x, 22.6, -47], [x, 22.6, 47], (a, b, z) => dach(z) - .4, 18, { dick: .26, tief: 2.6 }); s.farbe('#2b303c'); for (const e of [-1, 1]) { s.quader(x + e * 1.9 - .5, 18.55, -46, x + e * 1.9 + .5, 18.62, 46); s.farbe('#5b626f').balken([x + e * 2.4, 19.6, -46], [x + e * 2.4, 19.6, 46], .05); s.farbe('#2b303c'); } for (const z of [-44, -22, 0, 22, 44]) { lampe.farbe('#ffeed2', 1.4).quader(x - 1.6, 21.9, z - .1, x + 1.6, 22, z + .1); } }
  /* Nebenbinder längs, dazu Laufstege */
  for (let z = -44; z <= 44; z += 11) { fw(s, [-33, dach(z) - 5.2, z], [34.5, dach(z) - 5.2, z], () => dach(z) - .5, 12, { dick: .19, tief: 1.2 }); fw(s, [-70, dach(z) - 4, z * .72], [-33, dach(z) - 4.4, z], () => dach(z) - .5, 7, { dick: .17, tief: .9 }); fw(s, [34.5, dach(z) - 4.4, z], [60, dach(z) - 4.2, z * .8], () => dach(z) - .5, 5, { dick: .17, tief: .9 }); }
  for (const z of [-27.5, -9, 9, 27.5]) { const y = dach(z) - 5.6; s.farbe('#2c3038').quader(-62, y, z - .6, 56, y + .08, z + .6); s.farbe('#555b66'); for (const e of [-.6, .6]) { s.balken([-62, y + 1.05, z + e], [56, y + 1.05, z + e], .05).balken([-62, y + .55, z + e], [56, y + .55, z + e], .035); for (let x = -62; x <= 56; x += 4) s.balken([x, y, z + e], [x, y + 1.05, z + e], .04); } }
  for (let x = -60; x < 60; x += 8) { s.farbe('#20242e').balken([x, dach(20) - .25, -46], [x, dach(20) - .25, 46], .3, .4); }
  // Lüftungsrohre
  for (const [x, z0, z1] of [[-20, -46, 46], [21, -46, 46]]) s.farbe('#3b4049').rohr([x, 27.2, z0], [x, 27.2, z1], .55, 10);
  // Dachhaut, schwarz
  s.farbe('#33363e'); const NZ = 14; for (let i = 0; i < NZ; i++) { const z0 = -58 + i * 116 / NZ, z1 = z0 + 116 / NZ; s.zu([-76, dach(z0), z0], [66, dach(z0), z0], [66, dach(z1), z1], [-76, dach(z1), z1], [0, -1, 0]); }
  s.farbe('#0a0c11'); for (const t of [-1, 1]) s.zu([-60, 24, t * 49.5], [TRIB, 24, t * 49.5], [TRIB, 31, t * 49.5], [-60, 31, t * 49.5], [0, 0, -t]); s.zu([-72, 23, -46], [-72, 23, 46], [-72, 33, 46], [-72, 33, -46], [1, 0, 0]);
  /* silberne Lichttraversen über dem Eis */
  const trav = (a, b) => { const n = Math.round(Math.hypot(b[0] - a[0], b[2] - a[2]) / 1.1); fw(hell, a, b, () => a[1] + .52, n, { dick: .055, tief: .52, f: SILBER }); };
  for (const z of [-11, 11]) trav([-24, 20.2, z], [24, 20.2, z]); for (const x of [-17, 17]) trav([x, 21.4, -17], [x, 21.4, 17]); trav([-29, 19.4, -8], [-29, 19.4, 8]); trav([29, 19.4, -8], [29, 19.4, 8]);
  // bewegte Scheinwerfer an den Traversen
  const kopf = (x, y, z) => { hell.farbe('#14161c').quader(x - .2, y - .32, z - .2, x + .2, y, z + .2); hell.rohr([x, y - .3, z], [x * .985, y - .85, z * .94], .17, 8); }; for (const z of [-11, 11]) for (let x = -22; x <= 22; x += 3.1) kopf(x, 20.1, z); for (const x of [-17, 17]) for (let z = -15; z <= 15; z += 3.3) kopf(x, 21.3, z);
  /* Spielbeleuchtung: Reihen heller Fluter auf zwei Linien je Seite */
  for (const z of [-19.5, -14, 14, 19.5]) for (let i = -5; i <= 5; i++) { const x = i * 5.4 + (Math.abs(z) > 15 ? 1.4 : -1.2), y = 23.6; if (Math.abs(x) > 30) continue; hell.farbe('#2a2e37').quader(x - .5, y, z - .34, x + .5, y + .3, z + .34); lampe.farbe('#f6faff', 5.5).quader(x - .42, y - .03, z - .27, x + .42, y, z + .27); sch.push(x, y - .15, z, 3.1, .92, .97, 1.1); if (i % 2 === 0) hell.balken([x, y + .3, z], [x, y + 3.2, z], .06); }
  for (const x of [-46, -40, 42, 48]) for (const z of [-16, 0, 16]) { lampe.farbe('#e9f1ff', 2.6).quader(x - .3, 24, z - .3, x + .3, 24.1, z + .3); sch.push(x, 23.9, z, 1.9, .6, .68, .85); }
  const stahl = s.netz(hallenMaterial(u, { seite: DS, koernung: .06 })); stahl.layers.enable(1); g.add(stahl); const silb = hell.netz(hallenMaterial(u, { seite: DS, koernung: .02, glanz: .3, leuchtet: .02 })); g.add(silb); const lam = lampe.netz(leuchtMaterial({ seite: DS })); lam.layers.enable(1); g.add(lam); const p = scheine(sch); p.layers.enable(1); g.add(p);
  /* Meisterbanner vor dem linken Hauptbinder. Unterkante 19,4 m, Breite und Abstand aus dem Vereinsfoto, Reihenfolge angenommen. Titeljahre laut eisbaeren.de */
  const J = ['2005', '2006', '2008', '2009', '2011', '2012', '2013', '2021', '2022', '2024', '2025', '2026'], jt = leinwand(1536, 256, (x) => J.forEach((j, i) => { const X = i * 128; x.fillStyle = '#eceae4'; x.fillRect(X + 3, 0, 122, 256); x.fillStyle = 'rgba(0,0,0,.08)'; x.fillRect(X + 40, 0, 12, 256); x.fillRect(X + 90, 0, 9, 256); x.fillStyle = '#1b2a55'; x.textAlign = 'center'; x.font = `700 21px ${SCHRIFT}`; x.fillText('DEUTSCHER', X + 64, 34); x.fillText('MEISTER', X + 64, 58); x.beginPath(); x.arc(X + 64, 122, 40, 0, 7); x.fillStyle = '#7d1a33'; x.fill(); x.fillStyle = '#fff'; x.font = `800 40px ${SCHRIFT}`; x.fillText('EBB', X + 64, 137); x.fillStyle = '#c4162c'; x.font = `800 66px ${SCHRIFT}`; x.fillText(j, X + 64, 226); x.fillStyle = '#27489a'; x.fillRect(X + 3, 242, 122, 14); }));
  const M = new Sammler({ uv: 2 }); M.farbe('#ffffff', .95); J.forEach((_, i) => { const z = 22.5 - i * 3.1; schild(M, [-31.3, 21.4, z], 1, 0, 2.05, 4.1, [[i / 12, 0], [(i + 1) / 12, 0], [(i + 1) / 12, 1], [i / 12, 1]]); }); g.add(M.netz(hallenMaterial(u, { karte: jt, seite: DS, koernung: .03, leuchtet: .1 })));
  return { gruppe: g, scheine: [p] };
}

/* ---------- Fahnen in der Kurve, frei gestaltet, ohne Vereinswappen ---------- */
export function baueFahnen(u) {
  const karte = leinwand(1024, 512, (x) => { const F = (i, m) => { x.save(); x.beginPath(); x.rect((i % 2) * 512, (i >> 1) * 256, 512, 256); x.clip(); x.translate((i % 2) * 512, (i >> 1) * 256); m(); x.restore(); }, t = (s, f, g, y = 134) => { x.fillStyle = f; x.font = `800 ${g}px ${SCHRIFT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(s, 256, y, 480); };
    F(0, () => { x.fillStyle = '#1d3f8f'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#c62a45'; x.fillRect(0, 171, 512, 85); x.fillStyle = '#f2f3f5'; x.fillRect(0, 85, 512, 86); t('BERLIN', '#16244c', 86, 131); }); F(1, () => { x.fillStyle = '#6f1730'; x.fillRect(0, 0, 512, 256); x.strokeStyle = '#f2f0ea'; x.lineWidth = 14; x.strokeRect(20, 20, 472, 216); t('EBB', '#f2f0ea', 190); });
    F(2, () => { x.fillStyle = '#f2f3f5'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#c62a45'; x.fillRect(0, 0, 512, 42); x.fillRect(0, 214, 512, 42); t('SEIT 1954', '#16244c', 116); }); F(3, () => { x.fillStyle = '#16244c'; x.fillRect(0, 0, 512, 256); x.fillStyle = '#6f1730'; x.beginPath(); x.moveTo(0, 0); x.lineTo(512, 0); x.lineTo(0, 256); x.fill(); t('KURVE', '#f2f0ea', 150); }); });
  const zeit = { value: 0 }, pos = [], uv = [], ph = [], anf = [], g = new THREE.Group(), st = new Sammler(); const r = zufall('fahnen'), O = [[35, 2.6, -9], [37, 3.2, -4.5], [36.4, 3, 2.5], [38.5, 3.7, 6.5], [35.6, 2.6, 10.5], [40.5, 4.4, -13], [40, 4.2, 14.5], [46.2, 6.8, 1.5]];
  O.forEach(([x, y, z], i) => { const art = i % 4, w = 1.9, h = 1.15, y1 = y + 3.1, nx = 12, ny = 6, p = r() * 6; st.farbe('#d9dde2').balken([x, y + .9, z], [x, y1 + .1, z], .035); for (let b = 0; b < ny; b++) for (let a = 0; a < nx; a++) for (const [i2, j2] of [[0, 0], [1, 0], [1, 1], [0, 0], [1, 1], [0, 1]]) { const s = (a + i2) / nx, t = (b + j2) / ny; pos.push(x, y1 - h + t * h, z); anf.push(s * w); uv.push((art % 2 + s) / 2, 1 - ((art >> 1) + 1 - t) / 2); ph.push(p); } });
  const geo = new THREE.BufferGeometry(); geo.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3)); geo.setAttribute('uv', new THREE.Float32BufferAttribute(uv, 2)); geo.setAttribute('ph', new THREE.Float32BufferAttribute(ph, 1)); geo.setAttribute('l', new THREE.Float32BufferAttribute(anf, 1));
  const m = new THREE.Mesh(geo, new THREE.ShaderMaterial({ side: THREE.DoubleSide, uniforms: { ...u, uZeit: zeit, uK: { value: karte } }, vertexShader: 'attribute float ph,l; uniform float uZeit; varying vec2 vU; varying float vL; varying vec3 vP; void main(){ vU=uv; float t=uZeit*2.1+ph,a=sin(uZeit*.7+ph)*1.0+ph; vec3 d=vec3(cos(a),-.12+.1*sin(t),sin(a)); float w=sin(l*3.6-t*2.2)*.17*l+sin(l*6.-t*3.)*.04*l; vec3 p=position+d*l+vec3(-d.z,0.,d.x)*w; vL=.80+.35*cos(l*3.6-t*2.2); vP=p; gl_Position=projectionMatrix*viewMatrix*vec4(p,1.); }',
    fragmentShader: 'uniform sampler2D uK; uniform float uHalle; varying vec2 vU; varying float vL; varying vec3 vP; void main(){ vec3 c=texture2D(uK,vU).rgb*vL*(.52+.06*(6.-vP.y))*uHalle; gl_FragColor=vec4(c,1.);\n#include <tonemapping_fragment>\n#include <colorspace_fragment>\n}' })); m.frustumCulled = false; g.add(m, st.netz(hallenMaterial(u, {}))); return { gruppe: g, zeit };
}
