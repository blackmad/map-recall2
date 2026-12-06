import assert from 'node:assert/strict';
import test from 'node:test';
import {planeRuns, runColumns, wallColumns, wallSpans, type PlaneWall} from './planeRuns';

/** A wall piece on the line z = z0 facing -z (outward), from x = a to x = b (its t runs +x). */
const piece = (id: number, a: number, b: number, z0 = 0, flip = false): PlaneWall =>
  flip ? {id, n: [0, -1], origin: [b, z0], tangent: [-1, 0], len: b - a} : {id, n: [0, -1], origin: [a, z0], tangent: [1, 0], len: b - a};

test('collinear pieces join one run; seams are where a piece ends inside it', () => {
  const {runs, place} = planeRuns([piece(1, 0, 7.3), piece(2, 7.3, 12.4), piece(3, 12.4, 22.2)]);
  assert.equal(runs.length, 1);
  assert.ok(Math.abs(runs[0].length - 22.2) < 1e-9);
  assert.deepEqual(runs[0].seams.map(s => +s.toFixed(2)), [7.3, 12.4]);
  assert.deepEqual([1, 2, 3].map(id => +place.get(id)!.start.toFixed(2)), [0, 7.3, 12.4]);
});

test('a parallel plane 2 m behind, an opposite face and a piece past the gap stay apart', () => {
  const {runs} = planeRuns([piece(1, 0, 10), piece(2, 10, 20, 2), {id: 3, n: [0, 1], origin: [20, 0], tangent: [-1, 0], len: 10}, piece(4, 11, 15)]);
  assert.equal(runs.length, 4);
});

test('pieces stacked on one plane (a storey over a podium) and a reversed piece share the run frame', () => {
  const {runs, place} = planeRuns([piece(1, 0, 20), piece(2, 4, 12, 0.05), piece(3, 20, 30, 0, true)]);
  assert.equal(runs.length, 1);
  const p3 = place.get(3)!;
  assert.equal(p3.sign, -1);
  // piece 3's own t = 0 is at x = 30, so run position 25 is its t = 5
  assert.ok(Math.abs(p3.sign * (25 - p3.start) - 5) < 1e-9);
});

test('one fixed pitch along the run; columns keep clear of seams', () => {
  const {centres, dropped} = runColumns(22.2, 2.7, 1.5, 0.6, [7.3, 12.4], 0.15);
  assert.ok(centres.length >= 6);
  for (let i = 1; i < centres.length; i++) {
    const g = centres[i] - centres[i - 1];
    assert.ok(Math.abs(g / 2.7 - Math.round(g / 2.7)) < 1e-6, `gap ${g} is a whole number of bays`);
  }
  for (const c of centres) for (const s of [7.3, 12.4]) assert.ok(Math.abs(c - s) >= 0.75 + 0.15 - 1e-9);
  assert.ok(dropped <= 1);
  // no seams: the centred grid of layoutColumns
  assert.deepEqual(runColumns(10, 2.5, 1.2, 0.5).centres.map(c => +c.toFixed(3)), [1.25, 3.75, 6.25, 8.75]);
});

test('a run grid maps back onto each piece in its own t', () => {
  const walls = [piece(1, 0, 7.3), piece(2, 7.3, 12.4), piece(3, 12.4, 22.2, 0, true)];
  const {runs, place} = planeRuns(walls);
  const {centres} = runColumns(runs[0].length, 2.7, 1.5, 0.6, runs[0].seams);
  const all = walls.flatMap(w => wallColumns(centres, place.get(w.id)!, w.len, 1.5).map(t => {
    const p = place.get(w.id)!;
    return p.sign > 0 ? p.start + t : p.start - t;
  })).sort((a, b) => a - b);
  assert.deepEqual(all.map(c => +c.toFixed(6)), centres.map(c => +c.toFixed(6)));
});

test('a column on a seam is split between the two pieces, not dropped', () => {
  const walls = [piece(1, 0, 15.03), piece(2, 15.03, 28.49), piece(3, 28.49, 45.45)];
  const {runs, place} = planeRuns(walls);
  const {all, centres} = runColumns(runs[0].length, 4.0, 3.78, 0.4, runs[0].seams, 0.06);
  assert.ok(all.length > centres.length, 'the seams cost columns when dropped');
  const parts = walls.flatMap(w => wallSpans(all, place.get(w.id)!, w.len, 3.78, 0.06).map(p => ({...p, x: place.get(w.id)!.start + p.t})));
  // every column is drawn, whole or as two parts; the parts of one column add up to its width less the seam bar
  for (const c of all) {
    const mine = parts.filter(p => Math.abs(p.x - c) < 1.9);
    const width = mine.reduce((t, p) => t + p.w, 0);
    assert.ok(width > 3.78 - 0.13 && width <= 3.78 + 1e-9, `column ${c.toFixed(2)}: ${width.toFixed(2)} m`);
  }
});
