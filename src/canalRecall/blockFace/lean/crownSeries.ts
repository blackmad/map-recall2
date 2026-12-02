/**
 * Lean faces round 13: crowns as members of a series (docs/house-line.md §16), and the lights in them.
 * mieris-14-22 r12 (Frans van Mierisstraat 16-18): two equal neck gables over a symmetric pair drew unequal (0.83 and 1.05
 * storeys: one plot an own design the crown cap measured alone, its twin a type variant) and blank (no `atticWindows`:
 * the kit draws none by default); the flat raised blocks on plots 1 and 5 drew blank too (tower rise 0.85 storey: the
 * kit's one stock light, 0.3 storey over the eaves and half a storey tall, needs 0.88).
 *   1. Series: neighbouring plots whose crowns are the same gable kind and about the same width (within `widthTol`) take
 *      one rise, the lower (the cap's direction: the photo's pair stands lower than the taller drawing).
 *   2. Gable lights: a neck, raised-neck, bell or step gable with no `atticWindows` takes one (the plain period default;
 *      reconcile.ts `regable` gives a new gable the same). An author's explicit 0 stays.
 *   3. Tower lights: a raised block on bay axes whose stock light does not fit under its top takes one light per axis
 *      (`lights: per-axis`) sized to fit (`lightRise`, down to `minLightRise`).
 * Pure; mutates the designs in place and returns one note per change.
 */
import type {LeanDesign, LeanPlot} from './designs.ts';

export const CROWN_SERIES = {widthTol: 0.25, riseTol: 0.08, minLightRise: 0.3, maxLightRise: 0.5, lightSill: 0.3, topGapM: 0.25} as const;
const GABLED_LIGHT = new Set(['neck', 'raised-neck', 'bell', 'step']);
type Obj = Record<string, any>;

/** Each plot's crown as drawn: the object to change (a type's crown variant or an own design's front) and its context. */
export function plotCrowns(designs: readonly LeanDesign[], plots: readonly LeanPlot[]): {pandId: string; crown: Obj; gable: string | undefined; widthShare: number; upperM: number; key: string}[] {
  const byId = new Map(designs.map(d => [d.id, d]));
  const out: ReturnType<typeof plotCrowns> = [];
  for (const p of plots) {
    const d = byId.get(p.design);
    if (!d) continue;
    let crown: Obj | undefined, gable: string | undefined, heights: number[] | undefined, key: string;
    if (d.type) {
      const name = (p.placement as Obj | undefined)?.crown ?? 'main', crowns = (d.type as Obj).crowns as Record<string, Obj> | undefined;
      crown = crowns?.[name]; gable = crown?.gable ?? crowns?.main?.gable; heights = (d.type as Obj).body?.storeyHeights; key = `${d.id}.${name}`;
    } else {
      crown = (d.design as Obj | undefined)?.fronts?.[0]; gable = crown?.gable; heights = crown?.storeyHeights; key = d.id;
    }
    if (!crown) continue;
    const at = crown.crownAt as {from: number; to: number} | undefined;
    out.push({pandId: p.pandId, crown, gable, widthShare: at ? at.to - at.from : 1, upperM: heights?.at(-1) ?? 3.2, key});
  }
  return out;
}

export function settleCrownSeries(designs: readonly LeanDesign[], plots: readonly LeanPlot[], c = CROWN_SERIES): string[] {
  const notes: string[] = [], pcs = plotCrowns(designs, plots);
  // 1. Series: runs of neighbours with the same gable kind and crown width share the lower rise.
  for (let i = 0; i + 1 < pcs.length; i++) {
    const a = pcs[i], b = pcs[i + 1];
    if (a.key === b.key || !a.gable || a.gable !== b.gable || !GABLED_LIGHT.has(a.gable)) continue;
    const ra = a.crown.crownRise, rb = b.crown.crownRise;
    if (typeof ra !== 'number' || typeof rb !== 'number' || Math.abs(ra - rb) <= c.riseTol) continue;
    if (Math.abs(a.widthShare - b.widthShare) > c.widthTol * Math.max(a.widthShare, b.widthShare)) continue;
    const lo = Math.min(ra, rb);
    a.crown.crownRise = lo; b.crown.crownRise = lo;
    notes.push(`series ${a.pandId.slice(-6)}|${b.pandId.slice(-6)} (${a.gable}): crownRise ${ra} / ${rb} -> ${lo}`);
  }
  const seen = new Set<Obj>();
  for (const x of pcs) {
    if (seen.has(x.crown)) continue;
    seen.add(x.crown);
    // 2. A gable with no attic light.
    if (x.gable && GABLED_LIGHT.has(x.gable) && x.crown.atticWindows === undefined && !x.crown.crownGroups) {
      x.crown.atticWindows = 1;
      notes.push(`${x.key}: ${x.gable} gable without atticWindows -> 1`);
    }
    // 3. A raised block whose stock light does not fit.
    const t = x.crown.tower as Obj | undefined;
    if (t && t.bays && !t.lights && typeof t.rise === 'number') {
      const top = t.rise * x.upperM, stock = (c.lightSill + c.maxLightRise) * x.upperM;
      if (stock <= top - c.topGapM) continue;
      const fit = Math.floor((top - c.topGapM + 0.05 - c.lightSill * x.upperM) / x.upperM * 100) / 100;
      if (fit < c.minLightRise) continue;
      t.lights = 'per-axis'; t.lightRise = Math.min(c.maxLightRise, fit);
      notes.push(`${x.key}: tower rise ${t.rise} too low for the stock light -> one light per axis, lightRise ${t.lightRise}`);
    }
  }
  return notes;
}

/**
 * Round 13 (reij-8-24 r13, plot 2, 154531): a revise patch gave a one-storey link building a second storey 1 m tall
 * (storeyHeights [2.9, 1]); the kit's storey-height gate (2.3-4.6 m) held the face. A top storey under `minM` over a lower
 * one is a parapet or a misread, not a storey: it folds into the storey below. Mutates; one note per fold.
 */
export function foldThinTopStoreys(designs: readonly LeanDesign[], minM = 1.5): string[] {
  const notes: string[] = [];
  const fold = (o: Obj | undefined, key: string) => {
    const sh = o?.storeyHeights as number[] | undefined;
    if (!o || !Array.isArray(sh) || sh.length < 2 || !(sh.at(-1)! < minM)) return;
    const was = [...sh], top = sh.pop()!;
    sh[sh.length - 1] = +(sh[sh.length - 1] + top).toFixed(2);
    if (typeof o.storeys === 'number') o.storeys = sh.length;
    notes.push(`${key}: top storey ${top} m under ${minM} m folded into the one below (${JSON.stringify(was)} -> ${JSON.stringify(sh)})`);
  };
  for (const d of designs) {
    if (d.type) fold((d.type as Obj).body, `${d.id}.body`);
    else for (const f of ((d.design as Obj | undefined)?.fronts ?? []) as Obj[]) fold(f, `${d.id}.${f.id ?? 'front'}`);
  }
  return notes;
}
