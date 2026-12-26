# Spielermodell `spieler.glb`: Quellen und Lizenzen

Gebaut mit `../werkzeuge/mensch_bauen.py` (Blender 4.2, Aufruf und Beschaffung der Eingaben im Kopf des Skripts).

| Teil | Quelle | Lizenz |
|---|---|---|
| Grundkörper, Körperformen, Skelett `cmu_mb`, Fingerglieder und Handgewichte aus dem Skelett `default`, Hautgewichte | MakeHuman / MPFB2 (github.com/makehumancommunity/mpfb2, `src/mpfb/data`) | CC0 (`LICENSE.ASSETS.md` im Repository) |
| Haut, Haare, Augen, Brauen, Wimpern, Kleidung, Schuhe | MakeHuman System Assets (`makehuman_system_assets_cc0.zip`) | CC0 |
| Bewegungen (stehen, gehen, traben, laufen, schnell, sprint, Schuss, Annahme, Jubel, Dribbeln, Enttäuschung) | CMU Graphics Lab Motion Capture Database, mocap.cs.cmu.edu (Aufnahmen 111_28, 16_32, 16_35, 16_46, 127_08, 143_01; Schussbewegung: Golfschwung 64_08, Ballannahme: Putt 64_14, Torjubel: 142_09 und 79_69, Dribbeln: 06_13, Enttäuschung: 79_71, alle als BVH vom Spiegel archive.org/details/cmu-mocap-master) | frei nutzbar, auch in kommerziellen Produkten; die Daten selbst dürfen nicht weiterverkauft werden |

Danksagung, wie von der CMU-Datenbank erbeten: *The data used in this project was obtained from mocap.cs.cmu.edu. The database was created with funding from NSF EIA-0196217.*

Körper, Trikot, Hose und Schuhe sind einmal unterteilt (Catmull-Clark, glatte Kanten statt Treppen; Haare und Augen nicht). Die Haut behält 2048 px, die übrigen Texturen sind auf höchstens 1024 px verkleinert (alle als WebP, Qualität 90); die Clips sind auf 30 Bilder/s gebacken und laufen auf der Stelle.

Vom Schuh wird nur die Form verwendet. Das mitgelieferte Foto (Markenschuh) ist durch einen neutralen Platzhalter ersetzt; das Spiel zeichnet die Schuhe selbst (`modellSchuhTextur`, `schuhShader`).
