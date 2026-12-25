/**
 * Moco Museum: Villa Alsberg, Honthorststraat 20 (Ed. Cuypers, 1904-1905; BAG 0363100012157619).
 *
 * A brown brick villa on a rough stone basement, sandstone crosses in every window, a half-timbered top floor, steep slate roofs with five
 * gables, a carved stone porch, a round bay with a balcony and a glazed garden room. Plan: BAG outline; roof planes: 3DBAG LoD2.2 (all pitched
 * at 45 degrees, apex 18.6 m, rear and side gables as measured there). Fronts read from Gemeente Amsterdam panoramas (CC BY 4.0):
 * b_20250115_1006_Track16_Sphere_00005, _00007, _00010 (porch side), recording_2025-09-29_08-09-56_00757, _00758, _00760 (garden room side),
 * b_20241211_0838_Track09_Sphere_00051, _00053, _00054, _00060 (chimney side, loggia, rear corner). The rear front (+z) is only seen at a
 * sharp angle: its windows follow the storeys and gables, not a frontal photo.
 *
 * Native metres: the porch faces -z, the garden room +x, the loggia -x; y up from the pavement.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {Bow, Front, outline, rect, round, type Col, type Hole, type P2} from './masonry-front-kit';

const PLINTH = 2.15, TIMBER = 9.9, APEX = 18.6;

/** One wall: windows are booked first, then the wall is cut and everything drawn. */
class Wall {
  readonly holes: Hole[] = [];
  private readonly later: (() => void)[] = [];
  constructor(readonly f: Front, readonly o = 0) {}
  private light(h: Hole, bars: [number, number], frame: Col, d: number, cut = true) {
    if (cut) this.holes.push(h);
    this.later.push(() => {
      const z = this.o - d, w = 0.07, a = h.t - h.w / 2, inner: Hole = {...h, w: h.w - 2 * w, y0: h.y0 + w, y1: h.y1 - w, rise: h.rise ? Math.max(0.05, h.rise - w * 0.6) : 0};
      this.f.face(outline(h), [], z, 'glass'); this.f.face(outline(h), [outline(inner)], z + 0.08, frame); this.f.rim(outline(inner), z, z + 0.08, frame, true);
      for (let i = 1; i < bars[0]; i++) this.f.patch(a + h.w * i / bars[0] - 0.022, a + h.w * i / bars[0] + 0.022, h.y0 + w, h.y1 - w - (h.rise ?? 0) * 0.35, z + 0.05, frame);
      for (let i = 1; i < bars[1]; i++) { const y = h.y0 + (h.y1 - h.y0) * i / bars[1]; this.f.patch(a + w, a + h.w - w, y - 0.022, y + 0.022, z + 0.055, frame); }
    });
  }
  /** Lights side by side between stone (or timber) mullions; a second row [y2, y3] of small-paned lights over a transom. */
  win(t0: number, t1: number, n: number, y0: number, y1: number, upper?: [number, number], c: Col = 'ochre', sill = true, d = 0.2, plain = false) {
    const m = 0.16, w = (t1 - t0 - m * (n - 1)) / n, o = this.o, top = upper ? upper[1] : y1; this.holes.push({t: (t0 + t1) / 2, w: t1 - t0, y0, y1: top});
    for (let i = 0; i < n; i++) { const t = t0 + w / 2 + i * (w + m); this.light({t, w, y0, y1}, upper || plain ? [1, 1] : [2, 3], 'frame', d, false); if (upper) this.light({t, w, y0: upper[0], y1: upper[1]}, [2, 3], 'frame', d, false); }
    this.later.push(() => {
      const f = this.f, out = o + 0.06;
      for (let i = 1; i < n; i++) f.box(t0 + i * (w + m) - m, t0 + i * (w + m), y0, top, o - d, out, c);
      if (upper) { f.box(t0, t1, y1, upper[0], o - d, out + 0.012, c); for (const [u, v] of [[t0 - 0.24, t0 - 0.13], [t1 + 0.13, t1 + 0.24]]) f.box(u, v, y1, upper[0], o, out, c); }
      f.box(t0 - 0.26, t1 + 0.26, top, top + 0.26, o, out + 0.01, c); if (sill) f.box(t0 - 0.2, t1 + 0.2, y0 - 0.16, y0, o, o + 0.13, c);
      for (const [u, v] of [[t0 - 0.13, t0], [t1, t1 + 0.13]]) f.box(u, v, y0, top, o, out, c);
    });
  }
  /** One window alone, framed in timber. */
  sash(h: Hole, bars: [number, number], c: Col = 'red', d = 0.14) { this.light(h, bars, 'frame', d); this.later.push(() => this.f.surround(h, c, 0.1, 0.07, this.o)); }
  basement(t0: number, t1: number, y0 = 0.6, y1 = 1.68) { const h: Hole = {t: (t0 + t1) / 2, w: t1 - t0, y0, y1}; this.light(h, [2, 3], 'frame', 0.2); this.later.push(() => this.f.box(t0 - 0.15, t1 + 0.15, y1, y1 + 0.2, this.o, this.o + 0.06, 'ochre')); }
  add(fn: () => void) { this.later.push(fn); }
  /** Stone basement, brick storeys and (above TIMBER) plaster, cut by every booked opening. `top` is the outline over y = TIMBER. */
  build(t0: number, t1: number, top: P2[] | null, brickTop = TIMBER, base = 0) {
    const f = this.f, o = this.o, part = (ring: P2[], y0: number, y1: number, c: Col, depth: number) => f.wall(ring, this.holes.filter(h => h.y0 >= y0 && h.y1 <= y1 && h.t > t0 && h.t < t1), c, o, depth);
    if (base < PLINTH) part(rect(t0, t1, base, PLINTH), base, PLINTH, 'concrete', 0.2); part(rect(t0, t1, Math.max(base, PLINTH), brickTop), Math.max(base, PLINTH), brickTop, 'brick', 0.2);
    if (top) part([[t0, brickTop], [t1, brickTop], ...top], brickTop, 99, 'stone', 0.14);
    this.draw();
  }
  /** The booked windows alone, on a wall cut elsewhere. */
  draw() { this.later.forEach(d => d()); }
}

export function buildMocoMuseum(b: BuildingTools) {
  // t is -x on fronts facing -z, x on +z, -z on +x, z on -x
  const N = (z: number) => new Front(b, [0, z], [-1, z]), S = (z: number) => new Front(b, [0, z], [1, z]), E = (x: number) => new Front(b, [x, 0], [x, -1]), W = (x: number) => new Front(b, [x, 0], [x, 1]);
  const ccw = (r: P2[]) => T.ShapeUtils.area(r.map(p => new T.Vector2(...p))) > 0 ? r : [...r].reverse();
  /** A timber from point to point. */
  const stick = (f: Front, t0: number, y0: number, t1: number, y1: number, w = 0.15, o = 0, out = 0.08, c: Col = 'red') => { const l = Math.hypot(t1 - t0, y1 - y0), u = -(y1 - y0) / l * w / 2, v = (t1 - t0) / l * w / 2; f.slab(ccw([[t0 + u, y0 + v], [t0 - u, y0 - v], [t1 - u, y1 - v], [t1 + u, y1 + v]]), o, o + out, c); };
  /** A roof plane from its plan outline and its height at (x, z). */
  const plane = (pts: P2[], h: (x: number, z: number) => number, c: Col = 'slate') => {
    const r = ccw(pts), f: number[] = []; for (const t of T.ShapeUtils.triangulateShape(r.map(p => new T.Vector2(...p)), [])) { const [p, q, s] = t.map(i => [r[i][0], h(...r[i]), r[i][1]]); f.push(...p, ...s, ...q); }
    const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(f, 3)); g.computeVertexNormals(); b.add(g, c);
  };
  const block = (x0: number, x1: number, z0: number, z1: number, y0: number, y1: number, c: Col, top: Col = c) => {
    const n = N(z0), s = S(z1), e = E(x1), w = W(x0); n.patch(-x1, -x0, y0, y1, 0, c); s.patch(x0, x1, y0, y1, 0, c); e.patch(-z1, -z0, y0, y1, 0, c); w.patch(z0, z1, y0, y1, 0, c);
    plane([[x0, z0], [x1, z0], [x1, z1], [x0, z1]], () => y1, top); s.quad([x0, y0, z0 - z1], [x1, y0, z0 - z1], [x1, y0, 0], [x0, y0, 0], c);
  };
  /** Timber eaves with brackets under a slate edge, following the 45 degree roof out from the wall at height y. */
  const eave = (f: Front, t0: number, t1: number, y: number, e0 = 0, e1 = 0, o = 0) => {
    const a = t0 - e0, z = t1 + e1;
    f.run([[o, y - 0.3], [o + 0.4, y - 0.62], [o + 0.48, y - 0.62], [o + 0.48, y - 0.48], [o, y]], a, z, 'red'); f.run([[o, y], [o + 0.52, y - 0.52], [o + 0.52, y - 0.44], [o, y + 0.08]], a, z, 'slate');
    const n = Math.max(1, Math.round((t1 - t0) / 1.05)); for (let i = 0; i <= n; i++) { const t = t0 + 0.09 + (t1 - t0 - 0.18) * i / n; f.box(t - 0.07, t + 0.07, y - 0.86, y - 0.3, o, o + 0.16, 'red'); f.box(t - 0.06, t + 0.06, y - 0.62, y - 0.42, o + 0.16, o + 0.36, 'red'); }
  };
  /** Bargeboards and slate verge of a gable with its ridge at (tm, top), `half` wide each side. */
  const verge = (f: Front, tm: number, top: number, h0: number, h1: number, o = 0) => {
    for (const [s, h] of [[-1, h0], [1, h1]] as const) {
      const e = h + 0.5, q = (d0: number, d1: number): P2[] => ccw([[tm, top - d0], [tm + s * e, top - e - d0], [tm + s * e, top - e - d1], [tm, top - d1]]);
      f.slab(q(0, 0.3), o + 0.3, o + 0.42, 'red'); f.slab(q(-0.1, 0), o - 0.02, o + 0.46, 'slate'); f.slab(q(0.05, 0.11), o, o + 0.3, 'stone');
    }
    f.box(tm - 0.12, tm + 0.12, top - 0.5, top + 0.3, o + 0.28, o + 0.48, 'red');
  };
  /** Sill beam and studs of the timbered storey under an eave. */
  const band = (f: Front, t0: number, t1: number, y1: number, n: number, o = 0, free: P2 = [0, 0]) => { f.box(t0, t1, TIMBER - 0.2, TIMBER, o, o + 0.07, 'ochre'); f.box(t0, t1, TIMBER, TIMBER + 0.16, o, o + 0.1, 'red'); for (let i = 0; i <= n; i++) { const t = t0 + 0.08 + (t1 - t0 - 0.16) * i / n; if (t > free[0] - 0.1 && t < free[1] + 0.1) continue; f.box(t - 0.08, t + 0.08, TIMBER + 0.16, y1, o, o + 0.08, 'red'); } };
  const foot = (f: Front, t0: number, t1: number, o = 0) => { f.box(t0, t1, PLINTH - 0.18, PLINTH, o, o + 0.1, 'concrete'); f.box(t0, t1, 0, 0.32, o, o + 0.1, 'concrete'); };

  // --- roofs: one outline per plane, meeting exactly ----------------------------------------------------------------------------------------
  const front = (_x: number, z: number) => 18.1 + z, rear = (_x: number, z: number) => 19.1 - z, west = (x: number) => x + 21.3, east = (x: number) => 17.5 - x;
  plane([[-2.7, 0.5], [-1.1, 0.5], [1.2, -1.8], [7.32, -1.8], [7.32, -6.5], [0.85, -6.5], [0.85, -5.2], [-8.4, -5.2]], front);
  plane([[1.2, -1.8], [7.32, -1.8], [7.32, 2.87], [5.87, 2.87]], (_x, z) => 14.5 - z);
  plane([[-1.1, 0.5], [1.2, -1.8], [5.87, 2.87], [5.91, 2.87], [5.91, 7.55], [3.02, 7.55], [3.02, 4.62]], east);
  plane([[3.02, 4.62], [3.02, 7.55], [0.09, 7.55]], x => 11.46 + x);
  plane([[-2.7, 0.5], [-1.1, 0.5], [3.02, 4.62], [0.09, 7.55], [-4.15, 7.55], [-6.95, 4.75]], rear);
  plane([[-6.95, 4.75], [-4.15, 7.55], [-6.95, 7.55]], x => 7.4 - x);
  plane([[-2.7, 0.5], [-6.95, 4.75], [-6.95, 7.55], [-9.75, 7.55], [-9.75, 5.64], [-11.3, 5.64], [-11.3, -0.72], [-9.75, -0.72], [-9.75, -5.2], [-8.4, -5.2]], west);
  // ridges, finial
  block(-2.7, -1.1, 0.4, 0.6, APEX - 0.1, APEX + 0.1, 'copper'); b.add(new T.CylinderGeometry(0.05, 0.12, 0.9, 6), 'copper', -1.9, APEX + 0.5, 0.5); b.add(new T.SphereGeometry(0.17, 6, 5), 'copper', -1.9, APEX + 1.0, 0.5);

  // --- porch side: left wing with the round bay ---------------------------------------------------------------------------------------------
  { const w = new Wall(N(-6.5)), f = w.f; // t = -x
    w.win(-6.66, -5.3, 2, 2.9, 4.5, [4.74, 5.84]); w.win(-7.05, -4.98, 3, 8.58, 9.36); w.win(-2.98, -1.38, 2, 6.45, 8.5, [8.78, 9.4], 'ochre', false); w.basement(-6.37, -5.6);
    w.build(-7.32, -0.85, [[-0.85, 11.6], [-7.32, 11.6]]);
    band(f, -7.32, -0.85, 11.0, 9); eave(f, -7.32, -0.85, 11.6, 0.42); foot(f, -7.32, -3.96);
    f.box(-4.5, -4.38, 0.1, 11.0, 0.04, 0.14, 'bronze');
    // the museum's own sign, white on the brick
    moco(f, -7.02, 6.62); }
  // round bay: three facets, stone crosses, balcony on top
  { const pts: P2[] = [[3.96, -6.5], [3.72, -7.22], [2.82, -7.86], [0.85, -7.95]], z = pts.slice(1).map((p, i) => new Front(b, pts[i], p));
    z.forEach((f, i) => {
      const w = new Wall(f), L = f.len; if (i === 1) w.win(0.2, L - 0.2, 1, 2.92, 4.52, [4.78, 5.84]); if (i === 2) { w.win(0.2, L - 0.2, 2, 2.92, 4.52, [4.78, 5.84]); w.basement(0.3, 1.0); }
      const n = (y0: number, y1: number, c: Col) => f.wall(rect(0, L, y0, y1), w.holes.filter(h => h.y0 >= y0 && h.y1 <= y1), c, 0, 0.2); n(0, PLINTH, 'concrete'); n(PLINTH, 2.76, 'brick'); n(2.76, 6.3, 'ochre'); w.draw();
      foot(f, 0, L); f.run([[0, 6.1], [0.1, 6.1], [0.24, 6.26], [0.24, 6.42], [0, 6.42]], -0.05, L + 0.05, 'ochre');
      for (const t of i === 2 ? [0.12, L / 2, L - 0.2] : [0.12]) f.box(t - 0.12, t + 0.12, 6.42, 7.2, -0.2, 0.05, 'ochre');
      f.box(0, L, 7.06, 7.18, -0.18, 0.02, i === 2 ? 'ochre' : 'bronze'); f.box(0, L, 6.6, 6.66, -0.1, -0.05, 'bronze'); for (let k = 1; k < Math.round(L / 0.2); k++) f.box(k * L / Math.round(L / 0.2) - 0.015, k * L / Math.round(L / 0.2) + 0.015, 6.42, 7.06, -0.09, -0.06, 'bronze');
    });
    plane([...pts, [0.85, -6.5]], () => 6.42, 'copper'); }

  // --- porch block ----------------------------------------------------------------------------------------------------------------------------
  { const f = N(-8), w = new Wall(f), R0 = -0.85, R1 = 4.35, TM = 1.75; // t = -x
    w.win(-0.18, 1.36, 2, 2.9, 4.5, [4.76, 5.82]); w.basement(0.15, 1.05); w.win(2.12, 3.72, 2, 5.12, 5.76, undefined, 'ochre', false);
    const door = round(2.9, 1.5, PLINTH, 4.5), HX = 1.62, holes = w.holes, inside = (t0: number, t1: number, y0: number, y1: number) => holes.filter(h => h.t > t0 && h.t < t1 && h.y0 >= y0 && h.y1 <= y1);
    f.wall(rect(R0, HX, 0, PLINTH), inside(R0, HX, 0, PLINTH), 'concrete', 0, 0.2); f.patch(HX, R1, 0, PLINTH, 0, 'concrete');
    f.wall(rect(R0, HX, PLINTH, 6.3), inside(R0, HX, PLINTH, 6.3), 'brick', 0, 0.2); f.wall(rect(HX, R1, PLINTH, 6.3), [door, ...inside(HX, R1, PLINTH, 6.3)], 'ochre', 0, 0.8);
    f.patch(R0, R1, 6.3, TIMBER, 0, 'brick'); w.draw();
    foot(f, R0, 1.75); f.box(R0, -0.2, 5.0, 6.3, 0, 0.05, 'ochre'); f.box(R0, HX, 6.08, 6.36, 0, 0.09, 'ochre'); f.box(HX, R1, 6.2, 6.42, 0, 0.09, 'ochre');
    // carved arch, wooden doors, coursed blocks beside it
    f.hood(door, 'ochre', 0.3, 0.09, 0.02); f.hood(door, 'ochre', 0.09, 0.14, 0.32); for (const t of [1.78, 3.82]) f.box(t - 0.13, t + 0.13, PLINTH, 3.75, 0, 0.09, 'ochre');
    f.patch(2.15, 3.65, PLINTH, 4.5, -0.8, 'dark'); for (const s of [-1, 1]) { const t = 2.9 + s * 0.36; f.box(t - 0.33, t + 0.33, PLINTH, 3.9, -0.8, -0.72, 'red'); f.box(t - 0.2, t + 0.2, 2.9, 3.7, -0.73, -0.69, 'glass'); }
    f.box(1.72, 2.02, 5.35, 6.3, 0, 0.42, 'ochre'); f.box(1.66, 2.08, 5.95, 6.3, 0, 0.55, 'ochre');
    // bowed bay on the first floor, running up as timber into the gable
    const bw = new Bow(f, 0.42, 3.08, 0.62), bays = [0.2, 0.5, 0.8].map(k => bw.len * k), lo = bays.map(t => ({t, w: 0.7, y0: 7.32, y1: 8.52}) as Hole), hi = bays.map(t => ({t, w: 0.7, y0: 8.76, y1: 9.56, rise: 0.1}) as Hole), at = bays.map((t, i) => ({t, w: 0.72, y0: 11.18, y1: i === 1 ? 12.4 : 12.1}) as Hole);
    bw.plate(6.36, 0, false, 'ochre'); bw.wall(6.36, TIMBER, [...lo, ...hi], 'ochre', 0.16); bw.box(0, bw.len, 7.05, 7.24, 0, 0.09, 'ochre'); bw.box(0, bw.len, 6.36, 6.5, 0, 0.12, 'ochre'); bw.box(0, bw.len, TIMBER - 0.22, TIMBER, 0, 0.09, 'ochre');
    bw.wall(TIMBER, 12.75, at, 'stone', 0.14); bw.plate(12.75, 0.1, true, 'slate');
    const light = (h: Hole, nx: number, ny: number, d: number) => { const a = h.t - h.w / 2, e = h.t + h.w / 2, z = -d + 0.05; bw.sheet(a, e, h.y0, bw.head(h), -d, 'glass'); for (const [u, v] of [[a, a + 0.07], [e - 0.07, e]]) bw.patch(u, v, h.y0, h.y1 - (h.rise ?? 0), z, 'frame'); bw.patch(a, e, h.y0, h.y0 + 0.07, z, 'frame'); bw.patch(a, e, h.y1 - (h.rise ?? 0) - 0.07, h.y1 - (h.rise ?? 0), z, 'frame'); for (let i = 1; i < nx; i++) bw.patch(a + h.w * i / nx - 0.02, a + h.w * i / nx + 0.02, h.y0, h.y1 - 0.08, z + 0.005, 'frame'); for (let i = 1; i < ny; i++) { const y = h.y0 + (h.y1 - h.y0) * i / ny; bw.patch(a, e, y - 0.02, y + 0.02, z + 0.01, 'frame'); } };
    lo.forEach(h => light(h, 1, 1, 0.16)); hi.forEach(h => light(h, 2, 2, 0.16)); at.forEach(h => light(h, 3, 3, 0.14));
    for (const [y0, y1] of [[TIMBER, TIMBER + 0.18], [10.98, 11.16], [12.44, 12.6]]) bw.box(0, bw.len, y0, y1, 0, 0.09, 'red'); for (const s of [0.02, 0.35, 0.65, 0.98].map(k => k * bw.len)) bw.box(Math.max(0, s - 0.07), Math.min(bw.len, s + 0.07), TIMBER + 0.18, 12.44, 0, 0.075, 'red');
    // timbered top: a wall each side of the bow with a window set back behind a trellis, then the gable
    const G = 0.12, top = 15.45, HF = 2.6, l = {t: -0.22, w: 0.95, y0: 11.18, y1: 12.1}, r = {t: 3.72, w: 0.95, y0: 11.18, y1: 12.1};
    f.wall([[R0, TIMBER], [R1, TIMBER], [R1, top - HF], [TM, top], [R0, top - HF]], [l, r, {t: TM, w: 0.78, y0: 12.82, y1: 13.4}], 'stone', G, 0.3); f.rim([[R0, TIMBER], [R1, TIMBER], [R1, top - HF], [TM, top], [R0, top - HF]], 0, G, 'stone', false, (p, q) => p[1] > 12.8 && q[1] > 12.8);
    const gw = new Wall(f, G); gw.sash(l, [4, 3], 'red', 0.3); gw.sash(r, [4, 3], 'red', 0.3); gw.sash({t: TM, w: 0.78, y0: 12.82, y1: 13.4}, [3, 2], 'red', 0.3); gw.draw();
    f.box(R0, 0.42, TIMBER, TIMBER + 0.18, G, G + 0.09, 'red'); f.box(3.08, R1, TIMBER, TIMBER + 0.18, G, G + 0.09, 'red');
    for (const [u, v] of [[R0, 0.42], [3.08, R1]]) { f.box(u, v, 10.98, 11.1, G, G + 0.36, 'red'); f.box(u, v, 10.98, 11.05, G + 0.36, G + 0.5, 'red'); f.box(u, v, 12.2, 12.36, G, G + 0.09, 'red'); for (const t of [u + 0.08, v - 0.08]) f.box(t - 0.08, t + 0.08, TIMBER + 0.18, 12.2, G, G + 0.09, 'red'); for (let k = 0; k < 5; k++) f.box(u + 0.1 + k * 0.26, u + 0.15 + k * 0.26, 10.86, 11.12, G + 0.04, G + 0.55, 'red'); }
    stick(f, R0, 12.75, R1, 12.75, 0.16, G); for (const t of [TM - 0.55, TM + 0.55]) stick(f, t, 12.8, t, top - 0.75, 0.13, G); for (const t of [TM - 1.35, TM + 1.35]) stick(f, t, 12.8, t, top - 1.55, 0.13, G); stick(f, TM - 0.85, 13.62, TM + 0.85, 13.62, 0.13, G); stick(f, TM - 0.5, 14.2, TM + 0.5, 14.2, 0.11, G);
    verge(f, TM, top, HF, HF, G); plane([[-1.75, -8.12], [-1.75, -2.65], [-4.35, -5.25], [-4.35, -8.12]], x => 17.2 + x); plane([[-1.75, -8.12], [-1.75, -2.65], [0.85, -5.25], [0.85, -8.12]], x => 13.7 - x);
    // steps with raking iron rails
    const n = 11, h = PLINTH / n; for (let i = 0; i < n; i++) f.box(1.9, 3.9, i * h, (i + 1) * h, 0, 3.3 - i * 0.28, 'ochre');
    for (const t of [1.78, 4.02]) {
      const s = E(-t); s.slab(ccw([[8, 0], [11.4, 0], [11.4, 0.25], [8.35, PLINTH + 0.05], [8, PLINTH + 0.05]]), -0.12, 0.12, 'ochre');
      stick(s, 8.2, PLINTH + 0.95, 11.35, 1.1, 0.07, -0.03, 0.06, 'bronze'); stick(s, 8.2, PLINTH + 0.5, 11.35, 0.65, 0.05, -0.02, 0.04, 'bronze');
      for (let k = 0; k <= 9; k++) { const z = 8.25 + k * 0.345, y = PLINTH + 0.05 - Math.max(0, z - 8.35) * 0.623; s.box(z - 0.02, z + 0.02, y - 0.05, y + 0.95 - (z - 8.2) * 0.03, -0.02, 0.02, 'bronze'); }
    } }
  // the block's two flanks
  { const f = E(0.85), w = new Wall(f); w.build(6.5, 8, [[8.12, 12.85], [6.5, 12.85]]); band(f, 6.5, 8.05, 12.2, 2); f.box(6.5, 8.05, 11.0, 11.14, 0, 0.08, 'red'); eave(f, 6.5, 8.12, 12.85, 0, 0.42); f.box(6.5, 8, 5.0, 6.36, 0, 0.06, 'ochre'); f.box(7.86, 8.12, TIMBER, 12.85, -0.02, 0, 'stone'); }
  { const f = W(-4.35), w = new Wall(f), P = [-7.35, -5.6].map(t => round(t, 0.52, 2.95, 4.7)); // t = z
    w.sash(P[0], [1, 1], 'ochre', 0.2); w.sash(P[1], [1, 1], 'ochre', 0.2); w.win(-7.65, -5.3, 3, 5.12, 5.76, undefined, 'ochre', false);
    f.patch(-8, -5.2, 0, PLINTH, 0, 'concrete'); f.wall(rect(-8, -5.2, PLINTH, 6.3), w.holes, 'ochre', 0, 0.2); f.patch(-8, -5.2, 6.3, TIMBER, 0, 'brick'); f.face([[-8.12, TIMBER], [-5.2, TIMBER], [-5.2, 12.85], [-8.12, 12.85]], [], 0, 'stone'); w.draw();
    f.box(-8, -5.2, 6.2, 6.42, 0, 0.09, 'ochre'); foot(f, -8, -5.2); band(f, -8.05, -5.2, 12.2, 4); f.box(-8.05, -5.2, 11.0, 11.14, 0, 0.09, 'red'); eave(f, -8.12, -5.2, 12.85, 0.42); }

  // --- right wing and the tall chimney ------------------------------------------------------------------------------------------------------
  { const w = new Wall(N(-5.2)), f = w.f; // t = -x
    w.win(6.26, 7.68, 2, 2.9, 4.54, [4.78, 5.86]); w.win(6.26, 7.68, 2, 7.26, 8.46, [8.68, 9.42]); w.basement(5.3, 5.95); w.basement(6.6, 7.3);
    const a: Hole = {t: 6.65, w: 0.66, y0: 11.05, y1: 11.72}, c: Hole = {t: 7.45, w: 0.66, y0: 11.05, y1: 11.72}; w.sash(a, [3, 2]); w.sash(c, [3, 2]);
    w.build(4.35, 9.75, [[9.75, 11.55], [8.4, 12.9], [4.35, 12.9]]); foot(f, 4.35, 9.75); band(f, 4.35, 8.05, 12.3, 5, 0, [6.2, 7.9]); f.box(6.97, 7.13, TIMBER + 0.16, 12.3, 0, 0.08, 'red'); f.box(6.1, 6.24, TIMBER + 0.16, 12.3, 0, 0.08, 'red'); f.box(4.35, 8.05, 10.82, 10.95, 0, 0.09, 'red'); eave(f, 4.35, 8.1, 12.9);
    // two long pink museum banners on brackets
    for (const t of [5.05, 8.85]) { const o = t > 8 ? 0.4 : 0.12; f.box(t - 0.27, t + 0.27, 3.1, 9.3, o + 0.12, o + 0.18, 'pink'); for (const y of [3.05, 9.3]) f.box(t - 0.3, t + 0.3, y, y + 0.07, 0, o + 0.24, 'bronze'); } }
  // chimney: broad breast on the corner, shoulder, stack, open stone head
  { const sh = 13.2; block(-10.0, -8.05, -5.45, -3.15, 0, sh, 'brick', 'ochre'); block(-10.06, -8.0, -5.5, -3.1, sh, sh + 0.18, 'ochre'); block(-9.75, -8.35, -5.2, -3.7, sh + 0.18, 16.35, 'brick', 'ochre'); block(-9.87, -8.23, -5.32, -3.58, 16.35, 16.6, 'ochre');
    for (const [x, z] of [[-9.6, -5.05], [-8.5, -5.05], [-9.6, -3.85], [-8.5, -3.85]]) block(x - 0.15, x + 0.15, z - 0.15, z + 0.15, 16.6, 17.55, 'ochre'); block(-9.35, -8.75, -4.8, -4.1, 16.6, 17.4, 'bronze'); block(-9.82, -8.28, -5.27, -3.63, 17.55, 17.75, 'ochre'); block(-9.55, -8.55, -5.0, -3.9, 17.75, 18.0, 'ochre'); }
  // two roof chimneys
  block(0.1, 1.2, -5.5, -4.6, 12.4, 16.5, 'brick', 'ochre'); block(0.0, 1.3, -5.6, -4.5, 16.5, 16.7, 'ochre'); block(0.15, 1.15, -5.45, -4.65, 16.7, 17.5, 'brick', 'ochre'); block(0.05, 1.25, -5.55, -4.55, 17.5, 17.68, 'ochre');
  block(-3.5, -1.9, 3.0, 4.2, 14.4, 17.6, 'brick', 'ochre'); block(-3.6, -1.8, 2.9, 4.3, 17.6, 17.8, 'ochre'); for (const x of [-3.35, -2.7, -2.05]) for (const z of [3.15, 4.05]) block(x - 0.12, x + 0.12, z - 0.12, z + 0.12, 17.8, 18.7, 'ochre'); block(-3.1, -2.3, 3.35, 3.85, 17.8, 18.5, 'bronze'); block(-3.6, -1.8, 2.9, 4.3, 18.7, 18.92, 'ochre');
  // round-headed roof light over the porch gable
  { const f = N(-2.75), c = 1.82, y = 16.75, disc = (q: number): P2[] => Array.from({length: 16}, (_, k) => { const a = k * Math.PI / 8; return [c + q * Math.cos(a), y + q * Math.sin(a)]; });
    f.face(disc(0.85), [], 0.04, 'glass'); f.face(disc(1.05), [disc(0.82)], 0.12, 'red'); f.rim(disc(0.82), 0.04, 0.12, 'red', true); f.rim(disc(1.05), -2.2, 0.12, 'red'); f.rim(disc(1.13).slice(0, 9), -2.2, 0.2, 'slate', false, p => p[1] < y + 0.01 && p[0] < c);
    for (const k of [-0.42, 0, 0.42]) { const v = Math.sqrt(0.82 ** 2 - k * k); f.patch(c + k - 0.03, c + k + 0.03, y - v, y + v, 0.08, 'frame'); f.patch(c - v, c + v, y + k - 0.03, y + k + 0.03, 0.085, 'frame'); } }

  // --- street side with the loggia (-x) -------------------------------------------------------------------------------------------------------
  { const w = new Wall(W(-9.75)), f = w.f; w.win(-2.98, -1.56, 2, 2.96, 4.62, [4.86, 5.88]); w.win(-2.98, -1.56, 2, 7.34, 8.46, [8.7, 9.56]); w.basement(-2.7, -1.8);
    w.build(-5.2, -0.72, [[-0.72, 11.55], [-5.2, 11.55]]); foot(f, -3.15, -0.72); band(f, -3.15, -0.72, 10.95, 3); eave(f, -3.15, -0.72, 11.55); }
  { const w = new Wall(W(-11.3)), f = w.f; w.win(0.16, 2.34, 3, 2.96, 4.6, [4.84, 5.9]); w.win(0.16, 2.34, 3, 7.3, 8.44, [8.7, 9.54]); w.basement(0.3, 1.1); w.basement(1.4, 2.2); w.build(-0.72, 3.1, null, 10.0); foot(f, -0.72, 3.1);  f.run([[0, 9.84], [0.3, 9.9], [0.42, 9.98], [0.42, 10.06], [0, 10.06]], -1.1, 5.98, 'red'); f.run([[0, 10.06], [0.46, 10.06], [0.46, 10.12], [0, 10.16]], -1.14, 6.02, 'slate'); }
  { const f = N(-0.72); f.patch(9.75, 11.3, 0, PLINTH, 0, 'concrete'); f.face([[9.75, PLINTH], [11.3, PLINTH], [11.3, 10.0], [9.75, 11.55]], [], 0, 'brick'); foot(f, 9.75, 11.3); }
  { // loggia: two open storeys behind timber balustrades, a brick corner pier below, a red post above
    const g = S(3.1), k = new Wall(W(-9.75)), out = W(-11.3), side = S(5.64);
    g.patch(-11.3, -9.75, 0, 9.98, 0, 'brick'); g.face([[-11.3, 9.98], [-9.75, 9.98], [-9.75, 11.5], [-11.3, 9.99]], [], 0, 'brick');
    k.win(3.5, 5.2, 2, 2.55, 5.4, undefined, 'ochre', false); k.win(3.5, 5.2, 2, 6.65, 8.9, undefined, 'ochre', false); k.build(3.1, 5.64, [[5.64, 11.55], [3.1, 11.55]]);
    block(-11.3, -9.76, 3.12, 5.64, 0, 2.4, 'concrete', 'ochre'); block(-11.36, -9.76, 3.12, 5.7, 6.3, 6.56, 'red', 'ochre'); block(-11.3, -9.76, 3.12, 5.64, 9.62, 9.86, 'red');
    block(-11.3, -10.85, 5.2, 5.64, 2.4, 6.3, 'brick'); block(-11.24, -11.0, 5.34, 5.58, 6.56, 9.62, 'red');
    for (const [f, t0, t1] of [[out, 3.12, 5.2], [side, -10.85, -9.76]] as const) { f.box(t0, t1, 3.2, 3.32, -0.16, -0.06, 'ochre'); for (let t = t0 + 0.12; t < t1; t += 0.28) f.box(t - 0.06, t + 0.06, 2.4, 3.2, -0.15, -0.07, 'ochre'); f.box(t0, t1, 4.85, 5.0, -0.14, -0.02, 'red'); for (let t = t0 + 0.05; t <= t1; t += (t1 - t0 - 0.1) / 3) f.box(t - 0.05, t + 0.05, 5.0, 6.3, -0.13, -0.03, 'red'); }
    for (const [f, t0, t1] of [[out, 3.12, 5.34], [side, -11.0, -9.76]] as const) { f.box(t0, t1, 7.45, 7.57, -0.1, 0.04, 'red'); f.box(t0, t1, 6.7, 6.78, -0.06, 0, 'red'); for (let t = t0 + 0.1; t < t1; t += 0.2) f.box(t - 0.05, t + 0.05, 6.78, 7.45, -0.05, -0.01, 'red'); }
    side.face([[-11.3, 9.86], [-9.75, 9.86], [-9.75, 11.55], [-11.3, 10.0]], [], 0, 'stone'); side.slab([[-11.78, 9.48], [-11.6, 9.4], [-9.75, 11.25], [-9.75, 11.51]], 0, 0.14, 'red'); }
  { // timbered dormer over the bay
    const w = new Wall(W(-10.75)), f = w.f, top = 13.7, m = 1.25, h = 1.6; w.win(0.32, 2.18, 3, 10.95, 11.72, undefined, 'red', false, 0.14);
    const ring: P2[] = [[m - h, 10.5], [m + h, 10.5], [m + h, top - h], [m, top], [m - h, top - h]]; f.wall(ring, w.holes, 'stone', 0, 0.14); w.draw();
    for (const s of [-1, 1]) f.box(m + s * (h - 0.16) - 0.16, m + s * (h - 0.16) + 0.16, 10.5, top - h, 0, 0.06, 'brick'); f.box(m - h, m + h, 12.0, 12.14, 0, 0.1, 'red'); for (const k of [-0.45, 0.45]) stick(f, m + k, 12.14, m + k, top - 0.6, 0.13); verge(f, m, top, h, h);
    plane([[-10.75, m], [-7.6, m], [-9.2, m - h], [-10.75, m - h]], (_x, z) => top - (m - z)); plane([[-10.75, m], [-7.6, m], [-9.2, m + h], [-10.75, m + h]], (_x, z) => top - (z - m));
    for (const [g, z] of [[N(m - h), 1], [S(m + h), -1]] as const) g.face(ccw([[z * 10.75, 10.5], [z * 9.2, 12.1], [z * 10.75, 12.1]]), [], 0, 'brick');
    f.box(-0.45, 2.95, 10.9, 10.96, 0.32, 0.38, 'bronze'); for (let t = -0.4; t < 3; t += 0.3) f.box(t - 0.015, t + 0.015, 10.0, 10.9, 0.33, 0.37, 'bronze'); }
  { const f = W(-9.75), w = new Wall(f); w.win(6.2, 7.0, 1, 3.0, 4.6); w.build(5.64, 7.55, [[7.55, 11.55], [5.64, 11.55]]); foot(f, 5.64, 7.55); band(f, 5.64, 7.55, 10.95, 2); eave(f, 5.64, 7.55, 11.55, 0, 0.42); }

  // --- rear (+z) ------------------------------------------------------------------------------------------------------------------------------
  { const w = new Wall(S(7.55)), f = w.f, a = -6.95, c = 3.02;
    w.win(-7.9, -6.0, 3, 2.96, 4.6, [4.84, 5.9]); w.win(-7.7, -6.2, 2, 7.3, 8.44, [8.7, 9.5]); w.win(-3.6, -2.2, 2, 2.96, 4.6, [4.84, 5.9]); w.win(-3.3, -2.5, 1, 6.9, 8.5, [8.7, 9.5]); w.win(2.0, 4.1, 3, 2.96, 4.6, [4.84, 5.9]); w.win(2.3, 3.7, 2, 7.3, 8.44, [8.7, 9.5]); for (const t of [-7.6, -3.0, 0, 3.0]) w.basement(t - 0.45, t + 0.45);
    for (const m of [a, c]) { w.sash({t: m - 0.55, w: 0.9, y0: 11.0, y1: 12.3}, [3, 3]); w.sash({t: m + 0.55, w: 0.9, y0: 11.0, y1: 12.3}, [3, 3]); }
    w.build(-9.75, 5.91, [[5.91, 11.59], [c, 14.48], [0.09, 11.55], [-4.15, 11.55], [a, 14.35], [-9.75, 11.55]]); foot(f, -9.75, 5.91); f.box(-9.75, 5.91, TIMBER - 0.2, TIMBER, 0, 0.07, 'ochre'); f.box(-9.75, 5.91, TIMBER, TIMBER + 0.16, 0, 0.1, 'red');
    for (const [m, top] of [[a, 14.35], [c, 14.48]]) { stick(f, m - 2.3, 10.8, m + 2.3, 10.8, 0.14); stick(f, m - 1.7, 12.5, m + 1.7, 12.5, 0.14); for (const k of [-1.9, -1.15, 1.15, 1.9]) f.box(m + k - 0.07, m + k + 0.07, TIMBER + 0.16, top - Math.abs(k) - 0.4, 0, 0.08, 'red'); stick(f, m, 12.55, m, top - 0.35, 0.14); verge(f, m, top, 2.8, 2.8); }
    eave(f, -3.55, -0.5, 11.55); f.box(-1.0, -0.88, 0.1, 11.0, 0.04, 0.14, 'bronze'); }

  // --- garden room side (+x) -----------------------------------------------------------------------------------------------------------------
  { const w = new Wall(E(5.91)), f = w.f; // t = -z; garden balcony bay
    w.win(-6.55, -4.85, 2, 7.0, 8.95, [9.1, 9.72], 'ochre', false); w.win(-7.2, -5.2, 3, 3.4, 5.1, [5.28, 5.95], 'red'); w.win(-3.55, -3.1, 1, 3.4, 4.9); w.basement(-6.6, -5.4);
    w.build(-7.55, -2.87, [[-2.87, 11.59], [-7.55, 11.59]]); foot(f, -7.55, -2.87); band(f, -7.55, -2.87, 11.0, 5); eave(f, -7.55, -2.87, 11.59, 0.42);
    f.box(-7.35, -5.05, 6.22, 6.62, 0, 0.1, 'red'); f.box(-7.35, -5.05, 2.4, 3.2, 0, 0.08, 'stone'); for (const t of [-7.35, -6.6, -5.85, -5.1]) f.box(t - 0.07, t + 0.07, 2.4, 6.62, 0, 0.12, 'red');
    f.box(-7.5, -3.9, 6.72, 6.9, 0, 0.95, 'red'); f.box(-7.5, -3.9, 7.7, 7.82, 0.84, 0.95, 'red'); f.box(-7.5, -3.9, 7.0, 7.08, 0.86, 0.93, 'red'); for (let k = 0; k <= 14; k++) { const t = -7.45 + k * 0.25; f.box(t - 0.045, t + 0.045, 6.9, 7.7, 0.87, 0.92, 'red'); }
    for (const t of [-7.46, -3.94]) { f.box(t - 0.04, t + 0.04, 7.72, 7.8, 0, 0.86, 'red'); for (const k of [0.25, 0.55]) f.box(t - 0.03, t + 0.03, 6.9, 7.72, k, k + 0.06, 'red'); } for (const t of [-7.1, -4.3]) f.slab([[t - 0.07, 6.1], [t + 0.07, 6.1], [t + 0.07, 6.72], [t - 0.07, 6.72]], 0, 0.5, 'red'); }
  { const f = S(2.87), w = new Wall(f); w.build(5.91, 7.32, [[7.32, 11.63], [5.91, 11.63]]); foot(f, 5.91, 7.32); }
  { const w = new Wall(E(7.32)), f = w.f, m = 1.8, top = 16.3; // t = -z
    w.win(3.95, 6.1, 3, 8.88, 9.6); w.win(1.2, 2.28, 2, 7.45, 8.72, [8.92, 9.6]); w.win(-2.5, -0.35, 4, 8.8, 9.42, undefined, 'red'); w.win(-1.9, -0.6, 2, 6.95, 8.6, undefined, 'red', false); w.basement(-1.6, -0.7); w.win(-2.4, -0.9, 2, 2.96, 4.6, [4.84, 5.9]);
    w.sash({t: m, w: 0.9, y0: 11.4, y1: 13.15}, [2, 4]); w.sash({t: m - 1.08, w: 0.9, y0: 11.4, y1: 13.15}, [2, 4]); w.sash({t: m + 1.08, w: 0.9, y0: 11.4, y1: 13.15}, [2, 4]);
    w.sash({t: -1.2, w: 1.3, y0: 11.0, y1: 12.2, rise: 0.4}, [4, 3]); w.sash({t: 4.7, w: 1.3, y0: 11.0, y1: 12.2, rise: 0.4}, [4, 3]); w.sash({t: m, w: 1.3, y0: 14.1, y1: 14.75, rise: 0.2}, [4, 2]);
    w.build(-2.87, 6.5, [[6.5, 11.6], [m, top], [-2.87, 11.63]]); foot(f, -2.87, 0.33); band(f, -2.87, 6.5, 10.85, 10); f.box(-2.87, 6.5, 10.72, 10.86, 0, 0.09, 'red');
    stick(f, m - 2.4, 13.42, m + 2.4, 13.42, 0.16); stick(f, m - 1.15, 14.92, m + 1.15, 14.92, 0.13); for (const k of [-1.72, 1.72]) f.box(m + k - 0.08, m + k + 0.08, 10.86, top - 1.72 - 0.4, 0, 0.09, 'red'); for (const k of [-2.55, 2.55]) f.box(m + k - 0.07, m + k + 0.07, 12.35, 13.3, 0, 0.08, 'red'); for (const k of [-0.95, 0.95]) f.box(m + k - 0.07, m + k + 0.07, 13.5, top - 1.4, 0, 0.08, 'red'); for (const k of [-3.75, 3.65]) f.box(m + k - 0.07, m + k + 0.07, 10.86, top - 3.75 - 0.4, 0, 0.08, 'red');
    for (const s of [-1, 1]) stick(f, m + s * 1.8, 12.6, m + s * 2.9, 12.25, 0.12); verge(f, m, top, 4.67, 4.7);
    // stone balcony beside the garden room roof
    f.box(-2.75, -0.35, 6.3, 6.5, 0, 0.95, 'ochre'); f.box(-2.75, -0.35, 7.12, 7.26, 0.8, 0.98, 'ochre'); for (let k = 0; k <= 6; k++) f.box(-2.72 + k * 0.38, -2.58 + k * 0.38, 6.5, 7.12, 0.82, 0.95, 'ochre'); }
  gardenRoom(b, E, N, S, plane, foot);
}

/** The glazed garden room: brick piers, red timber frieze with green leaded lights, a lead lean-to roof. */
function gardenRoom(b: BuildingTools, E: (x: number) => Front, N: (z: number) => Front, S: (z: number) => Front, plane: (p: P2[], h: (x: number, z: number) => number, c?: Col) => void, foot: (f: Front, t0: number, t1: number) => void) {
  const X = 11.15, roof = (x: number) => 6.42 - (x - 7.32) * 0.235, end = roof(X);
  { const f = E(X), w = new Wall(f), cuts: [number, number, number][] = [[0.52, 1.1, 1], [1.26, 2.36, 2], [2.54, 4.12, 1], [4.3, 5.4, 2], [5.56, 6.1, 1]];
    for (const [t0, t1, n] of cuts) w.win(t0, t1, n, 3.05, 4.72, undefined, 'red', false, 0.16, true);
    const door: Hole = {t: 1.72, w: 1.05, y0: 0.05, y1: 1.88}; w.holes.push(door); w.add(() => { f.patch(1.195, 2.245, 0.05, 1.88, -0.2, 'red'); for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) f.box(1.3 + i * 0.3, 1.54 + i * 0.3, 0.35 + j * 0.5, 0.75 + j * 0.5, -0.21, -0.16, 'glass'); f.surround(door, 'ochre', 0.14, 0.05); });
    w.basement(3.1, 4.0); w.basement(4.9, 5.7);
    w.build(0.33, 6.5, null, end); f.box(0.33, 6.5, 0, 0.32, 0, 0.05, 'concrete'); f.box(0.33, 6.5, 2.0, 2.15, 0, 0.08, 'concrete'); f.box(0.33, 6.5, 2.86, 3.02, 0, 0.13, 'ochre');
    f.box(0.33, 6.5, 4.98, 5.1, 0, 0.12, 'red'); f.box(0.33, 6.5, 5.1, 5.4, 0, 0.05, 'green'); for (let k = 0; k <= 8; k++) { const t = 0.42 + k * 0.748; f.box(t - 0.07, t + 0.07, 5.1, 5.45, 0, 0.45, 'red'); f.box(t - 0.06, t + 0.06, 4.75, 5.0, 0, 0.17, 'red'); }
    f.box(0.33, 6.5, 5.4, end, 0, 0.1, 'red'); f.box(-0.1, 6.95, end - 0.2, end - 0.06, 0, 0.62, 'red'); f.box(6.3, 6.42, 0.1, 5.2, 0.05, 0.17, 'bronze'); }
  for (const [f, s] of [[N(-6.5), -1], [S(-0.33), 1]] as const) {
    const w = new Wall(f), t = (x: number) => s * x, H: Hole[] = [];
    for (const x of [8.0, 9.12, 10.24]) { const top = roof(x) - 0.42; w.win(t(x) - 0.4, t(x) + 0.4, 1, 2.95, 4.52, [4.74, Math.min(5.72, top)], 'ochre'); H.push(...w.holes.splice(0)); }
    const ring: P2[] = [[7.32, PLINTH], [X, PLINTH], [X, end], [7.32, roof(7.32)]].map(p => [t(p[0]), p[1]] as P2); f.wall(T.ShapeUtils.area(ring.map(p => new T.Vector2(...p))) > 0 ? ring : ring.reverse(), H, 'brick', 0, 0.2);
    w.basement(t(9.0) - 0.4, t(9.0) + 0.4); f.wall(rect(Math.min(t(7.32), t(X)), Math.max(t(7.32), t(X)), 0, PLINTH), w.holes.splice(0), 'concrete', 0, 0.2); w.draw(); foot(f, Math.min(t(7.32), t(X)), Math.max(t(7.32), t(X)));
    // red raking frieze under the roof
    const r: P2[] = [[7.32, roof(7.32)], [X + 0.6, roof(X + 0.6)], [X + 0.6, roof(X + 0.6) - 0.24], [7.32, roof(7.32) - 0.24]].map(p => [t(p[0]), p[1]] as P2); f.slab(T.ShapeUtils.area(r.map(p => new T.Vector2(...p))) > 0 ? r : r.reverse(), 0, 0.32, 'red');
  }
  { const x1 = X + 0.68, z0 = -6.9, z1 = 0.08, top = (x: number) => roof(x) + 0.09; plane([[7.32, z0], [x1, z0], [x1, z1], [7.32, z1]], top, 'copper');
    const g = E(x1); g.patch(-z1, -z0, top(x1) - 0.1, top(x1), 0, 'copper'); for (const [f, s] of [[N(z0), -1], [S(z1), 1]] as const) { const r: P2[] = [[7.32, top(7.32) - 0.1], [x1, top(x1) - 0.1], [x1, top(x1)], [7.32, top(7.32)]].map(p => [s * p[0], p[1]] as P2); f.face(s > 0 ? r : r.reverse(), [], 0, 'copper'); }
    S(z1).quad([7.32, top(7.32) - 0.1, z0 - z1], [x1, top(x1) - 0.1, z0 - z1], [x1, top(x1) - 0.1, 0], [7.32, top(7.32) - 0.1, 0], 'red'); }
  // red clerestory box where the roof meets the house
  { const f = E(7.32); f.box(0.2, 6.55, 6.4, 6.9, 0, 0.3, 'red'); f.box(0.1, 6.65, 6.9, 7.0, 0, 0.4, 'copper'); for (let k = 0; k < 6; k++) f.box(0.45 + k * 1.02, 1.25 + k * 1.02, 6.56, 6.78, 0.3, 0.35, 'green'); }
}

/** "Moco MUSEUM" in white strokes: a heavy name over thin capitals. */
function moco(f: Front, t0: number, y: number) {
  const line = (pts: P2[], w: number, o: number) => { for (let i = 1; i < pts.length; i++) { const [p, q] = [pts[i - 1], pts[i]], l = Math.hypot(q[0] - p[0], q[1] - p[1]), u = (q[0] - p[0]) / l * w / 2, v = (q[1] - p[1]) / l * w / 2; f.face([[p[0] - u + v, p[1] - v - u], [q[0] + u + v, q[1] + v - u], [q[0] + u - v, q[1] + v + u], [p[0] - u - v, p[1] - v + u]], [], o, 'gold'); } };
  const ring = (t: number, r: number, h: number, a0 = 0, a1 = 360): P2[] => Array.from({length: 11}, (_, k) => { const a = (a0 + (a1 - a0) * k / 10) * Math.PI / 180; return [t + r * Math.cos(a), y + h / 2 + h / 2 * Math.sin(a)]; });
  line([[t0 + 0.05, y + 0.04], [t0 + 0.12, y + 0.7]], 0.06, 0.045); line([[t0 + 0.14, y + 0.68], [t0 + 0.38, y + 0.1]], 0.15, 0.045); line([[t0 + 0.38, y + 0.1], [t0 + 0.62, y + 0.7]], 0.06, 0.045); line([[t0 + 0.68, y + 0.7], [t0 + 0.7, y + 0.04]], 0.16, 0.045);
  line(ring(t0 + 1.08, 0.18, 0.4), 0.12, 0.045); line(ring(t0 + 1.52, 0.17, 0.4, 50, 310), 0.12, 0.045); line(ring(t0 + 1.94, 0.18, 0.4), 0.12, 0.045);
  const M: Record<string, P2[][]> = {M: [[[0, 0], [0.05, 1], [0.5, 0.2], [0.95, 1], [1, 0]]], U: [[[0, 1], [0, 0.2], [0.35, 0], [0.7, 0.2], [0.7, 1]]], S: [[[0.6, 0.85], [0.3, 1], [0, 0.78], [0.6, 0.3], [0.35, 0], [0, 0.15]]], E: [[[0.6, 0], [0, 0], [0, 1], [0.6, 1]], [[0, 0.5], [0.5, 0.5]]]};
  let t = t0 + 0.42; for (const ch of 'MUSEUM') { for (const s of M[ch]) line(s.map(p => [t + p[0] * 0.15, y - 0.3 + p[1] * 0.17]), 0.035, 0.045); t += 0.235; }
}
