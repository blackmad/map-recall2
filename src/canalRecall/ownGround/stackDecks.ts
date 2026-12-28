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
import { LANDING_TAIL_M, type Vec2 } from './surface.js';
import { DRY_CORE_HALF_M, DRY_WAY_DECK, PASS_CLEAR_M, PASS_EXTEND_M, WAY_DECK_STEP_M } from './wayDecks.js';
import { decodeRoadLine, type RoadCell } from './roadCells.js';
import type { UnderRailFloor } from './underRail.js';
import DATA from './stackDecks.json' with { type: 'json' };
import type { Embankment } from './embankment.js';
import RAMPS from './stackDeckRamps.json' with { type: 'json' };
import FLOORS from './stackDeckFloors.json' with { type: 'json' };
import ENDS from './deckEnds.json' with { type: 'json' };

/** The streets under these decks on their own level, not on AHN's climb between the banks (stage-under-rail.ts --stack). */
export const STACK_FLOORS = FLOORS as unknown as readonly UnderRailFloor[];

export interface StackDeckFile { /** Way decks laid at the banks' level under a bridge that stands metres higher: these pieces take their place. */ drop?: string[]; decks: { /** The OSM way and the piece's number along it. */ id: string; name?: string; p: number[][] }[] }
export const STACK_DECKS = DATA as StackDeckFile;
/** Where AHN slopes down before one of these decks and the road's embankment does not (stage-embankments.ts --stack). */
/** Each ramp with the level of its own bridge's end, when that lies within RAMP_AT_DECK_M of the ramp's start. */
const RAMP_AT_DECK_M = 5;
export const STACK_RAMPS: readonly Embankment[] = (() => {
  const ends = new Map<string, [number, number, number][]>(), kx = 111_320 * Math.cos(52.35 * Math.PI / 180);
  for (const d of STACK_DECKS.decks) { const way = d.id.replace(/-\d+$/, ''), list = ends.get(way) ?? []; list.push(d.p[0] as [number, number, number], d.p[d.p.length - 1] as [number, number, number]); ends.set(way, list); }
  return (RAMPS as unknown as readonly Embankment[]).map(r => {
    let near = RAMP_AT_DECK_M, deck: number | undefined;
    for (const e of ends.get(r.id.slice(1).split('@')[0]) ?? []) { const d = Math.hypot((e[0] - r.pts[0][0]) * kx, (e[1] - r.pts[0][1]) * 111_320); if (d < near) { near = d; deck = e[2]; } }
    return deck === undefined ? { ...r, unsure: true } : { ...r, deck };
  });
})();
/**
 * A deck's declared end (step 7; stage-deck-ends.ts): the line where the deck's level and the ground's meet. AHN has no ground under a
 * bridge, and its hole runs on 1 to 12 m past the measured deck: the road fell into it behind the bridge. `p` goes on from the piece's
 * end along the road to the line, with the deck's level at each point; the last one is the `pin` both sides take, over the whole `line`.
 * Data alone, by place, so a resolver can take the same lines over.
 */
export interface DeckEnd { id: string; end: 0 | 1; p: [number, number, number][]; line: [LngLat, LngLat]; /** m NAP */ pin: number; basis: 'measured' | 'derived' | 'guessed'; joins: string; /** The share of the ground round the line where the height data lies in stripes (stage-deck-ends.ts stripedShare). */ striped?: number; /** The share of it where the height data steps by 8 to 35 cm of its own (unevenShare). */ uneven?: number }
export const DECK_ENDS = ENDS.ends as unknown as readonly DeckEnd[];
/** Two decks side by side whose surveyed paving touches (the road and the cycle path of the Zuiderzeeweg): the line where they meet, with the height both take there, m NAP. */
export interface DeckSide { decks: [string, string]; line: [number, number, number][] }
export const DECK_SIDES = ENDS.sides as unknown as readonly DeckSide[];
/** This far past the end of a side line a deck's lean is gone, metres; it is whole for the first half. */
export const SIDE_FADE_M = 8;
/** DeckProfile.leans from the side lines (scene coordinates) of a deck with stations x, y, its top at `top`. */
export function leansOf(x: ArrayLike<number>, y: ArrayLike<number>, top: ArrayLike<number>, sides: readonly { pts: readonly Vec2[]; z: readonly number[] }[]): NonNullable<DeckProfile['leans']> {
  const n = x.length, side = () => ({ d: new Float64Array(n).fill(1), z: new Float64Array(n), met: new Uint8Array(n) }), out = { left: side(), right: side() }, near = { left: new Float64Array(n).fill(Infinity), right: new Float64Array(n).fill(Infinity) };
  for (const { pts, z } of sides) for (let i = 0; i < n; i++) {
    const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), ax = x[b] - x[a], ay = y[b] - y[a], l = Math.hypot(ax, ay) || 1;
    let best = Infinity, px = 0, py = 0, pz = 0;
    for (let k = 1; k < pts.length; k++) {
      const [qx, qy] = pts[k - 1], dx = pts[k][0] - qx, dy = pts[k][1] - qy, t = Math.max(0, Math.min(1, ((x[i] - qx) * dx + (y[i] - qy) * dy) / (dx * dx + dy * dy || 1))), d = Math.hypot(qx + dx * t - x[i], qy + dy * t - y[i]);
      if (d < best) { best = d; px = qx + dx * t; py = qy + dy * t; pz = z[k - 1] + (z[k] - z[k - 1]) * t; }
    }
    const along = Math.abs((px - x[i]) * ax + (py - y[i]) * ay) / l, across = (ax * (py - y[i]) - ay * (px - x[i])) / l, on = across >= 0 ? 'left' : 'right', d = Math.abs(across);
    if (along >= SIDE_FADE_M || d >= near[on][i]) continue;
    near[on][i] = d; out[on].d[i] = Math.max(0.5, d); out[on].z[i] = (pz - top[i]) * Math.min(1, 2 * (1 - along / SIDE_FADE_M)); out[on].met[i] = along < 1 ? 1 : 0;
  }
  return out;
}
/** Two decks that share a side line each lift the street this far past it, metres. */
export const SEAM_M = 0.3;
/**
 * The edges for the lift alone (DeckProfile.rideEdges) of a deck with side lines. Each deck stopped a few centimetres short of the line,
 * and the ground below came through between them: a slot 20 cm wide and up to 3.5 m deep along the viaduct (52.318672, 4.961664).
 */
export function seamEdges(p: Pick<DeckProfile, 'halfWidth' | 'edges' | 'rideEdges' | 'leans'>): { left: Float64Array; right: Float64Array } | null {
  if (!p.leans) return null;
  let any = false; const from = p.rideEdges ?? p.edges, one = (on: 'left' | 'right') => Float64Array.from(p.halfWidth, (hw, i) => { const w = Math.max(hw, from?.[on][i] ?? 0), { d, met } = p.leans![on]; if (!met?.[i] || w >= d[i] + SEAM_M) return w; any = true; return d[i] + SEAM_M; });
  const left = one('left'), right = one('right');
  return any ? { left, right } : null;
}
/** What drapes on the land asks the relief itself this near a declared line, metres: the land grid's quads are 5 m. */
export const END_NEAR_M = 7.5;
/** The last metres of that, over which the street's lift onto the grid (groundCell.ts liftToGrid) runs out. */
export const END_NEAR_FADE_M = 3;
/**
 * An end with more of the ground round it in stripes than this keeps the land grid, which evens them out: by the Europaboulevard (52.339031,
 * 4.890802) two levels some 65 cm apart come in turn, 1 to 3 m wide, and the street followed them.
 */
export const STRIPED_SHARE = 0.25;
/** Beside an end with more of the ground round it uneven than this, relief a little over the land grid does not count (groundCell.ts overGridBy). Elsewhere that made steps, it took none out. */
export const UNEVEN_SHARE = 0.01;
/** `uneven`: how near the lines of the uneven ends alone. */
export type EndsNear = ((x: number, y: number) => number) & { uneven?: (x: number, y: number) => number };
/** How near a declared end's line a point is: 0 from END_NEAR_M on, 1 from END_NEAR_FADE_M nearer. */
export function deckEndsNear(all: readonly (Pick<DeckEnd, 'line'> & Pick<DeckEnd, 'striped' | 'uneven'>)[], project: (p: LngLat) => Vec2): EndsNear | undefined {
  const ends = all.filter(e => !((e.striped ?? 0) > STRIPED_SHARE)), rough = ends.filter(e => (e.uneven ?? 0) > UNEVEN_SHARE), near = nearLines(ends, project), uneven = nearLines(rough, project);
  return near && Object.assign(near, uneven ? { uneven } : {});
}
function nearLines(ends: readonly Pick<DeckEnd, 'line'>[], project: (p: LngLat) => Vec2): ((x: number, y: number) => number) | undefined {
  if (!ends.length) return undefined;
  const reach = END_NEAR_M, B = 64, key = (i: number, j: number) => i * 65536 + j, buckets = new Map<number, [Vec2, Vec2][]>();
  for (const { line } of ends) {
    const a = project(line[0]), b = project(line[1]);
    for (let i = Math.floor((Math.min(a[0], b[0]) - reach) / B); i <= Math.floor((Math.max(a[0], b[0]) + reach) / B); i++) for (let j = Math.floor((Math.min(a[1], b[1]) - reach) / B); j <= Math.floor((Math.max(a[1], b[1]) + reach) / B); j++) { const k = key(i, j), l = buckets.get(k); if (l) l.push([a, b]); else buckets.set(k, [[a, b]]); }
  }
  return (x, y) => {
    let d = Infinity;
    for (const [a, b] of buckets.get(key(Math.floor(x / B), Math.floor(y / B))) ?? []) {
      const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / (dx * dx + dy * dy || 1)));
      d = Math.min(d, Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y));
    }
    return Math.max(0, Math.min(1, (reach - d) / END_NEAR_FADE_M));
  };
}

export interface PlacedStackDeck { id: string; name: string; pts: Vec2[]; z: number[]; box: [number, number, number, number]; /** Another piece carries on from its first, its last point. */ joined: [boolean, boolean]; /** The wedge at a joined end's bend (DeckProfile.joinTurns). */ turns: [number, number]; /** DeckProfile.landing, of a piece with a declared end. */ landing?: [number, number]; /** Its side lines, scene coordinates. */ sides?: { pts: Vec2[]; z: number[] }[] }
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
/**
 * The station a deck was measured from, past the way to its declared end. The square it lies in draws the deck: a declared end 2 m over the
 * border gave a bridge to the next square, away from its own road (52.312055, 4.958885).
 */
export function measuredStart(p: Pick<DeckProfile, 's' | 'landing'>): number {
  const land = p.landing?.[0] ?? 0;
  return land ? Math.max(0, p.s.findIndex(s => s >= land - 0.01)) : 0;
}

/**
 * The stretches at a deck's declared ends that lie on the ground or just over it, as stations: from the profile's end to where it stands
 * clear of a street below (DeckProfile.under). There one surface shows, the bridge's own road.
 */
export function landedStretches(p: Pick<DeckProfile, 's' | 'under' | 'landing'>): [number, number][] {
  const last = p.s[p.s.length - 1], under = p.under ?? [], out: [number, number][] = [];
  if (p.landing?.[0]) out.push([0, Math.min(last, ...under.map(u => u[0]))]);
  if (p.landing?.[1]) out.push([Math.max(0, ...under.map(u => u[1])), last]);
  return out.filter(([a, b]) => b - a > 0.5);
}
/** An end this far over the ground is held: the next piece, or the next way's deck, carries on there. */
export const HELD_END_M = 0.5;
/** Two pieces meet where their ends lie this near each other, metres. */
const MEET_M = 0.5;
/** A piece that nowhere stands this far over the ground is no deck. */
export const STACK_LIFT_MIN_M = 0.6;

export function placeStackDecks(file: StackDeckFile, project: (p: LngLat) => Vec2, datumNAP: number, ends: readonly DeckEnd[] = [], sides: readonly DeckSide[] = []): PlacedStackDeck[] {
  const beside = new Map<string, { pts: Vec2[]; z: number[] }[]>();
  for (const s of sides) { const at = { pts: s.line.map(q => project([q[0], q[1]])), z: s.line.map(q => q[2] - datumNAP) }; for (const id of s.decks) (beside.get(id) ?? beside.set(id, []).get(id)!).push(at); }
  const declared = new Map(ends.map(e => [`${e.id} ${e.end}`, e]));
  const placed = file.decks.map((d): PlacedStackDeck => {
    const pts = d.p.map(q => project([q[0], q[1]])), z = d.p.map(q => q[2] - datumNAP), landing: [number, number] = [0, 0];
    for (const end of [0, 1] as const) {
      const e = declared.get(`${d.id} ${end}`);
      if (!e?.p.length) continue;
      let at = end ? pts[pts.length - 1] : pts[0], from = at;
      const put = (p: Vec2, v: number) => { landing[end] += Math.hypot(p[0] - at[0], p[1] - at[1]); from = at; at = p; if (end) { pts.push(p); z.push(v); } else { pts.unshift(p); z.unshift(v); } };
      for (const q of e.p) put(project([q[0], q[1]]), q[2] - datumNAP);
      // The tail past the line: the ground's own level (stackDeckProfile).
      const l = Math.hypot(at[0] - from[0], at[1] - from[1]) || 1;
      put([at[0] + (at[0] - from[0]) / l * LANDING_TAIL_M, at[1] + (at[1] - from[1]) / l * LANDING_TAIL_M], NaN);
    }
    const xs = pts.map(q => q[0]), ys = pts.map(q => q[1]);
    return { id: d.id, name: d.name ?? '', pts, z, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], joined: [false, false], turns: [0, 0], ...(landing[0] || landing[1] ? { landing } : {}), ...(beside.has(d.id) ? { sides: beside.get(d.id)! } : {}) };
  });
  // A declared end lies on the ground: nothing carries on from it.
  const tips = placed.flatMap((d, i) => ([0, 1] as const).filter(e => !d.landing?.[e]).map(e => {
    const n = d.pts.length, p = d.pts[e ? n - 1 : 0], q = d.pts[e ? n - 2 : 1], l = Math.hypot(p[0] - q[0], p[1] - q[1]) || 1;
    return { i, e, p, out: [(p[0] - q[0]) / l, (p[1] - q[1]) / l] };
  }));
  // Carries on: two ways that part at one point start side by side, and neither is past the other's end.
  for (const a of tips) for (const b of tips) {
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
  const g = X.map((x, i) => ground(x, Y[i])), top = Z.map((z, i) => (z === z ? Math.max(z, g[i]) : g[i])), len = S[n - 1] || 1;
  if (!top.some((z, i) => z - g[i] >= STACK_LIFT_MIN_M)) return null;
  const under: [number, number][] = [];
  for (let i = 0, a = -1, peak = 0; i <= n; i++) {
    const c = i < n ? top[i] - g[i] : -1;
    if (c >= PASS_EXTEND_M) { if (a < 0) { a = i; peak = 0; } peak = Math.max(peak, c); continue; }
    if (a >= 0 && peak >= PASS_CLEAR_M && i - 1 > a) under.push([S[a], S[i - 1]]);
    a = -1;
  }
  // The kit draws the bridge up to a declared line, not over the tail (groundCell.ts kitDeck).
  const tail = (e: 0 | 1) => (d.landing?.[e] ? LANDING_TAIL_M : 0), land = d.landing;
  return {
    id: `OSM${d.id}`, name: d.name, family: DRY_WAY_DECK, x: Float64Array.from(X), y: Float64Array.from(Y), s: Float64Array.from(S),
    h: Float64Array.from(top, (z, i) => z - (g[0] + (g[n - 1] - g[0]) * S[i] / len)), halfWidth: new Float64Array(n).fill(DRY_CORE_HALF_M),
    water: null, deck: [0, S[n - 1]], ...(under.length ? { under } : {}), heldEnds: [!land?.[0] && top[0] - g[0] >= HELD_END_M, !land?.[1] && top[n - 1] - g[n - 1] >= HELD_END_M], joinedEnds: d.joined, joinTurns: d.turns,
    ...(d.sides ? { leans: leansOf(X, Y, top, d.sides) } : {}),
    ...(land ? { landing: land, core: [tail(0), S[n - 1] - tail(1)] as [number, number] } : {}),
    bbox: [d.box[0] - DRY_CORE_HALF_M, d.box[1] - DRY_CORE_HALF_M, d.box[2] + DRY_CORE_HALF_M, d.box[3] + DRY_CORE_HALF_M],
  };
}
