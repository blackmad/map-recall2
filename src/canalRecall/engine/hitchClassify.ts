// One hitch classifier (spec: docs/handoffs/fable-cp1-hitch-recorder-answer-20261129.md §1 and §5) for the in-game
// recorder's dump (hitchRecorder.ts `evidenceOf`) and the free-ride harness (scripts/perf/freeRideHitches.ts adapter).
//
// A long frame is a drawn-to-drawn interval while riding, snapped to whole display periods: h = round(dt / P) × P. It
// counts at h ≥ 25 − P/2 (and 33.3, 50, 100), so a one-period slip on a 120 Hz grid (exactly 25.0 ms, read 24.9 or
// 25.1 by timer jitter) is always counted, never decided by jitter. Every long frame gets one of twelve classes (first
// match wins), a free `detail`, its breakdown in ms (`parts`), the evidence `basis` (trace or proxy) and `afterStepMs`
// when a governor step came in the 1.5 s before it. The summary ranks causes by summed ms, never by frame counts.
//
// Pure: no DOM, no clock. Thresholds are Fable's starting values, to calibrate on the harness (see the spec's Unsure).

import { HITCH_KINDS, HR_FLAG, INVOKERS, PHASE_SLOTS, PH, PRESSURE_STATES, STEP_KINDS, isArrivalKind, type DecodedDump } from './hitchRecorder.ts';

export interface RafRow {
  /** rAF stamp (ms). */
  t: number;
  /** The interval ending at this row, when the source gives it rather than stamps (the harness's legacy frames). */
  dt?: number;
  /** performance.now() at callback entry minus the stamp; undefined when the source cannot know it. */
  lag?: number;
  /** Callback ms. */
  cpu?: number;
  /** HR_FLAG bits; undefined = drawn while riding. */
  flags?: number;
  /** The eight PHASE_SLOTS, ms. */
  ph?: ArrayLike<number>;
  bpTop?: string | null;
  bpMs?: number;
  upKB?: number;
  dProg?: number;
  notch?: number;
  pr?: number;
  ex?: number; ey?: number; brg?: number; v?: number;
}
export interface Mark { t: number; ms: number; kind: string; bytes?: number; id?: string | null; where?: number }
export interface LoafRow { t: number; ms: number; blocking?: number; render?: number; scripts: { ms: number; fn: string; inv?: string; invoker?: string }[] }
export interface TraceSlice { t: number; ms: number; name: string; where: string; data?: string }
/** A named phase frame (the harness's `?framePhases=1` detail), stamped at the frame's end. */
export interface NamedPhases { t: number; phases: Record<string, number> }

export interface HitchEvidence {
  t0: number;
  /** Display period, ms; learned from the rAF stamps when absent. */
  period?: number | null;
  rafs: RafRow[];
  marks: Mark[];
  loaf?: LoafRow[];
  /** GC canary stamps. */
  canary?: number[];
  heap?: { t: number; mb: number }[];
  heapPrecise?: boolean;
  trace?: TraceSlice[] | null;
  named?: NamedPhases[];
  keys?: number[];
  /** Compute Pressure 'cpu' state changes (dump v3; the first may precede the span: it is the state at its start). */
  pressure?: PressureRow[];
  /** Per-second main-thread steal samples, ms (dump v3). */
  steal?: StealRow[];
  /** The machine as the page saw it: logical cores and what the pressure observer did. */
  machineInfo?: { cores: number | null; pressureStatus: string | null } | null;
}
export interface PressureRow { t: number; state: string }
export interface StealRow { t: number; med: number; max: number; n: number }

/** How loaded the machine was over the judged span (dump v3); null when the evidence says nothing about it. */
export interface MachineSummary {
  cores: number | null;
  /** 'observing', 'absent', 'rejected: NotAllowedError', …; null before dump v3. */
  pressureStatus: string | null;
  /** Share (0–1) of the span in each Compute Pressure state, 'unknown' for no reading yet; null without any reading. */
  pressure: Record<string, number> | null;
  /** The worst state read in the span. */
  pressureWorst: string | null;
  /** Main-thread steal over the span's per-second samples: median and p90 of the per-second medians, max of the maxima. */
  steal: { seconds: number; medMs: number; p90Ms: number; maxMs: number } | null;
}

/** The judged span (first to last rAF stamp); without rAF rows (a title screen), from `t0` to the last steal sample. */
function machineSpan(ev: HitchEvidence): [number, number] {
  const r = ev.rafs;
  if (r.length) return [r[0].t, r[r.length - 1].t];
  const st = ev.steal ?? [];
  return [ev.t0, st.length ? Math.max(ev.t0, ...st.map(x => x.t)) : ev.t0];
}

/** Whole-span machine reading: `spans` are [from, to] stamps (the union's windows, or one span per dump). */
export function machineSummary(pressure: readonly PressureRow[], steal: readonly StealRow[], spans: readonly (readonly [number, number])[],
  info?: { cores: number | null; pressureStatus: string | null } | null): MachineSummary | null {
  const ps = [...pressure].sort((a, b) => a.t - b.t);
  const inSpan = (t: number) => spans.some(([a, b]) => t >= a && t <= b);
  const ss = steal.filter(x => x.n > 0 && inSpan(x.t));
  if (!ps.length && !ss.length && !info) return null;
  let total = 0;
  const ms: Record<string, number> = {};
  for (const [a, b] of spans) {
    if (!(b > a)) continue;
    total += b - a;
    // The state at `a` is the last reading at or before it.
    let k = -1;
    while (k + 1 < ps.length && ps[k + 1].t <= a) k++;
    let at = a;
    for (;;) {
      const next = k + 1 < ps.length && ps[k + 1].t < b ? ps[k + 1].t : b;
      const st = k >= 0 ? ps[k].state : 'unknown';
      if (next > at) ms[st] = (ms[st] ?? 0) + next - at;
      if (next >= b) break;
      at = next; k++;
    }
  }
  const order = PRESSURE_STATES as readonly string[];
  const worst = [...order].reverse().find(s => s !== 'unknown' && (ms[s] ?? 0) > 0) ?? null;
  const share = ps.length && total > 0
    ? Object.fromEntries(order.filter(s => ms[s] > 0).map(s => [s, Math.round((ms[s] / total) * 1000) / 1000]))
    : null;
  const meds = ss.map(x => x.med).sort((a, b) => a - b);
  const q = (f: number) => meds[Math.min(meds.length - 1, Math.floor(meds.length * f))];
  return {
    cores: info?.cores ?? null, pressureStatus: info?.pressureStatus ?? null, pressure: share, pressureWorst: worst,
    steal: meds.length ? { seconds: meds.length, medMs: r2(q(0.5)), p90Ms: r2(q(0.9)), maxMs: r2(Math.max(...ss.map(x => x.max))) } : null,
  };
}

export const HITCH_CLASSES = ['pause', 'step', 'compile', 'gc', 'arrival', 'stacked', 'gpu submit', 'frame', 'script', 'gpu present', 'pacing', 'busy', 'unknown'] as const;
export type HitchClass = typeof HITCH_CLASSES[number];

export interface HitchParts {
  /** Arrival ms by kind, clipped to the interval. */
  arrival: Record<string, number>;
  submit: number;
  /** In-frame CPU outside arrivals and submit. */
  frame: number;
  /** Entry lag not explained by off-frame marks (main thread busy, nobody named); null when lag is unknown. */
  unnamed: number | null;
  /** The rest of the interval: waiting (GPU, compositor, cap or idle). */
  idle: number;
}

export interface Hitch {
  /** Seconds since t0 (end of the slow interval). */
  atS: number;
  /** The same moment, page ms (`atS` is rounded to a tenth of a second). */
  endT: number;
  /** Raw drawn-to-drawn interval. */
  ms: number;
  /** Snapped hold, h = round(dt / P) × P. */
  holdMs: number;
  class: HitchClass;
  detail: string;
  /** `class detail`, for old reports. */
  cause: string;
  parts: HitchParts;
  basis: 'trace' | 'proxy';
  afterStepMs?: number;
  /** Harness detail: top named phases, marks, scripts. */
  phases?: Record<string, number>;
  marks?: { kind: string; ms: number; id?: string }[];
  scripts?: { fn: string; ms: number }[];
}

export interface ClassTotal { class: string; n: number; ms: number; maxMs: number }

export interface HitchSummary {
  minutes: number;
  /** rAF rows. */
  frames: number;
  drawn: number;
  period: number;
  /** Modal slots per drawn frame (2 at 60-on-120). */
  nStar: number;
  judged: number;
  pauses: number;
  counts: { h25: number; h34: number; h50: number; h100: number };
  perMin: { h25: number; h34: number; h50: number; h100: number };
  longestMs: number;
  longestHoldMs: number;
  p99Ms: number;
  cadenceBreaks: number;
  cadenceBreaksPerMin: number;
  /** Drawn frames with lag + cpu > P − 1.5 ms; null without lag and cpu. */
  slotOverruns: number | null;
  slotOverrunsPerMin: number | null;
  /** Long frames by class, ms summed, most first. */
  byClass: ClassTotal[];
  /** Long frames by `cause` (class + detail). */
  causes: { cause: string; n: number; totalMs: number; maxMs: number }[];
  /** Arrival ms by kind: inside long frames, and over the whole capture. */
  byKindLong: Record<string, number>;
  byKindAll: Record<string, number>;
  /** Named (class other than busy / unknown) ms over all long-frame ms. */
  namedMs: number;
  longMs: number;
  // ---- legacy names (r25-f reports) ----
  hitches: number;
  hitchesPerMin: number;
  over33: number;
  over50: number;
  over100: number;
  hitchList: Hitch[];
  /** How loaded the machine was (dump v3: Compute Pressure and main-thread steal); null when the evidence has neither. */
  machine: MachineSummary | null;
}

const r1 = (v: number) => Math.round(v * 10) / 10;
const r2 = (v: number) => Math.round(v * 100) / 100;
const overlapMs = (a0: number, a1: number, b0: number, b1: number) => Math.max(0, Math.min(a1, b1) - Math.max(a0, b0));
const median = (xs: number[]) => { if (!xs.length) return 0; const s = [...xs].sort((a, b) => a - b); return s[Math.floor(s.length / 2)]; };
const GC_RE = /GC|Scavenge|MarkCompact/i;

/** Snapped hold of an interval. */
export const snapHold = (dt: number, P: number) => Math.max(1, Math.round(dt / P)) * P;
/** The §5 count thresholds (33.3 for "34"). */
export const HOLD_THRESHOLDS = { h25: 25, h34: 100 / 3, h50: 50, h100: 100 } as const;
/** A little over half a period: at 60 Hz an ordinary frame lies exactly there (16.67 = 25 - 8.33) and every one counted as long. */
export const countsAt = (hold: number, threshold: number, P: number) => hold > threshold - P / 2 + 0.1;

const isDrawn = (r: RafRow) => r.flags == null || (r.flags & HR_FLAG.drawn) !== 0;
const isRiding = (r: RafRow) => r.flags == null || (r.flags & HR_FLAG.riding) !== 0;
const isCovered = (r: RafRow) => r.flags != null && (r.flags & HR_FLAG.covered) !== 0;
const isIdle = (r: RafRow) => r.flags != null && (r.flags & HR_FLAG.idle) !== 0;

/** Common display periods (240, 165, 144, 120, 100, 90, 75, 60, 50, 30 Hz). */
const PERIODS = [1000 / 240, 1000 / 165, 1000 / 144, 1000 / 120, 10, 1000 / 90, 1000 / 75, 1000 / 60, 20, 1000 / 30];
/**
 * Learned display period from the rAF rows (cap-skipped ones included): the lowest cluster of intervals (their 10th
 * percentile, then the median within ±25 % of it), snapped to a common refresh rate when within 4 %. A loaded frame
 * stream is mostly multiples of the period, so the median of all intervals would read 2P or 1.5P.
 */
export function learnPeriod(rows: RafRow[]): number {
  const d: number[] = [];
  for (let i = 1; i < rows.length; i++) { const v = rows[i].dt ?? rows[i].t - rows[i - 1].t; if (v > 2 && v < 100) d.push(v); }
  if (!d.length) return 1000 / 60;
  d.sort((a, b) => a - b);
  const p10 = d[Math.floor(d.length * 0.1)];
  const near = d.filter(v => v >= 0.75 * p10 && v <= 1.25 * p10);
  const m = median(near) || p10;
  const snap = PERIODS.find(p => Math.abs(p - m) <= 0.04 * p);
  return snap ?? m;
}

// Named phases (harness detail): nested names are inside a top-level one.
const nested = (k: string) => k.startsWith('sync:') || k.startsWith('labels:') || k.includes('(inside');
const isSubmitName = (k: string) => k === 'three render main' || k === 'three render overlay';

interface Window_ { s: number; e: number; I: number; a: number; b: number }

export interface ClassifyOptions { hitchMs?: number }

/** Classify every long frame and summarise the capture. */
export function classifyHitches(ev: HitchEvidence, { hitchMs = 25 }: ClassifyOptions = {}): HitchSummary {
  const rows = ev.rafs;
  const P = ev.period && ev.period > 0 ? ev.period : learnPeriod(rows);
  const marks = [...(ev.marks ?? [])].sort((x, y) => x.t - y.t);
  const steps = marks.filter(m => STEP_KINDS.has(m.kind));
  const programs = marks.filter(m => m.kind === 'program');
  const loafs = ev.loaf ?? [];
  const canary = ev.canary ?? [];
  const trace = ev.trace ?? null;
  const drawnIdx: number[] = [];
  for (let i = 0; i < rows.length; i++) if (isDrawn(rows[i])) drawnIdx.push(i);
  const hasLag = rows.some(r => r.lag != null);
  const hasCpu = rows.some(r => r.cpu != null);

  // Intervals between consecutive drawn rows.
  type Iv = Window_ & { judged: boolean; reason?: string };
  const ivs: Iv[] = [];
  for (let k = 0; k < drawnIdx.length; k++) {
    const b = drawnIdx[k];
    const a = k > 0 ? drawnIdx[k - 1] : -1;
    const rb = rows[b];
    const dt = rb.dt ?? (a >= 0 ? rb.t - rows[a].t : NaN);
    if (!(dt > 0)) continue;
    const s = rb.t - dt, e = rb.t;
    let judged = true, reason: string | undefined;
    if (dt > 1000) { judged = false; reason = 'over 1 s'; }
    else if (!isRiding(rb) || (a >= 0 && !isRiding(rows[a]))) { judged = false; reason = 'not riding'; }
    else if (isCovered(rb) || (a >= 0 && isCovered(rows[a]))) { judged = false; reason = 'covered'; }
    else for (let j = a + 1; j < b; j++) if (j >= 0 && isIdle(rows[j])) { judged = false; reason = 'idle frame'; break; }
    ivs.push({ s, e, I: dt, a, b, judged, reason });
  }
  const judgedIvs = ivs.filter(v => v.judged);
  const slotsOf = (I: number) => Math.max(1, Math.round(I / P));
  const slotCounts = new Map<number, number>();
  for (const v of judgedIvs) slotCounts.set(slotsOf(v.I), (slotCounts.get(slotsOf(v.I)) ?? 0) + 1);
  const nStar = [...slotCounts].sort((x, y) => y[1] - x[1])[0]?.[0] ?? 1;

  // Ride medians.
  const submitOf = (r: RafRow) => (r.ph ? r.ph[PH.submit] : 0);
  const medSubmit = median(drawnIdx.map(i => submitOf(rows[i])).filter(v => v > 0));

  // Rows in a window: the callbacks that ran in it, and the entries (lags) that fell in it.
  const rowsIn = (s: number, e: number, a: number, b: number) => {
    const ran: RafRow[] = [], entered: RafRow[] = [];
    const lo = Math.max(0, a), hi = b;
    for (let j = lo; j <= hi; j++) {
      const r = rows[j];
      if (r.t >= s - 0.01 && r.t < e - 0.01) ran.push(r);
      if (r.t > s + 0.01 && r.t <= e + 0.01) entered.push(r);
    }
    return { ran, entered };
  };

  const hitchList: Hitch[] = [];
  const byKindAll: Record<string, number> = {};
  for (const m of marks) if (isArrivalKind(m.kind)) byKindAll[m.kind] = r1((byKindAll[m.kind] ?? 0) + m.ms);
  let cadenceBreaks = 0, slotOverruns = 0, pauses = 0;
  const counts = { h25: 0, h34: 0, h50: 0, h100: 0 };
  let longest = 0, longestHold = 0;

  for (const v of ivs) {
    const hold = slotsOf(v.I) * P;
    if (!v.judged) { if (countsAt(hold, hitchMs, P)) pauses++; continue; }
    if (slotsOf(v.I) !== nStar) cadenceBreaks++;
    if (v.a >= 0) { const ra = rows[v.a]; if (ra.lag != null && ra.cpu != null && ra.lag + ra.cpu > P - 1.5) slotOverruns++; }
    for (const k of Object.keys(counts) as (keyof typeof counts)[]) if (countsAt(hold, HOLD_THRESHOLDS[k], P)) counts[k]++;
    longest = Math.max(longest, v.I); longestHold = Math.max(longestHold, hold);
    if (!countsAt(hold, hitchMs, P)) continue;
    hitchList.push(classifyOne(v, hold));
  }

  function classifyOne(v: Window_, hold: number): Hitch {
    const { s, e, I } = v;
    const { ran, entered } = rowsIn(s, e, v.a, v.b);
    // Marks overlapping the interval, clipped.
    const arrival: Record<string, number> = {};
    let inArr = 0, offArr = 0, markMs = 0;
    const markList: { kind: string; ms: number; id?: string; bytes?: number }[] = [];
    let upBytesMarks = 0;
    for (const m of marks) {
      if (m.t > e) break;
      const end = m.t + Math.max(m.ms, 0);
      const o = m.ms > 0 ? overlapMs(m.t, end, s, e) : (m.t >= s && m.t <= e ? 0 : -1);
      if (o < 0 || (o === 0 && m.ms > 0)) continue;
      if (m.bytes && m.kind !== 'program') upBytesMarks += m.bytes;
      if (!isArrivalKind(m.kind)) continue;
      arrival[m.kind] = (arrival[m.kind] ?? 0) + o;
      markMs += o;
      if (m.where === 2 || m.where === 3) offArr += o; else inArr += o;
      if (o >= 0.5) markList.push({ kind: m.kind, ms: r1(o), ...(m.id ? { id: m.id } : {}), ...(m.bytes ? { bytes: m.bytes } : {}) });
    }
    markList.sort((x, y) => y.ms - x.ms);
    // Frame CPU, submit and phases: recorder slots, else the harness's named phases.
    let cpu = 0, submit = 0, lagMax = 0, lagSum = 0, dProg = 0, upKB = 0, haveUp = false;
    const slotMs = new Array<number>(PHASE_SLOTS.length).fill(0);
    let bp: { top: string; ms: number } | null = null;
    for (const r of ran) {
      cpu += r.cpu ?? 0;
      if (r.ph) { for (let k = 0; k < slotMs.length; k++) slotMs[k] += r.ph[k] ?? 0; submit += r.ph[PH.submit] ?? 0; }
      dProg += r.dProg ?? 0;
      if (r.upKB != null) { haveUp = true; upKB += r.upKB; }
      if (r.bpTop && (r.bpMs ?? 0) > (bp?.ms ?? 0)) bp = { top: r.bpTop, ms: r.bpMs ?? 0 };
    }
    for (const r of entered) { const l = r.lag ?? 0; lagSum += l; lagMax = Math.max(lagMax, l); }
    const named: Record<string, number> = {};
    for (const p of ev.named ?? []) if (p.t > s + 1 && p.t <= e + 2) for (const [k, x] of Object.entries(p.phases)) named[k] = (named[k] ?? 0) + x;
    const namedKeys = Object.keys(named);
    if (namedKeys.length && !hasCpu) {
      cpu = namedKeys.filter(k => !nested(k)).reduce((x, k) => x + named[k], 0);
      submit = namedKeys.filter(isSubmitName).reduce((x, k) => x + named[k], 0) - (named['three shadow map (inside render main)'] ?? 0);
    }
    for (const p of programs) if (p.t >= s - 1 && p.t <= e) dProg++;
    // Upload in this or the previous drawn frame.
    const prevS = s - P * nStar;
    let upPrev = 0;
    if (haveUp) { for (let j = Math.max(0, v.a - 4); j < rows.length && rows[j].t < e; j++) if (rows[j].t >= prevS) upPrev += rows[j].upKB ?? 0; }
    else for (const m of marks) { if (m.t > e) break; if (m.t >= prevS && m.bytes && m.kind !== 'program') upPrev += m.bytes / 1024; }
    const upNow = haveUp ? upKB : upBytesMarks / 1024;
    const frameMs = Math.max(0, cpu - submit - inArr);
    const unnamed = hasLag ? Math.max(0, lagSum - offArr) : null;
    const idle = Math.max(0, I - cpu - (hasLag ? lagSum : 0) - offArr);
    const parts: HitchParts = {
      arrival: Object.fromEntries(Object.entries(arrival).sort((x, y) => y[1] - x[1]).map(([k, x]) => [k, r1(x)])),
      submit: r1(submit), frame: r1(frameMs), unnamed: unnamed == null ? null : r1(unnamed), idle: r1(idle),
    };
    const lastStep = [...steps].reverse().find(m => m.t < s && s - m.t <= 1500);
    const base = {
      atS: r1((e - ev.t0) / 1000), endT: r1(e), ms: r1(I), holdMs: r1(hold), parts,
      ...(lastStep ? { afterStepMs: Math.round(s - lastStep.t) } : {}),
      ...(namedKeys.length ? { phases: Object.fromEntries(Object.entries(named).sort((x, y) => y[1] - x[1]).slice(0, 5).map(([k, x]) => [k, r1(x)])) } : {}),
      ...(markList.length ? { marks: markList.slice(0, 6).map(({ kind, ms, id }) => ({ kind, ms, ...(id ? { id } : {}) })) } : {}),
    };
    const out = (cls: HitchClass, detail: string, basis: 'trace' | 'proxy' = 'proxy', extra: Partial<Hitch> = {}): Hitch =>
      ({ ...base, class: cls, detail, cause: detail ? `${cls} ${detail}` : cls, basis, ...extra });
    const traceIn = trace ? trace.filter(x => overlapMs(x.t, x.t + x.ms, s, e) > 0) : [];
    const basisOf = (): 'trace' | 'proxy' => (trace ? 'trace' : 'proxy');

    // 1 step
    const step = steps.find(m => m.t >= s - P && m.t <= e);
    if (step) return out('step', `${step.kind}${step.id ? ` ${step.id}` : ''}${step.ms ? ` ${r1(step.ms)} ms` : ''}`);
    // 2 compile
    if (dProg > 0 && submit >= 0.3 * I) return out('compile', `${dProg} program${dProg > 1 ? 's' : ''}`);
    // 3 gc
    const gcTrace = traceIn.filter(x => x.where === 'main' && GC_RE.test(x.name)).reduce((x, y) => x + overlapMs(y.t, y.t + y.ms, s, e), 0);
    if (gcTrace >= Math.max(8, 0.4 * I)) return out('gc', `trace ${r1(gcTrace)} ms`, 'trace');
    if (ev.heapPrecise && ev.heap?.length) {
      const before = [...ev.heap].reverse().find(h => h.t <= s), after = ev.heap.find(h => h.t >= e);
      if (before && after && before.mb - after.mb >= 8) return out('gc', `heap −${r1(before.mb - after.mb)} MB`, 'trace');
    }
    if (!trace && unnamed != null && unnamed >= Math.max(8, 0.4 * I) && canary.some(c => c >= s && c <= e + 2 * P)) return out('gc', 'canary + unnamed main-thread', 'proxy');
    // 4 arrival
    const kinds = Object.entries(arrival).sort((x, y) => y[1] - x[1]);
    if (kinds[0] && kinds[0][1] >= 0.3 * I) {
      const top = markList.find(m => m.kind === kinds[0][0]);
      return out('arrival', `${kinds[0][0]}${top?.id ? ` ${top.id}` : ''}`, basisOf());
    }
    if (submit >= 0.4 * I && (upNow >= 1024 || upPrev >= 1024)) {
      let big: Mark | null = null;
      for (const m of marks) { if (m.t > e) break; if (m.t >= prevS && m.bytes && m.kind !== 'program' && (!big || m.bytes > (big.bytes ?? 0))) big = m; }
      return out('arrival', `upload:${big?.kind ?? 'unknown'} ${Math.round(Math.max(upNow, upPrev))} kB`, basisOf());
    }
    // 5 stacked
    if (kinds.length >= 2 && markMs >= 0.4 * I) return out('stacked', kinds.slice(0, 4).map(([k, x]) => `${k} ${r1(x)}`).join(' + '), basisOf());
    // 6 gpu submit
    if (submit >= 0.4 * I && (medSubmit === 0 || submit >= 3 * medSubmit) && dProg === 0 && upNow < 1024) return out('gpu submit', `submit ${r1(submit)} ms, median ${r1(medSubmit)}`, basisOf());
    // 7 frame <slot>
    if (frameMs >= 0.4 * I) {
      let detail: string;
      if (namedKeys.length && !hasCpu) {
        const top = namedKeys.filter(k => !nested(k) && !isSubmitName(k)).sort((x, y) => named[y] - named[x])[0] ?? '?';
        const inner = namedKeys.filter(k => nested(k) && !k.includes('(inside')).sort((x, y) => named[y] - named[x])[0];
        detail = inner && named[inner] >= 0.5 * named[top] ? `${top} · ${inner}` : top;
      } else {
        const order = slotMs.map((x, k) => [k, x] as [number, number]).filter(([k]) => k !== PH.submit && k !== PH.shadow).sort((x, y) => y[1] - x[1]);
        let k = order[0]?.[0] ?? PH.game;
        if (k === PH.game && slotMs[PH.sync] >= 0.5 * slotMs[PH.game]) k = PH.sync;
        detail = PHASE_SLOTS[k] + (k === PH.beforeRender && bp ? ` · ${bp.top}` : '');
      }
      return out('frame', detail, basisOf());
    }
    // 8 script
    const loafIn = loafs.filter(l => overlapMs(l.t, l.t + l.ms, s, e) > 0);
    const long50 = countsAt(hold, 50, P);
    if (long50) {
      const outside = loafIn.flatMap(l => l.scripts).filter(x => !/FrameRequestCallback/.test(x.invoker ?? '') && x.inv !== 'frame-callback');
      const sum = outside.reduce((x, y) => x + y.ms, 0);
      if (sum >= 0.3 * I) {
        const top = [...outside].sort((x, y) => y.ms - x.ms)[0];
        return out('script', top.fn, basisOf(), { scripts: outside.sort((x, y) => y.ms - x.ms).slice(0, 4).map(x => ({ fn: x.fn, ms: x.ms })) });
      }
    }
    // Trace-only GPU evidence (the harness's GPU-process slices).
    const gpuTrace = traceIn.filter(x => x.where !== 'main').sort((x, y) => y.ms - x.ms)[0];
    // 9 gpu present / 10 pacing (need entry lag)
    if (hasLag) {
      const stamps = [s, ...ran.map(r => r.t), ...entered.map(r => r.t)].sort((x, y) => x - y);
      let gap = 0; for (let k = 1; k < stamps.length; k++) gap = Math.max(gap, stamps[k] - stamps[k - 1]);
      const accounted = cpu + markMs - inArr + lagSum;
      const loafCover = loafIn.reduce((x, l) => x + overlapMs(l.t, l.t + l.ms, s, e), 0);
      if (gap >= 1.5 * P && lagMax < 2 && accounted <= 0.4 * I && (!long50 || loafCover < 0.5 * I)) return out('gpu present', `stamp gap ${r1(gap)} ms`, basisOf());
      if (gap < 1.5 * P && lagMax < 2 && accounted <= 0.4 * I) {
        const skips = ran.filter(r => r.flags != null && (r.flags & (HR_FLAG.capSkip | HR_FLAG.pacedSkip))).length;
        return out('pacing', `${skips} skipped slot${skips === 1 ? '' : 's'}`, basisOf());
      }
    } else if (gpuTrace && gpuTrace.ms >= 0.4 * I) return out('gpu present', `trace ${gpuTrace.name} ${r1(gpuTrace.ms)} ms`, 'trace');
    // 11 busy
    const blocking = loafIn.reduce((x, l) => x + (l.blocking ?? 0), 0);
    const mainTrace = traceIn.filter(x => x.where === 'main' && !GC_RE.test(x.name) && !/RunTask|ThreadControllerImpl|ThreadPool/i.test(x.name)).sort((x, y) => y.ms - x.ms)[0];
    if (mainTrace && mainTrace.ms >= 0.4 * I) return out('busy', `trace ${mainTrace.name}${mainTrace.data ? ` ${mainTrace.data}` : ''}`, 'trace');
    if ((hasLag && lagMax >= 0.4 * I) || (blocking >= 0.4 * I && !loafIn.some(l => l.scripts.length))) return out('busy', hasLag ? `lag ${r1(lagMax)} ms, blocking ${r1(blocking)} ms` : `blocking ${r1(blocking)} ms`, basisOf());
    return out('unknown', '', basisOf());
  }

  // Totals.
  const byClassMap = new Map<string, ClassTotal>();
  const causeMap = new Map<string, { cause: string; n: number; totalMs: number; maxMs: number }>();
  const byKindLong: Record<string, number> = {};
  let longMs = 0, namedMs = 0;
  for (const h of hitchList) {
    const c = byClassMap.get(h.class) ?? { class: h.class, n: 0, ms: 0, maxMs: 0 };
    c.n++; c.ms = r1(c.ms + h.ms); c.maxMs = Math.max(c.maxMs, h.ms); byClassMap.set(h.class, c);
    const k = causeMap.get(h.cause) ?? { cause: h.cause, n: 0, totalMs: 0, maxMs: 0 };
    k.n++; k.totalMs = r1(k.totalMs + h.ms); k.maxMs = Math.max(k.maxMs, h.ms); causeMap.set(h.cause, k);
    for (const [kind, ms] of Object.entries(h.parts.arrival)) byKindLong[kind] = r1((byKindLong[kind] ?? 0) + ms);
    longMs += h.ms; if (h.class !== 'busy' && h.class !== 'unknown') namedMs += h.ms;
  }
  const wall = rows.length ? rows[rows.length - 1].t - (rows[0].t - (rows[0].dt ?? 0)) : 0;
  const minutes = wall / 60000;
  const perMin = (n: number) => (minutes > 0 ? r1(n / minutes) : 0);
  const intervals = judgedIvs.map(v => v.I).sort((x, y) => x - y);
  return {
    minutes: r2(minutes), frames: rows.length, drawn: drawnIdx.length, period: r2(P), nStar, judged: judgedIvs.length, pauses,
    counts, perMin: { h25: perMin(counts.h25), h34: perMin(counts.h34), h50: perMin(counts.h50), h100: perMin(counts.h100) },
    longestMs: r1(longest), longestHoldMs: r1(longestHold),
    p99Ms: r1(intervals[Math.min(intervals.length - 1, Math.floor(intervals.length * 0.99))] ?? 0),
    cadenceBreaks, cadenceBreaksPerMin: perMin(cadenceBreaks),
    slotOverruns: hasLag && hasCpu ? slotOverruns : null, slotOverrunsPerMin: hasLag && hasCpu ? perMin(slotOverruns) : null,
    byClass: [...byClassMap.values()].sort((x, y) => y.ms - x.ms),
    causes: [...causeMap.values()].sort((x, y) => y.totalMs - x.totalMs),
    byKindLong, byKindAll, namedMs: r1(namedMs), longMs: r1(longMs),
    hitches: hitchList.length, hitchesPerMin: perMin(hitchList.length), over33: counts.h34, over50: counts.h50, over100: counts.h100,
    hitchList,
    machine: machineSummary(ev.pressure ?? [], ev.steal ?? [], [machineSpan(ev)], ev.machineInfo),
  };
}

/** The recorder's dump (decoded) as evidence. */
export function evidenceOf(d: DecodedDump): HitchEvidence {
  const f = d.frames, n = d.counts.frames ?? 0;
  const label = (i: number) => (i ? d.labels[i] ?? `#${i}` : null);
  const kinds: readonly string[] = (d.header.kinds as string[] | undefined) ?? HITCH_KINDS;
  const invokers: readonly string[] = (d.header.invokers as string[] | undefined) ?? INVOKERS;
  const rafs: RafRow[] = [];
  for (let i = 0; i < n; i++) {
    const ph = new Array<number>(8);
    for (let k = 0; k < 8; k++) ph[k] = (f.ph[i * 8 + k] ?? 0) / 50;
    rafs.push({
      t: f.t[i], lag: f.lag[i] / 50, cpu: f.cpu[i] / 50, flags: f.flags[i], ph, bpTop: label(f.bpTop[i]), bpMs: f.bpMs[i] / 50,
      upKB: f.upKB[i], dProg: f.dProg[i], notch: f.notch[i], pr: f.pr[i] / 64, ex: f.ex[i], ey: f.ey[i], brg: f.brg[i] / 100, v: f.v[i] / 100,
    });
  }
  const e = d.events, m = d.counts.events ?? 0;
  const marks: Mark[] = [];
  const canary: number[] = [];
  for (let i = 0; i < m; i++) {
    const kind = kinds[e.kind[i]] ?? 'other';
    if (kind === 'gc-canary') { canary.push(e.t[i]); continue; }
    marks.push({ t: e.t[i], ms: e.ms[i], kind, bytes: e.bytes[i] || undefined, id: label(e.id[i]), where: e.where[i] });
  }
  const l = d.loaf, k = d.counts.loaf ?? 0;
  const loaf: LoafRow[] = [];
  for (let i = 0; i < k; i++) {
    const scripts: LoafRow['scripts'] = [];
    for (let s = 0; s < 3; s++) if (l.sms[i * 3 + s] > 0) {
      const inv = invokers[l.sinv[i * 3 + s]] ?? 'other';
      scripts.push({ ms: l.sms[i * 3 + s], fn: label(l.sid[i * 3 + s]) ?? '?', inv, invoker: inv === 'frame-callback' ? 'FrameRequestCallback' : undefined });
    }
    loaf.push({ t: l.t[i], ms: l.dur[i], blocking: l.block[i], render: l.render[i], scripts });
  }
  const heap: { t: number; mb: number }[] = [];
  for (let i = 0; i < (d.counts.heap ?? 0); i++) heap.push({ t: d.heap.t[i], mb: d.heap.mb[i] });
  const states: readonly string[] = (d.header.pressureStates as string[] | undefined) ?? PRESSURE_STATES;
  const pressure: PressureRow[] = [];
  for (let i = 0; i < (d.counts.pressure ?? 0); i++) pressure.push({ t: d.pressure.t[i], state: states[d.pressure.state[i]] ?? 'unknown' });
  const steal: StealRow[] = [];
  for (let i = 0; i < (d.counts.steal ?? 0); i++) steal.push({ t: d.steal.t[i], med: d.steal.med[i] / 50, max: d.steal.max[i] / 50, n: d.steal.n[i] });
  const v3 = Number(d.header.v ?? 1) >= 3;
  return {
    t0: rafs[0]?.t ?? Number(d.header.from ?? 0), period: (d.header.period as number | null) ?? null, rafs, marks, loaf, canary, heap,
    heapPrecise: !!d.header.heapPrecise, keys: (d.header.keyTimes as number[] | undefined) ?? [], pressure, steal,
    machineInfo: v3 ? { cores: (d.header.hardwareConcurrency as number | null) ?? null, pressureStatus: (d.header.pressureStatus as string | null) ?? null } : null,
  };
}
