// Innenraum der Uber Arena um die Tribünen herum: Umlauf, Event-Suiten, Logen, LED-Band, 55 Suiten, Presseplätze, Kurvengalerie, Wände.
// Grundriss: Saalplan der Arena. Höhen: aus Innenfotos mit rekonstruierter Kamera gemessen (siehe README).
import * as THREE from 'three';
import { BLOECKE, GAENGE, TIEFE, UMLAUF, stufe, zug as reihe, punkt, endeU, startU, zufall } from '../arena-plan.js';
import { SCHRIFT, Sammler, mix, leinwand, hallenMaterial, leuchtMaterial, scheine } from './grund.js';

/* ---------- Umlaufende Linie: LED-Band und Vorderkante der Suiten ---------- */
// 29,7 m um dieselbe Eckmitte wie die Eisecken. Das ergibt 298,6 m Länge; der Hersteller des Bandes nennt 298 m.
const RR = 29.7, CX = 21.5, CZ = 6.5, HX = CX + RR, HZ = CZ + RR;
export const BAND = [10.8, 11.45], SUITE_Y = [11.5, 14.4], BRUESTUNG = [14.5, 15.4]; // Unter- und Oberkanten über dem Eis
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
export function abschnitte(test) { const a = RUND.map(test), start = a.findIndex((v, i) => !v && a[(i + 1) % a.length]); if (start < 0) return a[0] ? [[...RUND, RUND[0]]] : []; const out = []; let s = null; for (let k = 1; k <= RUND.length; k++) { const i = (start + k) % RUND.length; if (a[i]) (s = s || []).push(RUND[i]); else if (s) { out.push(s); s = null; } } if (s) out.push(s); return out; }
export const TRIB = 32.85; // Ende des Oberrangs zur Kurve hin
const kurvenRing = (q) => q.x >= TRIB - .6;
/** Punkt der Ringlinie nach Lauf c ab Kurvenmitte (Meter, + nach +z), dazu Wege zwischen zwei Läufen */
const ringPunkt = (c) => { const a = Math.abs(c), t = c < 0 ? -1 : 1; if (a <= CZ) return { x: HX, z: c, nx: 1, nz: 0 }; const w = Math.min((a - CZ) / RR, Math.PI / 2), nx = Math.cos(w), nz = Math.sin(w); return { x: CX + nx * RR, z: t * (CZ + nz * RR), nx, nz: t * nz }; };
const zug = (a, b) => { const n = Math.max(1, Math.round(Math.abs(b - a) / 1.1)); return Array.from({ length: n + 1 }, (_, i) => ringPunkt(mix(a, b, i / n))); };
const P3 = (p, y) => [p[0], y, p[1]], RAD = Math.PI / 180;

/* ---------- Suiten: 55 laut Arena, Raster halbe Gebäudeachse (4,29 m), in den Ecken 7,5 Grad ---------- */
/** Liste der Balkonsuiten: ort(t, d) liefert den Punkt bei Anteil t der Breite, d Meter hinter der Vorderkante */
export const SUITEN = (() => {
  const out = [], gerade = (x0, z0, x1, z1, nx, nz) => out.push({ breite: Math.hypot(x1 - x0, z1 - z0), ort: (t, d) => ({ x: mix(x0, x1, t) + nx * d, z: mix(z0, z1, t) + nz * d, nx, nz }) });
  const bogen = (cx, cz, a) => out.push({ breite: RR * 7.5 * RAD, ort: (t, d) => { const w = (a + 7.5 * t) * RAD, nx = Math.cos(w), nz = Math.sin(w); return { x: cx + nx * (RR + d), z: cz + nz * (RR + d), nx, nz }; } });
  bogen(CX, CZ, 82.5); const S = [21.48, 17.28, 13.08, 8.88, 3.72, -.48, -4.68, -8.88, -13.08, -17.28, -21.48]; for (let i = 0; i < 10; i++) gerade(S[i], HZ, S[i + 1], HZ, 0, 1); // die begehbare Suite ist 5,16 m breit, die übrigen neun 4,2 m
  for (let i = 0; i < 12; i++) bogen(-CX, CZ, 90 + 7.5 * i); for (let i = 0; i < 3; i++) gerade(-HX, CZ - i * 2 * CZ / 3, -HX, CZ - (i + 1) * 2 * CZ / 3, -1, 0); for (let i = 0; i < 12; i++) bogen(-CX, -CZ, 180 + 7.5 * i);
  for (let i = 0; i < 10; i++) gerade(-CX + i * 4.3, -HZ, -CX + (i + 1) * 4.3, -HZ, 0, -1); bogen(CX, -CZ, 270); return out;
})();

/* ---------- Rückwand des Oberrangs: 12 Reihen an den Längsseiten, 15 in den Ecken, 17 am Haupteingang ---------- */
export const RUECKWAND = (() => {
  const out = [], T = TIEFE.oben; for (const [a, b, n] of [[[180, -TRIB], [165, 21.2], 12], [[150, 14], [120, 5.75], 15], [[105, -1.4], [75, 1.4], 17], [[60, -5.75], [30, -14], 15], [[15, -21.2], [0, TRIB], 12]]) { const v = (n - .5) * T + .28, A = a[0] === 105 ? [105, startU('oben', 105, v)] : a, B = b[0] === 75 ? [75, endeU('oben', 75, v)] : b; out.push(...reihe('oben', A, B, v).map((p) => [p[0], p[1], n])); }
  return out.flatMap((p, i) => { const q = out[i + 1]; if (!q || q[2] !== p[2]) return [p]; const k = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 4.3)); return Array.from({ length: k }, (_, j) => [mix(p[0], q[0], j / k), mix(p[1], q[1], j / k), p[2]]); });
})();
/** Unterkante der Deckenplatte an der Rückwand: 24,55 m an den Längsseiten, zum Haupteingang bis 30 m ansteigend. An zehn Punkten eines Aufbaufotos gemessen */
export function deckeHinten([x, z]) { const w = x > -21.38 ? 90 : Math.atan2(Math.max(0, Math.abs(z) - 6.41), -x - 21.38) / RAD, K = [[0, 30], [13, 29.7], [21, 29.3], [31, 28.5], [40, 27.7], [49, 26.8], [55, 26.1], [63, 25.3], [72, 24.7], [78, 24.55], [90, 24.55]], i = Math.max(1, K.findIndex(([a]) => w <= a)); return mix(K[i - 1][1], K[i][1], (w - K[i - 1][0]) / (K[i][0] - K[i - 1][0])); }

/* ---------- Schilder: alle Beschriftungen in einer Karte ---------- */
export function schilder(liste, { feld = [256, 96], spalten = 8, groesse = 78, farbe = '#fff', s = SCHRIFT, g = 700 } = {}) {
  const z = Math.ceil(liste.length / spalten), t = leinwand(spalten * feld[0], z * feld[1], (x) => liste.forEach((e, i) => { const [txt, f] = Array.isArray(e) ? e : [e, farbe]; x.fillStyle = f; x.font = `${g} ${groesse}px ${s}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(txt, (i % spalten + .5) * feld[0], (Math.floor(i / spalten) + .54) * feld[1], feld[0] - 8); }));
  return { t, uv(e) { const i = liste.findIndex((q) => (Array.isArray(q) ? q[0] : q) === e), a = i % spalten, b = Math.floor(i / spalten); return [[a / spalten, 1 - (b + 1) / z], [(a + 1) / spalten, 1 - (b + 1) / z], [(a + 1) / spalten, 1 - b / z], [a / spalten, 1 - b / z]]; } };
}
/** Schild der Breite w, Höhe h mit Mitte p und Blickrichtung (nx,nz) */
export const schild = (s, p, nx, nz, w, h, uv, neig = 0) => { const l = Math.hypot(nx, nz); nx /= l; nz /= l; const rx = nz, rz = -nx, c = Math.cos(neig), q = Math.sin(neig); const e = (i, j) => [p[0] + rx * w / 2 * i + nx * -q * h / 2 * j, p[1] + c * h / 2 * j, p[2] + rz * w / 2 * i + nz * -q * h / 2 * j]; s.zu(e(-1, -1), e(1, -1), e(1, 1), e(-1, 1), [nx, 0, nz], { uv }); };

/* ---------- Umlauf, Suiten, Kurve, Wände ---------- */
export function baueRing(u) {
  const g = new THREE.Group(), s = new Sammler(), li = new Sammler(), h = new Sammler(), raum = new Sammler({ uv: 2 }), luecke = new Sammler({ uv: 2 }), DS = THREE.DoubleSide, r = zufall('ring'), leute = [], sitze = [], lichter = [], zahl = { suiten: 0, eventSuiten: 0, logen: 0, presse: 0 };
  const alle = [...RUND, RUND[0]], kurvT = abschnitte(kurvenRing), [B0, B1] = BAND, [S0, S1] = SUITE_Y, [O0, O1] = BRUESTUNG, TU = TIEFE.unten, TO = TIEFE.oben;
  const HELL = '#c2c1bc', WAND = '#14171f', WAND2 = '#1f232d', CREME = '#d8cdb8';
  /** Platz mit Stuhl; besetzt mit Wahrscheinlichkeit k. hocker: Barhocker statt Sessel */
  const lage = [], platz = (art, x, y, z, w, k = .7, hocker = false) => { zahl[art]++; lage.push([x, z, art]); if (hocker) { s.farbe('#23211f').rohr([x, y, z], [x, y + .72, z], .025, 6).rohr([x, y + .72, z], [x, y + .8, z], .19, 10); s.flaeche([0, 1, 2, 3, 4, 5].map((i) => [x + Math.cos(-i * 1.047) * .19, z + Math.sin(-i * 1.047) * .19]), y + .8); } else sitze.push({ x, y, z, w }); if (r() < k) leute.push({ x, y: hocker ? y + .34 : y, z, w, steh: false }); };
  const boden = (st, d0, d1, y, f, k = 1, unten = false) => { s.farbe(f, k); for (let i = 1; i < st.length; i++) { const [a, b] = [st[i - 1], st[i]].map((q) => [q.x + q.nx * d0, q.z + q.nz * d0]), [c, d] = [st[i], st[i - 1]].map((q) => [q.x + q.nx * d1, q.z + q.nz * d1]); s.zu(P3(a, y), P3(b, y), P3(c, y), P3(d, y), [0, unten ? -1 : 1, 0]); } };
  const streifen = (F, B, y, unten) => { for (let i = 1; i < F.length; i++) s.zu(P3(F[i - 1], y), P3(F[i], y), P3(B[i], y), P3(B[i - 1], y), [0, unten ? -1 : 1, 0], { ao: [1, 1, .8, .8] }); };
  /** Trennwand quer zur Reihe: vorn niedrig, hinten bis zur Decke. K: [Tiefe, Oberkante], unten y0, Dicke b */
  const quer = (o, K, y0, b, f) => { const P = (d, y, e) => [o.x + o.nx * d - o.nz * e * b / 2, y, o.z + o.nz * d + o.nx * e * b / 2]; s.farbe(f); for (let i = 1; i < K.length; i++) { const [d0, a] = K[i - 1], [d1, c] = K[i]; for (const e of [-1, 1]) s.zu(P(d0, y0, e), P(d1, y0, e), P(d1, c, e), P(d0, a, e), [-o.nz * e, 0, o.nx * e], { ao: [.6, .6, 1, 1] }); s.zu(P(d0, a, -1), P(d0, a, 1), P(d1, c, 1), P(d1, c, -1), [0, 1, 0]); } s.zu(P(K[0][0], y0, -1), P(K[0][0], y0, 1), P(K[0][0], K[0][1], 1), P(K[0][0], K[0][1], -1), [-o.nx, 0, -o.nz], { ao: [.7, .7, 1, 1] }); };

  /* ---------- Umlauf hinter Reihe 23, zugleich Rollstuhlring ---------- */
  const v24 = 22.5 * TU, bisU = 37.6 - 9.37; s.farbe('#4b4f58');
  for (const [a, b] of [[[0, 22.1], [180, -17.6]], [[180, 17.6], [0, -22.1]]]) { s.farbe('#4b4f58'); streifen(reihe('unten', a, b, v24), reihe('unten', a, b, bisU), UMLAUF); s.farbe('#6b6f78').band(reihe('unten', a, b, v24), stufe('unten', 23), UMLAUF, { ao: [.6, 1] }); }
  s.farbe('#4b4f58').quader(-22.1, UMLAUF - .3, 37.0, 22.1, UMLAUF, 44, { ohne: 'uhlr' }).quader(-17.6, UMLAUF - .3, -44, 17.6, UMLAUF, -36.9, { ohne: 'uhlr' });
  boden(alle, -.12, 8, 10.62, '#1b1e26', 1, true); // Decke des Umlaufs
  const suedOderNord = (q) => Math.abs(q.nz) === 1 && Math.abs(q.x) < 21.6 && (q.nz > 0 || Math.abs(q.x) < 17.6); // hier liegen Suiten und Logen
  for (const st of abschnitte((q) => !suedOderNord(q))) s.farbe('#323844').band(weg(st, 1.2), UMLAUF, 10.62, { ao: [1, .75] });
  // runde Deckenleuchten in einer Reihe hinter dem LED-Band
  RUND.forEach((q, i) => { if (i % 4 !== 1) return; const x = q.x + q.nx * .55, z = q.z + q.nz * .55; li.farbe('#fff0d6', 2.4).quader(x - .11, 10.52, z - .11, x + .11, 10.62, z + .11, { ohne: 'o' }); lichter.push(x, 10.48, z, .62, 1, .93, .78); });
  // Durchgänge zum Umlauf an den Treppen: dunkle Öffnung in der Wand, daneben helle Pfeiler
  for (const [rang, , , w, uu] of GAENGE) { if (rang !== 'unten' || Math.abs(Math.cos(w * RAD)) > .99 && Math.abs(uu) < 18) continue; const P = (x, d) => punkt('unten', w, x, d), v = 21.5; s.farbe('#0a0c11').zu(P3(P(uu - 1, v), UMLAUF), P3(P(uu + 1, v), UMLAUF), P3(P(uu + 1, v), 10.4), P3(P(uu - 1, v), 10.4), [P(uu, 0)[0] * -1, 0, -P(uu, 0)[1]], { ao: [1.6, 1.6, 1, 1] }); s.farbe('#a7a49b'); for (const [e, b] of [[-1.25, .38], [1.2, .16]]) { const p = P(uu + e, 20.6); s.balken([p[0], UMLAUF, p[1]], [p[0], 10.62, p[1]], b * 2); } }

  /* ---------- Event-Suiten hinter 205 bis 208 ---------- */
  // Vier Suiten mit 24 Ledersesseln und 12 Barhockern (uber-arena.de), jede in zwei Hälften teilbar
  for (const m of [-16.07, -5.36, 5.36, 16.07]) {
    const x0 = m - 4.15, x1 = m + 4.15, W = Math.PI; s.farbe('#55504a').quader(x0, 6.4, 33.72, x1, 7.35, 35.05, { ohne: 'uh' }).quader(x0, 6.6, 35.05, x1, 7.75, 36.05, { ohne: 'uh' }).quader(x0, 6.8, 36.05, x1, UMLAUF - .1, 37.05, { ohne: 'uh' }); s.farbe(CREME).quader(x0, 6.9, 33.72, x1, 7.98, 33.84); s.farbe('#f0e8d8').quader(x0, 7.98, 33.69, x1, 8.03, 33.87);
    for (const [z, y, n, b] of [[34.45, 7.35, 12, .62], [35.45, 7.75, 12, .62]]) for (let i = 0; i < n; i++) { const x = m + (i - 5.5) * b + (i < 6 ? -.16 : .16); platz('eventSuiten', x, y, z, W); }
    s.farbe('#3b2a1c').quader(x0 + .3, 9.22, 36.12, m - .22, 9.27, 36.42).quader(m + .22, 9.22, 36.12, x1 - .3, 9.27, 36.42); for (let i = 0; i < 12; i++) platz('eventSuiten', m + (i - 5.5) * .62 + (i < 6 ? -.16 : .16), UMLAUF - .1, 36.7, W, .6, true);
    const K = [[.02, 8.2], [2.2, 8.75], [2.9, 9.35], [3.3, 9.6], [3.35, 10.62], [6.4, 10.62]]; for (const x of [x0, x1]) quer({ x, z: 33.7, nx: 0, nz: 1 }, K, 6.9, .22, CREME); quer({ x: m, z: 33.7, nx: 0, nz: 1 }, [[.02, 8.1], [2.3, 8.6], [3.2, 9.1]], 6.9, .12, '#e4dccb');
    raum.farbe('#ffffff', .9).zu([x0, UMLAUF, 40], [x1, UMLAUF, 40], [x1, 10.62, 40], [x0, 10.62, 40], [0, 0, -1], { uv: [[0, 0], [.38, 0], [.38, 1], [0, 1]] }); for (const o of [-2.1, 2.1]) { lichter.push(m + o, 10.5, 37.6, .8, 1, .76, .46); li.farbe('#ffd9a0', 1.6).quader(m + o - .12, 10.54, 37.5, m + o + .12, 10.62, 37.74, { ohne: 'o' }); }
  }
  // Stufen zwischen den Event-Suiten von Reihe 21 auf den Umlauf
  for (const x of [-21.42, -10.72, -.02, 10.71, 21.41]) for (let k = 0; k < 7; k++) { const b = Math.abs(x) > 20 ? .66 : 1.12, z = 33.72 + k * .46, y = mix(7.32, UMLAUF, (k + 1) / 7); s.farbe('#a7a399').quader(x - b, y - .5, z, x + b, y, k < 6 ? z + .48 : 37.1, { ohne: 'uhlr' }); }
  for (let x = -21; x < 21; x += .62) if (r() < .25) leute.push({ x, y: UMLAUF, z: 38 + r() * 1.2, w: Math.PI, steh: true });

  /* ---------- Logen auf der Haupttribüne hinter 101 bis 104 ---------- */
  { const n = 8, b = 34.72 / n; s.farbe('#55504a').quader(-17.36, 6.4, -34.8, 17.36, 7.3, -33.7, { ohne: 'uh' }).quader(-17.36, 6.6, -35.7, 17.36, 7.7, -34.8, { ohne: 'uh' }).quader(-17.36, 6.8, -36.95, 17.36, 8.1, -35.7, { ohne: 'uh' }); s.farbe(CREME).quader(-17.36, 6.9, -33.84, 17.36, 7.95, -33.72); s.farbe('#f0e8d8').quader(-17.36, 7.95, -33.87, 17.36, 8, -33.69);
    for (let k = 0; k <= n; k++) quer({ x: -17.36 + k * b, z: -33.7, nx: 0, nz: -1 }, k % n ? [[.05, 8.1], [2.4, 8.7], [3.1, 9.2]] : [[.02, 8.2], [2.6, 8.9], [3.2, 9.6], [3.25, 10.62], [6.4, 10.62]], 6.9, .16, k % n ? '#e4dccb' : CREME);
    for (let k = 0; k < n; k++) { const m = -17.36 + (k + .5) * b; for (const [z, y, a] of [[-34.3, 7.3, 4], [-35.2, 7.7, 4], [-36.2, 8.1, 3]]) for (let i = 0; i < a; i++) platz('logen', m + (i - (a - 1) / 2) * .86, y, z, 0, .7); lichter.push(m, 10.5, -37.8, .7, 1, .76, .46); li.farbe('#ffd9a0', 1.5).quader(m - .12, 10.54, -37.9, m + .12, 10.62, -37.7, { ohne: 'o' }); }
    raum.farbe('#ffffff', .8).zu([-17.36, UMLAUF, -40], [17.36, UMLAUF, -40], [17.36, 10.62, -40], [-17.36, 10.62, -40], [0, 0, 1], { uv: [[0, 0], [1.57, 0], [1.57, 1], [0, 1]] }); }

  /* ---------- LED-Band: Gehäuse; die Anzeige selbst kommt unten ---------- */
  s.farbe('#101217').band(weg(alle, .02), 10.6, B0).band(weg(alle, .02), B1, 11.62); boden(alle, .02, .3, 11.62, '#22262e');

  /* ---------- Suiten 11,5 bis 14,4 m ---------- */
  const balkon = abschnitte((q) => q.x < 25.5); const zumEnde = (st) => { const e = [SUITEN[0].ort(0, 0), SUITEN.at(-1).ort(1, 0)]; return [e[0], ...st.filter((q) => q.x < 25.2), e[1]]; };
  for (const st0 of balkon) { const st = zumEnde(st0);
    boden(st, .3, 7.4, S0, '#4b4038'); boden(st, -.02, 7.4, S1, '#d9d2c4', .8, true); s.farbe('#c9ccd0').band(weg(st, .12), 12.16, 12.21); boden(st, 1.25, 2.15, S0 + .27, '#3c3530'); s.farbe('#3c3530').band(weg(st, 1.2), S0, S0 + .27);
    // Rückwand, warm beleuchtet. Das Stück hinter der begehbaren Suite ist ein eigenes Netz und verschwindet beim Blick in die Suite
    const w = weg(st, 6.2), drin = ([x, z]) => z > 0 && x > 3.4 && x < 9.2, i0 = w.findIndex((p, i) => drin(p) && w[i - 1] && !drin(w[i - 1])); let i1 = i0; while (drin(w[i1 + 1])) i1++; const a = i0 - 1, b = i1 + 1, l = (n) => w.slice(1, n + 1).reduce((q, p, i) => q + Math.hypot(p[0] - w[i][0], p[1] - w[i][1]), 0); raum.farbe('#ffffff').band(w.slice(0, a + 1), S0, S1, { uvM: 1 / 22 }).band(w.slice(b), S0, S1, { uvM: 1 / 22, uv0: l(b) / 22 }); luecke.farbe('#ffffff').band(w.slice(a, b + 1), S0, S1, { uvM: 1 / 22, uv0: l(a) / 22 });
  }
  SUITEN.forEach((q, i) => {
    const K = [[.14, 12.42], [2.0, 12.5], [2.35, 12.8], [2.55, 13.4], [2.62, S1], [6.2, S1]], w = (o) => Math.atan2(-o.nx, -o.nz); quer(q.ort(0, 0), K, S0, .2, HELL); if (i === SUITEN.length - 1) quer(q.ort(1, 0), K, S0, .2, HELL);
    for (const [d, y] of [[.75, S0], [1.65, S0 + .27]]) for (let k = 0; k < 7; k++) { const rand = .42 / q.breite, o = q.ort(mix(rand, 1 - rand, k / 6), d); platz('suiten', o.x, y, o.z, w(o), .66); }
    for (let k = 0; k < 4; k++) { const o = q.ort(.2 + k * .2, 2.32); platz('suiten', o.x, S0, o.z, w(o), .35, true); }
    const l = q.ort(.5, 3.6); lichter.push(l.x, 14.28, l.z, 1, 1, .78, .48); li.farbe('#ffd9a0', 1.6).quader(l.x - .3, 14.26, l.z - .3, l.x + .3, 14.38, l.z + .3, { ohne: 'o' }); if (r() < .8) { const o = q.ort(.3 + r() * .4, 3.2 + r()); leute.push({ x: o.x, y: S0, z: o.z, w: w(o) + (r() - .5) * 2, steh: true }); }
    s.farbe('#2a2d34'); for (const t of [.33, .67]) { const o = q.ort(t, 2.62); s.balken([o.x, S0, o.z], [o.x, S1, o.z], .06); } const a = q.ort(0, 2.62), b = q.ort(1, 2.62); s.balken([a.x, 13.95, a.z], [b.x, 13.95, b.z], .07); // Glasfront zur Lounge
  });
  /* Brüstung des Oberrangs, darüber zwei dunkle Holme */
  const oberrand = (st) => { s.farbe('#aeaca5').band(weg(st, .98), O0 - .06, O1, { ao: [.72, 1] }); boden(st, .98, 1.5, O1, '#dcdad3'); boden(st, 0, 1.0, O0 - .06, '#9a988f', 1, true); s.farbe('#0e1016').band(weg(st, 1.12), 16.1, 16.17).band(weg(st, 1.12), 15.77, 15.81); for (let i = 0; i < st.length; i += 2) { const q = st[i]; s.balken([q.x + q.nx * 1.12, O1, q.z + q.nz * 1.12], [q.x + q.nx * 1.12, 16.12, q.z + q.nz * 1.12], .035); } };
  for (const st of abschnitte((q) => q.x < TRIB)) oberrand(st);

  /* ---------- Presse hinter 418 und 419: vier Reihen Pulte, blaues Tuch, weiße Kamerakabine ---------- */
  { const Q = (x, v) => punkt('oben', 0, x, v), x0 = -7.41, x1 = 7.45; for (let k = 9; k <= 12; k++) { const y = stufe('oben', k), v0 = (k - 1.5) * TO, v1 = (k - .5) * TO, z0 = Q(0, v0)[1], z1 = Q(0, v1)[1]; s.farbe('#565b66').quader(x0, y - .58, z0, x1, y, z1, { ohne: 'uhlr' }); s.farbe('#2b2f38').quader(x0, y + .68, z0 + .02, k > 10 ? -1.45 : x1, y + .72, z0 + .34); if (k > 10) s.quader(1.45, y + .68, z0 + .02, x1, y + .72, z0 + .34); const n = k > 10 ? 24 : 29, b = k > 10 ? .5 : .505; for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * b + (k > 10 ? (i < 12 ? -1.42 : 1.42) : .02); platz('presse', x, y, z0 + .55, Math.PI, .4); if (r() < .25) li.farbe(['#8fb6e8', '#dfe8f2', '#6f93c9'][Math.floor(r() * 3)], .8).zu([x - .15, y + .74, z0 + .2], [x + .15, y + .74, z0 + .2], [x + .15, y + .94, z0 + .12], [x - .15, y + .94, z0 + .12], [0, .2, 1]); } }
    const y = stufe('oben', 9), z = Q(0, 7.5 * TO)[1]; s.farbe('#22408f').zu([x0, y - .5, z - .03], [x1, y - .5, z - .03], [x1, y + .74, z - .01], [x0, y + .74, z - .01], [0, 0, -1], { ao: [.75, .75, 1, 1] });
    const zk = Q(0, 9.6 * TO)[1], yk = stufe('oben', 11); s.farbe('#d9dadb').quader(-1.35, yk, zk, 1.35, yk + 1.05, zk + 1.9).quader(-1.45, yk + 2.1, zk - .12, 1.45, yk + 2.28, zk + 1.95); for (const [a, b] of [[-1.35, -1.23], [1.23, 1.35], [-.06, .06]]) s.quader(a, yk + 1.05, zk, b, yk + 2.1, zk + .12); s.farbe('#0d1016').quader(-1.23, yk + 1.05, zk + .06, 1.23, yk + 2.1, zk + 1.85); }

  /* Fantuch an der Brüstung über der Einfahrt der Eismaschine */
  const tk = leinwand(1024, 300, (x, w, h) => { const v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#0b0d14'); v.addColorStop(.27, '#0b0d14'); v.addColorStop(.28, '#1c3f7d'); v.addColorStop(1, '#132a57'); x.fillStyle = v; x.fillRect(0, 0, w, h); x.fillStyle = '#eef1f6'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 66px ${SCHRIFT}`; x.fillText('HARTMUT-NICKEL-KURVE', w / 2, 44); x.font = `800 176px ${SCHRIFT}`; x.fillText('BERLIN', w / 2, 200); });
  const tq = new Sammler({ uv: 2 }); tq.farbe('#ffffff', .95); for (const a of [-15, -165]) { const v = 15.5 * TU - .12, m = (startU('unten', a, v) + endeU('unten', a, v)) / 2, p = punkt('unten', a, m, v); schild(tq, [p[0], 5.72, p[1]], Math.sin(a * RAD), -Math.cos(a * RAD), 5.7, 1.66, [[0, 0], [1, 0], [1, 1], [0, 1]], -.1); } g.add(tq.netz(hallenMaterial(u, { karte: tk, koernung: .05, leuchtet: .06, seite: DS })));

  /* ---------- Kurvenseite: Galerie hinter dem LED-Band, darüber eine dunkle Blende für die Banner ---------- */
  // Kabinen, Zugang, Säulen, Lichtstreifen und Banner liegen, wo Fotos (November 2023, Oktober 2026) sie an der Ecke über Block 214 zeigen; die Ecke über Block 210 ist gespiegelt
  const G0 = 11.62, G1 = 15, HG = '#d5d9de';
  for (const st of kurvT) {
    boden(st, 0, 9.5, G0, '#3a332d'); boden(st, -.02, 9.5, G1, '#3a3f49', .8, true); boden(st, 7.4, 9.5, 15.35, WAND); s.farbe('#3a4354').band(weg(st, 7.5), 15.3, 23.6, { ao: [1, .82] }); h.farbe('#3a4354').band(weg(st, 7.5), 23.6, 31, { ao: [.82, .6] });
    s.farbe('#2b3547').band(weg(st, .3), 14.48, 17.65, { ao: [.85, 1] }); boden(st, .3, 1.1, 17.65, '#20262f'); boden(st, .3, 1.1, 14.48, '#2b3547', .7, true); s.farbe('#20262f').band(weg(st, 1.1), 14.48, 17.65, { aussen: true });
    const mitte = zug(-26.7, 26.7); raum.farbe('#ffd9b0', .95).band(weg(mitte, 9.2), G0, G1 - .05, { uv0: .4, uvM: 1 / 26 }); li.farbe('#ffb457', 1.5).band(weg(zug(-25.9, 25.9), 1.9), 14.4, 14.52);
    for (const c of [2.5, 10.46, 18.58, 26.7]) for (const t of [-1, 1]) { const q = ringPunkt(c * t); s.farbe('#b9b3a6').rohr([q.x + q.nx, G0, q.z + q.nz], [q.x + q.nx, G1, q.z + q.nz], .3, 12); }
    zug(-25.7, 25.7).forEach((q, i) => { if (i % 3 === 0) lichter.push(q.x + q.nx * 2.2, 14.4, q.z + q.nz * 2.2, 1.1, 1, .72, .4); const w = Math.atan2(-q.nx, -q.nz); for (const o of [-.3, .3]) for (const d of [.55, 1.3, 2.4]) if (r() < (d < 1 ? .92 : .6)) leute.push({ x: q.x + q.nx * d - q.nz * o + (r() - .5) * .2, y: G0, z: q.z + q.nz * d + q.nx * o, w: w + (r() - .5) * .5, steh: true }); });
  }
  for (const t of [-1, 1]) {
    const Z = (a, b) => (t > 0 ? zug(a, b) : zug(-b, -a)), O = (c, d, y) => { const q = ringPunkt(t * c); return [q.x + q.nx * d, y, q.z + q.nz * d]; }, W = '#c9cbcc', OK = O0 - .06;
    const steg = (S, c, d0, d1, y0, y1) => { const q = ringPunkt(t * c); S.zu(O(c, d0, y0), O(c, d1, y0), O(c, d1, y1), O(c, d0, y1), [-q.nz, 0, q.nx]); };
    const [K0, K1] = [43.16, 49.27], ka = Z(K0, K1); // Anschluss unter dem Oberrang
    boden(ka, 0, 4, G0, '#4b4038'); boden(ka, -.02, 4, OK, '#d9d2c4', .6, true);
    for (const [a, b, fa, fb, o] of [[K0, K1, 43.48, 46.3, OK], [34.57, 39.67, 36.94, 39.47, 14.9]]) { // Kabinen mit dunklem Fenster, dahinter je drei Reihen (die sechs Suiten ohne Balkon)
      const V = (x, y) => weg(Z(x, y), 1.1), y0 = 13, y1 = Math.min(14.24, o - .25); s.farbe(W).band(V(a, b), G0, y0, { ao: [.75, 1] }).band(V(a, b), y1, o); if (fa - a > .1) s.band(V(a, fa), y0, y1); s.band(V(fb, b), y0, y1); li.farbe('#2a3644', .42).band(weg(Z(fa, fb), 1.28), y0, y1);
      for (const c of [fa, (fa + fb) / 2, fb]) s.farbe('#23272f').balken(O(c, 1.12, y0), O(c, 1.12, y1), .08); for (const y of [y0, y1]) for (let i = 0; i < 3; i++) s.balken(O(mix(fa, fb, i / 3), 1.12, y), O(mix(fa, fb, (i + 1) / 3), 1.12, y), .05); s.farbe('#9da2aa'); steg(s, a, 1.1, 4, G0, o); steg(s, b, 1.1, 4, G0, o);
      for (let k = 0; k < 3; k++) for (let i = 0; i < 9; i++) { const p = O(mix(a + .4, b - .4, i / 8), 1.7 + k * .85, G0), q = ringPunkt(t * mix(a + .4, b - .4, i / 8)); platz('suiten', p[0], G0 + k * .27, p[2], Math.atan2(-q.nx, -q.nz), 0); } }
    s.farbe('#8b9098').band(weg(Z(39.67, K0), 2.9), G0, OK, { ao: [.7, .95] }); s.farbe('#23262d').zu(O(40.66, 2.85, G0), O(41.84, 2.85, G0), O(41.84, 2.85, 13.7), O(40.66, 2.85, 13.7), [-1, 0, -t]); for (const c of [42.54, 40.3]) { const p = O(c, .75, 0); s.farbe(HG).quader(p[0] - .16, G0, p[2] - .16, p[0] + .16, 18.2, p[2] + .16); }
    raum.farbe('#ffe0b4', 1.55).band(weg(Z(30.26, 34.57), 3.4), G0, 14.9, { uv0: .12, uvM: 1 / 22 }); li.farbe('#a8703a', .42); steg(li, 30.26, 1.2, 3.4, G0, 14.9); steg(li, 32.54, 2, 3.4, G0, 14.9); steg(li, 34.52, 1.2, 3.4, G0, 14.9); // beleuchteter Raum
    s.farbe('#211b17').band(weg(Z(26.7, 30.26), 3.4), G0, 14.9); for (const [c, d, y, f] of [[29.07, 2, 13.85, 1], [28.18, 2.4, 13.95, 1], [31.35, 2, 14.4, 1.5], [33.63, 2, 14.4, 1.5]]) { const p = O(c, d, y); li.farbe(f > 1 ? '#ffd9a0' : '#ff9440', 1.7).quader(p[0] - .12, y - .12, p[2] - .12, p[0] + .12, y + .12, p[2] + .12); lichter.push(...p, .7 * f, 1, f > 1 ? .74 : .5, f > 1 ? .42 : .18); }
    // weiße Galeriebrüstung, darüber ein Holm
    s.farbe('#c9cbcc').band(weg(Z(0, 34.5), .08), G0, 12.35, { ao: [.8, 1] }); boden(Z(0, 34.5), .08, .22, 12.35, '#c9cbcc'); s.farbe('#0c0e13'); const gl = Z(0, K0); for (let i = 1; i < gl.length; i++) s.balken([gl[i - 1].x, 12.65, gl[i - 1].z], [gl[i].x, 12.65, gl[i].z], .05); for (let i = 0; i < gl.length; i += 2) s.balken([gl[i].x, 12.3, gl[i].z], [gl[i].x, 12.65, gl[i].z], .035);
    for (const q of Z(27.3, 33.5)) for (const o of [-.28, .28]) if (r() < .5) leute.push({ x: q.x + q.nx * .55 - q.nz * o, y: G0, z: q.z + q.nz * .55 + q.nx * o, w: Math.atan2(-q.nx, -q.nz) + (r() - .5) * .5, steh: true });
  }

  /* ---------- Wände um den Oberrang ---------- */
  // Abschluss zur Kurve
  const zh = (n) => punkt('oben', 0, 0, (n - .5) * TO)[1] + .28; for (const t of [-1, 1]) { const zv = 37.3, z1 = zh(12); s.farbe(WAND2).zu([TRIB, S0, t * zv], [TRIB, S0, t * z1], [TRIB, 23.8, t * z1], [TRIB, 18.6, t * zv], [1, 0, 0], { ao: [.8, .8, .7, .7] }); h.farbe(WAND2).zu([TRIB, 18.6, t * zv], [TRIB, 23.8, t * z1], [TRIB, 29, t * z1], [TRIB, 29, t * zv], [1, 0, 0], { ao: [.7, .7, .6, .6] }); s.farbe(WAND2, 1.2).zu([TRIB - .02, 15.35, t * zv], [TRIB - .02, 15.35, t * z1], [TRIB - .02, 24.8, t * z1], [TRIB - .02, 17.8, t * zv], [-1, 0, 0]); s.farbe('#cfcdc6').quader(TRIB - .32, 15.35, Math.min(t * 37.2, t * 37.5), TRIB, 17.8, Math.max(t * 37.2, t * 37.5)); }
  // Rückwand folgt der letzten Reihe und reicht bis unter die Deckenplatte (dach.js)
  s.farbe('#20242d'); for (let i = 1; i < RUECKWAND.length; i++) { const a = RUECKWAND[i - 1], b = RUECKWAND[i], y0 = stufe('oben', Math.min(a[2], b[2])) - .4; s.zu(P3(a, y0), P3(b, y0), P3(b, deckeHinten(b) + .05), P3(a, deckeHinten(a) + .05), [-a[0] - b[0], 0, -a[1] - b[1]], { ao: [.9, .9, .8, .8] }); }
  // Blocknummern: Oberrang an der Rückwand, Unterrang an der Wand unter dem LED-Band
  const nummern = Object.keys(BLOECKE).filter((n) => /^\d\d\d$/.test(n)), sn = schilder(nummern.map((n) => [n, '#dcdfe4']), { feld: [160, 80], groesse: 76 }), N = new Sammler({ uv: 2 }); N.farbe('#ffffff', .8);
  for (const n of nummern) { const b = BLOECKE[n], [bx, bz] = b.blick; if (b.rang === 'oben') { const m = b.ma, d = /^4(18|19)$/.test(n) ? .1 : .12; schild(N, [m[0] - bx * d, b.h1 + 1.6, m[1] - bz * d], bx, bz, 2.4, 1.2, sn.uv(n)); }
    else if (/^2/.test(n) && !/^20[5-8]$|^21[67]$/.test(n)) { const q = RUND.reduce((a, c) => (Math.hypot(c.x - b.ma[0], c.z - b.ma[1]) < Math.hypot(a.x - b.ma[0], a.z - b.ma[1]) ? c : a)); schild(N, [q.x + q.nx * 1.1, 9.9, q.z + q.nz * 1.1], -q.nx, -q.nz, 1.9, .95, sn.uv(n)); }
    else { const sued = b.mi[1] > 0; schild(N, [b.ma[0], 7.62, sued ? 33.66 : -33.68], 0, sued ? -1 : 1, .9, .45, sn.uv(n)); } }
  g.add(N.netz(hallenMaterial(u, { karte: sn.t, durchsichtig: true, koernung: 0, leuchtet: .22 })));
  // Notausgänge
  const NA = new Sammler(); NA.farbe('#27d07a', 1.5); for (const [rang, A, , a, uu] of GAENGE) { if (rang !== 'oben' || +A % 2 === 0) continue; const b = BLOECKE[A], p = punkt('oben', a, uu, (b.letzte - .5) * TO + .1); NA.quader(p[0] - .3, b.h1 + 2.3, p[1] - .3, p[0] + .3, b.h1 + 2.52, p[1] + .3); } for (const q of RUND.filter((_, i) => i % 34 === 9)) NA.quader(q.x + q.nx - .25, 10.3, q.z + q.nz - .25, q.x + q.nx + .25, 10.47, q.z + q.nz + .25); g.add(NA.netz(leuchtMaterial()));
  // vier runde Eckstützen unter den Hauptbindern
  s.farbe('#8d8b85'); for (const [x, z] of [[33.75, 37.1], [33.75, -37.1], [-33.3, 36.4], [-33.3, -36.4]]) s.rohr([x, x < 0 ? 14.4 : 11.6, z], [x, 24.6, z], .65, 20);

  const raumK = leinwand(2048, 300, (x, w, h) => { // Suitenrückwände: Holz, Türen, Schränke, Bildschirme, Wandlampen, vier Räume je Karte
    for (let k = 0; k < 4; k++) { const X = k * 512, v = x.createLinearGradient(0, 0, 0, h); v.addColorStop(0, '#c98a48'); v.addColorStop(.5, '#9a6231'); v.addColorStop(1, '#4a2c16'); x.fillStyle = v; x.fillRect(X, 0, 512, h); for (let i = 0; i < 12; i++) { x.fillStyle = `rgba(${r() < .5 ? '30,14,4' : '255,190,110'},${.05 + r() * .12})`; x.fillRect(X + i * 43, 0, 41, h); x.fillStyle = 'rgba(20,8,2,.5)'; x.fillRect(X + i * 43 + 41, 0, 2, h); }
      x.fillStyle = '#1b120c'; x.fillRect(X + 60 + k * 14, h * .32, 92, h * .68); x.fillStyle = '#e8c08a'; x.fillRect(X + 66 + k * 14, h * .34, 80, 5); x.fillStyle = '#0b0d12'; x.fillRect(X + 230, h * .22, 118, 74); x.fillStyle = ['#5a7fc0', '#8a2a44', '#c9d6e4', '#33507e'][k]; x.fillRect(X + 235, h * .22 + 5, 108, 64); x.fillStyle = '#2a1a10'; x.fillRect(X + 205, h * .66, 190, h * .34); x.fillStyle = '#d8b98a'; x.fillRect(X + 200, h * .64, 200, 7); for (let i = 0; i < 9; i++) { x.fillStyle = ['#e9e2d0', '#7aa3b8', '#b7452f', '#d8c06a'][Math.floor(r() * 4)]; x.fillRect(X + 210 + i * 20, h * .64 - 16 - r() * 10, 7, 20); }
      for (const a of [185, 420, 470]) { const l = x.createRadialGradient(X + a, h * .3, 0, X + a, h * .3, 90); l.addColorStop(0, 'rgba(255,226,160,.95)'); l.addColorStop(.12, 'rgba(255,200,120,.55)'); l.addColorStop(1, 'rgba(255,170,80,0)'); x.fillStyle = l; x.fillRect(X + a - 90, 0, 180, h); } x.fillStyle = 'rgba(8,5,4,.55)'; for (let i = 0; i < 3; i++) { const a = X + r() * 480, b = 20 + r() * 12; x.beginPath(); x.ellipse(a, h * .62, b * .5, b * .6, 0, 0, 7); x.fill(); x.fillRect(a - b, h * .70, b * 2, h * .3); } } }, { wdh: true }); const rm = leuchtMaterial({ karte: raumK, staerke: .2, seite: DS }), rueckwand = luecke.netz(rm); g.add(raum.netz(rm), rueckwand);
  const warm = li.netz(leuchtMaterial({ seite: DS })); warm.layers.enable(1); g.add(warm);

  /* Banner der Kurve, gesperrte Nummern */
  const bk = leinwand(2048, 512, (x, w, h) => {
    x.fillStyle = '#131417'; x.fillRect(0, 0, w, 236); for (let i = 0; i < 26; i++) { x.fillStyle = `rgba(${r() < .5 ? '0,0,0' : '70,72,78'},${.05 + r() * .09})`; x.fillRect(r() * w, 0, 10 + r() * 60, 236); }
    x.font = `800 232px ${SCHRIFT}`; x.textBaseline = 'middle'; x.textAlign = 'center'; x.fillStyle = '#f4f3ee'; for (const [t, a, b] of [['HARTMUT', 395, 700], ['NICKEL', 1130, 560], ['KURVE', 1745, 500]]) x.fillText(t, a, 126, b); for (const a of [768, 1433]) { x.save(); x.translate(a, 120); x.transform(1, 0, -.12, 1, 0, 0); x.fillRect(-31, -34, 62, 74); x.restore(); }
    for (let k = 0; k < 2; k++) { const X = k * 1024; x.fillStyle = '#8f959d'; x.fillRect(X, 250, 1010, 262); const F = ['#1b2748', '#6e1a2e', '#e8e8e4', '#15181e', '#2d5fa8', '#c9a24c', '#31533c']; for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) { const a = X + 60 + i * 110 + (r() - .5) * 20, b = 296 + j * 82; x.fillStyle = F[Math.floor(r() * 7)]; x.beginPath(); if (r() < .5) x.ellipse(a, b, 34, 31, 0, 0, 7); else x.roundRect(a - 42, b - 26, 84, 52, 8); x.fill(); x.strokeStyle = '#f1efe9'; x.lineWidth = 4; x.stroke(); x.fillStyle = '#f1efe9'; x.fillRect(a - 18, b - 3, 36, 6); } }
  });
  const B = new Sammler({ uv: 2 }), tuch = (S, c0, c1, y0, y1, [u0, u1, v0, v1], d = .2, steig = [0, 0]) => { const n = Math.max(1, Math.round((c1 - c0) / 1.8)); for (let i = 0; i < n; i++) { const a = i / n, b = (i + 1) / n, P = (k, o) => { const q = ringPunkt(mix(c0, c1, k)), e = d + Math.sin(k * 29) * .03; return [q.x + q.nx * e, (o ? y1 : y0) + steig[o] * k, q.z + q.nz * e]; }, q = ringPunkt(mix(c0, c1, (a + b) / 2)), U = (k) => mix(u0, u1, k);
    S.zu(P(a, 0), P(b, 0), P(b, 1), P(a, 1), [-q.nx, 0, -q.nz], { uv: [[U(a), v0], [U(b), v0], [U(b), v1], [U(a), v1]] }); } }; B.farbe('#ffffff', .95);
  tuch(B, -20.56, 4.55, 14.5, 17.55, [0, 1, 1 - 236 / 512, 1], .2, [.25, .4]); tuch(B, -27.88, -20.66, 14.45, 17.45, [0, .49, 0, .5]); tuch(B, 4.74, 12.04, 14.75, 18, [.5, .99, 0, .5]); g.add(B.netz(hallenMaterial(u, { karte: bk, koernung: .05, leuchtet: .24, seite: DS })));
  const NR = [['FELSKI', '11'], ['USTORF', '14'], ['BEAUFAIT', '19'], ['PEDERSON', '20'], ['BUSCH', '26'], ['WALKER', '27'], ['ZEPP', '72'], ['DON JACKSON', '']], nk = leinwand(1200, 230, (x) => { x.fillStyle = '#0b0d14'; x.fillRect(0, 0, 1200, 230); NR.forEach(([n, z], i) => { const X = (i + .5) * 150; x.fillStyle = '#1b2f63'; x.fillRect(X - 71, 0, 142, 230); x.textAlign = 'center'; x.textBaseline = 'alphabetic'; x.fillStyle = '#e6e8ec';
    if (z) { x.font = `800 29px ${SCHRIFT}`; x.fillText(n, X, 33, 130); x.font = `800 176px ${SCHRIFT}`; x.fillText(z, X, 171, 126); } else { x.font = `800 38px ${SCHRIFT}`; x.fillText('DON', X, 62); x.fillText('JACKSON', X, 104, 130); x.font = `600 24px ${SCHRIFT}`; x.fillText('TRAINER', X, 134); }
    x.fillRect(X - 71, 184, 142, 46); x.fillStyle = '#3a4152'; for (let k = 0; k < 9; k++) if (k !== 4) x.fillRect(X - 58 + k * 8.6, 200, 5.6, 13); x.fillRect(X - 58 + 4 * 8.6, 206, 5.6, 2.5); x.beginPath(); x.arc(X + 48, 207, 8, 0, 7); x.fill(); }); });
  const bn = new Sammler({ uv: 2 }); bn.farbe('#ffffff', .95); NR.forEach((_, i) => { const c = i < 6 ? -42.59 + i * 1.807 : -31.21 + (i - 6) * 1.643; tuch(bn, c, c + (i < 6 ? 1.7 : 1.585), 14.45, 17.25, [(i * 150 + 4) / 1200, (i * 150 + 146) / 1200, 0, 1], .16); }); g.add(bn.netz(hallenMaterial(u, { karte: nk, koernung: .04, leuchtet: .18, seite: DS })));

  g.add(s.netz(hallenMaterial(u, { seite: DS, koernung: .14 })));

  /* LED-Band */
  const versatz = { value: new THREE.Vector2() }, bandTex = leinwand(4096, 288, () => {}, { wdh: true }), L = new Sammler({ uv: 2 }); L.farbe('#ffffff').band(weg(alle, -.02), B0, B1, { uvM: 4 / UMFANG }); viertel(L); const led = L.netz(leuchtMaterial({ karte: bandTex, staerke: 1.05, versatz })); led.layers.enable(1); g.add(led);
  const oben = h.netz(hallenMaterial(u, { seite: DS, koernung: .14 }));
  const gluehen = scheine(lichter); gluehen.layers.enable(1); g.add(gluehen);
  return { gruppe: g, oben, rueckwand, leute, sitze, zahl, lage, versatz, scheine: [gluehen],
    band(gegner) { motive(bandTex, gegner, 2, .74, 880); } }; // Uber-Eats-Zeile wie im Foto rund 16 m lang und achtmal rundum
}
/** Vier Motive übereinander, je Zeile ein Text rundum wiederholt. Das erste ist auf einem Vereinsfoto vom Oktober 2026 zu sehen. */
export function motive(t, gegner, je, gr, max = 1e4) { const { x, w, h } = t.userData, z = h / 4, M = [['BESTELL MIT UBER EATS DIREKT IN DER UBER ARENA', '#08bd62', '#0a120d', 500], ['EISBÄREN BERLIN', '#7d1a33', '#fff', 800], ['GASAG', '#e9ebf4', '#1c2f6b', 800], [`BERLIN GEGEN ${gegner.toUpperCase()}`, '#1b2d66', '#fff', 800]];
  M.forEach(([s, f, c, g], j) => { x.fillStyle = f; x.fillRect(0, j * z, w, z + 1); x.fillStyle = c; x.font = `${g} ${z * gr}px ${SCHRIFT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; const n = j === 0 ? je : je * 2; for (let i = 0; i < n; i++) x.fillText(s, (i + .5) * w / n, (j + .55) * z, Math.min(max, w / n - 30)); }); t.needsUpdate = true; }
export const viertel = (S) => { const d = S.ex.uv.d; for (let i = 1; i < d.length; i += 2) d[i] = .004 + d[i] * .242; }; // Ausschnitt: eine von vier Zeilen
export const MOTIV = (nr) => ((3 - nr % 4) % 4 + 4) % 4 / 4; // Versatz in v für Motiv nr (0 oben)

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
