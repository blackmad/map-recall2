/**
 * Machine load for the hitch recorder and the headed ride gate (faces-and-smoothness plan, Part 2 P-A). Every perf
 * verdict since October has to say whether the Mac was quiet: about 11 were explained by machine load, another GPU job,
 * the harness or a stale deploy. The dev server answers GET /api/machine-load (loopback callers only) with the load
 * average and the GPU share of each process since the previous sample, from the Apple driver's per-client
 * `accumulatedGPUTime` in `ioreg -l` (the parse lane desktop-gpu found on 2026-11-28: a client's AppUsage properties come
 * before its IOUserClientCreator, so a node's times are charged when the node ends).
 *
 * Pure parts (`parseIoregGpu`, `gpuShares`, `quietVerdict`) are tested; `sampleMachineLoad` shells out.
 */
import {execFile} from 'node:child_process';
import os from 'node:os';

export interface GpuClient { pid: number; name: string; ns: number }
export interface GpuShare { pid: number; name: string; pct: number }
export interface MachineLoad {
  at: string;
  loadavg: [number, number, number];
  cpus: number;
  /** Per-process GPU share over `gpuWindowS` seconds, largest first (null when ioreg is unavailable). */
  gpu: GpuShare[] | null;
  gpuWindowS: number | null;
  /** Machine-wide "Device Utilization %"; unreliable alone (a stuck daemon read 75–96 % for a day on 11-28). */
  deviceUtilPct: number | null;
  quiet: QuietVerdict;
}
export interface QuietVerdict { quiet: boolean; reasons: string[] }

/** Thresholds for "the machine is quiet enough to measure frame times". */
export const QUIET = {
  /** 1-minute load average per core. */
  loadPerCore: 0.35,
  /** GPU share of any single process that is not the browser under test. */
  otherGpuPct: 10,
};

export function parseIoregGpu(text: string): Map<number, GpuClient> {
  const out = new Map<number, GpuClient>();
  let who: [number, string] | null = null, ns = 0;
  const flush = () => {
    if (who && ns) {
      const e = out.get(who[0]) ?? {pid: who[0], name: who[1], ns: 0};
      e.ns += ns; out.set(who[0], e);
    }
    who = null; ns = 0;
  };
  for (const line of text.split('\n')) {
    if (line.includes('+-o ')) { flush(); continue; }
    const m = /"IOUserClientCreator" = "pid (\d+), ([^"]*)"/.exec(line);
    if (m) who = [Number(m[1]), m[2]];
    for (const t of line.matchAll(/"accumulatedGPUTime"=(\d+)/g)) ns += Number(t[1]);
  }
  flush();
  return out;
}

export function gpuShares(a: Map<number, GpuClient>, b: Map<number, GpuClient>, wallS: number): GpuShare[] {
  if (!(wallS > 0)) return [];
  return [...b.values()].map(e => ({pid: e.pid, name: e.name, pct: +(((e.ns - (a.get(e.pid)?.ns ?? 0)) / 1e9 / wallS) * 100).toFixed(1)}))
    .filter(r => r.pct > 0.2).sort((x, y) => y.pct - x.pct);
}

/** Quiet when the 1-minute load per core is low and no process other than the browser (`mine` names) holds the GPU. */
export function quietVerdict(loadavg1: number, cpus: number, gpu: GpuShare[] | null, mine: RegExp = /chrom|google chrome|helper \(gpu\)|windowserver|kernel_task/i): QuietVerdict {
  const reasons: string[] = [];
  const perCore = loadavg1 / Math.max(1, cpus);
  if (perCore > QUIET.loadPerCore) reasons.push(`load ${loadavg1.toFixed(1)} on ${cpus} cores (${perCore.toFixed(2)}/core > ${QUIET.loadPerCore})`);
  for (const g of gpu ?? []) if (!mine.test(g.name) && g.pct > QUIET.otherGpuPct) reasons.push(`GPU ${g.pct}% held by ${g.name} (pid ${g.pid})`);
  if (gpu === null) reasons.push('per-process GPU unknown (ioreg unavailable)');
  return {quiet: reasons.length === 0, reasons};
}

const run = (cmd: string, args: string[]) => new Promise<string | null>(resolve =>
  execFile(cmd, args, {encoding: 'utf8', maxBuffer: 1 << 28, timeout: 5000}, (err, out) => resolve(err ? null : out)));

let last: {t: number; map: Map<number, GpuClient>} | null = null;

/** One sample. The GPU share is over the interval since the previous call (or a 1 s window on the first call). */
export async function sampleMachineLoad(): Promise<MachineLoad> {
  const read = async () => { const s = os.platform() === 'darwin' ? await run('ioreg', ['-l', '-w', '0']) : null; return s ? parseIoregGpu(s) : null; };
  let gpu: GpuShare[] | null = null, windowS: number | null = null;
  let a = last, b = await read();
  if (b && (!a || Date.now() - a.t > 60_000)) {
    a = {t: Date.now(), map: b};
    await new Promise(r => setTimeout(r, 1000));
    b = await read();
  }
  const now = Date.now();
  if (a && b) { windowS = (now - a.t) / 1000; gpu = gpuShares(a.map, b, windowS); last = {t: now, map: b}; }
  const util = os.platform() === 'darwin' ? await run('ioreg', ['-r', '-d', '1', '-w', '0', '-c', 'IOAccelerator']) : null;
  const m = util ? /"Device Utilization %"=(\d+)/.exec(util) : null;
  const loadavg = os.loadavg().map(v => +v.toFixed(2)) as [number, number, number];
  const cpus = os.cpus().length;
  return {at: new Date(now).toISOString(), loadavg, cpus, gpu: gpu?.slice(0, 8) ?? null, gpuWindowS: windowS, deviceUtilPct: m ? Number(m[1]) : null, quiet: quietVerdict(loadavg[0], cpus, gpu)};
}

/** True for loopback addresses; the endpoint names local processes and never answers anyone else. */
export const isLoopback = (addr: string | undefined) => !!addr && /^(127\.|::1$|::ffff:127\.)/.test(addr);
