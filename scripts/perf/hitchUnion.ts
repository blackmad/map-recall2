// Union of several hitch dumps by page load (decode-hitch-dump.ts --union). Fable's cp3 ranking did this by hand: each
// dump's stamps are performance.now() of its own page, so dumps from one load overlap and must be de-duplicated, while
// dumps from two loads must never be merged even when their stamps overlap.
//
// A dump's page load is told by its time origin: the header's `loadWall` (performance.timeOrigin, recorded since dump
// v2's hitch key), else the wall time it was taken (`wall` in the header, the dev server's `at`, a note's `createdAt`)
// minus its last stamp (`end`). Origins within LOAD_TOLERANCE_MS are one load. Within a load, rAF rows are de-duplicated
// by stamp, marks by (stamp, kind, ms), LoAF rows by stamp, canary and heap samples by stamp, keys by stamp. A load's
// rows then split into windows wherever the stamps jump by more than WINDOW_GAP_MS (the classifier would count such a
// gap as one huge frame); each window is classified alone and the summaries added up. The machine reading (dump v3:
// pressure states and steal samples, de-duplicated by stamp) is taken once over all of the load's windows.
// Pure: no I/O. Tested in hitchUnion.test.ts.
import { classifyHitches, machineSummary, type HitchEvidence, type HitchSummary, type Hitch } from '../../src/canalRecall/engine/hitchClassify.ts';

/** Two dumps whose time origins differ by less than this are one page load (a note's server time trails by ~1 s). */
export const LOAD_TOLERANCE_MS = 5000;
/** rAF stamps further apart than this start a new window. */
export const WINDOW_GAP_MS = 1000;

export interface UnionInput { label: string; header: Record<string, any>; evidence: HitchEvidence; wall?: number | null }

/** The dump's page-load wall time (ms since the epoch), or null when nothing gives it. */
export function loadOriginOf(x: UnionInput): number | null {
  const h = x.header;
  if (Number.isFinite(h.loadWall)) return Number(h.loadWall);
  const wall = Number.isFinite(h.wall) ? Number(h.wall) : x.wall ?? null;
  const end = Number.isFinite(h.end) ? Number(h.end) : x.evidence.rafs.at(-1)?.t ?? null;
  return wall != null && end != null ? wall - end : null;
}

export interface UnionLoad {
  /** Page-load wall time (ms since the epoch), the median of its dumps' origins; null for dumps without a wall time. */
  origin: number | null;
  labels: string[];
  evidence: HitchEvidence;
  windows: { fromS: number; toS: number }[];
  summary: HitchSummary;
}

const uniq = <T>(rows: T[], key: (r: T) => string | number, t: (r: T) => number): T[] => {
  const seen = new Set<string | number>(), out: T[] = [];
  for (const r of rows) { const k = key(r); if (seen.has(k)) continue; seen.add(k); out.push(r); }
  return out.sort((a, b) => t(a) - t(b));
};

/** Every input's evidence merged, de-duplicated by stamp. */
export function mergeEvidence(list: readonly HitchEvidence[]): HitchEvidence {
  const rafs = uniq(list.flatMap(e => e.rafs), r => r.t, r => r.t);
  const marks = uniq(list.flatMap(e => e.marks), m => `${m.t}|${m.kind}|${m.ms}`, m => m.t);
  const loaf = uniq(list.flatMap(e => e.loaf ?? []), l => l.t, l => l.t);
  const canary = uniq(list.flatMap(e => e.canary ?? []), t => t, t => t);
  const heap = uniq(list.flatMap(e => e.heap ?? []), h => h.t, h => h.t);
  const keys = uniq(list.flatMap(e => e.keys ?? []), t => t, t => t);
  const pressure = uniq(list.flatMap(e => e.pressure ?? []), p => p.t, p => p.t);
  const steal = uniq(list.flatMap(e => e.steal ?? []), x => x.t, x => x.t);
  const machineInfo = list.find(e => e.machineInfo)?.machineInfo ?? null;
  const period = list.find(e => e.period != null)?.period ?? null;
  return { t0: rafs[0]?.t ?? Math.min(...list.map(e => e.t0)), period, rafs, marks, loaf, canary, heap, keys, heapPrecise: list.some(e => e.heapPrecise), pressure, steal, machineInfo };
}

/** `e` cut at rAF gaps over `gap` ms, each window with the marks, LoAF, canary, heap and keys inside it. */
export function windowsOf(e: HitchEvidence, gap = WINDOW_GAP_MS): HitchEvidence[] {
  const out: HitchEvidence[] = [];
  let start = 0;
  for (let i = 1; i <= e.rafs.length; i++) {
    if (i < e.rafs.length && e.rafs[i].t - e.rafs[i - 1].t <= gap) continue;
    const rafs = e.rafs.slice(start, i), a = rafs[0].t - gap / 2, b = rafs.at(-1)!.t;
    const inW = (t: number) => t >= a && t <= b;
    out.push({ ...e, t0: rafs[0].t, rafs, marks: e.marks.filter(m => inW(m.t)), loaf: (e.loaf ?? []).filter(l => inW(l.t)),
      canary: (e.canary ?? []).filter(inW), heap: (e.heap ?? []).filter(h => inW(h.t)), keys: (e.keys ?? []).filter(inW),
      // Pressure stays whole: a window's state at its start is the last change before it.
      steal: (e.steal ?? []).filter(x => inW(x.t)) });
    start = i;
  }
  return out;
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;

/** Window summaries added up: counts, ms and frames summed, per-minute rates over the summed minutes, maxima kept. */
export function addSummaries(parts: readonly { s: HitchSummary; offsetS: number }[]): HitchSummary {
  const sum = (f: (s: HitchSummary) => number) => parts.reduce((a, p) => a + f(p.s), 0);
  const minutes = sum(s => s.minutes), per = (n: number) => (minutes > 0 ? r1(n / minutes) : 0);
  const counts = { h25: sum(s => s.counts.h25), h34: sum(s => s.counts.h34), h50: sum(s => s.counts.h50), h100: sum(s => s.counts.h100) };
  const byClass = new Map<string, { class: string; n: number; ms: number; maxMs: number }>();
  const causes = new Map<string, { cause: string; n: number; totalMs: number; maxMs: number }>();
  const byKindLong: Record<string, number> = {}, byKindAll: Record<string, number> = {};
  const hitchList: Hitch[] = [];
  for (const { s, offsetS } of parts) {
    for (const c of s.byClass) { const t = byClass.get(c.class) ?? { class: c.class, n: 0, ms: 0, maxMs: 0 }; t.n += c.n; t.ms = r1(t.ms + c.ms); t.maxMs = Math.max(t.maxMs, c.maxMs); byClass.set(c.class, t); }
    for (const c of s.causes) { const t = causes.get(c.cause) ?? { cause: c.cause, n: 0, totalMs: 0, maxMs: 0 }; t.n += c.n; t.totalMs = r1(t.totalMs + c.totalMs); t.maxMs = Math.max(t.maxMs, c.maxMs); causes.set(c.cause, t); }
    for (const [k, v] of Object.entries(s.byKindLong)) byKindLong[k] = (byKindLong[k] ?? 0) + v;
    for (const [k, v] of Object.entries(s.byKindAll)) byKindAll[k] = (byKindAll[k] ?? 0) + v;
    for (const h of s.hitchList) hitchList.push({ ...h, atS: r1(h.atS + offsetS) });
  }
  const slot = parts.every(p => p.s.slotOverruns == null) ? null : sum(s => s.slotOverruns ?? 0);
  const breaks = sum(s => s.cadenceBreaks);
  const first = parts[0]?.s;
  return {
    minutes: r2(minutes), frames: sum(s => s.frames), drawn: sum(s => s.drawn), period: first?.period ?? 0, nStar: first?.nStar ?? 1,
    judged: sum(s => s.judged), pauses: sum(s => s.pauses), counts,
    perMin: { h25: per(counts.h25), h34: per(counts.h34), h50: per(counts.h50), h100: per(counts.h100) },
    longestMs: Math.max(0, ...parts.map(p => p.s.longestMs)), longestHoldMs: Math.max(0, ...parts.map(p => p.s.longestHoldMs)),
    // A p99 does not add; the worst window's is the honest bound.
    p99Ms: Math.max(0, ...parts.map(p => p.s.p99Ms)),
    cadenceBreaks: breaks, cadenceBreaksPerMin: per(breaks), slotOverruns: slot, slotOverrunsPerMin: slot == null ? null : per(slot),
    byClass: [...byClass.values()].sort((a, b) => b.ms - a.ms), causes: [...causes.values()].sort((a, b) => b.totalMs - a.totalMs),
    byKindLong, byKindAll, namedMs: r1(sum(s => s.namedMs)), longMs: r1(sum(s => s.longMs)),
    hitches: hitchList.length, hitchesPerMin: per(hitchList.length), over33: counts.h34, over50: counts.h50, over100: counts.h100,
    hitchList,
    // Not additive: unionByLoad takes it over the whole load.
    machine: null,
  };
}

/**
 * `e` cut to stamps in [fromMs, toMs] (page time, ms since load): every row kind, steal included. Pressure keeps the
 * last change before the range (the state in force at its start) and the changes inside it. Lane real-pose-ranking
 * 2026-11-30: the load stretch (first 20 s) and steady riding are ranked apart.
 */
export function clipEvidence(e: HitchEvidence, fromMs: number, toMs: number): HitchEvidence {
  const inR = (t: number) => t >= fromMs && t <= toMs;
  const pressure = e.pressure ?? [], before = pressure.filter(p => p.t < fromMs).at(-1);
  return { ...e, rafs: e.rafs.filter(r => inR(r.t)), marks: e.marks.filter(m => inR(m.t)), loaf: (e.loaf ?? []).filter(l => inR(l.t)),
    canary: (e.canary ?? []).filter(inR), heap: (e.heap ?? []).filter(h => inR(h.t)), keys: (e.keys ?? []).filter(inR),
    steal: (e.steal ?? []).filter(x => inR(x.t)), pressure: [...(before ? [{ ...before, t: fromMs }] : []), ...pressure.filter(p => inR(p.t))] };
}

/** Group `inputs` by page load, merge each load's evidence, classify each window and add them up; `range` (ms since load) clips each load first. */
export function unionByLoad(inputs: readonly UnionInput[], tolerance = LOAD_TOLERANCE_MS, range: readonly [number, number] | null = null): UnionLoad[] {
  const withOrigin = inputs.map(x => ({ x, o: loadOriginOf(x) }));
  const known = withOrigin.filter(w => w.o != null).sort((a, b) => a.o! - b.o!);
  const groups: { o: number[]; xs: UnionInput[] }[] = [];
  for (const w of known) {
    const g = groups.at(-1);
    if (g && w.o! - g.o.at(-1)! < tolerance) { g.o.push(w.o!); g.xs.push(w.x); } else groups.push({ o: [w.o!], xs: [w.x] });
  }
  // Without a wall time a dump cannot be placed: each stands alone.
  const loose = withOrigin.filter(w => w.o == null).map(w => ({ o: [] as number[], xs: [w.x] }));
  return [...groups, ...loose].map(g => {
    const merged = mergeEvidence(g.xs.map(x => x.evidence));
    const evidence = range ? clipEvidence(merged, range[0], range[1]) : merged;
    const wins = evidence.rafs.length ? windowsOf(evidence) : [];
    const t0 = evidence.rafs[0]?.t ?? 0;
    const parts = wins.map(w => ({ s: classifyHitches(w), offsetS: (w.t0 - t0) / 1000 }));
    const sorted = [...g.o].sort((a, b) => a - b);
    return {
      origin: sorted.length ? sorted[Math.floor(sorted.length / 2)] : null, labels: g.xs.map(x => x.label), evidence,
      windows: wins.map(w => ({ fromS: r1(w.rafs[0].t / 1000), toS: r1(w.rafs.at(-1)!.t / 1000) })),
      summary: { ...addSummaries(parts), machine: machineSummary(evidence.pressure ?? [], evidence.steal ?? [], wins.map(w => [w.rafs[0].t, w.rafs.at(-1)!.t] as const), evidence.machineInfo) },
    };
  });
}
