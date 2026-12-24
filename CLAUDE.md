# Hinweise für Claude

## Projekt

„Hof & Halm“: ruhiges Idle-Spiel über einen heutigen Bauernhof im Browser. Lies vor größeren Änderungen `docs/konzept.md` und `docs/plan.md`.

## Sprache

Kommunikation, Spieltexte, Doku, Commit-Nachrichten und Bezeichner im Code auf Deutsch.

## Leitlinien (nicht ohne Rückfrage ändern)

1. Der Hof läuft ohne Eingaben. Dafür gibt es Tests (H1).
2. Entscheiden statt bedienen: Regeln und Richtung, nie der einzelne Handgriff.
3. Kein Druck: keine Fristen, kein Spielende, keine Warnungen, die drängen. Ereignisse und Verträge warten beliebig lange. Rückschläge sind erlaubt: Sie sind begrenzt, gefährden den Hof nie, lassen sich abschalten, und eine späte Antwort hat keinen Nachteil. Keine Versicherungen.
4. Fortschritt ist auf der Karte zu sehen.
5. Immer nur ein Rat zur Zeit. Er nennt Gegenstand, Preis, Nutzen und was ohne ihn geschieht.
6. Neues kommt einzeln über die Hofstufen. Gesperrtes wird nicht angezeigt.

Außerdem: nur erfundene Marken, Grafik im Code gezeichnet, keine Abrufe von fremden Servern, Spielstände nur im Browser.

## Code

- `src/daten/`: alle Balancing-Werte. `spiel.ts` (Früchte, Gebäude, Betriebszweige, Karten), `maschinen.ts` (Marken, Modelle, Eigenheiten). Keine Zahlen im übrigen Code verstreuen.
- `src/karte.ts`: drei Gemarkungen als Vorlagen mit je zwei Erweiterungen (`s.land` 0 bis 2, aktuelle Größe in `karte(s).b/.h`), Wegsuche. Erweiterungen dürfen das alte Land nicht verändern. Hof, Weide und Straßenkreuz liegen auf jeder Karte gleich.
- `src/kern/`: Spiellogik ohne Browser, alle Funktionen arbeiten auf dem Spielstand `s`. Einstieg `index.ts`. `arbeit.ts` verteilt Arbeit und bewegt Gespanne, `feldbau.ts` Fruchtfolge und Ertrag, `maschinen.ts` Fuhrpark und Gebrauchtmarkt, `betrieb.ts` Markt, Bank und Betriebszweige, `verwalter.ts` der eine Rat, `stufen.ts` (Hofstufen: was wann frei ist, Abfrage immer über `frei`, `fruchtFrei`, `bauFrei`, `modellFrei`), `ereignisse.ts`, `ziele.ts` (Ziele, Szenarien), `stand.ts` (neues Spiel, Zeit, Übergabe, Laden).
- `src/grafik/`: nur Darstellung. Grafikänderungen auf `/muster.html` prüfen. Neue Maschinen in `fahrzeuge.ts` aus `kasten` und `raeder` zusammensetzen.
- `src/ui/`: `tafeln.ts` erzeugt die Menüs als Text, `haupt.ts` Eingabe und Schleife, `speicher.ts`, `ton.ts`. Freie Texte des Spielers immer mit `esc` ausgeben.
- `sim/`: Bot. Er nutzt denselben Rat (`vorschlag`) wie der Spieler.
- Mit `#debug` in der Adresse ist der Zustand als `window.__hof` erreichbar, nur für Tests.

## Arbeitsweise

- Nach jeder Änderung: `npm test`, `npm run build`, `npm run test:browser`.
- Nach Änderungen an Werten: `npm run vergleich` und `docs/balancing.md` aktualisieren.
- Spielstand-Version steht in `src/kern/stand.ts` (`VERSION`). Neue Felder in `neuesSpiel` ergänzen; `lade` füllt fehlende auf. Ändert sich die Bedeutung vorhandener Felder, Version erhöhen und übernehmen. `tests/prototyp-stand.json` und `tests/stand-fassung2.json` müssen weiter laden.
- Fremdmaterial nur mit CC0, CC BY, MIT, Apache-2.0, BSD oder SIL OFL und vorher in `docs/lizenzen.md` eintragen.
- Push auf `main` veröffentlicht. Der Stand muss spielbar sein.
