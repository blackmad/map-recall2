/**
 * A shopping arcade under a block (David 2026-12-21, the HEMA block on Kinkerstraat: "there's this overhang"): the shopfronts
 * stand metres behind the front plane, the storeys above rest on brick piers and round columns, and the pavement runs in
 * under them. Drawing such a ground storey as shop windows in the front plane loses the overhang and leaves no place for the
 * signs, which hang on the beam over the arcade, not on the shopfront.
 *
 * Use, in a hand-block builder:
 *  - `arcadeMouth(s0, s1)` among the front's `wins`: the opening between two piers, cut clean through the front plane;
 *  - `drawArcade(b, F, ...)` in the front's `extra`: floor, soffit, piers' depth, columns and lamps; it returns the set-back
 *    front as a `Face`, for `faceRetailBay` (live shops) or `opening` (closed fronts) to cut. Call `flushFaces(b)` after.
 *  - a bay cut in it takes `signs` with `outM` = the set-back plus how far the beam stands out (`beamLetters`).
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {addPolys, face, strut, sub, type Col, type Face, type FR} from './modern-front-kit';
import {put} from './nearbar-kit';
import {at, type Win} from './hand-block-kit';
import type {SignSlots} from '../../src/canalRecall/retailBays/types';
import {roundedBalcony, type BalconyOpts} from '../../src/canalRecall/landmarks/roundedBalcony';

/** The arcade's floor and soffit heights: the floor just over the shell's foot, where an opening may start. */
export const ARCADE_Y: [number, number] = [0.06, 3.45];

/** The opening between two piers, from s0 to s1 along the front: no glass, no back; what is behind it is `drawArcade`'s. */
export const arcadeMouth = (s0: number, s1: number, y: [number, number] = ARCADE_Y): Win =>
  ({s: (s0 + s1) / 2, w: s1 - s0, y, o: {depth: 0.02, cols: 1, edge: 0, back: null, sill: false}, across: true});

export type ArcadeOpts = {
  /** From s0 to s1 along the front, and how far the shopfronts stand back (m; BAG footprints often show it). */
  s: [number, number]; setbackM: number; y?: [number, number];
  /** Piers between the mouths: their ends along the front and their depth behind it. */
  piers: [number, number][]; pierDepthM: number;
  /** Round columns: centres along the front, radius, how far their axis stands behind the front. */
  columns: number[]; columnR: number; columnInM: number;
  /** Lamps in the soffit, every `lampEveryM`; 0 or absent: none. */
  lampEveryM?: number;
  /** Ends closed by a side wall (viewer's left, right); absent: open, the walk runs on. */
  closed?: [boolean, boolean];
  colours: {back: Col; pier: Col; soffit: Col; floor: Col; column: Col; lamp?: Col};
};

/** Where the soffit lamps go: evenly spread between s0 and s1, about `every` apart. Pure. */
export function lampSpots(s0: number, s1: number, every: number): number[] {
  if (!(every > 0) || s1 - s0 < every / 2) return [];
  const n = Math.max(1, Math.round((s1 - s0) / every));
  return Array.from({length: n}, (_, k) => s0 + (s1 - s0) * (k + 0.5) / n);
}

const box = (b: BuildingTools, F: FR, s0: number, s1: number, y0: number, y1: number, o0: number, o1: number, c: Col) =>
  put(b, F.f, new T.BoxGeometry(s1 - s0, y1 - y0, o1 - o0), (s0 + s1) / 2, (y0 + y1) / 2, (o0 + o1) / 2, c);

/** The arcade's floor and soffit over one rectangle: s along the front, o out of it. Also for a bay standing out over it. */
export function arcadeSlabs(b: BuildingTools, F: FR, [s0, s1]: [number, number], [o0, o1]: [number, number], [y0, y1]: [number, number], c: {floor: Col; soffit: Col}) {
  addPolys(b, F.f, [{pts: [[s0, y0, o1], [s1, y0, o1], [s1, y0, o0], [s0, y0, o0]]}], c.floor);
  addPolys(b, F.f, [{pts: [[s0, y1, o0], [s1, y1, o0], [s1, y1, o1], [s0, y1, o1]]}], c.soffit);
}

/** Draws everything behind the mouths but the shopfronts; returns the set-back front (t from `s[0]`). */
export function drawArcade(b: BuildingTools, F: FR, o: ArcadeOpts): Face {
  const [s0, s1] = o.s, [y0, y1] = o.y ?? ARCADE_Y, back = -o.setbackM, c = o.colours;
  arcadeSlabs(b, F, [s0, s1], [back, 0], [y0, y1], c);
  if (o.closed?.[0]) addPolys(b, F.f, [{pts: [[s0, y0, 0], [s0, y0, back], [s0, y1, back], [s0, y1, 0]]}], c.pier);
  if (o.closed?.[1]) addPolys(b, F.f, [{pts: [[s1, y0, back], [s1, y0, 0], [s1, y1, 0], [s1, y1, back]]}], c.pier);
  for (const [p0, p1] of o.piers) box(b, F, p0, p1, y0, y1, -o.pierDepthM, -0.03, c.pier);
  for (const s of o.columns) strut(b, at(F, s, -o.columnInM, y0), at(F, s, -o.columnInM, y1), o.columnR, c.column, 14);
  if (o.lampEveryM) for (const s of lampSpots(s0, s1, o.lampEveryM)) box(b, F, s - 0.09, s + 0.09, y1 - 0.03, y1 - 0.004, back / 2 - 0.09, back / 2 + 0.09, c.lamp ?? 'frame');
  return face(sub(F, s0, s1 - s0, back), y0, y1, c.back);
}

/** A beam following a rounded balustrade: the plan of `roundedBalcony` (w wide from t0, standing `out` off the wall), y0 to y1. */
export function curvedBeam(b: BuildingTools, F: FR, t0: number, w: number, out: number, y0: number, y1: number, c: Col, o: BalconyOpts = {}) {
  const ring = roundedBalcony(w, out, o).outline, P = (p: [number, number], y: number): [number, number, number] => [t0 + p[0], y, p[1]];
  addPolys(b, F.f, [
    {pts: ring.map(p => P(p, y1))}, {pts: ring.slice().reverse().map(p => P(p, y0))},
    ...ring.map((p, i) => ({p, q: ring[(i + 1) % ring.length]})).filter(({p, q}) => p[1] > 1e-9 || q[1] > 1e-9)
      .map(({p, q}) => ({pts: [P(p, y0), P(q, y0), P(q, y1), P(p, y1)]})),
  ], c);
}

/** Sign slots for loose letters on the beam over an arcade: `outM` counts from the bay, so the set-back is added. */
export const beamLetters = (y0: number, y1: number, beamOutM: number, setbackM = 0, behindHex?: string): SignSlots =>
  ({main: {y0, y1, outM: +(setbackM + beamOutM).toFixed(3), mount: 'letters', ...(behindHex ? {behindHex} : {})}});
/** The same place for a flat board fixed on the beam. */
export const beamBoard = (y0: number, y1: number, beamOutM: number, setbackM = 0): SignSlots =>
  ({main: {y0, y1, outM: +(setbackM + beamOutM).toFixed(3), mount: 'board'}});
