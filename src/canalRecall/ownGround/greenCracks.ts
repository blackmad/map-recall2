// Narrow grooves between two greens closed (lane weird-ground-20261225, David on the Rietzangerweg car park: "still weird
// ground"). The survey's verges, the open ground and the OSM greens are cut from different maps, so two that meet on the
// ground lie up to half a metre apart in the drawing. In that slit showed whatever lies below: the sky, until the seam
// skirts gave each side a face, and then a ditch 20 cm deep straight through the lawn, because the grass laid under the
// greens (greenStrips.ts) is sunk 15 cm so that it never lies in one plane with them.
//
// Each border edge of a green looks straight out of its own piece. Where the border of another green stands opposite within
// CRACK_MAX_M, at nearly its height, and only lower ground or nothing lies between, the edge is given a strip of its own
// material to the middle of the slit, at the mean of the two heights; the other side comes to meet it. A path, a kerb or
// water in between is no slit and stays. Runs after the green beds are lifted and before the seam skirts, which then find
// nothing left to close there. Default on, off: `greenCracks: false` (the checks' before). Pure, Node or worker.

import { onHeap, type MeshArrays } from './drape.js';
import type { GroundLayer } from './groundCell.js';
import { SURFACE_LAYERS } from './groundAudit.js';
import { BED_LAYERS } from './greenBeds.js';

/** The widest slit closed, and the narrowest measured, metres. */
export const CRACK_MAX_M = 0.8, CRACK_MIN_M = 0.03;
/** Two sides further apart in height are a step of the land, not one lawn. */
export const CRACK_MAX_DZ_M = 0.3;
/** What lies in the middle of the slit is lower than the strip there by this, or there is nothing to see. Measured from the strip, not from the lower side: on a slope the ground in the slit climbs with it. */
export const CRACK_DEPTH_M = 0.04;
/** Grass this far under the land is laid there to be covered. */
const SUNK_M = 0.08;
/** An edge is walked in pieces this long. */
const PIECE_M = 0.5;
/** The sides face each other: the cosine between their outward normals is under this. */
const FACING = -0.5;
const BIN_M = 2;

type Layers = Partial<Record<GroundLayer, MeshArrays>>;
export interface CrackStats { /** Metres of border that got a strip (each side counts its own). */ m: number; m2: number; /** Per layer that got strips: the triangle each new one belongs to, in the order they were added. */ from: Map<GroundLayer, number[]> }

/** Buckets a box claims, as numbers. */
const binKey = (i: number, j: number) => (i + 32768) * 65536 + (j + 32768);

/** `ground`: the land's own height; a grass edge SUNK_M under it at both ends is a strip's part laid under the greens (greenStrips.ts), no border. */
export function closeGreenCracks(layers: Layers, ground: (x: number, y: number) => number): CrackStats {
  const stats: CrackStats = { m: 0, m2: 0, from: new Map() };
  // The greens' border edges, each with its piece on the left: ax, ay, az, bx, by, bz, outward normal.
  const edges: number[] = [], owner: GroundLayer[] = [], tris: number[] = [], bins = new Map<number, number[]>();
  for (const layer of BED_LAYERS) {
    const m = layers[layer]; if (!m?.indices.length) continue;
    const p = m.positions, ix = m.indices, ids = new Map<string, number>(), canon = new Int32Array(p.length / 3);
    for (let v = 0; v < canon.length; v++) { const k = `${Math.round(p[v * 3] * 100)},${Math.round(p[v * 3 + 1] * 100)}`; let id = ids.get(k); if (id === undefined) ids.set(k, id = ids.size); canon[v] = id; }
    const n = ids.size, seen = new Map<number, number>(), key = (a: number, b: number) => (a < b ? a * n + b : b * n + a);
    for (let t = 0; t < ix.length; t++) { const a = canon[ix[t]], b = canon[ix[t % 3 === 2 ? t - 2 : t + 1]], k = key(a, b); seen.set(k, (seen.get(k) ?? 0) + 1); }
    for (let t = 0; t < ix.length; t += 3) {
      const [i, j, k] = [ix[t] * 3, ix[t + 1] * 3, ix[t + 2] * 3], area = (p[j] - p[i]) * (p[k + 1] - p[i + 1]) - (p[j + 1] - p[i + 1]) * (p[k] - p[i]);
      if (Math.abs(area) < 1e-9) continue;
      const tri = area > 0 ? [ix[t], ix[t + 1], ix[t + 2]] : [ix[t], ix[t + 2], ix[t + 1]];
      for (let e = 0; e < 3; e++) {
        const u = tri[e], v = tri[(e + 1) % 3];
        if (canon[u] === canon[v] || seen.get(key(canon[u], canon[v])) !== 1) continue;
        const ax = p[u * 3], ay = p[u * 3 + 1], bx = p[v * 3], by = p[v * 3 + 1], len = Math.hypot(bx - ax, by - ay);
        if (len < 0.05 || len > 200) continue;
        if (p[u * 3 + 2] < ground(ax, ay) - SUNK_M && p[v * 3 + 2] < ground(bx, by) - SUNK_M) continue;
        const at = owner.length;
        owner.push(layer); tris.push(t / 3);
        edges.push(ax, ay, p[u * 3 + 2], bx, by, p[v * 3 + 2], (by - ay) / len, (ax - bx) / len);
        let last = NaN;
        for (let s = 0, parts = Math.ceil(len / (BIN_M / 2)); s <= parts; s++) {
          const q = binKey(Math.floor((ax + (bx - ax) * s / parts) / BIN_M), Math.floor((ay + (by - ay) * s / parts) / BIN_M));
          if (q === last) continue;
          last = q;
          const list = bins.get(q); if (!list) bins.set(q, [at]); else if (list[list.length - 1] !== at) list.push(at);
        }
      }
    }
  }
  if (!owner.length) return stats;

  /** The nearest border facing (x, y) along (nx, ny), and its height there. */
  const across = (self: number, x: number, y: number, nx: number, ny: number): { d: number; z: number } | null => {
    let best: { d: number; z: number } | null = null;
    const i0 = Math.floor((Math.min(x, x + nx * CRACK_MAX_M) - BIN_M / 2) / BIN_M), i1 = Math.floor((Math.max(x, x + nx * CRACK_MAX_M) + BIN_M / 2) / BIN_M);
    const j0 = Math.floor((Math.min(y, y + ny * CRACK_MAX_M) - BIN_M / 2) / BIN_M), j1 = Math.floor((Math.max(y, y + ny * CRACK_MAX_M) + BIN_M / 2) / BIN_M);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const o of bins.get(binKey(i, j)) ?? []) {
      if (o === self) continue;
      const e = o * 8;
      if (edges[e + 6] * nx + edges[e + 7] * ny > FACING) continue;
      const ex = edges[e + 3] - edges[e], ey = edges[e + 4] - edges[e + 1], det = nx * -ey + ny * ex;
      if (Math.abs(det) < 1e-9) continue;
      const rx = edges[e] - x, ry = edges[e + 1] - y, d = (rx * -ey + ry * ex) / det, s = (nx * ry - ny * rx) / det;
      if (s < -1e-6 || s > 1 + 1e-6 || d < -0.01 || d > CRACK_MAX_M) continue;
      if (!best || d < best.d) best = { d, z: edges[e + 2] + (edges[e + 5] - edges[e + 2]) * s };
    }
    return best;
  };
  // The slits first: only the ground near one is read for what lies in it.
  interface Side { x: number; y: number; z: number; mx: number; my: number; mz: number; low: number }
  const found: { layer: GroundLayer; tri: number; a: Side; b: Side }[] = [], wanted = new Set<number>();
  for (let o = 0; o < owner.length; o++) {
    const e = o * 8, ax = edges[e], ay = edges[e + 1], az = edges[e + 2], bx = edges[e + 3], by = edges[e + 4], bz = edges[e + 5], nx = edges[e + 6], ny = edges[e + 7], parts = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / PIECE_M));
    const sideAt = (f: number): Side | null => {
      const x = ax + (bx - ax) * f, y = ay + (by - ay) * f, z = az + (bz - az) * f, hit = across(o, x, y, nx, ny);
      if (!hit || hit.d < CRACK_MIN_M || Math.abs(hit.z - z) > CRACK_MAX_DZ_M) return null;
      return { x, y, z, mx: x + nx * hit.d / 2, my: y + ny * hit.d / 2, mz: (z + hit.z) / 2, low: (z + hit.z) / 2 - CRACK_DEPTH_M };
    };
    /** Where the slit ends between `yes` on it and `no` off it. */
    const endOf = (yes: number, no: number): Side | null => { let last = null as Side | null; for (let k = 0; k < 5; k++) { const f = (yes + no) / 2, s = sideAt(f); if (s) { last = s; yes = f; } else no = f; } return last; };
    const add = (a: Side, b: Side) => {
      found.push({ layer: owner[o], tri: tris[o], a, b });
      wanted.add(binKey(Math.floor((a.mx + b.mx) / 2 / BIN_M), Math.floor((a.my + b.my) / 2 / BIN_M)));
    };
    let before: Side | null = null;
    for (let s = 0; s <= parts; s++) {
      const side = sideAt(s / parts);
      if (side && before) add(before, side);
      else if (side && s) { const from = endOf(s / parts, (s - 1) / parts); if (from) add(from, side); }
      else if (before) { const to = endOf((s - 1) / parts, s / parts); if (to) add(before, to); }
      before = side;
    }
  }
  if (!found.length) return stats;

  const under = new Map<number, number[]>(), names = [...new Set<GroundLayer>([...SURFACE_LAYERS, ...BED_LAYERS, 'kerb', 'water', 'pond', 'deckTop'])], green = new Set<GroundLayer>([...BED_LAYERS, 'land']);
  names.forEach((name, l) => {
    const m = layers[name]; if (!m) return;
    const p = m.positions, ix = m.indices;
    for (let t = 0; t < ix.length; t += 3) {
      const a = ix[t] * 3, b = ix[t + 1] * 3, c = ix[t + 2] * 3;
      const i0 = Math.floor(Math.min(p[a], p[b], p[c]) / BIN_M), i1 = Math.floor(Math.max(p[a], p[b], p[c]) / BIN_M), j0 = Math.floor(Math.min(p[a + 1], p[b + 1], p[c + 1]) / BIN_M), j1 = Math.floor(Math.max(p[a + 1], p[b + 1], p[c + 1]) / BIN_M);
      for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) { const k = binKey(i, j); if (!wanted.has(k)) continue; const list = under.get(k); if (list) list.push(l, t); else under.set(k, [l, t]); }
    }
  });
  /** Is there only lower grass or bare land at (x, y), or nothing? */
  const open = (x: number, y: number, low: number): boolean => {
    const list = under.get(binKey(Math.floor(x / BIN_M), Math.floor(y / BIN_M))) ?? [];
    let top = -Infinity, soft = true;
    for (let q = 0; q < list.length; q += 2) {
      const m = layers[names[list[q]]]!, p = m.positions, a = m.indices[list[q + 1]] * 3, b = m.indices[list[q + 1] + 1] * 3, c = m.indices[list[q + 1] + 2] * 3;
      const det = (p[b + 1] - p[c + 1]) * (p[a] - p[c]) + (p[c] - p[b]) * (p[a + 1] - p[c + 1]);
      if (Math.abs(det) < 1e-9) continue;
      const u = ((p[b + 1] - p[c + 1]) * (x - p[c]) + (p[c] - p[b]) * (y - p[c + 1])) / det, v = ((p[c + 1] - p[a + 1]) * (x - p[c]) + (p[a] - p[c]) * (y - p[c + 1])) / det;
      if (u < 0 || v < 0 || u + v > 1) continue;
      const z = u * p[a + 2] + v * p[b + 2] + (1 - u - v) * p[c + 2];
      if (z > top) { top = z; soft = green.has(names[list[q]]); }
    }
    return soft && top <= low;
  };
  for (const { layer, tri, a, b } of found) {
    if (!open((a.mx + b.mx) / 2, (a.my + b.my) / 2, Math.min(a.low, b.low))) continue;
    let from = stats.from.get(layer);
    if (!from) { stats.from.set(layer, from = []); layers[layer] = onHeap(layers[layer]!); }
    from.push(tri, tri);
    const m = layers[layer]!, n = m.positions.length / 3;
    for (const [x, y, z] of [[a.x, a.y, a.z], [b.x, b.y, b.z], [b.mx, b.my, b.mz], [a.mx, a.my, a.mz]]) { m.positions.push(x, y, z); m.uvs.push(x, y); if (m.colors) m.colors.push(1, 1, 1); }
    // The piece lies left of a → b, the slit right of it.
    m.indices.push(n, n + 3, n + 2, n, n + 2, n + 1);
    stats.m += Math.hypot(b.x - a.x, b.y - a.y);
    stats.m2 += Math.abs((b.mx - a.x) * (a.my - b.y) - (b.my - a.y) * (a.mx - b.x)) / 2;
  }
  return stats;
}
