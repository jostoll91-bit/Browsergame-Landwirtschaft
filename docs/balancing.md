# Balancing

Stand: 23.12.2026, Version 1.0.0-rc.3. Messung mit `npm run vergleich -- 8`: acht Durchläufe je Spielweise über 20 Jahre in der Börde, angegeben ist der Median. Der Bot folgt demselben Rat, den auch der Spieler sieht.

| Spielweise | Überschuss Jahr 1 / 3 / 6 / 10 (T€) | Mittel Jahr 11–20 (T€) | alle Felder | schuldenfrei | Maschinen Jahr 3 / 10 / 20 | Entscheidungen je Jahr, früh / spät | Stundungen | Stufe 2 bis 8 im Jahr |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| nichts | 14 / 13 / 13 / 12 | 15 | – | J11 | 5 / 5 / 5 | 0 / 0 | 0 | 1, dann keine |
| ruhig | 7 / 32 / 46 / 87 | 212 | J11 | J11 | 8 / 16 / 23 | 5 / 6 | 3 | 1, 2, 4, 4, 6, 12, 13 |
| fleissig | 7 / 29 / 57 / 68 | 238 | J9 | J16 | 8 / 17 / 23 | 6 / 6 | 4 | 1, 2, 4, 4, 5, 10, 10 |
| acker | 7 / 32 / 43 / 38 | 157 | J12 | J13 | 8 / 13 / 22 | 5 / 6 | 4 | 1, 2, 4, 5, 8, 9, 11 |
| milch | 7 / 32 / 51 / 157 | 222 | J14 | J11 | 8 / 15 / 20 | 6 / 5 | 0 | 1, 2, 4, 7, 8, 12, 13 |
| hackfrucht | 7 / 32 / 39 / 200 | 158 | J11 | J11 | 8 / 14 / 20 | 5 / 5 | 4 | 1, 2, 4, 5, 6, 8, 9 |
| bio | 7 / 32 / 43 / 83 | 205 | J11 | J12 | 8 / 15 / 22 | 5 / 5 | 1 | 1, 2, 4, 5, 6, 8, 9 |
| energie | 7 / 32 / 66 / 102 | 189 | J11 | J11 | 8 / 14 / 19 | 7 / 5 | 1 | 1, 2, 4, 5, 6, 8, 10 |

„Nichts“ schaut nur zu, „ruhig“ entscheidet einmal im Monat, „fleißig“ alle sechs Tage. Die übrigen fünf verfolgen je eine Ausrichtung.

## Was die Zahlen zeigen

- **Zuschauen trägt.** Ohne jede Eingabe ist der Hof nach elf Jahren schuldenfrei.
- **Die ersten Jahre verlaufen gleich.** Die Ausrichtungen trennen sich erst mit Stufe 4 bis 7, weil vorher nur Ackerbau frei ist.
- **Die fünf Ausrichtungen liegen zwischen 157.000 und 222.000 € im Jahr,** Faktor 1,41. Angestrebt sind höchstens 1,5.
- **Ein großer Hof macht nicht mehr Arbeit.** Es bleibt bei fünf bis sechs Entscheidungen im Jahr.
- **Stufen 2 bis 5 fallen in die ersten vier bis sieben Jahre,** der Meisterhof ist zwischen Jahr 9 und 13 erreicht.
- **Jede Maschine wird gebraucht.** `npm run sim -- 5 20` kauft über alle Spielweisen und Marken jedes Modell mindestens einmal.

## Schuldenberg

Mit 260.000 € Kredit, je acht Durchläufe, Median: Wer sofort alles tilgt, ist in Jahr 18 fertig und bekommt Bronze. Wer erst investiert und ab Jahr 4 tilgt, holt meist Gold (Jahr 8 bis 13). Ab Jahr 6 oder 8 wird es meist Silber.

## Grenzen der Messung

Der Bot kauft nach Engpass und kennt keine Vorfreude. Ob sich das Tempo gut anfühlt, zeigen nur Menschen. Alle Preise und Erträge sind Spielwerte.
