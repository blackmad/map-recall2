// The timing bench (perf end-game lane 1, 2026-11-28; plan docs/handoffs/perf-endgame-plan-20261128.md §3). Timing is
// not a merge gate: counts are (tests/e2e/frame-counts.spec.ts). This wraps scripts/perf/desktop-power.mjs and refuses
// to give timing on a busy machine.
//
//   npx tsx scripts/perf/bench.mjs [--label mains-quiet] [--ride 60] [--warm 15] [--series docs/perf/bench-series.jsonl]
//     [--out <dir> (artifacts/perf-bench)] [--preflight (machine state only, no ride)]
//   PORT=<dev port> (or ORIGIN=https://... GAME_PATH=/ride, passed through to desktop-power.mjs); BUNDLES_DIR as there.
//   Run it inside the exclusive timing slot: CANAL_PW_TIMING=1 /tmp/canal-pw.sh npx tsx scripts/perf/bench.mjs ...
//
// 1. Records the machine: power source and battery (pmset -g batt), Low Power Mode (pmset powermode / lowpowermode),
//    the Apple GPU's Device Utilization % over 5 s before the start (ioreg), booted iOS simulators (simctl), other GPU
//    users (browsers, simulators, Playwright and node harnesses from ps), load average, CPU cores.
// 2. Refuses timing (exit 2, a `refused` record still appended) unless the 1-min load is < 4 and the GPU < 10 % busy.
// 3. Two rides of desktop-power.mjs (David's settings: dpr 2, 1512 x 900): at the game's 60 fps cap on a 120 Hz clock
//    (missed frames at the cap, frames > 34 ms a minute, CPU cores) and with the cap off on a 240 Hz clock (uncapped fps).
// 4. Appends one record to the series (JSON lines, dated) and prints an issue-ready line when the last two runs on the
//    same power source are both 15 % worse than the median of the runs before them (scripts/perf/benchSeries.ts).
import { execFileSync, spawnSync } from 'node:child_process';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { preflightVerdict, benchNumbers, regressions, BENCH_LIMITS } from './benchSeries.ts';

const argv = process.argv.slice(2);
const opt = (k, d) => { const i = argv.indexOf(`--${k}`); return i >= 0 ? argv[i + 1] : d; };
const has = k => argv.includes(`--${k}`);
const label = opt('label', 'bench'), ride = opt('ride', '60'), warm = opt('warm', '15');
const seriesFile = opt('series', 'docs/perf/bench-series.jsonl');
const stamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, 19);
const outDir = path.join(opt('out', 'artifacts/perf-bench'), `${stamp}-${label}`);
const sh = (cmd, args) => { try { return execFileSync(cmd, args, { encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'], timeout: 20_000 }); } catch { return ''; } };
const sleep = ms => new Promise(r => setTimeout(r, ms));

function gpuUtil() {
  const m = /"Device Utilization %"=(\d+)/.exec(sh('ioreg', ['-r', '-d', '1', '-w', '0', '-c', 'IOAccelerator']));
  return m ? Number(m[1]) : null;
}

async function machineState() {
  const batt = sh('pmset', ['-g', 'batt']);
  const power = /AC Power/.test(batt) ? 'mains' : /Battery Power/.test(batt) ? 'battery' : null;
  const pct = /(\d+)%/.exec(batt);
  const pm = sh('pmset', ['-g']);
  const lpm = /^\s*(?:lowpowermode|powermode)\s+(\d)/m.exec(pm);
  const samples = [];
  for (let i = 0; i < 5; i++) { samples.push(gpuUtil()); await sleep(1000); }
  const got = samples.filter(v => v != null);
  let sims = [];
  try {
    const j = JSON.parse(sh('xcrun', ['simctl', 'list', 'devices', 'booted', '-j']) || '{}');
    sims = Object.values(j.devices ?? {}).flat().map(d => `${d.name} (${d.udid})`);
  } catch { sims = []; }
  const me = new Set([process.pid, process.ppid]);
  const others = sh('ps', ['-axo', 'pid=,pcpu=,comm=']).split('\n').map(l => /^\s*(\d+)\s+([\d.]+)\s+(.+)$/.exec(l)).filter(Boolean)
    .map(m => ({ pid: Number(m[1]), cpuPct: Number(m[2]), name: m[3].trim() }))
    .filter(p => !me.has(p.pid) && /Chrome|Chromium|Safari|WebKit|Simulator|playwright|Firefox|Xcode|GPU/i.test(p.name) && (p.cpuPct >= 0.5 || /\/Simulator$/.test(p.name)))
    .map(p => ({ ...p, name: p.name.split('/').slice(-1)[0] }))
    .sort((a, b) => b.cpuPct - a.cpuPct).slice(0, 25);
  return {
    at: new Date().toISOString(), load: os.loadavg().map(v => +v.toFixed(2)), power, batteryPct: pct ? Number(pct[1]) : null,
    lowPowerMode: lpm ? lpm[1] === '1' : null,
    gpuBusyPct: { samples, mean: got.length ? +(got.reduce((a, b) => a + b, 0) / got.length).toFixed(1) : null, max: got.length ? Math.max(...got) : null },
    bootedSimulators: sims, otherGpuUsers: others, cpuCores: os.cpus().length,
  };
}

const sha = sh('/usr/bin/git', ['rev-parse', '--short=10', 'HEAD']).trim() || null;
const machine = await machineState();
const verdict = preflightVerdict(machine);
console.log(`bench ${label} at ${sha ?? '?'}: power ${machine.power ?? '?'}${machine.batteryPct != null ? ` ${machine.batteryPct} %` : ''}, Low Power Mode ${machine.lowPowerMode ?? '?'}, load ${machine.load.join(' ')}, GPU ${machine.gpuBusyPct.mean ?? '?'} % busy (max ${machine.gpuBusyPct.max ?? '?'}), simulators booted ${machine.bootedSimulators.length}, other GPU users ${machine.otherGpuUsers.map(p => `${p.name}:${p.cpuPct}`).join(' ') || 'none'}`);
if (has('preflight')) { console.log(JSON.stringify({ machine, verdict }, null, 1)); process.exit(verdict.ok ? 0 : 2); }

const append = rec => { fs.mkdirSync(path.dirname(seriesFile), { recursive: true }); fs.appendFileSync(seriesFile, JSON.stringify(rec) + '\n'); };
if (!verdict.ok) {
  append({ date: machine.at, label, sha, machine, refused: true, refusedWhy: verdict.reasons, numbers: null });
  console.log(`REFUSED: no timing on a busy machine (${verdict.reasons.join('; ')}; limits: load < ${BENCH_LIMITS.maxLoad}, GPU < ${BENCH_LIMITS.maxGpuBusyPct} %). Pause lanes, shut simulators down, close other browsers, retry.`);
  process.exit(2);
}

fs.mkdirSync(outDir, { recursive: true });
const runPower = (name, args) => {
  const out = path.join(outDir, `${name}.json`);
  const t0 = Date.now();
  const r = spawnSync(process.execPath, ['scripts/perf/desktop-power.mjs', out, '--dpr', '2', '--w', '1512', '--h', '900', '--warm', warm, '--ride', ride, ...args], { env: process.env, encoding: 'utf8', maxBuffer: 64 << 20 });
  console.log(`  ${name}: desktop-power exited ${r.status} after ${Math.round((Date.now() - t0) / 1000)} s`);
  if (r.status !== 0) { console.error(r.stderr.slice(-1500)); return null; }
  return { file: out, json: JSON.parse(fs.readFileSync(out, 'utf8')) };
};
const capped = runPower('capped-60', ['--hz', '120']);
const uncapped = capped && runPower('uncapped', ['--hz', '240', '--qs', 'fpsCap=0']);
if (!capped || !uncapped) { console.log('bench FAILED: a ride did not complete (no record appended)'); process.exit(1); }
const numbers = benchNumbers(capped.json, uncapped.json);
const after = { load: os.loadavg().map(v => +v.toFixed(2)), gpuIdleAfterPct: gpuUtil() };
const rec = { date: machine.at, label, sha, machine, after, refused: false, numbers, files: { capped: capped.file, uncapped: uncapped.file },
  tier: capped.json.tier ?? null, pixelRatio: capped.json.pixelRatio ?? null, trisPerFrame: capped.json.trisPerFrame ?? null, drawsPerFrame: capped.json.drawsPerFrame ?? null };
append(rec);
console.log(`  uncapped ${numbers.uncappedFps} fps | at the cap: ${numbers.cappedFps} fps, missed ${numbers.missedAtCapPct} %, ${numbers.over34PerMin} frames > 34 ms a minute, p99 ${numbers.drawnP99Ms} ms, CPU ${numbers.cpuCores} cores, GPU ${numbers.gpuBusyDuringPct} % busy`);
console.log(`  appended to ${seriesFile}`);
const series = fs.readFileSync(seriesFile, 'utf8').split('\n').filter(Boolean).map(l => JSON.parse(l));
const reg = regressions(series);
for (const line of reg) console.log(line);
if (!reg.length) console.log('  no regression (two runs in a row 15 % worse on the same power source)');
