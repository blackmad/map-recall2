// The measured decks' declared ends and side lines (deckEnds.json, stage-deck-ends.ts; step 7).
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { DECK_ENDS, DECK_SIDES, STACK_DECKS, deckEndsNear, landedStretches, leansOf, placeStackDecks, seamEdges, SEAM_M, stackDeckProfile, type DeckEnd } from './stackDecks.js';
import { endCarry, footwaysAtEnd } from './bridgeGaps.js';
import { GroundSurface, HOLE_CARRY_PAD_M, LANDING_TAIL_M, type Vec2 } from './surface.js';
import { buildRoadSurfaces, RoadIndex } from './roadSurfaces.js';
import { encodeLine } from './parks.js';
import { toSeam } from './decks.js';
import { landedRings, liftToGrid, overGridBy, streetBelow } from './groundCell.js';
import type { RoadCell } from './roadCells.js';
import { landingAt, levelsTo, sideLines, soundAcross, stripedShare, unevenShare } from '../../../scripts/own-ground/stage-deck-ends.js';

const flat = (q: readonly number[]) => [q[0], q[1]] as Vec2;
/** Ground that a scene x alone decides. */
const over = (g: (x: number) => number) => new GroundSurface({ heightRd: (x: number) => g(x), dataStepAt: () => 2, dataStepRd: () => 2 } as never, { cx: 0, cy: 0, r: 1, a: [0, 1, 0, 0, 0, 0], b: [0, 0, 1, 0, 0, 0] } as never, 0);
const steepest = (z: (x: number) => number, a: number, b: number) => { let m = 0; for (let x = a; x < b; x += 0.25) m = Math.max(m, Math.abs(z(x + 0.25) - z(x))); return m; };

/** The Nieuwe Haagseweg (35949854-0): the deck is measured to 60 m, AHN's hole under it runs on to 63, the bank behind it falls a little. */
const hole = (x: number) => (x > 5 && x < 63 ? 0 : x >= 63 ? 4.92 - (x - 63) * 0.01 : 5);

/** Past 45 m the bridge's road in the fixtures stands just clear of the path below: lying on it, the path comes up through the deck and is cut by main's own rule (underStanding.ts cutAbove), whatever the end. */
const DECK_CLEAR = 0.7;

test('the line lies where the ground is sound again, not at the first point that happens to match', () => {
  const past = (g: (d: number) => number) => Array.from({ length: 50 }, (_, i) => g(i * 0.5));
  assert.equal(landingAt(5, past(d => hole(60 + d))), 3);
  assert.equal(landingAt(5, past(() => 5)), 0);
  assert.equal(landingAt(5, past(d => (d >= 2 && d < 4 ? 5 : d >= 8 ? 5 : 1))), 8, 'the Ringweg-West comes up, falls again and comes back');
  assert.equal(landingAt(5, past(() => 1)), null, 'a real drop gets no line');
  assert.equal(landingAt(5, past(d => 1 + Math.min(4, d * 0.4))), 10, 'the road runs on over the side of a bank');
  const slant = [0, 1, 2, 3].map(c => past(d => (d < 3 + c ? 0 : 5 - c * 0.05)));
  assert.equal(soundAcross(3, slant[0], slant), 6, 'sound where the last lane is'); assert.equal(soundAcross(3, slant[0], [past(() => 0)]), null);
  assert.deepEqual(levelsTo(5, 4.8, 4).map(q => q.d), [2, 4]);
});

test('the street runs on over the hole behind the bridge, across its whole width', () => {
  const deck = { decks: [{ id: '1-0', p: [[0, 0, 5], [60, 0, 5]] }] }, end: DeckEnd = { id: '1-0', end: 1, p: [[62, 0, 4.95], [63, 0, 4.92]], line: [[63, 8], [63, -8]], pin: 4.92, basis: 'measured', joins: 'ground' };
  const build = (ends: DeckEnd[]) => { const s = over(hole), p = stackDeckProfile(placeStackDecks(deck, flat, 0, ends)[0], s.relief)!; p.halfWidth.fill(8); p.bbox = [p.bbox[0], -8, p.bbox[2], 8]; s.addDeck(p, s.relief); return { s, p }; };
  const before = build([]), after = build([end]);
  for (const y of [-7.5, 0, 7.5]) {
    assert.ok(steepest(x => before.s.height(x, y), 50, 75) > 4, 'the fault this is for');
    assert.ok(steepest(x => after.s.height(x, y), 50, 75) < 0.05, `${steepest(x => after.s.height(x, y), 50, 75)} at ${y}`);
  }
  assert.ok(Math.abs(after.s.height(63, 6) - 4.92) < 1e-6, 'both sides take the pin');
  assert.equal(after.p.heldEnds![1], false); assert.deepEqual(after.p.landing, [0, 3 + LANDING_TAIL_M]);
  assert.ok(Math.abs(after.p.core![1] - 63) < 1e-6, 'the bridge itself is drawn to the line');
  assert.ok(after.p.under!.every(([, b]) => b <= 63), 'the ground past the line is no street under the bridge');
  // Whether a raised piece of the survey lies on a deck is asked of the deck as measured: the same with a line as without.
  for (const x of [30, 59, 61, 62, 63.5, 65, 68, 75]) for (const y of [0, 7, 8.4, 12]) assert.ok(Math.abs(after.s.measuredDeckWeight(x, y) - before.s.deckWeight(x, y)) < 1e-9, `${x},${y}: ${after.s.measuredDeckWeight(x, y)} for ${before.s.deckWeight(x, y)}`);
});

test('the pavement and the cycle path beside the road are carried to the line with it', () => {
  const n = 41, s = Float64Array.from({ length: n }, (_, i) => i), halfWidth = new Float64Array(n).fill(5), p = { x: s, y: new Float64Array(n), s, halfWidth, under: [[8, 40]] as [number, number][], landing: [0, 6] as [number, number] };
  // Surveyed deck up to 20 m; the measured one was cut off at 34, its line is at 37. The reach counts from the measured end.
  const c = endCarry(p, () => true, x => x <= 16)!;
  assert.ok([...c.hi].every(v => v === 16), 'every lane, 24 m from the profile\'s end');
  assert.equal(endCarry({ ...p, landing: undefined }, () => true, x => x <= 16), undefined);
  // A path lies clear below right behind the measured end (34 m): the road is carried to there and not over the path.
  const over = endCarry(p, x => x > 34, x => x <= 32, x => x <= 34)!;
  assert.ok([...over.hi].every(v => v === 34.5 + HOLE_CARRY_PAD_M), 'under from the measured end on, the pad taken off');
  assert.ok([...endCarry(p, x => x > 34, x => x <= 32)!.hi].every(v => v === 32), 'before: over the path as well');
  // A lane at the road's edge that crosses a verge before the measured end still reaches the deck.
  const last = p.s[p.s.length - 1], edge = endCarry(p, x => x < last - p.landing![1], x => x <= 16)!;
  assert.ok([...edge.hi].every(v => v === 16), `${edge.hi}`);
});

test('two decks side by side take one height where they touch, and none is given across a gap', () => {
  const road = { id: 'r-0', pts: [[0, 0], [60, 0]] as Vec2[], z: [6, 6] }, path = { id: 'p-0', pts: [[0, 8], [60, 8]] as Vec2[], z: [6.28, 6.28] };
  const [line] = sideLines(road, path, () => true);
  assert.ok(line.pts.every(q => Math.abs(q[1] - 4) < 1e-9) && line.z.every(z => Math.abs(z - 6.14) < 1e-9));
  assert.deepEqual(sideLines(road, path, (_x, y) => y < 3 || y > 4.2), []);
  assert.deepEqual(sideLines(road, { ...path, z: [9, 9] }, () => true), [], 'a bridge over another is not beside it');
  const file = { decks: [road, path].map(d => ({ id: d.id, p: d.pts.map((q, i) => [q[0], q[1], d.z[i]]) })) }, side = { decks: ['r-0', 'p-0'] as [string, string], line: line.pts.map((q, i) => [q[0], q[1], line.z[i]] as [number, number, number]) };
  const step = (sides: typeof side[]) => { const s = over(() => 0); for (const d of placeStackDecks(file, flat, 0, [], sides)) { const p = stackDeckProfile(d, s.relief)!; p.halfWidth.fill(4); p.bbox = [p.bbox[0], p.bbox[1] - 4, p.bbox[2], p.bbox[3] + 4]; s.addDeck(p, s.relief); } return s; };
  const before = step([]), after = step([side]), across = (s: GroundSurface) => steepest(y => s.height(30, y), 0, 7.75);
  assert.ok(across(before) > 0.07, `${across(before)}`); assert.ok(across(after) < 0.012, `${across(after)}`);
  assert.equal(after.height(30, 0), 6); assert.ok(Math.abs(after.height(30, 4) - 6.14) < 1e-9); assert.ok(Math.abs(after.height(30, -3.5) - 6) < 1e-9, 'its other side stays level');
});

test('the file: every line belongs to a deck, its levels run down to its pin at a road\'s grade', () => {
  const decks = new Map(STACK_DECKS.decks.map(d => [d.id, d])), m = (a: readonly number[], b: readonly number[]) => Math.hypot((a[0] - b[0]) * 68000, (a[1] - b[1]) * 111200), seen = new Set<string>();
  assert.ok(DECK_ENDS.length > 400 && DECK_SIDES.length > 100);
  for (const e of DECK_ENDS) {
    const d = decks.get(e.id); assert.ok(d, e.id); assert.ok(!seen.has(`${e.id} ${e.end}`)); seen.add(`${e.id} ${e.end}`);
    const from = e.end ? d!.p[d!.p.length - 1] : d!.p[0], far = e.p[e.p.length - 1], l = m(from, far);
    assert.ok(l > 0.3 && l < 12.5, `${e.id}: ${l} m`); assert.equal(far[2], e.pin);
    assert.ok(Math.abs(from[2] - e.pin) <= Math.max(0.065, 0.052 * l), `${e.id} ${e.end}: ${from[2]} to ${e.pin} over ${l} m`);
  }
  for (const s of DECK_SIDES) assert.ok(s.decks.every(id => decks.has(id)) && s.line.length > 1);
  const near = deckEndsNear([{ line: [[0, 0], [0, 10]] }], flat)!;
  assert.equal(near(4, 5), 1); assert.equal(near(-4, 5), 1); assert.equal(near(6, 5), 0.5); assert.ok(near(7.4, 5) > 0); assert.equal(near(8, 5), 0); assert.equal(near(0, 18), 0); assert.equal(near(300, 5), 0);
});

test('at a landed end the pavement of the street below is cut from under the bridge\'s road, and stays where the bridge stands clear', () => {
  const s = Float64Array.from({ length: 121 }, (_, i) => i / 2);
  assert.deepEqual(landedStretches({ s, under: [[10, 45]], landing: [0, 6] }), [[45, 60]]);
  assert.deepEqual(landedStretches({ s, under: [[10, 45]] }), [], 'only at a declared end');
  // The bridge's road runs from 0 to 60 m, 5 m up to 45 m and just clear of the ground past it; a path on the ground runs along under all of it.
  const polys = [{ c: 'carriage', k: 'asphalt', h: 1, ring: [[0, -4], [60, -4], [60, 4], [0, 4]] }, { c: 'foot', k: 'paving', h: 0, ring: [[2, -1], [58, -1], [58, 1], [2, 1]] }];
  const cell = { version: 1, key: '0_0', surfaces: polys.map(p => ({ k: p.k, c: p.c, h: p.h, r: [encodeLine(p.ring as Vec2[])] })), kerbs: [], coverWays: [] } as unknown as RoadCell;
  const up = (x: number) => (x < 45 ? 5 : DECK_CLEAR), on = (x: number, y: number) => x > 0 && x < 60 && Math.abs(y) < 4.5;
  const paving = (landed: boolean) => {
    const m = buildRoadSurfaces(cell, new RoadIndex([cell]), { height: () => 0, deckHeight: up, deckWeight: (x: number, y: number) => (on(x, y) ? 1 : 0), overWater: () => false, bridgeGaps: true, bridgeCarry: true, ...(landed ? { landedEnds: [[[45, -4], [60, -4], [60, 4], [45, 4]]] } : {}) } as never).layers.paving!, x: number[] = [];
    for (let i = 0; i < m.positions.length; i += 3) x.push(m.positions[i]);
    return [Math.min(...x), Math.max(...x)].map(v => Math.round(v * 10) / 10);
  };
  assert.deepEqual(paving(false), [2, 58]); assert.deepEqual(paving(true), [2, 45]);
});

test('where the paving is carried up onto the deck a square is cut under the road, a cycle path is not', () => {
  const end = (c: 'square' | 'cycle' | 'berm', on = 'carriage') => {
    const polys = [{ c: on, k: 'asphalt', h: 1, ring: [[0, -4], [60, -4], [60, 4], [0, 4]] }, { c, k: c === 'cycle' ? 'cycle' : 'paving', h: 0, ring: [[2, -1], [58, -1], [58, 1], [2, 1]] }];
    const cell = { version: 1, key: '0_0', surfaces: polys.map(p => ({ k: p.k, c: p.c, h: p.h, r: [encodeLine(p.ring as Vec2[])] })), kerbs: [], coverWays: [] } as unknown as RoadCell;
    const l = buildRoadSurfaces(cell, new RoadIndex([cell]), { height: () => 0, deckHeight: (x: number) => (x < 45 ? 5 : DECK_CLEAR), deckWeight: (x: number, y: number) => (x > 0 && x < 60 && Math.abs(y) < 4.5 ? 1 : 0), overWater: () => false, bridgeGaps: true, bridgeCarry: true, landedCarried: [[[45, -4], [60, -4], [60, 4], [45, 4]]] } as never).layers;
    return Math.round(Math.max(...Object.entries(l).filter(([name]) => name !== 'asphalt').flatMap(([, m]) => Array.from(m?.positions ?? []).filter((_, i) => i % 3 === 0))));
  };
  assert.equal(end('square'), 45); assert.equal(end('cycle'), 58); assert.equal(end('berm'), 58);
  for (const on of ['cycle', 'foot']) assert.equal(end('square', on), 45, on);
});

test('a street just under the land grid is lifted onto it, a path deep under the bridge is not', () => {
  assert.equal(liftToGrid(-0.1), 0); assert.equal(liftToGrid(0.1), 0.1); assert.equal(liftToGrid(0.6), 0); assert.equal(liftToGrid(3), 0);
  for (let d = 0; d < 1; d += 0.01) assert.ok(Math.abs(liftToGrid(d + 0.01) - liftToGrid(d)) < 0.011, 'no step');
});

test('a raised piece on the way to a declared end is drawn where nothing lies below, not over a street', () => {
  const ring: Vec2[] = [[0, 0], [10, 0], [10, 4], [0, 4]];
  const drawn = (street: boolean) => {
    const polys = [{ c: 'foot', k: 'paving', h: 1, ring }, ...(street ? [{ c: 'carriage', k: 'asphalt', h: 0, ring: [[-5, -5], [15, -5], [15, 9], [-5, 9]] as Vec2[] }] : [])];
    const cell = { version: 1, key: '0_0', surfaces: polys.map(p => ({ k: p.k, c: p.c, h: p.h, r: [encodeLine(p.ring)] })), kerbs: [], coverWays: [] } as unknown as RoadCell;
    return (buildRoadSurfaces(cell, new RoadIndex([cell]), { height: () => 0, deckHeight: () => 0, deckWeight: () => 1, measuredDeckWeight: () => 0, overWater: () => false, bridgeGaps: true, bridgeCarry: true } as never).layers.paving?.positions.length ?? 0) > 0;
  };
  assert.equal(drawn(false), true); assert.equal(drawn(true), false);
});

test('the cut runs on under a deck too low to pass, and past the line over the flat, but not under a bridge or over another slope', () => {
  const n = 61, s = Float64Array.from({ length: n }, (_, i) => i), y = new Float64Array(n), halfWidth = new Float64Array(n).fill(4);
  const d = { profile: { x: s, y, s, halfWidth, under: [[0, 45]], landing: [0, 6], deck: [0, 60] }, span: [0, 60] } as never;
  // Standing 1 m up from 42 m on and 4 m before; on the ground from 45; the street rises to another bridge from 70.
  const height = (x: number) => (x < 42 ? 4 : x < 45 ? 1 : x < 70 ? 0 : 2), rings = landedRings({ ground: () => 0, streetHeight: () => 0, height }, d);
  const xs = [...rings.ends, ...rings.roads].flat().map(q => q[0]);
  assert.equal(Math.min(...rings.ends.flat().map(q => q[0])), 45, 'a raised verge: the landed stretch alone');
  const carried = landedRings({ ground: () => 0, streetHeight: (x: number) => (x < 40 ? 0 : height(x)), height }, d);
  assert.equal(Math.min(...carried.carried.flat().map(q => q[0])), 39, 'and for squares as far as the paving is carried up to the deck, and past the wall where it falls to the street: the rest of the square hung down it (52.419354, 4.885717)');
  assert.equal(Math.min(...carried.roads.flat().map(q => q[0])), 42, 'not for the streets');
  const far = landedRings({ ground: () => 0, streetHeight: (x: number) => (x < 33 ? 0 : height(x)), height }, d);
  assert.equal(Math.min(...far.carried.flat().map(q => q[0])), 32, 'also where that is more than 6 m in');
  assert.equal(Math.min(...xs), 42); assert.equal(Math.max(...xs), 69);
});

test('the ground beside a declared end runs from the relief to the land grid without a step', () => {
  assert.ok(Math.abs(overGridBy(2.66, 2.35, 1) - 2.66) < 1e-9); assert.equal(overGridBy(2.66, 2.35, 0), 2.35); assert.equal(overGridBy(2, 2.35, 1), 2.35, 'never under the grid');
  assert.equal(overGridBy(2.44, 2.35, 1, 1), 2.35, 'a little higher is noise at an uneven end'); assert.ok(Math.abs(overGridBy(2.44, 2.35, 1) - 2.44) < 1e-9, 'and counts elsewhere');
  for (let e = 0; e < 1; e += 0.01) assert.ok(Math.abs(overGridBy(e + 0.01, 0, 1, 1) - overGridBy(e, 0, 1, 1)) < 0.016, 'no step on the way');
  for (let w = 0; w < 1; w += 0.01) assert.ok(Math.abs(overGridBy(2.66, 2.35, w + 0.01) - overGridBy(2.66, 2.35, w)) < 0.004);
});

test('an end on striped height data keeps the land grid', () => {
  const line: [[number, number], [number, number]] = [[0, 0], [10, 0]], at = (striped?: number) => deckEndsNear([{ line, striped }], p => [p[0], p[1]]);
  assert.equal(at(0.33), undefined); assert.equal(at(0.2)?.(5, 1), 1); assert.equal(at()?.(5, 1), 1);
  const share = (f: (x: number, y: number) => number) => stripedShare(f, [0, 0], [12, 0]);
  assert.ok(share(x => (Math.floor(x / 2) % 2 ? 2 : 2.65)) > 0.9, 'two levels in turn');
  assert.equal(share((_, y) => (y > 0 ? 2 : -2)), 0, 'the side of a hole is no stripe'); assert.equal(share(x => 2 + 0.1 * x), 0, 'nor is a slope');
  assert.equal(share(x => (x > 3 && x < 8 ? 2 : -2)), 0, 'nor a narrow embankment');
});

test('the footways at an end line are those across its whole width, at that end only', () => {
  const p = { x: Float64Array.from([0, 10, 20]), y: new Float64Array(3), s: Float64Array.from([0, 10, 20]), halfWidth: new Float64Array(3).fill(4) } as never;
  const foot = (x: number, y: number) => (x < 5 && y > 3 ? 7 : x > 15 && y < -3 ? 8 : -1);
  assert.deepEqual([...footwaysAtEnd(p, 0, foot)], [7]); assert.deepEqual([...footwaysAtEnd(p, 1, foot)], [8]);
});

test('two decks that share a side line both reach a little past it, on that side and along the line alone', () => {
  const x = Float64Array.from({ length: 21 }, (_, i) => i * 2), y = new Float64Array(21), top = new Float64Array(21).fill(3);
  const leans = leansOf(x, y, top, [{ pts: [[10, 4], [30, 4]], z: [3.1, 3.1] }]), halfWidth = new Float64Array(21).fill(3.9), e = seamEdges({ halfWidth, leans })!;
  assert.ok(Math.abs(e.left[10] - (4 + SEAM_M)) < 1e-9); assert.equal(e.left[0], 3.9); assert.equal(e.left[20], 3.9); assert.equal(e.right[10], 3.9);
  assert.equal(seamEdges({ halfWidth }), null);
  assert.equal(seamEdges({ halfWidth: new Float64Array(21).fill(6), leans }), null, 'never narrower');
});

test('an end is uneven where the height data steps with level ground on both sides', () => {
  const share = (f: (x: number, y: number) => number) => unevenShare(f, [0, 0], [12, 0]);
  assert.ok(share((_, y) => (y > 1 ? 2.2 : 2)) > 0.01); assert.equal(share((_, y) => (y > 1 ? 2 : -2)), 0, 'the side of a hole'); assert.equal(share(x => 0.1 * x), 0, 'a slope');
  const line: [[number, number], [number, number]] = [[0, 0], [10, 0]], near = deckEndsNear([{ line, uneven: 0.02 }, { line: [[0, 40], [10, 40]], uneven: 0.004 }], p => [p[0], p[1]])!;
  assert.equal(near(5, 1), 1); assert.equal(near.uneven!(5, 1), 1); assert.equal(near(5, 41), 1); assert.equal(near.uneven!(5, 41), 0);
});

test('a street under a viaduct keeps its own markings; a road that is only up there does too', () => {
  const at = (deck: boolean, ground: number) => ({ onDeck: () => deck, findAtLevel: () => ground });
  assert.ok(streetBelow(at(true, 3), 0, 0)); assert.ok(!streetBelow(at(true, -1), 0, 0)); assert.ok(!streetBelow(at(false, 3), 0, 0));
});

test('the road is carried onto the surveyed deck, wherever its edge lies between two stations', () => {
  const n = 41, s = Float64Array.from({ length: n }, (_, i) => i), p = { x: s, y: new Float64Array(n), s, halfWidth: new Float64Array(n).fill(5), under: [[8, 40]] as [number, number][], landing: [0, 6] as [number, number] };
  // `hi` less its pad: from there on the road is up. It has to lie on the deck, by no more than a hand.
  for (const edge of [30.05, 30.3, 30.5, 30.7, 30.95]) for (const v of endCarry(p, x => x > edge, x => x <= edge, () => true)!.hi) assert.ok(v - HOLE_CARRY_PAD_M < edge && v - HOLE_CARRY_PAD_M > edge - 0.2, `${v - HOLE_CARRY_PAD_M} for ${edge}`);
  // A strip of a metre before the deck is the road's own; three metres are a path below.
  const from = (wide: number) => endCarry(p, x => x > 30 + wide, x => x <= 30, () => true)!.hi[5] - HOLE_CARRY_PAD_M;
  assert.ok(from(1) < 30, `${from(1)}`); assert.ok(from(3) > 32, `${from(3)}`);
});

test('the lift at a deck\'s end stops where a street below begins', () => {
  const n = 81, s = Float64Array.from({ length: n }, (_, i) => i / 2), p = { x: s, y: new Float64Array(n), s, halfWidth: new Float64Array(n).fill(5), under: [[8, 40]] as [number, number][], landing: [0, 6] as [number, number] };
  // Surveyed deck up to 30 m; the street under it reaches 29.5 m, or lies far off.
  const up = (street: number) => endCarry(p, x => x > 30, x => x <= 30, x => x <= street)!.hi[5] - HOLE_CARRY_PAD_M;
  assert.ok(up(29.5) > 29.5 && up(29.5) <= 30, `${up(29.5)}`);
  assert.equal(up(20), 29, 'a metre onto the deck as before');
});

test('on a slanted end the road stops along the surveyed edge, not a metre at a time', () => {
  const n = 41, s = Float64Array.from({ length: n }, (_, i) => i), p = { x: s, y: new Float64Array(n), s, halfWidth: new Float64Array(n).fill(5), under: [[8, 40]] as [number, number][], landing: [0, 10] as [number, number] };
  // The surveyed deck ends at 30 m on the line, 0.6 m farther for every metre to the left; the footway below lies right under it.
  const edge = (y: number) => 30 + 0.6 * y, c = endCarry(p, (x, y) => x > edge(y), (x, y) => x <= edge(y), () => true)!;
  const deck = { profile: { ...p, underCarry: c } } as never, up = (x: number, y: number) => !GroundSurface.inUnderStreets(deck, x, x, y);
  for (let y = -3.75; y <= 3.75; y += 0.25) { assert.ok(up(edge(y) + 0.05, y), `the road at ${y}`); assert.ok(!up(edge(y) - 0.25, y), `the footway at ${y}`); }
});

test('two slabs that share a side line reach it; one that ends well short of it, or away from it, keeps its width', () => {
  const side = (d: number, met: number) => ({ d: Float64Array.of(d), z: Float64Array.of(0), met: Uint8Array.of(met) }), at = (d: number, met: number, w: number) => toSeam({ leans: { left: side(d, met), right: side(1, 0) } }, 0, 'left', w);
  assert.ok(Math.abs(at(2.99, 1, 2.75) - 3.04) < 1e-9); assert.equal(at(2.99, 0, 2.75), 2.75); assert.equal(at(5, 1, 2.75), 2.75); assert.equal(at(2.99, 1, 3.5), 3.5); assert.equal(toSeam({}, 0, 'left', 2), 2);
});

test('a road whose edge lies partway into a lane keeps that edge up to the deck; the street beside it stays below', () => {
  const n = 41, s = Float64Array.from({ length: n }, (_, i) => i), p = { x: s, y: new Float64Array(n), s, halfWidth: new Float64Array(n).fill(5), under: [[8, 40]] as [number, number][], landing: [0, 6] as [number, number] };
  // The road reaches from -2.55 m to 3 m beside the line and meets the surveyed deck at 30 m.
  const c = endCarry(p, (x, y) => x > 30 && y > -2.55 && y < 3, (x, y) => x <= 30 && y > -2.55 && y < 3, (_, y) => y > -2.55 && y < 3)!;
  const deck = { profile: { ...p, underCarry: c } } as never, up = (x: number, y: number) => !GroundSurface.inUnderStreets(deck, x, x, y);
  assert.ok(up(30.2, -2) && up(30.2, -2.54), 'the road to its edge'); assert.ok(!up(30.2, -2.9), 'not beyond');
  // A bank beside the road is none of it.
  const bank = endCarry(p, (x, y) => x > 30 && y > -2.55 && y < 3, (x, y) => x <= 30 && y > -2.55 && y < 3, (_, y) => y > -2.55 && y < 3, (_, y) => y > -2.45)!;
  assert.ok(GroundSurface.inUnderStreets({ profile: { ...p, underCarry: bank } } as never, 30.2, 30.2, -2.54));
});

test("a bridge's own footway goes on over two metres nobody mapped as its road; another path does not", () => {
  const n = 81, s = Float64Array.from({ length: n }, (_, i) => i / 2), p = { x: s, y: new Float64Array(n), s, halfWidth: new Float64Array(n).fill(2), under: [[8, 40]] as [number, number][], landing: [6, 0] as [number, number] };
  // The approach is known as road up to 12 m, the surveyed deck starts at 14.3 m; stations are half a metre apart, as on the built decks.
  const at = (own: boolean) => { const c = endCarry(p, x => x <= 12, x => x >= 14.3, () => false, () => true, x => own && x > 12 && x < 14.3)!; return c?.lo[c.cols.indexOf(0)] ?? -Infinity; };
  assert.ok(at(true) > 13, `${at(true)}`); assert.ok(at(false) < 13, `${at(false)}`);
});
