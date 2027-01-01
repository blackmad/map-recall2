// The pillars under road viaducts (pure): the survey's own outlines (BGT overbruggingsdeel `pijler`, viaduct-pillars-v1), each
// raised from the ground to the underside of the deck that is drawn over it.
//
// A viaduct over streets is drawn as a slab with nothing under it (decks.ts `slabOnly`): a guessed row of piers stood in the
// streets below. The survey says where each pillar stands, so none is guessed. The underside is read from the deck's mesh, not
// computed again: a pillar with no drawn deck over it (a deck the game draws narrower, or not at all) is left out, and one can
// neither end in the air nor come through the road.
import earcut from 'earcut';
import { emptyMesh, vertex, type MeshArrays } from './drape.js';
import type { Vec2 } from './surface.js';

/** `g`: each pillar's outline, open, lng and lat by turns in 1e-7 degrees: the first corner, then each corner from the one before. */
export interface ViaductPillarsExtract { version: 1; source: string; licence: string; fetched: string; g: number[][] }
export interface PlacedPillar { ring: Vec2[]; centre: Vec2; bbox: [number, number, number, number] }

/** Outlines keep their shape to within this, metres. */
export const PILLAR_SIMPLIFY_M = 0.07;
/** Lower than this under the deck there is no room to see a pillar, metres. */
export const PILLAR_MIN_M = 1;
/** A pillar goes this far into the ground and into the deck, metres: no light between them. */
export const PILLAR_FOOT_M = 0.4, PILLAR_HEAD_M = 0.04;
/** A way on the ground that comes this near a pillar runs through it (a path the map draws along the row, or through a wall of a pillar), metres. */
export const PILLAR_WAY_M = 0.7;
/** Smooth concrete, a shade lighter than the deck's dark underside. */
export const PILLAR_COLOUR: [number, number, number] = [0.60, 0.58, 0.54];

const area2 = (r: readonly Vec2[]): number => { let s = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) s += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return s / 2; };

/** An outline (lng/lat by turns) as the extract stores it, and back. */
export const packOutline = (flat: readonly number[]): number[] => { const n = flat.map(v => Math.round(v * 1e7)); return n.map((v, i) => (i < 2 ? v : v - n[i - 2])); };
export const unpackOutline = (packed: readonly number[]): number[] => { const n: number[] = []; packed.forEach((v, i) => n.push(i < 2 ? v : n[i - 2] + v)); return n.map(v => v / 1e7); };

/** Outlines (lng/lat by turns) in the game frame (`project`: lng/lat to local metres), counter-clockwise. */
export function placePillars(g: readonly (readonly number[])[], project: (p: Vec2) => Vec2): PlacedPillar[] {
  const out: PlacedPillar[] = [];
  for (const flat of g) {
    const ring: Vec2[] = [];
    for (let i = 0; i + 1 < flat.length; i += 2) ring.push(project([flat[i], flat[i + 1]]));
    if (ring.length < 3) continue;
    if (area2(ring) < 0) ring.reverse();
    out.push(pillarOf(ring));
  }
  return out;
}

/** A pillar from its placed outline. */
export function pillarOf(ring: Vec2[]): PlacedPillar {
  const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]), bbox: PlacedPillar['bbox'] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
  return { ring, centre: [(bbox[0] + bbox[2]) / 2, (bbox[1] + bbox[3]) / 2], bbox };
}

const toSegment = (p: Vec2, a: Vec2, b: Vec2): number => {
  const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / (dx * dx + dy * dy || 1)));
  return Math.hypot(a[0] + t * dx - p[0], a[1] + t * dy - p[1]);
};
const turn = (a: Vec2, b: Vec2, c: Vec2): number => (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);

/** Whether one of the lines runs through a pillar, or within PILLAR_WAY_M of it: its whole outline, for a pillar can be a wall of 6 m. */
export function inWay(lines: readonly (readonly Vec2[])[], pillar: PlacedPillar): boolean {
  const { ring, bbox: [x0, y0, x1, y1] } = pillar, m = PILLAR_WAY_M;
  return lines.some(l => l.some((b, i) => {
    if (!i) return false;
    const a = l[i - 1];
    if (Math.max(a[0], b[0]) < x0 - m || Math.min(a[0], b[0]) > x1 + m || Math.max(a[1], b[1]) < y0 - m || Math.min(a[1], b[1]) > y1 + m) return false;
    return ring.some((q, k) => {
      const r = ring[(k + 1) % ring.length];
      return (turn(a, b, q) * turn(a, b, r) < 0 && turn(q, r, a) * turn(q, r, b) < 0) || toSegment(q, a, b) < m || toSegment(a, q, r) < m || toSegment(b, q, r) < m;
    }) || ring.every((q, k) => turn(q, ring[(k + 1) % ring.length], a) > 0);
  }));
}

/** The undersides drawn over a point, lowest first: the heights of the faces of `m` that look down. */
export function undersides(m: MeshArrays): (x: number, y: number) => number[] {
  const p = m.positions, t: number[] = [];
  for (let i = 0; i < m.indices.length; i += 3) {
    const a = 3 * m.indices[i], b = 3 * m.indices[i + 1], c = 3 * m.indices[i + 2];
    // Looks down: clockwise from above, and wide enough there not to be a wall.
    if ((p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1]) < -1e-3) t.push(a, b, c);
  }
  return (x, y) => {
    const out: number[] = [];
    for (let i = 0; i < t.length; i += 3) {
      const a = t[i], b = t[i + 1], c = t[i + 2], d = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (p[b + 1] - p[a + 1]);
      const u = ((x - p[a]) * (p[c + 1] - p[a + 1]) - (p[c] - p[a]) * (y - p[a + 1])) / d, v = ((p[b] - p[a]) * (y - p[a + 1]) - (x - p[a]) * (p[b + 1] - p[a + 1])) / d;
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) out.push(p[a + 2] + u * (p[b + 2] - p[a + 2]) + v * (p[c + 2] - p[a + 2]));
    }
    return out.sort((q, r) => q - r);
  };
}

/**
 * The pillars that carry a deck, as one mesh, and which they are. `under`: the undersides over a point (undersides). `keep` leaves
 * out what stands where it may not (in the water of a bridge that has piers of its own). Of two decks one over the other the lower one ends the pillar.
 */
export function pillarMesh(pillars: readonly PlacedPillar[], under: (x: number, y: number) => number[], ground: (x: number, y: number) => number, keep: (p: PlacedPillar) => boolean = () => true): { mesh: MeshArrays; drawn: PlacedPillar[] } {
  const mesh = emptyMesh(true), drawn: PlacedPillar[] = [];
  for (const p of pillars) {
    const foot = Math.min(...p.ring.map(q => ground(q[0], q[1])), ground(p.centre[0], p.centre[1]));
    const above = (x: number, y: number) => under(x, y).find(z => z > foot + PILLAR_MIN_M);
    const mid = above(p.centre[0], p.centre[1]);
    if (mid === undefined || !Number.isFinite(foot) || !keep(p)) continue;
    const tops = p.ring.map(q => { const z = above(q[0], q[1]); return z === undefined || Math.abs(z - mid) > 0.6 ? mid : z; });
    const bare = p.ring.some(q => above(q[0], q[1]) === undefined);
    const n = p.ring.length;
    for (let i = 0; i < n; i++) {
      const j = (i + 1) % n, [ax, ay] = p.ring[i], [bx, by] = p.ring[j];
      const a = vertex(mesh, ax, ay, foot - PILLAR_FOOT_M, PILLAR_COLOUR), b = vertex(mesh, bx, by, foot - PILLAR_FOOT_M, PILLAR_COLOUR);
      const c = vertex(mesh, bx, by, tops[j] + PILLAR_HEAD_M, PILLAR_COLOUR), d = vertex(mesh, ax, ay, tops[i] + PILLAR_HEAD_M, PILLAR_COLOUR);
      mesh.indices.push(a, b, c, a, c, d);
    }
    if (bare) { // Part of it stands out past the deck: its head shows from above.
      const k = p.ring.map((q, i) => vertex(mesh, q[0], q[1], tops[i] + PILLAR_HEAD_M, PILLAR_COLOUR));
      const cap = earcut(p.ring.flat());
      for (let i = 0; i < cap.length; i += 3) {
        const [a, b, c] = [cap[i], cap[i + 1], cap[i + 2]], up = area2([p.ring[a], p.ring[b], p.ring[c]]) > 0;
        mesh.indices.push(k[a], k[up ? b : c], k[up ? c : b]);
      }
    }
    drawn.push(p);
  }
  return { mesh, drawn };
}
