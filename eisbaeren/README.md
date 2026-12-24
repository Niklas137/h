# Eisbären Berlin, Website-Konzept mit 3D-Platzwahl

Nicht offiziell, nicht vom Verein beauftragt, kein echter Ticketverkauf. `dist/index.html` direkt im Browser öffnen, es braucht keinen Server und kein Internet.

```
npm ci
npm run build      # erzeugt dist/index.html
node werkzeuge/massplan.mjs   # nach Änderungen am 3D-Modell: zeichnet massplan.pdf und bilder/schnitt.webp, danach noch einmal bauen
npm test           # Klickwege in Chromium (Playwright nötig), einzeln: node pruefung/pruefen.mjs sitzplan|seiten|kauf|mobil|platz|regeln|einbettung
```

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/daten.js` | Spielplan, Tabelle, Kader, News, Preise |
| `src/arena-plan.js` | 51 Blöcke, Lage und Höhe jeder Reihe, Platzzahl, simulierte Belegung |
| `src/sitz-daten.js` | Reihen, Gänge und Platznummern, erzeugt von `werkzeuge/sitzplan.py` |
| `src/plan.js` | Sitzplan von oben: Blockplan mit einem Punkt je Platz, Reihen eines Blocks |
| `src/schnitt.js` | Schnitt durch die Halle mit Maßen, für die Arena-Seite und den Maßplan |
| `src/adresse.js` | Adresse der Ansicht im Hash, Ersatz dafür in eingebetteten Vorschauen |
| `src/arena3d.js` | Szene, Kamerafahrten, Auswahl (three.js) |
| `src/3d/` | `tribuene` Ränge und Treppen, `innen` Umlauf, Suiten, Logen, LED-Band, Banner, `dach` Tragwerk und Decke, `wuerfel` Videowürfel, `eis` Eis, Bande, Tore, `publikum`, `suite`, `huelle` Gebäude, `aussen` Uber Platz, `nacht` Material für draußen, `bild` Nachbearbeitung, `grund` Hilfen |
| `src/platz-daten.js`, `texturen/` | aus Geodaten erzeugt, nicht von Hand ändern |
| `src/buchung.js` | Platzwahl, Warenkorb, Kasse, Demo-Tickets |
| `src/seiten.js`, `src/stil.css`, `src/app.js` | Seiten, Gestaltung, Navigation |
| `bilder/` | Fotos mit `nachweis.json` |
| `werkzeuge/geodaten.py` | lädt Gebäude und Luftbild, schreibt `platz-daten.js`, `platz.webp`, `umgebung.webp` |
| `werkzeuge/sitzplan.py` | wertet einen Saalplan aus und schreibt `sitz-daten.js` |
| `massplan.pdf` | Maßplan aus dem Modell, sechs Blätter A3: Sitzplan, Längsschnitt mit Videowürfel und Bannern, Querschnitte, Eis mit Werbeflächen, Decke, alle Blöcke mit Reihen und Platznummern |
| `werkzeuge/massplan.mjs` | zeichnet den Maßplan und das Bild für den Schnitt auf der Arena-Seite aus der gebauten Seite |
| `werkzeuge/figuren.mjs` | schreibt `figuren.bin` (Zuschauer, frei modelliert) |
| `pruefung/vorschau.mjs` | rendert `arena3d.png` und `platz3d.png` für die Startseite und die Arena-Seite |

Koordinaten: Ursprung Eismitte, `-x` Haupteingang und Uber Platz, `+x` Hartmut-Nickel-Kurve, `-z` Spielerbänke, `+z` Warschauer Straße, `y = 0` Straße (36,8 m NHN), Einheit Meter.

## Wie genau ist die Arena?

Stand 24.12.2026.

### Sitzplan

Beim Eishockey passen 14.200 Menschen hinein, davon 12.400 auf Sitzplätze ([Wikipedia](https://de.wikipedia.org/wiki/Uber_Arena), [Eisbären](https://www.eisbaeren.de/tickets/uber-arena)). Im Modell steht jeder Platz einzeln:

| Bereich | Plätze |
|---|---|
| Unterrang, 24 Blöcke | 6.559 |
| Oberrang, 21 Blöcke | 4.513 |
| 55 Suiten zu 18 Plätzen | 990 |
| 4 Event-Suiten zu 36 Plätzen | 144 |
| 8 Logen zu 11 Plätzen | 88 |
| Presse über 418 und 419 | 106 |
| **Sitzplätze** | **12.400** |
| Hartmut-Nickel-Kurve, 6 Stehblöcke | 1.800 |
| **Gesamt** | **14.200** |

- Reihen, Gänge, Mundlöcher und Platznummern stammen aus einem [Saalplan von CTS Eventim](https://www.funke-ticket.de/downloads/saalplan/v1991_saalplanberlin.pdf) für ein Konzert am 28.01.2017. Der Plan selbst liegt nicht im Repo.
- Für Eishockey umgebaut: Zusatzreihen auf der Eisfläche entfernt, erste Reihen hinter Spielerbänken und Strafbänken gekürzt. Die Blöcke 210 bis 214 fehlen im Konzertplan und sind hier das Spiegelbild der Seite am Haupteingang.
- Stehplätze: 1.800 laut [Arena](https://www.uber-arena.de/die-arena/daten-fakten), gleichmäßig auf die Flächen des Blockplans verteilt. 211 bis 213 führt die Preisliste als Stehplätze. Hier zählen sie als Sitzplätze mit freier Platzwahl, weil sonst die 12.400 nicht aufgehen.
- Suiten, Logen und Presse: Zahl der Räume von der Arena, Plätze je Raum nach Fotos. Die Presse ist der Rest bis 12.400.
- Gegenprobe: 30 Plätze, die Besucher öffentlich mit Block, Reihe und Platz genannt haben ([aviewfrommyseat](https://seatingview.aviewfrommyseat.com/venue/mercedes-benz+arena+%28berlin%29/seating/hockey), [Einblick von meinem Sitzplatz](https://einblickvonmeinemsitzplatz.de/veranstaltungsort/Uber+arena/102)), gibt es im Modell alle. Das beweist nicht, dass jede Nummer stimmt.

### Maße

Höhen über dem Eis, aus Fotos mit zurückgerechneter Kamera, auf etwa 0,3 bis 0,4 m genau. Reihentiefen aus dem Saalplan.

| Teil | Maß im Modell |
|---|---|
| Eis | 60 × 30 m, Eckradius 8,5 m |
| Bande | 1,09 m, mit GASAG-Leiste 1,24 m. Glas bis 2,67 m an den Spielerbänken, 2,88 m gegenüber, 3,46 m in den Kurven |
| Unterrang | Reihe 1 auf 0,55 m, Reihe 23 auf 7,92 m, Reihentiefe 0,87 m |
| Umlauf mit Reihe 24 | 8,30 m |
| LED-Band | 10,80 bis 11,45 m, Umfang 299 m (Hersteller: [298 m](https://trisonworld.com/de/projekte/uber-arena), [300 m](https://invidis.de/2024/10/samsung-neue-leds-fuer-die-uber-arena)) |
| Suiten | 11,5 bis 14,4 m |
| Oberrang | Reihe 1 auf 15,35 m, 0,58 m je Reihe, 12 bis 17 Reihen, Reihentiefe 0,84 m |
| Videowürfel | achtseitig, 12,6 m breit, 11,83 bis 15,86 m; LED-Ring 36 m Umfang, 10,6 bis 11,6 m |
| Traversen | Unterkante 17,3 m |
| Meisterbanner | Unterkante 19,6 m, 1,85 m breit, Abstand 3,12 m |
| Binder über der Kurve | 18,3 bis 22,9 m |
| Decke | 24,55 m an der Vorderkante, Dachstahl 27,3 m |

### Vermessen

- Gebäude, Nachbarhäuser, Gelände: [LoD2-Gebäudemodell](https://gdi.berlin.de/data/a_lod2/atom/LoD2_394_5818.zip) und [Digitales Oberflächenmodell 2026](https://gdi.berlin.de/data/bdom/atom/394_5818.zip) des Landes Berlin. Bodenbild, Schirme, Bäume, Pavillon: Luftbild TrueDOP 2024. Alles [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0).
- Brunnenfeld mit 96 Düsen, acht Medientürme und die Bildschirmwand am Kino: aus Luftbild und Fotos ausgemessen.
- Ränge, LED-Band, Suitenring, Videowürfel, Decke und Banner: aus zwei Spielfotos (November 2023, Oktober 2026) und vier Aufbaufotos zurückgerechnet.
- Verglasung, Strafbänke, Türen, Tore, Enden der Spielerbänke: aus einem Vereinsfoto vom Oktober 2026, auf etwa 0,2 m. Das Modell hat 130 Scheiben, die Arena nennt ca. 172.
- Ecke der Kurve über Block 214 mit Kabinen, Säulen, Lichtstreifen, Rückennummern und Fanclubtuch: aus beiden Spielfotos, die auf dem Ring auf etwa 1 m übereinstimmen.
- Helligkeit von Eis, Rängen und Bannern: am Vereinsfoto vom Oktober 2026 abgeglichen.

### Belegt

- Lage der Blöcke: [Blockplan der Uber Arena](https://www.uber-arena.de/die-arena/saalplaene) und [Saalplan der Eisbären](https://help.eisbaeren.de/hc/de/articles/14439997368605-Saalplan).
- Technik der Halle: [Daten und Fakten](https://www.uber-arena.de/die-arena/daten-fakten) (achtseitiger Würfel, ca. 27 t, acht Kettenzüge, LED-Band, Stehtribüne), [Suiten](https://www.uber-arena.de/corporate-events).
- Eisfläche, Linien, Kreise, Tore: [Regelbuch der DEL 2026/27, Regel 1](https://regelbuch.del-refs.de/web/2026-27/regel-1.html).
- Werbung auf dem Eis nach Fotos von Heimspielen im Oktober und Dezember 2026: LIQUI MOLY, magentafarbenes T, PENNY DEL, B·E·S·T, MASCOT WORKWEAR, Jeep, Autohaus König, LEONARDO Hotels, Uber Arena, NEUMANN.
- Werbung an der Bande: PENNY unten und an den Toren, GASAG auf der Kappe. Die LED-Bande wechselt alle 9 Sekunden: LIQUI MOLY, eine Reihe mit ZEMKE, Caravan-Park am Barnim und aohostels.com, Burgermeister, Uber App. Auf dem LED-Band oben läuft Uber Eats.
- Partner: [Liste des Vereins](https://www.eisbaeren.de/club/partner).
- Meisterjahre auf den Bannern laut eisbaeren.de. Lage von 2024 bis 2026 nach Foto.
- Preiskategorie je Block, Stehplätze, Gästeblock: [Dauerkarten-Preisliste 2025/26](https://www.eisbaeren.de/assets/doc/250120_PREISLISTE_2526_DK-NEU-b8c5b12987.pdf).
- Preis ab 19 €: [Uber Arena](https://www.uber-arena.de/en/teams/detail/eisbaeren-berlin). Premium ab 95 €, Kind 66,50 €: [Premium Seats](https://www.eisbaeren.de/tickets/premium-seat). Suite 169 €, vier Plätze, Essen und Getränke auf eigene Rechnung: [Executive Suite](https://www.eisbaeren.de/tickets/hospitality/executive-suite).
- [Spielplan](https://www.eisbaeren.de/spielplan-tabelle/spielplan), [Kader](https://www.eisbaeren.de/players), [Trainer](https://www.eisbaeren.de/team/trainer).

### Erschlossen, auf den Fotos nicht sicher lesbar

- Eisbären Strom, Kulturplakatierung, GASAG und Sparda-Bank auf dem Eis: nach Farbe, Form und Partnerliste. Drei Eckfelder sind nur verschwommen angedeutet.
- Drei Felder der Reihe mit ZEMKE auf der LED-Bande: Dort steht im Modell der Vereinsname.

### Angenommen

- Lage der Eismitte im Gebäude, auf etwa 2 m genau.
- Zwei der sechs Bilder auf der LED-Bande zeigen weitere Partnernamen. Reihenfolge und Abstände sind frei gewählt, ein Teil ist nur von der Partnerliste bekannt.
- Reihenfolge der älteren Meisterbanner, Zahl und Lage der Hallenlautsprecher, Traversen auf der Südseite (gespiegelt), rechte Hälfte des Kurvenbanners, Ecke der Kurve über Block 210 (gespiegelt).
- Alle übrigen Einzelpreise in `PK` (Beispielwerte) und die gesamte Belegung.
- Suite: Einrichtung nach Fotos der [Event Suites](https://www.eisbaeren.de/tickets/event-suite), Maße geschätzt. Von der Suite 334 liegt kein Foto vor, ihre Lage im Ring ist angenommen.
- Umlauf, Foyer und Treppenhäuser hinter dem Glas.

### Bewusst anders

- Keine Spieler auf dem Eis, auch nicht im Bild auf dem Videowürfel.
- Logos sind als Schrift nachgesetzt, Vereinswappen und Bildmarken fehlen.
- Der Partner Remexian (medizinisches Cannabis) ist nicht dargestellt.
- Die helle Scheibe, die 2023 unter dem Würfel hing, fehlt. Auf dem Foto von 2026 ist sie nicht zu sehen.
- Läden am Platz sind neutral beschriftet, Bilder der East Side Gallery nur angedeutet. Das Publikum ist frei modelliert, keine echten Personen.
- Der Stern auf dem Dach und der alte Schriftzug am Boden sind im Luftbild 2024 noch zu sehen und hier weggelassen. Ob sie heute noch da sind, ist nicht geprüft.

## Fotos ergänzen

Bild als `bilder/<schlüssel>.webp` ablegen, in `bilder/nachweis.json` Datei, Seite, Urheber (`von`), Lizenz und Lizenz-Adresse eintragen, neu bauen. Die Urheberzeile unter dem Bild und der Bildnachweis entstehen daraus. Schlüssel: `platz`, `spree`, `innen1` (Arena), `c426` (Kurve), `b…`, `k…` (Krefeld, 13.12.2026), `h…` (Köln, 06.12.2026), `p…` (Porträts, 06.05.2026).

## Vor einem echten Einsatz

1. Zustimmung des Vereins zu Name, Marke und Inhalten, ebenso der gezeigten Partner und der Arena.
2. Bildrechte: Die Fotos stehen unter freien Lizenzen (siehe Bildnachweis). Die Lizenz deckt das Urheberrecht, nicht die Persönlichkeitsrechte der Spieler oder Sponsorenmarken.
3. Ticketsystem anbinden (heute AXS): amtlicher Saalplan, Belegung, Preise, Reservierung. Preise und Verfügbarkeit müssen auf dem Server geprüft werden. Die Platzdaten hier sind aus einem fremden Saalplan abgeleitet. Vor einer Veröffentlichung Nutzungsrecht klären oder durch Daten der Arena ersetzen.
4. Zahlungsanbieter mit gehosteter Zahlungsseite anbinden.
5. Impressum, Datenschutz, AGB: Platzhalter in eckigen Klammern füllen und rechtlich prüfen lassen.
6. `noindex` in `src/index.html` entfernen.
