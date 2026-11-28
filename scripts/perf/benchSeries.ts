// The timing bench's pure half (perf end-game lane 1, 2026-11-28; plan §3 "Timing is not a merge gate"):
// the machine-state preflight verdict, the record kept per run, and the "two runs in a row 15 % worse" rule over the
// dated series. scripts/perf/bench.mjs does the I/O (pmset, ioreg, simctl, ps, desktop-power.mjs runs).
// Erasable TypeScript only (no enums, no parameter properties): bench.mjs runs it under tsx.

export interface MachineState {
  at: string;
  /** os.loadavg() 1 / 5 / 15 min. */
  load: [number, number, number];
  /** pmset -g batt: 'mains' | 'battery' | null (not a laptop, or pmset failed). */
  power: 'mains' | 'battery' | null;
  batteryPct: number | null;
  /** pmset -g `powermode 1` (Low Power Mode) / `lowpowermode 1`; null when pmset does not say. */
  lowPowerMode: boolean | null;
  /** Apple GPU "Device Utilization %" sampled before the start (machine-wide). */
  gpuBusyPct: { samples: number[]; mean: number | null; max: number | null };
  /** Booted iOS simulators (xcrun simctl list devices booted). */
  bootedSimulators: string[];
  /** Other processes that draw or hold the GPU: browsers, simulators, Playwright/node harnesses (pid, %cpu, name). */
  otherGpuUsers: { pid: number; cpuPct: number; name: string }[];
  cpuCores: number;
}

export const BENCH_LIMITS = { maxLoad: 4, maxGpuBusyPct: 10 } as const;

/** Timing is given only on a quiet machine: 1-min load under 4 and the GPU under 10 % busy before the start. */
export function preflightVerdict(m: MachineState, limits: { maxLoad: number; maxGpuBusyPct: number } = BENCH_LIMITS): { ok: boolean; reasons: string[] } {
  const reasons: string[] = [];
  if (!(m.load[0] < limits.maxLoad)) reasons.push(`load ${m.load[0]} >= ${limits.maxLoad}`);
  if (m.gpuBusyPct.mean == null) reasons.push('GPU busy unknown (ioreg gave no Device Utilization %)');
  else if (!(m.gpuBusyPct.mean < limits.maxGpuBusyPct)) reasons.push(`GPU ${m.gpuBusyPct.mean} % busy >= ${limits.maxGpuBusyPct} %`);
  return { ok: reasons.length === 0, reasons };
}

/** The numbers a bench run reports (all from desktop-power.mjs results). */
export interface BenchNumbers {
  /** Frames drawn a second with the frame cap off and a 240 Hz clock: the one figure GPU clock scaling cannot bend. */
  uncappedFps: number | null;
  /** At the 60 fps cap on a 120 Hz clock: share of drawn frames that came a vsync late (interval > 20 ms), %. */
  missedAtCapPct: number | null;
  /** Drawn frames over 34 ms, per minute, at the cap. */
  over34PerMin: number | null;
  /** CPU of every Chrome process (renderer + GPU + browser), cores, at the cap. */
  cpuCores: number | null;
  /** Drawn frames a second at the cap. */
  cappedFps: number | null;
  /** Longest drawn-frame interval percentile p99 at the cap, ms. */
  drawnP99Ms: number | null;
  /** Apple GPU busy during the capped ride (machine-wide mean), %. */
  gpuBusyDuringPct: number | null;
}

export interface BenchRecord {
  date: string;
  label: string;
  sha: string | null;
  machine: MachineState;
  refused: boolean;
  refusedWhy?: string[];
  numbers: BenchNumbers | null;
  files?: Record<string, string>;
}

const num = (v: unknown): number | null => (typeof v === 'number' && Number.isFinite(v) ? v : null);
const r1 = (v: number | null) => (v == null ? null : Math.round(v * 10) / 10);

/** BenchNumbers from a capped and an uncapped desktop-power.mjs result. */
export function benchNumbers(capped: any, uncapped: any): BenchNumbers {
  const d = capped?.drawnFrames ?? {}, wall = num(capped?.wallS);
  return {
    uncappedFps: r1(num(uncapped?.renderedPerS)),
    missedAtCapPct: num(d.n) && num(d.over20) != null ? r1(d.over20 / d.n * 100) : null,
    over34PerMin: wall && num(d.over34) != null ? r1(d.over34 / wall * 60) : null,
    cpuCores: num(capped?.cpuPerS?.total) == null ? null : Math.round(capped.cpuPerS.total * 100) / 100,
    cappedFps: r1(num(capped?.renderedPerS)),
    drawnP99Ms: num(d.p99),
    gpuBusyDuringPct: num(capped?.gpu?.utilMeanPct),
  };
}

/** Which way is worse for each number (higher fps is better; everything else lower is better). */
const HIGHER_IS_BETTER: Record<keyof BenchNumbers, boolean> = {
  uncappedFps: true, cappedFps: true, missedAtCapPct: false, over34PerMin: false, cpuCores: false, drawnP99Ms: false, gpuBusyDuringPct: false,
};
/** The numbers the regression rule watches, and a floor under which a change is noise (absolute, per number). */
export const WATCHED: Partial<Record<keyof BenchNumbers, number>> = { uncappedFps: 3, missedAtCapPct: 0.5, over34PerMin: 1, cpuCores: 0.1 };

/** How much worse `v` is than `base`, in percent (positive = worse), or null. */
export function worsePct(key: keyof BenchNumbers, v: number | null, base: number | null): number | null {
  if (v == null || base == null) return null;
  if (Math.abs(v - base) < (WATCHED[key] ?? 0)) return 0;
  if (base === 0) return v > 0 && !HIGHER_IS_BETTER[key] ? Infinity : 0;
  const d = (v - base) / Math.abs(base) * 100;
  return HIGHER_IS_BETTER[key] ? -d : d;
}

const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[Math.floor((s.length - 1) / 2)] : null; };

/**
 * The regression rule: the last two accepted runs with the same power source are both at least `pct` % worse than the
 * baseline on the same number. The baseline is the median of up to `window` accepted runs before those two. Returns the
 * issue-ready lines (empty when nothing regressed or there is no baseline yet).
 */
export function regressions(series: readonly BenchRecord[], pct = 15, window = 5): string[] {
  const last = series.filter(r => !r.refused && r.numbers);
  if (last.length < 3) return [];
  const power = last[last.length - 1].machine.power;
  const same = last.filter(r => r.machine.power === power);
  if (same.length < 3) return [];
  const [a, b] = same.slice(-2), refs = same.slice(0, -2).slice(-window);
  const out: string[] = [];
  for (const key of Object.keys(WATCHED) as (keyof BenchNumbers)[]) {
    const base = median(refs.map(r => r.numbers![key]).filter((v): v is number => v != null));
    const wa = worsePct(key, a.numbers![key], base), wb = worsePct(key, b.numbers![key], base);
    if (wa != null && wb != null && wa >= pct && wb >= pct) {
      out.push(`perf bench regression (${power ?? 'unknown power'}): ${key} ${a.numbers![key]} and ${b.numbers![key]} on ${a.date.slice(0, 16)} (${a.sha ?? '?'}) and ${b.date.slice(0, 16)} (${b.sha ?? '?'}) vs baseline ${base} (median of ${refs.length} earlier runs): ${Math.min(wa, wb).toFixed(0)} %+ worse twice in a row. Open an issue: "Bench: ${key} regressed ${Math.min(wa, wb).toFixed(0)} % between ${refs[refs.length - 1].sha ?? '?'} and ${a.sha ?? '?'}".`);
    }
  }
  return out;
}
