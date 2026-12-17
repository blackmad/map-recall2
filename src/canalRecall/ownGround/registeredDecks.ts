// Registered dry decks (lane viaduct-decks-20261217, Lane 0 "ground and viaducts" sub-lane 0-B1): a bridge way over land
// inside a reviewed crossing record's road deck polygon (crossings.ts) becomes a deck that carries its road, lane paint
// and railings, at the record's measured levels. Pure, DOM-free.
//
// David 2026-12-17: viaducts turn on record by record, and he rides the named places before any default changes. So
// this is a third state of `dryWayDecks` (groundStore.ts), `?dryWayDecks=registered`, off by default; off, nothing here
// runs and every cell is byte-identical (scripts/own-ground/hash-cells.ts).
//
// The census (docs/reports/ground-viaduct-baseline-20261217.md on lane/ground-census-20261217) found 55 registered
// viaducts, 34 still with >= 1 m of defect: the saddle AHN draws under every deck (the relief interpolated across the
// hole under it) and the street under it lifted or flush. Three parts, one record:
//
//   floor   under each deck ring the relief never stands above the record's `heights.streetUnder` (groundV2Caps.ts
//           reliefCapIndex, the bake's caps, the same rings): the street passing under is at its measured level.
//           Caps only lower (the Orlyplein rule: docs/ground-v2.md "Floor caps").
//   deck    the bridge way's stretch inside the ring is a way deck (DRY_WAY_DECK family, `registered` set: its kit,
//           parapets over the streets under it, is drawn) whose top follows the record's `heights.gradeSides` (the
//           carried way's level just past each end, projected onto the way within GRADE_REACH_M), else its `deckTop`;
//           a chain inside a record longer than GRADE_CHAIN_MAX_M (a curved motorway viaduct, the Westrandweg's kind)
//           takes neither: it lies on the chord between the AHN relief at its two ends (the embankments' tops).
//   under   the stretch is the deck's way-end range (DeckProfile.wayEnds): the streets crossing under it open hole windows
//           (groundStore.ts wayEndWindows) where they drape on the capped relief, the deck's own road stays on the deck.

import type { DeckProfile } from '../elevation/bridgeDeck.js';
import { insideRing, type Carries, type CrossingRuntime, type LngLat } from './crossings.js';
import type { Vec2 } from './surface.js';
import { ABUTMENT_M, APPROACH_M, DRY_WAY_DECK, WAY_DECK_STEP_M, type WayDeckInput } from './wayDecks.js';

/** The carried kinds a registered dry deck is built for (rail, metro and tram decks are railSpans.ts's, via crossingIndex). */
export const ROAD_CARRIES: ReadonlySet<Carries> = new Set<Carries>(['road', 'motorway', 'cycle', 'foot']);
/** A bridge way's stretch inside a record's deck shorter than this is no deck (a way grazing the ring's corner), metres. */
export const REGISTERED_MIN_RUN_M = 4;
/** A grade side farther than this from the way's line is another carriageway's (or the rail's), metres. */
export const GRADE_REACH_M = 30;
/** A stretch inside one record longer than this lies on the AHN relief at its ends, not on the record's levels, metres. */
export const GRADE_CHAIN_MAX_M = 150;

/** A record's road deck in the local frame, its levels in scene z (NAP − the relief's datum). */
export interface RegisteredDeck {
  id: string;
  ring: Vec2[];
  box: [number, number, number, number];
  carries: Carries;
  /** heights.streetUnder (scene z). */
  streetZ?: number;
  /** heights.deckTop (scene z). */
  deckTopZ?: number;
  /** heights.gradeSides (scene z). */
  grades: { at: Vec2; z: number }[];
}

/** The road decks of the reviewed records (not `level` or `none`), placed with `project`. */
export function registeredRoadDecks(records: readonly CrossingRuntime[], project: (p: LngLat) => Vec2, datumNAP: number): RegisteredDeck[] {
  const out: RegisteredDeck[] = [];
  for (const r of records) {
    if (!r.reviewed || r.kind === 'level' || r.kind === 'none') continue;
    const h = r.heights, grades = (h.gradeSides ?? []).map(g => ({ at: project(g.at), z: g.z - datumNAP }));
    for (const d of r.plan.decks) {
      if (!ROAD_CARRIES.has(d.carries)) continue;
      const ring = d.ring.map(project), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
      out.push({
        id: r.id, ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], carries: d.carries, grades,
        ...(h.streetUnder !== undefined ? { streetZ: h.streetUnder - datumNAP } : {}), ...(h.deckTop !== undefined ? { deckTopZ: h.deckTop - datumNAP } : {}),
      });
    }
  }
  return out;
}

/** The first registered deck whose ring holds (x, y). */
export function registeredDeckAt(decks: readonly RegisteredDeck[], x: number, y: number): RegisteredDeck | null {
  for (const d of decks) if (x >= d.box[0] && x <= d.box[2] && y >= d.box[1] && y <= d.box[3] && insideRing(d.ring, x, y)) return d;
  return null;
}

/** Does any registered deck's box meet the polyline's box? (a cheap pre-test) */
export function nearRegistered(decks: readonly RegisteredDeck[], points: readonly Vec2[]): boolean {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return decks.some(d => d.box[0] <= x1 && x0 <= d.box[2] && d.box[1] <= y1 && y0 <= d.box[3]);
}

/**
 * The deck's target top along the stations (scene z), or null where the record gives none: the grade sides projected
 * onto the line (nearest station, within GRADE_REACH_M), linear between them by station and level past the outermost;
 * one grade side or none: the record's deckTop (flat), else null. A stretch longer than GRADE_CHAIN_MAX_M: null.
 */
export function gradeTarget(x: ArrayLike<number>, y: ArrayLike<number>, s: ArrayLike<number>, run: readonly [number, number], deck: Pick<RegisteredDeck, 'grades' | 'deckTopZ'>): ((s: number) => number) | null {
  if (run[1] - run[0] > GRADE_CHAIN_MAX_M) return null;
  const knots: [number, number][] = [];
  for (const g of deck.grades) {
    let best = Infinity, at = -1;
    for (let i = 0; i < s.length; i++) { const d = Math.hypot(x[i] - g.at[0], y[i] - g.at[1]); if (d < best) { best = d; at = i; } }
    if (at >= 0 && best <= GRADE_REACH_M) knots.push([s[at], g.z]);
  }
  knots.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
  // Two grade sides at one station (both carriageways' ends): their mean.
  const merged: [number, number][] = [];
  for (const k of knots) { const l = merged[merged.length - 1]; if (l && Math.abs(l[0] - k[0]) < 1) { l[1] = (l[1] + k[1]) / 2; } else merged.push([k[0], k[1]]); }
  if (merged.length >= 2) return (v: number) => {
    if (v <= merged[0][0]) return merged[0][1];
    for (let i = 1; i < merged.length; i++) if (v <= merged[i][0]) { const [s0, z0] = merged[i - 1], [s1, z1] = merged[i]; return z0 + (z1 - z0) * (v - s0) / ((s1 - s0) || 1); }
    return merged[merged.length - 1][1];
  };
  if (deck.deckTopZ !== undefined) { const z = deck.deckTopZ; return () => z; }
  if (merged.length === 1) { const z = merged[0][1]; return () => z; }
  return null;
}

/**
 * The deck for one bridge way (a joined chain) inside a registered road deck, or null: no REGISTERED_MIN_RUN_M stretch
 * inside one record's road decks, or a station of it `claimed` (a measured deck, a flat footprint, another deck there).
 * Stations every WAY_DECK_STEP_M, APPROACH_M past the way's ends straight; the deck span the stretch plus ABUTMENT_M at
 * each end; `h` the target top (gradeTarget) over the chord between `ground` at the line's ends, never under it.
 */
export function registeredDeckProfile(w: WayDeckInput, decks: readonly RegisteredDeck[], ground: (x: number, y: number) => number, claimed: (x: number, y: number) => boolean): DeckProfile | null {
  if (w.points.length < 2 || !nearRegistered(decks, w.points)) return null;
  const pts: Vec2[] = [];
  for (let i = 0; i + 1 < w.points.length; i++) {
    const [ax, ay] = w.points[i], [bx, by] = w.points[i + 1], n = Math.max(1, Math.ceil(Math.hypot(bx - ax, by - ay) / WAY_DECK_STEP_M));
    for (let j = i === 0 ? 0 : 1; j <= n; j++) pts.push([ax + (bx - ax) * j / n, ay + (by - ay) * j / n]);
  }
  if (pts.length < 2) return null;
  const extend = (end: 0 | 1): Vec2[] => {
    const a = end === 0 ? pts[1] : pts[pts.length - 2], b = end === 0 ? pts[0] : pts[pts.length - 1];
    const l = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1, u: Vec2 = [(b[0] - a[0]) / l, (b[1] - a[1]) / l], out: Vec2[] = [];
    for (let d = WAY_DECK_STEP_M; d <= APPROACH_M + 1e-6; d += WAY_DECK_STEP_M) out.push([b[0] + u[0] * d, b[1] + u[1] * d]);
    return out;
  };
  const lead = extend(0).reverse(), all = [...lead, ...pts, ...extend(1)], n = all.length;
  // The approaches past the way's ends count too: a bridge way that stops at the ring's edge where the next way takes
  // the deck on keeps its deck to the ring (the Piet Kranenbergpad ring decks' clearance needs them).
  const at = all.map(p => registeredDeckAt(decks, p[0], p[1]));
  // The stretch: the first to the last station inside any record's road deck (a ring deck's motorway runs on from the
  // south abutment's record into the ring decks' record: one deck). Its record (for the id and deckTop): the one most
  // stations lie in; its grade sides: every touched record's.
  const count = new Map<string, number>();
  for (const d of at) if (d) count.set(d.id, (count.get(d.id) ?? 0) + 1);
  if (!count.size) return null;
  const id = [...count].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
  const first = at.findIndex(d => !!d), last = n - 1 - [...at].reverse().findIndex(d => !!d);
  if ((last - first) * WAY_DECK_STEP_M < REGISTERED_MIN_RUN_M) return null;
  for (let k = first; k <= last; k++) if (claimed(all[k][0], all[k][1])) return null;
  const x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n).fill(w.halfWidth);
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (let i = 0; i < n; i++) {
    x[i] = all[i][0]; y[i] = all[i][1]; s[i] = i === 0 ? 0 : s[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
    bx0 = Math.min(bx0, x[i] - w.halfWidth); by0 = Math.min(by0, y[i] - w.halfWidth); bx1 = Math.max(bx1, x[i] + w.halfWidth); by1 = Math.max(by1, y[i] + w.halfWidth);
  }
  const run: [number, number] = [s[first], s[last]], deck: [number, number] = [Math.max(0, run[0] - ABUTMENT_M), Math.min(s[n - 1], run[1] + ABUTMENT_M)];
  const rec = decks.find(d => d.id === id)!, grades: RegisteredDeck['grades'] = [];
  for (const rid of [...count.keys()].sort()) { const r = decks.find(d => d.id === rid)!; grades.push(...r.grades); }
  const target = gradeTarget(x, y, s, run, { grades, ...(rec.deckTopZ !== undefined ? { deckTopZ: rec.deckTopZ } : {}) });
  if (target) {
    const z0 = ground(x[0], y[0]), z1 = ground(x[n - 1], y[n - 1]), len = s[n - 1] || 1;
    for (let i = 0; i < n; i++) if (s[i] >= deck[0] && s[i] <= deck[1]) h[i] = Math.max(0, target(s[i]) - (z0 + (z1 - z0) * s[i] / len));
  }
  return {
    id: `OSM${w.id}`, name: w.name, family: DRY_WAY_DECK, x, y, s, h, halfWidth: hw, water: null, deck, bbox: [bx0, by0, bx1, by1],
    wayEnds: [run], registered: id,
  };
}
