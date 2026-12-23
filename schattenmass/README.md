# Schattenmaß

Ein eigenständiges Action-Adventure in feiner Pixel-Art für den Browser (PC, Tastatur oder Gamepad).
Kapitel 1: Das Wurzeluhrwerk. Grafik, Musik, Karten und Geschichte entstehen vollständig im Code.

**Starten:** `index.html` im Browser öffnen. Keine Installation nötig. Gespeichert wird automatisch im Browser.

| Taste | Aktion |
| --- | --- |
| WASD / Pfeile | Laufen, Blöcke schieben |
| Leertaste / J | Schlagen (halten: Lichtwirbel) |
| E / Enter | Reden, öffnen, schrumpfen |
| Umschalt / K | Rollen |
| Q / L | Funkenschleuder |
| T, R, M, Esc | Tee, Docht um Rat fragen, Ton, Menü |

## Aufbau
- `src/01` bis `03b`: Pixel-Werkzeuge und alle Grafiken
- `src/04`, `05`: Schrift, Musik und Geräusche
- `src/06`, `07`: Kartenmaler, Lichtregel, Räume und Außenwelt
- `src/08` bis `10`: Spielmotor, Figuren und Gegner, Geschichte

## Prüfen (Node und Playwright)
- `node tools/raetsel-pruefen.js` beweist, dass jedes Raumrätsel lösbar ist
- `node tools/karte-pruefen.js` prüft, dass alle Orte erreichbar sind
- `node tools/durchspielen.js - alles` spielt das Kapitel per Bot durch (oder Abschnitt `1` bis `6`)
- `node tools/extras-pruefen.js` testet Ohnmacht, Speichern, Menü und Laden
