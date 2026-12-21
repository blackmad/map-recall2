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
//
// Round 2 (2026-12-17, decided: registered decks do not depend on the OSM bridge tag):
//   carried the ways a deck carries are the bridge-tagged ones and the untagged ones whose approaches stand at the deck's
//           level (carriedStretches; the record's `game.carriedWays` overrides it). Overschiestraat and the Changiweg
//           ramps have no bridge tag in OSM.
//   ends    a way end inside a ring runs on to the ring's edge (RING_REACH_MAX_M) and the deck ramps out over the approach
//           past it to the relief at the line's end, so its ease lies on the embankment, not on the floor cap; only onto
//           an approach (the line past the end stands within CARRIED_DECK_TOL_M of the deck's level): a ramp-out into the
//           gap between two decks fell 7 m in 5 m (Schinkel 491212932).
//   taper   the floor caps run down from the ground outside each ring at CAP_GRADE (groundV2Caps.ts taperedCapIndex,
//           `capTaper`), David's ride 2026-12-17 at the Jan van Galenstraat.
//   claims  registered decks do not keep each other off (they share the record's level); a claimed end trims (`trim`).
//   fills   streetDips fills under or reaching a floor cap's ring are not placed (groundStore.ts, underFloorCap).

import type { DeckProfile } from '../elevation/bridgeDeck.js';
import { insideRing, type Carries, type CrossingRuntime, type LngLat } from './crossings.js';
import type { Vec2 } from './surface.js';
import { ABUTMENT_M, APPROACH_M, DRY_WAY_DECK, WAY_DECK_STEP_M, type WayDeckInput } from './wayDecks.js';
import DEFAULT_ROAD_DECKS from './defaultRoadDecks.json' with { type: 'json' };

/** The carried kinds a registered dry deck is built for (rail, metro and tram decks are railSpans.ts's, via crossingIndex). */
export const ROAD_CARRIES: ReadonlySet<Carries> = new Set<Carries>(['road', 'motorway', 'cycle', 'foot']);
/** A bridge way's stretch inside a record's deck shorter than this is no deck (a way grazing the ring's corner), metres. */
export const REGISTERED_MIN_RUN_M = 4;
/** A grade side farther than this from the way's line is another carriageway's (or the rail's), metres. */
export const GRADE_REACH_M = 30;
/** A registered deck's approach past a way end inside a ring runs on to the ring's edge, at most this far, metres. */
export const RING_REACH_MAX_M = 40;
/** A stretch inside one record longer than this lies on the AHN relief at its ends, not on the record's levels, metres. */
export const GRADE_CHAIN_MAX_M = 150;

/**
 * A bridge chain whose way deck crosses at most this much water and runs into a registered road deck is drawn whole as
 * the registered deck (groundStore.ts planWayDecks), metres: a ditch or a canal under the record's structure.
 */
export const REGISTERED_WATER_MAX_M = 40;

/**
 * Is a water way deck far under a registered deck's level (more than CARRIED_DECK_TOL_M under the record's deck top, or
 * its highest grade side)? The way decks over water stand at the banks' level (a canal bridge): the A10's bridge over
 * the Amstel (Ringweg-Zuid 1093952223, 152 m of water) drew at the quay while its record's land span stands 8 m up.
 * The registered deck then takes the whole chain whatever its water's length (groundStore.ts).
 */
export function waterDeckUnder(q: Pick<DeckProfile, 'x' | 'y' | 's' | 'h'>, deck: Pick<RegisteredDeck, 'deckTopZ' | 'grades'>, ground: (x: number, y: number) => number): boolean {
  const level = deck.deckTopZ ?? (deck.grades.length ? Math.max(...deck.grades.map(g => g.z)) : undefined);
  if (level === undefined) return false;
  const n = q.s.length, z0 = ground(q.x[0], q.y[0]), z1 = ground(q.x[n - 1], q.y[n - 1]), len = q.s[n - 1] || 1;
  let top = -Infinity;
  for (let i = 0; i < n; i++) top = Math.max(top, z0 + (z1 - z0) * q.s[i] / len + q.h[i]);
  return level - top > CARRIED_DECK_TOL_M;
}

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
  /** The record's kind (crossings.ts), e.g. road-over-road. */
  kind?: string;
  /** The record's `game.carriedWays` (carriedVerdict's overrides). */
  add?: readonly number[];
  drop?: readonly number[];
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
        id: r.id, ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], carries: d.carries, kind: r.kind, grades,
        ...(h.streetUnder !== undefined ? { streetZ: h.streetUnder - datumNAP } : {}), ...(h.deckTop !== undefined ? { deckTopZ: h.deckTop - datumNAP } : {}),
        ...(r.game?.carriedWays?.add?.length ? { add: r.game.carriedWays.add } : {}), ...(r.game?.carriedWays?.drop?.length ? { drop: r.game.carriedWays.drop } : {}),
      });
    }
  }
  return out;
}

/**
 * The stations of a deck that carry its road for another way's claim test: a registered deck's run inside the rings
 * plus ABUTMENT_M (its ramps out onto the approaches lift the surface but carry no other way), else its deck span.
 */
export function claimSpan(p: Pick<DeckProfile, 'deck' | 'registered' | 'wayEnds'>): readonly [number, number] {
  const r = p.registered ? p.wayEnds?.[0] : undefined;
  return r ? [r[0] - ABUTMENT_M, r[1] + ABUTMENT_M] : p.deck;
}

/** The first registered deck whose ring holds (x, y). */
export function registeredDeckAt(decks: readonly RegisteredDeck[], x: number, y: number): RegisteredDeck | null {
  for (const d of decks) if (x >= d.box[0] && x <= d.box[2] && y >= d.box[1] && y <= d.box[3] && insideRing(d.ring, x, y)) return d;
  return null;
}

/**
 * The reviewed records drawn in default mode although none of their decks covers a lowered street floor
 * (defaultRoadDecks.json, lane default-road-viaducts-20261221): each measured one by one with its deck on, in today's
 * default (no floor caps): check:viaducts no worse than without it, and check-under-decks no newly blocked way under
 * it. The evidence for each is in the JSON (`why`); the records left off, with their reasons, are in `off`.
 */
export const DEFAULT_ROAD_DECK_RECORDS: ReadonlySet<string> = new Set((DEFAULT_ROAD_DECKS.on as { id: string }[]).map(r => r.id));

/**
 * The registered road decks whose crossing record (`d.id`) has at least one deck ring covering a point of a lowered
 * street floor (`underRailFloors.json`), or is listed in `also` (DEFAULT_ROAD_DECK_RECORDS: a city street over the A10
 * crosses only the motorway, no lowered floor). Keeping all sibling decks of a matched record ensures multi-span
 * junctions such as `henk-sneevlietweg-a10-junction` draw their spans over the motorway alongside the spans over side
 * streets, without turning on the crossing register's floor caps or disabling `underRailFloors`.
 */
export function decksOverFloors(decks: readonly RegisteredDeck[], floors: readonly { pts: readonly LngLat[] }[], project: (p: LngLat) => Vec2, also: ReadonlySet<string> = new Set()): RegisteredDeck[] {
  if (!decks.length || (!floors.length && !also.size)) return [];
  const pts = floors.flatMap(f => f.pts.map(project));
  const matched = new Set<string>([...also].filter(id => decks.some(d => d.id === id)));
  for (const d of decks) {
    if (matched.has(d.id)) continue;
    if (pts.some(([x, y]) => x >= d.box[0] && x <= d.box[2] && y >= d.box[1] && y <= d.box[3] && insideRing(d.ring, x, y))) matched.add(d.id);
  }
  return decks.filter(d => matched.has(d.id));
}

/** Does any registered deck's box meet the polyline's box? (a cheap pre-test) */
export function nearRegistered(decks: readonly RegisteredDeck[], points: readonly Vec2[]): boolean {
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const [x, y] of points) { x0 = Math.min(x0, x); y0 = Math.min(y0, y); x1 = Math.max(x1, x); y1 = Math.max(y1, y); }
  return decks.some(d => d.box[0] <= x1 && x0 <= d.box[2] && d.box[1] <= y1 && y0 <= d.box[3]);
}

/**
 * Carried ways (Lane 0, decided 2026-12-17: registered decks do not depend on the OSM bridge tag). A road way with a
 * REGISTERED_MIN_RUN_M stretch inside a record's road deck is carried by the deck when
 *   - the record lists it in `game.carriedWays.add` (and not when it lists it in `drop`, whatever else holds);
 *   - it is tagged bridge, or layer >= 1 (tunnel or layer < 0: never);
 *   - else by levels: the bare relief on the way itself just past its stretch (CARRIED_PROBE_M, outside every
 *     registered ring: the embankment or the ramp it comes in on) stands within CARRIED_DECK_TOL_M of the record's deck
 *     top and at least CARRIED_LIFT_M over its street level. No approach sample (the way ends inside the ring): not
 *     carried (the record's `add` says otherwise).
 * Measured 2026-12-17 over the 27 reviewed records with a road deck (211 ways with >= 4 m inside a ring, labelled by
 * the records' binds.over / binds.under): the untagged carried ways' approaches stand -0.74..+2.15 m from the deck top
 * and >= 3.36 m over the street; the ways passing under, <= 1.79 m over the street and >= 3.57 m under the deck top.
 * Both limits sit in those gaps; every labelled way with an approach sample is classified as its binds say.
 */
export const CARRIED_DECK_TOL_M = 2.5, CARRIED_LIFT_M = 2.5;
/** Approach samples: this far past each end of a way's stretch inside the rings, every metre (outside every ring). */
export const CARRIED_PROBE_M: readonly [number, number] = [2, 12];

/** An OSM road way as carriedVerdict reads it (`points` in the local frame). */
export interface CarriedCandidate { id: number; points: readonly Vec2[]; bridge: boolean; tunnel: boolean; layer: number }
export type CarriedWhy = 'add' | 'drop' | 'outside' | 'tunnel' | 'bridge' | 'layer' | 'levels' | 'no-approach' | 'no-level' | 'under';
export interface CarriedVerdict {
  carried: boolean;
  why: CarriedWhy;
  /** The record most of the stretch lies in. */
  record?: string;
  /** The stretch inside the rings, metres along the way. */
  run?: [number, number];
  /** The approach samples' median (scene z), when read. */
  approachZ?: number;
}

/** Stations every `step` metres along a polyline (the last point included), with their distance along it. */
function stationsOf(points: readonly Vec2[], step: number): { p: Vec2; s: number }[] {
  const out: { p: Vec2; s: number }[] = [];
  let s0 = 0;
  for (let i = 0; i + 1 < points.length; i++) {
    const [ax, ay] = points[i], [bx, by] = points[i + 1], l = Math.hypot(bx - ax, by - ay);
    const n = Math.max(1, Math.ceil(l / step));
    for (let j = i === 0 ? 0 : 1; j <= n; j++) out.push({ p: [ax + (bx - ax) * j / n, ay + (by - ay) * j / n], s: s0 + l * j / n });
    s0 += l;
  }
  return out;
}

/** Stretches of one way inside the rings separated by more than this outside them are judged apart (one way through two records), metres. */
export const CARRIED_GAP_M = 2 * CARRIED_PROBE_M[1];

/**
 * Is the way carried by a registered deck? One verdict per stretch inside the rings (stretches more than CARRIED_GAP_M
 * apart are separate: the A10's way 7381798 runs over the Overschiestraat and under the Henk Sneevlietweg), each by the
 * rule above. Pure: `ground` is the bare relief. No stretch: [].
 */
export function carriedStretches(w: CarriedCandidate, decks: readonly RegisteredDeck[], ground: (x: number, y: number) => number): CarriedVerdict[] {
  if (w.points.length < 2 || !nearRegistered(decks, w.points)) return [];
  const st = stationsOf(w.points, 1), at = st.map(q => registeredDeckAt(decks, q.p[0], q.p[1]));
  const runs: [number, number][] = [];
  for (let i = 0; i < st.length; i++) {
    if (!at[i]) continue;
    const l = runs[runs.length - 1];
    if (l && st[i].s - st[l[1]].s <= CARRIED_GAP_M) l[1] = i; else runs.push([i, i]);
  }
  return runs.map(([first, last]) => {
    const count = new Map<string, number>();
    for (let i = first; i <= last; i++) { const d = at[i]; if (d) count.set(d.id, (count.get(d.id) ?? 0) + 1); }
    const record = [...count].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))[0][0];
    const run: [number, number] = [st[first].s, st[last].s], base = { record, run };
    const touched = decks.filter(d => count.has(d.id));
    if (touched.some(d => d.drop?.includes(w.id))) return { carried: false, why: 'drop', ...base };
    if (touched.some(d => d.add?.includes(w.id))) return { carried: true, why: 'add', ...base };
    if (run[1] - run[0] < REGISTERED_MIN_RUN_M) return { carried: false, why: 'outside', ...base };
    if (w.tunnel || w.layer < 0) return { carried: false, why: 'tunnel', ...base };
    if (w.bridge) return { carried: true, why: 'bridge', ...base };
    if (w.layer >= 1) return { carried: true, why: 'layer', ...base };
    const zs: number[] = [];
    for (const q of st) {
      const past = q.s < run[0] ? run[0] - q.s : q.s > run[1] ? q.s - run[1] : 0;
      if (past >= CARRIED_PROBE_M[0] && past <= CARRIED_PROBE_M[1] && !registeredDeckAt(decks, q.p[0], q.p[1])) zs.push(ground(q.p[0], q.p[1]));
    }
    if (!zs.length) return { carried: false, why: 'no-approach', ...base };
    zs.sort((a, b) => a - b);
    const z = zs[zs.length >> 1], rec = decks.find(d => d.id === record)!;
    const deckZ = rec.deckTopZ ?? (rec.grades.length ? Math.max(...rec.grades.map(g => g.z)) : undefined);
    if (deckZ === undefined) return { carried: false, why: 'no-level', ...base, approachZ: z };
    const carried = Math.abs(z - deckZ) <= CARRIED_DECK_TOL_M && (rec.streetZ === undefined || z - rec.streetZ >= CARRIED_LIFT_M);
    return { carried, why: carried ? 'levels' : 'under', ...base, approachZ: z };
  });
}

/** The part of a polyline between `s0` and `s1` metres along it. */
export function slicePolyline(points: readonly Vec2[], s0: number, s1: number): Vec2[] {
  const out: Vec2[] = [];
  let s = 0;
  const lerp = (a: Vec2, b: Vec2, t: number): Vec2 => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
  for (let i = 0; i + 1 < points.length; i++) {
    const a = points[i], b = points[i + 1], l = Math.hypot(b[0] - a[0], b[1] - a[1]), e = s + l;
    if (e >= s0 && s <= s1 && l > 0) {
      if (!out.length) out.push(lerp(a, b, Math.max(0, (s0 - s) / l)));
      out.push(lerp(a, b, Math.min(1, (s1 - s) / l)));
    }
    s = e;
  }
  return out;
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
export function registeredDeckProfile(w: WayDeckInput, decks: readonly RegisteredDeck[], ground: (x: number, y: number) => number, claimed: (x: number, y: number) => boolean, opts: { trim?: boolean; out?: boolean; idSuffix?: string; /** Stations here count as the stretch too (a water span the deck takes whole: groundStore.ts, REGISTERED_WATER_MAX_M). */ alsoOn?: (x: number, y: number) => boolean } = {}): DeckProfile | null {
  const ramps = opts;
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
    // A way end inside a ring (the next way takes the deck on there, a slip merging): the approach runs on to the ring's
    // edge (at most RING_REACH_MAX_M) and APPROACH_M past it, so the deck's ends ease onto the relief outside the ring,
    // not onto the floor cap inside it (Overschiestraat's slips 7381788 and 1539427988: the deck fell 4.5 m there).
    let reach = APPROACH_M;
    if (registeredDeckAt(decks, b[0], b[1])) {
      let d = 0;
      while (d < RING_REACH_MAX_M && registeredDeckAt(decks, b[0] + u[0] * d, b[1] + u[1] * d)) d += WAY_DECK_STEP_M;
      reach = d + APPROACH_M;
    }
    for (let d = WAY_DECK_STEP_M; d <= reach + 1e-6; d += WAY_DECK_STEP_M) out.push([b[0] + u[0] * d, b[1] + u[1] * d]);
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
  const on = opts.alsoOn ? all.map((p, i) => !!at[i] || opts.alsoOn!(p[0], p[1])) : at.map(d => !!d);
  let first = on.indexOf(true), last = on.lastIndexOf(true);
  // `trim` (a carried way without the bridge tag, planned after the tagged ones): the stations another deck already
  // carries at either end come off (the untagged piece of a motorway that runs on from a bridge piece's deck).
  const first0 = first, last0 = last;
  if (opts.trim) {
    while (first <= last && claimed(all[first][0], all[first][1])) first++;
    while (last >= first && claimed(all[last][0], all[last][1])) last--;
  }
  if ((last - first) * WAY_DECK_STEP_M < REGISTERED_MIN_RUN_M) return null;
  for (let k = first; k <= last; k++) if (claimed(all[k][0], all[k][1])) return null;
  const x = new Float64Array(n), y = new Float64Array(n), s = new Float64Array(n), h = new Float64Array(n), hw = new Float64Array(n).fill(w.halfWidth);
  let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
  for (let i = 0; i < n; i++) {
    x[i] = all[i][0]; y[i] = all[i][1]; s[i] = i === 0 ? 0 : s[i - 1] + Math.hypot(x[i] - x[i - 1], y[i] - y[i - 1]);
    bx0 = Math.min(bx0, x[i] - w.halfWidth); by0 = Math.min(by0, y[i] - w.halfWidth); bx1 = Math.max(bx1, x[i] + w.halfWidth); by1 = Math.max(by1, y[i] + w.halfWidth);
  }
  const run: [number, number] = [s[first], s[last]];
  // The deck runs past the ring onto the approaches, down to the relief at the line's ends (RAMP_OUT): the ease from the
  // deck to the relief then lies on the embankment outside the ring, not inside it, where the floor cap holds the relief
  // at the street under (the deck fell to the street over its last metres: Overschiestraat's slips, 0.7 m end steps).
  const out = ramps.out ?? true;
  // A trimmed end stops at its run (the deck already there carries the rest, and its hole windows, not ours, open the
  // streets under it).
  const rec = decks.find(d => d.id === id)!, grades: RegisteredDeck['grades'] = [];
  for (const rid of [...count.keys()].sort()) { const r = decks.find(d => d.id === rid)!; grades.push(...r.grades); }
  // The grade chain's length (GRADE_CHAIN_MAX_M) is the stretch inside the rings; an `alsoOn` water span lies level with it.
  const ringFirst = at.findIndex(d => !!d), ringLast = n - 1 - [...at].reverse().findIndex(d => !!d);
  const target = gradeTarget(x, y, s, opts.alsoOn ? [s[Math.max(first, ringFirst)], s[Math.min(last, ringLast)]] : run, { grades, ...(rec.deckTopZ !== undefined ? { deckTopZ: rec.deckTopZ } : {}) });
  const z0 = ground(x[0], y[0]), z1 = ground(x[n - 1], y[n - 1]);
  // Only onto an approach: the line's end within CARRIED_DECK_TOL_M of the deck's level there (the carried approaches
  // measured −0.74..+2.15 m from the deck top). Far below it the way ends where another deck of the record takes the
  // road on over the street (Schinkel 491212932: the ramp fell 7 m in 5 m into the gap between two decks): no ramp.
  const onApproach = (i: number, v: number) => !!at[i] || !target || Math.abs(target(v) - ground(x[i], y[i])) <= CARRIED_DECK_TOL_M;
  const outStart = out && first === first0 && onApproach(0, run[0]), outEnd = out && last === last0 && onApproach(n - 1, run[1]);
  const deck: [number, number] = [outStart ? 0 : Math.max(0, run[0] - ABUTMENT_M), outEnd ? s[n - 1] : Math.min(s[n - 1], run[1] + ABUTMENT_M)];
  if (target) {
    const len = s[n - 1] || 1;
    // A line end inside a ring (the next way takes the deck on there) stays at the deck's level: its relief is the cap.
    const t0 = target(run[0]), t1 = target(run[1]), g0 = at[0] ? t0 : z0, g1 = at[n - 1] ? t1 : z1;
    const top = (v: number) => (v >= run[0] && v <= run[1]) || (v < run[0] && !outStart) || (v > run[1] && !outEnd) ? target(v)
      : v < run[0] ? g0 + (t0 - g0) * v / (run[0] || 1) : t1 + (g1 - t1) * (v - run[1]) / ((len - run[1]) || 1);
    for (let i = 0; i < n; i++) if (s[i] >= deck[0] && s[i] <= deck[1]) h[i] = Math.max(0, top(s[i]) - (z0 + (z1 - z0) * s[i] / len));
  }
  return {
    id: `OSM${w.id}${opts.idSuffix ?? ''}`, name: w.name, family: DRY_WAY_DECK, x, y, s, h, halfWidth: hw, water: null, deck, bbox: [bx0, by0, bx1, by1],
    wayEnds: [run], registered: id,
  };
}

/**
 * A water way deck (wayDecks.ts, `water` set) whose span runs on into a registered deck's carriageway (`onRegistered`:
 * the registered deck's claim, claimSpan) ends where that begins, on the side away from its water: the registered deck
 * carries the land span at the record's level, the water deck the canal (lane viaduct-draw 2026-12-17: the Kraaienplein
 * over the Buiksloterweg). A water deck whose water stretch the registered deck reaches is left as it is.
 */
export function cutWaterDeckAt(q: DeckProfile, onRegistered: (x: number, y: number) => boolean): void {
  if (!q.water) return;
  let lo = Infinity, hi = -Infinity;
  for (let i = 0; i < q.s.length; i++) if (q.s[i] >= q.deck[0] && q.s[i] <= q.deck[1] && onRegistered(q.x[i], q.y[i])) { lo = Math.min(lo, q.s[i]); hi = Math.max(hi, q.s[i]); }
  if (lo > hi) return;
  if (lo > q.water[1]) q.deck = [q.deck[0], Math.max(q.water[1], lo - WAY_DECK_STEP_M)];
  else if (hi < q.water[0]) q.deck = [Math.min(q.water[0], hi + WAY_DECK_STEP_M), q.deck[1]];
}

/**
 * Deck ends (lane deck-ends-20261218, David's registered-deck blind sheet: sawtooth teeth along both ends of the
 * Henk Sneevlietweg's decks over the A10, ragged ends at the Vlaardingenlaan slip). The DTM falls away under the
 * last metres of an approach, where the bridge's abutment stands (AHN interpolates the void toward the cutting): at
 * the Henk Sneevlietweg's west end the relief drops 6.2 → 2.0 m in the 8 m before the record's ring. The carried
 * way's own strip rides the deck's ramp there, but the carriageways, slips and footways beside it (another OSM way, or
 * none) draped on that slope: teeth of 1-4 m between the deck and every survey polygon around its end.
 *
 * On the approach stations (outside the way-end stretch, `wayEnds[0]`) the riding surface's lift (DeckProfile.rideEdges:
 * the lift alone, never the kit) reaches on across the survey's paving beside the strip (END_LIFT_CLASSES), each side walked out in
 * END_LIFT_STEP_M steps while paving (a gap of one step: no verge between two carriageways is lifted), up to END_LIFT_REACH_M past the half-width; only as far as
 * the relief beside the line's end (outside the void) stands within END_LIFT_LEVEL_M of the relief on the line's end:
 * the surface there is the same embankment top, not a lower street running alongside; never onto another deck
 * (`otherDeck`: a registered deck's strip, the other carriageway of a pair, or a record's rail deck: the Carrascoplein's
 * metro decks beside its bus deck; those carry their own surface); and only at a station where some
 * of that paving stands more than END_LIFT_NEED_M under the deck (elsewhere it is level with it already). A line end inside a ring (the
 * next deck carries the road on) is not lifted. The surface then meets the deck at one line across every carriageway,
 * at the deck's own heights. Only a road record's deck or a motorway deck (endLiftFor): the
 * Carrascoplein's busway runs on between its metro decks, where the lift only floated the verges. Returns the lift's edges (never under `edges` or the half-width), or null where nothing widens.
 */
/** The survey classes the end lift walks over: the ridden paving (not the verges, berms and islands, nor parking and squares, which the ground audit holds to the relief). */
export const END_LIFT_CLASSES: ReadonlySet<string> = new Set(['carriage', 'foot', 'cycle', 'pedestrian', 'driveway']);
/**
 * The decks the end lift is for: a motorway deck, or a road deck of a road record (road over road or rail). Not a foot
 * or cycle deck (its approach beside lower streets is no embankment top), nor a road deck between a rail record's decks
 * (the Carrascoplein's busway between its metro decks: the lift only floated the verges, edge faults 1877 -> 1895 m2).
 */
export const endLiftFor = (d: Pick<RegisteredDeck, 'carries' | 'kind'>): boolean => d.carries === 'motorway' || (d.carries === 'road' && !!d.kind?.startsWith('road-'));
export const END_LIFT_REACH_M = 6, END_LIFT_STEP_M = 0.5, END_LIFT_GAP_M = 0.5, END_LIFT_LEVEL_M = 1, END_LIFT_NEED_M = 0.3;
export function endLiftEdges(p: Pick<DeckProfile, 'x' | 'y' | 's' | 'h' | 'halfWidth' | 'deck' | 'wayEnds' | 'edges'>, onSurvey: (x: number, y: number) => boolean, ground: (x: number, y: number) => number, inRing: (x: number, y: number) => boolean, otherDeck: (x: number, y: number) => boolean = () => false): { left: Float64Array; right: Float64Array } | null {
  const run = p.wayEnds?.[0], n = p.s.length;
  if (!run || n < 2) return null;
  const out = [Float64Array.from(p.edges?.left ?? p.halfWidth), Float64Array.from(p.edges?.right ?? p.halfWidth)];
  const normal = (i: number): Vec2 => { const a = Math.max(0, i - 1), b = Math.min(n - 1, i + 1), dx = p.x[b] - p.x[a], dy = p.y[b] - p.y[a], l = Math.hypot(dx, dy) || 1; return [-dy / l, dx / l]; };
  let widened = false;
  // The deck's top at a station, as GroundSurface.deckZ lays it (the chord between the relief at the line's ends + h).
  const g0 = ground(p.x[0], p.y[0]), g1 = ground(p.x[n - 1], p.y[n - 1]), len = p.s[n - 1] || 1, deckZ = (i: number) => g0 + (g1 - g0) * p.s[i] / len + p.h[i];
  for (const end of [0, 1] as const) {
    const e = end === 0 ? 0 : n - 1;
    if (inRing(p.x[e], p.y[e])) continue;
    // How far out each side the relief beside the line's end stands at the end's level.
    const [ex, ey] = normal(e), ze = ground(p.x[e], p.y[e]), level: [number, number] = [0, 0];
    for (const side of [0, 1] as const) {
      const sg = side === 0 ? 1 : -1;
      for (let t = END_LIFT_STEP_M; t <= p.halfWidth[e] + END_LIFT_REACH_M + 1e-9; t += END_LIFT_STEP_M) {
        if (Math.abs(ground(p.x[e] + ex * sg * t, p.y[e] + ey * sg * t) - ze) > END_LIFT_LEVEL_M) break;
        level[side] = t;
      }
    }
    for (let i = 0; i < n; i++) {
      const s = p.s[i];
      if (end === 0 ? s >= run[0] : s <= run[1]) continue;
      if (s < p.deck[0] || s > p.deck[1]) continue;
      const [nx, ny] = normal(i), hw = p.halfWidth[i];
      for (const side of [0, 1] as const) {
        const sg = side === 0 ? 1 : -1, cap = Math.min(hw + END_LIFT_REACH_M, Math.max(hw, level[side]));
        // The lift stops at a ring (the floor cap beside a deck is not the approach's) and at another deck.
        // Only out to the last paving standing more than END_LIFT_NEED_M under the deck (the void): past it the paving is
        // level with the deck already and the lift would only re-split its drape.
        let last = -1, open = hw, need = false;
        const top = deckZ(i);
        for (let t = hw; t <= cap + 1e-9 && t - open <= END_LIFT_GAP_M; t += END_LIFT_STEP_M) {
          const x = p.x[i] + nx * sg * t, y = p.y[i] + ny * sg * t;
          if (otherDeck(x, y)) break;
          if (inRing(x, y)) break;
          if (onSurvey(x, y)) { open = t; if (top - ground(x, y) > END_LIFT_NEED_M) { last = t; need = true; } }
        }
        if (!need) continue;
        if (last >= 0 && last + END_LIFT_STEP_M / 2 > out[side][i]) { out[side][i] = Math.min(cap, last + END_LIFT_STEP_M / 2); widened = widened || out[side][i] > hw + 0.01; }
      }
    }
  }
  return widened ? { left: out[0], right: out[1] } : null;
}
