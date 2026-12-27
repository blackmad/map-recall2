import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  approachSpeed, dealOrder, decodeCorners, gradeFor, HAND_OVER_M, handOverNow, metresBetween, nextHelp, pathFromRider, pickStand, routeWay, sayFromHere, sayWay, seededRandom,
  SHIFT_DOORS, shiftSummary, signPosts, STANDS, STANDS_AT_M, streetWeights, warmthOf, wayTrouble,
  type DeliveryCornersFile, type Order, type RouteSample, type StreetKnowledge, type WaySay,
} from './delivery.ts';

const file = JSON.parse(readFileSync('public/data/extracts/amsterdam/delivery-corners.json', 'utf8')) as DeliveryCornersFile;
const corners = decodeCorners(file);
const weights = streetWeights(corners);
const NEW_RIDER: StreetKnowledge = { mastery: {}, due: {} };

/** A whole shift, each bag dealt from the last door. */
function shift(from: { lat: number; lng: number }, knowledge: StreetKnowledge, seed: number): Order[] {
  const rand = seededRandom(seed), used = new Set<string>(), out: Order[] = [];
  let at = from;
  for (let index = 0; index < SHIFT_DOORS; index++) {
    const order = dealOrder({ corners, weights, at, index, knowledge, used, rand });
    if (!order) break;
    out.push(order); used.add(order.street); used.add(order.cross); at = order;
  }
  return out;
}

test('the extract decodes into corners of two named streets around every stand', () => {
  assert.ok(corners.length > 500, `${corners.length} corners`);
  for (const stand of STANDS) {
    const near = corners.filter(c => Math.hypot((c.lat - stand.lat) * 111, (c.lng - stand.lng) * 68) < 1.1);
    assert.ok(near.length >= 20, `${stand.name}: ${near.length} corners`);
  }
  assert.ok(corners.every(c => c.a && c.b && c.a !== c.b && c.buurt));
  assert.deepEqual(decodeCorners({ ...file, version: 99 }), []);
});

test('every stand deals a new rider a full shift, near doors first, no street twice', () => {
  for (const stand of STANDS) for (let seed = 1; seed <= 20; seed++) {
    const orders = shift(stand, NEW_RIDER, seed);
    assert.equal(orders.length, SHIFT_DOORS, `${stand.name} seed ${seed}`);
    assert.ok(metresBetween(stand, orders[0]) <= 420, 'the first door is close by');
    const names = orders.flatMap(o => [o.street, o.cross]);
    assert.equal(new Set(names).size, names.length, names.join());
    assert.ok((weights.get(orders[0].cross) ?? 0) >= 5, `${orders[0].cross}: a new rider's first corner is on a big street`);
  }
});

test('a shift asks for what is due first and is repeatable by its seed', () => {
  const stand = STANDS[0];
  const near = corners.filter(c => { const d = metresBetween(c, stand); return d > 240 && d < 400; });
  const due = near[0].a;
  const knowledge = { mastery: { [due]: 0.5 }, due: { [due]: true as const } };
  assert.equal(shift(stand, knowledge, 7)[0].street, due);
  assert.deepEqual(shift(stand, knowledge, 7), shift(stand, knowledge, 7));
});

test('no corner in reach deals nothing', () => {
  assert.equal(dealOrder({ corners, weights, at: { lat: 52.5, lng: 5 }, index: 0, knowledge: NEW_RIDER, used: new Set(), rand: seededRandom(1) }), null);
});

test('warmth cools with detour and help, never with time', () => {
  assert.equal(warmthOf({ riddenM: 1300, shortestM: 1000 }), 'hot');
  assert.equal(warmthOf({ riddenM: 1800, shortestM: 1000 }), 'warm');
  assert.equal(warmthOf({ riddenM: 2600, shortestM: 1000 }), 'cold');
  assert.equal(warmthOf({ riddenM: 1000, shortestM: 1000, help: ['ask'] }), 'hot');
  assert.equal(warmthOf({ riddenM: 1000, shortestM: 1000, help: ['ask', 'area'] }), 'warm');
  assert.equal(warmthOf({ riddenM: 900, shortestM: 1000, help: ['ask', 'area', 'needle'] }), 'cold');
});

test('a street found without the needle is recalled; with it, only shown', () => {
  assert.equal(gradeFor('hot', [], 'half'), 'clean');
  assert.equal(gradeFor('hot', [], 'new'), 'hard', 'a first meeting is found by directions, not from memory');
  assert.equal(gradeFor('cold', [], 'known'), 'hard');
  assert.equal(gradeFor('hot', ['ask'], 'known'), 'hard');
  assert.equal(gradeFor('cold', ['ask', 'area', 'needle'], 'known'), 'exposure');
  assert.equal(nextHelp([]), 'ask');
  assert.equal(nextHelp(['ask']), 'area');
  assert.equal(nextHelp(['ask', 'area', 'needle']), null);
});

const say: WaySay = {
  start: (how, n) => n ? `${{ straight: 'straight on', left: 'left', right: 'right', back: 'turn round and go' }[how]} along ${n}` : how === 'back' ? 'turn round' : '',
  turn: (turn, n) => `${turn === 'straight' ? 'straight on into' : `${turn} onto`} ${n}`.trim(),
  off: n => `It is off ${n}.`, past: n => `Where ${n} ends.`, here: how => how === 'back' ? 'Behind you.' : 'Ahead.', arrive: 'you are there', then: ', then ', corner: 'At the corner.',
};
/** A route as legs [street, dx, dy] of 8 m samples. */
const ride = (...legs: Array<[string, number, number]>): RouteSample[] => {
  const out: RouteSample[] = [{ x: 0, y: 0, name: legs[0][0] }];
  for (const [name, dx, dy] of legs) {
    const { x, y } = out[out.length - 1], n = Math.round(Math.hypot(dx, dy) / 8);
    for (let i = 1; i <= n; i++) out.push({ x: x + dx * i / n, y: y + dy * i / n, name });
  }
  return out;
};

test('the way names every turn with its side, and leaves the door to the signs (y points south)', () => {
  // East, then south (right), then east (left), and the door's street is off that one.
  const way = routeWay(ride(['A', 160, 0], ['B', 0, 160], ['C', 160, 0], ['Doel', 0, -40]), 8, 0, 'Doel');
  assert.deepEqual(way, { start: 'straight', first: 'A', steps: [{ turn: 'right', name: 'B' }, { turn: 'left', name: 'C' }], off: 'C', last: 'left', clear: true });
  assert.equal(sayWay(way, say), 'Straight on along A, right onto B, then left onto C. It is off C.');
  assert.equal(sayFromHere(way, 'Doel', say), 'Straight on along A, right onto B, then left onto C.');
});

test('a street that only changes its name is no turn, and a short link is ridden through', () => {
  const way = routeWay(ride(['A', 160, 0], ['A2', 160, 0], ['Brug', 0, 16], ['C', 0, 160], ['Doel', 40, 0]), 8, 0, 'Doel');
  assert.deepEqual(way.steps, [{ turn: 'right', name: 'C' }]);
  assert.equal(wayTrouble(way), 0);
});

test('the way starts from how the rider stands, and says so when the door is in this street', () => {
  const legs = ride(['A', 160, 0], ['Doel', 0, 32]);
  assert.equal(sayWay(routeWay(legs, 8, Math.PI, 'Doel'), say), 'Turn round and go along A. It is off A.');
  assert.equal(sayWay(routeWay(legs, 8, Math.PI / 2, 'Doel'), say), 'Left along A. It is off A.');
  assert.equal(sayWay(routeWay(ride(['Doel', 160, 0]), 8, Math.PI, 'Doel'), say), 'Behind you.');
  assert.equal(sayFromHere(routeWay(legs, 8, 0, 'Doel'), 'Doel', say), 'Straight on along A, right onto Doel, then you are there.');
  // A few metres to the corner: the rider is at it already.
  assert.equal(sayWay(routeWay(ride(['A', 16, 0], ['B', 0, 160], ['Doel', 40, 0]), 8, 0, 'Doel'), say), 'Right along B. It is off B.');
});

test("a longer ride down the door's own street names the turn into it", () => {
  const way = routeWay(ride(['A', 160, 0], ['Doel', 0, -200]), 8, 0, 'Doel');
  assert.equal(sayWay(way, say), 'Straight on along A, then left onto Doel. At the corner.');
  assert.equal(sayFromHere(way, 'Doel', say), 'Straight on along A, left onto Doel, then you are there.');
});

test('a way with too many turns, or a turn onto a nameless path, is trouble', () => {
  const zigzag = ride(['A', 80, 0], ['B', 0, 80], ['C', 80, 0], ['D', 0, 80], ['E', 80, 0], ['Doel', 0, 40]);
  assert.equal(wayTrouble(routeWay(zigzag, 8, 0, 'Doel')), 1);
  assert.equal(wayTrouble(routeWay(ride(['A', 80, 0], ['', 0, 80], ['C', 80, 0], ['Doel', 0, 40]), 8, 0, 'Doel')), 2);
});

test('a turn without a sign to read is trouble too, and the end is told by what the route does there', () => {
  const legs = ride(['A', 160, 0], ['B', 0, 160], ['Doel', 40, 0]);
  assert.equal(wayTrouble(routeWay(legs, 8, 0, 'Doel', () => false)), 2);
  // The route stops at the corner without entering the door's street: off B, not where B ends.
  assert.equal(sayWay(routeWay(ride(['A', 160, 0], ['B', 0, 160]), 8, 0, 'Doel'), say), 'Straight on along A, then right onto B. It is off B.');
  // A runs on as the door's street: that is not "in this same street".
  assert.equal(sayWay(routeWay(ride(['A', 160, 0], ['Doel', 160, 0]), 8, 0, 'Doel'), say), 'Straight on along A. Where A ends.');
});

test('a route that starts at the junction behind the rider is taken up where the rider stands', () => {
  // The junction is 53 m behind; the route comes back past the rider.
  assert.deepEqual(pathFromRider([{ x: 53, y: 0 }, { x: -60, y: 0 }, { x: -60, y: 90 }], { x: 0, y: 4 }, 15), [{ x: 0, y: 0 }, { x: -60, y: 0 }, { x: -60, y: 90 }]);
  assert.deepEqual(pathFromRider([{ x: 53, y: 0 }, { x: 53, y: 90 }], { x: 0, y: 0 }, 15), [{ x: 0, y: 0 }, { x: 53, y: 0 }, { x: 53, y: 90 }]);
  assert.deepEqual(pathFromRider([], { x: 0, y: 0 }, 15), []);
});

test('a shift sums its doors and the signs they earned', () => {
  const order = (street: string) => ({ id: street, street, cross: 'X', buurt: 'J', lat: 0, lng: 0, familiarity: 'half' as const });
  const summary = shiftSummary([
    { order: order('A'), warmth: 'hot', grade: 'clean', riddenM: 1000, shortestM: 900, help: [] },
    { order: order('B'), warmth: 'cold', grade: 'exposure', riddenM: 900, shortestM: 900, help: ['ask', 'area', 'needle'] },
  ]);
  assert.deepEqual(summary, { doors: 2, signs: ['A'], riddenM: 1900 });
  assert.equal(pickStand({ lat: 52.3725, lng: 4.9 }, seededRandom(1)).name, 'Nieuwmarkt');
});

test('three streets that meet share one sign post, with every name on it', () => {
  const door = corners.find(c => [c.a, c.b].includes('Tweede Boomdwarsstraat') && [c.a, c.b].includes('Lindenstraat'))!;
  const posts = signPosts(corners, door, 60);
  assert.ok(posts[0].names.includes('Tweede Boomdwarsstraat') && posts[0].names.includes('Lindenstraat'));
  assert.equal(new Set(posts.map(p => `${p.lat},${p.lng}`)).size, posts.length);
  for (const post of posts) assert.equal(new Set(post.names).size, post.names.length);
});

test('the bike eases off and stands at the same place whatever its speed', () => {
  for (const top of [1.5, 3, 6, 15]) {
    let distance = 60, speed = top, hardest = 0;
    // The limit is followed half a second late, as the bike does.
    while (!handOverNow(distance, speed, distance)) { const next = speed + (approachSpeed(distance, top, speed) - speed) * (1 - Math.exp(-1 / 30)); hardest = Math.max(hardest, (speed - next) * 60); speed = next; distance -= speed / 60; }
    assert.ok(Math.abs(distance - STANDS_AT_M) < 1, `${top} m/s hands over at ${distance}`);
    assert.ok(speed < 4, `${top} m/s still rolls at ${speed}`);
    assert.ok(hardest < 9, `${top} m/s brakes at ${hardest}`);
  }
});

test('a rider who stops short or passes by is served too, but not from across the street', () => {
  assert.ok(handOverNow(9, 0, 9)); assert.ok(!handOverNow(HAND_OVER_M + 1, 0, HAND_OVER_M + 1));
  assert.ok(handOverNow(8.6, 3, 8)); assert.ok(!handOverNow(8, 3, 8));
});
