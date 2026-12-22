import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  dealOrder, decodeCorners, directions, gradeFor, localWay, metresBetween, nextHelp, pickStand, sayDirections, sayLocalWay,
  seededRandom, SHIFT_DOORS, shiftSummary, signPosts, STANDS, streetWeights, warmthOf,
  type DeliveryCornersFile, type Order, type RouteSample, type StreetKnowledge,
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

test('asking the way names the turns ahead (y points south)', () => {
  const samples: RouteSample[] = [];
  // East along A for 80 m, then south (a right turn) along B for 80 m, then east (a left turn) along C.
  for (let i = 0; i <= 10; i++) samples.push({ x: i * 8, y: 0, name: 'A' });
  for (let i = 1; i <= 10; i++) samples.push({ x: 80, y: i * 8, name: 'B' });
  for (let i = 1; i <= 10; i++) samples.push({ x: 80 + i * 8, y: 80, name: 'C' });
  const steps = directions(samples, 8);
  assert.deepEqual(steps.map(s => [s.turn, s.name]), [['right', 'B'], ['left', 'C']]);
  const words = sayDirections(steps, {
    left: n => `left onto ${n}`, right: n => `right onto ${n}`, straight: n => `straight on into ${n}`, then: ', then ', arrive: "you're there",
  });
  assert.equal(words, "right onto B, then left onto C, then you're there");
});

const say = {
  along: (n: string) => `along ${n}`, over: (n: string) => `cross ${n}`, then: ', then ', off: (n: string) => `It is off ${n}.`,
  justOff: (n: string) => `It is just off ${n}.`, here: 'It is here.',
};

test("a local's directions name the big streets on the way, in order, and the street the door is off", () => {
  // East along Start 80 m, along Damstraat 240 m (crossing Rokin and an alley), south along Kade 80 m, then into Doel.
  const samples: RouteSample[] = [];
  for (let i = 0; i < 10; i++) samples.push({ x: i * 8, y: 0, name: 'Start' });
  for (let i = 10; i < 40; i++) samples.push({ x: i * 8, y: 0, name: 'Damstraat' });
  for (let i = 1; i < 11; i++) samples.push({ x: 312, y: i * 8, name: 'Kade' });
  for (let i = 1; i < 8; i++) samples.push({ x: 312 + i * 8, y: 80, name: 'Doel' });
  const big = new Map([['Rokin', 9], ['Damstraat', 6], ['Steeg', 1], ['Kade', 7], ['Doel', 2]]);
  const at = [
    { a: 'Damstraat', b: 'Rokin', x: 160, y: 2 }, { a: 'Damstraat', b: 'Steeg', x: 200, y: 0 },
    { a: 'Rokin', b: 'Ver Weg', x: 160, y: 900 },
  ];
  const way = localWay(samples, 8, 1, at, big, 'Doel');
  assert.deepEqual(way, { marks: [{ how: 'along', name: 'Damstraat' }, { how: 'over', name: 'Rokin' }], off: 'Kade' });
  assert.equal(sayLocalWay(way, say), 'Along Damstraat, then cross Rokin. It is off Kade.');
  assert.equal(sayLocalWay(way, say, 40), 'Cross Rokin. It is off Kade.');
  assert.equal(sayLocalWay({ marks: [], off: 'Kade' }, say), 'It is just off Kade.');
  assert.equal(sayLocalWay(localWay(samples.slice(-6), 8, 1, at, big, 'Doel'), say), 'It is here.');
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
