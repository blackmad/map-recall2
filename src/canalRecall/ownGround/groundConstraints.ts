// Ground v2 constraints (design docs/handoffs/ground-v2-design-20261110.md, "Constraints"; lane G2a #372).
//
// Everything that is not a surface polygon enters the ground v2 bake as a GroundConstraint: level regions (a deck's
// underside, a slot or cut floor, a level crossing), breaklines (creases and height steps), covered floors (tunnels)
// and suppress rings (an authored crossing turns inference off). This file is G2c's contract with G3 (crossing
// records) and G1 (deck caps). G2a landed the types and `cellConstraints`; G2c (lane ground-v2-g2c-20261218) fills in
// the providers the bake reads:
//
//   crossingConstraints  a reviewed register record's floor caps: each deck ring and each streetsUnder polygon a
//                        LevelRegion { cap } at the record's street level (crossings.ts floorCaps, as groundV2Caps.ts);
//   cutConstraints       a tunnel cut (tunnels.ts Cut: OSM ramps and slots, the register's slots and covered passages):
//                        each strip open to the sky a LevelRegion { stations } on the cut's floor, its walls and portal
//                        ends the region's edge; where the cut lifts the land beside it (cutRelief: DIP_M behind each
//                        wall, the lid past each closed mouth, a merged median) a LevelRegion { relief }, whose outer
//                        edge steps down to the raw relief; a covered passage's roof a Covered region (the passage
//                        floor under the ground sheet, its portals the ring's ends).
//
// The bake (scripts/own-ground/groundV2BakeCell.ts) makes every region's ring a constraint edge, so the baked mesh has
// edges exactly at deck feet, cut walls and portals, and drapes the region on its level and the rest on the worker's
// own riding surface (groundV2Height.ts). Decks need no region: their lift is continuous (surface.ts `height`).
//
// Pure: no THREE, no DOM, no fetches.

import type { Rect } from './groundStore.js';
import { floorCaps, type CrossingRuntime, type LngLat } from './crossings.js';
import { cutCoverRing, cutOpenRings, cutReliefRings, type Cut } from './tunnels.js';

/** Game frame, metres (the bake converts to its integer grid). */
export type Vec2 = [number, number];

/** Where a constraint came from: the audit and the debug section print it; precedence between overlapping ones uses `rank`. */
export interface ConstraintSource {
  kind: 'crossing' | 'cap' | 'cut' | 'deck' | 'quay' | 'relief';
  /** Crossing record id, RailViaduct id, Cut id, deck register id, … */
  id: string;
  /** 3 reviewed record, 2 unreviewed record, 1 inferred (G1 / tunnels.ts), 0 relief-derived. */
  rank: number;
}

/** A height function over a region (scene z, metres). */
export type Level =
  | { kind: 'flat'; z: number }
  /** Linear along a→b, constant across. */
  | { kind: 'ramp'; a: Vec2; b: Vec2; za: number; zb: number }
  /** Along a centreline (slot floors, rail grade). */
  | { kind: 'stations'; line: Vec2[]; z: number[] }
  /** min(relief, z): G1's deck caps. */
  | { kind: 'cap'; z: number }
  /** A tunnel cut's own relief (tunnels.ts cutRelief: the wall tops beside it, the lids past its mouths, a merged median on the floors); G2c. */
  | { kind: 'relief' };

/** A region whose ground height is not the relief: under a deck, a slot or cut floor, a level crossing. */
export interface LevelRegion {
  type: 'level';
  ring: Vec2[];
  level: Level;
  /** Optional class override (a level crossing: carriageway), a partition rank. */
  classOverride?: number;
  source: ConstraintSource;
}

/**
 * A line the triangulation must follow. `step` absent: a crease (embankment top or foot, deck end), same z both sides.
 * `step` present: the line's vertices are duplicated and a vertical strip joins them (kerb face, cut wall, abutment,
 * quay edge, portal); `material` is the strip's GroundLayer. `pin` fixes the z along the line (a deck end at the deck's z).
 */
export interface Breakline {
  type: 'break';
  line: Vec2[];
  pin?: Level;
  step?: { high: 'left' | 'right'; highLevel?: Level; lowLevel?: Level; material: 'kerb' | 'deckBody' | 'quay' | 'land' };
  source: ConstraintSource;
}

/** A covered floor under the ground sheet (tunnel): its own sheet, joined at `portals` (edges of `ring`, by index). */
export interface Covered { type: 'covered'; ring: Vec2[]; level: Level; portals: number[]; mouth: 'dark' | 'none'; source: ConstraintSource }

/** Inference off: the crossing is authored, so tunnels.ts / railSpans.ts / G1 caps must not invent one here. */
export interface Suppress { type: 'suppress'; ring: Vec2[]; what: ('cut' | 'span' | 'cap' | 'portal')[]; source: ConstraintSource }

export type GroundConstraint = LevelRegion | Breakline | Covered | Suppress;

/** A source of constraints near a cell (G2c: crossings, caps, cuts, spans, decks, quays, relief). */
export interface ConstraintProvider { name: string; near(rect: Rect, padM: number): GroundConstraint[] }

/** The pad around a cell within which providers are asked (groundStore CELL_INPUT_PAD_M). */
export const CONSTRAINT_PAD_M = 200;

const ringOf = (c: GroundConstraint): readonly Vec2[] => (c.type === 'break' ? c.line : c.ring);

/** Does a constraint's ring or line reach the rect (padded)? */
export function constraintNear(c: GroundConstraint, rect: Rect, padM = 0): boolean {
  const pts = ringOf(c);
  if (!pts.length) return false;
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; }
  return x1 >= rect[0] - padM && x0 <= rect[2] + padM && y1 >= rect[1] - padM && y0 <= rect[3] + padM;
}

/**
 * All constraints near a cell, from every provider, in a stable order (source.rank desc, then id, then provider order).
 * Suppress rings then remove every lower-rank constraint of the named kinds that they overlap (bbox test; G2c refines).
 */
export function cellConstraints(rect: Rect, providers: readonly ConstraintProvider[], padM = CONSTRAINT_PAD_M): GroundConstraint[] {
  const all: { c: GroundConstraint; p: number; i: number }[] = [];
  providers.forEach((prov, p) => prov.near(rect, padM).forEach((c, i) => { if (constraintNear(c, rect, padM)) all.push({ c, p, i }); }));
  all.sort((a, b) => b.c.source.rank - a.c.source.rank || (a.c.source.id < b.c.source.id ? -1 : a.c.source.id > b.c.source.id ? 1 : 0) || a.p - b.p || a.i - b.i);
  const suppress = all.filter(e => e.c.type === 'suppress').map(e => e.c as Suppress);
  const kindOf = (c: GroundConstraint): Suppress['what'][number] | null => (c.source.kind === 'cut' ? 'cut' : c.source.kind === 'cap' ? 'cap' : c.type === 'covered' ? 'portal' : c.source.kind === 'deck' ? 'span' : null);
  const box = (pts: readonly Vec2[]): Rect => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (const [x, y] of pts) { if (x < x0) x0 = x; if (x > x1) x1 = x; if (y < y0) y0 = y; if (y > y1) y1 = y; } return [x0, y0, x1, y1]; };
  return all.map(e => e.c).filter(c => {
    if (c.type === 'suppress') return true;
    const k = kindOf(c);
    if (!k) return true;
    const b = box(ringOf(c));
    return !suppress.some(s => s.source.rank > c.source.rank && s.what.includes(k) && (() => { const sb = box(s.ring); return sb[2] >= b[0] && sb[0] <= b[2] && sb[3] >= b[1] && sb[1] <= b[3]; })());
  });
}

// ------------------------------------------------------------------ providers (G2c)

/** Rank of a provider's constraints: a reviewed record 3, an unreviewed one 2, inferred (tunnels.ts) 1. */
const RANK_REVIEWED = 3, RANK_INFERRED = 1;

/**
 * A reviewed register record's floor caps (crossings.ts floorCaps): each deck ring a LevelRegion { cap } at the
 * record's street level, each heights.streetsUnder polygon one at its own level (listed first: the first region holding a
 * point is its level). Scene z = NAP − datumNAP. Empty for a record with no street level under its decks.
 */
export function crossingConstraints(record: CrossingRuntime, project: (p: LngLat) => Vec2, datumNAP: number): LevelRegion[] {
  const out: LevelRegion[] = [];
  for (const c of floorCaps([record], project)) {
    const source: ConstraintSource = { kind: 'cap', id: c.id, rank: record.reviewed ? RANK_REVIEWED : 2 };
    for (const l of c.levels ?? []) out.push({ type: 'level', ring: l.ring, level: { kind: 'cap', z: l.nap - datumNAP }, source });
    for (const ring of c.rings) out.push({ type: 'level', ring, level: { kind: 'cap', z: c.streetNAP - datumNAP }, source });
  }
  return out;
}

/**
 * A tunnel cut's constraints: each strip open to the sky (tunnels.ts cutOpenRings) a LevelRegion on the floor stations
 * (its ring's long sides are the walls, its short ends the portal or the ramp's top), and a covered passage's roof
 * (Cut.cover) a Covered region at the floor with both ends portals. `rank`: 3 for a cut the register placed (the store
 * replaces inferred cuts in a reviewed record's zone before the bake reads them), 1 (default) for one tunnels.ts inferred.
 */
export function cutConstraints(cut: Cut, rank = cut.cover ? RANK_REVIEWED : RANK_INFERRED): (LevelRegion | Covered)[] {
  const source: ConstraintSource = { kind: 'cut', id: cut.id, rank };
  const line: Vec2[] = cut.x.map((x, i) => [x, cut.y[i]]), level: Level = { kind: 'stations', line, z: cut.floor.slice() };
  const out: (LevelRegion | Covered)[] = cutOpenRings(cut).filter(r => r.length >= 3).map(ring => ({ type: 'level' as const, ring, level, source }));
  for (const ring of cutReliefRings(cut)) if (ring.length >= 3) out.push({ type: 'level', ring, level: { kind: 'relief' }, source });
  const roof = cutCoverRing(cut);
  // cutRing lists the left edge out and the right edge back: the ring's two ends are the edges (n−1, n) and (2n−1, 0).
  if (roof && roof.length >= 4) out.push({ type: 'covered', ring: roof, level, portals: [roof.length / 2 - 1, roof.length - 1], mouth: 'dark', source });
  return out;
}

/** A provider over a fixed list (sorted by source id, so `near` is stable whatever order the list was built in). */
export function listProvider(name: string, list: readonly GroundConstraint[]): ConstraintProvider {
  const sorted = [...list].sort((a, b) => (a.source.id < b.source.id ? -1 : a.source.id > b.source.id ? 1 : 0));
  return { name, near: (rect, padM) => sorted.filter(c => constraintNear(c, rect, padM)) };
}

/** A Level's height at a point (`relief` for a cap: min(z, relief); for a cut's relief, the caller's cut relief); stations: the nearest centreline segment's interpolation. */
export function levelAt(level: Level, x: number, y: number, relief: (x: number, y: number) => number): number {
  switch (level.kind) {
    case 'flat': return level.z;
    case 'cap': return Math.min(level.z, relief(x, y));
    case 'relief': return relief(x, y);
    case 'ramp': {
      const dx = level.b[0] - level.a[0], dy = level.b[1] - level.a[1], l2 = dx * dx + dy * dy || 1e-12;
      const t = Math.max(0, Math.min(1, ((x - level.a[0]) * dx + (y - level.a[1]) * dy) / l2));
      return level.za + (level.zb - level.za) * t;
    }
    case 'stations': {
      const L = level.line; let best = Infinity, z = level.z[0];
      for (let i = 0; i + 1 < L.length; i++) {
        const [ax, ay] = L[i], dx = L[i + 1][0] - ax, dy = L[i + 1][1] - ay, l2 = dx * dx + dy * dy || 1e-12;
        const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)), ex = ax + dx * t - x, ey = ay + dy * t - y, d2 = ex * ex + ey * ey;
        if (d2 < best) { best = d2; z = level.z[i] + (level.z[i + 1] - level.z[i]) * t; }
      }
      return z;
    }
  }
}
