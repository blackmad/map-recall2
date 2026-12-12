/**
 * Centrum look round 3 (lane centrum-generic-20261211): the panorama evidence before any rule.
 *
 * The round-2 blind A/B lost Leliegracht 172431, Eerste Weteringdwarsstraat 177294 and Singel 180272. The look had turned
 * gables the photo shows into cornices ("gable only where the register states one" is too strict), painted dark and
 * cream fronts red brick, and hung hoist beams and anchor glyphs where the photo has none. The held looks' photo reads
 * (data/buurt-generators/{belt,jordaan,nieuwmarkt-lastage,de-weteringschans}/photo-reads.json: opus on each front's
 * panorama cut, a crown and a colour per pand with confidences) are the evidence. Per record, first that applies:
 *  - crown: a confident read gable (READ_GABLES, cc >= READ_CROWN_MIN) draws that gable on a one-house front; a
 *    confident read cornice (flat, mansard, pitched eaves) draws a cornice, the saddle behind it; no read: a stated or
 *    held gable stays, and a narrow cornice front under a tall 3DBAG crown (or whose ridge runs into the street) is left
 *    to the default path (null), which draws its gable from the same measurement; a read cornice overrules a gable only
 *    at READ_CORNICE_MIN;
 *  - wall: a confident colour read (PHOTO_COLOUR_MIN, the belt look's own bar) in its family's tone, paint included;
 *  - extras: no wall anchors, and a hoist beam only where the register states a hoist.
 * Pure: no fs.
 */
import type { RowFrontRecord, RowCrownFamily } from '../houseLine/rowFront.ts';
import { JUDGED_PALETTE, variedTone, type JudgedFamily } from '../houseSpec/judgedColour.ts';
import { PHOTO_COLOUR_FAMILY, PHOTO_COLOUR_MIN } from '../beltLook/generate.ts';
import { FAMILY_RISE, LIMITS, LOOK_REF, roofStoreyFor } from './generate.ts';

export interface PhotoRead {
  crown?: string | null; cc?: number; family?: string | null; finish?: string | null; confidence?: number;
  colour?: { finish?: string; family?: string; confidence?: number };
}
export const READ_GABLES: Readonly<Record<string, RowCrownFamily>> = { neck: 'neck', bell: 'bell', point: 'point', step: 'step', spout: 'spout' };
export const READ_CORNICES = new Set(['cornice', 'flat', 'mansard', 'pitched-eaves']);
export const READ_CROWN_MIN = 0.5;
/** A read cornice overrules a gable or a tall 3DBAG crown only at this confidence (Leliegracht 172430: read cornice
 *  0.65 under a 7.7 m crown on a 5 m front drew a slate pyramid where the photo shows a bell gable; blind3 spot 01). */
export const READ_CORNICE_MIN = 0.8;
/** A read gable is one house's: a front wider than this (a split pand) keeps its houses. */
export const READ_GABLE_MAX_M = 10;
/** A ridge within this many degrees of the front's normal runs into the street: a gable end faces it. */
export const RIDGE_TO_STREET_DEG = 30;
const BRICK = new Set<JudgedFamily>(['dark-grey-brick', 'purple-brown-brick', 'brown-brick', 'red-brown-brick', 'orange-red-brick', 'buff-brick']);

export interface Evidence {
  read?: PhotoRead;
  register?: { gable?: string; hoist?: boolean };
  /** 3DBAG's ridge (m, the pand's datum) and the ridge direction (deg ccw from east), the front's direction likewise. */
  ridgeM: number | null; ridgeDeg?: number | null; frontDeg?: number | null; frontM?: number;
  /** 3DBAG's eaves (m, the pand's datum): the crown is ridgeM - eaves3dM. */
  eaves3dM?: number | null;
  roofSlot?: string | null;
}
/** Does the ridge run into the street (within RIDGE_TO_STREET_DEG of the front's normal)? */
export function ridgeToStreet(ridgeDeg: number | null | undefined, frontDeg: number | null | undefined): boolean {
  if (ridgeDeg == null || frontDeg == null) return false;
  const d = Math.abs((((ridgeDeg - frontDeg) % 180) + 180) % 180 - 90);
  return d <= RIDGE_TO_STREET_DEG;
}
/** The record as the evidence has it, or null where the default path draws what the photo would (see the header). */
export function applyEvidence(rec: RowFrontRecord, ev: Evidence): { rec: RowFrontRecord | null; why: string[] } {
  const why: string[] = [], pid = rec.pandId.replace(/^NL\.IMBAG\.Pand\./, '');
  let out: RowFrontRecord = { ...rec, sources: { ...rec.sources } };
  // Extras: anchors never (the glyphs read as '+' marks at street level); a hoist beam only where stated.
  if (out.series) {
    const omit = new Set([...(out.series.omitExtras ?? []), 'wall-anchors', ...(ev.register?.hoist ? [] : ['hoist-beam'])]);
    out.series = { ...out.series, omitExtras: [...omit], ...(out.series.extras ? { extras: out.series.extras.filter(x => x !== 'hoist-beam' || ev.register?.hoist) } : {}) };
  }
  // Wall: a confident colour read.
  const c = ev.read?.colour ?? (ev.read ? { finish: ev.read.finish ?? undefined, family: ev.read.family ?? undefined, confidence: ev.read.confidence } : undefined);
  const fam = c?.family ? PHOTO_COLOUR_FAMILY[c.family] : undefined;
  if (fam && (c!.confidence ?? 0) >= PHOTO_COLOUR_MIN && out.wall) {
    const hex = variedTone(fam, pid), finish = BRICK.has(fam) ? 'brick' as const : c!.finish === 'stucco' ? 'stucco' as const : 'painted-brick' as const;
    if (out.wall.hex !== hex) why.push(`wall ${fam}`);
    out.wall = { ...out.wall, hex, finish };
    out.sources.wall = `judged ${fam} (photo colour read ${c!.confidence}: ${JUDGED_PALETTE[fam].label}; ${LOOK_REF} round 3)`;
    if (out.subFronts?.length && !out.subFronts.some(f => f.crown)) out.subFronts = out.subFronts.map((f, i) => (i === 0 ? { ...f, wallHex: hex } : f));
  }
  // Crown.
  const rc = ev.read?.crown ?? null, cc = ev.read?.cc ?? 0, gabled = out.crown.family !== 'cornice';
  const kind = rc && cc >= READ_CROWN_MIN ? READ_GABLES[rc] : undefined;
  const oneHouse = (ev.frontM ?? out.spanM ?? 0) <= READ_GABLE_MAX_M;
  if (kind && oneHouse && out.eavesM !== null) {
    if (!gabled || out.crown.family !== kind) {
      const foot = gabled ? out.eavesM : (out.topM ?? out.eavesM);
      const crown3d = ev.ridgeM !== null ? ev.ridgeM - foot : 0;
      const riseM = +Math.min(Math.max(crown3d, LIMITS.gableMinRiseM), FAMILY_RISE[kind] ?? 3.2, LIMITS.gableMaxRiseM).toFixed(2);
      const roof = roofStoreyFor(foot, foot + riseM, ev.roofSlot).storey;
      out = { ...out, eavesM: +foot.toFixed(2), topM: +(foot + riseM).toFixed(2), crown: { family: kind, riseM, ...(kind === 'neck' || kind === 'bell' ? { atticWindows: 1 } : {}), dress: 'belt' }, subFronts: undefined,
        ...(out.series ? { series: { ...out.series, cornice: 'none', corniceDress: undefined, roofStorey: roof.kind === 'pitched' ? { ...roof, riseM } : roof } } : {}) };
      out.sources.crown = `the photo read's ${rc} gable (crown confidence ${cc}; ${LOOK_REF} round 3)`;
      why.push(`gable ${kind}`);
    }
    return { rec: out, why };
  }
  if (rc && READ_CORNICES.has(rc) && cc >= READ_CORNICE_MIN) {
    if (gabled && out.eavesM !== null) {
      const saddle = roofStoreyFor(out.eavesM, out.topM, ev.roofSlot).storey;
      out = { ...out, crown: { family: 'cornice' }, topM: out.eavesM, subFronts: undefined,
        ...(out.series ? { series: { ...out.series, cornice: out.series.cornice && out.series.cornice !== 'none' ? out.series.cornice : 'simple', roofStorey: saddle } } : {}) };
      out.sources.crown = `the photo read's ${rc} (crown confidence ${cc}): a cornice, the gable's saddle behind it (${LOOK_REF} round 3)`;
      why.push('cornice (read)');
    }
    return { rec: out, why };
  }
  // No confident read: a narrow cornice front under a tall 3DBAG crown (measured from 3DBAG's own eaves) is a house
  // whose gable kind nobody read; the default path draws its gable from the same crown, so leave it (a cornice and a
  // hipped roof storey there drew a slate pyramid: Leliegracht 172430, blind3 spot 01). Likewise where 3DBAG's ridge runs
  // into the street over the record's own line.
  const crown3d = ev.ridgeM !== null ? ev.ridgeM - (ev.eaves3dM ?? out.eavesM ?? ev.ridgeM) : 0;
  if (!gabled && !out.subFronts?.length && !ev.register?.gable && (ev.frontM ?? 99) < LIMITS.narrowM && out.eavesM !== null
    && (crown3d >= LIMITS.gableMinRiseM || (ridgeToStreet(ev.ridgeDeg, ev.frontDeg) && ev.ridgeM !== null && ev.ridgeM - out.eavesM >= LIMITS.gableMinRiseM)))
    return { rec: null, why: ['left to the default (3DBAG gable crown, no confident read)'] };
  return { rec: out, why };
}
