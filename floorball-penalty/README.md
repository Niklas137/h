# Floorball Penalty Showdown

3D-Penaltyschießen im Floorball (Unihockey). Das ganze Spiel steckt in **einer Datei**: `index.html`.
Zum Starten die Datei doppelklicken. Three.js 0.160 wird vom CDN (jsdelivr) geladen, deshalb braucht `index.html` Internet; ohne Verbindung erscheint nach 20 s ein Hinweis.
**Ohne Internet:** `offline.html` öffnen. Sie ist bis auf das eingebettete Three.js r160 (MIT-Lizenz) identisch und wird mit `werkzeuge/offline_bauen.py` aus `index.html` erzeugt (Anleitung im Kopf des Skripts).
Alle anderen Inhalte (Geometrie, Texturen, Ton) entstehen prozedural im Browser.

## Bedienung

**Schütze**
- **Laufen**: W/A/S/D, Pfeiltasten, linker Gamepad-Stick oder auf dem Handy der Joystick in der linken Bildschirmhälfte. Ohne Eingabe läuft der Spieler selbst Richtung Ziel.
- **Zielen**: Maus oder Touchpad zeigt auf die Stelle im Tor (gelbes Fadenkreuz). Am Handy zielt der Finger in der rechten Hälfte, am Gamepad der rechte Stick.
- **Schuss**: Maustaste bzw. Finger **halten** lädt die Kraft, **loslassen** schießt. Das geht überall nach dem Anpfiff. Der Bogen am Fadenkreuz zeigt die Kraft, der weiße Kreis die Streuung (mehr Kraft = ungenauer), die gestrichelte Linie die Flugbahn. Kurz = Handgelenkschuss, mittel = Schlenzer, lang = Schlagschuss. Nach dem Schuss erscheint das Tempo in km/h.
- **Lupfer**: rechte Maustaste halten, Shift, oder beim Loslassen nach oben wischen.
- **Tricks beim Anlauf** (Tasten frei belegbar, am Handy die Knöpfe rechts):
  - **Täuschung** (Leertaste / Doppeltipp / B): Körpertäuschung, der Torhüter kann hineinfallen.
  - **Zieher** (Q / LB): der Ball wird mit gekippter Kelle quer vor dem Körper auf die andere Seite gezogen.
  - **Drehung** (E / RB): 360°-Drehung mit Ball, der Torhüter verliert kurz den Überblick.
  - **Zorro** (R / LT): der Ball wird auf die Kelle gehoben und getragen, der nächste Schuss geht aus der Luft.
  - Ein während eines Tricks gedrückter Trick wird kurz vorgemerkt und folgt direkt danach. Jeder Trick kann misslingen (abhängig vom Technik-Wert), dann verspringt der Ball.

**Torhüter**
- **Bewegen** im ganzen Torraum (4 × 5 m): W/A/S/D, Pfeile, linker Stick oder Joystick links. Ohne Eingabe stellt er sich selbst.
- **Parade**: Im richtigen Moment dorthin tippen oder klicken, wo der Ball ins Tor fliegt. Alternativ Richtung + Leertaste oder wischen.
- **Raus!**: Kommt der Schütze zu nah, auf den Ball tippen/klicken, F, LT oder (am Handy) den roten Knopf drücken. Der Torhüter springt dem Schützen entgegen. Berührt er den Ball, darf der Schütze nicht mehr nachschießen.
- In der Stufe **Einsteiger** läuft beim Schuss ein kurzes Zeitlupenfenster.

**Allgemein**: **T** oder ⚙ öffnet das Tuning (auch im Spiel), **C** oder 🎥 wechselt die Kamera, **Esc/P** oder ⏸ pausiert. Ein Tipp überspringt Intro und Wiederholung. Alle Tasten lassen sich unter *Einstellungen* frei belegen.

## Modi
- **Spiel 5 gegen 5**: echtes Floorballspiel mit fünf Feldspielern und einem Torhüter je Team, drei Drittel (1, 2, 3 oder 5 Minuten je Drittel, in der Teamwahl einstellbar).
  - Du steuerst einen Spieler von Team A; mit Ball schießt du wie beim Penalty (Maus zielt, halten = Kraft, loslassen = Schuss).
  - **Leertaste** (Touch: Knopf „Pass“, Gamepad: B): mit Ball passen zum Mitspieler in Lauf- bzw. Blickrichtung, ohne Ball kurz energisch zum Ball gehen (höhere Chance, ihn zu erobern).
  - **X** (Touch: „Wechsel“): Spieler wechseln. Bei Ballbesitz steuerst du automatisch den Ballführer, nach einem Pass den Empfänger.
  - **Assistenz**: Ohne Eingabe spielt die KI deinen Spieler nach 1,2 s weiter, bis du wieder lenkst, schießt oder passt.
  - **Spielerstatistik**: Tore, Vorlagen (letzter Passgeber, auch bei Direktschüssen), Plus-Minus (alle Spieler auf dem Feld, Tore in Überzahl zählen nicht), Schüsse, Eiszeit und Strafminuten je Spieler. Der Endstand zeigt die Tore mit Vorlage und die besten Scorer, die Saison führt eine Scorerliste (Punkte = Tore + Vorlagen, Plus-Minus nur aus selbst gespielten Spielen).
  - **Spielstatistik** (Endstand → „Statistik“ oder live im Pausenmenü), fünf Reiter:
    - *Team*: Schüsse, Schüsse aufs Tor, Chancenverwertung, Ballbesitz, Pässe und Passquote, Ballgewinne, Fouls, Strafminuten, Überzahltore, Freischläge, Penaltys.
    - *Spieler*: je Feldspieler Reihe, Tore, Vorlagen, Punkte, Plus-Minus, Schüsse, aufs Tor, Pässe (angekommen/gespielt), Ballgewinne/-verluste, Fouls, Strafminuten, Eiszeit.
    - *Torhüter*: Schüsse aufs Tor gegen, Gegentore, Paraden (= aufs Tor − Gegentore), Fangquote, gefangene Bälle, Abwürfe.
    - *Reihen*: je Reihe die 5 Feldspieler, Eiszeit (Spielerzeit ÷ 5), Tore und Schüsse für/gegen. Gezählt wird für die Reihe, die dabei die Mehrheit auf dem Feld stellt.
    - *Trainer*: Name (fest je Team), Stil, Linienwechsel, Auszeit.
    - Aufs Tor zählt ein Schuss, dessen Zielpunkt im Torrahmen liegt; jedes Tor zählt als Schuss aufs Tor.
  - **Trainer**: Stil aus Angriff gegen Torhüter (offensiv: höher freilaufen, enger decken; defensiv: tiefer, mehr Abstand). Eine Auszeit je Spiel (+30 % Energie): die KI nimmt sie bei 1–2 Toren Rückstand in der zweiten Hälfte des letzten Drittels, du über das Pausenmenü; sie wirkt bei der nächsten Unterbrechung.
  - **Vorteil und Penalty**: Behält das gefoulte Team den Ball, läuft das Spiel weiter (Vorteil). Geht der Ball binnen 2,5 s verloren, gibt es doch den Freischlag. Schwere Fouls werden dann angezeigt (⚑) und bei der nächsten Unterbrechung als 2 Minuten ausgesprochen; ein Tor des gefoulten Teams lässt die zuletzt angezeigte Strafe entfallen (IFF 602). Wird der Ballführer bei klarer Torchance gefoult (nah am Tor, kein weiterer Verteidiger dazwischen), gibt es einen Penalty im Spiel: Er startet mit Ball 5 m vor der Mittellinie Richtung Tor (IFF 2026), nur er und der Torhüter spielen, kein Nachschuss, und es gibt dafür keine zusätzliche Bankstrafe (IFF 603 Abs. 8). Der Torhüter kommt je nach Mut 1,1–2,1 m heraus, verkürzt den Winkel, weicht kontrolliert zurück und stürzt dem Schützen auch einmal entgegen.
  - **Linien und Ermüdung**: Jedes Team hat zwei Reihen. Die zweite Reihe wird fest aus dem Team erzeugt und ist etwas schwächer, gespeicherte Teams bleiben unverändert. Energie sinkt mit dem Tempo, müde Spieler werden langsamer. Ist die Linie müde oder lange auf dem Feld, wird fliegend gewechselt, sobald das eigene Team den Ball hat: Die Spieler laufen einzeln zur Wechselzone an der Bande. Bei Bully und Freischlag wechselt die ganze Linie sofort. Ersatzspieler stehen hinter der Bande, bestrafte Spieler an der Strafbank. Unterzahl bleibt beim Wechsel erhalten.
  - **Regeln und Strafen**: Stockschlag (Stochern von hinten, mit Ausfallschritt oder mit wenig Technik) und Stoßen (harter Zusammenstoß, vor allem gegen den Ballführer) werden gepfiffen. Es gibt einen Freischlag am Tatort, nie hinter der verlängerten Torlinie (dann vom Bullypunkt) und mindestens 3,5 m vom Torhüterraum entfernt, entlang der Linie von der Tormitte durch den Tatort (IFF 506); die Gegner halten 3 m Abstand, und ein Spieler des gefoulten Teams spielt ab. Schwere Fouls kosten 2 Minuten (an die Drittellänge angepasst, mindestens 20 s): Das Team spielt in Unterzahl, ein Gegentor beendet die Strafe. Laufende Strafen stehen in der Anzeige, alle Strafen im Endstand.
  - Regeln vereinfacht: Bully zu Beginn jedes Drittels und nach Toren, Einschlag für das andere Team, wenn der Ball die Bande verlässt, Feldspieler im Torhüterraum geben Freischlag für den Gegner (IFF 507 Abs. 8; die KI meidet den Raum), Torhüter fangen Bälle im Torhüterraum und werfen sie zu einem freien Mitspieler ab. Kein Abseits.
  - Unentschieden nach drei Dritteln: In Saison- und K.-o.-Spielen folgt eine Verlängerung mit halber Drittellänge (10 von 20 Minuten), das erste Tor entscheidet (IFF 203), danach das Penaltyschießen. Im freien Spiel startet der Knopf „Penaltyschießen“ ein Shootout mit denselben Teams.
  - Kamera schräg hinter deinem Spieler (C wechselt zur seitlichen Fernsehansicht). KI gegen KI zeigt die Fernsehansicht.
  - Laufstil: echter Laufrhythmus mit tempoabhängiger Schrittfrequenz (Trab etwa 3, Sprint etwa 4 Schritte pro Sekunde), Flugphase im Sprint, Abrollen von der Ferse über den Ballen, Becken senkt sich in der Standphase und dreht zum vorderen Bein. Vorlage beim Antritt, tiefer Sitz mit flachen Stoppschritten beim Bremsen, Innenlage in Kurven, im Sprint schmalere Spur. Standfüße gleiten nicht und behalten ihre Richtung, Beine kreuzen nicht, Landepunkte bleiben in Beinreichweite.
  - Ballannahme: Kommt ein Ball auf einen Spieler zu, öffnet er den Körper zum Ball, geht tief und bringt das Blatt offen an den ersten erreichbaren Punkt der Ballbahn. Beim Kontakt federt das Blatt mit dem Ball zurück (10–38 cm je nach Tempo, gleichmäßig gebremst, nie bis in den Körper), danach geht der Ball weich ins Dribbling über. Harte Bälle können je nach Technik vom Schläger springen.
  - **Direktschuss**: Kommt ein Pass, Maustaste gedrückt halten. Der Spieler holt ohne Ball aus, der Schlag startet so, dass er den ankommenden Ball trifft, und wird bis kurz vor dem Kontakt nachgeführt. Ist der Ball nicht am Blatt, geht der Schlag ins Leere. Direktschüsse sind etwas schneller, aber ungenauer. Die KI schießt in Schussposition je nach Technik ebenfalls direkt.
  - **Schusstäuschung**: Leertaste während des Ausholens. Das Blatt kommt zum Ball und stoppt, der Ball bleibt am Schläger. Weiter gedrückt halten, um gleich mit einem Teil der Kraft abzuziehen. Ein Torhüter, der anbeißt, geht in den Butterfly und braucht über eine Sekunde, um wieder hochzukommen. Gilt auch im Penaltyschießen und für die KI.
  - **Zweikampf**: Der Verteidiger stößt den Ball mit dem Blatt vom Schläger (Stocherstoß), der Ball ist dann frei und wer schneller ist, holt ihn. Der Ballführer schirmt ab: Ball auf die vom Gegner abgewandte Seite, Schulter hinein. Körperkontakt wirkt nach Masse (Größe und Statur), harte Zusammenstöße bringen kurz ins Straucheln, Seite an Seite lehnen sich Gegner gegeneinander. Keine Strafen.
  - **KI-Taktik**: Angreifer ohne Ball laufen sich frei (Punkt mit Abstand zu Gegnern, offener Passlinie und Raumgewinn), Passgeber meiden verstellte Linien. Nach einem Pass startet der Passgeber oft in die Tiefe, steht er frei, kommt der Ball direkt zurück (Doppelpass). Verteidiger decken Mann gegen Mann torseitig mit stabiler Zuteilung, gehen am Mann mit statt hineinzurennen, und alle Spieler ohne Ball weichen vorausschauend aus.
  - **Mimik**: Spieler zeigen Freude (Jubel, Tor des eigenen Teams), Frust (gehaltener Penalty, Gegentor) und Anstrengung (Ausholen, Schuss, Täuschung, Sprint). Technisch eine kleine Gesichtsmaske über dem gemalten Gesicht (eigene Texturen je Ausdruck, 256 px), die weich ein- und ausgeblendet wird. Der Haaransatz ist je Frisur weich gemalt.
  - **Kleidung**: Manche Spieler tragen einen langärmligen Unterzieher (schwarz, weiß oder in Teamfarbe), Lauftights unter der Hose oder eine Floorball-Schutzbrille. Wer was trägt, folgt fest aus Name und Nummer.
  - **Statur**: Jeder Spieler hat eine eigene Statur von schmal bis kräftig (Schultern, Brust, Arme, Oberschenkel, Waden, Nacken) über ein Morph-Ziel der geteilten Körpergeometrie, Größere sind im Schnitt etwas kräftiger.
  - Bewegungen: Pässe sind eine kurze Schlagbewegung von 0,15 s (Blatt zum Ball, dann verlässt der Ball die Kelle), Spieler ohne Ball stochern mit dem Schläger nach einem nahen, flachen Ball, Torhüter holen beim Abwurf sichtbar mit dem Arm aus. Feldspieler sind unterschiedlich groß (93–106 %), Arme und Beine passen sich an.
- **Parcours** (wie im Vorbild-Video, eine Werbung für ein Floorball-Handyspiel): drei Übungen und ein Schuss, auf Zeit und Punkte.
  1. **Slalom**: im Zickzack an den orangen Hütchen vorbei, die grünen Pfeile zeigen die Seite.
  2. **Volle Drehungen**: einmal ganz um jedes der zwei grünen Hütchen, die Punkte im Kreis füllen sich mit.
  3. **Durch die Tore**: durch zwei kleine blaue Tore.
  4. **Schuss**: erst jetzt ist der Schuss frei, vier Ziele hängen in den Torecken, ein Torhüter hält.
  - Wertung: Zeitbonus (35 s minus Zeit bis zum Schuss, mal 10), Tor +100, jedes getroffene Ziel +50, jeder Fehler −20 (Hütchen berührt, falsche Seite, ausgelassen, Tor verpasst). Der Bestwert wird gespeichert.
  - Ohne Eingabe bleibt der Spieler stehen, die Vorwärtsregel gilt hier nicht. Ausgelassene Übungen zählen als Fehler, nichts blockiert. Zeitlimit 60 s.
  - Kamera schräg von hinten oben mit Blick zum Tor, im Hochformat steiler und weiter. Der Boden ist im Parcours immer blau.
- **Penaltyschießen**: Hauptmenü → Penaltyschießen → Anpfiff (Zufallsgegner ist vorgewählt). Du schießt und hältst abwechselnd. „KI gegen KI“ lässt dich zuschauen.
- **Saison**: Liga mit allen Teams, jeder gegen jeden (wahlweise mit Rückrunde, Heimrecht getauscht). Eigene Spiele als Spiel 5 gegen 5 (spielen, zuschauen oder simulieren), die übrigen werden nach Teamstärke simuliert. Endet ein eigenes Spiel unentschieden, wird das Penaltyschießen gespielt oder simuliert, erst dann wird eingetragen (ein offenes Penaltyschießen bleibt in der Saison erhalten). Bei den übrigen Spielen wird es simuliert. Wertung: Sieg 3 Punkte, Sieg nach Verlängerung oder Penaltyschießen 2, Niederlage danach 1. Mit Tabelle, Spielplan, Scorerliste, Statistik (Torhüter-Rangliste, Schüsse aufs Tor je Team, dein Team mit Reihen aus den gespielten Spielen) und Meisterehrung, der Stand wird gespeichert.
- **Karriere** (Saison → Karriere starten): mehrere Saisons mit deinem Team auf Kopien aller Teams (gespeicherte Teams bleiben unverändert). Am Saisonende gibt es Preisgeld nach Platz (Meister mit Bonus), alle Spieler entwickeln sich (Torbeteiligungen geben Schwung). Im Transferfenster ist ein Transfer ein Tausch: Du gibst einen Spieler ab und holst einen anderen, Kosten = Wert des Neuen − 60 % des Abgegebenen (mindestens 10 T€). Die Konkurrenz wechselt ebenfalls, Verlauf und Titel werden mitgeschrieben.
- **Turnier**: 4 oder 8 Teams, Gruppenphase optional, danach K.-o. bis zum Finale. Spielart wählbar: Penaltyschießen oder Spiel 5 gegen 5. Im 4er-Gruppenplan hat jedes Team ein oder zwei Heimspiele. Im Spiel 5 gegen 5 darf ein Gruppenspiel unentschieden enden; im K.-o. entscheidet bei Gleichstand ein Penaltyschießen (spielen oder simulieren, im Spielplan „n. P.“). KI-Spiele lassen sich ansehen oder sofort simulieren. Mit Tabelle, Statistik (beim Spiel 5 gegen 5 eine Scorerliste) und Siegerehrung. Der Stand wird gespeichert, ältere Turniere laden als Penaltyschießen.
- **Hochformat auf dem Handy**: Ein Hinweis unten empfiehlt das Querformat. Er fängt keine Tipps ab, feste Fußknöpfe stehen darüber.
- **Heim und Gast**: Im Spiel 5 gegen 5 steuerst du immer dein Team, auch als Gast in Saison und Turnier. Das Ergebnis wird richtig herum eingetragen.
- **Training**: Schießen auf Zielscheiben (mit oder ohne Torhüter) oder Halten, ohne Wertung.
- **Freies Training** (Training → Freies Training): keine Regeln, kein Zeitlimit, keine Torhüterraum-Regel. Überall laufen, tricksen und schießen, so oft man will. Nach jedem Schuss zeigt eine kurze Meldung das Ergebnis, dann liegt der Ball wieder am Schläger. Bleibt der Ball liegen, kommt er nach 1,5 s zurück. Oben links zählen Schüsse, Tore, Paraden, Zielscheiben und der schnellste Schuss. Optional mit oder ohne Torhüter und mit den Parcours-Hütchen als Hindernisse (ohne Wertung).
- **Teams**: Editor mit Live-3D-Vorschau, Import und Export als JSON. Importierte Daten werden gesäubert (Farben, Wertebereiche, HTML wird maskiert).

## Grafik und Ton
- **Arena**: Tribünen mit Sitzschalen und Treppen, Wände, Decke mit Strahlern, LED-Laufband, Banner, Anzeigewürfel. Die Fanlager tragen die Farben der beiden Teams und jubeln getrennt.
- **Qualitätsstufen** (Einstellungen oder Tuning → Grafik):
  - *Niedrig*: direktes Zeichnen ohne Effekte, kleine Texturen, weniger Zuschauer.
  - *Mittel*: HDR-Bild mit Bloom und Kantenglättung (Vorgabe auf Mobilgeräten).
  - *Hoch*: zusätzlich Bodenspiegelung, stärkere Kantenglättung, volle Texturauflösung (Vorgabe am Rechner).
- **Dynamische Auflösung**: Fällt die Bildrate länger ab, sinkt die interne Auflösung schrittweise und steigt bei Reserve wieder.
- **Hallenboden**: Parkett oder blauer Kunststoffbelag.
- **Figuren**: Jeder Spieler hat ein festes Aussehen (Hautton, Frisur, Gesicht, Bart, Stirnband, Schuhe), abgeleitet aus Name und Nummer. Torhüter tragen Gittermaske, gesteppte Kleidung und Handschuhe.
- **Gesicht**: Der Kopf ist fein aufgelöst (rund 9.000 Ecken) und plastisch geformt: schmaler Nasenrücken, der zur Spitze ansteigt, Nasenflügel, Augenhöhlen mit vorgewölbtem Augapfel, Brauenbogen, Wangenknochen, Schläfen, Philtrum, Ober- und Unterlippe, Kinn. Die Ohren sind geformt (Muschel rund 5 mm tief, erhabener Rand), leicht nach hinten geneigt und abstehend. Die gemalten Züge (Augen, Brauen, Nasenlöcher, Mund, Bart) liegen auf diesem Relief, das Licht modelliert sie mit. Die Haarschale hat ihre Pole seitlich unter der Kopfhaut, ohne Wirbel auf dem Scheitel; Ärmel sind oben geschlossen.
- **Frisuren**: Das Haar trägt gekämmte, leicht gewellte Strähnen mit dunkleren Büschelfugen (Farb- und Relieftextur, 512 px) und einen anisotropen Glanzstreifen wie echtes Haar. Die Strähnen laufen von der Stirn über den Scheitel zum Hinterkopf, an den Rändern stehen kleine Büschel ab, und am Haaransatz läuft die Schale flach aus statt mit Stufe. Die Ohren bleiben auch bei Dutt und langem Nacken hautfarben.
- **Haltung und Griff** (nach Floorball-Technik): Knie gebeugt, Oberkörper vor, die Schulter der Blattseite tiefer; der Schläger liegt schräg (im Mittel rund 30° gegen die Senkrechte), die obere Hand sitzt tief am Körper. Die untere Hand greift je Aktion: Dribbeln etwa 28 cm, Pass und Täuschung 30–38 cm, Schuss 42 cm unter der oberen Hand, soweit der Arm reicht, und gleitet dabei am Schaft. Ohne Ball führt ein Spieler oft nur mit der oberen Hand, der freie Arm schwingt im Laufrhythmus mit. Im Stand stehen die Füße schulterbreit.
- **Hände und Trikot**: Die Finger sind einzeln geformt (drei Glieder, zur Spitze schmaler, betonte Knöchel, kleiner Finger dünner), der Handrücken ist flach, das Schweißband gerundet. Das Trikot hat einen Rundkragen mit kurzer Kerbe in der Zweitfarbe; die Ärmelkuppe liegt unter der Schulterlinie, sodass Schulter und Ärmel ohne Wulst ineinander übergehen. Die Hallenschuhe haben eine eigene Sohle (weiße Zwischensohle, Gummi-Laufsohle, rundum sichtbar, vorn mit Zehensprung), eine geschlossene Fersenkappe, einen hohen Schaft mit gepolstertem Knöchelrand und eine kräftige Zehenbox.
- **Bewegungsfluss**: Schläger drehen sich höchstens mit 30 rad/s, die Kelle folgt ohne Ball ihrem Ziel weich und bewegt sich beim Dribbeln höchstens mit 14 m/s relativ zum Körper (auch bei der Annahme schneller Bälle), beim Ausholen höchstens mit 35 m/s (kein Umschnappen, wenn ein Schuss abgebrochen wird), in allen anderen Haltungen außer Schuss und Tricks höchstens mit 20 m/s; beim Freischlag weichen die Gegner mit höchstens 6 m/s auf 3 m zurück, statt in einem Bild dorthin versetzt zu werden, der Schwungfuß ebenso, Schritte beginnen immer an der aktuellen Fußposition, und das Anlehnen im Zweikampf kippt nicht von einer Schulter auf die andere. Die Regression misst die Geschwindigkeit von Händen, Füßen, Kelle und Kopf Bild für Bild und schlägt bei Sprüngen an.
- **Ton**: vollständig synthetisch (Web Audio) mit Hallenakustik, Torhupe, Applaus und Publikum.
- Ohne Gleitkomma-Texturen im Browser schaltet das Spiel selbst auf direktes Zeichnen zurück.

## Tuning und Tests
Alle Werte in `Config` wirken sofort. Es gibt die Presets Arcade, Realistisch und Simulation, eigene Presets, JSON-Export/-Import und eine Debug-Ansicht (Ballvektor, Hitboxen, Reichweite, Heatmap, Physikwerte).
Die Regel-Einstellungen im Tuning umfassen zusätzlich **Penaltypunkt** (Standard 5 m, 0 = Mittelpunkt wie vor 2026) und **Zorro-Verbot beim Penalty**.

Der Knopf **„Regeltests ausführen“** prüft 13 Fälle: Stopp- und Rückwärtsregel, Nachschuss, Torlinie, Tunnelsicherheit, Shootout-Ende und Sudden Death. Die Tests laufen immer mit den Standardwerten, unabhängig vom gewählten Preset.

Im Ordner `pruefung/` liegen Prüfskripte für Playwright (Chromium):

```bash
node pruefung/regression.js
```

```bash
node pruefung/touch.js
```

`regression.js` prüft 71 Punkte (Regeltests, KI-Trefferquote, Kelle am Ball, Maus und Tastatur, Tricks, Torhüter, Parcours mit Testfahrer, freies Training, Spiel 5 gegen 5 bis zum Endstand, Laufstil (Fußgleiten, Beinreichweite, Knie, Kreuzen, Schrittfrequenz, Kurven- und Rücklage), Ballannahme (Blatt am Ball, Abfedern, Passquote), Schusstäuschung und Direktschuss als Mensch, Mimik, Statur und Kleidung, Zweikampf, KI-Taktik (Passlinien, Doppelpass, Manndeckung im Vergleich zur Formation), Regeln und Strafen, Linien und Ermüdung, Saison, Vorteil, verzögerte Strafe, Penalty im Spiel und Penaltyschießen nach unentschiedenem Saisonspiel, Spielerstatistik, Spielstatistik mit exakten Summenprüfungen, Trainer und Auszeit, Turnier 5 gegen 5 mit Seitentausch als Gast, Offline-Fassung ohne Netz, Regelwerk IFF 2026 (Verlängerung, Freischlag-Ort, Penaltypunkt, Zorro, verzögerte Strafe, Torhüterraum), Saison- und Turnierstatistik mit Heimrecht, Haltung und Bewegungsfluss (Stockneigung, Handabstand, Sprünge, X-Beine), Gesichtsrelief und Haarrichtung, Karriere, Turnier, Editor und Import, Tuning, HUD, Konsole). `touch.js` prüft Joystick, Zielen, Trick-Knöpfe und Parade auf einem emulierten Smartphone sowie im Hochformat, dass der Querformat-Hinweis die festen Fußknöpfe (z. B. „Turnier starten“) nicht verdeckt.

## Bekannte Grenzen
- `index.html` braucht Internet für Three.js (CDN). Ohne Verbindung `offline.html` verwenden; sie muss nach Änderungen an `index.html` neu erzeugt werden (die Regression prüft, dass beide gleich sind).
- Die Figuren sind prozedural: gehäuteter Körper, modellierter Kopf mit gemaltem Gesicht, Ausrüstung aus erzeugter Geometrie. Die Mimik ist eine kleine Gesichtsmaske über dem modellierten Gesicht; Augen und Mund sind gemalt, nicht als eigene Körper geformt. Die Finger umschließen immer den Schläger (Floorballspieler lassen ihn nie los) und sind deshalb nicht einzeln animiert; aus nächster Nähe bleibt der Look stilisiert.
- Zuschauer sind eine einfache, tausendfach instanzierte Sitzfigur ohne Gesicht (bewusst so, sonst sinkt die Bildrate). Die Torhüter-Trefferzonen sind Kapseln.
- Regeln nach IFF „Rules of the Game 2026“ (gültig ab 1. Juli 2026, geprüft am Regeltext und an den Spielregeln SPRGK 2026 von Floorball Deutschland): Feld 40 × 20 m, Tor 160 × 115 cm, Torraum 4 × 5 m, Torhüterraum 1 × 2,5 m. Penalty 5 m vor der Mittellinie Richtung Tor, ständige Bewegung zum Tor, kein Nachschuss nach Torhüter- oder Torkontakt, Zorro mit mehr als einem Richtungswechsel in der Luft verboten (beides im Tuning umschaltbar). Penaltyschießen nach Verlängerung: fünf verschiedene Schützen, danach abwechselnd bis zur Entscheidung. Der Schütze darf in den Torraum, nicht in den Torhüterraum (Fehlversuch). Der Zorro trägt den Ball unterhalb Kniehöhe (gemessen höchstens 0,31 m).
- Bewusste Vereinfachungen gegenüber dem Regelwerk: Der Torhüter bleibt im Torraum (er darf ihn laut Regel verlassen und gilt dann als Feldspieler ohne Schläger). Fouls gibt es nur als Stockschlag und Stoßen; Strafen nur als kleine Bankstrafe (2 Minuten), keine 2 + 2, 10 Minuten oder Matchstrafe. Kein Seitenwechsel im dritten Drittel.
- Das Spiel 5 gegen 5 ist vereinfacht: Fouls gibt es nur als Stockschlag und Stoßen, jede Strafe zählt als 2 Minuten und läuft im Spiel auf die gewählte Drittellänge verkürzt (bei 20-Minuten-Dritteln 2 Minuten, mindestens 20 Sekunden). Simulierte Spiele (Saison, Turnier) würfeln Tore, Vorlagen und Schüsse aufs Tor aus Angriff gegen Torhüter (Poisson); Pässe, Ballbesitz und Reihenwerte gibt es nur aus gespielten Spielen. In der Saison hat das Heimteam 8 % mehr Torerwartung, Turnierspiele sind neutral.
- Mit zwölf Figuren steigt die Zahl der Zeichenaufrufe deutlich; auf schwachen Geräten die Grafikstufe „Niedrig“ wählen.
- Die schmale Großschrift (Banner, Parcours) ist Oswald Bold als eingebettete Latin-Teilmenge (SIL Open Font License 1.1, Copyright 2016 The Oswald Project Authors).
- Geprüft nur in Chromium ohne echte Grafikkarte (Software-Rendering, Desktop und emuliertes Pixel 7). Firefox, Safari, Edge, echte Smartphones und die Bildrate auf realer Hardware sind nicht gemessen.
- Export (Teams, einzelnes Team, Tuning): lokal als normaler Browser-Download. In der claude.ai-Artefakt-Ansicht läuft er über die Download-Schnittstelle der Plattform; du bestätigst das Speichern dort, Abbruch oder Fehler meldet ein kurzer Hinweis. In anderen eingebetteten Vorschauen können Downloads weiterhin gesperrt sein.
