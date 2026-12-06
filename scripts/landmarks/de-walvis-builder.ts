import * as T from 'three';
import type {BuildingTools} from './cultural-builders';
import {frameFor, at, type Frame, type P} from './zone-wall-kit';
import {fitsOutline, outlineHoledWall, polyAt, type TY} from '../../src/canalRecall/landmarks/outlineHoledWall';
import type {HoledOpening, WallQuad} from '../../src/canalRecall/landmarks/holedWall';
import source from './de-walvis-footprints.json';

type C = Parameters<BuildingTools['add']>[1];
/**
 * DE WALVIS (The Whale), Baron G.A. Tindalplein / Ertskade, Sporenburg (BAG pand 0363100012076936, 2001; Frits van Dongen,
 * de Architekten Cie., 1995-2000, 214 dwellings over shops and a car park). A closed ring of flats round a long courtyard,
 * clad all over in pre-weathered zinc, whose two short ends are lifted off the ground (the underside climbs from the first
 * floor to about the third) and whose roof dips into a shallow valley across the middle, so the long sides read as a whale's
 * back: low in the middle, high at both ends, the north-west end the highest.
 *
 * Massing (scripts/landmarks/de-walvis-footprints.json): the BAG ring is a 102.0 x 51.9 m rectangle. Long axis s from the
 * north-west end (corners C, D) to the south-east end (A, B), w across from the south-west side (D-A) to the north-east (C-B).
 * Roof: a shallow valley across the middle between the high ends (SIDE_DA / SIDE_CB below: 3DBAG corners where the photos
 * agree, storey counts from the panoramas where they do not).
 * Courtyard (open to the sky) from the 2025 PDOK orthophoto: s 17..90, w 12..37.
 * Underside: read from the 2022-04 / 2024-10 Gemeente Amsterdam panoramas (CC BY 4.0) round the block (inventory): a glazed
 * shop plinth to 4.5 m under the long wings, zinc with glazed shop bays, set 0.6 m back; under the end wings the soffit slopes from 4.5 m at the courtyard
 * end up to about three storeys at the facade (9.5 m north-west, 8.5 m south-east), open on slender round columns and raked
 * struts round a two-storey glazed entrance hall.
 * Fronts: zinc with windows in a scattered, storey-staggered rhythm, narrow lights and wide French-balcony doors with a rail;
 * the openings are cut through the real outline (outlineHoledWall) and set 0.22 m in.
 */
const RING = source.nativeRing as P[];
const D: P = [-52.507, -27.478], A: P = [3.423, 57.813], B: P = [46.811, 29.296], Cc: P = [-9.123, -55.947];
const LEN = Math.hypot(A[0] - D[0], A[1] - D[1]), WID = Math.hypot(B[0] - A[0], B[1] - A[1]);
const U: P = [(A[0] - D[0]) / LEN, (A[1] - D[1]) / LEN], V: P = [(B[0] - A[0]) / WID, (B[1] - A[1]) / WID];
const xz = (s: number, w: number): P => [D[0] + U[0] * s + V[0] * w, D[1] + U[1] * s + V[1] * w];
const sw = (p: P): P => [(p[0] - D[0]) * U[0] + (p[1] - D[1]) * U[1], (p[0] - D[0]) * V[0] + (p[1] - D[1]) * V[1]];

/**
 * Roof edge profiles along the two long sides (s, height), joined straight across the width: a ruled surface that dips to a
 * shallow valley. The north-west corners are 3DBAG's (D 31.7, C 39.1) and so is the south-west corner (A 32.2). The valley ends
 * keep 3DBAG's positions (s 40.8 on D-A, s 69.4 on C-B), but not its 21 m: the 2022 panorama square-on to the middle of the
 * north-east side counts nine storeys over the 4.5 m plinth (about 31 m), and the Commons views of both long sides show the
 * edge only dipping a storey or two before rising to the ends. B (3DBAG 27.0) is drawn at 33 m: nine storeys over the 8.5 m lift
 * in the 2022 corner panorama.
 */
const SIDE_DA: [number, number][] = [[0, 31.7], [40.8, 30.0], [102, 32.2]];
const SIDE_CB: [number, number][] = [[0, 39.1], [69.4, 31.0], [102, 33.0]];
const prof = (line: [number, number][], s: number) => { const t = Math.max(0, Math.min(LEN, s)); for (let i = 0; i + 1 < line.length; i++) if (t <= line[i + 1][0] || i + 2 === line.length) { const [a, ha] = line[i], [b, hb] = line[i + 1]; return ha + (hb - ha) * (t - a) / (b - a); } return line[0][1]; };
export const roofAt = (s: number, w: number) => { const f = Math.max(0, Math.min(1, w / WID)); return prof(SIDE_DA, s) * (1 - f) + prof(SIDE_CB, s) * f; };
/** Roof grid lines along s: every wall top and roof triangle is sampled on these, so the edges meet exactly. */
const S_GRID = [...new Set([0, 6, 12, 17, 23, 29, 35, 40.8, 46, 52, 58, 64, 69.4, 75, 80, 85, 90, 96, 102])].sort((a, b) => a - b);
/** Courtyard and underside. */
export const COURT = {s0: 17, s1: 90, w0: 12, w1: 37};
const PLINTH = 4.5, LIFT_NW = 9.5, LIFT_SE = 8.5, PLINTH_INSET = 0.6;
export const soffitAt = (s: number) => s <= COURT.s0 ? LIFT_NW - (LIFT_NW - PLINTH) * s / COURT.s0 : s >= COURT.s1 ? PLINTH + (LIFT_SE - PLINTH) * (s - COURT.s1) / (LEN - COURT.s1) : PLINTH;
const STOREY = 2.95, REVEAL = 0.22;

/** Per-material triangle batch. */
class Batch {
  private m = new Map<C, number[]>();
  constructor(private readonly b: BuildingTools) {}
  tri(c: C, ...v: number[][]) { let a = this.m.get(c); if (!a) this.m.set(c, a = []); for (const p of v) a.push(p[0], p[1], p[2]); }
  /** Convex polygon, counter-clockwise seen from its front. */
  poly(c: C, pts: number[][]) { for (let i = 1; i + 1 < pts.length; i++) this.tri(c, pts[0], pts[i], pts[i + 1]); }
  flush() { for (const [c, pos] of this.m) { const g = new T.BufferGeometry(); g.setAttribute('position', new T.Float32BufferAttribute(pos, 3)); g.computeVertexNormals(); this.b.add(g, c); } this.m.clear(); }
}

/** Deterministic hash in [0, 1). */
const rnd = (a: number, b: number) => { let h = (a * 374761393 + b * 668265263) | 0; h = (h ^ (h >>> 13)) * 1274126177 | 0; return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };

type Win = HoledOpening & {kind: 'narrow' | 'wide' | 'door'};
/** The scattered window rhythm of one wall: per storey a run of narrow lights and wide balcony doors, staggered storey to storey. */
function windows(len: number, bottom: TY[], top: TY[], seed: number, opt: {first: number; density?: number}): Win[] {
  const out: Win[] = [];
  for (let k = 0; k < 13; k++) {
    const fl = opt.first + k * STOREY;
    let t = 0.9 + rnd(seed, k * 31) * 2.2;
    let i = 0;
    while (t < len - 1) {
      const r = rnd(seed + 7, k * 97 + i++);
      const wide = r < 0.5;
      const w = wide ? 2.5 : 1.3;
      const o: Win = wide ? {t0: t, t1: t + w, y0: fl + 0.35, y1: fl + 2.4, depth: REVEAL, kind: 'wide'} : {t0: t, t1: t + w, y0: fl + 0.9, y1: fl + 2.4, depth: REVEAL, kind: 'narrow'};
      if (fitsOutline(bottom, top, len, o, 0.45)) out.push(o);
      t += w + (opt.density ?? 1) * (0.8 + rnd(seed + 3, k * 53 + i) * 1.8);
    }
  }
  return out;
}

export function buildDeWalvis(_w: number, _d: number, b: BuildingTools) {
  const bt = new Batch(b);
  const wallAt = (f: Frame, t: number, y: number, o: number) => { const p = at(f, t, o); return [p[0], y, p[1]]; };
  /** A wall from plan point p (viewer's left) to q, outward n, with its outline polylines in t and its openings. */
  function wall(p: P, q: P, n: P, bottom: TY[], top: TY[], ops: Win[], face: C) {
    const {f, len} = frameFor(p, q, n);
    const w = outlineHoledWall(len, bottom, top, ops);
    for (const poly of w.face) bt.poly(face, poly.pts.map(([t, y, o]) => wallAt(f, t, y, o)));
    const quad = (qd: WallQuad, c: C) => bt.poly(c, qd.pts.map(([t, y, o]) => wallAt(f, t, y, o)));
    w.reveals.forEach(rs => rs.forEach(r => quad(r, face)));
    w.backs.forEach((bk, k) => quad(bk, ops[k].kind === 'door' ? 'dark' : 'glass'));
    // frames: a mullion in the wide doors, a balcony rail across them at 1.0 m, a transom in the narrow lights
    // lean bars: front and top faces only (no back, no sides), in the reveal behind the wall face
    const bar = (t0: number, t1: number, y0: number, y1: number, o0: number, o1: number, c: C) => {
      const W = (t: number, y: number, o: number) => wallAt(f, t, y, o);
      bt.poly(c, [W(t0, y0, o1), W(t1, y0, o1), W(t1, y1, o1), W(t0, y1, o1)]);
      bt.poly(c, [W(t0, y1, o1), W(t1, y1, o1), W(t1, y1, o0), W(t0, y1, o0)]);
    };
    for (const o of ops) {
      const d = -o.depth;
      if (o.kind === 'wide') {
        const m = (o.t0 + o.t1) / 2;
        // the photo's wide lights: a dark panel under the glass (the French balcony's closed lower leaf), a mullion over it
        bar(o.t0, o.t1, o.y0, o.y0 + 0.6, d, d + 0.05, 'dark');
        bar(m - 0.04, m + 0.04, o.y0 + 0.6, o.y1, d, d + 0.05, 'dark');
      }
    }
    return {f, len};
  }

  // ---- outer walls: (viewer-left corner, viewer-right corner) seen from outside; outward normals from the frame ----
  const outN = (p: P, q: P): P => { const c = xz(LEN / 2, WID / 2), m: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2]; const t: P = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(t[0], t[1]); let n: P = [-t[1] / L, t[0] / L]; if ((m[0] - c[0]) * n[0] + (m[1] - c[1]) * n[1] < 0) n = [-n[0], -n[1]]; return n; };
  /** Outline of a wall from plan p to q: sample the roof and soffit along it at the breaks of their piecewise functions. */
  function outline(p: P, q: P, n: P, bottomOf: (s: number, w: number) => number, topOf: (s: number, w: number) => number) {
    const {f, len} = frameFor(p, q, n);
    const ptAt = (t: number) => sw(at(f, t));
    // breaks: the roof grid lines (which include the valley and the soffit kinks)
    const ts = new Set([0, len]);
    const N = 400;
    for (let i = 0; i < N; i++) {
      const a = ptAt(len * i / N), c = ptAt(len * (i + 1) / N);
      for (const s0 of S_GRID) if ((a[0] - s0) * (c[0] - s0) < 0) ts.add(len * (i + (s0 - a[0]) / (c[0] - a[0])) / N);
    }
    const sorted = [...ts].sort((x, y) => x - y);
    const bottom: TY[] = sorted.map(t => { const [s, w] = ptAt(t); return [t, bottomOf(s, w)]; });
    const top: TY[] = sorted.map(t => { const [s, w] = ptAt(t); return [t, topOf(s, w)]; });
    return {len, bottom, top};
  }
  const sides: [P, P, number][] = [[A, D, 11], [D, Cc, 23], [Cc, B, 37], [B, A, 53]];
  for (const [p, q, seed] of sides) {
    const n = outN(p, q);
    const {len, bottom, top} = outline(p, q, n, s => soffitAt(s), (s, w) => roofAt(s, w));
    wall(p, q, n, bottom, top, windows(len, bottom, top, seed, {first: PLINTH}), 'concrete');
  }
  // ---- courtyard walls (outward = into the court): the long wings stand on the ground, the end wings on the soffit ----
  const c00 = xz(COURT.s0, COURT.w0), c10 = xz(COURT.s1, COURT.w0), c11 = xz(COURT.s1, COURT.w1), c01 = xz(COURT.s0, COURT.w1);
  const court: [P, P, boolean, number][] = [[c00, c10, true, 61], [c10, c11, false, 67], [c11, c01, true, 71], [c01, c00, false, 73]];
  for (const [p, q, long, seed] of court) {
    const cc = xz((COURT.s0 + COURT.s1) / 2, (COURT.w0 + COURT.w1) / 2);
    const t: P = [q[0] - p[0], q[1] - p[1]], L = Math.hypot(t[0], t[1]);
    let n: P = [-t[1] / L, t[0] / L];
    const m: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
    if ((cc[0] - m[0]) * n[0] + (cc[1] - m[1]) * n[1] < 0) n = [-n[0], -n[1]];
    const {len, bottom, top} = outline(p, q, n, s => (long ? 0 : soffitAt(s)), (s, w) => roofAt(s, w));
    // the courtyard sides: the same zinc, a denser and more regular rhythm, the ground storey of the long wings glazed
    const ops = windows(len, bottom, top, seed, {first: long ? PLINTH : PLINTH, density: 0.8});
    if (long) for (let t = 1.2; t + 3 < len - 1; t += 4.4) ops.push({t0: t, t1: t + 3, y0: 0.4, y1: 3.6, depth: REVEAL, kind: 'narrow'});
    wall(p, q, n, bottom, top, ops, 'concrete');
  }
  // ---- roof: the ring (outer rectangle minus the court) as grid cells between the S_GRID lines, two triangles each ----
  const roofTri = (q: [number, number][]) => {
    const pts = q.map(([ss, w]) => { const p = xz(ss, w); return [p[0], roofAt(ss, w), p[1]]; });
    const [a0, b0, c0] = pts, ny = (b0[2] - a0[2]) * (c0[0] - a0[0]) - (b0[0] - a0[0]) * (c0[2] - a0[2]);
    bt.poly('concrete', ny > 0 ? pts : pts.slice().reverse());
  };
  for (let i = 0; i + 1 < S_GRID.length; i++) {
    const s0 = S_GRID[i], s1 = S_GRID[i + 1], inCourt = s0 >= COURT.s0 && s1 <= COURT.s1;
    const spans: [number, number][] = inCourt ? [[0, COURT.w0], [COURT.w1, WID]] : [[0, WID]];
    for (const [w0, w1] of spans) { roofTri([[s0, w0], [s1, w0], [s1, w1]]); roofTri([[s0, w0], [s1, w1], [s0, w1]]); }
  }
  // ---- underside: the sloping soffits of the lifted ends and the 1 m overhang strip over the long plinths (facing down) ----
  const down = (c: C, q: [number, number][]) => {
    const pts = q.map(([s, w]) => { const p = xz(s, w); return [p[0], soffitAt(s), p[1]]; });
    const [a0, b0, c0] = pts, ny = (b0[2] - a0[2]) * (c0[0] - a0[0]) - (b0[0] - a0[0]) * (c0[2] - a0[2]);
    bt.poly(c, ny < 0 ? pts : pts.slice().reverse());
  };
  const ins = PLINTH_INSET;
  down('bronze', [[0, 0], [COURT.s0, 0], [COURT.s0, WID], [0, WID]]);
  down('bronze', [[COURT.s1, 0], [LEN, 0], [LEN, WID], [COURT.s1, WID]]);
  down('bronze', [[COURT.s0, 0], [COURT.s1, 0], [COURT.s1, ins], [COURT.s0, ins]]);
  down('bronze', [[COURT.s0, WID - ins], [COURT.s1, WID - ins], [COURT.s1, WID], [COURT.s0, WID]]);
  // ---- the shop plinths under the long wings: zinc with glazed bays set in, 0.6 m back under the overhang ----
  for (const [w, wIn, seed] of [[ins, COURT.w0, 81], [WID - ins, COURT.w1, 83]] as const) {
    const p = xz(w === ins ? COURT.s1 : COURT.s0, w), q = xz(w === ins ? COURT.s0 : COURT.s1, w);
    const n = outN(p, q);
    const {len} = frameFor(p, q, n);
    const ops: Win[] = [];
    for (let t = 1.0; t + 3.4 <= len - 0.6; t += 5.0) ops.push({t0: t, t1: t + 3.4, y0: 0.3, y1: PLINTH - 0.8, depth: 0.12, kind: rnd(seed, t) < 0.15 ? 'door' : 'narrow'});
    wall(p, q, n, [[0, 0], [len, 0]], [[0, PLINTH], [len, PLINTH]], ops, 'concrete');
    // the plinth's end returns, from the overhang line back to the court wall
    for (const s of [COURT.s0, COURT.s1]) {
      const e0 = xz(s, w), e1 = xz(s, wIn);
      const nn = outN(e0, e1);
      const en: P = s === COURT.s0 ? [-U[0], -U[1]] : [U[0], U[1]];
      void nn;
      const {len: l2} = frameFor(e0, e1, en);
      wall(e0, e1, en, [[0, 0], [l2, 0]], [[0, PLINTH], [l2, PLINTH]], [], 'concrete');
    }
  }
  // ---- under the lifted ends: round columns, raked struts and the glazed entrance hall ----
  const col = (s: number, w: number, r = 0.2) => { const p = xz(s, w), h = soffitAt(s); b.add(new T.CylinderGeometry(r, r, h, 10, 1, true), 'dark', p[0], h / 2, p[1]); };
  for (const [sA, sB] of [[2.2, 11], [LEN - 2.2, LEN - 7.5]]) for (const w of [2.2, 11.5, 21, 31, 40.5, WID - 2.2]) { col(sA, w); col(sB, w); }
  const strut = (s0: number, w0: number, s1: number, w1: number) => {
    const a = xz(s0, w0), c = xz(s1, w1), y1 = soffitAt(s1) - 0.05;
    const v = new T.Vector3(c[0] - a[0], y1, c[1] - a[1]), L = v.length();
    const g = new T.CylinderGeometry(0.16, 0.16, L, 8, 1, true);
    g.applyQuaternion(new T.Quaternion().setFromUnitVectors(new T.Vector3(0, 1, 0), v.clone().normalize()));
    b.add(g, 'dark', (a[0] + c[0]) / 2, y1 / 2, (a[1] + c[1]) / 2);
  };
  strut(11, 6, 3, 9); strut(11, 46, 3, 43); strut(LEN - 7.5, 6, LEN - 1.5, 9); strut(LEN - 7.5, 46, LEN - 1.5, 43);
  // the entrance halls: glass boxes with dark frames, two storeys, under the middle of each end
  for (const [s0, s1] of [[5, 15], [LEN - 10.5, LEN - 3]]) {
    const top = Math.min(soffitAt(s0), soffitAt(s1)) - 0.15;
    const c4 = [xz(s0, 17), xz(s1, 17), xz(s1, 35), xz(s0, 35)];
    for (let i = 0; i < 4; i++) {
      const p = c4[i], q = c4[(i + 1) % 4], n = outN(p, q);
      const t: P = [q[0] - p[0], q[1] - p[1]];
      // walls of the hall face away from its own centre
      const hc = xz((s0 + s1) / 2, 26), m: P = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      let nh: P = [-t[1], t[0]]; const L = Math.hypot(nh[0], nh[1]); nh = [nh[0] / L, nh[1] / L];
      if ((m[0] - hc[0]) * nh[0] + (m[1] - hc[1]) * nh[1] < 0) nh = [-nh[0], -nh[1]];
      void n;
      // a glazed skin (the glass is the wall) with dark mullions and rails standing 6 cm proud
      const {f, len} = frameFor(p, q, nh);
      const W = (tt: number, y: number, o: number) => wallAt(f, tt, y, o);
      bt.poly('glass', [W(0, 0, 0), W(len, 0, 0), W(len, top, 0), W(0, top, 0)]);
      const bays = Math.max(1, Math.round(len / 2.4)), bw = len / bays;
      const lean = (t0: number, t1: number, y0: number, y1: number) => {
        bt.poly('dark', [W(t0, y0, 0.06), W(t1, y0, 0.06), W(t1, y1, 0.06), W(t0, y1, 0.06)]);
        bt.poly('dark', [W(t0, y1, 0.06), W(t1, y1, 0.06), W(t1, y1, 0), W(t0, y1, 0)]);
      };
      for (let k = 1; k < bays; k++) lean(k * bw - 0.05, k * bw + 0.05, 0, top);
      for (const y of [0, top / 2 - 0.05, top - 0.1]) lean(0, len, y, y + 0.1);
    }
    const lid = c4.map(p => [p[0], top, p[1]]);
    const [a0, b0, c0] = lid, ny = (b0[2] - a0[2]) * (c0[0] - a0[0]) - (b0[0] - a0[0]) * (c0[2] - a0[2]);
    bt.poly('dark', ny > 0 ? lid : lid.slice().reverse());
  }
  bt.flush();
  void RING; void polyAt;
}
