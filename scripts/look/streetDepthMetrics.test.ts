import test from 'node:test';
import assert from 'node:assert/strict';
import { depthMetrics, facadeMask, horizonRow, pixelMove, regionOf, tidyMask, type Rgb } from './streetDepthMetrics.ts';
import { DEPTH_POSES } from '../perf/framePoses.ts';
import { DEPTH_CRISP_SPOTS } from './crispSpots.ts';
import { fpsPose } from '../../src/canalRecall/engine/fpsCamera.ts';

const grey = (w: number, h: number, f: (x: number, y: number) => number): Rgb => {
  const data = new Uint8Array(w * h * 3);
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const v = f(x, y); data.set([v, v, v], (y * w + x) * 3); }
  return { width: w, height: h, data };
};
const full = (n: number) => new Uint8Array(n).fill(1);

test('a flat facade has no spread and its mean is its grey', () => {
  const img = grey(64, 64, () => 100), m = depthMetrics(img, full(64 * 64));
  assert.equal(m.spread, 0);
  assert.ok(Math.abs(m.meanFacade - 100) < 1e-6 && Math.abs(m.meanFrame - 100) < 1e-6);
  assert.ok(Math.abs(m.darkest5 - 100) < 1 && m.facadeShare === 1 && m.spreadTiles === 4);
});

test('darkest 5 % and local spread see dark holes in a lit wall', () => {
  // 100 x 100 wall at 200 with a 5 x 20 block of black (1 % ...) plus 5 % at 20: darkest 5 % is those.
  const img = grey(100, 100, (x, y) => (x < 50 && y < 10 ? 20 : 200)), m = depthMetrics(img, full(10000));
  assert.ok(m.darkest5 < 25, `darkest5 ${m.darkest5}`);
  assert.ok(m.p5 <= 25);
  assert.ok(m.meanFacade > 150 && m.meanFacade < 200);
  assert.ok(m.spread < 1, 'most tiles are flat, so the median tile spread is ~0');
  const checker = grey(64, 64, (x, y) => ((x >> 2) + (y >> 2)) % 2 ? 30 : 220), c = depthMetrics(checker, full(64 * 64));
  assert.ok(c.spread > 80, `checker spread ${c.spread}`);
});

test('metrics read facade pixels only', () => {
  const img = grey(64, 32, x => (x < 32 ? 40 : 220)), mask = new Uint8Array(64 * 32);
  for (let y = 0; y < 32; y++) for (let x = 32; x < 64; x++) mask[y * 64 + x] = 1;
  const m = depthMetrics(img, mask);
  assert.ok(Math.abs(m.meanFacade - 220) < 1e-6 && Math.abs(m.meanFrame - 130) < 1e-6 && m.facadeShare === 0.5);
  assert.equal(m.spreadTiles, 1);
});

test('tiles with under half facade are skipped; an empty mask is NaN, not a crash', () => {
  const img = grey(32, 32, () => 90), mask = new Uint8Array(32 * 32);
  for (let i = 0; i < 100; i++) mask[i] = 1;
  const m = depthMetrics(img, mask);
  assert.equal(m.spreadTiles, 0);
  assert.ok(Number.isNaN(m.spread) && Number.isNaN(depthMetrics(img, new Uint8Array(1024)).darkest5));
  assert.throws(() => depthMetrics(img, new Uint8Array(5)));
});

test('facade mask: what changes when the buildings go, with the threshold', () => {
  const a = grey(8, 1, x => (x < 4 ? 50 : 100)), b = grey(8, 1, () => 100);
  assert.deepEqual([...facadeMask(a, b)], [1, 1, 1, 1, 0, 0, 0, 0]);
  assert.deepEqual([...facadeMask(a, b, 200)], [0, 0, 0, 0, 0, 0, 0, 0]);
  assert.throws(() => facadeMask(a, grey(4, 1, () => 0)));
});

test('tidyMask removes a lone pixel and fills a pinhole', () => {
  const m = new Uint8Array(25); m[12] = 1;
  assert.equal(tidyMask(m, 5, 5).reduce((s, v) => s + v, 0), 0);
  const solid = full(25); solid[12] = 0;
  assert.equal(tidyMask(solid, 5, 5)[12], 1);
});

test('pixel move splits road, left row, right row and other', () => {
  const w = 8, h = 8, horizon = 4, mask = new Uint8Array(w * h);
  for (let y = 2; y < 8; y++) { mask[y * w + 0] = 1; mask[y * w + 7] = 1; }
  assert.equal(regionOf(0, 3, w, mask, horizon), 'leftRow');
  assert.equal(regionOf(7, 3, w, mask, horizon), 'rightRow');
  assert.equal(regionOf(3, 6, w, mask, horizon), 'road');
  assert.equal(regionOf(3, 1, w, mask, horizon), 'other');
  const a = grey(w, h, () => 100), b = grey(w, h, (x, y) => (y >= 6 && x >= 2 && x <= 5 ? 130 : 100));
  const r = pixelMove(a, b, mask, horizon);
  assert.equal(r.moved, 8);
  assert.equal(r.regions.road.moved, 8);
  assert.equal(r.regions.leftRow.moved, 0);
  assert.ok(Math.abs(r.movedShare - 8 / 64) < 1e-9);
  assert.equal(pixelMove(a, grey(w, h, () => 106), mask, horizon).moved, 0, 'a move of 6 luma is not more than 6');
});

test('horizon of the first-person lens sits above the frame centre', () => {
  const row = horizonRow(1800, 65, 5);
  assert.ok(row < 900 && row > 700, `horizon at ${row}`);
});

test('the pinned depth poses: names, order, and the crisp-spot literals agree with the first-person camera', () => {
  assert.deepEqual(DEPTH_POSES.slice(0, 2).map(p => p.name), ['brederode-25-wsw', 'brederode-67-wsw']);
  assert.deepEqual(DEPTH_POSES.slice(0, 2).map(p => [p.bearing, p.pitch]), [[254, 85], [249, 85]]);
  assert.deepEqual(DEPTH_POSES.slice(0, 2).map(p => p.rider), [[4.86645, 52.3618], [4.86456, 52.36133]]);
  for (const pose of DEPTH_POSES) {
    const spot = DEPTH_CRISP_SPOTS.find(s => s.name === pose.name)!, f = fpsPose({ rider: pose.rider, bearingDeg: pose.bearing, viewportHeightPx: 900 });
    assert.ok(Math.abs(spot.center[0] - f.center[0]) < 1e-9 && Math.abs(spot.center[1] - f.center[1]) < 1e-9, `${pose.name} centre`);
    assert.ok(Math.abs(spot.zoom - f.zoom) < 1e-9 && spot.bearing === f.bearing && spot.pitch === f.pitch, `${pose.name} zoom, bearing, pitch`);
  }
});
