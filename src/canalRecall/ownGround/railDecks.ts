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

/** The slabs' levels round a point: how far it lies outside the nearest slab (under 0: inside), the soffit and the top there. */
function slabsAt(runs: readonly (readonly RailDeckStation[])[], box: DeckRing['box']): (x: number, y: number) => { d: number; soffit: number; top: number } {
  const grid = new Map<string, Piece[]>(), G = 8, R = DECK_FILL_M + 4;
  for (const run of runs) for (let i = 0; i + 1 < run.length; i++) {
    const a = run[i], b = run[i + 1], p: Piece = { ax: a.p[0], ay: a.p[1], bx: b.p[0], by: b.p[1], l0: a.left, l1: b.left, r0: a.right, r1: b.right, s0: a.soffit, s1: b.soffit, t0: a.top, t1: b.top };
    const x0 = Math.max(box[0], Math.min(p.ax, p.bx) - R), x1 = Math.min(box[2], Math.max(p.ax, p.bx) + R), y0 = Math.max(box[1], Math.min(p.ay, p.by) - R), y1 = Math.min(box[3], Math.max(p.ay, p.by) + R);
    for (let gx = Math.floor(x0 / G); gx <= Math.floor(x1 / G); gx++) for (let gy = Math.floor(y0 / G); gy <= Math.floor(y1 / G); gy++) { const k = `${gx},${gy}`; (grid.get(k) ?? grid.set(k, []).get(k)!).push(p); }
  }
  return (x, y) => {
    let d = Infinity, w = 0, s = 0, t = 0;
    for (const p of grid.get(`${Math.floor(x / G)},${Math.floor(y / G)}`) ?? []) {
      const ux = p.bx - p.ax, uy = p.by - p.ay, L = Math.hypot(ux, uy) || 1e-9, f = Math.max(0, Math.min(1, ((x - p.ax) * ux + (y - p.ay) * uy) / (L * L)));
      const qx = x - p.ax - ux * f, qy = y - p.ay - uy * f, off = (ux * qy - uy * qx) / L, past = Math.abs((ux * qx + uy * qy) / L), half = off >= 0 ? p.l0 + (p.l1 - p.l0) * f : p.r0 + (p.r1 - p.r0) * f;
      const out = past > 1e-6 ? Math.hypot(past, Math.max(0, Math.abs(off) - half)) : Math.abs(off) - half;
      if (out < d) d = out;
      if (out > DECK_FILL_M) continue;
      const k = 1 / (Math.max(0, out) + 0.15) ** 2;
      w += k; s += k * (p.s0 + (p.s1 - p.s0) * f); t += k * (p.t0 + (p.t1 - p.t0) * f);
    }
    return { d, soffit: s / w, top: t / w };
  };
}

/** The closed decks of the runs' structures, the pieces whose middle is the cell's own. */
export function railDeckFill(runs: readonly (readonly RailDeckStation[])[], inCell: (x: number, y: number) => boolean, far = false, decks: readonly DeckRing[] = railDeckRings()): { mesh: MeshArrays; areaM2: number; edgeM: number } {
  const mesh = emptyMesh(true), out = { mesh, areaM2: 0, edgeM: 0 };
  if (!runs.length) return out;
  const all = boxOf(runs.flatMap(r => r.map(q => q.p as Vec2))), near = decks.filter(d => d.box[0] < all[2] && d.box[2] > all[0] && d.box[1] < all[3] && d.box[3] > all[1]);
  const step = far ? 6 : 2.5;
  for (const { ring, box } of near) {
    const slabs = slabsAt(runs, box), memo = new Map<string, { d: number; soffit: number; top: number }>();
    const at = (p: Vec2) => { const k = `${p[0].toFixed(3)},${p[1].toFixed(3)}`; return memo.get(k) ?? memo.set(k, slabs(p[0], p[1])).get(k)!; };
    const flat = ring.flatMap(p => [p[0], p[1]]), tris = earcut(flat);
    const emit = (q: [Vec2, Vec2, Vec2]) => {
      const c: Vec2 = [(q[0][0] + q[1][0] + q[2][0]) / 3, (q[0][1] + q[1][1] + q[2][1]) / 3];
      if (!inCell(c[0], c[1])) return;
      const v = q.map(at), m = at(c);
      // Wholly inside a slab, or out of the tracks' reach.
      if (v.some(s => !(s.d <= DECK_FILL_M)) || (m.d < -0.6 && v.every(s => s.d < -0.3))) return;
      const ccw = (q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0]) > 0;
      out.areaM2 += Math.abs((q[1][0] - q[0][0]) * (q[2][1] - q[0][1]) - (q[1][1] - q[0][1]) * (q[2][0] - q[0][0])) / 2;
      const lo = q.map((p, i) => vertex(mesh, p[0], p[1], v[i].soffit + IN_SOFFIT_M, SOFFIT)), hi = q.map((p, i) => vertex(mesh, p[0], p[1], v[i].top - IN_TOP_M, TOP));
      if (ccw) mesh.indices.push(lo[0], lo[2], lo[1], hi[0], hi[1], hi[2]); else mesh.indices.push(lo[0], lo[1], lo[2], hi[0], hi[2], hi[1]);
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
        const sp = at(p), sq = at(q), sm = at(m), side = inRing(ring, m[0] + nx * 0.2, m[1] + ny * 0.2) ? -1 : 1, o: Vec2 = [m[0] + nx * side * 0.4, m[1] + ny * side * 0.4];
        if (!(sp.d <= DECK_FILL_M && sq.d <= DECK_FILL_M) || sm.d < 0.3 || near.some(d => d.ring !== ring && inRing(d.ring, o[0], o[1]))) continue;
        const C = RAIL_BRIDGE_COLOURS.edge, lo: [number, number, number] = [C[0] * 0.66, C[1] * 0.66, C[2] * 0.66];
        const z = [vertex(mesh, p[0], p[1], sp.soffit - 0.02, lo), vertex(mesh, q[0], q[1], sq.soffit - 0.02, lo), vertex(mesh, q[0], q[1], sq.top + 0.02, C), vertex(mesh, p[0], p[1], sp.top + 0.02, C)];
        mesh.indices.push(z[0], z[1], z[2], z[0], z[2], z[3], z[0], z[2], z[1], z[0], z[3], z[2]);
        out.edgeM += L / n;
      }
    }
  }
  return out;
}
