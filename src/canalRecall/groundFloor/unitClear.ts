// David 2026-12-17 ("we should have multiple fronts on a building"; `shopHost`, default on): on a pand holding several
// businesses each draws its own front over its own unit. The pand's own front still slides to a near corner, runs to it
// (cornerMeet) and turns it (shopCornerWrap); on a multi-tenant pand those moves ran it over the next business's unit
// (front-fit audit: 24 same-pand overlaps of 3-8 m on three tiles, Wakuli over Biladi on Jan Pieter Heijestraat, Bo S
// over Bridge). A move is kept only when the stretch it reaches holds no other drawn unit.
// Pure: the mesh worker, Node and tests.

/** A unit's piece of street wall in the mesher's local metres. */
export type UnitSeg = readonly [x0: number, y0: number, x1: number, y1: number];
/** A wall line: origin, unit direction along it and its normal (the mesher's Edge / stepped run frame). */
export type WallLine = { x0: number; y0: number; ux: number; uy: number; nx: number; ny: number };

export const UNIT_CLEAR = {
  /** A unit further than this off the line (m, at its middle) stands on another wall. */
  offM: 3,
  /** Shared stretch below this (m) is a seam, not an overlap. */
  tolM: 0.3,
} as const;

/** Does [s0, s1] along `line` share more than tolM with any of `units` standing on that line? */
export function stretchHitsUnits(line: WallLine, s0: number, s1: number, units: readonly UnitSeg[]): boolean {
  for (const [x0, y0, x1, y1] of units) {
    const mx = (x0 + x1) / 2 - line.x0, my = (y0 + y1) / 2 - line.y0;
    if (Math.abs(mx * line.nx + my * line.ny) >= UNIT_CLEAR.offM) continue;
    const a = (x0 - line.x0) * line.ux + (y0 - line.y0) * line.uy, z = (x1 - line.x0) * line.ux + (y1 - line.y0) * line.uy;
    if (Math.min(s1, Math.max(a, z)) - Math.max(s0, Math.min(a, z)) > UNIT_CLEAR.tolM) return true;
  }
  return false;
}

/**
 * The widest piece of [s0, s1] along `line` that no unit on the line covers (seams of tolM allowed), preferring the piece
 * holding `along`; null when no piece is at least minM. For the pand's own front when its own unit stands on a wall the
 * mesher does not front (178060 Pancakes: its unit round the corner, the row's front over Hendriks' unit).
 */
export function freeStretch(line: WallLine, s0: number, s1: number, along: number, units: readonly UnitSeg[], minM: number): [number, number] | null {
  const taken: Array<[number, number]> = [];
  for (const [x0, y0, x1, y1] of units) {
    const mx = (x0 + x1) / 2 - line.x0, my = (y0 + y1) / 2 - line.y0;
    if (Math.abs(mx * line.nx + my * line.ny) >= UNIT_CLEAR.offM) continue;
    const a = (x0 - line.x0) * line.ux + (y0 - line.y0) * line.uy, z = (x1 - line.x0) * line.ux + (y1 - line.y0) * line.uy;
    taken.push([Math.min(a, z) + UNIT_CLEAR.tolM, Math.max(a, z) - UNIT_CLEAR.tolM]);
  }
  taken.sort((p, q) => p[0] - q[0]);
  const free: Array<[number, number]> = [];
  let at = s0;
  for (const [a, z] of taken) { if (a > at) free.push([at, Math.min(a, s1)]); at = Math.max(at, z); if (at >= s1) break; }
  if (at < s1) free.push([at, s1]);
  const ok = free.filter(([a, z]) => z - a >= minM);
  if (!ok.length) return null;
  return ok.find(([a, z]) => a <= along && along <= z) ?? ok.reduce((p, q) => (q[1] - q[0] > p[1] - p[0] ? q : p));
}

/** Unit ends this close (m) to a step between pieces of a stepped run go to the step. */
export const UNIT_SNAP_M = 0.3;
/**
 * A unit's stretch with its ends moved onto the run's steps they nearly meet: a unit ending 6 cm past a jog held a sliver
 * of the proud piece, so the front could not stand on its own set-back wall and stood 0.67 m proud of it (081240 Panache
 * and Spin Bar, front-fit audit). Never narrows below half the stretch.
 */
export function snapToSteps(parts: ReadonlyArray<{ t0: number; t1: number }>, s0: number, s1: number): [number, number] {
  let a = s0, z = s1;
  for (const p of parts) {
    if (p.t1 > s0 && p.t1 - s0 <= UNIT_SNAP_M && p.t1 < s1) a = Math.max(a, p.t1);
    if (p.t0 < s1 && s1 - p.t0 <= UNIT_SNAP_M && p.t0 > s0) z = Math.min(z, p.t0);
  }
  return z - a >= (s1 - s0) / 2 ? [a, z] : [s0, s1];
}
