// Bot-Betriebsleiter für das Balancing. Er nutzt dieselben Vorschläge, die auch der Spieler sieht.
import { MASCHINEN } from '../src/daten/maschinen.ts';
import * as K from '../src/kern/index.ts';
import type { Art, FruchtId, GebaeudeId, MarkeId, Stand } from '../src/typen.ts';

export interface Stil { n: string; takt: number; bau?: GebaeudeId[]; folge?: FruchtId[][]; bio?: boolean; marke?: MarkeId; art?: 'neu' | 'gebraucht' | 'leasing' | 'geteilt'; wechsel?: boolean; tilgt?: number }
export const STILE: Stil[] = [
  { n: 'nichts', takt: 0 }, { n: 'ruhig', takt: 30 }, { n: 'fleissig', takt: 6 },
  { n: 'acker', takt: 10, bau: ['lager', 'werkstatt', 'lager', 'solar', 'lager'] },
  { n: 'milch', takt: 10, bau: ['stall', 'stall', 'laden', 'stall', 'solar'], folge: [['klee'], ['weizen', 'gerste', 'klee'], ['klee'], ['mais', 'weizen', 'klee']] },
  { n: 'hackfrucht', takt: 10, bau: ['werkstatt', 'lager', 'solar', 'lager'], folge: [['ruebe', 'weizen', 'kartoffel', 'weizen'], ['kartoffel', 'weizen', 'ruebe', 'weizen'], ['weizen', 'ruebe', 'weizen', 'kartoffel']] },
  { n: 'bio', takt: 10, bio: true, bau: ['laden', 'lager', 'stall', 'laden', 'lager'], folge: [['bohne', 'weizen', 'klee'], ['klee', 'weizen', 'kartoffel'], ['weizen', 'bohne', 'raps', 'klee']] },
  { n: 'energie', takt: 10, bau: ['solar', 'werkstatt', 'biogas', 'solar', 'laden', 'biogas', 'laden'], folge: [['mais', 'weizen'], ['mais', 'bohne', 'weizen'], ['gerste', 'raps', 'mais']] },
];
export function spiele(saatgut: number, stil: Stil, jahre: number, o: Parameters<typeof K.neuesSpiel>[0] = {}) {
  let s = K.neuesSpiel({ saatgut, ...o }); const verlauf: Record<string, number>[] = [], gekauft = new Set<string>(); let klicks = 0, n = 0; const klicksJahr: number[] = [];
  const folgen = (z: Stand) => { if (stil.folge && stil.folge.flat().every(k => K.fruchtFrei(z, k))) z.felder.forEach((f, i) => { if (f.besitz && !f.zuerst) { const q = stil.folge![i % stil.folge!.length]; if (f.folge.join() !== q.join()) { K.setzeFolge(z, f.id, q); klicks++; } } }); };
  const kauf = (art: Art) => {
    const p = s.geld - K.polster(s), ps = K.maxPs(s), l = Object.entries(MASCHINEN).filter(([t, d]) => d.art === art && !d.nurAlt && K.modellFrei(s, t) && (!stil.marke || d.marke === stil.marke) && (['traktor', 'drescher', 'roder'].includes(art) || d.ps <= ps)).sort((a, b) => b[1].leistung + b[1].ps / 999 - a[1].leistung - a[1].ps / 999);
    if (stil.art && !K.frei(s, 'teilen')) return false;
    if (stil.art === 'leasing' && s.geld > 20000) { const t = l.find(([, d]) => d.preis * 0.017 < s.geld / 14); return !!t && K.kaufe(s, t[0], 'leasing'); }
    if (stil.art === 'geteilt') { const t = l.find(([, d]) => d.preis * 0.5 < p); return !!t && K.kaufe(s, t[0], 'geteilt'); }
    if (stil.marke) { const t = l.find(([, d]) => d.preis < p); if (t) return K.kaufe(s, t[0], 'neu'); }
    return false;
  };
  const start = { stau: 0 };
  function entscheide() {
    const [k, v] = K.engpass(s);
    if (stil.marke || stil.art) { if (v > 12 && k !== 'leute' && kauf((k === 'ps' ? 'traktor' : k) as Art)) { s.stau[k] = 0; klicks++; return; } }
    if (stil.bio && !K.istBio(s) && K.frei(s, 'bio')) { K.setzeBio(s, true); klicks++; }
    if (stil.tilgt && K.jahr(s) >= stil.tilgt && s.kredit > 0) { if (s.geld > K.polster(s) + 5000) K.tilge(s, s.geld - K.polster(s)); return; }
    const plan = stil.bau?.find((g, i) => K.bauFrei(s, g) && s.gebaeude[g] < stil.bau!.slice(0, i + 1).filter(x => x === g).length);
    if (plan && v < 25 && K.flaeche(s) > 60) { const st = K.bauStufe(s, plan)!; if (st.preis < s.geld - K.polster(s)) { K.baue(s, plan); klicks++; if (plan === 'lager') s.verkauf = 'warten'; return; } if (st.preis < (s.geld - K.polster(s)) * 3 && K.flaeche(s) > 110) return; }
    if (stil.n === 'milch' && s.gebaeude.stall && s.gebaeude.laden && !s.sortiment.includes('kaese')) K.setzeWare(s, 0, 'kaese');
    let a = K.vorschlag(s); if (stil.bau && a?.id.startsWith('bau_')) { K.legeWeg(s, a.id); a = K.vorschlag(s); }
    if (a?.tu && (!stil.bau || !a.id.startsWith('bau_')) && a.tu()) { klicks++; folgen(s); return; }
    if (s.angebote.length && s.vertraege.length < 2) { const w = s.angebote.find(x => x.preis > K.preis(s, x.frucht)); if (w) { K.nimmVertrag(s, w.nr); klicks++; } }
    if (s.geld > 90000 + K.polster(s) && s.kredit > 0) { K.tilge(s, 50000); klicks++; }
  }
  void start;
  for (let t = 0; t < jahre * 360; t += 0.25) {
    K.schritt(s, 0.25); n += 0.25;
    if (stil.takt && n >= stil.takt) { n = 0; if (s.ereignis) { if (!K.antworte(s, 0)) K.antworte(s, 1); klicks++; } entscheide(); }
    for (const m of s.maschinen) gekauft.add(m.typ);
    if (stil.wechsel && s.kredit <= 0 && K.kannUebergeben(s)) { s = K.uebergib(s, 'kapital', s.karte === 'boerde' ? 'marsch' : 'bergland'); folgen(s); }
    if ((t + 0.25) % 360 === 0) { klicksJahr.push(klicks); klicks = 0; const j = s.jahre[0]; verlauf.push({ geld: Math.round(s.geld / 1000), kredit: Math.round(s.kredit / 1000), ha: K.flaeche(s), boden: Math.round(K.bodenSchnitt(s)), masch: s.maschinen.length, leute: s.leute.length, plus: Math.round((j?.plus || 0) / 1000), ziele: Object.keys(s.ziele).length, stufe: s.stufe }); }
  }
  return { s, verlauf, gekauft, klicksJahr };
}
