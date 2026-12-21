// Registered dry decks (lane viaduct-decks-20261217, `?dryWayDecks=registered`): the floor caps only lower (the
// Orlyplein rule), the runtime's bucketed caps answer as the bake's, the deck takes the record's levels, the rail
// grades only lift, check:viaducts' measures, and the default store untouched.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { capRecordFloors, capViaductFloor, RAIL_VIADUCTS } from './railViaducts';
import { allFloorCaps, CAP_ACROSS_DEPTH_M, CAP_GAP_M, CAP_GRADE, capGroups, cappedRelief, floorCapsNear, reliefCapIndex, taperedCapIndex, underFloorCap } from './groundV2Caps';
import { CROSSINGS, floorCaps, insideRing, type LngLat } from './crossings';
import { CARRIED_DECK_TOL_M, CARRIED_GAP_M, CARRIED_LIFT_M, carriedStretches, claimSpan, cutWaterDeckAt, DEFAULT_ROAD_DECK_RECORDS, decksOverFloors, GRADE_CHAIN_MAX_M, gradeTarget, registeredDeckAt, registeredDeckProfile, registeredRoadDecks, RING_REACH_MAX_M, slicePolyline, type CarriedCandidate, type RegisteredDeck, waterDeckUnder } from './registeredDecks';
import { measuredDeckBody } from './decks';
import { GroundSurface, type Vec2 } from './surface';
import { sealTJunctions } from './tjSeal';
import { DRY_WAY_DECK } from './wayDecks';
import { railLevels, levelAt } from './railProfile';
import type { RailWay } from './railTracks';
import { clearance, endStep, saddle, VIADUCT_LIMITS, viaductFailures } from './viaductCheck';

const square = (x0: number, y0: number, x1: number, y1: number): Vec2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

test('capRecordFloors: lowers the samples in a ring to its level, never lifts, the first cap wins, outside untouched', () => {
  const w = 10, h = 10, data = new Float32Array(w * h);
  for (let k = 0; k < data.length; k++) data[k] = k % 2 ? 5 : -1; // alternating high and low samples
  const grid = { width: w, height: h, data }, before = data.slice();
  const r = capRecordFloors(grid, [0, 0], 1, [{ id: 'a', rings: [square(2, 2, 6, 6)], z: 0.5 }, { id: 'b', rings: [square(4, 4, 8, 8)], z: -3 }]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, x = i + 0.5, y = j + 0.5, inA = x > 2 && x < 6 && y > 2 && y < 6, inB = x > 4 && x < 8 && y > 4 && y < 8;
    if (inA) assert.equal(data[k], Math.min(before[k], 0.5), `a at ${i},${j}`);
    else if (inB) assert.equal(data[k], Math.min(before[k], -3), `b at ${i},${j}`);
    else assert.equal(data[k], before[k], `outside at ${i},${j}`);
    assert.ok(data[k] <= before[k], 'never lifted');
  }
  assert.deepEqual(r.map(q => q.id), ['a', 'b']);
  assert.equal(r[0].lowered, 8); // 16 samples in a, half of them high
  assert.equal(r[0].maxDropM, 4.5);
  // A cap over ground already under it changes nothing and reports nothing (the Orlyplein: the record's street over the relief).
  const low = { width: 4, height: 4, data: new Float32Array(16).fill(-1) };
  assert.deepEqual(capRecordFloors(low, [0, 0], 1, [{ id: 'orly', rings: [square(0, 0, 4, 4)], z: 0.8 }]), []);
  assert.ok(low.data.every(v => v === -1));
});

test('capRecordFloors leaves the Droogbak cap as it was: no record ring reaches it', () => {
  const v = RAIL_VIADUCTS[0], toRd = (p: LngLat): Vec2 => [(p[0] - 4.89) * 68000, (p[1] - 52.37) * 111000];
  const ring = v.ring.map(toRd), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
  const x0 = Math.floor(Math.min(...xs)) - 60, y0 = Math.floor(Math.min(...ys)) - 60, w = Math.ceil((Math.max(...xs) - x0 + 60) / 2), h = Math.ceil((Math.max(...ys) - y0 + 60) / 2);
  const mk = () => { const d = new Float32Array(w * h); for (let k = 0; k < d.length; k++) d[k] = 0.5 + ((k * 7919) % 500) / 100; return { width: w, height: h, data: d }; };
  const a = mk(), b = mk(), m = new Uint8Array(w * h).fill(1);
  const ra = capViaductFloor(a, [x0, y0], 2, v, toRd, m);
  const rb = capViaductFloor(b, [x0, y0], 2, v, toRd, m);
  capRecordFloors(b, [x0, y0], 2, floorCaps(CROSSINGS, toRd).map(c => ({ id: c.id, rings: c.rings, z: c.streetNAP })));
  assert.deepEqual(rb, ra);
  assert.deepEqual(b.data, a.data);
});

test('reliefCapIndex answers as cappedRelief over the whole register (the bake and the worker agree)', () => {
  const project = (p: LngLat): Vec2 => [(p[0] - 4.89) * 68000, (p[1] - 52.37) * 111000];
  const caps = allFloorCaps(CROSSINGS, project, 1.37);
  assert.ok(caps.length >= 30);
  const relief = (x: number, y: number) => 3 + Math.sin(x / 7) * 4 + Math.cos(y / 5) * 3;
  const a = cappedRelief(relief, caps), b = reliefCapIndex(relief, caps);
  let n = 0, inside = 0;
  for (const c of caps) for (let k = 0; k < 60; k++) {
    const x = c.box[0] - 5 + ((k * 37) % 61) / 60 * (c.box[2] - c.box[0] + 10), y = c.box[1] - 5 + ((k * 53) % 59) / 58 * (c.box[3] - c.box[1] + 10);
    assert.equal(b(x, y), a(x, y), `${c.id} at ${x},${y}`);
    assert.ok(b(x, y) <= relief(x, y));
    if (insideRing(c.ring, x, y)) inside++;
    n++;
  }
  assert.ok(inside > 100 && n > inside);
  // A bake cell's subset (floorCapsNear on its rect) is the same caps in the same order.
  const rect: [number, number, number, number] = [caps[0].box[0], caps[0].box[1], caps[0].box[0] + 400, caps[0].box[1] + 400];
  const near = floorCapsNear(CROSSINGS, project, 1.37, rect, 2);
  const at = near.map(c => caps.findIndex(q => q.id === c.id && q.box.join() === c.box.join()));
  assert.ok(near.length && at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), JSON.stringify(at));
  assert.equal(reliefCapIndex(relief, []), relief);
});

const deck = (o: Partial<RegisteredDeck> = {}): RegisteredDeck => ({ id: 'rec', ring: square(20, -15, 60, 15), box: [20, -15, 60, 15], carries: 'motorway', streetZ: -1, grades: [], ...o });

test('registeredDeckProfile: the stretch inside the ring, at the grade sides, a way-end range for the streets under it', () => {
  const w = { id: 7, name: 'A10', points: [[0, 0], [80, 0]] as Vec2[], halfWidth: 5 };
  const ground = (x: number) => (x > 20 && x < 60 ? -1 : 6);
  const p = registeredDeckProfile(w, [deck({ grades: [{ at: [18, 3], z: 6 }, { at: [62, -2], z: 6.4 }] })], ground, () => false)!;
  assert.ok(p);
  assert.equal(p.family, DRY_WAY_DECK);
  assert.equal(p.registered, 'rec');
  assert.equal(p.water, null);
  const sOf = (x: number) => x + 6; // the line starts APPROACH_M before the way
  assert.ok(Math.abs(p.wayEnds![0][0] - sOf(20.5)) <= 0.5 && Math.abs(p.wayEnds![0][1] - sOf(59.5)) <= 0.5, JSON.stringify(p.wayEnds));
  // The deck runs over the whole line (RAMP_OUT): past the run it falls to the relief at the line's ends.
  assert.deepEqual(p.deck, [0, p.s[p.s.length - 1]]);
  // Deck top = chord between the line's ends (6, 6) + h: the grade sides' line (6 at x 18, 6.4 at x 62) on the run.
  const n = p.s.length, chord = (i: number) => ground(p.x[0]) + (ground(p.x[n - 1]) - ground(p.x[0])) * p.s[i] / p.s[n - 1];
  const top = (x: number) => 6 + 0.4 * (Math.min(62, Math.max(18, x)) - 18) / 44, [r0, r1] = p.wayEnds![0];
  for (let i = 0; i < n; i++) {
    const s = p.s[i], want = s < r0 ? 6 + (top(r0 - 6) - 6) * s / r0 : s > r1 ? top(r1 - 6) + (6 - top(r1 - 6)) * (s - r1) / (p.s[n - 1] - r1) : top(p.x[i]);
    assert.ok(Math.abs(chord(i) + p.h[i] - want) < 1e-6, `top at x ${p.x[i]}: ${chord(i) + p.h[i]} vs ${want}`);
  }
  assert.equal(p.h[0], 0); assert.equal(p.h[n - 1], 0);
  // Outside every ring, claimed, or a corner graze: no deck.
  assert.equal(registeredDeckProfile({ ...w, points: [[0, 40], [80, 40]] }, [deck()], ground, () => false), null);
  assert.equal(registeredDeckProfile(w, [deck()], ground, (x) => x > 30 && x < 31), null);
  assert.equal(registeredDeckProfile({ ...w, points: [[0, 0], [12, 0]] }, [deck()], ground, () => false), null);
});

test('registeredDeckProfile: deckTop when no grade side reaches the way; a long chain lies on the AHN relief at its ends', () => {
  const ground = () => 0;
  const flat = registeredDeckProfile({ id: 1, name: '', points: [[0, 0], [80, 0]], halfWidth: 3 }, [deck({ deckTopZ: 5, grades: [{ at: [40, 200], z: 9 }] })], ground, () => false)!;
  const mid = flat.s.length >> 1;
  assert.ok(Math.abs(flat.h[mid] - 5) < 1e-9);
  const long = GRADE_CHAIN_MAX_M + 50;
  const chain = registeredDeckProfile({ id: 2, name: '', points: [[0, 0], [long + 40, 0]], halfWidth: 3 }, [deck({ ring: square(20, -15, long + 20, 15), box: [20, -15, long + 20, 15], deckTopZ: 5 })], ground, () => false)!;
  assert.ok(chain && chain.h.every(v => v === 0));
  // gradeTarget: two grade sides at one station merge to their mean; one side alone without deckTop is flat.
  const t = gradeTarget([0, 10, 20], [0, 0, 0], [0, 10, 20], [0, 20], { grades: [{ at: [0, 1], z: 2 }, { at: [0.2, -1], z: 4 }, { at: [20, 0], z: 5 }] })!;
  assert.equal(t(0), 3); assert.equal(t(10), 4); assert.equal(t(30), 5);
  assert.equal(gradeTarget([0], [0], [0], [0, 1], { grades: [{ at: [0, 0], z: 1.5 }] })!(7), 1.5);
  assert.equal(gradeTarget([0], [0], [0], [0, 1], { grades: [] }), null);
});

test('registeredDeckProfile: a way end inside the ring runs on to its edge; claimed ends trim; claimSpan', () => {
  const ground = (x: number) => (x > 20 && x < 60 ? -1 : 4);
  // The way stops at x 40, inside the ring (the next way takes the deck on): the approach reaches the ring's edge (60)
  // and APPROACH_M past it, the deck stays level to the edge and falls to the relief only outside it.
  const p = registeredDeckProfile({ id: 3, name: '', points: [[0, 0], [40, 0]], halfWidth: 3 }, [deck({ deckTopZ: 5 })], ground, () => false)!;
  const n = p.s.length, end = p.x[n - 1];
  assert.ok(end >= 60 + 6 - 0.5 && end <= 60 + 6 + 1, `line end ${end}`);
  const z = (i: number) => ground(p.x[0]) + (ground(p.x[n - 1]) - ground(p.x[0])) * p.s[i] / p.s[n - 1] + p.h[i];
  for (let i = 0; i < n; i++) if (p.x[i] > 21 && p.x[i] < 59.5) assert.ok(Math.abs(z(i) - 5) < 1e-6, `level at x ${p.x[i]}`);
  assert.ok(p.wayEnds![0][1] >= p.s[n - 1] - 7, 'the stations inside the ring are the run');
  // A way end inside the ring with no edge within RING_REACH_MAX_M: the approach stops there.
  const big = deck({ ring: square(20, -15, 200, 15), box: [20, -15, 200, 15], deckTopZ: 5 });
  const q = registeredDeckProfile({ id: 4, name: '', points: [[0, 0], [40, 0]], halfWidth: 3 }, [big], () => 0, () => false)!;
  assert.ok(Math.abs(q.x[q.s.length - 1] - (40 + RING_REACH_MAX_M + 6)) <= 0.6);
  // trim: claimed stations at the ends come off (the deck keeps to its run there); a claim inside the run still refuses.
  const claim = (x: number) => x < 30;
  assert.equal(registeredDeckProfile({ id: 5, name: '', points: [[0, 0], [80, 0]], halfWidth: 3 }, [deck({ deckTopZ: 5 })], ground, claim), null);
  const t = registeredDeckProfile({ id: 5, name: '', points: [[0, 0], [80, 0]], halfWidth: 3 }, [deck({ deckTopZ: 5 })], ground, claim, { trim: true })!;
  assert.ok(t.x[t.s.findIndex(v => v >= t.wayEnds![0][0])] >= 30 - 0.5);
  assert.ok(Math.abs(t.deck[0] - (t.wayEnds![0][0] - 1)) < 1e-9, 'a trimmed end stops at its run');
  assert.equal(t.deck[1], t.s[t.s.length - 1]);
  assert.equal(registeredDeckProfile({ id: 5, name: '', points: [[0, 0], [80, 0]], halfWidth: 3 }, [deck({ deckTopZ: 5 })], ground, x => x > 39 && x < 41, { trim: true }), null);
  assert.equal(registeredDeckProfile({ id: 5, name: '', points: [[0, 0], [80, 0]], halfWidth: 3 }, [deck({ deckTopZ: 5 })], ground, () => false, { idSuffix: '-1' })!.id, 'OSM5-1');
  assert.deepEqual(claimSpan({ deck: [0, 90], registered: 'rec', wayEnds: [[10, 50]] }), [9, 51]);
  assert.deepEqual(claimSpan({ deck: [3, 40] }), [3, 40]);
});

test('carriedStretches: tags, levels and the record overrides, one verdict per stretch', () => {
  // Deck top 5, street -1 (scene z). Approaches: on the embankment (4.4) carried, at the street (-0.8) passing under.
  const d = deck({ deckTopZ: 5 }), way = (o: Partial<CarriedCandidate> = {}): CarriedCandidate => ({ id: 9, points: [[0, 0], [80, 0]], bridge: false, tunnel: false, layer: 0, ...o });
  const embank = (x: number) => (x > 20 && x < 60 ? -1 : 4.4), street = (x: number) => (x > 20 && x < 60 ? -1 : -0.8);
  const one = (w: CarriedCandidate, g: (x: number, y: number) => number, decks = [d]) => { const v = carriedStretches(w, decks, g); assert.equal(v.length, 1); return v[0]; };
  const lv = one(way(), embank);
  assert.equal(lv.carried, true); assert.equal(lv.why, 'levels'); assert.equal(lv.record, 'rec');
  assert.ok(Math.abs(lv.approachZ! - 4.4) < 1e-9 && Math.abs(lv.run![0] - 21) <= 1 && Math.abs(lv.run![1] - 59) <= 1);
  assert.deepEqual([one(way(), street).carried, one(way(), street).why], [false, 'under']);
  // The deck top too far over the approach (another level): not carried.
  assert.equal(one(way(), (x: number) => (x > 20 && x < 60 ? -1 : 5 + CARRIED_DECK_TOL_M + 0.1)).why, 'under');
  // Within the deck tolerance but not CARRIED_LIFT_M over the street: not carried.
  assert.equal(one(way(), embank, [deck({ deckTopZ: 5, streetZ: 4.4 - CARRIED_LIFT_M + 0.1 })]).why, 'under');
  assert.deepEqual([one(way({ bridge: true }), street).why, one(way({ layer: 1 }), street).why], ['bridge', 'layer']);
  assert.deepEqual([one(way({ tunnel: true }), embank).why, one(way({ layer: -1, bridge: true }), embank).why], ['tunnel', 'tunnel']);
  // Ends inside the ring: no approach to read.
  assert.equal(one(way({ points: [[25, 0], [55, 0]] }), embank).why, 'no-approach');
  // The record's overrides win over everything.
  assert.deepEqual([one(way(), street, [deck({ deckTopZ: 5, add: [9] })]).why, one(way({ bridge: true }), embank, [deck({ deckTopZ: 5, drop: [9] })]).why], ['add', 'drop']);
  assert.equal(one(way(), street, [deck({ deckTopZ: 5, add: [9] })]).carried, true);
  // Two records far apart along one way: a verdict each (over the first, under the second).
  const far = deck({ id: 'far', ring: square(220, -15, 260, 15), box: [220, -15, 260, 15], deckTopZ: 5 });
  const g2 = (x: number) => (x > 20 && x < 60) || (x > 220 && x < 260) ? -1 : x < 140 ? 4.4 : -0.8;
  const vs = carriedStretches(way({ points: [[0, 0], [300, 0]] }), [d, far], g2);
  assert.deepEqual(vs.map(v => [v.record, v.carried]), [['rec', true], ['far', false]]);
  assert.ok(CARRIED_GAP_M < 200);
  assert.deepEqual(carriedStretches(way({ points: [[0, 100], [80, 100]] }), [d], embank), []);
});

test('taperedCapIndex: the embankment runs down into the ring at CAP_GRADE, the gap between two decks is capped, outside untouched', () => {
  // Two decks of one record, x 0..20 and 24..44 (a 4 m gap), y 0..60; street z −1. The relief: the embankment at 5 south
  // of the rings (the abutment), AHN's wedge under the decks falling from it at 0.1 per metre to y 30, the street (−0.8)
  // beyond, the gap's AHN ridge at 3.
  const ring = (x0: number, x1: number) => ({ id: 'r', ring: square(x0, 0, x1, 60), box: [x0, 0, x1, 60] as [number, number, number, number], z: -1 });
  const caps = [ring(0, 20), ring(24, 44)];
  const relief = (x: number, y: number) => (y <= 0 ? 5 : x > 20 && x < 24 ? 3 : y < 30 ? 5 - 0.1 * y : -0.8);
  const t = taperedCapIndex(relief, caps), plain = reliefCapIndex(relief, caps);
  // Outside every region: untouched.
  for (const [x, y] of [[-5, 30], [50, 30], [10, -3], [10, 70]]) assert.equal(t(x, y), relief(x, y));
  // At the abutment edge (y 0+): the relief outside carries on down at CAP_GRADE (no cliff), to the street at 6/CAP_GRADE.
  assert.ok(Math.abs(t(10, 0.01) - (5 - CAP_GRADE * 0.01)) < 1e-6, `edge ${t(10, 0.01)}`);
  assert.ok(Math.abs(t(10, 3) - (5 - CAP_GRADE * 3)) < 1e-6);
  assert.ok(Math.abs(t(10, 6 / CAP_GRADE - 0.01) - (-1 + CAP_GRADE * 0.01)) < 1e-6);
  assert.equal(t(10, 20), -1);
  assert.equal(plain(10, 0.01), -1, 'the plain cap is a cliff');
  // Never above the relief.
  for (let y = 0.5; y < 60; y += 0.5) assert.ok(t(10, y) <= relief(10, y) + 1e-12);
  // The gap between the two decks (4 m < CAP_GAP_M) is the record's too: its ridge comes down to the street; the plain cap left it.
  assert.equal(t(22, 40), -1);
  assert.equal(plain(22, 40), 3);
  // The gap's sides are no edges: the ring beside the ridge is not lifted towards it.
  assert.equal(t(19.5, 40), -1);
  // Two rings further apart than CAP_GAP_M: the ground between them is untouched.
  const far = [ring(0, 20), ring(20 + CAP_GAP_M + 2, 40 + CAP_GAP_M)], tf = taperedCapIndex(relief, far);
  assert.equal(tf(20 + CAP_GAP_M / 2 + 1, 40), relief(20 + CAP_GAP_M / 2 + 1, 40));
  // The region's edges: the gap-facing sides are left out.
  const g = capGroups(caps)[0];
  assert.ok(g.edges.every(e => !(Math.abs(e.ax - 20) < 1e-9 && Math.abs(e.bx - 20) < 1e-9)), 'x 20 faces the other deck');
  assert.ok(g.edges.some(e => Math.abs(e.ay) < 1e-9 && Math.abs(e.by) < 1e-9), 'y 0 is an edge');
});

test('streetsUnder levels: each ground polygon capped to its own level, the rings elsewhere to the record\'s, the taper over both', () => {
  // One deck x 0..40, y 0..60, street −1; a level polygon x 20..40 at 0.5 (a higher street beside it). Relief 2 flat.
  const box = (r: Vec2[]) => [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))] as [number, number, number, number];
  const deck = square(0, 0, 40, 60), lv = square(20, 0, 40, 60);
  const caps = [{ id: 'r', ring: lv, box: box(lv), z: 0.5, level: true as const }, { id: 'r', ring: deck, box: box(deck), z: -1 }];
  const relief = () => 2;
  const plain = reliefCapIndex(relief, caps), t = taperedCapIndex(relief, caps);
  assert.equal(plain(10, 30), -1); assert.equal(plain(30, 30), 0.5);
  assert.equal(t(10, 30), -1); assert.equal(t(30, 30), 0.5);
  // The level polygon is no edge of the region: x 20 inside the deck is not lifted towards it.
  assert.equal(t(19, 30), -1);
  assert.equal(capGroups(caps)[0].rings.length, 1);
  // Lowering only: a level over the relief keeps the relief.
  assert.equal(reliefCapIndex(() => 0, caps)(30, 30), 0);
  // The bake's grid caps: the same levels.
  const grid = { width: 40, height: 60, data: new Float32Array(40 * 60).fill(2) };
  capRecordFloors(grid, [0, 0], 1, [{ id: 'r', rings: [deck], z: -1, levels: [{ ring: lv, z: 0.5 }] }]);
  assert.equal(grid.data[30 * 40 + 10], -1); assert.equal(grid.data[30 * 40 + 30], 0.5);
  // floorCapsNear: a record without streetsUnder gives no level caps (byte-identical caps for the register today).
  assert.ok(allFloorCaps(CROSSINGS.filter(r => !r.heights.streetsUnder), p => p as unknown as Vec2, 0).every(c => !c.level));
});

test('slicePolyline and underFloorCap', () => {
  assert.deepEqual(slicePolyline([[0, 0], [10, 0], [10, 10]], 5, 15), [[5, 0], [10, 0], [10, 5]]);
  assert.deepEqual(slicePolyline([[0, 0], [10, 0]], -3, 4), [[0, 0], [4, 0]]);
  const cap = { id: 'c', ring: square(0, 0, 10, 10), box: [0, 0, 10, 10] as [number, number, number, number], z: 0 };
  assert.equal(underFloorCap([[5, 5]], [cap]), true);
  assert.equal(underFloorCap([[13, 5]], [cap]), false);
  assert.equal(underFloorCap([[13, 5]], [cap], 3.5), true);
  assert.equal(underFloorCap([[13, 5]], []), false);
});

test('registeredRoadDecks: reviewed road decks of the register only, scene levels', () => {
  const project = (p: LngLat): Vec2 => [(p[0] - 4.89) * 68000, (p[1] - 52.37) * 111000];
  const decks = registeredRoadDecks(CROSSINGS, project, 1.37);
  assert.ok(decks.length > 20);
  assert.ok(decks.every(d => d.carries !== 'rail' && d.carries !== 'metro' && d.carries !== 'tram'));
  const basis = decks.find(d => d.id === 'a10-basisweg')!, rec = CROSSINGS.find(r => r.id === 'a10-basisweg')!;
  assert.ok(Math.abs(basis.streetZ! - (rec.heights.streetUnder! - 1.37)) < 1e-9);
  assert.ok(!decks.some(d => CROSSINGS.find(r => r.id === d.id)!.kind === 'level' || CROSSINGS.find(r => r.id === d.id)!.kind === 'none'));
  const c = basis.ring.reduce((s, p) => [s[0] + p[0] / basis.ring.length, s[1] + p[1] / basis.ring.length], [0, 0]);
  if (insideRing(basis.ring, c[0], c[1])) assert.ok(registeredDeckAt(decks, c[0], c[1]));
});

test('railLevels grades: a registered grade side lifts the approach to it; none: the same levels', () => {
  const approach: RailWay = { kind: 'rail', bridge: false, service: false, points: [[0, 0], [100, 0]] };
  const span: RailWay = { kind: 'rail', bridge: true, service: false, points: [[100, 0], [140, 0]] };
  const back: RailWay = { kind: 'rail', bridge: false, service: false, points: [[140, 0], [240, 0]] };
  // The relief dips at the abutments (AHN fills the hole under the deck from the street).
  const relief = (x: number) => (x > 90 && x < 150 ? 1 : 5);
  const base = railLevels([approach, span, back], [], x => relief(x));
  const same = railLevels([approach, span, back], [], x => relief(x), undefined, undefined, undefined, [], { grades: [] });
  assert.deepEqual([...same.levels.values()].map(l => l.z), [...base.levels.values()].map(l => l.z));
  const graded = railLevels([approach, span, back], [], x => relief(x), undefined, undefined, undefined, [], { grades: [{ at: [98, 1], z: 6.2 }, { at: [142, -1], z: 6.2 }] });
  const zMid = levelAt(graded.levels.get(span)!, 20), zBase = levelAt(base.levels.get(span)!, 20);
  assert.ok(zMid >= 6.2 - 1e-6 && zMid > zBase, `${zMid} vs ${zBase}`);
  for (const w of [approach, span, back]) graded.levels.get(w)!.z.forEach((z, i) => assert.ok(z >= base.levels.get(w)!.z[i] - 1e-9, 'grades only lift'));
});

test('check:viaducts measures: saddle, end step, clearance and the failures they give', () => {
  assert.equal(saddle([0.1, -0.2, 0.3], 0.2)!.toFixed(2), '0.10');
  assert.equal(saddle([1], undefined), null);
  // A smooth 20 % ramp is no step; a 0.3 m jump is; gaps (NaN) are skipped.
  assert.ok(endStep([0, 0.02, 0.04, 0.06])! <= 1e-9);
  assert.ok(Math.abs(endStep([0, 0, 0.3, NaN, 5])! - 0.28) < 1e-9);
  assert.equal(endStep([NaN, NaN]), null);
  assert.equal(clearance(6, 0.5), 5.5);
  assert.equal(clearance(null, 0), null);
  const ok = { saddleM: 0, clearancesM: [5], endStepsM: [0.01], road: { drawn: 10, of: 10 }, groundedDeckRoad: 0 };
  assert.deepEqual(viaductFailures(ok, { streetUnder: true, roadDeck: true }), []);
  const bad = viaductFailures({ saddleM: VIADUCT_LIMITS.saddleM + 0.01, clearancesM: [0.03, null, 4], endStepsM: [0.2], road: { drawn: 1, of: 10 }, groundedDeckRoad: 3 }, { streetUnder: true, roadDeck: true });
  assert.equal(bad.length, 5, bad.join('\n'));
  assert.match(viaductFailures(ok, { streetUnder: false, roadDeck: true })[0], /streetUnder/);
});

const ROOT = 'public/data/extracts/amsterdam';
const haveCells = existsSync(`${ROOT}/roads-v1/cells.json`) && existsSync(`${ROOT}/own-ground-osm-v1/cells.json`);
const read = async (p: string) => { const b = readFileSync(`${ROOT}/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

test('GroundStore: registered decks and caps at the A10 Basisweg; the default store keeps the published relief', { skip: !haveCells, timeout: 300_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore');
  const rec = CROSSINGS.find(r => r.id === 'a10-basisweg')!;
  const ring = rec.plan.decks[0].ring.map(p => toLocal(p[0], p[1])) as Vec2[];
  const [ax, ay] = toLocal(rec.at[0], rec.at[1]);
  // The caps alone: the Basisweg's own street floors (underRailFloors.json, 2026-12-20) would blend with them under the same deck.
  const off = new GroundStore(read, { parks: true, roads: true, rails: true, underRail: false }), on = new GroundStore(read, { parks: true, roads: true, rails: true, underRail: false, dryWayDecks: 'registered', capTaper: false });
  // The plain caps here (capTaper: false); the taper over them is taperedCapIndex's test above.
  await off.init(); await on.init();
  const key = on.cellAt(ax, ay);
  await off.cellInput(key, 0); await on.cellInput(key, 0);
  assert.equal(off.registeredDecks.length, 0);
  const streetZ = rec.heights.streetUnder! - on.relief.sceneDatumNAP;
  const levels = (rec.heights.streetsUnder ?? []).map(l => ({ ring: l.ring.map(p => toLocal(p[0], p[1])) as Vec2[], z: l.nap - on.relief.sceneDatumNAP })).sort((a, b) => a.z - b.z);
  let above = 0;
  const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 3) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 3) {
    if (!insideRing(ring, x, y)) continue;
    // The street level here: the lowest heights.streetsUnder polygon holding the point (crossings.ts floorCaps), else streetUnder.
    const lz = levels.find(l => insideRing(l.ring, x, y))?.z ?? streetZ;
    assert.ok(on.surface.relief(x, y) <= lz + 1e-9);
    assert.equal(on.surface.relief(x, y), Math.min(lz, off.surface.relief(x, y)));
    if (off.surface.relief(x, y) > lz + 0.15) above++;
  }
  assert.ok(above > 10, 'the published relief has its saddle under the deck (the default is untouched)');
  const registered = on.surface.decks.filter(d => d.profile.registered === 'a10-basisweg');
  assert.ok(registered.length >= 2, 'both carriageways decked');
  assert.ok(!off.surface.decks.some(d => d.profile.registered));
  for (const d of registered) {
    assert.ok(d.profile.under?.length, 'a hole window where the Basisweg passes under');
    const mid = d.profile.s.length >> 1;
    assert.ok(on.surface.height(d.profile.x[mid], d.profile.y[mid]) - streetZ > 5, 'the deck stands over the street');
  }
});

test('GroundStore: the untagged A10 over the Overschiestraat is carried (levels), the street under it stays at its level', { skip: !haveCells, timeout: 300_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore');
  const rec = CROSSINGS.find(r => r.id === 'overschiestraat-underpass')!;
  const [ax, ay] = toLocal(rec.at[0], rec.at[1]);
  const on = new GroundStore(read, { parks: true, roads: true, rails: true, dryWayDecks: 'registered' });
  await on.init();
  await on.cellInput(on.cellAt(ax, ay), 0);
  const streetZ = rec.heights.streetUnder! - on.relief.sceneDatumNAP, deckZ = rec.heights.deckTop! - on.relief.sceneDatumNAP;
  const decks = on.surface.decks.filter(d => d.profile.registered === 'overschiestraat-underpass');
  // OSM 7381785 / 7381798 (the carriageways) and the slips: none is bridge-tagged.
  assert.ok(decks.some(d => d.profile.id === 'OSM7381785') && decks.some(d => d.profile.id === 'OSM7381798'), decks.map(d => d.profile.id).join());
  assert.ok(Math.abs(on.surface.height(ax, ay) - deckZ) < 0.1, `deck at ${on.surface.height(ax, ay)}`);
  assert.ok(on.surface.relief(ax, ay) <= streetZ + 1e-9);
});

test('capGroups across: records whose rings overlap taper as one region; rings that only touch, or lie CAP_GAP_M apart, stay apart', () => {
  // a x 0..20 (z −1) and b 19..40 (z 0.5) overlap by 1 m; c 40..60 shares b's side; d 66..80 lies 6 m off.
  const box = (r: Vec2[]) => [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))] as [number, number, number, number];
  const a = square(0, 0, 20, 60), b = square(19, 0, 40, 60), c = square(40, 0, 60, 60), d = square(66, 0, 80, 60);
  const caps = [{ id: 'a', ring: a, box: box(a), z: -1 }, { id: 'b', ring: b, box: box(b), z: 0.5 }, { id: 'c', ring: c, box: box(c), z: 0 }, { id: 'd', ring: d, box: box(d), z: 0 }];
  assert.equal(capGroups(caps).length, 4, 'per record by default');
  const g = capGroups(caps, CAP_GAP_M, true);
  assert.equal(g.length, 3, `a and b overlap (>= ${CAP_ACROSS_DEPTH_M} m); c only touches b; d is apart`);
  assert.ok(CAP_ACROSS_DEPTH_M < 1 && 6 < CAP_GAP_M);
  // The overlap is no edge: a's relief beside b is not tapered up towards b's embankment.
  const ab = g.find(q => q.rings.length === 2)!;
  assert.ok(ab.edges.every(e => !(Math.abs(e.ax - 20) < 1e-9 && Math.abs(e.bx - 20) < 1e-9)));
  // Each ring keeps its own level.
  const t = taperedCapIndex(() => 5, caps, undefined, undefined, true);
  assert.equal(t(10, 30), -1); assert.equal(t(30, 30), 0.5);
});

test('cutWaterDeckAt: the water deck ends where the registered deck begins, on the side away from its water', () => {
  const n = 41, s = Array.from({ length: n }, (_, i) => i * 2.5);
  const q = { x: s.slice(), y: s.map(() => 0), s, h: s.map(() => 1), deck: [5, 95] as [number, number], water: [10, 30] as [number, number] } as unknown as Parameters<typeof cutWaterDeckAt>[0];
  cutWaterDeckAt(q, x => x >= 60);
  assert.ok(q.deck[1] < 60 && q.deck[1] >= 30, `end ${q.deck[1]}`);
  assert.equal(q.deck[0], 5);
  const dry = { ...q, water: null, deck: [5, 95] as [number, number] };
  cutWaterDeckAt(dry, x => x >= 60);
  assert.deepEqual(dry.deck, [5, 95], 'no water: untouched');
});

test('waterDeckUnder: a water deck at the banks under a record 8 m up is under it; one at the record level is not', () => {
  const n = 11, s = Array.from({ length: n }, (_, i) => i * 10);
  const F = (a: number[]) => Float64Array.from(a), q = { x: F(s), y: F(s.map(() => 0)), s: F(s), h: F(s.map(() => 0.8)) };
  const rec = { deckTopZ: 8.5, grades: [] };
  assert.equal(waterDeckUnder(q, rec, () => -1.2), true);
  assert.equal(waterDeckUnder(q, rec, () => 7.6), false);
  assert.equal(waterDeckUnder(q, { grades: [] }, () => -1.2), false, 'no level: never');
});

test('sealTJunctions: a vertex on a neighbour triangle\'s edge takes the edge\'s height, nothing else moves', () => {
  // Triangle A (0,0)-(2,0)-(0,2) with z 0; triangles B, C share the edge (2,0)-(0,2)'s line but split it at (1,1), lifted 0.1.
  const positions = [0, 0, 0, 2, 0, 0, 0, 2, 0, /* B */ 2, 0, 0, 2, 2, 0, 1, 1, 0.1, /* C */ 1, 1, 0.1, 2, 2, 0, 0, 2, 0];
  const m = { positions, uvs: new Array(18).fill(0), indices: [0, 1, 2, 3, 4, 5, 6, 7, 8] };
  const stats = { edges: 0, points: 0 }, out = sealTJunctions(m, stats);
  assert.equal(stats.points, 1);
  assert.ok(Math.abs(out.positions[5 * 3 + 2]) < 1e-6 && Math.abs(out.positions[6 * 3 + 2]) < 1e-6, 'the T-vertex is on the edge');
  for (const v of [0, 1, 2, 3, 4, 7, 8]) assert.equal(out.positions[v * 3 + 2], positions[v * 3 + 2]);
  assert.equal(out.indices, m.indices, 'no new triangles');
  const flat = { ...m, positions: positions.map((v, i) => (i % 3 === 2 ? 0 : v)) };
  assert.deepEqual([...sealTJunctions(flat).positions], [...flat.positions], 'sealed already: unchanged');
});

test('deck ends (lane deck-ends-20261218): the lift reaches across the paving beside a registered deck\'s approach, only at the line end\'s level, never into a ring', async () => {
  const { endLiftEdges, END_LIFT_REACH_M } = await import('./registeredDecks');
  // A way along x from 0 to 40 (stations every metre), its stretch inside a ring from 10 to 30, half-width 3, the deck 2 m over the relief.
  const n = 41, x = Float64Array.from({ length: n }, (_, i) => i), y = new Float64Array(n), s = Float64Array.from(x);
  const p = { x, y, s, h: new Float64Array(n).fill(2), halfWidth: new Float64Array(n).fill(3), deck: [0, 40] as [number, number], wayEnds: [[10, 30]] as [number, number][] };
  const ring = (px: number, py: number) => px > 10 && px < 30 && Math.abs(py) < 12;
  // Paving 8 m out on the left (+y), 5 m on the right; the relief level beside the line's ends to 6 m on the left.
  const survey = (px: number, py: number) => py <= 8 && py >= -5;
  const ground = (px: number, py: number) => (py > 6 ? -3 : 0);
  const e = endLiftEdges(p, survey, ground, ring)!;
  assert.ok(e);
  // Station 5 (approach): left to the level's 6 m (not the paving's 8), right to the paving's 5.25.
  assert.equal(e.left[5], 6); assert.equal(e.right[5], 5.25);
  // Mid-stretch: the half-width (no lift past END_RUN_M into the stretch).
  assert.equal(e.left[20], 3); assert.equal(e.right[20], 3);
  assert.ok(e.left[5] <= 3 + END_LIFT_REACH_M);
  // A line end inside a ring is not lifted; nothing to widen: null.
  assert.equal(endLiftEdges(p, survey, ground, () => true), null);
  // Paving already level with the deck (h 0): nothing to lift.
  assert.equal(endLiftEdges({ ...p, h: new Float64Array(n) }, survey, ground, ring), null);
  // No paving beside the strip: null.
  assert.equal(endLiftEdges(p, () => false, ground, ring), null);
});

test('decksOverFloors: keeps only registered road decks whose ring covers a lowered street floor', () => {
  const mk = (id: string, x0: number, x1: number): RegisteredDeck => ({ id, ring: square(x0, 0, x1, 20), box: [x0, 0, x1, 20], carries: 'motorway', grades: [] });
  const a = mk('a', 0, 20), b = mk('b', 40, 60);
  const res = decksOverFloors([a, b], [{ pts: [[10, 10], [15, 10]] }], p => [p[0], p[1]]);
  assert.deepEqual(res.map(d => d.id), ['a']);
  assert.deepEqual(decksOverFloors([a, b], [], p => [p[0], p[1]]), []);
});

test('GroundSurface.addDeck: a registered deck ending mid-air inside a ring stays at deck height (Europaboulevard OSM495530119)', () => {
  const surface = new GroundSurface(null as never, null as never, 0);
  surface.relief = () => -2;
  const n = 21, x = Float64Array.from({ length: n }, (_, i) => i * 2), y = new Float64Array(n), s = Float64Array.from(x);
  const h = Float64Array.from({ length: n }, (_, i) => 6.5 * (1 - i / (n - 1)));
  const d = surface.addDeck({
    id: 'OSM495530119', name: 'Ringweg-Zuid', family: DRY_WAY_DECK, x, y, s, h,
    halfWidth: new Float64Array(n).fill(4), water: null, deck: [0, 40], bbox: [-4, -4, 44, 4],
    wayEnds: [[0, 34]], under: [[0, 34]], registered: 'europaboulevard-ring-decks',
  });
  // Before the fix, easeWeight forced d.z[0] = ground (-2) and dropped the deck 6.5 m into the street.
  assert.ok(d.z[0] > 2.5, `start stays at deck height (not eased to -2), got ${d.z[0]}`);
  assert.ok(d.z[1] > 2.5, `2 m in stays at deck height, got ${d.z[1]}`);
  assert.ok(Math.abs(d.z[0] - d.z[1]) < 0.5, `no steep drop at start: ${d.z[0]} vs ${d.z[1]}`);
});

test('measuredDeckBody: a registered dry deck with under is slab-only (no guessed piers or solid abutments, even beside water)', () => {
  const surface = new GroundSurface(null as never, null as never, 0);
  surface.relief = () => -2;
  const n = 21, x = Float64Array.from({ length: n }, (_, i) => i * 2), y = new Float64Array(n), s = Float64Array.from(x);
  const d = surface.addDeck({
    id: 'OSM7381743', name: 'Ringweg-West', family: DRY_WAY_DECK, x, y, s, h: new Float64Array(n).fill(6.5),
    halfWidth: new Float64Array(n).fill(4), water: null, deck: [0, 40], bbox: [-4, -4, 44, 4],
    wayEnds: [[0, 40]], under: [[0, 40]], registered: 'vlaardingenlaan-a10-underpass',
  });
  const info: { piers: number; abutments: number }[] = [];
  // Even when a ditch/canal crosses part of the span (x in 16..24), the slab stays open over the street beside it.
  const body = measuredDeckBody(d, () => -2, (px) => px >= 16 && px <= 24, -2.5, () => d.z[10], info as never);
  assert.equal(info[0].piers, 0, 'no guessed piers');
  for (let i = 0; i < body.positions.length; i += 3) {
    assert.ok(body.positions[i + 2] > 2.0, `no low abutment wall across street: z=${body.positions[i + 2]}`);
  }
});

test('measuredDeckBody: a way-deck over both water and street under-spans stays open and pier-free over under (Saskia van Uijlenburgkade OSM7382983)', () => {
  const surface = new GroundSurface(null as never, null as never, 0);
  surface.relief = () => -2.5;
  const n = 41, x = Float64Array.from({ length: n }, (_, i) => i * 2), y = new Float64Array(n), s = Float64Array.from(x);
  const d = surface.addDeck({
    id: 'OSM7382983', name: 'A10 slip', family: 'way-deck', x, y, s, h: new Float64Array(n).fill(6.0),
    halfWidth: new Float64Array(n).fill(4.5), water: [30, 44], deck: [6, 78], bbox: [-5, -5, 85, 5],
    under: [[44, 78]],
  });
  const info: { piers: number; abutments: number }[] = [];
  const body = measuredDeckBody(d, () => -2.5, (px) => px >= 30 && px <= 44, -1.8, () => d.z[20], info as never);
  assert.equal(info[0].piers, 0, 'no guessed piers across under-span streets');
  // Across the middle of the under-span (x in 46..68, before the approach ease), no deckBody vertex drops below +1.0 m.
  for (let i = 0; i < body.positions.length; i += 3) {
    const px = body.positions[i], pz = body.positions[i + 2];
    if (px >= 46 && px <= 68) assert.ok(pz > 1.0, `no abutment wall in under-span at x=${px.toFixed(1)}: z=${pz.toFixed(2)}`);
  }
});

test('GroundStore default mode: Overschiestraat (w115607423) and Vlaardingenlaan (w120416725, w125607506) have overhead viaduct decks and clear headroom', { skip: !haveCells, timeout: 300_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore');
  const { buildCell } = await import('./groundCell');
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const cases: { name: string; at: [number, number]; expectedDeckIds: string[]; record: string }[] = [
    { name: 'Overschiestraat w115607423 under Henk Sneevlietweg', at: [4.83962, 52.34545], expectedDeckIds: ['OSM7381627'], record: 'henk-sneevlietweg-a10-junction' },
    { name: 'Vlaardingenlaan w120416725/w125607506 under A10', at: [4.8410, 52.34692], expectedDeckIds: ['OSM7381814', 'OSM7381815', 'OSM776821855'], record: 'vlaardingenlaan-a10-underpass' },
  ];
  for (const c of cases) {
    const [x, y] = toLocal(c.at[0], c.at[1]);
    const input = await store.cellInput(store.cellAt(x, y), 0);
    const near = input.decks.filter(e => { const b = e.profile.bbox; return b[0] - 25 <= x && b[2] + 25 >= x && b[1] - 25 <= y && b[3] + 25 >= y; });
    for (const id of c.expectedDeckIds) {
      const deck = near.find(e => e.profile.id === id);
      assert.ok(deck, `${c.name}: expected overhead deck ${id} in default mode (got ${near.map(e => e.profile.id).join(', ')})`);
      const mid = deck.profile.s.length >> 1;
      const clearanceM = deck.z[mid] - store.surface.ground(x, y);
      assert.ok(clearanceM > 4.5, `${c.name}: ${id} clearance ${clearanceM.toFixed(2)} m <= 4.5 m`);
    }
    const cell = buildCell(input);
    const body = cell.layers.deckBody;
    assert.ok(body && body.indices.length > 0, `${c.name}: deckBody mesh drawn`);
    // No low abutment wall or guessed pier in deckBody within 6 m of the cycle path point (0.4..2.5 m over ground).
    const g = store.surface.ground(x, y), P = body.positions, I = body.indices;
    for (let t = 0; t < I.length; t += 3) {
      const a = I[t] * 3, b = I[t + 1] * 3, e = I[t + 2] * 3;
      const cx = (P[a] + P[b] + P[e]) / 3, cy = (P[a + 1] + P[b + 1] + P[e + 1]) / 3;
      if (Math.hypot(cx - x, cy - y) > 6) continue;
      const z0 = Math.min(P[a + 2], P[b + 2], P[e + 2]), z1 = Math.max(P[a + 2], P[b + 2], P[e + 2]);
      assert.ok(!(z0 < g + 2.5 && z1 > g + 0.4), `${c.name}: low deckBody triangle (${z0.toFixed(2)}..${z1.toFixed(2)}) blocks rider at g=${g.toFixed(2)}`);
    }
  }
});

test('decksOverFloors keeps all sibling decks of a matched crossing record (henk-sneevlietweg-a10-junction)', () => {
  const proj = (p: LngLat): Vec2 => [p[0], p[1]];
  const spanA = deck({ id: 'junction-1', ring: square(0, 0, 10, 10), box: [0, 0, 10, 10] });
  const spanB = deck({ id: 'junction-1', ring: square(50, 0, 70, 10), box: [50, 0, 70, 10] });
  const unrelated = deck({ id: 'other-2', ring: square(100, 0, 110, 10), box: [100, 0, 110, 10] });
  // Only spanA covers a lowered floor point; sibling spanB over the motorway must be kept too, while unrelated is dropped.
  const kept = decksOverFloors([spanA, spanB, unrelated], [{ pts: [[5, 5]] }], proj);
  assert.deepEqual(kept, [spanA, spanB]);
});

test('decksOverFloors: records in `also` keep all their decks without a lowered floor (defaultRoadDecks.json)', () => {
  const proj = (p: LngLat): Vec2 => [p[0], p[1]];
  const a1 = deck({ id: 'over-a10', ring: square(0, 0, 10, 10), box: [0, 0, 10, 10] });
  const a2 = deck({ id: 'over-a10', ring: square(20, 0, 30, 10), box: [20, 0, 30, 10] });
  const floored = deck({ id: 'floored', ring: square(50, 0, 60, 10), box: [50, 0, 60, 10] });
  const other = deck({ id: 'other', ring: square(100, 0, 110, 10), box: [100, 0, 110, 10] });
  // No floors at all: only the listed record, both its decks; an id with no deck adds nothing.
  assert.deepEqual(decksOverFloors([a1, a2, floored, other], [], proj, new Set(['over-a10', 'not-loaded'])), [a1, a2]);
  // With floors: the listed record beside the floored one, in the decks' order; the rest dropped.
  assert.deepEqual(decksOverFloors([a1, a2, floored, other], [{ pts: [[55, 5]] }], proj, new Set(['over-a10'])), [a1, a2, floored]);
  // Without `also` the old rule holds.
  assert.deepEqual(decksOverFloors([a1, a2, floored, other], [{ pts: [[55, 5]] }], proj), [floored]);
});

// Lane default-road-viaducts-20261221: the city streets over the A10 that cross only the motorway (no lowered floor
// under them) drew flat across it in default mode. Named regressions: Jan van Galenstraat (4.8417, 52.3720), Cornelis
// Lelylaan (4.8424-4.8429, 52.3577-52.3582) on; Zuiderzeeweg (4.9667, 52.3900) held off (check:viaducts deck-end teeth
// 41.5 -> 64.5 m with its deck on).
const A10_ON = ['auto-jan-van-galenstraat-3959-226', 'auto-cornelis-lelylaan-3884-1301', 'auto-cornelis-lelylaan-3915-1359'];
test('DEFAULT_ROAD_DECK_RECORDS: reviewed road-over-road records only, on and off apart, the A10 named places', async () => {
  const file = (await import('./defaultRoadDecks.json', { with: { type: 'json' } })).default as { on: { id: string; why: string }[]; off: { id: string; why: string }[] };
  const off = new Set(file.off.map(r => r.id));
  for (const id of DEFAULT_ROAD_DECK_RECORDS) {
    const r = CROSSINGS.find(q => q.id === id);
    assert.ok(r, `${id}: no such record in runtime.json`);
    assert.ok(r.reviewed && r.kind === 'road-over-road' && r.plan.decks.length, `${id}: not a reviewed road-over-road record with decks`);
    assert.ok(!off.has(id), `${id}: both on and off`);
  }
  for (const r of [...file.on, ...file.off]) assert.ok(r.why.length > 10, `${r.id}: no evidence or reason`);
  for (const id of A10_ON) assert.ok(DEFAULT_ROAD_DECK_RECORDS.has(id), `${id}: drawn in default mode`);
  assert.ok(!DEFAULT_ROAD_DECK_RECORDS.has('auto-zuiderzeeweg-4534-2213') && off.has('auto-zuiderzeeweg-4534-2213'), 'Zuiderzeeweg held off, with its reason');
});

test('GroundStore default mode: Jan van Galenstraat and Cornelis Lelylaan decks span the A10 at their record level', { skip: !haveCells, timeout: 300_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore');
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const ids = new Set(store.registeredDecks.map(d => d.id));
  for (const id of A10_ON) assert.ok(ids.has(id), `${id}: a default-mode registered deck`);
  const datum = store.relief.sceneDatumNAP;
  for (const id of A10_ON) {
    const r = CROSSINGS.find(q => q.id === id)!, ring = r.plan.decks[0].ring.map(p => toLocal(p[0], p[1]));
    const cx = ring.reduce((s, p) => s + p[0], 0) / ring.length, cy = ring.reduce((s, p) => s + p[1], 0) / ring.length;
    const input = await store.cellInput(store.cellAt(cx, cy), 0);
    const mine = input.decks.filter(e => e.profile.registered === id);
    assert.ok(mine.length, `${id}: a registered deck profile in the cell (got ${input.decks.filter(e => e.profile.registered).map(e => e.profile.registered).join(', ')})`);
    // Its top over the middle of the ring stands at the record's deck top (not on the relief: before, the street drew flat across the motorway).
    let best = Infinity, z = NaN;
    for (const e of mine) for (let i = 0; i < e.profile.s.length; i++) { const d = Math.hypot(e.profile.x[i] - cx, e.profile.y[i] - cy); if (d < best) { best = d; z = e.z[i]; } }
    const top = r.heights.deckTop! - datum, under = r.heights.streetUnder! - datum;
    assert.ok(best < 15, `${id}: deck passes the ring's middle (${best.toFixed(1)} m)`);
    assert.ok(Math.abs(z - top) < 0.75, `${id}: deck top ${z.toFixed(2)} vs record ${top.toFixed(2)}`);
    assert.ok(z - under > 4.5, `${id}: ${(z - under).toFixed(2)} m over the A10's level`);
  }
});

// David 2026-12-21 ("the missing viaducts on the right"): the junction has six spans and its record five decks. The Henk
// Sneevlietweg's north carriageway (32011117) over the Naaldwijkstraat (159254426) fell from 6.3 to -0.4 m into the street.
test('GroundStore default mode: the Henk Sneevlietweg north carriageway spans the Naaldwijkstraat', { skip: !haveCells, timeout: 300_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore');
  const store = new GroundStore(read, { parks: true, roads: true, rails: true });
  await store.init();
  const [x, y] = toLocal(4.842092, 52.345914), input = await store.cellInput(store.cellAt(x, y), 0);
  const mine = input.decks.filter(e => e.profile.registered === 'henk-sneevlietweg-naaldwijkstraat-north');
  assert.ok(mine.length, 'the span has a registered deck');
  let best = Infinity, z = NaN;
  for (const e of mine) for (let i = 0; i < e.profile.s.length; i++) { const d = Math.hypot(e.profile.x[i] - x, e.profile.y[i] - y); if (d < best) { best = d; z = e.z[i]; } }
  assert.ok(best < 5, `the deck passes over the street (${best.toFixed(1)} m)`);
  for (const at of [[4.842092, 52.345914], [4.84197, 52.34592], [4.842176, 52.34591]] as const) {
    const p = toLocal(at[0], at[1]), clear = z - store.surface.ground(p[0], p[1]);
    assert.ok(clear > 5.5, `${at}: ${clear.toFixed(2)} m from the street to the deck top`);
  }
});
