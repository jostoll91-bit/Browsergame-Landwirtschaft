# Fahrplan: Hof & Halm

Stand: 24.12.2026, Version 1.0.0-rc.6

## Etappen

| Etappe | Inhalt | Stand |
| --- | --- | --- |
| 1. Spieltest und Tempo | Lücken im Jahr füllen, Tempo nachstellen | gebaut; Spieltest mit Menschen offen |
| 2. Fundament | Vite, TypeScript, drei Speicherplätze, Sicherung, Übernahme alter Stände, automatische Tests | fertig |
| 3. Maschinen mit Charakter | Gebrauchtmarkt, Halle, Marken, neue Geräte, Lohnarbeit, Teilen | fertig |
| 4. Mehr zum Zuschauen | Kamera, Zuschaumodus, Erntekette, Tiere, Licht, Wetter, Ton | fertig |
| 5. Betriebszweige | Milch, Hofladen, Hackfrüchte, Bio, Energie | fertig |
| 6. Leute und Regeln | Namen, Erfahrung, Dauerregeln, Verwalter | fertig |
| 7. Markt und Ereignisse | Lieferverträge, 18 Ereignisse, gute und schlechte Jahre | fertig |
| 8. Langzeitziel | drei Gegenden, Hofübergabe, fünf Spielarten, Chronik mit Bildern | fertig |
| 9. Struktur und Übersicht | acht Hofstufen, sechs Maschinengruppen, verständlicher Rat, sichtbare Ereigniswirkung | fertig |
| 10. Spätes Spiel | Markt mit Gedächtnis, Kosten der Größe, Rückschläge, zwei Erweiterungen, Dorfprojekte (`konzept-spaetspiel.md`) | fertig |
| 11. Version 1.0 | Kriterien H1 bis H8 | sechs erfüllt, zwei brauchen Menschen |

## Kriterien für 1.0

| Nr. | Kriterium | Nachweis | Stand |
| --- | --- | --- | --- |
| H1 | Der Hof übersteht zehn Jahre ohne jede Eingabe. | Test auf allen Karten und in allen Szenarien | erfüllt |
| H2 | Neue Spieler treffen ohne Hilfe die erste sinnvolle Entscheidung. | `docs/spieltest.md` | offen |
| H3 | Jede Maschine und jedes Gebäude lohnt sich in mindestens einer Spielweise. | Bot kauft jedes Modell | erfüllt |
| H4 | 20 Hofjahre bringen regelmäßig etwas Neues. | Test: nie mehr als vier Jahre ohne Veränderung | erfüllt |
| H5 | Alles ist mit Maus und Finger bedienbar, auch auf dem Handy. | Browsertest von 360 bis 1280 px; echtes Handy fehlt | teilweise |
| H6 | Nichts erzeugt Zeitdruck. | Leitlinien, Tests für Ereignisse und Verträge | erfüllt |
| H7 | Läuft in Chrome, Firefox und Safari; alte Stände laden. | automatischer Test mit Chromium, Firefox und WebKit | erfüllt |
| H8 | Fremdelemente sind eingetragen. | `docs/lizenzen.md` | erfüllt |

## Abweichungen vom ursprünglichen Plan

- Die Balancing-Werte liegen in TypeScript statt JSON. So prüft der Compiler jeden Wert, und Kommentare bleiben möglich.
- Das Spiel hat ein eigenes Repository und liegt nicht neben dem Jagdspiel.

## Offene Entscheidung

Nach etwa fünf gespielten Hofjahren mit den Hofstufen entscheiden: „Hof & Halm“ weiter ausbauen oder mit dem Spiel durch die Epochen (`konzept-geschichte.md`) beginnen.

## Ideen nach 1.0

- Maschinen für Rüben und Kartoffeln genauer unterscheiden, etwa Vorratsroder und Reinigungslader
- Schweine und Hühner als eigene Zweige
- Weitere Gegenden, etwa Weinbau oder Alm
- Fotomodus mit eigener Kameraführung
- Export der Chronik als Bilderbuch
