/**
 * Where a bridge meets the quays (thread bridges, David 2026-12-25: "gaps, doesn't look continuous"). The bridge's body
 * comes from its measured profile, the quays from the map's shorelines, and the two never knew of each other:
 *  - the quay wall stopped up to a few metres short of the bridge's face, with the sky in between (BRU0009, 0028, 0038);
 *  - the map's banks, straight under the deck, stood inside the side arches the body opens there.
 * With the body's own feet (bridgeKit.ts KitFeet) the quay runs on to the face, and the canal is as wide as the openings.
 */
import type { KitFeet } from './bridgeKit.js';
import type { MeshArrays } from './drape.js';
import type { Vec2 } from './surface.js';

/** A quay's end is looked for this far from the bridge's face, m; nearer than JOIN_MIN_M they meet. */
export const JOIN_MAX_M = 5, JOIN_MIN_M = 0.05;
/** The openings' water and cut reach this far past the bridge's faces, m: the map's shores lie a little off them. */
const PAST_FACE_M = 0.8;
/** A quay this near the edge of the openings is the abutment's own line, m. */
const EDGE_M = 0.1;

type Drawn = (x: number, y: number, nx: number, ny: number) => boolean;

/** A street this far inside the openings, m, runs along the bank under the bridge: that much is no measuring error. */
const STREET_IN_M = 2;

/**
 * The water under a bridge's openings, one outline a bridge, a little past both faces; and its two banks. None where a street
 * runs along the bank under the bridge (`street`): the openings span it with the canal, and the map's own bank is right
 * (the path under the Haarlemmer Houttuinen, BRU0095).
 */
export function openingRings(feet: readonly KitFeet[], street?: (x: number, y: number) => boolean): { rings: Vec2[][]; banks: Vec2[][] } {
  const rings: Vec2[][] = [], banks: Vec2[][] = [];
  for (const { open } of feet) {
    if (!open) continue;
    const [[l0, l1], [r0, r1]] = open, first = past(l0, r0), last = past(l1, r1);
    if (street && streetInside(open, street)) continue;
    rings.push([first[0], last[0], last[1], first[1]]);
    banks.push(first, last);
  }
  return { rings, banks };
}

function streetInside([[l0, l1], [r0, r1]]: NonNullable<KitFeet['open']>, street: (x: number, y: number) => boolean): boolean {
  const mix = (a: Vec2, b: Vec2, t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (const t of [0.25, 0.5, 0.75]) {
    const a = mix(l0, r0, t), b = mix(l1, r1, t), l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    for (let d = STREET_IN_M; d <= l - STREET_IN_M; d += 0.5) if (street(...mix(a, b, d / l))) return true;
  }
  return false;
}

/** The segment l–r, longer by PAST_FACE_M at both ends. */
function past(l: Vec2, r: Vec2): [Vec2, Vec2] {
  const d = Math.hypot(r[0] - l[0], r[1] - l[1]) || 1, ux = (r[0] - l[0]) / d * PAST_FACE_M, uy = (r[1] - l[1]) / d * PAST_FACE_M;
  return [[l[0] - ux, l[1] - uy], [r[0] + ux, r[1] + uy]];
}

/** Inside one of the rings, and not on its edge. */
export function inOpenings(rings: readonly (readonly Vec2[])[]): (x: number, y: number) => boolean {
  return (x, y) => rings.some(r => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
      const [ax, ay] = r[i], [bx, by] = r[j], dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1;
      if (Math.abs((x - ax) * dy - (y - ay) * dx) / l < EDGE_M) return false;
      if ((ay > y) !== (by > y) && x < dx * (y - ay) / dy + ax) c = !c;
    }
    return c;
  });
}

/**
 * Within JOIN_MAX_M of where a bridge's face ends: a bank buried under a street over the water (wetGroundEdges.ts) keeps its
 * wall there. The street's own edge stops at the bridge, and between the two one saw through to the sky (BRU0028, 0038).
 */
export function nearFeet(feet: readonly KitFeet[]): (x: number, y: number) => boolean {
  const at = feet.flatMap(f => f.face.flat());
  return (x, y) => at.some(q => Math.hypot(q[0] - x, q[1] - y) < JOIN_MAX_M);
}

/** The pieces of the shores that get a wall. */
export function drawnPieces(shores: readonly (readonly Vec2[])[], drawn: Drawn): [Vec2, Vec2][] {
  const out: [Vec2, Vec2][] = [];
  for (const line of shores) for (let i = 0; i + 1 < line.length; i++) {
    const a = line[i], b = line[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (l > 1e-3 && drawn((a[0] + b[0]) / 2, (a[1] + b[1]) / 2, (b[1] - a[1]) / l, -(b[0] - a[0]) / l)) out.push([a, b]);
  }
  return out;
}

/** The point of the walls nearest to `at` within `max` that `ok` takes. */
function nearestOn(walls: readonly (readonly [Vec2, Vec2])[], at: Vec2, max: number, ok?: (dx: number, dy: number, d: number) => boolean): { q: Vec2; d: number } | null {
  let best: { q: Vec2; d: number } | null = null;
  for (const [a, b] of walls) {
    const ex = b[0] - a[0], ey = b[1] - a[1], t = Math.max(0, Math.min(1, ((at[0] - a[0]) * ex + (at[1] - a[1]) * ey) / (ex * ex + ey * ey)));
    const q: Vec2 = [a[0] + ex * t, a[1] + ey * t], dx = q[0] - at[0], dy = q[1] - at[1], d = Math.hypot(dx, dy);
    if (d < (best?.d ?? max) && (!ok || ok(dx, dy, d))) best = { q, d };
  }
  return best;
}

/** How far a street's edge over the water may lie off the quay it goes on as, m. */
const SIDESTEP_M = 2.5;
/** Joins between the ends of `lines` (a street's own edge over the water, wetGroundShores) and the quays they go on as. */
export function sidesteps(lines: readonly (readonly Vec2[])[], walls: readonly (readonly [Vec2, Vec2])[]): Vec2[][] {
  const own = lines.flatMap(l => l.slice(1).map((b, i): [Vec2, Vec2] => [l[i], b]));
  return lines.flatMap(l => ([[l[0], true], [l[l.length - 1], false]] as const).flatMap(([e, first]) => {
    // Another edge goes on from here.
    if (own.some(([a, b]) => (first ? Math.hypot(b[0] - e[0], b[1] - e[1]) : Math.hypot(a[0] - e[0], a[1] - e[1])) < JOIN_MIN_M)) return [];
    const at = nearestOn(walls, e, SIDESTEP_M);
    return at && at.d > JOIN_MIN_M ? [first ? [at.q, e] : [e, at.q]] : [];
  }));
}

/** The shores (water on the left) that carry the quays on to the bridges' faces, one per corner where they stop short. */
export function quayJoins(feet: readonly KitFeet[], walls: readonly (readonly [Vec2, Vec2])[], stands: (x: number, y: number) => boolean): Vec2[][] {
  const out: Vec2[][] = [];
  for (const { face } of feet) for (const side of [0, 1] as const) for (const end of [0, 1] as const) {
    const at = face[side][end], other = face[side][1 - end], l = Math.hypot(at[0] - other[0], at[1] - other[1]) || 1;
    const ux = (at[0] - other[0]) / l, uy = (at[1] - other[1]) / l;
    // Not back under the bridge: that wall is the bank inside.
    const best = nearestOn(walls, at, JOIN_MAX_M, (dx, dy, d) => dx * ux + dy * uy > -0.6 * d - JOIN_MIN_M);
    if (!best || best.d < JOIN_MIN_M || stands((at[0] + best.q[0]) / 2, (at[1] + best.q[1]) / 2)) continue;
    // Water on the left: away from the bridge's middle, the left side's walk goes with the axis, the right side's against it.
    out.push(side === end ? [best.q, at] : [at, best.q]);
  }
  return out;
}

/** How near the way back lies to the way out in a spike, m. */
const SPIKE_M = 0.3;
/**
 * A shore without its spikes: where the map's water runs out along a line and straight back, both ways got a wall, a loose
 * one standing in the canal (BRU0027, Beulingsloot).
 */
export function withoutSpikes(line: readonly Vec2[], dropped?: (a: Vec2, b: Vec2, c: Vec2) => void): Vec2[] {
  const out: Vec2[] = [];
  for (const p of line) {
    out.push(p);
    while (out.length > 2) {
      const [a, b, c] = out.slice(-3), ux = b[0] - a[0], uy = b[1] - a[1], vx = c[0] - b[0], vy = c[1] - b[1], lu = Math.hypot(ux, uy), lv = Math.hypot(vx, vy);
      if (lu < 1e-6 || lv < 1e-6 || ux * vx + uy * vy > -0.98 * lu * lv || Math.min(lu, lv) * Math.abs(ux * vy - uy * vx) / (lu * lv) > SPIKE_M || Math.min(lu, lv) < 1) break;
      dropped?.(a, b, c);
      out.splice(-2, 1);
    }
  }
  return out;
}

/** A break in the map's shoreline beside a bridge, up to this wide, is closed, m. */
const BREAK_M = 4;
/**
 * The missing pieces where a shoreline breaks off near a bridge and goes on a little further: the way under the bridge was
 * opened in it (water.ts openUnderFootbridges) wider than the bridge. Water on the left, land on the right, else it is an opening.
 */
export function shoreBreaks(shores: readonly (readonly Vec2[])[], near: (x: number, y: number) => boolean, overWater: (x: number, y: number) => boolean): Vec2[][] {
  const lines = shores.filter(l => l.length > 1), close = (a: Vec2, b: Vec2) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  const starts = lines.map(l => l[0]), ends = lines.map(l => l[l.length - 1]), out: Vec2[][] = [];
  for (const e of ends) {
    if (!near(e[0], e[1]) || starts.some(s => close(s, e) < JOIN_MIN_M)) continue;
    const s = starts.filter(q => !ends.some(o => close(o, q) < JOIN_MIN_M)).reduce<Vec2 | null>((best, q) => (close(q, e) < (best ? close(best, e) : BREAK_M) ? q : best), null);
    if (!s) continue;
    const l = close(s, e), mx = (s[0] + e[0]) / 2, my = (s[1] + e[1]) / 2, nx = (s[1] - e[1]) / l, ny = -(s[0] - e[0]) / l;
    if (overWater(mx - nx * 0.6, my - ny * 0.6) && !overWater(mx + nx * 0.6, my + ny * 0.6)) out.push([e, s]);
  }
  return out;
}

/** How far before a bridge's face, m, and how far beside its end the map's bank may turn in to the bridge. */
const MOUTH_M = 2.5, MOUTH_ASIDE_M = 2.5;
/** The bank turns in to the bridge where it runs this near to along the face (m out a metre along); a quay that comes in at a slant ends there as the map has it (BRU0060, 0180). */
const MOUTH_TURN = 0.58;
/** Nearer to the face than this the bank meets it, m; and the water of a mouth reaches this far past the old bank. */
const MOUTH_MIN_M = 0.3, MOUTH_PAST_M = 0.4;
/** At more than this share of the old bank a street lies behind it: the face is what is off, not the bank. */
const MOUTH_STREET = 0.5;
/** A street's own edge this near a mouth's bank would double it, m. */
const BESIDE_BANK_M = 0.6;

/** The land the map leaves before a bridge's opening at one end of its face: `ring` is water, `bank` the quay instead of it. */
export interface BridgeMouth { ring: Vec2[]; bank: [Vec2, Vec2]; outM: number }
/**
 * The map often draws the way under a bridge narrower than its opening and begins it a metre or two before the face: a head
 * of land before the arch, with walls, stone edge and a street's own edge criss-cross over it (Reguliersgracht, ride note
 * 8aaf01b7). Photos show the quay running straight on to the face. So the quay goes from where the map's bank turns in to
 * the end of the face, and what lay before the opening is water.
 */
export function bridgeMouths(feet: readonly KitFeet[], shores: readonly (readonly Vec2[])[], street?: (x: number, y: number) => boolean, landing?: (x: number, y: number) => boolean): BridgeMouth[] {
  const out: BridgeMouth[] = [];
  for (const { face, open } of feet) if (open) for (const side of [0, 1] as const) for (const end of [0, 1] as const) {
    // The face can run on a few metres past the opening, along the bank.
    const o0 = open[side][end], past = Math.hypot(o0[0] - face[side][end][0], o0[1] - face[side][end][1]) > 1;
    const at = past ? o0 : face[side][end], other = open[side][1 - end], far = face[1 - side], l = Math.hypot(at[0] - other[0], at[1] - other[1]);
    if (l < 1) continue;
    const ux = (at[0] - other[0]) / l, uy = (at[1] - other[1]) / l, back = (far[0][0] - at[0]) * -uy + (far[0][1] - at[1]) * ux > 0 ? 1 : -1, ox = uy * back, oy = -ux * back;
    /** Along the face away from the opening, and out from the face. */
    const local = (p: Vec2): Vec2 => [(p[0] - at[0]) * ux + (p[1] - at[1]) * uy, (p[0] - at[0]) * ox + (p[1] - at[1]) * oy];
    const world = (a: number, o: number): Vec2 => [at[0] + ux * a + ox * o, at[1] + uy * a + oy * o];
    let best: { v: Vec2; o: number } | null = null;
    for (const line of shores) for (let i = 0; i + 1 < line.length; i++) {
      const p = local(line[i]), q = local(line[i + 1]);
      if (p[0] > 0 === q[0] > 0) continue;
      const o = p[1] + (q[1] - p[1]) * p[0] / (p[0] - q[0]);
      // The land (right of the walk) must lie towards the face.
      const dx = line[i + 1][0] - line[i][0], dy = line[i + 1][1] - line[i][1];
      if (o < MOUTH_MIN_M || o > MOUTH_M || Math.abs(q[1] - p[1]) > MOUTH_TURN * Math.abs(q[0] - p[0]) || o >= (best?.o ?? Infinity) || dy * ox - dx * oy >= 0) continue;
      const step = p[0] > 0 ? -1 : 1;
      // Back along the bank to where it turned in.
      let v: Vec2 = [0, o];
      for (let k = p[0] > 0 ? i : i + 1; k >= 0 && k < line.length; k += step) {
        const w = local(line[k]);
        if (w[0] > MOUTH_ASIDE_M || w[0] < v[0] || Math.abs(w[1] - v[1]) > 0.5 * (w[0] - v[0])) break;
        v = w;
      }
      best = { v, o };
    }
    if (!best) continue;
    const { v, o } = best;
    // As far as the old bank bulges before this half of the opening, or a knob of it stayed in the middle (BRU0074).
    let reach = Math.max(v[1], o);
    for (const line of shores) for (let i = 0; i + 1 < line.length; i++) for (const t of [0, 0.5]) { const w = local([line[i][0] + (line[i + 1][0] - line[i][0]) * t, line[i][1] + (line[i + 1][1] - line[i][1]) * t]); if (w[0] < 0.5 && w[0] > -l / 2 - 1 && w[1] > reach && w[1] < reach + 1) reach = w[1]; }
    reach += MOUTH_PAST_M;
    if (street) {
      // Over the whole head, or on past the new bank: the pavement would hang over the water there without a stone (BRU0060).
      const share = (as: readonly number[]) => as.flatMap(a => [0.35, 0.75].map(t => (street(...world(a, o * t)) ? 1 : 0) as number)).reduce((p, q) => p + q, 0) / (as.length * 2);
      if (share([1, 2, 3, 4].map(k => -l / 2 * k / 5)) > MOUTH_STREET || [0.25, 0.5, 0.75].filter(t => street(...world(v[0] * t - 0.3, v[1] * t))).length > 1) continue;
    }
    // A landing or a jetty before the wall: nothing is under the bridge there but the wall it lies against (Prins Hendrikkade, 52.375126, 4.903169).
    if (landing && [1, 2, 3, 4].some(k => landing(...world(-l / 2 * k / 5, reach + 0.3)))) continue;
    const b = world(v[0], v[1]);
    // A little past the middle: on the seam between two mouths a post of the old bank stayed.
    out.push({ ring: [at, world(-l / 2 - 0.5, 0), world(-l / 2 - 0.5, reach), world(v[0], reach), b], bank: side === end ? [b, at] : [at, b], outM: o });
  }
  return out;
}

/** The mesh without what lies inside these outlines (each convex): a deck's top ran on over the water before a bridge's opening. */
export function withoutInside(m: MeshArrays, rings: readonly (readonly Vec2[])[]): MeshArrays {
  const turned = rings.map(r => (area(r) < 0 ? [...r].reverse() : r)), boxes = turned.map(r => [Math.min(...r.map(p => p[0])), Math.min(...r.map(p => p[1])), Math.max(...r.map(p => p[0])), Math.max(...r.map(p => p[1]))]);
  const out: MeshArrays = { positions: Array.from(m.positions), uvs: Array.from(m.uvs), indices: [], ...(m.colors ? { colors: Array.from(m.colors) } : {}) }, P = out.positions, stride = { positions: 3, uvs: 2, colors: 3 };
  /** A new vertex between two of the mesh. */
  const between = (a: number, b: number, t: number): number => {
    for (const [k, n] of Object.entries(stride) as [keyof typeof stride, number][]) { const q = out[k]; if (q) for (let i = 0; i < n; i++) q.push(q[a * n + i] + (q[b * n + i] - q[a * n + i]) * t); }
    return P.length / 3 - 1;
  };
  for (let t = 0; t < m.indices.length; t += 3) {
    const own = [m.indices[t], m.indices[t + 1], m.indices[t + 2]], xs = own.map(i => P[i * 3]), ys = own.map(i => P[i * 3 + 1]);
    let pieces = [own];
    turned.forEach((r, k) => {
      const [x0, y0, x1, y1] = boxes[k];
      if (Math.max(...xs) <= x0 || Math.min(...xs) >= x1 || Math.max(...ys) <= y0 || Math.min(...ys) >= y1) return;
      pieces = pieces.flatMap(piece => {
        const kept: number[][] = [];
        let rest = piece;
        for (let e = 0; e < r.length && rest.length > 2; e++) {
          const [ax, ay] = r[e], [bx, by] = r[(e + 1) % r.length], side = (i: number) => (bx - ax) * (P[i * 3 + 1] - ay) - (by - ay) * (P[i * 3] - ax);
          const inside: number[] = [], outside: number[] = [];
          rest.forEach((i, n) => {
            const j = rest[(n + 1) % rest.length], a = side(i), b = side(j);
            if (a >= 0) inside.push(i);
            if (a <= 0) outside.push(i);
            if (a * b < 0) { const c = between(i, j, a / (a - b)); inside.push(c); outside.push(c); }
          });
          if (outside.length > 2 && outside.some(i => side(i) < 0)) kept.push(outside);
          rest = inside.some(i => side(i) > 0) ? inside : [];
        }
        return rest.length > 2 ? kept : [piece];
      });
    });
    for (const p of pieces) for (let i = 1; i + 1 < p.length; i++) out.indices.push(p[0], p[i], p[i + 1]);
  }
  return out;
}

const area = (r: readonly Vec2[]): number => r.reduce((s, p, i) => { const q = r[(i + 1) % r.length]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) / 2;

/** On or beside one of these banks. */
export function besideBanks(banks: readonly (readonly [Vec2, Vec2])[]): (x: number, y: number) => boolean {
  return (x, y) => nearestOn(banks, [x, y], BESIDE_BANK_M) !== null;
}
