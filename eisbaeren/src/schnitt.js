// Schnitt durch die Halle mit Maßen, gezeichnet über einer Ansicht des 3D-Modells ohne Fluchtpunkt. Für die Arena-Seite und den Maßplan (werkzeuge/massplan.mjs).
import { TIEFE, BLOECKE, stufe } from './arena-plan.js';
import { LINIE } from './sitz-daten.js';

const zahl = (v) => String(+v.toFixed(2)).replace('.', ',');
/** Stufen einer Tribüne im Schnitt: [Abstand von der Eismitte, Höhe] */
export function profil(rang, seite, r0, r1) {
  const T = TIEFE[rang], v0 = rang === 'steh' ? LINIE.steh[seite] - T : LINIE[rang][seite] - T, h = (r) => stufe(rang === 'steh' ? 'kurve' : rang, r);
  return Array.from({ length: r1 - r0 + 1 }, (_, i) => r0 + i).flatMap((r) => [[v0 + (r - .5) * T, h(r)], [v0 + (r + .5) * T, h(r)]]);
}
/** Beschriftungen einer Seite so verteilen, dass sie sich nicht überdecken: Liste [Text, Höhe, Zielpunkt quer, Höhentext] */
function verteilt(liste, Y, abstand) {
  const l = [...liste].sort((a, b) => b[1] - a[1]).map((e) => ({ e, y: Y(e[1]) })), stapel = [];
  for (const q of l) { stapel.push({ l: [q], m: q.y }); while (stapel.length > 1) { const b = stapel.at(-1), a = stapel.at(-2); if (b.m - a.m >= (a.l.length + b.l.length) / 2 * abstand) break; stapel.pop(); const alle = [...a.l, ...b.l]; stapel[stapel.length - 1] = { l: alle, m: alle.reduce((s, p) => s + p.y, 0) / alle.length }; } }
  return stapel.flatMap((s) => s.l.map((q, i) => [q.e, s.m + (i - (s.l.length - 1) / 2) * abstand]));
}
/**
 * bild: Adresse der Ansicht. x0, x1, y0, y1: Ausschnitt in Metern. links, rechts: [Text, Höhe, Zielpunkt quer, Höhentext].
 * boden: [von, bis, Text, Text verschieben um] unter dem Schnitt. stufen: Linienzüge der Tribünen. rand: Platz für die Beschriftung, s: Schriftgröße
 */
export function schnittSvg({ bild, x0, x1, y0, y1, m = 20, links = [], rechts = [], boden = [], stufen = [], extra = '', rand = 540, s = 36, titel }) {
  const X = (v) => +((v - x0) * m).toFixed(1), Y = (v) => +((y1 - v) * m).toFixed(1), W = X(x1), H = Y(y0), unten = boden.length ? s * 2.6 : 0;
  const text = (x, y, t, a = 'start', k = '') => `<text x="${x}" y="${y}" text-anchor="${a}"${k}>${t}</text>`;
  const seite = (l, r) => verteilt(l, Y, s * 1.24).map(([[t, h, ziel, ht], y]) => { const kante = r ? W : 0, k = r ? 1 : -1, a = X(ziel), b = Y(h);
    return `<path class="zeiger" d="M${a} ${b}L${kante - k * s * .4} ${y.toFixed(1)}h${k * s * .8}"/><circle class="ziel" cx="${a}" cy="${b}" r="${s * .13}"/>${text(kante + k * s * .7, (y + s * .33).toFixed(1), r ? `<tspan class="wert">${ht || zahl(h)} m</tspan> <tspan dx=".15em">${t}</tspan>` : `${t} <tspan class="wert" dx=".25em">${ht || zahl(h)} m</tspan>`, r ? 'start' : 'end')}`; }).join('');
  // Stufen als helle Linie, der Raum darunter gehört nicht zum Modell und bleibt dunkel
  const profile = stufen.map(({ p, bis }) => { const d = p.map(([a, b]) => `${X(a)} ${Y(b)}`).join('L'); return `${bis ? `<path class="unter" d="M${d}L${X(bis)} ${Y(p.at(-1)[1])}V${H}H${X(p[0][0])}Z"/>` : ''}<path class="stufen" d="M${d}"/>`; }).join('');
  const kette = boden.map(([a, b, t, v = 0]) => { const y = H + s * .75; return `<path class="mass" d="M${X(a)} ${y}H${X(b)}M${X(a)} ${y - s * .4}v${s * .8}M${X(b)} ${y - s * .4}v${s * .8}"/>${text(X((a + b) / 2 + v), y + s * 1.25, t, 'middle')}`; }).join('');
  return `<svg class="schnitt" viewBox="${-rand} 0 ${W + 2 * rand} ${H + unten}" style="--s:${s}px" role="img" aria-label="${titel}"><image href="${bild}" x="0" y="0" width="${W}" height="${H}"/>${profile}${seite(links, false)}${seite(rechts, true)}${kette}${typeof extra === 'function' ? extra(X, Y, text) : extra}</svg>`;
}
/** Senkrechtes und waagerechtes Maß mitten im Bild */
export const massH = (X, Y, text, x, a, b, t, r = 1, s = 36) => `<path class="mass hell" d="M${X(x)} ${Y(a)}V${Y(b)}M${X(x) - s * .3} ${Y(a)}h${s * .6}M${X(x) - s * .3} ${Y(b)}h${s * .6}"/>${text(X(x) + r * s * .45, (Y(a) + Y(b)) / 2 + s * .33, t, r > 0 ? 'start' : 'end', ' class="hell"')}`;
export const massB = (X, Y, text, a, b, y, t, s = 36) => `<path class="mass hell" d="M${X(a)} ${Y(y)}H${X(b)}M${X(a)} ${Y(y) - s * .3}v${s * .6}M${X(b)} ${Y(y) - s * .3}v${s * .6}"/>${text((X(a) + X(b)) / 2, Y(y) - s * .4, t, 'middle', ' class="hell"')}`;

const spiegeln = (p) => p.map(([a, b]) => [-a, b]), letzteStufe = BLOECKE.E211.letzte;
/** Längsschnitt vom Haupteingang (links) zur Hartmut-Nickel-Kurve (rechts), Blick auf die Haupttribüne. s: Schriftgröße, rand: Platz für die Beschriftung */
export const laengsschnitt = (bild, s = 36, rand = 540) => schnittSvg({ bild, s, rand, x0: -70, x1: 58, y0: -2, y1: 34, titel: 'Längsschnitt durch die Halle mit Höhen über dem Eis. Links der Haupteingang, rechts die Hartmut-Nickel-Kurve, in der Mitte der Videowürfel.',
  links: [['Dach', 32.6, -40], ['Decke, Vorderkante', 24.55, -55.9], ['Oberrang, Reihe 17', stufe('oben', 17), -66.3], ['Oberrang, Reihe 1', stufe('oben', 1), -52.8], ['Suiten', 12.95, -51.2, '11,5 bis 14,4'], ['LED-Band', 11.12, -51.2, '10,8 bis 11,45'], ['Umlauf', 8.3, -51.2], ['Unterrang, Reihe 23', stufe('unten', 23), -50], ['Unterrang, Reihe 1', stufe('unten', 1), -31]],
  rechts: [['Dachstahl', 27.3, 33, '27,3'], ['Kurvenbinder', 20.6, 32, '18,3 bis 22,9'], ['Traversen', 17.3, 16.2, '17,3'], ['Kurvenbanner', 16.1, 51.4, '14,5 bis 17,65'], ['Umlauf', 8.3, 51.2], [`Stehplätze, Stufe ${letzteStufe}`, stufe('kurve', letzteStufe), LINIE.steh.E211 + (letzteStufe - .5) * TIEFE.steh], ['Glas in den Kurven', 3.46, 30.1], ['Bande', 1.09, 30.1], ['Eis', 0, 29.5, '0']],
  boden: [[-30, 30, 'Eis 60 m'], [-50.4, -30.43, '23 Reihen je 0,87 m'], [-66.6, -52.37, '17 Reihen je 0,84 m', -1.6], [LINIE.steh.E211 - .22, LINIE.steh.E211 + (letzteStufe - .5) * TIEFE.steh, `${letzteStufe} Stufen je 0,43 m`]],
  stufen: [{ p: spiegeln(profil('unten', 90, 1, 23)), bis: -70 }, { p: spiegeln(profil('oben', 90, 1, 17)) }, { p: profil('steh', 'E211', 1, letzteStufe), bis: 44.2 }, { p: profil('unten', 90, 17, 23), bis: 58 }],
  extra: (X, Y, t) => massH(X, Y, t, 7.3, 15.86, 10.6, '5,3 m', 1, s) + massB(X, Y, t, -6.29, 6.29, 16.5, 'Videowürfel 12,6 m', s) });
