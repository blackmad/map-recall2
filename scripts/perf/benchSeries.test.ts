import test from 'node:test';
import assert from 'node:assert/strict';
import { benchNumbers, preflightVerdict, regressions, worsePct, type BenchRecord, type MachineState, type BenchNumbers } from './benchSeries';

const quiet: MachineState = { at: '2026-11-28T10:00:00Z', load: [2.1, 2, 2], power: 'mains', batteryPct: 100, lowPowerMode: false, gpuBusyPct: { samples: [1, 2, 0, 3, 1], mean: 1.4, max: 3 }, bootedSimulators: [], otherGpuUsers: [], cpuCores: 14 };

test('preflight refuses a loaded machine, a busy GPU and an unknown GPU', () => {
  assert.deepEqual(preflightVerdict(quiet), { ok: true, reasons: [] });
  assert.match(preflightVerdict({ ...quiet, load: [4, 1, 1] }).reasons.join(), /load 4 >= 4/);
  assert.match(preflightVerdict({ ...quiet, gpuBusyPct: { samples: [12], mean: 12, max: 12 } }).reasons.join(), /GPU 12 % busy/);
  assert.equal(preflightVerdict({ ...quiet, gpuBusyPct: { samples: [null as any], mean: null, max: null } }).ok, false);
});

test('bench numbers from desktop-power results', () => {
  const capped = { wallS: 60, renderedPerS: 59.8, drawnFrames: { n: 3588, p99: 18.1, over20: 36, over34: 4 }, cpuPerS: { total: 1.284 }, gpu: { utilMeanPct: 31 } };
  const n = benchNumbers(capped, { renderedPerS: 141.26 });
  assert.deepEqual(n, { uncappedFps: 141.3, missedAtCapPct: 1, over34PerMin: 4, cpuCores: 1.28, cappedFps: 59.8, drawnP99Ms: 18.1, gpuBusyDuringPct: 31 });
  assert.equal(benchNumbers({}, {}).uncappedFps, null);
});

const nums = (o: Partial<BenchNumbers>): BenchNumbers => ({ uncappedFps: 140, missedAtCapPct: 1, over34PerMin: 2, cpuCores: 1.3, cappedFps: 60, drawnP99Ms: 18, gpuBusyDuringPct: 30, ...o });
const rec = (i: number, o: Partial<BenchNumbers>, power: 'mains' | 'battery' = 'mains', refused = false): BenchRecord =>
  ({ date: `2026-11-${10 + i}T10:00:00Z`, label: 'x', sha: `s${i}`, machine: { ...quiet, power }, refused, numbers: refused ? null : nums(o) });

test('worse is direction-aware and ignores changes under the noise floor', () => {
  assert.equal(worsePct('uncappedFps', 119, 140)! > 14, true);
  assert.equal(worsePct('uncappedFps', 160, 140)! < 0, true);
  assert.equal(worsePct('cpuCores', 1.6, 1.3)! > 15, true);
  assert.equal(worsePct('over34PerMin', 2.5, 2), 0, 'under the 1 frame/min floor');
  assert.equal(worsePct('cpuCores', null, 1.3), null);
});

test('two runs in a row 15 % worse print an issue line; one bad run, or worse runs on the other power source, do not', () => {
  const base = [rec(0, {}), rec(1, { uncappedFps: 142 }), rec(2, { uncappedFps: 138 })];
  assert.deepEqual(regressions([...base, rec(3, {}), rec(4, {})]), []);
  assert.deepEqual(regressions([...base, rec(3, {}), rec(4, { uncappedFps: 100 })]), [], 'one bad run is not two');
  const two = regressions([...base, rec(3, { uncappedFps: 110 }), rec(4, { uncappedFps: 112 })]);
  assert.equal(two.length, 1);
  assert.match(two[0], /uncappedFps 110 and 112 .* vs baseline 140 .* twice in a row\. Open an issue/);
  // A refused run in between does not break "in a row"; battery runs are not compared with mains.
  assert.equal(regressions([...base, rec(3, { cpuCores: 1.7 }), rec(9, {}, 'mains', true), rec(4, { cpuCores: 1.8 })]).length, 1);
  assert.deepEqual(regressions([...base, rec(3, { uncappedFps: 90 }, 'battery'), rec(4, { uncappedFps: 90 }, 'battery')]), [], 'no battery baseline yet');
  assert.deepEqual(regressions([rec(0, {}), rec(1, { uncappedFps: 1 })]), [], 'no baseline');
});
