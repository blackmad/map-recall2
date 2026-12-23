// Paving off the banks (lane ground-tonight-20261218, item B; undeclaredSteps.ts class j, "pavement up an embankment"), with
// the level model only (CellInput.settle). Pure, DOM-free.
//
// The survey's road and pavement polygons are flat outlines: along an embankment or a cutting they reach past the crest or
// the foot, and draped on the relief their paving runs up the bank. A paved face on ground steeper than BANK_GRADE over
// BANK_BASE_M (a rise of a metre and more) belongs to the bank: it is cut off the paving along the slope break and given
// to the grass, on the same planes, so nothing moves and nothing opens. Kept as paving: the ground within RAMP_REACH_M of a
// way that climbs the slope (a real ramp), within the reach of a deck, a quay wall or stairs, and a face off the relief
// (a road on a deck). The slope is the field the normals use (settle.ts slopeField), so the cut is one smooth line.
import type { MeshArrays } from '../drape.js';
import type { Vec2 } from '../surface.js';
import { ChunkNodes } from './chunks.js';
import { NORMAL_NEAR_M, NORMAL_STEP_M, type SlopeFn } from './settle.js';

/** 15 degrees (undeclaredSteps.ts STEPS.rampDeg) over the field's 4 m baseline: a rise of 1.07 m. */
export const BANK_GRADE = Math.tan((15 * Math.PI) / 180), BANK_BASE_M = 2 * NORMAL_STEP_M;
/** A way climbs the slope where its line runs within this of the steepest direction (cosine), and keeps its paving this far each side. */
export const RAMP_ALONG = 0.7, RAMP_REACH_M = 3;
/**
 * Paving this far over the deck structure beside it is not that deck's: the metro's slab at the foot of the cutting at the
 * A10 south kept the asphalt up the bank 5 m over it (52.33844,4.88986; 74 -> 121 m2 when the slab grew by a station, 2026-12-20).
 */
export const OVER_DECK_M = 1;
export const DECK_REACH_M = 10, QUAY_REACH_M = 3, CUT_EDGE_M = 1.5;
export const BANKED_LAYERS: readonly string[] = ['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'square', 'parking'];
/** The bank's surface: the open ground's grass (groundSurface.ts OPEN_GROUND_LAYER meadow). */
export const BANK_LAYER = 'garden';

/** Cells of `size` metres within `reach` of the given points, each with the highest `top` of the points that reach it. */
class Near {
  private readonly tops = new ChunkNodes(1);
  /** Cell offsets within each reach asked for. */
  private readonly discs = new Map<number, number[]>();
  constructor(private readonly size: number) {}
  add(x: number, y: number, reach: number, top = Infinity): void {
    const s = this.size, i = Math.floor(x / s), j = Math.floor(y / s);
    let d = this.discs.get(reach);
    if (!d) { this.discs.set(reach, d = []); const r = Math.ceil(reach / s); for (let b = -r; b <= r; b++) for (let a = -r; a <= r; a++) if (Math.hypot(a, b) * s <= reach + s / 2) d.push(a, b); }
    for (let k = 0; k < d.length; k += 2) { const had = this.tops.find(i + d[k], j + d[k + 1]), { v, o } = this.tops; if (!had || v[o] < top) v[o] = top; }
  }
  has(x: number, y: number, z: number): boolean { if (!this.tops.find(Math.floor(x / this.size), Math.floor(y / this.size))) this.tops.v[this.tops.o] = -Infinity; return z <= this.tops.v[this.tops.o] + OVER_DECK_M; }
}

/** A face this far over the park's own grass adds nothing to it, metres (a kerb's height and a little). */
export const PARK_UNDER_M = 0.4;
/** The mesh's height within PARK_UNDER_M under (or just over) a point, else NaN. */
function under(m: MeshArrays | undefined): (x: number, y: number, z: number) => number {
  if (!m?.indices.length) return () => NaN;
  const CELL = 8, grid = new Map<number, number[]>(), p = m.positions, ix = m.indices, k = (i: number, j: number) => (i + 1e5) * 4e5 + (j + 1e5);
  for (let t = 0; t < ix.length; t += 3) {
    const xs = [p[ix[t] * 3], p[ix[t + 1] * 3], p[ix[t + 2] * 3]], ys = [p[ix[t] * 3 + 1], p[ix[t + 1] * 3 + 1], p[ix[t + 2] * 3 + 1]];
    for (let i = Math.floor(Math.min(...xs) / CELL); i <= Math.floor(Math.max(...xs) / CELL); i++) for (let j = Math.floor(Math.min(...ys) / CELL); j <= Math.floor(Math.max(...ys) / CELL); j++) { const l = grid.get(k(i, j)); if (l) l.push(t); else grid.set(k(i, j), [t]); }
  }
  return (x, y, z) => { for (const t of grid.get(k(Math.floor(x / CELL), Math.floor(y / CELL))) ?? []) {
    const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3, det = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]);
    if (Math.abs(det) < 1e-9) continue;
    const u = ((p[b + 1] - p[c + 1]) * (x - p[c]) + (p[c] - p[b]) * (y - p[c + 1])) / det, v = ((p[c + 1] - p[a + 1]) * (x - p[c]) + (p[a] - p[c]) * (y - p[c + 1])) / det;
    if (u < -1e-4 || v < -1e-4 || u + v > 1 + 1e-4) continue;
    const h = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2];
    if (z - h <= PARK_UNDER_M && z - h > -0.05) return h;
  } return NaN; };
}

/** Places whose paving stays on the bank as the survey draws it (scene metres, radius), each with its reason. */
export const BANKS_KEPT: readonly { at: Vec2; r: number; why: string }[] = [
  { at: [-133, -4020], r: 43, why: 'auto-ringweg-zuid-133-4020: 119.1 m2 of deck edge faults with the paving off its banks, 92.9 + 5 % allowed' },
  { at: [-3925.8, -1260.2], r: 60, why: "David's a5806a8e, Cornelis Lelylaan: the cut faces and the park overlap at the pavement's edge, 5.5 m2 of grass through what lies over it against 5 allowed (settle.test.ts)" },
];

/** The paving a bank or a motorway's edge is drawn in; the carriageway and the cycle path stay. */
export const FACED_LAYERS: readonly string[] = ['paving', 'square', 'gravel', 'parking'];
/** What a marked bank draws in, by its tone on the air photo; a pale one is concrete and keeps its paving. Weathered stone is the muted grey: the brown pavers read as earth beside the pavement (blind review 2026-12-22). */
const FACING: Readonly<Record<string, string>> = { stone: 'brick', green: BANK_LAYER, bush: 'shrub' };

/** A paved polygon the survey marks as lying on a slope, in scene metres; `tone` off the air photo (tone-bank-facings.ts), none in the shade of a deck. */
export interface BankFacing { rings: [number, number][][]; box: [number, number, number, number]; tone?: string; /** Metres of bare land beyond its line that are its too: the unsurveyed strip between a planted verge and the bushes above it (stage-steep-berms.ts). */ pad?: number }
/** 12 degrees, rise over run (stage-steep-berms.ts). */
export const STEEP_BANK = 0.21;
const nearRing = (r: readonly [number, number][], x: number, y: number, d: number): boolean => r.some((b, i) => { const a = r[i ? i - 1 : r.length - 1], dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + t * dx - x, a[1] + t * dy - y) <= d; });
const inRing = (r: readonly [number, number][], x: number, y: number): boolean => { let on = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) on = !on; return on; };
export const facingAt = (list: readonly BankFacing[], x: number, y: number): BankFacing | undefined => list.find(f => x >= f.box[0] && x <= f.box[2] && y >= f.box[1] && y <= f.box[3] && (f.rings.reduce((on, r) => on !== inRing(r, x, y), false)));
export const onFacing = (list: readonly BankFacing[], x: number, y: number): boolean => !!facingAt(list, x, y);

/** The mesh with only the points its faces use: a point left behind is still drawn memory, and a pin that counts points sees it. */
function used(m: MeshArrays): MeshArrays {
  const to = new Map<number, number>(), positions: number[] = [], uvs: number[] = [], colors: number[] | undefined = m.colors ? [] : undefined;
  const indices = m.indices.map(q => { let k = to.get(q); if (k === undefined) { to.set(q, k = to.size); positions.push(m.positions[q * 3], m.positions[q * 3 + 1], m.positions[q * 3 + 2]); uvs.push(m.uvs[q * 2], m.uvs[q * 2 + 1]); colors?.push(m.colors![q * 3], m.colors![q * 3 + 1], m.colors![q * 3 + 2]); } return k; });
  return { ...m, positions, uvs, indices, ...(colors ? { colors } : {}) };
}
/** Move the faces `to` names a layer for out of the pale paving, in place; heights stay. Returns the square metres moved. */
function repave(layers: Partial<Record<string, MeshArrays>>, to: (x: number, y: number, z: number) => string | undefined, from: readonly string[] = FACED_LAYERS): number {
  let m2 = 0;
  for (const name of from) {
    const m = layers[name]; if (!m?.indices.length) continue;
    const p = m.positions, ix = m.indices, out: number[] = [], sent = new Map<string, Map<number, number>>();
    for (let t = 0; t < ix.length; t += 3) {
      const [a, b, c] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], layer = to((p[a] + p[b] + p[c]) / 3, (p[a + 1] + p[b + 1] + p[c + 1]) / 3, (p[a + 2] + p[b + 2] + p[c + 2]) / 3);
      if (!layer || layer === name) { out.push(ix[t], ix[t + 1], ix[t + 2]); continue; }
      const d = (layers[layer] ??= { positions: [], uvs: [], indices: [] });
      let at = sent.get(layer); if (!at) sent.set(layer, at = new Map());
      for (const q of [ix[t], ix[t + 1], ix[t + 2]]) {
        let k = at.get(q);
        if (k === undefined) { at.set(q, k = d.positions.length / 3); d.positions.push(p[q * 3], p[q * 3 + 1], p[q * 3 + 2]); d.uvs.push(m.uvs[q * 2], m.uvs[q * 2 + 1]); if (d.colors) d.colors.push(1, 1, 1); }
        d.indices.push(k);
      }
      m2 += Math.abs((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a])) / 2;
    }
    if (out.length < ix.length) layers[name] = used({ ...m, indices: out });
  }
  return m2;
}
/** The banks the survey marks, in their own material instead of pale pavement. */
export function faceBanks(layers: Partial<Record<string, MeshArrays>>, list: readonly BankFacing[]): number {
  if (!list.length) return 0;
  const m2 = repave(layers, (x, y) => { const f = facingAt(list, x, y); return f && FACING[f.tone ?? 'stone']; }), planted = list.filter(f => f.pad);
  // Between a planted verge and the bushes above it the survey can leave a strip to nobody: the bare land there reads as pavers too.
  return planted.length ? m2 + repave(layers, (x, y) => { const f = facingAt(planted, x, y) ?? planted.find(q => x >= q.box[0] && x <= q.box[2] && y >= q.box[1] && y <= q.box[3] && nearRing(q.rings[0], x, y, q.pad!)); return f && FACING[f.tone ?? 'stone']; }, ['land']) : m2;
}

/** Paving within this of a motorway's centreline, plus half its lanes, is its shoulder or its median. */
export const MOTOR_EDGE_M = 9, OTHER_WAY_M = 9, MOTOR_LANE_M = 3.5, ON_DECK_M = 2;
/**
 * The paved strips along a motorway (its shoulders and median, the survey's `berm`) in the road's own asphalt, in place: nobody
 * walks there, and the air photo shows them in the road's tone. In pale paving they started and stopped at every bridge. `edge`:
 * the survey has the point as such a strip, not as a footway or a square. On the ground a strip near any other way keeps its paving; one on a deck (ON_DECK_M over the ground) has the motorway only.
 */
export function motorEdges(layers: Partial<Record<string, MeshArrays>>, ground: (x: number, y: number) => number, ways: readonly { tags: Record<string, string>; points: readonly Vec2[] }[], edge: (x: number, y: number, onDeck: boolean) => boolean): number {
  const motor = ways.filter(w => /^(motorway|trunk)(_link)?$/.test(w.tags.highway ?? ''));
  if (!motor.length) return 0;
  const by = new Near(1), other = new Near(1);
  const line = (pts: readonly Vec2[], to: Near, reach: number) => { for (let i = 1; i < pts.length; i++) { const [ax, ay] = pts[i - 1], [bx, by_] = pts[i], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by_ - ay))); for (let k = 0; k <= n; k++) to.add(ax + (bx - ax) * k / n, ay + (by_ - ay) * k / n, reach); } };
  for (const w of motor) line(w.points, by, MOTOR_EDGE_M + (Number(w.tags.lanes) || 2) * MOTOR_LANE_M / 2);
  for (const w of ways) if (w.tags.highway && !motor.includes(w)) line(w.points, other, OTHER_WAY_M);
  return repave(layers, (x, y, z) => { if (!by.has(x, y, z)) return undefined; const up = z - ground(x, y) >= ON_DECK_M; return (up || !other.has(x, y, z)) && edge(x, y, up) ? 'asphalt' : undefined; });
}

export interface BankStats { faces: number; m2: number }

/** Move the paved faces on banks to BANK_LAYER, in place. `ways`: the ways' centrelines. */
export function paveOffBanks(layers: Partial<Record<string, MeshArrays>>, slope: SlopeFn, ways: readonly (readonly Vec2[])[]): BankStats {
  const stats: BankStats = { faces: 0, m2: 0 };
  const steep = (x: number, y: number, z: number): number => { const g = slope(x, y); return g && Math.abs(z - g[2]) <= NORMAL_NEAR_M ? Math.hypot(g[0], g[1]) : 0; };
  // Candidates first: most cells have none.
  const found: [string, number[]][] = [];
  for (const name of BANKED_LAYERS) {
    const m = layers[name]; if (!m) continue;
    const p = m.positions, ix = m.indices, list: number[] = [], lift = new Float64Array(p.length / 3).fill(-1);
    const s = (q: number) => { let v = lift[q]; if (v === -1) lift[q] = v = steep(p[q * 3], p[q * 3 + 1], p[q * 3 + 2]); return v; };
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t], b = ix[t + 1], c = ix[t + 2];
      if (Math.max(s(a), s(b), s(c)) > BANK_GRADE) { list.push(t); continue; }
      // A long face can cross a bank between its corners.
      const mx = (p[a * 3] + p[b * 3] + p[c * 3]) / 3, my = (p[a * 3 + 1] + p[b * 3 + 1] + p[c * 3 + 1]) / 3, mz = (p[a * 3 + 2] + p[b * 3 + 2] + p[c * 3 + 2]) / 3;
      if (steep(mx, my, mz) > BANK_GRADE) list.push(t);
    }
    if (list.length) found.push([name, list]);
  }
  for (const f of found) {
    const m = layers[f[0]]!, p = m.positions, ix = m.indices;
    f[1] = f[1].filter(t => !BANKS_KEPT.some(b => [0, 1, 2].some(e => Math.hypot(p[ix[t + e] * 3] - b.at[0], p[ix[t + e] * 3 + 1] - b.at[1]) <= b.r)));
  }
  if (!found.some(f => f[1].length)) return stats;
  const keep = new Near(1);
  for (const [name, reach] of [['deckTop', DECK_REACH_M], ['deckBody', DECK_REACH_M], ['quay', QUAY_REACH_M]] as const) {
    const m = layers[name]; if (!m) continue;
    // One point per 2 m, at the highest the structure stands there.
    const p = m.positions, ix = m.indices, seen = new ChunkNodes(1), at: number[] = [];
    for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = ix[t + e] * 3, b = ix[t + (e + 1) % 3] * 3, n = Math.max(1, Math.ceil(Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]) / 2));
      for (let i = 0; i <= n; i++) {
        const x = p[a] + (p[b] - p[a]) * i / n, y = p[a + 1] + (p[b + 1] - p[a + 1]) * i / n, z = p[a + 2] + (p[b + 2] - p[a + 2]) * i / n;
        const had = seen.find(Math.round(x / 2), Math.round(y / 2)), { v, o } = seen;
        if (!had) { v[o] = z; at.push(x, y); } else if (z > v[o]) v[o] = z;
      }
    }
    for (let i = 0; i < at.length; i += 2) { seen.find(Math.round(at[i] / 2), Math.round(at[i + 1] / 2)); keep.add(at[i], at[i + 1], reach, name === 'quay' ? Infinity : seen.v[seen.o]); }
  }
  for (const w of ways) for (let i = 1; i < w.length; i++) {
    const [ax, ay] = w[i - 1], [bx, by] = w[i], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(l));
    if (l < 1e-6) continue;
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n, g = slope(x, y), s = g ? Math.hypot(g[0], g[1]) : 0; if (s > BANK_GRADE * 0.6 && Math.abs(g![0] * (bx - ax) + g![1] * (by - ay)) / (s * l) >= RAMP_ALONG) keep.add(x, y, RAMP_REACH_M); }
  }
  // Where a park's grass already lies under the bank (the pavement's raised edge reached over it, David's a5806a8e), the cut
  // face is dropped, not laid over the park as a second lawn; a face only partly over it goes under it there.
  const park = layers.park;
  let parkUnder: ReturnType<typeof under> | null = null;
  const parkAt = (x: number, y: number, z: number): number => (parkUnder ??= under(park))(x, y, z);
  const bank = (layers[BANK_LAYER] ??= { positions: [], uvs: [], indices: [] });
  type V = number[]; // x, y, z, u, v, [r, g, b], f
  for (const [name, list] of found) {
    const m = layers[name]!, p = m.positions, uv = m.uvs, col = m.colors, ix = m.indices, W = 5 + (col ? 3 : 0), gone = new Set(list), out: number[] = [];
    const f = (v: V): V => { v[W] = keep.has(v[0], v[1], v[2]) ? -BANK_GRADE : steep(v[0], v[1], v[2]) - BANK_GRADE; return v; };
    const at = (q: number): V => f([p[q * 3], p[q * 3 + 1], p[q * 3 + 2], uv[q * 2], uv[q * 2 + 1], ...(col ? [col[q * 3], col[q * 3 + 1], col[q * 3 + 2]] : []), 0]);
    const lerp = (a: V, b: V, t: number): V => a.map((v, i) => v + (b[i] - v) * t);
    for (let t = 0; t < ix.length; t += 3) if (!gone.has(t)) out.push(ix[t], ix[t + 1], ix[t + 2]);
    const paved = new Map<string, number>(), green = new Map<string, number>();
    const put = (v: V, toBank: boolean): number => {
      const seen = toBank ? green : paved, k = `${v[0]},${v[1]},${v[2]}`, had = seen.get(k); if (had !== undefined) return had;
      const q = toBank ? bank : m, park = toBank ? parkAt(v[0], v[1], v[2]) : NaN; q.positions.push(v[0], v[1], Number.isNaN(park) ? v[2] : Math.min(v[2], park - 0.03)); q.uvs.push(v[3], v[4]);
      if (q.colors) q.colors.push(...(toBank || !col ? [1, 1, 1] : [v[5], v[6], v[7]]));
      const i = q.positions.length / 3 - 1; seen.set(k, i); return i;
    };
    const fan = (poly: V[], toBank: boolean) => {
      for (let i = 2; i < poly.length; i++) {
        const [a, b, c] = [poly[0], poly[i - 1], poly[i]], area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
        if (area < 1e-6) continue;
        if (toBank && [a, b, c, a.map((v, k) => (v + b[k] + c[k]) / 3)].every(v => !Number.isNaN(parkAt(v[0], v[1], v[2])))) continue;
        (toBank ? bank.indices : out).push(put(a, toBank), put(b, toBank), put(c, toBank));
        if (toBank) { stats.faces++; stats.m2 += area; }
      }
    };
    for (const t of list) {
      const src = [at(ix[t]), at(ix[t + 1]), at(ix[t + 2])];
      const stack: [V, V, V][] = [[src[0], src[1], src[2]]], parts: [V, V, V][] = [];
      while (stack.length) {
        const [a, b, c] = stack.pop()!, e1 = Math.hypot(b[0] - a[0], b[1] - a[1]), e2 = Math.hypot(c[0] - b[0], c[1] - b[1]), e3 = Math.hypot(a[0] - c[0], a[1] - c[1]), e = Math.max(e1, e2, e3);
        if (e <= CUT_EDGE_M) { parts.push([a, b, c]); continue; }
        if (e === e1) { const k = f(lerp(a, b, 0.5)); stack.push([a, k, c], [k, b, c]); } else if (e === e2) { const k = f(lerp(b, c, 0.5)); stack.push([a, b, k], [a, k, c]); } else { const k = f(lerp(c, a, 0.5)); stack.push([a, b, k], [k, b, c]); }
      }
      if (!parts.some(q => q.some(v => v[W] > 0))) { out.push(ix[t], ix[t + 1], ix[t + 2]); continue; }
      for (const tri of parts) {
        const pos: V[] = [], neg: V[] = [];
        for (let i = 0; i < 3; i++) { const a = tri[i], b = tri[(i + 1) % 3]; (a[W] > 0 ? pos : neg).push(a); if ((a[W] > 0) !== (b[W] > 0)) { const c = lerp(a, b, a[W] / (a[W] - b[W])); pos.push(c); neg.push(c); } }
        fan(pos, true); fan(neg, false);
      }
    }
    layers[name] = { ...m, indices: out };
  }
  return stats;
}
