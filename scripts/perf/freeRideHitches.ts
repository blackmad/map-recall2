// The free-ride hitch harness's capture (scripts/perf/free-ride-hitches.mjs, lane r25-f 2026-11-29) and its adapter onto
// the one hitch classifier (src/canalRecall/engine/hitchClassify.ts, smoothness P-A). The harness's hooks map onto the
// recorder's mark kinds; `summariseHitches` is `classifyHitches(evidenceFromCapture(c))`, so the harness and the in-game
// dump classify the same way. Re-runnable over a saved `--raw` capture.

import { classifyHitches, learnPeriod, type HitchEvidence, type HitchSummary, type Mark, type RafRow } from '../../src/canalRecall/engine/hitchClassify.ts';
import { HR_FLAG } from '../../src/canalRecall/engine/hitchRecorder.ts';

export type { Hitch, HitchSummary } from '../../src/canalRecall/engine/hitchClassify.ts';

export interface TimedMs { t: number; ms: number }
export interface PhaseFrame extends TimedMs { phases: Record<string, number> }
export interface LoafEntry extends TimedMs { blocking?: number; render?: number; scripts: { ms: number; fn: string; inv?: string; invoker?: string }[] }
export interface WorkerHandler extends TimedMs { kind: string; url?: string }
export interface PixelRatioStep extends TimedMs { from: number; to: number }
export interface NotchStep { at: number; from: number | null; to: number; why: string }
export interface LandmarkArrival extends TimedMs { id: string }
export interface GlEvent { kind: 'upload' | 'compile' | 'link'; fn: string; bytes: number; at: number; owner: string }
export interface TraceSlice extends TimedMs { name: string; where: string; data?: string }
export interface ResourceEnd { t: number; start: number; name: string; kb: number }

export interface HitchCapture {
  t0: number;
  /** [end time, interval] of every animation frame (ms, performance.now()). */
  frames: [number, number][];
  /** [time, interval] between drawn frames (FrameHost `render`). When present, hitches are found on it. */
  drawn?: [number, number][];
  phases?: PhaseFrame[];
  loaf?: LoafEntry[];
  worker?: WorkerHandler[];
  pr?: PixelRatioStep[];
  notches?: NotchStep[];
  landmarks?: LandmarkArrival[];
  gl?: GlEvent[];
  trace?: TraceSlice[] | null;
  res?: ResourceEnd[];
  /** Participant method calls over 1.5 ms (`baked.refreshShellBases`, ...). */
  calls?: (TimedMs & { name: string })[];
}

/** A participant method call (`--calls`) → the recorder's arrival kind. */
export function kindOfCall(name: string): string {
  const [who, fn = ''] = name.split('.');
  if (/refreshShellBases/.test(fn)) return 'bases-baked';
  if (/refreshGroundBases/.test(fn)) return who === 'extras' ? 'bases-extras' : 'bases-buildings';
  if (/setDetailCentre|setDetailRing/.test(fn)) return 'detail-regroup';
  if (/setFeatures/.test(fn)) return 'features-set';
  if (/drainStaged|applyGroundLift/.test(fn)) return 'chunk-stage';
  if (who === 'buildings' && /^install/.test(fn)) return 'chunk-install';
  if (who === 'baked') return 'baked-install';
  if (who === 'farShells') return 'far-install';
  if (who === 'ground') return /install/.test(fn) ? 'ground-install' : 'ground-slice';
  if (who === 'trees') return 'tree-rebuild';
  if (who === 'labels') return 'label-place';
  if (who === 'landmarks') return /_swapLevel|_loadLevel/.test(fn) ? 'landmark-level' : 'landmark-add';
  return 'other';
}

/** The harness capture as the classifier's neutral evidence. */
export function evidenceFromCapture(c: HitchCapture, period: number | null = null): HitchEvidence {
  const series = c.drawn?.length ? c.drawn : c.frames ?? [];
  const rafs: RafRow[] = series.map(([t, dt]) => ({ t, dt, flags: HR_FLAG.drawn | HR_FLAG.riding }));
  // The period: the harness's own rAF loop runs every display frame, the drawn series only every drawn one.
  const all = (c.frames ?? []).map(f => f[1]).filter(v => v > 0 && v < 100).sort((a, b) => a - b);
  // The display period: the harness knows it (its --hz pump); else the classifier learns it from these rows.
  period ??= all.length ? learnPeriod((c.frames ?? []).map(([t, dt]) => ({ t, dt }))) : null;
  const marks: Mark[] = [];
  // Calls: the outermost only (a setDetailCentre's setFeatures is inside it, not beside it).
  const calls = [...(c.calls ?? [])].sort((a, b) => a.t - b.t || b.ms - a.ms);
  let outerEnd = -Infinity;
  for (const k of calls) {
    if (k.t + k.ms <= outerEnd + 0.05) continue;
    outerEnd = k.t + k.ms;
    marks.push({ t: k.t, ms: k.ms, kind: kindOfCall(k.name), id: k.name, where: 0 });
  }
  for (const w of c.worker ?? []) marks.push({ t: w.t, ms: w.ms, kind: 'worker-message', id: w.kind, where: 2 });
  for (const l of c.landmarks ?? []) marks.push({ t: l.t, ms: l.ms, kind: 'landmark-add', id: l.id, where: 0 });
  for (const g of c.gl ?? []) {
    if (g.kind === 'upload') marks.push({ t: g.at, ms: 0, kind: 'upload', bytes: g.bytes, id: g.owner, where: 0 });
    else marks.push({ t: g.at, ms: 0, kind: 'program', id: g.owner, where: 0 });
  }
  for (const p of c.pr ?? []) marks.push({ t: p.t, ms: p.ms, kind: 'pixel-ratio-step', id: `${p.from}->${p.to}`, where: 0 });
  for (const n of c.notches ?? []) marks.push({ t: n.at, ms: 0, kind: 'notch-step', id: `${n.from}->${n.to} ${n.why}`, where: 0 });
  marks.sort((a, b) => a.t - b.t);
  return {
    t0: c.t0, period, rafs, marks, loaf: c.loaf ?? [], trace: c.trace ?? null,
    named: (c.phases ?? []).map(p => ({ t: p.t, phases: p.phases })),
  };
}

/** Every long frame of a harness capture, classified by the one classifier (hitchClassify.ts). */
export function summariseHitches(c: HitchCapture, { hitchMs = 25, period = null }: { hitchMs?: number; period?: number | null } = {}): HitchSummary {
  return classifyHitches(evidenceFromCapture(c, period), { hitchMs });
}

/** One sample of the resident building set (the facade layer's list), taken while riding. */
export interface ResidentSample { t: number; buildings: number; tiles: number }
/** The resident set over a ride: David's recorded rides held ~20-36 k buildings, a cold harness route ~3 k. */
export interface ResidentSummary { samples: number; min: number; p50: number; max: number; final: number; tilesMax: number }
export function residentSummary(samples: readonly ResidentSample[]): ResidentSummary | null {
  if (!samples.length) return null;
  const n = samples.map(s => s.buildings).sort((a, b) => a - b);
  return { samples: n.length, min: n[0], p50: n[Math.floor(n.length / 2)], max: n[n.length - 1], final: samples[samples.length - 1].buildings, tilesMax: Math.max(...samples.map(s => s.tiles)) };
}

/** Per-kind statistics of recorder marks (kinds with step ids, e.g. `tiles-publish`, split as `kind:id`). */
export interface MarkStat { n: number; perMin: number; p50: number; p90: number; max: number; sum: number }
const SPLIT_BY_ID: ReadonlySet<string> = new Set(['tiles-publish']);
export function markStats(marks: readonly { t: number; ms: number; kind: string; id?: string | null }[], since: number, minutes: number, split: ReadonlySet<string> = SPLIT_BY_ID): Record<string, MarkStat> {
  const by: Record<string, number[]> = {};
  for (const m of marks) {
    if (m.t < since) continue;
    const k = split.has(m.kind) && m.id ? `${m.kind}:${m.id}` : m.kind;
    (by[k] ??= []).push(m.ms);
  }
  const q = (s: number[], p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const r1 = (x: number) => Math.round(x * 10) / 10;
  const out: Record<string, MarkStat> = {};
  for (const [k, a] of Object.entries(by)) {
    const s = [...a].sort((x, y) => x - y);
    out[k] = { n: s.length, perMin: minutes > 0 ? r1(s.length / minutes) : 0, p50: r1(q(s, 0.5)), p90: r1(q(s, 0.9)), max: r1(s[s.length - 1]), sum: r1(s.reduce((x, y) => x + y, 0)) };
  }
  return out;
}

/** One frame's inventory-tree reading: when, crown instances drawn (leaving meshes apart), crown instances dissolving out, from the air. */
export type TreeFrame = readonly [t: number, drawn: number, leaving: number, aerial: 0 | 1];
/** A run of frames where the drawn crowns fell below `frac` of the frame before it (from at least `minBefore`). */
export interface TreeVanish { t: number; before: number; min: number; frames: number; ms: number; aerialSwap: boolean }
/**
 * "All the trees sometimes disappear at once" (David, ride 3): episodes where the drawn crown instances drop to under
 * `frac` of the previous frame's count and stay there (leaving meshes count as drawn: they are still on screen,
 * dissolving). `aerialSwap`: the aerial flag changed within a frame of the drop.
 */
export function treeVanishes(frames: readonly TreeFrame[], { minBefore = 100, frac = 0.02 } = {}): TreeVanish[] {
  const out: TreeVanish[] = [];
  for (let i = 1; i < frames.length; i++) {
    const prev = frames[i - 1], before = prev[1] + prev[2];
    if (before < minBefore || frames[i][1] + frames[i][2] >= frac * before) continue;
    let j = i, min = Infinity;
    while (j < frames.length && frames[j][1] + frames[j][2] < frac * before) { min = Math.min(min, frames[j][1] + frames[j][2]); j++; }
    const swap = frames[i][3] !== prev[3] || (i >= 2 && frames[i - 1][3] !== frames[i - 2][3]);
    out.push({ t: frames[i][0], before, min, frames: j - i, ms: Math.round((j < frames.length ? frames[j][0] : frames[j - 1][0]) - frames[i][0]), aerialSwap: swap });
    i = j;
  }
  return out;
}
/** Share of frames read from the air (aerialView.ts), 0..1. */
export const aerialShare = (frames: readonly TreeFrame[]): number => frames.length ? +(frames.filter(f => f[3]).length / frames.length).toFixed(3) : 0;
