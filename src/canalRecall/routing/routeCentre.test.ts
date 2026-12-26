import assert from 'node:assert/strict';
import { test } from 'node:test';
import { encodeSteps, RouteCentre, lackOfRoom, sideSteps, type CentreStep, type Vec2 } from './routeCentre.ts';

/** A street along x between these y. */
const street = (...lanes: [number, number][]) => (_x: number, y: number) => lanes.some(([a, b]) => y >= a && y <= b);
const near = (a: number, b: number) => assert.ok(Math.abs(a - b) <= 0.25, `${a} for ${b}`);
/** The step in the middle of a street that is the same all along. */
const sideStep = (ride: ReturnType<typeof street>, p: Vec2, u: Vec2) => sideSteps(Array.from({ length: 9 }, () => lackOfRoom(ride, p, u)))[4];
const centre = (steps: CentreStep[]) => { const c = new RouteCentre(); c.add(encodeSteps(steps)); return c; };

test('in the middle, or with room on both sides, the line stays', () => {
  assert.equal(sideStep(street([-2, 2]), [0, 0], [1, 0]), 0);
  assert.equal(sideStep(street([-8, 1.75]), [0, 0], [1, 0]), 0);
});

test('a street of 3.5 m whose middle lies a metre to the left (Quellijnstraat), and to the right of a rider going back', () => {
  near(sideStep(street([-0.75, 2.75]), [0, 0], [1, 0]), 1);
  near(sideStep(street([-0.75, 2.75]), [0, 0], [-1, 0]), -1);
});

test('a cycle path of 2 m keeps the line, though a road with more room lies beside it', () => {
  near(sideStep(street([-1, 1], [3, 9]), [0, 0], [1, 0]), 0);
});

test('a wide street: only as far as the line needs; on an island: into the nearer lane; no street near: nothing', () => {
  near(sideStep(street([-1, 20]), [0, 0], [1, 0]), 0.5);
  near(sideStep(street([-12, -3], [2, 9]), [0, 0], [1, 0]), 3.5);
  assert.equal(sideStep(street([20, 30]), [0, 0], [1, 0]), 0);
});

test('the line does not swing back at a crossing, nor jump between two lanes with an island on the middle line', () => {
  const at = (ride: ReturnType<typeof street>) => lackOfRoom(ride, [0, 0], [1, 0]), narrow = at(street([-0.75, 2.75])), crossing = at(street([-30, 30]));
  assert.ok(sideSteps([...Array(6).fill(narrow), crossing, crossing, ...Array(6).fill(narrow)]).every(s => s > 0.7));
  const right = at(street([-9, -2], [2.5, 9])), left = at(street([-9, -2.5], [2, 9])), steps = sideSteps([right, left, right, left, right]);
  assert.ok(steps.every(s => Math.sign(s) === Math.sign(steps[0]) && Math.abs(s) >= 3), String(steps));
});

test('a route moves with the steps along it, slides over, and keeps its ends', () => {
  const steps = Array.from({ length: 10 }, (_, i): CentreStep => ({ at: [40 + i * 4, 0], by: [0, 1] })), line = centre(steps).line([[0, 0], [100, 0]]);
  assert.deepEqual(line[0], [0, 0]); assert.deepEqual(line[line.length - 1], [100, 0]);
  assert.ok(line.some(p => p[1] > 0.95) && Math.max(...line.map((p, i) => (i ? Math.abs(p[1] - line[i - 1][1]) : 0))) < 0.5);
});

test('a crossing street does not take the step of the street it crosses, and an unmoved route is as it came', () => {
  const steps: CentreStep[] = [{ at: [0, 0], by: [0, 1] }], across: Vec2[] = [[0, -20], [0, 20]];
  assert.deepEqual(centre(steps).line(across), across);
});

test('the files near a route are fetched once, a missing square is left alone, and a failed one is asked for again', async () => {
  const asked: string[] = []; let more = 0, fail = true;
  const c = new RouteCentre(async path => {
    asked.push(path);
    if (path.endsWith('index.json')) return { version: 1, cells: ['0_0'] };
    if (fail) { fail = false; throw new Error('offline'); }
    return encodeSteps([{ at: [50, 50], by: [0, 1] }]);
  }, () => { more++; });
  const line: Vec2[] = [[48, 50], [52, 50], [1100, 50]], wait = () => new Promise(r => setTimeout(r, 5));
  assert.deepEqual(c.line(line), line); await wait(); assert.equal(more, 0);
  c.line(line); await wait(); assert.equal(more, 1);
  assert.ok(c.line(line).some(p => p[1] > 50)); await wait();
  assert.deepEqual(asked.filter(p => p.includes('cells/')), ['route-centre-v1/cells/0_0.json.gz', 'route-centre-v1/cells/0_0.json.gz']);
});
