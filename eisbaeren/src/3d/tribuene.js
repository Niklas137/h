// Tribünen der Uber Arena: Stufen, Treppen, Mundlöcher, Ecköffnungen und Stehtribüne. Alles folgt den Sitzdaten in arena-plan.js:
// Wo zwischen zwei Sitzen Platz bleibt, liegt eine Treppe, ein Eingang oder eine offene Ecke.
import * as THREE from 'three';
import { BLOECKE, REIHENFOLGE, TIEFE, STEHFLAECHE, UMLAUF, stufe, stuecke, luecke, zug, punkt, endeU, startU } from '../arena-plan.js';
import { Sammler, mix, hallenMaterial, leuchtMaterial, scheine } from './grund.js';

export const blockNr = Object.fromEntries(Object.keys(BLOECKE).map((n, i) => [n, i])); export const EXTRA = 60; // Platz 60 der Helligkeitstabelle: alles ohne Block
const P3 = (p, y) => [p[0], y, p[1]], AUF = [0, 1, 0], RAD = Math.PI / 180;
const TRITT = '#6b6f78', SETZ = '#474b55', TELE = '#454952', TELE2 = '#2b2e37', TREPPE = '#a7a399', NASE = '#dcdad2', WAND = '#565b66', DUNKEL = '#1b1e26', SILBER = '#b9bdc4';
export const SEITENTREPPE = 1.15, PODEST = 15.93, TUERHOEHE = 2.35; // Treppen neben einem Mundloch, Boden der Eingänge im Oberrang

/* ---------- Laufmaß rund um die Tribüne: Seite + Anteil, damit sich Reihen vergleichen lassen ---------- */
const ERSTE = { unten: 90, oben: 180 };
const lauf = (rang, [a, u], v) => { const s = startU(rang, a, v); return ((ERSTE[rang] - a + 720) % 360) / 15 + (u - s) / (endeU(rang, a, v) - s); };
const ort = (rang, l, v) => { const i = Math.floor(l + 1e-9), a = ((ERSTE[rang] - 15 * i + 540) % 360) - 180, w = a === -180 ? 180 : a, s = startU(rang, w, v); return [w, s + (l - i) * (endeU(rang, w, v) - s)]; };
const spanne = (rang, f, v) => { const a = lauf(rang, f.von, v), b = lauf(rang, f.bis, v); return b < a - 12 ? [[a, 24], [0, b]] : [[a, b]]; };
const offen = (teile, belegt) => belegt.reduce((st, [a, b]) => st.flatMap(([p, q]) => (b <= p || a >= q ? [[p, q]] : [[p, a], [b, q]].filter(([x, y]) => y - x > .006))), teile);

/* ---------- Felder einer Reihe: Sitzstücke und Treppen mit Kanten [Seite, Lage] ---------- */
const NORDTOR = (a, u, r) => a === 180 && Math.abs(u) < 13 && r > 14 && r < 21;
export function felder(rang, r) {
  const v = (r - 1) * TIEFE[rang], S = REIHENFOLGE[rang].flatMap((n) => (BLOECKE[n].erste <= r && r <= BLOECKE[n].letzte ? stuecke(n, r) : [])), out = [], ST = SEITENTREPPE;
  const sitz = (block, von, bis) => out.push({ art: 'sitz', block, von, bis }), gang = (block, von, bis, seite = 0) => out.push({ art: 'gang', block, von, bis, seite });
  if (rang === 'oben' && r < 12) { const [a, u] = S[0].von; if (S[0].name === '401') gang('401', [a, r > 2 && r < 8 ? u - ST : -32.85], [a, u], r > 2 && r < 8 ? -1 : 0); }
  S.forEach((p, i) => {
    const q = S[i + 1] || (rang === 'unten' ? S[0] : null); sitz(p.name, p.von, p.bis); if (!q) return;
    const g = luecke(rang, p.bis, q.von, v), [a0, u0] = p.bis, [a1, u1] = q.von;
    if (g < .75) { if (g > .01) sitz(p.name, p.bis, q.von); } // schmaler Rest gehört zur Stufe
    else if (g < 2.2) gang(p.name, p.bis, q.von);
    else if (g < 4.4 && a0 === a1) { gang(p.name, p.bis, [a0, u0 + ST], 1); gang(q.name, [a1, u1 - ST], q.von, -1); }
    else if (rang === 'oben' && a0 === 165 || a0 === 30 && a1 === 15) { gang(p.name, p.bis, [a0, u0 + ST], 1); gang(q.name, [a1, u1 - ST], q.von, -1); } // Keil 406/407 und 415/416
    else if (p.name === '203' && r < 5) { sitz('203', p.bis, [30, -16.03]); gang('203', [30, -16.03], [30, -14.7]); }
    else if (p.name === '218' && r < 5) { gang('219', [150, 14.65], [150, 15.94]); sitz('219', [150, 15.94], q.von); }
  });
  if (rang === 'oben' && r > 12 && S[0].name === '407') { const [a, u] = S[0].von; out.unshift({ art: 'gang', block: '407', von: [a, u - ST], bis: [a, u], seite: -1 }); }
  if (rang === 'oben' && r > 12) { const l = S.at(-1); if (l.name === '415') { const [a, u] = l.bis; gang('415', [a, u], [a, u + ST], 1); } }
  if (rang === 'oben' && r < 12) { const l = S.at(-1), [a, u] = l.bis; if (l.name === '421') gang('421', [a, u], [a, r > 2 && r < 8 ? u + ST : 32.85], r > 2 && r < 8 ? 1 : 0); }
  return out;
}

export function baueTribuenen(u) {
  const s = new Sammler({ block: 1 }), li = new Sammler(), lichter = [], klick = [], g = new THREE.Group(), DS = THREE.DoubleSide;
  const block = (n) => s.wert('block', n ? blockNr[n] : EXTRA);
  /** Streifen zwischen zwei Linienzügen gleicher Länge */
  const decke = (F, B, y, o, unten) => { for (let i = 1; i < F.length; i++) s.zu(P3(F[i - 1], y), P3(F[i], y), P3(B[i], y), P3(B[i - 1], y), unten ? [0, -1, 0] : AUF, o); };
  const wand = (F, y0, y1, o, n) => { for (let i = 1; i < F.length; i++) if (y1 - y0 > .005) s.zu(P3(F[i - 1], y0), P3(F[i], y0), P3(F[i], y1), P3(F[i - 1], y1), n || [-F[i][0], 0, -F[i][1]], o); };
  const AO = [.45, .45, 1, 1], AT = [1, 1, .5, .5];
  for (const rang of ['unten', 'oben']) {
    const T = TIEFE[rang], oben = rang === 'oben', letzte = oben ? 17 : 23, P = (o, v) => punkt(rang, o[0], o[1], v); let vor = [];
    for (let r = 1; r <= letzte; r++) {
      const liste = felder(rang, r), vF = (r - 1.5) * T - (oben && r === 1 ? .1 : 0), vB = (r - .5) * T, vM = (r - 1) * T, y = stufe(rang, r), y0 = r > 1 ? stufe(rang, r - 1) : oben ? 14.9 : 0, y1 = r < letzte || !oben ? stufe(rang, r + 1) : y;
      const belegt = vor.flatMap((f) => spanne(rang, f, vF)), alle = liste.flatMap((f) => spanne(rang, f, vM));
      for (const f of liste) {
        block(f.block); const tele = !oben && (r < 7 || r < 13 && /^20[1-3]$|^2[12]9$|^220$/.test(f.block)), F = zug(rang, f.von, f.bis, vF), B = zug(rang, f.von, f.bis, vB), M = zug(rang, f.von, f.bis, vM);
        if (f.art === 'sitz') { s.farbe(tele ? TELE2 : SETZ); wand(F, y0, y, { ao: AO }); s.farbe(tele ? TELE : TRITT); decke(F, B, y, { ao: AT }); } else {
          const flach = oben ? r === 2 : r === 14 && /^10/.test(f.block), ym = flach || (oben && !vorhanden(rang, r + 1, f)) ? y : (y + y1) / 2, k = tele ? .62 : 1;
          s.farbe(TREPPE, .62 * k); wand(F, y0, y, { ao: AO }); s.farbe(TREPPE, k); decke(F, M, y, { ao: [1, 1, .8, .8] }); if (ym > y) { s.farbe(TREPPE, .62 * k); wand(M, y, ym, { ao: AO }); } s.farbe(TREPPE, k); decke(M, B, ym, { ao: [1, 1, .8, .8] });
          s.farbe(NASE, k); for (const [v, h] of ym > y ? [[vF, y], [vM, ym]] : [[vF, y]]) decke(zug(rang, f.von, f.bis, v), zug(rang, f.von, f.bis, v + .05), h + .004);
          if (ym > y) { s.farbe(TREPPE, .5 * k); for (const e of [f.von, f.bis]) { const a = P(e, vM), b = P(e, vB); s.zu(P3(a, y), P3(b, y), P3(b, ym), P3(a, ym), [1, 0, 0]); s.zu(P3(a, y), P3(b, y), P3(b, ym), P3(a, ym), [-1, 0, 0]); } }
        }
        // Stirn über offenem Boden: Stelle, an der die Reihe davor fehlt
        for (const [a, b] of offen(spanne(rang, f, vF), belegt)) { if (r === 1) continue; if (!oben && (r === 17 || r === 8 && /^2(04|18)$/.test(f.block) || r === 21 && /^10/.test(f.block))) continue; const Z = zug(rang, ort(rang, a, vF), ort(rang, Math.min(b, a < 24 ? 23.9999 : b), vF), vF); s.farbe(tele ? TELE2 : WAND); wand(Z, oben ? y0 - .7 : 0, y0, { ao: AO }); }
        // Wangen an offenen Enden
        for (const [e, d] of [[f.von, -1], [f.bis, 1]]) { const l = lauf(rang, e, vM), w = l + d * .02; if (alle.some(([a, b]) => (w > a && w < b) || (w + 24 > a && w + 24 < b) || (w - 24 > a && w - 24 < b))) continue; if (oben && Math.abs(e[1]) > 32.8) continue;
          const unter = oben ? (r > 2 ? PODEST : 14.9) : NORDTOR(e[0], e[1], r) ? stufe('unten', 14) : 0, R = [Math.cos(e[0] * RAD) * d, 0, Math.sin(e[0] * RAD) * d], a = P(e, vF), b = P(e, vB), m = P(e, vM); s.farbe(tele ? TELE2 : WAND, oben ? 1.1 : 1); if (y > unter) s.zu(P3(a, unter), P3(b, unter), P3(b, y), P3(a, y), R, { ao: [.55, .55, 1, 1] }); if (f.art === 'gang' && y1 > y) s.zu(P3(m, y), P3(b, y), P3(b, (y + y1) / 2), P3(m, (y + y1) / 2), R); }
      }
      vor = liste;
    }
    /* Rohrbügel in der Mitte der Treppen, an Seitentreppen am offenen Rand */
    for (let r = 1; r < letzte; r++) for (const f of felder(rang, r)) { if (f.art !== 'gang' || f.von[0] !== f.bis[0]) continue; const a = f.von[0], mitte = (f.von[1] + f.bis[1]) / 2, u0 = f.seite ? (f.seite > 0 ? f.bis[1] : f.von[1]) - f.seite * .06 : mitte; if (!f.seite && (r % 3 !== 1 || oben && (r === 1 || r > 11 && r % 3 !== 1))) continue; if (oben && !vorhanden(rang, r + 1, f)) continue; block(f.block); s.farbe('#e4e7eb');
      const lang = f.seite ? 1 : 1.9, o = (v, h) => P3(P([a, u0], v), stufe(rang, r) + (v - (r - 1.5) * T) / T * (stufe(rang, r + 1) - stufe(rang, r)) + h), v0 = (r - 1.35) * T, v1 = v0 + lang * T; for (const h of [.95, .52]) s.rohr(o(v0, h), o(v1, h), h > .6 ? .027 : .02, 8); for (const v of [v0, v1]) s.rohr(o(v, -.08), o(v, .95), .022, 8); }
  }

  /* ---------- Mundlöcher ---------- */
  /** Eingang zwischen den Reihen r0 und r1: Podest, Tür, Deck darüber. u0,u1: lichte Öffnung zwischen den Seitentreppen */
  function mundloch(rang, a, u0, u1, r0, r1, tief, name) {
    const T = TIEFE[rang], v0 = (r0 - 1.5) * T, vt = v0 + tief, v1 = (r1 - .5) * T, yp = stufe(rang, r0 - 1), yd = stufe(rang, r1 + 1), sturz = Math.min(yp + TUERHOEHE, yd - .35), Q = (x, v, y) => P3(punkt(rang, a, x, v), y), c = Math.cos(a * RAD), z = Math.sin(a * RAD), vorn = [z, 0, -c], R = [c, 0, z], um = (u0 + u1) / 2; block(name);
    s.farbe(TREPPE, .9).zu(Q(u0, v0, yp), Q(u1, v0, yp), Q(u1, vt, yp), Q(u0, vt, yp), AUF, { ao: [1, 1, .55, .55] }); // Podest
    s.farbe('#0a0c11').zu(Q(u0, vt + .9, yp), Q(u1, vt + .9, yp), Q(u1, vt + .9, sturz), Q(u0, vt + .9, sturz), vorn); s.farbe('#23262e'); for (const [x, k] of [[u0, 1], [u1, -1]]) s.zu(Q(x, vt, yp), Q(x, vt + .9, yp), Q(x, vt + .9, sturz), Q(x, vt, sturz), [c * k, 0, z * k], { ao: [1, .3, .3, 1] }); s.zu(Q(u0, vt, yp), Q(u1, vt, yp), Q(u1, vt + .9, yp), Q(u0, vt + .9, yp), AUF, { ao: [1.4, 1.4, .3, .3] });
    s.farbe('#c9c7c0').zu(Q(u0, vt, sturz), Q(u1, vt, sturz), Q(u1, vt, yd), Q(u0, vt, yd), vorn, { ao: [.8, .8, 1, 1] }); s.farbe(TREPPE).zu(Q(u0, vt, yd), Q(u1, vt, yd), Q(u1, v1, yd), Q(u0, v1, yd), AUF, { ao: [1, 1, .8, .8] }); // Sturz und Deck
    for (const [x, k] of [[u0, -1], [u1, 1]]) { for (let r = r0; r <= r1; r++) { const va = Math.max(vt, (r - 1.5) * T), vb = (r - .5) * T; if (vb <= va) continue; s.farbe(WAND, 1.15).zu(Q(x, va, stufe(rang, r)), Q(x, vb, stufe(rang, r)), Q(x, vb, yd), Q(x, va, yd), [R[0] * k, 0, R[2] * k]); } }
    s.farbe(SILBER); for (const h of [.5, .98]) { s.balken(Q(u0, vt + .04, yd + h), Q(u1, vt + .04, yd + h), .045); for (const x of [u0 + .03, u1 - .03]) s.balken(Q(x, vt, yd + h), Q(x, v1 - T, yd + h), .045); } for (const x of [u0 + .03, um, u1 - .03]) s.balken(Q(x, vt + .04, yd), Q(x, vt + .04, yd + .98), .045);
    const lx = Q(um, vt - .16, sturz + .16); li.farbe('#fff3dd', 2.6); const b = .42; li.zu([lx[0] - c * b, lx[1] - .06, lx[2] - z * b], [lx[0] + c * b, lx[1] - .06, lx[2] + z * b], [lx[0] + c * b, lx[1] + .06, lx[2] + z * b], [lx[0] - c * b, lx[1] + .06, lx[2] - z * b], vorn); li.farbe('#22cf68', .8).zu([lx[0] - c * .3, lx[1] - .145, lx[2] - z * .3], [lx[0] + c * .3, lx[1] - .145, lx[2] + z * .3], [lx[0] + c * .3, lx[1] - .1, lx[2] + z * .3], [lx[0] - c * .3, lx[1] - .1, lx[2] - z * .3], vorn); s.farbe('#e6e4dc').zu(Q(um - .5, vt - .02, sturz + .02), Q(um + .5, vt - .02, sturz + .02), Q(um + .5, vt - .02, sturz + .34), Q(um - .5, vt - .02, sturz + .34), vorn); lichter.push(lx[0] + vorn[0] * .1, lx[1], lx[2] + vorn[2] * .1, .8, .9, .85, .72);
  }
  { const R4 = felder('oben', 4), ST = SEITENTREPPE; for (let i = 0; i < R4.length; i++) { const f = R4[i], h = R4[i + 1]; if (f.art === 'gang' && f.seite === 1 && h?.seite === -1 && f.bis[0] === h.von[0]) mundloch('oben', f.bis[0], f.bis[1], h.von[1], 3, 7, 1.4, f.block); }
    mundloch('oben', 180, -32.85, R4[0].von[1], 3, 7, 1.4, '401'); mundloch('oben', 0, R4.at(-1).bis[1], 32.85, 3, 7, 1.4, '421');
    const N = felder('unten', 17); for (let i = 0; i < N.length; i++) { const f = N[i], h = N[i + 1]; if (f.art === 'gang' && f.seite === 1 && h?.seite === -1) mundloch('unten', 180, f.bis[1], h.von[1], 15, 20, 1.6, f.block); } }

  /* Keil zwischen 406/407 und 415/416: Podest, runde Stütze vorn, dunkle Wand dahinter */
  for (const [a0, a1, n] of [[165, 150, '406'], [30, 15, '415']]) { const T = TIEFE.oben, G = felder('oben', 3), i = G.findIndex((f, k) => f.seite === 1 && G[k + 1]?.seite === -1 && f.bis[0] === a0 && G[k + 1].von[0] === a1), A = G[i].bis, B = G[i + 1].von, v0 = 1.5 * T, vw = 6.5 * T; block(n);
    s.farbe(TREPPE, .85); decke(zug('oben', A, B, v0), zug('oben', A, B, vw), PODEST, { ao: [1, 1, .5, .5] }); s.farbe(DUNKEL); wand(zug('oben', A, B, vw), PODEST, 25.4, { ao: [.7, .7, 1, 1] }); // Wand bis unter die Deckenplatte
    s.farbe('#a19f98'); const w = a0 === 165 ? A : B, k = a0 === 165 ? -1 : 1, c = Math.cos(w[0] * RAD), z = Math.sin(w[0] * RAD); for (const [d, f] of [[-.12, -1], [.12, 1]]) { const p = punkt('oben', w[0], w[1] - k * .14 + d, vw - .2), q = punkt('oben', w[0], w[1] - k * .14 + d, 11.6 * T); s.zu(P3(p, PODEST), P3(q, PODEST), P3(q, 24.9), P3(p, 24.9), [c * f, 0, z * f], { ao: [.8, .8, 1, 1] }); } { const p = punkt('oben', w[0], w[1] - k * .14 - .12, vw - .2), q = punkt('oben', w[0], w[1] - k * .14 + .12, vw - .2); s.zu(P3(p, PODEST), P3(q, PODEST), P3(q, 24.9), P3(p, 24.9), [z, 0, -c]); } // helle Wandscheibe an 406 und 416
  }

  /* ---------- Untere Ecken am Haupteingang: Zugang vom Eis unter Reihe 8 (Blöcke 204 und 218) ---------- */
  { const T = TIEFE.unten, vw = 6.5 * T, y8 = stufe('unten', 8), sturz = 2.22; for (const [von, bis, n] of [[[30, -13.6], [0, -23.1], '204'], [[180, 23.1], [150, 13.6], '218']]) { block(n); const W = zug('unten', von, bis, vw), H = zug('unten', von, bis, vw + 3.4); s.farbe(WAND); wand(W, sturz, y8, {}); s.farbe('#0c0e13'); wand(H, 0, sturz); s.farbe('#2a2d35'); decke(W, H, .01, { ao: [1, 1, .25, .25] }); decke(W, H, sturz, { ao: [.8, .8, .2, .2] }, true); for (const [p, q, k] of [[W[0], H[0], 1], [W.at(-1), H.at(-1), -1]]) s.zu(P3(p, 0), P3(q, 0), P3(q, sturz), P3(p, sturz), [(W.at(-1)[0] - W[0][0]) * k, 0, (W.at(-1)[1] - W[0][1]) * k], { ao: [1, .3, .3, 1] });
    s.farbe(SILBER); for (const h of [.5, 1]) for (let i = 1; i < W.length; i++) s.balken(P3(W[i - 1], y8 + h), P3(W[i], y8 + h), .045); for (const p of W) s.balken(P3(p, y8), P3(p, y8 + 1), .045); } }

  /* ---------- Kurvenseite: Wand unter Reihe 17, Einfahrt der Eismaschine in beiden Ecken ---------- */
  { const T = TIEFE.unten, vw = 15.5 * T, yo = stufe('unten', 17), AUS = [[0, 24.2], [-30, 13.6]], sturz = 4.9; block(null);
    s.farbe('#3d424e'); wand(zug('unten', [-30, 13.6], [-150, -13.6], vw), 0, yo, { ao: [.55, .55, 1, 1] });
    for (const t of [1, -1]) { const [A, B] = t > 0 ? AUS : [[-150, -13.6], [180, -24.2]], W = zug('unten', A, B, vw), w = (t > 0 ? -15 : -165) * RAD, N = [-Math.sin(w), Math.cos(w)], raus = (p, d) => [p[0] + N[0] * d, p[1] + N[1] * d], H = W.map((p) => raus(p, 9)), quer = [Math.cos(w), 0, Math.sin(w)];
      s.farbe(WAND); wand(W, sturz, yo, {}); s.farbe('#6e737d'); decke(W, H, .012, { ao: [1, 1, .8, .8] }); // Sturz, Tunnelboden
      li.farbe('#c3c8cf', .40); for (let i = 1; i < H.length; i++) li.zu(P3(H[i - 1], 0), P3(H[i], 0), P3(H[i], sturz), P3(H[i - 1], sturz), [-N[0], 0, -N[1]], { ao: [.6, .6, 1, 1] }); for (const [p, q, k] of [[W[0], H[0], 1], [W.at(-1), H.at(-1), -1]]) li.zu(P3(p, 0), P3(q, 0), P3(q, sturz), P3(p, sturz), [quer[0] * k, 0, quer[2] * k], { ao: [.5, .7, 1, .9] }); li.farbe('#8d939c', .34); for (let i = 1; i < W.length; i++) li.zu(P3(W[i - 1], sturz), P3(W[i], sturz), P3(H[i], sturz), P3(H[i - 1], sturz), [0, -1, 0]);
      const mitte = H.reduce((a, p) => [a[0] + p[0] / H.length, a[1] + p[1] / H.length], [0, 0]); li.farbe('#7f858e', .33); for (let k = 0; k < 9; k++) { const p = raus(mitte, -.08), y = .1 + k * .42; li.zu([p[0] - quer[0] * 1.9, y, p[1] - quer[2] * 1.9], [p[0] + quer[0] * 1.9, y, p[1] + quer[2] * 1.9], [p[0] + quer[0] * 1.9, y + .38, p[1] + quer[2] * 1.9], [p[0] - quer[0] * 1.9, y + .38, p[1] - quer[2] * 1.9], [-N[0], 0, -N[1]], { ao: [.8, .8, 1, 1] }); } // Rolltor
      li.farbe('#fff6e6', 2.2); const vm = W.reduce((a, p) => [a[0] + p[0] / W.length, a[1] + p[1] / W.length], [0, 0]); for (const d of [1.6, 4.4, 7.2]) { const p = raus(vm, d); for (const e of [-1.9, 1.9]) { const q = [p[0] + quer[0] * e, p[1] + quer[2] * e]; li.zu([q[0] - quer[0] * .7, sturz - .03, q[1] - quer[2] * .7], [q[0] + quer[0] * .7, sturz - .03, q[1] + quer[2] * .7], [q[0] + quer[0] * .7 + N[0] * .16, sturz - .03, q[1] + quer[2] * .7 + N[1] * .16], [q[0] - quer[0] * .7 + N[0] * .16, sturz - .03, q[1] - quer[2] * .7 + N[1] * .16], [0, -1, 0]); lichter.push(q[0], sturz - .15, q[1], 1.2, .85, .84, .78); } } }
    // Stabgeländer vor Reihe 17
    const G = zug('unten', [0, 24.4], [180, -24.4], vw + .05); block(null); s.farbe(SILBER); for (let i = 1; i < G.length; i++) { const [p, q] = [G[i - 1], G[i]], n = Math.max(1, Math.round(Math.hypot(q[0] - p[0], q[1] - p[1]) / 1.25)); for (const h of [.12, 1]) s.balken(P3(p, yo + h), P3(q, yo + h), .045); for (let k = 0; k < n; k++) { const x = [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]; s.balken(P3(x, yo), P3(x, yo + 1), .045); } } }

  /* ---------- Umlauf: Stabgeländer hinter Reihe 23, offen an den Treppen ---------- */
  { const T = TIEFE.unten, v = 22.5 * T + .02, R = felder('unten', 23); block(null); for (const f of R) { if (f.art === 'gang') continue; const Z = zug('unten', f.von, f.bis, v); s.farbe('#8b9099'); for (let i = 1; i < Z.length; i++) { const [p, q] = [Z[i - 1], Z[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(l / .32)); s.balken(P3(p, UMLAUF + .98), P3(q, UMLAUF + .98), .05); s.balken(P3(p, UMLAUF + .1), P3(q, UMLAUF + .1), .03); for (let k = 0; k <= n; k++) { const x = [mix(p[0], q[0], k / n), mix(p[1], q[1], k / n)]; s.balken(P3(x, UMLAUF), P3(x, UMLAUF + .98), k % 5 ? .016 : .045); } } } }

  /* ---------- Stehtribüne der Hartmut-Nickel-Kurve ---------- */
  { const L = REIHENFOLGE.kurve, T = TIEFE.steh, n = 22, schnitt = (p, q, N, d) => { const a = p[0] * N[0] + p[1] * N[1], b = q[0] * N[0] + q[1] * N[1], t = (d - a) / (b - a); return [mix(p[0], q[0], t), mix(p[1], q[1], t)]; }; const linie = (r) => L.flatMap((name) => { const b = BLOECKE[name], N = [-b.blick[0], -b.blick[1]], F = STEHFLAECHE[name], d0 = F[0][0] * N[0] + F[0][1] * N[1], d1 = F[2][0] * N[0] + F[2][1] * N[1], d = mix(Math.min(d0, F[1][0] * N[0] + F[1][1] * N[1]), Math.max(d1, F[3][0] * N[0] + F[3][1] * N[1]), r / n); return [schnitt(F[0], F[3], N, d), schnitt(F[1], F[2], N, d)]; });
    for (let r = 1; r <= n; r++) { const F = linie(r - 1), B = linie(r), y = stufe('kurve', r), y0 = r > 1 ? stufe('kurve', r - 1) : 0; for (let i = 1; i < F.length; i++) { const gang = i % 2 === 0; block(gang ? L[i / 2] : L[(i - 1) / 2]); const n0 = [-F[i][0], 0, -F[i][1]]; s.farbe(gang ? '#6f737c' : '#2e323b').zu(P3(F[i - 1], y0), P3(F[i], y0), P3(F[i], y), P3(F[i - 1], y), n0, { ao: AO }); s.farbe(gang ? '#8b8f98' : '#50555f').zu(P3(F[i - 1], y), P3(F[i], y), P3(B[i], y), P3(B[i - 1], y), AUF, { ao: AT }); if (gang) { const k = .12; s.farbe('#d8b64a').zu(P3(F[i - 1], y + .004), P3(F[i], y + .004), [mix(F[i][0], B[i][0], k), y + .004, mix(F[i][1], B[i][1], k)], [mix(F[i - 1][0], B[i - 1][0], k), y + .004, mix(F[i - 1][1], B[i - 1][1], k)], AUF); } } 
      for (const [i, t] of [[0, -1], [F.length - 1, 1]]) { block(L[i ? 5 : 0]); s.farbe('#3a3f4a').zu(P3(F[i], 0), P3(B[i], 0), P3(B[i], y), P3(F[i], y), [0, 0, t], { ao: [.5, .5, 1, 1] }).zu(P3(F[i], 0), P3(B[i], 0), P3(B[i], y), P3(F[i], y), [0, 0, -t], { ao: [.5, .5, 1, 1] }); } }
    const hinten = linie(n), yo = stufe('kurve', n); block(null); s.farbe('#3a3f4a'); wand(hinten, 0, yo, { ao: [.5, .5, 1, 1] }, [1, 0, 0]); s.farbe('#a7abb2'); for (let i = 1; i < hinten.length; i++) for (const h of [.55, 1.08]) s.balken(P3(hinten[i - 1], yo + h), P3(hinten[i], yo + h), .05); for (const p of hinten) s.balken(P3(p, yo), P3(p, yo + 1.08), .05);
    // Wellenbrecher: versetzte Rohrbügel auf den Stehstufen (Lage angenommen)
    L.forEach((name, k) => { block(name); s.farbe('#8f949d'); for (const r of [5, 10, 15, 20]) { const F = linie(r - .5), p = F[2 * k], q = F[2 * k + 1], y = stufe('kurve', r), versatz = r % 10 ? .12 : .3; for (const [a, b] of r % 10 ? [[.1, .44], [.56, .9]] : [[versatz, 1 - versatz]]) { const A = [mix(p[0], q[0], a), mix(p[1], q[1], a)], B = [mix(p[0], q[0], b), mix(p[1], q[1], b)]; s.balken(P3(A, y + 1.08), P3(B, y + 1.08), .055).balken(P3(A, y), P3(A, y + 1.08), .05).balken(P3(B, y), P3(B, y + 1.08), .05); } } }); }

  /* Flächen für die Auswahl mit der Maus */
  for (const b of Object.values(BLOECKE)) { const k = new Sammler(); if (b.rang === 'kurve') { const F = STEHFLAECHE[b.name]; k.zu(P3(F[0], b.h0 + 1.6), P3(F[1], b.h0 + 1.6), P3(F[2], b.h1 + 1.6), P3(F[3], b.h1 + 1.6), AUF); } else { const T = TIEFE[b.rang]; for (let r = b.erste; r <= b.letzte; r++) for (const f of stuecke(b.name, r)) { const F = zug(b.rang, f.von, f.bis, (r - 1.5) * T), B = zug(b.rang, f.von, f.bis, (r - .5) * T), y = stufe(b.rang, r) + 1.1, y1 = r < b.letzte ? stufe(b.rang, r + 1) + 1.1 : y; for (let i = 1; i < F.length; i++) k.zu(P3(F[i - 1], y), P3(F[i], y), P3(B[i], y1), P3(B[i - 1], y1), AUF); } }
    const m = new THREE.Mesh(k.geometrie(), new THREE.MeshBasicMaterial({ side: DS })); m.userData.block = b.name; m.updateMatrixWorld(); klick.push(m); }

  const netz = s.netz(hallenMaterial(u, { bloecke: true, koernung: .2 })); netz.name = 'tribuenen'; const hell = li.netz(leuchtMaterial({ seite: DS })); hell.layers.enable(1); const sch = scheine(lichter); sch.layers.enable(1); g.add(netz, hell, sch);
  return { gruppe: g, netz, klick, scheine: [sch] };
}
/** Führt die Treppe in der nächsten Reihe weiter? */
function vorhanden(rang, r, f) { if (rang === 'oben' && r > 17) return false; const m = (f.von[1] + f.bis[1]) / 2; return felder(rang, r).some((h) => h.art === 'gang' && h.von[0] === f.von[0] && h.von[1] - .3 < m && h.bis[1] + .3 > m || h.art === 'gang' && h.seite && h.von[0] === f.von[0] && Math.abs((h.von[1] + h.bis[1]) / 2 - m) < 2.2); }
