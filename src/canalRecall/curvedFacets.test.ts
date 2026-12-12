// `?curvedFronts` (on by default; lane blank-walls-20261212): the narrow facets of a curved front keep the run's window grid; an
// isolated jog keeps windowlessFacet. node --import tsx --test <this file>
import assert from 'node:assert/strict';
import test from 'node:test';
import { curvedFacets, curvedFrontsEnabled, curvedFrontsOn, resetCurvedFronts, windowCrosses, windowlessFacet, windowsOn } from './bentFrontFacets.js';
import { buildFeatureChunk, ORIGIN } from './threeBuildingFeatures.js';
import { curvedFacetProbe, windowlessProbe } from './threeBuildingMesh.js';
import type { OpeningRow } from './facadeOpenings.js';

const row: OpeningRow = { axes: [0.5], width: 0.4, sill: 0.25, head: 0.85 } as OpeningRow;
/** A polyline of facets from (x, y) points. */
const chain = (pts: Array<[number, number]>) => pts.slice(1).map((q, i) => { const p = pts[i]; return { x0: p[0], y0: p[1], x1: q[0], y1: q[1], len: Math.hypot(q[0] - p[0], q[1] - p[1]) }; });
/** An arc of `n` facets of chord `c` m turning `deg` each, after a straight `lead` m. */
const arc = (lead: number, n: number, c: number, deg: number, tail: number) => {
  const pts: Array<[number, number]> = [[0, 0], [lead, 0]];
  let a = 0, x = lead, y = 0;
  for (let i = 0; i < n; i++) { a += deg * Math.PI / 180; x += Math.cos(a) * c; y += Math.sin(a) * c; pts.push([x, y]); }
  pts.push([x + Math.cos(a) * tail, y + Math.sin(a) * tail]);
  return chain(pts);
};

test('flag: on by default; URL/env 0 turns it off; the global wins', () => {
  assert.equal(curvedFrontsEnabled(null, null), true);
  assert.equal(curvedFrontsEnabled('?curvedFronts=0', null), false);
  assert.equal(curvedFrontsEnabled('?curvedFronts=1', null), true);
  assert.equal(curvedFrontsEnabled(null, '0'), false);
  const g = globalThis as { __canalRecallCurvedFronts?: boolean };
  g.__canalRecallCurvedFronts = false; try { assert.equal(curvedFrontsOn(), false); } finally { delete g.__canalRecallCurvedFronts; }
});

test('a curve of six 1.2 m facets turning 8 deg each keeps the grid; the windows it gets back are counted', () => {
  const edges = arc(9, 6, 1.2, 8, 9), bay = 3;
  const set = curvedFacets(edges, bay, row);
  assert.deepEqual([...set], [1, 2, 3, 4, 5, 6]);
  let s = 0; const plainBefore: number[] = [];
  for (const [k, e] of edges.entries()) { if (windowlessFacet(s, e.len, bay, row)) plainBefore.push(k); s += e.len; }
  assert.ok(plainBefore.length >= 3 && plainBefore.every(k => set.has(k)), `plain before ${plainBefore}`);
  let w = 0; s = 0; for (const [k, e] of edges.entries()) { if (set.has(k)) w += windowsOn(s, e.len, bay, row); s += e.len; }
  assert.ok(w >= 3);
});

test('an isolated jog, two narrow facets, a zig-zag and a straight split keep windowlessFacet', () => {
  assert.equal(curvedFacets(chain([[0, 0], [9, 0], [9.7, 0.7], [18, 0.7]]), 3, row).size, 0);
  assert.equal(curvedFacets(arc(9, 2, 1.2, 10, 9), 3, row).size, 0);
  assert.equal(curvedFacets(chain([[0, 0], [9, 0], [10.2, 0.2], [11.4, 0], [12.6, 0.2], [21, 0.2]]), 3, row).size, 0);
  assert.equal(curvedFacets(chain([[0, 0], [9, 0], [10.2, 0], [11.4, 0], [12.6, 0], [21, 0]]), 3, row).size, 0);
});

test('whole windows: a curve end next to a facet that stays plain gives the end facet back while a window crosses the joint', () => {
  // three curve facets, then a facet turning the other way (stays plain); the joint at 12.6 m crosses a window of the 3 m grid
  const edges = chain([[0, 0], [9, 0], [10.2, 0.1], [11.4, 0.3], [12.55, 0.6], [13.0, 0.4], [21, 0.4]]);
  const set = curvedFacets(edges, 3, row);
  let s = 0; const starts = edges.map(e => { const v = s; s += e.len; return v; });
  for (const k of set) for (const [n, at] of [[k - 1, starts[k]], [k + 1, starts[k] + edges[k].len]] as const) {
    if (n < 0 || n >= edges.length || set.has(n)) continue;
    if (windowlessFacet(starts[n], edges[n].len, 3, row)) assert.equal(windowCrosses(at, 3, row), false, `facet ${k} joint at ${at}`);
  }
});

// The mesh: a corner block whose street front rounds the corner in eight 1.1 m facets (a quarter circle of r ~5.6 m).
const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const ll = (x: number, y: number) => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110540];
const block = (pts: Array<[number, number]>) => ({ type: 'Feature' as const,
  properties: { id: 'NL.IMBAG.Pand.curved-front', height: 15, minHeight: 0, facade: 'c19-priorBrickRed', facadeStyle: 'c19', constructionYear: 1905 },
  geometry: { type: 'Polygon', coordinates: [[...pts, pts[0]].map(([x, y]) => ll(x, y))] } });
const quarter: Array<[number, number]> = [];
for (let i = 0; i <= 8; i++) { const a = Math.PI / 2 * i / 8; quarter.push([12 + 5.6 * Math.sin(a), -5.6 + 5.6 * Math.cos(a)]); }
// Counter-clockwise: south front along y = 0 then round the corner down the east side, back across the plot.
const curvedPts: Array<[number, number]> = [[0, 0], ...quarter.reverse().map(([x, y]) => [x, y] as [number, number]), [17.6, -18], [0, -18]].reverse() as Array<[number, number]>;
const jogPts: Array<[number, number]> = [[0, -12], [18, -12], [18, -0.8], [17.2, 0], [0, 0]];
const streets = new Float32Array([-10, 4, 30, 4, 22, 10, 22, -30]);
const drawMesh = (f: ReturnType<typeof block>, on: boolean) => {
  resetCurvedFronts(on);
  const plain: number[] = [], curved: number[] = [];
  windowlessProbe.sink = (_, len) => plain.push(len); curvedFacetProbe.sink = (_, len, __, w) => curved.push(w);
  try { const w = buildFeatureChunk([f] as never, 'photo', 'walls', streets) as unknown as { positions: ArrayLike<number>; indices: ArrayLike<number>; layers?: ArrayLike<number> };
    return { arrays: [Array.from(w.positions), Array.from(w.indices), Array.from(w.layers ?? [])], plain, curved }; }
  finally { resetCurvedFronts(); windowlessProbe.sink = undefined; curvedFacetProbe.sink = undefined; }
};

test('mesh: off draws as before (no curve facet given back); on, the curve keeps its windows; a lone jog is unchanged', () => {
  const off = drawMesh(block(curvedPts), false), on = drawMesh(block(curvedPts), true);
  assert.equal(off.curved.length, 0);
  assert.ok(off.plain.length >= 3, `plain facets off: ${off.plain.length}`);
  assert.ok(on.curved.length >= 3 && on.curved.reduce((s, w) => s + w, 0) >= 3, `curve facets on: ${on.curved}`);
  assert.notDeepEqual(on.arrays, off.arrays, 'the fixture bites');
  assert.equal(on.arrays[0].length, off.arrays[0].length, 'no new triangles: only the cells change');
  const jogOff = drawMesh(block(jogPts), false), jogOn = drawMesh(block(jogPts), true);
  assert.deepEqual(jogOn.arrays, jogOff.arrays, 'an isolated jog keeps windowlessFacet exactly');
});
