// Kopfzeile, Eingabe, Dialoge, Spielschleife.
import './stil.css';
import { ARBEIT, FOLGEN, FRUECHTE, GRUPPEN, KARTEN, MONATE, NEBEN, SPIEL } from '../daten/spiel.ts';
import { MASCHINEN } from '../daten/maschinen.ts';
import { ix, karte } from '../karte.ts';
import * as K from '../kern/index.ts';
import type { ArbeitId, Art, FruchtId, GebaeudeId, KartenId, Kaufart, NebenId, ProjektId, Stand } from '../typen.ts';
import { lackVon, portraet } from '../grafik/fahrzeuge.ts';
import { maschinenOrt, zeichne, nachtBei, type Ansicht } from '../grafik/szene.ts';
import { sicht, zentriere, zoome, zuKachel, klemmeSicht } from '../grafik/werkzeug.ts';
import { alsText, ausText, einstellung, lade, loesche, merke, merkeBild, speichere } from './speicher.ts';
import { esc, knopf, reiter, stufenBalken, tafel, ui } from './tafeln.ts';
import { klang, kulisse, schalteTon, starteTon } from './ton.ts';

const $ = <T extends HTMLElement>(id: string) => document.getElementById(id) as T, cv = $<HTMLCanvasElement>('cv'), main = document.querySelector('main')!, { euro, zahl } = K;
const an: Ansicht = { auswahl: null, ueber: null, folge: 0, pur: false };
const schmal = () => innerWidth <= 820;
let s: Stand, ratOffen = !schmal(), gedrueckt = false, gesehen = 0, neuKarte: KartenId = 'boerde', neuArt = 'frei', vorteil = 'kapital', fotoJahr = 0, kinoAb = 0, dialogZu: (() => void) | null = null;
/** Auf dem Handy deckt das offene Menü die Karte ganz ab (gleiche Grenze wie in stil.css). */
const handy = matchMedia('(max-width:600px),(max-width:820px) and (max-height:500px)'), verdeckt = () => handy.matches && !einstellung.zu;
/** Tafel zu- oder aufklappen; der Zustand wird gemerkt. Auf dem Handy schließt auch die Zurück-Taste das Menü. */
const klappe = (zu: boolean) => { einstellung.zu = zu; main.classList.toggle('zu', zu); if (verdeckt() && !history.state?.menue) try { history.pushState({ menue: 1 }, ''); } catch { /* ohne Zurück-Taste weiter */ } };
addEventListener('popstate', () => { if (verdeckt()) { TAT.schliesseTafel(); auffrischen(true); } });

// ---------------- Auffrischen ----------------
const alt: Record<string, string> = {};
function setze(id: string, html: string) {
  if (alt[id] === html) return; alt[id] = html; const e = $(id), a = document.activeElement as HTMLElement | null, fokus = a && e.contains(a) ? a.dataset.a || '#' + a.id : ''; e.innerHTML = html;
  if (fokus) (fokus[0] === '#' ? fokus.length > 1 ? e.querySelector<HTMLElement>(fokus) : null : e.querySelector<HTMLElement>(`[data-a="${CSS.escape(fokus)}"]`))?.focus({ preventScroll: true });
}
const male = () => { for (const c of document.querySelectorAll<HTMLCanvasElement>('#tafel canvas[data-typ], #rat canvas[data-typ]')) { const d = MASCHINEN[c.dataset.typ!]; portraet(c, d, c.dataset.lack!); } };
const TIPPS: [string, string][] = [
  ['Schau erst einmal zu.', 'Deine Leute arbeiten von allein. Deine Felder sind gelb umrandet, die Schilder zeigen, was dort wächst und wie weit es ist.'],
  ['Tippe ein Feld an.', 'Dort legst du fest, welche Früchte nacheinander wachsen. Mehr musst du auf dem Feld nie tun.'],
  ['Dein Hof wächst in Stufen.', 'Jede Stufe bringt genau eine neue Sache. Zuerst geht es nur um die Felder.'],
  ['Hier steht künftig immer ein Rat.', 'Er sagt, was los ist, was genau hilft und was passiert, wenn du nichts tust. Mit „So lassen“ ist er weg.'],
];
function rat() {
  if (einstellung.tipp < TIPPS.length) { const [t, d] = TIPPS[einstellung.tipp]; return `<b>${t}</b><p>${d}</p><div class="tat">${knopf('tipp', einstellung.tipp === TIPPS.length - 1 ? 'Alles klar' : 'Weiter')}${knopf('tippWeg', 'Ausblenden', { k: 'hell' })}</div>`; }
  // Immer nur eine Sache: erst die neue Stufe, dann ein Rat, sonst der Weg zur nächsten Stufe
  const e = K.ereignis(s.ereignis), v = K.vorschlag(s), q = K.STUFEN[s.stufe - 1], brief = e ? `<button class="brief" data-a="ereignis"><b>${e.n}</b><span>${e.trifft ? 'Ein Rückschlag. Du entscheidest, was ihr daraus macht.' : 'Jemand wartet auf eine Antwort.'} Es eilt nicht.</span></button>` : '';
  if (s.stufeNeu) return `<div class="kern neu"><b>Stufe ${s.stufe}: ${q.n}</b><p>${q.neu}</p>${q.ziel ? `<p>Dein nächstes Ziel: <b class="satz">${q.ziel}</b></p>` : ''}<div class="tat">${knopf('stufeOrt', 'Ansehen')}${knopf('stufeOk', 'Gut', { k: 'hell' })}</div></div>`;
  if (!v) { if (!K.zielZeigen(s)) return brief; const z = K.zielSchritt(s); return `${brief}<div class="kern"><span class="leise">Dein nächstes Ziel</span>${stufenBalken(s)}<p>${z ? z.text : 'Alles läuft. Du musst gerade nichts tun.'}</p><div class="tat">${z ? knopf('zielOrt', z.knopf) : ''}${knopf('zielWeg', z ? 'Später' : 'Gut', { k: 'hell' })}</div></div>`; }
  if (!ratOffen) return `${brief}<button class="kern knapp" data-a="ratAuf"><span>Tipp: <b>${esc(v.titel)}</b></span><span class="mehr">ansehen</span></button>`;
  return `${brief}<div class="kern"><b>${esc(v.titel)}</b><p>${esc(v.warum)}</p>${v.was ? `<div class="sache">${v.was.typ ? `<canvas class="klein" data-typ="${v.was.typ}" data-lack="${lackVon(undefined, MASCHINEN[v.was.typ])}"></canvas>` : ''}<div><b>${esc(v.was.n)}</b><p>${esc(v.nutzen)}</p></div></div>` : ''}<div class="tat">${v.tu ? knopf('rat', v.kosten ? `${v.knopf} für ${euro(v.kosten)}` : v.knopf) : ''}${v.art || !v.tu ? knopf(v.art ? 'gruppeZu:' + v.art : 'hin:' + v.ort, v.art ? 'Andere ansehen' : 'Ansehen', { k: 'hell' }) : ''}${knopf('ratWeg:' + v.id, 'So lassen', { k: 'hell' })}</div><p class="leise">${esc(v.warten)}</p></div>`;
}
function auffrischen(zwang = false) {
  const d = K.jahrTag(s.t);
  setze('datum', `${MONATE[Math.floor(d / 30)]}, Jahr ${K.jahr(s)}`); setze('wetter', K.winterruhe(s) ? 'Winterruhe' : s.regen ? K.jahrTag(s.t) > 180 && K.jahrTag(s.t) < 300 ? 'Regen, Erntepause' : 'Regen' : 'trocken'); $('jahrbalken').style.width = d / 3.6 + '%';
  setze('geld', euro(s.geld)); setze('kreditzeile', s.kredit > 0 ? `Kredit ${euro(s.kredit)}` : 'schuldenfrei');
  for (const t of [0, 1, 3, 8]) { const b = $('t' + t); b.className = t === einstellung.tempo ? 'an' : ''; b.setAttribute('aria-pressed', String(t === einstellung.tempo)); }
  an.frei = ui.reiter === 'felder' && !einstellung.zu && K.frei(s, 'pacht'); { const vor = alt.rat; setze('rat', rat()); if (alt.rat !== vor) male(); }
  const laeuft = s.jobs.filter(j => j.typ !== 'heim');
  setze('arbeit', (laeuft.length ? `<button class="kopf" data-a="liste" aria-expanded="${einstellung.liste}"><span>${laeuft.length === 1 ? '1 Arbeit läuft' : laeuft.length + (schmal() ? ' Arbeiten' : ' Arbeiten laufen')}</span><span>${einstellung.liste ? 'weniger' : 'zeigen'}</span></button>` : '') + (!einstellung.liste ? '' : laeuft.sort((a, b) => +(a.typ === 'aus') - +(b.typ === 'aus')).slice(0, 7).map(j => {
    const f = s.felder.find(q => q.id === j.feld), p = f && j.typ !== 'abfuhr' ? f.erledigt / K.ha(s, f) : j.ganz ? 1 - j.rest / j.ganz : 0, name = j.typ === 'neben' ? NEBEN[j.art as NebenId].n : j.typ === 'aus' ? 'Lohnarbeit' : j.typ === 'abfuhr' ? 'Ernte abfahren' : j.art === 'ernte' && f && FRUECHTE[f.frucht].frisch && f.besitz ? 'Roden' : ARBEIT[j.art as ArbeitId].n;
    return `<button ${j.m ? `data-a="folge:${j.m}"` : 'disabled'} class="${j.lohn ? 'lohn' : ''} ${an.folge && an.folge === j.m ? 'folgt' : ''}" style="--p:${Math.round(p * 100)}%"><span>${name}</span><span>${j.typ === 'aus' ? 'auswärts' : j.typ === 'neben' ? 'am Hof' : K.ort(s, j.feld).n}</span></button>`;
  }).join('')));
  // Nur Seltenes meldet sich auf der Karte; der Alltag steht auf den Feldschildern und in der Chronik
  setze('meldung', s.log.filter(l => l.nr > gesehen && (l.art === 'ziel' || l.art === 'warn')).slice(0, 3).map(l => `<div class="${l.art}">${esc(l.text)}</div>`).join(''));
  setze('reiter', reiter(s).map(([k, n]) => `<button data-a="reiter:${k}" class="${k === ui.reiter && !einstellung.zu ? 'an' : ''}">${n}</button>`).join('') + (einstellung.zu ? '' : '<button class="zumachen" data-a="schliesseTafel" aria-label="Menü schließen">×</button>'));
  $('folgen').hidden = !an.folge || an.pur; if (an.folge) { const m = s.maschinen.find(q => q.id === an.folge); setze('folgename', m ? 'Unterwegs mit: ' + esc(K.nameVon(m)) : ''); if (!m) an.folge = 0; }
  const t = document.activeElement; if (zwang || (!gedrueckt && !(t && $('tafel').contains(t) && /SELECT|INPUT|TEXTAREA/.test(t.tagName) && (t as HTMLInputElement).type !== 'checkbox'))) { const vor = alt.tafel; setze('tafel', tafel(s)); if (alt.tafel !== vor) male(); }
}
let still = 0; setInterval(() => { if (!s) return; const n = s.log[0]?.nr || 0; if (n === still) gesehen = n; else gesehen = Math.max(gesehen, s.log[2]?.nr || 0); still = n; }, 5500);

// ---------------- Dialoge ----------------
function zeige(html: string, zu: (() => void) | null = null) { dialogZu = zu; $('dialog').innerHTML = `<div role="dialog" aria-modal="true">${html}</div>`; $('dialog').hidden = false; $('dialog').querySelector<HTMLElement>('button.gross, button')?.focus(); }
function schliesse() { $('dialog').hidden = true; const f = dialogZu; dialogZu = null; f?.(); }
const los = (t: string, a = 'zu') => `<button class="gross" data-a="${a}">${t}</button>`;
const hilfe = () => zeige(`<h2>Dein Hof, dein Tempo</h2><p>Du übernimmst einen Hof mit zwei alten Traktoren und einem Kredit. Die Mannschaft arbeitet von allein. Du entscheidest, wohin es geht:</p><ul><li>Deine Leute säen, pflegen und ernten selbst.</li><li>Du legst fest, was wächst, kaufst Maschinen und nimmst Land dazu.</li><li>Dein Hof steigt Stufe für Stufe auf. Jede bringt eine neue Sache, nie alles auf einmal.</li></ul><p class="leise">Nichts läuft dir davon. Der Hof hält sich auch, wenn du nur zuschaust. Schließt du das Fenster, holt er beim nächsten Besuch bis zu ein Jahr nach.</p>${los('Los geht’s')}<div class="tat">${knopf('neuwahl', 'Andere Gegend oder Szenario wählen', { k: 'hell' })}</div>`);
const kartenWahl = (gewaehlt: string, a: string) => `<div class="wahlkarten">${(Object.keys(KARTEN) as KartenId[]).map(k => `<button data-a="${a}:${k}" class="${gewaehlt === k ? 'an' : ''}" aria-pressed="${gewaehlt === k}"><b>${KARTEN[k].n}</b><span>${KARTEN[k].d}</span></button>`).join('')}</div>`;
function neuDialog() {
  const sz = K.SZENARIEN.find(q => q.id === neuArt)!;
  zeige(`<h2>Neues Spiel</h2><h3>Was möchtest du spielen?</h3><div class="wahlkarten">${K.SZENARIEN.map(q => `<button data-a="neuArt:${q.id}" class="${neuArt === q.id ? 'an' : ''}" aria-pressed="${neuArt === q.id}"><b>${q.n}</b><span>${q.d}${q.ziel ? ` Ziel: ${q.ziel}.` : ''}</span></button>`).join('')}</div>${sz.karte ? `<p class="leise">Dieses Szenario spielt immer in: ${KARTEN[sz.karte].n}.</p>` : `<h3>Wo liegt der Hof?</h3>${kartenWahl(neuKarte, 'neuKarte')}`}
    <h3>Speicherplatz</h3><div class="tat vorn">${[1, 2, 3].map(p => { const b = lade(p); return knopf('neuPlatz:' + p, 'Platz ' + p, { k: einstellung.platz === p ? 'an' : 'hell', klein: b ? `Jahr ${K.jahr(b.s)}, ${KARTEN[b.s.karte].n}` : 'frei' }); }).join('')}</div><p class="leise">Ein vorhandener Hof auf dem gewählten Platz wird ersetzt.</p>${los('Hof übernehmen', 'neu')}<div class="tat">${knopf('zu', 'Abbrechen', { k: 'hell' })}</div>`);
}
const plaetze = () => zeige(`<h2>Speicherplätze</h2>${[1, 2, 3].map(p => { const b = p === einstellung.platz ? { s } : lade(p); return `<div class="k"><div class="zeile"><b>Platz ${p}</b><span class="leise">${p === einstellung.platz ? 'gerade geöffnet' : ''}</span></div><p class="leise">${b ? `${KARTEN[b.s.karte].n}, Jahr ${K.jahr(b.s)}, ${zahl(K.flaeche(b.s))} ha, ${euro(b.s.geld)}` : 'frei'}</p>${p !== einstellung.platz && b ? `<div class="tat">${knopf('oeffne:' + p, 'Öffnen')}${knopf('leere:' + p, ui.frage === 'leere' + p ? 'Wirklich löschen' : 'Löschen', { k: 'hell' })}</div>` : ''}</div>`; }).join('')}${los('Schließen')}`);
const sichern = (hinweis = '') => zeige(`<h2>Sichern und einspielen</h2><p>Kopiere diesen Text an einen sicheren Ort. Mit ihm bekommst du deinen Hof auf jedem Gerät zurück.</p><textarea id="sicherung" readonly rows="4" aria-label="Sicherung">${alsText(s)}</textarea><div class="tat">${knopf('kopiere', 'Text kopieren')}${window.top === window ? knopf('datei', 'Als Datei speichern', { k: 'hell' }) : ''}</div><h3>Einspielen</h3><textarea id="einspielen" rows="3" placeholder="Gesicherten Text hier einfügen" aria-label="Gesicherter Text"></textarea><p class="leise" role="status">${hinweis}</p><div class="tat">${knopf('spieleEin', 'Diesen Hof laden', { klein: 'ersetzt Platz ' + einstellung.platz, k: 'hell' })}</div>${los('Schließen')}`);
const chips = (l: K.Wirkung[]) => l.length ? `<span class="chips">${l.map(w => `<span class="${w.gut ? 'plus' : 'minus'}">${esc(w.text)}</span>`).join('')}</span>` : '';
function ereignisDialog() {
  const e = K.ereignis(s.ereignis); if (!e) return;
  zeige(`<h2>${e.n}</h2><p>${e.t}</p>${s.schlag && e.trifft ? `<div class="k hinweis"><p><b>${esc(s.schlag.text)}</b></p><p class="leise">${s.schlag.hilft}</p></div><p>Was macht ihr daraus?</p>` : ''}${e.a.map((a, i) => { const w = K.vorschau(s, i), text = /^[A-ZÄÖÜ]/.test(a.d) ? a.d : ''; return `<button class="antwort" data-a="antwort:${i}" ${s.geld < -K.betrag(s, a) ? 'disabled' : ''}><b>${a.n}</b>${text ? `<span>${text}</span>` : ''}${chips(w) || (text ? '' : '<span>keine Auswirkung</span>')}</button>`; }).join('')}<p class="leise">${K.rufText(s)}</p><div class="tat">${knopf('zu', 'Später entscheiden', { k: 'hell' })}</div>`);
}
const uebergabeDialog = () => zeige(`<h2>Den Hof übergeben</h2><p>Die nächste Generation beginnt in einer Gegend deiner Wahl. Was nimmt sie mit? Frühere Vorteile bleiben erhalten.</p><div class="wahlkarten">${Object.entries(K.VORTEILE).map(([k, v]) => `<button data-a="vorteil:${k}" class="${vorteil === k ? 'an' : ''}" aria-pressed="${vorteil === k}"><b>${v.n}</b><span>${v.d}</span></button>`).join('')}</div><h3>Wohin?</h3>${kartenWahl(neuKarte, 'zielKarte')}${los('Übergeben', 'uebergib')}<div class="tat">${knopf('zu', 'Noch nicht', { k: 'hell' })}</div>`);

// ---------------- Aktionen ----------------
function starte(n: Stand) { s = n; Object.assign(an, { auswahl: null, ueber: null, folge: 0 }); ui.feld = null; ui.maschine = 0; ui.frage = ''; ui.reiter = 'felder'; gesehen = 0; still = 0; for (const k in alt) delete alt[k]; fotoJahr = K.jahrTag(s.t) > 195 ? K.jahr(s) : K.jahr(s) - 1; zentriere(17.5, 18); speichere(s); }
function pur(ein: boolean) { an.pur = ein; document.body.classList.toggle('pur', ein); kinoAb = 0; if (!ein) an.folge = 0; }
const ok = (r: unknown, art = 'kauf') => { if (r) klang(art); };
const TAT: Record<string, (...a: string[]) => void> = {
  tempo(t) { einstellung.tempo = +t; }, zoom(f) { zoome(sicht.w / 2, sicht.h / 2, +f); }, tipp() { einstellung.tipp++; }, tippWeg() { einstellung.tipp = 99; },
  reiter(k) { klappe(k === ui.reiter && !ui.feld && !ui.maschine && !einstellung.zu); ui.feld = null; an.auswahl = null; ui.maschine = 0; ui.reiter = k; ui.frage = ''; $('tafel').scrollTop = 0; },
  unter(k) { ui.unter[ui.reiter] = k; ui.frage = ''; $('tafel').scrollTop = 0; }, hin(k) { TAT.reiter(k); if (k === 'maschinen') ui.unter.maschinen = 'kaufen'; klappe(false); },
  zeigeFeld() { const id = ui.feld; klappe(true); if (id) { const r = K.ort(s, id).r; zentriere(r[0] + r[2] / 2, r[1] + r[3] / 2); an.auswahl = id; } },
  feld(id) { ui.feld = an.auswahl = id || null; if (id) { an.folge = 0; const r = K.ort(s, id).r; zentriere(r[0] + r[2] / 2, r[1] + r[3] / 2); } $('tafel').scrollTop = 0; },
  neuland() { if (K.kaufeLand(s)) { klang('ziel'); K.zielWeg(s); klappe(true); zentriere(...(s.land === 1 ? [40, 16] : [20, 39]) as [number, number]); } }, stifte(id) { if (K.stifte(s, id as ProjektId)) { klang('ziel'); const o = karte(s).orte[id as ProjektId]; if (schmal()) klappe(true); zentriere(...(o || [17, 28]) as [number, number]); } },
  land(id, a) { if (K.nimmFeld(s, id, a as 'pacht' | 'kauf')) { klang('kauf'); K.zielWeg(s); } }, ende(id) { K.kuendige(s, id); }, zuerst(id) { const f = K.feld(s, id); f.zuerst = !f.zuerst; },
  fuerAlle() { const f = K.feld(s, ui.feld!), q = [...f.folge]; K.eigene(s).forEach((z, i) => { if (z !== f) K.setzeFolge(s, z.id, q.map((_, j) => q[(i + j) % q.length])); }); K.melde(s, 'Fruchtfolge für alle Felder übernommen.', 'gut'); },
  maschine(id) { ui.maschine = +id; ui.frage = ''; $('tafel').scrollTop = 0; }, kauf(t, a) { ok(K.kaufe(s, t, a as Kaufart)); }, gebraucht(nr) { ok(K.kaufeGebraucht(s, +nr)); }, weg(id) { ok(K.verkaufeMaschine(s, +id)); ui.maschine = 0; ui.frage = ''; }, ueberhole(id) { ok(K.ueberhole(s, +id)); }, lack(id, f) { const m = s.maschinen.find(q => q.id === +id); if (m) m.lack = f; },
  frucht(i) { K.setzeFolge(s, ui.feld!, FOLGEN[+i].f); }, folge(id) { an.folge = an.folge === +id ? 0 : +id; if (an.folge && sicht.zoom < 1) sicht.zoom = 1.15; if (an.folge && schmal()) klappe(true); }, folgeEnde() { an.folge = 0; }, liste() { einstellung.liste = !einstellung.liste; }, schliesseTafel() { klappe(true); ui.feld = an.auswahl = null; ui.maschine = 0; },
  frage(k) { ui.frage = k; }, einstellen() { ok(K.stelleEin(s)); }, entlasse(id) { K.entlasse(s, +id); ui.frage = ''; }, bau(k) { if (K.baue(s, k as GebaeudeId)) { klang('kauf'); K.zielWeg(s); } }, bio() { ok(K.setzeBio(s, !K.istBio(s))); ui.frage = ''; }, haltung(k) { s.haltung = k as 'stall' | 'weide'; },
  verkauf(k) { s.verkauf = k as Stand['verkauf']; }, alles() { ok(K.verkaufeAlles(s)); }, tilge(b) { ok(K.tilge(s, +b)); }, leihe() { K.leihe(s, 25000); }, vertrag(nr) { ok(K.nimmVertrag(s, +nr)); }, rat() { ok(K.vorschlag(s)?.tu?.()); ratOffen = !schmal(); }, ratAuf() { ratOffen = true; }, ratWeg(id) { K.legeWeg(s, id); ratOffen = !schmal(); }, gruppe(id) { ui.gruppe = id; $('tafel').scrollTop = 0; }, gruppeZu(art) { ui.gruppe = GRUPPEN.find(g => g.arten.includes(art as Art))!.id; TAT.hin('maschinen'); ratOffen = !schmal(); },
  zielWeg() { K.zielWeg(s); }, zielOrt() { const z = K.zielSchritt(s); K.zielWeg(s); if (!z) return; ui.gruppe = 'ernte'; TAT.hin(z.ort); if (z.ort === 'hof') ui.unter.hof = 'gebaeude'; },
  stufeOk() { s.stufeNeu = false; K.zielWeg(s); }, stufeOrt() { TAT.stufeOk(); TAT.hin(K.STUFEN[s.stufe - 1].ort); if (ui.reiter === 'hof') ui.unter.hof = 'gebaeude'; if (s.stufe === 7) ui.gruppe = 'ernte'; if (s.stufe === 3) ui.gruppe = 'ernte'; },
  ereignis: ereignisDialog, antwort(i) { const r = K.antworte(s, +i); if (!r) return; klang('gut'); zeige(`<h2>${r.titel}</h2><p>${esc(r.folge)}</p>${chips(r.wirkung) || '<p class="leise">Für den Betrieb ändert sich nichts.</p>'}${r.wirkung.some(w => w.text.startsWith('Ruf')) ? `<p class="leise oben">${K.rufText(s)}</p>` : ''}${los('Weiter')}`); }, zu: schliesse, hilfe, neuwahl: neuDialog, plaetze, sichern: () => sichern(), uebergabe() { neuKarte = (Object.keys(KARTEN) as KartenId[]).find(k => !s.besucht.includes(k)) || 'boerde'; uebergabeDialog(); },
  neuArt(k) { neuArt = k; neuDialog(); }, neuKarte(k) { neuKarte = k as KartenId; neuDialog(); }, neuPlatz(p) { speichere(s); einstellung.platz = +p; neuDialog(); }, zielKarte(k) { neuKarte = k as KartenId; uebergabeDialog(); }, vorteil(k) { vorteil = k; uebergabeDialog(); },
  neu() { const sz = K.SZENARIEN.find(q => q.id === neuArt)!; loesche(einstellung.platz); $('dialog').hidden = true; ui.reiter = 'felder'; starte(K.neuesSpiel({ szenario: neuArt, karte: sz.karte || neuKarte })); },
  uebergib() { if (!K.kannUebergeben(s)) return; $('dialog').hidden = true; starte(K.uebergib(s, vorteil, neuKarte)); klang('ziel'); }, oeffne(p) { speichere(s); const b = lade(+p); if (!b) return; einstellung.platz = +p; $('dialog').hidden = true; starte(b.s); }, leere(p) { if (ui.frage === 'leere' + p) { loesche(+p); ui.frage = ''; } else ui.frage = 'leere' + p; plaetze(); },
  kopiere() { const t = $<HTMLTextAreaElement>('sicherung'); t.select(); navigator.clipboard?.writeText(t.value).then(() => { t.nextElementSibling!.querySelector('button')!.textContent = 'Kopiert'; }).catch(() => {}); }, datei() { const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([alsText(s)], { type: 'text/plain' })); a.download = `hof-und-halm-jahr-${K.jahr(s)}.txt`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 1000); },
  spieleEin() { const n = ausText($<HTMLTextAreaElement>('einspielen').value); if (!n) { sichern('Dieser Text ist keine gültige Sicherung. Dein Hof ist unverändert.'); return; } $('dialog').hidden = true; starte(n); }, kino() { pur(!an.pur); },
};
document.addEventListener('click', e => { starteTon(); schalteTon(einstellung.ton); const b = (e.target as HTMLElement).closest<HTMLButtonElement>('[data-a]'); if (!b || b.disabled || !b.dataset.a) return; const [k, ...a] = b.dataset.a.split(':'); klang('klick'); TAT[k]?.(...a); auffrischen(true); if (k !== 'zoom') speichere(s); });
document.addEventListener('change', e => {
  const t = e.target as HTMLInputElement, d = t.dataset;
  if (d.w === 'ton') { einstellung.ton = t.checked; schalteTon(t.checked); merke(); } else if (d.w === 'licht') { einstellung.licht = sicht.licht = t.checked; merke(); } else if (d.w === 'rueck') s.rueck = t.checked; else if (d.w === 'schilder') { einstellung.schilder = an.schilder = t.checked; merke(); } else if (d.w === 'ernte' || d.w === 'rest') s.lohn[d.w] = t.checked; else if (d.w === 'lohnarbeit' || d.w === 'nebenarbeit') s[d.w] = t.checked; else if (d.w === 'tilgen' || d.w === 'verwalter') s.regeln[d.w] = t.checked;
  if (d.slot) { K.setzeFolge(s, ui.feld!, [0, 1, 2, 3].map(i => $<HTMLSelectElement>('slot' + i).value).filter(Boolean) as FruchtId[]); t.blur(); alt.tafel = ''; } if (d.ware) { K.setzeWare(s, +d.ware, t.value); t.blur(); alt.tafel = ''; }
  if (d.mname) { const m = s.maschinen.find(q => q.id === +d.mname!); if (m) { m.name = t.value.trim().slice(0, 22); K.pruefeZiele(s); } } const n = Math.max(0, Math.min(1e7, +t.value || 0)); if (d.regel) s.regeln[d.regel as 'reserve' | 'limit'] = n; if (d.preis) { if (n) s.regeln.preis[d.preis as FruchtId] = n; else delete s.regeln.preis[d.preis as FruchtId]; }
  auffrischen(d.w !== undefined || !!d.slot || !!d.ware); speichere(s);
});
addEventListener('pointerdown', () => { gedrueckt = true; }, true); for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => setTimeout(() => { gedrueckt = false; }, 60), true);
$('dialog').addEventListener('pointerdown', e => { if (e.target === $('dialog')) schliesse(); });

// ---------------- Karte bedienen ----------------
const zeiger = new Map<number, [number, number]>(); let zug = 0, abstand = 0;
const orte = (e: PointerEvent) => { const r = cv.getBoundingClientRect(); return zuKachel(e.clientX - r.left, e.clientY - r.top); }, feldBei = (e: PointerEvent) => { const [x, y] = orte(e).map(Math.floor); return x >= 0 && y >= 0 && x < karte(s).b && y < karte(s).h ? karte(s).feldAn[ix(x, y)] : null; };
/** Trifft der Tipp eine Maschine auf der Karte? */
const maschineBei = (e: PointerEvent) => { const [x, y] = orte(e); let best = 0, weit = 0.75; for (const m of s.maschinen) { if (!K.fahrbar(m)) continue; const o = maschinenOrt(s, m.id); if (!o) continue; const d = Math.hypot(o[0] + 0.25 - x, o[1] + 0.25 - y); if (d < weit) { weit = d; best = m.id; } } return best; };
cv.addEventListener('pointerdown', e => { cv.setPointerCapture(e.pointerId); zeiger.set(e.pointerId, [e.clientX, e.clientY]); zug = zeiger.size === 1 ? 0 : 99; abstand = 0; });
cv.addEventListener('pointermove', e => {
  const p = zeiger.get(e.pointerId); if (!p) { an.ueber = an.pur ? null : feldBei(e); cv.className = an.ueber || maschineBei(e) ? 'feld' : ''; return; }
  const dx = e.clientX - p[0], dy = e.clientY - p[1]; p[0] = e.clientX; p[1] = e.clientY; zug += Math.abs(dx) + Math.abs(dy); if (zug > 8) an.folge = 0; sicht.x -= dx / sicht.zoom / zeiger.size; sicht.y -= dy / sicht.zoom / zeiger.size; klemmeSicht();
  if (zeiger.size === 2) { const [a, b] = [...zeiger.values()], d = Math.hypot(a[0] - b[0], a[1] - b[1]), r = cv.getBoundingClientRect(); if (abstand) zoome((a[0] + b[0]) / 2 - r.left, (a[1] + b[1]) / 2 - r.top, d / abstand); abstand = d; }
});
const loslassen = (e: PointerEvent) => { if (zeiger.delete(e.pointerId) && e.type === 'pointerup' && zug < 8 && !an.pur) { const m = maschineBei(e), f = feldBei(e); if (m) { ui.reiter = 'maschinen'; ui.maschine = m; ui.feld = an.auswahl = null; } else { if (!f) { klappe(true); ui.maschine = 0; } ui.feld = an.auswahl = f; if (f) { ui.reiter = 'felder'; ui.maschine = 0; } } if (m || f) { klappe(false); $('tafel').scrollTop = 0; } auffrischen(true); } abstand = 0; };
cv.addEventListener('pointerup', loslassen); cv.addEventListener('pointercancel', loslassen); cv.addEventListener('pointerleave', () => { an.ueber = null; });
cv.addEventListener('wheel', e => { e.preventDefault(); const r = cv.getBoundingClientRect(); zoome(e.clientX - r.left, e.clientY - r.top, Math.exp(-e.deltaY * 0.0013)); }, { passive: false });
addEventListener('keydown', e => {
  const t = e.target as HTMLElement; if (e.key === 'Escape') { if (!$('dialog').hidden) schliesse(); else if (an.pur) pur(false); else { an.folge = 0; TAT.schliesseTafel(); } auffrischen(true); return; } if (/INPUT|SELECT|TEXTAREA/.test(t.tagName) || !$('dialog').hidden) return;
  if (e.key === ' ' && t.tagName !== 'BUTTON') { e.preventDefault(); einstellung.tempo = einstellung.tempo ? 0 : 1; auffrischen(); } const p = ({ ArrowLeft: [-60, 0], ArrowRight: [60, 0], ArrowUp: [0, -40], ArrowDown: [0, 40] } as Record<string, number[]>)[e.key]; if (p && !$('tafel').contains(t)) { an.folge = 0; sicht.x += p[0]; sicht.y += p[1]; klemmeSicht(); }
});

// ---------------- Schleife ----------------
/** Ein kleines Sommerbild für die Hofchronik. */
function foto() { const c = document.createElement('canvas'), m = { ...sicht }; c.width = 480; c.height = 270; Object.assign(sicht, { w: 480, h: 270, dpr: 1, zoom: 0.42, licht: false }); zentriere(17, 17.5); zeichne(c.getContext('2d')!, s, 1000, { auswahl: null, ueber: null, folge: 0, pur: true }); Object.assign(sicht, m); try { merkeBild({ jahr: K.jahr(s), bild: c.toDataURL('image/jpeg', 0.72) }); } catch { /* ohne Bild weiter */ } }
function kino(now: number) { if (now < kinoAb) return; kinoAb = now + 22000; const l = s.jobs.filter(j => j.m && j.phase === 'arbeit' && j.typ !== 'aus' && j.m !== an.folge); an.folge = l.length ? l[Math.floor(Math.random() * l.length)].m : 0; if (!an.folge) zentriere(18, 19); sicht.zoom = Math.max(1.1, Math.min(1.6, sicht.w / 760)); }
{
  const stand = lade(einstellung.platz); s = stand?.s || K.neuesSpiel(); sicht.ruhig = matchMedia('(prefers-reduced-motion:reduce)').matches; sicht.licht = einstellung.licht; an.schilder = einstellung.schilder; if (handy.matches) einstellung.zu = true; main.classList.toggle('zu', einstellung.zu); fotoJahr = K.jahrTag(s.t) > 195 ? K.jahr(s) : K.jahr(s) - 1; const ctx = cv.getContext('2d')!;
  const groesse = () => { const r = $('buehne').getBoundingClientRect(); sicht.w = Math.max(1, r.width); sicht.h = Math.max(1, r.height); sicht.dpr = Math.min(2, devicePixelRatio || 1); cv.width = sicht.w * sicht.dpr; cv.height = sicht.h * sicht.dpr; }; new ResizeObserver(groesse).observe($('buehne')); groesse(); sicht.zoom = Math.max(0.55, Math.min(1.15, sicht.w / 900)); zentriere(17.5, 18);
  if (!stand) hilfe(); else { gesehen = s.log[0]?.nr || 0; const n = einstellung.tempo ? K.nachholen(s, (Date.now() - stand.zeit) / 1000 * einstellung.tempo) : null; if (n && n.tage > 20) zeige(`<h2>Willkommen zurück</h2><p>Der Hof hat ${n.tage} Tage ohne dich weitergearbeitet und ${n.ernten} ${n.ernten === 1 ? 'Ernte' : 'Ernten'} eingefahren.</p><p><b>${n.geld >= 0 ? 'Mehr' : 'Weniger'} auf dem Konto: ${euro(Math.abs(n.geld))}</b></p>${los('Weiter')}`); }
  let zuletzt = performance.now(), tafelAb = 0, tonAb = 0, versteckt = 0, laut = s.log[0]?.nr || 0;
  const bild = (now: number) => {
    requestAnimationFrame(bild); const dt = Math.min(0.1, (now - zuletzt) / 1000); if (dt < 0.03) return; zuletzt = now; // rund 30 Bilder je Sekunde: ruhig und schont den Akku
    if (einstellung.tempo && $('dialog').hidden) K.vergehe(s, dt * einstellung.tempo / SPIEL.sekProTag);
    if (an.pur) kino(now); if (!verdeckt() || an.pur) zeichne(ctx, s, now, an);
    if (K.jahr(s) > fotoJahr && K.jahrTag(s.t) > 195) { fotoJahr = K.jahr(s); foto(); }
    if (now - tafelAb > 450) { tafelAb = now; auffrischen(); const l = s.log.filter(q => q.nr > laut); laut = s.log[0]?.nr || 0; if (l.some(q => q.art === 'ziel' || q.art === 'stufe')) klang('ziel'); else if (l.length && einstellung.tempo < 8) klang('gut'); }
    if (now - tonAb > 600) { tonAb = now; const [mx, my] = zuKachel(sicht.w / 2, sicht.h / 2); kulisse({ regen: !!s.regen, winter: K.schnee(s), sommer: K.jahrTag(s.t) > 130 && K.jahrTag(s.t) < 270, nacht: sicht.licht ? nachtBei(now) : 0, pause: !einstellung.tempo, motoren: s.jobs.filter(j => j.typ !== 'aus' && !j.steht).reduce((n, j) => n + Math.max(0, 1 - Math.hypot(j.x - mx, j.y - my) / 9) * Math.min(1.4, sicht.zoom), 0) }); }
  };
  document.addEventListener('visibilitychange', () => { if (document.hidden) { versteckt = Date.now(); speichere(s); } else if (versteckt) { if (einstellung.tempo) K.nachholen(s, (Date.now() - versteckt) / 1000 * einstellung.tempo); versteckt = 0; gesehen = s.log[1]?.nr || 0; zuletzt = performance.now(); } });
  addEventListener('pagehide', () => speichere(s)); setInterval(() => speichere(s), 10000);
  if (location.hash === '#debug') Object.assign(window, { __hof: { get s() { return s; }, K, sicht, an, ui, zentriere, foto, auffrischen, setze: (n: Stand) => starte(n) } });
  auffrischen(true); requestAnimationFrame(bild);
}
