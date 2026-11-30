/**
 * Lean faces round 4, kit gap 3: a house over the triangle budget is simplified, never dropped. The compile gate holds a
 * pand over BUDGET_TRIANGLES per front; round 3's nassau-145-152 sat on two such holds (164843: 3060, 160273: 3362). The
 * lean self-check walks this ladder on the over-budget pand only, one rung per recompile, cheapest look first, and
 * records every rung it took. A house still over after the ladder holds the face (it is never removed from the chunk).
 *
 * Also the check that every plot is drawn: a plot whose pand has no triangles, or whose span on the model render is
 * mostly background, holds the face (`plots-drawn`), whatever the judge says.
 */

export interface Rung { id: string; what: string; apply: (f: Record<string, unknown>) => Record<string, unknown> | null }

const heavyRail = (b: any) => b && typeof b === 'object' && b.rail === 'turned';
/** Simplifications in order: each returns the changed body fields (null = not applicable to this front). */
export const BUDGET_LADDER: Rung[] = [
  {id: 'rail-iron', what: 'turned balcony balusters drawn as an iron rail', apply: f => heavyRail(f.balconies) ? {balconies: {...(f.balconies as object), rail: 'iron'}} : null},
  {id: 'surround-keystone', what: 'jack-block / eared / dentil window surrounds drawn as keystones', apply: f => ['jack-blocks', 'eared-keystone', 'dentil-lintel'].includes(f.windowSurround as string) ? {windowSurround: 'keystone'} : null},
  {id: 'arch-solid', what: 'voussoir-block arch rings drawn solid', apply: f => (f.windowHead as any)?.archRing?.style === 'blocks' ? {windowHead: {...(f.windowHead as object), archRing: {...(f.windowHead as any).archRing, style: 'solid'}}} : null},
  {id: 'cornice-simple', what: 'bracketed / heavy cornice drawn simple', apply: f => ['bracketed', 'heavy', 'frieze'].includes(f.cornice as string) ? {cornice: 'simple'} : null},
  {id: 'no-band-floors', what: 'coursed band floors and brick stripes left out', apply: f => f.bandFloors || f.brickStripes ? {bandFloors: null, brickStripes: null} : null},
  // Round 5 (nassau-145-152 160273: 3025 of 3000 after the keystone rung, no further rung applied): the stone consoles
  // under the balcony slabs go last, the balconies stay on their storeys and bays.
  {id: 'console-plain', what: 'stone-console balconies drawn without their consoles', apply: f => (f.balconies as any)?.style === 'stone-console' ? {balconies: (({style: _s, rail: _r, ...b}) => b)(f.balconies as any)} : null},
  {id: 'no-basement-windows', what: 'basement windows left out', apply: f => f.basement === 'windows' || f.basement === 'stoop-and-windows' ? {basement: f.basement === 'windows' ? 'none' : 'stoop'} : null},
];

/** The next rung that changes this front, after the rungs already taken. */
export function nextRung(front: Record<string, unknown>, taken: string[]): {rung: Rung; changes: Record<string, unknown>} | null {
  for (const rung of BUDGET_LADDER) {
    if (taken.includes(rung.id)) continue;
    const changes = rung.apply(front);
    if (changes) return {rung, changes};
  }
  return null;
}

/** Over-budget pands named by the compile gates (`<6-digit pand>/triangle-budget`). */
export const overBudget = (gates: {pand: string; id: string; pass: boolean}[]) => gates.filter(g => g.id === 'triangle-budget' && !g.pass).map(g => g.pand);

/**
 * Plots drawn: every plot's pand has triangles in the chunk, and its span on the model render (below the cornice line)
 * is at least `minCover` drawn (not the flat background).
 */
export function plotsDrawnCheck(plots: {n: number; pand: string; triangles: number | null; cover: number | null}[], minCover = 0.6): {id: 'plots-drawn'; pass: boolean; detail: string} {
  const missing = plots.filter(p => !p.triangles || (p.cover !== null && p.cover < minCover));
  return {id: 'plots-drawn', pass: !missing.length,
    detail: missing.length ? `not drawn: ${missing.map(p => `plot ${p.n} (${p.pand.slice(-6)}: ${p.triangles ?? 0} triangles, ${p.cover === null ? 'cover unread' : `${Math.round(p.cover * 100)} % of its span drawn`})`).join('; ')}` : `every plot drawn (cover >= ${Math.round(minCover * 100)} %)`};
}

/** Share of a span drawn on the model render: pixels farther than `tol` (sum of |dRGB|) from the background colour. */
export function spanCover(a: {rgb: Uint8Array; width: number; channels: number; x0: number; x1: number; y0: number; y1: number; background: [number, number, number]; tol?: number}): number {
  let n = 0, drawn = 0;
  const tol = a.tol ?? 24;
  for (let y = a.y0; y < a.y1; y += 2) for (let x = a.x0; x < a.x1; x += 2) {
    const k = (y * a.width + x) * a.channels;
    n++;
    if (Math.abs(a.rgb[k] - a.background[0]) + Math.abs(a.rgb[k + 1] - a.background[1]) + Math.abs(a.rgb[k + 2] - a.background[2]) > tol) drawn++;
  }
  return n ? drawn / n : 0;
}
