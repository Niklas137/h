# Eisbären Berlin, Website-Konzept mit 3D-Platzwahl

Nicht offiziell, nicht vom Verein beauftragt, kein echter Ticketverkauf. `dist/index.html` direkt im Browser öffnen, es braucht keinen Server und kein Internet.

```
npm ci
npm run build      # erzeugt dist/index.html
npm test           # Klickwege in Chromium (Playwright nötig), einzeln: node pruefung/pruefen.mjs seiten|kauf|mobil|platz|regeln
```

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/daten.js` | Spielplan, Tabelle, Kader, News, Preise |
| `src/arena-plan.js` | 51 Blöcke, Reihen, Plätze, simulierte Belegung |
| `src/arena3d.js` | Szene, Kamerafahrten, Auswahl (three.js) |
| `src/3d/` | `innen` Tribünen und Ränge, `eis` Eis, Bande, Tore, `publikum`, `suite`, `huelle` Gebäude, `aussen` Uber Platz, `nacht` Material für draußen, `bild` Nachbearbeitung, `grund` Hilfen |
| `src/platz-daten.js`, `texturen/` | aus Geodaten erzeugt, nicht von Hand ändern |
| `src/buchung.js` | Platzwahl, Warenkorb, Kasse, Demo-Tickets |
| `src/seiten.js`, `src/stil.css`, `src/app.js` | Seiten, Gestaltung, Navigation |
| `bilder/` | Fotos mit `nachweis.json` |
| `werkzeuge/geodaten.py` | lädt Gebäude und Luftbild, schreibt `platz-daten.js`, `platz.webp`, `umgebung.webp` |
| `werkzeuge/figuren.mjs` | schreibt `figuren.bin` (Zuschauer, frei modelliert) |
| `pruefung/vorschau.mjs` | rendert `arena3d.png` und `platz3d.png` für die Startseite und die Arena-Seite |

Koordinaten: Ursprung Eismitte, `-x` Haupteingang und Uber Platz, `+x` Hartmut-Nickel-Kurve, `-z` Spielerbänke, `+z` Warschauer Straße, `y = 0` Straße (36,8 m NHN), Einheit Meter.

## Wie genau ist die Arena?

Stand 24.12.2026.

**Vermessen**

- Gebäude, Nachbarhäuser, Gelände: [LoD2-Gebäudemodell](https://gdi.berlin.de/data/a_lod2/atom/LoD2_394_5818.zip) und [Digitales Oberflächenmodell 2026](https://gdi.berlin.de/data/bdom/atom/394_5818.zip) des Landes Berlin. Bodenbild, Schirme, Bäume, Pavillon: Luftbild TrueDOP 2024. Alles [Datenlizenz Deutschland Zero 2.0](https://www.govdata.de/dl-de/zero-2-0).
- Brunnenfeld mit 96 Düsen, acht Medientürme und die Bildschirmwand am Kino: aus Luftbild und Fotos ausgemessen.
- Unterrang an der Haupttribüne (Blöcke 205 bis 208), LED-Band, Suitenring, Videowürfel, Banner: aus Fotos zurückgerechnet.
- Verglasung der Bande, Strafbänke, Türen, Tore, Enden der Spielerbänke: aus einem Vereinsfoto vom Oktober 2026 zurückgerechnet, auf etwa 0,2 m. Scheiben an der Haupttribüne 3 m breit, in Kurven und hinter den Toren 1,5 m. 2023 waren sie noch schmaler und gleich breit.
- Ecke der Kurve über Block 214 mit Kabinen, Säulen, Lichtstreifen, Rückennummern und Fanclubtuch: aus zwei Fotos (November 2023, Oktober 2026), die auf dem Ring auf etwa 1 m übereinstimmen.
- Helligkeit von Eis, Rängen und Bannern: an demselben Vereinsfoto abgeglichen.

**Belegt**

- Lage der Blöcke: [Blockplan der Uber Arena](https://www.uber-arena.de/die-arena/saalplaene) und [Saalplan der Eisbären](https://help.eisbaeren.de/hc/de/articles/14439997368605-Saalplan).
- Eisfläche, Linien, Kreise, Tore: [Regelbuch der DEL 2026/27, Regel 1](https://regelbuch.del-refs.de/web/2026-27/regel-1.html).
- Werbung auf Eis und Bande nach Fotos von Heimspielen im Oktober und Dezember 2026: LIQUI MOLY, magentafarbenes T, PENNY DEL, B·E·S·T, MASCOT WORKWEAR, Jeep, Autohaus König, LEONARDO Hotels, Uber Arena, NEUMANN.
- Preiskategorie je Block, Stehplätze, Gästeblock: [Dauerkarten-Preisliste 2025/26](https://www.eisbaeren.de/assets/doc/250120_PREISLISTE_2526_DK-NEU-b8c5b12987.pdf).
- Preis ab 19 €: [Uber Arena](https://www.uber-arena.de/en/teams/detail/eisbaeren-berlin). Premium ab 95 €, Kind 66,50 €: [Premium Seats](https://www.eisbaeren.de/tickets/premium-seat). Suite 169 €, vier Plätze, Essen und Getränke auf eigene Rechnung: [Executive Suite](https://www.eisbaeren.de/tickets/hospitality/executive-suite).
- [Spielplan](https://www.eisbaeren.de/spielplan-tabelle/spielplan), [Kader](https://www.eisbaeren.de/players), [Trainer](https://www.eisbaeren.de/team/trainer).

**Erschlossen, auf den Fotos nicht sicher lesbar**

- Eisbären Strom, Kulturplakatierung, GASAG und Sparda-Bank auf dem Eis: nach Farbe, Form und Partnerliste des Vereins. Drei Eckflächen sind nur angedeutet.
- Reihenfolge der Jahreszahlen auf den Meisterbannern.

**Angenommen**

- Lage der Eismitte im Gebäude, auf etwa 2 m genau.
- Reihenzahl, Sitzzahl und Steigung der übrigen Blöcke: aus den Blockflächen gerechnet. Das Modell hat 13.204 Plätze, offiziell sind es beim Eishockey 14.200. Reihen- und Platznummern stimmen daher nicht mit echten Tickets überein.
- Alle übrigen Einzelpreise in `PK` (Beispielwerte) und die gesamte Belegung.
- Suite: Einrichtung nach Fotos der [Event Suites](https://www.eisbaeren.de/tickets/event-suite), Maße geschätzt. Von der Suite 334 liegt kein Foto vor, ihre Lage im Ring ist angenommen.
- Umlauf, Foyer und Treppenhäuser hinter dem Glas.
- Ecke der Kurve über Block 210 (gespiegelt) und die rechte Hälfte des Kurvenbanners. Neuere Fotos davon liegen nicht vor.

**Bewusst anders**

- Keine Spieler auf dem Eis.
- Logos sind als Schrift nachgesetzt, Vereinswappen und Bildmarken fehlen.
- Läden am Platz sind neutral beschriftet, Bilder der East Side Gallery nur angedeutet. Das Publikum ist frei modelliert, keine echten Personen.
- Der Stern auf dem Dach und der alte Schriftzug am Boden sind im Luftbild 2024 noch zu sehen und hier weggelassen. Ob sie heute noch da sind, ist nicht geprüft.

## Fotos ergänzen

Bild als `bilder/<schlüssel>.webp` ablegen, in `bilder/nachweis.json` Datei, Seite, Urheber (`von`), Lizenz und Lizenz-Adresse eintragen, neu bauen. Die Urheberzeile unter dem Bild und der Bildnachweis entstehen daraus. Schlüssel: `platz`, `spree`, `innen1` (Arena), `c426` (Kurve), `b…`, `k…` (Krefeld, 13.12.2026), `h…` (Köln, 06.12.2026), `p…` (Porträts, 06.05.2026).

## Vor einem echten Einsatz

1. Zustimmung des Vereins zu Name, Marke und Inhalten, ebenso der gezeigten Partner und der Arena.
2. Bildrechte: Die Fotos stehen unter freien Lizenzen (siehe Bildnachweis). Die Lizenz deckt das Urheberrecht, nicht die Persönlichkeitsrechte der Spieler oder Sponsorenmarken.
3. Ticketsystem anbinden (heute AXS): echter Saalplan mit Reihen- und Platznummern, Belegung, Preise, Reservierung. Preise und Verfügbarkeit müssen auf dem Server geprüft werden.
4. Zahlungsanbieter mit gehosteter Zahlungsseite anbinden.
5. Impressum, Datenschutz, AGB: Platzhalter in eckigen Klammern füllen und rechtlich prüfen lassen.
6. `noindex` in `src/index.html` entfernen.
