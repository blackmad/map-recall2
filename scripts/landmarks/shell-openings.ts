/**
 * Openings cut through a 3DBAG shell wall, so a builder's glass can stand in a real reveal instead of on the wall face
 * (lane stickers 2026-12-17, check:window-stickers: Condomerie, the Nieuwe Waalse Kerk and OLVG West drew their panes
 * proud of an unholed shell, and the set-in pass could not take them: arched heads, a window frame welded to its head,
 * a front split across two shell surfaces).
 *
 *  - `cutShellOpenings` subtracts opening outlines (wall-local t along frame f, y up) from every shell WallSurface lying in
 *    f's plane, across surface boundaries; surfaces off the plane, or that no outline touches, come back as they were.
 *  - `revealLining` lines an opening: one quad per outline edge from the wall face back to the glass, facing into the hole.
 *  - `archOutline` is the round-headed outline of `archSlab` / `archBand` (the same Shape and curve sampling), so a hole
 *    cut with it meets an arched surround or pane edge for edge.
 *
 * Frame convention (nearbar-kit): point (t, y, o) = origin + tangent * t + n * o at height y, n out of the wall.
 */
import * as T from 'three';
import polygonClipping, {type Polygon, type Ring} from 'polygon-clipping';
import type {BuildingTools} from './cultural-builders';
import type {Frame} from './nearbar-kit';
import type {Surface} from './worship-shell';

/** An opening outline in wall-local (t, y). */
export type Outline = [number, number][];

export const rectOutline = (t0: number, t1: number, y0: number, y1: number): Outline => [[t0, y0], [t1, y0], [t1, y1], [t0, y1]];

/** The outline of `archSlab(b, f, t, y, w, h, ...)` (rectangle plus half-disc, bottom at y), sampled as the extrusion samples it. */
export function archOutline(t: number, y: number, w: number, h: number, segments = 8): Outline {
  const s = new T.Shape(), r = w / 2;
  s.moveTo(-r, 0); s.lineTo(r, 0); s.lineTo(r, h - r); s.absarc(0, h - r, r, 0, Math.PI, false); s.lineTo(-r, 0);
  const pts = s.extractPoints(segments).shape;
  const out: Outline = [];
  for (const p of pts) {
    const q: [number, number] = [t + p.x, y + p.y], last = out[out.length - 1];
    if (!last || Math.hypot(q[0] - last[0], q[1] - last[1]) > 1e-6) out.push(q);
  }
  if (out.length > 1 && Math.hypot(out[0][0] - out[out.length - 1][0], out[0][1] - out[out.length - 1][1]) < 1e-6) out.pop();
  return out;
}

const signedArea = (r: [number, number][]) => r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** A ring with its closing point dropped (3DBAG rings repeat the first point). */
const open = <P extends number[]>(r: P[]): P[] => (r.length > 1 && r[0].every((v, i) => v === r[r.length - 1][i]) ? r.slice(0, -1) : r);

/**
 * Shell walls with `outlines` cut out of them. A wall is cut when it is a WallSurface facing out along f.n whose every
 * vertex lies within `tol` of f's plane and an outline overlaps it. Each cut wall keeps its own plane (a least-squares fit
 * of o over (t, y), so a wall a few centimetres off f or leaning a little keeps its place) and its winding; it is replaced in
 * place by its first remaining piece, further pieces are appended. Throws when an outline overlaps no wall on the plane.
 */
export function cutShellOpenings(surfaces: Surface[], f: Frame, outlines: Outline[], tol = 0.1): Surface[] {
  const tl = (p: number[]) => (p[0] - f.origin[0]) * f.tangent[0] + (p[2] - f.origin[1]) * f.tangent[1];
  const ol = (p: number[]) => (p[0] - f.origin[0]) * f.n[0] + (p[2] - f.origin[1]) * f.n[1];
  const holes: Polygon[] = outlines.map(o => [[...o, o[0]] as Ring]);
  const used = new Set<number>();
  const out: Surface[] = surfaces.slice(), extra: Surface[] = [];
  surfaces.forEach((s, i) => {
    if (s.type !== 'WallSurface') return;
    const outer = open(s.rings[0]);
    if (outer.length < 3 || !outer.every(p => Math.abs(ol(p)) < tol)) return;
    // facing: the Newell normal of the outer ring against f.n
    let nx = 0, nz = 0;
    for (let k = 0; k < outer.length; k++) { const a = outer[k], c = outer[(k + 1) % outer.length]; nx += (a[1] - c[1]) * (a[2] + c[2]); nz += (a[0] - c[0]) * (a[1] + c[1]); }
    const nl = Math.hypot(nx, nz);
    if (nl < 1e-9 || (nx * f.n[0] + nz * f.n[1]) / nl < 0.9) return;
    const poly: Polygon = s.rings.map(r => { const q = open(r).map(p => [tl(p), p[1]] as [number, number]); return [...q, q[0]] as Ring; });
    const hits = holes.map((h, k) => [h, k] as const).filter(([h]) => polygonClipping.intersection(poly, h).length > 0);
    if (!hits.length) return;
    for (const [, k] of hits) used.add(k);
    // plane: o = a + b t + c y (least squares over the wall's vertices)
    const pts = s.rings.flatMap(r => open(r)).map(p => [tl(p), p[1], ol(p)]);
    const plane = fitPlane(pts);
    const ccw = signedArea(poly[0].slice(0, -1) as [number, number][]) > 0;
    const pieces = polygonClipping.difference(poly, ...hits.map(([h]) => h));
    const to3 = ([t, y]: [number, number]) => {
      const o = plane[0] + plane[1] * t + plane[2] * y;
      return [f.origin[0] + f.tangent[0] * t + f.n[0] * o, y, f.origin[1] + f.tangent[1] * t + f.n[1] * o];
    };
    const surfs = pieces.map(pc => ({...s, rings: pc.map((r, j) => {
      let q = r.slice(0, -1) as [number, number][];
      // outer ring keeps the wall's winding (planarPolygon faces it by its outer ring); holes the other way
      if ((signedArea(q) > 0) !== (j === 0 ? ccw : !ccw)) q = q.reverse();
      return q.map(to3);
    })}));
    if (!surfs.length) throw Error(`cutShellOpenings: outlines cover shell wall ${i} whole (skip it instead)`);
    out[i] = surfs[0];
    extra.push(...surfs.slice(1));
  });
  const missed = outlines.map((_, k) => k).filter(k => !used.has(k));
  if (missed.length) throw Error(`cutShellOpenings: outline(s) ${missed.join(', ')} overlap no shell wall on the plane`);
  return [...out, ...extra];
}

function fitPlane(pts: number[][]): [number, number, number] {
  // normal equations for o = a + b t + c y; a wall with no spread in t or y (degenerate) falls back to its mean
  const n = pts.length;
  let st = 0, sy = 0, so = 0, stt = 0, syy = 0, sty = 0, sto = 0, syo = 0;
  for (const [t, y, o] of pts) { st += t; sy += y; so += o; stt += t * t; syy += y * y; sty += t * y; sto += t * o; syo += y * o; }
  const M = [[n, st, sy], [st, stt, sty], [sy, sty, syy]], v = [so, sto, syo];
  const det = (m: number[][]) => m[0][0] * (m[1][1] * m[2][2] - m[1][2] * m[2][1]) - m[0][1] * (m[1][0] * m[2][2] - m[1][2] * m[2][0]) + m[0][2] * (m[1][0] * m[2][1] - m[1][1] * m[2][0]);
  const D = det(M);
  if (Math.abs(D) < 1e-9) return [so / n, 0, 0];
  const col = (k: number) => det(M.map((r, i) => r.map((x, j) => (j === k ? v[i] : x))));
  return [col(0) / D, col(1) / D, col(2) / D];
}

/** Triangles of an opening's lining (flat x, y, z triples): per outline edge a quad from o0 back to o1, facing into the opening. */
export function revealTriangles(f: Frame, outline: Outline, o0: number, o1: number): number[] {
  const P = (t: number, y: number, o: number) => [f.origin[0] + f.tangent[0] * t + f.n[0] * o, y, f.origin[1] + f.tangent[1] * t + f.n[1] * o];
  const ccw = signedArea(outline) > 0, out: number[] = [];
  for (let k = 0; k < outline.length; k++) {
    const a = outline[k], c = outline[(k + 1) % outline.length];
    const dt = c[0] - a[0], dy = c[1] - a[1];
    if (Math.hypot(dt, dy) < 1e-6) continue;
    // into the opening: left of a -> c on a counter-clockwise outline
    const it = ccw ? -dy : dy, iy = ccw ? dt : -dt;
    const want = [f.tangent[0] * it, iy, f.tangent[1] * it];
    const A = P(a[0], a[1], o0), B = P(c[0], c[1], o0), C = P(c[0], c[1], o1), D = P(a[0], a[1], o1);
    for (const [p, q, r] of [[A, B, C], [A, C, D]]) {
      const u = [q[0] - p[0], q[1] - p[1], q[2] - p[2]], v = [r[0] - p[0], r[1] - p[1], r[2] - p[2]];
      const nrm = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
      out.push(...(nrm[0] * want[0] + nrm[1] * want[1] + nrm[2] * want[2] >= 0 ? [...p, ...q, ...r] : [...p, ...r, ...q]));
    }
  }
  return out;
}

/** Line an opening with `colour` from the wall face `o0` back to `o1` (o1 < o0), facing into the opening. */
export function revealLining(b: BuildingTools, f: Frame, outline: Outline, o0: number, o1: number, colour: string) {
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(revealTriangles(f, outline, o0, o1), 3));
  g.computeVertexNormals();
  b.add(g, colour as never);
}
