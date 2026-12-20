// The closed deck of a rail bridge (lane viaduct-decks-20261219; David under the Westerdokskade viaduct, 2026-12-19: "still seeing
// through to the sky"): the tracks are drawn each on its own slab, and between the slabs the sky showed. The survey's outline of the
// deck (railDeckRings.json: BGT overbruggingsdeel, build-rail-decks.ts) is closed between and beside them: a soffit level with the
// slabs' own, a top under the ballast and an edge where the outline runs clear of a slab. Two decks with separate outlines keep their gap.
import earcut from 'earcut';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import { toLocal } from './gameFrame.js';
import { RAIL_BRIDGE_COLOURS, type RailDeckStation } from './railBridge.js';
import RINGS from './railDeckRings.json' with { type: 'json' };
import type { Vec2 } from './surface.js';

/** The deck is closed this far from a track's slab, metres (the rest of an outline, a platform or a road beside it, is not ours). */
export const DECK_FILL_M = 8;
/**
 * Where the outline's own edge, or the fill of the next slab, lies this near beyond the slab, the deck is closed right up to it
 * (Muiderpoort 10 m, the Westerdokskade 14 m to the edge; Centraal east, 18 m between two slabs of one deck).
 */
export const DECK_TO_EDGE_M = 16;
/** The soffit lies this much over the slabs' (inside them, never under them), the top this much under theirs. */
const IN_SOFFIT_M = 0.04, IN_TOP_M = 0.03;
const SOFFIT: [number, number, number] = [0.29, 0.29, 0.28], TOP: [number, number, number] = [0.5, 0.48, 0.45];

interface Piece { ax: number; ay: number; bx: number; by: number; l0: number; l1: number; r0: number; r1: number; s0: number; s1: number; t0: number; t1: number }
export interface DeckRing { ring: Vec2[]; box: [number, number, number, number] }
let rings: DeckRing[] | null = null;
const boxOf = (r: readonly Vec2[]): DeckRing['box'] => [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))];
/** The surveyed outlines, game frame. */
export const railDeckRings = (): DeckRing[] => (rings ??= (RINGS as unknown as { ring: [number, number][] }[]).map(d => { const ring = d.ring.map(p => toLocal(p[0], p[1]) as Vec2); return { ring, box: boxOf(ring) }; }));
export const inRing = (r: readonly Vec2[], x: number, y: number): boolean => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };

interface SlabLevel { d: number; soffit: number; top: number; out: Vec2 }
/** The slabs' levels round a point: how far it lies outside the nearest slab (under 0: inside), the soffit and the top there, and the way out from that slab. */
function slabsAt(runs: readonly (readonly RailDeckStation[])[], box: DeckRing['box']): (x: number, y: number) => SlabLevel {
  const grid = new Map<string, Piece[]>(), G = 8, R = DECK_TO_EDGE_M + 4;
  for (const run of runs) for (let i = 0; i + 1 < run.length; i++) {
    const a = run[i], b = run[i + 1], p: Piece = { ax: a.p[0], ay: a.p[1], bx: b.p[0], by: b.p[1], l0: a.left, l1: b.left, r0: a.right, r1: b.right, s0: a.soffit, s1: b.soffit, t0: a.top, t1: b.top };
    const x0 = Math.max(box[0], Math.min(p.ax, p.bx) - R), x1 = Math.min(box[2], Math.max(p.ax, p.bx) + R), y0 = Math.max(box[1], Math.min(p.ay, p.by) - R), y1 = Math.min(box[3], Math.max(p.ay, p.by) + R);
    for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gy = Math.floor(y0 / G); gy <= Math.floor(y1 / G); gy++) { const k = `${gx},${gy}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(p); }
  }
  return (x, y) => {
    let d = Infinity, w = 0, s = 0, t = 0, away: Vec2 = [0, 0];
    for (const p of grid.get(`${Math.floor(x / G)},${Math.floor(y / G)}`) ?? []) {
      const ux = p.bx - p.ax, uy = p.by - p.ay, L = Math.hypot(ux, uy) || 1e-9, f = Math.max(0, Math.min(1, ((x - p.ax) * ux + (y - p.ay) * uy) / (L * L)));
      const qx = x - p.ax - ux * f, qy = y - p.ay - uy * f, off = (ux * qy - uy * qx) / L, past = Math.abs((ux * qx + uy * qy) / L), half = off >= 0 ? p.l0 + (p.l1 - p.l0) * f : p.r0 + (p.r1 - p.r0) * f;
      const out = past > 1e-6 ? Math.hypot(past, Math.max(0, Math.abs(off) - half)) : Math.abs(off) - half;
      if (out < d) { const l = Math.hypot(qx, qy) || 1; d = out; away = [qx / l, qy / l]; }
      if (out > DECK_TO_EDGE_M) continue;
      const k = 1 / (Math.max(0, out) + 0.15) ** 2;
      w += k; s += k * (p.s0 + (p.s1 - p.s0) * f); t += k * (p.t0 + (p.t1 - p.t0) * f);
    }
    return { d, soffit: s / w, top: t / w, out: away };
  };
}

/** The closed decks of the runs' structures, the pieces whose middle is the cell's own. */
export function railDeckFill(runs: readonly (readonly RailDeckStation[])[], inCell: (x: number, y: number) => boolean, far = false, decks: readonly DeckRing[] = railDeckRings()): { mesh: MeshArrays; areaM2: number; edgeM: number } {
  const mesh = emptyMesh(true), out = { mesh, areaM2: 0, edgeM: 0 };
  if (!runs.length) return out;
  const all = boxOf(runs.flatMap(r => r.map(q => q.p as Vec2))), near = decks.filter(d => d.box[0] < all[2] && d.box[2] > all[0] && d.box[1] < all[3] && d.box[3] > all[1]);
  const step = far ? 6 : 2.5;
  for (const { ring, box } of near) {
    const slabs = slabsAt(runs, box), memo = new Map<string, SlabLevel>();
    // Past DECK_FILL_M a point counts as at the limit when, straight out from its slab, the outline ends or the next slab's fill begins within DECK_TO_EDGE_M.
    const level = (p: Vec2): SlabLevel => {
      const s = slabs(p[0], p[1]);
      if (!(s.d > DECK_FILL_M && s.d <= DECK_TO_EDGE_M)) return s;
      for (let e = 0.05; s.d + e <= DECK_TO_EDGE_M; e += 0.5) {
        const x = p[0] + s.out[0] * e, y = p[1] + s.out[1] * e;
        // Both sides of the way out have left the outline: a point on its side edge has not.
        if ((!inRing(ring, x - s.out[1] * 0.3, y + s.out[0] * 0.3) && !inRing(ring, x + s.out[1] * 0.3, y - s.out[0] * 0.3)) || slabs(x, y).d <= DECK_FILL_M) return { ...s, d: DECK_FILL_M };
      }
      return s;
    };
    const at = (p: Vec2) => { const k = `${p[0].toFixed(3)},${p[1].toFixed(3)}`; return memo.get(k) ?? memo.set(k, level(p)).get(k)!; };
    const flat = ring.flatMap(p => [p[0], p[1]]), tris = earcut(flat);
    /** An upright face, seen from both sides: each side on its own corners, or the two cancel in the shading and the face comes out patchy. */
    const side = (p: Vec2, q: Vec2, sp: number, sq: number, tp: number, tq: number) => {
      const C = RAIL_BRIDGE_COLOURS.edge, lo: [number, number, number] = [C[0] * 0.66, C[1] * 0.66, C[2] * 0.66];
      for (const [a, b, sa, sb, ta, tb] of [[p, q, sp, sq, tp, tq], [q, p, sq, sp, tq, tp]] as const) {
        const z = [vertex(mesh, a[0], a[1], sa - 0.02, lo), vertex(mesh, b[0], b[1], sb - 0.02, lo), vertex(mesh, b[0], b[1], tb + 0.02, C), vertex(mesh, a[0], a[1], ta + 0.02, C)];
        mesh.indices.push(z[0], z[1], z[2], z[0], z[2], z[3]);
      }
      out.edgeM += Math.hypot(q[0] - p[0], q[1] - p[1]);
    };
    const emit = (q: [Vec2, Vec2, Vec2]) => {
      const c: Vec2 = [(q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3];
      if (!inCell(c[0], c[1])) return;
      const v = q.map(at), m = at(c);
      // Wholly inside a slab, or out of the tracks' reach.
      if (m.d < -0.6 && v.every(s => s.d < -0.3)) return;
      const ccw = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) > 0;
      // Cut where the reach ends: dropping each triangle with a corner past it left a sawtooth edge with the sky between its teeth (Muiderpoort, 2026-12-19).
      const poly: { p: Vec2; s: number; t: number; cut: boolean }[] = [];
      for (let i = 0; i < 3; i++) {
        const j = (i + 1) % 3, a = v[i], b = v[j], ina = a.d <= DECK_FILL_M, inb = b.d <= DECK_FILL_M;
        if (ina) poly.push({ p: q[i], s: a.soffit, t: a.top, cut: false });
        if (ina !== inb) {
          const near = ina ? a : b, far = ina ? b : a, np = ina ? q[i] : q[j], fp = ina ? q[j] : q[i], f = far.d < Infinity ? (DECK_FILL_M - near.d) / (far.d - near.d) : 0;
          const z = Number.isFinite(far.soffit) ? far : near;
          poly.push({ p: [np[0] + (fp[0] - np[0]) * f, np[1] + (fp[1] - np[1]) * f], s: near.soffit + (z.soffit - near.soffit) * f, t: near.top + (z.top - near.top) * f, cut: true });
        }
      }
      if (poly.length < 3) return;
      const order = ccw ? poly : [...poly].reverse();
      for (let i = 1; i + 1 < order.length; i++) out.areaM2 += Math.abs((order[i].p[0] - order[0].p[0]) * (order[i + 1].p[1] - order[0].p[1]) - (order[i].p[1] - order[0].p[1]) * (order[i + 1].p[0] - order[0].p[0])) / 2;
      // Nudge each polygon corner 3 mm outward from its centroid so Float32 vertex quantization (~0.12 mm at x=2000) never opens a hairline seam on the ring boundary (Muiderpoort 2127,-984).
      const cx = order.reduce((s, r) => s + r.p[0], 0) / order.length, cy = order.reduce((s, r) => s + r.p[1], 0) / order.length;
      const pad = (p: Vec2): Vec2 => { const dx = p[0] - cx, dy = p[1] - cy, l = Math.hypot(dx, dy); return l > 1e-6 ? [p[0] + dx / l * 0.003, p[1] + dy / l * 0.003] : p; };
      const lo = order.map(r => { const u = pad(r.p); return vertex(mesh, u[0], u[1], r.s + IN_SOFFIT_M, SOFFIT); }), hi = order.map(r => vertex(mesh, r.p[0], r.p[1], r.t - IN_TOP_M, TOP));
      for (let i = 1; i + 1 < order.length; i++) mesh.indices.push(lo[0], lo[i + 1], lo[i], hi[0], hi[i], hi[i + 1]);
      const ends = order.filter(r => r.cut);
      if (ends.length === 2) side(ends[0].p, ends[1].p, ends[0].s, ends[1].s, ends[0].t, ends[1].t);
    };
    for (let t = 0; t < tris.length; t += 3) {
      const [a, b, c] = [0, 1, 2].map(i => ring[tris[t + i]]);
      // Halved at its longest edge until short: two triangles on one edge halve it at the same point, so no seam opens.
      const todo: [Vec2, Vec2, Vec2][] = [[a, b, c]];
      while (todo.length) {
        const q = todo.pop()!, L = [0, 1, 2].map(i => Math.hypot(q[i][0] - q[(i + 1) % 3][0], q[i][1] - q[(i + 1) % 3][1])), i = L.indexOf(Math.max(...L));
        if (L[i] <= step) { emit(q); continue; }
        const p0 = q[i], p1 = q[(i + 1) % 3], p2 = q[(i + 2) % 3], mid: Vec2 = [(p0[0] + p1[0]) / 2, (p0[1] + p1[1]) / 2];
        todo.push([p0, mid, p2], [mid, p1, p2]);
      }
    }
    // The outline's edge, where no slab and no other deck runs on over it.
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length], L = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(L / (step * 2)));
      if (L < 1e-6) continue;
      const nx = (b[1] - a[1]) / L, ny = -(b[0] - a[0]) / L;
      for (let j = 0; j < n; j++) {
        const p: Vec2 = [a[0] + (b[0] - a[0]) * j / n, a[1] + (b[1] - a[1]) * j / n], q: Vec2 = [a[0] + (b[0] - a[0]) * (j + 1) / n, a[1] + (b[1] - a[1]) * (j + 1) / n], m: Vec2 = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
        if (!inCell(m[0], m[1])) continue;
        const sp = at(p), sq = at(q), sm = at(m), turn = inRing(ring, m[0] + nx * 0.2, m[1] + ny * 0.2) ? -1 : 1, o: Vec2 = [m[0] + nx * turn * 0.4, m[1] + ny * turn * 0.4];
        const inp = sp.d <= DECK_FILL_M, inq = sq.d <= DECK_FILL_M;
        if (!(inp || inq) || sm.d < 0.3 || near.some(d => d.ring !== ring && inRing(d.ring, o[0], o[1]))) continue;
        if (inp && inq) { side(p, q, sp.soffit, sq.soffit, sp.top, sq.top); continue; }
        // A piece that leaves the reach ends where the deck does, not a whole piece short of it.
        const [s, e, ss, se] = inp ? [p, q, sp, sq] : [q, p, sq, sp], f = se.d < Infinity ? (DECK_FILL_M - ss.d) / (se.d - ss.d) : 0, z = Number.isFinite(se.soffit) ? se : ss;
        if (f > 0.02) side(s, [s[0] + (e[0] - s[0]) * f, s[1] + (e[1] - s[1]) * f], ss.soffit, ss.soffit + (z.soffit - ss.soffit) * f, ss.top, ss.top + (z.top - ss.top) * f);
      }
    }
  }
  return out;
}
