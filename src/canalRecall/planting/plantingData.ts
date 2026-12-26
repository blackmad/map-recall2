/**
 * What is planted where: the city's own register of green (objectenopenbareruimte/groenobjecten: 44,000 shrub beds,
 * flower beds and hedges, each with its kind), filled up with the BGT shrubs and hedges of parks-v1 where the register
 * has none (Amstelveen, Diemen, private parks). scripts/planting/build-planting.ts writes planting-v1; this file holds
 * its format and `plantArea`, which stands plants in a bed. The register says a bed's outline and kind and (for most
 * hedges) its height; where each plant stands, and its size within the kind, is a rule.
 *
 * Pure: no THREE, no DOM. Tested in planting.test.ts.
 */
import { DRIFT_M, speciesOf, type Species } from './species.ts';

export type Pt = [number, number];
/**
 * wood: bosplantsoen, the woodland shrub under park trees; shrub: heesters, taller and shorter; cover: low evergreen
 * ground cover; perennial, rose, annual: flower beds; hedge: clipped; grass, prairie, mat: the register's ornamental grasses,
 * prairie planting and ground-covering perennials. New kinds go at the end: the extract stores the index.
 */
export const PLANT_KINDS = ['wood', 'tall', 'shrub', 'cover', 'perennial', 'rose', 'annual', 'hedge', 'grass', 'prairie', 'mat'] as const;
export type PlantKind = (typeof PLANT_KINDS)[number];

export const PLANTING_DIR = 'planting-v1';
/** Side of a planting cell file, metres. */
export const PLANTING_CELL_M = 500;
export const plantingKey = (x: number, y: number): string => `${Math.floor(x / PLANTING_CELL_M)}_${Math.floor(y / PLANTING_CELL_M)}`;
/** One bed: kind index, height in decimetres (0: the register gives none), rings as parks-v1 (decimetre deltas, outer first). */
export type EncodedArea = [kind: number, dm: number, ...rings: number[][]];
export interface PlantingCell { version: 1; key: string; areas: EncodedArea[] }
export interface PlantingIndex { version: 1; cells: string[]; fetched: string; attribution: string; report?: unknown }

export interface PlantArea { kind: PlantKind; /** Metres; 0 unknown. */ height: number; rings: Pt[][]; box: [number, number, number, number]; seed: number }

export function decodeArea(a: EncodedArea): PlantArea {
  const box: PlantArea['box'] = [Infinity, Infinity, -Infinity, -Infinity], rings: Pt[][] = [];
  for (const e of a.slice(2) as number[][]) {
    const r: Pt[] = [];
    for (let i = 0, x = 0, y = 0; i + 1 < e.length; i += 2) {
      x += e[i]; y += e[i + 1]; r.push([x / 10, y / 10]);
      box[0] = Math.min(box[0], x / 10); box[1] = Math.min(box[1], y / 10); box[2] = Math.max(box[2], x / 10); box[3] = Math.max(box[3], y / 10);
    }
    rings.push(r);
  }
  const f = rings[0]?.[0] ?? [0, 0];
  return { kind: PLANT_KINDS[a[0]] ?? 'shrub', height: a[1] / 10, rings, box, seed: hash(Math.round(f[0] * 10), Math.round(f[1] * 10)) };
}

/** Integer hash of two whole numbers, 0..2^32. */
export function hash(a: number, b: number): number {
  let h = Math.imul(a | 0, 0x9e3779b1) ^ Math.imul(b | 0, 0x85ebca77);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return h >>> 0;
}

/** How a kind is planted: distance between plants, plant width, height range (metres; a species has its own, species.ts). */
export const PLANT_SPEC: Record<PlantKind, { every: number; wide: number; h: readonly [number, number] }> = {
  wood: { every: 2.5, wide: 3.1, h: [1.9, 3.3] },
  tall: { every: 1.9, wide: 2.3, h: [1.4, 2.1] },
  shrub: { every: 1.4, wide: 2.1, h: [0.85, 1.35] },
  cover: { every: 1.05, wide: 1.45, h: [0.35, 0.6] },
  perennial: { every: 0.9, wide: 1.2, h: [0.4, 0.8] },
  rose: { every: 0.9, wide: 1.1, h: [0.6, 0.95] },
  annual: { every: 0.6, wide: 0.8, h: [0.25, 0.4] },
  hedge: { every: 0.75, wide: 1, h: [0.75, 0.95] }, // the middle of 5,000 measured ones (hedgeHeight.ts)
  grass: { every: 0.8, wide: 1.1, h: [0.4, 1.2] },
  prairie: { every: 0.8, wide: 1.1, h: [0.5, 1.1] },
  mat: { every: 0.85, wide: 1.2, h: [0.2, 0.5] },
};

/**
 * A plant: where, how wide, how high, turned (a hedge piece: along its hedge), `u` its own 0..1 for colour and thinning.
 * `soil`: the patch of bare earth it brings; none under a hedge. Neighbours' patches run together into one bed.
 */
export interface Plant { x: number; y: number; wide: number; high: number; yaw: number; u: number; species: Species; soil: Soil | null }
/** An oval of earth: its middle, how far it reaches along `turn` and across it, metres. */
export interface Soil { x: number; y: number; along: number; across: number; turn: number }
/** The earth stops this far over the edge of its bed. */
export const SOIL_SPILL_M = 0.05;

function insideRings(rings: readonly Pt[][], x: number, y: number): boolean {
  let inside = false;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const a = r[i], b = r[j];
    if (a[1] > y !== b[1] > y && x < ((b[0] - a[0]) * (y - a[1])) / (b[1] - a[1]) + a[0]) inside = !inside;
  }
  return inside;
}
function edgeDistance(rings: readonly Pt[][], x: number, y: number): number {
  let best = Infinity;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const ax = r[j][0], ay = r[j][1], dx = r[i][0] - ax, dy = r[i][1] - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0, ex = ax + t * dx - x, ey = ay + t * dy - y, d = ex * ex + ey * ey;
    if (d < best) best = d;
  }
  return Math.sqrt(best);
}
/** How far the bed runs from (x, y) along the unit direction (nx, ny), to its far edge. */
function reach(rings: readonly Pt[][], x: number, y: number, nx: number, ny: number): number {
  let best = Infinity;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const ax = r[j][0] - x, ay = r[j][1] - y, bx = r[i][0] - x, by = r[i][1] - y;
    const sa = ax * ny - ay * nx, sb = bx * ny - by * nx;
    if (sa > 0 === sb > 0) continue;
    const t = sa / (sa - sb), d = (ax + t * (bx - ax)) * nx + (ay + t * (by - ay)) * ny;
    if (d > 0.02 && d < best) best = d;
  }
  return best;
}

/** The patch of a bed (x, y) lies in: patches about `size` wide with crooked borders, as planters set a species out. */
function driftAt(x: number, y: number, size: number): number {
  const i = Math.floor(x / size), j = Math.floor(y / size); let best = Infinity, id = 0;
  for (let a = i - 1; a <= i + 1; a++) for (let b = j - 1; b <= j + 1; b++) {
    const h = hash(a, b), d = Math.hypot((a + (h & 255) / 255) * size - x, (b + ((h >>> 8) & 255) / 255) * size - y);
    if (d < best) { best = d; id = h >>> 16; }
  }
  return id;
}

/** Shapes that grow into their neighbours until hardly any earth shows, and how much wider than their kind's spacing asks. */
const CLOSING: Partial<Record<string, number>> = { leafy: 1.55, bloom: 1.55, spike: 1.4, tussock: 1.65 };
/** Beds that are closed in every street photo. */
const CLOSED: ReadonlySet<PlantKind> = new Set<PlantKind>(['shrub', 'cover', 'perennial', 'annual', 'mat']);
/** Plants worked out between two yields. */
const STEP = 48;
/**
 * The plants of one bed: a row just inside its edge, so a bed is full to its outline and a strip narrower than the
 * spacing still gets its row, then a loose grid over the rest. No plant reaches more than SPILL_M over the edge. The
 * same bed always gives the same plants. Yields as it goes, for a caller with a time budget.
 */
export const SPILL_M = 0.18;
export function* plantArea(a: PlantArea): Generator<void, Plant[]> {
  const spec = PLANT_SPEC[a.kind], hedge = a.kind === 'hedge', out: Plant[] = [], s = spec.every, near = hedge ? 0.72 * s : 0.7 * s;
  const grid = new Map<number, number[]>(), at = (x: number, y: number) => (Math.floor(x / s) + 0x100000) * 0x200000 + Math.floor(y / s) + 0x100000;
  const free = (x: number, y: number) => {
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (const k of grid.get(at(x + i * s, y + j * s)) ?? []) if (Math.hypot(out[k].x - x, out[k].y - y) < near) return false;
    return true;
  };
  const add = (x: number, y: number, room: number, yaw: number | null, earth?: Soil, squeeze = false) => {
    if (!squeeze && !free(x, y)) return;
    const h = hash(Math.round(x * 100), Math.round(y * 100)), u = (h & 1023) / 1023, v = ((h >>> 10) & 1023) / 1023, w = ((h >>> 20) & 1023) / 1023;
    const drift = DRIFT_M[a.kind], species = speciesOf(a.kind, a.seed, drift ? driftAt(x, y, drift) : a.kind === 'wood' ? h >>> 5 : 0);
    let wide = hedge ? Math.min(1.3, 2 * room + 0.12) : Math.min(spec.wide * (0.85 + 0.3 * v) * (CLOSING[species.model] ?? 1), 2 * (room + SPILL_M));
    if (wide < (hedge ? 0.2 : 0.35)) return;
    if (hedge) wide = Math.max(0.35, wide);
    const known = a.height > 0.2, [low, tall] = hedge ? spec.h : species.h;
    // A plant squeezed by its bed is lower too; a hedge is clipped level along its whole length.
    const high = hedge ? (known ? Math.min(2.6, a.height) : (low + tall) / 2) : known && a.height < 4 ? a.height * (0.85 + 0.3 * u) : (low + (tall - low) * u) * Math.min(1, 0.45 + (0.6 * wide) / spec.wide);
    const cell = at(x, y), list = grid.get(cell);
    if (list) list.push(out.length); else grid.set(cell, [out.length]);
    const far = Math.min(room + SOIL_SPILL_M, s * 1.2), soil = hedge ? null : earth ?? { x, y, along: far, across: far, turn: 0 };
    out.push({ x, y, wide, high, yaw: yaw ?? w * Math.PI * 2, u: ((h >>> 7) & 4095) / 4096, species, soil });
  };
  let n = 0;
  // The longest edges first: a hedge's rows are laid before its square ends, whose pieces then find no room.
  const edges = a.rings.flatMap(r => r.map((p, i) => { const q = r[(i + r.length - 1) % r.length]; return { a: q, b: p, len: Math.hypot(p[0] - q[0], p[1] - q[1]) }; })).sort((p, q) => q.len - p.len);
  for (const { a: [ax, ay], b: [bx, by], len } of edges) {
    const dx = bx - ax, dy = by - ay;
    if (len < 0.25) break;
    const ux = dx / len, uy = dy / len, count = Math.max(1, Math.round(len / s));
    let nx = -uy, ny = ux;
    const mx = ax + dx / 2, my = ay + dy / 2;
    if (!insideRings(a.rings, mx + nx * 0.04, my + ny * 0.04)) { nx = -nx; ny = -ny; if (!insideRings(a.rings, mx + nx * 0.04, my + ny * 0.04)) continue; }
    for (let k = 0; k < count; k++) {
      if (++n % STEP === 0) yield;
      const t = ((k + 0.5) / count) * len, px = ax + ux * t, py = ay + uy * t, deep = reach(a.rings, px, py, nx, ny);
      // A strip's row runs down its middle; in a wider bed the first row stands half a plant in.
      const inset = Math.min(deep / 2, hedge ? 0.5 : spec.wide * 0.42), x = px + nx * inset, y = py + ny * inset;
      if (!insideRings(a.rings, x, y)) continue;
      if (hedge) { add(x, y, inset, Math.atan2(uy, ux)); continue; }
      // The earth of this row runs from the edge to the plants behind it, which stand anywhere up to two spacings in.
      const deepIn = Math.min(deep / 2, 0.8 * s), ex = px + nx * deepIn, ey = py + ny * deepIn, across = edgeDistance(a.rings, ex, ey) + SOIL_SPILL_M;
      const along = Math.max(across, Math.min(0.85 * s, SOIL_SPILL_M + Math.min(t, len - t, reach(a.rings, ex, ey, ux, uy), reach(a.rings, ex, ey, -ux, -uy))));
      add(x, y, edgeDistance(a.rings, x, y), null, insideRings(a.rings, ex, ey) ? { x: ex, y: ey, along, across, turn: Math.atan2(uy, ux) } : undefined);
    }
  }
  const [x0, y0, x1, y1] = a.box;
  if (Math.min(x1 - x0, y1 - y0) > s) for (let gx = Math.floor(x0 / s); gx * s <= x1; gx++) for (let gy = Math.floor(y0 / s); gy * s <= y1; gy++) {
    if (++n % STEP === 0) yield;
    const h = hash(gx, gy), j = hedge ? 0 : 0.55, x = (gx + 0.5 + j * ((h & 255) / 255 - 0.5)) * s, y = (gy + 0.5 + j * (((h >>> 8) & 255) / 255 - 0.5)) * s;
    if (!insideRings(a.rings, x, y)) continue;
    const room = edgeDistance(a.rings, x, y);
    if (room > s * 0.45) add(x, y, room, hedge ? 0 : null);
  }
  // The two leave gaps where they meet: one more plant wherever earth would show.
  if (!hedge && CLOSED.has(a.kind)) for (let gx = Math.floor((2 * x0) / s); gx * s <= 2 * x1; gx++) for (let gy = Math.floor((2 * y0) / s); gy * s <= 2 * y1; gy++) {
    if (++n % STEP === 0) yield;
    const x = ((gx + 0.5) * s) / 2, y = ((gy + 0.5) * s) / 2; let shut = !insideRings(a.rings, x, y);
    for (let i = -1; i <= 1 && !shut; i++) for (let j = -1; j <= 1 && !shut; j++) for (const k of grid.get(at(x + i * s, y + j * s)) ?? []) if (Math.hypot(out[k].x - x, out[k].y - y) < (out[k].species.model === 'tussock' ? 0.3 : 0.4) * out[k].wide) { shut = true; break; }
    if (!shut) { const room = edgeDistance(a.rings, x, y); if (room > 0.15) add(x, y, room, null, undefined, true); }
  }
  return out;
}
