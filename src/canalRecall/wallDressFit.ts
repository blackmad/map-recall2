/**
 * Iron and shutters that fit the wall they dress (feedback 1122f31d "what's happening here with the black parts?",
 * Nieuwe Herengracht by the Plantage, build eb7e2b0).
 *
 * Two dice extras of facadeExtras.ts drew dark parts that did not belong to the wall's openings:
 *  - 'wall-anchors' put a pair of iron crosses at both ends of every wall facet, so a frontage traced as two or three
 *    facets carried crosses in mid-facade, between and on its windows;
 *  - 'shutters-3d' stood fixed 0.44 x 1.5 m leaves 0.62 m either side of the upper storey's window axes at ground height,
 *    over the ground windows' glass whenever those windows are wider than ~0.8 m or sit on other axes.
 * With the flag on (default), anchors stand only at the continuous wall run's two ends (ExtraContext runStart / runEnd,
 * absent = an end), and the shutters hang beside each ground window, its height and half its width, skipping any that
 * would cross a neighbouring window, the door or the wall's end.
 *
 * Off switch: `?dressFit=0` (or DRESS_FIT=0 in Node) draws both as before.
 */
import type { ExtraContext, ExtraSink } from './facadeExtraCore.js';
import { doorSpans, windowSpans } from './facadeOrnaments.js';
import { DOOR_CLEAR_M, shutterDoorClearOn } from './shutterDoorClear.js';

export const DRESS_FIT_DEFAULT = true;

export function dressFitEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]dressFit=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? DRESS_FIT_DEFAULT : v === '1';
}
let cached: boolean | undefined;
/** The flag for this page or process (a test or the building worker may set `__canalRecallDressFit`). */
export function dressFitOn(): boolean {
  const g = globalThis as { __canalRecallDressFit?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallDressFit === 'boolean') return g.__canalRecallDressFit;
  return (cached ??= dressFitEnabled(g.location?.search ?? null, g.process?.env?.DRESS_FIT ?? null));
}

/** Where wall anchors stand along this facet (m): 0.5 m in from each end that ends the continuous wall run. */
export function anchorXs(c: ExtraContext): number[] {
  return [c.runStart !== false ? 0.5 : null, c.runEnd !== false ? c.f.len - 0.5 : null].filter((x): x is number => x !== null);
}

// Shutters clear of the door's surround: the flag and clearance live in the leaf shutterDoorClear.ts (bayTextures.ts paints
// the same rule and cannot import this module).
export { DOOR_CLEAR_M, DOOR_CLEAR_MARGIN_M, DOOR_SURROUND_M, SHUTTER_DOOR_CLEAR_DEFAULT, shutterDoorClearEnabled, shutterDoorClearOn } from './shutterDoorClear.js';
export const SHUTTER = {
  /** Gap between the window's edge and its shutter, the shutter's widest and narrowest leaf, and the narrowest one folded in two (m). */
  gapM: 0.03, maxM: 0.6, minM: 0.25, foldedMinM: 0.14,
  /** Proud of the wall (m). */
  out: 0.06,
  /** Windows dressed per facet, as before. */
  perWall: 3,
} as const;

/** Shutters beside the ground storey's windows (`hex`), each a window's height and half its width. True when any drew. */
export function groundShutters(c: ExtraContext, s: ExtraSink, hex: string): boolean {
  if (!c.groundLevel || c.shopfront) return false;
  // Every door is a blocker, not only the first door bay's: a long or traced front repeats its door, and a shutter beside
  // the window next to a second door stood in that door (feedback 4b4080d5 "why is there a shutter in the door?").
  const doors = doorSpans(c);
  const spans = windowSpans(c, -1).filter(w => !doors.some(d => Math.abs(w.x - d.x) <= 1e-6 && Math.abs(w.hw - d.hw) <= 1e-6));
  // shutterDoorClear: a door blocks its leaf plus the surround's clearance (DOOR_CLEAR_M) each side.
  const clear = shutterDoorClearOn() ? DOOR_CLEAR_M : 0;
  const blockers = [...spans, ...doors.map(d => (clear ? { ...d, hw: d.hw + clear } : d))];
  const free = (a: number, b: number, own: { x: number }) => a >= 0 && b <= c.f.len && blockers.every(o => o === own || b <= o.x - o.hw || a >= o.x + o.hw);
  let drawn = 0;
  for (const w of spans) {
    if (drawn >= SHUTTER.perWall) break;
    const full = Math.min(SHUTTER.maxM, w.hw);
    if (full < SHUTTER.minM || w.z1 - w.z0 < 0.6) continue;
    const sides = (leaf: number): Array<[number, number]> => [[w.x - w.hw - SHUTTER.gapM - leaf, w.x - w.hw - SHUTTER.gapM], [w.x + w.hw + SHUTTER.gapM, w.x + w.hw + SHUTTER.gapM + leaf]];
    const fits = (leaf: number) => sides(leaf).every(([a, b]) => free(a, b, w));
    // Beside a wide window the pier is too narrow for a leaf of half its width (look/eraWindows.ts): that leaf folds in two,
    // and leaves the next window's leaf its half of the pier. Only where shutters are stated: a dice pair is left off instead (note 1122f31d).
    const pier = Math.min(...spans.filter(o => o !== w).map(o => Math.abs(o.x - w.x) - o.hw - w.hw).filter(v => v > 0));
    const leaf = fits(full) || !c.registerForce?.includes('shutters-3d') ? full : Math.min(full / 2, pier / 2 - SHUTTER.gapM);
    if (leaf < SHUTTER.foldedMinM || !fits(leaf)) continue;
    for (const [a, b] of sides(leaf)) s.box(c.f, a, b, 0, leaf < full ? SHUTTER.out * 2 : SHUTTER.out, w.z0, w.z1, hex);
    drawn++;
  }
  return drawn > 0;
}
