/**
 * Open retail bay (`FrontIntent.retailSlot`, live retail in custom buildings, plan 2026-12-17): a block-face front whose
 * ground storey is an ordinary high-street shopfront stops baking the shop (pui, fascia, stick-font sign, the kit
 * retail `.kr.glb` name variant). It compiles the permanent architecture only: the wall's piers and a stone lintel round
 * each bay (or the rigid canopy where one is stated, which then stands on the bay head), the residential door when one
 * is stated, and a void cut `depthM` into the house and lined matt dark (canalhouseOpeningRecess.ts
 * `CanalhouseOpening.void`). The live shop layer (src/canalRecall/retailBays) fills the void at runtime from the
 * sidecar the compile writes (blockFace/retailBays.ts).
 *
 * The slot lays out as the shopfront it replaces (`retailSlotShop`): the same ground-storey height, shop zone,
 * residential door, `shopShare`, `bays`, two-storey span and rigid canopy, so a migrated front keeps its rhythm and only
 * its ground changes. Fronts without a `retailSlot` never reach this module: byte-identical.
 */
import * as T from 'three';
import type {FitReport} from './fit.ts';
import type {FrontIntent, RetailSlotIntent, ShopfrontIntent} from './intent.ts';
import {RETAIL_BAY_DEFAULT_DEPTH_M, mapSignSlots, type SignSlots} from '../retailBays/types.ts';

export const RETAIL_VOID = {
  /** Void depth behind the facade when the footprint allows (m): the contract's default. */
  depthM: RETAIL_BAY_DEFAULT_DEPTH_M,
  /** Shallowest void worth cutting; a shallower footprint keeps this and the recess check refuses the house. */
  minDepthM: 0.6,
  /** A shop span narrower than this stays wall (a live unit needs 1.2 m; the runtime clips 0.3 m off each end). */
  minWidthM: 1.0,
  /** Wall between the void head and the top of the shop storey (the shopfront's glass head without a fascia). */
  lintelM: 0.3,
  /** The stone lintel over each void: height and projection. */
  lintelBandM: 0.22,
  lintelDepthM: 0.06,
  /** Party jambs beside each void, standing this far proud of the wall. 0.3 m until 2026-12-25: street photos show the pui
   *  running wall to wall (6 of 8 sampled narrow fronts; Haarlemmerdijk 31-33, Kinkerstraat 21), so a thin jamb. */
  pierM: 0.12,
  /** A void's sides stay this far inside the footprint all the way back: a party wall that runs askew met the lining (z-fight). */
  partyClearM: 0.06,
  /** A strip of wall narrower than this beside a void gets no pier. */
  minPierM: 0.06,
  pierDepthM: 0.08,
  /** Nominal trim of the void opening (no frame is drawn; the library's bounds checks read it). */
  trimM: 0.04,
  /** Under an arched head (`RetailSlotIntent.head`): the open bay keeps at least this height under its transom (m). */
  archVoidM: 2.4,
  /** The arched fanlight's frame, and the straight run of its pane under the arch (m). */
  fanTrimM: 0.08,
  fanStraightM: 0.1,
  /** A head whose rise would come out under this (m) for want of room is left off: the bay stays square. */
  fanMinRiseM: 0.15,
} as const;

/**
 * The pier each side of a void: `pierM`, or as much as the wall there holds. It used to be 0.3 m wherever the void stood,
 * so beside a stair door (0.1-0.18 m of wall) the pier, 8 cm proud, covered the door's frame and part of its leaf
 * (Ceintuurbaan 117 and 137, David 2026-12-22).
 */
export function retailPiers(v: PierOpening, openings: readonly PierOpening[], frontM: number): {leftM: number; rightM: number} {
  let leftM = v.leftM, rightM = frontM - v.leftM - v.widthM;
  for (const o of openings) {
    if (o === v || o.bottomM >= v.bottomM + v.heightM || o.bottomM + o.heightM <= v.bottomM) continue;
    const trim = o.void ? 0 : o.trimWidthM ?? 0;
    if (o.leftM + o.widthM / 2 < v.leftM + v.widthM / 2) leftM = Math.min(leftM, v.leftM - o.leftM - o.widthM - trim);
    else rightM = Math.min(rightM, o.leftM - trim - v.leftM - v.widthM);
  }
  const fit = (room: number) => { const w = Math.floor(Math.min(RETAIL_VOID.pierM, room) * 1000 + 1e-6) / 1000; return w >= RETAIL_VOID.minPierM ? w : 0; };
  return {leftM: fit(leftM), rightM: fit(rightM)};
}
interface PierOpening {leftM: number; widthM: number; bottomM: number; heightM: number; trimWidthM?: number; void?: boolean}

/** One open retail bay of a front: facade x (`leftM`, `widthM`), heights over the facade's ground, as the fit lays it. */
export interface RetailVoid {id: string; leftM: number; widthM: number; bottomM: number; heightM: number; depthM: number; storeys: 1 | 2; canopySoffitM?: number; signs?: SignSlots}

/** The slot's object form (`true` = every default). */
export const slotOf = (s: RetailSlotIntent | true): RetailSlotIntent => (s === true ? {} : s);

/**
 * The shopfront a retail slot lays out as: no fascia, sign, riser, entrance or glazing (the void replaces them), and the
 * slot's residential door, share, bays, storeys and rigid canopy. The front keeps its `retailSlot`, which marks the
 * layout for a void instead of glass.
 */
export function retailSlotShop(f: FrontIntent): FrontIntent {
  const s = slotOf(f.retailSlot!);
  const shop: ShopfrontIntent = {colour: s.paint ?? '#2a2a2a', fascia: false, entrance: 'none', glazing: 'single',
    ...(s.awning ? {awning: s.awning} : {}), ...(s.residentialDoor ? {residentialDoor: s.residentialDoor} : {}),
    ...(s.shopShare !== undefined ? {shopShare: s.shopShare} : {}), ...(s.bays ? {bays: s.bays} : {}), ...(s.storeys ? {storeys: s.storeys} : {}), ...(s.head ? {head: s.head} : {})};
  return {...f, shopfront: shop};
}

/**
 * An arched bay (`RetailSlotIntent.head`) over the span `[leftM, leftM + widthM]` whose square void would run from
 * `bottomM` to `topM`: the arch stays architecture, a fixed fanlight (pui paint frame, glass) under the head, on a stone
 * transom (the void's lintel band), and the open bay stops under the transom. The rise is the shop glass's
 * (fit.ts `shopDisplay`: a round head is half the pane, a segmental one 0.18 of the span), cut down so the bay keeps
 * `archVoidM`; null when that leaves under `fanMinRiseM` (the bay stays square). Pure.
 */
export function retailFanlight(head: 'round' | 'segmental', id: string, leftM: number, widthM: number, bottomM: number, topM: number):
  {voidHeightM: number; fan: {id: string; leftM: number; bottomM: number; widthM: number; heightM: number; riseM: number}} | null {
  const v = RETAIL_VOID, ideal = head === 'round' ? (widthM - 2 * v.fanTrimM) / 2 : 0.18 * widthM;
  const room = topM - bottomM - v.archVoidM - v.lintelBandM - 2 * v.fanTrimM - v.fanStraightM;
  const riseM = Math.round(Math.min(ideal, room) * 1000) / 1000;
  if (!(riseM >= v.fanMinRiseM)) return null;
  const heightM = Math.round((riseM + 2 * v.fanTrimM + v.fanStraightM) * 1000) / 1000, fanBottom = Math.round((topM - heightM) * 1000) / 1000;
  return {voidHeightM: Math.round((fanBottom - v.lintelBandM - bottomM) * 1000) / 1000, fan: {id, leftM, bottomM: fanBottom, widthM, heightM, riseM}};
}

/**
 * The void's depth: the contract default (4 m), clamped to the footprint (`fits(d)`: every point d m behind the front
 * lies inside it), in 0.1 m steps, never under `minDepthM`.
 */
export function retailVoidDepth(_slot: RetailSlotIntent | true, fits: (depthM: number) => boolean): number {
  for (let d = RETAIL_VOID.depthM; d > RETAIL_VOID.minDepthM; d = Math.round((d - 0.1) * 10) / 10) if (fits(d)) return d;
  return RETAIL_VOID.minDepthM;
}

/** How far a void may narrow (from either end, in 0.1 m steps) when no depth fits across its whole span, as a share of its width. */
export const RETAIL_VOID_MAX_NARROW_SHARE = 0.4;
/** A shop shallower than this reads as a cupboard, and how much more width (m) a narrowed void may give up to reach it. */
export const RETAIL_VOID_ROOM_M = 2, RETAIL_VOID_ROOM_TRIM_M = 0.3;

/**
 * The void's depth, and how far it narrows when it must. A void whose whole span takes some depth keeps its span
 * (`retailVoidDepth`, unchanged). When none does (a footprint notch behind a jamb, a BAG sliver between neighbours:
 * Haarlemmerdijk 93-113's pand 176702 bites 0.3 x 0.8 m out of the shop's corner), the void narrows by the least total in
 * 0.1 m steps, up to `RETAIL_VOID_MAX_NARROW_SHARE` of its width and never under `minWidthM`; among the splits of that
 * total the deepest wins, then the one that trims the left least. When that least trim leaves a cupboard (under
 * `RETAIL_VOID_ROOM_M` deep), up to `RETAIL_VOID_ROOM_TRIM_M` more is given up for a real room. The wall it gives up stays
 * wall beside the pier.
 * `fits(depthM, trimLeftM, trimRightM)` is the footprint test over the narrowed span. Nothing fits: the old answer
 * (`minDepthM`, full span), which the recess check refuses.
 */
export function retailVoidFit(slot: RetailSlotIntent | true, widthM: number, fits: (depthM: number, trimLeftM: number, trimRightM: number) => boolean): {depthM: number; trimLeftM: number; trimRightM: number} {
  const deepest = (l: number, r: number) => { const d = retailVoidDepth(slot, x => fits(x, l, r)); return d > RETAIL_VOID.minDepthM || fits(d, l, r) ? d : null; };
  const full = deepest(0, 0);
  if (full !== null) return {depthM: full, trimLeftM: 0, trimRightM: 0};
  const maxTrim = Math.min(widthM * RETAIL_VOID_MAX_NARROW_SHARE, widthM - RETAIL_VOID.minWidthM);
  let least: {depthM: number; trimLeftM: number; trimRightM: number} | null = null;
  for (let n = 1; n * 0.1 <= maxTrim + 1e-9; n++) {
    let best: {depthM: number; trimLeftM: number; trimRightM: number} | null = null;
    for (let i = 0; i <= n; i++) {
      const l = Math.round(i) / 10, r = Math.round(n - i) / 10, d = deepest(l, r);
      if (d !== null && (!best || d > best.depthM)) best = {depthM: d, trimLeftM: l, trimRightM: r};
    }
    if (best && best.depthM >= RETAIL_VOID_ROOM_M) return best;
    least ??= best;
    if (least && n * 0.1 >= least.trimLeftM + least.trimRightM + RETAIL_VOID_ROOM_TRIM_M - 1e-9) break;
  }
  return least ?? {depthM: RETAIL_VOID.minDepthM, trimLeftM: 0, trimRightM: 0};
}

/** A void's mouth in another frame (a street chunk's): its two ends on the facade plane in facade-x order, the outward normal. */
export interface FrameRetailVoid {
  pandId: string; frontId: string; id: string;
  /** Mouth ends at the void's sill, [x, y, z] in the target frame; `a` at the facade's lower x. */
  a: [number, number, number]; b: [number, number, number];
  /** Horizontal outward normal of the facade, [x, z] in the target frame. */
  outward: [number, number];
  heightM: number; depthM: number; storeys: 1 | 2; canopySoffitM?: number; signs?: SignSlots; paint?: string;
}

/**
 * The open retail bays of a compiled house, carried into a target frame (`toFrame`: recipe-local -> chunk frame, as
 * groupToBuckets bakes the house): each void's mouth from its facade group's world matrix.
 */
export function retailVoidsInFrame(group: T.Object3D, fit: FitReport, toFrame: T.Matrix4, pandId: string, paintOf: (frontId: string) => string | undefined = () => undefined): FrameRetailVoid[] {
  const out: FrameRetailVoid[] = [];
  group.updateMatrixWorld(true);
  for (const f of fit.fronts) {
    if (!f.retailVoids?.length) continue;
    const facade = group.getObjectByName(`elevation/${f.id}`);
    if (!facade) throw Error(`${pandId}/${f.id}: retail voids without a facade group`);
    const m = new T.Matrix4().multiplyMatrices(toFrame, facade.matrixWorld);
    const at = (x: number, y: number): [number, number, number] => { const v = new T.Vector3(x, y, 0).applyMatrix4(m); return [r4(v.x), r4(v.y), r4(v.z)]; };
    const n = new T.Vector3(0, 0, 1).transformDirection(m), l = Math.hypot(n.x, n.z) || 1;
    for (const v of f.retailVoids) out.push({pandId, frontId: f.id, id: v.id, a: at(v.leftM, v.bottomM), b: at(v.leftM + v.widthM, v.bottomM), outward: [r4(n.x / l), r4(n.z / l)],
      heightM: v.heightM, depthM: v.depthM, storeys: v.storeys, ...(v.canopySoffitM !== undefined ? {canopySoffitM: r4(v.canopySoffitM - v.bottomM + at(v.leftM, v.bottomM)[1])} : {}), ...(v.signs ? {signs: mapSignSlots(v.signs, y => r4(y - v.bottomM + at(v.leftM, v.bottomM)[1]))} : {}), ...(paintOf(f.id) ? {paint: paintOf(f.id)} : {})});
  }
  return out;
}
const r4 = (v: number) => Math.round(v * 1e4) / 1e4;
