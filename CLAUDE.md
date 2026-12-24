# Hinweise für Claude Code

## Wocheneinkauf (Niklas)

Schreibt der Nutzer „Wocheneinkauf" (auch mit Zusatz wie „Geschäftsreise" oder „Kassenbon"),
den Skill `.claude/skills/wocheneinkauf/SKILL.md` ausführen. Daten, Preise, Gerichtepool und
Verlauf liegen unter `wocheneinkauf/`. Budget 60 € pro Woche ist fest, nicht nachfragen.

## Dokumentenprüfer

Schreibt der Nutzer „Dokumentenprüfer" oder „Prüftool" (auch „starten", „testen", „prüfen", „Übergabe"),
den Skill `.claude/skills/dokumentenpruefer/SKILL.md` ausführen. Die Web-App liegt unter
`dokumentenpruefer/` (FastAPI, Konten, PDF-Berichte), Anleitung in `dokumentenpruefer/README.md`,
Ablage und Entscheidungen in `.claude/skills/dokumentenpruefer/references/ablage.md`.
`app.py` im Stamm ist die alte Streamlit-App (Regeln in `normlogik_82079.json`) und bleibt als Rückfall.
Sie hat nichts mit dem Wocheneinkauf zu tun.

## SEO-Audit (FSH-Documentation)

Schreibt der Nutzer „SEO-Audit" (auch mit Lauf-Kennung wie „freitag-0730"), den Skill
`.claude/skills/seo-audit/SKILL.md` ausführen. Berichte, PDFs, Verlauf und Werkzeuge liegen
unter `seo-audit/`. Die Website ist aus der Umgebung meist nicht abrufbar; dann nur Suchindex.

## Website-Relaunch (statisch)

Die neue Website liegt unter `website/`: Inhalte als JSON in `website/inhalt/`, Bau mit
`python3 website/build.py --pruefen`, fertige Dateien in `website/dist/`. Anleitung, Hosting-Wege und
offene Entscheidungen stehen in `website/README.md`, die Livegang-Schritte in `website/livegang.md`.
Rechtstexte dort sind keine Rechtsberatung.

## Kader-Manager (KFK, Trikot-Animation)

Eigenständiges Web-Modul unter `kader-manager/` (HTML, CSS, JavaScript, JSON, kein Build): Kaderseite als
Kleiderstange mit Trikot-Animation nach Videoreferenz, Spielerkarte, Admin-Seite, optional `server.py` mit
tokengeschütztem Veröffentlichen. Anleitung, Datenmodell und Einbau in `kader-manager/README.md`; Status der
Prüfbefunde in `kader-manager/UMSETZUNG_Pruefbericht_2026-10-08.md`. Lokal starten: `cd kader-manager && python3 server.py`.

## Floorball Match (Spiel, eine Datei)

`floorball/floorball-match.html` (Three.js über CDN, kein Build): 5-gegen-5-Match (Module MATCH, PAD-MENÜ) plus
Penalty-Modus. Auftrag in `floorball/CLAUDE-CODE-AUFTRAG.md`, Stand und offene Punkte in
`floorball/PRUEFBERICHT_Match_2026-11-16.md`, automatische Prüfungen in `floorball/pruefung/`.
Lokal starten: `cd floorball && python3 -m http.server`. Steuerung nicht ohne Rückfrage ändern.

## Eisbären-Website (Konzept mit 3D-Platzwahl)

`eisbaeren/`: Gestaltungskonzept einer Vereinsseite mit Ticketbuchung in der 3D-Arena, kein offizielles Angebot, kein echter
Verkauf. Bau mit `cd eisbaeren && npm ci && npm run build`, Ergebnis ist die Einzeldatei `eisbaeren/dist/index.html`, Prüfung mit
`npm test`. Uber Arena und Uber Platz sind aus Geodaten und Fotos nachgebaut (`src/3d/`, `werkzeuge/geodaten.py`); was vermessen, belegt oder
angenommen ist, steht samt Quellen und offenen Punkten in `eisbaeren/README.md`. Nicht ohne Freigabe veröffentlichen.
