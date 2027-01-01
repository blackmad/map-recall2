import { test } from 'node:test';
import assert from 'node:assert/strict';
import {
  analyseStreets, blockFacesOf, chainWays, DEFAULT_ENSEMBLE_OPTIONS, ensembleLook, ensemblesOf, frontagesOf,
  type BlockFace, type Ensemble, type EnsembleBuilding, type EnsembleOptions, type EnsembleWay, type Frontage, type Pt,
} from './streetEnsembles.ts';

// Hand-made inputs in the module's flat metre frame (x east, y north). A house is a
// 5 m wide, 9..20 m deep ring north of a street that runs along y=0 from x=-20 to x=80:
// its wall samples at y=9 sit 9 m off the centreline and project to chainage x+20.
const house = (id: string, x0: number, year: number | null, heightM: number, shop = false, depth = 11): EnsembleBuilding => ({
  id, ring: [[x0, 9], [x0 + 5, 9], [x0 + 5, 9 + depth], [x0, 9 + depth], [x0, 9]], heightM, year, shop,
});
const way = (id: string, name: string, points: Pt[], highway = 'residential'): EnsembleWay => ({ id, name, highway, points });
const streetX = (id: string, name: string, highway = 'residential'): EnsembleWay => way(id, name, [[-20, 0], [80, 0]], highway);
const OPTS: EnsembleOptions = DEFAULT_ENSEMBLE_OPTIONS;

const fr = (building: number, startM: number, endM: number, depthM = 9, side: 1 | -1 = 1, chain = 0): Frontage =>
  ({ building, chain, side, startM, endM, depthM, bearing: 0, corner: false });
const face = (id: string, members: Frontage[]): BlockFace => ({
  id, chain: 0, streetName: 'Test', side: 1, members, startM: members[0].startM,
  endM: Math.max(...members.map((m) => m.endM)), lengthM: 0, shopShare: 0, commercial: false, shopBands: [],
});
const chainsX = [{ name: 'Test', highway: 'residential', points: [[0, 0], [100, 0]] as Pt[], cumM: [0, 100] }];

test('the default options are the documented ones', () => {
  assert.deepEqual(DEFAULT_ENSEMBLE_OPTIONS, {
    reachM: 30, lineToleranceM: 6, maxGapM: 5, yearTolerance: 2, heightToleranceM: 1.6,
    maxYearSpan: 6, snapEavesM: 1.2, commercialShare: 0.35, minShopRunM: 40,
  });
});

test('chainWays: same-name ways that touch chain end to end, with cumulative metres', () => {
  assert.deepEqual(chainWays([]), []);
  assert.deepEqual(chainWays([way('w', 'A', [[0, 0]])]), [], 'a one-point way is skipped');
  // Two ways touching at (10,0) become one chain; cumM is the arc length.
  const two = chainWays([way('w1', 'A', [[0, 0], [10, 0]]), way('w2', 'A', [[10, 0], [20, 0]])]);
  assert.equal(two.length, 1);
  assert.deepEqual(two[0].points, [[0, 0], [10, 0], [20, 0]]);
  assert.deepEqual(two[0].cumM, [0, 10, 20]);
  assert.equal(two[0].name, 'A');
  // The second way may be drawn in either direction.
  assert.deepEqual(chainWays([way('w1', 'A', [[0, 0], [10, 0]]), way('w2', 'A', [[20, 0], [10, 0]])])[0].points, [[0, 0], [10, 0], [20, 0]]);
  // Chaining grows in both directions from the seed way.
  const three = chainWays([way('w1', 'A', [[0, 0], [10, 0]]), way('w2', 'A', [[10, 0], [20, 0]]), way('w3', 'A', [[-10, 0], [0, 0]])]);
  assert.equal(three.length, 1);
  assert.deepEqual(three[0].points, [[-10, 0], [0, 0], [10, 0], [20, 0]]);
  assert.deepEqual(three[0].cumM, [0, 10, 20, 30]);
  // A cycleway is a different carriageway class than the road of the same name, even when they touch.
  assert.equal(chainWays([streetX('r', 'A'), way('c', 'A', [[-20, 3], [80, 3]], 'cycleway')]).length, 2);
  assert.equal(chainWays([way('r', 'A', [[0, 0], [10, 0]]), way('c', 'A', [[10, 0], [10, 10]], 'cycleway')]).length, 2, 'a touching cycleway does not chain onto the road');
  // Same name but not touching: two chains. Different names: two chains. Unnamed: one per way, name ''.
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [10, 0]]), way('w2', 'A', [[50, 0], [60, 0]])]).length, 2);
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [10, 0]]), way('w2', 'B', [[10, 0], [20, 0]])]).length, 2);
  const unnamed = chainWays([way('w1', '', [[0, 0], [10, 0]]), way('w2', '', [[10, 0], [20, 0]])]);
  assert.equal(unnamed.length, 2, 'unnamed ways never chain');
  assert.ok(unnamed.every((c) => c.name === ''));
  // An ambiguous tip (two unused ways end there) is not chained from the seed way;
  // the other two ways still chain with each other from the other direction.
  const amb = chainWays([way('w1', 'A', [[0, 0], [10, 0]]), way('w2', 'A', [[10, 0], [20, 0]]), way('w3', 'A', [[10, 0], [10, 10]])]);
  assert.equal(amb.length, 2);
  assert.deepEqual(amb[0].points, [[0, 0], [10, 0]]);
  assert.deepEqual(amb[1].points, [[10, 10], [10, 0], [20, 0]]);
  // "Touching" is quantised to a 1.5 m key grid: ends 1 m apart chain, ends 2 m apart do not.
  const near1 = chainWays([way('w1', 'A', [[0, 0], [10, 0]]), way('w2', 'A', [[11, 0], [20, 0]])]);
  assert.equal(near1.length, 1, 'ends 1 m apart share the key round(10/1.5) = round(11/1.5) = 7');
  // The near-duplicate endpoint is dropped, as for exactly shared ends.
  assert.deepEqual(near1[0].points, [[0, 0], [10, 0], [20, 0]]);
  assert.deepEqual(near1[0].cumM, [0, 10, 20]);
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [10, 0]]), way('w2', 'A', [[12, 0], [20, 0]])]).length, 2, 'ends 2 m apart: keys 7 and 8 differ');
});

test('frontagesOf: the wall facing the street, its side and chainage extent', () => {
  const chains = chainWays([streetX('w', 'Teststraat')]);
  const one = frontagesOf([house('h0', 0, 1900, 15)], chains, OPTS);
  assert.equal(one.length, 1);
  // Wall samples at y=9 are 9 m off the centreline and project to chainage x+20: x=0..5 -> 20..25 m.
  assert.deepEqual(one[0], { building: 0, chain: 0, side: 1, startM: 20, endM: 25, depthM: 9, bearing: 0, corner: false });
  // Too far: a ring whose nearest wall is 40 m off the centreline is beyond reachM=30; 30 m is in.
  const far = { id: 'far', ring: [[0, 40], [5, 40], [5, 51], [0, 51], [0, 40]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.deepEqual(frontagesOf([far], chains, OPTS), []);
  const edge = { id: 'edge', ring: [[0, 30], [5, 30], [5, 41], [0, 41], [0, 30]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.equal(frontagesOf([edge], chains, OPTS)[0].depthM, 30);
  // A ring with fewer than 6 samples (a single edge) fronts nothing.
  assert.deepEqual(frontagesOf([{ id: 'sliver', ring: [[0, 9], [5, 9]], heightM: 15, year: 1900, shop: false }], chains, OPTS), []);
});

test('frontagesOf: a cycle track beside the carriageway does not win the building', () => {
  const ways = [streetX('r', 'A'), way('c', 'C', [[-20, 3], [80, 3]], 'cycleway')];
  const chains = chainWays(ways);
  const f = frontagesOf([house('h0', 0, 1900, 15)], chains, OPTS);
  // The cycleway is 6 m away (score 6+6=12 with the penalty); the road at 9 m wins with score 9.
  assert.equal(f.length, 1);
  assert.equal(f[0].chain, 0, 'the residential chain, not the cycleway');
  assert.equal(f[0].depthM, 9);
});

test('frontagesOf: a crossing street at an angle makes a corner building; a parallel one does not', () => {
  const crossing = chainWays([streetX('a', 'A'), way('b', 'B', [[50, -20], [50, 20]])]);
  const corner = frontagesOf([{ id: 'c0', ring: [[46, 9], [54, 9], [54, 18], [46, 18], [46, 9]], heightM: 12, year: 1900, shop: false }], crossing, OPTS);
  assert.equal(corner.length, 2, 'one frontage per street');
  assert.ok(corner.every((f) => f.corner), 'both frontages of a corner building are marked corner');
  assert.deepEqual(corner.map((f) => f.chain).sort(), [0, 1]);
  assert.deepEqual(corner.map((f) => f.depthM).sort((a, b) => a - b), [0, 9], 'the side street at x=50 is 0 m away, the main street 9 m');
  // Two parallel streets 6 m apart: the nearer one wins and the farther is not a corner (turn = 90° off parallel).
  const parallel = chainWays([streetX('a', 'A'), way('b', 'B', [[-20, 6], [80, 6]])]);
  const f = frontagesOf([house('h0', 0, 1900, 15)], parallel, OPTS);
  assert.equal(f.length, 1);
  assert.equal(f[0].chain, 1, 'the nearer street B at 3 m');
  assert.equal(f[0].depthM, 3);
  assert.equal(f[0].corner, false);
});

test('frontagesOf: chainage is measured along a bent street, and the far side is side -1', () => {
  // An L-shaped street: 100 m east, then 50 m north. cumM = [0, 100, 150].
  const bent = chainWays([way('b', 'Bent', [[0, 0], [100, 0], [100, 50]])]);
  // A house east of the vertical leg: its wall at x=109 is 9 m off, projecting to
  // chainage 100 + y on the second segment: y = 10..25 -> startM 110, endM 125.
  const east = { id: 'east', ring: [[109, 10], [120, 10], [120, 25], [109, 25], [109, 10]] as Pt[], heightM: 12, year: 1900, shop: false };
  const f = frontagesOf([east], bent, OPTS);
  assert.equal(f.length, 1);
  assert.equal(f[0].startM, 110, 'along includes cumM of the previous segment (100), not just t·len');
  assert.equal(f[0].endM, 125);
  assert.equal(f[0].depthM, 9);
  assert.equal(f[0].side, -1, 'east of a north-running street is the right side');
  assert.ok(Math.abs(f[0].bearing - Math.PI / 2) < 1e-12);
});

test('frontagesOf: a house past the end of the street projects onto the last vertex', () => {
  const chains = chainWays([streetX('w', 'Teststraat')]); // x from -20 to 80, cumM [0, 100]
  // The house at x=90..95 is past the end (80, 0): its wall samples project with t clamped
  // to 1, so every along is 100 and the distance is to the endpoint, hypot(10, 9) ≈ 13.45 m.
  const over = frontagesOf([house('over', 90, 1900, 15)], chains, OPTS);
  assert.equal(over.length, 1);
  assert.equal(over[0].startM, 100, 't clamps to 1 at the end: chainage 100, not 110');
  assert.equal(over[0].endM, 100);
  assert.ok(Math.abs(over[0].depthM - Math.hypot(10, 9)) < 1e-9);
});

test('frontagesOf: the wall facing the street is the near samples, not the whole outline', () => {
  const chains = chainWays([streetX('w', 'Teststraat')]);
  // A trapezoid wider at the back: front edge x=8..12 at y=9 (chainage 28..32), back x=0..20 at y=20.
  const trap = { id: 'trap', ring: [[8, 9], [12, 9], [20, 20], [0, 20], [8, 9]] as Pt[], heightM: 15, year: 1900, shop: false };
  const f = frontagesOf([trap], chains, OPTS);
  assert.equal(f.length, 1);
  assert.ok(Math.abs(f[0].startM - 28) < 1e-9, 'only samples within dmin+4 = 13 m of the street count as the wall');
  assert.ok(Math.abs(f[0].endM - 32) < 1e-9);
  assert.equal(f[0].depthM, 9);
  // A triangle needs its edge midpoints to reach 6 samples: vertices alone would be skipped.
  const tri = { id: 'tri', ring: [[0, 9], [10, 20], [20, 9], [0, 9]] as Pt[], heightM: 15, year: 1900, shop: false };
  const t = frontagesOf([tri], chains, OPTS);
  assert.equal(t.length, 1, '3 edges give 6 samples (vertices + midpoints)');
  assert.equal(t[0].startM, 20);
  assert.equal(t[0].endM, 40);
});

test('frontagesOf: what makes a second street a corner — name, class, distance, extent', () => {
  const cornerRing: EnsembleBuilding = { id: 'c0', ring: [[46, 9], [54, 9], [54, 18], [46, 18], [46, 9]], heightM: 12, year: 1900, shop: false };
  // A second chain of the SAME name (a way break) is not a crossing.
  const sameName = chainWays([streetX('a', 'A'), way('b', 'A', [[50, -20], [50, 20]])]);
  assert.equal(frontagesOf([cornerRing], sameName, OPTS).length, 1, 'same name as the first chain: not a corner');
  // A cycleway or a pedestrian way is not a corner's second street. The house at x=30 is
  // 9 m off the road and 15 m off the crossing, so the road wins and the crossing is second.
  for (const hw of ['cycleway', 'pedestrian']) {
    const ways = chainWays([streetX('a', 'A'), way('c', 'C', [[50, -20], [50, 20]], hw)]);
    const f = frontagesOf([house('n', 30, 1900, 15)], ways, OPTS);
    assert.equal(f.length, 1, `${hw} as the second street is skipped`);
    assert.equal(f[0].chain, 0);
  }
  // A second street much deeper than the first (dmin > first.dmin + 12) is not a corner.
  const crossing = chainWays([streetX('a', 'A'), way('b', 'B', [[50, -20], [50, 20]])]);
  const deep = frontagesOf([house('far', 75, 1900, 15)], crossing, OPTS);
  assert.equal(deep.length, 1, 'the crossing is 25 m away vs the road at 9 m: 25 > 9 + 12');
  // A second street the building only grazes (extent along it < 4 m) is not a corner.
  const graze = frontagesOf([house('narrow', 30, 1900, 15, false, 3)], crossing, OPTS);
  assert.equal(graze.length, 1, 'the wall on B spans only 3 m of chainage: 3 < 4');
});

test('blockFacesOf: frontages split into faces at gaps over maxGapM, sides separately', () => {
  const bs = [house('b0', 0, 1900, 15), house('b1', 15, 1900, 15), house('b2', 30, 1900, 15), house('b3', 45, 1900, 15)];
  // A 5 m gap (15-10) is not over maxGapM=5: one face of two members.
  const one = blockFacesOf([fr(0, 0, 10), fr(1, 15, 20)], bs, chainsX, OPTS);
  assert.equal(one.length, 1);
  assert.equal(one[0].id, '0:1.0');
  assert.equal(one[0].streetName, 'Test');
  assert.equal(one[0].side, 1);
  assert.deepEqual(one[0].members.map((m) => m.building), [0, 1]);
  assert.equal(one[0].startM, 0);
  assert.equal(one[0].endM, 20);
  assert.equal(one[0].lengthM, 20);
  // A 5.1 m gap splits; single-member runs are no face.
  assert.deepEqual(blockFacesOf([fr(0, 0, 10), fr(1, 15.1, 20)], bs, chainsX, OPTS), []);
  // One member alone is no face either.
  assert.deepEqual(blockFacesOf([fr(0, 0, 10)], bs, chainsX, OPTS), []);
  // The two sides of a street are different faces.
  const sides = blockFacesOf([fr(0, 0, 10, 9, 1), fr(1, 10, 20, 9, 1), fr(2, 0, 10, 9, -1), fr(3, 10, 20, 9, -1)], bs, chainsX, OPTS);
  assert.deepEqual(sides.map((f) => f.id), ['0:1.0', '0:-1.0']);
  // A back building (depth 20 m vs the 9 m building line + 6 m tolerance) is not frontage.
  const line = blockFacesOf([fr(0, 0, 10, 9), fr(1, 10, 20, 9), fr(2, 20, 30, 9), fr(3, 30, 40, 20)], bs, chainsX, OPTS);
  assert.equal(line.length, 1);
  assert.deepEqual(line[0].members.map((m) => m.building), [0, 1, 2]);
});

test('blockFacesOf: shop bands bridge one non-shop; a face is commercial over the share and the run length', () => {
  const shops = [house('s0', 0, 1900, 15, true), house('s1', 25, 1900, 15, true), house('s2', 50, 1900, 15, true), house('s3', 75, 1900, 15, true)];
  const all = blockFacesOf([fr(0, 0, 25), fr(1, 25, 50), fr(2, 50, 75), fr(3, 75, 100)], shops, chainsX, OPTS);
  assert.equal(all[0].shopShare, 1);
  assert.deepEqual(all[0].shopBands, [[0, 100]]);
  assert.equal(all[0].commercial, true, 'share 1 >= 0.35 and a 100 m band >= minShopRunM 40');
  const mixed = [house('m0', 0, 1900, 15, true), house('m1', 25, 1900, 15), house('m2', 50, 1900, 15, true), house('m3', 75, 1900, 15)];
  // Shops at 0-25 and 50-75: the single non-shop between is bridged into one 75 m band.
  const bridged = blockFacesOf([fr(0, 0, 25), fr(1, 25, 50), fr(2, 50, 75), fr(3, 75, 100)], mixed, chainsX, OPTS);
  assert.deepEqual(bridged[0].shopBands, [[0, 75]]);
  assert.equal(bridged[0].shopShare, 0.5);
  assert.equal(bridged[0].commercial, true);
  // Shops at the two ends with two non-shops between: two 25 m bands, under minShopRunM, not commercial.
  const split = blockFacesOf([fr(0, 0, 25), fr(1, 25, 50), fr(2, 50, 75), fr(3, 75, 100)], [mixed[0], mixed[1], mixed[1], mixed[2]], chainsX, OPTS);
  assert.deepEqual(split[0].shopBands, [[0, 25], [75, 100]]);
  assert.equal(split[0].commercial, false, 'share 0.5 >= 0.35 but no band reaches 40 m');
  // A band of exactly minShopRunM (40 m) makes the face commercial (the comparison is >=).
  const edgeBs = [house('e0', 0, 1900, 15, true), house('e1', 20, 1900, 15, true), house('e2', 40, 1900, 15), house('e3', 60, 1900, 15)];
  const edge = blockFacesOf([fr(0, 0, 20), fr(1, 20, 40), fr(2, 40, 60), fr(3, 60, 80)], edgeBs, chainsX, OPTS);
  assert.deepEqual(edge[0].shopBands, [[0, 40]]);
  assert.equal(edge[0].commercial, true);
  // A shop stretch shorter than min(12, minShopRunM) = 12 m is no band at all; exactly 12 m is one.
  const shortBs = [house('t0', 0, 1900, 15, true), house('t1', 5, 1900, 15, true)];
  const short = blockFacesOf([fr(0, 0, 5), fr(1, 5, 10)], shortBs, chainsX, OPTS);
  assert.deepEqual(short[0].shopBands, [], 'a 10 m shop stretch is under the 12 m floor');
  assert.equal(short[0].commercial, false);
  const twelve = blockFacesOf([fr(0, 0, 6), fr(1, 6, 12)], shortBs, chainsX, OPTS);
  assert.deepEqual(twelve[0].shopBands, [[0, 12]], 'exactly 12 m is a band (>=)');
});

test('blockFacesOf: the building line is the 25th percentile of frontage depths', () => {
  const bs = [house('q0', 0, 1900, 15), house('q1', 15, 1900, 15), house('q2', 30, 1900, 15), house('q3', 45, 1900, 15)];
  // Depths [9, 9, 20, 20]: quantile(0.25) = 9 (sorted index floor(0.25·4) = 1), so the two 20 m
  // back buildings stand behind the 9 + 6 m line and are not frontage.
  const f = blockFacesOf([fr(0, 0, 10, 9), fr(1, 10, 20, 9), fr(2, 20, 30, 20), fr(3, 30, 40, 20)], bs, chainsX, OPTS);
  assert.equal(f.length, 1);
  assert.deepEqual(f[0].members.map((m) => m.building), [0, 1]);
});

test('ensemblesOf: one builder\'s run joins on year +-2, height +-1.6 m, and never spans over maxYearSpan', () => {
  const bs = [house('b0', 0, 1900, 15), house('b1', 5, 1901, 15.2), house('b2', 10, 1902, 15)];
  const f = face('F', [fr(0, 0, 10), fr(1, 10, 20), fr(2, 20, 30)]);
  const one = ensemblesOf(f, bs, OPTS);
  assert.equal(one.length, 1);
  assert.equal(one[0].id, 'F#0');
  assert.equal(one[0].faceId, 'F');
  assert.deepEqual(one[0].buildings, [0, 1, 2]);
  assert.equal(one[0].startM, 0);
  assert.equal(one[0].endM, 30);
  assert.equal(one[0].year, 1901, 'median of 1900, 1901, 1902');
  assert.equal(one[0].eaveM, 15, 'median wall height');
  assert.deepEqual(one[0].snappedM, [15, 15, 15], 'the 15.2 m house snaps to the eave within snapEavesM=1.2');
  assert.equal(one[0].seed, 'b0');
  assert.deepEqual(one[0].plotWidthsM, [10, 10, 10]);
  // Years 1900,1902,1904,1906 chain (each +-2, span from the first <= 6), 1908 would span 8: new run.
  const spanBs = [1900, 1902, 1904, 1906, 1908].map((y, i) => house(`y${i}`, i * 5, y, 15));
  const span = ensemblesOf(face('G', [fr(0, 0, 5), fr(1, 5, 10), fr(2, 10, 15), fr(3, 15, 20), fr(4, 20, 25)]), spanBs, OPTS);
  assert.deepEqual(span.map((e) => e.buildings.length), [4, 1]);
  assert.equal(span[0].year, 1903, 'median of 1900,1902,1904,1906 = (1902+1904)/2');
  assert.equal(span[1].year, 1908);
  // Height +-1.6 m: 15 vs 16.5 (diff 1.5) joins, 15 vs 16.7 (diff 1.7) breaks.
  const hBs = [house('h0', 0, 1900, 15), house('h1', 5, 1900, 16.5)];
  assert.equal(ensemblesOf(face('H', [fr(0, 0, 5), fr(1, 5, 10)]), hBs, OPTS).length, 1);
  const hBs2 = [house('h0', 0, 1900, 15), house('h1', 5, 1900, 16.7)];
  assert.equal(ensemblesOf(face('H', [fr(0, 0, 5), fr(1, 5, 10)]), hBs2, OPTS).length, 2);
  // A null year never joins; an all-null run reports year null.
  const nBs = [house('n0', 0, null, 15), house('n1', 5, 1900, 15)];
  const n = ensemblesOf(face('N', [fr(0, 0, 5), fr(1, 5, 10)]), nBs, OPTS);
  assert.equal(n.length, 2);
  assert.equal(n[0].year, null);
  // Even count: median of 15 and 16 is 15.5; both snap to it.
  const eBs = [house('e0', 0, 1900, 15), house('e1', 5, 1900, 16)];
  const e = ensemblesOf(face('E', [fr(0, 0, 5), fr(1, 5, 10)]), eBs, OPTS);
  assert.equal(e[0].eaveM, 15.5);
  assert.deepEqual(e[0].snappedM, [15.5, 15.5]);
  // A member further than snapEavesM from the eave keeps its own height.
  const sBs = [house('s0', 0, 1900, 15), house('s1', 5, 1900, 15), house('s2', 10, 1900, 16.5)];
  const s = ensemblesOf(face('S', [fr(0, 0, 5), fr(1, 5, 10), fr(2, 10, 15)]), sBs, OPTS);
  assert.equal(s[0].eaveM, 15);
  assert.deepEqual(s[0].snappedM, [15, 15, 16.5], '|16.5-15| = 1.5 > 1.2, not snapped');
});

// The synthetic block from scripts/check-street-ensembles.ts: a street along x, seven
// 5 m houses on its north side, a 12 m gap before the last one. Expected values are
// that script's own assertions.
test('analyseStreets: chains, frontages, faces, ensembles and ensembleOf in one call', () => {
  const syn = (i: number, x0: number, year: number | null, h: number, shop = true): EnsembleBuilding => house(`syn${i}`, x0, year, h, shop);
  const bs = [syn(0, 0, 1899, 15), syn(1, 5, 1900, 15.2), syn(2, 10, 1901, 15), syn(3, 15, 1960, 15), syn(4, 20, 1900, 24), syn(5, 25, 1900, 15), syn(6, 42, 1900, 15, false)];
  const ways = [streetX('w', 'Teststraat')];
  const a = analyseStreets(bs, ways);
  assert.equal(a.chains.length, 1);
  assert.equal(a.frontages.length, 7);
  assert.equal(a.faces.length, 1, 'the 12 m gap leaves a one-house stub, which is no face');
  assert.equal(a.faces[0].members.length, 6);
  assert.equal(a.faces[0].lengthM, 30, 'chainage 20..50 m');
  assert.deepEqual(a.faces[0].shopBands, [[20, 50]]);
  assert.equal(a.faces[0].commercial, false, 'the 30 m shop band is under minShopRunM=40');
  assert.deepEqual(a.ensembles.map((e) => e.buildings.length), [3, 1, 1, 1], 'a 3-house builder run, then three singles');
  assert.equal(a.ensembles[0].eaveM, 15, 'the run keeps one eave line');
  assert.deepEqual(a.ensembles[0].snappedM, [15, 15, 15], 'the 15.2 m house snaps to the run\'s eave');
  assert.deepEqual([...a.ensembleOf], [0, 0, 0, 1, 2, 3, -1], 'the stub after the gap belongs to no face');
  // Options flow through: maxGapM 20 swallows the 12 m gap.
  const wide = analyseStreets(bs, ways, { maxGapM: 20 });
  assert.equal(wide.faces.length, 1);
  assert.equal(wide.faces[0].members.length, 7);
  assert.deepEqual(wide.ensembles.map((e) => e.buildings.length), [3, 1, 1, 2]);
  assert.equal(wide.ensembleOf[6], 3);
  // Empty input.
  const empty = analyseStreets([], []);
  assert.deepEqual(empty.chains, []);
  assert.deepEqual(empty.frontages, []);
  assert.deepEqual(empty.faces, []);
  assert.deepEqual(empty.ensembles, []);
  assert.equal(empty.ensembleOf.length, 0);
});

test('chainWays: the 1.5 m touch key applies on both axes; arc length follows off-axis segments', () => {
  // round(y/1.5): 10 -> 7 and 11 -> 7 chain on the y axis too (a floor would give 6 vs 7).
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [0, 10]]), way('w2', 'A', [[0, 11], [0, 20]])]).length, 1);
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [0, 10]]), way('w2', 'A', [[0, 12], [0, 20]])]).length, 2);
  // The key divides by 1.5: ends 0.2 and 0.7 m apart share round(x/1.5) = 0 but not round(x*1.5) (0 vs 1).
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [0.2, 0]]), way('w2', 'A', [[0.7, 0], [5, 0]])]).length, 1);
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [0, 0.2]]), way('w2', 'A', [[0, 0.7], [0, 5]])]).length, 1);
  // A 1.875 m key grid: 0.9 and 1.1 chain at 1.5 (round(0.6) = round(0.733) = 1) but not at 1.875 (0 vs 1);
  // 0.7 and 0.8 do not chain at 1.5 (0 vs 1) but would at 1.875 (0 vs 0).
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [0.9, 0]]), way('w2', 'A', [[1.1, 0], [5, 0]])]).length, 1);
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [0.7, 0]]), way('w2', 'A', [[0.8, 0], [5, 0]])]).length, 2);
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [0, 0.9]]), way('w2', 'A', [[0, 1.1], [0, 5]])]).length, 1);
  assert.equal(chainWays([way('w1', 'A', [[0, 0], [0, 0.7]]), way('w2', 'A', [[0, 0.8], [0, 5]])]).length, 2);
  // cumM sums the real segment lengths, including the y difference (not the y sum).
  const bent = chainWays([way('w1', 'A', [[0, 3], [10, 5]]), way('w2', 'A', [[10, 5], [20, 9]])]);
  assert.equal(bent.length, 1);
  assert.ok(Math.abs(bent[0].cumM[1] - Math.hypot(10, 2)) < 1e-9);
  assert.ok(Math.abs(bent[0].cumM[2] - (Math.hypot(10, 2) + Math.hypot(10, 4))) < 1e-9);
});

test('blockFacesOf: the building line is quantile(depths, 0.25) over sorted depths', () => {
  const bs4 = [0, 1, 2, 3].map((i) => house(`q${i}`, i * 15, 1900, 15));
  // Unsorted depths [30, 9, 9]: sorted [9, 9, 30], floor(0.25*3) = 0 -> line 9, keep <= 15.
  const unsorted = blockFacesOf([fr(0, 0, 10, 30), fr(1, 10, 20, 9), fr(2, 20, 30, 9)], bs4, chainsX, OPTS);
  assert.deepEqual(unsorted.map((f) => f.members.map((m) => m.building)), [[1, 2]]);
  // Four depths [9, 16, 20, 30]: line = s[1] = 16 (floor(0.25*4) = 1), keep <= 22 -> three members.
  const four = blockFacesOf([fr(0, 0, 10, 9), fr(1, 10, 20, 16), fr(2, 20, 30, 20), fr(3, 30, 40, 30)], bs4, chainsX, OPTS);
  assert.deepEqual(four[0].members.map((m) => m.building), [0, 1, 2]);
  // Five depths [9, 10, 17, 20, 30]: floor(0.25*5) = 1 -> line 10 (ceil would give 2 -> 17).
  const bs5 = [0, 1, 2, 3, 4].map((i) => house(`p${i}`, i * 15, 1900, 15));
  const five = blockFacesOf([fr(0, 0, 10, 9), fr(1, 10, 20, 10), fr(2, 20, 30, 17), fr(3, 30, 40, 20), fr(4, 40, 50, 30)], bs5, chainsX, OPTS);
  assert.deepEqual(five[0].members.map((m) => m.building), [0, 1]);
  // Seven depths: floor(0.25*7) = 1 vs floor(0.3125*7) = 2 -> line 12 vs 15.
  const bs7 = [0, 1, 2, 3, 4, 5, 6].map((i) => house(`r${i}`, i * 15, 1900, 15));
  const seven = blockFacesOf(
    [fr(0, 0, 10, 9), fr(1, 10, 20, 12), fr(2, 20, 30, 15), fr(3, 30, 40, 20), fr(4, 40, 50, 25), fr(5, 50, 60, 30), fr(6, 60, 70, 35)],
    bs7, chainsX, OPTS,
  );
  assert.deepEqual(seven[0].members.map((m) => m.building), [0, 1, 2], 'line 12 keeps depths <= 18');
});

test('blockFacesOf: a short building inside a longer one\'s stretch does not cut the face', () => {
  const bs = [house('long', 0, 1900, 15), house('short', 5, 1900, 15), house('next', 40, 1900, 15)];
  // The short one ends at 10 m, the long one at 38 m: the next starts 2 m past the long one, so there is no gap.
  const f = blockFacesOf([fr(0, 0, 38), fr(1, 5, 10), fr(2, 40, 50)], bs, chainsX, OPTS);
  assert.deepEqual(f.map((x) => x.members.map((m) => m.building)), [[0, 1, 2]]);
});

test('blockFacesOf: the line tolerance is inclusive; members sort by startM; runs split and restart', () => {
  const bs = [house('a', 0, 1900, 15), house('b', 15, 1900, 15), house('c', 30, 1900, 15)];
  // Depths [9, 9, 15]: line 9 + 6 = 15, and 15 <= 15 keeps the third member.
  const incl = blockFacesOf([fr(0, 0, 10, 9), fr(1, 10, 20, 9), fr(2, 20, 30, 15)], bs, chainsX, OPTS);
  assert.deepEqual(incl[0].members.map((m) => m.building), [0, 1, 2]);
  // Inserted out of order, the face still sorts by startM.
  const reordered = blockFacesOf([fr(1, 10, 20, 9), fr(0, 0, 10, 9)], bs, chainsX, OPTS);
  assert.deepEqual(reordered[0].members.map((m) => m.building), [0, 1]);
  // 10 m gaps split three runs of two; each run starts fresh (reach resets at every flush).
  const bs6 = [0, 1, 2, 3, 4, 5].map((i) => house(`g${i}`, i * 15, 1900, 15));
  const three = blockFacesOf(
    [fr(0, 0, 10, 9), fr(1, 10, 20, 9), fr(2, 30, 40, 9), fr(3, 40, 50, 9), fr(4, 60, 70, 9), fr(5, 70, 80, 9)],
    bs6, chainsX, OPTS,
  );
  assert.deepEqual(three.map((f) => f.members.map((m) => m.building)), [[0, 1], [2, 3], [4, 5]]);
});

test('blockFacesOf: shopShare >= commercialShare is inclusive at exactly 0.35', () => {
  // Twenty 6 m plots, shops on the first seven: share 7/20 = 0.35 exactly, band [0, 42] >= 40.
  const many = Array.from({ length: 20 }, (_, i) => house(`s${i}`, i * 20, 1900, 15, i < 7));
  const fronts = many.map((_, i) => fr(i, i * 6, i * 6 + 6, 9));
  const face = blockFacesOf(fronts, many, chainsX, OPTS);
  assert.equal(face.length, 1);
  assert.equal(face[0].shopShare, 0.35);
  assert.deepEqual(face[0].shopBands, [[0, 42]]);
  assert.equal(face[0].commercial, true, 'share 0.35 >= 0.35 and band 42 >= 40');
});

test('shopBands: a band is kept by its length b - a, not by b + a', () => {
  const bs = [house('x0', 0, 1900, 15, true), house('x1', 20, 1900, 15)];
  // One shop spanning [2, 12]: length 10 < 12 -> no band (b + a = 14 would pass).
  const f = blockFacesOf([fr(0, 2, 12, 9), fr(1, 12, 20, 9)], bs, chainsX, OPTS);
  assert.deepEqual(f[0].shopBands, []);
  assert.equal(f[0].commercial, false);
});

test('ensemblesOf: null years never join each other; the year and height tolerances are inclusive', () => {
  // Two unknown-year houses of the same height are still two runs.
  const nn = [house('n0', 0, null, 15), house('n1', 5, null, 15)];
  const two = ensemblesOf(face('N', [fr(0, 0, 5), fr(1, 5, 10)]), nn, OPTS);
  assert.equal(two.length, 2);
  assert.deepEqual(two.map((e) => e.year), [null, null]);
  // Years 1900 and 1903 (diff 3 > 2) never join, even though the span 3 <= maxYearSpan 6.
  const y = [house('y0', 0, 1900, 15), house('y1', 5, 1903, 15)];
  assert.equal(ensemblesOf(face('Y', [fr(0, 0, 5), fr(1, 5, 10)]), y, OPTS).length, 2);
  // Height diff exactly 1.6 joins (<=; 1 and 2.6 differ by exactly 1.6 in float).
  const h = [house('h0', 0, 1900, 1), house('h1', 5, 1900, 2.6)];
  assert.equal(ensemblesOf(face('H', [fr(0, 0, 5), fr(1, 5, 10)]), h, OPTS).length, 1);
  // A member exactly snapEavesM = 1.2 m from the eave snaps to it (<=; 2 - 0.8 is exactly 1.2).
  const s = [house('s0', 0, 1900, 0.8), house('s1', 5, 1900, 0.8), house('s2', 10, 1900, 2)];
  const e = ensemblesOf(face('S', [fr(0, 0, 5), fr(1, 5, 10), fr(2, 10, 15)]), s, OPTS);
  assert.equal(e[0].eaveM, 0.8);
  assert.deepEqual(e[0].snappedM, [0.8, 0.8, 0.8]);
});

test('frontagesOf: a repeated vertex in a street is skipped; the nearest segment wins; ties keep the first', () => {
  // A chain with a zero-length first segment: the degenerate segment must not win.
  const dup = chainWays([way('w', 'A', [[0, 0], [0, 0], [100, 0]])]);
  const f = frontagesOf([house('h', 0, 1900, 15)], dup, OPTS);
  assert.equal(f.length, 1);
  assert.deepEqual({ startM: f[0].startM, endM: f[0].endM, depthM: f[0].depthM }, { startM: 0, endM: 5, depthM: 9 });
  // On a bent street the closest segment (the horizontal leg), not the last one, gives the wall.
  const bent = chainWays([way('b', 'B', [[0, 0], [100, 0], [100, 50]])]);
  const g = frontagesOf([house('h2', 40, 1900, 15)], bent, OPTS);
  assert.equal(g.length, 1);
  assert.equal(g[0].depthM, 9);
  assert.equal(g[0].startM, 40);
  assert.equal(g[0].endM, 45);
  // A there-and-back street ties seg1 and seg2 at every wall sample: the first segment wins.
  const back = chainWays([way('t', 'T', [[0, 0], [100, 0], [0, 0]])]);
  const tr = { id: 'tr', ring: [[45, 9], [55, 9], [55, 20], [45, 20], [45, 9]] as Pt[], heightM: 15, year: 1900, shop: false };
  const t = frontagesOf([tr], back, OPTS);
  assert.equal(t.length, 1);
  assert.ok(Math.abs(t[0].startM - 45) < 1e-9);
  assert.ok(Math.abs(t[0].endM - 55) < 1e-9, 'the first segment wins the tie (the second would give 145..155)');
});

test('frontagesOf: side and bearing come from the closest wall sample via the cross product', () => {
  // Diagonal street y = x; a sliver SE of it: cross = dx*(py-ay) - dy*(px-ax) < 0 -> side -1.
  const diag = chainWays([way('d', 'D', [[0, 0], [100, 100]])]);
  const sliver = { id: 'sl', ring: [[3, 0.2], [3.1, 0.2], [3.1, 0.25], [3, 0.25], [3, 0.2]] as Pt[], heightM: 15, year: 1900, shop: false };
  const f = frontagesOf([sliver], diag, OPTS);
  assert.equal(f.length, 1);
  assert.equal(f[0].side, -1);
  assert.ok(Math.abs(f[0].depthM - 2.75 / Math.SQRT2) < 1e-9);
  // The same slivers beside a diagonal through (10, 10): SE side -1, NW side +1 (the ends of
  // the cross product must be the right coordinates).
  const diag2 = chainWays([way('e', 'E', [[10, 10], [110, 110]])]);
  const se = { id: 'se', ring: [[13, 10.2], [13.1, 10.2], [13.1, 10.25], [13, 10.25], [13, 10.2]] as Pt[], heightM: 15, year: 1900, shop: false };
  const nw = { id: 'nw', ring: [[10.2, 13], [10.2, 13.1], [10.25, 13.1], [10.25, 13], [10.2, 13]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.equal(frontagesOf([se], diag2, OPTS)[0].side, -1);
  assert.equal(frontagesOf([nw], diag2, OPTS)[0].side, 1);
  // A sample exactly on a vertical side street: cross = 0 -> side 1 (the >= is inclusive).
  const crossing = chainWays([streetX('a', 'A'), way('b', 'B', [[50, -20], [50, 20]])]);
  const cornerRing: EnsembleBuilding = { id: 'c0', ring: [[46, 9], [54, 9], [54, 18], [46, 18], [46, 9]], heightM: 12, year: 1900, shop: false };
  const c = frontagesOf([cornerRing], crossing, OPTS);
  assert.equal(c.length, 2);
  assert.equal(c.find((x) => x.chain === 1)!.side, 1, 'cross = 0 on the side street gives side 1');
  // The near-sample reduce picks the minimum, not the first or the last wall sample.
  const lbent = chainWays([way('l', 'L', [[0, 0], [100, 0], [100, 100]])]);
  const r1 = { id: 'r1', ring: [[95, -3], [105, -3], [105, 3], [95, 3], [95, -3]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.equal(frontagesOf([r1], lbent, OPTS)[0].side, 1, 'the on-line sample (cross 0) is nearest, not the first');
  const r2 = { id: 'r2', ring: [[95, 0], [105, 3], [105, -3], [95, -3], [95, 0]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.equal(frontagesOf([r2], lbent, OPTS)[0].side, 1, '...nor the last');
});

test('frontagesOf: the wall window is dmin + 4 inclusive, and the cycleway penalty is exactly 6', () => {
  const chains = chainWays([streetX('w', 'Teststraat')]);
  // Diamond ring: dmin 9 at (5,9); samples at d = 13 = dmin+4 sit at the extent ends.
  const diamond = { id: 'dia', ring: [[0, 13], [5, 9], [10, 14], [5, 22], [0, 13]] as Pt[], heightM: 15, year: 1900, shop: false };
  const d = frontagesOf([diamond], chains, OPTS);
  assert.equal(d.length, 1);
  assert.equal(d[0].depthM, 9);
  assert.ok(Math.abs(d[0].startM - 20) < 1e-9, 'the sample at d = dmin+4 (x=0) is inside the window');
  assert.ok(Math.abs(d[0].endM - 27.5) < 1e-9, 'a dmin+5 window would reach x=10 (endM 30)');
  // A cycleway 3 m away (score 3+6 = 9) still beats a road 9.2 m away (9.2).
  const cw = chainWays([streetX('r', 'A'), way('c', 'C', [[-20, 6.2], [80, 6.2]], 'cycleway')]);
  const near = frontagesOf([{ id: 'h', ring: [[0, 9.2], [5, 9.2], [5, 20], [0, 20], [0, 9.2]] as Pt[], heightM: 15, year: 1900, shop: false }], cw, OPTS);
  assert.equal(near[0].chain, 1, 'score 3+6 = 9 < 9.2: the cycleway still wins');
  assert.ok(Math.abs(near[0].depthM - 3) < 1e-9);
  // The non-cycleway penalty is 0: with the track at 3.5 m (score 9.5) the road at 9 wins.
  const cw2 = chainWays([streetX('r', 'A'), way('c', 'C', [[-20, 5.5], [80, 5.5]], 'cycleway')]);
  const road = frontagesOf([house('h2', 0, 1900, 15)], cw2, OPTS);
  assert.equal(road[0].chain, 0, 'road score 9 (+0) < 3.5+6 = 9.5');
});

test('frontagesOf: the corner tests at their exact limits', () => {
  const crossing = (bx: number) => chainWays([streetX('a', 'A'), way('b', 'B', [[bx, -20], [bx, 20]])]);
  // dmin on B exactly first.dmin + 12 = 21 -> still a corner (the check is >).
  assert.equal(frontagesOf([house('n', 30, 1900, 15)], crossing(56), OPTS).length, 2, 'dmin 21 = 9 + 12 is not > 21');
  // dmin 24 is > 9 + 12 but not > 9 + 15 -> no corner under the 12 m rule.
  assert.equal(frontagesOf([house('n', 30, 1900, 15)], crossing(59), OPTS).length, 1, 'dmin 24 > 9 + 12');
  // Wall extent on B exactly 4 m -> a corner (the check is < 4).
  const ext4 = { id: 'e4', ring: [[30, 9], [35, 9], [35, 13], [30, 13], [30, 9]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.equal(frontagesOf([ext4], crossing(50), OPTS).length, 2, 'extent 4 is not < 4');
  // Extent 4.5: a corner under the 4 m rule, not under a 5 m rule.
  const ext45 = { id: 'e45', ring: [[30, 9], [35, 9], [35, 13.5], [30, 13.5], [30, 9]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.equal(frontagesOf([ext45], crossing(50), OPTS).length, 2, 'extent 4.5 is not < 4');
  // Perpendicular diagonals: a corner (the turn term is bearing difference based).
  const diagA = chainWays([way('a', 'A', [[0, 0], [100, 100]]), way('b', 'B', [[60, 40], [40, 60]])]);
  const corner = { id: 'k', ring: [[46, 46], [54, 46], [54, 54], [46, 54], [46, 46]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.equal(frontagesOf([corner], diagA, OPTS).length, 2, 'perpendicular diagonals: a corner');
  // Second street at bearing 1.0 rad through the crossing: turn 0.57 <= pi/2 - 0.6 -> a corner.
  const hx = { id: 'f', ring: [[46, -4], [54, -4], [54, 4], [46, 4], [46, -4]] as Pt[], heightM: 15, year: 1900, shop: false };
  const b1 = [[50 - 30 * Math.cos(1), -30 * Math.sin(1)], [50 + 30 * Math.cos(1), 30 * Math.sin(1)]] as Pt[];
  assert.equal(frontagesOf([hx], chainWays([streetX('a', 'A'), way('b', 'B', b1)]), OPTS).length, 2, 'turn 0.57 is inside the band');
  // Bearing 0.6708: turn 0.9 <= pi/2 - 0.6 but > pi/2 - 0.75.
  const b2 = [[50 - 30 * Math.cos(0.6708), -30 * Math.sin(0.6708)], [50 + 30 * Math.cos(0.6708), 30 * Math.sin(0.6708)]] as Pt[];
  assert.equal(frontagesOf([hx], chainWays([streetX('a', 'A'), way('b', 'B', b2)]), OPTS).length, 2, 'turn 0.9 is inside the 0.6 band');
  // Bearing 2.5 rad: turn 0.929 <= pi/2 - 0.6, but with a pi/2.5 divisor the turn is 1.24 -> not a corner.
  const b3 = [[50 - 30 * Math.cos(2.5), -30 * Math.sin(2.5)], [50 + 30 * Math.cos(2.5), 30 * Math.sin(2.5)]] as Pt[];
  assert.equal(frontagesOf([hx], chainWays([streetX('a', 'A'), way('b', 'B', b3)]), OPTS).length, 2, 'turn 0.929 is inside the band');
  // Three streets crossing at one corner building: the loop breaks after the first crossing.
  const triple = chainWays([streetX('a', 'A'), way('b', 'B', [[50, -20], [50, 40]]), way('c', 'C', [[30, -10], [70, 30]])]);
  const at = { id: 't', ring: [[46, 6], [54, 6], [54, 14], [46, 14], [46, 6]] as Pt[], heightM: 15, year: 1900, shop: false };
  const t = frontagesOf([at], triple, OPTS);
  assert.equal(t.length, 2, 'only one corner frontage is added');
  assert.deepEqual(t.map((x) => x.chain).sort(), [1, 2]);
});

test('frontagesOf: the chain grid covers every touched cell, and the scan reaches the boundary cells', () => {
  // A diagonal chain: buildings near both ends are found (low and high cells on both axes).
  const diag = chainWays([way('d', 'D', [[10, 80], [90, 20]])]);
  const endA = { id: 'eA', ring: [[6, 74], [16, 74], [16, 84], [6, 84], [6, 74]] as Pt[], heightM: 15, year: 1900, shop: false };
  const endB = { id: 'eB', ring: [[84, 16], [94, 16], [94, 26], [84, 26], [84, 16]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.equal(frontagesOf([endA], diag, OPTS).length, 1, 'near the (10,80) end');
  assert.equal(frontagesOf([endB], diag, OPTS).length, 1, 'near the (90,20) end');
  // The same diagonal drawn in the other direction covers the same cells.
  const diagR = chainWays([way('dr', 'DR', [[90, 20], [10, 80]])]);
  assert.equal(frontagesOf([endA], diagR, OPTS).length, 1, 'reversed diagonal near the (10,80) end');
  assert.equal(frontagesOf([endB], diagR, OPTS).length, 1, 'reversed diagonal near the (90,20) end');
  // A street living only in the last scanned cell on each axis is still found.
  const right = chainWays([way('s', 'S', [[45, 0], [70, 0]])]);
  const lowRight = { id: 'lr', ring: [[35, -4], [40, -4], [40, 5], [35, 5], [35, -4]] as Pt[], heightM: 15, year: 1900, shop: false };
  const rf = frontagesOf([lowRight], right, OPTS);
  assert.equal(rf.length, 1);
  assert.ok(Math.abs(rf[0].depthM - Math.hypot(5, 0.5)) < 1e-9);
  const up = chainWays([way('t', 'T', [[50, 85], [50, 110]])]);
  const highUp = { id: 'hu', ring: [[40, 75], [45, 75], [45, 86], [40, 86], [40, 75]] as Pt[], heightM: 15, year: 1900, shop: false };
  const uf = frontagesOf([highUp], up, OPTS);
  assert.equal(uf.length, 1);
  assert.ok(Math.abs(uf[0].depthM - 5) < 1e-9, 'the (45,86) sample is 5 m off the street');
  // A street living only in the first scanned cell on each axis.
  const left = chainWays([way('u', 'U', [[-35, 40], [-1, 40]])]);
  const lowLeft = { id: 'll', ring: [[25, 35], [30, 35], [30, 46], [25, 46], [25, 35]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.equal(frontagesOf([lowLeft], left, OPTS).length, 1, 'street in the gx=-1 cell');
  const down = chainWays([way('v', 'V', [[55, -10], [80, -10]])]);
  const lowDown = { id: 'ld', ring: [[60, 0], [65, 0], [65, 11], [60, 11], [60, 0]] as Pt[], heightM: 15, year: 1900, shop: false };
  assert.equal(frontagesOf([lowDown], down, OPTS).length, 1, 'street in the gy=-1 cell');
  // A far street reached only because the scan box is reachM + the ring's radius (reachM 90).
  const wide = { id: 'w', ring: [[0, 40], [50, 40], [50, 44], [0, 44], [0, 40]] as Pt[], heightM: 15, year: 1900, shop: false };
  const farRight = chainWays([way('f', 'F', [[130, 0], [130, 84]])]);
  const wf = frontagesOf([wide], farRight, { ...OPTS, reachM: 90 });
  assert.equal(wf.length, 1);
  assert.ok(Math.abs(wf[0].depthM - 80) < 1e-9);
  const farUp = chainWays([way('g', 'G', [[0, 130], [50, 130]])]);
  const wu = frontagesOf([wide], farUp, { ...OPTS, reachM: 90 });
  assert.equal(wu.length, 1);
  assert.ok(Math.abs(wu[0].depthM - 86) < 1e-9);
  // The ring radius in the scan box is the max sample distance (reachM 72, street 70 m away).
  const wide2 = { id: 'w2', ring: [[0, 40], [60, 40], [60, 44], [0, 44], [0, 40]] as Pt[], heightM: 15, year: 1900, shop: false };
  const wf2 = frontagesOf([wide2], farRight, { ...OPTS, reachM: 72 });
  assert.equal(wf2.length, 1);
  assert.ok(Math.abs(wf2[0].depthM - 70) < 1e-9);
});

test('analyseStreets: a corner building belongs to its first (lowest-index) ensemble', () => {
  const ways = [streetX('a', 'A'), way('b', 'B', [[50, -20], [50, 20]])];
  const corner: EnsembleBuilding = { id: 'c0', ring: [[46, 9], [54, 9], [54, 18], [46, 18], [46, 9]], heightM: 12, year: 1900, shop: false };
  const h1 = house('h1', 36, 1900, 15), h2 = house('h2', 41, 1900, 15);
  const east: EnsembleBuilding = { id: 'e0', ring: [[55, 10], [60, 10], [60, 19], [55, 19], [55, 10]], heightM: 12, year: 1900, shop: false };
  const a = analyseStreets([corner, h1, h2, east], ways);
  const owners = a.ensembles.flatMap((e, ei) => (e.buildings.includes(0) ? [ei] : []));
  assert.equal(owners.length, 2, 'the corner building fronts two faces, so two ensembles');
  assert.equal(a.ensembleOf[0], Math.min(...owners), 'ensembleOf keeps the first ensemble that claimed it');
});

test('ensembleLook: one FNV-1a hash of the seed feeds the wall and bay picks', () => {
  const ens = (seed: string, eaveM = 10): Ensemble => ({
    id: 'e', faceId: 'f', buildings: [0], startM: 0, endM: 10, year: 1900, eaveM, snappedM: [eaveM], seed, plotWidthsM: [10],
  });
  // FNV-1a of 'a' by hand: h = 2166136261; h ^= 97; h = imul(h, 16777619); h >>> 0 = 3826002220.
  // wallPick = h >>> 7 = 29890642, bayPick = h >>> 4 = 239125138.
  assert.deepEqual(ensembleLook(ens('a', 12.5)), { seed: 'a', wallPick: 29890642, bayPick: 239125138, eaveM: 12.5 });
  // FNV-1a of 'syn0' = 947591575; >>> 7 = 7403059, >>> 4 = 59224473.
  assert.deepEqual(ensembleLook(ens('syn0')), { seed: 'syn0', wallPick: 7403059, bayPick: 59224473, eaveM: 10 });
  assert.deepEqual(ensembleLook(ens('a')), ensembleLook(ens('a')), 'deterministic');
});
