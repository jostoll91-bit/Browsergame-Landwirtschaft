// Ruhige Ereignisse mit zwei bis drei Antworten. Sie warten beliebig lange; nichts geschieht ohne eine Antwort.
import type { Stand } from '../typen.ts';
import { MASCHINEN } from '../daten/maschinen.ts';
import { buche, chronik, eigene, klemm, melde, waehle, zaehle, zahl, zufall } from './basis.ts';
import { rufFaktor } from './betrieb.ts';
import { frei } from './stufen.ts';
import { neuesAngebot, stelleHin, notiere } from './maschinen.ts';

interface Antwort { n: string; d: string; zufall?: boolean; geld?: number; tu?: (s: Stand) => void; folge: string }
export interface Ereignis { id: string; n: string; t: string; wenn?: (s: Stand) => boolean; a: Antwort[] }
const ruf = (n: number) => (s: Stand) => { s.ruf = klemm(s.ruf + n, 0, 100); };
const boden = (n: number) => (s: Stand) => { for (const f of eigene(s)) f.boden = klemm(f.boden + n, 30, 100); };
const lernen = (n: number) => (s: Stand) => { for (const p of s.leute) p.erf = Math.min(1, p.erf + n); };
export const EREIGNISSE: Ereignis[] = [
  { id: 'dorffest', n: 'Dorffest', t: 'Das Dorf fragt, ob ihr zum Fest etwas beisteuert.', a: [{ n: 'Erntewagen schmücken', d: 'kostet 600 €, macht euch beliebt', geld: -600, tu: ruf(8), folge: 'Der Wagen war das Gespräch des Abends.' }, { n: 'Kuchen backen', d: 'kostet nichts, freut ein paar Leute', tu: ruf(3), folge: 'Kein Krümel blieb übrig.' }] },
  { id: 'storch', n: 'Störche auf dem Dach', t: 'Ein Storchenpaar sucht einen Platz zum Nisten.', a: [{ n: 'Horst bauen', d: 'kostet 400 €, die Störche bleiben', geld: -400, tu: s => { zaehle(s, 'storch'); ruf(5)(s); }, folge: 'Zwei Tage später klapperte es auf dem Hof.' }, { n: 'Natur Natur sein lassen', d: 'sie ziehen weiter', folge: 'Sie nisten jetzt auf dem Kirchturm.' }] },
  { id: 'hund', n: 'Ein Hund ohne Zuhause', t: 'Am Tor sitzt seit gestern ein zotteliger Hund und schaut freundlich.', a: [{ n: 'Er darf bleiben', d: 'ein neuer Hofhund', tu: s => { zaehle(s, 'hund'); lernen(0.03)(s); }, folge: 'Er schläft jetzt am liebsten in der Maschinenhalle.' }, { n: 'Ein gutes Zuhause suchen', d: 'der Bäcker freut sich', tu: ruf(3), folge: 'Er bewacht jetzt die Brötchen.' }] },
  { id: 'schule', n: 'Schulklasse zu Besuch', t: 'Die Grundschule möchte sehen, woher das Brot kommt.', a: [{ n: 'Alle auf den Traktor', d: 'macht euch beliebt', tu: ruf(6), folge: 'Drei Kinder wollen jetzt Landwirt werden.' }, { n: 'Hofführung mit Brotzeit', d: 'kostet 300 €, noch beliebter', geld: -300, tu: ruf(9), folge: 'Es kam ein sehr großes Dankesbild.' }] },
  { id: 'tauschring', n: 'Altes Stück im Schuppen', t: 'Hinter der Scheune steht unter einer Plane ein alter Brummer 45.', wenn: s => !s.gehabt.includes('tauschring'), a: [{ n: 'Herrichten', d: 'Er gehört danach zu deinem Fuhrpark und wird mit den Jahren wertvoller.', geld: -1800, tu: s => notiere(s, stelleHin(s, 't45', 46, 'kauf', { bj: Math.floor(s.t / 360) - 34, std: 9200, eig: ['treu', 'klassiker'] }), 'Im Schuppen unter einer Plane gefunden.'), folge: 'Beim dritten Versuch sprang er an.' }, { n: 'An einen Sammler geben', d: 'bringt 2.200 €', geld: 2200, folge: 'Der Sammler hatte Tränen in den Augen.' }] },
  { id: 'bienen', n: 'Imkerin sucht Stellplatz', t: 'Eine Imkerin möchte Bienenkästen am Feldrand aufstellen.', a: [{ n: 'Sehr gern', d: 'Bienen helfen Raps und Bohnen', tu: s => { zaehle(s, 'bienen'); s.jahrgang *= 1.03; ruf(3)(s); }, folge: 'Zum Dank steht Honig auf dem Küchentisch.' }, { n: 'Gegen Stellmiete', d: 'bringt 350 €', geld: 350, folge: 'Sie zahlt pünktlich, in kleinen Scheinen.' }] },
  { id: 'kurs', n: 'Kurs für die Mannschaft', t: 'Die Berufsschule bietet einen Wintertag zur Technik an.', a: [{ n: 'Alle hinschicken', d: 'kostet 900 €, alle lernen dazu', geld: -900, tu: lernen(0.12), folge: 'Seitdem wird beim Frühstück gefachsimpelt.' }, { n: 'Selbst etwas zeigen', d: 'kostet nichts, alle lernen etwas', tu: lernen(0.05), folge: 'Der Nachmittag endete am Grill.' }] },
  { id: 'kompost', n: 'Kompost übrig', t: 'Die Gemeinde hat guten Kompost abzugeben.', a: [{ n: 'Alles nehmen', d: 'kostet 1.200 € für die Fahrten, Boden +4', geld: -1200, tu: boden(4), folge: 'Es roch eine Woche lang nach Wald.' }, { n: 'Einen Wagen voll', d: 'Boden +1', tu: boden(1), folge: 'Der Garten freut sich auch.' }] },
  { id: 'nachbar', n: 'Nachbar in Not', t: 'Beim Nachbarn steht der Drescher, und er fragt nach Hilfe.', a: [{ n: 'Einfach helfen', d: 'macht euch sehr beliebt', tu: ruf(10), folge: 'Er wird das nicht vergessen.' }, { n: 'Gegen Rechnung', d: 'bringt 1.500 €', geld: 1500, tu: ruf(2), folge: 'Handschlag, erledigt.' }] },
  { id: 'haendler', n: 'Anruf vom Händler', t: 'Der Händler hat etwas Besonderes hereinbekommen und denkt zuerst an euch.', a: [{ n: 'Reservieren', d: 'Ein gepflegter Traktor steht danach günstig bei den Gebrauchten.', tu: s => { const a = neuesAngebot(s, waehle(s, ['t130', 't150'])); a.zustand = 84; a.eig = ['treu', 'sparsam']; a.preis = Math.round(a.preis * 0.85 / 100) * 100; s.gebraucht.unshift(a); }, folge: 'Er steht jetzt bei den Gebrauchten.' }, { n: 'Danke, wir sind versorgt', d: 'nichts passiert', folge: 'Er ruft bestimmt wieder an.' }] },
  { id: 'foto', n: 'Fotografin', t: 'Eine Fotografin möchte den Hof im Abendlicht aufnehmen.', a: [{ n: 'Nur zu', d: 'macht euch bekannter', tu: ruf(5), folge: 'Euer Hof hängt jetzt in der Sparkasse.' }, { n: 'Für ein Honorar', d: 'bringt 400 €', geld: 400, folge: 'Das Bild ist trotzdem schön geworden.' }] },
  { id: 'bluehstreifen', n: 'Blühstreifen', t: 'Der Naturschutzverein bietet Saatgut für Feldränder an.', a: [{ n: 'Aussäen', d: 'Boden +2, macht euch beliebt', tu: s => { boden(2)(s); ruf(4)(s); zaehle(s, 'bluehstreifen'); }, folge: 'Im Sommer summt es überall.' }, { n: 'Dieses Jahr nicht', d: 'nichts passiert', folge: 'Das Saatgut bleibt im Schrank.' }] },
  { id: 'grosseltern', n: 'Sparbuch auf dem Dachboden', t: 'Beim Aufräumen taucht ein altes Sparbuch auf.', wenn: s => !s.gehabt.includes('grosseltern'), a: [{ n: 'In den Hof stecken', d: 'bringt 5.000 €', geld: 5000, folge: 'Oma hätte es so gewollt.' }, { n: 'Fest für alle', d: 'bringt 1.500 €, beliebt und motiviert', geld: 1500, tu: s => { ruf(7)(s); lernen(0.06)(s); }, folge: 'Es wurde lange getanzt.' }] },
  { id: 'wette', n: 'Pflugwettbewerb', t: 'Am Sonntag misst sich die Gegend im Geradeauspflügen.', a: [{ n: 'Antreten', zufall: true, d: 'Je erfahrener dein bester Mann oder deine beste Frau, desto besser die Chance. Sieg: 1.500 € und Ruf +6. Sonst: Alle lernen etwas dazu.', tu: s => { const p = Math.max(...s.leute.map(q => q.erf)); if (zufall(s) < 0.25 + p * 0.6) { buche(s, 'Preisgeld', 1500); ruf(6)(s); melde(s, 'Gewonnen! Die Furche war wie mit dem Lineal gezogen.', 'gut'); chronik(s, 'Pflugwettbewerb gewonnen.'); } else { lernen(0.04)(s); melde(s, 'Knapp daneben, aber viel gelernt.'); } }, folge: '' }, { n: 'Zuschauen und Bratwurst', d: 'ein schöner Tag', tu: ruf(2), folge: 'Die Bratwurst war hervorragend.' }] },
  { id: 'katze', n: 'Kätzchen in der Scheune', t: 'Im Stroh liegen vier kleine Katzen.', a: [{ n: 'Alle behalten', d: 'die Mäuse sind gewarnt', tu: s => { zaehle(s, 'katze'); s.lager.weizen += 2; }, folge: 'Im Lager fehlt seither kein Korn mehr.' }, { n: 'Im Dorf verschenken', d: 'macht euch beliebt', tu: ruf(4), folge: 'Vier Familien sind glücklich.' }] },
  { id: 'baum', n: 'Obstbäume pflanzen', t: 'Die Baumschule hat alte Sorten im Angebot.', a: [{ n: 'Zehn Bäume', d: 'kostet 500 €, macht den Hof schöner', geld: -500, tu: s => { zaehle(s, 'obst'); ruf(4)(s); }, folge: 'In ein paar Jahren gibt es Apfelkuchen.' }, { n: 'Kein Platz', d: 'nichts passiert', folge: 'Vielleicht nächstes Jahr.' }] },
  { id: 'kaffee', n: 'Neue Kaffeemaschine', t: 'Die alte Kaffeemaschine in der Werkstatt gibt auf.', a: [{ n: 'Eine richtig gute', d: 'kostet 700 €, alle sind besser gelaunt', geld: -700, tu: lernen(0.07), folge: 'Pausen dauern jetzt etwas länger, lohnen sich aber.' }, { n: 'Reparieren', d: 'kostet nichts', tu: lernen(0.02), folge: 'Sie röchelt wieder, wie früher.' }] },
  { id: 'laterne', n: 'Laternenumzug', t: 'Die Kinder würden gern über euren Hof ziehen.', a: [{ n: 'Mit Punsch und Stockbrot', d: 'kostet 250 €, macht euch beliebt', geld: -250, tu: ruf(7), folge: 'Der Hof leuchtete bis neun Uhr.' }, { n: 'Gern, einfach durchlaufen', d: 'macht euch etwas beliebter', tu: ruf(3), folge: 'Es klang schön durch die Dämmerung.' }] },
];
export const ereignis = (id: string | null) => EREIGNISSE.find(e => e.id === id) || null;
export function ereignisTag(s: Stand) {
  if (s.ereignis || s.t < s.ereignisAb) return;
  const l = EREIGNISSE.filter(e => (!e.wenn || e.wenn(s)) && !s.gehabt.slice(-9).includes(e.id)); if (!l.length) return;
  s.ereignis = waehle(s, l).id;
}
export interface Wirkung { text: string; gut: boolean }
const mittel = (l: number[]) => l.reduce((a, b) => a + b, 0) / Math.max(1, l.length);
const ZEICHEN: Record<string, string> = { storch: 'Störche auf dem Dach', hund: 'ein Hofhund', bienen: 'Bienen am Feldrand', bluehstreifen: 'Blühstreifen an den Feldern', katze: 'Katzen in der Scheune', obst: 'Obstbäume am Hof' };
/** Vergleicht zwei Spielstände und nennt jede spürbare Veränderung. */
function vergleiche(a: Stand, b: Stand): Wirkung[] {
  const l: Wirkung[] = [], plus = (v: number, n = 0) => (v > 0 ? '+' : '−') + zahl(Math.abs(v), n), dazu = (text: string, v: number) => { l.push({ text, gut: v > 0 }); };
  const geld = b.geld - a.geld, ruf = b.ruf - a.ruf, bd = mittel(eigene(b).map(f => f.boden)) - mittel(eigene(a).map(f => f.boden)), erf = (mittel(b.leute.map(p => p.erf)) - mittel(a.leute.map(p => p.erf))) * 100, ernte = (b.jahrgang / a.jahrgang - 1) * 100, weizen = b.lager.weizen - a.lager.weizen;
  if (Math.abs(geld) >= 1) dazu(`${plus(geld)} €`, geld); if (Math.abs(ruf) >= 0.5) dazu(`Ruf ${plus(ruf)} (dann ${Math.round(b.ruf)})`, ruf); if (Math.abs(bd) >= 0.3) dazu(`Bodengüte ${plus(bd, 1)}`, bd); if (Math.abs(erf) >= 0.5) dazu(`Erfahrung aller Leute ${plus(erf)} %`, erf); if (Math.abs(ernte) >= 0.5) dazu(`Ertrag in diesem Jahr ${plus(ernte)} %`, ernte); if (weizen > 0.1) dazu(`${plus(weizen)} t Weizen`, weizen);
  if (b.maschinen.length > a.maschinen.length) dazu(`neu im Fuhrpark: ${MASCHINEN[b.maschinen.at(-1)!.typ].n}`, 1); if (b.gebraucht.length > a.gebraucht.length) dazu('neues Angebot bei den Gebrauchten', 1);
  for (const k in ZEICHEN) if ((b.zaehler[k] || 0) > (a.zaehler[k] || 0)) dazu(`auf der Karte: ${ZEICHEN[k]}`, 1); return l;
}
/** Vorschau: Was würde diese Antwort bewirken? Der Spielstand bleibt unverändert. */
export function vorschau(s: Stand, i: number): Wirkung[] { const a = ereignis(s.ereignis)?.a[i]; if (!a || a.zufall) return []; const k = structuredClone(s); if (a.geld) buche(k, '-', a.geld); a.tu?.(k); return vergleiche(s, k); }
/** Wofür der Ruf gut ist, in Zahlen. */
export const rufText = (s: Stand) => { const p = Math.round((1 - rufFaktor(s.ruf)) * 100); return `Dein Ruf (${Math.round(s.ruf)} von 100) macht neues Pachtland ${p === 0 ? 'weder teurer noch günstiger' : p > 0 ? `${p} % günstiger` : `${-p} % teurer`}${frei(s, 'vertrag') ? ' und bringt mehr Kundschaft und bessere Verträge' : ''}.`; };
export interface Ergebnis { titel: string; folge: string; wirkung: Wirkung[] }
export function antworte(s: Stand, i: number): Ergebnis | null {
  const e = ereignis(s.ereignis), a = e?.a[i]; if (!e || !a) return null; const vor = structuredClone(s), nr = s.lfd;
  s.ereignis = null; s.gehabt.push(e.id); if (s.gehabt.length > 40) s.gehabt.shift(); s.ereignisAb = s.t + 70 + zufall(s) * 80;
  if (a.geld) buche(s, a.geld > 0 ? 'Sonstiges' : 'Hofleben', a.geld); a.tu?.(s); if (a.folge) melde(s, a.folge, 'gut'); zaehle(s, 'ereignisse');
  const wirkung = vergleiche(vor, s); chronik(s, `${e.n}: ${a.n}.${wirkung.length ? ' ' + wirkung.map(w => w.text.replace(' (dann', ' (jetzt')).join(', ') + '.' : ''}`);
  return { titel: e.n, folge: a.folge || s.log.find(l => l.nr > nr)?.text || '', wirkung };
}
