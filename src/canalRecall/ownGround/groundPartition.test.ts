// Ground v2 partition (lane G2a #372) on synthetic cells: closure, noding, holes, levels and steps, seams between two
// neighbours, determinism. Real cells are pinned by scripts/own-ground/check-ground-v2.ts.
import assert from 'node:assert/strict';
import test from 'node:test';
import type { Rect } from './groundStore';
import { arrange, bakeSurface, LOD0_OPTIONS, LOD1_OPTIONS, splitAtLines, type PartitionGroup, type PartitionFeature, type SurfaceBakeInput, type Vec2 } from './groundPartition';
import { GRID_Q } from './groundV2Format';

const groups: PartitionGroup[] = [
  { name: 'water', rank: 0, layer: null, level: 0, flat: false, source: 'water' },
  { name: 'carriage', rank: 1, layer: 'asphalt', level: 0, flat: false, source: 'bgtCarriage' },
  { name: 'foot', rank: 4, layer: 'paving', level: 1, flat: false, source: 'bgtFoot' },
  { name: 'park', rank: 8, layer: 'lawn', level: 0, flat: true, source: 'park' },
  { name: 'land', rank: 11, layer: 'land', level: 0, flat: true, source: 'land' },
];
const box = (x0: number, y0: number, x1: number, y1: number): Vec2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A road running east across both cells, a pavement beside it, a pond, a park overlapping the road (the road wins). */
const features: PartitionFeature[] = [
  { group: 1, id: 'road', rings: [box(-20, 40, 220, 50)] },
  { group: 2, id: 'foot', rings: [[[-20, 50], [220, 50.4], [220, 53], [-20, 53]]] },
  { group: 0, id: 'pond', rings: [box(70, 10, 80, 20)] },
  { group: 3, id: 'park', rings: [box(20, 45, 60, 90), box(30, 60, 40, 70)] },
];
// A gentle slope with a bump: Steiner points and refinement get work, deterministically.
const height = (x: number, y: number) => 0.01 * x - 0.004 * y + 0.4 * Math.exp(-((x - 30) ** 2 + (y - 80) ** 2) / 50);
const input = (key: string, rect: Rect): SurfaceBakeInput => ({ key, rect, groups, features, restGroup: 4, height, levelZ: [0.03, 0.14] });
const A: Rect = [0, 0, 100, 100], B: Rect = [100, 0, 200, 100];

test('arrangement: precedence clip, exact closure, holes kept', () => {
  const a = arrange(input('0_0', A));
  const area = (g: number) => a.pieces.filter(p => p.group === g).flatMap(p => p.poly).reduce((s, poly) => {
    const ra = (r: [number, number][]) => { let v = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) v += (r[j][0] + r[i][0]) * (r[j][1] - r[i][1]); return Math.abs(v / 2); };
    return s + ra(poly[0]) - poly.slice(1).reduce((t, h) => t + ra(h), 0);
  }, 0) / 1e6;
  assert.equal(Math.round(area(0)), 100); // pond
  assert.equal(Math.round(area(1)), 1000); // road across the cell
  // The park (40 × 45) loses the road strip (45..50: 200), the pavement over it (2.9 m deep: 116) and its hole (100).
  assert.equal(Math.round(area(3)), 1384);
  const total = [0, 1, 2, 3, 4].reduce((s, g) => s + area(g), 0);
  assert.ok(Math.abs(total - 10000) < 0.01, `closure ${total}`);
});

test('splitAtLines: the seam crossing is one integer, whichever way the segment runs', () => {
  const rect: Rect = [0, 0, 100000, 100000];
  const f = splitAtLines([[-5000, 1234], [5000, 9877], [5000, 20000], [-5000, 1234]], rect);
  const r = splitAtLines([[-5000, 1234], [5000, 20000], [5000, 9877], [-5000, 1234]], rect);
  const onSeam = (ring: [number, number][]) => ring.filter(p => p[0] === 0).map(p => p.join(',')).sort();
  assert.deepEqual(onSeam(f), onSeam(r));
  assert.equal(onSeam(f).length, 2);
});

test('bake: a closed partition, no cracks, water dropped, kerb steps between levels', () => {
  const b = bakeSurface(input('0_0', A), LOD0_OPTIONS);
  assert.ok(Math.abs(b.stats.closureM2) < 0.01);
  assert.equal(b.stats.unclassified, 0);
  assert.equal(b.stats.failedEdges.length, 0);
  // Drawn area: the rect minus the pond.
  const drawn = b.stats.triM2.reduce((s, a, g) => s + (g === 0 ? 0 : a), 0);
  assert.ok(Math.abs(drawn - 9900) < 0.5, `drawn ${drawn}`);
  // The road / pavement boundary is a step: duplicated vertices joined by a strip.
  assert.ok(b.stats.stepTriangles > 0);
  const lifted = [...b.level].filter(l => l === 1).length;
  assert.ok(lifted > 0);
  // Every vertex sits at relief + its level's lift (mm).
  for (let i = 0; i < b.u.length; i += 7) {
    const x = A[0] + b.u[i] / GRID_Q * 100, y = A[1] + b.v[i] / GRID_Q * 100;
    assert.ok(Math.abs(b.zMm[i] - Math.round((height(x, y) + [0.03, 0.14][b.level[i]]) * 1000)) <= 1);
  }
  assert.ok(b.stats.errP999 <= 50, `float p99.9 ${b.stats.errP999} mm`);
});

test('seams: two neighbours bake identical vertices along their shared side', () => {
  const a = bakeSurface(input('0_0', A), LOD0_OPTIONS), b = bakeSurface(input('1_0', B), LOD0_OPTIONS);
  const side = (s: typeof a, u: number) => [...s.u.keys()].filter(i => s.u[i] === u).map(i => `${s.v[i]}:${s.zMm[i]}:${s.oct[2 * i]},${s.oct[2 * i + 1]}`).sort();
  const east = side(a, GRID_Q), west = side(b, 0);
  assert.ok(east.length > 50);
  assert.deepEqual(east, west);
});

test('determinism: the same input bakes the same arrays', () => {
  const p = bakeSurface(input('0_0', A), LOD0_OPTIONS), q = bakeSurface(input('0_0', A), LOD0_OPTIONS);
  assert.deepEqual([p.u, p.v, p.zMm, p.tris, p.steps].map(a => [...a]), [q.u, q.v, q.zMm, q.tris, q.steps].map(a => [...a]));
});

test('LOD 1: simplified arcs, no steps, still closed and seam-equal', () => {
  const a = bakeSurface(input('0_0', A), LOD1_OPTIONS), b = bakeSurface(input('1_0', B), LOD1_OPTIONS);
  assert.ok(Math.abs(a.stats.closureM2) < 0.01); assert.equal(a.stats.stepTriangles, 0); assert.equal(a.stats.unclassified, 0);
  const side = (s: typeof a, u: number) => [...s.u.keys()].filter(i => s.u[i] === u).map(i => `${s.v[i]}:${s.zMm[i]}`).sort();
  assert.deepEqual(side(a, GRID_Q), side(b, 0));
});

test('floor caps: the cap ring is a constraint, its triangles sit at min(cap, relief), a wall stands where the relief outside is higher, both seams agree', () => {
  // An embankment 3 m high over x 120..180 (the deck's abutments), a deck 20 m wide over y 30..60 straddling the seam
  // at x = 100 and the embankment's west foot. The street under the deck is at 0.
  const bank = (x: number, y: number) => (x > 130 ? 3 : x > 120 ? (x - 120) * 0.3 : 0) + 0.002 * y;
  const ring: Vec2[] = box(90, 30, 150, 60), z = 0;
  const capped = (x: number, y: number) => (x > 90 && x < 150 && y > 30 && y < 60 ? Math.min(z, bank(x, y)) : bank(x, y));
  const inp = (key: string, rect: Rect, caps: boolean): SurfaceBakeInput => ({ key, rect, groups, features: [], restGroup: 4, height: caps ? capped : bank, levelZ: [0.03, 0.14], ...(caps ? { relief: bank, caps: [{ ring, z }] } : {}) });
  const a = bakeSurface(inp('0_0', A, true), LOD0_OPTIONS), b = bakeSurface(inp('1_0', B, true), LOD0_OPTIONS);
  assert.ok(b.stats.capTris > 0);
  assert.equal(b.stats.failedEdges.length, 0);
  // Inside the ring every vertex is at the cap (+ the land lift); the wall: step triangles on the ring at x = 150 and
  // where the bank rises (x > 120), none at the west end (x = 90) where the relief is not above the cap.
  const zIn: number[] = [];
  for (let i = 0; i < b.u.length; i++) { const x = 100 + (b.u[i] / GRID_Q) * 100, y = (b.v[i] / GRID_Q) * 100; if (x > 91 && x < 149 && y > 31 && y < 59) zIn.push(b.zMm[i]); }
  assert.ok(zIn.length > 0 && zIn.every(v => v === 30), `inside ${[...new Set(zIn)].slice(0, 5)}`);
  assert.ok(b.steps.length > 0);
  // Seams: the two cells' vertices on x = 100 match (positions and heights).
  const seam = (s: typeof a, u: number) => { const o: string[] = []; for (let i = 0; i < s.u.length; i++) if (s.u[i] === u) o.push(`${s.v[i]}:${s.zMm[i]}`); return [...new Set(o)].sort(); };
  assert.deepEqual(seam(a, GRID_Q), seam(b, 0));
  // No caps: the bake is the one without the option.
  const plain = bakeSurface(inp('1_0', B, false), LOD0_OPTIONS), none = bakeSurface({ ...inp('1_0', B, false), caps: [] }, LOD0_OPTIONS);
  assert.deepEqual([...none.zMm], [...plain.zMm]);
  assert.deepEqual([...none.tris], [...plain.tris]);
});

test('G2c level regions: a cut strip breaks the mesh at its walls, each side on its own surface, no strip drawn, seams agree; none: byte-identical', () => {
  // A cut 6 m wide along y = 50 from x = 60 to 160, its floor 4 m under the land (which slopes gently); it crosses the seam.
  const land = (x: number, y: number) => 0.01 * x + 0.002 * y;
  const inStrip = (x: number, y: number) => x >= 60 && x <= 160 && y >= 47 && y <= 53;
  const floor = (x: number) => land(x, 50) - 4;
  const surf = (x: number, y: number) => (inStrip(x, y) ? floor(x) : land(x, y));
  const ring: Vec2[] = box(60, 47, 160, 53);
  const inp = (key: string, rect: Rect, regions: boolean): SurfaceBakeInput => ({ key, rect, groups, features: [], restGroup: 4, height: surf, levelZ: [0.03, 0.14], ...(regions ? { relief: land, regions: [{ ring, z: (x: number) => floor(x) }] } : {}) });
  const a = bakeSurface(inp('0_0', A, true), LOD0_OPTIONS), b = bakeSurface(inp('1_0', B, true), LOD0_OPTIONS);
  for (const s of [a, b]) {
    assert.equal(s.stats.failedEdges.length, 0);
    assert.ok(s.stats.capTris > 0, 'the strip has its own triangles');
    assert.equal(s.stats.stepTriangles, 0, 'no strip: the worker draws the walls');
    // Every vertex stands on its own side's surface: on the wall line one copy at the floor, one at the land.
    const x0 = s.rect[0];
    const onWall = new Map<string, number[]>();
    for (let i = 0; i < s.u.length; i++) {
      const x = x0 + (s.u[i] / GRID_Q) * 100, y = (s.v[i] / GRID_Q) * 100, z = s.zMm[i] / 1000 - 0.03;
      const nearWall = ((Math.abs(y - 47) < 0.02 || Math.abs(y - 53) < 0.02) && x > 59.98 && x < 160.02) || ((Math.abs(x - 60) < 0.02 || Math.abs(x - 160) < 0.02) && y > 46.98 && y < 53.02);
      if (nearWall) { const k = `${s.u[i]},${s.v[i]}`; onWall.set(k, [...(onWall.get(k) ?? []), z]); continue; }
      const want = inStrip(x, y) ? floor(x) : land(x, y);
      assert.ok(Math.abs(z - want) < 0.005, `vertex at ${x.toFixed(2)},${y.toFixed(2)}: ${z.toFixed(3)} want ${want.toFixed(3)}`);
    }
    assert.ok(onWall.size > 0 && [...onWall.values()].every(zs => zs.length === 2 && Math.abs(Math.abs(zs[0] - zs[1]) - 4) < 0.05), `two copies on each wall vertex, 4 m apart: ${JSON.stringify([...onWall.values()].find(zs => !(zs.length === 2 && Math.abs(Math.abs(zs[0] - zs[1]) - 4) < 0.05)))}`);
    // The relief error: within the tolerance everywhere (the jump is on the constraint, not inside a triangle).
    assert.ok(s.stats.errMax <= 45, `errMax ${s.stats.errMax}`);
  }
  const seam = (s: typeof a, u: number) => { const o: string[] = []; for (let i = 0; i < s.u.length; i++) if (s.u[i] === u) o.push(`${s.v[i]}:${s.zMm[i]}:${s.oct[2 * i]}:${s.oct[2 * i + 1]}`); return [...new Set(o)].sort(); };
  assert.deepEqual(seam(a, GRID_Q), seam(b, 0));
  // Without regions: as the bake before G2c.
  const plain = bakeSurface(inp('1_0', B, false), LOD0_OPTIONS), none = bakeSurface({ ...inp('1_0', B, false), regions: [] }, LOD0_OPTIONS);
  assert.deepEqual([...none.zMm], [...plain.zMm]);
  assert.deepEqual([...none.tris], [...plain.tris]);
});

test('LOD 1 with a floor cap: the capped triangles stand at the cap (their own copies), the abutment wall stands', () => {
  const bank = (x: number, y: number) => (x > 130 ? 3 : x > 120 ? (x - 120) * 0.3 : 0) + 0.002 * y;
  const ring: Vec2[] = box(110, 30, 150, 60), z = -1;
  const capped = (x: number, y: number) => (x > 110 && x < 150 && y > 30 && y < 60 ? Math.min(z, bank(x, y)) : bank(x, y));
  const b = bakeSurface({ key: '1_0', rect: B, groups, features: [], restGroup: 4, height: capped, relief: bank, caps: [{ ring, z }], levelZ: [0.03] }, LOD1_OPTIONS);
  let inside = 0;
  for (let i = 0; i < b.u.length; i++) { const x = 100 + (b.u[i] / GRID_Q) * 100, y = (b.v[i] / GRID_Q) * 100; if (x > 111 && x < 149 && y > 31 && y < 59) { inside++; assert.equal(b.zMm[i], -970, `${x},${y}`); } }
  assert.ok(inside > 0);
  assert.ok(b.stats.stepTriangles > 0, 'the abutment wall');
});

test('LOD 1: open water keeps its exact outline (the simplification moved the shore and cracked the land beside it)', () => {
  // A pond across the west side whose south shore zigzags 0.2 m (under simplifyM): every shore vertex stays a vertex
  // (before, 20 of them were simplified away).
  const shore: Vec2[] = [];
  for (let x = 20; x <= 60; x += 2) shore.push([x, 30 + (x % 4 === 0 ? 0 : 0.2)]);
  const pond: PartitionFeature = { group: 0, id: 'pond', rings: [[[-10, 30], ...shore, [60, 50], [-10, 50]]] };
  const b = bakeSurface({ key: '0_0', rect: A, groups, features: [pond], restGroup: 4, height, levelZ: [0.03] }, LOD1_OPTIONS);
  const at = new Set([...b.u.keys()].map(i => `${Math.round((b.u[i] / GRID_Q) * 100 * 100)},${Math.round((b.v[i] / GRID_Q) * 100 * 100)}`));
  for (const [x, y] of shore) assert.ok(at.has(`${Math.round(x * 100)},${Math.round(y * 100)}`), `shore vertex ${x},${y}`);
  assert.ok(Math.abs(b.stats.closureM2) < 0.01);
  assert.equal(b.stats.simplifiedAway, 0);
});
