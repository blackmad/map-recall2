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
