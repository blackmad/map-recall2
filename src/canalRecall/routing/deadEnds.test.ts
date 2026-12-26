import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  bikeLoadedFeatures, classifyDeadEnd, classifyDeadEnds, deadEndNodes, featureLines, graphNodes, isAdmittedServiceWay,
  isCarried, isPedestrianArea, MERGE_METERS, routingIndex, SegmentIndex, STITCH_METERS, toXY,
  type LatLon, type OsmWay, type RoutingFeatureLike,
} from './deadEnds.ts';

// Hand-made local frame: `at(x, y)` is the lat/lon that `toXY` maps to (x, y)
// metres — CENTRE is (0, 0), 1 m north = 1/111320 deg lat, 1 m east =
// 1/(111320·cos(52.372851°)) deg lon (the module's own constants). Coordinates
// below avoid the 6 m merge-cell boundaries (odd multiples of 3 m).
const K_LON = 111_320 * Math.cos(52.372851 * Math.PI / 180);
const at = (x: number, y: number): LatLon => [52.372851 + y / 111_320, 4.8936 + x / K_LON];

const feat = (id: string, path: LatLon[], extra: Partial<RoutingFeatureLike> = {}): RoutingFeatureLike => ({ id, path, ...extra });
const way = (id: string, tags: Record<string, string>, line: LatLon[]): OsmWay => ({ id, tags, line });

test('the grid constants: 18 px at 3 px/m is 6 m, the 10 px stitch is 10/3 m', () => {
  assert.equal(MERGE_METERS, 6);
  assert.equal(STITCH_METERS, 10 / 3);
});

test('toXY: the centre is the origin, one degree of latitude is 111320 m', () => {
  assert.deepEqual(toXY([52.372851, 4.8936]), [0, 0]);
  const [x, y] = toXY(at(30, 40));
  assert.ok(Math.abs(x - 30) < 1e-6 && Math.abs(y - 40) < 1e-6, `at(30,40) -> (${x}, ${y})`);
  const north = toXY([52.372851 + 1, 4.8936]);
  assert.ok(Math.abs(north[1] - 111_320) < 1e-6, '1 deg lat = 111320 m');
  // 1 deg lon at 52.37°N = 111320·cos(52.372851°) ≈ 67978 m, shorter than a degree of lat.
  const east = toXY([52.372851, 4.8936 + 1]);
  assert.ok(Math.abs(east[0] - 111_320 * Math.cos(52.372851 * Math.PI / 180)) < 1e-6);
  assert.ok(east[0] < 111_320);
});

test('featureLines: paths win over path, lines need two points', () => {
  const a: LatLon[] = [at(0, 0), at(10, 0)], b: LatLon[] = [at(0, 1), at(10, 1)];
  assert.deepEqual(featureLines(feat('f', a)), [a]);
  assert.deepEqual(featureLines({ id: 'g', path: a, paths: [b] }), [b], 'paths replace path');
  assert.deepEqual(featureLines({ id: 'h', paths: [a, [at(5, 5)], b] }), [a, b], 'a one-point line is dropped');
  assert.deepEqual(featureLines({ id: 'e' }), []);
  assert.deepEqual(featureLines({ id: 'e', path: [at(0, 0)] }), []);
});

test('bikeLoadedFeatures drops motor-only highways and mostly-motor names', () => {
  const features = [
    feat('plain', [at(0, 100), at(50, 100)], { highway: 'residential' }),
    feat('m1', [at(0, 0), at(100, 0)], { highway: 'motorway', name: 'Rijkstunnel' }),
    feat('t1', [at(0, 10), at(100, 10)], { highway: 'trunk', name: 'IJ-tunnel' }),
    feat('r1', [at(200, 0), at(230, 0)], { highway: 'residential', name: 'IJ-tunnel' }),
    feat('r2', [at(0, 50), at(100, 50)], { highway: 'residential', name: 'Kept' }),
    feat('m2', [at(0, 60), at(10, 60)], { highway: 'motorway', name: 'Kept' }),
  ];
  // 'IJ-tunnel': 100 m of trunk vs 30 m of residential, motor share 100 > 0.5·130, so the whole name goes.
  // 'Kept': 10 m of motorway vs 100 m residential, the name stays.
  assert.deepEqual(bikeLoadedFeatures(features).map((f) => f.id), ['plain', 'r2']);
  // The share test is strict: exactly half motor (50 > 0.5·100 is false) keeps the name, 51 m drops it.
  // (Both features at the same latitude, so motorOnlyNames' per-point cos factor is identical.)
  const edge = [
    feat('m', [at(0, 0), at(50, 0)], { highway: 'motorway', name: 'Edge' }),
    feat('r', [at(100, 0), at(150, 0)], { highway: 'residential', name: 'Edge' }),
  ];
  // ('m' itself is dropped as a motorway; the point is that 'r' survives the name test.)
  assert.deepEqual(bikeLoadedFeatures(edge).map((f) => f.id), ['r'], 'exactly half motor is not mostly motor');
  const over = [
    feat('m', [at(0, 0), at(51, 0)], { highway: 'motorway', name: 'Edge' }),
    feat('r', [at(100, 0), at(150, 0)], { highway: 'residential', name: 'Edge' }),
  ];
  assert.deepEqual(bikeLoadedFeatures(over), [], '51 of 101 m is mostly motor');
});

test('graphNodes merges vertices into 6 m cells and records endpoints', () => {
  // 2 m apart: same cell (round(2/6) = 0), one node, no edge, both ends recorded.
  const merged = graphNodes([feat('f', [at(0, 0), at(2, 0)])]);
  assert.equal(merged.size, 1);
  const only = [...merged.values()][0];
  assert.equal(only.neighbours.size, 0);
  assert.deepEqual(only.endpointOf, ['f', 'f']);
  // 10 m apart: two cells, one edge each way, one endpoint each.
  const two = graphNodes([feat('f', [at(0, 0), at(10, 0)])]);
  assert.equal(two.size, 2);
  const [a, b] = [...two.values()];
  assert.deepEqual([...a.neighbours], [b.key]);
  assert.deepEqual([...b.neighbours], [a.key]);
  assert.deepEqual(a.endpointOf, ['f']);
  // A middle vertex has two neighbours and is no path's end.
  const three = graphNodes([feat('f', [at(0, 0), at(50, 0), at(100, 0)])]);
  assert.equal(three.size, 3);
  const mid = [...three.values()].find((n) => n.neighbours.size === 2)!;
  assert.deepEqual(mid.endpointOf, []);
  // A closed ring (4+ points, first == last) is skipped, as the loader does.
  assert.equal(graphNodes([feat('ring', [at(0, 0), at(10, 0), at(10, 10), at(0, 0)])]).size, 0);
  // The skip needs length > 3: a 3-point there-and-back (first == last) is kept as two nodes.
  assert.equal(graphNodes([feat('back', [at(0, 0), at(10, 0), at(0, 0)])]).size, 2);
  // mergeMeters is honoured: 9 m apart merges at 20 m cells, not at 6 m.
  assert.equal(graphNodes([feat('f', [at(0, 0), at(9, 0)])]).size, 2);
  assert.equal(graphNodes([feat('f', [at(0, 0), at(9, 0)])], 20).size, 1);
  // Rounding is to the nearest cell: 2.5 m and 3.5 m sit on opposite sides of the 3 m boundary.
  assert.equal(graphNodes([feat('f', [at(2.5, 0), at(3.5, 0)])]).size, 2);
  // ... on both axes, not just x.
  assert.equal(graphNodes([feat('f', [at(0, 2.5), at(0, 3.5)])]).size, 2);
  // The cell key divides by mergeMeters: 2.95 m and 3.05 m are in different cells by round(x/6)
  // (0 vs 1) but in the same cell by round(x*6) (18 vs 18).
  assert.equal(graphNodes([feat('f', [at(2.95, 0), at(3.05, 0)])]).size, 2);
  assert.equal(graphNodes([feat('f', [at(0, 2.95), at(0, 3.05)])]).size, 2);
  // A 4-point line closed in latitude only (ends share lat, not lon) is not a ring: it builds nodes.
  assert.equal(graphNodes([feat('ring1', [at(0, 0), at(10, 0), at(10, 10), at(5, 0)])]).size, 4);
});

// A street along y=0 from x=0 to x=100 and a stub north off its east end.
const street = feat('s1', [at(0, 0), at(100, 0)], { highway: 'residential' });
const stub = feat('s2', [at(100, 0), at(100, 50)], { highway: 'residential' });

test('deadEndNodes: a path end with exactly one neighbour, not stitched to another way', () => {
  // Both ends of the little network are dead ends; the junction (2 neighbours) is not.
  assert.deepEqual(deadEndNodes([street, stub]), [
    { at: at(0, 0), featureId: 's1' },
    { at: at(100, 50), featureId: 's2' },
  ]);
  // A second way passing 3 m from the stub's end (<= STITCH_METERS = 10/3 m) joins it there:
  // the stub end stops being a dead end. The passer-by's own ends become dead ends.
  const passer = feat('s3', [at(80, 47), at(120, 47)], { highway: 'residential' });
  assert.deepEqual(deadEndNodes([street, stub, passer]).map((d) => d.at), [at(0, 0), at(80, 47), at(120, 47)]);
  // A node with no neighbour (both ends in one merge cell) is not a dead end.
  assert.deepEqual(deadEndNodes([feat('tiny', [at(0, 0), at(2, 0)])]), []);
  // A there-and-back line: its middle node has one neighbour but is no path's end.
  assert.deepEqual(deadEndNodes([feat('back', [at(10, 0), at(0, 0), at(10, 0)])]), [{ at: at(10, 0), featureId: 'back' }]);
});

test('SegmentIndex.near finds the ways within the radius, once each', () => {
  assert.deepEqual(new SegmentIndex([]).near(at(0, 0), 10), []);
  const w1 = way('w1', {}, [at(0, 0), at(50, 0), at(100, 0)]);
  const w2 = way('w2', {}, [at(50, -20), at(50, 20)]);
  const index = new SegmentIndex([w1, w2]);
  // 3 m off w1 and 20 m off w2, within 3.5 m of w1 only; the bend at (50,0) is covered by two
  // segments of w1 but returned once.
  assert.deepEqual(index.near(at(30, 3), 3.5).map((w) => w.id), ['w1']);
  assert.deepEqual(index.near(at(50, 0.5), 1).map((w) => w.id).sort(), ['w1', 'w2']);
  assert.deepEqual(index.near(at(30, 4), 3.5), [], '4 m off w1 and 20 m off w2: outside 3.5 m');
  assert.deepEqual(index.near(at(30, 3), 2.9), [], '3 m off w1 is outside 2.9 m');
  assert.deepEqual(index.near(at(0, 0), 0).map((w) => w.id), ['w1'], 'distance 0 is within 0');
  // Beyond the way's end the distance is to the endpoint, not to the infinite line.
  assert.deepEqual(index.near(at(-5, 0), 1), [], '5 m past the end is outside 1 m');
  assert.deepEqual(index.near(at(-5, 0), 6).map((w) => w.id), ['w1']);
  // Same before a way that starts mid-cell: 15 m before its start is outside 10 m.
  const idx2 = new SegmentIndex([way('w3', {}, [at(10, 0), at(50, 0)])]);
  assert.deepEqual(idx2.near(at(-5, 0), 10), [], '15 m before the start is outside 10 m');
  assert.deepEqual(idx2.near(at(-5, 0), 16).map((w) => w.id), ['w3']);
});

test('SegmentIndex: degenerate segments, past-the-end clamping, and full cell coverage', () => {
  // A zero-length segment (l2 = 0) still measures the distance to its point: t = 0.
  const deg = new SegmentIndex([way('deg', {}, [at(0, 0), at(0, 0)])]);
  assert.deepEqual(deg.near(at(1, 0), 2).map((w) => w.id), ['deg']);
  assert.deepEqual(deg.near(at(1, 0), 0.5), []);
  // t clamps to 1 at the way's end: 5 m past the end is outside 4 m (a clamp at 1.25 would
  // measure 0 m there).
  const index = new SegmentIndex([way('w1', {}, [at(0, 0), at(50, 0), at(100, 0)])]);
  assert.deepEqual(index.near(at(105, 0), 4), [], '5 m past the end is outside 4 m');
  assert.deepEqual(index.near(at(105, 0), 5.5).map((w) => w.id), ['w1']);
  // The constructor adds each segment to every cell its bounding box touches, so a diagonal
  // way is findable near both of its ends.
  const idx = new SegmentIndex([way('wA', {}, [at(10, 80), at(90, 20)]), way('wB', {}, [at(90, 20), at(10, 80)])]);
  assert.deepEqual(idx.near(at(11, 79), 2).map((w) => w.id).sort(), ['wA', 'wB']);
  assert.deepEqual(idx.near(at(89, 21), 2).map((w) => w.id).sort(), ['wA', 'wB']);
  // The near-scan covers the whole query box on both axes: ways living only in the boundary
  // cells are found.
  assert.deepEqual(new SegmentIndex([way('wV', {}, [at(10, 0), at(10, 100)])]).near(at(10, 40), 2).map((w) => w.id), ['wV']);
  assert.deepEqual(new SegmentIndex([way('wV2', {}, [at(10, 30), at(10, 100)])]).near(at(10, 40), 2).map((w) => w.id), ['wV2']);
  assert.deepEqual(new SegmentIndex([way('wH', {}, [at(0, 10), at(100, 10)])]).near(at(40, 10), 2).map((w) => w.id), ['wH']);
  assert.deepEqual(new SegmentIndex([way('wY', {}, [at(0, 20), at(100, 20)])]).near(at(30, 23), 3.5).map((w) => w.id), ['wY']);
  assert.deepEqual(new SegmentIndex([way('wZ', {}, [at(0, 45), at(100, 45)])]).near(at(30, 43), 3.5).map((w) => w.id), ['wZ']);
});

test('routingIndex + isCarried: 80% of a line\'s vertices on routing geometry', () => {
  const index = routingIndex([street]);
  assert.deepEqual(index.near(at(50, 2), 3).map((w) => w.id), ['s1']);
  // All five vertices within 3.5 m of the street.
  assert.equal(isCarried(index, [at(0, 0), at(25, 1), at(50, 0), at(75, 1), at(100, 0)]), true);
  // 4 of 5 within 3.5 m: 4 >= 0.8·5, carried (the threshold is inclusive).
  assert.equal(isCarried(index, [at(0, 0), at(25, 1), at(50, 0), at(75, 10), at(100, 0)]), true);
  // 3 of 5: 3 < 4, not carried.
  assert.equal(isCarried(index, [at(0, 0), at(25, 10), at(50, 0), at(75, 10), at(100, 0)]), false);
  assert.equal(isCarried(index, [at(50, 0.5)], 0.4), false);
  assert.equal(isCarried(index, [at(50, 0.5)], 0.6), true);
  assert.equal(isCarried(index, [at(50, 0)], 1e-6), true, 'a vertex on the geometry is carried at ~0 m');
  // The default distance is 3.5 m: a vertex 5 m off is not a hit, so 3 of 5 is not carried...
  assert.equal(isCarried(index, [at(0, 0), at(25, 5), at(50, 0), at(75, 10), at(100, 0)]), false, 'the 5 m vertex is outside the 3.5 m default');
  // ...but is one at an explicit 6 m.
  assert.equal(isCarried(index, [at(0, 0), at(25, 5), at(50, 0), at(75, 10), at(100, 0)], 6), true);
  // Vertices 4 m off are outside the 3.5 m default (a 4.375 m default would carry them).
  assert.equal(isCarried(index, [at(0, 0), at(25, 4), at(50, 0), at(75, 4), at(100, 0)]), false);
});

test('isAdmittedServiceWay: service ways, unless private or an area', () => {
  assert.equal(isAdmittedServiceWay({ highway: 'service' }), true);
  assert.equal(isAdmittedServiceWay({ highway: 'service', service: 'parking_aisle' }), true);
  assert.equal(isAdmittedServiceWay({ highway: 'service', access: 'no' }), false);
  assert.equal(isAdmittedServiceWay({ highway: 'service', access: 'private' }), false);
  assert.equal(isAdmittedServiceWay({ highway: 'service', bicycle: 'no' }), false);
  assert.equal(isAdmittedServiceWay({ highway: 'service', bicycle: 'private' }), false);
  assert.equal(isAdmittedServiceWay({ highway: 'service', area: 'yes' }), false);
  assert.equal(isAdmittedServiceWay({ highway: 'residential' }), false);
  assert.equal(isAdmittedServiceWay({}), false);
});

test('isPedestrianArea: a pedestrian square drawn as an area or a closed polygon', () => {
  assert.equal(isPedestrianArea({ highway: 'pedestrian', area: 'yes' }, false), true);
  // A closed polygon (first == last point) counts even without area=yes.
  assert.equal(isPedestrianArea({ highway: 'pedestrian' }, true), true);
  assert.equal(isPedestrianArea({ highway: 'pedestrian' }, false), false, 'an open pedestrian line is not an area');
  assert.equal(isPedestrianArea({ highway: 'residential' }, true), false);
});

test('classifyDeadEnd: rideable > service-aisle > pedestrian-area > steps > foot-only > other-highway > none', () => {
  const end: LatLon[] = [at(100, 50), at(100, 60)];
  const rideable = way('w1', { highway: 'footway', bicycle: 'yes' }, end);
  const service = way('w2', { highway: 'service', service: 'parking_aisle' }, end);
  const plaza = way('w3', { highway: 'pedestrian', area: 'yes' }, end);
  const steps = way('w4', { highway: 'steps' }, end);
  const foot = way('w5', { highway: 'footway' }, end);
  const road = way('w6', { highway: 'residential' }, end);
  assert.deepEqual(classifyDeadEnd([steps, rideable]), { klass: 'rideable', ways: ['w1'] }, 'rideable wins, and only its ways are listed');
  assert.deepEqual(classifyDeadEnd([steps, service]), { klass: 'service-aisle', ways: ['w2'] });
  assert.deepEqual(classifyDeadEnd([steps, plaza]), { klass: 'pedestrian-area', ways: ['w3'] });
  assert.deepEqual(classifyDeadEnd([foot, steps]), { klass: 'steps', ways: ['w4'] });
  assert.deepEqual(classifyDeadEnd([road, foot]), { klass: 'foot-only', ways: ['w5'] });
  assert.deepEqual(classifyDeadEnd([road]), { klass: 'other-highway', ways: ['w6'] });
  assert.deepEqual(classifyDeadEnd([way('w7', { highway: 'service', access: 'private' }, end)]), { klass: 'other-highway', ways: ['w7'] }, 'a private service way is not a service aisle');
  assert.deepEqual(classifyDeadEnd([way('w8', { highway: 'path', bicycle: 'designated' }, end)]), { klass: 'rideable', ways: ['w8'] });
  assert.deepEqual(classifyDeadEnd([way('w9', { highway: 'path' }, end)]), { klass: 'foot-only', ways: ['w9'] }, 'a path without bicycle is foot-only too');
  // A closed pedestrian polygon (4 points, first == last) is a pedestrian area.
  const ring: LatLon[] = [at(0, 0), at(10, 0), at(10, 10), at(0, 0)];
  assert.deepEqual(classifyDeadEnd([way('w10', { highway: 'pedestrian' }, ring)]), { klass: 'pedestrian-area', ways: ['w10'] });
  // A ring whose second vertex is off both axes still closes on its ends.
  assert.deepEqual(classifyDeadEnd([way('w11', { highway: 'pedestrian' }, [at(0, 0), at(10, 10), at(20, 0), at(0, 0)])]), { klass: 'pedestrian-area', ways: ['w11'] });
  // A ring closes only when BOTH coordinates of its ends agree.
  assert.deepEqual(classifyDeadEnd([way('w12', { highway: 'pedestrian' }, [at(0, 0), at(10, 0), at(10, 10), at(5, 0)])]), { klass: 'other-highway', ways: ['w12'] }, 'same latitude, different longitude: not closed');
  assert.deepEqual(classifyDeadEnd([way('w13', { highway: 'pedestrian' }, [at(0, 0), at(10, 0), at(10, 10), at(0, 5)])]), { klass: 'other-highway', ways: ['w13'] }, 'same longitude, different latitude: not closed');
  // Three points are never a ring, even with first == last (the check needs length > 3).
  assert.deepEqual(classifyDeadEnd([way('w14', { highway: 'pedestrian' }, [at(0, 0), at(10, 0), at(0, 0)])]), { klass: 'other-highway', ways: ['w14'] });
  assert.deepEqual(classifyDeadEnd([]), { klass: 'none', ways: [] });
});

test('classifyDeadEnds: dead ends of the bike-loaded graph classed by dropped ways within reach', () => {
  const motorwayStub = feat('s3', [at(200, 0), at(200, 50)], { highway: 'motorway' });
  const dropped: OsmWay[] = [
    way('w1', { highway: 'footway', bicycle: 'yes' }, [at(100, 50), at(100, 60)]),
    way('w2', { highway: 'steps' }, [at(100, 55), at(110, 55)]), // 5 m from the stub end, outside the 2 m reach
  ];
  assert.deepEqual(classifyDeadEnds([street, stub, motorwayStub], dropped), [
    { at: at(0, 0), featureId: 's1', klass: 'none', ways: [] },
    { at: at(100, 50), featureId: 's2', klass: 'rideable', ways: ['w1'] },
  ], 'the motorway stub is not bike-loaded; the steps way is beyond reachMeters');
  // With a 6 m reach the steps way decides the stub's class instead (rideable is gone here).
  assert.deepEqual(classifyDeadEnds([street, stub], [dropped[1]], 6).map((d) => d.klass), ['none', 'steps']);
  assert.deepEqual(classifyDeadEnds([street, stub], [dropped[1]], 2).map((d) => d.klass), ['none', 'none']);
  // The default reach is 2 m and strict: a dropped way 2.2 m from the end is out of reach
  // (a 2.5 m reach would class the stub end as steps).
  const nearSteps = way('wNear', { highway: 'steps' }, [at(100, 52.2), at(110, 52.2)]);
  assert.deepEqual(classifyDeadEnds([street, stub], [nearSteps]).map((d) => d.klass), ['none', 'none']);
});
