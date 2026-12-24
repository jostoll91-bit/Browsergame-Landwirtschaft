// Ziele, Szenarien, Hofübergabe. Nichts davon hat eine Frist.
import { FAHRBAR } from '../daten/maschinen.ts';
import { HANDEL } from '../daten/spiel.ts';
import type { KartenId, Stand } from '../typen.ts';
import { bodenSchnitt, buche, chronik, euro, flaeche, jahr, melde } from './basis.ts';
import { hat, typ } from './maschinen.ts';
import { pruefeStufe } from './stufen.ts';

interface Ziel { id: string; n: string; geld: number; ab?: number; ok: (s: Stand) => unknown }
const z = (s: Stand, k: string) => s.zaehler[k] || 0;
export const ZIELE: Ziel[] = [
  { id: 'ernte', n: 'Erste Ernte einfahren', geld: 6000, ok: s => z(s, 'ernte') },
  { id: 'gerät', n: 'Eine eigene Maschine anschaffen', geld: 3000, ok: s => z(s, 'gekauft') },
  { id: 'neben', n: 'Fünf Nebenarbeiten erledigen', geld: 3000, ab: 2, ok: s => z(s, 'neben') >= 5 },
  { id: 'ha60', n: '60 Hektar bewirtschaften', geld: 9000, ab: 2, ok: s => flaeche(s) >= 60 },
  { id: 'dresch', n: 'Eigener Mähdrescher', geld: 12000, ab: 3, ok: s => hat(s, 'drescher') },
  { id: 'lohn', n: 'Mit Lohnarbeit 20.000 € verdienen', geld: 8000, ab: 3, ok: s => z(s, 'lohnarbeit') >= 20000 },
  { id: 'vertrag', n: 'Einen Liefervertrag erfüllen', geld: 6000, ab: 6, ok: s => s.erfuellt >= 1 },
  { id: 'gebaeude', n: 'Drei verschiedene Gebäude errichten', geld: 15000, ab: 4, ok: s => Object.values(s.gebaeude).filter(Boolean).length >= 3 },
  { id: 'boden', n: 'Bodengüte im Schnitt mindestens 75', geld: 15000, ab: 2, ok: s => bodenSchnitt(s) >= 75 },
  { id: 'ueberholt', n: 'Eine Maschine überholen', geld: 5000, ab: 2, ok: s => z(s, 'ueberholt') },
  { id: 'ha120', n: '120 Hektar bewirtschaften', geld: 25000, ab: 5, ok: s => flaeche(s) >= 120 },
  { id: 'fruechte', n: 'Sechs verschiedene Früchte geerntet', geld: 15000, ab: 5, ok: s => HANDEL.filter(k => z(s, 'f_' + k)).length >= 6 },
  { id: 'team', n: 'Sechs Leute auf dem Hof', geld: 10000, ab: 3, ok: s => s.leute.length >= 6 },
  { id: 'profi', n: 'Jemand hat ausgelernt', geld: 10000, ab: 3, ok: s => s.leute.some(p => p.erf >= 0.99) },
  { id: 'klassiker', n: 'Einen Klassiker im Fuhrpark', geld: 8000, ab: 2, ok: s => s.maschinen.some(m => m.eig.includes('klassiker')) },
  { id: 'stark', n: 'Einen Traktor mit mindestens 220 PS', geld: 12000, ab: 4, ok: s => s.maschinen.some(m => typ(m).ps >= 220 && typ(m).art === 'traktor') },
  { id: 'laden', n: 'Hofladen mit drei Regalen', geld: 20000, ab: 6, ok: s => s.gebaeude.laden >= 3 },
  { id: 'bio', n: 'Als Bio-Betrieb anerkannt', geld: 20000, ab: 8, ok: s => s.bio.status === 'ja' },
  { id: 'gut100', n: '100.000 € Überschuss in einem Jahr', geld: 25000, ab: 6, ok: s => s.jahre.some(j => j.gen === s.gen && j.plus >= 100000) },
  { id: 'schuldenfrei', n: 'Hof schuldenfrei', geld: 30000, ab: 4, ok: s => s.kredit <= 0 },
  { id: 'vertrag5', n: 'Fünf Lieferverträge erfüllen', geld: 20000, ab: 6, ok: s => s.erfuellt >= 5 },
  { id: 'halle', n: 'Fünf fahrbare Maschinen mit eigenem Namen', geld: 5000, ab: 4, ok: s => s.maschinen.filter(m => m.name && FAHRBAR.includes(typ(m).art)).length >= 5 },
  { id: 'alles', n: 'Alle Felder der Gemarkung bewirtschaften', geld: 60000, ab: 7, ok: s => s.felder.every(f => f.besitz) },
  { id: 'bach', n: 'Das Land jenseits des Bachs kaufen', geld: 0, ab: 9, ok: s => s.land >= 1 },
  { id: 'projekt', n: 'Dem Dorf ein Projekt schenken', geld: 0, ab: 9, ok: s => s.projekte.length >= 1 },
  { id: 'gut', n: 'Das alte Gut kaufen', geld: 0, ab: 10, ok: s => s.land >= 2 },
  { id: 'projekte', n: 'Alle fünf Dorfprojekte verwirklichen', geld: 0, ab: 9, ok: s => s.projekte.length >= 5 },
  { id: 'ha350', n: '350 Hektar bewirtschaften', geld: 0, ab: 10, ok: s => flaeche(s) >= 350 },
  { id: 'gen2', n: 'Den Hof an die nächste Generation übergeben', geld: 0, ab: 8, ok: s => s.gen >= 2 },
];
/** Ziele, deren Thema schon freigeschaltet ist. */
export const sichtbareZiele = (s: Stand) => ZIELE.filter(q => s.ziele[q.id] || s.stufe >= (q.ab || 1));
export function pruefeZiele(s: Stand) {
  pruefeStufe(s);
  for (const q of ZIELE) if (!s.ziele[q.id] && q.ok(s)) { s.ziele[q.id] = Math.max(1, Math.floor(s.t)); buche(s, 'Zielprämie', q.geld); melde(s, `Ziel erreicht: ${q.n}.${q.geld ? ` ${euro(q.geld)} Prämie.` : ''}`, 'ziel'); chronik(s, `Ziel erreicht: ${q.n}.`); }
  const sz = SZENARIEN.find(q => q.id === s.szenario);
  if (sz?.ok && !s.medaille && sz.ok(s)) { const j = jahr(s) - Math.floor(s.beginn / 360); s.medaille = j <= sz.gold! ? 'Gold' : j <= sz.silber! ? 'Silber' : 'Bronze'; melde(s, `${sz.n} geschafft in Jahr ${j}: ${s.medaille}. Du kannst einfach weiterspielen.`, 'ziel'); chronik(s, `${sz.n} geschafft: ${s.medaille}.`); }
}

export interface Szenario { id: string; n: string; d: string; karte?: KartenId; ziel?: string; ok?: (s: Stand) => boolean; gold?: number; silber?: number }
export const SZENARIEN: Szenario[] = [
  { id: 'frei', n: 'Freies Spiel', d: 'Der ganze Hof, ohne besondere Vorgabe. Für den Anfang am besten.' },
  { id: 'schulden', n: 'Schuldenberg', d: 'Du startest mit 260.000 € Kredit.', ziel: 'schuldenfrei werden', ok: s => s.kredit <= 0, gold: 10, silber: 15 },
  { id: 'altmetall', n: 'Altes Eisen', d: 'Es gibt nur Gebrauchtmaschinen, dafür größere Auswahl beim Charakter.', ziel: '120 Hektar mit alten Maschinen bewirtschaften', ok: s => flaeche(s) >= 120, gold: 7, silber: 11 },
  { id: 'milch', n: 'Milch und Käse', d: 'Du startest mit einem Kuhstall und Grünland.', karte: 'marsch', ziel: '130 Kühe und Käse im Hofladen', ok: s => s.gebaeude.stall >= 3 && s.gebaeude.laden > 0 && s.sortiment.includes('kaese'), gold: 9, silber: 14 },
  { id: 'biohof', n: 'Biohof im Bergland', d: 'Du startest als anerkannter Bio-Betrieb auf kargem Boden.', karte: 'bergland', ziel: 'Bodengüte 75 und schuldenfrei', ok: s => bodenSchnitt(s) >= 75 && s.kredit <= 0, gold: 10, silber: 15 },
];
