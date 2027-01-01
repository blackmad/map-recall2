// Where bridges meet the quays (thread bridges, David 2026-12-25: "mixing with the street, gaps, doesn't look continuous").
import test from 'node:test';
import assert from 'node:assert/strict';
import type { KitFeet } from './bridgeKit';
import { JOIN_MAX_M, besideBanks, bridgeMouths, drawnPieces, inOpenings, openingRings, quayJoins, shoreBreaks, sidesteps, withoutInside, withoutSpikes } from './bridgeFeet';
import { LINE_TOL_M, onSurveyEdge } from './deckLine';
import { axisAt, besideDecks, landedWidths, railInRoad, topTrim } from './decks';
import type { DeckSurface } from './surface';
import { cutLandUnderBridges } from './underBridgeWater';
import type { Vec2 } from './surface';

/** A bridge along +x over a canal 0 < x < 20, 8 m wide; its opening from x = 2 to 18. */
const feet: KitFeet = { face: [[[0, 4], [20, 4]], [[0, -4], [20, -4]]], open: [[[2, 4], [18, 4]], [[2, -4], [18, -4]]] };
const near = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]) < 1e-6;

test('a quay that stops short of the bridge is carried on to its face, with the water on the left', () => {
  // West bank north of the bridge, 3 m short of it; the other three corners have none.
  const joins = quayJoins([feet], [[[0, 30], [0, 7]]], () => false);
  assert.equal(joins.length, 1);
  assert.ok(near(joins[0][0], [0, 7]) && near(joins[0][1], [0, 4]), JSON.stringify(joins));
  const [a, b] = joins[0];
  assert.ok(-(b[1] - a[1]) > 0, 'the canal (+x) is on its left');
});

test('no join where the quay meets the face, lies too far off, or something stands there already', () => {
  assert.deepEqual(quayJoins([feet], [[[0, 30], [0, 4]]], () => false), []);
  assert.deepEqual(quayJoins([feet], [[[0, 30], [0, 4.5 + JOIN_MAX_M]]], () => false), []);
  assert.deepEqual(quayJoins([feet], [[[0, 30], [0, 7]]], () => true), []);
});

test('a street\'s edge over the water steps over to the quay it goes on as, once', () => {
  const quay: [Vec2, Vec2][] = [[[0, 30], [0, 10]]];
  const joins = sidesteps([[[0.9, 10], [0.9, 4]]], quay);
  assert.equal(joins.length, 1);
  assert.ok(near(joins[0][0], [0, 10]) && near(joins[0][1], [0.9, 10]));
  assert.equal(sidesteps([[[0.9, 10], [0.9, 7]], [[0.9, 7], [0.9, 4]]], quay).length, 1, 'not where the next edge goes on');
});

test('the water under the openings reaches past both faces and stops at the abutments', () => {
  const { rings, banks } = openingRings([feet, { ...feet, open: null }]);
  assert.equal(rings.length, 1);
  assert.equal(banks.length, 2);
  const inside = inOpenings(rings);
  // A path along the bank under the bridge, 5 m inside the openings: the map's bank stays. A pavement's edge 1 m in does not count.
  assert.equal(openingRings([feet], x => x < 7).rings.length, 0);
  assert.equal(openingRings([feet], x => x < 3).rings.length, 1);
  assert.ok(inside(10, 0) && inside(10, 4.5) && inside(2.3, 0));
  assert.ok(!inside(1.9, 0) && !inside(2.05, 0) && !inside(10, 6));
});

test('land under a bridge is cut from bank to bank, and the banks stay land', () => {
  const { rings, banks } = openingRings([feet]), res = 0.5, width = 60, height = 40, range = 4;
  const mask = { x0: -5, y0: -10, res, width, height, range, sdf: new Float32Array(width * height).fill(range) };
  const cut = cutLandUnderBridges(mask, rings, banks), at = (x: number, y: number) => cut[Math.round((y - mask.y0) / res) * width + Math.round((x - mask.x0) / res)];
  assert.ok(at(10, 0) < 0 && at(3, 0) < 0, 'water under the arches');
  assert.ok(at(0, 0) > 0 && at(20, 0) > 0 && at(10, 8) > 0, 'land elsewhere');
  assert.ok(mask.sdf.every(v => v === range), 'the mask itself is left alone');
});

test('a spike in the shoreline is no wall in the canal, a corner and a narrow inlet stay', () => {
  const spike: Vec2[] = [[0, 0], [10, 0], [10, 8], [10.1, 0.05], [20, 0]];
  const dropped: Vec2[] = [];
  const out = withoutSpikes(spike, (_a, b) => dropped.push(b));
  assert.ok(out.every(p => p[1] < 1) && dropped.length === 1 && dropped[0][1] === 8, JSON.stringify(out));
  const inlet: Vec2[] = [[0, 0], [10, 0], [10, 8], [11, 8], [11, 0], [20, 0]];
  assert.deepEqual(withoutSpikes(inlet), inlet);
});

test('a shoreline broken off beside a bridge is closed where it is bank, not where it is an opening', () => {
  const shores: Vec2[][] = [[[0, 30], [0, 6]], [[0, 3], [0, -20]]], water = (x: number) => x > 0;
  assert.deepEqual(shoreBreaks(shores, () => true, water), [[[0, 6], [0, 3]]]);
  assert.deepEqual(shoreBreaks(shores, () => true, () => true), []);
  assert.deepEqual(shoreBreaks(shores, () => false, water), []);
  assert.equal(drawnPieces([...shores, ...shoreBreaks(shores, () => true, water)], () => true).length, 3);
});

test('a bridge\'s edge in stairs is laid on the survey\'s straight edge, a real corner stays', () => {
  const n = 41, s = Float64Array.from({ length: n }, (_, i) => i * 0.5), x = s, y = new Float64Array(n), deck: [number, number] = [0, 20];
  // The deck's left edge runs off at a slant; the walk in half-metre steps found it in stairs.
  const edge = (u: number) => 4 + 0.08 * u, stairs = Float64Array.from(s, u => Math.ceil(edge(u) * 2) / 2);
  const right = Float64Array.from(s, () => 4);
  const got = onSurveyEdge({ x, y, s, deck }, { left: stairs, right }, (px, py) => py < edge(px) && py > (px < 10 ? -4 : -6));
  for (let i = 1; i < n - 1; i++) assert.ok(Math.abs(got.left[i] - edge(s[i])) <= LINE_TOL_M + 0.03, `station ${i}: ${got.left[i]}`);
  for (let i = 2; i < n; i++) assert.ok(Math.abs(got.left[i] - 2 * got.left[i - 1] + got.left[i - 2]) < 0.1, 'no stairs');
  assert.ok(got.right[4] < 4.1 && got.right[30] === 4, 'where the deck goes on past the width it was held in on purpose');
});

test('a notch in the survey\'s polygon is not the deck\'s edge, and the water is asked for at the walk\'s own edge', () => {
  const n = 41, s = Float64Array.from({ length: n }, (_, i) => i * 0.5), wide = Float64Array.from(s, () => 5), deck: [number, number] = [0, 20];
  const got = onSurveyEdge({ x: s, y: new Float64Array(n), s, deck }, { left: wide, right: wide }, (px, py) => Math.abs(py) < (px > 8 && px < 13 ? 3.6 : 4.8));
  assert.ok(got.left[4] < 4.9 && got.left[4] > 4.7, `${got.left[4]}`);
  assert.equal(got.left[20], 5);
  assert.equal(got.walked!.left, wide);
});

test('a railing runs straight past the heads of the piers', () => {
  const n = 81, s = Float64Array.from({ length: n }, (_, i) => i / 2), deck: [number, number] = [0, 40];
  // The survey's deck is 5 m wide on this side, and runs 0.6 m further out round two pier heads of 1.5 m.
  const edge = (x: number) => ((x > 12 && x < 13.6) || (x > 26 && x < 27.6) ? 5.6 : 5), width = Float64Array.from(s, x => edge(x) + 0.2);
  const got = onSurveyEdge({ x: s, y: new Float64Array(n), s, deck }, { left: width, right: width }, (px, py) => Math.abs(py) < edge(px));
  for (const w of [got.left, got.right]) assert.ok(w.every(v => Math.abs(v - 5) < 0.1), [...w].map(v => v.toFixed(2)).join(' '));
});

test('on a wide deck whose line wavers the edge is straight on the ground', () => {
  // The road's line zigzags 5 cm; 22 m out that turns the stations' own directions by half a metre and more.
  const n = 81, s = Float64Array.from({ length: n }, (_, i) => i / 2), y = Float64Array.from({ length: n }, (_, i) => 0.05 * Math.sin(i / 3)), w = new Float64Array(n).fill(22.2);
  const p = { x: s, y, s, deck: [0, 40] as [number, number] }, got = onSurveyEdge(p, { left: w, right: w }, (_x, py) => Math.abs(py) < 22);
  for (let i = 12; i < n - 12; i++) { const [dx, dy] = axisAt(p, i), l = Math.hypot(dx, dy); assert.ok(Math.abs(y[i] + dx / l * got.left[i] - 22) < 0.2); }
});

test('of two decks side by side neither has a railing between them', () => {
  const n = 21, s = Float64Array.from({ length: n }, (_, i) => i), flat = (v: number) => new Float64Array(n).fill(v);
  const deck = (id: string, y: number, z = 0) => ({ profile: { id, x: s, y: flat(y), s, halfWidth: flat(4), deck: [0, 20], bbox: [0, y - 4, 20, y + 4] }, z: flat(z) }) as unknown as DeckSurface;
  const beside = besideDecks(deck('a', 0), [deck('a', 0), deck('b', 8.3)]);
  assert.ok(beside(10, 4) && !beside(10, -4));
  // Another one passing higher up, and one further off, leave it.
  assert.ok(!besideDecks(deck('a', 0), [deck('b', 8.3, 3), deck('c', 10)])(10, 4));
  // The next piece of the same road goes on from its end, not beside it: the railing runs on over the joint.
  const next = deck('next', 0); (next.profile as { x: Float64Array }).x = Float64Array.from(s, v => v + 20); (next.profile as { bbox: number[] }).bbox = [20, -4, 40, 4];
  for (const x of [18, 19.5, 20]) assert.ok(!besideDecks(deck('a', 0), [next])(x, 4) && !besideDecks(deck('a', 0), [next])(x, -4));
});

test('on the way to a declared end no railing stands in the road and no slab shows past it', () => {
  const n = 41, s = Float64Array.from({ length: n }, (_, i) => i), flat = (v: number) => new Float64Array(n).fill(v);
  const deck = (landing?: [number, number]) => ({ profile: { x: s, y: flat(0), s, halfWidth: flat(4), deck: [0, 40], ...(landing ? { landing } : {}) }, z: flat(0) }) as unknown as DeckSurface;
  const wide = railInRoad(deck([10, 0]), (_x, y) => Math.abs(y) < 6), narrow = railInRoad(deck([10, 0]), (_x, y) => Math.abs(y) < 4.2);
  assert.ok(wide(5, 4) && !wide(30, 4), 'in the landed stretch alone'); assert.ok(!narrow(5, 4), 'beside the road it stays'); assert.ok(!railInRoad(deck(), () => true)(5, 4));
  const w = { left: flat(4), right: flat(4) }, got = landedWidths(deck([10, 0]), w, (_x, y) => y < 2.1);
  assert.equal(got.left[5], 2.25); assert.equal(got.right[5], 4); assert.equal(got.left[30], 4); assert.equal(landedWidths(deck(), w, () => false), w);
  // A pavement on the bridge past an unsurveyed strip keeps the deck under it; a path on the ground there does not.
  const strip = (_x: number, y: number) => Math.abs(y) < 1.6 || Math.abs(y) > 2.9;
  assert.equal(landedWidths(deck([10, 0]), w, strip, strip).left[5], 4); assert.equal(landedWidths(deck([10, 0]), w, strip, () => false).left[5], 1.75);
  assert.equal(landedWidths(deck([10, 0]), w, () => false, () => false).left[5], 4, 'a bridge the survey has no road for keeps its width');
  // Further in as well where the survey has nothing raised across it; under a raised road the bridge keeps its width.
  const inner = landedWidths(deck(), w, (_x, y) => Math.abs(y) < 2.1, x => x > 20);
  assert.equal(inner.left[10], 2.25); assert.equal(inner.right[10], 2.25); assert.equal(inner.left[30], 4);
});

test('the top of a deck is narrowed only where a wide strip of it lies bare', () => {
  const w = (l: number, r: number) => ({ left: Float64Array.of(l), right: Float64Array.of(r) }), got = topTrim(w(8.25, 4.75), w(4, 3.5));
  assert.equal(got.left[0], 4); assert.equal(got.right[0], 4.75);
});

// The Reguliersgracht at the Keizersgracht (52.363532, 4.89601), ride note 8aaf01b7: the map's way in is 4 m narrower than the opening and starts 1.5 m before the face.
const wide: KitFeet = { ...feet, open: [[[0.5, 4], [19.5, 4]], [[0.5, -4], [19.5, -4]]] };
const narrow: Vec2[] = [[-5, 14], [-1, 5.5], [5, 5.5], [5, -5.5], [-1, -5.5], [-5, -14]];

test('the quay runs from where the map turns in straight on to the face, and the head before the opening is water', () => {
  const mouths = bridgeMouths([wide], [narrow]);
  assert.equal(mouths.length, 2, 'both corners of the west bank');
  const north = mouths.find(m => m.bank.flat().some(v => v === 5.5))!;
  assert.ok(north.bank.some(p => near(p, [-1, 5.5])) && north.bank.some(p => near(p, [0, 4])), JSON.stringify(north.bank));
  const [a, b] = north.bank;
  assert.ok(-(b[1] - a[1]) > 0, 'the canal (+x) is on its left');
  const wet = inOpenings([north.ring]);
  assert.ok(wet(2, 5) && wet(5, 5.4) && !wet(-1.5, 5) && !wet(2, 3), 'before the opening only');
  assert.ok(besideBanks([north.bank])(-0.4, 4.9) && !besideBanks([north.bank])(-3, 8));
});

test('no mouth where the bank meets the face, a street lies on the head, or the bridge has no arches', () => {
  assert.equal(bridgeMouths([wide], [[[0, 30], [0, 4.1], [5, 4.1], [5, -4.1], [0, -4.1], [0, -30]]]).length, 0);
  assert.equal(bridgeMouths([wide], [narrow], () => true).length, 0);
  assert.equal(bridgeMouths([{ ...feet, open: null }], [narrow]).length, 0);
  assert.equal(bridgeMouths([wide], [narrow], undefined, (_x, y) => y > 5.5).length, 1, 'a landing lies before the north face');
  assert.equal(bridgeMouths([wide], [[...narrow].reverse()]).length, 0, 'land and water the other way round');
  assert.equal(bridgeMouths([wide], [[[-5, 14], [0.8, 3.9], [5, 3.9], [5, -3.9], [0.8, -3.9], [-5, -14]]]).length, 0, 'a quay that comes in at a slant');
  assert.equal(bridgeMouths([wide], [[[-5, 14], [-1, 8], [19, 8], [22, 14]]]).length, 0, 'a wall further off along the whole face');
});

test('a deck\'s top is cut where it ran out over the water, and keeps the rest', () => {
  const m = { positions: [0, 0, 1, 4, 0, 1, 4, 4, 1, 0, 4, 1], uvs: [0, 0, 4, 0, 4, 4, 0, 4], indices: [0, 1, 2, 0, 2, 3] };
  const size = (q: typeof m) => { let s = 0; for (let t = 0; t < q.indices.length; t += 3) { const [a, b, c] = [0, 1, 2].map(k => q.indices[t + k] * 3), P = q.positions; s += ((P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[b + 1] - P[a + 1]) * (P[c] - P[a])) / 2; } return s; };
  for (const ring of [[[1, 1], [3, 1], [3, 3], [1, 3]], [[1, 3], [3, 3], [3, 1], [1, 1]]] as Vec2[][]) {
    const cut = withoutInside(m, [ring]);
    assert.ok(Math.abs(size(cut) - 12) < 1e-9, `${size(cut)} m2 left, facing up`);
    assert.equal(cut.positions.length / 3, cut.uvs.length / 2);
  }
  assert.deepEqual(withoutInside(m, [[[9, 9], [10, 9], [10, 10]]]).indices, m.indices);
  assert.equal(m.positions.length, 12, 'the mesh itself is left alone');
});
