// Decks for the bridge ways that cross a street and that nothing else carries (lane generated-decks-20261222; David
// 2026-12-21: "How do we still have missing viaducts"). A measured bridge, a crossing record or a track deck comes first;
// what check-undecked-bridges.ts still finds lying on the street gets one of these.
//
// Their levels are measured, not inferred: a long viaduct (the Westrandweg runs 2.9 km on its piers) has no ground to
// take them from. scripts/own-ground/stage-stack-decks.ts reads the AHN surface model along each way, smooths it, cuts
// the way into pieces of at most PIECE_M and leaves out what a deck already carries. A piece is a line of [lng, lat, z]
// (NAP). Pieces of one way meet at the same point and level, so their ends stay up (DeckProfile.heldEnds); an end that
// comes down to the ground eases onto it like any deck.
import type { DeckProfile } from '../elevation/bridgeDeck.js';
import type { LngLat } from './crossings.js';
import type { Vec2 } from './surface.js';
import { DRY_CORE_HALF_M, DRY_WAY_DECK, PASS_CLEAR_M, PASS_EXTEND_M, WAY_DECK_STEP_M } from './wayDecks.js';
import { decodeRoadLine, type RoadCell } from './roadCells.js';
import type { UnderRailFloor } from './underRail.js';
import DATA from './stackDecks.json' with { type: 'json' };
import type { Embankment } from './embankment.js';
import RAMPS from './stackDeckRamps.json' with { type: 'json' };
import FLOORS from './stackDeckFloors.json' with { type: 'json' };

/** The streets under these decks on their own level, not on AHN's climb between the banks (stage-under-rail.ts --stack). */
export const STACK_FLOORS = FLOORS as unknown as readonly UnderRailFloor[];

/** Where AHN slopes down before one of these decks and the road's embankment does not (stage-embankments.ts --stack). */
export const STACK_RAMPS = RAMPS as unknown as readonly Embankment[];

export interface StackDeckFile { /** Way decks laid at the banks' level under a bridge that stands metres higher: these pieces take their place. */ drop?: string[]; decks: { /** The OSM way and the piece's number along it. */ id: string; name?: string; p: number[][] }[] }
export const STACK_DECKS = DATA as StackDeckFile;
export interface PlacedStackDeck { id: string; name: string; pts: Vec2[]; z: number[]; box: [number, number, number, number]; /** Another piece carries on from its first, its last point. */ joined: [boolean, boolean] }
/** A cell places the pieces this near it, metres: more than any deck's half-width with its survey edges. */
export const STACK_DECK_REACH_M = 60;
type Box = readonly [number, number, number, number];
/** A piece's line may lie this far from the road polygon it carries, metres: half a motorway's carriageway and its verge. */
const RAISED_NEAR_M = 20;
/**
 * The boxes of a cell's own raised road polygons that run on past STACK_DECK_REACH_M. Such a polygon is drawn whole by the
 * cell of its middle (overhangs.ts cuts only ground polygons), so that cell needs the decks under all of it: without them
 * the A10 fell off its deck to the ground 60 m past the border (4_-1, 52.35965, 4.96786).
 */
export function raisedPast(cell: Pick<RoadCell, 'surfaces'> | null | undefined, rect: Box): Box[] {
  const r = STACK_DECK_REACH_M;
  return (cell?.surfaces ?? []).flatMap(s => {
    if (!(s.h >= 1)) return [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (const [x, y] of decodeRoadLine(s.r[0])) { x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
    return x0 < rect[0] - r || y0 < rect[1] - r || x1 > rect[2] + r || y1 > rect[3] + r ? [[x0, y0, x1, y1] as const] : [];
  });
}
/** Does a cell load a piece whose line has this box: near the cell, or under a raised road polygon of its own (`past`, raisedPast)? */
export function reachesPiece(b: Box, rect: Box, past: readonly Box[] = []): boolean {
  const meets = (q: Box, m: number) => b[0] <= q[2] + m && b[2] >= q[0] - m && b[1] <= q[3] + m && b[3] >= q[1] - m;
  return meets(rect, STACK_DECK_REACH_M) || past.some(q => meets(q, RAISED_NEAR_M));
}
/** Whether a cell loads this piece itself (groundStore.ts planWayDecks), whatever other cells its store built before: the cell may depend on no other. */
export function standingReaches(p: Pick<DeckProfile, 'x' | 'y'>, rect: Box, past: readonly Box[] = []): boolean {
  return reachesPiece([Math.min(...p.x), Math.min(...p.y), Math.max(...p.x), Math.max(...p.y)], rect, past);
}
/** An end this far over the ground is held: the next piece, or the next way's deck, carries on there. */
export const HELD_END_M = 0.5;
/** Two pieces meet where their ends lie this near each other, metres. */
const MEET_M = 0.5;
/** A piece that nowhere stands this far over the ground is no deck. */
export const STACK_LIFT_MIN_M = 0.6;

export function placeStackDecks(file: StackDeckFile, project: (p: LngLat) => Vec2, datumNAP: number): PlacedStackDeck[] {
  const placed = file.decks.map(d => {
    const pts = d.p.map(q => project([q[0], q[1]])), xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    return { id: d.id, name: d.name ?? '', pts, z: d.p.map(q => q[2] - datumNAP), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as PlacedStackDeck['box'], joined: [false, false] as PlacedStackDeck['joined'] };
  });
  const ends = placed.flatMap((d, i) => ([0, 1] as const).map(e => {
    const n = d.pts.length, p = d.pts[e ? n - 1 : 0], q = d.pts[e ? n - 2 : 1], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    return { i, e, p, out: [(p[0] - q[0]) / l, (p[1] - q[1]) / l] };
  }));
  // Carries on: two ways that part at one point start side by side, and neither is past the other's end.
  for (const a of ends) placed[a.i].joined[a.e] = ends.some(b => b.i !== a.i && Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) < MEET_M && a.out[0] * b.out[0] + a.out[1] * b.out[1] < -0.7);
  return placed;
}

/**
 * The piece as a dry way deck: its narrow core (the survey's deck polygon sets the width), its top at the measured level,
 * never under the ground. Where it stands clear the ground under it stays drawn (DeckProfile.under), street or not: a
 * viaduct over a field has a field below.
 */
export function stackDeckProfile(d: PlacedStackDeck, ground: (x: number, y: number) => number): DeckProfile | null {
  const X: number[] = [], Y: number[] = [], Z: number[] = [], S: number[] = [];
  for (let i = 0; i + 1 < d.pts.length; i++) {
    const [ax, ay] = d.pts[i], [bx, by] = d.pts[i + 1], l = Math.hypot(bx - ax, by - ay), n = Math.max(1, Math.ceil(l / WAY_DECK_STEP_M));
    for (let j = i ? 1 : 0; j <= n; j++) { const t = j / n; X.push(ax + (bx - ax) * t); Y.push(ay + (by - ay) * t); Z.push(d.z[i] + (d.z[i + 1] - d.z[i]) * t); S.push(S.length ? S[S.length - 1] + l / n : 0); }
  }
  const n = X.length;
  if (n < 3) return null;
  const g = X.map((x, i) => ground(x, Y[i])), top = Z.map((z, i) => Math.max(z, g[i])), len = S[n - 1] || 1;
  if (!top.some((z, i) => z - g[i] >= STACK_LIFT_MIN_M)) return null;
  const under: [number, number][] = [];
  for (let i = 0, a = -1, peak = 0; i <= n; i++) {
    const c = i < n ? top[i] - g[i] : -1;
    if (c >= PASS_EXTEND_M) { if (a < 0) { a = i; peak = 0; } peak = Math.max(peak, c); continue; }
    if (a >= 0 && peak >= PASS_CLEAR_M && i - 1 > a) under.push([S[a], S[i - 1]]);
    a = -1;
  }
  return {
    id: `OSM${d.id}`, name: d.name, family: DRY_WAY_DECK, x: Float64Array.from(X), y: Float64Array.from(Y), s: Float64Array.from(S),
    h: Float64Array.from(top, (z, i) => z - (g[0] + (g[n - 1] - g[0]) * S[i] / len)), halfWidth: new Float64Array(n).fill(DRY_CORE_HALF_M),
    water: null, deck: [0, S[n - 1]], ...(under.length ? { under } : {}), heldEnds: [top[0] - g[0] >= HELD_END_M, top[n - 1] - g[n - 1] >= HELD_END_M], joinedEnds: d.joined,
    bbox: [d.box[0] - DRY_CORE_HALF_M, d.box[1] - DRY_CORE_HALF_M, d.box[2] + DRY_CORE_HALF_M, d.box[3] + DRY_CORE_HALF_M],
  };
}
