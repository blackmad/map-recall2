import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  capToWalkingPace, CARRY_LINK_COST_SCALE, initialWalkState, updateWalkState, walkBridgesEnabled, walkKindOf, walkLinkCostScale,
  walkLinkUnderfoot, walkLinkWays, walkNoticeKey, walkPathKind, walkSpeedCap,
  WALK_BRIDGES_EXTRACT, WALK_LINK_COST_SCALE, type WalkBridgeExtract,
} from './walkBridges.ts';
import { findWalkBridgeLinks, islandLoop, walkBridgeTagExclusion, WaterIndex } from './walkBridgeLinks.ts';
import { buildRoadGraph, findRoadRoute } from './roadGraph.ts';
import type { LatLon, OsmWay } from './deadEnds.ts';

test('the off switch: on unless ?walkBridges=0', () => {
  assert.equal(walkBridgesEnabled(''), true);
  assert.equal(walkBridgesEnabled('?engine=own'), true);
  assert.equal(walkBridgesEnabled('?walkBridges=0'), false);
  assert.equal(walkBridgesEnabled('?x=1&walkBridges=off'), false);
  assert.equal(walkBridgesEnabled('?walkBridges=1'), true);
});

test('walk links load unnamed, as footways flagged walkBike', () => {
  const ways = walkLinkWays({ links: [{ id: 'walk_1', kind: 'join', bridges: ['w1'], approaches: [], bridgeName: 'Kleine Jan Wilsbrug', lengthMetres: 20, detourMetres: 300, rideMetres: 320, paths: [[[52, 4], [52.0001, 4]], [[52, 4]]] }] });
  assert.equal(ways.length, 1, 'a one-point path is dropped');
  assert.deepEqual(ways[0].tags, { name: '', highway: 'footway', walkBike: 'yes' }, 'the bridge name never becomes a way name (quiz)');
  assert.equal(ways[0].id, 'walk_1:0');
});

test('walking pace: the cap, the clamp and the hysteresis', () => {
  assert.ok(Math.abs(walkSpeedCap(351) - 28.08) < 1e-9);
  const bike = { speed: 300, vx: 300, vy: 0 };
  assert.equal(capToWalkingPace(bike, 28), true);
  assert.deepEqual(bike, { speed: 28, vx: 28, vy: 0 });
  assert.equal(capToWalkingPace(bike, 28), false);
  const state = initialWalkState();
  assert.equal(updateWalkState(state, true), true);
  for (let i = 0; i < 5; i++) assert.equal(updateWalkState(state, false), true, 'held through a junction flicker');
  assert.equal(updateWalkState(state, false), false, 'released after 6 frames off');
});

test('underfoot: a walk corridor and no ordinary one', () => {
  const segments = [{}, { walkBike: true }];
  assert.equal(walkLinkUnderfoot([{ segIdx: 1, dist: 2, width: 7 }], segments), true);
  assert.equal(walkLinkUnderfoot([{ segIdx: 1, dist: 2, width: 7 }, { segIdx: 0, dist: 3, width: 9 }], segments), false, 'still on the cycleway at the landing');
  assert.equal(walkLinkUnderfoot([{ segIdx: 1, dist: 2, width: 7 }, { segIdx: 0, dist: 30, width: 9 }], segments), true);
  assert.equal(walkLinkUnderfoot([{ segIdx: 1, dist: 9, width: 7 }], segments), false, 'outside its corridor');
});

test('route cost: a walk link costs WALK_LINK_COST_SCALE x its length', () => {
  // A 30 px footbridge across, against a 120 px ride round three sides.
  const p = (x: number, y: number) => ({ x, y });
  const segments = [
    { points: [p(0, 0), p(0, 30)], costScale: WALK_LINK_COST_SCALE }, // footbridge (90 cost)
    { points: [p(0, 0), p(-60, 0), p(-60, 30), p(0, 30)] }, // round: 150
  ];
  const graph = buildRoadGraph(segments, { mergeSize: 1, junctionStitchRadius: 0 });
  const route = findRoadRoute(graph, p(0, 0), p(0, 30));
  assert.equal(route.length, 2, 'walking over (90) beats riding round (150)');
  const longer = buildRoadGraph([segments[0], { points: [p(0, 0), p(-20, 0), p(-20, 30), p(0, 30)] }], { mergeSize: 1, junctionStitchRadius: 0 });
  assert.equal(findRoadRoute(longer, p(0, 0), p(0, 30)).length, 4, 'a 70 px ride round beats a 90-cost walk');
});

test('tag exclusions: closed to people, sidewalks, areas', () => {
  assert.equal(walkBridgeTagExclusion({ highway: 'footway', bridge: 'yes' }), null);
  assert.equal(walkBridgeTagExclusion({ highway: 'footway', bridge: 'yes', bicycle: 'no' }), null, 'a bike ban is the point');
  assert.equal(walkBridgeTagExclusion({ highway: 'footway', bridge: 'yes', access: 'private' }), 'closed-to-people');
  assert.equal(walkBridgeTagExclusion({ highway: 'footway', bridge: 'yes', foot: 'no' }), 'closed-to-people');
  assert.equal(walkBridgeTagExclusion({ highway: 'footway', bridge: 'yes', footway: 'sidewalk' }), 'sidewalk');
  assert.equal(walkBridgeTagExclusion({ highway: 'footway', bridge: 'yes', level: '-1' }), 'area-indoor-level');
});

test('island loop: stubs pruned, a loop kept, no loop nothing', () => {
  const way = (id: string, line: LatLon[]): OsmWay => ({ id, tags: { highway: 'footway' }, line });
  const A: LatLon = [52, 4], B: LatLon = [52.001, 4], C: LatLon = [52.001, 4.001], D: LatLon = [52, 4.001], S: LatLon = [52.002, 4.002];
  const loop = [way('ab', [A, B]), way('bc', [B, C]), way('cd', [C, D]), way('da', [D, A]), way('stub', [C, S])];
  const core = islandLoop(loop, [0, 1, 2, 3, 4], A);
  assert.deepEqual(core.ways.map(w => loop[w].id), ['ab', 'bc', 'cd', 'da'], 'the stub to steps is pruned');
  assert.equal(islandLoop(loop, [0, 1, 4], A).paths.length, 0, 'a dead-end path is no island link');
});

test('the published extract: pinned links present, unnamed at load', () => {
  const extract = JSON.parse(readFileSync(new URL(`../../../public/data/extracts/amsterdam/${WALK_BRIDGES_EXTRACT}`, import.meta.url), 'utf8')) as WalkBridgeExtract;
  const byId = new Map(extract.links.map(link => [link.id, link]));
  for (const id of ['walk_27302446', 'walk_27687894', 'walk_39403370']) assert.ok(byId.has(id), `${id} is published`);
  assert.equal(byId.get('walk_27302446')!.bridgeName, 'Kleine Jan Wilsbrug');
  assert.ok(walkLinkWays(extract).every(w => w.tags.name === ''));
});

// Walk-the-bike v2 (David, 2026-12-17). A synthetic canal: streets W (x = 0) and E (x = 40 m) joined only far north
// (riding round is 440 m), water between x = 5 and 35 m. Metres east/north of a point in the Jordaan.
const O: LatLon = [52.37, 4.88];
const at = (x: number, y: number): LatLon => [O[0] + y / 111_320, O[1] + x / (111_320 * Math.cos(O[0] * Math.PI / 180))];
const street = (id: string, ...pts: Array<[number, number]>) => ({ id, name: id, highway: 'residential', path: pts.map(([x, y]) => at(x, y)) });
const osmWay = (id: string, tags: Record<string, string>, ...pts: Array<[number, number]>): OsmWay => ({ id, tags, line: pts.map(([x, y]) => at(x, y)) });
const canal = new WaterIndex([[[at(5, -300), at(35, -300), at(35, 300), at(5, 300), at(5, -300)]]]);
const banks = [street('W', [0, -200], [0, 0], [0, 200]), street('E', [40, -200], [40, 0], [40, 200]), street('N', [0, 200], [40, 200])];
const deck = { highway: 'footway', bridge: 'yes', name: 'Trapjes' };

test('v2: a stepped bridge is carried; v1 kept it closed (36bb3f52, the Trapjesbrug)', () => {
  const osm = [osmWay('w1', { highway: 'steps' }, [0, 0], [8, 0]), osmWay('w2', deck, [8, 0], [32, 0]), osmWay('w3', { highway: 'steps' }, [32, 0], [40, 0])];
  const v2 = findWalkBridgeLinks(banks, osm, canal);
  assert.equal(v2.links.length, 1);
  assert.equal(v2.links[0].kind, 'join');
  assert.equal(v2.links[0].carry, true, 'the bike is carried up the steps');
  assert.deepEqual(v2.links[0].approaches, ['w1', 'w3']);
  assert.ok(v2.links[0].detourMetres! > 350, `it saves the ride round (${v2.links[0].detourMetres} m)`);
  const v1 = findWalkBridgeLinks(banks, osm, canal, { maxStepFlightMetres: 0, maxStepsBridgeMetres: 0 });
  assert.equal(v1.links.length, 0);
  assert.equal(v1.excluded.find(e => e.osm === 'w2')?.reason, 'stairs-only');
});

test('v2: stairs stay closed when not at a bridge or long; a level bridge is not carried', () => {
  // A 20 m flight onto the deck is a stair tower, not a bridge's steps.
  const long = [osmWay('w1', { highway: 'steps' }, [0, 0], [20, 0]), osmWay('w2', deck, [20, 0], [32, 0]), osmWay('w3', { highway: 'steps' }, [32, 0], [40, 0])];
  assert.equal(findWalkBridgeLinks(banks, long, canal).links.length, 0);
  // Steps that meet a footway, not the deck (a quay stair down to a landing path), stay closed.
  const quay = [osmWay('w1', { highway: 'steps' }, [0, 0], [4, 0]), osmWay('w4', { highway: 'footway' }, [4, 0], [8, 0]),
    osmWay('w2', deck, [8, 0], [32, 0]), osmWay('w3', { highway: 'steps' }, [32, 0], [40, 0])];
  assert.equal(findWalkBridgeLinks(banks, quay, canal).links.length, 0);
  // Closed to people stays closed, steps or not.
  const shut = [osmWay('w1', { highway: 'steps' }, [0, 0], [8, 0]), osmWay('w2', { ...deck, access: 'private' }, [8, 0], [32, 0]), osmWay('w3', { highway: 'steps' }, [32, 0], [40, 0])];
  assert.equal(findWalkBridgeLinks(banks, shut, canal).excluded.find(e => e.osm === 'w2')?.reason, 'closed-to-people');
  const level = findWalkBridgeLinks(banks, [osmWay('w2', deck, [0, 0], [20, 0], [40, 0])], canal);
  assert.equal(level.links.length, 1);
  assert.equal(level.links[0].carry, undefined, 'a level footbridge is walked, not carried');
  // A short steps deck is carried; a long one is not.
  const stepsDeck = findWalkBridgeLinks(banks, [osmWay('w5', { highway: 'steps', bridge: 'yes' }, [0, 0], [20, 0], [40, 0])], canal);
  assert.equal(stepsDeck.excluded.find(e => e.osm === 'w5')?.reason, 'long-steps-bridge', 'a 40 m steps deck stays closed');
  const shortDeck = findWalkBridgeLinks(banks, [osmWay('w5', { highway: 'steps', bridge: 'yes' }, [0, 0], [20, 0], [40, 0])], canal, { maxStepsBridgeMetres: 45 });
  assert.equal(shortDeck.links[0]?.carry, true);
});

test('v2: a footbridge into a bike-free park walks round the park (218082f3, the Desideriusbrug)', () => {
  // Only W reaches this park: the bridge lands on a 400 m bicycle=no loop, larger than an island (100 m here).
  const park = (p: LatLon) => p[1] > at(30, 0)[1];
  const no = { highway: 'footway', bicycle: 'no' };
  const osm = [osmWay('w2', { ...deck, bicycle: 'no' }, [0, 0], [40, 0]),
    osmWay('p1', no, [40, 0], [140, 0], [140, 100]), osmWay('p2', no, [140, 100], [40, 100], [40, 0]),
    osmWay('p3', no, [140, 100], [140, 300], [40, 300], [40, 100])];
  const west = [street('W', [0, -200], [0, 0], [0, 200])];
  const closed = findWalkBridgeLinks(west, osm, canal, { maxIslandMetres: 100 });
  assert.equal(closed.excluded.find(e => e.osm === 'w2')?.reason, 'large-foot-network', 'without parks it stays closed');
  const open = findWalkBridgeLinks(west, osm, canal, { maxIslandMetres: 100, inPark: park });
  assert.equal(open.links.length, 1);
  const link = open.links[0];
  assert.equal(link.kind, 'park');
  assert.ok(link.paths.length >= 2, 'the bridge, then the park paths');
  assert.deepEqual(walkLinkWays({ links: [link] }).map(w => w.tags.walkBike), ['yes', ...link.paths.slice(1).map(() => 'park')]);
  // Capped: a park network over maxParkIslandMetres is not walked.
  assert.equal(findWalkBridgeLinks(west, osm, canal, { maxIslandMetres: 100, inPark: park, maxParkIslandMetres: 300 }).links.length, 0);
  // A second bridge into the same park adds its bridge, not the loop again.
  const twice = findWalkBridgeLinks([...west, street('S', [0, -200], [-200, -200])], [...osm,
    osmWay('w6', { ...deck, bicycle: 'no' }, [0, 100], [40, 100])], canal, { maxIslandMetres: 100, inPark: park });
  const loops = twice.links.flatMap(l => l.paths.slice(1)).map(p => JSON.stringify(p));
  assert.equal(new Set(loops).size, loops.length, 'no park path twice');
});

test('v2 at runtime: tags, notices and route costs by kind', () => {
  assert.equal(walkPathKind({ kind: 'join', carry: true }, 0), 'carry');
  assert.equal(walkPathKind({ kind: 'park' }, 0), 'bridge');
  assert.equal(walkPathKind({ kind: 'park' }, 2), 'park');
  assert.equal(walkPathKind({ kind: 'island' }, 1), 'bridge', 'island loops load as before');
  assert.equal(walkKindOf('yes'), 'bridge');
  assert.equal(walkKindOf('carry'), 'carry');
  assert.equal(walkKindOf(undefined), null);
  assert.equal(walkNoticeKey('carry'), 'ride.carryBike');
  assert.equal(walkNoticeKey('park'), 'ride.walkBikePark');
  assert.equal(walkNoticeKey(undefined), 'ride.walkBike');
  assert.equal(walkLinkCostScale({}), 1);
  assert.equal(walkLinkCostScale({ walkBike: true }), WALK_LINK_COST_SCALE);
  assert.equal(walkLinkCostScale({ walkBike: true, walkKind: 'carry' }), CARRY_LINK_COST_SCALE);
  assert.equal(walkLinkCostScale({ walkBike: true, walkKind: 'park' }), CARRY_LINK_COST_SCALE);
});

test('a route does not detour through a walk link when a bike way exists; it uses one only as a short connector', () => {
  const p = (x: number, y: number) => ({ x, y });
  const opts = { mergeSize: 1, junctionStitchRadius: 0 };
  // From A (0,0) to B (100,0): a cycleway 130 px long round a bend, or steps 60 px straight across (360 at 6x).
  const bike = { points: [p(0, 0), p(50, 40), p(100, 0)] };
  const carry = { points: [p(0, 0), p(40, -10), p(100, 0)], costScale: walkLinkCostScale({ walkBike: true, walkKind: 'carry' }) };
  const viaBike = findRoadRoute(buildRoadGraph([bike, carry], opts), p(0, 0), p(100, 0));
  assert.deepEqual(viaBike.map(n => [n.x, n.y]), [[0, 0], [50, 40], [100, 0]], 'the cycleway, not the steps');
  // Even a level footbridge (3x) loses to a bike way up to three times its length.
  const level = { ...carry, costScale: walkLinkCostScale({ walkBike: true }) };
  assert.deepEqual(findRoadRoute(buildRoadGraph([bike, level], opts), p(0, 0), p(100, 0)).map(n => [n.x, n.y]), [[0, 0], [50, 40], [100, 0]]);
  // The only alternative is a 1 km ride round: the steps are the connector.
  const round = { points: [p(0, 0), p(0, 500), p(100, 500), p(100, 0)] };
  const viaSteps = findRoadRoute(buildRoadGraph([round, carry], opts), p(0, 0), p(100, 0));
  assert.deepEqual(viaSteps.map(n => [n.x, n.y]), [[0, 0], [40, -10], [100, 0]]);
});
