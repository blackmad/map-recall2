import assert from 'node:assert/strict';
import test from 'node:test';
import { BAG_SECONDS, CustomerWalk, DOOR_REACH_M, DOORSTEP_M, doorModel, frontOffset, meetPlace, pickDoor, type DoorPose, type DoorSearch } from './door.ts';
import { FRONT_POINTS, LOOK, Look, unpackDepth, type LookPicture, type Vec2 } from './look.ts';

// The game's axes: x east, y south. A bike heading east with a row of houses 6 m to the south.
const search = (over: Partial<DoorSearch> = {}): DoorSearch => ({
  walls: [{ a: { x: -5, y: 6 }, b: { x: 25, y: 6 } }],
  rider: { x: 0, y: 0 }, facing: { x: 1, y: 0 }, free: () => true, clear: () => true, ...over,
});

test('the door is in the near wall, facing the bike, where the rider looks', () => {
  const pick = pickDoor(search())!;
  assert.equal(pick.at.y, 6); assert.deepEqual([Math.abs(pick.out.x), pick.out.y], [0, -1]);
  assert.ok(pick.at.x > 1 && pick.at.x < 10, `${pick.at.x}`);
  assert.ok(Math.hypot(pick.at.x, 6) <= DOOR_REACH_M[1]);
});

test('no wall, nowhere to stand, or a house in between: no door', () => {
  assert.equal(pickDoor(search({ walls: [] })), null);
  assert.equal(pickDoor(search({ walls: [{ a: { x: 3, y: 6 }, b: { x: 4, y: 6 } }] })), null, 'too narrow for a door');
  assert.equal(pickDoor(search({ free: () => false })), null);
  assert.equal(pickDoor(search({ clear: () => false })), null);
});

test('the door stands on what is drawn, and skips a front that will not take it', () => {
  const flat = pickDoor(search({ front: () => Array(12).fill(0.3) }))!;
  assert.ok(Math.abs(flat.at.y - 5.7) < 1e-9, 'out by the plinth');
  const first = pickDoor(search())!;
  const other = pickDoor(search({ front: at => Array(12).fill(0).map((_, i) => (Math.abs(at.x - first.at.x) < 1 && i > 5 ? 1.1 : 0)) }))!;
  assert.ok(Math.abs(other.at.x - first.at.x) >= 1);
  assert.equal(pickDoor(search({ front: () => Array(12).fill(null) })), null, 'glass or nothing there');
});

test('a place behind a lamp post is only used when every place is', () => {
  const first = pickDoor(search())!;
  const clear = pickDoor(search({ front: () => Array(12).fill(0), seen: p => Math.abs(p.x - first.at.x) > 0.5 }))!;
  assert.ok(Math.abs(clear.at.x - first.at.x) > 0.5);
  assert.deepEqual(pickDoor(search({ front: () => Array(12).fill(0), seen: () => false }))!.at, first.at);
});

test('an uneven or half-hidden front takes no door', () => {
  assert.equal(frontOffset([0, 0.1, 0.2, 0.1]), 0.2);
  assert.equal(frontOffset([0, 0.1, 0.8, 0.1]), null);
  assert.equal(frontOffset([0, null, null, 0]), null);
  assert.equal(frontOffset([1, 1, 1, 1]), null, 'another building');
});

/** Runs the walk at 30 frames a second up to `until`. */
const run = (walk: CustomerWalk, from: number, until: number): DoorPose => {
  let pose = walk.pose(from);
  for (let t = from; t <= until; t += 1 / 30) pose = walk.pose(t);
  return pose;
};

test('they open, wave, walk up, take the bag and go home', () => {
  const walk = new CustomerWalk(true, 4, 0);
  assert.deepEqual([run(walk, 0, 1).leaf, run(walk, 1, 2).along], [0, null], 'nobody and nothing until the bike is near');
  walk.act('open', 2);
  const step = run(walk, 2, 3.9);
  assert.ok(Math.abs(step.along! - DOORSTEP_M) < 1e-6 && step.face === 'bike' && step.leaf > 1.5 && step.bag === null);
  assert.ok(Math.abs(run(walk, 3.9, 8).along! - (DOORSTEP_M + 4)) < 1e-6);
  walk.act('took', 8);
  const taken = run(walk, 8, 8 + BAG_SECONDS + 0.2);
  assert.deepEqual([taken.bag, taken.reach], [1, 1]);
  walk.act('bye', 10);
  const home = run(walk, 10, 11);
  assert.equal(home.face, 'home'); assert.equal(home.bag, 1, 'the bag goes with them');
  const shut = run(walk, 11, 16);
  assert.deepEqual([shut.along, shut.leaf, shut.bag], [null, 0, null]);
});

test('the bag waits until they are there, and with no door they stay on the pavement', () => {
  const walk = new CustomerWalk(false, 6.8, 0);
  walk.act('took', 0.1);
  assert.equal(run(walk, 0.1, 1.5).bag, null, 'still on the way');
  assert.equal(run(walk, 1.5, 4).bag, 1);
  walk.act('bye', 4);
  const after = run(walk, 4, 9);
  assert.deepEqual([after.along, after.leaf, after.face], [6.8, 0, 'bike']);
});

test('the door has a front, a leaf and a lit hall for every look', () => {
  for (let look = 0; look < 5; look++) { const m = doorModel(look); for (const part of [m.front, m.leaf, m.hall]) assert.ok(part.triangles > 5 && part.positions.every(Number.isFinite)); }
});

/** Pictures of a wall 6 m south of a bike heading east, with a post before it. */
const pictures = (post: Vec2 | null): LookPicture[] => [-1, 1].map(side => {
  const c = Math.SQRT1_2, ahead = { x: c, y: c * side }, depth = new Float32Array(LOOK.width * LOOK.height);
  for (let i = 0; i < depth.length; i++) {
    const r = ((i % LOOK.width) + 0.5) / LOOK.width * 2 - 1, u = ((Math.floor(i / LOOK.width) + 0.5) / LOOK.height * 2 - 1) * LOOK.tall;
    const ray = { x: ahead.x - ahead.y * r, y: ahead.y + ahead.x * r };
    const wall = ray.y > 0 ? 6 / ray.y : 0;
    if (wall && wall < LOOK.farM && LOOK.eyeM + u * wall > 0) depth[i] = wall;
    if (post) { const d = (post.x * ray.x + post.y * ray.y) / (ray.x ** 2 + ray.y ** 2); if (d > 0 && Math.hypot(ray.x * d - post.x, ray.y * d - post.y) < 0.12) depth[i] = d; }
  }
  return { ahead, depth };
});

test('two small pictures give the wall back where it stands, and what hides it', () => {
  const look = new Look(pictures(null));
  const cells = look.front({ x: 4, y: 6.3 }, { x: 0, y: -1 });
  assert.equal(cells.length, FRONT_POINTS);
  assert.ok(cells.every(v => v !== null && Math.abs(v - 0.3) < 0.05), JSON.stringify(cells));
  const shop = pictures(null); for (const { depth } of shop) for (let i = 0; i < depth.length; i++) if (Math.floor(i / LOOK.width) > 90 && Math.floor(i / LOOK.width) < 120) depth[i] = 30;
  assert.equal(frontOffset(new Look(shop).front({ x: 4, y: 6.3 }, { x: 0, y: -1 })), null, 'a shop window is no place for a door');
  assert.ok(look.seen({ x: 4, y: 5 }, 1.6)); assert.ok(!look.seen({ x: 4, y: 7 }, 1.6), 'behind the wall');
  assert.ok(!new Look(pictures({ x: 2, y: 2.5 })).seen({ x: 4, y: 5 }, 1.6), 'behind the post');
  assert.ok(look.front({ x: 4, y: -6 }, { x: 0, y: 1 }).every(v => v === null), 'nothing on the other side');
});

test('distances survive the trip through eight-bit colours', () => {
  for (const metres of [0.5, 6.283, 17.5, 39]) {
    const d = metres / LOOK.farM * 255, pixel = Uint8Array.from([Math.floor(d), Math.floor((d % 1) * 256), 0, 255]);
    assert.ok(Math.abs(unpackDepth(pixel)[0] - metres) < 0.002, `${metres}`);
  }
  assert.equal(unpackDepth(new Uint8Array(4))[0], 0);
});

test('they come to the bike, a little to the street side so the door shows beside them', () => {
  const bike = { x: 0, y: 0 }, home = { x: 6, y: 5 }, met = meetPlace(bike, home, { x: 0, y: -1 });
  assert.ok(Math.abs(Math.hypot(met.x, met.y) - 3.4) < 1e-9);
  assert.ok(Math.atan2(met.y, met.x) < Math.atan2(5, 6) - 0.2, 'away from the wall, which lies to the south');
  assert.ok(Math.atan2(meetPlace(bike, { x: 6, y: -5 }, { x: 0, y: 1 }).y, 3) > Math.atan2(-5, 6));
  assert.ok(Math.abs(Math.atan2(meetPlace(bike, home, null).y, meetPlace(bike, home, null).x) - Math.atan2(5, 6)) < 1e-9, 'straight up from the pavement');
  assert.deepEqual(meetPlace(bike, { x: 2, y: 1 }, null), { x: 2, y: 1 }, 'already there');
});
