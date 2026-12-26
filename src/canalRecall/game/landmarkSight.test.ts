import assert from 'node:assert/strict';
import test from 'node:test';
import { landmarkInSight, SIGHT_SECONDS, SightWatch, type SightView } from './landmarkSight.ts';
import type { WorldPoint } from './worldTypes';

const PX = 3;
type Box = [number, number, number, number];
const box = ([x0, y0, x1, y1]: Box): WorldPoint[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1], [x0, y0]].map(([x, y]) => ({ x: x * PX, y: y * PX }));
const church = (id: string, b: Box) => ({ id, x: 0, y: 0, ownX: (b[0] + b[2]) / 2 * PX, ownY: (b[1] + b[3]) / 2 * PX, footprint: [box(b)] });
const inside = (p: WorldPoint, b: Box) => p.x > b[0] * PX && p.x < b[2] * PX && p.y > b[1] * PX && p.y < b[3] * PX;

/** A rider at the origin looking north (−y), 45° to each side, among these buildings. */
function view(buildings: Box[], loaded = true): SightView {
  return {
    width: 1000, height: 1000, pxPerMetre: PX,
    toScreen: p => ({ x: 500 + 500 * p.x / Math.max(1e-6, -p.y), y: 600, offView: p.y >= 0 }),
    built: p => buildings.some(b => inside(p, b)),
    blocked: (_key, p) => {
      if (!loaded) return null;
      for (let t = 0; t <= 1; t += 0.005) if (buildings.some(b => inside({ x: p.x * (1 - t), y: p.y * (1 - t) }, b)) && !buildings.some(b => inside(p, b))) return true;
      return false;
    },
  };
}
const rider = { x: 0, y: 0 };

test('a building across the square is in sight, one behind the houses is not', () => {
  const b: Box = [-10, -60, 10, -40], front: Box = [-40, -30, 40, -20];
  assert.equal(landmarkInSight(rider, church('a', b), view([b])), true);
  assert.equal(landmarkInSight(rider, church('a', b), view([b, front])), false);
});

test('beside or behind the rider is not in sight, however near', () => {
  const beside: Box = [10, -5, 30, 5], behind: Box = [-5, 5, 5, 20];
  assert.equal(landmarkInSight(rider, church('a', beside), view([beside])), false);
  assert.equal(landmarkInSight(rider, church('a', behind), view([behind])), false);
});

test('a long front still in view past its near end counts', () => {
  const b: Box = [8, -60, 30, 20];
  assert.equal(landmarkInSight(rider, church('a', b), view([b])), true);
});

test('a building without an outline goes by its own point', () => {
  assert.equal(landmarkInSight(rider, { id: 'tree', x: 0, y: -20 * PX }, view([])), true);
  assert.equal(landmarkInSight(rider, { id: 'tree', x: 0, y: -20 * PX }, view([[-5, -12, 5, -8]])), false);
});

test('while the city loads nobody knows', () => {
  const b: Box = [-10, -60, 10, -40];
  assert.equal(landmarkInSight(rider, church('a', b), view([b], false)), null);
  assert.equal(new SightWatch().pick(rider, [church('a', b)], 0, () => true, view([b], false)), undefined);
});

test('the nearest building in view gets the card, after a moment and within reach', () => {
  const near: Box = [-10, -40, 0, -30], far: Box = [5, -60, 15, -50], v = view([near, far]);
  const watch = new SightWatch<ReturnType<typeof church>>(), all = [church('far', far), church('near', near)];
  const pick = (now: number) => watch.pick(rider, all, now, () => true, v);
  assert.equal(pick(10), null, 'only just in view');
  assert.equal(pick(10 + SIGHT_SECONDS)?.id, 'near');
});

test('a plaque does not take the card from the palace, and has it when nothing else is in view', () => {
  const palace: Box = [-20, -60, 20, -50], plaque = { id: 'plaque', x: 0, y: -10 * PX }, v = view([palace]);
  const pick = (all: Array<{ id: string; x: number; y: number }>) => {
    const watch = new SightWatch<typeof all[number]>();
    watch.pick(rider, all, 0, l => l.id !== 'plaque', v);
    return watch.pick(rider, all, 1, l => l.id !== 'plaque', v)?.id;
  };
  assert.equal(pick([plaque, church('palace', palace)]), 'palace');
  assert.equal(pick([plaque]), 'plaque');
  assert.equal(pick([{ ...plaque, y: -50 * PX }]), undefined, 'too far for a plaque');
});

test('a wall that runs along the street counts although its outline is a metre off', () => {
  const built: Box = [3, -60, 30, 20], mapped: Box = [4, -60, 30, 20];
  assert.equal(landmarkInSight(rider, church('a', mapped), view([built])), true);
});
