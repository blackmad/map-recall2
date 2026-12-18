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
import { NORMAL_NEAR_M, NORMAL_STEP_M, type SlopeFn } from './settle.js';

/** 15 degrees (undeclaredSteps.ts STEPS.rampDeg) over the field's 4 m baseline: a rise of 1.07 m. */
export const BANK_GRADE = Math.tan((15 * Math.PI) / 180), BANK_BASE_M = 2 * NORMAL_STEP_M;
/** A way climbs the slope where its line runs within this of the steepest direction (cosine), and keeps its paving this far each side. */
export const RAMP_ALONG = 0.7, RAMP_REACH_M = 3;
export const DECK_REACH_M = 10, QUAY_REACH_M = 3, CUT_EDGE_M = 1.5;
export const BANKED_LAYERS: readonly string[] = ['asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'square', 'parking'];
/** The bank's surface: the open ground's grass (groundSurface.ts OPEN_GROUND_LAYER meadow). */
export const BANK_LAYER = 'garden';

/** Cells of `size` metres within `reach` of the given points. */
class Near {
  private readonly set = new Set<number>();
  constructor(private readonly size: number) {}
  private k(i: number, j: number) { return (i + 1e6) * 4e6 + (j + 1e6); }
  add(x: number, y: number, reach: number): void { const s = this.size, r = Math.ceil(reach / s), i = Math.floor(x / s), j = Math.floor(y / s); for (let a = -r; a <= r; a++) for (let b = -r; b <= r; b++) if (Math.hypot(a, b) * s <= reach + s / 2) this.set.add(this.k(i + a, j + b)); }
  has(x: number, y: number): boolean { return this.set.has(this.k(Math.floor(x / this.size), Math.floor(y / this.size))); }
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
    const p = m.positions, ix = m.indices, list: number[] = [], lift = new Map<number, number>();
    const s = (q: number) => { let v = lift.get(q); if (v === undefined) lift.set(q, v = steep(p[q * 3], p[q * 3 + 1], p[q * 3 + 2])); return v; };
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t], b = ix[t + 1], c = ix[t + 2];
      if (Math.max(s(a), s(b), s(c)) > BANK_GRADE) { list.push(t); continue; }
      // A long face can cross a bank between its corners.
      const mx = (p[a * 3] + p[b * 3] + p[c * 3]) / 3, my = (p[a * 3 + 1] + p[b * 3 + 1] + p[c * 3 + 1]) / 3, mz = (p[a * 3 + 2] + p[b * 3 + 2] + p[c * 3 + 2]) / 3;
      if (steep(mx, my, mz) > BANK_GRADE) list.push(t);
    }
    if (list.length) found.push([name, list]);
  }
  if (!found.length) return stats;
  const keep = new Near(1);
  for (const [name, reach] of [['deckTop', DECK_REACH_M], ['deckBody', DECK_REACH_M], ['quay', QUAY_REACH_M]] as const) {
    const m = layers[name]; if (!m) continue;
    const p = m.positions, ix = m.indices, seen = new Set<string>();
    for (let t = 0; t < ix.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = ix[t + e] * 3, b = ix[t + (e + 1) % 3] * 3, n = Math.max(1, Math.ceil(Math.hypot(p[b] - p[a], p[b + 1] - p[a + 1]) / 2));
      for (let i = 0; i <= n; i++) { const x = p[a] + (p[b] - p[a]) * i / n, y = p[a + 1] + (p[b + 1] - p[a + 1]) * i / n, k = `${Math.round(x / 2)},${Math.round(y / 2)}`; if (!seen.has(k)) { seen.add(k); keep.add(x, y, reach); } }
    }
  }
  for (const w of ways) for (let i = 1; i < w.length; i++) {
    const [ax, ay] = w[i - 1], [bx, by] = w[i], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(l));
    if (l < 1e-6) continue;
    for (let k = 0; k <= n; k++) { const x = ax + (bx - ax) * k / n, y = ay + (by - ay) * k / n, g = slope(x, y), s = g ? Math.hypot(g[0], g[1]) : 0; if (s > BANK_GRADE * 0.6 && Math.abs(g![0] * (bx - ax) + g![1] * (by - ay)) / (s * l) >= RAMP_ALONG) keep.add(x, y, RAMP_REACH_M); }
  }
  const bank = (layers[BANK_LAYER] ??= { positions: [], uvs: [], indices: [] });
  type V = number[]; // x, y, z, u, v, [r, g, b], f
  for (const [name, list] of found) {
    const m = layers[name]!, p = m.positions, uv = m.uvs, col = m.colors, ix = m.indices, W = 5 + (col ? 3 : 0), gone = new Set(list), out: number[] = [];
    const f = (v: V): V => { v[W] = keep.has(v[0], v[1]) ? -BANK_GRADE : steep(v[0], v[1], v[2]) - BANK_GRADE; return v; };
    const at = (q: number): V => f([p[q * 3], p[q * 3 + 1], p[q * 3 + 2], uv[q * 2], uv[q * 2 + 1], ...(col ? [col[q * 3], col[q * 3 + 1], col[q * 3 + 2]] : []), 0]);
    const lerp = (a: V, b: V, t: number): V => a.map((v, i) => v + (b[i] - v) * t);
    for (let t = 0; t < ix.length; t += 3) if (!gone.has(t)) out.push(ix[t], ix[t + 1], ix[t + 2]);
    const paved = new Map<string, number>(), green = new Map<string, number>();
    const put = (v: V, toBank: boolean): number => {
      const seen = toBank ? green : paved, k = `${v[0]},${v[1]},${v[2]}`, had = seen.get(k); if (had !== undefined) return had;
      const q = toBank ? bank : m; q.positions.push(v[0], v[1], v[2]); q.uvs.push(v[3], v[4]);
      if (q.colors) q.colors.push(...(toBank || !col ? [1, 1, 1] : [v[5], v[6], v[7]]));
      const i = q.positions.length / 3 - 1; seen.set(k, i); return i;
    };
    const fan = (poly: V[], toBank: boolean) => {
      for (let i = 2; i < poly.length; i++) {
        const [a, b, c] = [poly[0], poly[i - 1], poly[i]], area = Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0])) / 2;
        if (area < 1e-6) continue;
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
