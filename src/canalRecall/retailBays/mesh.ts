// The mesher's side of an open bay (`?retailBays=1`): which live front draws into which piece of the bay. Pure: the
// mesher (threeBuildingMesh.ts) hands each piece to retailFrontOn with the piece as the only wall.
import { retailBaysOn } from './flag.js';
import { bayEdge, bayLengthM, clipUnitToBay, pointOnBay, type BayEdge } from './frame.js';
import { mapSignSlots, type RetailBay, type LngLat } from './types.js';
import type { SignBayIn } from './signBay.js';

/** The bay range's suffix in a walls chunk: drawn only while the covering model hides the pand. */
export const RETAIL_BAY_SUFFIX = ':bay';
export const retailBayBase = (id: string): string | null => id.endsWith(RETAIL_BAY_SUFFIX) ? id.slice(0, -RETAIL_BAY_SUFFIX.length) : null;
/** The live front stands this far behind the facade plane, inside the void (no z-fight with the model's piers). */
export const BAY_INSET_M = 0.02;
/** The vacant front's type: plain glazing, neutral fill, the bay's paint; never a template shop. */
export const VACANT_BAY_TEMPLATE = 'clothes';

type Unit = { template: string; s: [number, number, number, number]; word?: string; logo?: unknown; beside?: boolean };
/** The part of a pand's live front the bay pieces use (threeBuildingMesh MeshBuilding['retailFront']). */
export type BayFrontIn = { template: string; at: [number, number]; word?: string; units?: Unit[]; paint?: string; [k: string]: unknown };

/** Fields that place a front on the pand's own footprint; on a bay the piece is the whole wall. Every piece then takes
 *  `meet: 'both'`, so it fills the bay end to end (the model's piers frame it) instead of keeping 0.3 m off each end,
 *  and a bay under 2.5 m still gets its front (Ceintuurbaan 99: TOVERSCHAAR lost its board in a 3.4 m bay). */
const FOOTPRINT_KEYS = ['groundFloor', 'span', 'spanDoor', 'spanGround', 'redLight', 'units', 'meet', 'modelFront', 'signOnly', 'nearest', 'besideSpec', 'far'] as const;
const strip = (f: BayFrontIn): BayFrontIn => { const o: BayFrontIn = { ...f }; for (const k of FOOTPRINT_KEYS) delete o[k]; return o; };

/**
 * A bay whose floor stands at least this high over the pavement is a raised bay (Oude Hoogstraat 6: 0.87 m, Baarsjesweg
 * 310-312: 1.0 m, in-game frames 2026-12-18). The template front draws its storey from its base: in a 2.0 m storey from
 * the sill its door head clamped to the 2.8 m storey (retailFront.ts doorHead) and ran 0.45 m up past its board, the
 * board and cap stood over the lintel behind the model's wall, and the door hung a metre over the pavement. A raised
 * bay's piece is drawn from the pavement with the whole storey (to the lintel) and the bay's floor as its sill
 * (`sillM`): the board and transom at their usual proportions, posts, a short riser, glass and the room from the sill,
 * no door. Bays from 0.35-0.6 m drew right and are unchanged.
 */
export const RAISED_BAY_SILL_M = 0.75;
/** A bay piece draws its front down to this width (m): the template front's 1.2 m floor left 17 bays under it bare voids
 *  (Oude Hoogstraat 6's 1.18 m sign bay, Kinkerstraat's 0.6-1.2 m bays); a narrow one gets posts, riser and glass, no door. */
export const BAY_MIN_SPAN_M = 0.5;

export interface BayPiece { edge: BayEdge; front: BayFrontIn; y0: number; groundM: number; pandBay: number }

/** A sub-bay from s0 to s1 metres along the bay (a -> b), inset into the void. */
function piece(bay: RetailBay, s0: number, s1: number, origin: { lng: number; lat: number }): BayEdge {
  const e = bayEdge({ a: pointOnBay(bay, s0), b: pointOnBay(bay, s1) }, origin);
  const dx = -e.nx * BAY_INSET_M, dy = -e.ny * BAY_INSET_M;
  return { ...e, x0: e.x0 + dx, y0: e.y0 + dy, x1: e.x1 + dx, y1: e.y1 + dy };
}
const along = (bay: RetailBay, p: LngLat) => { const L = bayLengthM(bay); const d = [pointOnBay(bay, 0), pointOnBay(bay, L)]; const t = ((p[0] - d[0][0]) * (d[1][0] - d[0][0]) + (p[1] - d[0][1]) * (d[1][1] - d[0][1])) / ((d[1][0] - d[0][0]) ** 2 + (d[1][1] - d[0][1]) ** 2 || 1e-18); return t * L; };

/**
 * Each open bay's pieces: one per live unit that reaches the bay (the pand's own row carries its chain, logo, paint and
 * board; another business its template, word and logo), else the pand's one front over the whole bay, else (no live
 * tenant) the neutral vacant front in the bay's paint. Empty with the flag off.
 */
export function bayFronts(bays: readonly RetailBay[], front: BayFrontIn | undefined, origin: { lng: number; lat: number }): BayPiece[] {
  if (!retailBaysOn()) return [];
  const out: BayPiece[] = [];
  // A pand with several bays and one business: its sign goes on the bay nearest the business's point; the other bays
  // are its windows (same front, no word or logo).
  const open = bays.filter(b => b.mode === 'open');
  const signBay = front && open.length > 1 ? open.reduce((best, b) => { const m = pointOnBay(b, bayLengthM(b) / 2), d = Math.hypot(m[0] - front.at[0], (m[1] - front.at[1]) * 1.6); return d < best.d ? { b, d } : best; }, { b: open[0], d: Infinity }).b : undefined;
  bays.forEach((bay, k) => {
    if (bay.mode !== 'open') return;
    // A raised bay: drawn from the pavement (y0 0, the storey to the lintel) on its sill.
    const raised = bay.y0 >= RAISED_BAY_SILL_M, y0 = raised ? 0 : bay.y0, sill = raised ? { sillM: bay.y0 } : {};
    const L = bayLengthM(bay), groundM = bay.y1 - y0, mid = (s0: number, s1: number) => pointOnBay(bay, (s0 + s1) / 2);
    const paint = bay.paint ? { paint: bay.paint } : {};
    // The bay's sign slots, over the piece's own base; a bay whose sign hangs on another one keeps only its plain head.
    const signs = (silent: boolean): { signBay?: SignBayIn } => bay.signs ? { signBay: { ...mapSignSlots(bay.signs, y => y - y0), ...(silent ? { quiet: true as const } : {}) } } : {};
    const units = (front?.units ?? []).flatMap(u => { const c = clipUnitToBay(bay, u.s, undefined, bay.setbackM ? 4 + bay.setbackM : undefined); return c ? [{ u, s0: along(bay, [c[0], c[1]]), s1: along(bay, [c[2], c[3]]) }] : []; }).sort((p, q) => p.s0 - q.s0);
    if (front && units.length > (bay.setbackM && (front.units?.length ?? 0) > 1 ? 0 : 1)) {
      for (const { u, s0, s1 } of units) {
        const own = u.template === front.template && (u.word ?? '') === (front.word ?? '');
        const f: BayFrontIn = own ? { ...strip(front), at: mid(s0, s1) } : { template: u.template, at: mid(s0, s1), ...(u.word ? { word: u.word } : {}), ...(u.logo ? { logo: u.logo } : {}), ...(front.letters !== undefined ? { letters: front.letters } : {}), ...(front.shopRoom !== undefined ? { shopRoom: front.shopRoom } : {}), ...paint };
        out.push({ edge: piece(bay, s0, s1, origin), front: { ...f, meet: 'both', minSpanM: BAY_MIN_SPAN_M, ...sill, ...signs(false) }, y0, groundM, pandBay: k });
      }
      return;
    }
    const silent = !!signBay && signBay !== bay && !bay.signs?.main?.each;
    const quiet = silent ? { word: undefined, logo: undefined, ownWord: undefined, ...(front?.chain ? { chain: { ...(front.chain as object), word: '' } } : {}) } : {};
    const f: BayFrontIn = front ? { ...strip(front), at: mid(0, L), ...(front.paint || front.chain ? {} : paint), ...quiet } : { template: VACANT_BAY_TEMPLATE, at: mid(0, L), neutral: true, ...paint };
    out.push({ edge: piece(bay, 0, L, origin), front: { ...f, meet: 'both', minSpanM: BAY_MIN_SPAN_M, ...sill, ...signs(!front || silent) }, y0, groundM, pandBay: k });
  });
  return out;
}
