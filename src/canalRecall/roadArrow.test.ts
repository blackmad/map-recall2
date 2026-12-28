import test from 'node:test';
import assert from 'node:assert/strict';
import { ARROW_BEND_SECONDS, ARROW_CLEAR, ARROW_POINTS, evenLine, goesStraight, planRoadArrow, RoadArrow, sliceLine, type ArrowPoint } from './roadArrow.ts';
import { initialStreetFollowState, type FollowProbe } from './streetFollow.ts';
import { contactsAt } from './routing/roadSurface.ts';

type Way = { name: string; points: [number, number][] };
const probeOf = (ways: Way[]): FollowProbe => {
  const spans = ways.flatMap((way, segIdx) => way.points.slice(1).map((b, i) => ({
    a: { x: way.points[i][0], y: way.points[i][1] }, b: { x: b[0], y: b[1] }, segIdx, ptIdx: i, width: 18,
  })));
  return (x, y) => contactsAt(spans, x, y).map(c => ({ ...c, name: ways[c.segIdx].name }));
};
const riding = (queuedTurn = 0) => ({ ...initialStreetFollowState(), parked: false, queuedTurn });
const rider = (x: number, y = 0, heading = 0) => ({ x, y, heading, speed: 160, maxSpeed: 260 });
const endOf = (path: readonly ArrowPoint[]) => path[path.length - 1];

const gracht: Way = { name: 'Gracht', points: [[0, 0], [400, 0]] };
const crossroads = probeOf([gracht, { name: 'Dwarsstraat', points: [[200, -200], [200, 200]] }]);

test('with nothing pressed the arrow runs straight over the crossing', () => {
  const plan = planRoadArrow(rider(120), riding(), crossroads);
  assert.equal(plan?.paths.length, 1);
  assert.ok(Math.abs(plan!.crossing.x - 200) < 12, `lies at the crossing (${plan!.crossing.x})`);
  assert.ok(goesStraight(plan!.paths[0]));
  assert.ok(endOf(plan!.paths[0]).x > 205 && Math.abs(endOf(plan!.paths[0]).y) < 4);
  assert.ok(plan!.paths[0][0].x >= 120 + ARROW_CLEAR, 'never under the bike');
});

test('a pressed turn bends it into the side street', () => {
  for (const side of [-1, 1]) {
    const plan = planRoadArrow(rider(120), riding(side), crossroads);
    assert.equal(plan?.paths.length, 1);
    const end = endOf(plan!.paths[0]);
    assert.ok(Math.sign(end.y) === side && Math.abs(end.y) > 15 && Math.abs(end.x - 200) < 25, `turns ${side} (${end.x.toFixed(0)}, ${end.y.toFixed(0)})`);
  }
});

test('nothing in the middle of a block, on an empty street or at a dead end', () => {
  assert.equal(planRoadArrow(rider(10), riding(), crossroads), null, 'the crossing is 190 px off');
  assert.equal(planRoadArrow(rider(260), riding(), probeOf([{ name: 'Steeg', points: [[0, 0], [300, 0]] }])), null);
  assert.equal(planRoadArrow(rider(260), riding(), () => []), null);
});

test('where the street ends on another it points both ways, and one way once a side is pressed', () => {
  const tee = probeOf([{ name: 'Gracht', points: [[0, 0], [200, 0]] }, { name: 'Kade', points: [[200, -200], [200, 200]] }]);
  const both = planRoadArrow(rider(120), riding(), tee);
  assert.equal(both?.paths.length, 2);
  assert.ok(endOf(both!.paths[0]).y < -10 && endOf(both!.paths[1]).y > 10);
  assert.equal(planRoadArrow(rider(120), riding(1), tee)?.paths.length, 1);
});

test('a bend of the street itself gets no arrow', () => {
  assert.equal(planRoadArrow(rider(60), riding(), probeOf([{ name: 'Gracht', points: [[0, 0], [100, 0], [170, 70], [170, 300]] }])), null);
});

test('the paint lies still while the bike rides up to it, and bends when a turn is pressed', () => {
  const arrow = new RoadArrow();
  const first = arrow.step(rider(120), riding(), crossroads, 0.016)!;
  const later = arrow.step(rider(126), riding(), crossroads, 0.4)!;
  assert.deepEqual(endOf(later.paths[0]), endOf(first.paths[0]));
  arrow.step(rider(126), riding(1), crossroads, 0.001);
  const halfway = endOf(arrow.step(rider(126), riding(1), crossroads, ARROW_BEND_SECONDS / 2)!.paths[0]);
  const done = endOf(arrow.step(rider(126), riding(1), crossroads, ARROW_BEND_SECONDS)!.paths[0]);
  assert.ok(halfway.y > 2 && halfway.y < done.y && done.y > 15, `${halfway.y} then ${done.y}`);
});

test('the bike rides over it, and then it is gone', () => {
  const arrow = new RoadArrow();
  const lies = arrow.step(rider(120), riding(), crossroads, 0.016)!;
  assert.equal(arrow.step(rider(190), riding(), crossroads, 0.016)!.version, lies.version, 'the same paint under the wheels');
  assert.equal(arrow.step(rider(endOf(lies.paths[0]).x - 2), riding(), crossroads, 0.016), null);
});

test('lines are cut and spread evenly', () => {
  const line = [{ x: 0, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 10 }];
  assert.deepEqual(sliceLine(line, 5, 15), [{ x: 5, y: 0 }, { x: 10, y: 0 }, { x: 10, y: 5 }]);
  assert.equal(evenLine(line, ARROW_POINTS).length, ARROW_POINTS);
  assert.deepEqual(evenLine(line, 3)[1], { x: 10, y: 0 });
});
