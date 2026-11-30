import test from 'node:test';
import assert from 'node:assert/strict';
import { aerialShare, evidenceFromCapture, kindOfCall, markStats, residentSummary, summariseHitches, treeVanishes, type HitchCapture, type TreeFrame } from './freeRideHitches.ts';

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

test('residentSummary: min, median, max, final and the most tiles held', () => {
  assert.equal(residentSummary([]), null);
  const s = residentSummary([{ t: 0, buildings: 3000, tiles: 1 }, { t: 1, buildings: 21000, tiles: 6 }, { t: 2, buildings: 18000, tiles: 5 }])!;
  assert.deepEqual(s, { samples: 3, min: 3000, p50: 18000, max: 21000, final: 18000, tilesMax: 6 });
});

test('markStats: per kind from the start, tiles-publish split by its step', () => {
  const marks = [
    { t: -5, ms: 50, kind: 'features-set' },
    { t: 1, ms: 2, kind: 'features-set' }, { t: 2, ms: 4, kind: 'features-set' }, { t: 3, ms: 10, kind: 'features-set' },
    { t: 4, ms: 5, kind: 'tiles-publish', id: 'deliver' }, { t: 5, ms: 1, kind: 'tiles-publish', id: 'style' },
  ];
  const s = markStats(marks, 0, 0.5);
  assert.deepEqual(s['features-set'], { n: 3, perMin: 6, p50: 4, p90: 10, max: 10, sum: 16 });
  assert.equal(s['tiles-publish:deliver'].n, 1);
  assert.equal(s['tiles-publish:style'].max, 1);
  assert.equal(s['tiles-publish'], undefined);
});

test('markStats: a split set of kinds names each id', () => {
  const s = markStats([{ t: 1, ms: 3, kind: 'tree-rebuild', id: 'cells' }, { t: 2, ms: 5, kind: 'tree-rebuild', id: 'tile' }], 0, 1, new Set(['tree-rebuild']));
  assert.deepEqual(Object.keys(s).sort(), ['tree-rebuild:cells', 'tree-rebuild:tile']);
});

test('treeVanishes: a drop to nothing is one episode, with its length and whether the aerial flag flipped', () => {
  const f: TreeFrame[] = [[0, 900, 0, 0], [16, 900, 0, 0], [32, 0, 0, 1], [48, 0, 0, 1], [64, 5000, 0, 1], [80, 5000, 0, 1], [96, 600, 0, 0]];
  const v = treeVanishes(f);
  assert.equal(v.length, 1);
  assert.deepEqual(v[0], { t: 32, before: 900, min: 0, frames: 2, ms: 32, aerialSwap: true });
  // A smaller set (street after air) is not a vanish; leaving meshes still on screen are not either.
  assert.equal(treeVanishes([[0, 5000, 0, 1], [16, 600, 0, 0]]).length, 0);
  assert.equal(treeVanishes([[0, 5000, 0, 1], [16, 0, 4000, 1]]).length, 0);
  assert.equal(aerialShare(f), 0.571);
});
