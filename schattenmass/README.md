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
- `src/00-gl.js`: Grafikkern (WebGL2) für Licht, Schatten, Wasser, Hitzeflimmern, Nebel, Regen und Leuchten
- `src/01` bis `03b`: Pixel-Werkzeuge und alle Grafiken
- `src/03c`, `03d`: Feuer als Strömungssimulation, Feuerstellen und Möbel
- `src/04`, `05`: Schrift, Musik und Geräusche
- `src/06`, `07`: Kartenmaler, Lichtregel, Räume und Außenwelt
- `src/08`, `08b`: Spielmotor und Bühne (Wind, Stoff, Rauch, Tagesstimmung)
- `src/09` bis `10`: Figuren und Gegner, Tiere, Titel- und Erzählbilder, Geschichte

Die volle Darstellung braucht die Hardwarebeschleunigung des Browsers. Fehlt sie oder ist das Bild dauerhaft zu langsam,
senkt das Spiel erst die Lichtqualität und wechselt dann auf eine einfache Darstellung (`index.html?2d` erzwingt sie).

## Prüfen (Node und Playwright)
- `node tools/raetsel-pruefen.js` beweist, dass jedes Raumrätsel lösbar ist
- `node tools/karte-pruefen.js` prüft, dass alle Orte erreichbar sind
- `node tools/durchspielen.js - alles` spielt das Kapitel per Bot durch (oder Abschnitt `1` bis `6`)
- `node tools/extras-pruefen.js` testet Ohnmacht, Speichern, Menü, Laden und die Ersatzdarstellung
- `node tools/bilder.js <ordner> karte:x:y` und `node tools/dias.js <ordner>` machen Bildschirmfotos
