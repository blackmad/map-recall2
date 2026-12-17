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

/** A unit's business as a comparable key: its word's letters and digits (a chain key without its '@' and dashes, '-and-' as
 *  nothing: '@h-and-m' and 'H M' are one), or its template when it has no word. */
export function unitNameKey(u: { template: string; word?: string }): string {
  const w = (u.word ?? '').toUpperCase().replace(/^@/, '').replace(/-AND-/g, '').replace(/[^A-Z0-9]/g, '');
  return w ? `w:${w}` : `t:${u.template}`;
}
/**
 * The units beside the pand's own, without a second front for one business: the extract lists some twice (STING twice on
 * Kalverstraat 165086, 'H M' beside the pand's '@h-and-m' row on 175222, 'UNIQLO' beside '@uniqlo', two unnamed tobacco
 * units), and one front per business is the rule. A name whose words start the other's (G STAR, G STAR RAW; at least
 * 4 letters) is the same business.
 */
export function distinctUnits<U extends { template: string; word?: string }>(own: U, beside: readonly U[]): U[] {
  const toks = (x: U) => (x.word ?? '').toUpperCase().replace(/^@/, '').split(/[^A-Z0-9]+/).filter(Boolean);
  const seen = [{ k: unitNameKey(own), t: toks(own) }], out: U[] = [];
  const prefix = (a: string[], b: string[]) => a.length <= b.length && a.join('').length >= 4 && a.every((x, i) => x === b[i]);
  for (const u of beside) {
    const k = unitNameKey(u), t = toks(u);
    if (seen.some(s => s.k === k || (t.length && s.t.length && (prefix(s.t, t) || prefix(t, s.t))))) continue;
    seen.push({ k, t }); out.push(u);
  }
  return out;
}

/** A pand's own business (its template row) for the cross-pand check: its key and point. */
export type RowAt = { id: string; key: string; lng: number; lat: number };
/** A unit naming a business another pand within this (m) holds as its row is that pand's business. */
export const ROWED_ELSEWHERE_M = 80;
/**
 * The pand's units without the businesses another pand nearby draws as its own row: the extract seats some twice, as a
 * unit here and as the next pand's row (Mesut beside Odin on Bilderdijkstraat 143235, ~130 of 2,912 named units within
 * 80 m), and one front per business is the rule. Units without a word, and the pand's own row, always stay.
 */
export function unitsNotRowedElsewhere<U extends { template: string; word?: string; s: readonly [number, number, number, number] }>(id: string, units: readonly U[], rows: readonly RowAt[], ownKey: string, maxM = ROWED_ELSEWHERE_M): U[] {
  const kx = 111_320 * Math.cos((units[0]?.s[1] ?? 52.37) * Math.PI / 180), ky = 110_540;
  return units.filter(u => {
    const k = unitNameKey(u);
    if (!k.startsWith('w:') || k === ownKey) return true;
    const mx = (u.s[0] + u.s[2]) / 2, my = (u.s[1] + u.s[3]) / 2;
    return !rows.some(r => r.id !== id && r.key === k && Math.hypot((r.lng - mx) * kx, (r.lat - my) * ky) <= maxM);
  });
}
