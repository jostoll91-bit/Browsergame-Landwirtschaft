// Allgemeine Balancing-Werte. Alle Preise und Erträge sind Spielwerte, keine Betriebsdaten.
// Ein Jahr hat 360 Tage (12 Monate zu 30). Tag 0 = 1. Januar.
import type { Art, ArbeitId, Frucht, FruchtId, GebaeudeId, JahrArt, KartenId, NebenId, ProjektId } from '../typen.ts';

export const SPIEL = {
  start: { tag: 62, geld: 46000, kredit: 120000 },
  sekProTag: 1.2,          // echte Sekunden je Spieltag bei Tempo 1 (ein Jahr = 7,2 Minuten)
  zins: 0.035,
  tilgung: 1000,           // je Monat
  haushalt: 1500,          // Privatentnahme je Monat
  allgemein: 80,           // Versicherung, Strom, Büro: je Hektar und Jahr
  unterhalt: 0.02,         // Abgaben und Versicherung der Maschinen: Anteil vom Neupreis im Jahr
  lohn: 1900,              // je Angestelltem und Monat
  maxLeute: 10,
  praemie: 250,            // Flächenprämie je Hektar, einmal im Jahr
  diesel: 11,              // je Hektar und Arbeitsgang
  pachtHa: 350,            // je Hektar und Jahr
  abstandHa: 1000,         // einmaliger Abstand je Hektar bei neuer Pacht
  kaufHa: 8500,            // je Hektar
  fahrTempo: 7,            // Kacheln pro Tag auf dem Weg
  dispo: -20000,           // darunter stundet die Bank automatisch
  stundung: 30000,
  offlineTage: 360,        // höchstens so viel wird nach einer Pause nachgeholt
  kulanz: 14,              // Tage nach der Reife ohne Verlust
  verlustTag: 0.008,
  erholung: 0.14,          // Anteil, um den sich müder Boden (unter 60) je Winter erholt
  ohneDuenger: 0.82, ohnePflege: 0.93, strohHa: 140, abfuhr: 0.25,
  stufenPraemie: [6000, 10000, 14000, 16000, 20000, 25000, 30000, 40000, 50000], // beim Erreichen der Stufen 2 bis 10
  stufenAbstand: 150,      // Tage zwischen zwei Stufen, damit nie zu viel auf einmal kommt
  leasing: 0.017,          // Rate je Monat vom Neupreis
  ueberholung: 0.5,        // Kosten einer Überholung: Anteil vom Neupreis je 100 Punkte Zustand
  nachbar: 0.8,            // Lohn für Arbeit beim Nachbarn, Anteil am Satz des Lohnunternehmers
  auswaerts: 0.5, auswaertsTage: 8, auswaertsPause: 12,
  // Der Markt merkt sich Mengen: haMarkt = so viele Hektar einer Frucht nimmt er in etwa auf. Bis frei bleibt der Preis, darüber sinkt er.
  markt: { ha: 100, frei: 0.35, druck: 0.21, tief: 0.65, erholung: 0.75 },
  // Größe macht Arbeit: Betriebsleitung ab einer Fläche, Unterhalt der Gebäude im Jahr (steigt mit der Zahl verschiedener Gebäude), mehr Lohn für Erfahrung, teurere Pacht für Große.
  groesse: { abHa: 100, jeHa: 80, gebaeude: 0.004, jeZweig: 0.0085, erfahrung: 0.3, pacht: 0.15 },
  uebergabe: { jahre: 8, flaeche: 100 },
};

/** a/b = Aussaat von/bis, reif = Tag der Reife, dw/pf = Fenster fürs Düngen und Pflegen, boden = Wirkung auf die Bodengüte. */
export const FRUECHTE: Record<FruchtId, Frucht> = {
  weizen: { n: 'Winterweizen', kurz: 'Weizen', a: 265, b: 345, reif: 210, ertrag: 7.6, preis: 222, kosten: 370, duenger: 190, dw: [75, 117], pf: [118, 172], boden: -3, winter: true, stroh: true, farbe: '#e0b23f' },
  gerste: { n: 'Wintergerste', kurz: 'Gerste', a: 255, b: 310, reif: 185, ertrag: 7.2, preis: 200, kosten: 335, duenger: 165, dw: [70, 104], pf: [105, 155], boden: -2, winter: true, stroh: true, farbe: '#d9c069' },
  raps: { n: 'Winterraps', kurz: 'Raps', a: 230, b: 272, reif: 198, ertrag: 3.7, preis: 505, kosten: 430, duenger: 215, dw: [62, 100], pf: [101, 140], boden: 0, winter: true, hack: true, farbe: '#f0d11f' },
  mais: { n: 'Körnermais', kurz: 'Mais', a: 105, b: 150, reif: 272, ertrag: 9.6, preis: 206, kosten: 480, duenger: 200, dw: [152, 185], pf: [186, 222], boden: -5, farbe: '#c98f2e' },
  bohne: { n: 'Ackerbohnen', kurz: 'Bohnen', a: 62, b: 112, reif: 226, ertrag: 4.3, preis: 270, kosten: 270, duenger: 0, pf: [130, 180], boden: 8, farbe: '#7d9a4e' },
  klee: { n: 'Kleegras', kurz: 'Klee', a: 75, b: 262, reif: 0, schnitte: [140, 195, 248], ertrag: 4.2, preis: 66, kosten: 180, duenger: 0, boden: 9, farbe: '#5fa04a' },
  ruebe: { n: 'Zuckerrüben', kurz: 'Rüben', a: 90, b: 128, reif: 276, ertrag: 68, preis: 35, kosten: 760, duenger: 230, dw: [135, 162], pf: [163, 205], boden: -4, frisch: true, hack: true, farbe: '#8fb552' },
  kartoffel: { n: 'Kartoffeln', kurz: 'Kartoffeln', a: 98, b: 140, reif: 254, ertrag: 40, preis: 112, kosten: 2050, duenger: 260, dw: [142, 164], pf: [165, 210], boden: -5, frisch: true, hack: true, farbe: '#7fa65a' },
};
export const KORN: FruchtId[] = ['weizen', 'gerste', 'raps', 'mais', 'bohne'];
export const HANDEL: FruchtId[] = [...KORN, 'ruebe', 'kartoffel'];
export const FOLGEN: { n: string; d: string; f: FruchtId[] }[] = [
  { n: 'Klassisch', d: 'Raps, Weizen, Gerste: solide Einnahmen', f: ['raps', 'weizen', 'gerste'] },
  { n: 'Boden schonen', d: 'Bohnen, Weizen, Kleegras: der Boden erholt sich', f: ['bohne', 'weizen', 'klee'] },
  { n: 'Mais und Weizen', d: 'viel Ertrag, zehrt am Boden', f: ['mais', 'weizen'] },
  { n: 'Hackfrüchte', d: 'Rüben, Weizen, Kartoffeln, Weizen: hoher Umsatz, braucht einen Roder', f: ['ruebe', 'weizen', 'kartoffel', 'weizen'] },
  { n: 'Dauergrünland', d: 'jedes Jahr drei Schnitte Futter für die Kühe', f: ['klee'] },
];

/** Arbeitsgänge auf dem Feld. lohn = Preis des Lohnunternehmers je Hektar; frei = nur, wenn passendes Gerät da ist. */
export const ARBEIT: Record<ArbeitId, { n: string; lohn: number; trocken?: boolean; frei?: boolean }> = {
  stroh: { n: 'Stroh pressen', lohn: 60, trocken: true, frei: true },
  boden: { n: 'Boden bearbeiten', lohn: 62 },
  saat: { n: 'Säen', lohn: 74 },
  duengen: { n: 'Düngen', lohn: 28 },
  pflege: { n: 'Pflegen', lohn: 26 },
  mahd: { n: 'Futter bergen', lohn: 88, trocken: true },
  ernte: { n: 'Dreschen', lohn: 155, trocken: true },
};
export const LOHN = { leistung: 2, warteErnte: 6, warteRest: 14, max: 2, roden: { ruebe: 330, kartoffel: 480 }, legen: 190 };

/** Arbeiten rund um den Hof. von/bis = Zeitraum im Jahr (darf über den Jahreswechsel gehen). */
export const NEBEN: Record<NebenId, { n: string; von: number; bis: number; tage: number; geld: number; ort: 'wald' | 'gras' | 'weg' }> = {
  holz: { n: 'Holz machen', von: 325, bis: 60, tage: 9, geld: 1000, ort: 'wald' },
  hecke: { n: 'Hecke schneiden', von: 335, bis: 58, tage: 6, geld: 550, ort: 'gras' },
  heu: { n: 'Wegränder mähen', von: 150, bis: 184, tage: 6, geld: 680, ort: 'gras' },
  wege: { n: 'Feldweg ausbessern', von: 300, bis: 336, tage: 7, geld: 720, ort: 'weg' },
};

export const GEBAEUDE: Record<GebaeudeId, { n: string; d: string; stufen: { preis: number; wert: number; t: string }[] }> = {
  lager: { n: 'Getreidelager', d: 'Ernte einlagern und später teurer verkaufen.', stufen: [{ preis: 38000, wert: 350, t: '350 t' }, { preis: 72000, wert: 900, t: '900 t' }, { preis: 135000, wert: 2200, t: '2.200 t' }] },
  stall: { n: 'Kuhstall', d: 'Milch bringt jeden Monat Geld, Mist verbessert den Boden. Braucht Kleegras, sonst wird Futter zugekauft.', stufen: [{ preis: 98000, wert: 30, t: '30 Kühe' }, { preis: 125000, wert: 70, t: '70 Kühe' }, { preis: 190000, wert: 130, t: '130 Kühe' }] },
  laden: { n: 'Hofladen', d: 'Verarbeitet eigene Ernte und verkauft sie direkt. Jede Stufe bringt ein weiteres Regal.', stufen: [{ preis: 32000, wert: 1, t: 'ein Regal' }, { preis: 48000, wert: 2, t: 'zwei Regale' }, { preis: 78000, wert: 3, t: 'drei Regale' }] },
  biogas: { n: 'Biogasanlage', d: 'Macht aus Mais Strom und senkt die Düngerkosten um ein Drittel.', stufen: [{ preis: 145000, wert: 20, t: '20 t Mais im Monat' }, { preis: 210000, wert: 46, t: '46 t Mais im Monat' }] },
  solar: { n: 'Solardach', d: 'Verdient still vor sich hin, im Sommer am meisten.', stufen: [{ preis: 45000, wert: 520, t: 'im Schnitt 520 € im Monat' }, { preis: 70000, wert: 1300, t: 'im Schnitt 1.300 € im Monat' }] },
  werkstatt: { n: 'Werkstatt', d: 'Halb so viel Verschleiß, kürzere Reparaturen, günstigere Überholung.', stufen: [{ preis: 36000, wert: 0.5, t: 'halber Verschleiß' }] },
};
/** Erweiterungen der Gemarkung. Die Felder darauf gehören danach noch den Nachbarn. */
export const LAND: { n: string; d: string; preis: number }[] = [
  { n: 'Jenseits des Bachs', d: 'Eine Brücke öffnet das Land im Osten: sechs mittelgroße Felder, zusammen gut 80 Hektar.', preis: 300000 },
  { n: 'Das alte Gut', d: 'Sechs Felder im Süden, gut 100 Hektar, dazu eine zweite Halle. Maschinen stellen sich dort ab, wenn es näher ist.', preis: 700000 },
];
/** Dorfprojekte bringen keinen Gewinn. Sie sind auf der Karte zu sehen und machen beliebt. */
export const PROJEKTE: Record<ProjektId, { n: string; d: string; preis: number; ruf: number; folge: string }> = {
  allee: { n: 'Lindenallee', d: 'Junge Bäume entlang der Dorfstraße.', preis: 50000, ruf: 6, folge: 'Die Schulkinder haben jedem Baum einen Namen gegeben.' },
  spielplatz: { n: 'Spielplatz', d: 'Rutsche, Schaukel und Sandkasten für das Dorf.', preis: 90000, ruf: 8, folge: 'Am ersten Nachmittag war die Rutsche nie leer.' },
  muehle: { n: 'Alte Windmühle', d: 'Die Flügel sollen sich wieder drehen.', preis: 180000, ruf: 10, folge: 'Zum ersten Mal seit sechzig Jahren wird wieder gemahlen.' },
  freibad: { n: 'Freibad', d: 'Ein Becken mit Liegewiese für heiße Sommertage.', preis: 280000, ruf: 12, folge: 'Das halbe Dorf stand zur Eröffnung am Beckenrand.' },
  turm: { n: 'Aussichtsturm', d: 'Von oben sieht man über alle deine Felder.', preis: 400000, ruf: 12, folge: 'Auf der obersten Stufe steht jetzt euer Name.' },
};
/** Rückschläge: im Schnitt alle zwei Jahre, begrenzt durch Jahresüberschuss und Kontostand. */
export const RUECK = { erst: [200, 300], pause: [480, 480], anteil: [0.1, 0.15], konto: 0.35, mindest: 8000, klein: 1500, milch: 0.4, preis: 0.3, ernte: 0.4 };
export const KUH = { milchTag: 4, pflege: 22, futterTag: 0.0115, futterPreis: 125, mist: 2, weide: { von: 110, bis: 290, milch: 0.96, futter: 0.55 } };
export const BIOGAS = { stromJeT: 332, betrieb: 900, duenger: 0.67 };
export const BIO = { jahre: 2, ertrag: 0.65, ohnePflege: 0.82, preis: 1.24, futter: 1.25, milch: 1.2, laden: 1.2, praemie: 110, saat: 1.15 };
/** Waren im Hofladen: braucht je Monat etwas aus dem Lager (t) und bringt Umsatz. Fehlt die Ware, wird sie teurer zugekauft. */
export const WAREN: Record<string, { n: string; d: string; roh: FruchtId | 'milch'; t: number; umsatz: number }> = {
  mehl: { n: 'Mehl und Brot', d: 'aus Weizen', roh: 'weizen', t: 2.4, umsatz: 1750 },
  eier: { n: 'Eier', d: 'Hühner fressen Gerste', roh: 'gerste', t: 1.4, umsatz: 1350 },
  oel: { n: 'Rapsöl', d: 'aus Raps', roh: 'raps', t: 1, umsatz: 1480 },
  kartoffel: { n: 'Kartoffeln', d: 'direkt vom Acker', roh: 'kartoffel', t: 3.5, umsatz: 1600 },
  kaese: { n: 'Käse', d: 'braucht einen Kuhstall', roh: 'milch', t: 10, umsatz: 3100 },
};
export const LADEN = { betrieb: 420, zukauf: 1.2, milchJeKuh: 98 };

export const JAHRE: Record<JahrArt, { n: string; ertrag: number; preis: number; regen: number; anteil: number }> = {
  normal: { n: 'ein gewöhnliches Jahr', ertrag: 1, preis: 1, regen: 1, anteil: 0.55 },
  traum: { n: 'ein Traumjahr', ertrag: 1.14, preis: 0.96, regen: 0.8, anteil: 0.17 },
  duerre: { n: 'ein trockenes Jahr', ertrag: 0.82, preis: 1.14, regen: 0.3, anteil: 0.14 },
  nass: { n: 'ein nasses Jahr', ertrag: 0.92, preis: 1.05, regen: 1.9, anteil: 0.14 },
};
export const KUNDEN: { n: string; f: FruchtId[] }[] = [
  { n: 'Mühle Kornblum', f: ['weizen'] }, { n: 'Brauerei Hopfensack', f: ['gerste'] }, { n: 'Ölmühle Sonnleitner', f: ['raps'] }, { n: 'Futterwerk Kleinschmidt', f: ['mais', 'bohne', 'gerste'] },
  { n: 'Bäckerei Morgenrot', f: ['weizen'] }, { n: 'Zuckerhütte Weißbach', f: ['ruebe'] }, { n: 'Kartoffelhof Erdmann', f: ['kartoffel'] }, { n: 'Genossenschaft Ährengold', f: ['weizen', 'gerste', 'raps', 'mais', 'bohne'] },
];
export const MONATE = ['Januar', 'Februar', 'März', 'April', 'Mai', 'Juni', 'Juli', 'August', 'September', 'Oktober', 'November', 'Dezember'];
export const NAMEN = ['Jule', 'Hannes', 'Mira', 'Tjark', 'Lotte', 'Emre', 'Greta', 'Piet', 'Ronja', 'Anton', 'Selma', 'Kasimir', 'Frida', 'Milan', 'Wiebke', 'Oskar', 'Nela', 'Bruno'];
export const ARTEN: Record<Art, { n: string; kurz: string }> = {
  traktor: { n: 'Traktoren', kurz: 'Traktor' }, boden: { n: 'Grubber', kurz: 'Grubber' }, saat: { n: 'Sämaschinen', kurz: 'Sämaschine' }, pflege: { n: 'Pflegegeräte', kurz: 'Pflegegerät' },
  drescher: { n: 'Mähdrescher', kurz: 'Mähdrescher' }, roder: { n: 'Roder', kurz: 'Roder' }, wagen: { n: 'Transportwagen', kurz: 'Transportwagen' },
};
/** So sieht der Spieler die Maschinen: sechs Gruppen, jede mit einer Aufgabe. */
export const GRUPPEN: { id: string; n: string; d: string; arten: Art[] }[] = [
  { id: 'traktor', n: 'Traktor', d: 'Zieht alle Geräte. Mehr PS heißt: größere Geräte sind möglich.', arten: ['traktor'] },
  { id: 'boden', n: 'Boden', d: 'Bereitet Felder nach der Ernte für die nächste Saat vor.', arten: ['boden'] },
  { id: 'saat', n: 'Saat', d: 'Sät und legt alle Früchte.', arten: ['saat'] },
  { id: 'pflege', n: 'Pflege', d: 'Düngt und pflegt. Beides zusammen macht rund ein Viertel des Ertrags aus.', arten: ['pflege'] },
  { id: 'ernte', n: 'Ernte', d: 'Mähdrescher für Getreide, Raps, Mais und Bohnen. Roder für Rüben und Kartoffeln.', arten: ['drescher', 'roder'] },
  { id: 'transport', n: 'Transport', d: 'Birgt Futter für die Kühe, sammelt Stroh und fährt die Ernte ab, damit der Drescher nicht wartet.', arten: ['wagen'] },
];
export const KARTEN: Record<KartenId, { n: string; d: string; boden: number; kaufHa: number; regen: number; neben: number; ertrag: Partial<Record<FruchtId, number>> }> = {
  boerde: { n: 'Börde', d: 'Weites, gutes Ackerland mit einem Dorf am Rand. Ideal zum Anfangen.', boden: 62, kaufHa: 1, regen: 1, neben: 1, ertrag: {} },
  marsch: { n: 'Marsch', d: 'Große, schwere Felder zwischen Gräben und Deich. Fruchtbar, aber es regnet öfter.', boden: 72, kaufHa: 1.15, regen: 1.45, neben: 0.8, ertrag: { klee: 1.2, kartoffel: 1.1, raps: 1.08, mais: 0.9 } },
  bergland: { n: 'Bergland', d: 'Kleine Felder zwischen viel Wald. Karger Boden, günstiges Land, viel Holz.', boden: 54, kaufHa: 0.7, regen: 1.15, neben: 1.9, ertrag: { klee: 1.15, ruebe: 0.85, weizen: 0.95 } },
};
