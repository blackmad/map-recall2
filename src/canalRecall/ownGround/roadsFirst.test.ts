// Roads first (lane roads-first 2026-11-30): a stand-in per wanted cell not drawn yet, the far build of that one cell.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildFarBlock, FAR_COLOURS } from './farRing.ts';
import { GroundBuildQueue } from './buildQueue.ts';
import { buildRoadsStandIn, roadsFirstFlag, sinkBoxes, standInAsks, standInFate, standInWorker } from './roadsFirst.ts';
import type { OsmGroundExtract, OsmWay } from './osmGround.ts';

const osm = (ways: OsmWay[]): OsmGroundExtract => ({ version: 1, box: '', centre: [0, 0], fetched: '', attribution: '', ways, areas: [] });
const street = (id: number, g: [number, number][], tags: Record<string, string> = {}): OsmWay => ({ id, tags: { highway: 'residential', ...tags }, g });
const input = (ways: OsmWay[], ground: (x: number, y: number) => number = () => 1) => ({ key: '0_0', rect: [0, 0, 1000, 1000] as [number, number, number, number], ground, project: (p: [number, number]) => p, cells: [{ key: '0_0', rect: [0, 0, 1000, 1000] as [number, number, number, number], osm: osm(ways), water: null }] });

test('roadsFirstFlag: on by default, ?roadsFirst=0 off', () => {
  assert.equal(roadsFirstFlag(''), true);
  assert.equal(roadsFirstFlag('?ride=free&roadsFirst=1'), true);
  assert.equal(roadsFirstFlag('?roadsFirst=0'), false);
  assert.equal(roadsFirstFlag('?ride=free&roadsFirst=0&x=1'), false);
});

test('the far ring with no options builds exactly as before (the stand-in options are opt-in)', () => {
  const ways = [street(1, [[100, 100], [900, 120]]), street(2, [[500, 50], [520, 950]], { highway: 'primary' }), street(3, [[100, 500], [900, 500]], { bridge: 'yes' })];
  const a = buildFarBlock(input(ways)), b = buildFarBlock(input(ways), undefined, {});
  assert.deepEqual({ ...a.stats, buildMs: 0 }, { ...b.stats, buildMs: 0 });
  assert.deepEqual(Array.from(a.parts[0].mesh.positions), Array.from(b.parts[0].mesh.positions));
  assert.deepEqual(Array.from(a.parts[0].mesh.indices), Array.from(b.parts[0].mesh.indices));
});

test('a stand-in keeps every street tier the far budget would drop', () => {
  // Enough residential streets to push a far block over its 20,000-triangle budget once draped.
  const ways: OsmWay[] = [];
  for (let i = 0; i < 390; i++) ways.push(street(10 + i, [[10, 10 + i * 2.5], [990, 12 + i * 2.5]]));
  ways.push(street(1, [[500, 10], [500, 990]], { highway: 'primary' }));
  const far = buildFarBlock(input(ways), undefined, { drapeStreets: true });
  const stand = buildRoadsStandIn(input(ways));
  assert.ok(far.stats.tiers < 4, `far dropped a tier (${far.stats.tiers})`);
  assert.equal(stand.stats.tiers, 4);
  assert.ok(stand.stats.byLayer.street > far.stats.byLayer.street);
});

test('a stand-in draws bridge ways at bank height (never dipping into the canal) and includes service roads', () => {
  const plain = [street(1, [[100, 300], [900, 300]])];
  const withBridge = [...plain, street(2, [[100, 700], [500, 700], [900, 700]], { bridge: 'yes' })];
  // Canal bed dips to 0 m between banks at 2 m: the bridge stand-in stays at >= 2 m + FAR_LIFT.street.
  const canalGround = (x: number) => (x > 200 && x < 800 ? 0 : 2);
  const b = buildRoadsStandIn(input(withBridge, canalGround));
  assert.ok(b.stats.byLayer.street > buildRoadsStandIn(input(plain, canalGround)).stats.byLayer.street);
  const pos = b.parts[0].mesh.positions, zs: number[] = [];
  const tones = b.parts[0].mesh.colors!, onLand = (k: number) => Math.abs(tones[k] - FAR_COLOURS.land[0]) < 1e-3;
  for (let k = 0; k < pos.length; k += 3) if (!onLand(k) && Math.abs(pos[k + 1] - 700) < 10 && pos[k] > 300 && pos[k] < 700) zs.push(pos[k + 2]);
  assert.ok(zs.length > 0 && zs.every(z => z >= 2), `bridge dipped into water (${Math.min(...zs).toFixed(2)})`);
  // `skipBridges` opt-in still omits bridges if requested.
  assert.equal(buildFarBlock(input(withBridge), undefined, { budget: Infinity, skipBridges: true, drapeStreets: true, streetsOnly: true }).stats.byLayer.street, buildRoadsStandIn(input(plain)).stats.byLayer.street);
  // `service` roads are included in stand-ins, while the default far ring still omits them.
  const withService = [...plain, street(3, [[100, 500], [900, 500]], { highway: 'service' })];
  assert.ok(buildRoadsStandIn(input(withService)).stats.byLayer.street > buildRoadsStandIn(input(plain)).stats.byLayer.street);
  assert.equal(buildFarBlock(input(withService)).stats.byLayer.street, buildFarBlock(input(plain)).stats.byLayer.street);
});

test('a stand-in street is draped: never under the land mesh over a hump between its bends', () => {
  const ground = (x: number) => Math.max(0, 4 - Math.abs(x - 500) * 0.02);
  const b = buildRoadsStandIn(input([street(1, [[20, 512], [980, 512]])], ground));
  const pos = b.parts[0].mesh.positions;
  const zs: number[] = [];
  for (let k = 0; k < pos.length; k += 3) if (Math.abs(pos[k + 1] - 512) < 4 && Math.abs(pos[k] - 500) < 30) zs.push(pos[k + 2]);
  // Without the drape the band runs on one chord at the ends' height (0 + lift); draped it follows the 4 m hump.
  assert.ok(zs.some(z => z > 3), `draped over the hump (${Math.max(...zs).toFixed(2)})`);
});

test('standInAsks: wanted cells not drawn, in rank order, up to the room left', () => {
  const drawn = new Set(['b', 'd']);
  assert.deepEqual(standInAsks(['a', 'b', 'c', 'd', 'e'], k => drawn.has(k)), ['a', 'c', 'e']);
  assert.deepEqual(standInAsks(['a', 'b', 'c', 'd', 'e'], k => drawn.has(k), 2), ['a', 'c']);
  assert.deepEqual(standInAsks(['a', 'b'], () => false, 0), []);
});

test('standInWorker: the least loaded worker, lowest index on a tie', () => {
  assert.equal(standInWorker([0, 0, 0]), 0);
  assert.equal(standInWorker([2, 1, 1]), 1);
  assert.equal(standInWorker([1, 2, 0]), 2);
});

test('standInFate: kept until its cell has dissolved in, dropped when the ring leaves it', () => {
  assert.equal(standInFate(true, false, false), 'keep');
  assert.equal(standInFate(true, true, true), 'keep');
  assert.equal(standInFate(true, true, false), 'drop');
  assert.equal(standInFate(true, true, false, true), 'sink');
  assert.equal(standInFate(true, false, false, true), 'keep');
  assert.equal(standInFate(false, false, false), 'drop');
});

test('the build queue runs stand-ins before cells and far blocks, and drops unwanted ones with the order', () => {
  const q = new GroundBuildQueue();
  q.build('c1', 0, 1);
  q.requestFar('f1', 1);
  q.requestRoads('r1', 1);
  q.requestRoads('r2', 1);
  assert.equal(q.size, 4);
  assert.deepEqual([q.next()?.key, q.next()?.key, q.next()?.key, q.next()?.key, q.next()], ['r1', 'r2', 'c1', 'f1', null]);
  q.requestRoads('a', 1); q.requestRoads('b', 1); q.requestRoads('gone', 1);
  q.order(['b', 'a']);
  assert.deepEqual([q.next()?.key, q.next()?.key, q.next()], ['b', 'a', null]);
});

test('nextRoads hands the roads pump the best-ranked stand-in only, never a cell or far block', () => {
  const q = new GroundBuildQueue();
  q.build('c1', 0, 1);
  q.requestFar('f1', 1);
  q.requestRoads('r1', 1);
  q.requestRoads('r2', 1);
  q.order(['r2', 'c1', 'r1', 'f1']);
  assert.deepEqual([q.nextRoads()?.key, q.nextRoads()?.key, q.nextRoads()], ['r2', 'r1', null]);
  assert.equal(q.size, 2);
  assert.equal(q.next()?.key, 'c1');
});

test('a stand-in brings its own land, cut on the shoreline, with the water at its level and a wall between (2026-12-23)', () => {
  const canal: [number, number][] = [[410, 0], [440, 0], [440, 1000], [410, 1000]];
  const water = { polygons: [[canal]], shores: [], levels: [-1.77] }, ground = (x: number) => (x >= 410 && x <= 440 ? -1.8 : 1.2);
  const i = input([street(1, [[100, 300], [900, 300]], { bridge: 'yes' })], ground), b = buildRoadsStandIn({ ...i, cells: [{ ...i.cells[0], water }] });
  assert.ok(b.stats.byLayer.land > 0 && b.stats.byLayer.water > 0 && b.stats.byLayer.quay > 0);
  const { positions: p, indices: t, colors: c } = b.parts[0].mesh, is = (k: number, rgb: readonly number[]) => rgb.every((v, n) => Math.abs(c![k + n] - v) < 1e-3);
  let land = 0, wet = 0;
  for (let k = 0; k < t.length; k += 3) {
    const [q, r, s] = [t[k] * 3, t[k + 1] * 3, t[k + 2] * 3], area = ((p[r] - p[q]) * (p[s + 1] - p[q + 1]) - (p[r + 1] - p[q + 1]) * (p[s] - p[q])) / 2;
    if (is(q, FAR_COLOURS.land)) {
      land += area;
      // The bank stays at street level up to the wall.
      if (Math.abs(area) > 1e-6) for (const v of [q, r, s]) { assert.ok(p[v] <= 410.001 || p[v] >= 439.999, `land over the canal at ${p[v]}`); assert.ok(p[v + 2] > 1.1, `the bank sinks to ${p[v + 2]}`); }
    }
    if (is(q, FAR_COLOURS.water)) { wet += area; assert.ok(Math.abs(p[q + 2] + 1.82) < 1e-3); }
  }
  assert.ok(Math.abs(land - 970_000) < 1 && Math.abs(wet - 30_000) < 1, `${land} m2 of land, ${wet} m2 of water, facing up`);
});

test('sinkBoxes: each patch grown by a grid cell, the rest empty', () => {
  const boxes = sinkBoxes([[100, 200, 300, 400]], 3);
  assert.deepEqual(boxes, [50, 150, 350, 450, 1, 1, 0, 0, 1, 1, 0, 0]);
  assert.equal(sinkBoxes([[0, 0, 1, 1], [0, 0, 1, 1], [0, 0, 1, 1]], 2).length, 8);
});
