import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import {
  capToWalkingPace, initialWalkState, updateWalkState, walkBridgesEnabled, walkLinkUnderfoot, walkLinkWays, walkSpeedCap,
  WALK_BRIDGES_EXTRACT, WALK_LINK_COST_SCALE, type WalkBridgeExtract,
} from './walkBridges.ts';
import { islandLoop, walkBridgeTagExclusion } from './walkBridgeLinks.ts';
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
