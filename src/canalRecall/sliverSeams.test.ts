import assert from 'node:assert/strict';
import { test } from 'node:test';
import { SLIVER_MAX_M, SeamIndex, partyShare, sliverSeams, type SeamEdge, type SeamOwner } from './sliverSeams.js';
import { gapNear, partyWallGaps, sharedRuns, sliceAt, slitAt, type XY, heightAtCorner } from './partyWallGaps.js';

// Edges of a CCW rectangle (outward normal on the right of travel, as threeBuildingMesh.ts ringEdges lays them out).
const rect = (x0: number, y0: number, x1: number, y1: number): SeamEdge[] => {
  const p: XY[] = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
  return p.map((a, i) => {
    const b = p[(i + 1) % 4], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
    return { x0: a[0], y0: a[1], x1: b[0], y1: b[1], len, nx: dy / len, ny: -dx / len, hole: false };
  });
};
const owner = (id: string, edges: SeamEdge[], top = 12, draws?: boolean): SeamOwner => ({ id, edges, base: 0, top, ...(draws === undefined ? {} : { draws }) });

test('a 22 cm slit between two row houses gets a strip at each mouth, drawn by one of the pair', () => {
  // db01db2e-like: house A 0..6 m, house B from 6.22 m, both 10 m deep; the street is y = 0.
  const a = owner('NL.IMBAG.Pand.0363100012160871', rect(0, 0, 6, 10)), b = owner('NL.IMBAG.Pand.0363100012233589', rect(6.22, 0, 12, 10), 15);
  const index = new SeamIndex([a, b]);
  const fromA = sliverSeams(a, index), fromB = sliverSeams(b, index);
  assert.equal(fromA.length + fromB.length, 2, 'one strip per mouth, once');
  const strips = fromA.length ? fromA : fromB;
  for (const s of strips) {
    assert.ok(Math.abs(s.e.len - 0.22) < 1e-6, `spans the slit (${s.e.len})`);
    assert.equal(s.z0, 0); assert.equal(s.z1, 12, 'up to the lower top');
    // flush with the two fronts or backs, facing out of the slit
    const y = s.e.y0;
    assert.ok(Math.abs(y) < 1e-6 || Math.abs(y - 10) < 1e-6, `at a mouth (${y})`);
    assert.equal(s.e.ny, y < 5 ? -1 : 1, 'faces the street at the front, the yard at the back');
    // right of travel is outward
    assert.ok(Math.abs((s.e.y1 - s.e.y0) / s.e.len - s.e.nx) < 1e-9 && Math.abs(-(s.e.x1 - s.e.x0) / s.e.len - s.e.ny) < 1e-9);
  }
});

test('the other house draws when the lower id cannot (no plain wall)', () => {
  const a = owner('A', rect(0, 0, 6, 10), 12, false), b = owner('B', rect(6.2, 0, 12, 10));
  const index = new SeamIndex([a, b]);
  assert.equal(sliverSeams(b, index).length, 2);
});

test('touching houses, a real alley, and a corner touch draw nothing', () => {
  for (const gap of [0, 0.01, SLIVER_MAX_M + 0.05, 1.2]) {
    const a = owner('A', rect(0, 0, 6, 10)), b = owner('B', rect(6 + gap, 0, 12, 10));
    assert.equal(sliverSeams(a, new SeamIndex([a, b])).length, 0, `gap ${gap}`);
  }
  const a = owner('A', rect(0, 0, 6, 10)), c = owner('C', rect(6.2, 9, 12, 20));
  assert.equal(sliverSeams(a, new SeamIndex([a, c])).length, 0, 'a 1 m overlap is not a party wall');
});

test('party-wall audit: the slit is a gap before the strip and closed after it', () => {
  // Two boxes as triangle soups (walls only), 0.22 m apart.
  const box = (x0: number, x1: number, h: number) => {
    const P: number[] = [], T: number[] = [];
    for (const e of rect(x0, 0, x1, 10)) { const v = P.length / 3; P.push(e.x0, e.y0, 0, e.x1, e.y1, 0, e.x1, e.y1, h, e.x0, e.y0, h); T.push(v, v + 1, v + 2, v, v + 2, v + 3); }
    return { P, T };
  };
  const A = box(0, 6, 12), B = box(6.22, 12, 15);
  const rings: XY[][] = [[[0, 0], [6, 0], [6, 10], [0, 10], [0, 0]], [[6.22, 0], [12, 0], [12, 10], [6.22, 10], [6.22, 0]]];
  const runs = sharedRuns(rings);
  assert.equal(runs.length, 1);
  assert.ok(Math.abs(runs[0].sep - 0.22) < 1e-9);
  const before = partyWallGaps(runs, (i, z) => sliceAt(i ? B.P : A.P, i ? B.T : A.T, z), () => [1.5, 5]);
  assert.ok(before.every(g => Math.abs(g.gapM - 0.22) < 1e-6), 'the slit is 22 cm');
  // add A's strips (as quads) and measure again
  const strips = sliverSeams(owner('A', rect(0, 0, 6, 10)), new SeamIndex([owner('A', rect(0, 0, 6, 10)), owner('B', rect(6.22, 0, 12, 10), 15)]));
  for (const s of strips) { const v = A.P.length / 3; A.P.push(s.e.x0, s.e.y0, s.z0, s.e.x1, s.e.y1, s.z0, s.e.x1, s.e.y1, s.z1, s.e.x0, s.e.y0, s.z1); A.T.push(v, v + 1, v + 2, v, v + 2, v + 3); }
  const after = partyWallGaps(runs, (i, z) => sliceAt(i ? B.P : A.P, i ? B.T : A.T, z), () => [1.5, 5]);
  assert.ok(after.every(g => g.gapM < 0.01), `closed (${after.map(g => g.gapM.toFixed(3))})`);
  assert.equal(gapNear([], [[0, 0, 1, 0]], [0, 0]), Infinity, 'nothing drawn there is not judged');
});

// Named regression (coplanar-surfaces gate, tiles 8412/5382 pand 0363100012084140 and 8413/5383 pand 0363100012099406):
// neighbours stacked on one footprint each pushed the same strip, and two neighbours in a row along one slit pushed a
// back-to-back pair where one hands over to the next; coplanar copies z-fought.
test('stacked neighbours share one strip per mouth; a hand-over between two neighbours along the slit draws none', () => {
  const a = owner('A', rect(0, 0, 6, 10));
  const stacked = [owner('B1', rect(6.2, 0, 12, 10), 9), owner('B2', rect(6.2, 0, 12, 10), 15)];
  const s1 = sliverSeams(a, new SeamIndex([a, ...stacked]));
  assert.equal(s1.length, 2, 'one strip at each mouth');
  assert.ok(s1.every(s => s.z1 === 12), 'over the union of the heights, capped at the lower top');
  const row = [owner('C1', rect(6.2, 0, 12, 5)), owner('C2', rect(6.2, 5, 12, 10))];
  const s2 = sliverSeams(a, new SeamIndex([a, ...row]));
  assert.deepEqual(s2.map(s => s.e.y0).sort((p, q) => p - q), [0, 10], 'only the two mouths, nothing at y = 5');
});

// Two slits in three stayed open because one end was under 2 cm or the outlines crossed there (centre tile 8414/5384,
// 2026-12-22: 188 slits seen from outside, 91 tapering and 21 crossing; e.g. 0363100012177010 | 0363100012177016).
test('a tapering slit is closed at its wide mouth; its touching or crossing end needs nothing', () => {
  const quad = (p: XY[]): SeamEdge[] => p.map((a, i) => { const b = p[(i + 1) % p.length], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy); return { x0: a[0], y0: a[1], x1: b[0], y1: b[1], len, nx: dy / len, ny: -dx / len, hole: false }; });
  for (const far of [6.01, 5.9]) {
    const a = owner('A', rect(0, 0, 6, 10)), b = owner('B', quad([[6.12, 0], [12, 0], [12, 10], [far, 10]]));
    const strips = sliverSeams(a, new SeamIndex([a, b]));
    assert.deepEqual(strips.map(s => [Math.round(s.e.y0), Math.round(s.gapM * 100)]), [[0, 12]], `far end at ${far}`);
  }
});

test('slitAt sees an open slit from the street, not a closed one, nor a run end inside a block', () => {
  const cut = (edges: SeamEdge[]) => edges.map(e => [e.x0, e.y0, e.x1, e.y1] as const);
  const ring = (x0: number, y0: number, x1: number, y1: number): XY[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]];
  const rings = [ring(0, 0, 6, 10), ring(6.3, 0, 12, 10)], [run] = sharedRuns(rings), walls = [...cut(rect(0, 0, 6, 10)), ...cut(rect(6.3, 0, 12, 10))];
  assert.ok(Math.abs(slitAt(run, 0, walls, rings) - 0.3) < 0.05, 'open: about its 30 cm');
  assert.equal(slitAt(run, 0, [...walls, [6, 0, 6.3, 0], [6, 10, 6.3, 10]], rings), 0, 'closed by a strip');
  // Houses that touch draw no party wall; a third house stands across the run's end.
  const block = [ring(0, 0, 6, 10), ring(6, 0, 12, 10), ring(0, -8, 12, 0)], [inner] = sharedRuns(block);
  const outer = [[0, 0, 0, 10], [12, 0, 12, 10], [0, 10, 12, 10]] as const;
  assert.equal(slitAt(inner, 0, outer, block) + slitAt(inner, 1, outer, block), 0, 'nobody stands inside the third house');
});

test('three buildings along one slit: no strip where one pair hands over to the next', () => {
  // A long front (top) with two neighbours 5 cm below it that touch each other: the slit runs on behind both.
  const ring = (id: string, x0: number, y0: number, x1: number, y1: number, top: number): SeamOwner => {
    const p = [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
    return { id, base: 0, top, edges: p.map(([a, b], i) => { const [c, d] = p[(i + 1) % 4], len = Math.hypot(c - a, d - b); return { x0: a, y0: b, x1: c, y1: d, len, nx: (d - b) / len, ny: -(c - a) / len, hole: false }; }) };
  };
  const long = ring('b-long', 0, 0, 20, 10, 9), left = ring('a-left', 0, -8.05, 10, -0.05, 9), right = ring('c-right', 10, -8.05, 20, -0.05, 6);
  const index = new SeamIndex([long, left, right]), all = [long, left, right].flatMap(o => sliverSeams(o, index));
  const at = (x: number) => all.filter(s => Math.abs(s.e.x0 - x) < 0.02 && Math.abs(s.e.x1 - x) < 0.02);
  assert.equal(at(0).length, 1);
  assert.equal(at(20).length, 1);
  assert.deepEqual(at(10).map(s => [s.z0, s.z1]), [[6, 9]], 'only above the lower neighbour');
});

test('above a low wing the corner is open air: the height there is the wing\'s, not the building\'s', () => {
  const box = (x0: number, x1: number): [number, number][] => [[x0, 0], [x1, 0], [x1, 8], [x0, 8]];
  const parts = [{ heightM: 15, rings: [box(5, 20)] }, { heightM: 5.4, rings: [box(0, 5)] }];
  assert.equal(heightAtCorner(parts, [0, 0]), 5.4);
  assert.equal(heightAtCorner(parts, [20, 0]), 15);
  assert.equal(heightAtCorner(parts, [5, 0]), 5.4);
  assert.equal(heightAtCorner(parts, [40, 0]), null);
});

test('partyShare: how much of a wall a tall enough neighbour stands against', () => {
  const a = owner('a', rect(0, 0, 6, 10)), b = owner('b', rect(6, 3, 12, 10), 8), east = a.edges.find(e => e.nx > 0.9)!;
  const index = new SeamIndex([a, b]);
  assert.ok(Math.abs(partyShare(east, 'a', index, 6) - 0.7) < 1e-6);
  assert.equal(partyShare(east, 'a', index, 9), 0, 'too low a neighbour');
  assert.equal(partyShare(a.edges.find(e => e.nx < -0.9)!, 'a', index, 6), 0, 'the open side');
});
