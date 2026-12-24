// Sitzplan der Uber Arena beim Eishockey: Blöcke, Reihen und Platznummern aus sitz-daten.js, Höhen aus Fotos eingemessen (siehe README).
// Einheit Meter, Ursprung Eismitte, x zur Hartmut-Nickel-Kurve, z zur Gegengerade, y über dem Eis.
import { TIEFE, LINIE, GAENGE, SITZE, STEHFLAECHE } from './sitz-daten.js';
export { TIEFE, GAENGE, STEHFLAECHE };

/* ---------- Reihen: Die Tribüne ist ein Vieleck mit Seiten alle 15 Grad, jede Reihe liegt parallel zur vorigen ---------- */
const RAD = Math.PI / 180, C15 = Math.cos(15 * RAD), S15 = Math.sin(15 * RAD), falte = (a) => { a = Math.abs(a) % 180; return Math.min(a, 180 - a); };
export const naechste = (a) => (a <= -165 ? a + 345 : a - 15), vorige = (a) => (a >= 180 ? a - 345 : a + 15); // Nachbarseite in Zählrichtung der Plätze
const abstandE = (rang, a, v) => LINIE[rang][falte(a)] + v;
/** Punkt an der Seite a (Grad), u Meter entlang der Reihe, v Meter hinter der Sitzlinie von Reihe 1 */
export const punkt = (rang, a, u, v) => { const c = Math.cos(a * RAD), s = Math.sin(a * RAD), d = abstandE(rang, a, v); return [c * u - s * d, s * u + c * d]; };
export const endeU = (rang, a, v) => (abstandE(rang, naechste(a), v) - abstandE(rang, a, v) * C15) / S15;
export const startU = (rang, a, v) => -(abstandE(rang, vorige(a), v) - abstandE(rang, a, v) * C15) / S15;
/** Linienzug von [Seite, Lage] nach [Seite, Lage] über die Ecken des Vielecks */
export function zug(rang, [a0, u0], [a1, u1], v) { const p = [punkt(rang, a0, u0, v)]; for (let a = a0; a !== a1; a = naechste(a)) p.push(punkt(rang, a, endeU(rang, a, v), v)); p.push(punkt(rang, a1, u1, v)); return p; }
/** Freier Abstand zwischen zwei Lagen in Metern, über höchstens eine Ecke hinweg (sonst 99) */
export const luecke = (rang, [a0, u0], [a1, u1], v) => (a0 === a1 ? u1 - u0 : a1 === naechste(a0) ? endeU(rang, a0, v) - u0 + u1 - startU(rang, a1, v) : 99);

/* ---------- Höhen: Oberkante der Stufe je Reihe ---------- */
export const UMLAUF = 8.3; // Rollstuhlring und Umlauf hinter dem Unterrang, dort stehen die losen Stühle der Reihe 24
const UNTEN = [.55, .83, 1.11, 1.39, 1.67, 1.95, ...Array.from({ length: 17 }, (_, k) => 2.26 + .3081 * k + .00304 * k * (k - 1)), UMLAUF];
export const stufe = (rang, r) => (rang === 'oben' ? 15.35 + .58 * (r - 1) : rang === 'kurve' ? .6 + .2 * (r - 1) : UNTEN[r - 1]);

/* ---------- Blöcke ---------- */
const ART = {}, art = (pk, namen, o) => namen.split(' ').forEach((n) => { ART[n] = { pk, ...o }; });
art('premium', '101 102 103 104'); art(1, '206 207'); art(2, '205 208'); art(3, '204 209 210 214 215 216 217 218 403 404 418 419'); art(4, '201 202 203 219 220 401 402 420 421');
art(5, '211 212 213', { steh: true }); art(5, '405 406 416 417'); art(6, '407 408 409 410 411 412 413 414 415'); art(7, 'A215 C214 D212 E211 F210 G209', { steh: true });
ART['412'].gast = true; ART['406'].aus = 'Partnerblock, nicht im freien Verkauf'; ART['418'].presse = ART['419'].presse = true;
ART['218'].hinweis = 'Eisbären-Juniors-Block'; ART['217'].hinweis = 'Club 1954';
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
function bauen(name) {
  const rang = name[0] === '4' ? 'oben' : name[0] < 'A' ? 'unten' : 'kurve', T = TIEFE[rang === 'kurve' ? 'steh' : rang], plaetze = [];
  const lage = rang === 'kurve' ? LINIE.steh[name] - T / 2 : 0;
  for (const [r0, r1, a, n0, zahl, u0, t] of SITZE[name]) for (let r = r0; r <= r1; r++) { const c = Math.cos(a * RAD), s = Math.sin(a * RAD), d = rang === 'kurve' ? lage + r * T : abstandE(rang, a, (r - 1) * T), y = stufe(rang, r);
    for (let i = 0; i < zahl; i++) { const u = u0 + i * t, p = { r, s: n0 + i, x: c * u - s * d, z: s * u + c * d, y, dx: s, dz: -c }; if (rang === 'unten' && r === 24) p.rolli = true; plaetze.push(p); } }
  plaetze.sort((p, q) => p.r - q.r || p.s - q.s);
  // Mitte, Blickrichtung und Ausdehnung für Kamera und Beschriftung
  const n = plaetze.length, m = [0, 0], b0 = [0, 0]; for (const p of plaetze) { m[0] += p.x / n; m[1] += p.z / n; b0[0] += p.dx; b0[1] += p.dz; } const l = Math.hypot(...b0), blick = [b0[0] / l, b0[1] / l], quer = [-blick[1], blick[0]];
  const E = [1e9, -1e9, 1e9, -1e9]; for (const p of plaetze) { const x = p.x - m[0], z = p.z - m[1], v = x * blick[0] + z * blick[1], q = x * quer[0] + z * quer[1]; E[0] = Math.min(E[0], v); E[1] = Math.max(E[1], v); E[2] = Math.min(E[2], q); E[3] = Math.max(E[3], q); }
  const P = (v, q) => [m[0] + blick[0] * v + quer[0] * q, m[1] + blick[1] * v + quer[1] * q], q = (E[2] + E[3]) / 2, erste = plaetze[0].r, letzte = plaetze[n - 1].r;
  return { name, rang, ...ART[name], seite: SEITE(name), plaetze, erste, letzte, reihen: letzte - erste + 1, blick, mi: P(E[1] + T / 2, q), ma: P(E[0] - T / 2, q), breite: E[3] - E[2] + .5, h0: stufe(rang, erste), h1: stufe(rang, letzte) };
}
export const REIHENFOLGE = {
  unten: ['201', '202', '203', '204', '205', '206', '207', '208', '209', '210', '211', '212', '213', '214', '215', '216', '101', '102', '103', '104', '217', '218', '219', '220'],
  kurve: ['A215', 'C214', 'D212', 'E211', 'F210', 'G209'],
  oben: ['401', '402', '403', '404', '405', '406', '407', '408', '409', '410', '411', '412', '413', '414', '415', '416', '417', '418', '419', '420', '421'],
};
export const BLOECKE = Object.fromEntries(Object.values(REIHENFOLGE).flat().map((n) => [n, bauen(n)]));

/** Zusammenhängende Stücke einer Reihe: Kanten der äußeren Sitze als [Seite, Lage]. Kleine Lücken bis 75 cm zählen als durchgehend. */
export function stuecke(name, r) {
  const b = BLOECKE[name], T = TIEFE[b.rang], out = [];
  for (const [, , a, , k, u, t] of SITZE[name].filter((q) => q[0] <= r && r <= q[1]).sort((p, q) => p[3] - q[3])) { const von = [a, u - t / 2], bis = [a, u + (k - .5) * t], z = out.at(-1); if (z && luecke(b.rang, z.bis, von, (r - 1) * T) < .75) z.bis = bis; else out.push({ name, r, von, bis }); }
  return out;
}
/** Umriss eines Blocks im Grundriss als Liste von Vielecken [x, z] */
export function umriss(name) {
  const b = BLOECKE[name]; if (b.rang === 'kurve') return [STEHFLAECHE[name]];
  const T = TIEFE[b.rang], out = [], gleich = (p, q) => p.von[0] === q.von[0] && p.bis[0] === q.bis[0] && Math.abs(p.von[1] - q.von[1]) < .2 && Math.abs(p.bis[1] - q.bis[1]) < .2;
  for (let r = b.erste; r <= b.letzte; r++) for (const s of stuecke(name, r)) { const z = out.find((o) => o.bisR === r - 1 && gleich(o, s)); if (z) z.bisR = r; else out.push({ ...s, vonR: r, bisR: r }); }
  return out.map((s) => [...zug(b.rang, s.von, s.bis, (s.vonR - 1.5) * T), ...zug(b.rang, s.von, s.bis, (s.bisR - .5) * T).reverse()]);
}

/* ---------- Platzzahl ---------- */
// Offiziell beim Eishockey: 14.200, davon 12.400 Sitzplätze und 1.800 Stehplätze. Suiten und Logen nach Angaben der Arena, Logen und Presse als Rest.
export const WEITERE = { suiten: 55 * 18, eventSuiten: 4 * 36, logen: 8 * 11, presse: 106 };
export const KAPAZITAET = (() => { const z = (f) => Object.values(BLOECKE).filter(f).reduce((s, b) => s + b.plaetze.length, 0), steh = z((b) => b.rang === 'kurve'), unten = z((b) => b.rang === 'unten'), oben = z((b) => b.rang === 'oben'), weitere = Object.values(WEITERE).reduce((a, b) => a + b); return { unten, oben, steh, weitere, sitz: unten + oben + weitere, gesamt: unten + oben + weitere + steh }; })();

/* ---------- Belegung: simuliert, aber je Spiel und Block immer gleich (fester Startwert) ---------- */
export function zufall(text) {
  let h = 2166136261; for (const c of text) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); }
  return () => { h = Math.imul(h ^ (h >>> 15), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); h ^= h >>> 16; return (h >>> 0) / 4294967296; };
}
const cache = new Map();
/** 1 = frei und online buchbar */
export function belegung(spielId, name) {
  const k = spielId + name; if (cache.has(k)) return cache.get(k);
  const b = BLOECKE[name], r = zufall(k); const quote = 0.55 + r() * 0.35; const frei = new Uint8Array(b.plaetze.length);
  let i = 0;
  while (i < frei.length) { const n = 1 + Math.floor(r() * 4); const f = r() > quote; for (let j = 0; j < n && i < frei.length; j++, i++) frei[i] = f && !b.plaetze[i].rolli ? 1 : 0; }
  if (b.aus) frei.fill(0);
  cache.set(k, frei); return frei;
}
export const freiAnzahl = (spielId, name) => belegung(spielId, name).reduce((a, x) => a + x, 0);

/** Beste zusammenhängende freie Plätze einer Preiskategorie: nah an der Blockmitte, mittlere Höhe. */
export function bestePlaetze(spielId, pks, n, gesperrt = new Set()) {
  let best = null;
  for (const b of Object.values(BLOECKE)) {
    if (!pks.includes(String(b.pk)) || b.aus || b.gast || b.steh) continue;
    const frei = belegung(spielId, b.name), P = b.plaetze;
    for (let i = 0; i + n <= P.length; i++) {
      const a = P[i], z = P[i + n - 1]; if (a.r !== z.r) continue;
      let ok = true; for (let j = 0; j < n && ok; j++) ok = frei[i + j] && !gesperrt.has(b.name + ':' + (i + j)) && (!j || Math.hypot(P[i + j].x - P[i + j - 1].x, P[i + j].z - P[i + j - 1].z) < .85); // Treppen mitten im Block trennen Nachbarn
      if (!ok) continue;
      const wert = Math.abs((a.x + z.x) / 2) + Math.abs((a.r - b.erste + 1) / b.reihen - .55) * 16 + Math.hypot(a.x, a.z) * .25;
      if (!best || wert < best.wert) best = { wert, block: b.name, idx: Array.from({ length: n }, (_, j) => i + j) };
    }
  }
  return best;
}
