/**
 * Street facades of the RAI exhibition halls (feedback 2a71d5b3, 089363e3, 2026-12-18: "plain grey boxes on one side").
 *
 * The Europacomplex zones and named halls were bare concrete prisms. This walks the surveyed BAG parent outline in the
 * builder's local frame, finds which hall stands behind each stretch of it (and how tall that hall is), and plans one
 * facade per side, read off Gemeente Amsterdam panoramas (CC BY 4.0) taken around the complex in 2017-2021:
 *
 *  - north (De Boelelaan side, 2020-07-06 / 2019-05-06): a dark glazed ground storey between deep white piers, a white
 *    floor band, then a long reflective glass ribbon with slim mullions under a white fascia.
 *  - east (Europaplein, 2020-07-06): two storeys of glass between white piers at 3.6 m, a white floor band and fascia.
 *  - south (entrance square by the Elicium, 2017-04-11): a glazed ground storey in white frames, a white band, then
 *    horizontal white louvres over a dark backing under the fascia.
 *  - west (Boerenwetering canal side, 2021-01-18): a dark plinth, then light vertical fins over a dark backing.
 *
 * Glass sits on the wall plane and every pier, band and fin stands proud of it, so the glazing reads set in. The plan
 * is pure data (panels in local metres); the builder turns each panel into a box.
 */

export type Pt = readonly [number, number];
export type FacadeSide = 'north' | 'east' | 'south' | 'west';
export type FacadeColour = 'glass' | 'white' | 'frame' | 'dark';
/** A box on a wall: from `a` along the edge to `b`, between heights y0..y1, standing out d0..d1 from the wall plane. */
export interface FacadePanel {a: Pt; b: Pt; normal: Pt; y0: number; y1: number; d0: number; d1: number; colour: FacadeColour}
export interface HallVolume {ring: readonly Pt[]; height: number}
export interface FacadeRun {a: Pt; b: Pt; normal: Pt; height: number; side: FacadeSide}

export function pointInRing(p: Pt, ring: readonly Pt[]): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, zi] = ring[i], [xj, zj] = ring[j];
    if ((zi > p[1]) !== (zj > p[1]) && p[0] < (xj - xi) * (p[1] - zi) / (zj - zi) + xi) inside = !inside;
  }
  return inside;
}

/** The side a wall faces, from its outward normal in the local frame (z grows to the south). */
export function sideOf(normal: Pt): FacadeSide {
  const [x, z] = normal;
  return Math.abs(z) >= Math.abs(x) ? (z < 0 ? 'north' : 'south') : (x > 0 ? 'east' : 'west');
}

/**
 * Lowest hall standing just inside `p` (0 when none: open yard or a part drawn elsewhere). Where a named hall overlaps
 * its zone, the outline wall may be the lower zone's, and a facade as tall as the hall would pierce that zone's roof.
 */
function heightAt(p: Pt, halls: readonly HallVolume[]): number {
  let h = Infinity;
  for (const v of halls) if (v.height < h && pointInRing(p, v.ring)) h = v.height;
  return Number.isFinite(h) ? h : 0;
}

/**
 * Cut the outline into runs of one hall height. Sample every `step` metres at 2 cm, 0.1, 0.3, 1.5 and 3 m inside the wall and keep the lowest roof (a taller hall set back from
 * the outline does not own it: its facade would pierce the lower roof in front); consecutive samples
 * of the same height merge. Edges shorter than `minEdge` (jogs, column notches) get no facade, nor walls with a hall or
 * a blocker 0.3 or 2 m in front of them.
 */
const END_INSET = .05;

export function facadeRuns(outline: readonly Pt[], halls: readonly HallVolume[], {step = 3, minEdge = 6, minHeight = 4, blockers = [] as readonly (readonly Pt[])[]} = {}): FacadeRun[] {
  const ring = outline.length > 1 && outline[0][0] === outline[outline.length - 1][0] && outline[0][1] === outline[outline.length - 1][1] ? outline.slice(0, -1) : outline;
  const runs: FacadeRun[] = [];
  for (let i = 0; i < ring.length; i++) {
    const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < minEdge) continue;
    const ux = (b[0] - a[0]) / len, uz = (b[1] - a[1]) / len, mid: Pt = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2];
    let normal: Pt = [uz, -ux];
    if (pointInRing([mid[0] + normal[0] * .5, mid[1] + normal[1] * .5], ring)) normal = [-uz, ux];
    const n = Math.max(1, Math.round(len / step)), at = (t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    let start = 0, current = -1;
    for (let k = 0; k <= n; k++) {
      const p = at((k + .5) / n), fronts = [.3, 2].map((d): Pt => [p[0] + normal[0] * d, p[1] + normal[1] * d]);
      // A wall with a hall or a blocker (the barrel) standing right in front of it is not a street front.
      const covered = k < n && fronts.some(f => halls.some(v => pointInRing(f, v.ring)) || blockers.some(b => pointInRing(f, b)));
      const roofs = [.02, .1, .3, 1.5, 3].map(d => heightAt([p[0] - normal[0] * d, p[1] - normal[1] * d], halls)).filter(v => v > 0);
      const h = k < n ? (covered || !roofs.length ? 0 : Math.min(...roofs)) : -1;
      if (h === current) continue;
      // Runs stop 5 cm short of their ends, so a panel never touches the side wall or roof of a pier or a jog beside it.
      if (current >= minHeight && (k - start) / n * len >= minEdge) runs.push({a: at(start / n + END_INSET / len), b: at(k / n - END_INSET / len), normal, height: current, side: sideOf(normal)});
      start = k; current = h;
    }
  }
  return runs;
}

const lerp = (a: Pt, b: Pt, t: number): Pt => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];

/** Glass and backings are one sheet this far off the wall plane (past the audit's 8 cm near-z-fight band). */
export const GLASS_OFFSET = .1;
/** Every member and band starts 2 cm inside the sheet, so its back face is buried and it stands on the glass. */
const SEAT = GLASS_OFFSET - .02;

/** Thin repeated members (piers, mullions, fins) every `pitch` metres along a run, inset from its ends. */
function members(r: FacadeRun, pitch: number, width: number, y0: number, y1: number, d1: number, colour: FacadeColour, out: FacadePanel[], skipEvery = 0) {
  const len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]), count = Math.max(1, Math.round(len / pitch)), w = width / len;
  for (let k = 0; k <= count; k++) {
    // Mullions that would fall on a pier are left out (their sides would share the pier's planes).
    if (skipEvery && k % skipEvery === 0) continue;
    const t = Math.min(1 - w / 2, Math.max(w / 2, k / count));
    out.push({a: lerp(r.a, r.b, t - w / 2), b: lerp(r.a, r.b, t + w / 2), normal: r.normal, y0, y1, d0: SEAT, d1, colour});
  }
}
/** A full-length horizontal band standing on the sheet. */
function band(r: FacadeRun, y0: number, y1: number, d1: number, colour: FacadeColour, out: FacadePanel[]) {
  if (y1 > y0) out.push({a: r.a, b: r.b, normal: r.normal, y0, y1, d0: SEAT, d1, colour});
}
/** The glazing (or dark backing) sheet on the wall plane. Sheets that meet overlap by 4 cm, so no two caps share a plane. */
function sheet(r: FacadeRun, y0: number, y1: number, colour: 'glass' | 'dark', out: FacadePanel[]) {
  if (y1 > y0) out.push({a: r.a, b: r.b, normal: r.normal, y0, y1, d0: 0, d1: GLASS_OFFSET, colour});
}

/** The facade of one run. Heights are the hall's wall height (its roof edge). */
export function planRun(r: FacadeRun): FacadePanel[] {
  const out: FacadePanel[] = [], H = r.height;
  if (r.side === 'north') {
    const fascia = H - 1.1, ground = Math.min(3.6, fascia - .4);
    sheet(r, .02, fascia + .04, 'glass', out);
    band(r, 0, .35, .3, 'dark', out);
    band(r, ground, ground + .8, .4, 'white', out);
    // Piers every fourth mullion: one bay count for both, so they never stand on each other.
    const bays = Math.max(1, Math.round(Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]) / 7.2)), len = Math.hypot(r.b[0] - r.a[0], r.b[1] - r.a[1]);
    if (fascia > ground + 1.6) members(r, len / (bays * 4), .09, ground + .8, fascia, .22, 'frame', out, 4);
    band(r, fascia, H, .42, 'white', out);
    members(r, len / bays, .55, .35, fascia, .5, 'white', out);
  } else if (r.side === 'east') {
    const fascia = H - .9, floor = Math.min(4.3, fascia - 2);
    sheet(r, .02, fascia + .04, 'glass', out);
    band(r, 0, .3, .3, 'dark', out);
    if (floor > 2.6) band(r, floor, floor + .45, .36, 'white', out);
    band(r, 2.7, 2.78, .2, 'frame', out);
    band(r, fascia, H, .4, 'white', out);
    members(r, 3.6, .32, .3, fascia, .38, 'white', out);
  } else if (r.side === 'south') {
    const fascia = H - .8, ground = Math.min(3.6, fascia - .6), mid = ground + .5;
    const louvres = fascia > ground + 1.8;
    sheet(r, .02, louvres ? mid + .02 : fascia + .04, 'glass', out);
    if (louvres) sheet(r, mid - .02, fascia + .04, 'dark', out);
    band(r, 0, .3, .3, 'dark', out);
    members(r, 2.4, .16, .3, ground, .28, 'white', out);
    band(r, ground, ground + 1, .38, 'white', out);
    if (louvres) for (let y = ground + 1.25; y < fascia - .1; y += .42) band(r, y, y + .09, .4, 'white', out);
    band(r, fascia, H, .4, 'white', out);
  } else {
    const plinth = 1.1, fascia = H - .7;
    sheet(r, .02, fascia + .04, 'dark', out);
    band(r, 0, plinth, .24, 'dark', out);
    members(r, 1.25, .16, plinth, fascia, .58, 'white', out);
    band(r, fascia, H, .38, 'white', out);
  }
  return out;
}

export function planFacades(outline: readonly Pt[], halls: readonly HallVolume[], opts?: Parameters<typeof facadeRuns>[2]): FacadePanel[] {
  return facadeRuns(outline, halls, opts).flatMap(planRun);
}
