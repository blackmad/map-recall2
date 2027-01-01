/**
 * Is a built ground cell whole? The rules of the plan to end gaps and flickering surfaces (David, 2026-12-25), measured
 * on the triangles that are drawn, not on a picture from above:
 *
 *   overlap   rule 1, one owner: two surfaces over one spot of the map, on one level (m², every pair)
 *   crossing  the part of it where they cut through each other, so which one shows changes within the spot (m² on the smaller side)
 *   seam      rule 2, shared edges: two surfaces end beside each other SEAM_M to STEP_M apart in height, open between (m of edge)
 *   weld      rule 2: they meet at one height, but not at the same points and with no face behind, which can open to a hairline (m)
 *   hole      rule 2: a surface ends and nothing is drawn beside it (m)
 *   step      rule 3, every step has a face: a surface ends over STEP_M above its neighbour with no upright face, or one that looks the other way (m)
 *   join      rule 4, levels join at declared ends: along a deck's end the way on or off it jumps, or nothing lies there (m of the end's width)
 *   cliff     rule 4: paving steeper than CLIFF_SLOPE, a step smeared into a slope (m²)
 *
 * The shader leaves land and streets out over water by the cell's mask (groundMaterial.ts CUT_GLSL): what it leaves out does not
 * count, and its line, where the drawn ground really ends, is asked as an edge like any other.
 *
 * An edge lying under another surface is not asked: the rider cannot see it, and `overlap` has it. The rim of the cell is
 * left out (RIM_M). Pure.
 */
import { BoxGrid, Floats, Ints, Keys, Pairs } from './typedTables.js';
import type { GroundLayer, GroundMask } from './groundCell.js';
import { CUT_CHANNEL, maskChannelAt } from './layerRanks.js';

/** Surfaces this much apart or more are two levels (a deck and the street under it), metres. */
export const LEVEL_M = 0.5;
/** Under a surface lower than this over it nobody rides or looks: a floor's edge there is not asked, metres. */
export const CRAWL_M = 2;
/** Neighbours further apart in height than this need an upright face between them, metres (rule 3). */
export const STEP_M = 0.03;
/** Two edges side by side closer in height than this show nothing between them, metres. */
export const SEAM_M = 0.005;
/** An overlap thinner than this is two outlines rounded to the grid, not two surfaces, metres. */
export const THIN_M = 0.006;
/** Two crossing surfaces must each stand out this far for it to count, metres: under it is rounding. */
export const CROSS_M = 0.003;
/** Paving steeper than this is no street, ramp or stair (rise over run). */
export const CLIFF_SLOPE = 0.5;
/** Along an edge a place is asked every this many metres, this far outside and inside it. */
export const EDGE_STEP_M = 0.5, EDGE_OUT_M = 0.02;
/** An upright face this near an edge closes it; it may leave this much open at its top or foot, metres, and never over a third of the step. */
const FACE_REACH_M = 0.06, FACE_SLACK_M = 0.03;
export const RIM_M = 0.3;

export type FaultKind = 'overlap' | 'crossing' | 'seam' | 'weld' | 'hole' | 'step' | 'join' | 'cliff';
export const FAULT_KINDS = ['overlap', 'crossing', 'seam', 'weld', 'hole', 'step', 'join', 'cliff'] as const satisfies readonly FaultKind[];
/** One spot: its size in the kind's unit, the height involved, and the layers that meet there. */
export interface Fault { kind: FaultKind; size: number; dz: number; x: number; y: number; what: string }
export interface Validation { total: Record<FaultKind, number>; /** Per kind, the size by pair of layers. */ pairs: Record<FaultKind, Record<string, number>>; faults: Fault[] }

/** One end of a deck: the middle of its line, the way off the deck (unit), how far the line runs to the left and right of that way, the deck's height there. */
export interface DeckEnd { id: string; x: number; y: number; ox: number; oy: number; left: number; right: number; z: number }
/** Past the deck's own edges the line goes on as far as there is paving on both sides of it (the pavement and cycle path beside the lanes), at most this far. */
export const JOIN_BESIDE_M = 12;
/** The way over a deck's end is followed this far before and past the line, in steps of; over a step it may rise by JOIN_JUMP_M (the steepest ramp and rounding). */
export const JOIN_REACH_M = 3, JOIN_STEP_M = 0.25, JOIN_JUMP_M = 0.08;
/** A kerb's rise (kerbs of 12 to 16 cm). */
const KERB_RISE_M = 0.16;
export interface ValidateOptions { mask?: GroundMask | null; /** Nobody sees the ground here: under a building. */ hidden?: (x: number, y: number) => boolean; ends?: readonly DeckEnd[]; /** Rules 2 and 3 alone, told to `onStep`: nothing is totalled; 'holes': only the edges beside nothing. */ edgesOnly?: boolean | 'holes'; /** Every step and open seam without a face, with the stretch of edge it was asked for: what a face needs to close it. */ onStep?: (s: OpenStep) => void; /** Every stretch of edge with nothing drawn beside it, by this cell: a neighbour may draw there (an area belongs whole to one cell). */ onHole?: (x: number, y: number, ox: number, oy: number, len: number, layer: GroundLayer) => void }
/** The upper edge from (ax, ay, az) to (bx, by, bz), looking out along (ox, oy) at ground on height `below` (NaN: at nothing). */
export interface OpenStep { layer: GroundLayer; ax: number; ay: number; az: number; bx: number; by: number; bz: number; ox: number; oy: number; below: number; /** `below` is the underside of the slab the edge belongs to, with air under it: a face ends there. */ slab?: boolean; /** A corner of the triangle it belongs to, in its layer's mesh. */ corner: number }

type Mesh = { positions: ArrayLike<number>; indices: ArrayLike<number> };
type Layers = Partial<Record<GroundLayer, Mesh>>;

/** What lies flat and is somebody's ground. Kerb stones' tops, paint and rails lie on it and are left out. */
export const GROUND_SURFACES: readonly GroundLayer[] = ['land', 'park', 'wood', 'square', 'parking', 'lawn', 'bed', 'shrub', 'bark', 'sand', 'parkGravel', 'parkPath', 'pond', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel',
  'water', 'deckTop', 'garden', 'ballast', 'bare', 'turf', 'clay', 'klinkerRun', 'pavingTile', 'pavingSett', 'pavingSlab'];
/** Stones and slabs whose tops lie on the ground's edge on purpose: they cover and they end like any surface, but their lying there is no overlap. */
export const STONES: readonly GroundLayer[] = ['kerb', 'quay', 'deckBody'];
/** What a wheel or a shoe goes on: here a cliff counts. */
export const PAVED: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'parking', 'square', 'parkPath', 'deckTop', 'klinkerRun', 'pavingTile', 'pavingSett', 'pavingSlab']);
/** Uprights that are nobody's street wall. */
const NO_FACE: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['bollard', 'furniture', 'hedge', 'paint', 'tram', 'track']);

const G = 2;

/** Triangles filed on a G-metre grid: `add` them all, then ask. */
export class TriGrid {
  private readonly corners: Floats; private readonly layers: Ints; private readonly bb: Floats; private filed: BoxGrid | null = null;
  constructor(room = 4096) { this.corners = new Floats(room * 9); this.layers = new Ints(room); this.bb = new Floats(room * 4); }
  add(ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, layer: number): void {
    const t = this.corners, b = this.bb; t.push(ax); t.push(ay); t.push(az); t.push(bx); t.push(by); t.push(bz); t.push(cx); t.push(cy); t.push(cz); this.layers.push(layer);
    b.push(Math.min(ax, bx, cx)); b.push(Math.min(ay, by, cy)); b.push(Math.max(ax, bx, cx)); b.push(Math.max(ay, by, cy)); this.filed = null;
  }
  get grid(): BoxGrid { return this.filed ??= BoxGrid.over(this.bb.a, G, this.layers.n); }
  /** Nine numbers per triangle; its layer; its box. */
  get tri(): Float64Array { return this.corners.a; }
  get layer(): Int32Array { return this.layers.a; }
  get boxes(): Float64Array { return this.bb.a; }
  at(x: number, y: number): Int32Array { const g = this.grid, k = g.square(x, y); return g.items.subarray(g.start[k], g.start[k + 1]); }
  /** The triangle's height at a point, or NaN outside it. */
  z(id: number, x: number, y: number): number {
    const B = this.bb.a, b = id * 4; if (x < B[b] - 1e-4 || x > B[b + 2] + 1e-4 || y < B[b + 1] - 1e-4 || y > B[b + 3] + 1e-4) return NaN;
    const T = this.corners.a, o = id * 9, x3 = T[o + 6], y3 = T[o + 7], det = (T[o + 4] - y3) * (T[o] - x3) + (x3 - T[o + 3]) * (T[o + 1] - y3);
    const u = ((T[o + 4] - y3) * (x - x3) + (x3 - T[o + 3]) * (y - y3)) / det, v = ((y3 - T[o + 1]) * (x - x3) + (T[o] - x3) * (y - y3)) / det;
    return u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6 ? u * T[o + 2] + v * T[o + 5] + (1 - u - v) * T[o + 8] : NaN;
  }
}

/** The part of a convex polygon (x, y, d per corner) where `f` ≥ 0, linear between corners. */
function clip(poly: number[], f: (x: number, y: number, d: number) => number): number[] {
  const out: number[] = [], n = poly.length / 3;
  for (let i = 0; i < n; i++) {
    const a = i * 3, b = ((i + 1) % n) * 3, fa = f(poly[a], poly[a + 1], poly[a + 2]), fb = f(poly[b], poly[b + 1], poly[b + 2]);
    if (fa >= 0) out.push(poly[a], poly[a + 1], poly[a + 2]);
    if ((fa >= 0) !== (fb >= 0)) { const t = fa / (fa - fb); for (let k = 0; k < 3; k++) out.push(poly[a + k] + (poly[b + k] - poly[a + k]) * t); }
  }
  return out;
}
const area = (p: readonly number[]): number => { let s = 0; for (let i = 0, n = p.length / 3; i < n; i++) { const a = i * 3, b = ((i + 1) % n) * 3; s += p[a] * p[b + 1] - p[b] * p[a + 1]; } return Math.abs(s) / 2; };

/** The mask's own lines in the cell, where a channel crosses 0.5, in pieces of a texel: middle, the way out over the water, length. */
function maskEdges(m: GroundMask, rect: readonly [number, number, number, number], f: (ch: 0 | 1, x: number, y: number, ox: number, oy: number, len: number) => void): void {
  const r = m.res;
  for (const ch of [0, 1] as const) for (let j = 0; j < m.height - 1; j++) for (let i = 0; i < m.width - 1; i++) {
    const x = m.x0 + (i + 0.5) * r, y = m.y0 + (j + 0.5) * r; if (x < rect[0] - r || x > rect[2] || y < rect[1] - r || y > rect[3]) continue;
    const q = (j * m.width + i) * 2 + ch, up = q + m.width * 2, dry = (m.texels[q] >= 128 ? 1 : 0) + (m.texels[q + 2] >= 128 ? 1 : 0) + (m.texels[up] >= 128 ? 1 : 0) + (m.texels[up + 2] >= 128 ? 1 : 0); if (dry === 0 || dry === 4) continue;
    const c = [maskChannelAt(m, x, y, ch), maskChannelAt(m, x + r, y, ch), maskChannelAt(m, x + r, y + r, ch), maskChannelAt(m, x, y + r, ch)].map(v => v - 0.5);
    if (c.every(v => v >= 0) || c.every(v => v < 0)) continue;
    const at: [number, number][] = []; const P = [[x, y], [x + r, y], [x + r, y + r], [x, y + r]];
    for (let e = 0; e < 4; e++) { const g = (e + 1) % 4; if ((c[e] >= 0) !== (c[g] >= 0)) { const t = c[e] / (c[e] - c[g]); at.push([P[e][0] + (P[g][0] - P[e][0]) * t, P[e][1] + (P[g][1] - P[e][1]) * t]); } }
    if (at.length !== 2) continue;
    const gx = c[0] + c[3] - c[1] - c[2], gy = c[0] + c[1] - c[2] - c[3], g = Math.hypot(gx, gy), len = Math.hypot(at[1][0] - at[0][0], at[1][1] - at[0][1]);
    if (g > 0 && len > 0.01) f(ch, (at[0][0] + at[1][0]) / 2, (at[0][1] + at[1][1]) / 2, gx / g, gy / g, len);
  }
}

/** Faults of one kind within `SPOT_M` of each other and between the same layers are one spot in the list. */
const SPOT_M = 2;

export function validateGround(layers: Layers, rect: readonly [number, number, number, number], { mask = null, hidden = () => false, ends = [], edgesOnly = false, onStep, onHole }: ValidateOptions = {}): Validation {
  const names = [...GROUND_SURFACES, ...STONES].filter(l => layers[l]?.indices.length), stone = names.map(l => STONES.includes(l)), flat = new TriGrid(names.reduce((s, l) => s + layers[l]!.indices.length / 3, 0)), up = new TriGrid(), upN: number[] = [], flatCorner: number[] = [], ceiling: boolean[] = [];
  /** Not drawn here: the shader's water cut. */
  const channel = names.map(l => (mask ? CUT_CHANNEL[l] ?? -1 : -1)), cut = (li: number, x: number, y: number): boolean => channel[li] >= 0 && maskChannelAt(mask!, x, y, channel[li] as 0 | 1) < 0.5;
  const zero = <T>(v: () => T) => Object.fromEntries(FAULT_KINDS.map(k => [k, v()])) as Record<FaultKind, T>;
  const total = zero(() => 0), pairs = zero<Record<string, number>>(() => ({})), spots = new Map<string, Fault & { w: number }>();
  const inside = (x: number, y: number, m = RIM_M) => x > rect[0] + m && x < rect[2] - m && y > rect[1] + m && y < rect[3] - m && !hidden(x, y);
  const report = (kind: FaultKind, size: number, dz: number, x: number, y: number, what: string): void => {
    if (edgesOnly) return;
    total[kind] += size; pairs[kind][what] = (pairs[kind][what] ?? 0) + size;
    const k = `${kind} ${what} ${Math.floor(x / SPOT_M)} ${Math.floor(y / SPOT_M)}`, s = spots.get(k);
    if (!s) { spots.set(k, { kind, size, dz, x, y, what, w: size }); return; }
    if (size > s.w) { s.w = size; s.x = x; s.y = y; }
    s.size += size; if (Math.abs(dz) > Math.abs(s.dz)) s.dz = dz;
  };

  // The triangles: flat ones per layer, upright ones as faces.
  for (const [name, m] of Object.entries(layers) as [GroundLayer, Mesh][]) {
    const li = names.indexOf(name), p = m.positions, ix = m.indices;
    if (li < 0 && NO_FACE.has(name)) continue;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
      const ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2];
      const nx = uy * wz - uz * wy, ny = uz * wx - ux * wz, nz = ux * wy - uy * wx, len = Math.sqrt(nx * nx + ny * ny + nz * nz);
      if (len < 1e-7) continue;
      if (Math.abs(nz) < 0.2 * len) { up.add(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2], li); upN.push(nx / len, ny / len); }
      else if (li >= 0) {
        flat.add(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2], li); flatCorner.push(ix[t]); ceiling.push(nz < 0 && name === 'deckBody');
        if (edgesOnly) continue;
        const slope = Math.hypot(nx, ny) / Math.abs(nz), x = (p[a] + p[b] + p[c]) / 3, y = (p[a + 1] + p[b + 1] + p[c + 1]) / 3, dz = Math.max(p[a + 2], p[b + 2], p[c + 2]) - Math.min(p[a + 2], p[b + 2], p[c + 2]);
        if (slope > CLIFF_SLOPE && dz > 2 * STEP_M && PAVED.has(name) && inside(x, y) && !cut(li, x, y)) report('cliff', len / 2, dz, x, y, name);
      }
    }
  }

  // Rule 1: every pair of triangles over one spot, asked once, in the grid square of the corner their boxes share.
  const T = flat.tri, boxes = flat.boxes, grid = flat.grid;
  if (!edgesOnly) for (let gj = 0; gj < grid.h; gj++) for (let gi = 0; gi < grid.w; gi++) for (let i = grid.start[gj * grid.w + gi], end = grid.start[gj * grid.w + gi + 1]; i < end; i++) for (let j = i + 1; j < end; j++) {
    const a = grid.items[i], b = grid.items[j]; if (stone[flat.layer[a]] || stone[flat.layer[b]]) continue;
    const A = a * 4, B = b * 4, x0 = Math.max(boxes[A], boxes[B]), y0 = Math.max(boxes[A + 1], boxes[B + 1]);
    if (x0 >= Math.min(boxes[A + 2], boxes[B + 2]) - 1e-4 || y0 >= Math.min(boxes[A + 3], boxes[B + 3]) - 1e-4 || grid.col(x0) !== gi || grid.row(y0) !== gj) continue;
    const o = b * 9, s = Math.sign((T[o + 3] - T[o]) * (T[o + 7] - T[o + 1]) - (T[o + 4] - T[o + 1]) * (T[o + 6] - T[o])), q = a * 9;
    let poly = [T[q], T[q + 1], T[q + 2], T[q + 3], T[q + 4], T[q + 5], T[q + 6], T[q + 7], T[q + 8]];
    for (let e = 0; e < 3 && poly.length >= 9; e++) { const c = o + e * 3, d = o + ((e + 1) % 3) * 3, ex = T[d] - T[c], ey = T[d + 1] - T[c + 1]; poly = clip(poly, (x, y) => s * (ex * (y - T[c + 1]) - ey * (x - T[c]))); }
    if (poly.length < 9) continue;
    const m2 = area(poly); if (m2 < 1e-4) continue;
    let px0 = Infinity, py0 = Infinity, px1 = -Infinity, py1 = -Infinity; for (let k = 0; k < poly.length; k += 3) { px0 = Math.min(px0, poly[k]); px1 = Math.max(px1, poly[k]); py0 = Math.min(py0, poly[k + 1]); py1 = Math.max(py1, poly[k + 1]); }
    if (m2 < THIN_M * Math.hypot(px1 - px0, py1 - py0)) continue;
    // Heights of a over b at the shared polygon's corners: linear, so its corners say it all.
    const det = (T[o + 4] - T[o + 7]) * (T[o] - T[o + 6]) + (T[o + 6] - T[o + 3]) * (T[o + 1] - T[o + 7]);
    let x = 0, y = 0, lo = Infinity, hi = -Infinity; const n = poly.length / 3;
    for (let k = 0; k < poly.length; k += 3) {
      const u = ((T[o + 4] - T[o + 7]) * (poly[k] - T[o + 6]) + (T[o + 6] - T[o + 3]) * (poly[k + 1] - T[o + 7])) / det, v = ((T[o + 7] - T[o + 1]) * (poly[k] - T[o + 6]) + (T[o] - T[o + 6]) * (poly[k + 1] - T[o + 7])) / det;
      poly[k + 2] -= u * T[o + 2] + v * T[o + 5] + (1 - u - v) * T[o + 8];
      lo = Math.min(lo, poly[k + 2]); hi = Math.max(hi, poly[k + 2]); x += poly[k] / n; y += poly[k + 1] / n;
    }
    if (Math.min(Math.abs(lo), Math.abs(hi)) >= LEVEL_M && lo * hi > 0 || !inside(x, y, 0)) continue;
    const la = names[flat.layer[a]], lb = names[flat.layer[b]];
    // Water runs on under a low deck and a bank: it only has to be one sheet itself.
    if ((la === 'water') !== (lb === 'water')) continue;
    if (cut(flat.layer[a], x, y) || cut(flat.layer[b], x, y)) continue;
    const what = la < lb ? `${la}/${lb}` : `${lb}/${la}`;
    report('overlap', m2, Math.max(Math.abs(lo), Math.abs(hi)), x, y, what);
    if (la !== lb && lo < -CROSS_M && hi > CROSS_M) report('crossing', Math.min(area(clip(poly, (_x, _y, d) => d)), area(clip(poly, (_x, _y, d) => -d))), Math.min(-lo, hi), x, y, what);
  }

  // Rules 2 and 3: the edges a layer's triangles do not share.
  const facesAt = (x: number, y: number, ox: number, oy: number, lo: number, hi: number, slack = Math.min(FACE_SLACK_M, (hi - lo) / 3)): 'closed' | 'open' | 'turned' => {
    const spans: [number, number][] = []; let turned = false;
    for (const i of up.at(x, y)) {
      const U = up.tri, o = i * 9, nx = upN[i * 2], ny = upN[i * 2 + 1], n = Math.hypot(nx, ny);
      if (Math.abs(((x - U[o]) * nx + (y - U[o + 1]) * ny) / n) > FACE_REACH_M) continue;
      // Along the face's line: its height span at the point nearest to (x, y).
      const tx = -ny / n, ty = nx / n, at = x * tx + y * ty, s = [0, 3, 6].map(k => U[o + k] * tx + U[o + k + 1] * ty); let a = Infinity, b = -Infinity;
      for (let e = 0; e < 3; e++) { const f = (e + 1) % 3, d = s[f] - s[e], z0 = U[o + e * 3 + 2], z1 = U[o + f * 3 + 2]; if (Math.abs(d) < 1e-6) { if (Math.abs(at - s[e]) < 1e-3) { a = Math.min(a, z0, z1); b = Math.max(b, z0, z1); } continue; } const u = (at - s[e]) / d; if (u < -1e-3 || u > 1.001) continue; const z = z0 + (z1 - z0) * u; a = Math.min(a, z); b = Math.max(b, z); }
      if (!(b > a)) continue;
      if (nx * ox + ny * oy > 0) spans.push([a, b]); else if (b > lo + slack && a < hi - slack) turned = true;
    }
    spans.sort((p, q) => p[0] - q[0]);
    let z = lo + slack; for (const [a, b] of spans) if (a <= z + 0.005) z = Math.max(z, b);
    return z >= hi - slack ? 'closed' : turned ? 'turned' : 'open';
  };
  /** One place on an edge of a surface: what lies past it? A slab's underside is a ceiling, seen from below only: it is nobody's neighbour, and its own edge is the foot of the slab's side. */
  const askEdge = (li: number, x: number, y: number, z: number, ox: number, oy: number, len: number, corner: number, za = z, zb = z): void => {
    const name = names[li], X = x + ox * EDGE_OUT_M, Y = y + oy * EDGE_OUT_M, ix = x - ox * EDGE_OUT_M, iy = y - oy * EDGE_OUT_M;
    if (!inside(x, y)) return;
    // Something of the same level beside it: no hole.
    if (edgesOnly === 'holes') for (const i of flat.at(X, Y)) { if (ceiling[i]) continue; const q = flat.z(i, X, Y); if (q < z + LEVEL_M && !cut(flat.layer[i], X, Y)) return; }
    if (cut(li, ix, iy)) return;
    // Under another surface: not seen.
    for (const i of flat.at(ix, iy)) { if (flat.layer[i] === li) continue; const q = flat.z(i, ix, iy); if (q > z + 0.001 && (name === 'water' || q < z + CRAWL_M) && !cut(flat.layer[i], ix, iy)) return; }
    let near = NaN, below = -Infinity, bl = -1, nl = -1, over = false, slab = false;
    for (const i of flat.at(X, Y)) {
      if (ceiling[i]) continue; const q = flat.z(i, X, Y); if (q !== q || cut(flat.layer[i], X, Y)) continue;
      if (Math.abs(q - z) <= STEP_M) { if (!(Math.abs(q - z) >= Math.abs(near - z))) { near = q; nl = flat.layer[i]; } }
      else if (q > z) { if (name === 'water' || q < z + LEVEL_M) over = true; } else if (q > below) { below = q; bl = flat.layer[i]; }
    }
    // A stone's lip or a drape a finger thick on ground that runs on under it: nothing shows between.
    if (near === near && Math.abs(near - z) >= SEAM_M && flat.at(ix, iy).some(i => flat.layer[i] !== li && Math.abs(flat.z(i, ix, iy) - near) < 0.01)) return;
    const open = (lo: number): void => onStep?.({ layer: name, ax: x + oy * len / 2, ay: y - ox * len / 2, az: za, bx: x - oy * len / 2, by: y + ox * len / 2, bz: zb, ox, oy, below: lo, slab, corner });
    if (near === near && Math.abs(near - z) >= SEAM_M) {
      // The low side of it is asked from above.
      if (near > z || facesAt(x, y, ox, oy, near, z, (z - near) / 3) === 'closed') return;
      open(near);
    } else if (near === near) {
      // Meeting at other points they can part by some millimetres: a face under the edge stands behind the hairline.
      if (facesAt(x, y, ox, oy, z - STEP_M, z, 0.005) === 'closed') return;
      open(Math.min(near, z));
    }
    if (near === near) { report(Math.abs(near - z) >= SEAM_M ? 'seam' : 'weld', len, Math.abs(near - z), x, y, name < names[nl] ? `${name}/${names[nl]}` : `${names[nl]}/${name}`); return; }
    if (over) return; // The low side of a step: asked from above.
    // The side of a slab reaches its own underside, not the ground metres below it.
    for (const i of flat.at(ix, iy)) if (ceiling[i]) { const q = flat.z(i, ix, iy); if (q < z - STEP_M && q > below) { below = q; bl = flat.layer[i]; slab = true; } }
    if (below === -Infinity) { if (facesAt(x, y, ox, oy, z - 3 * STEP_M, z) !== 'closed') { open(NaN); report('hole', len, 0, x, y, name); onHole?.(x, y, ox, oy, len, name); } return; }
    const face = facesAt(x, y, ox, oy, below, z);
    if (face !== 'closed') open(below);
    if (face !== 'closed') report('step', len, z - below, x, y, `${name}>${names[bl]}${face === 'turned' ? ' (face turned away)' : ''}`);
  };
  // An edge two surfaces share point for point closes both, whatever their layers.
  const place = (p: ArrayLike<number>, v: number): number => (Math.round((p[v * 3] - rect[0] + 500) * 1000) * 2 ** 21 + Math.round((p[v * 3 + 1] - rect[1] + 500) * 1000)) * 2 ** 11 + (Math.round(p[v * 3 + 2] * 500) & 2047);
  const ids = new Keys(1 << 18), points = names.map(name => { const p = layers[name]!.positions, id = new Int32Array(p.length / 3); for (let v = 0; v < id.length; v++) id[v] = ids.id(place(p, v)); return id; }), shared = new Pairs(ids.size, names.reduce((s, l) => s + layers[l]!.indices.length, 0));
  // Told apart by the side the piece lies on (its corners run round it, so its neighbour runs the edge the other way): two
  // pieces folded over each other share an edge and close nothing. An upright face closes it for both.
  const edgeAt = (a: number, b: number): number => (a < b ? shared.at(a, b) : shared.at(b, a)), FORWARD = 1, BACK = 1 << 12;
  /** Which way round a triangle runs from above; 0: no width; NaN: upright. */
  const turn = (p: ArrayLike<number>, id: Int32Array, i: number, j: number, k: number): number => {
    if (id[i] === id[j] || id[j] === id[k] || id[k] === id[i]) return 0;
    const a = i * 3, b = j * 3, c = k * 3, ux = p[b] - p[a], uy = p[b + 1] - p[a + 1], uz = p[b + 2] - p[a + 2], wx = p[c] - p[a], wy = p[c + 1] - p[a + 1], wz = p[c + 2] - p[a + 2], nz = ux * wy - uy * wx;
    // By its slope, not its width: a flat sliver a few millimetres wide has edges like any other.
    return Math.abs(nz) < 0.2 * Math.hypot(nz, uy * wz - uz * wy, uz * wx - ux * wz) ? NaN : Math.sign(nz);
  };
  names.forEach((name, li) => {
    const p = layers[name]!.positions, ix = layers[name]!.indices, id = points[li];
    for (let t = 0; t < ix.length; t += 3) {
      const s = turn(p, id, ix[t], ix[t + 1], ix[t + 2]); if (s === 0) continue;
      for (let e = 0; e < 3; e++) { const a = id[ix[t + e]], b = id[ix[t + (e + 1) % 3]]; shared.value[edgeAt(a, b)] += s !== s ? FORWARD + BACK : (a < b) === s > 0 ? FORWARD : BACK; }
    }
  });
  names.forEach((name, li) => {
    const m = layers[name]!, p = m.positions, ix = m.indices, id = points[li];
    for (let t = 0; t < ix.length; t += 3) {
      const s = turn(p, id, ix[t], ix[t + 1], ix[t + 2]);
      // An upright face's own edge is no end of the ground: it only closes the edge of the flat piece it shares it with.
      if (!s || s < 0 && name === 'deckBody') continue;
      for (let e = 0; e < 3; e++) {
        const ia = id[ix[t + e]], ib = id[ix[t + (e + 1) % 3]], v = shared.value[edgeAt(ia, ib)];
        if ((ia < ib) === s > 0 ? v >= BACK : v % BACK > 0) continue;
        const a = ix[t + e] * 3, b = ix[t + (e + 1) % 3] * 3, c = ix[t + (e + 2) % 3] * 3, dx = p[b] - p[a], dy = p[b + 1] - p[a + 1], l = Math.hypot(dx, dy);
        if (l < 0.01) continue;
        // Outside is the side the third corner is not on.
        const side = Math.sign(dx * (p[c + 1] - p[a + 1]) - dy * (p[c] - p[a])) || 1, ox = side * dy / l, oy = -side * dx / l, n = Math.max(1, Math.round(l / EDGE_STEP_M)), len = l / n;
        for (let k = 0; k < n; k++) { const f = (k + 0.5) / n; const dz = (p[b + 2] - p[a + 2]) / n / 2 * side; askEdge(li, p[a] + dx * f, p[a + 1] + dy * f, p[a + 2] + (p[b + 2] - p[a + 2]) * f, ox, oy, len, a / 3, p[a + 2] + (p[b + 2] - p[a + 2]) * f - dz, p[a + 2] + (p[b + 2] - p[a + 2]) * f + dz); }
      }
    }
  });
  if (mask) maskEdges(mask, rect, (ch, x, y, ox, oy, len) => {
    // The top drawn layer this channel cuts, just inside the line.
    const X = x - ox * EDGE_OUT_M, Y = y - oy * EDGE_OUT_M; let top = -Infinity, li = -1, corner = 0;
    for (const i of flat.at(X, Y)) { const q = flat.z(i, X, Y); if (q > top && !cut(flat.layer[i], X, Y)) { top = q; li = flat.layer[i]; corner = flatCorner[i]; } }
    if (li >= 0 && CUT_CHANNEL[names[li]] === ch) askEdge(li, x, y, top, ox, oy, len, corner);
  });
  // Rule 4: a rider goes over each end of a deck, on every line across its width.
  for (const e of ends) {
    if (!inside(e.x, e.y, JOIN_REACH_M + RIM_M) || !(e.left + e.right > 0)) continue;
    /** Paving at the deck's height at t along the line, s past it. */
    const paved = (s: number, t: number): boolean => { const x = e.x + e.ox * s - e.oy * t, y = e.y + e.oy * s + e.ox * t; return flat.at(x, y).some(i => PAVED.has(names[flat.layer[i]]) && Math.abs(flat.z(i, x, y) - e.z) < 2 * LEVEL_M && !cut(flat.layer[i], x, y)); };
    // Beside the deck the line may run along the quay, with the canal behind it: it goes on only where there is ground the whole way over it.
    const whole = (t: number): boolean => { for (let s = -JOIN_REACH_M; s <= JOIN_REACH_M + 1e-6; s += JOIN_STEP_M) { const x = e.x + e.ox * s - e.oy * t, y = e.y + e.oy * s + e.ox * t; if (!flat.at(x, y).some(i => names[flat.layer[i]] !== 'water' && Math.abs(flat.z(i, x, y) - e.z) < 2 * LEVEL_M && !cut(flat.layer[i], x, y))) return false; } return true; };
    const run = (from: number, way: number): number => { let t = from; while (t < from + JOIN_BESIDE_M && paved(-1, way * (t + EDGE_STEP_M)) && paved(1, way * (t + EDGE_STEP_M)) && whole(way * (t + EDGE_STEP_M))) t += EDGE_STEP_M; return t; };
    const lo = -run(e.right, -1), hi = run(e.left, 1), n = Math.max(1, Math.round((hi - lo) / EDGE_STEP_M)), w = (hi - lo) / n;
    for (let k = 0; k < n; k++) {
      const t = lo + (k + 0.5) * w; let z = e.z, worst = 0, gone = false;
      for (let s = -JOIN_REACH_M; s <= JOIN_REACH_M + 1e-6; s += JOIN_STEP_M) {
        const x = e.x + e.ox * s - e.oy * t, y = e.y + e.oy * s + e.ox * t; let to = NaN;
        for (const i of flat.at(x, y)) { const q = flat.z(i, x, y); if (q !== q || names[flat.layer[i]] === 'water' || cut(flat.layer[i], x, y)) continue; if (!(to >= q) && q < z + LEVEL_M * 2) to = q; }
        if (to !== to) { gone = true; break; }
        if (s > -JOIN_REACH_M) worst = Math.max(worst, Math.abs(to - z));
        z = to;
      }
      // A pavement's kerb across the end is a step a street has too.
      if (gone || worst > JOIN_JUMP_M + KERB_RISE_M) report('join', w, gone ? 0 : worst, e.x - e.oy * t, e.y + e.ox * t, `${e.id}${gone ? ' (nothing there)' : ''}`);
    }
  }
  return { total, pairs, faults: [...spots.values()].map(({ w: _w, ...f }) => f).sort((a, b) => b.size - a.size) };
}
