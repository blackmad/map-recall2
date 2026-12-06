/**
 * A flat wall whose outline is not a rectangle (a sloped or folded bottom edge, a sloped, gabled or V-shaped top edge) with
 * rectangular openings cut through it: the wall face, the reveals and the recessed backs.
 *
 * Why (De Walvis, Sporenburg, 2026-12-06): the Whale's zinc walls are lifted at the ends (the bottom edge climbs from the first
 * floor to the third) and its roof folds into a valley, so every facade is a quadrilateral or pentagon in elevation. holedWall
 * cuts openings only out of a rectangle; laying windows on such a wall proud of it makes stickers (check:window-stickers). This
 * cuts them through the real outline.
 *
 * Pure geometry in wall-local coordinates (holedWall's): t along the wall from the viewer's left (0) to the right (len), y up,
 * o out of the wall. The outline is a bottom polyline and a top polyline over t in [0, len] (both sorted by t, both starting at
 * t = 0 and ending at t = len); the wall ends are vertical. Openings must lie inside the outline (`fitsOutline` tells); reveals
 * and backs are holedWall's, so an opening reads the same on either kind of wall.
 */
import {holedWall, type HoledOpening, type WallQuad} from './holedWall';

export type TY = [number, number];
/** A convex face polygon, counter-clockwise seen from +o, at o = 0. */
export type WallPoly = {pts: [number, number, number][]; normal: [number, number, number]};
export type OutlineHoledWall = {face: WallPoly[]; reveals: WallQuad[][]; backs: WallQuad[]};

/** Height of a polyline at t (linear between vertices, clamped at the ends). */
export function polyAt(line: TY[], t: number): number {
  if (t <= line[0][0]) return line[0][1];
  for (let i = 0; i + 1 < line.length; i++) {
    const [ta, ya] = line[i], [tb, yb] = line[i + 1];
    if (t <= tb) return tb - ta < 1e-12 ? yb : ya + (yb - ya) * (t - ta) / (tb - ta);
  }
  return line[line.length - 1][1];
}

/** Whether an opening (grown by `margin`) lies inside the outline: above the bottom line and below the top line along its width. */
export function fitsOutline(bottom: TY[], top: TY[], len: number, o: {t0: number; t1: number; y0: number; y1: number}, margin = 0): boolean {
  if (o.t0 - margin < 0 || o.t1 + margin > len) return false;
  const ts = [o.t0 - margin, o.t1 + margin, ...[...bottom, ...top].map(p => p[0]).filter(t => t > o.t0 - margin && t < o.t1 + margin)];
  return ts.every(t => polyAt(bottom, t) <= o.y0 - margin + 1e-9 && polyAt(top, t) >= o.y1 + margin - 1e-9);
}

/** Clip a convex polygon in (t, y) to y >= line(t) (keepAbove) or y <= line(t), the line straight over the polygon's t range. */
function clipLine(poly: TY[], ya: number, yb: number, ta: number, tb: number, keepAbove: boolean): TY[] {
  const f = (p: TY) => { const l = ya + (yb - ya) * (p[0] - ta) / (tb - ta); return keepAbove ? l - p[1] : p[1] - l; };
  const out: TY[] = [];
  for (let i = 0; i < poly.length; i++) {
    const p = poly[i], q = poly[(i + 1) % poly.length], fp = f(p), fq = f(q);
    if (fp <= 0) out.push(p);
    if ((fp < 0 && fq > 0) || (fp > 0 && fq < 0)) { const s = fp / (fp - fq); out.push([p[0] + (q[0] - p[0]) * s, p[1] + (q[1] - p[1]) * s]); }
  }
  return out;
}
const area2 = (p: TY[]) => p.reduce((s, a, i) => { const b = p[(i + 1) % p.length]; return s + a[0] * b[1] - b[0] * a[1]; }, 0) / 2;

export function outlineHoledWall(len: number, bottom: TY[], top: TY[], openings: HoledOpening[]): OutlineHoledWall {
  const ops = openings.filter(o => o.t1 - o.t0 > 1e-6 && o.y1 - o.y0 > 1e-6);
  for (const o of ops) if (!fitsOutline(bottom, top, len, o)) throw Error(`outlineHoledWall: opening ${JSON.stringify(o)} outside the outline`);
  const yLo = Math.min(...bottom.map(p => p[1])), yHi = Math.max(...top.map(p => p[1]));
  const {reveals, backs} = holedWall(len, yLo - 1, yHi + 1, ops);
  // Rows at every opening's sill and head; inside a row the openings that span it are fixed, so the solid wall of the row is a
  // few t intervals. Each interval is cut again at the outline's vertices (both outline lines are straight between them) and
  // clipped to the outline: few, wide faces, as holedWall's row runs.
  const ys = [...new Set([yLo - 1, yHi + 1, ...ops.flatMap(o => [o.y0, o.y1])])].sort((a, b) => a - b);
  const kinks = [...new Set([0, len, ...[...bottom, ...top].map(p => p[0]).filter(t => t > 0 && t < len)])].sort((a, b) => a - b);
  const face: WallPoly[] = [];
  for (let r = 0; r + 1 < ys.length; r++) {
    const ya = ys[r], yb = ys[r + 1], ym = (ya + yb) / 2;
    if (yb - ya < 1e-9) continue;
    const holes = ops.filter(o => o.y0 < ym && o.y1 > ym).sort((a, b) => a.t0 - b.t0);
    const solid: [number, number][] = [];
    let t = 0;
    for (const o of holes) { if (o.t0 > t + 1e-9) solid.push([t, o.t0]); t = Math.max(t, o.t1); }
    if (len > t + 1e-9) solid.push([t, len]);
    for (const [s0, s1] of solid) {
      const cuts = [s0, ...kinks.filter(k => k > s0 + 1e-9 && k < s1 - 1e-9), s1];
      for (let c = 0; c + 1 < cuts.length; c++) {
        const ta = cuts[c], tb = cuts[c + 1];
        let p: TY[] = [[ta, ya], [tb, ya], [tb, yb], [ta, yb]];
        p = clipLine(p, polyAt(bottom, ta), polyAt(bottom, tb), ta, tb, true);
        if (p.length >= 3) p = clipLine(p, polyAt(top, ta), polyAt(top, tb), ta, tb, false);
        if (p.length < 3 || area2(p) < 1e-8) continue;
        face.push({pts: p.map(([tt, yy]) => [tt, yy, 0] as [number, number, number]), normal: [0, 0, 1]});
      }
    }
  }
  return {face, reveals, backs};
}

/** Fan triangles of a convex polygon, as index triplets into its points. */
export function fan(n: number): number[] {
  const out: number[] = [];
  for (let i = 1; i + 1 < n; i++) out.push(0, i, i + 1);
  return out;
}
