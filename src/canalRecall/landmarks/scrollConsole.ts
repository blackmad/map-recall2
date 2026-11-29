/**
 * Scroll console (volute bracket, "klos" / "console") under a cornice: the side profile of the carved bracket that stands
 * on a pier of a 19th-century lijstgevel and carries the crown moulding, with a square abacus at the top, an S-curve
 * sweeping in and down, and a round volute at the foot.
 *
 * Why a component (2026-11-29, lane r22-d, the Eden Hotel, Amstel 142-144): the 1899 front beside the hotel entrance
 * (rectified Gemeente Amsterdam panoramas TMX7316010203-000711_pano_0000_003817, 2018, and
 * TMX7316010203-002310_pano_0001_000655, 2021) carries its white attic cornice on four tall scroll consoles, one over
 * every pier, about 2.2 m high and 0.45 m proud at the top; they are what makes the crown read as a cornice and not as a
 * flat white band. The kit had `sillConsoleOutline` (an apron under a sill) and plain slabs; builders drew cornice
 * brackets as stacked boxes, which at street size read as a row of posts. The same bracket stands under most Amsterdam
 * cornices of 1860-1910.
 *
 * Pure geometry: a closed counter-clockwise outline in (o, y), o out of the wall (0 = the wall plane), y up from the
 * console's foot (0) to its top (h), for the caller to extrude across the bracket's width. No three.js; nothing changes
 * for models that do not call it.
 */
export type P2 = [number, number];

export interface ScrollConsoleOptions {
  /** Height from the foot of the volute to the top of the abacus (m). */
  h: number;
  /** Projection of the abacus at the top (m). */
  top: number;
  /** Projection of the volute's front at the foot (m); at most `top`. */
  foot: number;
  /** Volute radius (m). */
  r: number;
  /** Abacus height (m, default 0.12 h). */
  abacus?: number;
  /** Points on each curve (default 6). */
  steps?: number;
}

/** The console's side outline, counter-clockwise from the wall foot. Throws on an impossible bracket. */
export function scrollConsoleOutline(o: ScrollConsoleOptions): P2[] {
  const steps = Math.max(2, Math.round(o.steps ?? 6)), a = o.abacus ?? 0.12 * o.h;
  if (!(o.h > 0 && o.top > 0 && o.r > 0 && a > 0)) throw Error('scrollConsole: h, top, r and abacus must be positive');
  if (!(o.foot > o.r)) throw Error('scrollConsole: the volute must stand off the wall (foot > r)');
  if (!(o.foot <= o.top)) throw Error('scrollConsole: the foot may not project past the top');
  if (!(o.h - a > 2 * o.r)) throw Error('scrollConsole: too short for its volute and abacus');
  const cx = o.foot - o.r, cy = o.r;
  const pts: P2[] = [[0, 0], [cx, 0]];
  // the volute: from the bottom of the circle round its front to its top
  for (let k = 1; k <= steps; k++) {
    const ang = -Math.PI / 2 + (Math.PI * k) / steps;
    pts.push([cx + o.r * Math.cos(ang), cy + o.r * Math.sin(ang)]);
  }
  // the S sweep from the volute's top (cx, 2r) out to the underside of the abacus (top, h - a), eased in and out
  const y0 = 2 * o.r, y1 = o.h - a;
  for (let k = 1; k <= steps; k++) {
    const s = k / steps, e = (1 - Math.cos(Math.PI * s)) / 2;
    pts.push([cx + (o.top - cx) * e, y0 + (y1 - y0) * s]);
  }
  pts.push([o.top, o.h], [0, o.h]);
  return pts;
}

/** Signed area of an outline (positive when counter-clockwise in (o, y)). */
export function outlineArea(p: P2[]): number {
  let s = 0;
  for (let i = 0; i < p.length; i++) { const a = p[i], b = p[(i + 1) % p.length]; s += a[0] * b[1] - b[0] * a[1]; }
  return s / 2;
}
