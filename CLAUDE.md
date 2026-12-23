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

## Floorball Penalty Showdown (Spiel)

Eigenständiges 3D-Spiel in einer Datei: `floorball-penalty/index.html` (Three.js per CDN, sonst prozedural; Ausnahme: alle Feldspieler (nicht die Torhüter) als realistisches Modell aus `floorball-penalty/modelle/spieler.glb`, gebaut mit `werkzeuge/mensch_bauen.py` in Blender aus MakeHuman-CC0-Daten und CMU-Motion-Capture, Schuss als Golfschwung CMU 64_08, Ballannahme als Putt-Haltung CMU 64_14, Torjubel CMU 142_09/79_69, Dribbelschritt CMU 06_13, Enttäuschung CMU 79_71, alle aus BVH; Finger mit je drei Gliedern aus dem MakeHuman-Standardskelett, Faust um den Schaft); `offline.html` mit eingebettetem Three.js, GLTF-Lader und Modell wird per `floorball-penalty/werkzeuge/offline_bauen.py` erzeugt. Regeln nach IFF Rules of the Game 2026.
Anleitung und bekannte Grenzen in `floorball-penalty/README.md`. Regeltests im Tuning-Panel (Taste T) oder per `window.__fps.Regeltests.ausfuehren()`.
Modi: Spiel 5 gegen 5 (Modul `Match`, mit Regeln/Strafen, Linienwechsel, Trainern mit Auszeit und Spielstatistik für Team, Spieler, Torhüter, Reihen und Trainer), Team B im um 180° gedrehten Koordinatensystem), Parcours (Vorbild war ein Werbe-Video), Penaltyschießen, Saison (Modul `Saison`) und Karriere (Modul `Karriere`, Transfers auf Kader-Kopien), Turnier (Penaltyschießen oder Spiel 5 gegen 5), Training (auch freies Training ohne Regeln).
Prüfskripte (Playwright, Chromium) unter `floorball-penalty/pruefung/`: `node floorball-penalty/pruefung/regression.js` (72 Prüfungen), `touch.js` (Gesten) und `pad.js` (Handy-Gamepad: fester Stick links, Knöpfe A/B/X/Y, LB/LT/RB/RT; Standard auf Touch-Geräten, umschaltbar in den Einstellungen).
