import test from 'node:test';
import assert from 'node:assert/strict';
import { climbingRaised as climbing, climbingWalls } from './climbingRoads';
import { RoadIndex, buildRoadSurfaces } from './roadSurfaces';
import { encodeLine } from './parks';
import type { RoadCell } from './roadCells';
import type { Vec2 } from './surface';

const ring: Vec2[] = [[0, -2], [30, -2], [30, 2], [0, 2]];
const cellOf = (polys: { c: string; h: number; ring: Vec2[] }[]) => ({ version: 1, key: '0_0', surfaces: polys.map(p => ({ k: 'asphalt', c: p.c, h: p.h, r: [encodeLine(p.ring)] })), kerbs: [], coverWays: [] }) as unknown as RoadCell;
const ramp = cellOf([{ c: 'driveway', h: 1, ring }]);
const way = (tags: Record<string, string> = {}) => ({ points: [[-5, 0], [35, 0]] as Vec2[], tags });
const slope = (x: number) => Math.max(0, x) * 0.1, clear = () => false;

/** The polygons alone. */
const climbingRaised = (...a: Parameters<typeof climbing>) => new Set(climbing(...a).heights.keys());

test('a raised road where the ground climbs along its way lies on the ground; one over level ground, a bridge or a deck does not', () => {
  const index = new RoadIndex([ramp]) as never;
  assert.deepEqual([...climbingRaised(index, [way()], slope, clear)], [0]);
  assert.equal(climbingRaised(index, [way()], () => 0, clear).size, 0, 'level ground: the road stands clear of it');
  assert.equal(climbingRaised(index, [way({ bridge: 'yes' })], slope, clear).size, 0);
  assert.equal(climbingRaised(index, [way()], slope, x => x > 25).size, 0, 'a deck carries part of it');
  assert.equal(climbingRaised(index, [way()], x => (x > 15 ? 3 : 0), clear).size, 0, 'a wall is no ramp');
});

test('what the way runs on to at the top lies on that ground too, unless the ground falls away', () => {
  const index = new RoadIndex([cellOf([{ c: 'driveway', h: 1, ring }, { c: 'square', h: 1, ring: [[30, -9], [60, -9], [60, 9], [30, 9]] }])]) as never, on = { points: [[-5, 0], [55, 0]] as Vec2[], tags: {} };
  const top = (after: number) => [...climbingRaised(index, [on], x => (x <= 30 ? slope(x) : after), clear)].sort();
  assert.deepEqual(top(3), [0, 1]); assert.deepEqual(top(0), [0]);
  assert.equal(climbingRaised(index, [on], x => Math.min(3, slope(x)), x => x > 10 && x < 20).size, 0, 'a deck carries the ramp: nothing follows from it');
});

test('a parking row against the car park at the top goes with it, one on lower ground or apart from it does not', () => {
  const box = (x: number, y: number): Vec2[] => [[x, y], [x + 8, y], [x + 8, y + 5], [x, y + 5]];
  const index = new RoadIndex([cellOf([{ c: 'driveway', h: 1, ring }, { c: 'square', h: 1, ring: [[30, -9], [60, -9], [60, 9], [30, 9]] }, { c: 'parking', h: 1, ring: box(40, 9) }, { c: 'parking', h: 1, ring: box(48, 9) }, { c: 'parking', h: 1, ring: box(40, -14) }, { c: 'parking', h: 1, ring: box(40, 20) }])]) as never;
  const got = climbingRaised(index, [{ points: [[-5, 0], [55, 0]] as Vec2[], tags: {} }], (x, y) => (y < -9 ? 0 : Math.min(3, slope(x))), clear);
  assert.deepEqual([...got].sort(), [0, 1, 2, 3]);
});

test('the car park of the ramp next door is followed over the cell edge', () => {
  const next = cellOf([{ c: 'square', h: 1, ring: [[30, -9], [60, -9], [60, 9], [30, 9]] }]);
  const index = new RoadIndex([next, ramp]) as never;
  assert.deepEqual([...climbingRaised(index, [{ points: [[-5, 0], [55, 0]] as Vec2[], tags: {} }], x => Math.min(3, slope(x)), clear)], [0], 'its own square, not the ramp of the other cell');
});

test('it is drawn on the ground, but not over a street below', () => {
  const build = (cell: RoadCell, climbs?: Map<number, typeof slope>) => {
    const m = buildRoadSurfaces(cell, new RoadIndex([cell]), { height: slope, deckHeight: () => 9, deckWeight: () => 0, overWater: () => false, bridgeGaps: true, bridgeCarry: true, ...(climbs ? { climbs } : {}) } as never).layers.paving; // a driveway lies at the pavement's height
    return m?.positions ?? [];
  };
  assert.equal(build(ramp).length, 0);
  const p = build(ramp, new Map([[0, slope]]));
  assert.ok(p.length > 0); for (let i = 0; i < p.length; i += 3) assert.ok(Math.abs(p[i + 2] - slope(p[i])) < 0.3);
});

test('ground too steep for a road is the bank at a bridge end, unless steps are mapped there', () => {
  const index = new RoadIndex([ramp]) as never, bank = (x: number) => Math.max(0, Math.min(4, (x - 5) * 0.3));
  assert.equal(climbingRaised(index, [way()], bank, clear).size, 0);
  assert.equal(climbingRaised(index, [way({ highway: 'steps' })], bank, clear).size, 1);
});

test('a ramp is level from side to side, with a wall down to the bank under its low edge', () => {
  const index = new RoadIndex([ramp]) as never, bank = (x: number, y: number) => slope(x) + Math.min(0, y) * 0.5, roads = climbing(index, [way()], bank, clear), h = roads.heights.get(0)!;
  assert.ok(Math.abs(h(10, -2) - 1) < 0.05); assert.ok(Math.abs(h(10, 2) - 1) < 0.05);
  const p = climbingWalls(index, roads, bank, () => 0.1).positions;
  let low = 0; for (let i = 0; i < p.length; i += 3) { assert.ok(p[i + 1] < 0.01 || p[i] < 0.01 || p[i] > 29.9, 'only where the ground falls away'); if (p[i + 1] < -1.9) low++; }
  assert.ok(low >= 60);
});

test('a car park keeps its level at its edge on the bank', () => {
  const index = new RoadIndex([cellOf([{ c: 'driveway', h: 1, ring }, { c: 'square', h: 1, ring: [[30, -9], [60, -9], [60, 9], [30, 9]] }])]) as never;
  const h = climbing(index, [{ points: [[-5, 0], [55, 0]] as Vec2[], tags: {} }], (x, y) => Math.min(3, slope(x)) - Math.max(0, y - 7) * 0.4, clear).heights.get(1)!;
  assert.equal(h(45, 0), 3); assert.ok(h(45, 9) > 2.8);
});
