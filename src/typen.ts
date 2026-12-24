// Gemeinsame Typen des Spiels.
export type FruchtId = 'weizen' | 'gerste' | 'raps' | 'mais' | 'bohne' | 'klee' | 'ruebe' | 'kartoffel';
export type Art = 'traktor' | 'boden' | 'saat' | 'pflege' | 'wagen' | 'drescher' | 'roder';
export type ArbeitId = 'stroh' | 'boden' | 'saat' | 'duengen' | 'pflege' | 'mahd' | 'ernte';
export type NebenId = 'holz' | 'hecke' | 'heu' | 'wege';
export type MarkeId = 'brummer' | 'halmer' | 'ostrad' | 'tannhof';
export type KartenId = 'boerde' | 'marsch' | 'bergland';
export type GebaeudeId = 'lager' | 'stall' | 'solar' | 'werkstatt' | 'laden' | 'biogas';
export type ProjektId = 'allee' | 'spielplatz' | 'muehle' | 'freibad' | 'turm';
export type Kaufart = 'neu' | 'leasing' | 'geteilt';
export type Eigenheit = 'treu' | 'durstig' | 'flott' | 'klapprig' | 'liebling' | 'sparsam' | 'klassiker';

export interface Frucht {
  n: string; kurz: string; a: number; b: number; reif: number; ertrag: number; preis: number; kosten: number; duenger: number;
  dw?: [number, number]; pf?: [number, number]; schnitte?: number[]; boden: number; winter?: boolean; farbe: string; frisch?: boolean; hack?: boolean; stroh?: boolean;
}
export interface Modell { art: Art; marke: MarkeId; n: string; ps: number; leistung: number; preis: number; br: number; gr: number; nurAlt?: boolean }
export interface Eintrag { t: number; text: string }
export interface Maschine {
  id: number; typ: string; name: string; zustand: number; art: 'kauf' | 'leasing' | 'geteilt'; kaputt: number; x: number; y: number; rx: number; ry: number;
  bj: number; std: number; ha: number; verdient: number; eig: Eigenheit[]; lack: string; buch: Eintrag[]; pause: number; gut?: boolean;
}
export interface Angebot { nr: number; typ: string; zustand: number; bj: number; std: number; preis: number; eig: Eigenheit[]; seit: number; text: number }
export interface Feld {
  id: string; besitz: 'kauf' | 'pacht' | null; boden: number; folge: FruchtId[]; fi: number; stufe: 'stoppel' | 'bereit' | 'wachsen' | 'reif'; frucht: FruchtId;
  saat: number; reif: number; schnitt: number; letzterSchnitt: number; erledigt: number; summe: number; geduengt: boolean; gepflegt: boolean; stroh: boolean;
  vor: FruchtId[]; offen: ArbeitId | null; seit: number; zuerst: boolean; abgeerntet: number; verspaetet: number; letzte: { frucht: FruchtId; t: number; ha: number } | null; fremdAb: number; fremdBoden: number; schaden?: number;
}
export interface Job {
  nr: number; typ: 'feld' | 'nachbar' | 'neben' | 'aus' | 'abfuhr' | 'heim'; art: ArbeitId | NebenId | 'abfuhr' | 'aus'; feld: string; m: number; g: number; wer: number; leistung: number; lohn: boolean;
  phase: 'hin' | 'arbeit' | 'zurueck'; x: number; y: number; rx: number; ry: number; pfad: [number, number][]; rest: number; ganz: number; bei: number; steht: boolean; weg: boolean;
}
export interface Person { id: number; n: string; familie: boolean; mag: ArbeitId | NebenId; erf: number; tage: number; seit: number }
export interface Meldung { t: number; text: string; art: string; nr: number }
export interface Bilanz { ein: Record<string, number>; aus: Record<string, number> }
export interface Jahr { jahr: number; gen: number; ein: Record<string, number>; aus: Record<string, number>; plus: number; flaeche: number; geld: number; kredit: number; art: JahrArt; boden: number; maschinen: number }
export type JahrArt = 'normal' | 'duerre' | 'nass' | 'traum';
export interface Vertrag { nr: number; kunde: string; frucht: FruchtId; menge: number; rest: number; preis: number; bonus: number; seit: number }
export interface Neben { nr: number; art: NebenId; x: number; y: number; rest: number }
/** Ein eingetretener Rückschlag, solange er auf eine Antwort wartet. */
export interface Schlag { text: string; hilft: string; wert: number; m?: number; frucht?: FruchtId }
export interface Stand {
  v: number; karte: KartenId; szenario: string; saatgut: number; t: number; beginn: number; gen: number; geld: number; kredit: number; tilgung: number; lfd: number; ruf: number;
  leute: Person[]; felder: Feld[]; maschinen: Maschine[]; jobs: Job[]; neben: Neben[]; nebenNaechste: number;
  gebaeude: Record<GebaeudeId, number>; haltung: 'stall' | 'weide'; sortiment: string[]; bio: { status: 'nein' | 'umstellung' | 'ja'; seit: number };
  lager: Record<FruchtId, number>; markt: Record<FruchtId, number>; satt: Record<FruchtId, number>; verkauf: 'sofort' | 'warten' | 'regel';
  regeln: { preis: Partial<Record<FruchtId, number>>; reserve: number; tilgen: boolean; verwalter: boolean; limit: number };
  lohn: { ernte: boolean; rest: boolean }; lohnarbeit: boolean; nebenarbeit: boolean;
  gebraucht: Angebot[]; angebote: Vertrag[]; vertraege: Vertrag[]; erfuellt: number;
  regen: number; wetterBis: number; jahrgang: number; jahrArt: JahrArt; ereignis: string | null; ereignisAb: number; gehabt: string[];
  bilanz: Bilanz; jahre: Jahr[]; chronik: (Eintrag & { gen: number })[]; ziele: Record<string, number>; stau: Record<string, number>; log: Meldung[]; naechsteVerteilung: number;
  zaehler: Record<string, number>; medaille: string; stufe: number; stufeNeu: boolean; stufeSeit: number; stumm: Record<string, number>; zielRuhe: number; zielReif: boolean; land: number; projekte: ProjektId[]; rueck: boolean; rueckAb: number; schlag: Schlag | null; schlaege: string[]; milchBis: number; vorteile: string[]; besucht: KartenId[];
}
