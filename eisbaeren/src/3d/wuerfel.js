// Videowürfel über dem Bully: achtseitig, Kopfzeile "Uber Arena" auf allen Seiten, vier breite und vier schräge LED-Schirme, darunter der LED-Ring.
// Maße aus einem Innenfoto mit rekonstruierter Kamera (November 2023), Gestaltung nach einem Vereinsfoto vom Oktober 2026. Hersteller: achtseitig,
// ca. 27 t, acht Kettenzüge; Ring 36 m Umfang (siehe README).
import * as THREE from 'three';
import { BLOECKE, zufall } from '../arena-plan.js';
import { SCHRIFT, SCHRIFT2, Sammler, leinwand, rundRechteck, hallenMaterial, leuchtMaterial } from './grund.js';
import { motive, viertel, schild, RUND } from './innen.js';

const P3 = (p, y) => [p[0], y, p[1]], UV = [[0, 0], [1, 0], [1, 1], [0, 1]];
/** Achteck mit Halbmaß A und halber Breite K der vier geraden Seiten, gegen den Uhrzeigersinn von oben */
const achteck = (A, K) => [[K, A], [-K, A], [-A, K], [-A, -K], [-K, -A], [K, -A], [A, -K], [A, K]];
export const WUERFEL = { kopf: { A: 6.29, K: 2.86, y0: 14.9, y1: 15.86 }, rumpf: { A: 5.94, K: 2.82, y0: 11.83, y1: 14.9 }, schirm: { y0: 11.87, y1: 14.86, gerade: 4.9, schraeg: 3.85 }, ring: { r: 5.73, y0: 10.6, y1: 11.6 } };

export function baueWuerfel(u) {
  const g = new THREE.Group(), s = new Sammler(), DS = THREE.DoubleSide, { kopf, rumpf, schirm, ring } = WUERFEL;
  const kreis = (rad, n) => Array.from({ length: n + 1 }, (_, i) => [Math.cos(i / n * 2 * Math.PI) * rad, Math.sin(i / n * 2 * Math.PI) * rad]);
  /* ---------- Gehäuse ---------- */
  for (const [t, f, l] of [[kopf, '#0b0c0f', '#1d2026'], [rumpf, '#15171c', '#2f333b']]) { const E = achteck(t.A, t.K); E.forEach((a, i) => { const b = E[(i + 1) % 8]; s.farbe(f).zu(P3(a, t.y0), P3(b, t.y0), P3(b, t.y1), P3(a, t.y1), [a[0] + b[0], 0, a[1] + b[1]]); s.farbe(l).balken(P3(a, t.y0), P3(a, t.y1), .09); }); }
  { const K = achteck(kopf.A, kopf.K), R = achteck(rumpf.A, rumpf.K); s.farbe('#0b0c0f').flaeche(K, kopf.y1).flaeche(K, kopf.y0, { unten: true }).flaeche(R, rumpf.y0, { unten: true }); s.farbe('#2a2d34'); for (const E of [K]) E.forEach((a, i) => { const b = E[(i + 1) % 8]; s.balken(P3(a, kopf.y1), P3(b, kopf.y1), .07).balken(P3(a, kopf.y0), P3(b, kopf.y0), .05); }); s.farbe('#24272e'); R.forEach((a, i) => { const b = R[(i + 1) % 8]; s.balken(P3(a, rumpf.y0), P3(b, rumpf.y0), .1); }); }
  // Bühne auf dem Würfel: Rahmen, Züge, Lampen
  s.farbe('#2b2f37'); for (const x of [-2.2, 2.2]) s.balken([x, kopf.y1 + .2, -4.6], [x, kopf.y1 + .2, 4.6], .22); for (const z of [-2.2, 2.2]) s.balken([-4.6, kopf.y1 + .2, z], [4.6, kopf.y1 + .2, z], .22);
  for (let i = 0; i < 8; i++) { const w = i * Math.PI / 4 + .39, r = 5.1, x = Math.cos(w) * r, z = Math.sin(w) * r; s.farbe('#8d9198').quader(x - .16, kopf.y1, z - .16, x + .16, kopf.y1 + .34, z + .16); s.farbe('#3a3e46').rohr([x, kopf.y1 + .3, z], [x * 1.05, kopf.y1 + .62, z * 1.05], .12, 8); }
  /* ---------- Unterseite: Gestänge, das den Ring trägt ---------- */
  s.farbe('#2f333b'); const innen = kreis(3.1, 16), aussen = kreis(5.4, 16); for (let i = 0; i < 16; i++) { s.balken(P3(innen[i], 11.3), P3(innen[i + 1], 11.3), .08); if (i % 2 === 0) { s.balken(P3(innen[i], 11.3), P3(aussen[i], 11.3), .08); s.balken(P3(innen[i], 11.3), P3(innen[i], 11.83), .06); s.balken(P3(aussen[i], 11.55), P3(aussen[i], 11.83), .07); } }
  s.balken([-3.1, 11.3, 0], [3.1, 11.3, 0], .1).balken([0, 11.3, -3.1], [0, 11.3, 3.1], .1); for (const [x, z] of [[1.5, 1.5], [-1.5, 1.5], [1.5, -1.5], [-1.5, -1.5]]) s.farbe('#17191e').quader(x - .35, 11.32, z - .3, x + .35, 11.75, z + .3); // Lautsprecher in der Mitte
  { const a = kreis(ring.r, 72), b = kreis(ring.r - .2, 72); s.farbe('#14161a').band(b, ring.y0, ring.y1); s.farbe('#1c1f25'); for (let i = 0; i < 72; i++) { s.zu(P3(a[i], ring.y0), P3(a[i + 1], ring.y0), P3(b[i + 1], ring.y0), P3(b[i], ring.y0), [0, -1, 0]).zu(P3(a[i], ring.y1), P3(a[i + 1], ring.y1), P3(b[i + 1], ring.y1), P3(b[i], ring.y1), [0, 1, 0]); if (i % 6 === 0) s.balken(P3(b[i], ring.y0 + .05), P3(b[i], ring.y1), .05); } }
  const korpus = s.netz(hallenMaterial(u, { seite: DS, koernung: .04, glanz: .06 })); korpus.layers.enable(1); g.add(korpus);

  /* ---------- Schirme und Kopfzeile ---------- */
  const breit = leinwand(1240, 760, () => {}), schraeg = leinwand(960, 746, () => {});
  const titel = leinwand(1144, 200, (x, w, h) => { x.fillStyle = '#0b0c0f'; x.fillRect(0, 0, w, h); x.textBaseline = 'middle'; x.textAlign = 'left'; x.fillStyle = '#fff'; const F = (g) => { x.font = `${g} 122px ${SCHRIFT2}`; }; F(700); const a = x.measureText('Uber').width; F(400); const b = x.measureText(' Arena').width, X = (w - a - b) / 2; F(700); x.fillText('Uber', X, h * .54); F(400); x.fillText(' Arena', X + a, h * .54); });
  const teil = (karte, staerke) => { const q = new Sammler({ uv: 2 }); q.farbe('#ffffff'); return { q, fertig() { const m = q.netz(leuchtMaterial({ karte, staerke })); m.layers.enable(1); g.add(m); } }; };
  const B = teil(breit, 1.12), H = teil(schraeg, 1.12), T = teil(titel, .95), ES = achteck(rumpf.A, rumpf.K), EK = achteck(kopf.A, kopf.K), ym = (schirm.y0 + schirm.y1) / 2, hs = schirm.y1 - schirm.y0;
  for (let i = 0; i < 8; i++) { const gerade = i % 2 === 0, mitte = (E, d) => { const a = E[i], b = E[(i + 1) % 8], x = a[0] + b[0], z = a[1] + b[1], l = Math.hypot(x, z); return { x: x / 2 + x / l * d, z: z / 2 + z / l * d, nx: x, nz: z, breite: Math.hypot(a[0] - b[0], a[1] - b[1]) }; };
    const m = mitte(ES, .05), k = mitte(EK, .02); schild((gerade ? B : H).q, [m.x, ym, m.z], m.nx, m.nz, gerade ? schirm.gerade : schirm.schraeg, hs, UV); const f = Math.min(1, k.breite / 5.72); schild(T.q, [k.x, (kopf.y0 + kopf.y1) / 2, k.z], k.nx, k.nz, k.breite * .98, .92, [[.5 - f / 2, 0], [.5 + f / 2, 0], [.5 + f / 2, 1], [.5 - f / 2, 1]]); }
  B.fertig(); H.fertig(); T.fertig();

  /* ---------- LED-Ring: 36 m Umfang, unten offen ---------- */
  const vr = { value: new THREE.Vector2() }, rt = leinwand(2048, 512, () => {}, { wdh: true }), R = new Sammler({ uv: 2 }), kr = kreis(ring.r + .01, 96).reverse(); R.farbe('#ffffff').band(kr, ring.y0 + .03, ring.y1 - .03, { uvM: 2 / (2 * Math.PI * ring.r) }); viertel(R);
  const rn = R.netz(leuchtMaterial({ karte: rt, staerke: 1.05, versatz: vr })); rn.layers.enable(1); g.add(rn);

  /* ---------- Acht Kettenzüge in vier Paaren, gestreifte Kettenschläuche ---------- */
  const ketten = new THREE.Group(), st = leinwand(16, 64, (x) => { x.fillStyle = '#15161a'; x.fillRect(0, 0, 16, 64); x.fillStyle = '#b9bcc2'; x.fillRect(0, 0, 16, 30); }, { wdh: true }), Q = new Sammler({ uv: 2 }), Z = new Sammler(); Q.farbe('#ffffff', .8);
  for (const x of [-2.2, 2.2]) for (const z of [-2.2, 2.2]) for (const o of [-.165, .165]) { const y0 = kopf.y1 + .75, y1 = 29.4, b = .055, X = x + o; for (const [a, c, n] of [[[X - b, z + b], [X + b, z + b], [0, 0, 1]], [[X + b, z - b], [X - b, z - b], [0, 0, -1]], [[X + b, z + b], [X + b, z - b], [1, 0, 0]], [[X - b, z - b], [X - b, z + b], [-1, 0, 0]]]) Q.zu(P3(a, y0), P3(c, y0), P3(c, y1), P3(a, y1), n, { uv: [[0, 0], [1, 0], [1, (y1 - y0) / .34], [0, (y1 - y0) / .34]] }); Z.farbe('#c9a83c').quader(X - .12, kopf.y1 + .3, z - .14, X + .12, kopf.y1 + .78, z + .14); Z.farbe('#23262d').quader(X - .1, y1, z - .16, X + .1, y1 + .6, z + .16); }
  ketten.add(Q.netz(hallenMaterial(u, { karte: st, seite: DS, koernung: .02, leuchtet: .03 })), Z.netz(hallenMaterial(u, { seite: DS })));

  /* ---------- Inhalte ---------- */
  const marke = (x, a, b, r, f, t) => { x.beginPath(); x.arc(a, b, r, 0, 7); x.fillStyle = f; x.fill(); x.lineWidth = r * .09; x.strokeStyle = '#fff'; x.stroke(); x.fillStyle = '#fff'; x.font = `800 ${r * .86}px ${SCHRIFT}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText(t, a, b + r * .06, r * 1.7); };
  // Auflösen im feinen Punktraster (0 ganz da, 1 weg): So verschwindet der Würfel bei Kamerafahrten weich, wenn er vor dem Block hängt
  const weg = { value: 0 }; g.traverse(({ material: m }) => { if (!m) return; m.uniforms.uWeg = weg; m.fragmentShader = `uniform float uWeg; ${m.fragmentShader.replace('void main(){', 'void main(){ if(fract(52.9829189*fract(dot(floor(gl_FragCoord.xy),vec2(.06711056,.00583715))))<uWeg) discard;')}`; });
  let bildDa = false;
  return { gruppe: g, ketten, vr, weg,
    zeigen({ gegner, kurz, farbe }) {
      motive(rt, gegner, 1, .7);
      if (!bildDa) { const { x, w, h } = breit.userData; kamerabild(x, w, h); breit.needsUpdate = bildDa = true; }
      { const { x, w, h } = schraeg.userData, k = h * .27; x.fillStyle = '#17357c'; x.fillRect(0, 0, w, h); // Fischgrätmuster auf dem blauen Feld
        x.strokeStyle = 'rgba(255,255,255,.055)'; x.lineWidth = 13; for (let i = -2; i < 14; i++) for (let j = 0; j < 9; j++) { const X = i * 84, Y = k + j * 74; x.beginPath(); x.moveTo(X, Y); x.lineTo(X + 42, Y + 44); x.lineTo(X + 84, Y); x.stroke(); }
        x.fillStyle = '#c4162c'; x.fillRect(0, 0, w, k); x.fillStyle = '#f4f5f7'; x.fillRect(0, 0, w * .25, k); x.fillRect(w * .75, 0, w * .25, k); marke(x, w * .125, k / 2, k * .4, '#7d1a33', 'EBB'); marke(x, w * .875, k / 2, k * .4, farbe, kurz);
        x.fillStyle = '#fff'; x.textAlign = 'center'; x.textBaseline = 'middle'; x.font = `800 190px ${SCHRIFT}`; x.fillText('0:0', w / 2, k * .54); x.font = `800 236px ${SCHRIFT}`; x.fillText('20:00', w / 2, h * .48); x.font = `600 74px ${SCHRIFT}`; x.fillText('1. Drittel', w / 2, h * .69); x.font = `800 104px ${SCHRIFT}`; x.fillText('GASAG', w / 2, h * .885); schraeg.needsUpdate = true; }
    } };
}

/** Bild der Hallenkamera, aus den Modelldaten gezeichnet: Standort und Blick aus dem Würfelbild eines Vereinsfotos (Oktober 2026) gerechnet. Ohne Spieler */
function kamerabild(x, w, h) {
  const r = zufall('kamera'), RAD = Math.PI / 180, gier = -44.6 * RAD, nick = -21.8 * RAD, f = h / 2 / Math.tan(21.8 * RAD), sg = Math.sin(gier), cg = Math.cos(gier), sn = Math.sin(nick), cn = Math.cos(nick);
  const P = (a, y, b) => { const X = a - 36.3, Y = y - 23.2, Z = b - 42.9, v = X * sg - Z * cg, t = v * cn + Y * sn; return [w / 2 + (X * cg + Z * sg) / t * f, h / 2 - (Y * cn - v * sn) / t * f, t]; };
  const vieleck = (l, farbe) => { x.fillStyle = farbe; x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.closePath(); x.fill(); }, eis = (l) => l.map(([a, b]) => P(a, 0, b)), feld = (a0, b0, a1, b1, farbe) => vieleck(eis([[a0, b0], [a1, b0], [a1, b1], [a0, b1]]), farbe), linie = (l, b, farbe) => { x.strokeStyle = farbe; x.lineWidth = b; x.beginPath(); l.forEach((p, i) => x[i ? 'lineTo' : 'moveTo'](p[0], p[1])); x.stroke(); };
  x.fillStyle = '#17181c'; x.fillRect(0, 0, w, h);
  // Ränge: jeder Platz ein Punkt, weiter oben dunkler
  for (const b of Object.values(BLOECKE)) for (const p of b.plaetze) { const [a, c, t] = P(p.x, p.y + .9, p.z); if (t < 14 || a < -9 || a > w + 9 || c < -9 || c > h + 9) continue; const d = .62 * f / t, k = (b.rang === 'oben' ? 30 : 62 - p.y * 2.4) * (.55 + r() * .9), q = r(); x.fillStyle = q < .12 ? `rgb(${k * 1.5},${k * .7},${k * .8})` : q < .2 ? `rgb(${k * 1.5},${k * 1.5},${k * 1.55})` : `rgb(${k},${k * .98},${k * 1.06})`; x.fillRect(a - d / 2, c - d * .6, d, d * 1.25); }
  // LED-Band an den Seiten, die zur Kamera zeigen
  for (let i = 1; i < RUND.length; i += 1) { const a = RUND[i - 1], b = RUND[i]; if ((a.x - 36.3) * a.nx + (a.z - 42.9) * a.nz <= 0) continue; vieleck([P(a.x, 11.5, a.z), P(b.x, 11.5, b.z), P(b.x, 14.4, b.z), P(a.x, 14.4, a.z)], i % 4 ? '#3b3026' : '#1d1a18'); vieleck([P(a.x, 10.8, a.z), P(b.x, 10.8, b.z), P(b.x, 11.45, b.z), P(a.x, 11.45, a.z)], '#0bbf64'); }
  // Bande, Eis, Linien und die größten Werbefelder
  const rand = (d) => rundRechteck(30 + d, 15 + d, 8.5 + d, 14), W = rand(.12); for (let i = 0; i < W.length; i++) { const a = W[i], b = W[(i + 1) % W.length]; vieleck([P(a[0], 0, a[1]), P(b[0], 0, b[1]), P(b[0], 1.2, b[1]), P(a[0], 1.2, a[1])], '#e6e3f0'); linie([P(a[0], 1.2, a[1]), P(b[0], 1.2, b[1])], 3, '#2358c8'); }
  vieleck(eis(rand(0)), '#e4ebf1'); feld(-3.5, -2.4, 3.5, -.12, '#8fa9d6'); feld(-3.5, .12, 3.5, 2.4, '#dc9aa0'); feld(-5, 6.4, -3, 8.3, '#dc8d96'); feld(17.6, 3.6, 21.8, 6, '#eddc98'); feld(-28.5, -8.9, -26.2, -4.4, '#eddc98'); feld(18.4, -10.6, 22.9, -8.9, '#93acd6');
  for (const s of [-1, 1]) { feld(s * 7.5 - .15, -15, s * 7.5 + .15, 15, '#6f9fd6'); feld(s * 26 - .06, -13.7, s * 26 + .06, 13.7, '#d27b81'); feld(s * 26, -1.2, s * 24.2, 1.2, '#b9d6ee'); vieleck([P(s * 26, 0, -.95), P(s * 26, 0, .95), P(s * 26, 1.25, .95), P(s * 26, 1.25, -.95)], 'rgba(196,28,44,.55)'); }
  feld(-.15, -15, .15, 15, '#cf5f68'); const kreis = (a, b, farbe) => linie(Array.from({ length: 41 }, (_, i) => P(a + Math.cos(i * Math.PI / 20) * 4.5, 0, b + Math.sin(i * Math.PI / 20) * 4.5)), 2, farbe); kreis(0, 0, '#6f9fd6'); for (const a of [-20, 20]) for (const b of [-7, 7]) kreis(a, b, '#d27b81');
  // der Würfel selbst
  const E = achteck(WUERFEL.rumpf.A, WUERFEL.rumpf.K); E.forEach((a, i) => { const b = E[(i + 1) % 8], n = [a[0] + b[0], a[1] + b[1]]; if (n[0] * (36.3 - a[0]) + n[1] * (42.9 - a[1]) <= 0) return; const F = (y0, y1, farbe) => vieleck([P(a[0], y0, a[1]), P(b[0], y0, b[1]), P(b[0], y1, b[1]), P(a[0], y1, a[1])], farbe); F(14.9, 15.86, '#0c0d10'); F(11.83, 14.9, i % 2 ? '#1c3c86' : '#6d747e'); if (i % 2) F(14.05, 14.85, '#c4162c'); });
  const K = Array.from({ length: 33 }, (_, i) => [Math.cos(i * Math.PI / 16) * WUERFEL.ring.r, Math.sin(i * Math.PI / 16) * WUERFEL.ring.r]); for (let i = 1; i < 33; i++) if (K[i][0] * 36.3 + K[i][1] * 42.9 > 30) vieleck([P(K[i - 1][0], 10.6, K[i - 1][1]), P(K[i][0], 10.6, K[i][1]), P(K[i][0], 11.6, K[i][1]), P(K[i - 1][0], 11.6, K[i - 1][1])], '#0bbf64');
}
