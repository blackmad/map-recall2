// The trees layer's per-frame beforeRender hook, measured (lane hitch-street-trees 2026-11-30). David's ride 5 named the
// layer's hook as the ride's three biggest spikes (229, 153, 76 ms; the recorder's `bpTop` names only the layer). The
// hook's sub-steps over HOOK_MARK_MS are marked `tree-rebuild` with a `hook-*` id (HITCH_KINDS has no free bit), and every
// hook's ms goes to a ring the perf harness reads (scripts/perf/free-ride-hitches.mjs `treeHook`).
import { hitchRecorder } from '../engine/hitchRecorder';

/** A sub-step shorter than this is not marked (a mark every frame would swamp the tree-rebuild counts). */
export const HOOK_MARK_MS = 4;

/** Mark the hook sub-step `id` that ran from `t0` to `t1` (ms, performance.now) when it took over HOOK_MARK_MS. */
export function hookMark(id: string, t0: number, t1: number): void {
  const ms = t1 - t0;
  if (ms <= HOOK_MARK_MS) return;
  hitchRecorder()?.mark('tree-rebuild', t0, ms, 0, id);
  if (hookMarks.length >= 400) hookMarks.splice(0, 200);
  hookMarks.push({ t: Math.round(t0), ms: Math.round(ms * 10) / 10, id });
}
/** The last marked sub-steps (the recorder's ring forgets the load's first minute; the harness reads these). */
export const hookMarks: { t: number; ms: number; id: string }[] = [];

export interface HookStats { top: { t: number; ms: number }[]; n: number; p50: number; p90: number; max: number; over16: number; over8: number; perMinOver16: number; msPerMin: number }

/** The last `size` hooks' start time and ms (allocation-free per push). */
export class HookRing {
  readonly t: Float64Array;
  readonly ms: Float32Array;
  count = 0;
  constructor(readonly size = 32768) { this.t = new Float64Array(size); this.ms = new Float32Array(size); }
  push(t: number, ms: number): void { const i = this.count % this.size; this.t[i] = t; this.ms[i] = ms; this.count++; }
  /** The hooks that started at or after `since`, summarised (`minutes`: the span the per-minute figures divide by). */
  stats(since: number, minutes: number): HookStats {
    const a: number[] = [], top: { t: number; ms: number }[] = [];
    const n = Math.min(this.count, this.size);
    for (let k = 0; k < n; k++) if (this.t[k] >= since) { a.push(this.ms[k]); if (this.ms[k] > 16) top.push({ t: Math.round(this.t[k]), ms: Math.round(this.ms[k] * 10) / 10 }); }
    top.sort((x, y) => y.ms - x.ms); top.length = Math.min(top.length, 12);
    a.sort((x, y) => x - y);
    const q = (p: number) => (a.length ? a[Math.min(a.length - 1, Math.floor(p * a.length))] : 0);
    const r2 = (x: number) => Math.round(x * 100) / 100;
    const over16 = a.filter(x => x > 16).length, sum = a.reduce((s, x) => s + x, 0);
    return { top, n: a.length, p50: r2(q(0.5)), p90: r2(q(0.9)), max: r2(a.length ? a[a.length - 1] : 0), over16, over8: a.filter(x => x > 8).length,
      perMinOver16: minutes > 0 ? r2(over16 / minutes) : 0, msPerMin: minutes > 0 ? Math.round(sum / minutes) : 0 };
  }
}

/**
 * An on/off query lever, default on: `?<name>=0` (or `window.__canalRecall<Name> = false`) turns it off. Tolerates a
 * non-browser global.
 */
export function treeLever(name: string, search?: string, w: any = globalThis): boolean {
  try {
    const g = w as Record<string, unknown> & { location?: { search?: string } };
    const m = new RegExp(`[?&]${name}=([^&]*)`).exec(search ?? g.location?.search ?? '');
    const asked = g[`__canalRecall${name[0].toUpperCase()}${name.slice(1)}`] ?? (m ? m[1] : null);
    return !(asked === false || asked === '0' || asked === 'false' || asked === 'off');
  } catch { return true; }
}
/** `?treesRedetailSwap=0`: the crown detail step (z18) re-makes every batch's meshes, as before. */
export const treesRedetailSwapFlag = (search?: string, w?: any): boolean => treeLever('treesRedetailSwap', search, w);
/** `?treesHandoffCap=0`: replacing a handed-off set (the first landing, a reset) places every cell in one frame, as before. */
export const treesHandoffCapFlag = (search?: string, w?: any): boolean => treeLever('treesHandoffCap', search, w);
/** `?treesSegCull=0`: each batch's cull tests every instance, as before (lane tree-reach: a placement's segment first). */
export const treesSegCullFlag = (search?: string, w?: any): boolean => treeLever('treesSegCull', search, w);
/** Lane tree-reach thinning default: off (coordinator 2026-11-30: the far canopy reads blobbier, frames >= 34/50 ms neutral). */
export const TREES_REACH_DEFAULT = false;
/**
 * `?treesReach=1` (or `window.__canalRecallTreesReach = true`): far cells thinned with widened crowns (treeCells.ts
 * REACH_BANDS). Default off: every tree placed to the horizon, as before. Tolerates a non-browser global.
 */
export function treesReachFlag(search?: string, w: any = globalThis): boolean {
  try {
    const g = w as { __canalRecallTreesReach?: boolean | string; location?: { search?: string } };
    const m = /[?&]treesReach=([^&]*)/.exec(search ?? g.location?.search ?? '');
    const asked = g.__canalRecallTreesReach ?? (m ? m[1] : null);
    if (asked === true || asked === '1' || asked === 'true' || asked === 'on') return true;
    if (asked === false || asked === '0' || asked === 'false' || asked === 'off') return false;
    return TREES_REACH_DEFAULT;
  } catch { return TREES_REACH_DEFAULT; }
}
