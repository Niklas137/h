# Eisbären Berlin, Website-Konzept mit 3D-Platzwahl

Nicht offiziell, nicht vom Verein beauftragt, kein echter Ticketverkauf. `dist/index.html` direkt im Browser öffnen, es braucht keinen Server und kein Internet.

```
npm ci
npm run build      # erzeugt dist/index.html
npm test           # Klickwege in Chromium (Playwright nötig)
```

## Aufbau

| Datei | Inhalt |
|---|---|
| `src/daten.js` | Spielplan, Tabelle, Kader, News, Preise |
| `src/arena-plan.js` | 51 Blöcke, Reihen, Plätze, simulierte Belegung |
| `src/arena3d.js` | 3D-Arena (three.js) |
| `src/buchung.js` | Platzwahl, Warenkorb, Kasse, Demo-Tickets |
| `src/seiten.js`, `src/stil.css`, `src/app.js` | Seiten, Gestaltung, Navigation |
| `bilder/` | Fotos mit `nachweis.json` |

## Fotos ergänzen

Bild als `bilder/<schlüssel>.webp` ablegen, Quelle in `bilder/nachweis.json` eintragen, neu bauen. Diese Schlüssel sind in `src/seiten.js` vorbereitet und erscheinen automatisch, sobald die Datei da ist: `aussen` (Arena außen), `innen1` (Arena innen), `c412`, `c426`, `w058` (Choreografien), `h058`, `h077`, `h083` (Köln, 06.12.2026), `k114`, `k121` (Krefeld), `p93`, `p40`, `p73` (Porträts).

## Was belegt ist

Stand 24.12.2026.

- Lage der Blöcke: abgegriffen aus dem [Eishockey-Blockplan der Uber Arena](https://www.uber-arena.de/die-arena/saalplaene) und dem [Saalplan der Eisbären](https://help.eisbaeren.de/hc/de/articles/14439997368605-Saalplan)
- Preiskategorie je Block, Stehplätze, Gästeblock: [Dauerkarten-Preisliste 2025/26](https://www.eisbaeren.de/assets/doc/250120_PREISLISTE_2526_DK-NEU-b8c5b12987.pdf)
- Preis ab 19 €: [Uber Arena](https://www.uber-arena.de/en/teams/detail/eisbaeren-berlin); Premium ab 95 €, Kind 66,50 €: [Premium Seats](https://www.eisbaeren.de/tickets/premium-seat); Suite 169 €: [Executive Suite](https://www.eisbaeren.de/tickets/hospitality/executive-suite)
- [Spielplan](https://www.eisbaeren.de/spielplan-tabelle/spielplan), [Kader](https://www.eisbaeren.de/players), [Trainer](https://www.eisbaeren.de/team/trainer)

## Was angenommen ist

- Alle übrigen Einzelpreise in `PK` (Beispielwerte) und die gesamte Belegung.
- Reihenzahl, Sitzzahl je Reihe, Höhen und Steigung: aus den Blockflächen gerechnet. Das Modell hat 11.669 Plätze, offiziell sind es 14.200. Reihen- und Platznummern stimmen daher nicht mit echten Tickets überein.
- Lage und Einrichtung der Executive Suite 334, Einrichtung der Arena.

## Vor einem echten Einsatz

1. Zustimmung des Vereins zu Name, Marke und Inhalten.
2. Bildrechte: Die Fotos stehen unter CC BY-SA 4.0 (Sandro Halank, Wikimedia Commons). Die Lizenz deckt das Urheberrecht, nicht die Persönlichkeitsrechte der Spieler oder Sponsorenmarken.
3. Ticketsystem anbinden (heute AXS): echte Belegung, Preise, Reservierung. Preise und Verfügbarkeit müssen auf dem Server geprüft werden.
4. Zahlungsanbieter mit gehosteter Zahlungsseite anbinden.
5. Impressum, Datenschutz, AGB: Platzhalter in eckigen Klammern füllen und rechtlich prüfen lassen.
6. `noindex` in `src/index.html` entfernen.
