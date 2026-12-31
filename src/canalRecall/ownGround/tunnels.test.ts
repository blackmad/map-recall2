// Tunnel cuts (tunnels.ts): wall detection, ramps from portals, slots through embankments, the surface overlay and
// the cut's meshes, on synthetic relief.
import test from 'node:test';
import assert from 'node:assert/strict';
import { GroundField, type LocalToRd } from './heightField';
import { GroundSurface, type Vec2 } from './surface';
import { BANK_GAP_STATIONS, BANK_SPAN_SCALE, MIN_RISE_M, WALL_REACH_MOTOR_M, bridgeBankGaps, clipMeshAtCuts, cutMeshes, cutMouths, onBank, type SideScan, cutRelief, mergeNeighbours, insideCut, locateCut, planCuts, scanSide, slotCut, splitAtCrossings, tunnelRuns, findPortals, parallelRuns, wallsToDecks, FOOT_SIDE_M, type Cut, type CutWay, planCutsSteps } from './tunnels';
import { refineMesh } from './drape';
import { buildCell } from './groundCell';

const IDENTITY: LocalToRd = { cx: 0, cy: 0, r: 1, a: [0, 1, 0, 0, 0, 0], b: [0, 0, 1, 0, 0, 0] };
/** A 2 m field over [-200, 200]² from `h`, as the relief extract samples it. */
function field(h: (x: number, y: number) => number): GroundField {
  const step = 2, tile = 100, n = tile / step, f = new GroundField(step, tile);
  for (let ty = -2; ty < 2; ty++) for (let tx = -2; tx < 2; tx++) {
    const d = new Float32Array(n * n);
    for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) d[j * n + i] = h(tx * tile + (i + 0.5) * step, ty * tile + (j + 0.5) * step);
    f.addTile(tx, ty, d);
  }
  return f;
}
const smooth = (t: number) => (t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t));
const way = (id: number, tags: Record<string, string>, points: Vec2[], half = 3.5): CutWay => ({ id, tags, points, half, tunnel: !!tags.tunnel });

test('scanSide finds a smeared vertical wall, its top and its half-height line', () => {
  // Floor 0 out to 5 m, a wall smeared over 5..7 m up to 4 m.
  const g = (t: number) => 4 * smooth((t - 5) / 2);
  const s = scanSide(g, 0, 3, () => false)!;
  assert.ok(s && s.wall, 'a wall');
  assert.ok(Math.abs(s.reach - 6) < 0.6, `at the half-height line (${s.reach})`);
  assert.ok(Math.abs(s.rim - 4) < 0.1 && Math.abs(s.depth - 4) < 0.1, `rim ${s.rim}`);
});

test('scanSide: flat land, a far-off dike and a long bank are no wall; a sunken neighbour road is shared', () => {
  assert.equal(scanSide(() => 0.1, 0, 3, () => false), null, 'flat');
  assert.equal(scanSide(t => 3 * smooth((t - 15) / 2), 0, 3, () => false), null, 'a dike 15 m off');
  assert.equal(scanSide(t => 3 * smooth((t - 4) / 16), 0, 3, () => false), null, 'a 1:5 bank');
  const shared = scanSide(t => (t > 12 ? 4 : 0), 0, 3, t => Math.abs(t - 8) < 0.3)!;
  assert.ok(shared && !shared.wall && Math.abs(shared.reach - 8) < 0.6, 'the other carriageway at 8 m on the floor');
});

// A motor ramp along +y into a portal at y = 100: the road sinks from 0 at y = 0 to −5 at the portal between walls at
// x = ±6; past the portal the ground over the tunnel is at 0 (a plaza).
const rampRelief = (x: number, y: number): number => {
  if (y >= 100) return 0;
  const depth = 5 * Math.max(0, Math.min(1, y / 100));
  return -depth * (1 - smooth((Math.abs(x) - 5.5) / 1.5));
};

test('planCuts: a motor ramp into a portal gets walls both sides and a portal, the ground over the tunnel stays', () => {
  const ways = [
    way(1, { highway: 'trunk', oneway: 'yes' }, [[0, -20], [0, 100]]),
    way(2, { highway: 'trunk', oneway: 'yes', tunnel: 'yes', layer: '-1' }, [[0, 100], [0, 300]]),
  ];
  const surface = new GroundSurface(field(rampRelief), IDENTITY, 0);
  const cuts = planCuts(ways, surface.relief, () => true);
  const ramp = cuts.find(c => c.kind === 'ramp')!;
  assert.ok(ramp, `a ramp (${cuts.map(c => c.id).join(', ')})`);
  assert.equal(ramp.motor, true);
  const mid = ramp.x.length >> 1;
  assert.ok(ramp.wallL[mid] && ramp.wallR[mid], 'walls both sides');
  assert.ok(Math.abs(ramp.left[mid] - 6) < 1 && Math.abs(ramp.right[mid] - 6) < 1, `walls at ±6 m (${ramp.left[mid]}, ${ramp.right[mid]})`);
  assert.equal(ramp.portals.length, 1, 'one portal');
  const p = ramp.portals[0];
  assert.ok(Math.abs(ramp.y[p.at] - 100) < 3 && p.dir[1] > 0.9 && Math.abs(p.top) < 0.3, `portal at the roof, facing in (${ramp.y[p.at]}, top ${p.top})`);
  for (const c of cuts) surface.addCut(c);
  // In the strip: the riding floor; the relief there is the wall top (the land is cut by the mask).
  assert.ok(Math.abs(surface.height(0, 80) - rampRelief(0, 80)) < 0.3, `floor ${surface.height(0, 80)}`);
  assert.ok(Math.abs(surface.ground(3, 80) - 0) < 0.3, 'lid at the wall top');
  // Behind the wall the DTM's smear is lifted to the wall top.
  assert.ok(surface.ground(6.5, 80) > -0.3, `behind the wall ${surface.ground(6.5, 80)} (relief ${surface.relief(6.5, 80)})`);
  // Over the tunnel past the lid, and far off, the relief is untouched.
  for (const [x, y] of [[0, 120], [0, 200], [30, 50]] as Vec2[]) assert.equal(surface.ground(x, y), surface.relief(x, y), `untouched at ${x},${y}`);
  const m = cutMeshes(ramp, () => true);
  assert.ok(m.walled > 0 && m.portals === 1 && m.floor.indices.length > 0, 'walls, a portal and a floor are drawn');
});

test('planCuts: a road at grade into a tunnel under a flat plaza gets no cut', () => {
  const ways = [
    way(1, { highway: 'trunk' }, [[0, -20], [0, 100]]),
    way(2, { highway: 'trunk', tunnel: 'yes', layer: '-1' }, [[0, 100], [0, 300]]),
  ];
  assert.deepEqual(planCuts(ways, () => 0, () => true), []);
});

test('a slot through a rail embankment: the floor is the line between the portals, the ride does not climb', () => {
  // A cycle tunnel along +x from x = -20 to 20 under an embankment 4 m high (|x| < 15, smeared over 5 m).
  const relief = (x: number) => 4 * (1 - smooth((Math.abs(x) - 15) / 5));
  const ways = [
    way(10, { highway: 'cycleway' }, [[-60, 0], [-20, 0]], 1.1),
    way(11, { highway: 'cycleway', tunnel: 'yes', layer: '-1' }, [[-20, 0], [20, 0]], 1.1),
    way(12, { highway: 'cycleway' }, [[20, 0], [60, 0]], 1.1),
  ];
  const runs = tunnelRuns(ways);
  assert.equal(runs.length, 1);
  assert.deepEqual(runs[0].ends, [true, true]);
  const slot = slotCut(runs[0], (x) => relief(x))!;
  assert.ok(slot && slot.kind === 'slot' && !slot.motor, 'a slot');
  const surface = new GroundSurface(field(x => relief(x)), IDENTITY, 0);
  surface.addCut(slot);
  for (let x = -40; x <= 40; x += 1) assert.ok(surface.height(x, 0) < 0.6, `no climb at x = ${x}: ${surface.height(x, 0)}`);
  assert.ok(Math.abs(surface.ground(0, 0) - 4) < 0.2, 'the embankment stays over the slot (its land is cut by the mask)');
  // A motor tunnel is never a slot; nor is a long one.
  assert.equal(slotCut({ ...runs[0], ways: [way(11, { highway: 'trunk', tunnel: 'yes' }, runs[0].points)] }, x => relief(x)), null);
});

test('findPortals: tunnel ends at an open road', () => {
  const ways = [way(1, { highway: 'primary' }, [[0, 0], [0, 50]]), way(2, { highway: 'primary', tunnel: 'yes' }, [[0, 50], [0, 90]]), way(3, { highway: 'primary', tunnel: 'yes' }, [[5, 0], [5, 40]])];
  const p = findPortals(ways);
  assert.equal(p.length, 1);
  assert.deepEqual(p[0].at, [0, 50]);
  assert.ok(p[0].dir[1] > 0.99, 'facing into the tunnel');
});

test('splitAtCrossings: a street at grade over a ramp breaks the strip and marks the ends under it', () => {
  const surface = new GroundSurface(field(rampRelief), IDENTITY, 0);
  const ramp = planCuts([way(1, { highway: 'trunk' }, [[0, -20], [0, 100]]), way(2, { highway: 'trunk', tunnel: 'yes' }, [[0, 100], [0, 300]])], surface.relief, () => true)[0];
  const pieces = splitAtCrossings(ramp, [way(9, { highway: 'secondary' }, [[-30, 50], [30, 50]], 4)]);
  assert.equal(pieces.length, 2);
  assert.deepEqual(pieces[0].crossed, [false, true]);
  assert.deepEqual(pieces[1].crossed, [true, false]);
  assert.ok(pieces.every(p => p.cut.y.every(y => Math.abs(y - 50) > 4)), 'nothing left under the street');
});

test('scanSide steps past a low island the relief falls back from, to the wall behind it (motor reach)', () => {
  // A 0.5 m island at 4-8 m, the floor again to 12 m, then an 8 m wall smeared over 12-16 m.
  const g = (t: number) => (t > 4 && t < 8 ? 0.5 : 0) + 8 * smooth((t - 12) / 4);
  const s = scanSide(g, 0, 3.3, null, MIN_RISE_M, WALL_REACH_MOTOR_M)!;
  assert.ok(s && s.wall && s.depth > 7 && Math.abs(s.reach - 14) < 1, `the wall behind (${JSON.stringify(s)})`);
  // The low rise alone with nothing behind (a taper's end): it is the side's wall after all.
  const lone = scanSide(t => (t > 4 && t < 8 ? 0.5 : 0), 0, 3.3, null)!;
  assert.ok(lone && lone.wall && Math.abs(lone.depth - 0.5) < 0.05 && Math.abs(lone.reach - 4.5) < 1, `the low rise (${JSON.stringify(lone)})`);
});

test('mergeNeighbours: two carriageways with a median between are one trench, the median on the floor', () => {
  const mk = (id: string, x: number, f = 0): Cut => {
    const n = 11, ys = Array.from({ length: n }, (_, i) => i * 2);
    return { id, way: 1, kind: 'ramp', motor: true, x: ys.map(() => x), y: ys, s: ys, floor: ys.map(() => f), left: ys.map(() => 2), right: ys.map(() => 2), wallL: ys.map(() => 1), wallR: ys.map(() => 1), rimL: ys.map(() => 3), rimR: ys.map(() => 3), portals: [], bbox: [x - 10, -10, x + 10, 30] };
  };
  // Touching strips (the old shared-wall case).
  {
    const a = mk('a', 0), b = mk('b', 3.8);
    mergeNeighbours([a, b]);
    // Along +y the left normal points to −x: a's left wall is its outer one, its right wall faces b.
    assert.ok(a.wallL.every(Boolean) && a.wallR.every(w => !w), 'a keeps its outer wall');
    assert.ok(b.wallR.every(Boolean) && b.wallL.every(w => !w), 'b keeps its outer wall');
  }
  // A 5 m median island 1 m high between them: merged, and the relief over the median lies on the floor.
  {
    const a = mk('a', 0), b = mk('b', 9), relief = (x: number) => (x > 2 && x < 7 ? 1 : 0);
    mergeNeighbours([a, b], relief);
    assert.ok(a.wallR.every(w => !w) && b.wallL.every(w => !w), 'no wall across the median');
    assert.ok(a.gapR!.every(g => Math.abs(g - 5) < 0.6), `gap ${a.gapR}`);
    const surface = new GroundSurface(field((x, y) => relief(x) + 0 * y), IDENTITY, 0);
    surface.addCut(a); surface.addCut(b);
    for (const x of [2.5, 4.5, 6.5]) assert.ok(Math.abs(surface.ground(x, 10)) < 0.05, `median at the floor at x = ${x}: ${surface.ground(x, 10)}`);
    assert.ok(Math.abs(surface.ground(-2.5, 10) - 3) < 0.05, 'the outer side keeps its wall top behind it');
  }
  // A real berm (3 m) or a floor 2 m apart: two trenches, walls kept.
  for (const [b, relief] of [[mk('b', 9), (x: number) => (x > 2 && x < 7 ? 3 : 0)], [mk('b', 9, -2), () => 0]] as [Cut, (x: number) => number][]) {
    const a = mk('a', 0);
    mergeNeighbours([a, b], relief);
    assert.ok(a.wallR.every(Boolean) && b.wallL.every(Boolean), 'walls kept');
  }
});

test('mergeNeighbours: a road that lies lower between two cycle tunnels stays down, with no wall at the paths\' own level', () => {
  const mk = (id: string, x: number): Cut => {
    const n = 11, ys = Array.from({ length: n }, (_, i) => i * 2), on = (v: number) => ys.map(() => v);
    return { id, way: 1, kind: 'slot', motor: false, x: on(x), y: ys, s: ys, floor: on(0), left: on(2), right: on(2), wallL: on(1), wallR: on(1), rimL: on(0), rimR: on(0), portals: [], bbox: [x - 3, 0, x + 3, 20] };
  };
  const a = mk('a', 0), b = mk('b', 12), relief = (x: number) => (x > 2 && x < 10 ? -1.8 : 0);
  mergeNeighbours([a, b], relief);
  assert.ok(a.gapR!.every(g => g === 0) && a.wallR.every(w => !w) && b.wallL.every(w => !w), 'not merged, no wall over the road');
  const surface = new GroundSurface(field((x, y) => relief(x) + 0 * y), IDENTITY, 0);
  surface.addCut(a); surface.addCut(b);
  for (const x of [4, 6, 8]) assert.ok(Math.abs(surface.ground(x, 10) + 1.8) < 0.1, `the road at x = ${x}: ${surface.ground(x, 10)}`);
});

test('scanWay carries a deep ramp on through its shallow taper, and starts no cut from a shallow dip', () => {
  // The ramp sinks 0 → −5 m over y 0..100 between walls at ±6; the first 20 m are under 0.45 m deep.
  const surface = new GroundSurface(field(rampRelief), IDENTITY, 0);
  const ramp = planCuts([way(1, { highway: 'trunk' }, [[0, -20], [0, 100]]), way(2, { highway: 'trunk', tunnel: 'yes' }, [[0, 100], [0, 300]])], surface.relief, () => true)[0];
  const startY = Math.min(...ramp.y);
  assert.ok(startY < 8, `the cut reaches back into the taper (starts at y = ${startY.toFixed(1)})`);
  // A 0.3 m dip alone, 60 m long: no cut.
  const dip = (x: number, y: number) => (y > 0 && y < 60 ? -0.3 * (1 - smooth((Math.abs(x) - 5.5) / 1.5)) : 0);
  const s2 = new GroundSurface(field(dip), IDENTITY, 0);
  assert.deepEqual(planCuts([way(1, { highway: 'trunk' }, [[0, -20], [0, 100]]), way(2, { highway: 'trunk', tunnel: 'yes' }, [[0, 100], [0, 300]])], s2.relief, () => true), []);
});

test('a slot under a high embankment gets open lintels at the tunnel ends, and they are drawn', () => {
  const relief = (x: number) => 5 * (1 - smooth((Math.abs(x) - 15) / 5));
  const run = tunnelRuns([way(10, { highway: 'cycleway' }, [[-60, 0], [-20, 0]], 1.1), way(11, { highway: 'cycleway', tunnel: 'yes' }, [[-20, 0], [20, 0]], 1.1), way(12, { highway: 'cycleway' }, [[20, 0], [60, 0]], 1.1)])[0];
  const slot = slotCut(run, x => relief(x))!;
  assert.equal(slot.portals.length, 2);
  assert.ok(slot.portals.every(p => p.open && Math.abs(Math.abs(slot.x[p.at]) - 20) < 2.1), 'at the tunnel ends, open');
  assert.equal(cutMeshes(slot, () => true).portals, 2);
  // A low embankment (2 m): no lintel.
  // A street let down under a bridge comes to its first portal: the floor starts from that street, and the relief alone still decides whether there is a slot.
  const down = slotCut(run, x => relief(x), { cover: [], median: true, floored: x => relief(x) - (x < 0 ? 0.7 : 0) })!, raw = slotCut(run, x => relief(x), { cover: [], median: true })!;
  assert.ok(Math.abs(down.floor[0] - raw.floor[0] + 0.7) < 0.01 && Math.abs(down.floor[down.floor.length - 1] - raw.floor[raw.floor.length - 1]) < 0.01, `${down.floor[0]} ${raw.floor[0]}`);
  assert.equal(slotCut(run, () => 0, { cover: [], median: true, floored: x => (x < 0 ? -3 : 0) }), null);
  const low = slotCut(run, x => 2 * (1 - smooth((Math.abs(x) - 15) / 5)))!;
  assert.equal(low.portals.length, 0);
});

test('locateCut / cutRelief: inside the strip the nearer wall top, behind a wall at least its top, outside nothing', () => {
  const n = 11, ys = Array.from({ length: n }, (_, i) => i * 2);
  const c: Cut = { id: 'c', way: 1, kind: 'ramp', motor: true, x: ys.map(() => 0), y: ys, s: ys, floor: ys.map(() => -4), left: ys.map(() => 5), right: ys.map(() => 5), wallL: ys.map(() => 1), wallR: ys.map(() => 0), rimL: ys.map(() => 0.5), rimR: ys.map(() => -4), portals: [], bbox: [-20, -10, 20, 30] };
  const h = locateCut(c, -2, 10)!;
  assert.ok(insideCut(c, h) && h.lateral > 0, 'left of +y is −x');
  assert.equal(cutRelief(c, h, -3), 0.5);
  const behind = locateCut(c, -7, 10)!;
  assert.ok(!insideCut(c, behind));
  assert.equal(cutRelief(c, behind, -1), 0.5, 'lifted to the wall top');
  assert.ok(Number.isNaN(cutRelief(c, locateCut(c, 2, 10)!, -3)), 'no wall on the right: the relief stands');
  assert.ok(Number.isNaN(cutRelief(c, locateCut(c, -20, 10)!, 0)), 'far off');
});

test('buildCell without cuts is unchanged by the tunnel code (no cuts: no mask, same layers)', () => {
  const surface = new GroundSurface(field(() => 0), IDENTITY, 0);
  const base = { key: '0_0', lod: 0 as const, rect: [0, 0, 100, 100] as [number, number, number, number], surface, water: null, waterAround: [], decks: [], deckRingsAround: [], flatDecks: [], osm: null, osmAround: [], project: (p: [number, number]) => p as Vec2 };
  const a = buildCell(base), b = buildCell({ ...base, cuts: [] });
  assert.equal(a.mask, null);
  assert.equal(b.mask, null);
  assert.deepEqual(Object.keys(a.layers), Object.keys(b.layers));
  assert.deepEqual([...a.layers.land!.positions], [...b.layers.land!.positions]);
});

test('scanSide spanScale: a bank smeared over 10 m is no wall at the plain span test and a wall at BANK_SPAN_SCALE (#270)', () => {
  // The IJ-tunnel west ramp's east bank: foot 2.5 m past the edge, 3.3 m up 10 m further (a 9.5 m span; limit 4 + 1.5 * 3.3 = 8.95 m).
  const g = (t: number) => 3.3 * Math.max(0, Math.min(1, (t - 5.5) / 10));
  assert.equal(scanSide(g, 0, 3.3, null, MIN_RISE_M, WALL_REACH_MOTOR_M), null, 'no wall at the plain span');
  const s = scanSide(g, 0, 3.3, null, MIN_RISE_M, WALL_REACH_MOTOR_M, true, BANK_SPAN_SCALE);
  assert.ok(s?.wall && s.depth > 3, `a wall at the wider span (${JSON.stringify(s)})`);
});

test('bridgeBankGaps: a long gap between two wall runs takes the re-scans only when every station is a deep wall', () => {
  const W = (rim: number): SideScan => ({ reach: 6, wall: true, rim, depth: rim + 3 });
  const make = (gap: number, anchor = 3) => {
    const sides: [SideScan | null, SideScan | null][] = [];
    for (let i = 0; i < anchor; i++) sides.push([null, W(0.5)]);
    for (let i = 0; i < gap; i++) sides.push([null, null]);
    for (let i = 0; i < anchor; i++) sides.push([null, W(0.4)]);
    return { sides, floor: sides.map(() => -3) };
  };
  // 20 stations, every re-scan a wall: bridged with the re-scans, the other side untouched.
  let t = make(20);
  bridgeBankGaps(t.sides, t.floor, (i, k) => (k === 1 ? W(0.2) : null));
  assert.ok(t.sides.every(sd => sd[1]?.wall) && t.sides.every(sd => sd[0] === null), 'bridged on the right only');
  assert.equal(t.sides[10][1]!.rim, 0.2, 'the re-scan, not an interpolation');
  // One station without a rise (a slip road's mouth): left open.
  t = make(20);
  bridgeBankGaps(t.sides, t.floor, i => (i === 12 ? null : W(0.2)));
  assert.equal(t.sides.filter(sd => sd[1]?.wall).length, 6, 'a real opening stays open');
  // A shallow bank (under MIN_RUN_DEPTH_M): left open.
  t = make(20);
  bridgeBankGaps(t.sides, t.floor, () => ({ reach: 6, wall: true, rim: -2.2, depth: 0.8 }));
  assert.equal(t.sides.filter(sd => sd[1]?.wall).length, 6, 'a shallow bank stays open');
  // A one-station blip at an end is no anchor.
  t = make(20, 1);
  bridgeBankGaps(t.sides, t.floor, () => W(0.2));
  assert.equal(t.sides.filter(sd => sd[1]?.wall).length, 2, 'blips are no anchors');
  // Longer than BANK_GAP_STATIONS: left open.
  t = make(BANK_GAP_STATIONS + 1);
  bridgeBankGaps(t.sides, t.floor, () => W(0.2));
  assert.equal(t.sides.filter(sd => sd[1]?.wall).length, 6, 'too long');
});

test('planCuts rampGaps: a motor ramp whose wall turns into a smeared bank for 40 m stays one cut; off, it splits (#270)', () => {
  // Floor −3 m left of the centreline and out to the right wall; the right wall steep at 5.5-7 m, except y 80..120
  // where it is a bank rising over 10 m. Over the tunnel (y > 200) the land is at 0.
  const relief = (x: number, y: number) => {
    if (y > 200) return 0;
    if (x <= 0) return -3;
    return -3 + 3 * (y > 80 && y < 120 ? Math.max(0, Math.min(1, (x - 5.5) / 10)) : smooth((x - 5.5) / 1.5));
  };
  const surface = new GroundSurface(field(relief), IDENTITY, 0);
  const ways = [way(1, { highway: 'trunk' }, [[0, -20], [0, 200]], 3.3), way(2, { highway: 'trunk', tunnel: 'yes' }, [[0, 200], [0, 300]], 3.3)];
  const on = planCuts(ways, surface.relief, () => true, new Set(), undefined, { rampGaps: true }).filter(c => c.way === 1);
  const off = planCuts(ways, surface.relief, () => true).filter(c => c.way === 1);
  assert.equal(off.length, 2, `off: split at the bank (${off.map(c => c.id).join(' ')})`);
  assert.equal(on.length, 1, `on: one cut (${on.map(c => c.id).join(' ')})`);
  const c = on[0], mid = c.y.findIndex(y => y > 100);
  assert.ok(c.wallR[mid] === 1 && c.rimR[mid] - c.floor[mid] > 2, `walled through the bank (rim ${(c.rimR[mid] - c.floor[mid]).toFixed(2)})`);
});

// Lane LS (2026-11-13): scanSide without its per-probe closure and spread-map minimum gives the same scan. The
// reference is the bc4ad8a body, frozen; the relief profiles are random walls, low bumps (some with a wall behind),
// plateaus, NaN holes and neighbouring roads.
test('scanSide equals the bc4ad8a scan on 5,000 random relief profiles', async () => {
  const { scanSide, SCAN_M, MIN_RISE_M, WALL_REACH_M, BUMP_MAX_M, WALL_SPAN_M, WALL_SPAN_PER_M } = await import('./tunnels');
  const STEP = 0.5;
  const med = (v: number[]): number => { const s = v.filter(x => x === x).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
  type Scan = { reach: number; wall: boolean; rim: number; depth: number } | null;
  function ref(g: (t: number) => number, floor: number, half: number, shared: ((t: number) => boolean) | null, minRise = MIN_RISE_M, wallReach = WALL_REACH_M, skipBumps = true, spanScale = 1): Scan {
    let foot = 0, skipped = false;
    const none = (): Scan => (skipped ? ref(g, floor, half, shared, minRise, wallReach, false, spanScale) : null);
    for (let t = STEP; t <= SCAN_M; t += STEP) {
      const z = g(t);
      if (z === z && z - floor <= (minRise >= MIN_RISE_M ? 0.25 : minRise * 0.5)) { foot = t; if (!shared && foot > half + wallReach) return none(); }
      if (t > 1 && shared && shared(t) && Math.abs(z - floor) < 0.5) return skipped ? none() : { reach: t, wall: false, rim: z, depth: 0 };
      if (!(z - floor >= minRise)) continue;
      if (foot > half + wallReach) return none();
      let top = t, zt = z;
      for (let u = t + STEP; u <= Math.min(SCAN_M + 6, t + 8); u += STEP) { const zu = g(u); if (!(zu > zt + 0.04)) break; top = u; zt = zu; }
      const depth = zt - floor;
      if (skipBumps && depth < BUMP_MAX_M && Math.min(...[2, 3, 4, 5, 6].map(m => g(top + m))) - floor < depth * 0.8) {
        let back = top + 2;
        while (back < top + 6 && g(back) - floor >= depth * 0.8) back += STEP;
        foot = back; t = foot - STEP; skipped = true; continue;
      }
      if (top - foot > (WALL_SPAN_M + WALL_SPAN_PER_M * depth) * spanScale) return none();
      const mid = floor + depth / 2;
      let at = foot;
      for (let u = foot; u <= top; u += STEP) { if (g(u) >= mid) { const z0 = g(u - STEP); at = u - STEP + STEP * Math.max(0, Math.min(1, (mid - z0) / ((g(u) - z0) || 1))); break; } }
      const rim = med([0, 1, 2, 3].map(k => g(top + k * STEP)));
      return { reach: Math.max(Math.min(half, 1), at), wall: true, rim: Math.max(rim, mid), depth: Math.max(rim, mid) - floor };
    }
    return none();
  }
  let s = 11;
  const rnd = () => { s = (s * 1664525 + 1013904223) >>> 0; return s / 2 ** 32; };
  let walls = 0, rescans = 0;
  for (let trial = 0; trial < 5000; trial++) {
    // Piecewise relief: up to 3 steps (a bump 0.3-0.9 m, or a wall 0.5-8 m) with ramps, noise, and maybe a NaN hole.
    const floor = rnd() * 2;
    const steps = Array.from({ length: Math.floor(rnd() * 4) }, () => ({ at: rnd() * 26, rise: rnd() < 0.5 ? 0.3 + rnd() * 0.6 : 0.5 + rnd() * 7.5, width: rnd() * 5, fall: rnd() < 0.4 ? 1 + rnd() * 5 : Infinity }));
    const hole = rnd() < 0.15 ? [rnd() * 20, 0.5 + rnd() * 2] : null;
    const g = (t: number) => {
      if (hole && t >= hole[0] && t < hole[0] + hole[1]) return NaN;
      let z = floor + Math.sin(t * 7.3 + trial) * 0.03;
      for (const st of steps) {
        const up = Math.max(0, Math.min(1, (t - st.at) / Math.max(0.01, st.width)));
        const down = st.fall === Infinity ? 0 : Math.max(0, Math.min(1, (t - st.at - st.width - st.fall) / 1));
        z += st.rise * (up - down);
      }
      return z;
    };
    const sharedAt = rnd() < 0.3 ? 3 + rnd() * 15 : null;
    const shared = sharedAt == null ? null : (t: number) => t >= sharedAt;
    const half = 1 + rnd() * 6, minRise = rnd() < 0.2 ? 0.3 : MIN_RISE_M, reach = rnd() < 0.3 ? 10 : WALL_REACH_M, skip = rnd() < 0.9, span = rnd() < 0.2 ? 1.5 : 1;
    let calls = 0, refCalls = 0;
    const got = scanSide(t => { calls++; return g(t); }, floor, half, shared, minRise, reach, skip, span);
    const want = ref(t => { refCalls++; return g(t); }, floor, half, shared, minRise, reach, skip, span);
    assert.deepStrictEqual(got, want, `trial ${trial}`);
    assert.equal(calls, refCalls, `trial ${trial}: the relief is sampled the same number of times`);
    if (want?.wall) walls++;
    if (refCalls > 60) rescans++;
  }
  assert.ok(walls > 500, `walls found (${walls})`);
});

test('feedback eaf0aa: a ramp carried on past a way split gets no mouth at the split (rampContinues)', async () => {
  const { rampContinues } = await import('./tunnels');
  const cut = (id: string, x0: number, x1: number): Cut => ({ id, x: [x0, (x0 + x1) / 2, x1], y: [0, 0, 0], s: [0, Math.abs(x1 - x0) / 2, Math.abs(x1 - x0)] } as unknown as Cut);
  // Spaarndammertunnel west: 852161466 runs east to the split, 751641351 on to the mouth 15 m further.
  const short = cut('a', -45, 0), on = cut('b', 0, 15);
  assert.equal(rampContinues([short, on], short, 2, [1, 0]), true, 'the split: the next cut carries on');
  assert.equal(rampContinues([short, on], on, 2, [1, 0]), false, 'the real mouth: nothing beyond');
  // A cut meeting this end but turning back (the other carriageway's end) does not count.
  assert.equal(rampContinues([short, cut('c', 0, -20)], short, 2, [1, 0]), false);
});

test('planCutsSteps fine (?loadSlice ground): more steps inside each way scan, the same plan', () => {
  const ways = [
    way(1, { highway: 'trunk', oneway: 'yes' }, [[0, -20], [0, 100]]),
    way(2, { highway: 'trunk', oneway: 'yes', tunnel: 'yes', layer: '-1' }, [[0, 100], [0, 300]]),
  ];
  const surface = new GroundSurface(field(rampRelief), IDENTITY, 0);
  const drain = (fine: boolean) => {
    const g = planCutsSteps(ways, surface.relief, () => true, new Set(), undefined, { portalEnds: true, rampGaps: true, portalSanity: true, fine });
    let n = 0;
    for (;;) { const r = g.next(); if (r.done) return { steps: n, cuts: r.value }; n++; }
  };
  const coarse = drain(false), fine = drain(true);
  assert.ok(fine.steps > coarse.steps + 5, `${fine.steps} against ${coarse.steps} steps`);
  assert.deepEqual(fine.cuts, coarse.cuts);
  assert.ok(coarse.cuts.length > 0);
});

test('planCuts rails: a non-tunnel road crossing under a rail embankment spike gets a slot cut; a flat crossing does not', () => {
  const ways = [way(10, { highway: 'secondary' }, [[0, -40], [0, 40]])];
  const rails = [[[-30, 0], [30, 0]] as [number, number][]];
  const embankment = (_x: number, y: number) => (Math.abs(y) < 10 ? 4.2 : 0);
  const cuts = planCuts(ways, embankment, () => true, new Set(), undefined, { rails });
  assert.equal(cuts.length, 1);
  assert.equal(cuts[0].kind, 'slot');
  assert.ok(cuts[0].floor.every(f => f < 0.5), 'slot floor stays at street level');
  assert.deepEqual(planCuts(ways, () => 0, () => true, new Set(), undefined, { rails }), []);
});

test('clipMeshAtCuts drops !keepInside triangles wholly inside an open slot even when flat (Overschiestraat w7381205/w224504154)', () => {
  const ways = [way(7381205, { highway: 'tertiary' }, [[0, -40], [0, 40]])];
  const embankment = (_x: number, y: number) => (Math.abs(y) < 15 ? 3.5 : 0);
  const cuts = planCuts(ways, embankment, () => true, new Set(), undefined, { rails: [[[-30, 0], [30, 0]] as [number, number][]] });
  assert.equal(cuts.length, 1);
  // A flat land triangle at embankment roof Z=2.0 wholly inside the open slot (span = 0 <= PORTAL_CLIP_SPAN_M).
  const flatInside = { positions: [-1, -1, 2.0, 1, -1, 2.0, 0, 1, 2.0], uvs: [0, 0, 1, 0, 0, 1], indices: [0, 1, 2] };
  const stats = { split: 0, pieces: 0, dropped: 0, failed: 0 };
  const clipped = clipMeshAtCuts(flatInside, cuts, embankment, false, stats, { ends: true });
  assert.equal(clipped.indices.length, 0, 'wholly inside !keepInside land triangle dropped');
  assert.equal(stats.dropped, 1);
});

test('the foot side of a cycle passage lies in its bore, on its own side, raised, with walls up to the tracks over it (Cuyperspassage)', () => {
  const relief = (x: number) => 5 * (1 - smooth((Math.abs(x) - 35) / 5));
  const cycle = way(1, { highway: 'cycleway', name: 'Cuyperspassage', tunnel: 'yes' }, [[-40, 0], [40, 0]], 2), foot = way(2, { highway: 'footway', footway: 'sidewalk', name: 'Cuyperspassage', tunnel: 'yes', bicycle: 'no' }, [[-40, 3.5], [40, 3.5]], 2.5);
  const open = [way(3, { highway: 'cycleway' }, [[-80, 0], [-40, 0]], 2), way(4, { highway: 'cycleway' }, [[40, 0], [80, 0]], 2), way(5, { highway: 'footway' }, [[-80, 3.5], [-40, 3.5]], 2.5), way(6, { highway: 'footway' }, [[40, 3.5], [80, 3.5]], 2.5)];
  const groups = parallelRuns(tunnelRuns([cycle, foot, ...open]));
  assert.equal(groups.length, 1, 'one bore');
  assert.equal(groups[0].run.ways[0].id, 1, 'on the cycle path');
  const slot = slotCut(groups[0].run, x => relief(x), { cover: groups[0].others, median: true })!;
  // Its run past a mouth stops short of a bridge's road there (the De Ruijterkade busway): the end wall stood across the lanes.
  const sloped = (x: number) => relief(x) + 0.1 * Math.max(0, Math.abs(x) - 40);
  const bridge = { points: [[48, -20], [48, 20]] as Vec2[], half: 3 }, past = (over?: () => (typeof bridge)[]) => slotCut(groups[0].run, sloped, { cover: groups[0].others, median: true, ...(over ? { over } : {}) })!.foot!.ext;
  assert.ok(past()[1] >= 6 && past(() => [bridge])[1] <= 5 && past(() => [bridge])[1] >= 1, `runs on ${past()[1]} m, ${past(() => [bridge])[1]} m before a bridge`);
  assert.equal(past(() => [bridge])[0], past()[0], 'the other mouth keeps its own');
  assert.ok(Math.abs(slot.left[10] - 6.5) < 0.01 && Math.abs(slot.right[10] - 2.5) < 0.01, `reach ${slot.left[10]} left, ${slot.right[10]} right`);
  assert.equal(slot.foot?.side, 1);
  const zs = cutMeshes(slot, () => true).foot.positions.filter((_, i) => i % 3 === 2);
  assert.ok(zs.some(z => Math.abs(z - FOOT_SIDE_M) < 0.02) && zs.every(z => Math.abs(z - FOOT_SIDE_M) < 0.02 || z < 0.03), 'the foot side is raised over the floor, level past the mouths');
  const track = (x: number): Vec2[] => [[x, -20], [x, 20]];
  assert.equal(wallsToDecks(slot, [track(0.5), track(5.5)]), slot, 'two tracks are no yard');
  const tall = wallsToDecks({ ...slot, rimL: slot.rimL.map(() => 1), rimR: slot.rimR.map(() => 1) }, [track(-5.5), track(0.5), track(5.5)]);
  assert.ok(tall.rimL[slot.x.length >> 1] > 2.3);
  // The floor stops at the kerb under it: no asphalt under the pavement.
  const fz = cutMeshes(slot, () => true).floor.positions;
  assert.ok(fz.every((_, i) => i % 3 !== 1 || fz[i] < slot.foot!.from + 0.3), 'the floor ends at the kerb');
  // Its parapets start from the level street: no wall end stands up beside the path.
  const low = cutMeshes({ ...slot, portals: [], rimL: slot.floor.map(z => z + 0.2), rimR: slot.floor.map(z => z + 0.2) }, () => true).walls.positions.filter((_, i) => i % 3 === 2);
  assert.ok(Math.max(...low) < 0.35, `a parapet of ${Math.max(...low)} m on a wall of 0.2 m`);
  // A road tunnel's footway is no foot side (the Overschiestraat under the A10 got paving over its road).
  const road = { ...way(9, { highway: 'tertiary', name: 'Cuyperspassage', tunnel: 'yes' }, cycle.points, 4) };
  assert.equal(parallelRuns(tunnelRuns([road, foot, ...open])).length, 2, 'only a cycle passage has a foot side');
  // A foot tunnel of another name on another level stays out.
  const other = way(7, { highway: 'footway', name: 'Westtunnel', layer: '-1', tunnel: 'yes', bicycle: 'no' }, [[-40, 4], [40, 4]], 2.5);
  assert.equal(parallelRuns(tunnelRuns([cycle, other, ...open])).length, 2);
});

test('in front of a ramp mouth the measured road counts, not beside the strip nor on the higher land', () => {
  const cut = { x: [0, 20], y: [0, 0], left: [3, 3], right: [3, 3], floor: [0, -4] } as unknown as Cut;
  // The land grid reads 3 m all over; the road at 0 runs in from the left, the strip itself reads its wall tops at 4.
  const m = cutMouths([cut], (x, y) => (Math.abs(y) < 5 && x < 0 ? 0 : 4))!, at = (x: number, y: number) => m.height(x, y, 3);
  assert.equal(at(-2, 0), 0); assert.equal(at(-6, 0), 1.5); assert.equal(at(-8, 0), 3);
  for (const x of [-0.01, 0, 0.01]) assert.equal(at(x, 2.9), 0, 'on the line, where triangles are cut');
  assert.equal(at(-2, 6), 3, 'the land beside the road keeps its level'); assert.equal(at(5, 0), 3); assert.equal(at(22, 0), 3, 'the deep end is no road there');
  assert.ok(m.inside(0.5, 0) && !m.inside(2, 0) && !m.inside(-0.5, 0)); assert.ok(m.touches(-6, -1, -5, 1) && !m.touches(-20, -1, -10, 1));
  assert.equal(cutMouths([], () => 0), null);
});

test('refineMesh lays the triangles near a mouth on the finer height and leaves the others', () => {
  const m = { positions: [0, 0, 1, 5, 0, 1, 0, 5, 1, 20, 0, 1, 25, 0, 1, 20, 5, 1], uvs: new Array(12).fill(0), indices: [0, 1, 2, 3, 4, 5] };
  const r = refineMesh(m, (x0) => x0 < 10, x => x / 5);
  assert.deepEqual(r.indices.slice(-3), [3, 4, 5]); assert.equal(r.indices.length, (64 + 1) * 3);
  let area = 0; const p = r.positions;
  for (let t = 0; t < r.indices.length - 3; t += 3) { const [a, b, c] = r.indices.slice(t, t + 3).map(i => i * 3), s = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]); assert.ok(s > 0); area += s / 2; assert.ok(Math.abs(p[a + 2] - p[a] / 5) < 1e-9); }
  assert.ok(Math.abs(area - 12.5) < 1e-9);
});

test('a ramp up a bank is no tunnel ramp, a trench beside a lower one is', () => {
  const cut = { x: [0, 0, 0], y: [0, 10, 20], s: [0, 10, 20], floor: [0, 0, 0], left: [3, 3, 3], right: [8, 8, 8] };
  assert.equal(onBank(cut, x => (x < -2 ? 2 : x > 3 ? -3 : 0)), true, 'the ground falls away on the open side');
  assert.equal(onBank(cut, x => (x < 5 && x > -2 ? 0 : x > 7 ? -3 : 3)), false, 'a lower trench at the edge');
});
