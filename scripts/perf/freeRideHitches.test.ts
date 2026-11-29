import test from 'node:test';
import assert from 'node:assert/strict';
import { causeOf, summariseHitches, type HitchCapture } from './freeRideHitches.ts';

const steady = (n: number, from = 0, ms = 8.3): [number, number][] => Array.from({ length: n }, (_, i) => [from + (i + 1) * ms, ms] as [number, number]);

test('a steady ride has no hitches', () => {
  const s = summariseHitches({ t0: 0, frames: steady(720) });
  assert.equal(s.hitches, 0);
  assert.equal(s.hitchesPerMin, 0);
  assert.deepEqual(s.causes, []);
});

test('each slow frame gets the evidence that overlapped it and one cause', () => {
  const frames = steady(100);
  const end = 1000;
  frames.push([end, 40], [end + 50, 50], [end + 120, 70], [end + 200, 30]);
  const c: HitchCapture = {
    t0: 0, frames,
    pr: [{ t: end - 10, ms: 3, from: 2, to: 1.5 }],
    phases: [{ t: end + 50, ms: 45, phases: { 'game frame': 40, 'sync: far shells': 30 } }],
    calls: [{ t: end + 60, ms: 55, name: 'buildings.setFeatures' }],
    gl: [{ kind: 'compile', fn: 'compileShader', bytes: 0, at: end + 190, owner: 'landmark' }],
  };
  const s = summariseHitches(c);
  assert.equal(s.hitches, 4);
  assert.deepEqual(s.hitchList.map(h => h.cause), ['pixel-ratio step', 'phase game frame', 'call buildings.setFeatures', 'shader compile']);
  assert.deepEqual(s.hitchList[2].calls, { 'buildings.setFeatures': 55 });
  assert.equal(s.over50, 1);
  assert.equal(s.longestMs, 70);
});

test('causes rank GC and worker installs ahead of a thin phase share', () => {
  assert.equal(causeOf({ ms: 40, gcMs: 20, phases: { 'game frame': 5 } }), 'GC');
  assert.equal(causeOf({ ms: 40, worker: [{ kind: 'chunk', ms: 25 }], phases: { 'game frame': 5 } }), 'worker install chunk');
  assert.equal(causeOf({ ms: 40, phases: { labels: 30 }, gl: [{ kind: 'upload', owner: 'x', kb: 2048 }] }), 'upload in labels');
  assert.equal(causeOf({ ms: 30 }), 'unattributed');
});
