// Old houses out of true (David, 2 Jan 2027: windows that are not perfectly straight, fronts that lean forward, neighbours
// that do not all meet perfectly). Off by default: `?crooked=1`; `?crooked=0.5` bends half as far.
//
// A finished house is bent as a whole, after the mesher: walls, windows, doors, signs, gable, hoist beam and roof are moved
// by one rule of their place in the house, so nothing comes loose from anything else, and no vertex is added for it.
//   forward  the whole front tips to the street, the same at every depth ("op vlucht");
//   slope    the floors, and so the rows of windows, sink to one side; most at the top of the ground floor and above, not
//            at the pavement, so doors and shop rooms stay on the street;
//   aside    the wall between two old neighbours is out of plumb, and both follow it, so no slit opens between them.
// Neighbours that lean by different amounts leave a step at the seam. The mesher leaves out walls nobody sees, so a bent
// house gets its party walls back (flanks): the step shows the side of a house, not the sky. Outlines that jog or stand a
// hand apart would still open a slit: a narrow dark wall just behind the seam closes it (Joint).
import { streetDistance, type SegmentGrid } from '../streetFronts.js';

type G = { location?: { search?: string }; process?: { env?: Record<string, string | undefined> }; __canalRecallCrooked?: number };
/** How far houses are bent: 0 off (the default), 1 as David picked it on 2 Jan 2027 ("Twice as strong"). */
export function crookedAmount(): number {
  const g = globalThis as G;
  if (typeof g.__canalRecallCrooked === 'number') return g.__canalRecallCrooked;
  const asked = Number(/[?&]crooked=([\d.]+)/.exec(g.location?.search ?? '')?.[1] ?? g.process?.env?.CROOKED ?? 0);
  return asked > 0 ? Math.min(asked, 3) : 0;
}

/** The slope is whole from here up (m): a ground floor stands on the street and its head already slopes. */
export const GROUND_M = 3.2;
/** Vertices this low are the foot: the ground lift finds them by their height (ownGround/placement.ts). */
const FOOT_M = 0.05;
/** A bent house is this much wider at either end: two walls that only touch let specks of sky through once they are bent apart. */
const LAP_M = 0.024;
/** Narrower is a shed, wider is no single old house (m); higher is a tower. */
const MIN_FRONT_M = 2.5, MAX_FRONT_M = 13, MIN_HEIGHT_M = 4, MAX_HEIGHT_M = 24;
/** The street is looked for this far in front of a wall: the Westerstraat is 28 m wide. */
const STREET_REACH_M = 40;

/** How much of it a house of this year gets. Sunken piles and fronts built leaning are of before about 1800; later rows are straighter. */
export function ageShare(year: number | null | undefined): number {
  if (!year || !(year > 0)) return 0;
  return year < 1800 ? 1 : year < 1870 ? 0.7 : year < 1906 ? 0.3 : 0;
}

/**
 * Built in one piece with its neighbours: a later house in a run of one design (`wallRun`). Those blocks are straight and
 * level (David, 2 Jan 2027, with a photo: "Marninxstraat actually is that flat"). An older run is houses rebuilt one by one.
 */
export const builtAsOne = (year: number | null | undefined, run: unknown): boolean => !!run && Number(year) >= 1850;

/** A number in [0, 1) that is always the same for a name. */
export function draw(name: string): number {
  let h = 0x811c9dc5;
  for (let i = 0; i < name.length; i++) h = Math.imul(h ^ name.charCodeAt(i), 0x01000193);
  h ^= h >>> 15; h = Math.imul(h, 0x2c1b3c6d); h ^= h >>> 12; h = Math.imul(h, 0x297a2d39); h ^= h >>> 15;
  return (h >>> 0) / 4294967296;
}

/** Metres per metre: out to the street per metre up; down per metre along, at the ground floor's head and more or less so at the top. */
export type Bend = { forward: number; slope: number; slopeTop: number; /** The side that sank: 1 the end of the front, -1 its start. */ low: 1 | -1 };
/** Most houses a little, about one in six clearly. The clearest lean is 1 in 18, as far as old fronts were ever built. By eye: no front has been measured yet. */
export function bendOf(id: string, share: number): Bend {
  const d = (what: string) => draw(`${id}/${what}`);
  const forward = d('much forward') < 0.17 ? 0.045 + 0.01 * d('forward') : 0.012 + 0.032 * d('forward');
  const slope = d('much slope') < 0.17 ? 0.034 + 0.022 * d('slope') : 0.006 + 0.02 * d('slope');
  return { forward: forward * share, slope: slope * share, slopeTop: slope * share * (0.6 + 0.8 * d('top')), low: d('side') < 0.5 ? 1 : -1 };
}
/** How far the wall between two old neighbours is out of plumb, metres per metre up; the same asked from either side. */
export function asideOf(a: string, b: string, share: number): number {
  const at = draw(a < b ? `${a}|${b}` : `${b}|${a}`) * 2 - 1;
  return 0.032 * at * Math.abs(at) * share;
}

export type Pt = readonly [number, number];
/** A front in chunk metres: its left end seen from inside, along it, out of it, and its length. */
export type Front = { x: number; y: number; ux: number; uy: number; nx: number; ny: number; w: number };
/** The street front of an outline (chunk metres): the wall with the street nearest before it, over the whole width of the house. */
export function frontOf(ring: readonly Pt[], streets: SegmentGrid): Front | null {
  let area = 0;
  for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const turn = area > 0 ? 1 : -1;
  let best: { nx: number; ny: number; d: number } | null = null;
  for (let i = 0; i < ring.length; i++) {
    const [x0, y0] = ring[i], [x1, y1] = ring[(i + 1) % ring.length], len = Math.hypot(x1 - x0, y1 - y0);
    if (len < 2) continue;
    const nx = turn * (y1 - y0) / len, ny = -turn * (x1 - x0) / len;
    const d = streetDistance({ x0, y0, x1, y1, nx, ny, len }, streets, null, -1, STREET_REACH_M);
    if (d < (best?.d ?? Infinity)) best = { nx, ny, d };
  }
  if (!best) return null;
  const { nx, ny } = best, ux = -ny, uy = nx;
  let s0 = Infinity, s1 = -Infinity, out = -Infinity;
  for (const [x, y] of ring) { const s = x * ux + y * uy; s0 = Math.min(s0, s); s1 = Math.max(s1, s); out = Math.max(out, x * nx + y * ny); }
  return { x: ux * s0 + nx * out, y: uy * s0 + ny * out, ux, uy, nx, ny, w: s1 - s0 };
}

/** A narrow wall behind a seam, square to the street: an edge in chunk metres with its normal to the street, its foot, and the neighbour whose top it stays under, less `drop`. */
export type Joint = { x0: number; y0: number; x1: number; y1: number; nx: number; ny: number; len: number; z0: number; other: string; drop: number; /** How far it stands out of the front's plane (negative: behind), and its lean. */ out: number; forward: number };
/** One house's bend, in its place. `aside`: of the wall at the front's start and at its end. */
export type Crooked = Bend & { front: Front; heightM: number; aside: readonly [number, number]; joints: readonly Joint[] };
/** `straight`: never bent, whatever its age (a church, a shed, a house with a hand-made model). */
export interface OldHouse { id: string; year: number | null; ring: readonly Pt[]; heightM: number; straight?: boolean }

/**
 * The bends of the houses that are old and narrow enough, by id. `around`: every house near them, itself included. `beside`
 * gets the straight houses a bent one stands against: where it sinks or leans, their bare side wall comes into view.
 */
export function crookedHouses(houses: readonly OldHouse[], around: readonly OldHouse[], streets: SegmentGrid | null, amount: number, beside?: Set<string>): Map<string, Crooked> {
  const out = new Map<string, Crooked>();
  if (!amount || !streets) return out;
  const boxed = around.map(h => {
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of h.ring) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return { h, x0, y0, x1, y1 };
  });
  const fronts = new Map<string, Front | null>();
  /** The front of a house that is bent; null for one that stays straight. */
  const bendable = (h: OldHouse): Front | null => {
    const held = fronts.get(h.id); if (held !== undefined) return held;
    const fits = !h.straight && ageShare(h.year) > 0 && h.ring.length >= 3 && h.heightM >= MIN_HEIGHT_M && h.heightM <= MAX_HEIGHT_M;
    const f = fits ? frontOf(h.ring, streets) : null, front = f && f.w >= MIN_FRONT_M && f.w <= MAX_FRONT_M ? f : null;
    fronts.set(h.id, front);
    return front;
  };
  for (const h of houses) {
    const front = bendable(h);
    if (!front) continue;
    // Who stands against either end: the outline just past the corner, two metres in.
    const own = bendOf(h.id, ageShare(h.year) * amount), joints: Joint[] = [];
    const aside = ([[0, -0.7], [front.w, 0.7]] as const).map(([s, past]) => {
      const x = front.x + front.ux * (s + past) - front.nx * 2, y = front.y + front.uy * (s + past) - front.ny * 2;
      const next = boxed.find(o => o.h.id !== h.id && x >= o.x0 && x <= o.x1 && y >= o.y0 && y <= o.y1 && inside(x, y, o.h.ring))?.h, theirs = next && bendable(next);
      const joint = next && jointOf(h, front, own, s, past < 0 ? -1 : 1, next, theirs && faces(front, theirs) ? bendOf(next.id, ageShare(next.year) * amount) : null);
      if (joint) joints.push(joint);
      if (next && !theirs) beside?.add(next.id);
      // Round a corner the shared wall is the other's front or back: it stays plumb.
      if (!next || !theirs || !faces(front, theirs)) return 0;
      return asideOf(h.id, next.id, Math.min(ageShare(h.year), ageShare(next.year)) * amount) * sideways(front);
    });
    out.set(h.id, { ...own, front, heightM: h.heightM, aside: [aside[0], aside[1]], joints });
  }
  return out;
}
/** A joint reaches this far into either house, and stands this far behind the further back of the two fronts: an odd number, no wall stands there. */
const JOINT_IN_M = 0.4, JOINT_BACK_M = 0.1537;
/** Further back than this the neighbour stands on its own. */
const JOINT_DEEP_M = 1.2;
/** The joint at one end of a front. Of two bent neighbours the one that leans least has it, so there is one, and it stands behind both. */
function jointOf(h: OldHouse, f: Front, own: Bend, s: number, side: 1 | -1, next: OldHouse, theirs: Bend | null): Joint | null {
  if (theirs && (theirs.forward < own.forward || theirs.forward === own.forward && next.id < h.id)) return null;
  const mine = [0.1, JOINT_IN_M].map(d => outAt(h.ring, f, s - side * d)), past = [0.1, 0.25, 0.4, 0.55, 0.7].map(d => outAt(next.ring, f, s + side * d)), first = past.findIndex(v => v > -JOINT_DEEP_M);
  // An alley is no seam; nor is the end of a house that is wider at the back: its joint would stand in the open.
  if (first < 0 || mine.some(v => v <= -JOINT_DEEP_M)) return null;
  const out = Math.min(...[...mine, ...past.slice(first)].filter(v => v > -JOINT_DEEP_M)) - JOINT_BACK_M, a = s - side * JOINT_IN_M, b = s + side * (0.1 + 0.15 * first + 0.3);
  const at = (d: number): Pt => [f.x + f.ux * d + f.nx * out, f.y + f.uy * d + f.ny * out], [x0, y0] = at(Math.min(a, b)), [x1, y1] = at(Math.max(a, b));
  return { x0, y0, x1, y1, nx: f.nx, ny: f.ny, len: Math.abs(b - a), z0: GROUND_M, other: next.id, drop: 0.1 + (theirs ? Math.max(theirs.slope, theirs.slopeTop) * 8 : 0), out, forward: theirs ? own.forward : 0 };
}
/** How far the outline stands out of the front's plane, `s` along it; -Infinity where there is none. */
function outAt(ring: readonly Pt[], f: Front, s: number): number {
  let out = -Infinity;
  for (let i = 0; i < ring.length; i++) {
    const [ax, ay] = ring[i], [bx, by] = ring[(i + 1) % ring.length], a = (ax - f.x) * f.ux + (ay - f.y) * f.uy - s, b = (bx - f.x) * f.ux + (by - f.y) * f.uy - s;
    if (a > 0 === b > 0) continue;
    const t = a / (a - b), x = ax + (bx - ax) * t, y = ay + (by - ay) * t;
    out = Math.max(out, (x - f.x) * f.nx + (y - f.y) * f.ny);
  }
  return out;
}
/** Both on one side of one street. */
const faces = (a: Front, b: Front): boolean => a.nx * b.nx + a.ny * b.ny >= 0.94;
/** Two neighbours that face opposite streets run their fronts opposite ways: the shared wall leans one way on the map. */
const sideways = (f: Front): 1 | -1 => (Math.abs(f.ux) > Math.abs(f.uy) ? f.ux > 0 : f.uy > 0) ? 1 : -1;
function inside(x: number, y: number, ring: readonly Pt[]): boolean {
  let c = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const [xi, yi] = ring[i], [xj, yj] = ring[j];
    if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c;
  }
  return c;
}

/** Where a point of the house goes: [x, y, z] in chunk metres, z over its own foot. */
export function bent(c: Crooked, x: number, y: number, z: number): [number, number, number] {
  if (z <= FOOT_M) return [x, y, z];
  const f = c.front, s = Math.max(-0.6, Math.min(f.w + 0.6, (x - f.x) * f.ux + (y - f.y) * f.uy)), t = s / f.w;
  // The joint beside a straight house does not lean with this one.
  const o = (x - f.x) * f.nx + (y - f.y) * f.ny, joint = c.joints.find(j => Math.abs(o - j.out) < 0.002);
  if (joint && !joint.forward) return [x, y, z];
  const out = c.forward * z, up = Math.min(1, z / GROUND_M);
  const along = (c.aside[0] + (c.aside[1] - c.aside[0]) * t) * z + LAP_M * (2 * t - 1) * up;
  const slope = c.slope + (c.slopeTop - c.slope) * Math.min(1, Math.max(0, z / c.heightM));
  return [x + f.nx * out + f.ux * along, y + f.ny * out + f.uy * along, z - up * slope * (c.low === 1 ? s : f.w - s)];
}

/** A range's house: its parts and the glass of its rooms have ranges of their own. What stands with a hand-made model (`:bay`, `:front`) is not bent. */
const houseOf = (id: string): string => id.replace(/:(part\d|pane|cellpane).*$/, '');
/** Bend the houses of a built chunk in place; returns how many. */
export function bendChunk(chunk: { positions: Float32Array; ranges: readonly { id: string; start: number; count: number }[] }, houses: ReadonlyMap<string, Crooked>): number {
  if (!houses.size) return 0;
  const p = chunk.positions;
  let n = 0;
  for (const r of chunk.ranges) {
    const c = houses.get(houseOf(r.id));
    if (!c) continue;
    for (let k = r.start * 3, end = k + r.count * 3; k < end; k += 3) [p[k], p[k + 1], p[k + 2]] = bent(c, p[k], p[k + 1], p[k + 2]);
    n++;
  }
  return n;
}
