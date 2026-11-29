import test from 'node:test';
import assert from 'node:assert/strict';
import { ViewResidency, GridResidency, containsBox, padBox } from './viewResidency';

const view = { west: 4.88, south: 52.37, east: 4.89, north: 52.375 };
const shift = (dx: number, dy = 0) => ({ west: view.west + dx, east: view.east + dx, south: view.south + dy, north: view.north + dy });

test('padBox grows by span fraction plus metres', () => {
  const padded = padBox(view, 0.25, 0);
  assert.ok(Math.abs(padded.west - (view.west - 0.0025)) < 1e-12);
  assert.ok(Math.abs(padded.north - (view.north + 0.00125)) < 1e-12);
  const metres = padBox(view, 0, 111.32);
  assert.ok(Math.abs(metres.north - view.north - 0.001) < 1e-9);
  assert.ok(metres.east - view.east > 0.001, 'longitude margin widens with latitude');
});

test('containsBox', () => {
  assert.ok(containsBox(padBox(view, 0.1), view));
  assert.ok(!containsBox(view, padBox(view, 0.1)));
});

test('a small pan reuses the build, leaving the padded area rebuilds', () => {
  const residency = new ViewResidency(0.25, 0);
  assert.ok(residency.needsRebuild(view, 'a'));
  residency.built(view, 'a');
  assert.ok(!residency.needsRebuild(view, 'a'));
  assert.ok(!residency.needsRebuild(shift(0.002), 'a'), 'pan within the margin');
  assert.ok(residency.needsRebuild(shift(0.003), 'a'), 'pan beyond the margin');
  assert.ok(residency.needsRebuild(view, 'b'), 'changed inputs');
  residency.invalidate();
  assert.ok(residency.needsRebuild(view, 'a'));
});

// ---- GridResidency (lane trees-street): street-level tree build area ----
const M_LAT = 111_320, M_LNG = 111_320 * Math.cos((52.37 * Math.PI) / 180);
/** A view box `ahead` metres along `bearingDeg` from `c` and `side` metres wide (a chase footprint's bounding box). */
function fan(c: { lng: number; lat: number }, ahead: number, side: number, bearingDeg: number) {
  const a = (bearingDeg * Math.PI) / 180, pts: [number, number][] = [];
  for (const [f, s] of [[-20, -side / 4], [-20, side / 4], [ahead, -side / 2], [ahead, side / 2]] as const) pts.push([f * Math.sin(a) + s * Math.cos(a), f * Math.cos(a) - s * Math.sin(a)]);
  const xs = pts.map(p => c.lng + p[0] / M_LNG), ys = pts.map(p => c.lat + p[1] / M_LAT);
  return { west: Math.min(...xs), east: Math.max(...xs), south: Math.min(...ys), north: Math.max(...ys) };
}

test('grid residency: a turn on the spot never rebuilds, and the view stays inside the area', () => {
  const g = new GridResidency(128), c = { lng: 4.89, lat: 52.355 };
  g.built(c, fan(c, 400, 300, 0), 'k');
  for (let b = 0; b < 360; b += 5) assert.equal(g.needsRebuild(c, fan(c, 400, 300, b), 'k'), false, `bearing ${b}`);
});

test('grid residency: riding straight rebuilds once per one to two cells, not per frame', () => {
  const g = new GridResidency(128);
  let rebuilds = 0;
  for (let m = 0; m <= 2000; m += 2) {
    const c = { lng: 4.89 + m / M_LNG, lat: 52.355 }, v = fan(c, 400, 300, 90);
    if (g.needsRebuild(c, v, 'k')) { rebuilds++; g.built(c, v, 'k'); }
  }
  assert.ok(rebuilds >= 8 && rebuilds <= 17, `rebuilds ${rebuilds} over 2 km`);
});

test('grid residency: a key change, a deeper view or invalidate rebuilds; wanted is the built area while it holds', () => {
  const g = new GridResidency(128), c = { lng: 4.89, lat: 52.355 }, v = fan(c, 400, 300, 0);
  assert.equal(g.needsRebuild(c, v, 'k'), true);
  const a = g.built(c, v, 'k');
  assert.deepEqual(g.wanted(c, v, 'k'), a);
  assert.ok(containsBox(a, v));
  assert.equal(g.needsRebuild(c, v, 'k2'), true);
  assert.equal(g.needsRebuild(c, fan(c, 2000, 300, 0), 'k'), true, 'a view deeper than the reach');
  g.invalidate();
  assert.equal(g.needsRebuild(c, v, 'k'), true);
});
