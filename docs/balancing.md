# Balancing

Stand: 24.12.2026, Version 1.0.0-rc.6. Messung mit `npm run vergleich -- 8`: acht Durchläufe je Spielweise über 20 Jahre in der Börde, angegeben ist der Median. Der Bot folgt demselben Rat, den auch der Spieler sieht. Rückschläge sind eingeschaltet.

| Spielweise | Überschuss Jahr 1 / 3 / 6 / 10 (T€) | Mittel Jahr 11–20 (T€) | alle Felder | schuldenfrei | Maschinen Jahr 3 / 10 / 20 | Entscheidungen je Jahr, früh / spät | Stundungen | Stufe 2 bis 8 im Jahr |
| --- | --- | --- | --- | --- | --- | --- | --- | --- |
| nichts | 14 / 13 / 13 / 12 | 15 | – | J11 | 5 / 5 / 5 | 0 / 0 | 0 | 1, dann keine |
| ruhig | 7 / 28 / 41 / 35 | 93 | J12 | J11 | 8 / 14 / 21 | 5 / 7 | 2 | 1, 2, 4, 4, 5, 12, 12 |
| fleissig | 7 / 29 / 36 / 76 | 99 | J12 | J11 | 8 / 15 / 22 | 6 / 7 | 2 | 1, 2, 4, 4, 5, 11, 11 |
| acker | 7 / 32 / 35 / 63 | 93 | J13 | J14 | 8 / 13 / 22 | 5 / 7 | 6 | 1, 2, 4, 7, 8, 9, 12 |
| milch | 7 / 32 / 37 / 41 | 108 | J13 | J11 | 8 / 14 / 21 | 5 / 7 | 0 | 1, 2, 4, 11, 11, 17, 17 |
| hackfrucht | 7 / 32 / 24 / 41 | 137 | J11 | J13 | 8 / 14 / 24 | 5 / 8 | 11 | 1, 2, 4, 7, 8, 8, 10 |
| bio | 7 / 32 / 33 / 33 | 117 | J12 | J11 | 8 / 14 / 24 | 5 / 7 | 1 | 1, 2, 4, 7, 8, 10, 10 |
| energie | 7 / 32 / 44 / 65 | 112 | J13 | J14 | 8 / 13 / 21 | 7 / 7 | 1 | 1, 2, 4, 6, 7, 11, 12 |

## Der Schneeball

Spielweise „fleissig“, Median über sieben Durchläufe, Überschuss über drei Jahre gemittelt:

| Jahr | Überschuss rc.5 (T€) | Überschuss rc.6 (T€) | Fläche rc.6 | Konto rc.6 (T€) |
| --- | --- | --- | --- | --- |
| 3 | 25 | 25 | 74 ha | 33 |
| 10 | 78 | 69 | 217 ha | 102 |
| 15 | 205 | 68 | 217 ha | 117 |
| 20 | 355 | 226 | 217 ha | 170 |
| 25 | 396 | 274 | 305 ha | 512 |
| 30 | 372 | 350 | 368 ha | 859 |

- Vorher lagen in Jahr 30 rund 5 Millionen Euro ungenutzt auf dem Konto, jetzt unter einer Million.
- „Jenseits des Bachs“ wird meist um Jahr 22 gekauft, „Das alte Gut“ um Jahr 27, das letzte Dorfprojekt um Jahr 30.

## Was die Zahlen zeigen

- **Zuschauen trägt.** Ohne jede Eingabe ist der Hof nach elf Jahren schuldenfrei. Rückschläge treffen ihn nicht, weil er Stufe 4 nie erreicht.
- **Die fünf Ausrichtungen liegen zwischen 93.000 und 137.000 € im Jahr,** Faktor 1,47. Angestrebt sind höchstens 1,5.
- **Ein großer Hof macht kaum mehr Arbeit:** sechs bis acht Entscheidungen im Jahr.
- **Hackfrüchte leben auf Pump.** Kartoffeln kosten viel Saatgut, deshalb stundet die Bank dort öfter.
- **Jede Maschine wird gebraucht.** `npm run sim -- 5 25` kauft über alle Spielweisen und Marken jedes Modell mindestens einmal.

## Schuldenberg

Mit 260.000 € Kredit, je acht Durchläufe, Median: Wer sofort alles tilgt, ist um Jahr 18 fertig und bekommt Bronze. Wer erst investiert und ab Jahr 4 tilgt, holt meist Gold (Jahr 9 bis 13). Ab Jahr 8 wird es meist Silber.

## Grenzen der Messung

Der Bot kauft nach Engpass und kennt keine Vorfreude. Ob sich das Tempo gut anfühlt, zeigen nur Menschen. Alle Preise und Erträge sind Spielwerte.
