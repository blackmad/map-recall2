// The frame-count gate (perf end-game lane 1, 2026-11-28; plan docs/handoffs/perf-endgame-plan-20261128.md §3).
// Pure: tests/perf/frame-budget.json (fixed ceilings per pinned pose and profile) against what
// tests/e2e/frame-counts.spec.ts measured. A row is a FIXED limit from the frame budget, never "measured max + 1":
// only David raises one (a needs-david issue); a lane that trips a ceiling fixes its content. A pose with no result,
// an unsettled world or frames that disagree is "not measured" and FAILS: a gate that cannot measure never passes.

export type Profile = 'desktop' | 'iphone';
export const PROFILES: readonly Profile[] = ['desktop', 'iphone'];
export type Metric = 'triangles' | 'draws' | 'programs' | 'gpuMB';
export const METRICS: readonly Metric[] = ['triangles', 'draws', 'programs', 'gpuMB'];

/** One pose's ceilings for one profile (triangles and draws per frame, every pass; programs held; resident GPU MB). */
export type Ceilings = Record<Metric, number>;

export interface FrameBudget {
  note?: string;
  /** Where the ceilings came from: date, main SHA, machine, headroom. */
  source: { date: string; main: string; headroomPct: number; how: string };
  /** The plan's per-tier frame budget (§2): the target every pose must reach once lanes 2/3 land; printed, not gated yet. */
  planBudget: Record<Profile, Partial<Ceilings>>;
  /** Frames forced per pose; every frame must give the same counts within `frameSpreadPct`. */
  frames: number;
  frameSpreadPct: number;
  poses: Record<string, { kind: string; ceilings: Partial<Record<Profile, Ceilings>>; measured?: Partial<Record<Profile, Ceilings>> }>;
}

/** What the spec writes per pose and profile (artifacts/frame-counts/<profile>/<pose>.json). */
export interface PoseResult {
  pose: string;
  profile: Profile;
  settled: boolean;
  /** Why the world did not settle (worldSettled() status), when it did not. */
  unsettled?: unknown;
  /** Per forced frame: triangles and draws (every pass, shadow included). */
  frames: { triangles: number; draws: number }[];
  programs: number | null;
  gpuMB: number | null;
  tier?: string | null;
  pixelRatio?: number | null;
  sha?: string | null;
  at?: string;
}

export interface GateRow {
  pose: string; profile: Profile; metric: Metric;
  measured: number | null; ceiling: number | null; plan: number | null;
  status: 'ok' | 'over' | 'not measured' | 'no ceiling';
  why?: string;
}

/** Spread of a frame series: (max - min) / max, in percent (0 for one frame or all zero). */
export function spreadPct(values: readonly number[]): number {
  if (!values.length) return 0;
  const max = Math.max(...values), min = Math.min(...values);
  return max > 0 ? (max - min) / max * 100 : 0;
}

/** The counts one result stands for: the largest frame (a gate on the heaviest of the forced frames), or why not. */
export function countsOf(r: PoseResult | undefined, budget: Pick<FrameBudget, 'frames' | 'frameSpreadPct'>): { counts: Ceilings | null; why?: string } {
  if (!r) return { counts: null, why: 'no result (the pose was not run, or its test failed before writing one)' };
  if (!r.settled) return { counts: null, why: `world not settled: ${JSON.stringify(r.unsettled ?? null).slice(0, 200)}` };
  if (r.frames.length < budget.frames) return { counts: null, why: `${r.frames.length} of ${budget.frames} forced frames drawn` };
  const tris = r.frames.map(f => f.triangles), draws = r.frames.map(f => f.draws);
  if (tris.some(t => !(t > 0))) return { counts: null, why: 'a forced frame drew nothing' };
  const s = Math.max(spreadPct(tris), spreadPct(draws));
  if (s > budget.frameSpreadPct) return { counts: null, why: `forced frames disagree by ${s.toFixed(2)} % (> ${budget.frameSpreadPct} %): not a still pose` };
  if (r.programs == null || r.gpuMB == null) return { counts: null, why: 'programs or GPU bytes not reported (?glCounters=1 missing?)' };
  return { counts: { triangles: Math.max(...tris), draws: Math.max(...draws), programs: r.programs, gpuMB: r.gpuMB } };
}

/** Every (pose, profile, metric) of the budget against the results; results for poses not in the budget are ignored. */
export function evaluateFrameBudget(budget: FrameBudget, results: readonly PoseResult[], profiles: readonly Profile[] = PROFILES): { rows: GateRow[]; exitCode: number } {
  const rows: GateRow[] = [];
  const byKey = new Map(results.map(r => [`${r.profile}|${r.pose}`, r]));
  for (const [pose, entry] of Object.entries(budget.poses)) {
    for (const profile of profiles) {
      const ceilings = entry.ceilings[profile];
      if (!ceilings) continue;
      const { counts, why } = countsOf(byKey.get(`${profile}|${pose}`), budget);
      for (const metric of METRICS) {
        const ceiling = typeof ceilings[metric] === 'number' ? ceilings[metric] : null;
        const plan = budget.planBudget[profile]?.[metric] ?? null;
        if (ceiling == null) { rows.push({ pose, profile, metric, measured: counts?.[metric] ?? null, ceiling, plan, status: 'no ceiling', why: 'frame-budget.json row has no number for this metric' }); continue; }
        if (!counts) { rows.push({ pose, profile, metric, measured: null, ceiling, plan, status: 'not measured', why }); continue; }
        const m = counts[metric];
        rows.push({ pose, profile, metric, measured: m, ceiling, plan, status: m > ceiling ? 'over' : 'ok' });
      }
    }
  }
  return { rows, exitCode: rows.some(r => r.status !== 'ok') ? 1 : 0 };
}

const fmt = (m: Metric, v: number | null) => v == null ? '-' : m === 'triangles' ? `${(v / 1e6).toFixed(3)} M` : m === 'gpuMB' ? `${v.toFixed(1)} MB` : String(v);

/** One line per pose and profile; failing rows spelled out below. */
export function formatFrameGate(rows: readonly GateRow[]): string {
  const lines: string[] = [];
  const groups = new Map<string, GateRow[]>();
  for (const r of rows) { const k = `${r.profile} ${r.pose}`; groups.set(k, [...(groups.get(k) ?? []), r]); }
  for (const [k, g] of groups) {
    const cells = g.map(r => `${r.metric}=${fmt(r.metric, r.measured)}/${fmt(r.metric, r.ceiling)}${r.status === 'over' ? ' OVER' : r.status !== 'ok' ? ` ${r.status.toUpperCase()}` : ''}${r.plan != null && r.measured != null && r.measured > r.plan ? ' (over plan)' : ''}`);
    lines.push(`${k.padEnd(40)} ${cells.join('  ')}`);
  }
  const bad = rows.filter(r => r.status !== 'ok');
  if (bad.length) {
    lines.push('', `FRAME BUDGET FAILED (${bad.length} rows). Ceilings are fixed limits: fix the content, never re-pin (only David raises one, via a needs-david issue).`);
    for (const r of bad) lines.push(`  ${r.profile} ${r.pose} ${r.metric}: ${r.status}${r.measured != null ? ` ${fmt(r.metric, r.measured)} > ${fmt(r.metric, r.ceiling)} (+${((r.measured / (r.ceiling ?? 1) - 1) * 100).toFixed(1)} %)` : ''}${r.why ? ` — ${r.why}` : ''}`);
  }
  return lines.join('\n');
}
