import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {archSlab, getSink, poly, put, setSink, slab, type Frame} from './nearbar-kit';

/**
 * Small facade assemblies shared by the r22-c landmark builders (2026-11-29: Weesperzijde 23, Prinsengracht 808,
 * Vondelstraat 39, Reguliersdwarsstraat 108). All in a nearbar-kit wall frame: t along the wall from the viewer's left,
 * y up, out of the wall. Colours are palette names; each builder's spec maps them.
 */
type Col = string;

/** A frame turned by `a` (radians, + towards +t) about the point (t, o) of F; slabs at t' = 0 centre on that point. */
export function sub(F: Frame, t: number, o: number, a: number): Frame {
  const s = Math.sin(a), c = Math.cos(a);
  return {
    origin: [F.origin[0] + F.tangent[0] * t + F.n[0] * o, F.origin[1] + F.tangent[1] * t + F.n[1] * o],
    tangent: [F.tangent[0] * c - F.n[0] * s, F.tangent[1] * c - F.n[1] * s],
    n: [F.tangent[0] * s + F.n[0] * c, F.tangent[1] * s + F.n[1] * c],
  };
}

export interface WinOpts {frame?: Col; glass?: Col; sill?: Col | false; out?: number; mullion?: boolean; transom?: number; surround?: Col; surroundW?: number; panes?: number}

/** A window: frame, glass, a transom (fraction of height) and mullion; optional sill and flat surround. */
export function win(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, o: WinOpts = {}) {
  const out = o.out ?? 0, h = y1 - y0, fr = o.frame ?? 'frame';
  if (o.surround) slab(b, F, t, y0 - 0.08, w + 2 * (o.surroundW ?? 0.14), h + 0.16, 0.025, o.surround, out);
  slab(b, F, t, y0 - 0.04, w + 0.08, h + 0.08, 0.07, fr, out);
  slab(b, F, t, y0, w, h, 0.12, o.glass ?? 'glass', out);
  const panes = o.panes ?? (o.mullion === false ? 1 : w > 0.75 ? 2 : 1);
  for (let k = 1; k < panes; k++) slab(b, F, t - w / 2 + (w * k) / panes, y0, 0.06, h, 0.17, fr, out);
  if (o.transom !== 0) slab(b, F, t, y0 + h * (o.transom ?? 0.7), w, 0.06, 0.17, fr, out);
  if (o.sill !== false) slab(b, F, t, y0 - 0.14, w + 0.22, 0.1, 0.16, o.sill ?? 'stone', out);
}

/** Round-headed window: glass with a half-round head, a frame, an impost transom at the springing. */
export function archWin(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, o: {frame?: Col; glass?: Col; surround?: Col; out?: number; sill?: Col | false} = {}) {
  const out = o.out ?? 0;
  if (o.surround) archSlab(b, F, t, y0 - 0.06, w + 0.3, y1 - y0 + 0.21, 0.05, o.surround, out);
  archSlab(b, F, t, y0 - 0.04, w + 0.08, y1 - y0 + 0.08, 0.07, o.frame ?? 'frame', out);
  archSlab(b, F, t, y0, w, y1 - y0, 0.12, o.glass ?? 'glass', out);
  slab(b, F, t, y1 - w / 2 - 0.03, w, 0.06, 0.17, o.frame ?? 'frame', out);
  if (o.sill !== false) slab(b, F, t, y0 - 0.14, w + 0.2, 0.1, 0.16, o.sill ?? 'stone', out);
}

/** Iron railing: top and bottom rails and bars, `w` wide at t, standing at y0, `out` in front of the wall. */
export function railing(b: BuildingTools, F: Frame, t: number, w: number, y0: number, h: number, out: number, col: Col = 'bronze', pitch = 0.14) {
  slab(b, F, t, y0 + h - 0.05, w, 0.05, 0.05, col, out);
  slab(b, F, t, y0 + 0.06, w, 0.04, 0.04, col, out);
  const n = Math.max(2, Math.round(w / pitch));
  for (let k = 0; k <= n; k++) slab(b, F, t - w / 2 + (w * k) / n, y0, 0.025, h, 0.025, col, out);
}

/** Triangular pediment (fronton) over an opening: base y, width w, rise r, a thin raking cornice. */
export function pediment(b: BuildingTools, F: Frame, t: number, y: number, w: number, r: number, d: number, col: Col, out = 0) {
  poly(b, F, t, y, [[-w / 2, 0], [w / 2, 0], [0, r]], d, col, out);
  slab(b, F, t, y - 0.08, w + 0.1, 0.1, d + 0.04, col, out);
}

/**
 * A gable wall standing on the wall plane from y0: straight shoulders to `shoulder`, then raking edges to the apex at
 * `apex` (a tuitgevel), with stone copings along both rakes and a cap block. Width w at t.
 */
export function pointedGable(b: BuildingTools, F: Frame, t: number, w: number, y0: number, shoulder: number, apex: number, d: number, wall: Col, coping: Col, out = 0) {
  const hw = w / 2, rise = apex - shoulder;
  poly(b, F, t, y0, [[-hw, 0], [hw, 0], [hw, shoulder - y0], [0, apex - y0], [-hw, shoulder - y0]], d, wall, out);
  const L = Math.hypot(hw, rise), a = Math.atan2(rise, hw);
  for (const s of [-1, 1]) {
    const g = new T.BoxGeometry(L + 0.2, 0.18, d + 0.12).translate(0, 0.09, (d + 0.12) / 2);
    g.rotateZ(s < 0 ? a : -a);
    g.translate(s * hw / 2, shoulder + rise / 2 - 0.02, 0);
    put(b, F, g, t, 0, out - 0.02, coping);
  }
  slab(b, F, t, apex - 0.1, 0.45, 0.45, d + 0.14, coping, out - 0.03);
}

/**
 * A pitched roof prism behind a gable: ridge running into the building (along -n) from depth d0 to d1 behind the wall
 * plane, eaves width w at y0, ridge at y1.
 */
export function gableRoof(b: BuildingTools, F: Frame, t: number, w: number, y0: number, y1: number, d0: number, d1: number, col: Col) {
  const s = new T.Shape([new T.Vector2(-w / 2, 0), new T.Vector2(w / 2, 0), new T.Vector2(0, y1 - y0)]);
  const g = new T.ExtrudeGeometry(s, {depth: d1 - d0, bevelEnabled: false}).translate(0, 0, -d1);
  put(b, F, g, t, y0, 0, col);
}

/**
 * Hipped roof over a rectangle in the frame: from t0 to t1 along the wall, from the wall plane back `depth`, eaves at
 * y0, a flat top inset `inset` on every side at y1 (a low hipped or broken roof). Faces wind outward.
 */
export function hipRoof(b: BuildingTools, F: Frame, t0: number, t1: number, depth: number, y0: number, y1: number, inset: number, col: Col, over = 0.25) {
  const P = (t: number, o: number, y: number) => {
    const x = F.origin[0] + F.tangent[0] * t + F.n[0] * o, z = F.origin[1] + F.tangent[1] * t + F.n[1] * o;
    return [x, y, z];
  };
  const a = [P(t0 - over, over, y0), P(t1 + over, over, y0), P(t1 + over, -depth - over, y0), P(t0 - over, -depth - over, y0)];
  const c = [P(t0 + inset, -inset, y1), P(t1 - inset, -inset, y1), P(t1 - inset, -depth + inset, y1), P(t0 + inset, -depth + inset, y1)];
  const tris: number[][] = [];
  for (let i = 0; i < 4; i++) { const j = (i + 1) % 4; tris.push(a[i], a[j], c[j], a[i], c[j], c[i]); }
  tris.push(c[0], c[1], c[2], c[0], c[2], c[3]);
  const g = new T.BufferGeometry();
  g.setAttribute('position', new T.Float32BufferAttribute(tris.flat(), 3));
  // wind every face so its normal points up/out
  const pos = g.getAttribute('position');
  const A = new T.Vector3(), B = new T.Vector3(), C = new T.Vector3();
  for (let k = 0; k < pos.count; k += 3) {
    A.fromBufferAttribute(pos, k); B.fromBufferAttribute(pos, k + 1); C.fromBufferAttribute(pos, k + 2);
    if (B.clone().sub(A).cross(C.clone().sub(A)).y < 0) { pos.setXYZ(k + 1, C.x, C.y, C.z); pos.setXYZ(k + 2, B.x, B.y, B.z); }
  }
  g.computeVertexNormals();
  g.userData.role = 'roof';
  b.add(g, col as never);
}

/** A small dormer on a roof slope: front face set back `back` from the wall plane, box w x h from y0, a pediment on top. */
export function dormer(b: BuildingTools, F: Frame, t: number, w: number, y0: number, h: number, back: number, deep: number, wall: Col, roof: Col, frameCol: Col = 'frame') {
  slab(b, F, t, y0, w, h, deep, wall, -back - deep);
  // the window stands on the dormer face unsunk: a sunk frame would reach back through the main roof slope
  const sink = getSink();
  setSink(0);
  win(b, F, t, w * 0.62, y0 + 0.15, y0 + h - 0.12, {out: -back, sill: false, frame: frameCol});
  setSink(sink, true);
  const s = new T.Shape([new T.Vector2(-w / 2 - 0.1, 0), new T.Vector2(w / 2 + 0.1, 0), new T.Vector2(0, w * 0.45)]);
  put(b, F, new T.ExtrudeGeometry(s, {depth: deep + 0.1, bevelEnabled: false}).translate(0, 0, -deep - 0.1), t, y0 + h, -back + 0.05, roof);
  poly(b, F, t, y0 + h, [[-w / 2 - 0.08, 0], [w / 2 + 0.08, 0], [0, w * 0.42]], 0.1, wall, -back);
}
