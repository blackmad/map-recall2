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

/**
 * Shutters clear of the door's surround (lane facade-fits-20261212, feedback triage 2026-12-12b cluster F; notes a32f9c65
 * Amstelstraat "door too close to shutters", edbf13d9 Rokin "shutters overlapping door"). `free()` kept a leaf off the
 * door leaf only, so a shutter beside the door bay's window stood against the door's jamb: the painted door frame
 * (bayTextures.ts doorAt, 14 cm), the dice 'door-surround' jambs (0.2 m) or the 'portiek' piers (0.05 + 0.22 m). With
 * `shutterDoorClear` on, a leaf keeps DOOR_CLEAR_M from each door's leaf (the widest surround, 0.27 m, plus 8 cm of
 * wall); a window whose pair cannot keep it gets no shutters. `?shutterDoorClear=0` (SHUTTER_DOOR_CLEAR=0,
 * `__canalRecallShutterDoorClear = false`) draws them as before, byte for byte.
 */
export const DOOR_SURROUND_M = 0.27, DOOR_CLEAR_MARGIN_M = 0.08;
export const DOOR_CLEAR_M = DOOR_SURROUND_M + DOOR_CLEAR_MARGIN_M;
export const SHUTTER_DOOR_CLEAR_DEFAULT = true;
export function shutterDoorClearEnabled(search?: string | null, env?: string | null): boolean {
  const q = search ? /[?&]shutterDoorClear=([01])\b/.exec(search)?.[1] : undefined;
  const v = q ?? (env === '0' || env === '1' ? env : undefined);
  return v === undefined ? SHUTTER_DOOR_CLEAR_DEFAULT : v === '1';
}
let clearCached: boolean | undefined;
export function shutterDoorClearOn(): boolean {
  const g = globalThis as { __canalRecallShutterDoorClear?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallShutterDoorClear === 'boolean') return g.__canalRecallShutterDoorClear;
  return (clearCached ??= shutterDoorClearEnabled(g.location?.search ?? null, g.process?.env?.SHUTTER_DOOR_CLEAR ?? null));
}

export const SHUTTER = {
  /** Gap between the window's edge and its shutter, and the shutter's widest leaf (m). */
  gapM: 0.03, maxM: 0.6, minM: 0.25,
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
    const leaf = Math.min(SHUTTER.maxM, w.hw);
    if (leaf < SHUTTER.minM || w.z1 - w.z0 < 0.6) continue;
    const l: [number, number] = [w.x - w.hw - SHUTTER.gapM - leaf, w.x - w.hw - SHUTTER.gapM];
    const r: [number, number] = [w.x + w.hw + SHUTTER.gapM, w.x + w.hw + SHUTTER.gapM + leaf];
    if (!free(l[0], l[1], w) || !free(r[0], r[1], w)) continue;
    for (const [a, b] of [l, r]) s.box(c.f, a, b, 0, SHUTTER.out, w.z0, w.z1, hex);
    drawn++;
  }
  return drawn > 0;
}
