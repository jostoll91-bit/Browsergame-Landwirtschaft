// Markt, Lager, Verträge, Gebäude, Betriebszweige, Bank, Monat und Jahr.
import { BIO, BIOGAS, FRUECHTE, GEBAEUDE, HANDEL, JAHRE, KARTEN, KORN, KUH, KUNDEN, LADEN, PROJEKTE, RUECK, SPIEL, WAREN, NAMEN } from '../daten/spiel.ts';
import type { ArbeitId, Feld, FruchtId, GebaeudeId, JahrArt, NebenId, Person, ProjektId, Stand } from '../typen.ts';
import { bodenSchnitt, buche, chronik, eigene, euro, feld, flaeche, ha, istBio, jahr, jahrTag, klemm, melde, monat, ort, waehle, zaehle, zahl, zufall } from './basis.ts';
import { waehleFrucht, zuwachs } from './feldbau.ts';
import { leasingkosten, marktMonat, nameVon, typ } from './maschinen.ts';
import { frei } from './stufen.ts';
import { pruefeZiele } from './ziele.ts';

// ---------------- Gebäude ----------------
export const bauStufe = (s: Stand, k: GebaeudeId) => GEBAEUDE[k].stufen[s.gebaeude[k]] || null;
export const bauWert = (s: Stand, k: GebaeudeId) => s.gebaeude[k] ? GEBAEUDE[k].stufen[s.gebaeude[k] - 1].wert : 0;
export function baue(s: Stand, k: GebaeudeId) {
  const st = bauStufe(s, k); if (!st || s.geld < st.preis) return false;
  buche(s, 'Gebäude', -st.preis); s.gebaeude[k]++;
  if (k === 'laden') { const w = Object.keys(WAREN).find(x => !s.sortiment.includes(x) && (x !== 'kaese' || s.gebaeude.stall)); if (w) s.sortiment.push(w); }
  melde(s, `${GEBAEUDE[k].n}: ${st.t} fertig.`, 'gut'); chronik(s, `${GEBAEUDE[k].n} gebaut: ${st.t}.`); pruefeZiele(s); return true;
}
export function setzeWare(s: Stand, platz: number, ware: string) { if (!WAREN[ware] || s.sortiment.includes(ware) || (ware === 'kaese' && !s.gebaeude.stall) || platz >= s.gebaeude.laden) return false; s.sortiment[platz] = ware; return true; }
export function setzeBio(s: Stand, an: boolean) {
  if (an === istBio(s)) return false; s.bio = { status: an ? 'umstellung' : 'nein', seit: s.t };
  melde(s, an ? `Umstellung auf Bio begonnen. In ${BIO.jahre} Jahren gelten die besseren Preise.` : 'Der Hof wirtschaftet wieder konventionell.', 'gut'); chronik(s, an ? 'Umstellung auf Bio begonnen.' : 'Zurück zur konventionellen Landwirtschaft.'); return true;
}

/** Ein Geschenk ans Dorf: kein Gewinn, aber auf der Karte zu sehen. */
export function stifte(s: Stand, id: ProjektId) {
  const p = PROJEKTE[id]; if (!p || !frei(s, 'projekte') || s.projekte.includes(id) || s.geld < p.preis) return false;
  buche(s, 'Dorfprojekt', -p.preis); s.projekte.push(id); s.ruf = klemm(s.ruf + p.ruf, 0, 100); melde(s, `${p.n}: ${p.folge}`, 'ziel'); chronik(s, `Dem Dorf geschenkt: ${p.n}. ${p.folge}`); pruefeZiele(s); return true;
}

// ---------------- Land ----------------
export const landPreis = (s: Stand, f: Feld) => Math.round(ha(s, f) * SPIEL.kaufHa * KARTEN[s.karte].kaufHa / 100) * 100;
/** Wer einen guten Ruf hat, bekommt Land günstiger: von +6 % bei Ruf 0 bis -24 % bei Ruf 100. */
export const rufFaktor = (ruf: number) => 1.06 - ruf * 0.003;
export const abstand = (s: Stand, f: Feld) => Math.round(ha(s, f) * SPIEL.abstandHa * rufFaktor(s.ruf) / 100) * 100;
export function nimmFeld(s: Stand, id: string, art: 'pacht' | 'kauf') {
  const f = feld(s, id); if (f.besitz === 'kauf' || f.besitz === art) return false;
  const p = art === 'kauf' ? landPreis(s, f) : abstand(s, f); if (s.geld < p) return false;
  buche(s, art === 'kauf' ? 'Landkauf' : 'Pachtabstand', -p);
  if (!f.besitz) { f.stufe = 'stoppel'; f.erledigt = 0; f.offen = null; f.fi = 0; f.stroh = false; waehleFrucht(s, f); }
  f.besitz = art; melde(s, `${ort(s, id).n} (${ha(s, f)} ha) ${art === 'kauf' ? 'gekauft' : 'gepachtet'}.`, 'gut'); chronik(s, `${ort(s, id).n} ${art === 'kauf' ? 'gekauft' : 'gepachtet'}, jetzt ${flaeche(s)} Hektar.`); pruefeZiele(s); return true;
}
export function kuendige(s: Stand, id: string) {
  const f = feld(s, id); if (f.besitz !== 'pacht' || f.stufe === 'wachsen' || f.stufe === 'reif' || s.jobs.some(j => j.feld === id)) return false;
  f.besitz = null; f.stufe = 'stoppel'; f.offen = null; f.fremdAb = s.t; melde(s, `Pacht für ${ort(s, id).n} beendet.`); return true;
}

// ---------------- Leute ----------------
const MAG: (ArbeitId | NebenId)[] = ['ernte', 'boden', 'saat', 'pflege', 'duengen', 'mahd', 'holz', 'stroh'];
export function neuePerson(s: Stand, familie = false): Person { const da = s.leute.map(p => p.n), l = NAMEN.filter(n => !da.includes(n)); return { id: ++s.lfd, n: waehle(s, l.length ? l : NAMEN), familie, mag: waehle(s, MAG), erf: familie ? 0.2 : zufall(s) * 0.15, tage: 0, seit: s.t }; }
export function stelleEin(s: Stand) { if (s.leute.length >= SPIEL.maxLeute) return false; const p = neuePerson(s); s.leute.push(p); melde(s, `${p.n} gehört jetzt zur Mannschaft.`, 'gut'); pruefeZiele(s); return true; }
export function entlasse(s: Stand, id: number) { const p = s.leute.find(x => x.id === id); if (!p || p.familie || s.jobs.some(j => j.wer === id && j.typ !== 'heim')) return false; s.leute = s.leute.filter(x => x !== p); melde(s, `${p.n} verlässt den Hof. Alles Gute!`); return true; }

// ---------------- Markt ----------------
const saison = (t: number) => 1 + 0.19 * Math.cos((jahrTag(t) - 65) / 180 * Math.PI);
/** Wie voll der Markt mit einer Frucht ist: 1 = normaler Preis, darunter drücken die eigenen Verkäufe. */
const nachlass = (voll: number) => Math.max(SPIEL.markt.tief, 1 - Math.max(0, voll - SPIEL.markt.frei) * SPIEL.markt.druck);
const aufnahme = (k: FruchtId) => FRUECHTE[k].ertrag * (k === 'klee' ? 3 : 1) * SPIEL.markt.ha;
export const marktFaktor = (s: Stand, k: FruchtId) => nachlass(s.satt[k]);
/** Preis für die nächste Tonne. */
export const preis = (s: Stand, k: FruchtId) => grundpreis(s, k) * marktFaktor(s, k);
const grundpreis = (s: Stand, k: FruchtId) => FRUECHTE[k].preis * s.markt[k] * (k === 'klee' || FRUECHTE[k].frisch ? 1 : saison(s.t)) * JAHRE[s.jahrArt].preis * (s.bio.status === 'ja' ? k === 'klee' ? BIO.futter : BIO.preis : 1);
export const lagerVoll = (s: Stand) => KORN.reduce((n, k) => n + s.lager[k], 0);
export function verkaufe(s: Stand, k: FruchtId, menge: number) {
  let t = Math.min(menge, s.lager[k]); if (t <= 1e-6) return 0; s.lager[k] -= t; let erloes = 0;
  for (const v of s.vertraege) { // Lieferverträge zuerst
    if (v.frucht !== k || t <= 0) continue; const h = Math.min(t, v.rest); v.rest -= h; t -= h; erloes += h * v.preis;
    if (v.rest < 0.01) { v.rest = 0; erloes += v.bonus; s.erfuellt++; s.ruf = klemm(s.ruf + 6, 0, 100); melde(s, `${v.kunde} ist zufrieden: Vertrag erfüllt, ${euro(v.bonus)} Bonus.`, 'gut'); }
  }
  s.vertraege = s.vertraege.filter(v => v.rest > 0);
  // In kleinen Schritten verkaufen: Jede Tonne füllt den Markt etwas mehr
  if (t > 0) { const n = 12, g = grundpreis(s, k); for (let i = 0; i < n; i++) { erloes += t / n * g * nachlass(s.satt[k] + t / n / 2 / aufnahme(k)); s.satt[k] += t / n / aufnahme(k); } }
  buche(s, k === 'klee' ? 'Futterverkauf' : FRUECHTE[k].frisch ? 'Hackfrüchte' : 'Ernteverkauf', erloes); return erloes;
}
/** Monatlicher Eigenbedarf einer Frucht für Hofladen und Biogas. */
export const bedarf = (s: Stand, k: FruchtId) => (k === 'mais' ? bauWert(s, 'biogas') : 0) + s.sortiment.slice(0, s.gebaeude.laden).reduce((n, w) => n + (WAREN[w].roh === k ? WAREN[w].t : 0), 0);
/** So viel bleibt bis zur nächsten Ernte auf dem Hof. */
export const rueckhalt = (s: Stand, k: FruchtId) => { const b = bedarf(s, k); return b ? b * Math.min(12, Math.ceil(jahrTag(FRUECHTE[k].reif - jahrTag(s.t) + 20) / 30) || 12) : 0; };
export const ueberschuss = (s: Stand, k: FruchtId) => Math.max(0, s.lager[k] - rueckhalt(s, k));
export function verkaufeAlles(s: Stand, teil = 1) { let e = 0; for (const k of HANDEL) e += verkaufe(s, k, ueberschuss(s, k) * teil); if (e > 1) melde(s, `Lager verkauft: ${euro(e)}.`, 'gut'); return e; }
export function einlagern(s: Stand, neu: FruchtId) {
  let e = 0;
  if (FRUECHTE[neu].frisch) e = verkaufe(s, neu, ueberschuss(s, neu));
  else {
    let rest = KORN.reduce((n, k) => n + ueberschuss(s, k), 0) - (s.verkauf === 'sofort' ? 0 : bauWert(s, 'lager'));
    for (const k of [...KORN].sort((a, b) => preis(s, a) / FRUECHTE[a].preis < preis(s, b) / FRUECHTE[b].preis ? 1 : -1)) { if (rest <= 0) break; const t = Math.min(rest, ueberschuss(s, k)); e += verkaufe(s, k, t); rest -= t; }
  }
  if (e > 1) melde(s, `Ernte verkauft: ${euro(e)}.`, 'gut');
}
export const futterJahr = (s: Stand) => bauWert(s, 'stall') * KUH.futterTag * 360 * (s.haltung === 'weide' ? 0.78 : 1);
export function futterUeberschuss(s: Stand) { const z = s.lager.klee - futterJahr(s) * 1.2; if (z > 0) verkaufe(s, 'klee', z); }

// ---------------- Verträge ----------------
export function vertragsMonat(s: Stand) {
  if (!frei(s, 'vertrag')) return;
  s.angebote = s.angebote.filter(v => s.t - v.seit < 330); if (s.angebote.length >= 3) return;
  const baut = new Set(eigene(s).flatMap(f => f.folge)), l = KUNDEN.flatMap(k => k.f.filter(f => baut.has(f)).map(f => [k.n, f] as const)).filter(([n]) => ![...s.angebote, ...s.vertraege].some(v => v.kunde === n)); if (!l.length) return;
  const [kunde, frucht] = waehle(s, l), f = FRUECHTE[frucht], menge = Math.max(10, Math.round(flaeche(s) * (0.2 + zufall(s) * 0.4) * f.ertrag / 10) * 10), p = Math.round(f.preis * (s.bio.status === 'ja' ? BIO.preis : 1) * (1.02 + zufall(s) * 0.1 + s.ruf / 1000));
  s.angebote.push({ nr: ++s.lfd, kunde, frucht, menge, rest: menge, preis: p, bonus: Math.round(menge * p * (0.04 + s.ruf / 2500) / 100) * 100, seit: s.t });
}
export function nimmVertrag(s: Stand, nr: number) { const v = s.angebote.find(x => x.nr === nr); if (!v || s.vertraege.length >= 3) return false; s.angebote = s.angebote.filter(x => x !== v); s.vertraege.push(v); melde(s, `Vertrag mit ${v.kunde}: ${zahl(v.menge)} t ${FRUECHTE[v.frucht].kurz}. Es gibt keine Frist.`, 'gut'); return true; }

// ---------------- Bank ----------------
export const kreditRahmen = (s: Stand) => Math.max(0, 150000 + eigene(s).filter(f => f.besitz === 'kauf').reduce((n, f) => n + ha(s, f), 0) * 3000 - s.kredit);
export function tilge(s: Stand, betrag: number) { const b = Math.min(betrag, s.kredit, s.geld); if (b <= 0) return false; s.kredit -= b; s.geld -= b; pruefeZiele(s); return true; }
export function leihe(s: Stand, betrag: number) { if (kreditRahmen(s) < betrag) return false; s.kredit += betrag; s.geld += betrag; return true; }
export const lohnkosten = (s: Stand) => s.leute.reduce((n, p) => n + (p.familie ? 0 : lohnVon(p)), 0);
/** Wer viel kann, verdient mehr. */
export const lohnVon = (p: Person) => Math.round(SPIEL.lohn * (1 + p.erf * SPIEL.groesse.erfahrung) / 10) * 10;
/** Je größer der eigene Anteil am Land der Gegend, desto mehr verlangen die Verpächter. */
export const pachtHa = (s: Stand) => SPIEL.pachtHa * KARTEN[s.karte].kaufHa * (1 + SPIEL.groesse.pacht * Math.min(1, Math.max(0, flaeche(s) - SPIEL.groesse.abHa) / 200));
export const pachtkosten = (s: Stand) => s.felder.reduce((n, f) => n + (f.besitz === 'pacht' ? ha(s, f) : 0), 0) * pachtHa(s) / 12;
/** Ab einer gewissen Größe braucht der Hof Betriebsleitung, Buchhaltung und mehr Wege. */
export const leitungskosten = (s: Stand) => Math.max(0, flaeche(s) - SPIEL.groesse.abHa) * SPIEL.groesse.jeHa / 12;
export const gebaeudekosten = (s: Stand) => (Object.keys(GEBAEUDE) as GebaeudeId[]).reduce((n, k) => n + GEBAEUDE[k].stufen.slice(0, s.gebaeude[k]).reduce((a, q) => a + q.preis, 0), 0) * (SPIEL.groesse.gebaeude + SPIEL.groesse.jeZweig * Object.values(s.gebaeude).filter(Boolean).length) / 12;
export const allgemeinkosten = (s: Stand) => (flaeche(s) * SPIEL.allgemein + s.maschinen.reduce((n, m) => n + typ(m).preis * SPIEL.unterhalt * (m.art === 'kauf' ? 1 : 0.5), 0)) / 12;
export const fixkosten = (s: Stand) => SPIEL.haushalt + allgemeinkosten(s) + lohnkosten(s) + leasingkosten(s) + pachtkosten(s) + leitungskosten(s) + gebaeudekosten(s) + s.kredit * SPIEL.zins / 12 + Math.min(s.tilgung, s.kredit);

// ---------------- Betriebszweige im Monat ----------------
function zweige(s: Stand) {
  const m = monat(s), d = jahrTag(s.t), kuehe = bauWert(s, 'stall'), bio = s.bio.status === 'ja';
  if (kuehe) {
    const w = s.haltung === 'weide', draussen = w && d >= KUH.weide.von && d <= KUH.weide.bis;
    buche(s, 'Milch', kuehe * KUH.milchTag * (30 - klemm(s.milchBis - s.t + 30, 0, 30) * RUECK.milch) * (w ? KUH.weide.milch : 1) * (bio ? BIO.milch : 1)); buche(s, 'Tierpflege', -kuehe * KUH.pflege);
    const braucht = kuehe * KUH.futterTag * 30 * (draussen ? KUH.weide.futter : 1), da = Math.min(braucht, s.lager.klee); s.lager.klee -= da; buche(s, 'Futterzukauf', -(braucht - da) * KUH.futterPreis * (istBio(s) ? BIO.futter : 1));
  }
  const n = s.gebaeude.laden;
  if (n) {
    let umsatz = 0;
    for (const w of s.sortiment.slice(0, n)) {
      const q = WAREN[w];
      if (q.roh === 'milch') { if (!kuehe) continue; buche(s, 'Milch', -Math.min(kuehe, 24) * KUH.milchTag * 30 * 0.4); umsatz += q.umsatz * Math.min(1, kuehe / 24); continue; }
      const da = Math.min(q.t, s.lager[q.roh]); s.lager[q.roh] -= da; if (da < q.t) buche(s, 'Ware für den Laden', -(q.t - da) * preis(s, q.roh) * LADEN.zukauf); umsatz += q.umsatz;
    }
    buche(s, 'Hofladen', umsatz * (0.75 + s.ruf / 200) * (bio ? BIO.laden : 1) * (m === 11 ? 1.35 : 1) * (1 + (n - 1) * 0.06)); buche(s, 'Ladenkosten', -LADEN.betrieb * n);
  }
  const b = bauWert(s, 'biogas');
  if (b) { const da = Math.min(b, s.lager.mais); s.lager.mais -= da; const kauf = Math.max(0, b * 0.5 - da); if (kauf) buche(s, 'Mais für Biogas', -kauf * preis(s, 'mais') * 1.1); buche(s, 'Biogasstrom', (da + kauf) * BIOGAS.stromJeT); buche(s, 'Biogaskosten', -BIOGAS.betrieb * s.gebaeude.biogas); }
  buche(s, 'Solarstrom', bauWert(s, 'solar') * (1 - 0.75 * Math.cos((m + 0.5) / 6 * Math.PI)));
}
export function neuerMonat(s: Stand) {
  const m = monat(s);
  buche(s, 'Privat', -SPIEL.haushalt); buche(s, 'Versicherung und Büro', -allgemeinkosten(s)); buche(s, 'Löhne', -lohnkosten(s)); buche(s, 'Leasing', -leasingkosten(s)); buche(s, 'Pacht', -pachtkosten(s)); buche(s, 'Betriebsleitung', -leitungskosten(s)); buche(s, 'Gebäudeunterhalt', -gebaeudekosten(s)); buche(s, 'Zinsen', -s.kredit * SPIEL.zins / 12);
  if (s.geld > s.tilgung && s.kredit > 0) { const b = Math.min(s.tilgung, s.kredit); s.kredit -= b; s.geld -= b; }
  zweige(s);
  for (const k in s.markt) { const q = k as FruchtId; s.markt[q] = klemm(s.markt[q] + (1 - s.markt[q]) * 0.12 + (zufall(s) - 0.5) * (FRUECHTE[q].frisch ? 0.17 : 0.11), 0.7, 1.4); }
  for (const k in s.satt) s.satt[k as FruchtId] *= SPIEL.markt.erholung;
  for (const k in s.stau) s.stau[k] *= 0.84;
  marktMonat(s); vertragsMonat(s);
  if (m === 11) buche(s, 'Flächenprämie', flaeche(s) * (SPIEL.praemie + (istBio(s) ? BIO.praemie : 0)));
  // Das Lager wird im Frühjahr in drei Teilen verkauft, damit der Markt nicht auf einmal voll ist
  if (s.verkauf === 'warten' && m >= 1 && m <= 3) verkaufeAlles(s, [0, 1 / 3, 1 / 2, 1][m]);
  if (s.verkauf === 'regel') { let e = 0; for (const k of KORN) { const r = s.regeln.preis[k]; if (m === 5 || (r && preis(s, k) >= r)) e += verkaufe(s, k, ueberschuss(s, k)); } if (e > 1) melde(s, `Verkauft nach deiner Regel: ${euro(e)}.`, 'gut'); }
  if (s.bio.status === 'umstellung' && s.t - s.bio.seit >= BIO.jahre * 360) { s.bio.status = 'ja'; melde(s, 'Der Hof ist jetzt Bio-Betrieb. Ab sofort gelten die besseren Preise.', 'ziel'); chronik(s, 'Als Bio-Betrieb anerkannt.'); }
  if (m === 1) winterwartung(s);
  if (m === 0) neuesJahr(s);
  if (s.geld < SPIEL.dispo) { s.kredit += SPIEL.stundung; s.geld += SPIEL.stundung; zaehle(s, 'stundung'); melde(s, `Die Bank hilft aus: ${euro(SPIEL.stundung)} mehr Kredit. Kein Grund zur Sorge.`, 'warn'); }
  pruefeZiele(s);
}
function winterwartung(s: Stand) {
  let k = 0; for (const x of s.maschinen) if (x.zustand < 88) { k += typ(x).preis * 0.018 * (x.art === 'geteilt' ? 0.5 : 1); x.zustand = Math.min(88, x.zustand + 20); }
  buche(s, 'Wartung', -k); if (k) melde(s, `Winterwartung erledigt: ${euro(k)}.`);
  for (const f of eigene(s)) f.boden = klemm(f.boden + Math.max(0, 60 - f.boden) * SPIEL.erholung + zuwachs(f.boden, (s.gebaeude.stall ? KUH.mist : 0) + (s.gebaeude.biogas ? 1 : 0)), 30, 100);
}
const summe = (o: Record<string, number>) => Object.values(o).reduce((a, b) => a + b, 0);
/** Käufe und Verkäufe von Vermögen zählen nicht zum laufenden Ergebnis. */
export const VERMOEGEN = ['Maschinenkauf', 'Maschinenverkauf', 'Gebäude', 'Landkauf', 'Pachtabstand', 'Zielprämie', 'Überholung', 'Neues Land', 'Dorfprojekt'];
export const laufend = (b: { ein: Record<string, number>; aus: Record<string, number> }) => { const f = (o: Record<string, number>) => Object.entries(o).reduce((n, [k, v]) => n + (VERMOEGEN.includes(k) ? 0 : v), 0); return f(b.ein) - f(b.aus); };
function neuesJahr(s: Stand) {
  const plus = laufend(s.bilanz), e = { jahr: jahr(s) - 1, gen: s.gen, ein: s.bilanz.ein, aus: s.bilanz.aus, plus, flaeche: flaeche(s), geld: s.geld, kredit: s.kredit, art: s.jahrArt, boden: bodenSchnitt(s), maschinen: s.maschinen.length };
  s.jahre.unshift(e); s.jahre.length = Math.min(s.jahre.length, 40); s.bilanz = { ein: {}, aus: {} };
  melde(s, `Jahr ${e.jahr} abgeschlossen, ${JAHRE[e.art].n}: ${plus >= 0 ? 'Überschuss' : 'Minus'} ${euro(Math.abs(plus))}.`, plus >= 0 ? 'gut' : '');
  if (e.art !== 'normal') chronik(s, `Es war ${JAHRE[e.art].n}.`);
  if (s.regeln.tilgen && s.kredit > 0) { const u = s.geld - Math.max(20000, s.regeln.reserve); if (u > 5000) tilge(s, u * 0.5); }
  let w = zufall(s), art: JahrArt = 'normal'; for (const k of ['traum', 'duerre', 'nass'] as JahrArt[]) { if (w < JAHRE[k].anteil) { art = k; break; } w -= JAHRE[k].anteil; }
  s.jahrArt = art; s.jahrgang = JAHRE[art].ertrag * (0.95 + zufall(s) * 0.1);
  for (const x of s.maschinen) if (jahr(s) - x.bj === 25 && x.std > 200) chronik(s, `${nameVon(x)} feiert den 25. Geburtstag.`);
}
export { summe };
