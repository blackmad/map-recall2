/**
 * Lane E (`?wallSurface=1`, look/wallSurface.ts): the post-war finish rule's flag and its run table.
 *
 * The rule itself lives where the draws are (modernFacades.ts `postwarFinish`, contemporaryFamily.ts): never a dice roll
 * between finishes. Its first tier is a run's own measurement: postwar-run-finish.json maps a wall-run seed (the facts
 * tiles' `wallRun`, scripts/look/build-wall-rows.ts) to `p|b` + hex, the majority of its members' own measured walls
 * (contemporaryFamily.ts ownContemporaryWall), staged by scripts/look/postwar-run-finish.ts --write. A tie is brick.
 * Only its brick runs reach the rule (postwarRunBrick).
 */
import TABLE from './postwar-run-finish.json' with { type: 'json' };
import POOLS from './postwar-smooth-pools.json' with { type: 'json' };
import { wallSurfaceOn } from './wallSurface.js';

const RUNS = TABLE as Record<string, string>;
let cached: boolean | undefined;
/** The finish rule is on with `?wallSurface=1` (read once, as the cells are). */
export function postwarFinishOn(): boolean { return cached ??= wallSurfaceOn(); }
/** Tests: force the flag (undefined: read it again). */
export const resetPostwarFinish = (v?: boolean) => { cached = v; };
/** A post-war run's measured wall, or null (reports; the rule reads postwarRunBrick). */
export function postwarRunWall(seed: string): { hex: string; painted: boolean } | null {
  const code = RUNS[seed];
  return code ? { hex: `#${code.slice(1)}`, painted: code[0] === 'p' } : null;
}
/**
 * The rule's run tier: a run measured brick, or null. A run measured painted counts as no run (coordinator ruling
 * 2026-12-12): read against panoramas, 2 of about 16 brick -> smooth moves were right (grey and buff brick reads as paint
 * in the members' measured walls), while 8 of 9 smooth -> brick moves were. So a run can move a front toward brick, never
 * to smooth; smooth comes only from the pand's own measured wall or the reviewed pool table.
 */
export function postwarRunBrick(seed: string | null | undefined): { hex: string; painted: false } | null {
  const w = seed ? postwarRunWall(seed) : null;
  return w && !w.painted ? { hex: w.hex, painted: false } : null;
}
/**
 * A buurt pool draws smooth as its majority only when photographs say so: postwar-smooth-pools.json, five panorama
 * crops per painted-share pool read by eye, smooth on at least four of five (coordinator ruling 2026-12-12: the measured
 * share comes from a classifier about half right on paint, so no share in 53-71 % on 14-20 fronts is a majority).
 */
const SMOOTH_POOLS = new Set(POOLS.pools.filter(p => p.read >= 5 && p.smooth >= 4).map(p => p.pool));
export const smoothPool = (code: string | null | undefined): boolean => !!code && SMOOTH_POOLS.has(code);
/** Runs in the table (reports). */
export const POSTWAR_RUN_COUNT = Object.keys(RUNS).length;
