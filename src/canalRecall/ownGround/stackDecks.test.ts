// Decks at their measured levels for bridge ways that crossed a street without one (stackDecks.ts, stage-stack-decks.ts).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { measuredDeckBody, measuredDeckTop } from './decks.js';
import { DECK_ENDS, STACK_DECKS, STACK_FLOORS, STACK_RAMPS, measuredStart, placeStackDecks, raisedPast, reachesPiece, stackDeckProfile, HELD_END_M, STACK_DECK_REACH_M } from './stackDecks.js';
import { GroundSurface, type Vec2 } from './surface.js';
import { toLocal } from './gameFrame.js';
import { dropAt, jointsOf, reachAt, skyAt } from '../../../scripts/own-ground/check-deck-joints.js';
import { pathLevel, robustAt, runsOf, simplify } from '../../../scripts/own-ground/stage-stack-decks.js';

const place = (p: number[][], datum = 0) => placeStackDecks({ decks: [{ id: '1-0', p }] }, q => q as unknown as Vec2, datum)[0];

test('a piece stands at its measured level, clear of the street, with the street left open under it', () => {
  const d = place([[0, 0, 6.5], [60, 0, 7]], 0.5), p = stackDeckProfile(d, x => (x > 20 && x < 40 ? 0 : 5))!;
  const g0 = 5, g1 = 5, len = p.s[p.s.length - 1];
  p.x.forEach((x, i) => { const z = g0 + (g1 - g0) * p.s[i] / len + p.h[i]; assert.ok(Math.abs(z - (6 + 0.5 * x / 60)) < 1e-9, `level at ${x}: ${z}`); });
  assert.deepEqual(p.heldEnds, [true, true], 'the next piece carries on at both ends');
  const [a, b] = p.under![0];
  assert.ok(a <= 21 && b >= 39, `open from ${a} to ${b}`);
});

test('an end on the ground is not held, and a piece nowhere off the ground is no deck', () => {
  const p = stackDeckProfile(place([[0, 0, 1], [60, 0, 7]]), () => 1)!;
  assert.deepEqual(p.heldEnds, [false, true]);
  assert.ok(HELD_END_M < 6);
  assert.equal(stackDeckProfile(place([[0, 0, 1.2], [60, 0, 1.4]]), () => 1), null);
});

test('the deck never lies under the ground', () => {
  const p = stackDeckProfile(place([[0, 0, 3], [60, 0, 3]]), x => (x < 30 ? 0 : 4))!, i = p.x.findIndex(x => x > 45), len = p.s[p.s.length - 1];
  assert.ok(0 + 4 * p.s[i] / len + p.h[i] >= 4 - 1e-9);
});

test('the levels: a lorry and a lamp do not lift the line; runs close short gaps; a line keeps its bends', () => {
  const road = Array.from({ length: 21 }, (_, i) => [i * 2, 5 + i * 0.05 + (i > 8 && i < 13 ? 3.5 : 0)] as const);
  assert.ok(Math.abs(robustAt(road, 20) - 5.5) < 0.15, `${robustAt(road, 20)}`);
  assert.deepEqual(runsOf([true, false, true, false, false, false, true], 1), [[0, 2], [6, 6]]);
  assert.deepEqual(simplify([[0, 0, 0], [1, 0, 0], [2, 0, 1], [3, 0, 2]]), [0, 1, 3]);
});

test('the file: every piece is a line of three numbers, no longer than its ends allow, no road steeper than 10 %', () => {
  const ids = new Set<string>();
  for (const d of STACK_DECKS.decks) {
    assert.ok(!ids.has(d.id), d.id); ids.add(d.id);
    assert.ok(d.p.length >= 2 && d.p.every(q => q.length === 3 && q.every(Number.isFinite)), d.id);
    for (let i = 0; i + 1 < d.p.length; i++) { const l = Math.hypot((d.p[i + 1][0] - d.p[i][0]) * 68000, (d.p[i + 1][1] - d.p[i][1]) * 111000); if (l > 8) assert.ok(Math.abs(d.p[i + 1][2] - d.p[i][2]) / l < 0.12, `${d.id}: ${((d.p[i + 1][2] - d.p[i][2]) / l * 100).toFixed(0)} %`); }
  }
});

test('at a slanted end the road stays on the deck until the surveyed deck begins, a path below does not', async () => {
  const { endCarry, squareEnds } = await import('./bridgeGaps');
  const n = 31, x = Float64Array.from({ length: n }, (_, i) => i), y = new Float64Array(n), halfWidth = new Float64Array(n).fill(5), p = { x, y, s: x, halfWidth, under: [[0, 30]] as [number, number][] };
  // The surveyed deck begins at 6 m on the line, a metre later per metre to the left; it goes on past the other end.
  const onDeck = (u: number, v: number) => u >= 6 + v, c = endCarry(p, (_u, v) => v < 3.5, onDeck)!;
  const at = (t: number) => c.lo[c.cols.findIndex(v => v === t)];
  assert.equal(at(0), 6); assert.equal(at(-3), 3);
  assert.ok(at(5) === -Infinity, 'the path beside the road stays below');
  assert.ok([...c.hi].every(v => v === Infinity));
  assert.equal(endCarry({ ...p, under: undefined }, () => true, onDeck), undefined);
  const left = new Float64Array(n).fill(5), right = new Float64Array(n).fill(5); for (let i = 0; i < 6; i++) left[i] = right[i] = 1.5;
  const e = squareEnds(p, { left, right }, onDeck);
  assert.equal(e.left[0], 5); assert.equal(e.right[0], 5);
});

test('a cycle path beside the steel of an arch keeps its paving level; beside a narrow bridge the water does not count', () => {
  const sorted = (z: number[]) => z.sort((a, b) => a - b);
  // The Zuiderzeeweg's arch bridge at 52.37819, AHN4 across the path (2 m either side): paving 10.5, arch 24.5.
  assert.ok(Math.abs(pathLevel(sorted([10.9, 10.4, 10.5, 10.5, 10.5, 10.5, 11.9, 11.6, 24.5])) - 10.5) < 0.06);
  assert.ok(Math.abs(pathLevel(sorted([-0.4, -0.4, -0.4, -0.4, -0.4, 3.1, 3.1, 3.2, 3.1])) - 3.1) < 0.06);
});

test('every street floor lies by a measured deck', () => {
  // Kept on purpose: the Ringweg-Oost's street, or an older deck takes over there (HISTORY 2026-12-22).
  const kept = new Set(['w27381000@4.9363,52.3349']), m = (a: readonly number[], b: readonly number[]) => Math.hypot((a[0] - b[0]) * 68000, (a[1] - b[1]) * 111200);
  const stray = STACK_FLOORS.filter(f => !kept.has(f.id) && !STACK_DECKS.decks.some(d => d.p.some(p => f.pts.some(q => m(p, q) < 150))));
  assert.deepEqual(stray.map(f => f.id), []);
});

/** Level ground at `z` everywhere. */
const plain = (z: number) => new GroundSurface({ heightRd: () => z, dataStepAt: () => 2, dataStepRd: () => 2 } as never, { cx: 0, cy: 0, r: 1, a: [0, 1, 0, 0, 0, 0], b: [0, 0, 1, 0, 0, 0] } as never, 0);

test('two pieces of a deck that meet hold the level on the line between them, and in the wedge at a bend', () => {
  const joints = new Map(jointsOf(STACK_DECKS, p => toLocal(p[0], p[1]) as Vec2).map(j => [j.a, j])), flat = () => -2;
  // The A10 at the Diemerzeedijk (4_-1), the Basisweg's two (-5_2, -6_2) and the sharpest bend of all.
  for (const id of ['7039979-3', '7039979-2', '140826822-14', '140826822-6', '130106320-10', '82690380-0']) {
    const j = joints.get(id)!, s = plain(-2);
    for (const d of placeStackDecks({ decks: STACK_DECKS.decks.filter(q => q.id === j.a || q.id === j.b) }, p => toLocal(p[0], p[1]) as Vec2, 0)) { const p = stackDeckProfile(d, flat)!; p.halfWidth.fill(8); p.bbox = [p.bbox[0] - 8, p.bbox[1] - 8, p.bbox[2] + 8, p.bbox[3] + 8]; s.addDeck(p, flat); }
    assert.equal(s.decks.length, 2, id);
    assert.deepEqual(dropAt(j, s.height, flat), { wide: 0, deep: 0 }, id);
    // The Vertrekpassage's bend and the straight joints alike: a rider below looks up at a slab, not at a slot of sky (2026-12-26).
    assert.equal(skyAt(j, s.decks.map(d => measuredDeckBody(d, flat, () => false, -0.4, s.height)), reachAt(j, s.decks)), 0, `${id}: the slab's underside`);
    const on = s.height(j.at[0], j.at[1]), near = s.height(j.at[0] - j.along[0], j.at[1] - j.along[1]);
    assert.ok(Math.abs(on - near) < 0.12, `${id}: ${on} on the line, ${near} a metre before it`);
    assert.equal(s.gridWeight(j.at[0], j.at[1]), 1, 'the drawn ground takes the deck there too');
  }
});

test('a sharp bend between two pieces leaves no wedge of ground on its outside', () => {
  // As on the Vertrekpassage (52.308137, 4.7634), where two ways meet at 21 degrees: a hole of 10 m2 in the pavement of the deck.
  const s = plain(0), turn = 21 * Math.PI / 180;
  for (const d of placeStackDecks({ decks: [{ id: '1-0', p: [[-60, 0, 6], [0, 0, 6]] }, { id: '2-0', p: [[0, 0, 6], [60 * Math.cos(turn), 60 * Math.sin(turn), 6]] }] }, q => q as unknown as Vec2, 0)) {
    const p = stackDeckProfile(d, () => 0)!; p.halfWidth.fill(8); p.bbox = [p.bbox[0] - 8, p.bbox[1] - 8, p.bbox[2] + 8, p.bbox[3] + 8]; s.addDeck(p, () => 0);
  }
  // Drawn too: up to the line half way between the two ends, facing up.
  const tops = s.decks.map(d => measuredDeckTop(d, s.height)), covers = (m: (typeof tops)[number], x: number, y: number) => {
    const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) { const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], side = (i: number, j: number) => (p[j] - p[i]) * (y - p[i + 1]) - (p[j + 1] - p[i + 1]) * (x - p[i]); if (side(a, b) >= 0 && side(b, c) >= 0 && side(c, a) >= 0) return true; }
    return false;
  };
  for (const [k, deg] of [[0, -83], [1, -76]] as const) assert.ok(covers(tops[k], 6 * Math.cos(deg * Math.PI / 180), 6 * Math.sin(deg * Math.PI / 180)), `piece ${k}`);
  for (let deg = -90; deg <= -90 + 21; deg++) for (const r of [1, 4, 7]) assert.equal(s.height(r * Math.cos(deg * Math.PI / 180), r * Math.sin(deg * Math.PI / 180)), 6, `${deg} degrees, ${r} m`);
});

test('an end that meets no other piece gives its line to the ground', () => {
  const s = plain(0), p = stackDeckProfile(place([[0, 0, 6], [60, 0, 6]]), () => 0)!; p.halfWidth.fill(8); p.bbox = [-8, -8, 68, 8]; s.addDeck(p, () => 0);
  assert.deepEqual(p.joinedEnds, [false, false]);
  // Street polygons have corners on that line: on the deck they lost their triangles beside it (IJdoornlaan 52.4002,4.93808).
  for (const y of [0, 6]) { assert.equal(s.height(59.9, y), 6); assert.equal(s.height(60, y), 0); assert.equal(s.height(60.1, y), 0); assert.equal(s.gridWeight(60, y), 0); }
});

test('two ways that part at one point are no joint', () => {
  const [a, b, c] = placeStackDecks({ decks: [{ id: '1-0', p: [[0, 0, 6], [60, 0, 6]] }, { id: '2-0', p: [[60, 0, 6], [120, 2, 6]] }, { id: '3-0', p: [[0, 0, 6], [60, 5, 6]] }] }, q => q as unknown as Vec2, 0);
  assert.deepEqual([a.joined, b.joined, c.joined], [[false, true], [true, false], [false, false]]);
});

test('a cell loads the pieces under all of its own raised roads, however far they run past it', () => {
  // The A10 at the Diemerzeedijk: one road polygon of 821 m, filed and drawn whole in 4_-1, reaching 370 m into 4_-2.
  const rect = [4000, -993, 5000, 0] as const, line = (p: number[][]) => p.flatMap(([x, y], i) => [Math.round(x * 10) - (i ? Math.round(p[i - 1][0] * 10) : 0), Math.round(y * 10) - (i ? Math.round(p[i - 1][1] * 10) : 0)]);
  const road = (h: number, y0: number) => ({ k: 'asphalt', c: 'carriage', h, r: [line([[4600, y0], [4615, y0], [4615, -550], [4600, -550]])] });
  const cell = (...surfaces: object[]) => ({ surfaces }) as never;
  const past = raisedPast(cell(road(1, -1370)), rect), piece = [4570, -1251, 4609, -1143] as const;
  assert.equal(past.length, 1);
  assert.ok(reachesPiece(piece, rect, past)); assert.ok(!reachesPiece(piece, rect));
  assert.ok(!reachesPiece([4800, -1251, 4840, -1143], rect, past), 'not one beside it');
  assert.deepEqual(raisedPast(cell(road(0, -1370), road(1, -993 - STACK_DECK_REACH_M + 1)), rect), [], 'ground streets are cut at the border; a short reach has its decks already');
  assert.deepEqual(raisedPast(null, rect), []);
});

test('a declared end does not move a bridge to another square', () => {
  const s = Float64Array.from([0, 0.5, 1, 1.5, 2, 2.5]);
  assert.equal(measuredStart({ s, landing: [1.5, 0.5] }), 3, 'the bridge starts where it was measured');
  assert.equal(measuredStart({ s, landing: [0, 1] }), 0); assert.equal(measuredStart({ s }), 0);
});

test('the Johan van Hasseltweg stays level over the Wingerdweg (52.390606, 4.915985)', () => {
  for (const way of [7043151, 7043152]) {
    const d = STACK_DECKS.decks.find(q => q.id === `${way}-0`)!, ends = DECK_ENDS.filter(e => e.id === d.id), ramps = STACK_RAMPS.filter(r => r.id.startsWith(`w${way}@`));
    assert.equal(ends.length, 2, 'both ends come down on the road'); assert.equal(ramps.length, 2, 'an embankment behind each end');
    // The height map has the road 4 m lower there.
    for (const z of [...d.p.map(p => p[2]), ...ends.map(e => e.pin), ...ramps.flatMap(r => r.nap)]) assert.ok(z > 4.2 && z < 5, `${z}`);
    for (const r of ramps) assert.ok(r.l + r.r >= 15, 'as wide as the road');
  }
  assert.ok(STACK_FLOORS.some(f => f.id.startsWith('w7043039@4.9160')), 'the street below on its own level');
});

test('the IJdoornlaan and the Stationsplein in Weesp stand clear of the road below (52.3986, 4.9474; 52.31104, 5.04548)', () => {
  assert.ok(STACK_DECKS.drop!.includes('OSM7041649'), 'the old deck, 4 m too low, is gone');
  for (const [way, lo, hi] of [[7041649, 0.2, 0.7], [1141513345, 0.2, 0.7], [1142940877, 1.6, 2]] as const) {
    const d = STACK_DECKS.decks.find(q => q.id === `${way}-0`)!, ends = DECK_ENDS.filter(e => e.id === d.id);
    assert.equal(ends.length, 2, `${way}: both ends come down on the road`);
    for (const z of [...d.p.map(p => p[2]), ...ends.map(e => e.pin)]) assert.ok(z > lo && z < hi, `${way}: ${z}`);
  }
});
