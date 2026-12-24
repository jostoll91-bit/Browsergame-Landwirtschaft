// Der Rat: höchstens ein Hinweis zur Zeit. Er sagt, was los ist, was Abwarten kostet und was genau hilft.
import { MASCHINEN } from '../daten/maschinen.ts';
import { ARBEIT, ARTEN, BIO, FRUECHTE, GEBAEUDE, HANDEL, LAND, LOHN, PROJEKTE, SPIEL } from '../daten/spiel.ts';
import type { ArbeitId, Art, Feld, GebaeudeId, ProjektId, Stand } from '../typen.ts';
import { bodenSchnitt, eigene, euro, flaeche, ha, istBio, jahrTag, melde, ort, zahl } from './basis.ts';
import { abstand, bauStufe, bauWert, baue, fixkosten, marktFaktor, nimmFeld, stelleEin, stifte } from './betrieb.ts';
import { freieLeute, geraeteFuer, gespann, lohnsatz } from './arbeit.ts';
import { hat, kaufe, kaufeGebraucht, leistung, maxPs, mitArt, nameVon, nurGebraucht, typ, ueberhole, ueberholKosten } from './maschinen.ts';
import { kaufeLand, neuesLand } from './stand.ts';
import { bauFrei, frei, modellFrei, naechsteStufe } from './stufen.ts';

/** titel = was ist los, warum = was es ausmacht, was = konkreter Gegenstand, nutzen = was er bringt, warten = was passiert, wenn man nichts tut. */
export interface Vorschlag { id: string; titel: string; warum: string; was?: { typ?: string; n: string }; nutzen: string; warten: string; knopf: string; kosten: number; ort: string; art?: Art; tu?: () => boolean }
/** So viel Geld sollte bis zur nächsten Ernte liegen bleiben: laufende Kosten, Saatgut und Dünger. */
export const polster = (s: Stand) => {
  // Große Höfe haben höhere laufende Kosten und brauchen ein dickeres Polster
  const q = Math.max(0, Math.min(1, (flaeche(s) - 100) / 100)), monate = Math.max(1, Math.ceil(jahrTag((s.verkauf === 'warten' && s.gebaeude.lager ? 65 : 205) - jahrTag(s.t)) / 30)), milch = bauWert(s, 'stall') * 55 + s.gebaeude.laden * 1100 + s.gebaeude.biogas * 900;
  return Math.max(s.regeln.reserve, 3000 + Math.max(0, fixkosten(s) - milch) * monate * (0.65 + q * 0.2) + eigene(s).reduce((n, f) => n + ha(s, f) * Math.max(...f.folge.map(k => FRUECHTE[k].kosten + FRUECHTE[k].duenger)), 0) * (monate > 3 ? 0.36 + q * 0.18 : 0.12 + q * 0.1));
};
export interface Fund { n: string; typ: string; preis: number; ps: number; l: number; tu: () => boolean }
const faehrt = (a: Art) => a === 'traktor' || a === 'drescher' || a === 'roder';
/** Passendes Angebot für eine Geräteart: gebraucht oder neu, groß genug für die Fläche, bezahlbar. */
export function suche(s: Stand, art: Art, minPs = 0, budget = s.geld - polster(s)): Fund | null {
  const best = Math.max(0, ...mitArt(s, art).map(art === 'traktor' ? m => typ(m).ps : leistung)), ziel = art === 'traktor' ? 0 : flaeche(s) / 24, kraft = maxPs(s);
  const l: Fund[] = [
    ...(nurGebraucht(s) ? [] : Object.entries(MASCHINEN).filter(([t, d]) => d.art === art && !d.nurAlt && modellFrei(s, t)).map(([t, d]) => ({ n: d.n, typ: t, preis: d.preis, ps: d.ps, l: d.leistung, tu: () => kaufe(s, t, 'neu') }))),
    ...(frei(s, 'gebraucht') ? s.gebraucht : []).filter(a => MASCHINEN[a.typ].art === art && a.zustand > 38 && modellFrei(s, a.typ)).map(a => ({ n: `${MASCHINEN[a.typ].n} (gebraucht)`, typ: a.typ, preis: a.preis, ps: MASCHINEN[a.typ].ps, l: MASCHINEN[a.typ].leistung, tu: () => kaufeGebraucht(s, a.nr) })),
  ].filter(x => x.preis <= budget && x.ps >= minPs && (faehrt(art) || x.ps <= kraft));
  const wertung = (x: Fund) => art === 'traktor' ? (x.ps >= Math.max(minPs, Math.min(220, 90 + flaeche(s) * 0.7)) ? 1000 : x.ps) - x.preis / 4000 : (Math.min(x.l, Math.max(ziel, best * 1.4)) * 1000 - x.preis / 100);
  return l.sort((a, b) => wertung(b) - wertung(a))[0] || null;
}
const proz = (v: number) => Math.round(v * 100) + ' %';
/** Was es kostet, wenn eine Arbeit liegen bleibt. */
export function folgeText(s: Stand, a: ArbeitId): string {
  switch (a) {
    case 'boden': return 'Kommt der Grubber spät, verschiebt sich auch die Saat.'; case 'saat': return 'Eine späte Saat kostet bis zu 20 % Ertrag.';
    case 'duengen': return `Ohne Dünger fehlen ${proz(1 - SPIEL.ohneDuenger)} Ertrag.`; case 'pflege': return `Ohne Pflege fehlen ${proz(1 - (istBio(s) ? BIO.ohnePflege : SPIEL.ohnePflege))} Ertrag.`;
    case 'ernte': return `Reifes verliert nach zwei Wochen jeden Tag ${zahl(SPIEL.verlustTag * 100, 1)} % Ertrag.`; case 'mahd': return 'Wird der Schnitt spät, fällt der nächste eventuell aus.'; case 'stroh': return 'Bleibt das Stroh liegen, entgeht dir nur ein kleiner Zuverdienst.';
  }
}
/** Der Satz, der dem Spieler sagt, dass er nichts tun muss, und was dann geschieht. */
function wartenText(s: Stand, a: ArbeitId, f?: Feld) {
  if (a === 'stroh') return ''; const an = a === 'ernte' ? s.lohn.ernte : s.lohn.rest, tage = a === 'ernte' ? LOHN.warteErnte : LOHN.warteRest;
  return an ? `Nach ${tage} Tagen übernimmt der Lohnunternehmer, für ${lohnsatz(f?.frucht || 'weizen', a)} € je Hektar.` : 'Deine Leute holen es nach, sobald etwas frei ist.';
}
/** Erklärt zu einem wartenden Feld, woran es liegt. null, wenn nichts wartet. */
export function warum(s: Stand, f: Feld): { was: string; grund: string; folge: string; dann: string } | null {
  if (!f.offen || s.jobs.some(j => j.typ === 'feld' && j.feld === f.id)) return null;
  const a = f.offen, arten = geraeteFuer(f.frucht, a), g = gespann(s, arten), art = arten[0];
  const grund = ARBEIT[a].trocken && s.regen ? 'Es regnet. Sobald es trocken ist, geht es weiter.' : g.m ? (freieLeute(s) < 1 ? 'Alle deine Leute sind gerade beschäftigt.' : 'Gleich fährt jemand los.') : !hat(s, art) ? `Du hast dafür kein eigenes Gerät (${ARTEN[art].kurz}).` : g.grund === 'traktor' ? 'Alle Traktoren sind gerade unterwegs.' : g.grund === 'ps' ? 'Den freien Traktoren fehlt die Kraft für das Gerät.' : `${ARTEN[art].kurz} ist gerade auf einem anderen Feld.`;
  return { was: ARBEIT[a].n, grund, folge: folgeText(s, a), dann: wartenText(s, a, f) };
}
const GRUND_ARBEIT: Partial<Record<string, ArbeitId>> = { boden: 'boden', saat: 'saat', pflege: 'duengen', drescher: 'ernte', roder: 'ernte', wagen: 'mahd' };
const TITEL: Record<string, string> = { leute: 'Es fehlen freie Hände', traktor: 'Alle Traktoren sind ausgelastet', ps: 'Dein Traktor ist zu schwach fürs Gerät', boden: 'Der Grubber kommt nicht hinterher', saat: 'Beim Säen stauen sich die Felder', pflege: 'Düngen und Pflegen dauert zu lange', wagen: 'Das Kleegras wartet aufs Bergen', drescher: 'Reifes Getreide wartet', roder: 'Rüben und Kartoffeln warten' };
export function engpass(s: Stand): [string, number] { return Object.entries(s.stau).sort((a, b) => b[1] - a[1])[0] || ['', 0]; }
/** Was bringt der Kauf, in einem Satz? */
export function nutzen(s: Stand, t: string): string {
  const d = MASCHINEN[t], l = zahl(leistung({ typ: t, eig: [] }), 1), da = mitArt(s, d.art);
  if (d.art === 'traktor') { const m = maxPs(s); return d.ps > m ? `Zieht größere Geräte: ${d.ps} statt bisher ${m} PS.` : 'Ein weiteres Gespann kann gleichzeitig arbeiten.'; }
  if (!da.length) return d.art === 'drescher' || d.art === 'roder' ? `Du drischst selbst, ${l} Hektar am Tag, und sparst den Lohnunternehmer.`.replace('drischst', d.art === 'roder' ? 'rodest' : 'drischst') : `Schafft ${l} Hektar am Tag.`;
  const best = Math.max(...da.map(leistung)); return leistung({ typ: t, eig: [] }) > best * 1.1 ? `Schafft ${l} statt ${zahl(best, 1)} Hektar am Tag.` : `Arbeitet neben ${nameVon(da[0])} auf einem zweiten Feld.`;
}
const kauf = (s: Stand, id: string, titel: string, warumText: string, warten: string, art: Art, a: Fund | null, minPs = 0): Vorschlag | null => {
  if (a) return { id, titel, warum: warumText, was: { typ: a.typ, n: a.n }, nutzen: nutzen(s, a.typ), warten, knopf: 'Kaufen', kosten: a.preis, ort: 'maschinen', art, tu: () => { const r = a.tu(); if (r) for (const k of [id, 'ps', art]) if (s.stau[k]) s.stau[k] = 0; return r; } };
  const z = suche(s, art, minPs, Infinity); if (!z) return null;
  return { id, titel, warum: warumText, was: { typ: z.typ, n: z.n }, nutzen: `${nutzen(s, z.typ)} Kostet ${euro(z.preis)}. ${s.geld > z.preis ? 'Bis zur nächsten Ernte wäre das knapp.' : `Es fehlen noch ${euro(z.preis - s.geld)}.`}`, warten, knopf: '', kosten: 0, ort: 'maschinen', art };
};
function* ideen(s: Stand): Generator<Vorschlag | null> {
  const [k, v] = engpass(s), p = polster(s), luft = s.geld - p;
  if (v > 12) {
    const a = GRUND_ARBEIT[k], wart = a ? folgeText(s, a) : 'Wartende Felder bringen am Ende etwas weniger Ertrag.', dann = wartenText(s, a || 'boden');
    if (k === 'leute') { if (frei(s, 'leute') && s.leute.length < SPIEL.maxLeute) yield { id: k, titel: TITEL.leute, warum: 'Pro Person fährt eine Maschine, und mehrere Felder warten.', was: { n: 'Eine Person einstellen' }, nutzen: `Kostet ${euro(SPIEL.lohn)} im Monat.`, warten: dann, knopf: 'Einstellen', kosten: 0, ort: 'hof', tu: s.geld > SPIEL.lohn * 6 ? () => { s.stau.leute = 0; return stelleEin(s); } : undefined }; }
    else {
      let art = (k === 'ps' ? 'traktor' : k) as Art, min = 0;
      if (k === 'ps') { const n = s.maschinen.filter(m => !faehrt(typ(m).art) && typ(m).ps > maxPs(s)).map(m => typ(m).ps); min = n.length ? Math.min(...n) : maxPs(s) * 1.1; }
      if (Object.keys(MASCHINEN).some(t => MASCHINEN[t].art === art && modellFrei(s, t))) {
        let f = suche(s, art, min);
        if (f && !faehrt(art)) { const best = Math.max(0, ...mitArt(s, art).map(leistung)); if (best && f.l <= best * 1.15 && mitArt(s, art).length > 1) { const t = suche(s, 'traktor', maxPs(s) * 1.25); if (t) { art = 'traktor'; f = t; } } }
        const hinweis = art === 'traktor' && k !== 'traktor' && k !== 'ps' ? `${wart} Ein größeres Gerät braucht zuerst mehr Zugkraft.` : wart;
        yield kauf(s, k, TITEL[k] || 'Es stockt', hinweis, dann, art, f, min);
      }
    }
  }
  const muede = s.maschinen.filter(m => m.zustand < 40 && m.art !== 'leasing').sort((a, b) => a.zustand - b.zustand).find(m => ueberholKosten(s, m) < luft);
  if (muede) yield { id: 'muede', titel: `${nameVon(muede)} fällt öfter aus`, warum: `Der Zustand liegt nur noch bei ${Math.round(muede.zustand)} %.`, was: { typ: muede.typ, n: 'Komplett überholen' }, nutzen: 'Danach ist sie fast wie neu.', warten: 'Sie fährt auch so weiter, macht aber ab und zu ein paar Tage Pause.', knopf: 'Überholen', kosten: ueberholKosten(s, muede), ort: 'maschinen', tu: () => ueberhole(s, muede.id) };
  if (bodenSchnitt(s) < 50) yield { id: 'boden_muede', titel: 'Deine Böden werden müde', warum: `Im Schnitt ${Math.round(bodenSchnitt(s))} von 100. Das drückt den Ertrag auf allen Feldern.`, was: { n: 'Bohnen in die Fruchtfolge nehmen' }, nutzen: 'Jede Bohnenernte bringt bis zu 8 Punkte zurück.', warten: 'Im Winter erholt sich der Boden langsam von selbst.', knopf: '', kosten: 0, ort: 'felder' };
  if (frei(s, 'drescher') && !hat(s, 'drescher')) { const f = suche(s, 'drescher', 0, s.geld - p * 0.6); yield kauf(s, 'drescher', 'Zeit für den eigenen Mähdrescher', `Der Lohnunternehmer kostet dich ${ARBEIT.ernte.lohn} € je Hektar und kommt erst nach einer Weile.`, 'Der Lohnunternehmer drischt weiter für dich.', 'drescher', f); }
  if (frei(s, 'gebaeude') && !Object.values(s.gebaeude).some(Boolean)) yield bau(s, s.geld - p * 0.75);
  const korn = eigene(s).reduce((n, f) => n + (f.folge.some(q => FRUECHTE[q].stroh) ? ha(s, f) : 0), 0), land = !frei(s, 'pacht') ? undefined : s.felder.filter(f => !f.besitz).sort((a, b) => ha(s, a) - ha(s, b)).find(f => abstand(s, f) < luft);
  if (frei(s, 'wagen') && !hat(s, 'wagen') && (hat(s, 'drescher') || korn > 40)) { const f = suche(s, 'wagen'); if (f) yield kauf(s, 'wagen_neu', 'Ein Transportwagen zahlt sich aus', `Er fährt die Ernte ab und sammelt Stroh für ${SPIEL.strohHa} € je Hektar.`, 'Es geht auch ohne, der Drescher ist dann etwas langsamer.', 'wagen', f); }
  if (s.stufe === 6) yield bau(s, luft); // das Stufenziel geht vor weiterem Land
  if (land && v < 25) yield { id: 'land', titel: 'Du hast Luft für mehr Fläche', warum: 'Mehr Hektar bringen mehr Ernte. Der einmalige Abstand geht an den Vorpächter.', was: { n: `${ort(s, land.id).n}, ${ha(s, land)} Hektar` }, nutzen: 'Deine Leute bestellen das Feld ab sofort mit.', warten: 'Das Feld läuft nicht weg.', knopf: 'Pachten', kosten: abstand(s, land), ort: 'felder', tu: () => nimmFeld(s, land.id, 'pacht') };
  if (s.gebaeude.lager && s.verkauf === 'sofort' && s.geld > p * 1.7) yield { id: 'lager', titel: 'Dein Lager steht leer', warum: 'Direkt nach der Ernte sind die Preise am niedrigsten.', was: { n: 'Künftig bis zum Frühjahr einlagern' }, nutzen: 'Im Spätwinter ist Getreide meist deutlich teurer.', warten: 'Die Ernte wird weiter sofort verkauft.', knopf: 'Einlagern', kosten: 0, ort: 'buero', tu: () => { s.verkauf = 'warten'; return true; } };
  if (frei(s, 'gebaeude')) yield bau(s, luft);
  const satt = HANDEL.filter(q => marktFaktor(s, q) < 0.86).sort((a, b) => marktFaktor(s, a) - marktFaktor(s, b))[0];
  if (satt && eigene(s).reduce((n, f) => n + (f.folge.includes(satt) ? ha(s, f) / f.folge.length : 0), 0) > SPIEL.markt.ha * 0.6) yield { id: 'satt', titel: `Zu viel ${FRUECHTE[satt].kurz} auf dem Markt`, warum: `Du verkaufst so viel davon, dass der Preis gerade ${proz(1 - marktFaktor(s, satt))} niedriger liegt.`, was: { n: 'Andere Früchte in die Fruchtfolge nehmen' }, nutzen: 'Jede Frucht hat ihren eigenen Markt. Mehr Vielfalt bringt bessere Preise.', warten: 'Der Preis erholt sich nach jedem Verkauf von allein.', knopf: '', kosten: 0, ort: 'felder' };
  const neu = neuesLand(s); if (neu && neu.preis < luft && s.felder.filter(f => !f.besitz).length < 3) yield { id: 'neuland', titel: 'Hier wird es eng', warum: 'Fast alle Felder der Gegend gehören schon zu deinem Hof.', was: { n: neu.n }, nutzen: neu.d, warten: 'Das Land läuft nicht weg.', knopf: 'Erschließen', kosten: neu.preis, ort: 'felder', tu: () => kaufeLand(s) };
  const pr = frei(s, 'projekte') ? (Object.keys(PROJEKTE) as ProjektId[]).find(q => !s.projekte.includes(q)) : undefined; if (pr && PROJEKTE[pr].preis < luft * 0.5) yield { id: 'projekt', titel: 'Etwas für das Dorf', warum: 'Dem Hof geht es gut, und das Konto ist gut gefüllt.', was: { n: PROJEKTE[pr].n }, nutzen: `${PROJEKTE[pr].d} Bringt kein Geld, aber einen besseren Ruf.`, warten: 'Das Dorf kommt auch so zurecht.', knopf: 'Schenken', kosten: PROJEKTE[pr].preis, ort: 'hof', tu: () => stifte(s, pr) };
}
const BAU_NUTZEN: Record<GebaeudeId, string> = { lager: 'Du verkaufst im Frühjahr statt nach der Ernte, zu meist deutlich höheren Preisen.', werkstatt: 'Maschinen verschleißen nur noch halb so schnell.', solar: 'Bringt jeden Monat Geld, ohne dass jemand etwas tun muss.', laden: 'Verkauft Mehl, Eier oder Käse direkt an Kundschaft.', stall: 'Bringt jeden Monat Milchgeld und verbessert den Boden.', biogas: 'Macht aus deinem Mais Strom.' };
function bau(s: Stand, luft: number): Vorschlag | null {
  const geht = (g: GebaeudeId, neu: boolean) => { const st = bauStufe(s, g); return bauFrei(s, g) && st && (s.gebaeude[g] === 0) === neu && st.preis < luft; };
  const g = (['werkstatt', 'lager', 'solar', 'laden', 'stall', 'biogas'] as GebaeudeId[]).find(q => geht(q, true)) || (['lager', 'solar', 'laden', 'stall'] as GebaeudeId[]).find(q => geht(q, false)); if (!g) return null;
  const st = bauStufe(s, g)!; return { id: 'bau_' + g, titel: 'Zeit, den Hof auszubauen', warum: 'Es liegt mehr Geld auf dem Konto, als der Betrieb bis zur nächsten Ernte braucht.', was: { n: `${GEBAEUDE[g].n}: ${st.t}` }, nutzen: BAU_NUTZEN[g], warten: 'Das Geld bleibt einfach auf dem Konto.', knopf: 'Bauen', kosten: st.preis, ort: 'hof', tu: () => baue(s, g) };
}
/** Der wichtigste Hinweis, den der Spieler nicht weggelegt hat. null = alles läuft. */
export function vorschlag(s: Stand): Vorschlag | null { for (const i of ideen(s)) if (i && !((s.stumm[i.id] || 0) > s.t)) return i; return null; }
/** „So lassen“: Dieser Hinweis meldet sich ein Jahr lang nicht mehr. */
export const legeWeg = (s: Stand, id: string) => { s.stumm[id] = s.t + 360; };
/** Einmal im Monat: kleine Anschaffungen selbst erledigen, wenn der Spieler das erlaubt. */
export function verwalterMonat(s: Stand) {
  if (!s.regeln.verwalter) return; const v = vorschlag(s);
  if (v?.tu && v.kosten <= s.regeln.limit && s.geld - v.kosten >= polster(s) && v.tu()) melde(s, `Verwalter: ${v.was?.n || v.titel}${v.kosten ? ` für ${euro(v.kosten)}` : ''}.`, 'gut');
}

// ---------------- Der Weg zur nächsten Hofstufe ----------------
export interface Zielschritt { text: string; knopf: string; kosten: number; ort: 'felder' | 'maschinen' | 'hof'; reicht: boolean }
/** Der günstigste nächste Schritt zum Stufenziel. null = gerade ist nur Abwarten nötig. */
export function zielSchritt(s: Stand): Zielschritt | null {
  if (!naechsteStufe(s)) return null; const luft = s.geld - polster(s);
  const fertig = (n: string, kosten: number, knopf: string, ort: Zielschritt['ort']): Zielschritt => ({ kosten, knopf, ort, reicht: kosten <= luft, text: kosten <= luft ? `Dafür reicht das Geld jetzt: ${n} für ${euro(kosten)}.` : s.geld < kosten ? `Am günstigsten: ${n} für ${euro(kosten)}. Es fehlen noch ${euro(kosten - s.geld)}.` : `Am günstigsten: ${n} für ${euro(kosten)}. Danach wäre das Konto bis zur Ernte knapp.` });
  if (s.stufe === 9 && !s.land) return fertig(LAND[0].n, LAND[0].preis, 'Neues Land ansehen', 'felder');
  if ([2, 5, 7, 8, 9].includes(s.stufe)) {
    if (s.stufe === 2 && s.felder.filter(f => f.besitz).length > 4) return null;
    const f = s.felder.filter(q => !q.besitz && (s.stufe !== 9 || ort(s, q.id).id[0] === 'j')).sort((a, b) => abstand(s, a) - abstand(s, b))[0]; return f ? fertig(`${ort(s, f.id).n} pachten`, abstand(s, f), 'Zu den Feldern', 'felder') : null;
  }
  if (s.stufe === 3) {
    if (s.maschinen.some(m => MASCHINEN[m.typ].art === 'drescher')) return null;
    const l = [...s.gebraucht.filter(a => MASCHINEN[a.typ].art === 'drescher').map(a => [`${MASCHINEN[a.typ].n} (gebraucht)`, a.preis] as const), ...(nurGebraucht(s) ? [] : Object.entries(MASCHINEN).filter(([k, d]) => d.art === 'drescher' && !d.nurAlt && modellFrei(s, k)).map(([, d]) => [d.n, d.preis] as const))].sort((a, b) => a[1] - b[1])[0];
    return l ? fertig(l[0], l[1], 'Mähdrescher ansehen', 'maschinen') : null;
  }
  if (s.stufe === 4 || s.stufe === 6) {
    const g = (Object.keys(GEBAEUDE) as GebaeudeId[]).filter(k => bauFrei(s, k) && !s.gebaeude[k]).sort((a, b) => GEBAEUDE[a].stufen[0].preis - GEBAEUDE[b].stufen[0].preis)[0]; return g ? fertig(GEBAEUDE[g].n, GEBAEUDE[g].stufen[0].preis, 'Zum Baumenü', 'hof') : null;
  }
  return null;
}
/** Das Ziel meldet sich nur, wenn es etwas Neues zu sagen gibt: Das Geld reicht jetzt, oder ein Jahr ist vergangen. */
export const zielZeigen = (s: Stand) => !!naechsteStufe(s) && (s.t >= s.zielRuhe || (!s.zielReif && !!zielSchritt(s)?.reicht));
export const zielWeg = (s: Stand) => { s.zielRuhe = s.t + 360; s.zielReif = !!zielSchritt(s)?.reicht; };
