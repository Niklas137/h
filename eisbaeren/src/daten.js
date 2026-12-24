// Alle Inhalte der Seite an einer Stelle. Stand der Fakten: 24.12.2026.
// Quellen und offene Punkte: siehe README.md

export const STAND = '24.12.2026';

const T = {
  augsburg: ['Augsburger Panther', 'AEV', '#1f7a4d'],
  krefeld: ['Krefeld Pinguine', 'KEV', '#e8c200'],
  frankfurt: ['Löwen Frankfurt', 'FRA', '#d08a1c'],
  schwenningen: ['Schwenninger Wild Wings', 'SWW', '#2b78c4'],
  muenchen: ['EHC Red Bull München', 'RBM', '#c81f3a'],
  mannheim: ['Adler Mannheim', 'MAN', '#2456a6'],
  koeln: ['Kölner Haie', 'KEC', '#d8252b'],
  straubing: ['Straubing Tigers', 'STR', '#3a8fd0'],
  bremerhaven: ['Fischtown Pinguins', 'BHV', '#cf2638'],
  wolfsburg: ['Grizzlys Wolfsburg', 'WOB', '#f07f1a'],
  ingolstadt: ['ERC Ingolstadt', 'ING', '#1d3f8a'],
  nuernberg: ['Nürnberg Ice Tigers', 'NIT', '#b5232f'],
  iserlohn: ['Iserlohn Roosters', 'IEC', '#26609c'],
};
export const team = (k) => ({ name: T[k][0], kurz: T[k][1], farbe: T[k][2] });

// Spielplan laut eisbaeren.de. suite: Executive Suite 334 geöffnet. paket: Ticketpaket des Vereins.
export const SPIELE = [
  ['2026-12-27T14:00', 'wolfsburg', 0],
  ['2026-12-29T19:30', 'augsburg', 1, { suite: 1 }],
  ['2027-01-02T20:00', 'krefeld', 1, { suite: 1 }],
  ['2027-01-05T19:30', 'frankfurt', 0],
  ['2027-01-08T19:30', 'schwenningen', 1, { paket: 'Kältebus-Paket' }],
  ['2027-01-10T16:30', 'muenchen', 1, { suite: 1, paket: 'Kältebus-Paket' }],
  ['2027-01-12T19:00', 'mannheim', 0],
  ['2027-01-14T19:30', 'koeln', 1],
  ['2027-01-17T14:00', 'mannheim', 1, { suite: 1, paket: 'Socken-Paket' }],
  ['2027-01-19T19:00', 'mannheim', 1, { liga: 'Champions Hockey League, Halbfinale' }],
  ['2027-01-22T19:30', 'straubing', 1, { paket: 'Socken-Paket' }],
  ['2027-01-24T14:00', 'bremerhaven', 0],
  ['2027-01-29T19:30', 'schwenningen', 0],
  ['2027-02-01T19:30', 'koeln', 0],
  ['2027-02-03T19:30', 'wolfsburg', 1, { paket: 'Socken-Paket' }],
  ['2027-02-05T19:30', 'ingolstadt', 0],
  ['2027-02-07T16:30', 'nuernberg', 0],
  ['2027-02-17T19:30', 'straubing', 0],
  ['2027-02-19T19:30', 'bremerhaven', 1],
  ['2027-02-21T19:00', 'mannheim', 0],
  ['2027-02-26T19:30', 'augsburg', 0],
  ['2027-02-28T16:30', 'iserlohn', 0],
  ['2027-03-02T19:30', 'frankfurt', 1],
  ['2027-03-05T19:30', 'krefeld', 0],
  ['2027-03-07T14:00', 'muenchen', 0],
].map(([zeit, gegner, heim, x = {}]) => ({
  id: zeit.slice(0, 10), zeit, gegner, heim: !!heim, liga: x.liga || 'PENNY DEL', suite: !!x.suite, paket: x.paket || null,
}));

// Platz, Team, Spiele, Tore, Punkte. Stand nach dem Spieltag 23.12.2026.
export const TABELLE = [
  ['EHC Red Bull München', 29, '99:74', 66], ['Eisbären Berlin', 29, '102:66', 57],
  ['Nürnberg Ice Tigers', 30, '101:72', 56], ['Adler Mannheim', 30, '99:84', 53],
  ['Augsburger Panther', 29, '96:90', 48], ['ERC Ingolstadt', 30, '97:98', 45],
  ['Straubing Tigers', 29, '85:83', 44], ['Fischtown Pinguins', 29, '77:78', 43],
  ['Kölner Haie', 30, '95:101', 41], ['Iserlohn Roosters', 29, '77:99', 37],
  ['Schwenninger Wild Wings', 31, '80:105', 37], ['Grizzlys Wolfsburg', 30, '78:95', 34],
  ['Krefeld Pinguine', 30, '76:91', 32], ['Löwen Frankfurt', 29, '64:90', 28],
];

export const KADER = {
  Tor: [[45, 'Jack LaFontaine'], [73, 'Lennart Neiße'], [75, 'Jonas Neffin']],
  Abwehr: [[4, 'Adam Smith'], [5, 'Mitch Reinke'], [6, 'Kai Wissmann'], [12, 'Eric Mik'], [18, 'Jonas Müller'],
    [40, 'Korbinian Geibel'], [44, 'Brandon Davidson'], [46, 'Gregor Stocker'], [83, 'Moritz Kretzschmar']],
  Sturm: [[8, 'Noel Saffran'], [9, 'Ty Ronning'], [10, 'Lean Bergmann'], [13, 'Riley Damiani'], [21, 'Manuel Wiederer'],
    [23, 'Rihards Griva'], [37, 'Markus Vikingstad'], [38, 'Yannick Veilleux'], [43, 'Andreas Eder'], [55, 'Jean-Luc Foudy'],
    [77, 'Eric Hördler'], [91, 'Tobias Krestan'], [93, 'Leonhard Pföderl'], [94, 'Liam Kirk'], [95, 'Frederik Tiffels'], [97, 'Gabriel Fontaine']],
  Trainer: [['', 'Éric Dubois', 'Cheftrainer'], ['', 'Dan Lambert', 'Associate Coach'], ['', 'Sebastian Elwing', 'Torwarttrainer']],
};

export const NEWS = [
  { d: '23.12.2026', t: 'Penaltysieg am Seilersee', x: '3:2 nach Penaltyschießen in Iserlohn: Die Eisbären gehen mit einem Auswärtssieg in die Feiertage.', u: 'https://www.eisbaeren.de/news/detail/penaltysieg-am-seilersee', b: 'b107', alt: 'Kai Wissmann vor dem Krefelder Tor' },
  { d: 'Dezember 2026', t: 'Historisches Halbfinale', x: 'In der Champions Hockey League steht Berlin unter den besten vier Teams. Am 19. Januar kommt Mannheim.', u: 'https://www.eisbaeren.de/news/detail/vorverkaufsstart-zum-chl-halbfinale', b: 'b094', alt: 'Frederik Tiffels im Laufduell hinter dem Tor' },
  { d: '8. und 10. Januar 2027', t: 'Kältebus-Aktionstage', x: 'Mit jedem Kältebus-Paket bekommst du einen Schlauchschal und spendest einen weiteren an die Berliner Stadtmission.', u: 'https://www.eisbaeren.de/news/detail/kaeltebus-aktionstage-am-8-10-januar-2027', b: 'b082', alt: 'Riley Damiani im Zweikampf an der Bande' },
];

// Preiskategorien. Blockzuordnung nach der Dauerkarten-Preisliste 2025/26 des Vereins.
// Belegt: ab 19 € (Uber Arena), Premium ab 95 € / Kind 66,50 €, Executive Suite 169 €.
// Alle übrigen Einzelpreise sind BEISPIELWERTE; Ermäßigung im Verhältnis der Dauerkartenpreise.
export const PK = {
  premium: { name: 'Premium', farbe: '#d9a441', preis: [95, null, 66.5], belegt: true },
  1: { name: 'Mitte Gegengerade', farbe: '#7f1d35', preis: [69, 65, 39] },
  2: { name: 'Gegengerade', farbe: '#b23a55', preis: [62, 57, 33] },
  3: { name: 'Seite', farbe: '#3f7fc4', preis: [49, 34, 23] },
  4: { name: 'Kurve unten', farbe: '#59b0d6', preis: [44, 30, 22] },
  5: { name: 'Oberrang Seite und 211 bis 213', farbe: '#7a86c9', preis: [35, 29, 16] },
  6: { name: 'Oberrang Kurve', farbe: '#5d9a8d', preis: [27, 24, 13] },
  7: { name: 'Stehplatz Fankurve', farbe: '#e0483e', preis: [19, 16, 9] },
  suite: { name: 'Executive Suite', farbe: '#d9a441', preis: [169, null, null], belegt: true },
};
export const TARIFE = [
  ['Vollzahler', ''],
  ['Ermäßigt', 'Rente ab 65, Schwerbehinderung ab 50 %, Arbeitssuche, Studium, Ausbildung. Nachweis am Einlass.'],
  ['Kind', '5 bis 16 Jahre. Bis 4 Jahre gibt es ein Freiticket am Schalter 4 oder 5.'],
];
export const MAX_TICKETS = 8;
export const HALTEZEIT_MIN = 10;

const F = 'Sandro Halank, Wikimedia Commons';
export const BILDNACHWEIS = {}; // wird aus bilder.json gefüllt
export const FOTOGRAF = F;

export const euro = (n) => n.toLocaleString('de-DE', { style: 'currency', currency: 'EUR' });
const WT = ['So', 'Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa'];
export function datum(z, lang) {
  const [d, u] = z.split('T'); const [j, m, t] = d.split('-').map(Number);
  const w = new Date(j, m - 1, t).getDay();
  const p = (n) => String(n).padStart(2, '0');
  return lang ? `${WT[w]}, ${p(t)}.${p(m)}.${j}, ${u} Uhr` : { wt: WT[w], tag: p(t), monat: ['Jan', 'Feb', 'Mär', 'Apr', 'Mai', 'Jun', 'Jul', 'Aug', 'Sep', 'Okt', 'Nov', 'Dez'][m - 1], uhr: u };
}
