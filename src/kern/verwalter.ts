// Der Verwalter: findet den größten Engpass und macht höchstens einen Vorschlag.
import { MASCHINEN } from '../daten/maschinen.ts';
import { ARTEN, FRUECHTE, GEBAEUDE, SPIEL } from '../daten/spiel.ts';
import type { Art, GebaeudeId, Stand } from '../typen.ts';
import { bodenSchnitt, eigene, jahrTag, euro, flaeche, frucht, ha, istBio, melde, ort } from './basis.ts';
import { abstand, bauStufe, bauWert, baue, fixkosten, nimmFeld, stelleEin } from './betrieb.ts';
import { hat, kaufe, kaufeGebraucht, leistung, maxPs, mitArt, nameVon, nurGebraucht, typ, ueberhole, ueberholKosten } from './maschinen.ts';

export interface Vorschlag { titel: string; text: string; knopf: string; kosten: number; ort: string; tu?: () => boolean }
/** So viel Geld sollte bis zur nächsten Ernte liegen bleiben: laufende Kosten, Saatgut und Dünger. */
export const polster = (s: Stand) => {
  const monate = Math.max(1, Math.ceil(jahrTag((s.verkauf === 'warten' && s.gebaeude.lager ? 65 : 205) - jahrTag(s.t)) / 30)), milch = bauWert(s, 'stall') * 55 + s.gebaeude.laden * 1100 + s.gebaeude.biogas * 900;
  return Math.max(s.regeln.reserve, 5000 + Math.max(0, fixkosten(s) - milch) * monate * 0.8 + eigene(s).reduce((n, f) => n + ha(s, f) * Math.max(...f.folge.map(k => FRUECHTE[k].kosten + FRUECHTE[k].duenger)), 0) * (monate > 3 ? 0.5 : 0.15));
};
/** Passendes Angebot für eine Geräteart: gebraucht oder neu, groß genug für die Fläche, bezahlbar. */
export function suche(s: Stand, art: Art, minPs = 0, budget = s.geld - polster(s)): { n: string; preis: number; ps: number; l: number; tu: () => boolean } | null {
  const da = mitArt(s, art), best = Math.max(0, ...da.map(art === 'traktor' ? m => typ(m).ps : leistung)), ziel = art === 'traktor' ? 0 : flaeche(s) / 24, kraft = maxPs(s);
  const l = [
    ...(nurGebraucht(s) ? [] : Object.entries(MASCHINEN).filter(([, d]) => d.art === art && !d.nurAlt).map(([t, d]) => ({ n: d.n, typ: t, preis: d.preis, ps: d.ps, l: d.leistung, tu: () => kaufe(s, t, 'neu') }))),
    ...s.gebraucht.filter(a => MASCHINEN[a.typ].art === art && a.zustand > 38).map(a => ({ n: `${MASCHINEN[a.typ].n}, gebraucht`, typ: a.typ, preis: a.preis, ps: MASCHINEN[a.typ].ps, l: MASCHINEN[a.typ].leistung, tu: () => kaufeGebraucht(s, a.nr) })),
  ].filter(x => x.preis <= budget && x.ps >= minPs && (art === 'traktor' || art === 'drescher' || art === 'roder' || x.ps <= kraft));
  if (!l.length) return null;
  const wertung = (x: typeof l[0]) => art === 'traktor' ? (x.ps >= Math.max(minPs, Math.min(220, 90 + flaeche(s) * 0.7)) ? 1000 : x.ps) - x.preis / 4000 : (Math.min(x.l, Math.max(ziel, best * 1.4)) * 1000 - x.preis / 100);
  return l.sort((a, b) => wertung(b) - wertung(a))[0];
}
const TEXT: Record<string, string> = {
  leute: 'Felder warten auf freie Hände.', traktor: 'Alle Traktoren sind unterwegs, während Felder warten.', ps: 'Deinen Traktoren fehlt Kraft für das vorhandene Gerät.', grubber: 'Die Bodenbearbeitung kommt nicht hinterher.', pflug: 'Die Bodenbearbeitung kommt nicht hinterher.', saat: 'Beim Säen stauen sich die Felder.', leger: 'Die Kartoffeln warten auf das Legen.',
  streuer: 'Felder warten auf Dünger.', spritze: 'Die Bestände warten auf Pflege.', striegel: 'Die Bio-Bestände warten auf den Striegel.', maeher: 'Kleegras wartet auf die Ernte.', drescher: 'Reifes Getreide wartet auf den Lohnunternehmer.', roder: 'Hackfrüchte warten auf den Roder.',
};
export function engpass(s: Stand): [string, number] { return Object.entries(s.stau).sort((a, b) => b[1] - a[1])[0] || ['', 0]; }
export function vorschlag(s: Stand): Vorschlag {
  const [k, v] = engpass(s), p = polster(s);
  if (v > 12) {
    if (k === 'leute') return { titel: TEXT.leute, text: `Eine weitere Kraft kostet ${euro(SPIEL.lohn)} im Monat.`, knopf: 'Einstellen', kosten: 0, ort: 'hof', tu: s.geld > SPIEL.lohn * 6 && s.leute.length < SPIEL.maxLeute ? () => { s.stau.leute = 0; return stelleEin(s); } : undefined };
    let art = (k === 'ps' ? 'traktor' : k) as Art, min = 0;
    if (k === 'ps') min = Math.min(...s.maschinen.filter(m => !['traktor', 'drescher', 'roder'].includes(typ(m).art) && typ(m).ps > maxPs(s)).map(m => typ(m).ps), 9999) % 9999 || maxPs(s) * 1.1;
    let a = suche(s, art, min);
    if (a && art !== 'traktor' && art !== 'drescher' && art !== 'roder') { // Bringt das Gerät ohne stärkeren Traktor überhaupt mehr?
      const best = Math.max(0, ...mitArt(s, art).map(leistung)), l = MASCHINEN[Object.keys(MASCHINEN).find(t => MASCHINEN[t].n === a!.n.split(',')[0])!].leistung;
      if (best && l <= best * 1.15 && mitArt(s, art).length > 1) { const t = suche(s, 'traktor', maxPs(s) * 1.25); if (t) { art = 'traktor'; a = t; } }
    }
    const billig = Math.min(...Object.values(MASCHINEN).filter(d => d.art === art && d.ps >= min && !d.nurAlt).map(d => d.preis));
    if (a || billig > s.geld - p) return { titel: TEXT[k] || 'Es stockt.', text: a ? `Passend wäre: ${a.n} für ${euro(a.preis)}.` : `Dafür lohnt sich das Sparen: ${ARTEN[art].kurz}.`, knopf: 'Anschaffen', kosten: a?.preis || 0, ort: 'maschinen', tu: a ? () => { const r = a!.tu(); if (r) s.stau[k] = 0; return r; } : undefined };
  }
  const muede = s.maschinen.filter(m => m.zustand < 40 && m.art !== 'leasing').sort((a, b) => a.zustand - b.zustand).find(m => ueberholKosten(s, m) < s.geld - p);
  if (muede) return { titel: `${nameVon(muede)} ist müde geworden.`, text: `Eine Überholung kostet ${euro(ueberholKosten(s, muede))}.`, knopf: 'Überholen', kosten: ueberholKosten(s, muede), ort: 'maschinen', tu: () => ueberhole(s, muede.id) };
  if (bodenSchnitt(s) < 50) return { titel: 'Deine Böden sind müde.', text: 'Bohnen oder Kleegras in der Fruchtfolge bauen sie wieder auf.', knopf: '', kosten: 0, ort: 'felder' };
  const korn = eigene(s).filter(f => frucht(f).stroh).reduce((n, f) => n + ha(s, f), 0), frei = s.felder.filter(f => !f.besitz).sort((a, b) => ha(s, a) - ha(s, b)).find(f => abstand(s, f) < s.geld - p);
  const gross = (a: Art) => ((a === 'presse' && korn > 100) || (a === 'walze' && korn > 110)) && Math.max(...mitArt(s, a).map(leistung)) < 5;
  const extra = ([['presse', korn > 45], ['walze', korn > 60], ['anhaenger', hat(s, 'drescher') || hat(s, 'roder')], ['lader', flaeche(s) >= 60], ['pflug', flaeche(s) > 90], ['striegel', istBio(s)]] as [Art, boolean][]).find(([a, w]) => w && (!hat(s, a) || (gross(a) && (suche(s, a)?.l || 0) > 5)) && suche(s, a));
  if (extra && (s.maschinen.length < 9 || !frei || s.lfd % 2)) { const a = suche(s, extra[0])!; return { titel: `Eine sinnvolle Ergänzung: ${ARTEN[extra[0]].kurz}.`, text: `${a.n} für ${euro(a.preis)}.`, knopf: 'Anschaffen', kosten: a.preis, ort: 'maschinen', tu: a.tu }; }
  if (frei && v < 25) return { titel: 'Du hast Luft für mehr Fläche.', text: `${ort(s, frei.id).n} mit ${ha(s, frei)} Hektar ist zu haben, Abstand ${euro(abstand(s, frei))}.`, knopf: 'Pachten', kosten: abstand(s, frei), ort: 'felder', tu: () => nimmFeld(s, frei.id, 'pacht') };
  if (s.gebaeude.lager && s.verkauf === 'sofort' && s.geld > p * 1.7) return { titel: 'Dein Lager steht leer.', text: 'Eingelagert bringt die Ernte im Spätwinter mehr.', knopf: 'Künftig einlagern', kosten: 0, ort: 'buero', tu: () => { s.verkauf = 'warten'; return true; } };
  const bau = (['werkstatt', 'lager', 'solar', 'laden', 'stall', 'biogas'] as GebaeudeId[]).find(g => { const st = bauStufe(s, g); return st && s.gebaeude[g] === 0 && st.preis < s.geld - p; }) || (['lager', 'solar', 'laden', 'stall'] as GebaeudeId[]).find(g => { const st = bauStufe(s, g); return st && s.gebaeude[g] && st.preis < s.geld - p; });
  if (bau) { const st = bauStufe(s, bau)!; return { titel: 'Das Konto ist gut gefüllt.', text: `${GEBAEUDE[bau].n} (${st.t}) für ${euro(st.preis)}.`, knopf: 'Bauen', kosten: st.preis, ort: 'hof', tu: () => baue(s, bau) }; }
  return { titel: 'Der Hof läuft rund.', text: 'Lehn dich zurück und schau zu.', knopf: '', kosten: 0, ort: '' };
}
/** Einmal im Monat: kleine Anschaffungen selbst erledigen, wenn der Spieler das erlaubt. */
export function verwalterMonat(s: Stand) {
  if (!s.regeln.verwalter) return; const v = vorschlag(s);
  if (v.tu && v.kosten <= s.regeln.limit && s.geld - v.kosten >= polster(s) && v.tu()) melde(s, `Verwalter: ${v.titel} ${v.text}`, 'gut');
}
