// Ruhige Ereignisse mit zwei bis drei Antworten. Sie warten beliebig lange; nichts geschieht ohne eine Antwort.
import type { FruchtId, Schlag, Stand } from '../typen.ts';
import { MASCHINEN } from '../daten/maschinen.ts';
import { FRUECHTE, KUH, RUECK } from '../daten/spiel.ts';
import { bodenSchnitt, buche, chronik, eigene, euro, ha, jahrTag, klemm, melde, waehle, zaehle, zahl, zufall } from './basis.ts';
import { bauWert, preis, rufFaktor } from './betrieb.ts';
import { erntemenge } from './feldbau.ts';
import { frei } from './stufen.ts';
import { fahrbar, inArbeit, nameVon, neuesAngebot, stelleHin, notiere, typ } from './maschinen.ts';

interface Antwort { n: string; d: string; zufall?: boolean; geld?: number | ((s: Stand) => number); tu?: (s: Stand) => void; folge: string }
export interface Ereignis { id: string; n: string; t: string; wenn?: (s: Stand) => boolean; /** Nur bei Rückschlägen: trifft sofort ein. budget = höchster Schaden in Euro. */ trifft?: (s: Stand, budget: number) => Schlag | null; a: Antwort[] }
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

// ---------------- Rückschläge ----------------
// Der Schaden tritt sofort ein und ist begrenzt. Die Antwort entscheidet nur, was man daraus macht, und verliert durch Warten nichts.
const wert = (anteil: number) => (s: Stand) => Math.round((s.schlag?.wert || 0) * anteil / 100) * 100;
const krankeTage = (s: Stand) => Math.max(0, s.milchBis - s.t), milchVerlust = (s: Stand) => bauWert(s, 'stall') * KUH.milchTag * RUECK.milch;
const wachsend = (s: Stand) => eigene(s).filter(f => f.stufe === 'wachsen' && f.frucht !== 'klee' && f.reif - s.t < 150), erntewert = (s: Stand, l: ReturnType<typeof eigene>) => l.reduce((n, f) => n + erntemenge(s, f) * preis(s, f.frucht), 0);
const beschaedige = (s: Stand, l: ReturnType<typeof eigene>, budget: number) => { const w = erntewert(s, l), a = Math.min(RUECK.ernte, budget / Math.max(1, w)); for (const f of l) f.schaden = Math.min(0.6, 1 - (1 - (f.schaden || 0)) * (1 - a)); return { anteil: Math.round(a * 100), wert: a * w }; };
export const RUECKSCHLAEGE: Ereignis[] = [
  { id: 'hagel', n: 'Hagelschauer', t: 'Ein Hagelschauer ist über die Felder gezogen.', wenn: s => jahrTag(s.t) > 125 && jahrTag(s.t) < 190 && wachsend(s).length > 0,
    trifft: (s, b) => { const k = waehle(s, wachsend(s)).frucht, l = wachsend(s).filter(f => f.frucht === k), r = beschaedige(s, l, b); return { text: `Getroffen hat es alles, was gerade empfindlich ist: ${FRUECHTE[k].kurz}, ${zahl(l.reduce((n, f) => n + ha(s, f), 0))} Hektar. Dort wird die Ernte um ${r.anteil} % kleiner.`, hilft: 'Hagel trifft immer nur eine Frucht. Wer Verschiedenes anbaut, verliert weniger.', wert: r.wert, frucht: k }; },
    a: [{ n: 'Beschädigtes als Futter verkaufen', d: 'bringt einen Teil des Schadens zurück', geld: wert(0.3), folge: 'Der Schäfer aus dem Nachbarort hat gern genommen, was übrig war.' }, { n: 'Als Dünger liegen lassen', d: 'gut für den Boden', tu: boden(2), folge: 'Die Regenwürmer freuen sich.' }] },
  { id: 'trocken', n: 'Wochen ohne Regen', t: 'Seit Wochen ist kaum Regen gefallen.', wenn: s => jahrTag(s.t) > 130 && jahrTag(s.t) < 200 && wachsend(s).length > 1,
    trifft: (s, b) => { const gut = bodenSchnitt(s) >= 70, l = wachsend(s), r = beschaedige(s, l, gut ? b / 2 : b); return { text: `Auf allen Feldern mit wachsender Frucht wird die Ernte um ${r.anteil} % kleiner.`, hilft: gut ? 'Dein guter Boden hält das Wasser. Ohne ihn wäre der Schaden doppelt so groß.' : 'Ab einer Bodengüte von 70 halbiert sich der Schaden. Bohnen und Kleegras verbessern den Boden.', wert: r.wert }; },
    a: [{ n: 'Stroh und Futter verkaufen', d: 'jetzt sind die Preise dafür hoch', geld: wert(0.25), folge: 'Halb so wild: Beim Futter war die Nachfrage groß.' }, { n: 'Den Nachbarn aushelfen', d: 'macht euch sehr beliebt', tu: ruf(10), folge: 'Drei Höfe haben noch Futter für ihre Tiere, dank euch.' }] },
  { id: 'sturm', n: 'Sturmschaden', t: 'In der Nacht hat ein Sturm am Hallendach gerissen.', wenn: s => jahrTag(s.t) > 285 || jahrTag(s.t) < 75,
    trifft: (s, b) => { const w = Math.round(b * (s.gebaeude.werkstatt ? 0.5 : 1) * (s.zaehler.dach ? 0.5 : 1) / 100) * 100; buche(s, 'Rückschläge', -w); return { text: `Das Dach ist wieder dicht. Die Reparatur hat ${euro(w)} gekostet.`, hilft: s.gebaeude.werkstatt ? 'Mit deiner Werkstatt habt ihr das meiste selbst gemacht: nur halb so teuer.' : 'Eine Werkstatt halbiert solche Kosten.', wert: w }; },
    a: [{ n: 'Umgestürzte Bäume als Brennholz verkaufen', d: 'bringt einen Teil zurück', geld: wert(0.35), folge: 'Das halbe Dorf heizt jetzt mit eurem Holz.' }, { n: 'Dach gleich verstärken', d: 'der nächste Sturm wird nur halb so teuer', geld: s => -wert(0.3)(s), tu: s => zaehle(s, 'dach'), folge: 'Beim nächsten Sturm schlaft ihr ruhiger.' }] },
  { id: 'preissturz', n: 'Preissturz', t: 'Auf dem Weltmarkt gibt es plötzlich zu viel von einer Ware.', wenn: s => eigene(s).some(f => f.folge.some(k => k !== 'klee')),
    trifft: (s, b) => { const alle = eigene(s).flatMap(f => f.folge.filter(k => k !== 'klee').map(k => [k, ha(s, f) * FRUECHTE[k].ertrag / f.folge.length * preis(s, k)] as const)), k = waehle(s, alle)[0] as FruchtId, jahr = alle.filter(q => q[0] === k).reduce((n, q) => n + q[1], 0), p = Math.min(RUECK.preis, b / Math.max(1, jahr)); s.markt[k] *= 1 - p; return { text: `${FRUECHTE[k].kurz} bringt gerade ${Math.round(p * 100)} % weniger. Der Preis erholt sich über einige Monate.`, hilft: s.gebaeude.lager ? 'In deinem Lager kannst du die Ernte liegen lassen, bis die Preise wieder steigen.' : 'Mit einem Getreidelager kannst du warten, bis die Preise wieder steigen.', wert: p * jahr, frucht: k }; },
    a: [{ n: 'Gemeinsam mit der Genossenschaft verkaufen', d: 'der Preis erholt sich schneller', tu: s => { const k = s.schlag?.frucht; if (k) s.markt[k] += Math.max(0, 1 - s.markt[k]) * 0.6; }, folge: 'Zusammen habt ihr einen besseren Preis ausgehandelt.' }, { n: 'Mehl und Körner ans Dorf verschenken', d: 'macht euch beliebt', tu: ruf(8), folge: 'Im Dorf riecht es heute überall nach frischem Brot.' }] },
  { id: 'kuehe', n: 'Husten im Kuhstall', t: 'Einige Kühe sind krank. Es ist nichts Schlimmes, aber sie geben weniger Milch.', wenn: s => s.gebaeude.stall > 0 && s.milchBis < s.t,
    trifft: (s, b) => { const weide = s.haltung === 'weide', tage = Math.round(klemm(b / milchVerlust(s), 15, 90) * (weide ? 0.6 : 1)); s.milchBis = s.t + tage; return { text: `Sie brauchen etwa ${tage} Tage, bis alle wieder gesund sind. So lange gibt es ${Math.round(RUECK.milch * 100)} % weniger Milch.`, hilft: weide ? 'Auf der Weide erholen sie sich fast doppelt so schnell.' : 'Auf der Weide erholen sich Kühe fast doppelt so schnell.', wert: tage * milchVerlust(s) }; },
    a: [{ n: 'Die Tierärztin kommt täglich', d: 'alle sind sofort wieder gesund', geld: s => -Math.round(krankeTage(s) * milchVerlust(s) * 0.5 / 100) * 100, tu: s => { s.milchBis = Math.min(s.milchBis, s.t); }, folge: 'Alle fressen wieder mit Appetit.' }, { n: 'Ruhe und warmer Tee', d: 'sie werden von allein gesund', folge: 'Das ganze Team kümmert sich rührend.' }] },
  { id: 'motor', n: 'Motorschaden', t: 'Eine Maschine ist auf dem Hof stehen geblieben.', wenn: s => s.maschinen.some(m => fahrbar(m) && m.art === 'kauf' && m.zustand < 80 && m.kaputt <= s.t && !inArbeit(s, m)),
    trifft: (s, b) => { const m = s.maschinen.filter(q => fahrbar(q) && q.art === 'kauf' && q.zustand < 80 && q.kaputt <= s.t && !inArbeit(s, q)).sort((x, y) => typ(y).preis - typ(x).preis)[0], w = Math.round(Math.min(b, typ(m).preis * 0.15) * (s.gebaeude.werkstatt ? 0.5 : 1) / 100) * 100, tage = s.gebaeude.werkstatt ? 12 : 25; buche(s, 'Rückschläge', -w); m.kaputt = s.t + tage; notiere(s, m, `Motorschaden, repariert für ${euro(w)}.`); return { text: `${nameVon(m)} steht ${tage} Tage in der Werkstatt. Die Reparatur kostet ${euro(w)}.`, hilft: s.gebaeude.werkstatt ? 'Deine Werkstatt hat Zeit und Kosten halbiert.' : 'Eine Werkstatt halbiert Zeit und Kosten. Maschinen über 80 % Zustand trifft es nie.', wert: w, m: m.id }; },
    a: [{ n: 'Austauschmotor einbauen', d: 'sofort wieder einsatzbereit, Zustand mindestens 85 %', geld: s => -wert(0.5)(s), tu: s => { const m = s.maschinen.find(q => q.id === s.schlag?.m); if (m) { m.kaputt = 0; m.zustand = Math.max(85, m.zustand); } }, folge: 'Er läuft leiser als je zuvor.' }, { n: 'In Ruhe reparieren', d: 'dabei lernen alle etwas', tu: lernen(0.03), folge: 'Jetzt weiß jeder, wo die Ölleitung sitzt.' }] },
];
export const ereignis = (id: string | null) => EREIGNISSE.find(e => e.id === id) || RUECKSCHLAEGE.find(e => e.id === id) || null;
export const betrag = (s: Stand, a: Antwort) => typeof a.geld === 'function' ? a.geld(s) : a.geld || 0;
/** Höchster Schaden, den der Hof gerade gut verkraftet. */
export function schadenBudget(s: Stand) {
  const l = s.jahre.filter(j => j.gen === s.gen).slice(0, 3), plus = Math.max(RUECK.mindest, l.reduce((n, j) => n + j.plus, 0) / Math.max(1, l.length));
  return Math.min(plus * (RUECK.anteil[0] + zufall(s) * RUECK.anteil[1]), Math.max(0, s.geld) * RUECK.konto);
}
function rueckschlagTag(s: Stand) {
  if (!s.rueck || s.stufe < 4) return false;
  if (!s.rueckAb) { s.rueckAb = s.t + RUECK.erst[0] + zufall(s) * RUECK.erst[1]; return false; }
  if (s.t < s.rueckAb) return false;
  const l = RUECKSCHLAEGE.filter(e => e.wenn!(s) && !s.schlaege.slice(-2).includes(e.id)); if (!l.length) return false;
  const b = schadenBudget(s); if (b < RUECK.klein) { s.rueckAb = s.t + 60; return false; }
  const e = waehle(s, l); s.schlag = e.trifft!(s, b); if (!s.schlag) return false;
  s.ereignis = e.id; s.schlaege = [...s.schlaege, e.id].slice(-3); s.rueckAb = s.t + RUECK.pause[0] + zufall(s) * RUECK.pause[1]; zaehle(s, 'rueckschlag');
  melde(s, `${e.n}: ${s.schlag.text}`, 'warn'); chronik(s, `${e.n}. ${s.schlag.text}`); return true;
}
/** Löst einen bestimmten Rückschlag aus, für Tests. */
export function loeseAus(s: Stand, id: string, budget: number) { const e = RUECKSCHLAEGE.find(q => q.id === id)!; s.schlag = e.trifft!(s, budget); s.ereignis = id; return s.schlag; }
export function ereignisTag(s: Stand) {
  if (s.ereignis || rueckschlagTag(s) || s.t < s.ereignisAb) return;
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
  const steht = (z: Stand) => z.maschinen.filter(m => m.kaputt > z.t).length, zust = (z: Stand) => mittel(z.maschinen.map(m => m.zustand));
  if (steht(b) < steht(a)) dazu('Maschine sofort wieder da', 1); if (zust(b) - zust(a) > 0.2) dazu('Zustand der Maschine besser', 1); if (a.milchBis > a.t && b.milchBis <= b.t) dazu('Milch sofort wieder normal', 1);
  for (const k in b.markt) { const q = k as FruchtId, v = Math.round((b.markt[q] / a.markt[q] - 1) * 100); if (Math.abs(v) >= 1) dazu(`${FRUECHTE[q].kurz}preis ${plus(v)} %`, v); }
  if ((b.zaehler.dach || 0) > (a.zaehler.dach || 0)) dazu('nächster Sturm nur halb so teuer', 1);
  for (const k in ZEICHEN) if ((b.zaehler[k] || 0) > (a.zaehler[k] || 0)) dazu(`auf der Karte: ${ZEICHEN[k]}`, 1); return l;
}
/** Vorschau: Was würde diese Antwort bewirken? Der Spielstand bleibt unverändert. */
export function vorschau(s: Stand, i: number): Wirkung[] { const a = ereignis(s.ereignis)?.a[i]; if (!a || a.zufall) return []; const k = structuredClone(s), g = betrag(k, a); if (g) buche(k, '-', g); a.tu?.(k); return vergleiche(s, k); }
/** Wofür der Ruf gut ist, in Zahlen. */
export const rufText = (s: Stand) => { const p = Math.round((1 - rufFaktor(s.ruf)) * 100); return `Dein Ruf (${Math.round(s.ruf)} von 100) macht neues Pachtland ${p === 0 ? 'weder teurer noch günstiger' : p > 0 ? `${p} % günstiger` : `${-p} % teurer`}${frei(s, 'vertrag') ? ' und bringt mehr Kundschaft und bessere Verträge' : ''}.`; };
export interface Ergebnis { titel: string; folge: string; wirkung: Wirkung[] }
export function antworte(s: Stand, i: number): Ergebnis | null {
  const e = ereignis(s.ereignis), a = e?.a[i]; if (!e || !a) return null; const g = betrag(s, a); if (g < 0 && s.geld < -g) return null; const vor = structuredClone(s), nr = s.lfd;
  const rueck = !!e.trifft; s.ereignis = null; if (!rueck) { s.gehabt.push(e.id); if (s.gehabt.length > 40) s.gehabt.shift(); } s.ereignisAb = s.t + 70 + zufall(s) * 80;
  if (g) buche(s, g > 0 ? 'Sonstiges' : rueck ? 'Rückschläge' : 'Hofleben', g); a.tu?.(s); s.schlag = null; if (a.folge) melde(s, a.folge, 'gut'); zaehle(s, 'ereignisse');
  const wirkung = vergleiche(vor, s); chronik(s, `${e.n}: ${a.n}.${wirkung.length ? ' ' + wirkung.map(w => w.text.replace(' (dann', ' (jetzt')).join(', ') + '.' : ''}`);
  return { titel: e.n, folge: a.folge || s.log.find(l => l.nr > nr)?.text || '', wirkung };
}
