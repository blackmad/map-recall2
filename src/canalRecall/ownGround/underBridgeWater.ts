/**
 * The canal under a bridge (lane canals, 2026-12-23). The extract's water polygons stop at a wide bridge's faces (the
 * city's map draws the bridge there, not the water), so each side ended in a shore drawn across the canal. The quay walls
 * already leave those out (decks.ts quayUnderDeck); the water did not go on, and from a boat the sky showed through under
 * the deck (BRU0047 at the Herengracht, 52.3689, 4.8847). This carries the water from one face to the other, with a wall
 * along each side.
 */
import { densify, emptyMesh, vertex, type MeshArrays } from './drape.js';
import type { Vec2 } from './surface.js';
import { rasterInside, segmentDistances, type WaterGeometry, type WaterMask } from './water.js';

type Test = (x: number, y: number) => boolean;
export interface UnderBridge {
  water: MeshArrays;
  /** The banks along the carried water, as shores (water on the left), one per side. */
  shores: Vec2[][]; shoreLevels: number[];
  /** The carried water's outlines: one bank, the far face, the other bank, the near face (cutLandUnderBridges). */
  rings: Vec2[][];
}

/** A shore piece this long is tested as one: as short as quayWallMesh cuts any, so both ask about the same pieces. */
const PIECE_M = 0.5;
/** The land's edge lies this far behind the bank's wall, m. */
const BEHIND_M = 0.1;
/** The carried water reaches this far into the water at both ends, so no seam shows. */
const LAP_M = 0.3;

/**
 * The shores with a point every half metre under a deck: whether a piece is a bank or lies across the canal is asked at its
 * middle, and an 8 m piece that is half of each left a slit of sky beside the bridge.
 */
export function finerUnderDecks(shores: readonly Vec2[][], under: Test): Vec2[][] {
  return shores.map(line => {
    const out: Vec2[] = line.length ? [line[0]] : [];
    for (let i = 0; i + 1 < line.length; i++) {
      const [ax, ay] = line[i], b = line[i + 1], n = Math.ceil(Math.hypot(b[0] - ax, b[1] - ay) / PIECE_M);
      const cut = Array.from({ length: Math.max(0, n - 1) }, (_, k): Vec2 => [ax + (b[0] - ax) * (k + 1) / n, ay + (b[1] - ay) * (k + 1) / n]);
      const near = [line[i], ...cut, b].map(p => under(p[0], p[1]));
      cut.forEach((p, k) => { if (near[k] || near[k + 1] || near[k + 2]) out.push(p); });
      out.push(b);
    }
    return out;
  });
}

/**
 * `isAcross(x, y, nx, ny)`: the shore piece at (x, y) lies across a canal that goes on inland (nx, ny) under the deck;
 * `overWater`: the polygons' own water. `maxM` bounds how far the water is followed.
 */
export function carryUnderBridges(geo: Pick<WaterGeometry, 'shores' | 'shoreLevels'>, isAcross: (x: number, y: number, nx: number, ny: number) => boolean, overWater: Test, defaultZ: number, maxM: number): UnderBridge {
  const water = emptyMesh(), shores: Vec2[][] = [], shoreLevels: number[] = [], done: Vec2[][] = [];
  const reach = (p: Vec2, nx: number, ny: number): number => {
    for (let d = 1.5; d <= maxM; d += 0.5) if (overWater(p[0] + nx * d, p[1] + ny * d)) return d;
    return 0;
  };
  geo.shores.forEach((line, li) => {
    const z = geo.shoreLevels?.[li] ?? defaultZ, pts = densify(line, PIECE_M);
    let run: Vec2[] = [];
    const close = () => {
      const r = run; run = [];
      if (r.length < 2) return;
      // One direction for the whole run: a shore's rounded corners would fan the water out.
      const a = r[0], b = r[r.length - 1], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
      if (len < 0.05) return;
      const tx = (b[0] - a[0]) / len, ty = (b[1] - a[1]) / len, nx = ty, ny = -tx;
      const far = r.map(p => reach(p, nx, ny)), known = far.filter(d => d > 0).sort((p, q) => p - q);
      if (!known.length) return;
      const typical = known[known.length >> 1], depth = far.map(d => (d > 0 && d < typical * 1.5 ? d : typical));
      // The other face's shore finds the same water from its side.
      const m = r.length >> 1, mx = r[m][0] + nx * depth[m] / 2, my = r[m][1] + ny * depth[m] / 2;
      if (done.some(q => within(q, mx, my))) return;
      const base = water.positions.length / 3;
      r.forEach((p, i) => {
        vertex(water, p[0] - nx * LAP_M, p[1] - ny * LAP_M, z);
        vertex(water, p[0] + nx * (depth[i] + LAP_M), p[1] + ny * (depth[i] + LAP_M), z);
        if (i) { const q = base + 2 * i; water.indices.push(q - 2, q - 1, q + 1, q - 2, q + 1, q); }
      });
      const out = r.map((p, i): Vec2 => [p[0] + nx * depth[i], p[1] + ny * depth[i]]), last = r.length - 1;
      done.push([...r, ...out.slice().reverse()]);
      const dry = (p: Vec2, side: number, d: number) => !overWater(p[0] + tx * side + nx * d / 2, p[1] + ty * side + ny * d / 2);
      if (dry(a, -1, depth[0])) { shores.push([a, out[0]]); shoreLevels.push(z); }
      if (dry(b, 1, depth[last])) { shores.push([out[last], b]); shoreLevels.push(z); }
    };
    for (let i = 0; i + 1 < pts.length; i++) {
      const a = pts[i], b = pts[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], len = Math.hypot(dx, dy);
      if (len < 1e-3) continue;
      if (isAcross((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, dy / len, -dx / len)) { if (!run.length) run.push(a); run.push(b); } else close();
    }
    close();
  });
  return { water, shores, shoreLevels, rings: done };
}

/**
 * The land's cut carried on under the bridges. The mask knows only the extract's polygons, so the land went on under every
 * deck whose canal they stop at, a sheet at quay height across the arches: the pale lines and slabs seen from a boat.
 * Only the banks bound the cut (a ring's edges between its two faces); the faces have water on both sides.
 */
export function cutLandUnderBridges(mask: Pick<WaterMask, 'x0' | 'y0' | 'res' | 'width' | 'height' | 'range' | 'sdf'>, rings: readonly Vec2[][], banks: readonly Vec2[][]): Float32Array {
  const { x0, y0, res, width, height, range } = mask, out = mask.sdf.slice();
  if (!rings.length) return out;
  const wet = rasterInside({ polygons: rings.map(r => [r]), shores: [] }, x0, y0, res, width, height), dist = new Float32Array(width * height).fill(range);
  segmentDistances(dist, banks, false, x0, y0, res, width, height, range);
  // The distance on the land's side too: with only the inside set, the edge drawn between two texels swung up to a texel
  // out into the opening, scallops of land in front of the abutment.
  for (let k = 0; k < out.length; k++) if (wet[k] || dist[k] < range) out[k] = Math.min(out[k], (wet[k] ? -dist[k] : dist[k]) - BEHIND_M);
  return out;
}

function within(ring: readonly Vec2[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[j];
    if ((ay > y) !== (by > y) && x < (bx - ax) * (y - ay) / (by - ay) + ax) c = !c;
  }
  return c;
}
