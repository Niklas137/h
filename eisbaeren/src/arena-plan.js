// Geometrie der Uber Arena beim Eishockey, abgegriffen aus dem offiziellen Blockplan
// (uber-arena.de, "BlockUebersicht Hockey"). Eingaben in Planpixeln, Ausgabe in Metern.
// 736 px Eisfläche = 60 m. Ursprung ist der Mittelpunkt, x zur Hartmut-Nickel-Kurve, z zur Gegengerade.
const S = 60 / 736, CX = 1199, CY = 724;
const m = ([x, y]) => [(x - CX) * S, (y - CY) * S];
const spiegel = (q) => [q[1], q[0], q[3], q[2]].map(([x, y]) => [x, 2 * CY - y]);

export const STUFE = 0.80; // Reihentiefe in m, Sitzbreite so, dass bekannte Platzangaben passen (406: Reihe 8, Platz 19)
const SITZ = 0.49;

// innen A, innen B, außen A, außen B (Planpixel), Unterkante innen in m, Steigung je Reihe, Anstieg der Steigung.
// oben: Höhe der letzten Reihe. Aus einem Innenfoto vermessen: letzte Reihe Unterrang 6,3 bis 7,9 m, Umlauf 8,2 m, LED-Band 10,2 bis 11 m, Oberrang ab 15,3 m.
// 205 bis 208: Steigung .35 aus den Treppenstufen eines Vereinsfotos vom Oktober 2026 (17 Stufen, Restfehler 0,2 Pixel).
const roh = {};
const L = (n, q, o) => { roh[n] = { q, ...o }; };
const U = { h0: 0.55, st: 0.27, oben: 7.5, rang: 'unten' };
const O = { h0: 15.3, st: 0.5, zu: 0.004, rang: 'oben' };
const paar = (a, b, q, o) => { L(a, q, o); L(b, spiegel(q), o); };

L('201', [[829, 803], [829, 645], [583, 803], [583, 645]], { ...U, pk: 4 });
paar('220', '202', [[829, 643], [845, 592], [583, 643], [628, 466]], { ...U, pk: 4 });
paar('219', '203', [[847, 588], [883, 554], [630, 462], [755, 337]], { ...U, pk: 4 });
paar('218', '204', [[886, 551], [935, 536], [759, 334], [935, 292]], { ...U, pk: 3 });
paar('217', 'x', [[938, 536], [986, 536], [938, 292], [986, 292]], { ...U, pk: 3 }); delete roh.x;
L('104', [[990, 510], [1066, 510], [990, 310], [1066, 310]], { ...U, h0: 1.25, oben: 6.3, pk: 'premium' });
L('103', [[1070, 510], [1197, 510], [1070, 310], [1197, 310]], { ...U, h0: 1.25, oben: 6.3, pk: 'premium' });
L('102', [[1201, 510], [1328, 510], [1201, 310], [1328, 310]], { ...U, h0: 1.25, oben: 6.3, pk: 'premium' });
L('101', [[1332, 510], [1409, 510], [1332, 310], [1409, 310]], { ...U, h0: 1.25, oben: 6.3, pk: 'premium' });
L('216', [[1413, 536], [1459, 536], [1413, 292], [1459, 292]], { ...U, pk: 3 });
L('205', [[1066, 914], [938, 914], [1066, 1137], [938, 1137]], { ...U, oben: 6.6, pk: 2 });
L('206', [[1197, 936], [1070, 936], [1197, 1137], [1070, 1137]], { ...U, h0: 1.1, oben: 6.6, pk: 1 });
L('207', [[1328, 936], [1201, 936], [1328, 1137], [1201, 1137]], { ...U, h0: 1.1, oben: 6.6, pk: 1 });
L('208', [[1459, 914], [1332, 914], [1459, 1137], [1332, 1137]], { ...U, oben: 6.6, pk: 2 });
const H = { ...U, h0: 5.3, st: 0.42, oben: 7.9 };
paar('215', '209', [[1480, 365], [1599, 401], [1463, 292], [1640, 335]], { ...H, pk: 3 });
paar('214', '210', [[1602, 404], [1702, 504], [1643, 338], [1769, 463]], { ...H, pk: 3 });
paar('213', '211', [[1704, 508], [1739, 643], [1772, 467], [1815, 643]], { ...H, pk: 5, steh: true });
L('212', [[1739, 646], [1739, 802], [1815, 646], [1815, 802]], { ...H, pk: 5, steh: true });
const K = { h0: 0.6, st: 0.40, oben: 4.6, rang: 'kurve', pk: 7, steh: true };
paar('D212', 'E211', [[1605, 622], [1605, 721], [1712, 583], [1721, 721]], K);
paar('C214', 'F210', [[1566, 544], [1602, 604], [1645, 464], [1711, 577]], K);
paar('A215', 'G209', [[1547, 527], [1563, 540], [1563, 404], [1642, 459]], K);

L('411', [[560, 802], [560, 646], [370, 802], [370, 646]], { ...O, pk: 6 });
paar('410', '412', [[560, 643], [577, 552], [372, 643], [404, 506]], { ...O, pk: 6 }); roh['412'].gast = true;
paar('409', '413', [[578, 548], [611, 460], [406, 501], [468, 379]], { ...O, pk: 6 });
paar('408', '414', [[613, 456], [677, 385], [471, 374], [557, 268]], { ...O, pk: 6 });
paar('407', '415', [[681, 381], [750, 312], [561, 264], [690, 215]], { ...O, pk: 6 });
paar('406', '416', [[815, 267], [935, 267], [800, 150], [935, 146]], { ...O, pk: 5 }); roh['406'].aus = 'Partnerblock, nicht im freien Verkauf';
paar('405', '417', [[938, 267], [1066, 267], [938, 146], [1066, 146]], { ...O, pk: 5 });
paar('404', '418', [[1070, 267], [1197, 267], [1070, 146], [1197, 146]], { ...O, pk: 3 });
paar('403', '419', [[1201, 267], [1328, 267], [1201, 146], [1328, 146]], { ...O, pk: 3 });
paar('402', '420', [[1332, 267], [1459, 267], [1332, 146], [1459, 146]], { ...O, pk: 4 });
paar('401', '421', [[1462, 267], [1597, 267], [1462, 146], [1597, 146]], { ...O, pk: 4 });
roh['418'].presse = roh['419'].presse = true;
roh['218'].hinweis = 'Eisbären-Juniors-Block'; roh['217'].hinweis = 'Club 1954';

const SEITE = (n) => {
  if (/^[A-G]2/.test(n)) return 'Hartmut-Nickel-Kurve';
  const z = +n;
  if (z < 105) return 'Haupttribüne, an den Spielerbänken';
  if (n === '216' || n === '217') return 'Haupttribüne';
  if (z >= 205 && z <= 208) return 'Gegengerade';
  if (z >= 211 && z <= 213) return 'hinter der Hartmut-Nickel-Kurve';
  if ([209, 210, 214, 215].includes(z)) return 'Ecke Hartmut-Nickel-Kurve';
  if (z === 201 || z === 411) return 'Stirnseite am Haupteingang';
  if (z < 300) return 'Kurve am Haupteingang';
  if (z <= 406) return 'Oberrang, Haupttribüne';
  if (z >= 416) return 'Oberrang, Gegengerade';
  return 'Oberrang, Kurve am Haupteingang';
};

const mix = (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
const dist = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);

export const hoehe = (b, r) => b.h0 + b.st * r + b.zu * r * (r - 1) / 2; // Oberkante der Stufe in Reihe r (ab 0)

// Der Saalplan zeichnet die Blöcke bis an die Bande. Echt liegt dazwischen ein Gang: innere Ecken auf mindestens 1,45 m Abstand schieben.
const zurBande = ([x, z]) => { const a = Math.abs(x) - 21.5, b = Math.abs(z) - 6.5; return Math.hypot(Math.max(a, 0), Math.max(b, 0)) + Math.min(Math.max(a, b), 0) - 8.5; };
const abruecken = (i, a) => { let p = i, t = 0; while (zurBande(p) < 1.45 && t < .3) p = mix(i, a, (t += .005)); return p; };
function bauen(name, d) {
  const [ia0, ib0, aa, ab] = d.q.map(m), ia = abruecken(ia0, aa), ib = abruecken(ib0, ab);
  const mi = mix(ia, ib, .5), ma = mix(aa, ab, .5);
  const tiefe = dist(mi, ma), schritt = d.steh ? 0.74 : STUFE;
  const reihen = Math.max(3, Math.floor(tiefe / schritt));
  const l = Math.hypot(mi[0] - ma[0], mi[1] - ma[1]);
  const blick = [(mi[0] - ma[0]) / l, (mi[1] - ma[1]) / l]; // zur Eisfläche
  const st = d.oben ? Math.min(d.st, (d.oben - d.h0) / (reihen - 1)) : d.st, zu = d.oben ? 2 * (d.oben - d.h0 - st * (reihen - 1)) / ((reihen - 1) * (reihen - 2)) : d.zu;
  const b = { name, ...d, st, zu, ia, ib, aa, ab, mi, ma, reihen, schritt: tiefe / reihen, blick, seite: SEITE(name), plaetze: [], proReihe: [] };
  // je Seite 0,55 m Treppe frei
  for (let r = 0; r < reihen; r++) {
    const t = (r + .5) / reihen, A = mix(ia, aa, t), B = mix(ib, ab, t), w = dist(A, B) - 1.1;
    const n = Math.max(0, Math.floor(w / (d.steh ? 0.4 : SITZ)));
    b.proReihe.push(n);
    // Sitzrichtung: senkrecht zur Reihe
    const rx = (B[0] - A[0]) / dist(A, B), rz = (B[1] - A[1]) / dist(A, B);
    let nx = -rz, nz = rx; if (nx * blick[0] + nz * blick[1] < 0) { nx = -nx; nz = -nz; }
    // Zählung von links nach rechts, Blick auf das Eis
    const links = (rx * -nz + rz * nx) > 0;
    for (let s = 0; s < n; s++) {
      if (d.presse && r >= Math.ceil(reihen * .55)) continue; // Presseplätze
      const u = .5 + ((s + .5) / n - .5) * (w / dist(A, B));
      const p = mix(A, B, links ? u : 1 - u);
      b.plaetze.push({ r: r + 1, s: s + 1, x: p[0], z: p[1], y: hoehe(b, r), dx: nx, dz: nz });
    }
  }
  return b;
}
export const BLOECKE = Object.fromEntries(Object.entries(roh).map(([n, d]) => [n, bauen(n, d)]));
export const REIHENFOLGE = {
  unten: ['201', '202', '203', '204', '205', '206', '207', '208', '209', '210', '211', '212', '213', '214', '215', '216', '101', '102', '103', '104', '217', '218', '219', '220'],
  kurve: ['A215', 'C214', 'D212', 'E211', 'F210', 'G209'],
  oben: ['401', '402', '403', '404', '405', '406', '407', '408', '409', '410', '411', '412', '413', '414', '415', '416', '417', '418', '419', '420', '421'],
};
export const PLANPX = Object.fromEntries(Object.entries(roh).map(([n, d]) => [n, d.q]));

// Belegung ist simuliert, aber je Spiel und Block immer gleich (fester Startwert).
function zufall(text) {
  let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
const cache = new Map();
/** true = frei */
export function belegung(spielId, name) {
  const k = spielId + name; if (cache.has(k)) return cache.get(k);
  const b = BLOECKE[name], r = zufall(k); const quote = 0.55 + r() * 0.35; const frei = new Uint8Array(b.plaetze.length);
  let i = 0;
  while (i < frei.length) { const n = 1 + Math.floor(r() * 4); const f = r() > quote; for (let j = 0; j < n && i < frei.length; j++, i++) frei[i] = f ? 1 : 0; }
  if (b.aus) frei.fill(0);
  cache.set(k, frei); return frei;
}
export const freiAnzahl = (spielId, name) => belegung(spielId, name).reduce((a, x) => a + x, 0);
export { zufall };

/** Beste zusammenhängende freie Plätze einer Preiskategorie: nah an der Blockmitte, mittlere Höhe. */
export function bestePlaetze(spielId, pks, n, gesperrt = new Set()) {
  let best = null;
  for (const b of Object.values(BLOECKE)) {
    if (!pks.includes(String(b.pk)) || b.aus || b.gast || b.steh) continue;
    const frei = belegung(spielId, b.name);
    for (let i = 0; i + n <= b.plaetze.length; i++) {
      const a = b.plaetze[i], z = b.plaetze[i + n - 1];
      if (a.r !== z.r || z.s - a.s !== n - 1) continue;
      let ok = true; for (let j = 0; j < n; j++) if (!frei[i + j] || gesperrt.has(b.name + ':' + (i + j))) { ok = false; break; }
      if (!ok) continue;
      const wert = Math.abs((a.x + z.x) / 2) * 1.0 + Math.abs(a.r / b.reihen - .55) * 16 + Math.hypot(a.x, a.z) * .25;
      if (!best || wert < best.wert) best = { wert, block: b.name, idx: Array.from({ length: n }, (_, j) => i + j) };
    }
  }
  return best;
}
