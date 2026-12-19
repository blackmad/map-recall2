// Green beds level with the paving round them (lane green-beds-20261219, David on the Haarlemmer Houttuinen: "weird green
// gaps"). The survey's sidewalks, squares and bermen are drawn SIDEWALK_TOP (0.14 m) over the relief, as a kerb's height
// over the road; the green fills (OSM areas, parks, courtyards, open ground) about 0.02 m over it, as the road is. So a
// bed cut out of a sidewalk lay 12 cm down in a pit, its sides walled by the seam skirts.
//
// Here the drawn cell is read from above on a BED_RES_M grid. A connected green piece of at most BED_MAX_M2 with paving or
// plain land along BED_ENCLOSED of its border, and higher paving along BED_HIGH of it (the rest is often the land under the
// house a front garden lies against), is lifted as a whole, by one height that keeps its own slope, to BED_UNDER_M under that
// paving (the median of those steps, and never over the lowest of them). A triangle that also runs on under lower paving or
// far under the sidewalk is split there, in its own plane, so nothing comes up through a path. Beds open on a side (a canal
// bank, a slope whose next step is green too), larger lawns and parks, and steps over BED_MAX_STEP_M keep their heights.
// BED_MAX_M2 is what check:ground-spots allows: its float test counts green over 10 cm above the relief, and at 100 m2 and
// up the Spaarndammerstraat mound goes past its ceiling. Runs before the seam skirts. Default on, off: `?greenBeds=0`.
// Pure, Node or worker.

import type { MeshArrays } from './drape.js';
import type { GroundLayer } from './groundCell.js';
import { SURFACE_LAYERS } from './groundAudit.js';

export const BED_RES_M = 0.5, BED_MIN_M2 = 1, BED_MAX_M2 = 60, BED_ENCLOSED = 0.8, BED_HIGH = 0.5, BED_UNDER_M = 0.045;
/** Steps under this are no pit; over BED_MAX_STEP_M they are another class (seamTears.ts SEAM_MAX_DZ_M). */
export const BED_MIN_STEP_M = 0.05, BED_MAX_STEP_M = 0.3;
/** Neighbouring green samples this far apart in height are two pieces (a verge at pavement height beside a bed). */
const SAME_LEVEL_M = 0.06;
/** A cell draws its own polygons whole, past its edge: they are read this far out. */
const PAD_M = 30;
/** A triangle is split where it runs on under lower paving, down to edges this long. */
const SPLIT_M = 0.4;
const TIE_M = 0.01, HIDDEN_M2 = 1;

export const BED_LAYERS: readonly GroundLayer[] = ['park', 'wood', 'lawn', 'bed', 'shrub', 'bark', 'garden'];
const PAVED: ReadonlySet<GroundLayer> = new Set<GroundLayer>(['land', 'square', 'parking', 'parkGravel', 'parkPath', 'asphalt', 'klinker', 'brick', 'cycle', 'paving', 'gravel', 'kerb']);

type Layers = Partial<Record<GroundLayer, MeshArrays>>;

/** Lifts the sunk beds of one cell in place. Returns the pieces lifted and, per changed layer, each triangle's former index. */
export function raiseGreenBeds(layers: Layers, rect: readonly [number, number, number, number]): { beds: number; from: Map<GroundLayer, number[]> } {
  const from = new Map<GroundLayer, number[]>(), R = BED_RES_M;
  if (!BED_LAYERS.some(l => layers[l]?.indices.length)) return { beds: 0, from };
  const x0 = rect[0] - PAD_M, y0 = rect[1] - PAD_M, w = Math.ceil((rect[2] - x0 + PAD_M) / R), h = Math.ceil((rect[3] - y0 + PAD_M) / R);
  const top = new Float32Array(w * h).fill(-Infinity), own = new Uint8Array(w * h); // own: 0 nothing, 1 other, 2 paved, 3 green
  /** Calls f(sample, z) at the samples inside a triangle. */
  const scan = (ax: number, ay: number, az: number, bx: number, by: number, bz: number, cx: number, cy: number, cz: number, f: (k: number, z: number) => void) => {
    const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
    if (!(Math.abs(det) > 1e-9)) return;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - x0) / R - 0.5)), i1 = Math.min(w - 1, Math.floor((Math.max(ax, bx, cx) - x0) / R - 0.5));
    const j0 = Math.max(0, Math.ceil((Math.min(ay, by, cy) - y0) / R - 0.5)), j1 = Math.min(h - 1, Math.floor((Math.max(ay, by, cy) - y0) / R - 0.5));
    for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) {
      const x = x0 + (i + 0.5) * R, y = y0 + (j + 0.5) * R, u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) f(j * w + i, u * az + v * bz + (1 - u - v) * cz);
    }
  };
  // Green first, then the rest: paving a fill lies level with (TIE_M) is paving there, or the lifted fill would cover it.
  for (const name of new Set<GroundLayer>([...BED_LAYERS, ...SURFACE_LAYERS, 'kerb', 'water', 'deckTop'])) {
    const m = layers[name]; if (!m) continue;
    const p = m.positions, ix = m.indices, kind = BED_LAYERS.includes(name) ? 3 : PAVED.has(name) ? 2 : 1, tie = kind === 2 && name !== 'land' ? TIE_M : 0;
    const put = (k: number, z: number) => { if (z > top[k] - tie) { if (z > top[k]) top[k] = z; own[k] = kind; } };
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3; scan(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2], put); }
  }
  // The pieces: green samples joined where they stand level.
  const piece = new Int32Array(w * h), lifts = [0], maxN = BED_MAX_M2 / (R * R), steps = [1, -1, w, -w];
  let beds = 0;
  for (let s = 0; s < own.length; s++) {
    if (own[s] !== 3 || piece[s]) continue;
    const id = lifts.length, list = [s], drops: number[] = [];
    piece[s] = id;
    let border = 0;
    for (let q = 0; q < list.length; q++) {
      const k = list[q], i = k % w;
      for (const d of steps) {
        const n = k + d;
        if (n < 0 || n >= own.length || (d === 1 && i === w - 1) || (d === -1 && i === 0)) { border++; continue; }
        const dz = top[n] - top[k];
        if (own[n] === 3 && Math.abs(dz) <= SAME_LEVEL_M) { if (!piece[n]) { piece[n] = id; list.push(n); } continue; }
        border++;
        if (own[n] === 2) drops.push(dz); // green at another level (the next step of a bank) is open border
      }
    }
    let lift = 0;
    if (list.length <= maxN && list.length >= BED_MIN_M2 / (R * R) && drops.length && drops.length >= BED_ENCLOSED * border) {
      drops.sort((a, b) => a - b);
      const high = drops.filter(d => d > BED_MIN_STEP_M && d <= BED_MAX_STEP_M);
      if (high.length >= BED_HIGH * border) { lift = Math.min(high[high.length >> 1] - BED_UNDER_M, high[Math.floor(high.length / 10)] - TIE_M); beds++; }
    }
    lifts.push(lift);
  }
  if (!beds) return { beds, from };
  for (const name of BED_LAYERS) {
    const m = layers[name]; if (!m?.indices.length) continue;
    const p = m.positions, uv = m.uvs, col = m.colors, ix = m.indices, uses = new Uint8Array(p.length / 3);
    for (const v of ix) if (uses[v] < 2) uses[v]++;
    const out: number[] = [], src: number[] = [];
    let changed = false;
    const mid = (a: number, b: number) => {
      const n = p.length / 3;
      for (let q = 0; q < 3; q++) p.push((p[a * 3 + q] + p[b * 3 + q]) / 2);
      for (let q = 0; q < 2; q++) uv.push((uv[a * 2 + q] + uv[b * 2 + q]) / 2);
      if (col) for (let q = 0; q < 3; q++) col.push((col[a * 3 + q] + col[b * 3 + q]) / 2);
      return n;
    };
    const raised = (v: number, lift: number) => {
      if (v < uses.length && uses[v] === 1) { p[v * 3 + 2] += lift; return v; }
      const n = p.length / 3;
      p.push(p[v * 3], p[v * 3 + 1], p[v * 3 + 2] + lift); uv.push(uv[v * 2], uv[v * 2 + 1]);
      if (col) col.push(col[v * 3], col[v * 3 + 1], col[v * 3 + 2]);
      return n;
    };
    for (let t = 0; t < ix.length; t += 3) {
      const stack = [[ix[t], ix[t + 1], ix[t + 2]]];
      while (stack.length) {
        const [a, b, c] = stack.pop()!, A = a * 3, B = b * 3, C = c * 3;
        let lift = 0, least = Infinity, seen = false;
        scan(p[A], p[A + 1], p[A + 2], p[B], p[B + 1], p[B + 2], p[C], p[C + 1], p[C + 2], k => { seen = true; const l = lifts[piece[k]]; if (l > lift) lift = l; if (l > 0 && l < least) least = l; });
        // A sliver between the samples goes with the bed at its middle.
        if (!seen) { const i = Math.floor(((p[A] + p[B] + p[C]) / 3 - x0) / R), j = Math.floor(((p[A + 1] + p[B + 1] + p[C + 1]) / 3 - y0) / R); if (i >= 0 && j >= 0 && i < w && j < h) lift = lifts[piece[j * w + i]]; }
        if (lift > 0) {
          let low = false, hidden = 0;
          scan(p[A], p[A + 1], p[A + 2], p[B], p[B + 1], p[B + 2], p[C], p[C + 1], p[C + 2], (k, z) => { if (lifts[piece[k]] > 0) return; hidden++; if (top[k] < z + lift + 0.005) low = true; });
          // Two beds' heights in one triangle: split too, so a fill under one is not lifted through it by the other's step.
          // So is one that runs on far under the paving: what lies hidden there (an old path's fill) keeps its place.
          if (low || least < lift || hidden * R * R > HIDDEN_M2) {
            const e = [[a, b, c], [b, c, a], [c, a, b]].map(q => [...q, Math.hypot(p[q[0] * 3] - p[q[1] * 3], p[q[0] * 3 + 1] - p[q[1] * 3 + 1])]).sort((q, r) => r[3] - q[3])[0];
            if (e[3] > SPLIT_M) { const n = mid(e[0], e[1]); changed = true; stack.push([e[0], n, e[2]], [n, e[1], e[2]]); continue; }
            if (low) lift = 0; else if (least < lift) lift = least;
          }
        }
        if (lift > 0) { changed = true; out.push(raised(a, lift), raised(b, lift), raised(c, lift)); } else out.push(a, b, c);
        src.push(t / 3);
      }
    }
    if (changed) { m.indices = out; from.set(name, src); }
  }
  return { beds, from };
}
