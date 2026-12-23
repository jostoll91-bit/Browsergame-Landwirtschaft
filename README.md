# Hof & Halm

Ruhiges Idle-Spiel über einen Bauernhof, im Browser. Die Mannschaft arbeitet von allein. Du kaufst Maschinen, planst Fruchtfolgen, baust den Hof aus und schaust zu. Es gibt keine Fristen und kein Spielende.

https://jostoll91-bit.github.io/Browsergame-Landwirtschaft/

**Stand: 1.0.0-rc.2.** Alles aus dem Fahrplan ist gebaut. Für die 1.0 fehlen noch Spieltests mit echten Menschen, siehe [docs/spieltest.md](docs/spieltest.md).

## Starten

Voraussetzung: Node.js ab 22.18.

```
npm install
npm run dev            # Spiel mit sofortiger Aktualisierung
npm test               # Tests der Spiellogik
npm run build          # fertige Fassung in dist/
npm run test:browser   # Bedientest im Browser (vorher einmal: npx playwright install chromium)
npm run vergleich      # Bot vergleicht acht Spielweisen über 20 Jahre
npm run sim            # ausführlicher Verlauf je Spielweise
```

Die Musterseite mit allen Maschinen und Früchten liegt unter `/muster.html`.

## Veröffentlichen

Jeder Push auf `main` wird getestet, gebaut und auf GitHub Pages veröffentlicht. Einmalig nötig: im Repository unter Settings → Pages bei „Source“ den Eintrag „GitHub Actions“ wählen.

## Dokumentation

- [docs/konzept.md](docs/konzept.md): Leitlinien und Spielmechanik
- [docs/plan.md](docs/plan.md): Fahrplan, Kriterien und Stand
- [docs/balancing.md](docs/balancing.md): Messwerte des Bots
- [docs/spieltest.md](docs/spieltest.md): Anleitung für die Spieltests
- [docs/lizenzen.md](docs/lizenzen.md): Fremdmaterial
- [docs/konzept-geschichte.md](docs/konzept-geschichte.md): Übergabe für ein eigenes Spiel „Hof durch die Epochen“
