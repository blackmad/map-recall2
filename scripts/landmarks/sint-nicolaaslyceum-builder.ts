import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {frameFromBearing} from './modern-kit';
import {Front, outline, rect, roof, strokeLetters, type Hole} from './masonry-front-kit';
import {letters, setSink} from './nearbar-kit';

/**
 * Sint-Nicolaaslyceum, Beethovenplein 2 (Prinses Irenestraat), Amsterdam-Zuid: DP6 architectenbureau (Delft), delivered
 * 5 October 2012, in use 29 October 2012 (nl.wikipedia "Sint-Nicolaaslyceum"); BAG pand 0363100012239853 (bouwjaar 2013).
 * Native east/south metres from the vertex average of the BAG ring (scripts/landmarks/sint-nicolaaslyceum-footprints.json),
 * y above local ground (0.4 m NAP).
 *
 * Read from Gemeente Amsterdam panoramas of 23 March 2022 (CC BY 4.0; bare trees) rectified onto the BAG walls, and the 3DBAG
 * roof planes (CC BY 4.0):
 *  - a double-height ground storey (glass and dark stone to 7.3 m), then rough concrete bands 1.5 m tall on a 3.36 m pitch with
 *    window rows between them, the roof parapet at 22.3 m (north TMX7316010203-002471_pano_0000_000720 region, west, east);
 *  - north: ribbon windows nearly flush with the bands, a narrow pale-framed sash every 2.39 m; the bands break off in steps
 *    round the atrium, a glazed field through which the sloping glass roof and its white trusses show, under a band that falls
 *    from the 25.5 m roof storey to 22.3 m;
 *  - east, west, south: window rows set back 0.9 m, cream wall panels and dark windows between projecting cream sun fins;
 *  - west: ground storey undercut at the north corner (columns, terrace), a dark stone block, the recessed entrance; from the
 *    third band up the storeys run 12 m further south over a rising cream soffit and round columns;
 *  - south-east: the sports-hall wing (two bands, to 15.5 m) floating over round columns, tall glazing and a dark stone base;
 *  - the raised schoolyard deck (3.4 m) in dark stone with a white tube cage; red ST. NICOLAASLYCEUM on the fourth band.
 */
type P2 = [number, number];
type C = Parameters<BuildingTools['add']>[1];
const B = (k: number) => 7.3 + 3.36 * k;                     // band bottoms
const BT = (k: number) => (k === 4 ? 22.3 : B(k) + 1.5);     // band tops
const DECK = 3.4, TERRACE = 1.6, SET_BACK = 0.9;

// ---- plan lines ----
/** The diagonal south edge of the main block (3DBAG 22.3 m roof edge): A west, LB east. */
const LA: P2 = [-15.5, 22.6], LB: P2 = [36.9, 5.8];
const LN: P2 = (() => { const dx = LB[0] - LA[0], dz = LB[1] - LA[1], l = Math.hypot(dx, dz); return [-dz / l, dx / l]; })(); // points south
const sdL = (p: P2) => (p[0] - LA[0]) * LN[0] + (p[1] - LA[1]) * LN[1];
const onL = (x: number): P2 => [x, LA[1] + (x - LA[0]) * (LB[1] - LA[1]) / (LB[0] - LA[0])];
/** The west front (BAG): a point and its eastward normal. */
const WA: P2 = [-19.2, -7.9], WN: P2 = (() => { const dx = 1.6, dz = 27.8, l = Math.hypot(dx, dz); return [dz / l, -dx / l]; })();
const sdW = (p: P2) => (p[0] - WA[0]) * WN[0] + (p[1] - WA[1]) * WN[1];
/** The lower storeys stop this far north of the diagonal west of the hall (w04: their rounded end 23 m along the 34.6 m west front). */
const SETBACK = 12, JOINT_X = 14.5;

// ---- polygon helpers (x, z) ----
function clip(poly: P2[], keep: (p: P2) => number): P2[] {
  const out: P2[] = [];
  for (let i = 0; i < poly.length; i++) {
    const a = poly[i], b = poly[(i + 1) % poly.length], fa = keep(a), fb = keep(b);
    if (fa >= 0) out.push(a);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); out.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); }
  }
  return dedupe(out);
}
function dedupe(p: P2[]): P2[] {
  const o: P2[] = [];
  for (const q of p) if (!o.length || Math.hypot(q[0] - o[o.length - 1][0], q[1] - o[o.length - 1][1]) > 0.05) o.push(q);
  while (o.length > 2 && Math.hypot(o[0][0] - o[o.length - 1][0], o[0][1] - o[o.length - 1][1]) <= 0.05) o.pop();
  return o;
}
const area = (p: P2[]) => p.reduce((s, q, i) => { const r = p[(i + 1) % p.length]; return s + q[0] * r[1] - r[0] * q[1]; }, 0) / 2;
/** Round corners turning more than 25 degrees with radius r (limited by the edges), except where `keepSharp` says. */
function fillet(p: P2[], r: number, keepSharp: (v: P2) => boolean = () => false, seg = 6): P2[] {
  const o: P2[] = [];
  for (let i = 0; i < p.length; i++) {
    const v = p[i], a = p[(i + p.length - 1) % p.length], c = p[(i + 1) % p.length];
    const ua: P2 = [a[0] - v[0], a[1] - v[1]], uc: P2 = [c[0] - v[0], c[1] - v[1]], la = Math.hypot(...ua), lc = Math.hypot(...uc);
    const cos = (ua[0] * uc[0] + ua[1] * uc[1]) / (la * lc), ang = Math.acos(Math.max(-1, Math.min(1, cos)));
    if (keepSharp(v) || Math.PI - ang < 25 * Math.PI / 180 || la < 0.5 || lc < 0.5) { o.push(v); continue; }
    const tl = Math.min(r / Math.tan(ang / 2), la * 0.45, lc * 0.45);
    const p0: P2 = [v[0] + ua[0] / la * tl, v[1] + ua[1] / la * tl], p1: P2 = [v[0] + uc[0] / lc * tl, v[1] + uc[1] / lc * tl];
    for (let k = 0; k <= seg; k++) { // quadratic Bezier through the corner: close to the arc at these radii
      const t = k / seg, w0 = (1 - t) * (1 - t), w1 = 2 * t * (1 - t), w2 = t * t;
      o.push([w0 * p0[0] + w1 * v[0] + w2 * p1[0], w0 * p0[1] + w1 * v[1] + w2 * p1[1]]);
    }
  }
  return dedupe(o);
}
/** Offset every edge inward by `d(edge midpoint, edge)` (0 keeps it on the line), joining neighbours by line intersection. */
function inset(p: P2[], d: (m: P2, i: number) => number): P2[] {
  const s = Math.sign(area(p)) || 1, n = p.length;
  const lines = p.map((a, i) => {
    const b = p[(i + 1) % n], dx = b[0] - a[0], dz = b[1] - a[1], l = Math.hypot(dx, dz);
    const inn: P2 = [-dz / l * s, dx / l * s]; // inward normal for this orientation
    const off = d([(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], i);
    return {a: [a[0] + inn[0] * off, a[1] + inn[1] * off] as P2, dir: [dx / l, dz / l] as P2, inn, off};
  });
  return p.map((_, i) => {
    const L1 = lines[(i + n - 1) % n], L2 = lines[i];
    const v = p[i], d1 = lines[(i + n - 1) % n].off, d2 = L2.off;
    // the vertex moved onto each offset line; where they nearly agree in direction (fillet arcs, a step in offset) or the
    // intersection runs away, take their mean instead of the miter point
    const o1: P2 = [v[0] + L1.inn[0] * d1, v[1] + L1.inn[1] * d1], o2: P2 = [v[0] + L2.inn[0] * d2, v[1] + L2.inn[1] * d2];
    const mean: P2 = [(o1[0] + o2[0]) / 2, (o1[1] + o2[1]) / 2];
    const den = L1.dir[0] * L2.dir[1] - L1.dir[1] * L2.dir[0];
    if (Math.abs(den) < 0.05) return mean;
    const t = ((L2.a[0] - L1.a[0]) * L2.dir[1] - (L2.a[1] - L1.a[1]) * L2.dir[0]) / den;
    const q: P2 = [L1.a[0] + L1.dir[0] * t, L1.a[1] + L1.dir[1] * t];
    return Math.hypot(q[0] - v[0], q[1] - v[1]) > 2.5 * Math.max(d1, d2, 0.05) ? mean : q;
  });
}
/** Outward unit normal of edge i. */
function outward(p: P2[], i: number): P2 {
  const s = Math.sign(area(p)) || 1, a = p[i], b = p[(i + 1) % p.length], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
  return [(b[1] - a[1]) / l * s, -(b[0] - a[0]) / l * s];
}

// ---- geometry ----
function prismGeo(poly: P2[], y0: number, y1: number, top?: (p: P2) => number, bottom?: (p: P2) => number): T.BufferGeometry {
  const shape = new T.Shape(poly.map(([x, z]) => new T.Vector2(x, -z)));
  const g = new T.ExtrudeGeometry(shape, {depth: 1, bevelEnabled: false, steps: 1}).rotateX(-Math.PI / 2);
  const pos = g.getAttribute('position') as T.BufferAttribute;
  for (let i = 0; i < pos.count; i++) {
    const x = pos.getX(i), z = pos.getZ(i), up = pos.getY(i) > 0.5;
    pos.setY(i, up ? (top ? top([x, z]) : y1) : (bottom ? bottom([x, z]) : y0));
  }
  g.clearGroups();
  const ng = g.index ? g.toNonIndexed() : g;
  ng.computeVertexNormals();
  return ng;
}
const prism = (b: BuildingTools, poly: P2[], y0: number, y1: number, c: string, top?: (p: P2) => number, bottom?: (p: P2) => number) =>
  b.add(prismGeo(poly, y0, y1, top, bottom), c as never);
function boxAt(b: BuildingTools, p: P2, y0: number, y1: number, w: number, d: number, angle: number, c: string) {
  const g = new T.BoxGeometry(w, y1 - y0, d).rotateY(angle);
  b.add(g, c as never, p[0], (y0 + y1) / 2, p[1]);
}
function column(b: BuildingTools, p: P2, y0: number, y1: number, r = 0.3) {
  b.add(new T.CylinderGeometry(r, r, y1 - y0, 10), 'concrete' as never, p[0], (y0 + y1) / 2, p[1]);
}


/** Edge i of a plan as a wall seen from outside, `d` inside the edge line. */
function edgeFront(b: BuildingTools, p: P2[], i: number): Front {
  const a = p[i], c = p[(i + 1) % p.length], n = outward(p, i), t: P2 = [c[0] - a[0], c[1] - a[1]];
  return -t[1] * n[0] + t[0] * n[1] > 0 ? new Front(b, a, c) : new Front(b, c, a);
}

export function buildSintNicolaaslyceum(_w: number, _d: number, b: BuildingTools & {mark?: (n: string) => void}) {
  setSink(0);
  // BAG ring (sint-nicolaaslyceum-footprints.json), the outline of the whole pand including the deck
  const RING: P2[] = [[29.5, -20.2], [-14.3, -17.8], [-16.7, -17.6], [-17.5, -17.5], [-18.3, -17.0], [-18.9, -16.5], [-19.3, -15.9], [-19.5, -15.4], [-19.6, -14.9], [-19.6, -14.4], [-17.6, 19.9], [-17.4, 20.8], [-17.1, 21.5], [-16.6, 22.0], [-15.9, 22.4], [-15.2, 22.7], [-14.8, 22.8], [-16.2, 30.1], [-17.0, 30.0], [-16.8, 34.7], [24.2, 42.9], [27.0, 42.8], [29.1, 32.1], [43.3, 28.9], [40.4, 16.2], [38.5, 8.3], [32.5, -17.9], [32.3, -18.6], [32.0, -19.0], [31.7, -19.3], [31.1, -19.8], [30.5, -20.1], [30.0, -20.2]];
  // the north front: t from its east end, N1..N0 the run between the rounded corners
  const NA: P2 = [29.5, -20.2], NE: P2 = [-14.3, -17.8], north = new Front(b, NA, NE), N0 = 1.0, N1 = north.len - 1.0, IN = 1.0;
  const onN = (p: P2) => Math.abs((p[0] - NA[0]) * (NE[1] - NA[1]) - (p[1] - NA[1]) * (NE[0] - NA[0])) / north.len < 0.06;
  /** A plan with its north edge moved in: the north front is drawn as its own slabs and glass. */
  const cutN = (plan: P2[]): P2[] => plan.flatMap((p, i) => {
    const q = plan[(i + 1) % plan.length]; if (!onN(p) || !onN(q) || Math.abs(p[0] - q[0]) < 1.5) { const o = plan[(i + plan.length - 1) % plan.length]; return onN(p) && onN(o) && Math.abs(p[0] - o[0]) > 1.5 && Math.abs(p[0] - NE[0]) > 0.3 ? [] : [p]; }
    const t = (v: P2) => Math.hypot(v[0] - NA[0], v[1] - NA[1]), east = t(p) < 0.3, west = t(q) > north.len - 0.3;
    return [...(east ? [p, north.at(N0), north.at(N0, -IN)] : [north.at(t(p), -IN)]), ...(west ? [north.at(N1, -IN), north.at(N1)] : [north.at(t(q), -IN)])] as P2[];
  });

  // ---- plans ----
  const S: P2 = [43.3, 28.9], ed: P2 = (() => { const l = Math.hypot(10.8, 46.8); return [-10.8 / l, -46.8 / l]; })(), sE = (p: P2) => (p[0] - S[0]) * ed[0] + (p[1] - S[1]) * ed[1];
  const U = fillet(clip(RING, p => -sdL(p)), 3.5), isJoint = (m: P2) => Math.abs(m[0] - JOINT_X) < 0.05, onLine = (m: P2) => Math.abs(sdL(m)) < 0.3;
  const UW = fillet(clip(clip(U, p => JOINT_X - p[0]), p => -(sdL(p) + SETBACK)), 3.5, v => Math.abs(v[0] - JOINT_X) < 0.05), UE = clip(clip(RING, p => -sdL(p)), p => p[0] - JOINT_X); // its south-east corner runs on into the hall
  const Hraw: P2[] = [onL(15.9), [37.85, 5.49], [38.5, 8.3], [40.4, 16.2], [41.1, 19.5], [38.4, 19.0], [29.9, 17.2], [14.8, 14.1]];
  const H = fillet(Hraw, 3.0, v => Math.abs(sdL(v)) < 0.3), H0 = fillet(clip(Hraw, p => sE(p) - 18.7), 3.0, v => Math.abs(sdL(v)) < 0.3);
  const PE = clip(clip(U, p => (p[0] - 16.0) * 0.9505 + (p[1] + 19.4) * 0.3104), p => 2.5 - p[1]);
  const band = (plan: P2[], k: number) => prism(b, cutN(plan), B(k), BT(k), 'concrete');

  // ---- set-back window rows ----
  /** Windows [from, to] per front: west from its north corner, east from its south corner, in metres. */
  const WEST: [number, number][][] = [
    [[2.4, 4.1], [5.3, 6.4], [8.4, 9.7], [12.7, 14.8], [17.4, 21.4]], [[3.3, 4.8], [5.8, 7.1], [8.1, 9.3], [12.6, 14.7], [17.4, 21.6]],
    [[3.1, 5.3], [6.3, 7.1], [8.8, 9.7], [12.6, 14.7], [17.4, 21.8], [22.6, 26.6], [27.2, 30.4], [31.0, 34.2]], [[1.0, 2.4], [3.5, 4.1], [5.0, 6.3], [8.1, 9.6], [12.7, 14.6], [17.4, 21.2], [22.0, 26.6], [27.2, 30.6], [31.2, 34.2]]];
  const EAST: [number, number][][] = [
    [[20.0, 29.3], [32.5, 34.1], [36.9, 38.1], [39.4, 41.0], [41.3, 43.9], [45.4, 47.0]], [[13.0, 18.0], [18.4, 23.0], [23.5, 29.2], [32.4, 34.0], [36.9, 38.2], [39.4, 40.9], [42.4, 44.2], [45.6, 47.0]],
    [[25.6, 29.0], [32.8, 34.2], [36.9, 38.5], [39.6, 40.4], [40.8, 42.9], [44.7, 45.8]], [[26.0, 29.2], [32.4, 34.0], [36.9, 38.6], [39.6, 41.1], [42.4, 43.6], [45.0, 46.6]], [[32.3, 34.0], [36.8, 38.2], [39.5, 41.6], [43.2, 44.3], [45.6, 46.8]]];
  const row = (plan0: P2[], y0: number, y1: number, r: number, skip: (m: P2) => boolean = () => false) => {
    const plan = cutN(plan0), off = (m: P2) => (isJoint(m) || skip(m) || north.at(0, 0) && nearN(m) ? 0 : 1);
    prism(b, inset(plan, m => off(m) * (SET_BACK + 0.95)), y0, y1, 'ochre');
    const q = inset(plan, m => off(m) * SET_BACK);
    plan.forEach((a, i) => {
      const c = plan[(i + 1) % plan.length], m: P2 = [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2]; if (!off(m)) return;
      const f = edgeFront(b, q, i), L = f.len; if (L < 0.05) return;
      if (Math.hypot(c[0] - a[0], c[1] - a[1]) < 2.5) { f.patch(0, L, y0, y1, 0, m[0] < -13 && m[0] > -14 && m[1] < -14 ? 'ochre' : 'glass'); if (i % 2) f.box(-0.03, 0.03, y0, y1, 0, 0.06, 'bronze'); return; }
      const n = outward(plan, i), west = n[0] < -0.9, east = n[0] > 0.9, s0 = west ? f.at(0)[1] + 17.7 : east ? sE(f.at(0)) : 0;
      const list = west ? WEST[Math.min(r, 3)] : east ? EAST[r] : Array.from({length: Math.ceil(L / 3.6)}, (_, k) => [k * 3.6 + 0.5 + (r % 2) * 0.5, k * 3.6 + 2.7 + (r % 2) * 0.3] as [number, number]);
      const holes: Hole[] = list.map(([u, v]) => [Math.max(0.12, u - s0), Math.min(L - 0.12, v - s0)]).filter(([u, v]) => v - u > 0.6).map(([u, v]) => ({t: (u + v) / 2, w: v - u, y0: y0 + 0.06, y1: y1 - 0.1}));
      f.wall(rect(0, L, y0, y1), holes, 'ochre', 0, 0.16);
      for (const h of holes) {
        f.glaze(h, {lights: 1, bar: 0.07, frame: 'bronze', depth: 0.16});
        const e = h.t + h.w / 2 - 0.42; if (h.w > 1.2) f.slab(rect(e - 0.3, e + 0.3, h.y0 + 0.07, h.y1 - 0.07), -0.16, -0.05, 'white', [rect(e - 0.21, e + 0.21, h.y0 + 0.17, h.y1 - 0.17)]);
        if (h.w > 3) for (let t = h.t - h.w / 2 + 1.9; t < e - 0.8; t += 2.0) f.box(t - 0.04, t + 0.04, h.y0, h.y1, -0.16, -0.05, 'bronze');
      }
      // sun fins, irregular along the front and different on every storey
      let k = r * 3; for (let t = 0.55 + (r % 3) * 0.5; t < L - 0.2; k++) { f.box(t - 0.045, t + 0.045, y0, y1, 0, SET_BACK - 0.06, 'ochre'); t += [0.95, 2.6, 1.9, 1.35, 2.9, 0.75, 2.2][k % 7]; }
    });
  };
  const nearN = (m: P2) => { const d = ((m[0] - NA[0]) * (NE[1] - NA[1]) - (m[1] - NA[1]) * (NE[0] - NA[0])) / north.len; return Math.abs(d) < IN + 0.1 && m[0] < 28.6 && m[0] > -13.4; };
  const hallLine = (m: P2) => onLine(m) && m[0] > 15.5;
  for (const k of [0, 1]) {
    band(UW, k); band(UE, k); band(k ? H : H0, k);
    row(UW, BT(k), B(k + 1), k); row(UE, BT(k), B(k + 1), k, hallLine); row(k ? H : H0, BT(k), B(k + 1), k, onLine);
  }
  band(H, 2);
  const U2 = fillet(clip(RING, p => -sdL(p)), 3.5, v => v[0] > 35); // the third band still runs on into the hall's
  for (const k of [2, 3, 4]) { band(k === 2 ? U2 : U, k); if (k < 4) row(U, BT(k), B(k + 1), k); }
  const atriumSide = (m: P2) => Math.abs((m[0] - 16.0) * 0.9505 + (m[1] + 19.4) * 0.3104) < 0.1;
  row(PE, BT(4), 24.0, 4, atriumSide); prism(b, cutN(PE), 24.0, 25.5, 'concrete');
  b.mark?.('main');

  // ---- north front ----
  {
    const f = north, P0 = 4.45, PITCH = 2.386, top: P2[] = [[N0, 24.0], [13.7, 24.0], [26.1, 20.74], [N1, 20.74]], gap: [number, number][] = [[0, 0], [5.9, 18.2], [10.65, 18.2], [10.65, 25.5]];
    f.face([[N0, 1.75], [N1, 1.75], ...[...top].reverse()], [], -0.18, 'glass');
    f.slab(rect(N0, N1, 0, 1.75), -IN, 0.02, 'stone'); f.box(N0, N1, 1.75, 1.85, -0.18, 0.04, 'ochre');
    f.slab(rect(N0, N1, B(0), BT(0)), -IN, 0, 'concrete');
    for (const k of [1, 2, 3]) { f.slab(rect(N0, gap[k][0], B(k), BT(k)), -IN, 0, 'concrete'); f.slab(rect(gap[k][1], N1, B(k), BT(k)), -IN, 0, 'concrete'); }
    f.slab(rect(N0, 13.7, B(4), BT(4)), -IN, 0, 'concrete');
    f.slab([[26.1, 20.74], [N1, 20.74], [N1, 22.3], [26.5, 22.3], [13.7, 25.5], [N0, 25.5], [N0, 24.0], [13.7, 24.0]], -IN, 0, 'concrete');
    // panel joints of the cladding
    for (const [k, a, c] of [[0, N0, N1], [1, 18.2, N1], [2, 18.2, N1], [3, 25.5, N1], [4, 27, N1], [4, N0, 13.7], [3, N0, 10.65], [2, N0, 10.65]] as [number, number, number][]) for (let t = a + 2.4; t < c - 0.5; t += 2.386) f.box(t - 0.02, t + 0.02, B(k), BT(k) - (k === 4 ? 0.02 : 0), -0.02, 0.036, 'stone');
    const bars = (t: number, y0: number, y1: number) => f.box(t - 0.04, t + 0.04, y0, y1, -0.18, -0.02, 'bronze');
    const sash = (t: number, y0: number, y1: number) => { f.slab(rect(t - 0.29, t + 0.29, y0, y1), -0.18, -0.02, 'white', [rect(t - 0.19, t + 0.19, y0 + 0.11, y1 - 0.11)]); };
    // ribbon rows: a narrow sash at every module, plain mullions inside the atrium
    const rows: [number, number, [number, number]][] = [[BT(0), B(1), [5.9, 18.4]], [BT(1), B(2), [5.9, 18.4]], [BT(2), B(3), [10.65, 25.4]], [BT(3), B(4), [10.65, 25.4]], [BT(4), 24.0, [13.7, 60]]];
    for (let i = 0; P0 + i * PITCH < N1 - 0.4; i++) {
      const t = P0 + i * PITCH;
      for (const [y0, y1, [g0, g1]] of rows) if (t < g0 || (t > g1 + 0.5 && y1 < 23)) sash(t, y0 + 0.02, y1 - 0.02);
      // ground storey: two tiers of glass
      for (const s of [-0.33, 0.33]) bars(t + s, 1.85, B(0)); if (i % 4 !== 3) sash(t, 5.75, B(0) - 0.02); if (i === 0 || i === 13) sash(t - 1.2, 2.8, 4.3);
      // atrium mullions run from step to step
      const inA = t > 5.9 && t < 25.4; if (!inA) continue;
      const lo = t < 18.4 ? BT(0) : BT(2), hi = t < 10.65 ? B(2) : t < 13.7 ? B(4) : 24.0 - (t + 0.33 - 13.7) * 3.26 / 12.4;
      for (const s of [-0.33, 0.33]) bars(Math.abs(t + s - 13.7) < 0.1 ? 13.78 : t + s, lo, hi);
    }
    f.box(N0, N1, 4.76, 4.86, -0.18, -0.05, 'ochre');
    for (const [y, a, c] of [[B(1), 5.9, 18.4], [B(2), 5.9, 18.4], [B(3), 10.65, 25.5], [B(4), 10.65, 25.9], [BT(2), 18.4, 25.5], [BT(0), 5.9, 18.4]]) f.box(a, c, y - 0.05, y + 0.05, -0.18, -0.04, 'ochre');
    // Through the glass: the light glass roof falling west, its trusses, the gallery edges and a column. The kit's glass is opaque,
    // so they stand just in front of the pane, behind the mullions.
    f.face([[17.0, 22.2], [16.2, 21.7], [22.4, BT(2) + 0.06], [25.3, BT(2) + 0.06], [25.3, 20.2], [20.6, 21.7]].reverse() as P2[], [], -0.14, 'canopyGlass');
    const beam = (p: P2, q: P2, w: number, c: C = 'ochre', o = -0.06) => { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), nx = -(q[1] - p[1]) / l * w / 2, ny = (q[0] - p[0]) / l * w / 2; const r: P2[] = [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]]; f.face(r, [], o, c); };
    beam([14.0, 22.6], [21.6, 15.75], 0.7); beam([10.9, 18.7], [18.2, 14.4], 0.5); beam([6.4, 12.3], [16.6, 10.9], 0.45); beam([10.9, 13.9], [18.2, 11.2], 0.3);
    const u0: P2 = [16.6, 21.8], u1: P2 = [25.2, 16.6], v0: P2 = [19.2, 22.0], v1: P2 = [25.2, 18.6], at = (p: P2, q: P2, k: number): P2 => [p[0] + (q[0] - p[0]) * k, p[1] + (q[1] - p[1]) * k];
    beam(u0, u1, 0.26); beam(v0, v1, 0.26); for (let k = 0; k < 7; k++) { beam(at(u0, u1, k / 7), at(v0, v1, (k + 0.5) / 7), 0.12, 'ochre', -0.1); beam(at(v0, v1, (k + 0.5) / 7), at(u0, u1, (k + 1) / 7), 0.12, 'ochre', -0.1); }
    for (const [p, q] of [[[21.0, 18.9], [23.0, 15.7]], [[23.0, 17.7], [25.2, 15.8]], [[22.2, 15.75], [25.2, 17.4]]] as [P2, P2][]) beam(p, q, 0.14, 'ochre', -0.1);
    beam([12.75, BT(0)], [12.75, 20.6], 0.4, 'concrete', -0.1);
  }
  b.mark?.('north');

  // ---- cantilever over the deck: the rising cream soffit (aula tribune) and its columns ----
  const O = clip(clip(clip(U, p => JOINT_X - 0.05 - p[0]), p => sdL(p) + SETBACK - 0.05), p => Math.min(sdW(p) - 0.9, 1));
  const OL = clip(O, p => -0.07 - sdL(p));
  const soffit = (p: P2) => B(0) + 0.1 + (B(2) - 0.12 - B(0)) * Math.min(1, Math.max(0, (sdL(p) + SETBACK) / SETBACK));
  prism(b, inset(OL, () => 0.07), 0, B(2) + 0.3, 'ochre', undefined, p => Math.min(B(2) - 0.05, soffit(p)));
  const westAt = (z: number, d: number): P2 => [WA[0] + (z - WA[1]) * 1.6 / 27.8 + d, z];
  for (let x = -6; x <= 12.5; x += 6.1) { const q = onL(x); column(b, [q[0] - LN[0] * 1.4, q[1] - LN[1] * 1.4], DECK, soffit([q[0] - LN[0] * 1.4, q[1] - LN[1] * 1.4]) + 0.3, 0.36); }
  for (const z of [11.6, 15.6]) { const q = westAt(z, 1.5); column(b, q, DECK, soffit(q) + 0.3, 0.42); }

  // ---- roof: the plant box at the north-west, the atrium's glass roof ----
  prism(b, fillet([[-17.6, -14.4], [-6.2, -16.7], [-5.1, -9.0], [-10.2, -3.1], [-8.9, 2.2], [-16.8, 6.4]], 2.0), BT(4) - 0.1, 25.3, 'ochre');
  const slope = (x: number) => 22.2 + 3.2 * Math.min(1, Math.max(0, (x - 3.0) / 13.0));
  prism(b, [[3.1, -17.65], [16.0, -18.4], [13.2, -10.7], [9.6, 0.2], [8.9, 2.5], [4.0, 2.7], [4.1, -2.3], [3.0, -10.8]], 14, 0, 'canopyGlass', p => slope(p[0]));
  for (let z = -17.2; z < 2; z += 2.35) { const x1 = z < -10.7 ? 15.9 - (z + 18.4) * 0.36 : 13.2 - (z + 10.7) * 0.33; roof(b, [[3.7, slope(3.7) + 0.06, z], [x1, slope(x1) + 0.06, z], [x1, slope(x1) + 0.06, z + 0.16], [3.7, slope(3.7) + 0.06, z + 0.16]], 'ochre'); }
  b.mark?.('roof');

  // ---- ground storey -----------------------------------------------------------------------------------------------------------------
  // dark stone base, glass above it; the west side stands back behind the porch, the stone block and the entrance
  const baseE = cutN(UE), baseW = cutN(UW);
  prism(b, baseE, 0, 1.85, 'stone'); prism(b, baseW, 0, TERRACE, 'stone'); prism(b, H, 0, DECK, 'stone');
  prism(b, inset(baseE, m => (isJoint(m) || nearN(m) ? 0 : 0.35)), 1.85, B(0), 'glass'); prism(b, inset(H0, m => (onLine(m) ? 0 : 0.35)), DECK, B(0), 'glass');
  prism(b, inset(clip(baseW, p => sdW(p) - 2.65), m => (isJoint(m) || nearN(m) ? 0 : 0.35)), TERRACE, B(0), 'glass');
  for (const pl of [UW, H0]) prism(b, inset(pl === UW ? baseW : pl, m => (isJoint(m) || nearN(m) || onLine(m) ? 0 : 0.14)), B(0) - 0.07, B(0) + 0.05, 'ochre');
  {
    // east front, s from the south corner of the plot
    const a: P2 = [38.5, 8.3], e: P2 = [32.5, -17.9], f = new Front(b, a, e), s0 = sE(a), x = (s: number) => s - s0;
    f.slab(rect(x(29.5), x(39.8), 1.85, B(0)), -0.35, -0.03, 'stone'); f.slab(rect(2.9, x(29.5), 1.85, DECK), -0.35, -0.03, 'stone');
    f.box(x(26.3), x(33.3), 0.1, 2.75, -0.03, 0.05, 'dark'); for (let y = 0.35; y < 2.7; y += 0.3) f.box(x(26.3), x(33.3), y, y + 0.05, 0.05, 0.09, 'stone'); // ribbed garage door
    for (const [u, v] of [[32.7, 34.5], [38.0, 39.25]]) f.box(x(u), x(v), u < 35 ? DECK : 2.0, B(0) - 0.09, -0.03, 0.06, 'ochre');
    for (const [u, v, lo, mid] of [[21.6, 29.5, DECK, 6.0], [39.8, 47.5, 1.85, 4.8]]) {
      f.box(x(u), x(v), mid - 0.05, mid + 0.05, -0.35, -0.24, 'ochre'); f.box(x(u), x(v), lo, lo + 0.08, -0.35, -0.2, 'ochre');
      for (let s = u, i = 0; s <= v; s += (v - u) / 5, i++) { f.box(x(s) - 0.05, x(s) + 0.05, lo, B(0), -0.35, -0.2, 'bronze'); if (i > 2 - (lo > 2 ? 0 : 1) && i < 5) { const t = x(s) + 0.38, y = lo > 2 ? 4.4 : 2.9; f.slab(rect(t - 0.29, t + 0.29, y, y + 1.5), -0.35, -0.22, 'white', [rect(t - 0.19, t + 0.19, y + 0.11, y + 1.39)]); } }
    }
  }
  {
    // under the hall wing: tall glazing on the deck, white doors, columns, cream soffit; garage doors in the stone base
    const G = inset(H, m => (onLine(m) ? 0 : 3.1)); prism(b, G, DECK, B(1), 'glass'); prism(b, inset(H, m => (onLine(m) ? 0 : 0.2)), B(1) - 0.1, B(1) + 0.05, 'ochre');
    G.forEach((p, i) => {
      const q = G[(i + 1) % G.length], m: P2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; if (onLine(m)) return;
      const f = edgeFront(b, G, i), L = f.len, long = L > 4;
      for (let t = long ? 0.1 : 0, k = 0; t < L; t += 2.2, k++) f.box(t - 0.05, t + 0.05, DECK, B(1), 0, 0.12, k % 2 ? 'ochre' : 'bronze');
      if (L > 0.2) f.box(0, L, 6.2, 6.3, 0, 0.08, 'ochre');
      if (outward(G, i)[0] > 0.8 && long) for (const t of [2.88, 3.92]) f.slab(rect(t - 0.5, t + 0.5, DECK, DECK + 2.4), 0, 0.1, 'white', [rect(t - 0.38, t + 0.38, DECK + 0.2, DECK + 2.26)]);
    });
    const E = (s: number, d: number): P2 => [S[0] + ed[0] * s - 0.9744 * d, S[1] + ed[1] * s + 0.2249 * d];
    column(b, E(15.4, 1.5), DECK, B(1), 0.38); column(b, E(12.9, 7.2), DECK, B(1), 0.38);
    const f = new Front(b, [40.4, 16.2], [38.5, 8.3]);
    f.box(0.7, 3.9, 0.15, 2.5, 0, 0.05, 'dark'); for (let y = 0.4; y < 2.4; y += 0.28) f.box(0.7, 3.9, y, y + 0.06, 0.05, 0.08, 'stone'); f.box(4.4, 7.0, 0.15, 2.5, 0, 0.05, 'dark');
  }
  {
    // west front, t from the north corner
    const f = new Front(b, westAt(-17.7, 0), westAt(19.9, 0)), rail = (t0: number, t1: number, y: number, o: number) => { f.box(t0, t1, y + 1.1, y + 1.17, o - 0.05, o, 'ochre'); f.box(t0, t1, y + 0.12, y + 0.17, o - 0.05, o, 'ochre'); for (let t = t0; t <= t1 + 0.01; t += (t1 - t0) / Math.round((t1 - t0) / 1.2)) f.box(t - 0.03, t + 0.03, y, y + 1.17, o - 0.05, o, 'ochre'); };
    prism(b, [westAt(-11.15, 0.03), westAt(-0.1, 0.03), westAt(-0.1, 3.2), westAt(-11.15, 3.2)], TERRACE, B(0), 'stone');
    f.box(7.65, 8.85, 2.0, B(0) - 0.09, -0.03, 0.04, 'ochre');
    prism(b, [westAt(-16.2, 0.1), westAt(-11.15, 0.1), westAt(-11.15, 3.1), westAt(-16.2, 3.1)], 4.3, 4.72, 'concrete'); rail(1.7, 6.5, 4.72, -0.15);
    for (const z of [-16.4, -11.6]) column(b, westAt(z, 0.75), TERRACE, B(0), 0.36); column(b, westAt(3.7, 1.0), TERRACE, B(0), 0.36);
    rail(3.4, 24.9, TERRACE, 0.06);
    // recessed entrance: bronze frame, white doors
    const g = new Front(b, westAt(-0.1, 3.0), westAt(4.0, 3.0));
    for (let t = 0.1; t < g.len; t += 0.95) g.box(t - 0.04, t + 0.04, TERRACE, B(0), 0, 0.1, 'bronze'); g.box(0, g.len, 4.0, 4.1, 0, 0.1, 'ochre');
    for (const t of [0.75, 1.7]) g.slab(rect(t - 0.44, t + 0.44, TERRACE, TERRACE + 2.25), 0, 0.14, 'white', [rect(t - 0.32, t + 0.32, TERRACE + 0.2, TERRACE + 2.13)]);
    // stair up to the deck, the deck under the cantilever, the glazed bicycle store below it
    prism(b, clip(clip(U, p => sdL(p) + SETBACK - 0.2), p => JOINT_X + 1.5 - p[0]), 0, TERRACE - 0.02, 'stone');
    const land = clip(clip(U, p => sdL(p) + SETBACK - 0.2), p => JOINT_X + 1.5 - p[0]);
    prism(b, clip(land, p => sdW(p) - 2.6), TERRACE - 0.05, DECK, 'stone'); prism(b, clip(clip(land, p => 2.6 - sdW(p)), p => p[1] - 10.2), TERRACE - 0.05, DECK, 'stone');
    for (let i = 0; i < 9; i++) f.box(24.3 + i * 0.4, i < 8 ? 24.7 + i * 0.4 : 27.95, TERRACE, TERRACE + (i + 1) * 0.2 - 0.01, -2.62, -0.02, 'concrete');
    rail(28.0, 36.2, DECK, -0.1);
    const store: Hole = {t: 31.7, w: 5.6, y0: 0.5, y1: 2.9}; f.slab(rect(28.1, 37.4, 0, DECK - 0.02), -0.02, 0.32, 'stone', [outline(store)]); f.glaze(store, {lights: 5, bar: 0.08, frame: 'bronze', depth: 0.2}, 0.32);
    f.slab(rect(35.0, 36.9, 0.15, 2.7), 0.32, 0.42, 'white', [rect(35.12, 35.88, 0.35, 2.56), rect(36.02, 36.78, 0.35, 2.56)]);
    strokeLetters(f, 'ST NICOLAASLYCEUM', 5.9, B(3) + 0.82, 0.14, 1.2, 'red', 11.2, 0.075); f.box(1.72, 1.92, B(3) + 0.18, B(3) + 0.38, 0.05, 0.14, 'red');
  }
  b.mark?.('ground');

  // ---- the raised schoolyard deck and its cage ----
  const D: P2[] = [onL(-14.6), onL(15.9), [14.8, 14.1], [29.9, 17.2], [31.0, 23.5], [26.8, 41.8], [-16.9, 31.5], [-17.0, 30.0], [-16.2, 30.1], [-14.8, 22.8]];
  prism(b, D, 0, DECK - 0.005, 'stone');
  const edges: [P2, P2, number][] = [[[29.9, 17.2], [31.0, 23.5], 1.1], [[31.0, 23.5], [26.8, 41.8], 4.0], [[26.8, 41.8], [-16.9, 31.5], 4.0], [[-16.9, 31.5], [-17.0, 30.0], 1.1], [[-17.0, 30.0], [-16.2, 30.1], 1.1], [[-16.2, 30.1], [-14.8, 22.8], 1.1]];
  for (const [a, c, h] of edges) {
    const len = Math.hypot(c[0] - a[0], c[1] - a[1]), dir: P2 = [(c[0] - a[0]) / len, (c[1] - a[1]) / len];
    const inn: P2 = [-dir[1], dir[0]], ang = Math.atan2(-dir[1], dir[0]);
    const at = (t: number): P2 => [a[0] + dir[0] * t + inn[0] * 0.25, a[1] + dir[1] * t + inn[1] * 0.25];
    const n = Math.max(1, Math.round(len / 3));
    for (let k = 0; k <= n; k++) boxAt(b, at(len * k / n), 3.4, 3.4 + h, 0.09, 0.09, 0, 'ochre');
    for (const y of h > 2 ? [3.4 + 1.0, 3.4 + h - 0.09] : [3.4 + h - 0.06]) {
      const mid = at(len / 2);
      boxAt(b, mid, y, y + 0.06, len - 0.1, 0.06, ang, 'ochre');
    }
  }
  b.mark?.('deck');


  // seating steps up to the deck in the south-east corner the 3DBAG leaves without a roof (w05)
  {
    const C: P2[] = [[31.0, 23.5], [29.1, 32.1], [43.3, 28.9], [41.1, 19.5], [38.4, 19.0], [29.9, 17.2]];
    const a: P2 = [29.9, 17.2], c: P2 = [31.0, 23.5], l = Math.hypot(c[0] - a[0], c[1] - a[1]), en: P2 = [(c[1] - a[1]) / l, -(c[0] - a[0]) / l]; // east of the deck edge
    const dist = (q: P2) => (q[0] - a[0]) * en[0] + (q[1] - a[1]) * en[1];
    for (let k = 0; k < 6; k++) {
      const band = clip(clip(C, q => dist(q) - k * 1.5), q => (k + 1) * 1.5 - dist(q) + (k === 5 ? 99 : 0));
      if (band.length >= 3) prism(b, band, 0, 3.4 * (6 - k) / 6 - 0.02, 'concrete');
    }
  }
  // the deck's east wall: red lettering (w06)
  {
    const f = frameFromBearing([26.8, 41.8], 102.9);
    letters(b, f, 'ST. NICOLAASLYCEUM', 5.2, 1.2, 0, 0.061, 0.08, 'red', 0.114);
  }
  b.mark?.('details');
}
