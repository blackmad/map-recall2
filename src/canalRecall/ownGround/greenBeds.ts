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

import { onHeap, type MeshArrays } from './drape.js';
import type { GroundLayer } from './groundCell.js';
import { SURFACE_LAYERS } from './groundAudit.js';

export const BED_RES_M = 0.5, BED_MIN_M2 = 1, BED_MAX_M2 = 80, BED_ENCLOSED = 0.8, BED_HIGH = 0.5, BED_UNDER_M = 0.045;
/** Steps under this are no pit; over BED_MAX_STEP_M they are another class (seamTears.ts SEAM_MAX_DZ_M). */
export const BED_MIN_STEP_M = 0.05, BED_MAX_STEP_M = 0.3;
/** Neighbouring green samples this far apart in height are two pieces (a verge at pavement height beside a bed). */
const SAME_LEVEL_M = 0.06;
/** A cell draws its own polygons whole, past its edge: they are read this far out. */
const PAD_M = 30;
/** A triangle is split where it runs on under lower paving, down to edges this long. */
const SPLIT_M = 0.4;
const TIE_M = 0.01, HIDDEN_M2 = 1;

/** Bare soil and sand too since 2026-12-26: the survey's tree beds in a pavement ("onverhard") lay in the same pits. */
export const BED_LAYERS: readonly GroundLayer[] = ['park', 'wood', 'lawn', 'bed', 'shrub', 'bark', 'garden', 'bare', 'sand'];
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
  const layerOrder = [...new Set<GroundLayer>([...BED_LAYERS, ...SURFACE_LAYERS, 'kerb', 'water', 'deckTop'])];
  // Green first, then the rest: paving a fill lies level with (TIE_M) is paving there, or the lifted fill would cover it.
  for (const name of layerOrder) {
    const m = layers[name]; if (!m) continue;
    const p = m.positions, ix = m.indices, kind = BED_LAYERS.includes(name) ? 3 : PAVED.has(name) ? 2 : 1, tie = kind === 2 && name !== 'land' ? TIE_M : 0;
    const put = (k: number, z: number) => { if (z > top[k] - tie) { if (z > top[k]) top[k] = z; own[k] = kind; } };
    for (let t = 0; t < ix.length; t += 3) { const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3; scan(p[a], p[a + 1], p[a + 2], p[b], p[b + 1], p[b + 2], p[c], p[c + 1], p[c + 2], put); }
  }
  // Sub-cell barriers on level green-green edges: catches <0.5 m paving strips or gaps between two green polygons.
  const piece = new Int32Array(w * h);
  let greenN = 0, edgeN = 0;
  for (let k = 0; k < own.length; k++) {
    if (own[k] !== 3) continue;
    const i = k % w, hOk = i < w - 1 && own[k + 1] === 3 && Math.abs(top[k + 1] - top[k]) <= SAME_LEVEL_M;
    const vOk = k + w < own.length && own[k + w] === 3 && Math.abs(top[k + w] - top[k]) <= SAME_LEVEL_M;
    if (hOk || vOk) { piece[k] = ++greenN; if (hOk) edgeN++; if (vOk) edgeN++; }
  }
  const bar = new Map<number, number>(); // edgeKey (k*2 for +x, k*2+1 for +y) -> max paved z, or NaN for non-paved/void
  /** Bit 0: a barrier at key k * 2, bit 1: at k * 2 + 1. Asked before the map: a lawn's every sample asks four times. */
  let barred: Uint8Array | null = null;
  if (edgeN > 0) {
    const edgeOf = new Int32Array(greenN * 2).fill(-1), edgeKey = new Int32Array(edgeN);
    let ei = 0;
    for (let k = 0; k < own.length; k++) {
      const g = piece[k] - 1; if (g < 0) continue;
      const i = k % w;
      if (i < w - 1 && own[k + 1] === 3 && Math.abs(top[k + 1] - top[k]) <= SAME_LEVEL_M) { edgeOf[g * 2] = ei; edgeKey[ei++] = k * 2; }
      if (k + w < own.length && own[k + w] === 3 && Math.abs(top[k + w] - top[k]) <= SAME_LEVEL_M) { edgeOf[g * 2 + 1] = ei; edgeKey[ei++] = k * 2 + 1; }
    }
    // The samples with such an edge, by blocks of 8 × 8: a row steps over a block without any (most of a town cell, and
    // nearly all of a large triangle's box).
    const bw = (w + 7) >> 3, some = new Uint8Array(bw * ((h + 7) >> 3));
    for (let k = 0; k < piece.length; k++) if (piece[k]) some[(((k / w) | 0) >> 3) * bw + ((k % w) >> 3)] = 1;
    const eTop = new Float32Array(edgeN * 3).fill(-Infinity), eOwn = new Uint8Array(edgeN * 3);
    const subT = [0.25, 0.5, 0.75];
    for (const name of layerOrder) {
      const m = layers[name]; if (!m) continue;
      const p = m.positions, ix = m.indices, kind = BED_LAYERS.includes(name) ? 3 : PAVED.has(name) ? 2 : 1, tie = kind === 2 && name !== 'land' ? TIE_M : 0;
      for (let t = 0; t < ix.length; t += 3) {
        const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
        const ax = p[a], ay = p[a + 1], az = p[a + 2], bx = p[b], by = p[b + 1], bz = p[b + 2], cx = p[c], cy = p[c + 1], cz = p[c + 2];
        const det = (by - cy) * (ax - cx) + (cx - bx) * (ay - cy);
        if (!(Math.abs(det) > 1e-9)) continue;
        const minX = Math.min(ax, bx, cx), maxX = Math.max(ax, bx, cx), minY = Math.min(ay, by, cy), maxY = Math.max(ay, by, cy);
        const hj0 = Math.max(0, Math.ceil((minY - y0) / R - 0.5)), hj1 = Math.min(h - 1, Math.floor((maxY - y0) / R - 0.5));
        const hi0 = Math.max(0, Math.floor((minX - x0) / R - 1.5)), hi1 = Math.min(w - 2, Math.ceil((maxX - x0) / R - 0.5));
        for (let j = hj0; j <= hj1; j++) {
          const y = y0 + (j + 0.5) * R, row = j * w;
          for (let i = hi0; i <= hi1; i++) {
            if (!some[(j >> 3) * bw + (i >> 3)]) { i |= 7; continue; }
            const g = piece[row + i] - 1; if (g < 0) continue;
            const e = edgeOf[g * 2]; if (e < 0) continue;
            for (let s = 0; s < 3; s++) {
              const x = x0 + (i + 0.5 + subT[s]) * R;
              const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
              if (u >= 0 && v >= 0 && u + v <= 1) {
                const z = u * az + v * bz + (1 - u - v) * cz, idx = e * 3 + s;
                if (z > eTop[idx] - tie) { if (z > eTop[idx]) eTop[idx] = z; eOwn[idx] = kind; }
              }
            }
          }
        }
        const vj0 = Math.max(0, Math.floor((minY - y0) / R - 1.5)), vj1 = Math.min(h - 2, Math.ceil((maxY - y0) / R - 0.5));
        const vi0 = Math.max(0, Math.ceil((minX - x0) / R - 0.5)), vi1 = Math.min(w - 1, Math.floor((maxX - x0) / R - 0.5));
        for (let j = vj0; j <= vj1; j++) {
          const row = j * w;
          for (let i = vi0; i <= vi1; i++) {
            if (!some[(j >> 3) * bw + (i >> 3)]) { i |= 7; continue; }
            const g = piece[row + i] - 1; if (g < 0) continue;
            const e = edgeOf[g * 2 + 1]; if (e < 0) continue;
            const x = x0 + (i + 0.5) * R;
            for (let s = 0; s < 3; s++) {
              const y = y0 + (j + 0.5 + subT[s]) * R;
              const u = ((by - cy) * (x - cx) + (cx - bx) * (y - cy)) / det, v = ((cy - ay) * (x - cx) + (ax - cx) * (y - cy)) / det;
              if (u >= 0 && v >= 0 && u + v <= 1) {
                const z = u * az + v * bz + (1 - u - v) * cz, idx = e * 3 + s;
                if (z > eTop[idx] - tie) { if (z > eTop[idx]) eTop[idx] = z; eOwn[idx] = kind; }
              }
            }
          }
        }
      }
    }
    barred = new Uint8Array(own.length);
    for (let e = 0; e < edgeN; e++) {
      let blocked = false, maxPaved = -Infinity;
      for (let s = 0; s < 3; s++) {
        const o = eOwn[e * 3 + s];
        if (o !== 3) { blocked = true; if (o === 2 && eTop[e * 3 + s] > maxPaved) maxPaved = eTop[e * 3 + s]; }
      }
      if (blocked) { bar.set(edgeKey[e], maxPaved > -Infinity ? maxPaved : NaN); barred[edgeKey[e] >> 1] |= 1 << (edgeKey[e] & 1); }
    }
    piece.fill(0);
  }
  const edgeBar = (k: number, d: number): number | undefined => {
    if (!barred) return undefined;
    const at = d < 0 ? k + d : k, bit = d === 1 || d === -1 ? 0 : 1;
    return barred[at] & (1 << bit) ? bar.get(at * 2 + bit) : undefined;
  };
  // The pieces: green samples joined where they stand level and are not separated by a sub-cell barrier.
  const lifts = [0], minN = BED_MIN_M2 / (R * R), maxN = BED_MAX_M2 / (R * R), steps = [1, -1, w, -w];
  let beds = 0;
  const evalLift = (n: number, border: number, drops: number[]) => {
    if (n > maxN || n < minN || !drops.length || drops.length < BED_ENCLOSED * border) return 0;
    drops.sort((a, b) => a - b);
    const high = drops.filter(d => d > BED_MIN_STEP_M && d <= BED_MAX_STEP_M);
    return high.length >= BED_HIGH * border ? Math.min(high[high.length >> 1] - BED_UNDER_M, high[Math.floor(high.length / 10)] - TIE_M) : 0;
  };
  let isCore: Uint8Array | null = null, subOf: Int32Array | null = null;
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
        if (own[n] === 3 && Math.abs(dz) <= SAME_LEVEL_M) {
          const bz = edgeBar(k, d);
          if (bz === undefined) { if (!piece[n]) { piece[n] = id; list.push(n); } continue; }
          border++;
          if (!Number.isNaN(bz)) drops.push(bz - top[k]);
          continue;
        }
        border++;
        if (own[n] === 2) drops.push(dz); // green at another level (the next step of a bank) is open border
      }
    }
    const lift = evalLift(list.length, border, drops);
    if (lift > 0) beds++;
    lifts.push(lift);
    // If the piece stayed low, try splitting it at narrow necks (<= 2 samples wide): erode to interior cores, regrow by 1,
    // and collect narrow appendages separately so a small sunk bed attached to a large level lawn lifts without lifting the lawn.
    if (lift === 0 && list.length >= minN * 2) {
      const open = (k: number, d: number) => {
        const i = k % w, n = k + d;
        return !(n < 0 || n >= own.length || (d === 1 && i === w - 1) || (d === -1 && i === 0)) && piece[n] === id && Math.abs(top[n] - top[k]) <= SAME_LEVEL_M && edgeBar(k, d) === undefined;
      };
      // Sample-sized arrays shared by the pieces, cleared after each: a park's piece holds 100,000 samples.
      const core = isCore ??= new Uint8Array(own.length), sub = subOf ??= new Int32Array(own.length), coreSize = [0], cores: number[] = [];
      for (const k of list) if (open(k, 1) && open(k, -1) && open(k, w) && open(k, -w)) { core[k] = 1; cores.push(k); }
      let subCount = 0;
      for (const k of cores) {
        if (sub[k]) continue;
        const sid = ++subCount, q = [k];
        sub[k] = sid;
        for (let qi = 0; qi < q.length; qi++) {
          const c = q[qi];
          for (const d of steps) if (core[c + d] && !sub[c + d] && open(c, d)) { sub[c + d] = sid; q.push(c + d); }
        }
        coreSize.push(q.length);
      }
      // 1-step dilation from cores (4-neighbors, plus corners 8-adjacent to a core through two open steps; ties go to the largest core).
      const dilated: [number, number][] = [];
      for (const k of list) {
        if (core[k]) continue;
        let best = 0, bestSz = -1;
        for (const d of steps) {
          if (!open(k, d)) continue;
          const sid = core[k + d] ? sub[k + d] : 0;
          if (sid && coreSize[sid] > bestSz) { bestSz = coreSize[sid]; best = sid; }
        }
        if (!best) {
          for (const dx of [1, -1]) for (const dy of [w, -w]) {
            if (!((open(k, dx) && open(k + dx, dy)) || (open(k, dy) && open(k + dy, dx)))) continue;
            const c = k + dx + dy, sid = core[c] ? sub[c] : 0;
            if (sid && coreSize[sid] > bestSz) { bestSz = coreSize[sid]; best = sid; }
          }
        }
        if (best) dilated.push([k, best]);
      }
      for (const [k, sid] of dilated) sub[k] = sid;
      // Remaining narrow appendages (width <= 2 samples) form their own sub-pieces.
      for (const k of list) {
        if (sub[k]) continue;
        const sid = ++subCount, q = [k];
        sub[k] = sid;
        for (let qi = 0; qi < q.length; qi++) {
          const c = q[qi];
          for (const d of steps) if (!sub[c + d] && open(c, d)) { sub[c + d] = sid; q.push(c + d); }
        }
      }
      if (subCount > 1) {
        const groups: number[][] = Array.from({ length: subCount + 1 }, () => []);
        for (const k of list) groups[sub[k]].push(k);
        for (let sid = 1; sid <= subCount; sid++) {
          const g = groups[sid];
          if (g.length < minN || g.length > maxN) continue;
          let sb = 0;
          const sd: number[] = [];
          for (const k of g) {
            const i = k % w;
            for (const d of steps) {
              const n = k + d;
              if (n < 0 || n >= own.length || (d === 1 && i === w - 1) || (d === -1 && i === 0)) { sb++; continue; }
              const dz = top[n] - top[k];
              if (own[n] === 3 && Math.abs(dz) <= SAME_LEVEL_M) {
                const bz = edgeBar(k, d);
                if (bz === undefined) { if (piece[n] === id && sub[n] === sid) continue; sb++; continue; }
                sb++;
                if (!Number.isNaN(bz)) sd.push(bz - top[k]);
                continue;
              }
              sb++;
              if (own[n] === 2) sd.push(dz);
            }
          }
          const sl = evalLift(g.length, sb, sd);
          if (sl > 0) {
            const nid = lifts.length;
            for (const k of g) piece[k] = nid;
            lifts.push(sl);
            beds++;
          }
        }
      }
      for (const k of list) { core[k] = 0; sub[k] = 0; }
    }
  }
  if (!beds) return { beds, from };
  for (const name of BED_LAYERS) {
    if (!layers[name]?.indices.length) continue;
    const m = layers[name] = onHeap(layers[name]!), p = m.positions, uv = m.uvs, col = m.colors, ix = m.indices, uses = new Uint8Array(p.length / 3);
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
