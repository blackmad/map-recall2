// railJoins.ts (lane R2-A 2026-11-13): the city-wide rail join check's geometry and verdicts, and the profile rules it
// drove (railProfile.ts islands and abutments, railTracks.ts UNDER_STREET_M).
import test from 'node:test';
import assert from 'node:assert/strict';
import { bedOrSetInRails, SET_IN_TOP_LIFT_M, trackAt, joinSites, judgeCrossing, judgeFree, judgeJoin, measureJoin, railRoadCrossings, ratchet, resample, SAMPLE_M, JOIN_REACH_M, STEP_MAX_M, type RoadLine } from './railJoins.ts';
import { railLevels, levelAt, ISLAND_M } from './railProfile.ts';
import { crossingTest, onStreetTest, railMeshes, PAVED_RAIL, RAIL_SECTION, UNDER_STREET_M, type RailWay } from './railTracks.ts';
import type { Vec2 } from './surface.ts';

const way = (points: Vec2[], bridge = false, kind: RailWay['kind'] = 'rail'): RailWay => ({ kind, bridge, service: false, points });

test('join sites: both ends of a bridge between two approaches, ±8 m every 0.5 m; a free end; a split gap snaps', () => {
  const ways = [way([[-50, 0], [0, 0]]), way([[0, 0], [30, 0]], true), way([[30, 0], [80, 0]])];
  const sites = joinSites(ways);
  assert.equal(sites.length, 2);
  for (const s of sites) {
    assert.equal(s.cls, 'join');
    assert.equal(s.path.length, 2 * JOIN_REACH_M / SAMPLE_M + 1);
    assert.deepEqual(s.path[s.join], s.at);
  }
  // A bridge whose far end meets nothing: one join, one free end.
  const free = joinSites([way([[-50, 0], [0, 0]]), way([[0, 0], [30, 0]], true)]);
  assert.deepEqual(free.map(s => s.cls).sort(), ['free', 'join']);
  // OSM split 2 m short of the approach: snapped (railProfile SNAP_M), the gap recorded.
  const gap = joinSites([way([[-50, 0], [-2, 0]]), way([[0, 0], [30, 0]], true)]).filter(s => s.cls === 'join');
  assert.equal(gap.length, 1);
  assert.equal(gap[0].gap, 2);
  // Short interleaved chain: bridge 23 m, ground 10 m, bridge 23 m: the ground side walks on through the next bridge.
  const chain = joinSites([way([[-50, 0], [0, 0]]), way([[0, 0], [23, 0]], true), way([[23, 0], [33, 0]]), way([[33, 0], [56, 0]], true), way([[56, 0], [90, 0]])]);
  assert.equal(chain.length, 4);
  // The partition: only the sites whose join point a cell accepts.
  assert.equal(joinSites(ways, p => p[0] < 10).length, 1);
});

test('measureJoin: continuity picks the bed of this track over one under it; steps, gaps and slopes are judged', () => {
  const path = resample([[-8, 0], [8, 0]], SAMPLE_M), join = 16;
  // A bed at +4 with another bed at 0 under the bridge's half: the path keeps to +4.
  const smooth = measureJoin(path, join, x => (x > 0 ? [0, 4] : [4]));
  assert.equal(smooth.missing, 0);
  assert.equal(smooth.maxStep, 0);
  const site = joinSites([way([[-50, 0], [0, 0]]), way([[0, 0], [30, 0]], true)])[0];
  assert.equal(judgeJoin(site, smooth), null);
  // The Lelylaan step: the approach falls 1.5 m at the deck's end.
  const step = measureJoin(path, join, x => [x < 0 ? 2.4 : 3.9]);
  const f = judgeJoin(site, step);
  assert.ok(f && f.reasons.some(r => r.startsWith('step')), JSON.stringify(f));
  assert.ok(step.maxStep > STEP_MAX_M);
  // A hole in the bed at the join.
  const hole = measureJoin(path, join, x => (Math.abs(x) < 0.3 ? [] : [3]));
  assert.ok(judgeJoin(site, hole)?.reasons[0].includes('without ballast'));
  // A ramp at 3 % on a main line passes (cap 4.5 %); at 6 % it fails.
  assert.equal(judgeJoin(site, measureJoin(path, join, x => [0.03 * x])), null);
  assert.ok(judgeJoin(site, measureJoin(path, join, x => [0.06 * x]))?.reasons[0].startsWith('slope'));
});

test('free ends: the floor meets land within 3 m, or it floats', () => {
  const [site] = joinSites([way([[0, 0], [30, 0]], true)]).filter(s => s.at[0] === 0);
  assert.equal(judgeFree(site, 0.32, 0.32, () => [0], () => []), null);
  const f = judgeFree(site, 4.32, 0.32, () => [0], () => []);
  assert.ok(f && f.reasons[0].startsWith('floats 4.00'));
  assert.ok(judgeFree(site, NaN, 0.32, () => [0], () => [])?.reasons[0].includes('no ballast'));
});

test('road/rail crossings: which is on top, and the 3 m clearance', () => {
  const rails = [way([[-50, 0], [50, 0]], true), way([[-50, 100], [50, 100]])];
  const road = (bridge: boolean, x: number, extra: Partial<RoadLine> = {}): RoadLine => ({ id: 'r', highway: 'secondary', bridge, tunnel: false, layer: bridge ? 1 : 0, points: [[x, -200], [x, 200]], ...extra });
  const cs = railRoadCrossings(rails, [road(false, 0), road(true, 10)]);
  // The road off the bridges under the rail bridge; the road bridge over the track at grade; the at-grade crossing and
  // the bridge over the bridge (same layer: unknown) are left out.
  assert.deepEqual(cs.map(c => `${c.upper}@${c.at.join(',')}`).sort(), ['rail@0,0', 'road@10,100']);
  const under = cs.find(c => c.upper === 'rail')!, over = cs.find(c => c.upper === 'road')!;
  assert.equal(judgeCrossing(under, [4.3], [0], 0), null);
  assert.ok(judgeCrossing(under, [0.3], [0], 0)?.reasons[0].startsWith('ballast 0.30'));
  assert.equal(judgeCrossing(over, [0.3], [5], 0), null);
  assert.ok(judgeCrossing(over, [0.3], [], 0)?.reasons[0].includes('no road deck'));
  // Steps are skipped; a road on layer 2 over a rail bridge counts.
  assert.equal(railRoadCrossings(rails, [road(false, 0, { highway: 'steps' })]).length, 0);
  assert.equal(railRoadCrossings(rails, [road(true, 0, { layer: 2 })]).filter(c => c.upper === 'road').length, 2);
});

test('ratchet: new failures and allowed ids that now pass', () => {
  const f = (id: string) => ({ id, cls: 'join' as const, kind: 'rail', at: [0, 0] as Vec2, reasons: ['x'], score: 1 });
  const r = ratchet([f('a'), f('b')], [{ id: 'a', reason: '' }, { id: 'c', reason: '' }]);
  assert.deepEqual(r.fresh.map(x => x.id), ['b']);
  assert.deepEqual(r.fixed, ['c']);
});

test('islands (railProfile): a short run between two bridges is levelled with them, not anchored on the fill', () => {
  // The Zaanstraat: embankment at +4.7 west, a 23 m bridge, a 60 m run whose relief is the +0.3 fill, a long viaduct
  // landing on an embankment at +4.7 east.
  const relief = (x: number) => (x < 0 || x > 400 ? 4.7 : 0.3);
  const ways = [way([[-100, 0], [0, 0]]), way([[0, 0], [23, 0]], true), way([[23, 0], [83, 0]]), way([[83, 0], [400, 0]], true), way([[400, 0], [500, 0]])];
  const on = railLevels(ways, ways, relief), off = railLevels(ways, ways, relief, undefined, undefined, undefined, [], { islands: false });
  const mid = (r: typeof on) => levelAt(r.levels.get(ways[2])!, 30);
  assert.equal(on.stats.islands, 1);
  assert.ok(mid(on) > 4.5, `island at ${mid(on)}`);
  assert.ok(mid(off) < 1, `before: island at ${mid(off)}`);
  // A run longer than ISLAND_M keeps its own relief.
  const long = [way([[-100, 0], [0, 0]]), way([[0, 0], [23, 0]], true), way([[23, 0], [23 + ISLAND_M + 20, 0]]), way([[23 + ISLAND_M + 20, 0], [400, 0]], true), way([[400, 0], [500, 0]])];
  assert.equal(railLevels(long, long, relief).stats.islands ?? 0, 0);
  // A run with a dead end (a buffer stop) is no island.
  const spur = [...ways, way([[43, 0], [43, 30]])];
  assert.equal(railLevels(spur, spur, relief).stats.islands ?? 0, 0);
});

test('abutments (railProfile): the fill dip at a deck end does not drag the deck down', () => {
  // Embankment at +3.8 whose relief dips to +0.2 over the last 6 m before the deck (AHN fill under the deck).
  const relief = (x: number) => (x >= 0 && x <= 50 ? -1.2 : x > -6 && x < 0 ? 0.2 : x > 50 && x < 56 ? 0.2 : 3.8);
  const ways = [way([[-80, 0], [0, 0]], false, 'tram'), way([[0, 0], [50, 0]], true, 'tram'), way([[50, 0], [130, 0]], false, 'tram')];
  const on = railLevels(ways, ways, relief), off = railLevels(ways, ways, relief, undefined, undefined, undefined, [], { abutments: false });
  const deck = (r: typeof on) => levelAt(r.levels.get(ways[1])!, 25);
  assert.ok(deck(on) > 3.7, `deck ${deck(on)}`);
  assert.ok(deck(off) < 3.4, `before: deck ${deck(off)}`);
});

test('UNDER_STREET_M: a street far under the bed passes under it; one at its level is a crossing (its level returned)', () => {
  const street: [Vec2, Vec2][] = [[[50, -20], [50, 20]]];
  const z = (_x: number, _y: number) => 0;
  const cross = crossingTest(street, 32, z), along = onStreetTest([[[0, 3], [100, 3], 3]], undefined, 32, z);
  assert.equal(cross([40, 0], [60, 0], 0.1, 0.1), 0);
  assert.equal(cross([40, 0], [60, 0], UNDER_STREET_M + 0.5, UNDER_STREET_M + 0.5), false);
  assert.equal(along([40, 0], [60, 0], 4, 4), false);
  assert.equal(along([40, 0], [60, 0], 0.3, 0.3), 0);
  // Without a street height the tests stay boolean (the builds before the lane).
  assert.equal(crossingTest(street)([40, 0], [60, 0]), true);
});

test('bedOrSetInRails: a tram without a bed is followed by its own rails; one that stops, steps or is a train still fails', () => {
  const g = RAIL_SECTION.gauge / 2, none = () => [] as number[];
  const site = joinSites([way([[-50, 0], [0, 0]], false, 'tram'), way([[0, 0], [30, 0]], true, 'tram')]).find(s => s.cls === 'join')!;
  const rails = (z: (x: number) => number | null, both = true) => (x: number, y: number) => (z(x) !== null && (Math.abs(y - g) < 0.07 || (both && Math.abs(y + g) < 0.07)) ? [z(x)!] : []);
  const judge = (r: (x: number, y: number) => number[], s = site) => judgeJoin(s, measureJoin(s.path, s.join, bedOrSetInRails(s, none, r)));
  assert.equal(judge(rails(() => 1)), null);
  assert.match(judge(rails(x => (x > 0 ? 1.4 : 1)))!.reasons.join(), /step 0.40/);
  assert.match(judge(rails(x => (x > 3 ? null : 1)))!.reasons.join(), /without ballast/);
  assert.match(judge(rails(() => 1, false))!.reasons.join(), /without ballast/, 'one rail is no track');
  assert.match(judge(rails(() => 1), { ...site, kind: 'rail' })!.reasons.join(), /without ballast/, 'a train keeps its bed');
  // A split of the map's line: bridged, but not over a step or a longer hole.
  const split = { ...site, gap: 2.4 }, hole = (z: number, to = 1) => rails(x => (x > 0 && x < to ? null : x >= to ? z : 1));
  assert.equal(judge(hole(1), split), null);
  assert.ok(judge(hole(1)), 'no split: a hole');
  assert.ok(judge(hole(1.4), split), 'a step across the split');
  assert.ok(judge(hole(1, 5), split), 'a longer hole');
  // A crossing has only a point: the way gives the direction.
  const at = trackAt(way([[0, -9], [0, 9]], false, 'tram'), [0, 1]);
  assert.ok(Math.abs(bedOrSetInRails(at, none, (x) => (Math.abs(Math.abs(x) - g) < 0.07 ? [2] : []))(0, 1)[0] - (2 - RAIL_SECTION.railHeight)) < 1e-9);
  assert.ok(Math.abs(SET_IN_TOP_LIFT_M - (PAVED_RAIL.head - RAIL_SECTION.railHeight)) < 1e-9);
});

test('a tram set into a street meets its bridge at one height, or both keep their bed there (Cornelis Lelylaan, 52.35815, 4.84286)', () => {
  const ways = [way([[-60, 0], [0, 0]], false, 'tram'), way([[0, 0], [30, 0]], true, 'tram')];
  // The street lies at 0 and carries no deck over the bridge; the bridge and the profile stand at `deck`.
  const build = (deck: number) => railMeshes({ ways, inCell: () => true, height: () => 0, bridgeEnd: p => Math.hypot(p[0], p[1]) < 0.1, paved: () => true, pavedDeck: x => (x <= 0 || !deck ? 0 : null),
    levels: new Map([[ways[0], { s: [0, 40, 60], z: [0, 0, deck] }], [ways[1], { s: [0, 30], z: [deck, deck] }]]) });
  const xs = (m: ReturnType<typeof build>) => { const out: number[] = []; for (const i of m.ballast.indices) out.push(m.ballast.positions[i * 3]); return out; };
  assert.equal(xs(build(0)).length, 0, 'level: rails only, on both sides');
  const apart = xs(build(0.8));
  assert.ok(Math.min(...apart) < -15 && Math.min(...apart) > -40, `the bed runs some 20 m before the bridge: ${Math.min(...apart)}`);
  assert.ok(Math.max(...apart) > 29, 'and over the bridge');
});

test('where the street dips just before a set-in bridge, only the dip gets a bed, rising from the bridge\'s rails (Cornelis Lelylaan, 52.35782, 4.84213)', () => {
  const ways = [way([[-60, 0], [-9, 0], [-4, 0], [0, 0]], false, 'tram'), way([[0, 0], [50, 0]], true, 'tram')], dip = (x: number) => (x > -7 && x < -1 ? -0.8 : 0);
  const m = railMeshes({ ways, inCell: () => true, height: dip, paved: () => true, pavedDeck: x => dip(x), levels: new Map([[ways[0], { s: [0, 60], z: [0, 0] }], [ways[1], { s: [0, 50], z: [0, 0] }]]) });
  const xs = [...new Set(m.ballast.indices)].map(i => m.ballast.positions[i * 3]);
  assert.ok(xs.length, 'the dip has a bed');
  assert.ok(Math.max(...xs) < 0.01, `none on the bridge: ${Math.max(...xs)}`);
  assert.ok(Math.min(...xs) > -16, `and none far down the street: ${Math.min(...xs)}`);
  const headAt = (side: 1 | -1) => Math.max(...[...new Set(m.track.indices)].filter(i => Math.abs(m.track.positions[i * 3]) < 0.01 && m.track.positions[i * 3 + 1] * side > 0).map(i => m.track.positions[i * 3 + 2]));
  for (const side of [1, -1] as const) assert.ok(Math.abs(headAt(side) - PAVED_RAIL.head) < 0.02, `the rails meet at the bridge: ${headAt(side)}`);
});

test('a tram in the street under a road bridge keeps its rails under it (52.33656, 4.89007)', () => {
  const m = railMeshes({ ways: [way([[-30, 0], [30, 0]], false, 'tram')], inCell: () => true, height: () => 0, paved: () => true, pavedDeck: x => (Math.abs(x) < 8 ? 6 : 0) });
  const top = Math.max(...m.track.positions.filter((_, i) => i % 3 === 2));
  assert.ok(m.track.indices.length && top < 0.2, `highest rail ${top}`);
});

test('a stub of bed on the street side of a set-in bridge is set in too, not the bridge given its bed back (52.37815, 4.90476)', () => {
  const ways = [way([[-60, 0], [-20, 0], [-7, 0], [0, 0]], false, 'tram'), way([[0, 0], [30, 0]], true, 'tram')];
  // The survey has no paving on the last 7 m before the bridge: more than a loose end's 4.5 m, less than a gap's 9 m.
  const m = railMeshes({ ways, inCell: () => true, height: () => 0, bridgeEnd: p => Math.hypot(p[0], p[1]) < 0.1, paved: x => x <= -6.9, pavedDeck: () => 0 });
  assert.equal(m.ballast.indices.length, 0);
});

test('a tram bridge set into the street for half its length has no step where its bed begins (52.35077, 4.79362)', () => {
  const m = railMeshes({ ways: [way([[0, 0], [60, 0]], true, 'tram')], inCell: () => true, height: () => 0, paved: () => true, pavedDeck: x => (x < 31 ? 0 : null) });
  // The rail heads along the way: no two neighbouring stations further apart than the bed's own lift over one piece.
  const at = new Map<number, number>();
  for (let i = 0; i < m.track.positions.length; i += 3) { const x = Math.round(m.track.positions[i] * 100) / 100; at.set(x, Math.max(at.get(x) ?? -9, m.track.positions[i + 2])); }
  const bed = [...new Set(m.ballast.indices)].map(i => [m.ballast.positions[i * 3], m.ballast.positions[i * 3 + 2]]), x0 = Math.min(...bed.map(b => b[0]));
  assert.ok(x0 > 20 && x0 < 40, `the bed begins at ${x0}`);
  const first = Math.max(...bed.filter(b => b[0] === x0).map(b => b[1])), head = at.get(Math.round(x0 * 100) / 100)!;
  assert.ok(first <= head, `bed ${first} over the rail head ${head}`);
});

test('a street track that ends 2.2 m short of its bridge in the map meets it like one that touches (52.35633, 4.79080)', () => {
  const bedNear = (gap: number) => {
    const m = railMeshes({ ways: [way([[-60, 0], [0, 0]], false, 'tram'), way([[gap, 0], [40, 0]], true, 'tram')], inCell: () => true, height: () => 0, paved: x => x <= 0, pavedDeck: () => null });
    return [...new Set(m.ballast.indices)].some(i => m.ballast.positions[i * 3] < -1 && m.ballast.positions[i * 3] > -10);
  };
  assert.ok(bedNear(0), 'touching: the street side keeps bed at the bridge');
  assert.ok(bedNear(2.2), 'split: the same');
  assert.ok(!bedNear(6), 'two tracks that end 6 m apart are not one');
});
