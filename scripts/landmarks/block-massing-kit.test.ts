import {test} from 'node:test';
import assert from 'node:assert/strict';
import {blockFaces, cleanRing, coveredBy, faceBuried, faceOf, gridOpenings, mergeShortEdges, roofLevelBlocks, shaveSpikes, simplifyRing, solidBar, straightenRing, type Block, type ShellSurface} from './block-massing-kit';
import {Acc} from './tier-kit';

const rect = (x0: number, x1: number, z0: number, z1: number): [number, number][] => [[x0, z0], [x1, z0], [x1, z1], [x0, z1]];

test('gridOpenings divides the face into whole bays between its margins', () => {
  const ops = gridOpenings(20, {bay: 2.1, pier: 0.4, rows: [[1, 2], [3, 4]], depth: 0.3, margin: 0.5});
  const n = Math.round(19 / 2.1);
  assert.equal(ops.length, 2 * n);
  const bay = 19 / n;
  const row = ops.filter(o => o.y0 === 1);
  assert.ok(Math.abs(row[0].t0 - (0.5 + 0.2)) < 1e-9);
  assert.ok(Math.abs(row.at(-1)!.t1 - (20 - 0.5 - 0.2)) < 1e-9);
  for (const o of row) assert.ok(Math.abs(o.t1 - o.t0 - (bay - 0.4)) < 1e-9);
  assert.deepEqual(gridOpenings(0.5, {bay: 2, pier: 0.4, rows: [[0, 1]], depth: 0.2, margin: 0.2}), []);
});

test('faces run counter-clockwise with outward normals; holes face into the hole', () => {
  const bl: Block = {id: 'a', ring: rect(0, 10, 0, 10), base: 0, top: 5, holes: [rect(4, 6, 4, 6)]};
  const faces = blockFaces(bl);
  assert.equal(faces.length, 8);
  for (const {face, hole} of faces) {
    const mid = face.P(face.L / 2, 1, 0.5);
    const inHole = mid[0] > 4 && mid[0] < 6 && mid[2] > 4 && mid[2] < 6;
    const outside = mid[0] < 0 || mid[0] > 10 || mid[2] < 0 || mid[2] > 10;
    assert.ok(hole ? inHole : outside, `face normal points ${hole ? 'into the hole' : 'out'}`);
  }
});

test('openings in front of a neighbouring block are covered; a wall fully inside one is buried', () => {
  const tall: Block = {id: 'tall', ring: rect(0, 10, 0, 10), base: 0, top: 30};
  const low: Block = {id: 'low', ring: rect(10, 20, 0, 10), base: 0, top: 8};
  // east face of the tall block (x = 10): a -> b with the ring counter-clockwise in (x, z)
  const east = blockFaces(tall).map(f => f.face).find(f => f.n[0] > 0.9)!;
  assert.equal(coveredBy([tall, low], tall, east, {t0: 2, t1: 4, y0: 1, y1: 3}), true);
  assert.equal(coveredBy([tall, low], tall, east, {t0: 2, t1: 4, y0: 10, y1: 12}), false);
  assert.equal(faceBuried([tall, low], tall, east), false);
  const west = blockFaces(low).map(f => f.face).find(f => f.n[0] < -0.9)!;
  assert.equal(faceBuried([tall, low], low, west), true);
  assert.ok(Math.abs(faceOf([0, 0], [3, 4]).L - 5) < 1e-12);
});

test('ring tidying: clean drops near-duplicates, simplify keeps corners, mergeShortEdges removes 1 m steps, straighten drops shallow turns', () => {
  assert.deepEqual(cleanRing([[0, 0, 9], [0.1, 0, 9], [10, 0], [10, 10], [0, 10], [0.05, 0.05]]), [[0, 0], [10, 0], [10, 10], [0, 10]]);
  const noisy: [number, number][] = [[0, 0], [5, 0.2], [10, 0], [10, 10], [5, 9.9], [0, 10]];
  assert.equal(simplifyRing(noisy, 0.5).length, 4);
  assert.equal(simplifyRing(noisy, 0.05).length, 6);
  // a 0.8 m step in a 20 m front collapses; the four corners stay
  const stepped: [number, number][] = [[0, 0], [10, 0], [10, 0.8], [20, 0.8], [20, 10], [0, 10]];
  const merged = mergeShortEdges(stepped, 1.4);
  assert.equal(merged.length, 4);
  for (const p of merged) assert.ok(stepped.some(q => Math.hypot(p[0] - q[0], p[1] - q[1]) < 0.01) || Math.abs(p[0] - 10) < 0.01);
  // a 2 degree kink is dropped, a 30 degree one kept
  const kink = (deg: number): [number, number][] => [[0, 0], [10, 0], [20, 10 * Math.tan(deg * Math.PI / 180)], [20, 20], [0, 20]];
  assert.equal(straightenRing(kink(2)).length, 4);
  assert.equal(straightenRing(kink(30)).length, 5);
  assert.equal(mergeShortEdges([[0, 0], [1, 0], [1, 1], [0, 1]], 5).length, 4, 'never below four vertices');
});

test('solidBar is a closed box: every edge is shared by exactly two triangles', () => {
  const tris: number[][][] = [];
  const acc = {tri: (_c: unknown, a: number[], b: number[], c: number[]) => { tris.push([a, b, c]); }} as unknown as Acc;
  solidBar(acc, 'frame', faceOf([10, 0], [0, 0]), 1, 2, 0, 1, -0.3, -0.2);
  assert.equal(tris.length, 12);
  const key = (p: number[]) => p.map(v => v.toFixed(4)).join(',');
  const edges = new Map<string, number>();
  for (const t of tris) for (let i = 0; i < 3; i++) { const e = [key(t[i]), key(t[(i + 1) % 3])].sort().join('|'); edges.set(e, (edges.get(e) ?? 0) + 1); }
  for (const n of edges.values()) assert.equal(n, 2);
});

test('roofLevelBlocks: one block per roof level, same-level surfaces unioned, courtyards kept, neighbours share edges', () => {
  const roofAt = (x0: number, x1: number, z0: number, z1: number, y: number | [number, number]): ShellSurface => {
    const [ya, yb] = typeof y === 'number' ? [y, y] : y;
    return {type: 'RoofSurface', rings: [[[x0, ya, z0], [x1, ya, z0], [x1, yb, z1], [x0, yb, z1]]]};
  };
  const surfaces: ShellSurface[] = [
    {type: 'WallSurface', rings: [[[0, 0, 0], [10, 0, 0], [10, 12, 0], [0, 12, 0]]]},
    // a 12 m ring of four strips round a 4 x 4 courtyard (one strip slightly sloped: 11.8 .. 12.2 m)
    roofAt(0, 10, 0, 3, 12), roofAt(0, 10, 7, 10, [11.8, 12.2]), roofAt(0, 3, 3, 7, 12.1), roofAt(7, 10, 3, 7, 12),
    // a 30 m tower beside it, sharing the x = 10 edge
    roofAt(10, 16, 0, 10, 30),
  ];
  const blocks = roofLevelBlocks(surfaces);
  assert.equal(blocks.length, 2);
  const [low, tower] = blocks;
  assert.ok(Math.abs(low.top - 12) < 0.11 && tower.top === 30);
  assert.equal(low.holes?.length, 1, 'the courtyard is a hole');
  const area = (r: [number, number][]) => Math.abs(r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2);
  assert.ok(Math.abs(area(low.ring) - 100) < 1e-6 && Math.abs(area(low.holes![0]) - 16) < 1e-6);
  assert.equal(low.ring.length, 4, 'collinear vertices of the unioned strips are dropped');
  // the low block's east wall stands inside the tower: buried; the tower's west wall is not
  const lowEast = blockFaces(low).map(f => f.face).find(f => f.n[0] > 0.9)!;
  assert.equal(faceBuried(blocks, low, lowEast), true);
  const towerWest = blockFaces(tower).map(f => f.face).find(f => f.n[0] < -0.9)!;
  assert.equal(faceBuried(blocks, tower, towerWest), false);
  assert.equal(coveredBy(blocks, tower, towerWest, {t0: 2, t1: 4, y0: 1, y1: 3}), true);
  assert.deepEqual(roofLevelBlocks([]), []);
  // snap: a lower level whose outline runs 0.2 m into a taller one's wall is moved onto it (no sliver in front of the wall)
  const gapped = [roofAt(0, 10.2, 0, 10, 12), roofAt(10, 16, 0, 10, 30)];
  const [lowS] = roofLevelBlocks(gapped, {snap: 0.3});
  assert.ok(Math.max(...lowS.ring.map(p => p[0])) === 10, 'the low block ends on the tower wall');
  const [lowN] = roofLevelBlocks(gapped);
  assert.ok(Math.abs(Math.max(...lowN.ring.map(p => p[0])) - 10.2) < 1e-9, 'no snap by default');
});

test('shaveSpikes cuts a thin wedge off a ring and keeps real bays; roofLevelBlocks shave is off by default', () => {
  // a 20 x 10 block with a 25 m wedge, 0.9 m wide at its mouth, running out of its east side (stadsloket L9-0)
  const wedge: [number, number][] = [[0, 0], [20, 0], [20, 4], [45, 4.4], [45.05, 4.5], [20, 4.9], [20, 10], [0, 10]];
  const shaved = shaveSpikes(wedge, 1);
  assert.equal(shaved.length, 6);
  assert.ok(Math.max(...shaved.map(p => p[0])) === 20, 'the wedge is gone');
  // a 1 m deep, 3 m wide bay window is not a spike: its mouth is wider than the shave width
  const bay: [number, number][] = [[0, 0], [20, 0], [20, 4], [21, 4], [21, 7], [20, 7], [20, 10], [0, 10]];
  assert.deepEqual(shaveSpikes(bay, 1), bay);
  // a notch (inward lobe) is never cut
  const notch: [number, number][] = [[0, 0], [20, 0], [20, 4], [5, 4.3], [20, 4.6], [20, 10], [0, 10]];
  assert.deepEqual(shaveSpikes(notch, 1), notch);
  assert.deepEqual(shaveSpikes(wedge, 0), wedge);
  const roofAt = (ring: [number, number][], h: number): ShellSurface => ({type: 'RoofSurface', rings: [ring.map(([x, z]) => [x, h, z])]});
  const [plain] = roofLevelBlocks([roofAt(wedge, 12)]);
  assert.ok(Math.max(...plain.ring.map(p => p[0])) > 44, 'shave is off by default');
  const [cut] = roofLevelBlocks([roofAt(wedge, 12)], {shave: 1});
  assert.ok(Math.max(...cut.ring.map(p => p[0])) === 20);
});
