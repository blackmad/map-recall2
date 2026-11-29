import test from 'node:test';
import assert from 'node:assert/strict';
import { evidenceFromCapture, kindOfCall, summariseHitches, type HitchCapture } from './freeRideHitches.ts';

const steady = (n: number, from = 0, ms = 8.3): [number, number][] => Array.from({ length: n }, (_, i) => [from + (i + 1) * ms, ms] as [number, number]);

test('a steady ride has no hitches', () => {
  const s = summariseHitches({ t0: 0, frames: steady(720) });
  assert.equal(s.hitches, 0);
  assert.equal(s.hitchesPerMin, 0);
  assert.deepEqual(s.causes, []);
  assert.equal(s.cadenceBreaks, 0);
});

test('each slow frame gets the evidence that overlapped it and one class (through the shared classifier)', () => {
  const frames = steady(100);
  const end = 1000;
  frames.push([end, 40], [end + 50, 50], [end + 120, 70], [end + 200, 30]);
  const c: HitchCapture = {
    t0: 0, frames,
    pr: [{ t: end - 10, ms: 3, from: 2, to: 1.5 }],
    phases: [{ t: end + 50, ms: 45, phases: { 'game frame': 40, 'sync: far shells': 30 } }, { t: end + 200, ms: 22, phases: { 'three render main': 20 } }],
    calls: [{ t: end + 60, ms: 55, name: 'buildings.setFeatures' }],
    gl: [{ kind: 'compile', fn: 'compileShader', bytes: 0, at: end + 190, owner: 'landmark' }],
  };
  const s = summariseHitches(c);
  assert.equal(s.hitches, 4);
  assert.deepEqual(s.hitchList.map(h => h.class), ['step', 'frame', 'arrival', 'compile']);
  assert.deepEqual(s.hitchList.map(h => h.cause), ['step pixel-ratio-step 2->1.5 3 ms', 'frame game frame · sync: far shells', 'arrival features-set buildings.setFeatures', 'compile 1 program']);
  assert.deepEqual(s.hitchList[2].parts.arrival, { 'features-set': 55 });
  // Snapped holds (P 8.3): 30 ms is four periods (33.2), so it counts at 33.3 − P/2; 50 ms is six (49.8), so at 50 − P/2.
  // r25-f's raw `> 33.4` / `> 50` read 3 and 1 for this capture.
  assert.equal(s.over33, 4);
  assert.equal(s.over50, 2);
  assert.equal(s.longestMs, 70);
});

test('the harness hooks map onto the recorder kinds; nested calls are charged once', () => {
  assert.equal(kindOfCall('baked.refreshShellBases'), 'bases-baked');
  assert.equal(kindOfCall('extras.refreshGroundBases'), 'bases-extras');
  assert.equal(kindOfCall('buildings.refreshGroundBases'), 'bases-buildings');
  assert.equal(kindOfCall('buildings.setDetailCentre'), 'detail-regroup');
  assert.equal(kindOfCall('landmarks._add'), 'landmark-add');
  const ev = evidenceFromCapture({ t0: 0, frames: steady(10), calls: [{ t: 10, ms: 30, name: 'buildings.setDetailCentre' }, { t: 12, ms: 25, name: 'buildings.setFeatures' }] });
  assert.deepEqual(ev.marks.map(m => m.kind), ['detail-regroup']);
  assert.ok(Math.abs(ev.period! - 1000 / 120) < 1e-9, String(ev.period)); // 8.3 ms steps snap to 120 Hz
});
