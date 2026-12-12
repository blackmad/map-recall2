/**
 * What says a house has a stoop (lane canal-stoops, 2026-12-12). Pure and typed; the census and the pose lister in
 * scripts/kit-stoep read it.
 *
 * The register parser (facade/registerFacts.ts) turns `\bstoep` into the `stoop` element, which is what reaches the
 * HouseSpec. The descriptions say more than that one word: a stoep railing ("stoephek"), a landing ("bordes"), a
 * stone flight ("natuurstenen trap", "stoeptrap") and a raised ground floor ("souterrain", "bel-etage", "onderhuis").
 * `registerStoopWords` lists every such word a description uses, so a census can say how many houses each one adds;
 * only `stoep`/`stoephek`/`bordes`/`stoeptrap` state the stoop itself. A raised floor implies steps but not their form.
 */
import type { StoopIntent } from './buildingRecipe/stoop.ts';

/** The HouseSpec source a panorama stoop read writes (a model's typed read of a street-level crop; Jev writes it too). */
export const STOOP_READ_SOURCE = 'vision-judge';

/** Reads under this confidence are not written (a read that could not place the stoop on the pand stays a note). */
export const STOOP_READ_MIN_CONFIDENCE = 0.7;

/**
 * One pand's stoop as read off city panorama crops (scripts/kit-stoep/views.ts, oblique from both sides of the street
 * wall). `stoop: false` is a read "no stoop": the door is at the pavement (a doorstep at most). Flight direction is as
 * buildingRecipe/stoop.ts says it, for a viewer facing the front: side-right runs down to the viewer's right.
 */
export interface StoopRead {
  pandId: string;
  address?: string;
  stoop: boolean;
  flight?: StoopIntent['flight'];
  steps?: number;
  under?: StoopIntent['under'];
  rail?: StoopIntent['rail'];
  railStyle?: StoopIntent['railStyle'];
  material?: StoopIntent['material'];
  /** The reader's confidence that this is the pand's own stoop and its fields are right (0..1). */
  confidence: number;
  views: { panoId: string; date: string; side: 'l' | 'r' | 'pose'; crop?: string }[];
  reader: string;
  note?: string;
}

/** The StoopIntent fields a read states (nothing it does not). */
export function stoopReadIntent(r: StoopRead): StoopIntent {
  const out: StoopIntent = {};
  if (r.flight) out.flight = r.flight;
  if (Number.isInteger(r.steps) && r.steps! >= 2 && r.steps! <= 16) out.steps = r.steps;
  if (r.under) out.under = r.under;
  if (r.rail) out.rail = r.rail;
  if (r.railStyle && (r.rail ?? 'iron') === 'iron') out.railStyle = r.railStyle;
  if (r.material) out.material = r.material;
  return out;
}

export const STOOP_WORDS = {
  /** The stoop itself: a stoep, its railing, its landing, its flight. */
  stoep: /\bstoep(?!hek)/i,
  stoephek: /\bstoephek/i,
  bordes: /\bbordes/i,
  stoeptrap: /\bstoeptrap|\b(?:natuur|hard)stenen\s+(?:stoep)?trap\b|\btrap\s+met\s+bordes/i,
  /** A raised ground floor over a basement: steps up to the door, form unstated. */
  souterrain: /\bsouterrain|\bbel[- ]?[eé]tage|\bonderhuis/i,
} as const;
export type StoopWord = keyof typeof STOOP_WORDS;
/** Words that state a stoop (the others only imply steps). */
export const STATING_WORDS: readonly StoopWord[] = ['stoep', 'stoephek', 'bordes', 'stoeptrap'];

/** The stoop words a register description uses, in STOOP_WORDS order. */
export function registerStoopWords(text: string): StoopWord[] {
  return (Object.keys(STOOP_WORDS) as StoopWord[]).filter(w => STOOP_WORDS[w].test(text));
}

/** The canal belt by address: the four main canals and the cross streets that run between them. */
export const BELT_STREETS = /^(Herengracht|Keizersgracht|Prinsengracht|Singel|Leidsegracht|Reguliersgracht|Brouwersgracht|Bergstraat|Oude Spiegelstraat|Wolvenstraat|Huidenstraat|Runstraat|Berenstraat|Reestraat|Hartenstraat|Gasthuismolensteeg|Leliegracht|Herenstraat|Prinsenstraat|Romeinsarmsteeg|Blauwburgwal|Spiegelgracht|Nieuwe Spiegelstraat|Kerkstraat|Leidsestraat|Vijzelstraat|Utrechtsestraat|Beulingstraat|Langestraat|Heisteeg|Wijde Heisteeg|Driehoekstraat)\b/;
/** The four main canals only. */
export const MAIN_CANALS = /^(Herengracht|Keizersgracht|Prinsengracht|Singel)\b/;

type SpecRecordLike = { d?: Record<string, unknown>; s?: Record<string, string>; c?: Record<string, number>; v?: { src?: Partial<Record<string, string>>; stoop?: unknown; stoopRead?: unknown } };
const READ_PATHS = ['fronts/0/basement', 'fronts/0/stoop'] as const;

/**
 * A house-specs tile record as it was before any panorama stoop read (flag off): the read's basement and stoop fields,
 * their receipts and the view's `stoopRead` removed; null when the read was the record's only source. The enricher, the
 * record packers (look/facadeSpecTiles.ts, scripts/world/shellBake.ts) and the world compiler read the tiles through
 * this unless `?stoops=1`, so a published read changes nothing with the flag off. A record without a read comes back as is.
 * (Jev also writes `vision-judge`: its basement stoop is held with the reads; none is published today.)
 */
export function stripStoopRead<T extends SpecRecordLike>(record: T): T | null {
  const judged = READ_PATHS.filter(p => record.s?.[p] === STOOP_READ_SOURCE);
  if (!judged.length && record.v?.stoopRead === undefined) return record;
  const out = { ...record } as T;
  if (judged.length) {
    const fronts = Array.isArray(record.d?.fronts) ? [...(record.d!.fronts as Record<string, unknown>[])] : [];
    const front = { ...(fronts[0] ?? {}) };
    for (const p of judged) delete front[p.slice('fronts/0/'.length)];
    const d = { ...(record.d ?? {}) };
    if (Object.keys(front).length || fronts.length > 1) { fronts[0] = front; d.fronts = fronts; } else delete d.fronts;
    out.d = d;
    const s = { ...(record.s ?? {}) };
    for (const p of judged) delete s[p];
    out.s = s;
    if (record.c) { const c = { ...record.c }; for (const p of judged) delete c[p]; out.c = c; }
  }
  if (record.v) {
    const v = { ...record.v } as { src?: Partial<Record<string, string>>; stoop?: unknown; stoopRead?: unknown };
    delete v.stoopRead;
    if (v.src?.stoop === STOOP_READ_SOURCE && v.stoop === undefined) { const src = { ...v.src }; delete src.stoop; v.src = src; }
    out.v = v as T['v'];
  }
  const empty = !Object.keys(out.d ?? {}).length && !Object.keys(out.s ?? {}).length;
  return empty ? null : out;
}
