/**
 * EYE Filmmuseum (Delugan Meissl, 2011), BAG 0363100012237838: the folded white shell on the IJ.
 *
 * Every corner below was measured by sighting it in two to eight Gemeente Amsterdam panoramas and intersecting the lines (CC BY 4.0;
 * recording_2024-10-21_08-31-01_01937, _01942, _01952, _01968, _01973, _01977, _02144, _02146, _02148, _02153, _02169;
 * recording_2024-10-21_09-31-05_00011, _00014; recording_2024-10-21_10-00-27_00058; TMX7316010203-001587_pano_0000_002485, _002488;
 * TMX7316010203-001976_pano_0000_000171; TMX7316010203-002569_pano_0000_001790). The sights agree to about 0.2 m. Roof folds: 3DBAG LoD2.2.
 *
 * Native metres from the anchor: [x east, y up, z south]; y = 0 is 1.1 m +NAP.
 */
import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
type Colour = Parameters<BuildingTools['add']>[1];
type P3 = [number, number, number];
type V2 = [number, number];

// Walls reach FOOT below the model origin: the game seats a landmark on the lowest relief within 3 m of its anchor, and the relief under
// the west end is 0.27-0.28 m lower than there (feedback d1423818 "floating wall on the left"). eye-filmmuseum-spec.json belowGroundMetres.
const FOOT = -0.6;
// Palette names carry other materials here: stone = panel joints and rail tops, gold = dark steel bars, canopyGlass = balustrades,
// green = ground-floor glass, copper = pale curtains, pink = the name on the glass, concrete = service doors, greyBrick = balcony floor,
// ochre and bronze = weathered timber of the stairs.

const At: P3 = [-53.1, 13, -40], Al: P3 = [-55.3, 8.3, -41], Bt: P3 = [-23.2, 14, -42], Bl: P3 = [-26.2, 7, -43.4], Bb: P3 = [-9.2, FOOT, -19.5];
const Ct: P3 = [-2.4, 17.4, -16.4], Cb: P3 = [-0.1, FOOT, -8.1], D: P3 = [24.3, 24.6, -4.1];
const Et: P3 = [55.1, 23.9, 12.9], El: P3 = [48.4, 15.15, 12.7], Ft: P3 = [55.1, 23.65, 31.4], Fl: P3 = [49.4, 16.6, 32.75], Gt: P3 = [25.8, 23.8, 29.1];
const It: P3 = [-20.15, 11.1, 25.8], Il: P3 = [-20.25, 9.3, 25.95], Kt: P3 = [-40.1, 11.6, 16.7], Kl: P3 = [-41, 9.6, 16.8], L: P3 = [-47, 15, -20];
/** Roof folds inside the outline (3DBAG). */
const M: P3 = [-5, 19, 3], J: P3 = [-34, 11.9, 17.4], N: P3 = [15.5, 24.4, 9.7], Q0: P3 = [6.5, 22, 8];
/** The west opening onto the balcony and the shell's lower edge. */
const V1: P3 = [-47.3, 10.7, -11.1], V2: P3 = [-44.3, 4.1, 13.8], W: P3 = [-50.9, 3, -11], Mt: P3 = [-41.4, 4, 24.1], Ml: P3 = [-41.7, 3.02, 24.4];
/** Balcony slab: its underside kinks down to the steps, its corner starts the white ramp facet. */
const N1: P3 = [16.4, 2.83, 30.75], N2: P3 = [20.4, 1.4, 29.6], N3: P3 = [25.8, 4, 30.1], N4: P3 = [39.5, 1.4, 54.9];
/** The diagonal white band: from the balcony to the prow. */
const P1: P3 = [-12.6, 4, 23.4], P2: P3 = [-4.75, 4, 24.5], Q: P3 = [1.75, 11.25, 25.4], R: P3 = [17.9, 9.45, 27.3], R2: P3 = [15.5, 4, 27];
/** Glass of the restaurant behind the balcony. */
const U0: P3 = [-36.4, 4, 14.9], U1: P3 = [-27.4, 4, 21.2], U0t: P3 = [-36.4, 10.1, 14.9], U1t: P3 = [-27.4, 9.4, 21.3], U2: P3 = [-42, 4, -5], U2t: P3 = [-42, 10.6, -5];
/** Entrance glass under the prow. */
const St: P3 = [25.1, 10.65, 24], Sg: P3 = [20.9, FOOT, 23.7], Sb: P3 = [22.617, 4, 23.823], Tt: P3 = [27.75, 9.35, 3.85], Tb: P3 = [21.8, FOOT, 4.4];
/** Closed service core under the north overhang. */
const X1: P3 = [-28.4, 3.3, -29.1], X2: P3 = [-46.2, 3.25, -28.1], X3: P3 = [-45, 3, -9.4];
/** Ground-floor glass under the balcony. */
const L0: P3 = [-43.8, 3, 5.4], L1: P3 = [-26.6, 3, 25], L2: P3 = [16.9, 2.8, 27.3], L3: P3 = [20.8, 1.3, 27.2];

const v = (p: P3) => new T.Vector3(...p);
const mix = (a: P3, b: P3, t: number): P3 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
const ground = (p: P3, y = FOOT): P3 => [p[0], y, p[2]];

/** A folded panel: its triangles, facing `out`, with a flat coordinate system to draw lines on it. */
class Panel {
  readonly tris: [P3, P3, P3][] = [];
  private readonly u: T.Vector3; private readonly w: T.Vector3; private readonly n: T.Vector3; private readonly o: T.Vector3;
  constructor(readonly ring: P3[], out: P3) {
    const n = new T.Vector3();
    ring.forEach((p, i) => { const q = ring[(i + 1) % ring.length]; n.x += (p[1] - q[1]) * (p[2] + q[2]); n.y += (p[2] - q[2]) * (p[0] + q[0]); n.z += (p[0] - q[0]) * (p[1] + q[1]); });
    n.normalize(); if (n.dot(v(out)) < 0) n.negate();
    this.n = n; this.o = v(ring[0]);
    this.u = new T.Vector3(0, 1, 0).cross(n); if (this.u.lengthSq() < 0.02) this.u.set(1, 0, 0).addScaledVector(n, -n.x); this.u.normalize();
    this.w = n.clone().cross(this.u);
    const flat = ring.map(p => this.flat(p)), pts = flat.map(p => new T.Vector2(...p));
    for (const [a, b, c] of T.ShapeUtils.triangulateShape(pts, [])) {
      const s = (pts[b].x - pts[a].x) * (pts[c].y - pts[a].y) - (pts[b].y - pts[a].y) * (pts[c].x - pts[a].x);
      this.tris.push(s > 0 ? [ring[a], ring[b], ring[c]] : [ring[a], ring[c], ring[b]]);
    }
  }
  flat(p: P3): V2 { const d = v(p).sub(this.o); return [d.dot(this.u), d.dot(this.w)]; }
  /** Back from the flat system onto triangle k, `off` metres in front of it. */
  private lift(k: number, p: V2, off: number): P3 {
    const [a, b, c] = this.tris[k], A = this.flat(a), B = this.flat(b), C = this.flat(c), det = (B[0] - A[0]) * (C[1] - A[1]) - (B[1] - A[1]) * (C[0] - A[0]);
    const s = ((p[0] - A[0]) * (C[1] - A[1]) - (p[1] - A[1]) * (C[0] - A[0])) / det, t = ((B[0] - A[0]) * (p[1] - A[1]) - (B[1] - A[1]) * (p[0] - A[0])) / det;
    const r = v(a).addScaledVector(v(b).sub(v(a)), s).addScaledVector(v(c).sub(v(a)), t).addScaledVector(v(b).sub(v(a)).cross(v(c).sub(v(a))).normalize(), off);
    return [r.x, r.y, r.z];
  }
  /** Flat stripes along the segments, cut to the panel. */
  stripes(segments: [V2, V2][], width: number, off: number): number[] {
    const out: number[] = [];
    this.tris.forEach((tri, k) => {
      const F = tri.map(p => this.flat(p));
      for (const [p, q] of segments) {
        const len = Math.hypot(q[0] - p[0], q[1] - p[1]); if (len < 1e-6) continue;
        const nx = -(q[1] - p[1]) / len * width / 2, ny = (q[0] - p[0]) / len * width / 2;
        let poly: V2[] = [[p[0] - nx, p[1] - ny], [q[0] - nx, q[1] - ny], [q[0] + nx, q[1] + ny], [p[0] + nx, p[1] + ny]];
        for (let i = 0; i < 3 && poly.length; i++) {
          const a = F[i], b = F[(i + 1) % 3], side = (r: V2) => (b[0] - a[0]) * (r[1] - a[1]) - (b[1] - a[1]) * (r[0] - a[0]), next: V2[] = [];
          poly.forEach((r, j) => { const s = poly[(j + 1) % poly.length], d0 = side(r), d1 = side(s); if (d0 >= 0) next.push(r); if (d0 * d1 < 0) { const t = d0 / (d0 - d1); next.push([r[0] + (s[0] - r[0]) * t, r[1] + (s[1] - r[1]) * t]); } });
          poly = next;
        }
        let area = 0; poly.forEach((r, j) => { const s = poly[(j + 1) % poly.length]; area += r[0] * s[1] - s[0] * r[1]; });
        if (Math.abs(area) < 0.004) continue;
        const P = poly.map(r => this.lift(k, r, off));
        for (let i = 1; i + 1 < P.length; i++) out.push(...P[0], ...P[i], ...P[i + 1]);
      }
    });
    return out;
  }
}

/** The shell's cladding: hexagons of three rhombic panels, turned one way or the other, some joints left out where panels run on. */
function cladding(panel: Panel, side: number, seed: number): [V2, V2][] {
  const F = panel.ring.map(p => panel.flat(p)), x0 = Math.min(...F.map(p => p[0])), x1 = Math.max(...F.map(p => p[0])), y0 = Math.min(...F.map(p => p[1])), y1 = Math.max(...F.map(p => p[1]));
  const out: [V2, V2][] = [], dx = side * Math.sqrt(3), dy = side * 1.5;
  const roll = (i: number, j: number, k: number) => { const s = Math.sin(i * 127.1 + j * 311.7 + k * 74.7 + seed * 19.3) * 43758.5453; return s - Math.floor(s); };
  for (let j = Math.floor(y0 / dy) - 1; j <= Math.ceil(y1 / dy) + 1; j++) for (let i = Math.floor(x0 / dx) - 1; i <= Math.ceil(x1 / dx) + 1; i++) {
    const cx = (i + (((j % 2) + 2) % 2) / 2) * dx, cy = j * dy, at = (k: number): V2 => [cx + side * Math.sin(k * Math.PI / 3), cy + side * Math.cos(k * Math.PI / 3)];
    for (let k = 0; k < 3; k++) if (roll(i, j, k) > 0.12) out.push([at(k), at(k + 1)]);
    const turn = roll(i, j, 7) > 0.5 ? 1 : 0;
    for (let k = 0; k < 3; k++) if (roll(i, j, 10 + k) > 0.1) out.push([[cx, cy], at(2 * k + turn)]);
  }
  return out;
}

export function buildEye(_w: number, _d: number, b: BuildingTools) {
  const add = (pos: number[], c: Colour) => { if (!pos.length) return; const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); b.add(g, c); };
  const face = (ring: P3[], c: Colour, out: P3) => { const p = new Panel(ring, out); add(p.tris.flat(2), c); return p; };
  let seed = 0;
  /** White shell panel with its joint pattern. */
  const shell = (ring: P3[], out: P3, side = 1.35) => { const p = face(ring, 'white', out); add(p.stripes(cladding(p, side, ++seed), 0.055, 0.045), 'stone'); return p; };
  /** Glass wall between a bottom and a top edge with upright bars, and cross bars at the given heights (share of the height). */
  const glazing = (a: P3, q: P3, qt: P3, at: P3, out: P3, step: number, rows: number[], c: Colour = 'glass', dark: Colour = 'gold') => {
    const p = face([a, q, qt, at], c, out), n = Math.max(1, Math.round(Math.hypot(q[0] - a[0], q[2] - a[2]) / step)), seg: [V2, V2][] = [];
    for (let i = 0; i <= n; i++) seg.push([p.flat(mix(a, q, i / n)), p.flat(mix(at, qt, i / n))]);
    for (const r of rows) seg.push([p.flat(mix(a, at, r)), p.flat(mix(q, qt, r))]);
    add(p.stripes(seg, 0.1, 0.04), dark);
    return p;
  };
  /** Glass balustrade on a slab edge, seen from both sides. */
  const rail = (a: P3, q: P3, h = 1.05) => {
    face([a, q, [q[0], q[1] + h, q[2]], [a[0], a[1] + h, a[2]]], 'canopyGlass', [q[2] - a[2], 0, a[0] - q[0]]);
    const d = v(q).sub(v(a)), g = new T.BoxGeometry(d.length(), 0.05, 0.05); g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(1, 0, 0), d.clone().normalize()));
    const m = mix(a, q, 0.5); g.translate(m[0], m[1] + h + 0.02, m[2]); b.add(g, 'stone');
  };

  // --- Roof folds ----------------------------------------------------------------------------------------------------------------------------
  const up: P3 = [0, 1, 0];
  for (const r of [[At, Bt, Ct, M, L], [L, M, J, Kt], [Ct, D, N, M], [D, Et, Ft, Gt, N], [M, N, Q0], [Q0, N, Gt], [M, Q0, Gt, J], [J, Gt, It], [Kt, J, It]] as P3[][]) face(r, 'white', up);

  // --- The shell's outer panels ---------------------------------------------------------------------------------------------------------------
  shell([Bt, At, Al, Bl], [0, 0, -1]);
  shell([Ct, Bt, Bl, Bb, Cb], [0.7, 0, -0.7]);
  shell([Et, D, Ct, Cb, Tt, El], [0.4, 0, -0.9]);
  shell([Ft, Et, El, Fl], [1, -0.2, 0]);
  const south: P3 = [0, 0, 1], west: P3 = [-1, 0, 0], down: P3 = [0, -1, 0];
  shell([Kt, It, Il, Kl], south);
  const fascia = shell([It, Gt, Ft, Fl, Il], south);
  for (const r of [[At, L, Kt, Kl, V1], [At, V1, W, Al], [V1, V2, W], [V2, Ml, W], [V2, Mt, Ml]] as P3[][]) shell(r, west);
  // the parapet between the west opening and the balcony has a thickness
  const V1i: P3 = [V1[0] + 0.4, V1[1], V1[2]], V2i: P3 = [V2[0] + 0.4, 4, V2[2]], V0i: P3 = [V1i[0], 4, V1i[2]];
  face([V1, V2, V2i, V1i], 'white', [0.2, 0.7, 0.7]); face([V1i, V2i, V0i], 'white', [1, 0, 0]);
  face([V0i, U2, U2t, V1i], 'white', south); face([V1, V1i, U2t], 'white', down);
  // the slanted window high in the fascia, read off its plane
  {
    const F = (p: P3) => fascia.flat(p), a = F(mix(It, Gt, 0.985)), e = F(mix(It, Gt, 0.885)), slope: V2 = [a[0] - e[0], a[1] - e[1]], len = Math.hypot(...slope), ux: V2 = [slope[0] / len, slope[1] / len];
    const lean: V2 = [-0.5, -0.87], inset = 0.35, wide = 3.1, tall = 5.6, corner = (s: number, t: number): V2 => [a[0] - ux[0] * s + lean[0] * (t + inset), a[1] - ux[1] * s + lean[1] * (t + inset)];
    // one wide stripe is the pane itself, as a parallelogram of thin strips
    const strips: [V2, V2][] = []; for (let k = 0; k < 14; k++) strips.push([corner(0, (k + 0.5) * tall / 14), corner(wide, (k + 0.5) * tall / 14)]);
    add(fascia.stripes(strips, tall / 14 * 0.9, 0.07), 'glass');
    add(fascia.stripes([...[0, 1, 2, 3].map((k): [V2, V2] => [corner(0, k * tall / 3), corner(wide, k * tall / 3)]), [corner(0, 0), corner(0, tall)], [corner(wide, 0), corner(wide, tall)]], 0.12, 0.11), 'gold');
  }

  // --- Undersides ------------------------------------------------------------------------------------------------------------------------------
  shell([Fl, El, Tt, St, R], down);
  face([Tt, St, Sb, Sg, Tb], 'green', [1, 0, 0]);
  face([Kl, V1, U2t, U0t], 'white', down); face([Kl, U0t, U1t, Il], 'white', down); face([Il, U1t, Q], 'white', down); face([Il, Q, Fl], 'white', down);
  shell([Bl, Al, X2, X1], [0, -0.7, -0.7]); face([Bl, X1, Bb], 'white', down);
  face([Al, X2, X3, W], 'white', down); face([W, X3, L0, L1, Ml], 'white', down); face([Ml, L1, L2, N1], 'white', down); face([N1, L2, L3, N2], 'white', down);

  // --- The diagonal band and the glass behind the balcony --------------------------------------------------------------------------------------
  shell([P1, P2, R, Fl, Q], south);
  glazing(U2, U0, U0t, U2t, [-0.8, 0, 0.5], 1.5, [0.55]);
  glazing(U0, U1, U1t, U0t, [-0.5, 0, 0.8], 1.6, [0.55]);
  {
    const p = face([U1, P1, Q, U1t], 'glass', south), seg: [V2, V2][] = [];
    const top = (x: number): P3 => { const t = (x - U1[0]) / (Q[0] - U1[0]); return mix(U1t, Q, t); }, foot = (x: number): P3 => x <= P1[0] ? mix(U1, P1, (x - U1[0]) / (P1[0] - U1[0])) : mix(P1, Q, (x - P1[0]) / (Q[0] - P1[0]));
    for (let x = U1[0]; x < Q[0] - 0.5; x += 2.05) seg.push([p.flat(foot(x)), p.flat(top(x))]);
    for (let x = U1[0], k = 0; x < Q[0] - 4; x += 2.05, k++) { const y = [6.6, 7.6, 5.9, 7.1][k % 4], y2 = foot(x)[1] + 0.3; if (y > y2) seg.push([p.flat([x, y, foot(x)[2]]), p.flat([x + 2.05, y, foot(x + 2.05)[2]])]); }
    add(p.stripes(seg, 0.09, 0.04), 'gold');
    // the double door onto the balcony
    const dz = (x: number) => mix(U1, P1, (x - U1[0]) / (P1[0] - U1[0]))[2];
    const door: [V2, V2][] = [[-19.9, -17.9], [-18.9, -18.9]].flatMap(([a, e]): [V2, V2][] => a === e ? [[p.flat([a, 4, dz(a)]), p.flat([a, 6.4, dz(a)])]] : [[p.flat([a, 4, dz(a)]), p.flat([a, 6.4, dz(a)])], [p.flat([e, 4, dz(e)]), p.flat([e, 6.4, dz(e)])], [p.flat([a, 6.4, dz(a)]), p.flat([e, 6.4, dz(e)])]]);
    add(p.stripes(door, 0.2, 0.08), 'gold');
  }
  {
    const p = face([P2, R2, R], 'glass', south), seg: [V2, V2][] = [];
    for (let x = P2[0] + 2.05; x < R2[0] + 0.1; x += 2.05) { const t = (x - P2[0]) / (R2[0] - P2[0]), s = (x - P2[0]) / (R[0] - P2[0]); seg.push([p.flat(mix(P2, R2, t)), p.flat(mix(P2, R, s))]); }
    add(p.stripes(seg, 0.09, 0.04), 'gold');
    add(p.stripes([[p.flat(R2), p.flat(R)]], 0.5, 0.09), 'gold');
  }
  // white wall beside the entrance, with its glass doors
  {
    const p = face([R2, Sb, St, R], 'white', south), at = (t: number, h: number): V2 => { const q = mix(R2, Sb, t); return p.flat([q[0], q[1] + h, q[2]]); };
    const bars = (t0: number, t1: number, h: number, c: Colour, off: number) => { const n = 6, s: [V2, V2][] = []; for (let k = 0; k < n; k++) s.push([at(t0, h * (k + 0.5) / n), at(t1, h * (k + 0.5) / n)]); add(p.stripes(s, h / n * 1.0, off), c); };
    bars(0.14, 0.5, 2.55, 'glass', 0.04);
    add(p.stripes([[at(0.32, 0), at(0.32, 2.55)], [at(0.14, 0), at(0.14, 2.6)], [at(0.5, 0), at(0.5, 2.6)], [at(0.13, 2.6), at(0.51, 2.6)]], 0.1, 0.09), 'gold');
    bars(0.79, 0.87, 1.5, 'gold', 0.04);
  }

  // --- Entrance glass under the prow, leaning outward, with the name ----------------------------------------------------------------------------
  {
    const p = new Panel([Tt, St, Sg, Tb], [1, 0, 0]), at = (t: number, h: number): P3 => mix(mix(Sg, Tb, t), mix(St, Tt, t), h), seg: [V2, V2][] = [];
    for (let k = 0; k <= 11; k++) seg.push([p.flat(at(k / 11, 0)), p.flat(at(k / 11, 1))]);
    add(p.stripes(seg, 0.1, 0.04), 'gold');
    add(p.stripes([0.4, 0.79].map((h): [V2, V2] => [p.flat(at(0, h)), p.flat(at(1, h))]), 0.22, 0.05), 'gold');
    // eye symbol and lettering: strokes in the glass plane; s runs along the wall away from the stairs, t up
    const O = p.flat(at(0.585, 0.8)), X = p.flat(at(0.7, 0.825)), lx = Math.hypot(X[0] - O[0], X[1] - O[1]), ex: V2 = [(X[0] - O[0]) / lx, (X[1] - O[1]) / lx], ey: V2 = ex[0] > 0 ? [-ex[1], ex[0]] : [ex[1], -ex[0]];
    const w = (s: number, t: number): V2 => [O[0] + (ex[0] * s + ey[0] * t) * 1.25, O[1] + (ex[1] * s + ey[1] * t) * 1.25], line = (pts: V2[]): [V2, V2][] => pts.slice(1).map((q, i) => [w(...pts[i]), w(...q)]);
    const arc = (cx: number, cy: number, rx: number, ry: number, a0: number, a1: number, n = 12): V2[] => Array.from({length: n + 1}, (_, i) => { const a = (a0 + (a1 - a0) * i / n) * Math.PI / 180; return [cx + rx * Math.cos(a), cy + ry * Math.sin(a)]; });
    const e = (x: number) => [...line(arc(x, 0.55, 0.52, 0.55, 0, 320)), ...line([[x - 0.52, 0.55], [x + 0.52, 0.55]])];
    const lens = (sign: number): V2[] => Array.from({length: 13}, (_, i) => { const u = -1 + i / 6; return [u * 1.35, 0.6 + sign * 0.85 * Math.cos(u * Math.PI / 2) ** 0.8]; });
    add(p.stripes([...line(lens(1)), ...line(lens(-1)), ...e(2.4), ...line([[3.15, 1.1], [3.65, 0.02]]), ...line([[4.15, 1.1], [3.5, -0.5]]), ...e(4.9)], 0.26, 0.1), 'pink');
  }
  glazing(Tb, Cb, mix(Cb, Tt, 0.02), Tt, [0.4, 0, -0.9], 1.7, [0.45], 'green');

  // --- Ground floor ------------------------------------------------------------------------------------------------------------------------------
  const low = (p: P3) => ground(p);
  const core = (a: P3, q: P3, out: P3) => face([low(a), low(q), q, a], 'white', out);
  core(X1, X2, [0, 0, -1]); core(X2, X3, west); face([low(X1), Bb, X1], 'white', [1, 0, -0.5]);
  {
    const p = new Panel([low(X1), low(X2), X2, X1], [0, 0, -1]), len = Math.hypot(X2[0] - X1[0], X2[2] - X1[2]), at = (s: number, h: number): V2 => p.flat(mix([X1[0], h, X1[2]], [X2[0], h, X2[2]], s / len));
    add(p.stripes([0.95, 2.1, 2.75].map((h): [V2, V2] => [at(0, h), at(len, h)]).concat([1.5, 3.6, 9.6, 13.8, 16].map((s): [V2, V2] => [at(s, 0), at(s, 3)])), 0.05, 0.045), 'stone');
    for (const s of [4.9, 8.2, 11.8]) { add(p.stripes([[at(s, 0), at(s, 2.35)]], 1.5, 0.05), 'gold'); add(p.stripes([[at(s + 0.35, 0.1), at(s + 0.35, 2.25)]], 0.6, 0.09), 'concrete'); }
  }
  // vents in the recess of the north overhang
  {
    const p = new Panel([Bl, X1, Bb], down), a = p.flat(mix(mix(Bl, X1, 0.25), Bb, 0.25)), q = p.flat(mix(mix(Bl, X1, 0.3), Bb, 0.62)); add(p.stripes([[a, q]], 1.3, 0.04), 'gold');
  }
  core(X3, L0, west);
  glazing(low(L0), low(L1), L1, L0, [-0.7, 0, 0.7], 1.65, []);
  const hall = glazing(low(L1), low(L2), L2, L1, south, 2.1, [], 'green');
  add(hall.stripes([0.02, 0.09, 0.15, 0.23, 0.38, 0.53, 0.68, 0.83, 0.95].map((t): [V2, V2] => [hall.flat(mix(low(L1), low(L2), t)), hall.flat(mix(L1, L2, t))]), 0.62, 0.085), 'copper');
  glazing(low(L2), low(L3), L3, L2, south, 1.7, [], 'green');
  for (const t of [0.42, 0.62]) { const g = new Panel([low(L0), low(L1), L1, L0], [-0.7, 0, 0.7]); add(g.stripes([[g.flat(mix(low(L0), low(L1), t)), g.flat(mix(L0, L1, t))]], 0.28, 0.08), 'gold'); }
  face([low(L3), low(Sg), Sb, N3, N2, L3], 'ochre', [1, 0, 0]);

  // --- Balcony slab, balustrade and the white facet down to the steps ---------------------------------------------------------------------------
  shell([Mt, N3, N2, N1, Ml], south, 1.3);
  face([Mt, N3, Sb, R2, P2, P1, U1, U0, U2, V0i, V2i, V2], 'greyBrick', up);
  rail(Mt, N3); rail(V2, Mt);
  rail([U0[0] - 3.4, 4, U0[2] - 6], [V2[0] + 0.5, 4, V2[2] - 0.4], 1.6);
  shell([N3, N2, N4], [-0.7, 0.6, 0.3], 1.9);
  rail(N3, N4);
  // the side ramp along the west lawn
  {
    const foot: P3 = [-56.7, 0.4, -36.4], bend: P3 = [-53.4, 0.2, -23.8], inner: P3 = [-51.6, 2.15, -14.5], end: P3 = [-50.7, 2.95, -11.2], in2 = (p: P3): P3 => [p[0] + 2.4, p[1], p[2] - 0.5];
    const edge = [foot, end, inner, bend, ground(bend, -0.5), ground(foot, -0.5)];
    const p = face(edge, 'white', west); add(p.stripes(cladding(p, 1.3, 40), 0.055, 0.045), 'stone'); face(edge.map(in2), 'white', [1, 0, 0]);
    face([foot, end, in2(end), in2(foot)], 'greyBrick', up); face([bend, inner, in2(inner), in2(bend)], 'white', down); face([inner, end, in2(end), in2(inner)], 'white', down);
    face([foot, ground(foot, -0.5), in2(ground(foot, -0.5)), in2(foot)], 'white', [0, 0, -1]); face([bend, ground(bend, -0.5), in2(ground(bend, -0.5)), in2(bend)], 'white', [0, 0, 1]);
    rail(foot, end);
  }

  // --- The timber stairs -------------------------------------------------------------------------------------------------------------------------
  {
    // Outline: the mapped stair footprint (OSM way 1207014127) with the edge of the white facet as its west side.
    const plan: V2[] = [[N3[0], N3[2]], [N4[0], N4[2]], [41.6, 57.8], [48.7, 59.3], [49.5, 58.8], [33.7, 26.3], [28.9, 24.7], [25, 24]], dir: V2 = [0.437, 0.9], K = 24, TOP = 3.95;
    const at = (p: V2) => p[0] * dir[0] + p[1] * dir[1], lo = 25 * dir[0] + 30.1 * dir[1], hi = Math.max(...plan.map(at));
    const cut = (r: V2[], d: number, keepBelow: boolean): V2[] => { const o: V2[] = []; r.forEach((p, i) => { const q = r[(i + 1) % r.length], a = at(p) - d, c = at(q) - d, s = keepBelow ? -1 : 1; if (a * s >= 0) o.push(p); if (a * c < 0) { const t = a / (a - c); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return o; };
    // The east flank is seating as well: LEVELS steps from the ground to the top, so every tread stops short of the outline by its height.
    const E0: V2 = plan[5], E1: V2 = plan[4], el = Math.hypot(E1[0] - E0[0], E1[1] - E0[1]), en: V2 = [(E1[1] - E0[1]) / el, -(E1[0] - E0[0]) / el], LEVELS = 12, RISE = TOP / LEVELS, TREAD = 0.32;
    const side = (p: V2) => (p[0] - E0[0]) * en[0] + (p[1] - E0[1]) * en[1];
    const clip = (r: V2[], f: (p: V2) => number): V2[] => { const o: V2[] = []; r.forEach((p, i) => { const q = r[(i + 1) % r.length], a = f(p), c = f(q); if (a >= 0) o.push(p); if (a * c < 0) { const t = a / (a - c); o.push([p[0] + (q[0] - p[0]) * t, p[1] + (q[1] - p[1]) * t]); } }); return o; };
    const heightAt = (d: number) => TOP * (1 - Math.max(0, Math.ceil(K * (d - lo) / (hi - lo) - 1e-6)) / (K + 1));
    for (let k = 0; k <= K; k++) {
      const y = TOP * (1 - k / (K + 1)), below = TOP * (1 - (k + 1) / (K + 1)), inset = Math.floor(y / RISE + 1e-6) * TREAD;
      const r = clip(cut(cut(plan, k === 0 ? -1e3 : lo + (hi - lo) * (k - 1) / K, false), lo + (hi - lo) * k / K, true), p => -side(p) - inset); if (r.length < 3) continue;
      face(r.map(([x, z]): P3 => [x, y, z]), k % 6 === 0 ? 'bronze' : 'ochre', up);
      const c = r.reduce((s, w) => [s[0] + w[0] / r.length, s[1] + w[1] / r.length] as V2, [0, 0] as V2);
      r.forEach((p, i) => {
        const q = r[(i + 1) % r.length], level = Math.abs(at(p) - at(q)) < 1e-6, front = level && Math.abs(at(p) - (lo + (hi - lo) * k / K)) < 1e-6; if (level && !front) return;
        const flank = Math.abs(side(p) + inset) < 1e-6 && Math.abs(side(q) + inset) < 1e-6, yb = front ? below : flank ? y - (y / RISE - Math.floor(y / RISE + 1e-6)) * RISE : FOOT;
        if (y - yb < 0.01) return;
        const out: P3 = front ? [dir[0], 0, dir[1]] : [q[1] - p[1], 0, p[0] - q[0]], s = Math.sign(out[0] * ((p[0] + q[0]) / 2 - c[0]) + out[2] * ((p[1] + q[1]) / 2 - c[1])) || 1;
        face([[p[0], y, p[1]], [q[0], y, q[1]], [q[0], yb, q[1]], [p[0], yb, p[1]]], 'ochre', [out[0] * s, 0, out[2] * s]);
      });
    }
    for (let j = 1; j <= LEVELS; j++) {
      // the j-th seat runs from the entrance end to where the stair has come down to its height
      const y = j * RISE, d0 = (j - 1) * TREAD, d1 = j * TREAD, p = (t: number, d: number, h: number): P3 => [E0[0] + (E1[0] - E0[0]) * t - en[0] * d, h, E0[1] + (E1[1] - E0[1]) * t - en[1] * d];
      let t = 1; while (t > 0 && heightAt(at([p(t, d1, 0)[0], p(t, d1, 0)[2]])) < y - 1e-6) t -= 0.01;
      if (t <= 0) continue;
      if (j < LEVELS) face([p(0, d0, y), p(t, d0, y), p(t, d1, y), p(0, d1, y)], 'ochre', up);
      const yb = j === 1 ? FOOT : y - RISE; face([p(0, d0, y), p(t, d0, y), p(t, d0, yb), p(0, d0, yb)], 'ochre', [en[0], 0, en[1]]);
      face([p(t, d0, y), p(t, d1, y), p(t, d1, yb), p(t, d0, yb)], 'ochre', [dir[0], 0, dir[1]]); face([p(0, d0, y), p(0, d1, y), p(0, d1, FOOT), p(0, d0, FOOT)], 'bronze', [-dir[0], 0, -dir[1]]);
    }
    // seating steps down the west side, from the facet's edge to the quay
    const e: V2 = [N4[0] - N2[0], N4[2] - N2[2]], l = Math.hypot(...e), n: V2 = [-e[1] / l, e[0] / l], S = 4;
    for (let k = 0; k < S; k++) {
      const y = 1.32 * (1 - k / S), d0 = k * 0.5, d1 = d0 + 0.5, p = (t: number, d: number, yy: number): P3 => [N2[0] + e[0] * t + n[0] * d, yy, N2[2] + e[1] * t + n[1] * d], t0 = 0.02 + k * 0.02, t1 = 1.08;
      face([p(t0, d0, y), p(t1, d0, y), p(t1, d1, y), p(t0, d1, y)], 'ochre', up); face([p(t0, d1, y), p(t1, d1, y), p(t1, d1, k === S - 1 ? FOOT : 1.32 * (1 - (k + 1) / S)), p(t0, d1, k === S - 1 ? FOOT : 1.32 * (1 - (k + 1) / S))], 'ochre', [n[0], 0, n[1]]);
      for (const [t, s] of [[t0, -1], [t1, 1]] as const) face([p(t, d0, y), p(t, d1, y), p(t, d1, FOOT), p(t, d0, FOOT)], 'ochre', [e[0] * s, 0, e[1] * s]);
    }
    face([N2, N4, ground(N4), ground(N2)], 'ochre', [n[0], 0, n[1]]);
    // handrail down the middle of the stair
    rail([30.2, 3.35, 32], [41.8, 0.65, 55.9], 1.2);
  }
}
