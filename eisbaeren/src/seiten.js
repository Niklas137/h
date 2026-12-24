import { SPIELE, TABELLE, KADER, NEWS, team, datum, STAND, PK, euro } from './daten.js';
import { BILDER, NACHWEIS } from './bilder.js';

export const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const jetzt = () => new Date();
export const heimspiele = () => { const j = jetzt(); const h = SPIELE.filter((s) => s.heim && new Date(s.zeit) > j); return h.length ? h : SPIELE.filter((s) => s.heim); };
const kommende = () => { const j = jetzt(); const k = SPIELE.filter((s) => new Date(s.zeit) > j); return k.length ? k : SPIELE; };
const bild = (k, alt, klasse = '') => `<img class="${klasse}" src="${BILDER[k]}" alt="${esc(alt)}">`;
const quelle = '<span class="bq">Foto: <a href="#/bildnachweis">Sandro Halank, CC BY-SA 4.0</a></span>';

function spielzeile(s) {
  const d = datum(s.zeit), g = team(s.gegner);
  return `<li class="spiel ${s.heim ? 'heim' : 'ausw'}">
    <time datetime="${s.zeit}"><b>${d.tag}</b><span>${d.wt}, ${d.monat}</span></time>
    <div class="paarung"><strong>${s.heim ? `<i>gegen</i> ${esc(g.name)}` : `<i>bei</i> ${esc(g.name)}`}</strong><span>${d.uhr} Uhr${s.liga !== 'PENNY DEL' ? ` · ${esc(s.liga)}` : ''}${s.paket ? ` · mit ${esc(s.paket)}` : ''}</span></div>
    ${s.heim ? `<a class="knopf" href="#/tickets/${s.id}" aria-label="Tickets gegen ${esc(g.name)} am ${datum(s.zeit, true)}">Plätze wählen</a>` : '<span class="ort">Auswärts</span>'}</li>`;
}
const tabelle = (n) => `<div class="tabrahmen"><table class="tabelle"><caption>PENNY DEL, Stand nach dem 23.12.2026</caption><thead><tr><th scope="col">Platz</th><th scope="col">Team</th><th scope="col">Spiele</th><th scope="col">Tore</th><th scope="col">Punkte</th></tr></thead><tbody>${TABELLE.slice(0, n).map((t, i) => `<tr${t[0] === 'Eisbären Berlin' ? ' class="wir"' : ''}><td>${i + 1}</td><th scope="row">${t[0]}</th><td>${t[1]}</td><td>${t[2]}</td><td><b>${t[3]}</b></td></tr>`).join('')}</tbody></table></div>`;

const KREFELD = 'Krefeld, 3:2 am 13.12.2026', KOELN = 'Köln, 1:4 am 06.12.2026';
export const ALBUM = [
  ['b088', 'Markus Vikingstad im Zweikampf mit C. J. Suess', KREFELD],
  ['b105', 'Leonhard Pföderl vor dem Krefelder Tor', KREFELD],
  ['h058', 'Andreas Eder und Carlos Händel kämpfen um den Puck', KOELN],
  ['b086', 'Eric Hördler und Mick Köhler vor dem Krefelder Tor', KREFELD],
  ['k121', 'Korbinian Geibel erkämpft den Puck vor dem eigenen Tor', KREFELD],
  ['h083', 'Felix Brückmann sichert den Schuss von Manuel Wiederer', KOELN],
  ['h077', 'Liam Kirk vor Jonas Neffin im eigenen Drittel', KOELN],
  ['b102', 'Andreas Eder und Max Gildon vor dem Krefelder Tor', KREFELD],
  ['k114', 'Frederik Tiffels zwischen zwei Krefeldern', KREFELD],
  ['b103', 'Gabriel Fontaine umringt von drei Krefeldern', KREFELD],
].filter(([k]) => BILDER[k]).slice(0, 7);
const album = () => `<section class="breit abstand"><h2>${ALBUM.some((a) => a[2] === KOELN) ? 'Bilder der letzten Heimspiele' : 'Bilder vom 3:2 gegen Krefeld'}</h2><ul class="album">${ALBUM.map(([k, t, w], i) => `<li><button data-foto="${i}" aria-label="Foto vergrößern: ${esc(t)}">${bild(k, '')}<span><b>${esc(t)}</b>gegen ${esc(w)}</span></button></li>`).join('')}</ul>${quelle}</section>`;
const kurve = (s) => { const k = ['c412', 'c426', 'w058'].find((x) => BILDER[x]); return !k ? '' : `<section class="kurve">${bild(k, { c412: 'Choreografie der Hartmut-Nickel-Kurve beim Halbfinale gegen Köln', c426: 'Choreografie der Eisbären-Fans beim Finale gegen Mannheim', w058: 'Choreografie der Eisbären-Fans beim Winter Game in Dresden' }[k])}<div class="breit"><h2>Die Kurve steht. Du auch?</h2><p>${{ c412: 'Choreografie zum Play-off-Halbfinale gegen Köln am 12. April 2026.', c426: 'Choreografie zum zweiten Finalspiel gegen Mannheim am 26. April 2026.', w058: 'Choreografie zum Winter Game in Dresden am 10. Januar 2026.' }[k]}</p><a class="knopf hellknopf" href="#/tickets/${s.id}">Stehplatz ab ${euro(PK[7].preis[0])}</a></div><span class="bq hell">Foto: <a href="#/bildnachweis">Sandro Halank, CC BY-SA 4.0</a></span></section>`; };

export const start = () => {
  const s = heimspiele()[0], g = team(s.gegner);
  return `<section class="held">${bild('b092', 'Leonhard Pföderl mit der Nummer 93 zieht vor dem Krefelder Tor ab', 'heldbild')}
    <div class="breit heldtext">
      <h1>Zwölfmal Meister. Und hungrig.</h1>
      <div class="naechstes">
        <p class="wann">${datum(s.zeit, true)}</p>
        <p class="wer">gegen ${esc(g.name)}</p>
        <div class="reihe"><a class="knopf rot riesig" href="#/tickets/${s.id}">Plätze wählen</a><span>ab ${euro(PK[7].preis[0])} in der Uber Arena</span></div>
      </div>
    </div><span class="bq hell">Foto: <a href="#/bildnachweis">Sandro Halank, CC BY-SA 4.0</a></span></section>
  <section class="breit zwei abstand">
    <div><h2>Die nächsten Spiele</h2><ol class="spiele">${kommende().slice(0, 6).map(spielzeile).join('')}</ol><a class="mehr" href="#/spiele">Ganzer Spielplan</a></div>
    <aside><h2>Tabelle</h2>${tabelle(6)}<a class="mehr" href="#/spiele">Alle 14 Teams</a></aside>
  </section>
  <section class="arenateaser"><a href="#/tickets/${s.id}" aria-label="3D-Platzwahl öffnen">${bild('arena3d', '3D-Modell der Uber Arena mit Eisfläche, Rängen und Videowürfel')}
    <div class="breit"><h2>Setz dich, bevor du kaufst.</h2><p>Flieg durch die Arena, tippe auf einen Block und sieh das Eis genau von deinem Platz aus.</p><span class="knopf hellknopf">Arena in 3D öffnen</span></div></a></section>
  <section class="breit abstand"><h2>Neues vom Eis</h2><div class="news">${NEWS.map((n, i) => `<article class="${i ? '' : 'gross'}"><a href="${n.u}" rel="noopener">${bild(n.b, n.alt)}<div><time>${n.d}</time><h3>${esc(n.t)}</h3><p>${esc(n.x)}</p></div></a></article>`).join('')}</div>${quelle}<p class="klein">Die Bilder zeigen das Heimspiel gegen Krefeld am 13.12.2026.</p></section>
  ${kurve(s)}${album()}
  ${GESICHTER.length < 4 ? '' : `<section class="breit abstand teamstreifen"><div class="kopfzeile"><h2>Gesichter der Mannschaft</h2><a class="mehr" href="#/team">Ganzer Kader</a></div><div class="gesichter">${GESICHTER.slice(0, 4).map(gesicht).join('')}</div>${quelle}</section>`}`;
};
const GESICHTER = [['p93', 93, 'Leonhard Pföderl', 'Sturm'], ['p18', 18, 'Jonas Müller', 'Abwehr'], ['p43', 43, 'Andreas Eder', 'Sturm'], ['p77', 77, 'Eric Hördler', 'Sturm'], ['p40', 40, 'Korbinian Geibel', 'Abwehr'], ['p83', 83, 'Moritz Kretzschmar', 'Abwehr'], ['p73', 73, 'Lennart Neiße', 'Tor']].filter(([k]) => BILDER[k]);
const gesicht = ([k, n, name, pos]) => `<figure>${bild(k, `${name}, Porträt vom Empfang im Mai 2026`)}<figcaption><b>${n}</b><span>${name}<small>${pos}</small></span></figcaption></figure>`;

export const spiele = () => `<section class="breit abstand seite"><h1>Spiele</h1>
  <div class="filter" role="group" aria-label="Spielplan filtern"><button aria-pressed="true" data-f="alle">Alle</button><button aria-pressed="false" data-f="heim">Nur Heimspiele</button></div>
  <div class="zwei"><div><ol class="spiele" id="liste">${kommende().map(spielzeile).join('')}</ol><p class="klein">Quelle: Spielplan auf eisbaeren.de, Stand ${STAND}. Für das Spiel gegen München am 10.01. nennen Verein und Ticketshop 16:30 Uhr, die Ligaseite 14:00 Uhr.</p></div><aside><h2>Tabelle</h2>${tabelle(14)}</aside></div></section>`;

export const teamSeite = () => `<section class="breit abstand seite"><h1>Team 2026/27</h1><div class="gesichter viele">${GESICHTER.map(gesicht).join('')}</div>${quelle}
  <div class="kader">${Object.entries(KADER).map(([p, l]) => `<div><h2>${p}</h2><ul>${l.map(([n, name, r]) => `<li><b>${n}</b><span>${name}${r ? `<small>${r}</small>` : ''}</span></li>`).join('')}</ul></div>`).join('')}</div>
  <figure class="breitbild">${bild('b104', 'Gabriel Fontaine am Puck vor dem eigenen Tor, Jonas Neffin hält')}</figure>${quelle}
  <p class="klein">Kader laut eisbaeren.de, Stand ${STAND}. Die Porträts zeigen Spieler beim Meister-Empfang am 6. Mai 2026.</p></section>`;

export const arenaSeite = () => `<section class="arenakopf">${BILDER.aussen ? bild('aussen', 'Uber Arena, Außenansicht vom Uber Platz') : bild('arena3d', '3D-Modell der Uber Arena')}${BILDER.aussen ? '<span class="bq hell">Foto: <a href="#/bildnachweis">Sandro Halank, CC BY-SA 4.0</a></span>' : ''}</section>
  <section class="breit abstand seite"><h1>Uber Arena</h1><p class="lead">14.200 Fans passen beim Eishockey hinein. In der Hartmut-Nickel-Kurve wird gestanden, an der Haupttribüne sitzt du direkt über den Spielerbänken.</p>
  <div class="infos">
    <div><h2>Anreise</h2><p>Uber Platz 1, 10243 Berlin</p><p><b>Warschauer Straße:</b> rund 3 Minuten zu Fuß. S3, S5, S7, S75, S9, U1, Tram M10 und M13.</p><p><b>Ostbahnhof:</b> rund 6 Minuten zu Fuß. S-Bahn, Regionalzüge und ICE.</p><p><b>Auto:</b> Parkhaus East Side Mall über die Tamara-Danz-Straße, kostenpflichtig.</p></div>
    <div><h2>Einlass</h2><p>Die Türen öffnen 90 Minuten vor Spielbeginn.</p><p>Taschen nur bis Größe DIN A4. Eigenes Essen und Trinken bleibt draußen.</p><p>Bezahlt wird mit Karte, nicht bar.</p></div>
    <div><h2>Barrierefrei</h2><p>Rollstuhlplätze bucht der Verein persönlich: <a href="tel:+493097184040">030 97 18 40 40</a>.</p><p>Eine eingetragene Begleitperson kann ein ermäßigtes Ticket kaufen.</p></div>
    <div><h2>Gästefans</h2><p>Euer Block ist die 412 im Oberrang, mit freier Platzwahl.</p></div>
  </div>
  <div class="bildpaar">${BILDER.c426 ? `<figure>${bild('c426', 'Choreografie der Fans beim Finale gegen Mannheim am 26. April 2026')}</figure>` : ''}${BILDER.innen1 ? `<figure>${bild('innen1', 'Blick in die volle Arena bei einem Eisbären-Heimspiel')}</figure>` : ''}<figure>${bild('b098', 'Eisbären-Angriff vor dem Krefelder Tor')}</figure></div>${quelle}
  <a class="knopf rot riesig" href="#/tickets">Plätze wählen</a></section>`;

export const impressum = () => `<section class="breit abstand seite text"><h1>Impressum</h1><p>Dies ist ein Gestaltungskonzept und kein Angebot des Vereins. Vor einer Veröffentlichung trägt der Betreiber hier seine Angaben nach § 5 DDG ein:</p><ul><li>[Firmierung mit Rechtsform]</li><li>[ladungsfähige Anschrift]</li><li>[Vertretungsberechtigte]</li><li>[Telefon und E-Mail]</li><li>[Registergericht und Registernummer]</li><li>[USt-IdNr.]</li><li>[Verantwortlich nach § 18 Abs. 2 MStV]</li></ul></section>`;
export const datenschutz = () => `<section class="breit abstand seite text"><h1>Datenschutz</h1><p>So arbeitet dieser Entwurf technisch:</p><ul><li>Keine Cookies, keine Statistik, keine eingebetteten Dienste.</li><li>Schriften, Bilder und die 3D-Arena liegen in der Seite selbst.</li><li>Eingaben in der Buchung bleiben im Arbeitsspeicher deines Browsers. Sie werden nicht gesendet und sind nach dem Neuladen weg.</li><li>Kartendaten werden nirgends abgefragt.</li></ul><p>Für den Echtbetrieb ergänzt der Betreiber: [Verantwortlicher], [Hosting und Logdaten], [Ticketsystem und Zahlungsanbieter], [Betroffenenrechte und Aufsichtsbehörde].</p></section>`;
export const bildnachweis = () => `<section class="breit abstand seite text"><h1>Bildnachweis</h1><p>Alle Fotos stammen von Sandro Halank, Wikimedia Commons, Lizenz <a href="https://creativecommons.org/licenses/by-sa/4.0/deed.de" rel="noopener license">CC BY-SA 4.0</a>. Sie wurden verkleinert und teils beschnitten. Die Arena-Ansicht in 3D ist ein eigenes Modell.</p><ul class="nachweis">${NACHWEIS.map((n) => `<li><a href="${n.seite}" rel="noopener">${esc(n.datei)}</a></li>`).join('')}</ul></section>`;
