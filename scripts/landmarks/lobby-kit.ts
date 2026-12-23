import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {declareRetailBay, type P2} from './hand-block-kit';
import type {Frame} from './nearbar-kit';

/**
 * A lobby behind a finished hotel front (David 2026-12-23: "why flat windows, do we have a hotel lobby storefront", then yes to
 * eight more hotels on a card). Those builders draw their glass as slabs on an unholed 3DBAG wall, each in its own way, so
 * the opening is cut from whatever they add: every triangle that reaches into an opening's box is split at its faces and the
 * part inside dropped. The live shop layer then draws glass, frames and the room (retail-bay sidecar).
 *
 *   const L = lobbyTools(b, runs); buildEverything(L.b); L.finish();
 *
 * A solid that reaches into no opening passes through as it is, so the rest of the model stays byte-identical.
 */
type Col = Parameters<BuildingTools['add']>[1];
export interface LobbyRun {
  f: Frame;
  /** The front's tag in the sidecar. */
  front: string;
  /** The openings, [from, to] along the frame, viewer's left to right; the wall between them stays. One lobby runs behind all of them. */
  open: readonly (readonly [number, number])[];
  y: readonly [number, number];
  /** The lobby's depth behind the frame (default 4 m). */
  depth?: number;
  /** How far the old glass, bars and plinth stand out of the frame: cut away to here (default 0.25 m). Keep it short of canopies. */
  proud?: number;
  /** The colour of the cut faces round an opening, and of the front's frames. */
  reveal: Col;
  /** Openings (by index) that are ways in; the others show glass only. Default: the front decides. */
  doors?: readonly number[];
  /** The frame stands this far behind the building's outline. */
  setbackM?: number;
}
export const LOBBY_DEPTH_M = 4;
const PROUD_M = 0.25;
/** The cut stops this far short of the lining, so the two never share a plane. */
const CLEAR_M = 0.02;

/** A half-space as [normal, offset]: inside where n.p < d. */
type Plane = [T.Vector3, number];
export interface CutBox { planes: Plane[]; aabb: T.Box3 }
const point = (f: Frame, t: number, y: number, out: number): [number, number, number] =>
  [f.origin[0] + f.tangent[0] * t + f.n[0] * out, y, f.origin[1] + f.tangent[1] * t + f.n[1] * out];

export function cutBox(f: Frame, t0: number, t1: number, y0: number, y1: number, back: number, proud: number): CutBox {
  const tg = new T.Vector3(f.tangent[0], 0, f.tangent[1]), n = new T.Vector3(f.n[0], 0, f.n[1]), up = new T.Vector3(0, 1, 0), o = new T.Vector3(f.origin[0], 0, f.origin[1]);
  const planes: Plane[] = [
    [tg, tg.dot(o) + t1], [tg.clone().negate(), -(tg.dot(o) + t0)], [up, y1], [up.clone().negate(), -y0], [n, n.dot(o) + proud], [n.clone().negate(), -(n.dot(o) - back)]];
  const aabb = new T.Box3();
  for (const t of [t0, t1]) for (const y of [y0, y1]) for (const d of [proud, -back]) aabb.expandByPoint(new T.Vector3(...point(f, t, y, d)));
  return {planes, aabb};
}

/** A polygon split at a plane: [the part outside, the part inside], either empty. */
function split(poly: T.Vector3[], [n, d]: Plane): [T.Vector3[], T.Vector3[]] {
  const out: T.Vector3[] = [], ins: T.Vector3[] = [], E = 1e-6;
  poly.forEach((p, i) => {
    const q = poly[(i + 1) % poly.length], a = n.dot(p) - d, c = n.dot(q) - d;
    if (a >= -E) out.push(p);
    if (a <= E) ins.push(p);
    if ((a > E && c < -E) || (a < -E && c > E)) { const m = p.clone().lerp(q, a / (a - c)); out.push(m); ins.push(m); }
  });
  const real = (r: T.Vector3[], side: number) => (r.length >= 3 && r.some(p => side * (n.dot(p) - d) > E) ? r : []);
  return [real(out, 1), real(ins, -1)];
}

/** `g` without what lies inside `box`; `g` itself when it does not reach in. */
export function subtractBox(g: T.BufferGeometry, box: CutBox): T.BufferGeometry {
  g.computeBoundingBox();
  if (!g.boundingBox!.intersectsBox(box.aabb)) return g;
  const flat = g.index ? g.toNonIndexed() : g, P = flat.getAttribute('position'), pos: number[] = [];
  let cut = false;
  for (let i = 0; i < P.count; i += 3) {
    const tri = [0, 1, 2].map(k => new T.Vector3().fromBufferAttribute(P, i + k));
    let rest = tri; const keep: T.Vector3[][] = [];
    for (const pl of box.planes) { const [o, n] = split(rest, pl); if (o.length) keep.push(o); rest = n; if (!rest.length) break; }
    if (rest.length) cut = true;
    for (const poly of rest.length ? keep : [tri]) for (let k = 1; k + 1 < poly.length; k++) pos.push(...poly[0].toArray(), ...poly[k].toArray(), ...poly[k + 1].toArray());
  }
  if (!cut) return g;
  const out = new T.BufferGeometry();
  out.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); out.computeVertexNormals();
  return out;
}

export function lobbyTools<B extends BuildingTools>(b: B, runs: LobbyRun[]): {b: B; finish(): void} {
  const boxes = runs.flatMap(r => r.open.map(([t0, t1]) => cutBox(r.f, t0, t1, r.y[0], r.y[1], (r.depth ?? LOBBY_DEPTH_M) - CLEAR_M, r.proud ?? PROUD_M)));
  const add: BuildingTools['add'] = (g, c, x = 0, y = 0, z = 0, angle = 0) => {
    g.rotateY(angle); g.translate(x, y, z);
    for (const box of boxes) g = subtractBox(g, box);
    if (g.getAttribute('position').count) b.add(g, c);
  };
  return {b: {...b, add, box: (x, y, z, w, h, d, c, angle = 0) => add(new T.BoxGeometry(w, h, d), c, x, y + h / 2, z, angle)}, finish: () => { for (const r of runs) line(b, r); }};
}

/** The lobby's lining behind the whole run, the cut faces round each opening, and the bays' records. */
function line(b: BuildingTools, r: LobbyRun) {
  const D = r.depth ?? LOBBY_DEPTH_M, proud = Math.min(r.proud ?? PROUD_M, 0.1), [y0, y1] = r.y, t0 = r.open[0][0], t1 = r.open[r.open.length - 1][1];
  // Each quad faces `to`, a point on its visible side.
  const quad = (c: Col, to: [number, number, number], ...q: [number, number, number][]) => {
    const [A, B, C] = q.map(p => new T.Vector3(...p)), n = B.clone().sub(A).cross(C.clone().sub(A));
    if (n.dot(new T.Vector3(...to).sub(A)) < 0) q.reverse();
    const g = new T.BufferGeometry();
    g.setAttribute('position', new T.Float32BufferAttribute([q[0], q[1], q[2], q[0], q[2], q[3]].flat(), 3)); g.computeVertexNormals(); b.add(g, c);
  };
  const P = (t: number, y: number, out: number) => point(r.f, t, y, out), lining = 'voidLining' as Col, mid = P((t0 + t1) / 2, (y0 + y1) / 2, -D / 2);
  quad(lining, mid, P(t0, y0, -D), P(t1, y0, -D), P(t1, y1, -D), P(t0, y1, -D));
  for (const y of [y0, y1]) quad(lining, mid, P(t0, y, 0), P(t1, y, 0), P(t1, y, -D), P(t0, y, -D));
  for (const t of [t0, t1]) quad(lining, mid, P(t, y0, 0), P(t, y0, -D), P(t, y1, -D), P(t, y1, 0));
  r.open.forEach(([a, c], i) => {
    const m = P((a + c) / 2, (y0 + y1) / 2, 0);
    // From the cut front to just behind the wall; the run's own ends and floor carry on from there.
    for (const t of [a, c]) quad(r.reveal, m, P(t, y0, proud), P(t, y1, proud), P(t, y1, t === t0 || t === t1 ? 0 : -0.3), P(t, y0, t === t0 || t === t1 ? 0 : -0.3));
    for (const y of [y0, y1]) quad(r.reveal, m, P(a, y, proud), P(c, y, proud), P(c, y, 0), P(a, y, 0));
    const A = P(a, 0, 0), B = P(c, 0, 0), p2 = (p: number[]): P2 => [p[0], p[2]];
    declareRetailBay({front: r.front, s: [a, c], a: p2(A), b: p2(B), n: [r.f.n[0], r.f.n[1]], y0, y1, depthM: D, askedDepthM: D, wallCol: r.reveal, signs: {},
      ...(r.setbackM ? {setbackM: r.setbackM} : {}), ...(r.doors && !r.doors.includes(i) ? {door: false as const} : {})});
  });
}
