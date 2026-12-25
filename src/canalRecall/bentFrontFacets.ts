/**
 * Narrow facets of a bent front (feedback 1a223c, Jacob van Lennepkade r3674867).
 *
 * A front that turns through jogs, oriel cants or corner chamfers is split into runs at every turn of RUN_TURN_DEG or
 * more (threeBuildingMesh wallRuns). A run shorter than a bay was laid out as one whole bay: the window cell squeezed
 * onto the facet, so a 1-2 m cant drew two slivers of window against the corner, as if the windows of the face beside
 * it were cut by the turn. Here such a facet samples the cell at its natural width instead, centred on one window
 * (the one nearest the cell's middle), and draws as plain wall when no whole window fits with a pier either side.
 *
 * Scope: a run under FACET_MAX_M (the walls the 3D window extras skip, so the texture is all there is) and under one
 * natural cell, whose ring neighbours at both ends are exposed walls it turns off: a facet of a bent front. A narrow
 * front between party walls (a 2 m canal house) is not a facet and keeps its cell. Absent a facet span, every caller
 * draws exactly as before.
 */
import type { OpeningRow } from './facadeOpenings.js';

/** Runs at least this long keep their whole-bay layout (the 3D window extras start at 2.5 m walls). */
export const FACET_MAX_M = 2.5;
/** Plain wall each side of a facet's window, metres. */
export const FACET_PIER_M = 0.15;
/** A window this wide (share of the cell) is a glazing band: a facet narrower than it samples the band's middle. */
export const FACET_BAND_WIDTH = 0.6;

type RingEdge = { x0: number; y0: number; x1: number; y1: number };

/** The cell span a facet samples: u0..u1 in cell units (1 = one cell), or 'plain' for bare wall. */
export type FacetSpan = { u0: number; u1: number } | 'plain';

/**
 * Whether a run (consecutive ring edges) is bounded at both ends by exposed walls it turns off: a jog, cant or chamfer
 * of a bent front rather than a whole front between party walls. `hidden` is the run builder's party-wall test.
 */
export function bentFrontFacet<E extends RingEdge>(rings: readonly (readonly E[])[], hidden: (e: E) => boolean, run: readonly { e: E }[]): boolean {
  if (!run.length) return false;
  const first = run[0].e, last = run[run.length - 1].e;
  for (const ring of rings) {
    const i = ring.indexOf(first), j = ring.indexOf(last);
    if (i < 0 || j < 0) continue;
    const n = ring.length;
    if (n < 3) return false;
    const before = ring[(i - 1 + n) % n], after = ring[(j + 1) % n];
    if (before === last || after === first) return false;
    const meets = (a: RingEdge, b: RingEdge) => Math.hypot(a.x1 - b.x0, a.y1 - b.y0) < 0.05;
    return !hidden(before) && !hidden(after) && meets(before, first) && meets(last, after);
  }
  return false;
}

/**
 * The span of the cell a facet `lenM` long samples, the cell being `cellM` wide at its natural scale and its window
 * row `row`; null when the facet is not narrow or its row is unknown (it keeps the whole-bay layout).
 */
export function facetSpan(lenM: number, cellM: number, row: OpeningRow | undefined): FacetSpan | null {
  if (!(lenM > 0) || !(cellM > 0) || lenM >= FACET_MAX_M || lenM >= cellM) return null;
  if (!row) return null;
  if (!row.axes.length) return 'plain';
  const widthOf = (k: number) => row.widths?.[k] ?? row.width;
  // The window nearest the cell's middle.
  let k = 0;
  row.axes.forEach((a, i) => { if (Math.abs(a - 0.5) < Math.abs(row.axes[k] - 0.5) - 1e-9) k = i; });
  const a = row.axes[k], w = widthOf(k), half = lenM / cellM / 2;
  if (w >= FACET_BAND_WIDTH) return { u0: a - Math.min(half, w / 2), u1: a + Math.min(half, w / 2) };
  if (lenM < w * cellM + 2 * FACET_PIER_M) return 'plain';
  // Never into the next window (the cell repeats, so the row's windows recur a cell either side).
  const edges = [-1, 0, 1].flatMap(shift => row.axes.map((x, i) => ({ x: x + shift, w: widthOf(i) }))).filter(o => Math.abs(o.x - a) > 1e-9);
  const lo = Math.max(a - half, ...edges.filter(o => o.x < a).map(o => o.x + o.w / 2));
  const hi = Math.min(a + half, ...edges.filter(o => o.x > a).map(o => o.x - o.w / 2));
  return { u0: lo, u1: hi };
}

/** u at metre `m` along a facet `lenM` long that samples `span` (a facet's walls share one span, left to right). */
export function facetU(span: { u0: number; u1: number }, m: number, lenM: number): number {
  return span.u0 + (span.u1 - span.u0) * Math.max(0, Math.min(1, m / lenM));
}

/**
 * Stepped fronts (feedback f8f282, Prinsengracht 136-138, pand 0363100012165018): BAG draws one street front as parallel
 * pieces offset by sub-metre jogs (0.1-0.5 m) where the old plots met. Every jog turns 90 deg, so each 1-3 m piece was a
 * run of its own and drew a whole bay squeezed onto it: narrow paired windows between stripes. Runs that continue a
 * front across a single jog shorter than JOG_MAX_M (parallel within the run turn) are one run; the jog itself is listed
 * so it draws as plain wall and takes no length in the bay layout.
 */
export const JOG_MAX_M = 0.6;

type RunEdge = RingEdge & { len: number };

export function mergeSteppedRuns<E extends RunEdge>(runs: ReadonlyArray<ReadonlyArray<{ e: E }>>, cosTurn: number): { runs: Array<Array<{ e: E }>>; jogs: Set<E> } {
  const out: Array<Array<{ e: E }>> = [], jogs = new Set<E>();
  const meets = (a: RingEdge, b: RingEdge) => Math.hypot(a.x1 - b.x0, a.y1 - b.y0) < 0.05;
  const parallel = (a: RunEdge, b: RunEdge) => ((a.x1 - a.x0) * (b.x1 - b.x0) + (a.y1 - a.y0) * (b.y1 - b.y0)) / (a.len * b.len) >= cosTurn;
  let i = 0;
  while (i < runs.length) {
    const cur = [...runs[i]];
    let j = i + 1;
    while (j + 1 < runs.length) {
      const jog = runs[j], next = runs[j + 1], last = cur[cur.length - 1].e;
      if (jog.length !== 1 || !(jog[0].e.len < JOG_MAX_M) || !meets(last, jog[0].e) || !meets(jog[0].e, next[0].e) || !parallel(last, next[0].e)) break;
      // A jog is a step across the front, not a piece of it: it must turn off both sides.
      if (parallel(last, jog[0].e) || parallel(jog[0].e, next[0].e)) break;
      jogs.add(jog[0].e);
      cur.push(jog[0], ...next);
      j += 2;
    }
    out.push(cur);
    i = j;
  }
  return { runs: out, jogs };
}

/**
 * mergeSteppedRuns is off by default: in its blind (10 frames, photo | A | B, sides randomised) it won 1 and lost 2 of
 * the stepped fronts it changed (Rozengracht-area pands 0363100012173122, 0363100012172546: one run gets the nominal
 * bay, so a front of several narrow plots lost its narrow paired windows and its doors). STEPPED_FRONTS=1 (node: the
 * world compile, tests) or `?steppedFronts=1` where the mesh runs on the page turns it on for review; the browser's chunk
 * worker sees only its own script URL, so the page query does not reach it (measured: flag on == off at ?world=live).
 */
let steppedNow: boolean | undefined;
export function steppedFrontsOn(): boolean {
  if (steppedNow !== undefined) return steppedNow;
  const g = globalThis as { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  try {
    const q = new URLSearchParams(g.location?.search ?? '').get('steppedFronts');
    steppedNow = q !== null ? q === '1' : g.process?.env?.STEPPED_FRONTS === '1';
  } catch { steppedNow = false; }
  return steppedNow;
}
/** Tests and harnesses: forget the cached flag. */
export const resetSteppedFronts = () => { steppedNow = undefined; };

/**
 * Shallow recesses in a front (note f46f3753 "why empty column?", Nieuwezijds Voorburgwal, pand 0363100012171028): a
 * 9.2 m front traced as 0.9 + 1.1 + 7.2 m, the middle piece 13 cm back, drew a bare 2 m strip beside its windows,
 * because pieces that short hold none. Where such a piece lies up to RECESS_MAX_M behind a front that is level at both
 * its ends, the front is drawn as the one flat wall it reads as: its longest edge is carried over the whole stretch and
 * the short pieces behind it are left out. A piece that stands out and a step at the end of a front stay as traced. So
 * does a wall `keep` names (a neighbour cuts it, at places measured from the wall's own start), and so do fronts whose
 * pieces each hold windows (joining those lost its blind, above). `?flatRecess=0` / FLAT_RECESS=0 turns it off.
 */
export const RECESS_MAX_M = 0.25, RECESS_SHORT_M = 1.5, RECESS_LEVEL_M = 0.025;
export function flattenRecesses<E extends RunEdge & { nx: number; ny: number }>(runs: ReadonlyArray<ReadonlyArray<{ e: E }>>, cosTurn: number, keep: (e: E) => boolean = () => false): Array<Array<{ e: E }>> {
  const { runs: chains } = mergeSteppedRuns(runs, cosTurn), out: Array<Array<{ e: E }>> = [];
  let at = 0;
  for (const chain of chains) {
    // the original runs this chain joined
    const parts: Array<ReadonlyArray<{ e: E }>> = [];
    for (let n = 0; n < chain.length; at++) { parts.push(runs[at]); n += runs[at].length; }
    const pieces = parts.filter((_, k) => k % 2 === 0), long = chain.reduce((a, b) => b.e.len > a.e.len ? b : a).e;
    const first = chain[0].e, last = chain[chain.length - 1].e;
    // how far a point stands behind the long wall (the normal points out)
    const behind = (x: number, y: number) => -((x - long.x0) * long.nx + (y - long.y0) * long.ny);
    const pieceM = (p: ReadonlyArray<{ e: E }>) => p.reduce((m, q) => m + q.e.len, 0);
    const depths = chain.flatMap(({ e }) => [behind(e.x0, e.y0), behind(e.x1, e.y1)]);
    const flat = pieces.length > 1 && !chain.some(({ e }) => keep(e)) && long.len >= 2 * RECESS_SHORT_M
      && pieces.every(p => p.some(q => q.e === long) || pieceM(p) < RECESS_SHORT_M)
      && depths.every(d => d <= RECESS_MAX_M && d >= -RECESS_LEVEL_M)
      && Math.abs(behind(first.x0, first.y0)) <= RECESS_LEVEL_M && Math.abs(behind(last.x1, last.y1)) <= RECESS_LEVEL_M;
    if (!flat) { out.push(...parts.map(p => [...p])); continue; }
    const x0 = first.x0, y0 = first.y0, x1 = last.x1, y1 = last.y1;
    out.push([{ e: Object.assign(long, { x0, y0, x1, y1, len: Math.hypot(x1 - x0, y1 - y0) }) }]);
  }
  return out;
}
let recessNow: boolean | undefined;
export function flatRecessOn(): boolean {
  if (recessNow !== undefined) return recessNow;
  const g = globalThis as { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  try { recessNow = new URLSearchParams(g.location?.search ?? '').get('flatRecess') !== '0' && g.process?.env?.FLAT_RECESS !== '0'; } catch { recessNow = true; }
  return recessNow;
}
export const resetFlatRecess = (v?: boolean) => { recessNow = v; };

/**
 * A wall too narrow to hold one window of `row` (the widest window, `bayM` the run's bay width, plus a FACET_PIER_M
 * pier either side) whose stretch of the run's repeating cell, from `startM` along the run, takes in part of a window:
 * drawn, that window is squeezed onto the facet or folded round its corners (lane F, pose c19-lennep-note: a 0.7 m
 * chamfer). Such a facet draws plain wall; a facet that only takes in pier keeps its cell.
 * A window band (BAND_SHARE of the bay or more: ribbon and curtain offices) runs from end to end and can be cut anywhere,
 * so its facets keep it; blanked, a 3 m piece of a banded office front stood without a window (pand 0363100012237064).
 */
export const BAND_SHARE = 0.9;
export function windowlessFacet(startM: number, lenM: number, bayM: number, row: OpeningRow | undefined): boolean {
  if (!row?.axes.length || !(bayM > 0) || !(lenM > 0)) return false;
  const widths = row.axes.map((_, i) => row.widths?.[i] ?? row.width);
  const widest = Math.max(...widths);
  if (widest >= BAND_SHARE || lenM >= widest * bayM + 2 * FACET_PIER_M) return false;
  const u0 = startM / bayM, u1 = (startM + lenM) / bayM;
  for (let cell = Math.floor(u0) - 1; cell <= Math.ceil(u1); cell++) {
    for (let i = 0; i < row.axes.length; i++) {
      const w0 = cell + row.axes[i] - widths[i] / 2, w1 = cell + row.axes[i] + widths[i] / 2;
      if (Math.min(u1, w1) - Math.max(u0, w0) > 0.02) return true;
    }
  }
  return false;
}

/**
 * `?curvedFronts=0` turns it off (default on since 2026-12-12; CURVED_FRONTS=0, globalThis.__canalRecallCurvedFronts): narrow facets of a curve keep
 * the run's window grid (lane blank-walls-20261212). A curved front is surveyed as a chain of short facets, each turning
 * a few degrees the same way (they stay one wall run under RUN_TURN_DEG, the bay grid running on across them).
 * windowlessFacet blanks every facet too narrow for a window with its piers, so a curve of 1-2 m facets drew as one
 * blank band through the window rows of the run. On a curve the window may fold across a facet joint of a few degrees,
 * as it does on the real curved wall; an isolated jog keeps windowlessFacet exactly.
 * On by default: windowlessFacet (2026-12-12) turned rounded corners into blank drums above the ground storey, and a blind
 * judge picked this draw over that at 3 of 3 curved fronts, each with high confidence (HISTORY 2026-12-12).
 */
export function curvedFrontsEnabled(search?: string | null, env?: string | null): boolean {
  const g = globalThis as { __canalRecallCurvedFronts?: boolean };
  if (search === undefined && typeof g.__canalRecallCurvedFronts === 'boolean') return g.__canalRecallCurvedFronts;
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('curvedFronts') : null; } catch { /* malformed */ }
  const v = q ?? env ?? null;
  return v === null || v === '' ? true : v !== '0';
}
let curvedNow: boolean | undefined;
export function curvedFrontsOn(): boolean {
  const g = globalThis as { __canalRecallCurvedFronts?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallCurvedFronts === 'boolean') return g.__canalRecallCurvedFronts;
  if (curvedNow !== undefined) return curvedNow;
  return (curvedNow = curvedFrontsEnabled(g.location?.search ?? null, g.process?.env?.CURVED_FRONTS ?? null));
}
/** Tests and harnesses: forget the cached flag. */
export const resetCurvedFronts = (v?: boolean) => { curvedNow = v; };

/** At least this many consecutive narrow facets turning the same way make a curve. */
export const CURVE_MIN_FACETS = 3;
/** A joint turning less than this (degrees) is a straight wall split by a vertex, not a curve. */
export const CURVE_MIN_TURN_DEG = 0.5;

/** Whether a window of `row` crosses the run position `atM` (not just touches it). */
export function windowCrosses(atM: number, bayM: number, row: OpeningRow): boolean {
  const u = atM / bayM, widths = row.axes.map((_, i) => row.widths?.[i] ?? row.width);
  for (let cell = Math.floor(u) - 1; cell <= Math.floor(u) + 1; cell++)
    for (let i = 0; i < row.axes.length; i++) if (cell + row.axes[i] - widths[i] / 2 < u - 0.02 && cell + row.axes[i] + widths[i] / 2 > u + 0.02) return true;
  return false;
}
/** Windows of `row` that overlap the run span [s, s + len] (counted once per window axis). */
export function windowsOn(startM: number, lenM: number, bayM: number, row: OpeningRow): number {
  const u0 = startM / bayM, u1 = (startM + lenM) / bayM, widths = row.axes.map((_, i) => row.widths?.[i] ?? row.width);
  let n = 0;
  for (let cell = Math.floor(u0) - 1; cell <= Math.ceil(u1); cell++)
    for (let i = 0; i < row.axes.length; i++) if (Math.min(u1, cell + row.axes[i] + widths[i] / 2) - Math.max(u0, cell + row.axes[i] - widths[i] / 2) > 0.02) n++;
  return n;
}

/**
 * The facets of one wall run (consecutive edges, `bayM` the run's bay width) that are part of a curve and keep the
 * run's grid: runs of at least CURVE_MIN_FACETS consecutive facets narrower than windowlessFacet's limit whose joints turn
 * the same way, at least CURVE_MIN_FACETS - 1 of them by CURVE_MIN_TURN_DEG or more; a joint under that is collinear and
 * carries the run on (Oranje Nassaulaan 0363100012105701 edges 4-9, 0363100012140385 edges 3-7: a collinear vertex
 * ended the curve and the end trim ate the rest). Whole windows only: where a curve meets a facet that still draws
 * plain (an isolated narrow facet beside it) and a window would cross that joint, the end facet goes back to plain, and
 * so on inward; a curve left shorter than CURVE_MIN_FACETS keeps none.
 */
export function curvedFacets(edges: readonly { x0: number; y0: number; x1: number; y1: number; len: number }[], bayM: number, row: OpeningRow | undefined): Set<number> {
  const out = new Set<number>();
  if (!row?.axes.length || !(bayM > 0) || edges.length < CURVE_MIN_FACETS) return out;
  const widths = row.axes.map((_, i) => row.widths?.[i] ?? row.width), limit = Math.max(...widths) * bayM + 2 * FACET_PIER_M;
  const starts: number[] = []; let acc = 0;
  for (const e of edges) { starts.push(acc); acc += e.len; }
  const narrow = (k: number) => edges[k].len > 0 && edges[k].len < limit;
  const plain = (k: number) => windowlessFacet(starts[k], edges[k].len, bayM, row);
  const turn = (k: number) => {
    const a = edges[k], b = edges[k + 1], ax = a.x1 - a.x0, ay = a.y1 - a.y0, bx = b.x1 - b.x0, by = b.y1 - b.y0;
    const deg = Math.atan2(ax * by - ay * bx, ax * bx + ay * by) * 180 / Math.PI;
    return Math.abs(deg) < CURVE_MIN_TURN_DEG ? 0 : Math.sign(deg);
  };
  let i = 0;
  while (i < edges.length) {
    if (!narrow(i)) { i++; continue; }
    // A collinear joint (under CURVE_MIN_TURN_DEG) is a vertex on a flat stretch: the run goes on across it. The curve
    // needs CURVE_MIN_FACETS - 1 joints that turn, all the same way; a straight wall split by vertices has none.
    let j = i, sign = 0, turning = 0;
    while (j + 1 < edges.length && narrow(j + 1)) { const t = turn(j); if (t && sign && t !== sign) break; if (t) { sign = t; turning++; } j++; }
    if (turning < CURVE_MIN_FACETS - 1) { i = j + 1; continue; }
    let a = i, b = j;
    for (let changed = true; changed && b - a + 1 >= CURVE_MIN_FACETS;) {
      changed = false;
      if (a > 0 && plain(a - 1) && windowCrosses(starts[a], bayM, row)) { a++; changed = true; }
      if (b + 1 < edges.length && plain(b + 1) && windowCrosses(starts[b] + edges[b].len, bayM, row)) { b--; changed = true; }
    }
    if (b - a + 1 >= CURVE_MIN_FACETS) for (let k = a; k <= b; k++) out.add(k);
    i = j + 1;
  }
  return out;
}

/** A joint turning less than this (degrees) is one straight wall traced in pieces: a window may lie across it. */
export const STRAIGHT_JOINT_DEG = 6;
/** The whole stretch may bend this far (degrees) from its first piece, so a slow curve is not taken for a straight wall. */
export const STRAIGHT_STRETCH_DEG = 8;

/**
 * The pieces of a wall run that are part of one straight stretch wide enough for a window, and so keep the run's grid.
 * The survey often puts a vertex in a flat front (a party wall behind it, a survey mark): windowlessFacet judged each
 * piece alone and blanked the short one, a whole empty column beside full ones. David's ride note 2ff4eeb2 (2026-12-22):
 * the 9 m front of Damrak pand 0363100012179709 is traced as two walls 2 degrees apart and showed two columns and a blank
 * right side. A chamfer or a jog turns further than STRAIGHT_JOINT_DEG and stays with windowlessFacet.
 */
export function straightPieces(edges: readonly { x0: number; y0: number; x1: number; y1: number; len: number }[], bayM: number, row: OpeningRow | undefined): Set<number> {
  const out = new Set<number>();
  if (!row?.axes.length || !(bayM > 0) || edges.length < 2) return out;
  const turn = (a: typeof edges[number], b: typeof edges[number]) => {
    const ax = a.x1 - a.x0, ay = a.y1 - a.y0, bx = b.x1 - b.x0, by = b.y1 - b.y0;
    return Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) * 180 / Math.PI;
  };
  let start = 0;
  for (let i = 0; i < edges.length;) {
    let j = i, len = edges[i].len;
    while (j + 1 < edges.length && turn(edges[j], edges[j + 1]) < STRAIGHT_JOINT_DEG && turn(edges[i], edges[j + 1]) < STRAIGHT_STRETCH_DEG) len += edges[++j].len;
    if (j > i && !windowlessFacet(start, len, bayM, row)) for (let k = i; k <= j; k++) out.add(k);
    start += len;
    i = j + 1;
  }
  return out;
}

/**
 * The pieces of a run too narrow for a window that carry straight on from a party wall (`covered`): the strip of side wall
 * that shows where a house stands a little forward of the one beside it. The run's bay grid is laid over the covered wall
 * too, so the strip took whatever half window fell on it (ride note 0c70aa89, Lauriergracht, pand 0363100012173909: 1.1 m
 * beside 4.5 m of party wall, half a window on every storey). Such a strip is bare wall from the ground up.
 */
export function stripsBesideParty(edges: readonly { x0: number; y0: number; x1: number; y1: number; len: number }[], bayM: number, row: OpeningRow | undefined, covered: (k: number) => boolean): Set<number> {
  const out = new Set<number>();
  if (edges.length < 2 || !row?.axes.length) return out;
  const straightOn = (a: typeof edges[number], b: typeof edges[number]) => {
    const ax = a.x1 - a.x0, ay = a.y1 - a.y0, bx = b.x1 - b.x0, by = b.y1 - b.y0;
    return Math.abs(Math.atan2(ax * by - ay * bx, ax * bx + ay * by)) * 180 / Math.PI < STRAIGHT_JOINT_DEG;
  };
  let start = 0;
  edges.forEach((e, k) => {
    if (windowlessFacet(start, e.len, bayM, row) && !covered(k) && [k - 1, k + 1].some(j => edges[j] && covered(j) && straightOn(edges[Math.min(j, k)], edges[Math.max(j, k)]))) out.add(k);
    start += e.len;
  });
  return out;
}

/**
 * `?narrowFacetWindows` (on by default, owner approved 2026-12-12; `?narrowFacetWindows=0`, NARROW_FACET_WINDOWS=0 or globalThis.__canalRecallNarrowFacetWindows = false turn it off; lane
 * blank-walls-20261212 pass 4): a facet that windowlessFacet blanks, NARROW_FACET_MIN_M wide or more, draws one window
 * that fits instead of plain wall upstairs. The photographs of eleven such facets (1.2 m and up) showed a window on the
 * upper storeys of ten; windowlessFacet left 921 street-facing walls on tiles 8413/5384-5385 with ground windows and no
 * upper window. In order:
 *  - 'natural': a window of the run's own cell, or of a narrower cell of the same family (bayLook.ts; the atlas has one
 *    such pair, canal:6 -> canal:5), that fits with a FACET_PIER_M pier either side at its natural width;
 *  - 'squeeze': the run's own window squeezed across to the facet less two piers, when that keeps NARROW_FACET_MIN_SQUEEZE
 *    of its width or more (frames and mullions stay believable);
 *  - null: plain wall, as before.
 * One window, centred on the facet, on the run's storey lines. The window sits inside the facet, so it never crosses a
 * joint. Only uv changes: the facet's upper quad samples a window span of the cell instead of the plain cell.
 */
export const NARROW_FACET_WINDOWS_DEFAULT = true;
export const NARROW_FACET_MIN_M = 1.2;
export const NARROW_FACET_MIN_SQUEEZE = 0.7;
/**
 * The same two limits for the measured windows of 1945-2004 homes (look/postwarWindows.ts), 1.1 to 1.6 m of two lights: on a
 * bent front half that width is still an ordinary window 0.6 m wide, where the older upright presets would be slits.
 */
export const WIDE_WINDOW_FACET = { minM: 0.9, squeeze: 0.55 } as const;
export function narrowFacetWindowsEnabled(search?: string | null, env?: string | null): boolean {
  const g = globalThis as { __canalRecallNarrowFacetWindows?: boolean };
  if (search === undefined && typeof g.__canalRecallNarrowFacetWindows === 'boolean') return g.__canalRecallNarrowFacetWindows;
  let q: string | null = null;
  try { q = search ? new URLSearchParams(search).get('narrowFacetWindows') : null; } catch { /* malformed */ }
  const v = q ?? env ?? null;
  return v === null || v === '' ? NARROW_FACET_WINDOWS_DEFAULT : v !== '0';
}
let narrowNow: boolean | undefined;
export function narrowFacetWindowsOn(): boolean {
  const g = globalThis as { __canalRecallNarrowFacetWindows?: boolean; location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  if (typeof g.__canalRecallNarrowFacetWindows === 'boolean') return g.__canalRecallNarrowFacetWindows;
  if (narrowNow !== undefined) return narrowNow;
  return (narrowNow = narrowFacetWindowsEnabled(g.location?.search ?? null, g.process?.env?.NARROW_FACET_WINDOWS ?? null));
}
/** Tests and harnesses: set or forget the cached flag. */
export const resetNarrowFacetWindows = (v?: boolean) => { narrowNow = v; };

export type NarrowFacetFit = { branch: 'natural' | 'squeeze'; layer: number; u0: number; u1: number; scale: number; windowM: number };

/**
 * The window a facet `lenM` long draws on its upper storeys, the run's bay `bayM` and its upper cell `layer` with window
 * row `row`; `narrower` lists cells of the same family with narrower windows (their layer and row). Null: plain wall.
 * u0..u1 is the cell span (1 = one cell) the facet samples left to right.
 */
export function narrowFacetFit(lenM: number, bayM: number, layer: number, row: OpeningRow | undefined, narrower: ReadonlyArray<{ layer: number; row: OpeningRow }> = [], limits: { minM: number; squeeze: number } = { minM: NARROW_FACET_MIN_M, squeeze: NARROW_FACET_MIN_SQUEEZE }): NarrowFacetFit | null {
  if (!row?.axes.length || !(bayM > 0) || !(lenM >= limits.minM)) return null;
  // The span round window k of `r` that shows it `scale` of its natural width, clipped clear of every other window.
  const span = (r: OpeningRow, k: number, scale: number): { u0: number; u1: number } | null => {
    const widthOf = (i: number) => r.widths?.[i] ?? r.width, a = r.axes[k], w = widthOf(k);
    const half = lenM / (2 * bayM * scale);
    const others = [-1, 0, 1].flatMap(shift => r.axes.map((x, i) => ({ x: x + shift, w: widthOf(i) }))).filter(o => Math.abs(o.x - a) > 1e-9);
    const lo = Math.max(a - half, ...others.filter(o => o.x < a).map(o => o.x + o.w / 2));
    const hi = Math.min(a + half, ...others.filter(o => o.x > a).map(o => o.x - o.w / 2));
    // Clipped, the window grows on the facet: keep it when a pier of two thirds of FACET_PIER_M is still left either side.
    const drawnM = w / (hi - lo) * lenM;
    return drawnM <= lenM - 2 * FACET_PIER_M * 2 / 3 + 1e-9 ? { u0: lo, u1: hi } : null;
  };
  const windows = (r: OpeningRow) => r.axes.map((_, i) => ({ i, w: r.widths?.[i] ?? r.width })).sort((p, q) => q.w - p.w || Math.abs(r.axes[p.i] - 0.5) - Math.abs(r.axes[q.i] - 0.5));
  // Natural width: the widest window that fits with its piers, the run's own cell first, then the narrower cells.
  for (const c of [{ layer, row }, ...narrower]) for (const { i, w } of windows(c.row)) {
    if (w * bayM + 2 * FACET_PIER_M > lenM + 1e-9) continue;
    const s = span(c.row, i, 1);
    if (s) return { branch: 'natural', layer: c.layer, ...s, scale: 1, windowM: w * bayM };
  }
  // Squeezed: the run's own window that keeps the most of its width.
  const [best] = windows(row).slice().sort((p, q) => p.w - q.w);
  const scale = (lenM - 2 * FACET_PIER_M) / (best.w * bayM);
  if (!(scale >= limits.squeeze)) return null;
  const s = span(row, best.i, scale);
  return s ? { branch: 'squeeze', layer, ...s, scale, windowM: best.w * bayM * scale } : null;
}

/**
 * The one-quad-per-wall shell's cells on a curve (`curve` from curvedFacets): whole cells spread over each stretch of
 * consecutive curve facets, so its windows run on across the joints. A cell per facet squeezed a whole window onto
 * 0.4 m of wall. Facets outside a curve have no entry.
 */
export function shellCurveCells(lens: readonly number[], bayM: number, curve: ReadonlySet<number>): Map<number, readonly [number, number]> {
  const out = new Map<number, readonly [number, number]>();
  for (let i = 0; i < lens.length;) {
    if (!curve.has(i)) { i++; continue; }
    let j = i, total = 0;
    while (j < lens.length && curve.has(j)) total += lens[j++];
    const perM = Math.max(1, Math.round(total / bayM)) / total;
    for (let s = 0; i < j; i++) { out.set(i, [s * perM, (s + lens[i]) * perM]); s += lens[i]; }
  }
  return out;
}
