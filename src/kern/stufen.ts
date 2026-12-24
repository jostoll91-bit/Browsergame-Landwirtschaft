// Hofstufen: Jede Stufe bringt genau ein neues Thema. Was noch nicht dran ist, zeigt das Spiel nicht an.
import { MASCHINEN } from '../daten/maschinen.ts';
import { SPIEL } from '../daten/spiel.ts';
import type { FruchtId, GebaeudeId, Stand } from '../typen.ts';
import { buche, chronik, euro, flaeche, istBio, melde } from './basis.ts';

export interface Stufe { n: string; neu: string; ort: string; ziel: string; stand: (s: Stand) => [number, number] }
const ja = (b: unknown): [number, number] => [b ? 1 : 0, 1], hatArt = (s: Stand, a: string) => s.maschinen.some(m => MASCHINEN[m.typ].art === a);
export const STUFEN: Stufe[] = [
  { n: 'Der Anfang', neu: 'Deine Leute bestellen vier Felder. Du legst fest, was darauf wächst, und kaufst bei Bedarf eine Maschine.', ort: 'felder', ziel: 'Die erste Ernte einfahren', stand: s => ja(s.zaehler.ernte) },
  { n: 'Mehr Land', neu: 'Du kannst jetzt Nachbarfelder pachten oder kaufen. Außerdem gibt es gebrauchte Maschinen.', ort: 'felder', ziel: 'Ein Nachbarfeld dazunehmen und dort ernten', stand: s => ja(s.zaehler.neuland) },
  { n: 'Eigene Ernte', neu: 'Ab jetzt kannst du einen eigenen Mähdrescher kaufen und Leute einstellen. Freie Maschinen verdienen bei Nachbarn Geld.', ort: 'maschinen', ziel: 'Mit dem eigenen Mähdrescher 40 Hektar ernten', stand: s => [hatArt(s, 'drescher') ? Math.min(40, Math.floor(s.zaehler.selbst || 0)) : 0, 40] },
  { n: 'Der Hof wächst', neu: 'Du kannst bauen: Lager, Werkstatt und Solardach. Im neuen Büro bestimmst du, wann verkauft wird. Größere Traktoren und Mais kommen dazu.', ort: 'hof', ziel: 'Ein Gebäude errichten', stand: s => ja(Object.values(s.gebaeude).some(Boolean)) },
  { n: 'Tiere', neu: 'Kühe bringen jeden Monat Geld. Sie fressen Kleegras, das ein Transportwagen birgt. Teure Maschinen kannst du jetzt auch teilen oder leasen.', ort: 'hof', ziel: '90 Hektar bewirtschaften', stand: s => [flaeche(s), 90] },
  { n: 'Direkt verkaufen', neu: 'Ein Hofladen verarbeitet deine Ernte, und Kunden bieten Lieferverträge an. Beides läuft besser mit gutem Ruf.', ort: 'hof', ziel: 'Drei verschiedene Gebäude errichten', stand: s => [Object.values(s.gebaeude).filter(Boolean).length, 3] },
  { n: 'Große Technik', neu: 'Rüben, Kartoffeln und der Roder kommen dazu, außerdem die größten Maschinen und eine Biogasanlage.', ort: 'maschinen', ziel: '120 Hektar bewirtschaften', stand: s => [flaeche(s), 120] },
  { n: 'Meisterhof', neu: 'Alles ist offen: Bio-Betrieb, Dauerregeln mit Verwalter und die Übergabe an die nächste Generation.', ort: 'ziele', ziel: '160 Hektar bewirtschaften', stand: s => [flaeche(s), 160] },
  { n: 'Über den Bach', neu: 'Die Gemarkung kann wachsen: Kaufe das Land jenseits des Bachs mit sechs neuen Feldern. Und wer Geld übrig hat, kann dem Dorf etwas schenken, zum Beispiel eine Windmühle.', ort: 'felder', ziel: 'Drei Felder jenseits des Bachs bewirtschaften', stand: s => [s.felder.filter(f => f.besitz && f.id[0] === 'j' && f.id.length === 2).length, 3] },
  { n: 'Gutshof', neu: 'Das alte Gut im Süden steht zum Verkauf: sechs weitere Felder und eine zweite Halle für deine Maschinen.', ort: 'felder', ziel: '', stand: () => [0, 1] },
];
const AB = { pacht: 2, gebraucht: 2, ereignis: 2, drescher: 3, leute: 3, lohnarbeit: 3, buero: 4, gebaeude: 4, teilen: 5, wagen: 5, zweige: 5, vertrag: 6, roder: 7, bio: 8, regeln: 8, uebergabe: 8, bach: 9, projekte: 9, gutshof: 10 } as const;
export type Thema = keyof typeof AB;
export const frei = (s: Stand, t: Thema) => s.stufe >= AB[t];
const FRUCHT_AB: Partial<Record<FruchtId, number>> = { mais: 4, klee: 5, ruebe: 7, kartoffel: 7 }, BAU_AB: Record<GebaeudeId, number> = { lager: 4, werkstatt: 4, solar: 4, stall: 5, laden: 6, biogas: 7 };
export const fruchtFrei = (s: Stand, k: FruchtId) => s.stufe >= (FRUCHT_AB[k] || 1);
export const bauFrei = (s: Stand, k: GebaeudeId) => s.stufe >= BAU_AB[k];
/** Ab welcher Stufe ein Modell im Handel auftaucht. */
export function modellAb(t: string) {
  const d = MASCHINEN[t]; switch (d.art) { case 'drescher': return d.leistung > 5 ? 7 : d.leistung > 3 ? 5 : 3; case 'roder': return 7; case 'wagen': return 5; case 'traktor': return d.ps > 240 ? 7 : d.ps > 150 ? 4 : 1; default: return d.ps > 240 ? 7 : d.ps > 120 ? 4 : 1; }
}
export const modellFrei = (s: Stand, t: string) => s.stufe >= modellAb(t);
export const naechsteStufe = (s: Stand) => { if (s.stufe >= STUFEN.length) return null; const q = STUFEN[s.stufe - 1], [ist, soll] = q.stand(s); return { ...q, praemie: SPIEL.stufenPraemie[s.stufe - 1], nr: s.stufe, ist: Math.min(ist, soll), soll }; };
export function pruefeStufe(s: Stand, leise = false) {
  while (s.stufe < STUFEN.length) {
    const [ist, soll] = STUFEN[s.stufe - 1].stand(s); if (ist < soll || (!leise && s.t - s.stufeSeit < SPIEL.stufenAbstand)) return; const p = SPIEL.stufenPraemie[s.stufe - 1]; s.stufe++;
    if (!leise) { s.stufeNeu = true; s.stufeSeit = s.t; buche(s, 'Zielprämie', p); melde(s, `Stufe ${s.stufe} erreicht: ${STUFEN[s.stufe - 1].n}. ${euro(p)} Prämie.`, 'stufe'); chronik(s, `Hofstufe ${s.stufe}: ${STUFEN[s.stufe - 1].n}.`); }
  }
}
/** Für ältere Spielstände: nichts wegnehmen, was der Spieler schon benutzt. */
export function stufeAusStand(s: Stand) {
  s.stufe = 1; pruefeStufe(s, true); const mind = (n: number) => { s.stufe = Math.max(s.stufe, n); };
  for (const k in s.gebaeude) if (s.gebaeude[k as GebaeudeId]) mind(BAU_AB[k as GebaeudeId]);
  for (const f of s.felder) if (f.besitz) { if (f.besitz === 'pacht') mind(2); for (const k of f.folge) mind(FRUCHT_AB[k] || 1); }
  for (const m of s.maschinen) { mind(modellAb(m.typ)); if (m.art !== 'kauf') mind(5); } if (s.leute.length > 2) mind(3); if (s.vertraege.length || s.erfuellt) mind(6); if (istBio(s) || s.gen > 1 || s.regeln.verwalter) mind(8); pruefeStufe(s, true);
}
