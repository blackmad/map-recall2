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
const SPLIT_BY_ID: ReadonlySet<string> = new Set(['tiles-publish', 'ground-slice']);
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

/**
 * The ground's arrival over a ride (lane hitch-aerial-ground 2026-11-30, David: "roads take a while to pop in and I see
 * water first"): the own ground draws roads only once a cell is installed (the far ring and the basemap under it have
 * none). `samples`: once a second, whether the rider's cell is installed and dissolved in, how many of its 3x3 the ring
 * wants are not, and the cells asked and not installed. `cells`: each install during the ride (gameGround.ts
 * startup.cells), its ask-to-install latency and the worker's split.
 */
export interface GroundSample { t: number; aerial?: boolean; riderIn: boolean | null; blockMissing: number; pending: number; queued: number }
export interface GroundCellInstall { key: string; installedAt: number; latencyMs: number | null; waitMs?: number | null; inputMs?: number; buildMs?: number; tileMs?: number; queuedMs?: number | null; installMs?: number }
export interface GroundArrivalSummary {
  samples: number; aerialSamples: number;
  /** Share of samples whose rider cell had no installed ground (roads absent under the rider). */
  riderMissingShare: number;
  /** Share of samples with a wanted 3x3 cell not installed. */
  blockMissingShare: number;
  pendingP50: number; pendingMax: number;
  installs: number;
  latency: { p50: number; p90: number; max: number } | null;
  /** Medians of the install's split: worker queue wait, data in, build, tiles, main-thread install queue, install. */
  split: Record<string, number | null>;
}
const pct = (s: readonly number[], p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
export function groundArrivalSummary(samples: readonly GroundSample[], cells: readonly GroundCellInstall[], since = -Infinity): GroundArrivalSummary {
  const ss = samples.filter(s => s.t >= since && s.riderIn !== null);
  const pend = ss.map(s => s.pending).sort((a, b) => a - b);
  const ins = cells.filter(c => c.installedAt >= since);
  const lat = ins.map(c => c.latencyMs).filter((v): v is number => v != null).sort((a, b) => a - b);
  const med = (k: keyof GroundCellInstall) => { const v = ins.map(c => c[k]).filter((x): x is number => typeof x === 'number').sort((a, b) => a - b); return v.length ? pct(v, 0.5) : null; };
  const share = (n: number) => (ss.length ? +(n / ss.length).toFixed(3) : 0);
  return {
    samples: ss.length, aerialSamples: ss.filter(s => s.aerial).length,
    riderMissingShare: share(ss.filter(s => !s.riderIn).length), blockMissingShare: share(ss.filter(s => s.blockMissing > 0).length),
    pendingP50: pend.length ? pct(pend, 0.5) : 0, pendingMax: pend.length ? pend[pend.length - 1] : 0,
    installs: ins.length,
    latency: lat.length ? { p50: Math.round(pct(lat, 0.5)), p90: Math.round(pct(lat, 0.9)), max: Math.round(lat[lat.length - 1]) } : null,
    split: { waitMs: med('waitMs'), inputMs: med('inputMs'), buildMs: med('buildMs'), tileMs: med('tileMs'), queuedMs: med('queuedMs'), installMs: med('installMs') },
  };
}

/** Share of recorder rows drawn from the air (hitchRecorder.ts HR_FLAG.aerial = 64). */
export function aerialShareRows(rafs: readonly { flags?: number }[]): number {
  const n = rafs.filter(r => r.flags != null).length;
  return n ? +(rafs.filter(r => r.flags != null && (r.flags & 64) !== 0).length / n).toFixed(3) : 0;
}

/**
 * The ground's catch-up after the reveal and after each teleport: `rows` are [ms since reveal, rider cell installed
 * (1/0, -1 unknown), wanted 3x3 cells not installed, cells asked]. For each start (the reveal, then each teleport), how
 * long until the rider's cell and then its whole wanted 3x3 were installed (null: not within the sampled window).
 */
export interface GroundStartCapture { rows: [number, number, number, number][]; teleports: number[] }
export interface GroundStartSummary { starts: { at: number; riderInMs: number | null; blockInMs: number | null; pendingAtStart: number }[] }
export function groundStartSummary(c: GroundStartCapture | null): GroundStartSummary | null {
  if (!c?.rows?.length) return null;
  const starts = [0, ...c.teleports.filter(t => t > 0)];
  return {
    starts: starts.map((at, i) => {
      const end = starts[i + 1] ?? Infinity;
      // From the first sample after this start: a teleport stamped just before its move reads the old place for a tick.
      const rows = c.rows.filter(r => r[0] > at + 150 && r[0] < end && r[1] >= 0);
      const rider = rows.find(r => r[1] === 1), block = rows.find(r => r[1] === 1 && r[2] === 0);
      return { at: Math.round(at), riderInMs: rider ? Math.round(rider[0] - at) : null, blockInMs: block ? Math.round(block[0] - at) : null, pendingAtStart: rows[0]?.[3] ?? -1 };
    }),
  };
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

/**
 * Tree work from page load, the way David's dumps are read (lane harness-real-trees 2026-11-30): `tree-rebuild` marks
 * (stored by the recorder at >= 0.5 ms) per `bucketMs` window from `from`, split by mark id (`cells`, `cells-idle`,
 * `cells-redetail`, `hook-*` ...). `seconds` is the window's length inside [from, to), so a short last window is not
 * read as a quiet one; per-minute rates are n / seconds * 60.
 */
export interface TreeWindow { fromS: number; seconds: number; n: number; ms: number; perMin: number; msPerMin: number; byId: Record<string, { n: number; ms: number }> }
export function treeMarksByWindow(marks: readonly { t: number; ms: number; kind: string; id?: string | null }[], { from = 0, to, bucketMs = 60_000 }: { from?: number; to: number; bucketMs?: number }): TreeWindow[] {
  const out: TreeWindow[] = [];
  const r1 = (x: number) => Math.round(x * 10) / 10;
  for (let a = from; a < to; a += bucketMs) {
    const b = Math.min(to, a + bucketMs), seconds = (b - a) / 1000;
    const w: TreeWindow = { fromS: r1((a - from) / 1000), seconds: r1(seconds), n: 0, ms: 0, perMin: 0, msPerMin: 0, byId: {} };
    for (const m of marks) {
      if (m.kind !== 'tree-rebuild' || m.t < a || m.t >= b) continue;
      w.n++; w.ms += m.ms;
      const e = (w.byId[m.id ?? '?'] ??= { n: 0, ms: 0 });
      e.n++; e.ms += m.ms;
    }
    w.ms = r1(w.ms);
    for (const e of Object.values(w.byId)) e.ms = r1(e.ms);
    w.perMin = seconds > 0 ? Math.round(w.n / seconds * 60) : 0;
    w.msPerMin = seconds > 0 ? Math.round(w.ms / seconds * 60) : 0;
    out.push(w);
  }
  return out;
}

/** How often a per-second series crosses `at` (the trees' crown-detail step is camera zoom 18: `cells-redetail`). */
export function crossings(values: readonly number[], at: number): number {
  let n = 0;
  for (let i = 1; i < values.length; i++) if ((values[i - 1] >= at) !== (values[i] >= at)) n++;
  return n;
}

/** The resident tree set over a ride, from the harness's per-second trees samples: placed trees and cell instances. */
export interface TreeResident { samples: number; placedP50: number; placedMax: number; instancesP50: number; instancesMax: number; zoomP50: number; pitchP50: number }
export function treeResident(samples: readonly { placed: number; instances: number; zoom: number; pitch: number }[]): TreeResident | null {
  if (!samples.length) return null;
  const med = (k: 'placed' | 'instances' | 'zoom' | 'pitch') => { const s = samples.map(x => x[k]).sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
  return { samples: samples.length, placedP50: med('placed'), placedMax: Math.max(...samples.map(s => s.placed)), instancesP50: med('instances'), instancesMax: Math.max(...samples.map(s => s.instances)), zoomP50: med('zoom'), pitchP50: med('pitch') };
}

/** Durations (ms) over a ride: calls a minute, quantiles, ms a minute, and how many reach the recorder's 0.5 ms store threshold. */
export interface DurationStats { n: number; perMin: number; p50: number; p90: number; max: number; msPerMin: number; stored: number; storedPerMin: number }
export function durationStats(values: readonly number[], minutes: number, storeMs = 0.5): DurationStats | null {
  if (!values.length) return null;
  const s = [...values].sort((a, b) => a - b), q = (p: number) => s[Math.min(s.length - 1, Math.floor(p * s.length))];
  const r2 = (x: number) => Math.round(x * 100) / 100, per = (x: number) => (minutes > 0 ? Math.round(x / minutes) : 0);
  const stored = s.filter(v => v >= storeMs).length;
  return { n: s.length, perMin: per(s.length), p50: r2(q(0.5)), p90: r2(q(0.9)), max: r2(s[s.length - 1]), msPerMin: per(s.reduce((a, b) => a + b, 0)), stored, storedPerMin: per(stored) };
}

/**
 * Roads arrival (lane roads-first 2026-11-30, David: "I really want us to page in the road faster"; "roads take a while
 * to pop in and I see water first"). The harness samples, every 100 ms from navigation (page clock), what the own
 * ground draws: a point's level is 3 when its cell is installed and dissolved in (roads drawn as they will stay), 2 under
 * a roads-first stand-in, 1 under a far block part (coarse streets), 0 under nothing but the flat overview.
 * Row: [t, rider level, 3x3 cells wanted without full ground, 3x3 without roads (level < 2), metres ahead with full
 * ground, metres ahead with roads (level >= 2), metres round the rider with full ground (min of 8 rays), view share
 * full, view share with roads, view share far only, aerial 0/1, speed m/s, cells pending]; a row of 2 is "no ground".
 */
export type RoadsRow = readonly number[];
export interface RoadsCapture {
  rows: RoadsRow[]; reveal: number | null; teleports: number[]; rideAt: number | null;
  startup?: Record<string, number | undefined>;
  cells?: GroundCellInstall[];
}
export interface RoadsStart {
  /** 'reveal' (the ride shown) or 'teleport'; `at` page ms. */
  kind: string; at: number;
  /** ms after `at` until: the rider's cell had roads (any level >= 2) / full ground; the wanted 3x3 the same; 90 % of the view. */
  riderRoadsMs: number | null; riderFullMs: number | null; blockRoadsMs: number | null; blockFullMs: number | null; view90RoadsMs: number | null; view90FullMs: number | null;
}
export interface RoadsRide {
  rows: number; aerialShare: number; speedP50: number;
  /** Share of riding rows whose rider cell had no roads (< 2) / no full ground (< 3). */
  riderNoRoads: number; riderNoFull: number;
  /** Metres ahead along the motion with roads / full ground: p10, p50, and the share of rows under 100 / 200 m. */
  aheadRoads: { p10: number; p50: number; under100: number; under200: number } | null;
  aheadFull: { p10: number; p50: number; under100: number; under200: number } | null;
  /** Mean shares of the view grid: full ground, roads (full or stand-in), far only. */
  viewFull: number; viewRoads: number; viewFar: number;
}
export interface RoadsCellSplit { n: number; latencyMs: number | null; dispatchMs: number | null; waitMs: number | null; inputMs: number | null; buildMs: number | null; tileMs: number | null; queuedMs: number | null; installMs: number | null }
export interface RoadsSummary { reveal: number | null; startup: Record<string, number | null>; starts: RoadsStart[]; ride: RoadsRide | null; cells: { start: RoadsCellSplit; ride: RoadsCellSplit } }

const q = (s: readonly number[], p: number): number => s[Math.min(s.length - 1, Math.floor(p * s.length))];
const r3 = (x: number): number => Math.round(x * 1000) / 1000;

/** Medians of a set of installs' splits; `dispatchMs`: the latency not in the worker's or the main thread's split (waiting to be sent). */
export function roadsCellSplit(cells: readonly GroundCellInstall[]): RoadsCellSplit {
  const med = (v: (number | null | undefined)[]) => { const s = v.filter((x): x is number => typeof x === 'number').sort((a, b) => a - b); return s.length ? Math.round(q(s, 0.5)) : null; };
  const rest = cells.map(c => c.latencyMs == null ? null : c.latencyMs - (c.waitMs ?? 0) - (c.inputMs ?? 0) - (c.buildMs ?? 0) - (c.tileMs ?? 0) - (c.queuedMs ?? 0) - (c.installMs ?? 0));
  return { n: cells.length, latencyMs: med(cells.map(c => c.latencyMs)), dispatchMs: med(rest), waitMs: med(cells.map(c => c.waitMs)), inputMs: med(cells.map(c => c.inputMs)), buildMs: med(cells.map(c => c.buildMs)), tileMs: med(cells.map(c => c.tileMs)), queuedMs: med(cells.map(c => c.queuedMs)), installMs: med(cells.map(c => c.installMs)) };
}

export function roadsSummary(c: RoadsCapture, { windowMs = 30000 } = {}): RoadsSummary {
  const rows = c.rows.filter(r => r.length > 2);
  const starts = [...(c.reveal != null ? [{ kind: 'reveal', at: c.reveal }] : []), ...c.teleports.filter(t => c.reveal == null || t > c.reveal).map(at => ({ kind: 'teleport', at }))];
  const out: RoadsStart[] = starts.map((s, i) => {
    const end = Math.min(starts[i + 1]?.at ?? Infinity, s.at + windowMs, c.rideAt != null && c.rideAt > s.at ? c.rideAt : Infinity);
    // From the first sample after the start: a teleport stamped just before its move reads the old place for a tick.
    const w = rows.filter(r => r[0] > s.at + 150 && r[0] < end);
    const first = (f: (r: RoadsRow) => boolean) => { const r = w.find(f); return r ? Math.round(r[0] - s.at) : null; };
    return {
      kind: s.kind, at: Math.round(s.at),
      riderRoadsMs: first(r => r[1] >= 2), riderFullMs: first(r => r[1] >= 3), blockRoadsMs: first(r => r[1] >= 2 && r[3] === 0), blockFullMs: first(r => r[1] >= 3 && r[2] === 0),
      view90RoadsMs: first(r => r[8] >= 0.9), view90FullMs: first(r => r[7] >= 0.9),
    };
  });
  const rideRows = c.rideAt == null ? [] : rows.filter(r => r[0] >= c.rideAt!);
  let ride: RoadsRide | null = null;
  if (rideRows.length) {
    const share = (f: (r: RoadsRow) => boolean) => r3(rideRows.filter(f).length / rideRows.length);
    const ahead = (k: number) => {
      const v = rideRows.map(r => r[k]).filter(x => x >= 0).sort((a, b) => a - b);
      return v.length ? { p10: q(v, 0.1), p50: q(v, 0.5), under100: r3(v.filter(x => x < 100).length / v.length), under200: r3(v.filter(x => x < 200).length / v.length) } : null;
    };
    const mean = (k: number) => r3(rideRows.reduce((a, r) => a + r[k], 0) / rideRows.length);
    const sp = rideRows.map(r => r[11]).sort((a, b) => a - b);
    ride = { rows: rideRows.length, aerialShare: share(r => r[10] === 1), speedP50: q(sp, 0.5), riderNoRoads: share(r => r[1] < 2), riderNoFull: share(r => r[1] < 3), aheadRoads: ahead(5), aheadFull: ahead(4), viewFull: mean(7), viewRoads: mean(8), viewFar: mean(9) };
  }
  const cells = c.cells ?? [];
  const rideAt = c.rideAt ?? Infinity;
  const st = c.startup ?? {};
  return {
    reveal: c.reveal == null ? null : Math.round(c.reveal),
    startup: Object.fromEntries(Object.entries(st).map(([k, v]) => [k, typeof v === 'number' ? Math.round(v) : null])),
    starts: out, ride,
    cells: { start: roadsCellSplit(cells.filter(x => x.installedAt < rideAt)), ride: roadsCellSplit(cells.filter(x => x.installedAt >= rideAt)) },
  };
}
