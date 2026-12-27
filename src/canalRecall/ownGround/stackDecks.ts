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
export interface PlacedStackDeck { id: string; name: string; pts: Vec2[]; z: number[]; box: [number, number, number, number]; /** Another piece carries on from its first, its last point. */ joined: [boolean, boolean]; /** The wedge at a joined end's bend (DeckProfile.joinTurns). */ turns: [number, number] }
/** A cell places the pieces this near it, metres: more than any deck's half-width with its survey edges. */
export const STACK_DECK_REACH_M = 60;
/** Whether a cell loads this piece itself (groundStore.ts planWayDecks), whatever other cells its store built before: the cell may depend on no other. */
export function standingReaches(p: Pick<DeckProfile, 'x' | 'y'>, rect: readonly [number, number, number, number]): boolean {
  const r = STACK_DECK_REACH_M;
  return Math.min(...p.x) <= rect[2] + r && Math.max(...p.x) >= rect[0] - r && Math.min(...p.y) <= rect[3] + r && Math.max(...p.y) >= rect[1] - r;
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
    return { id: d.id, name: d.name ?? '', pts, z: d.p.map(q => q[2] - datumNAP), box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as PlacedStackDeck['box'], joined: [false, false] as PlacedStackDeck['joined'], turns: [0, 0] as PlacedStackDeck['turns'] };
  });
  const ends = placed.flatMap((d, i) => ([0, 1] as const).map(e => {
    const n = d.pts.length, p = d.pts[e ? n - 1 : 0], q = d.pts[e ? n - 2 : 1], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    return { i, e, p, out: [(p[0] - q[0]) / l, (p[1] - q[1]) / l] };
  }));
  // Carries on: two ways that part at one point start side by side, and neither is past the other's end.
  for (const a of ends) for (const b of ends) {
    const along = -(a.out[0] * b.out[0] + a.out[1] * b.out[1]);
    if (b.i === a.i || Math.hypot(a.p[0] - b.p[0], a.p[1] - b.p[1]) >= MEET_M || along <= 0.7) continue;
    placed[a.i].joined[a.e] = true;
    // Each piece takes its half of the wedge on the outside of the bend: the left side of a turn to the right.
    const [from, to] = a.e ? [a.out, b.out] : [b.out, a.out], right = from[0] * -to[1] - from[1] * -to[0] < 0, half = Math.tan(Math.acos(Math.min(1, along)) / 2);
    if (half > Math.abs(placed[a.i].turns[a.e])) placed[a.i].turns[a.e] = right ? half : -half;
  }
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
    water: null, deck: [0, S[n - 1]], ...(under.length ? { under } : {}), heldEnds: [top[0] - g[0] >= HELD_END_M, top[n - 1] - g[n - 1] >= HELD_END_M], joinedEnds: d.joined, joinTurns: d.turns,
    bbox: [d.box[0] - DRY_CORE_HALF_M, d.box[1] - DRY_CORE_HALF_M, d.box[2] + DRY_CORE_HALF_M, d.box[3] + DRY_CORE_HALF_M],
  };
}
