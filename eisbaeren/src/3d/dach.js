// Tragwerk und Decke der Uber Arena mit allem, was daran hängt. Nur in der Halle sichtbar.
// Lage und Höhen: aus vier Aufbaufotos und zwei Spielfotos mit rekonstruierter Kamera gemessen (siehe README). Dachstahl 27,3 m und
// Binder über der Kurve 18,3 bis 22,9 m über dem Boden nach den technischen Angaben der Halle.
import * as THREE from 'three';
import { zufall } from '../arena-plan.js';
import { SCHRIFT, Sammler, mix, leinwand, hallenMaterial, leuchtMaterial, scheine } from './grund.js';
import { schild, TRIB, RUECKWAND, deckeHinten } from './innen.js';

const ACHSE = 8.58; // Stützenraster des Gebäudes
/** Unterseite der Dachhaut */
const dach = (z) => 32.6 - .0021 * z * z;
/** Umlaufender Ringbalken im Grundriss, Nordseite von der Kurve zum Westen. Lage an fünf Punkten gemessen */
const RING = [[34.5, -37.2], [0, -37.25], [-14, -37.2], [-18.5, -36.95], [-22.5, -36.4], [-25.5, -35.6], [-28.2, -34.5], [-30.6, -33.3], [-33.6, -31.4]];
export const TITEL = ['2005', '2006', '2008', '2009', '2011', '2012', '2013', '2021', '2022', '2024', '2025', '2026']; // Meisterjahre laut eisbaeren.de

export function baueDach(u) {
  const g = new THREE.Group(), s = new Sammler(), haut = new Sammler({ uv: 2 }), hell = new Sammler(), lampe = new Sammler(), sch = [], DS = THREE.DoubleSide, r = zufall('dach');
  const STAHL = '#575c66', DUNKEL = '#2a2d35', SILBER = '#a3a8b0', ZINK = '#767d83';
  /** Fachwerk von a nach b: Untergurt auf a/b, Obergurt oben(z), n Felder, Tiefe tief. Zwei Ebenen, wenn tief > 0 */
  const fw = (q, a, b, oben, n, { dick = .2, tief = 0, f = STAHL, pfosten = 1 } = {}) => {
    const d = [b[0] - a[0], b[2] - a[2]], l = Math.hypot(...d), nx = -d[1] / l * tief / 2, nz = d[0] / l * tief / 2, E = tief ? [-1, 1] : [0]; q.farbe(f);
    const pt = (i, e, o) => { const t = i / n, x = mix(a[0], b[0], t), y = mix(a[1], b[1], t), z = mix(a[2], b[2], t); return [x + nx * e, o ? oben(z, x) : y, z + nz * e]; };
    for (let i = 0; i < n; i++) { for (const e of E) { q.balken(pt(i, e, 0), pt(i + 1, e, 0), dick * 1.3).balken(pt(i, e, 1), pt(i + 1, e, 1), dick * 1.3).balken(pt(i, e, i % 2), pt(i + 1, e, (i + 1) % 2), dick * .75); if (i % pfosten === 0) q.balken(pt(i, e, 0), pt(i, e, 1), dick * .75); } if (tief && i % 2) q.balken(pt(i, -1, 0), pt(i, 1, 0), dick * .7); }
    for (const e of E) q.balken(pt(n, e, 0), pt(n, e, 1), dick * .75);
  };
  const seite = (P, t) => P.map(([x, z]) => [x, z * -t]); // t = -1 Nord, 1 Süd
  const leuchte = (x, y, z, b, t, k, gr, dir = [0, 0]) => { hell.farbe('#3a3e47').quader(x - b / 2 - .05, y, z - t / 2 - .05, x + b / 2 + .05, y + .26, z + t / 2 + .05); lampe.farbe('#f6faff', k).quader(x - b / 2 + dir[0], y - .04, z - t / 2 + dir[1], x + b / 2 + dir[0], y, z + t / 2 + dir[1]); if (gr) sch.push(x + dir[0], y - .16, z + dir[1], gr, .92, .97, 1.1); };

  /* ---------- Ringbalken 23,9 bis 24,9 m, Streben zum Dach ---------- */
  for (const t of [-1, 1]) { const W = seite(RING, t), dick = .28; s.farbe('#7d818a'); for (let i = 1; i < W.length; i++) { const [a, b] = [W[i - 1], W[i]], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = [-(b[1] - a[1]) / l * dick, (b[0] - a[0]) / l * dick], P = (p, e, y) => [p[0] + n[0] * e, y, p[1] + n[1] * e]; for (const e of [-1, 1]) s.zu(P(a, e, 23.9), P(b, e, 23.9), P(b, e, 24.9), P(a, e, 24.9), [n[0] * e, 0, n[1] * e], { ao: [.8, .8, 1, 1] }); s.zu(P(a, -1, 23.9), P(b, -1, 23.9), P(b, 1, 23.9), P(a, 1, 23.9), [0, -1, 0]).zu(P(a, -1, 24.9), P(b, -1, 24.9), P(b, 1, 24.9), P(a, 1, 24.9), [0, 1, 0]); }
    const z = 37.2 * t; s.farbe(STAHL); for (let k = 0; k <= 7; k++) { const x = 34.5 - k * ACHSE, zz = k > 6 ? 35.8 * t : z; s.balken([x, 24.9, zz], [x, dach(z), zz], .26); if (k < 7) { s.balken([x, 24.9, zz], [x - ACHSE / 2, dach(z) - .3, z], .2).balken([x - ACHSE, 24.9, zz], [x - ACHSE / 2, dach(z) - .3, z], .2); } } }
  s.farbe('#4b4f58').quader(34.2, 23.9, -37.2, 34.8, 24.9, 37.2);

  /* ---------- Hauptbinder West: dunkler Kasten 22,6 bis 25,4 m, Doppelpfosten im Gebäuderaster ---------- */
  s.farbe(DUNKEL).quader(-34.3, 22.6, -31.4, -33.2, 25.4, 31.4); s.farbe('#8a8e96').quader(-33.22, 24.56, -31, -33.17, 24.62, 31).quader(-34.33, 24.56, -31, -34.28, 24.62, 31); s.farbe('#4a4f59');
  for (let k = -3; k <= 3; k++) { const z = k * ACHSE; for (const e of [-.55, .55]) s.balken([-33.7, 25.4, z + e], [-33.7, dach(z) - .2, z + e], .34); s.quader(-34, 25.4, z - .9, -33.4, 26.3, z + .9); for (const e of k ? [Math.sign(k)] : [-1, 1]) if (Math.abs(k + e) < 5) s.balken([-33.7, 26, z + e * .8], [-33.7, dach(z + e * ACHSE) - .3, z + e * (ACHSE - .5)], .3); }
  // Fluter am Hauptbinder in Gruppen 3, 3 und 7, darüber runde Leuchten; beide Reihen hängen zu den Enden hin tiefer
  for (const z of [27.4, 23.7, 19.9, 12.4, 8.7, 4.9, -4.9, -8.4, -12, -15.9, -19.5, -23.2, -27.1]) leuchte(-32.75, 23.8 - .0023 * z * z, z, .5, 1.15, 3.6, 2.2);
  for (const [x, z] of [[-33, 24], [-33, 17], [-33, 10.4], [-33, 4.1], [-33, -2.3], [-33, -8.7], [-33, -15.6], [-33, -22.5], [-27.8, 9.9], [-27.8, -8.9]]) { const y = 27 - (x < -30 ? .0022 * z * z : 0), k = 10; hell.farbe('#3a3e47').rohr([x, y, z], [x, y + .5, z], .34, 12); for (let i = 0; i < k; i++) { const a = i / k * 2 * Math.PI, b = (i + 1) / k * 2 * Math.PI; lampe.farbe('#f3f7ff', 2.6).dreieck([x, y, z], [x + Math.cos(a) * .32, y, z + Math.sin(a) * .32], [x + Math.cos(b) * .32, y, z + Math.sin(b) * .32], [0, -1, 0]); } sch.push(x, y - .1, z, 1.5, .8, .86, 1); }

  /* ---------- Dachtragwerk: Längsbinder im Raster, Querpfetten, Dachhaut aus Kassetten ---------- */
  for (let k = -3; k <= 3; k++) { const z = k * ACHSE; fw(s, [-33.5, 27.3, z], [34.5, 27.3, z], () => dach(z) - .35, 16, { dick: .2, tief: k ? 0 : 1.1 }); }
  for (const z of [-24, -12, 0, 12, 24]) fw(s, [-62, dach(z) - 2, z], [-34, dach(z) - 2.4, z], () => dach(z) - .35, 7, { dick: .16 }); for (const z of [-27, -13.5, 0, 13.5, 27]) fw(s, [34.5, dach(z) - 3, z], [58, dach(z) - 3, z], () => dach(z) - .35, 6, { dick: .16 });
  s.farbe('#4d525c'); for (let x = -59; x < 60; x += ACHSE / 2) { const Z = [-46, -36, -25, -13, 0, 13, 25, 36, 46]; for (let i = 1; i < Z.length; i++) s.balken([x, dach(Z[i - 1]) - .2, Z[i - 1]], [x, dach(Z[i]) - .2, Z[i]], .16, .34); }
  for (let x = -29.2; x < 32; x += ACHSE) for (const [z0, z1] of [[-25.74, -17.16], [-17.16, -8.58], [-8.58, 0], [0, 8.58], [8.58, 17.16], [17.16, 25.74]]) s.balken([x, 27.3, z0], [x + ACHSE / 2, 27.3, (z0 + z1) / 2], .1).balken([x + ACHSE / 2, 27.3, (z0 + z1) / 2], [x, 27.3, z1], .1); // Windverband in der Untergurtebene
  const kassette = leinwand(256, 256, (x) => { x.fillStyle = '#6d6c69'; x.fillRect(0, 0, 256, 256); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) { const v = 96 + r() * 26; x.fillStyle = `rgb(${v + 5},${v + 3},${v})`; x.fillRect(i * 85.3 + 4, j * 128 + 5, 78, 118); } x.fillStyle = 'rgba(12,13,16,.75)'; for (let i = 0; i < 3; i++) x.fillRect(i * 85.3 - 2, 0, 6, 256); for (let j = 0; j < 2; j++) x.fillRect(0, j * 128 - 2, 256, 7); }, { wdh: true });
  haut.farbe('#ffffff', .85); const NZ = 14; for (let i = 0; i < NZ; i++) { const z0 = -58 + i * 116 / NZ, z1 = z0 + 116 / NZ, U = (x, z) => [x / 5.1, z / 5.1]; haut.zu([-76, dach(z0), z0], [66, dach(z0), z0], [66, dach(z1), z1], [-76, dach(z1), z1], [0, -1, 0], { uv: [U(-76, z0), U(66, z0), U(66, z1), U(-76, z1)] }); }
  g.add(haut.netz(hallenMaterial(u, { karte: kassette, seite: DS, koernung: .06 })));

  /* ---------- Helle Deckenplatte über den obersten Reihen ---------- */
  // Vorderkante 24,55 m über dem Eis, 34,5 m um die Eckmitte; an den Längsseiten waagerecht mit Lichtlinie, zum Haupteingang hin ansteigend
  { const Y = 24.55, P3 = (p, y) => [p[0], y, p[1]], vorn = ([x, z]) => { const a = Math.abs(z), t = z < 0 ? -1 : 1; if (x > -21.38) return [x, t * 40.9]; const dx = -x - 21.38, dz = Math.max(0, a - 6.41), l = Math.hypot(dx, dz); return [-21.38 - dx / l * 34.5, t * (dz ? 6.41 + dz / l * 34.5 : a)]; };
    RUECKWAND.forEach((b, i) => { const a = RUECKWAND[i - 1]; if (!a) return; const E = [P3(vorn(a), Y), P3(vorn(b), Y), P3(b, deckeHinten(b)), P3(a, deckeHinten(a))], L = [E[0], E[1], E[2], E[3]], ort = (p, q, o = 0) => [0, 1, 2].map((k) => mix(mix(L[0][k], L[1][k], p), mix(L[3][k], L[2][k], p), q) - (k === 1 ? o : 0)), breite = Math.hypot(E[1][0] - E[0][0], E[1][2] - E[0][2]), tiefe = Math.hypot(E[3][0] - E[0][0], E[3][2] - E[0][2]);
      s.farbe('#cfcdc6', .93 + r() * .07).zu(...E, [0, -1, 0], { ao: [1, 1, .72, .72] }); s.farbe('#77756f').zu(ort(0, 0, .012), ort(.035 / breite, 0, .012), ort(.035 / breite, 1, .012), ort(0, 1, .012), [0, -1, 0]).zu(ort(0, .5, .012), ort(1, .5, .012), ort(1, .5 + .03 / tiefe, .012), ort(0, .5 + .03 / tiefe, .012), [0, -1, 0]);
      const M = [-E[0][0], 0, -E[0][2]]; s.farbe('#4a4d55').zu(E[0], E[1], [E[1][0], Y + 1.1, E[1][2]], [E[0][0], Y + 1.1, E[0][2]], M); s.farbe('#12141a').zu(E[3], E[2], [b[0], dach(b[1]), b[1]], [a[0], dach(a[1]), a[1]], M);
      if (E[0][0] > -30 && E[1][0] > -30) { const t = Math.sign(E[0][2]); lampe.farbe('#fff3dc', .95).zu([E[0][0], Y, E[0][2] - t * .03], [E[1][0], Y, E[1][2] - t * .03], [E[1][0], Y + .09, E[1][2] - t * .03], [E[0][0], Y + .09, E[0][2] - t * .03], [0, 0, -t]); }
      for (const [p, q] of breite > 2.4 ? [[.28, .27], [.78, .27], [.28, .76], [.78, .76]] : [[.5, .27], [.5, .76]]) for (let k = 0; k < 10; k++) { const w = k / 10 * 2 * Math.PI, v = (k + 1) / 10 * 2 * Math.PI, R = .17; s.farbe('#16181d').dreieck(ort(p, q, .016), ort(p + Math.cos(w) * R / breite, q + Math.sin(w) * R / tiefe, .016), ort(p + Math.cos(v) * R / breite, q + Math.sin(v) * R / tiefe, .016), [0, -1, 0]); } }); }

  /* ---------- Laufstege längs, je Seite drei ---------- */
  for (const [zb, b, licht] of [[13.6, .8, 1], [21.3, .9, 0], [30.5, .9, 0]]) for (const t of [-1, 1]) { const z = zb * t, y = 26.75, x0 = -32, x1 = 32.5; hell.farbe('#5d626b').quader(x0, y, z - b / 2, x1, y + .05, z + b / 2); hell.farbe(SILBER); for (const e of [-1, 1]) { const zz = z + e * b / 2; hell.balken([x0, y + 1.1, zz], [x1, y + 1.1, zz], .05).balken([x0, y + .55, zz], [x1, y + .55, zz], .035).balken([x0, y - .5, zz], [x1, y - .5, zz], .07); for (let i = 0; i < 30; i++) { const x = mix(x0, x1, i / 30), xx = mix(x0, x1, (i + 1) / 30); hell.balken([x, y - .5, zz], [x, y + 1.1, zz], .04).balken([x, i % 2 ? y : y - .5, zz], [xx, i % 2 ? y - .5 : y, zz], .035); } }
    for (let i = 0; i < 9; i++) { const x = mix(x0, x1, i / 8); hell.balken([x, y + 1.1, z], [x, dach(z) - .3, z], .05); }
    if (licht) for (const m of [-25.7, -17.2, -8.6, 0, 8.6, 17.2, 25.7]) { for (const o of [-1.65, 0, 1.65]) leuchte(m + o, y - .62, z - t * .15, .62, .42, 6, 2.5); if (m > 20) leuchte(m + 1.6, y - .62, z - t * 1.2, .5, .4, 5, 2.1); }
    else for (let i = 0; i < 14; i++) if (r() < .8) { const x = mix(-30, 30, i / 13) + r(); hell.farbe('#8b9099').quader(x - .4, y - .72, z - .3, x + .4, y - .42, z + .3); hell.farbe('#c9ced6').quader(x - .33, y - .75, z - .24, x + .33, y - .72, z + .24); } // ausgeschaltete Fluter
    if (zb > 30) { lampe.farbe('#dfe8f2', .30); for (let x = x0; x < x1 - 2; x += 2.45) if (r() < .93) lampe.quader(x, y - .1, z - t * (b / 2 + .04), x + 2.1, y + .02, z - t * (b / 2 + .06)); } } // helle Kante, im Spielfoto eine gestrichelte Linie

  /* ---------- Traversen mit beweglichen Scheinwerfern, Unterkante 17,3 m ---------- */
  const kopf = (x, y, z, wx, wz) => { hell.farbe('#23262d').quader(x - .16, y - .16, z - .16, x + .16, y, z + .16); hell.farbe('#b4b8bf'); for (const e of [-.19, .19]) hell.balken([x + e, y - .12, z], [x + e, y - .52, z], .05, .12); const a = [x + wx * .16, y - .3, z + wz * .16], b = [x - wx * .3, y - .78, z - wz * .3]; hell.rohr(a, b, .15, 9); hell.farbe('#16181d').rohr(b, [b[0] - wx * .03, b[1] - .05, b[2] - wz * .03], .155, 9); };
  const zugseil = (x, y, z) => { hell.farbe('#565b64').balken([x, y + .4, z], [x, dach(z) - .4, z], .035); hell.farbe('#c9a83c').quader(x - .13, y + .55, z - .13, x + .13, y + 1.05, z + .13); hell.farbe('#17191e'); for (let i = 0; i < 5; i++) hell.balken([x + r() * .3 - .15, y + 1 + i * .5, z + r() * .3 - .15], [x + r() * .3 - .15, y + 1.9 + i * .5, z + r() * .3 - .15], .06); };
  const trav = (a, b, koepfe) => { const y = 17.3, n = Math.round(Math.hypot(b[0] - a[0], b[1] - a[1]) / .62); fw(hell, [a[0], y, a[1]], [b[0], y, b[1]], () => y + .46, n, { dick: .05, tief: .46, f: '#9ea3ab' }); for (const k of [.06, .5, .94]) zugseil(mix(a[0], b[0], k), y, mix(a[1], b[1], k)); for (let i = 0; i < koepfe; i++) { const t = (i + .5 + (r() - .5) * .3) / koepfe, x = mix(a[0], b[0], t), z = mix(a[1], b[1], t), l = Math.hypot(x, z); kopf(x, y - .03, z, x / l, z / l); if (i % 3 === 1) hell.farbe('#d9dce1').quader(x - .34, y + .5, z - .1, x - .06, y + .84, z + .1); } };
  for (const t of [-1, 1]) { trav([t * 16.2, -8.7], [t * 16.2, 8.7], 9); for (const k of [-1, 1]) trav([t * 12, k * 6.9], [t * 4.2, k * 12.2], 6); }

  /* ---------- Hallenlautsprecher: vier gebogene Zeilen um den Würfel (Anzahl und Lage angenommen) ---------- */
  for (const tx of [-1, 1]) for (const tz of [-1, 1]) { const x0 = tx * 21.5, z0 = tz * 10.5, l = Math.hypot(x0, z0 * 1.7), dx = x0 / l, dz = z0 * 1.7 / l; hell.farbe('#1a1c21'); for (let i = 0; i < 9; i++) { const w = .02 * i * i * .35, y = 23.4 - i * .37, o = i * i * .012, c = [x0 - dx * o, y, z0 - dz * o], q = [-dz * .5, 0, dx * .5], v = [dx * .24, -w * .3, dz * .24]; hell.farbe(i % 2 ? '#1a1c21' : '#22252b').balken([c[0] - q[0], c[1], c[2] - q[2]], [c[0] + q[0], c[1], c[2] + q[2]], .5, .34); hell.farbe('#3a3e46').zu([c[0] - q[0] + v[0] * 1.05, y - .14, c[2] - q[2] + v[2] * 1.05], [c[0] + q[0] + v[0] * 1.05, y - .14, c[2] + q[2] + v[2] * 1.05], [c[0] + q[0] + v[0] * 1.05, y + .14, c[2] + q[2] + v[2] * 1.05], [c[0] - q[0] + v[0] * 1.05, y + .14, c[2] - q[2] + v[2] * 1.05], [dx, 0, dz]); } hell.farbe('#565b64').balken([x0, 23.7, z0], [x0, dach(z0) - .4, z0], .05); }

  /* ---------- Binder über der Kurve: verzinkter Kasten 18,6 bis 22,9 m mit Laufsteg und Leuchten ---------- */
  { const X0 = 28.8, X1 = 32, y0 = 18.6, y1 = 22.8, n = 8, L = 23, S = 2 * L / n; s.farbe(ZINK); for (const x of [X0, X1]) { s.quader(x - .16, y0 - .28, -L, x + .16, y0, L).quader(x - .14, y1, -L, x + .14, y1 + .26, L); for (let i = 0; i <= n; i++) { const z = -L + i * S; s.balken([x, y0, z], [x, y1, z], .2); if (i < n) { const a = i < n / 2; s.balken([x, a ? y0 : y1, z], [x, a ? y1 : y0, z + S], .17); } } }
    for (let i = 0; i <= n; i++) { const z = -L + i * S; s.farbe(ZINK).balken([X0, y0 - .14, z], [X1, y0 - .14, z], .18).balken([X0, y1 + .13, z], [X1, y1 + .13, z], .16); if (i < n) { s.farbe('#c9a42e').balken([X1, y0 + 1.1, z + S * .2], [X1 - .5, y1 - .6, z + S * .62], .12); s.farbe(ZINK).balken([X0, y0 - .14, z], [X1, y0 - .14, z + S], .09); } }
    s.farbe('#5b6068').quader(X0 + .9, y0 - .02, -L, X1 - .9, y0 + .04, L); s.farbe(ZINK); for (const x of [X0 + .9, X1 - .9]) { for (const h of [.55, 1.1]) s.balken([x, y0 + h, -L], [x, y0 + h, L], .045); for (let z = -L; z <= L; z += 1.9) s.balken([x, y0, z], [x, y0 + 1.1, z], .04); }
    for (let i = 0; i < 8; i++) { const z = -L + 3 + i * 5.72, y = y0 + 1.9; hell.farbe('#d9dde2').rohr([X0 + 1.5, y, z], [X0 + 1.5, y + .3, z], .2, 10); lampe.farbe('#f3f6ff', 1.7).quader(X0 + 1.38, y - .06, z - .12, X0 + 1.62, y, z + .12); sch.push(X0 + 1.5, y - .1, z, .9, .7, .76, .9); }
    // Laufsteg und dunkles Band dahinter, Anschluss an die Eckstützen
    s.farbe('#3b3f48').quader(33.4, 18.3, -36.6, 34.1, 19.8, 36.6); s.farbe('#5b6068').quader(34.1, 19.75, -36.6, 35.6, 19.82, 36.6); s.farbe(ZINK); for (const h of [.55, 1.1]) s.balken([35.6, 19.8 + h, -36.6], [35.6, 19.8 + h, 36.6], .045).balken([34.15, 19.8 + h, -36.6], [34.15, 19.8 + h, 36.6], .045); for (let z = -36; z <= 36; z += 2) s.balken([35.6, 19.8, z], [35.6, 20.9, z], .04).balken([34.15, 19.8, z], [34.15, 20.9, z], .04);
    for (const t of [-1, 1]) { s.farbe('#5b6068').quader(X1 - .9, y0 - .02, Math.min(t * L, t * 31), X1 + .1, y0 + .04, Math.max(t * L, t * 31)); s.farbe(ZINK); for (const x of [X1 - .9, X1 + .1]) for (const h of [.55, 1.1]) s.balken([x, y0 + h, t * L], [x, y0 + h, t * 31], .045); } for (const z of [-20, -10, 0, 10, 20]) for (const x of [X0, X1]) s.farbe('#6c717a').balken([x, y1 + .26, z], [x, dach(z) - .3, z], .09);
    // schlanke Traversen vor den Bannern
    for (const [z0, z1] of [[-22, -6], [6, 22]]) { fw(hell, [36.4, 18.35, z0], [36.4, 18.35, z1], () => 18.72, 24, { dick: .045, tief: .36, f: '#7d828a' }); for (let i = 0; i < 6; i++) { const z = mix(z0, z1, (i + .5) / 6); hell.farbe('#23262d').quader(36.25, 18.02, z - .14, 36.55, 18.3, z + .14); } }
    // große schwarze Lüftungsrohre mit Bogen, Plattenwand dahinter
    for (const z of [-15.5, -10.5, 10.5, 15.5]) { hell.farbe('#1b1d22').rohr([37, 25.4, z], [37, dach(z) - .2, z], 1.25, 18); hell.rohr([37, 26.6, z], [41, 26.6, z], 1.2, 18); hell.farbe('#2b2e35').rohr([37, 25.3, z], [37, 25.55, z], 1.33, 18); }
    for (let z = -24; z < 24; z += 1.72) s.farbe('#565b64', .9 + r() * .2).quader(39.6, 25.2, z + .04, 39.75, dach(z) - .1, z + 1.68);
    for (const t of [-1, 1]) for (const z of [27, 33]) hell.farbe('#1a1c21').quader(36.6, 24.2, t * z - .35, 37.3, 25.5, t * z + .35); } // Lautsprecher in den Ecken

  /* ---------- Meisterbanner vor dem westlichen Hauptbinder ---------- */
  // Unterkante 19,6 m, Breite 1,85 m, Abstand 3,12 m und die drei nördlichsten Banner (2024 bis 2026) aus dem Vereinsfoto vom Oktober 2026, die übrige Reihenfolge angenommen
  const jt = leinwand(1536, 270, (x) => TITEL.forEach((j, i) => { const X = i * 128; x.fillStyle = '#eceae4'; x.fillRect(X + 3, 0, 122, 270); x.fillStyle = 'rgba(0,0,0,.07)'; x.fillRect(X + 40, 0, 12, 270); x.fillRect(X + 90, 0, 9, 270); x.fillStyle = '#1b2a55'; x.textAlign = 'center'; x.font = `700 21px ${SCHRIFT}`; x.fillText('DEUTSCHER', X + 64, 34); x.fillText('MEISTER', X + 64, 58); x.beginPath(); x.arc(X + 64, 128, 42, 0, 7); x.fillStyle = '#7d1a33'; x.fill(); x.fillStyle = '#fff'; x.font = `800 40px ${SCHRIFT}`; x.fillText('EBB', X + 64, 142); x.fillStyle = '#c4162c'; x.font = `800 66px ${SCHRIFT}`; x.fillText(j, X + 64, 236); x.fillStyle = '#27489a'; x.fillRect(X + 3, 252, 122, 18); }));
  const M = new Sammler({ uv: 2 }); M.farbe('#ffffff', .95); TITEL.forEach((_, i) => { const z = 19.07 - i * 3.12; for (const v of [1, -1]) schild(M, [-32.31 + v * .012, 21.55, z], v, 0, 1.85, 3.9, [[i / 12, 0], [(i + 1) / 12, 0], [(i + 1) / 12, 1], [i / 12, 1]]); s.farbe('#30343c').balken([-32.3, 23.52, z - .95], [-32.3, 23.52, z + .95], .05); }); g.add(M.netz(hallenMaterial(u, { karte: jt, koernung: .03, leuchtet: .1 })));

  const stahl = s.netz(hallenMaterial(u, { seite: DS, koernung: .06 })); stahl.layers.enable(1); g.add(stahl); const silb = hell.netz(hallenMaterial(u, { seite: DS, koernung: .02, glanz: .25, leuchtet: .02 })); g.add(silb); const lam = lampe.netz(leuchtMaterial({ seite: DS })); lam.layers.enable(1); g.add(lam); const p = scheine(sch); p.layers.enable(1); g.add(p);
  return { gruppe: g, scheine: [p] };
}
