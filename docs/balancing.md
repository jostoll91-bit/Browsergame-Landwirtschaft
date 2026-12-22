# Balancing

Stand: 22.12.2026, Version 1.0.0-rc.1. Messung mit `npm run vergleich -- 8`: acht Durchläufe je Spielweise über 20 Jahre in der Börde, angegeben ist der Median. Der Bot folgt demselben Rat, den auch der Spieler sieht.

| Spielweise | Überschuss Jahr 1 / 3 / 6 / 10 (T€) | Mittel Jahr 11–20 (T€) | alle Felder | schuldenfrei | Maschinen Jahr 3 / 10 / 20 | Entscheidungen je Jahr, früh / spät | Stundungen |
| --- | --- | --- | --- | --- | --- | --- | --- |
| nichts | 16 / 15 / 18 / 17 | 17 | – | J11 | 6 / 6 / 6 | 0 / 0 | 0 |
| ruhig | 17 / 34 / 61 / 77 | 132 | J12 | J11 | 9 / 20 / 29 | 6 / 7 | 0 |
| fleissig | 17 / 41 / 57 / 87 | 103 | J14 | J11 | 11 / 22 / 29 | 6 / 7 | 1 |
| acker | 17 / 39 / 22 / 116 | 140 | J14 | J15 | 10 / 16 / 31 | 7 / 6 | 3 |
| milch | 30 / 28 / 44 / 83 | 178 | J15 | J11 | 8 / 14 / 23 | 7 / 6 | 0 |
| hackfrucht | 38 / 54 / 109 / 86 | 144 | J13 | J13 | 11 / 21 / 29 | 8 / 5 | 11 |
| bio | 32 / 20 / 59 / 111 | 154 | J14 | J14 | 7 / 15 / 32 | 6 / 6 | 1 |
| energie | 35 / 25 / 38 / 71 | 179 | J15 | J12 | 8 / 17 / 28 | 7 / 6 | 1 |

„Nichts“ schaut nur zu, „ruhig“ entscheidet einmal im Monat, „fleißig“ alle sechs Tage. Die übrigen fünf verfolgen je eine Ausrichtung.

## Was die Zahlen zeigen

- **Zuschauen trägt.** Ohne jede Eingabe ist der Hof nach elf Jahren schuldenfrei.
- **Die fünf Ausrichtungen liegen nah beieinander:** 140.000 bis 179.000 € im Jahr, Faktor 1,28. Angestrebt waren höchstens 1,5.
- **Ein großer Hof macht nicht mehr Arbeit.** Die Zahl der Entscheidungen bleibt bei etwa sechs im Jahr.
- **Hackfrüchte sind am riskantesten.** Sie zehren am Boden und führen am häufigsten zu Stundungen.
- **Jede Maschine wird gebraucht.** `npm run sim -- 5 20` kauft über alle Spielweisen und Marken jedes Modell mindestens einmal.

## Schuldenberg

Mit 260.000 € Kredit: Wer sofort alles tilgt, holt Silber (Jahr 15). Wer erst investiert und ab Jahr 4 bis 8 tilgt, holt je nach Verlauf Gold oder Silber (Jahr 9 bis 11).

## Grenzen der Messung

Der Bot kauft nach Engpass und kennt keine Vorfreude. Ob sich das Tempo gut anfühlt, zeigen nur Menschen. Alle Preise und Erträge sind Spielwerte.
