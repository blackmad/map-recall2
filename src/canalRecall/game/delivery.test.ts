import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import {
  nextTrend,
  addressLine, assistFor, coolness, dealTicket, decodeCorners, directions, gradeFor, nextHelp, pickStand,
  roundSummary, sayDirections, seededRandom, STANDS, warmthOf, type DeliveryCornersFile, type RouteSample,
} from './delivery.ts';

const file = JSON.parse(readFileSync('public/data/extracts/amsterdam/delivery-corners.json', 'utf8')) as DeliveryCornersFile;
const corners = decodeCorners(file);
const say = { corner: (s: string, c: string) => `${s}, corner ${c}`, inBuurt: (s: string, b: string) => `${s}, in ${b}` };

test('the extract decodes into corners of two named streets around every stand', () => {
  assert.ok(corners.length > 500, `${corners.length} corners`);
  for (const stand of STANDS) {
    const near = corners.filter(c => Math.hypot((c.lat - stand.lat) * 111, (c.lng - stand.lng) * 68) < 1.1);
    assert.ok(near.length >= 20, `${stand.name}: ${near.length} corners`);
  }
  assert.ok(corners.every(c => c.a && c.b && c.a !== c.b && c.buurt));
  assert.deepEqual(decodeCorners({ ...file, version: 99 }), []);
});

test('a fresh profile still gets four orders, all new and at Apprentice', () => {
  const ticket = dealTicket(corners, STANDS[0], { mastery: {}, due: {} }, seededRandom(1));
  assert.equal(ticket.length, 4);
  assert.ok(ticket.every(order => order.familiarity === 'new' && assistFor(order) === 'apprentice' && order.form === 'buurt'));
  assert.equal(new Set(ticket.map(o => o.street)).size, 4);
});

test('a ticket mixes one due, two half known and one new street next to a known one', () => {
  const stand = STANDS[0];
  const nearby = corners.filter(c => Math.hypot((c.lat - stand.lat) * 111, (c.lng - stand.lng) * 68) < 1.0);
  const names = [...new Set(nearby.flatMap(c => [c.a, c.b]))].sort();
  const mastery: Record<string, number> = {};
  const due: Record<string, true> = {};
  names.slice(0, 6).forEach(n => { mastery[n] = 0.4; });
  names.slice(6, 14).forEach(n => { mastery[n] = 0.9; });
  due[names[14]] = true; mastery[names[14]] = 0.5;
  const ticket = dealTicket(corners, stand, { mastery, due }, seededRandom(7));
  assert.equal(ticket.length, 4);
  const kinds = ticket.map(o => o.familiarity);
  assert.equal(kinds.filter(k => k === 'due').length, 1, kinds.join());
  assert.ok(kinds.filter(k => k === 'half').length >= 1, kinds.join());
  const fresh = ticket.find(o => o.familiarity === 'new');
  if (fresh) assert.notEqual(mastery[fresh.cross] ?? 0, 0, 'the new street is dealt at a corner the rider knows');
  for (let i = 0; i < ticket.length; i++) for (let j = i + 1; j < ticket.length; j++) {
    const d = Math.hypot((ticket[i].lat - ticket[j].lat) * 111_320, (ticket[i].lng - ticket[j].lng) * 68_000);
    assert.ok(d >= 140, `${ticket[i].street} and ${ticket[j].street} are ${d.toFixed(0)} m apart`);
  }
  // The same seed deals the same ticket.
  assert.deepEqual(dealTicket(corners, stand, { mastery, due }, seededRandom(7)), ticket);
});

test('an address reads the way a resident says it', () => {
  assert.equal(addressLine({ street: 'Elandsgracht', cross: 'Prinsengracht', buurt: 'Jordaan', form: 'corner' }, say), 'Elandsgracht, corner Prinsengracht');
  assert.equal(addressLine({ street: 'Tuinstraat', cross: 'Eerste Tuindwarsstraat', buurt: 'Jordaan', form: 'buurt' }, say), 'Tuinstraat, in Jordaan');
});

test('warmth cools with detour and help, never with time', () => {
  assert.equal(warmthOf({ riddenM: 1200, shortestM: 1000 }), 'hot');
  assert.equal(warmthOf({ riddenM: 1300, shortestM: 1000 }), 'hot');
  assert.equal(warmthOf({ riddenM: 1800, shortestM: 1000 }), 'warm');
  assert.equal(warmthOf({ riddenM: 2600, shortestM: 1000 }), 'cold');
  assert.equal(warmthOf({ riddenM: 1000, shortestM: 1000, askedWay: true }), 'warm');
  assert.equal(warmthOf({ riddenM: 1800, shortestM: 1000, askedWay: true }), 'cold');
  assert.equal(warmthOf({ riddenM: 900, shortestM: 1000, shownRoute: true }), 'cold');
  assert.equal(coolness({ riddenM: 1000, shortestM: 1000 }), 0);
  assert.equal(coolness({ riddenM: 5000, shortestM: 1000 }), 1);
  assert.ok(coolness({ riddenM: 1300, shortestM: 1000 }) > 0.33 - 1e-9 && coolness({ riddenM: 1300, shortestM: 1000 }) < 0.34);
});

test('grades: hot is clean, warm or asked is hard, shown or Apprentice is exposure', () => {
  assert.equal(gradeFor('hot', {}, 'courier'), 'clean');
  assert.equal(gradeFor('warm', {}, 'courier'), 'hard');
  assert.equal(gradeFor('warm', { askedWay: true }, 'courier'), 'hard');
  assert.equal(gradeFor('cold', {}, 'courier'), 'exposure');
  assert.equal(gradeFor('cold', { shownRoute: true }, 'courier'), 'exposure');
  assert.equal(gradeFor('hot', {}, 'apprentice'), 'exposure');
  assert.equal(nextHelp([]), 'buurt');
  assert.equal(nextHelp(['buurt']), 'ask');
  assert.equal(nextHelp(['buurt', 'ask', 'show']), null);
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

test('a round sums its orders and the signs they earned', () => {
  const order = (street: string) => ({ id: street, street, cross: 'X', buurt: 'J', lat: 0, lng: 0, familiarity: 'half' as const, form: 'corner' as const });
  const summary = roundSummary([
    { order: order('A'), warmth: 'hot', grade: 'clean', riddenM: 1000, shortestM: 900, help: [] },
    { order: order('B'), warmth: 'warm', grade: 'hard', riddenM: 1500, shortestM: 900, help: ['buurt'] },
    { order: order('C'), warmth: 'cold', grade: 'exposure', riddenM: 900, shortestM: 900, help: ['buurt', 'ask', 'show'] },
  ]);
  assert.deepEqual({ ...summary, signs: summary.signs.join() }, { delivered: 3, hot: 1, warm: 1, cold: 1, signs: 'A,B', detour: 1.26 });
  assert.equal(pickStand({ lat: 52.3725, lng: 4.9 }, seededRandom(1)).name, 'Nieuwmarkt');
});

test('warmer or colder by the straight line to the door, judged every 30 m ridden', () => {
  let t = nextTrend(null, 500, 0);
  assert.equal(t.trend, 'steady');
  t = nextTrend(t, 480, 20);
  assert.equal(t.trend, 'steady', 'not yet 30 m ridden');
  t = nextTrend(t, 470, 30);
  assert.equal(t.trend, 'warmer');
  t = nextTrend(t, 472, 60);
  assert.equal(t.trend, 'steady', 'riding across the line to the door is no closer');
  t = nextTrend(t, 500, 90);
  assert.equal(t.trend, 'colder');
});
