// The free-ride hitch harness's analysis (scripts/perf/free-ride-hitches.mjs, lane r25-f 2026-11-29): every animation-frame
// interval over the hitch threshold, what overlapped it, and one cause per hitch. Pure, so it is tested on its own
// (freeRideHitches.test.ts) and can be re-run over a saved `--raw` capture.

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
  /** [time, interval] between drawn frames (FrameHost `render`). */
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

export interface Hitch {
  /** Seconds since the ride's measurement started (end of the slow frame). */
  atS: number;
  ms: number;
  cause: string;
  /** The evidence that overlapped the frame, largest first. */
  phases?: Record<string, number>;
  /** Participant method calls inside the frame, ms summed by name, largest first. */
  calls?: Record<string, number>;
  worker?: { kind: string; ms: number }[];
  scripts?: { fn: string; ms: number }[];
  gl?: { kind: string; owner: string; kb: number }[];
  gcMs?: number;
  gpu?: { name: string; ms: number }[];
  main?: { name: string; ms: number; data?: string }[];
  pixelRatio?: string;
  notch?: string;
  landmarks?: string[];
  resources?: string[];
}

export interface HitchSummary {
  minutes: number;
  frames: number;
  hitches: number;
  hitchesPerMin: number;
  over33: number;
  over50: number;
  over100: number;
  longestMs: number;
  p99Ms: number;
  drawnOver25?: number;
  /** By cause: count, total ms and the longest, most first. */
  causes: { cause: string; n: number; totalMs: number; maxMs: number }[];
  hitchList: Hitch[];
}

const overlaps = (a0: number, a1: number, b0: number, b1: number) => a0 < b1 && b0 < a1;
const r1 = (v: number) => Math.round(v * 10) / 10;

/** Pick one cause for a hitch from its evidence; the order is the order a fix would go after them. */
export function causeOf(h: Omit<Hitch, 'cause' | 'atS'>): string {
  if (h.pixelRatio) return 'pixel-ratio step';
  if (h.notch) return 'detail notch step';
  const compiles = (h.gl ?? []).filter(g => g.kind !== 'upload');
  if (compiles.length) return 'shader compile';
  const phaseMs = Object.values(h.phases ?? {}).reduce((a, b) => a + b, 0);
  const worker = h.worker?.[0];
  const gc = h.gcMs ?? 0;
  if (gc >= Math.max(8, 0.4 * h.ms)) return 'GC';
  if (worker && worker.ms >= Math.max(phaseMs, 0.3 * h.ms)) return `worker install ${worker.kind}`;
  const call = Object.entries(h.calls ?? {}).sort((a, b) => b[1] - a[1])[0];
  if (call && call[1] >= 0.3 * h.ms) return `call ${call[0]}`;
  const uploads = (h.gl ?? []).filter(g => g.kind === 'upload');
  const top = Object.entries(h.phases ?? {}).sort((a, b) => b[1] - a[1])[0];
  if (top && phaseMs >= 0.4 * h.ms) {
    if (uploads.length) return `upload in ${top[0]}`;
    return `phase ${top[0]}`;
  }
  if (h.landmarks?.length) return 'landmark arrival';
  const script = h.scripts?.[0];
  if (script && script.ms >= 0.3 * h.ms) return `script ${script.fn}`;
  const gpu = h.gpu?.[0];
  if (gpu && gpu.ms >= 0.4 * h.ms) return `gpu ${gpu.name}`;
  const main = h.main?.[0];
  if (main && main.ms >= 0.4 * h.ms) return `main ${main.name}`;
  if (worker) return `worker install ${worker.kind}`;
  return 'unattributed';
}

export function summariseHitches(c: HitchCapture, { hitchMs = 25 }: { hitchMs?: number } = {}): HitchSummary {
  const frames = c.frames ?? [];
  const intervals = frames.map(f => f[1]);
  const wall = frames.length ? (frames[frames.length - 1][0] - (frames[0][0] - frames[0][1])) : 0;
  const minutes = wall / 60000;
  const hitchList: Hitch[] = [];
  for (const [end, ms] of frames) {
    if (!(ms > hitchMs)) continue;
    const start = end - ms;
    // A phase frame's stamp is its end; it belongs to this interval when it ended inside it (a little slack for the pump).
    const pf = (c.phases ?? []).filter(p => p.t > start + 1 && p.t <= end + 2);
    const phases: Record<string, number> = {};
    for (const p of pf) for (const [k, v] of Object.entries(p.phases)) phases[k] = (phases[k] ?? 0) + v;
    const worker = (c.worker ?? []).filter(w => overlaps(w.t, w.t + w.ms, start, end)).sort((a, b) => b.ms - a.ms).map(w => ({ kind: w.kind, ms: r1(w.ms) }));
    const scripts = (c.loaf ?? []).filter(l => overlaps(l.t, l.t + l.ms, start, end)).flatMap(l => l.scripts).sort((a, b) => b.ms - a.ms).slice(0, 4).map(s => ({ fn: s.fn, ms: s.ms }));
    const gl = (c.gl ?? []).filter(g => g.at >= start - 1 && g.at <= end).map(g => ({ kind: g.kind, owner: g.owner, kb: Math.round(g.bytes / 1024) }));
    const tr = (c.trace ?? []).filter(s => overlaps(s.t, s.t + s.ms, start, end));
    const gcMs = tr.filter(s => s.where === 'main' && /GC|Scavenge|MarkCompact/i.test(s.name)).reduce((a, s) => a + Math.min(s.ms, end - Math.max(start, s.t)), 0);
    const gpu = tr.filter(s => s.where !== 'main').sort((a, b) => b.ms - a.ms).slice(0, 3).map(s => ({ name: s.name, ms: r1(s.ms) }));
    const main = tr.filter(s => s.where === 'main' && !/GC|Scavenge|MarkCompact/i.test(s.name) && !/RunTask|ThreadControllerImpl|ThreadPool/i.test(s.name)).sort((a, b) => b.ms - a.ms).slice(0, 4).map(s => ({ name: s.name, ms: r1(s.ms), data: s.data }));
    const callMs: Record<string, number> = {};
    for (const k of (c.calls ?? []).filter(k => overlaps(k.t, k.t + k.ms, start, end))) callMs[k.name] = (callMs[k.name] ?? 0) + k.ms;
    const calls = Object.entries(callMs).sort((a, b) => b[1] - a[1]).slice(0, 6);
    const prs = (c.pr ?? []).filter(p => p.t >= start - 1 && p.t <= end);
    const notches = (c.notches ?? []).filter(n => n.at >= start - 1 && n.at <= end + 1);
    const landmarks = (c.landmarks ?? []).filter(l => overlaps(l.t, l.t + Math.max(l.ms, 0.1), start, end)).map(l => `${l.id} ${l.ms} ms`);
    const resources = (c.res ?? []).filter(r => r.t >= start - 50 && r.t <= end).map(r => `${r.name} ${r.kb} kB`).slice(0, 4);
    const h: Omit<Hitch, 'cause' | 'atS'> = {
      ms: r1(ms),
      ...(pf.length ? { phases: Object.fromEntries(Object.entries(phases).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, v]) => [k, r1(v)])) } : {}),
      ...(calls.length ? { calls: Object.fromEntries(calls.map(([k, v]) => [k, r1(v)])) } : {}),
      ...(worker.length ? { worker: worker.slice(0, 3) } : {}),
      ...(scripts.length ? { scripts } : {}),
      ...(gl.length ? { gl: gl.slice(0, 6) } : {}),
      ...(gcMs > 0 ? { gcMs: r1(gcMs) } : {}),
      ...(gpu.length ? { gpu } : {}),
      ...(main.length ? { main } : {}),
      ...(prs.length ? { pixelRatio: prs.map(p => `${p.from}->${p.to} (${p.ms} ms)`).join(', ') } : {}),
      ...(notches.length ? { notch: notches.map(n => `${n.from}->${n.to} ${n.why}`).join(', ') } : {}),
      ...(landmarks.length ? { landmarks } : {}),
      ...(resources.length ? { resources } : {}),
    };
    hitchList.push({ atS: r1((end - c.t0) / 1000), cause: causeOf(h), ...h });
  }
  const by = new Map<string, { cause: string; n: number; totalMs: number; maxMs: number }>();
  for (const h of hitchList) {
    const e = by.get(h.cause) ?? { cause: h.cause, n: 0, totalMs: 0, maxMs: 0 };
    e.n++; e.totalMs = r1(e.totalMs + h.ms); e.maxMs = Math.max(e.maxMs, h.ms);
    by.set(h.cause, e);
  }
  const sorted = [...intervals].sort((a, b) => a - b);
  return {
    minutes: Math.round(minutes * 100) / 100,
    frames: frames.length,
    hitches: hitchList.length,
    hitchesPerMin: minutes > 0 ? r1(hitchList.length / minutes) : 0,
    over33: intervals.filter(v => v > 33.4).length,
    over50: intervals.filter(v => v > 50).length,
    over100: intervals.filter(v => v > 100).length,
    longestMs: r1(Math.max(0, ...intervals)),
    p99Ms: r1(sorted[Math.min(sorted.length - 1, Math.floor(sorted.length * 0.99))] ?? 0),
    ...(c.drawn ? { drawnOver25: c.drawn.filter(d => d[1] > 25).length } : {}),
    causes: [...by.values()].sort((a, b) => b.totalMs - a.totalMs),
    hitchList,
  };
}
