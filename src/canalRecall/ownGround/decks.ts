// Bridge bodies on the own ground (pure): measured decks from their re-based
// profiles (surface.ts) and unmeasured footprints as flat decks.
//
// The deck *top* is the riding surface itself (GroundSurface.height). The
// street ribbons drawn over it carry road paint across the bridge, and a deck
// top under them fills the footprint out to the railings, so no water shows
// between a carriageway, its sidewalk and the parapet (lane bridges-elevation
// 2026-10-13: the Nieuwe-Wercksbrug by the Westerkerk read as a road floating
// between two dark lines).
//
// Everything under, beside and on the edge of the top is the bridge kit
// (bridgeKit.ts, lane bridge-kit 2026-10-13): this module turns a measured
// profile or an unmeasured footprint into the kit's spine of stations, picks
// the type (arch, girder, footbridge, bascule) from the extract's family and
// the municipal register, and adds the movable-bridge portals.

import { CLASSIC_ONE_SPAN_M, insideBelt } from './bridgeBelt.js';
import earcut from 'earcut';
import { drapeTriangles, emptyMesh, vertex, type MeshArrays } from './drape.js';
import {
  basculeColour, basculeLeaves, basculeStyle, basculeUnit, basementEnd, BASCULE_TRIM, bridgeFacts, buildKit, slabThickness, flatHintAt, flatKind, FRAME, LATTICE_FRAME, materialOf, measuredKind, registerHint, KIT_BUDGET, KIT_COLOURS,
  BRIDGE_TOWER, bridgeTower, PIER_SPAN_M, heelAtEnd, kitAllowance, PORTAL_FIT, singleLeafPlan, SWING, towardCompass, towerTriangles, swingPivot, type BasculeStyle, type BridgeFacts, type BridgeMaterial, type FrameLook, type BridgeKind, type KitInput, type KitRow, type RegisterHint, type RGB, type KitFeet,
} from './bridgeKit.js';
import type { DeckSurface, HeightFn, Vec2 } from './surface.js';
import { sideWidths, type DeckProfile } from '../elevation/bridgeDeck.js';
import { waterOutside, type CrossingTest } from './railingRuns.js';
import type { Widths } from './deckLine.js';
import { dryOverpassFacts, isDryOverpass } from './dryOverpasses.js';
import { DRY_WAY_DECK, HOLE_M } from './wayDecks.js';
/** How far outside a way deck's edge over a hole the drop is looked for (past the deck's DECK_BLEND_M). */
export const HOLE_DROP_PROBE_M = 1.5;

export { FRAME, RAILING, PIER_SPAN_M } from './bridgeKit.js';
const hex = (h: string): RGB => { const v = parseInt(h.slice(1), 16); return [((v >> 16) & 255) / 255, ((v >> 8) & 255) / 255, (v & 255) / 255]; };

export const DECK_TOP: RGB = hex('#8e8a84');
/** Amsterdam bridge-railing green (near-black fir green). */
export const RAILING_GREEN: RGB = KIT_COLOURS.iron;
/** Deck-top lift over the surface: under every street band (LIFT.carriageway 0.03; bridge bands are sampled every 0.75 m), 2 cm down so the deck top's 1 m chords stay under the bands where a ramp turns concave (BRU0290, BRU0044, BRU0052 in the belt audit); the parapet covers its edge. */
export const DECK_TOP_LIFT = 0;
/** A covered deck's top past its span sinks this far under the riding surface (measuredDeckTop `sinkPastSpan`). */
export const COVERED_TOP_SINK_M = 0.06;

/** Is (x, y) over water? (signed mask distance < 0) */
export type WaterTest = (x: number, y: number) => boolean;

function quad(m: MeshArrays, a: number, b: number, c: number, d: number): void { m.indices.push(a, b, c, a, c, d); }

/**
 * The crossing direction at station i, over ±AXIS_WINDOW stations: the
 * measured centreline wobbles by decimetres, and a normal from the next
 * stations alone swings a 10 m half-width edge by up to 0.8 m per station
 * (the Blauwbrug's deck top and faces zigzagged).
 */
const AXIS_WINDOW = 4;
export function axisAt(p: { x: Float64Array; y: Float64Array }, i: number): [number, number] {
  const n = p.x.length, a = Math.max(0, i - AXIS_WINDOW), b = Math.min(n - 1, i + AXIS_WINDOW);
  return [p.x[b] - p.x[a], p.y[b] - p.y[a]];
}

/**
 * Deck ends on the bank (user 2026-10-14, a Houthavens footbridge "disconnected": the deck hung over the water short of
 * both banks, the quay surfaces ending flush). A deck must overlap each bank by ABUTMENT_DEPTH_M and meet the quay top
 * within DECK_END_TOL_M. Where the water mask runs past the measured deck span (the water polygon drawn under the
 * approach), the drawn deck reaches on along the profile to the first station whose centre and both edges are on
 * land, plus the abutment depth, at most DECK_REACH_MAX_M.
 */
export const ABUTMENT_DEPTH_M = 1.0, DECK_END_TOL_M = 0.15, DECK_REACH_MAX_M = 12;
const onLandAt = (p: DeckSurface['profile'], i: number, overWater: WaterTest, maxHalf = Infinity): boolean => {
  const [dx, dy] = axisAt(p, i), l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, hw = Math.min(p.halfWidth[i], maxHalf);
  return !overWater(p.x[i], p.y[i]) && !overWater(p.x[i] + nx * hw, p.y[i] + ny * hw) && !overWater(p.x[i] - nx * hw, p.y[i] - ny * hw);
};
/**
 * The station range the deck is drawn over: the measured span, reaching on to the banks (see ABUTMENT_DEPTH_M).
 * `deckWidth` (lane fb-night-20261130, feedback 7c2b76a1; GroundStore `reachDeckWidth`, default on): a bank is found where
 * the deck's own width is on land, not the approach's wider band past the span. A 2 m footbridge over a skewed canal
 * mouth (BRU1992, Javakade over the Lamonggracht) took the 2.5 m approach half-width, whose edges stayed over the
 * water to the profile's end, so its east end hung 0.5-1.5 m short of the quay with no reach at all.
 */
export function deckReach(deck: DeckSurface, overWater: WaterTest, deckWidth = false): { reach: [number, number]; landed: [boolean, boolean] } {
  const p = deck.profile, n = p.s.length, reach: [number, number] = [p.deck[0], p.deck[1]], landed: [boolean, boolean] = [true, true];
  let half = Infinity;
  if (deckWidth) for (let k = 0; k < n; k++) if (p.s[k] > p.deck[0] && p.s[k] < p.deck[1]) half = Math.min(half, p.halfWidth[k]);
  for (const end of [0, 1] as const) {
    const dir = end === 0 ? -1 : 1, limit = p.deck[end] + dir * DECK_REACH_MAX_M;
    // The station at the deck end, then outward.
    let i = end === 0 ? p.s.findIndex(v => v >= p.deck[0]) : n - 1 - [...p.s].reverse().findIndex(v => v <= p.deck[1]);
    if (i < 0 || i >= n) continue;
    if (onLandAt(p, i, overWater, half)) continue;
    landed[end] = false;
    for (i += dir; i >= 0 && i < n && (dir < 0 ? p.s[i] >= limit : p.s[i] <= limit); i += dir) {
      if (!onLandAt(p, i, overWater, half)) continue;
      reach[end] = Math.max(p.s[0], Math.min(p.s[n - 1], p.s[i] + dir * ABUTMENT_DEPTH_M));
      landed[end] = true;
      break;
    }
  }
  return { reach, landed };
}
/** Ends of a drawn deck that float: still over water at the reach, or more than DECK_END_TOL_M off the bank's relief there. */
export function floatingEnds(deck: DeckSurface, overWater: WaterTest, height: HeightFn, ground: HeightFn, deckWidth = false): { end: 0 | 1; reason: string }[] {
  const p = deck.profile, { reach, landed } = deckReach(deck, overWater, deckWidth), out: { end: 0 | 1; reason: string }[] = [];
  for (const end of [0, 1] as const) {
    if (!landed[end]) { out.push({ end, reason: `over water ${DECK_REACH_MAX_M} m past the deck` }); continue; }
    let i = 0; while (i < p.s.length - 1 && p.s[i] < reach[end]) i++;
    const x = p.x[i], y = p.y[i], dz = height(x, y) - ground(x, y);
    if (Math.abs(dz) > DECK_END_TOL_M && !overWater(x, y)) out.push({ end, reason: `deck ${dz.toFixed(2)} m off the bank` });
  }
  return out;
}

/**
 * The deck's drawn half-widths per station (ride review 2026-10-14, J6: grey slabs over the four corners of the
 * Nieuwe-Wercksbrug BRU0063). The bridge outline's cross-section (DeckProfile.sides, sideWidths) widened the deck over
 * its whole span, and BRU0063's span [20.2, 53.9] runs 4–10 m past its water [24.3, 44.3]: an 18 m left side lay
 * 0.3–0.6 m over the Prinsengracht quay street. The outline now widens a station's side only as far as the water
 * reaches across it (probes every WIDTH_PROBE_M out to the outline), plus WIDEN_PAST_WATER_M, and a station takes the
 * widest of its neighbours within WIDEN_PAST_WATER_M along the deck, so the deck still lands on the quay wall. Never
 * narrower than the road's half-width (the street bands' own deck). With `onBand` (the deck top only), past the deck
 * span's footprint (a reach to the bank, where the land is not culled under the deck) the road's half-width itself is
 * clipped to the street bands drawn there or the water: on land the top stays under the bands. Inside the footprint
 * the land is culled (groundCell underOwnSurface), so the top keeps the road's half-width there (no hole).
 */
export const WIDEN_PAST_WATER_M = 1.0, WIDTH_PROBE_M = 0.5, BAND_MARGIN_M = 0.3, DECK_CORE_M = 1.0, WIDTH_DIP_M = 3;
export type BandTest = (x: number, y: number) => boolean;
export function deckWidths(deck: DeckSurface, overWater: WaterTest, onBand?: BandTest): { left: Float64Array; right: Float64Array } {
  const p = deck.profile, n = p.s.length, core = [new Float64Array(n), new Float64Array(n)], wet = [new Float64Array(n), new Float64Array(n)];
  for (let i = 0; i < n; i++) {
    const [dx, dy] = axisAt(p, i), l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l, hw = p.halfWidth[i], sw = sideWidths(p, i);
    for (const side of [0, 1] as const) {
      const sg = side === 0 ? 1 : -1, w = sw[side];
      const banded = !!onBand && (p.s[i] < deck.span[0] - 0.5 || p.s[i] > deck.span[1] + 0.5);
      let road = banded ? Math.min(hw, DECK_CORE_M) : hw, water = 0;
      for (let t = WIDTH_PROBE_M; t <= w + 1e-6; t += WIDTH_PROBE_M) {
        const x = p.x[i] + nx * sg * t, y = p.y[i] + ny * sg * t;
        if (overWater(x, y)) water = t + WIDEN_PAST_WATER_M;
        else if (banded && t <= hw && onBand!(x, y)) road = Math.max(road, t + BAND_MARGIN_M);
      }
      core[side][i] = Math.min(hw, road);
      // Over a way deck's hole (wayDecks.ts HOLE_M) the deck reaches its sides as over the water.
      wet[side][i] = p.under?.some(([a, b]) => p.s[i] >= a - 1e-6 && p.s[i] <= b + 1e-6) ? w : water;
    }
  }
  // Along the deck the water's reach spreads to the neighbours within WIDEN_PAST_WATER_M (the deck overlaps the quay).
  const out = [new Float64Array(n), new Float64Array(n)];
  for (const side of [0, 1] as const) for (let i = 0; i < n; i++) {
    let v = wet[side][i];
    for (let j = i - 1; j >= 0 && p.s[i] - p.s[j] <= WIDEN_PAST_WATER_M; j--) v = Math.max(v, wet[side][j]);
    for (let j = i + 1; j < n && p.s[j] - p.s[i] <= WIDEN_PAST_WATER_M; j++) v = Math.max(v, wet[side][j]);
    // With survey edges (DeckProfile.edges, bridgeGaps) the survey says where the bridge is: over the span the deck
    // reaches them whether or not the mask shows water there (the mask leaves deck footprints out).
    const onSpan = p.s[i] >= p.deck[0] && p.s[i] <= p.deck[1];
    out[side][i] = Math.max(core[side][i], p.edges && onSpan ? sideWidths(p, i)[side] : Math.min(sideWidths(p, i)[side], v));
  }
  // A dip between two stations at the outline, at most WIDTH_DIP_M apart along the span, is the mask's speckle under the
  // deck (a pier footing, the Blauwbrug BRU0236's left side fell from 14.6 to 10.4 m at two stations): it takes the
  // narrower of the two, so the edge and the parapet on it run straight past it.
  for (const side of [0, 1] as const) {
    let last = -1;
    for (let i = 0; i < n; i++) {
      if (p.s[i] < p.deck[0] || p.s[i] > p.deck[1] || out[side][i] < sideWidths(p, i)[side] - PARAPET_SETTLE_M) continue;
      if (last >= 0 && i - last > 1 && p.s[i] - p.s[last] <= WIDTH_DIP_M) for (let j = last + 1; j < i; j++) out[side][j] = Math.max(out[side][j], Math.min(out[side][last], out[side][i]));
      last = i;
    }
  }
  return capWidths(deck, { left: out[0], right: out[1] });
}

/** Is station `s` on the way from the measured deck to a declared end (DeckProfile.landing)? */
const onLanding = (p: DeckSurface['profile'], s: number): boolean => !!p.landing && ((p.landing[0] > 0 && s <= p.landing[0] + 0.6) || (p.landing[1] > 0 && s >= p.s[p.s.length - 1] - p.landing[1] - 0.6));
/** How far off a railing road lies on both its sides, metres, where it stands in the road. */
export const RAIL_IN_ROAD_M = 0.6;
/**
 * On the way to a declared end a railing stands beside the road and not in it: another road joins there, or the bridge's own widens
 * (52.350989, 4.767157: 13 m of it over the asphalt). `road`: is there a road, cycle path or parking bay here?
 */
export function railInRoad(deck: DeckSurface, road: (x: number, y: number) => boolean): (x: number, y: number) => boolean {
  const R = RAIL_IN_ROAD_M;
  return deck.profile.landing ? (x, y) => onLanding(deck.profile, nearestStation(deck.profile, x, y)) && road(x, y) && road(x + R, y) && road(x - R, y) && road(x, y + R) && road(x, y - R) : () => false;
}
const nearestStation = (p: DeckSurface['profile'], x: number, y: number): number => { let k = 0, best = Infinity; for (let i = 0; i < p.x.length; i++) { const d = (p.x[i] - x) ** 2 + (p.y[i] - y) ** 2; if (d < best) { best = d; k = i; } } return p.s[k]; };
/** A gap in what covers the slab at most this wide, metres, is a seam. */
const COVER_GAP_M = 0.5;
/** The deck's top is narrowed only where this much of it lies bare on a side, metres: the land beside it stands at its level, and past a narrower
 * strip that ended in a step with no face (52.419386, 4.885565). */
const BARE_TOP_MIN_M = 2;
/** The top's widths: `trimmed` (landedWidths) where a wide strip of `full` lies bare, `full` elsewhere. */
export function topTrim(full: { left: Float64Array; right: Float64Array }, trimmed: { left: Float64Array; right: Float64Array }): { left: Float64Array; right: Float64Array } {
  const one = (f: Float64Array, t: Float64Array) => Float64Array.from(f, (v, i) => (v - t[i] >= BARE_TOP_MIN_M ? t[i] : v));
  return full === trimmed ? full : { left: one(full.left, trimmed.left), right: one(full.right, trimmed.right) };
}

/**
 * Widths held to what the survey has there on the way to a declared end, and at the stations before that where the survey has nothing `raised`
 * across the deck: there the road runs on at ground level, and bare slab or deck lay beside it (52.388695, 4.920488; 52.310137, 4.97916: 8 m
 * wide to each side of a road of 4). `covered`: is there a surveyed road or pavement here? The same arrays where nothing changes.
 */
export function landedWidths(deck: DeckSurface, w: { left: Float64Array; right: Float64Array }, covered: (x: number, y: number) => boolean, raised?: (x: number, y: number) => boolean): { left: Float64Array; right: Float64Array } {
  const p = deck.profile, n = p.s.length;
  if (!p.landing && !raised) return w;
  const across = (i: number, t: number): Vec2 => { const [dx, dy] = axisAt(p, i), l = Math.hypot(dx, dy) || 1; return [p.x[i] - dy / l * t, p.y[i] + dx / l * t]; };
  const low = Array.from({ length: n }, (_, i) => {
    // A bridge the survey has no road for keeps its width (a footbridge of 107 m, 52.432935, 4.752006).
    if (![0, 0.5, -0.5].some(t => covered(...across(i, t)))) return false;
    if (onLanding(p, p.s[i])) return true;
    if (!raised) return false;
    for (let t = -w.right[i]; t <= w.left[i] + 1e-6; t += 0.5) if (raised(...across(i, t))) return false;
    return true;
  });
  if (!low.includes(true)) return w;
  const one = (from: Float64Array, side: 1 | -1) => Float64Array.from(from, (v, i) => {
    if (!low[i]) return v;
    let last = 0;
    // Past a gap only what is raised itself lies on the bridge: a strip between road and pavement is often not surveyed (52.350667, 5.019166).
    for (let t = 0; t <= v + 1e-6; t += 0.25) { const q = across(i, side * t); if ((t - last <= COVER_GAP_M && covered(...q)) || raised?.(...q)) last = t; }
    // One step on: the road's edge lies between this one and the next, and a deck short of it left a slit (52.419379, 4.88558).
    return Math.min(v, Math.max(last + 0.25, COVER_GAP_M));
  });
  return { left: one(w.left, 1), right: one(w.right, -1) };
}

/**
 * Widths held under the survey's caps (DeckProfile.caps, bridgeGaps.ts surveyDeckCaps): the deck body and top stop where
 * the survey's deck polygons end over open water (the Rijckerbrug BRU0167's 6 m slab beside its railing). Unchanged
 * (the same arrays) without caps.
 */
export function capWidths(deck: DeckSurface, w: { left: Float64Array; right: Float64Array }): { left: Float64Array; right: Float64Array } {
  const c = deck.profile.caps;
  if (!c) return w;
  const left = Float64Array.from(w.left, (v, i) => Math.min(v, c.left[i])), right = Float64Array.from(w.right, (v, i) => Math.min(v, c.right[i]));
  return { left, right };
}

/** Is (x, y) within `half` (+ BAND_MARGIN_M) of one of the polylines? (the street bands of the bridge ways, deckWidths) */
export function bandCorridor(lines: readonly { points: readonly Vec2[]; half: number }[]): BandTest {
  const segs: number[] = [];
  for (const { points, half } of lines) for (let i = 0; i + 1 < points.length; i++) segs.push(points[i][0], points[i][1], points[i + 1][0], points[i + 1][1], half + BAND_MARGIN_M);
  return (x, y) => {
    for (let k = 0; k < segs.length; k += 5) {
      const ax = segs[k], ay = segs[k + 1], dx = segs[k + 2] - ax, dy = segs[k + 3] - ay, h = segs[k + 4];
      if (x < Math.min(ax, ax + dx) - h || x > Math.max(ax, ax + dx) + h || y < Math.min(ay, ay + dy) - h || y > Math.max(ay, ay + dy) + h) continue;
      const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (dx * dx + dy * dy || 1e-9)));
      if (Math.hypot(ax + dx * t - x, ay + dy * t - y) <= h) return true;
    }
    return false;
  };
}

/**
 * A flush deck (ride review 2026-10-14, J8: the Pansemertbrug BRU0124 over the Egelantiersgracht mouth, an 8.4 m deck
 * whose crown rises 0.31 m over its span ends): from the chase camera the quay seemed to run straight over the mouth.
 * Its crown rises less than FLUSH_RISE_M over the higher end of its span; the kit gives it a kerb and a parapet line
 * (bridgeKit.ts FLUSH_PARAPET) that read from above.
 */
export const FLUSH_RISE_M = 0.5;
export function isFlushDeck(deck: DeckSurface, onSpan?: readonly number[]): boolean {
  const p = deck.profile, idx = onSpan ?? [...p.s.keys()].filter(i => p.s[i] >= p.deck[0] && p.s[i] <= p.deck[1]);
  if (idx.length < 2) return false;
  const crown = Math.max(...idx.map(i => deck.z[i])), ends = Math.max(deck.z[idx[0]], deck.z[idx[idx.length - 1]]);
  return crown - ends < FLUSH_RISE_M;
}

/**
 * The parapet's run on each side of a measured deck (user 2026-10-16, Marnixstraat over the Bullebakssluis BRU0160:
 * "no idea what this bridge is trying to be"). deckWidths widens a side to the outline only where the water reaches
 * across it; past a skewed quay the span's last stations pull the edge back toward the road, and the parapet, which
 * followed the edge, turned in across the pavement and the cycle path as two loose stubs at the slab's corners.
 * A side's run leaves out the end stations where the edge turns in: narrower than the next station inward by more than
 * PARAPET_TURN times their spacing (and PARAPET_SETTLE_M). (A width test against the water was tried and dropped: the
 * mask leaves the deck footprints out, so a deck edge over the canal reads as land; BRU0108 lost 39 m of parapet.) It ends on the span's
 * last station rather than at the deck end when the station beyond the span turns in (rowAt interpolates the end toward
 * it). Undefined when both sides keep the whole span (every deck whose widths do not turn in at the ends: the kit is
 * byte-identical).
 */
export const PARAPET_SETTLE_M = 0.5, PARAPET_TURN = 2;
export function parapetRuns(deck: DeckSurface, widths: { left: Float64Array; right: Float64Array }): [[number, number], [number, number]] | undefined {
  const p = deck.profile, n = p.s.length, idx: number[] = [];
  for (let i = 0; i < n; i++) if (p.s[i] >= p.deck[0] && p.s[i] <= p.deck[1]) idx.push(i);
  if (idx.length < 2) return undefined;
  let changed = false;
  const runs = [widths.left, widths.right].map((w): [number, number] => {
    // Station i turns in against station j (its neighbour inward).
    const turnsIn = (i: number, j: number) => w[j] - w[i] > Math.max(PARAPET_SETTLE_M, PARAPET_TURN * Math.abs(p.s[j] - p.s[i]));
    let a = 0, b = idx.length - 1;
    while (a < b && turnsIn(idx[a], idx[a + 1])) a++;
    while (b > a && turnsIn(idx[b], idx[b - 1])) b--;
    const s0 = a > 0 || (idx[0] > 0 && p.s[idx[0]] > p.deck[0] && turnsIn(idx[0] - 1, idx[0])) ? p.s[idx[a]] : p.deck[0];
    const s1 = b < idx.length - 1 || (idx[idx.length - 1] < n - 1 && p.s[idx[idx.length - 1]] < p.deck[1] && turnsIn(idx[idx.length - 1] + 1, idx[idx.length - 1])) ? p.s[idx[b]] : p.deck[1];
    if (s0 !== p.deck[0] || s1 !== p.deck[1]) changed = true;
    return [s0, s1];
  });
  return changed ? [runs[0], runs[1]] : undefined;
}

/**
 * A canal-mouth street bridge (user 2026-10-16, BRU0160 and its panoramas): a flush deck carrying a whole street
 * (carriageway, cycle paths, pavements) over a short span, at least MOUTH_ACROSS_M across its drawn deck over the water
 * and MOUTH_RATIO times as wide as its span is long, pre-1940 or masonry (register). Its parapets are low brick walls
 * with a stone coping and an iron railing on them, brick piers at the quays (ParapetClass 'brick-rail'), no lamps; under
 * a steel or concrete deck the face over the water is one flat girder opening between brick abutments, not an arch.
 * Measured facts (bridgeHints) win where they say otherwise.
 */
/** One flat opening per ~9 m of water (the L.H. Sarlouisbrug BRU0240: 16 m, two openings on one pier). */
export const MOUTH_ACROSS_M = 12, MOUTH_RATIO = 1.5, MOUTH_BAY_M = 9;
export function canalMouth(deck: DeckSurface, flush: boolean, roadWidth: number, hint: RegisterHint | null, widths?: { left: Float64Array; right: Float64Array }): boolean {
  const p = deck.profile;
  if (!flush || roadWidth < 3.5 || hint?.light || hint?.movable || !(hint?.classic || hint?.material === 'masonry' || p.family === 'masonry-arch')) return false;
  const ext = p.water ?? p.deck, across: number[] = [];
  for (let i = 0; i < p.s.length; i++) if (p.s[i] >= ext[0] && p.s[i] <= ext[1]) { const [l, r] = widths ? [widths.left[i], widths.right[i]] : sideWidths(p, i); across.push(l + r); }
  if (!across.length) return false;
  across.sort((a, b) => a - b);
  const w = across[across.length >> 1];
  return w >= MOUTH_ACROSS_M && w >= MOUTH_RATIO * (p.deck[1] - p.deck[0]);
}
/** A canal-mouth bridge's facts: the brick-rail parapet, and a flat girder opening under a steel or concrete deck. */
export function mouthFacts(facts: BridgeFacts | null, masonry: boolean, waterM: number): BridgeFacts {
  return {
    ...(facts ?? { named: false }), parapet: facts?.parapet ?? 'brick-rail',
    ...(!masonry && !facts?.arches ? { arches: Math.max(1, Math.round(waterM / MOUTH_BAY_M)), shapes: ['flat' as const] } : {}),
  };
}

/**
 * A humped canal-belt deck of steel or concrete is girders on brick piers, not a brick arch: of the 159 whose face was read
 * from the city's photos 110 are steel and 25 brick (BRU0117, BRU0065 from the water). A read family other than steel stays.
 */
export function steelFacts(facts: BridgeFacts | null, material: BridgeMaterial, waterM: number): BridgeFacts | null {
  const steel = facts?.family ? facts.family === 'steel' : material !== 'masonry';
  if (!steel || facts?.shapes) return facts;
  return { ...(facts ?? { named: false }), family: 'steel', arches: facts?.arches ?? (waterM <= PIER_SPAN_M ? 1 : waterM <= 60 ? 3 : 5), shapes: ['flat'] };
}

/** What one measured deck drew (named regressions and the lane report). */
export interface DeckBuildInfo { id: string; kind: BridgeKind; triangles: number; level: number; railingPosts: number; piers: number; arches: number; abutments: number; lamps: number; topRows: number; mouth?: boolean; parapetSides?: [[number, number], [number, number]]; feet?: KitFeet }

/** Two decks whose edges lie this near each other, m, and no further apart in height than this, are one roadway. */
const BESIDE_M = 0.6, BESIDE_DZ_M = 0.4;
/** A shorter break in what runs beside, or a shorter piece of it, is the measuring and not the road, metres. */
const BESIDE_RUN_M = 5;
/**
 * Whether another deck goes on beside this one at a point of its edge: no railing stands between the two. Each carriageway
 * of a viaduct is a deck of its own, and each drew its inner railing: two together down the middle (Daalwijkdreef 52.3256, 4.9623).
 * Asked just outside the edge: the next piece of the same road touches the edge too, at its end, and the railing goes on there (Basisweg 52.3918, 4.8184).
 */
export function besideDecks(deck: DeckSurface, others: readonly DeckSurface[]): (x: number, y: number) => boolean {
  const own = deck.profile, [x0, y0, x1, y1] = own.bbox;
  const near = others.filter(o => { const b = o.profile.bbox; return o.profile.id !== own.id && b[0] <= x1 + BESIDE_M && b[2] >= x0 - BESIDE_M && b[1] <= y1 + BESIDE_M && b[3] >= y0 - BESIDE_M; });
  if (!near.length) return () => false;
  const at = (p: DeckSurface['profile'], x: number, y: number) => { let k = 0, best = Infinity; for (let i = 0; i < p.x.length; i++) { const d = (p.x[i] - x) ** 2 + (p.y[i] - y) ** 2; if (d < best) { best = d; k = i; } } return k; };
  const beside = (x: number, y: number, z: number) => near.some(o => {
    const p = o.profile, i = at(p, x, y), [dx, dy] = axisAt(p, i), l = Math.hypot(dx, dy) || 1;
    if (p.s[i] < p.deck[0] || p.s[i] > p.deck[1]) return false;
    const off = ((x - p.x[i]) * -dy + (y - p.y[i]) * dx) / l, along = Math.abs((x - p.x[i]) * dx + (y - p.y[i]) * dy) / l, [left, right] = sideWidths(p, i);
    return along < 1 && (off > 0 ? off < left : -off < right) && Math.abs(o.z[i] - z) < BESIDE_DZ_M;
  });
  // Per side, station by station: two decks whose gap wavers round BESIDE_M would leave bits of railing between them, or holes in one.
  const n = own.x.length, sides = [1, -1].map(side => {
    const hit = Array.from({ length: n }, (_, k) => {
      const [ax, ay] = axisAt(own, k), l = Math.hypot(ax, ay) || 1, w = (sideWidths(own, k)[side > 0 ? 0 : 1] + BESIDE_M) * side;
      return beside(own.x[k] - ay / l * w, own.y[k] + ax / l * w, deck.z[k]);
    });
    for (const now of [false, true]) for (let i = 0; i < n;) {
      let j = i; while (j < n && hit[j] === hit[i]) j++;
      if (hit[i] === now && i > 0 && j < n && own.s[j] - own.s[i] < BESIDE_RUN_M) hit.fill(!now, i, j);
      i = j;
    }
    return hit;
  });
  return (x, y) => {
    const k = at(own, x, y), [ax, ay] = axisAt(own, k);
    return sides[(x - own.x[k]) * -ay + (y - own.y[k]) * ax >= 0 ? 0 : 1][k];
  };
}

/** Two decks that share a side line meet there, a touch past it: each slab stopped up to this far short and the sky showed between them from below (52.309934, 4.762210). */
const SEAM_SHORT_M = 0.6, SEAM_PAST_M = 0.05;
/** The slab's width on one side at station `i`: out to a declared side line right beside it (DeckProfile.leans). */
export function toSeam(p: Pick<DeckProfile, 'leans'>, i: number, side: 'left' | 'right', w: number): number {
  const q = p.leans?.[side], d = q?.d[i] ?? 0;
  return q?.met?.[i] && w < d + SEAM_PAST_M && d - w < SEAM_SHORT_M ? d + SEAM_PAST_M : w;
}

/**
 * Up to this much water with no surveyed pillar is crossed in one span, m. In the city's photos from the water 11 of 13 such
 * bridges stand clear; all five longer ones have piers the survey left out, so those keep the kit's.
 */
const CLEAR_SPAN_M = 35;
/** A deck's outline that turns in further than this past its end leaves the quay for good, m. */
const PINCH_MAX_M = 2.5;
/** The edge goes straight on for this far past the parapet's end at most, m. */
const STRAIGHT_ON_M = 4;
/** The water is no further off than this, m, where the edge past the parapet's end keeps the deck's own level. */
const WET_TO_M = 0.5;

/**
 * One measured deck. `ground` is the relief without decks (for burying the
 * abutment walls), `waterZ` the canal level, `height` the riding surface (the
 * deck top and the tops of the side faces follow it exactly). `detail` false
 * is the far ring (LOD 1): the kit's far budget, no railings.
 */
export function measuredDeckBody(deck: DeckSurface, ground: HeightFn, overWater: WaterTest, waterZ: number, height?: HeightFn, info?: DeckBuildInfo[], detail = true, reach?: [number, number], widths?: Widths, crossing?: CrossingTest, plein?: WaterTest, trial: { beltArches?: boolean; classicSpan?: boolean; wings?: boolean; surveyedPiers?: 'some' | 'none' } = {}): MeshArrays {
  const p = deck.profile, [r0, r1] = reach ?? [p.deck[0], p.deck[1]];
  const idx: number[] = [];
  for (let i = 0; i < p.s.length; i++) if (p.s[i] >= r0 - 0.5 && p.s[i] <= r1 + 0.5) idx.push(i);
  if (idx.length < 2) return emptyMesh(true);
  const widthAt = (i: number) => (widths ? [widths.left[i], widths.right[i]] : sideWidths(p, i)) as [number, number];
  // A deck with a road or path under it too ends in lanes and not at a quay: there the railing keeps its own end (Ringweg-Noord, OSM7376770).
  const wings = trial.wings && !p.under?.length;
  // Past the parapet's own end the edge goes straight on over the water to the quay, where the outline turns in or out a little:
  // the railing goes with it (wings), and half a metre of kink stood at 64 bridges' corners.
  const sides = widths ? parapetRuns(deck, widths) : undefined;
  const ends = wings ? [0, 1].map(side => { const [a, b] = sides?.[side] ?? p.deck, on = idx.filter(i => p.s[i] >= a - 1e-6 && p.s[i] <= b + 1e-6); return on.length ? [on[0], on[on.length - 1]] : null; }) : [];
  const rows: KitRow[] = idx.map(i => {
    const [dx, dy] = axisAt(p, i), l = Math.hypot(dx, dy) || 1;
    const n: Vec2 = [-dy / l, dx / l], hw = p.halfWidth[i], own = widthAt(i).map((w, k) => toSeam(p, i, k ? 'right' : 'left', w)) as [number, number];
    const [hl, hr] = own.map((o, side) => {
      const e = ends[side], end = !e ? -1 : i < e[0] ? e[0] : i > e[1] ? e[1] : -1;
      if (end < 0) return o;
      const w = widthAt(end)[side], off = side ? -w : w;
      return Math.abs(p.s[i] - p.s[end]) <= STRAIGHT_ON_M && Math.abs(w - o) < PINCH_MAX_M && (w < o || Math.abs(w - o) < 1 || overWater(p.x[i] + n[0] * off, p.y[i] + n[1] * off)) ? w : o;
    });
    const L: Vec2 = [p.x[i] + n[0] * hl, p.y[i] + n[1] * hl], R: Vec2 = [p.x[i] - n[0] * hr, p.y[i] - n[1] * hr];
    const z = deck.z[i];
    // A line laid inside the walk's edge (deckLine.ts) is no nearer to the bank: the water is asked for from the wider of the
    // two, or the railing stopped where the edge drew back from it (BRU0039's south side).
    const out = widths?.walked, el = Math.max(hl, out?.left[i] ?? 0), er = Math.max(hr, out?.right[i] ?? 0);
    const oL: Vec2 = [p.x[i] + n[0] * el, p.y[i] + n[1] * el], oR: Vec2 = [p.x[i] - n[0] * er, p.y[i] - n[1] * er];
    // Past the road's half-width (an outline wider than the road, DeckProfile.sides) the surface there is the canal: the deck's own level.
    // Past the parapet's end it is the street beside the bridge once the water is behind: the deck's side stood up through the pavement there (BRU0069, note 01e0bffd).
    const onStreet = (q: Vec2, side: number) => {
      const e = ends[side], end = !e ? -1 : i < e[0] ? e[0] : i > e[1] ? e[1] : -1, d = end < 0 ? 1 : Math.hypot(p.x[end] - p.x[i], p.y[end] - p.y[i]) || 1;
      return end >= 0 && ![0, 0.5, 1].some(b => overWater(q[0] + (p.x[end] - p.x[i]) / d * b * WET_TO_M, q[1] + (p.y[end] - p.y[i]) / d * b * WET_TO_M));
    };
    const zAt = (q: Vec2, w: number, side: number) => (!height ? z : w > hw + 0.01 && !onStreet(q, side) ? Math.max(z, height(q[0], q[1])) : height(q[0], q[1]));
    return { s: p.s[i], c: [p.x[i], p.y[i]], n, L, R, z, zL: zAt(L, hl, 0), zR: zAt(R, hr, 1),
      water: overWater(p.x[i], p.y[i]), wL: overWater(L[0], L[1]), wR: overWater(R[0], R[1]), gL: ground(L[0], L[1]), gR: ground(R[0], R[1]),
      // Over a hole past a way deck's water (wayDecks.ts HOLE_M: an underpass, its ramps) or a dry overpass
      // (dryOverpasses.ts), an edge with a drop outside it takes a parapet, as over the water; an edge beside
      // another deck at its level does not.
      ...((isDryOverpass(p.id) || p.under?.some(([a, b]) => p.s[i] >= a - 1e-6 && p.s[i] <= b + 1e-6)) && height
        ? { oL: height(oL[0] + n[0] * HOLE_DROP_PROBE_M, oL[1] + n[1] * HOLE_DROP_PROBE_M) < z - HOLE_M, oR: height(oR[0] - n[0] * HOLE_DROP_PROBE_M, oR[1] - n[1] * HOLE_DROP_PROBE_M) < z - HOLE_M }
        : waterOutside(oL, oR, n, overWater, plein)) };
  });
  // Water spans: the profile's measured water (the pipeline's AHN water) where it has one, else the mask's runs along the centre.
  const runs: [number, number][] = [];
  for (let k = 0; k < rows.length; k++) {
    if (!rows[k].water) continue;
    const last = runs[runs.length - 1];
    if (last && k > 0 && rows[k - 1].water) last[1] = rows[k].s; else runs.push([rows[k].s, rows[k].s]);
  }
  let spans: [number, number][] = p.water ? [[Math.max(p.water[0], rows[0].s), Math.min(p.water[1], rows[rows.length - 1].s)]] : runs;
  // The measured water runs on over the quay heads the bridge rests on (wetGround.ts): the span ends where they begin.
  if (p.water && runs.length && trial.wings) spans = spans.flatMap(([a, b]) => { const own = runs.map(([c, d]): [number, number] => [Math.max(a, c), Math.min(b, d)]).filter(([c, d]) => d > c); return own.length ? own : [[a, b] as [number, number]]; });
  let floorZ = waterZ;
  // A dry way deck over streets (wayDecks.ts passesUnder, or a registered road deck over lowered streets): a slab open
  // over its whole length, no guessed piers or solid ends. A street may pass under its edge where the centre line is
  // already over land or beside a ditch/canal, so a solid end or guessed pier would stand in it (Vlaardingenlaan
  // w125607506/w738596215, Overschiestraat w32011213, Haarlemmerweg w7379489, Gulden Kruispad w898580149).
  const drySlabOnly = p.family === DRY_WAY_DECK && !!p.under?.length;
  const slabOnly = drySlabOnly || (p.family === 'way-deck' && !!p.under?.length);
  if (drySlabOnly) {
    // Past both ends: the kit asks for stations strictly inside a span, and an end row outside it left the slab without an
    // underside over its last 0.5 m: a slot of sky 1 m wide between two pieces of a motorway (Basisweg, 2026-12-26).
    spans = [[rows[0].s - SLAB_PAST_M, rows[rows.length - 1].s + SLAB_PAST_M]];
    floorZ = Math.min(waterZ, ...rows.map(r => Math.min(r.gL, r.gR)));
  } else if (!spans.length && p.under?.length) {
    spans = p.under.map(([a, b]): [number, number] => [Math.max(a, rows[0].s), Math.min(b, rows[rows.length - 1].s)]).filter(([a, b]) => b > a);
    let minG = Infinity;
    for (const r of rows) {
      if (spans.some(([a, b]) => r.s >= a - 1 && r.s <= b + 1)) minG = Math.min(minG, r.gL, r.gR, ground(r.c[0], r.c[1]));
    }
    if (Number.isFinite(minG)) floorZ = minG;
  }
  // A dry overpass or way-deck over both water and streets is open over its under-spans too, not over the mapped water
  // alone: without this, its body stood as a solid abutment wall across the Westerdokskade cycle path (BRU0095) and
  // across Saskia van Uijlenburgkade and its cycle paths (OSM7382983: w7382879, w738608552, w667342070, w129929534).
  else if (spans.length && p.under?.length && (isDryOverpass(p.id) || p.family === 'way-deck')) {
    const r0 = rows[0].s, r1 = rows[rows.length - 1].s, all = [...spans, ...p.under.map(([a, b]): [number, number] => [Math.max(a, r0), Math.min(b, r1)])].filter(([a, b]) => b > a).sort((a, b) => a[0] - b[0]);
    spans = []; for (const q of all) { const l = spans[spans.length - 1]; if (l && q[0] <= l[1]) l[1] = Math.max(l[1], q[1]); else spans.push([q[0], q[1]]); }
    let minG = floorZ;
    for (const r of rows) {
      if (p.under.some(([a, b]) => r.s >= a - 1 && r.s <= b + 1)) minG = Math.min(minG, r.gL, r.gR, ground(r.c[0], r.c[1]));
    }
    if (Number.isFinite(minG)) floorZ = minG;
  }
  const hint = registerHint(p.id);
  const onSpan = idx.filter(i => p.s[i] >= p.deck[0] && p.s[i] <= p.deck[1]);
  // No water measured or mapped under a humped deck: the water polygon stops at the bridge (BRU0016, the
  // Melkmeisjesbrug). It still crosses a canal: its humped middle is the opening, not a brick causeway.
  if (!spans.length && Math.max(0, ...onSpan.map(i => p.h[i])) >= 0.4) {
    const humped = onSpan.filter(i => p.h[i] >= 0.25);
    if (humped.length > 2) spans = [[p.s[humped[0]], p.s[humped[humped.length - 1]]]];
  }
  const roadHalf = p.roadHalfWidth ?? p.halfWidth, roadWidths = onSpan.map(i => 2 * roadHalf[i]).sort((a, b) => a - b), width = roadWidths[roadWidths.length >> 1] ?? 2 * roadHalf[idx[0]];
  const hump = Math.max(0, ...onSpan.map(i => p.h[i])), waterM = spans.reduce((s, [a, b]) => s + Math.max(0, b - a), 0);
  const flush = isFlushDeck(deck, onSpan), material = materialOf(p.family, hint);
  const mouth = !isDryOverpass(p.id) && canalMouth(deck, flush, width, hint, widths);
  const baseFacts = dryOverpassFacts(p.id) ?? bridgeFacts(p.id);
  const read = mouth ? mouthFacts(baseFacts, material === 'masonry', waterM) : baseFacts;
  // beltArches (bridgeBelt.ts, feedback fd835ca9 Hennetjesbrug): the classic-deck arch rule holds inside the belt only.
  const mid = rows[rows.length >> 1].c;
  const kind = measuredKind(p.family, width, hump, waterM, hint, read, trial.beltArches ? insideBelt(mid[0], mid[1]) : undefined);
  const facts = kind === 'arch' ? steelFacts(read, material, waterM) : read;
  // classicSpan (lane street-leftovers-20261211, feedback fd835ca9): a classic deck the belt rule turned from an arch into a
  // girder spans its water in one, as the 19th/early-20th-century steel decks outside the belt do (the Hennetjesbrug BRU0179).
  // surveyedPiers: a beam bridge stands on the pillars the survey has in the water (viaductPillars.ts). Where it has none the
  // canal is crossed in one: a pier for every 12 m of water stood in the Muntsluis and in more than 200 others.
  const oneSpan = (!!trial.surveyedPiers && (kind === 'girder' || kind === 'footbridge') && (trial.surveyedPiers === 'some' || waterM <= CLEAR_SPAN_M)) || !!trial.classicSpan && kind === 'girder' && waterM <= CLASSIC_ONE_SPAN_M && measuredKind(p.family, width, hump, waterM, hint, read) === 'arch';
  // A dry overpass: one deck over all of it, its columns on the land side of each water edge, at either side's own station.
  const dry = isDryOverpass(p.id) && p.under?.length ? { columns: ([1, -1] as const).flatMap((end): [number, number][] => {
    const edge = (k: 'wL' | 'wR') => { const w = rows.filter(r => r[k] && spans.some(([a, b]) => r.s > a && r.s < b)); return w.length ? (end > 0 ? w[0].s - 0.8 : w[w.length - 1].s + 0.8) : null; };
    const l = edge('wL'), r = edge('wR');
    return l === null || r === null ? [] : [[l, r]];
  }) } : undefined;
  const { mesh, info: k } = buildKit({ id: p.id, kind, material, rows, ...(dry ? { dry } : {}), ...(slabOnly ? { slabOnly } : {}), ...(p.heldEnds ? { keepSoffit: true } : {}), parapet: [p.deck[0], p.deck[1]], spans, waterZ: floorZ, lod: detail ? 0 : 1, facts, ...(oneSpan ? { oneSpan } : {}), ...(wings ? { wings: true, openWater: overWater } : {}), ...(flush ? { flush } : {}), ...(sides ? { parapetSides: sides } : {}), ...(crossing ? { crossing } : {}) });
  info?.push({ id: p.id, kind, triangles: k.triangles, level: k.level, railingPosts: k.railingPosts, piers: k.piers, arches: k.arches, abutments: k.abutments, lamps: k.lamps, topRows: idx.length, ...(mouth ? { mouth } : {}), ...(sides ? { parapetSides: sides } : {}), ...(k.feet ? { feet: k.feet } : {}) });
  if (drySlabOnly) for (const end of [0, 1] as const) {
    const r = rows[end ? rows.length - 1 : 0], i = end ? p.s.length - 1 : 0;
    if (idx[end ? idx.length - 1 : 0] !== i) continue;
    const w = joinWedge(p, end, [Math.hypot(r.L[0] - r.c[0], r.L[1] - r.c[1]), Math.hypot(r.R[0] - r.c[0], r.R[1] - r.c[1])]); if (!w) continue;
    const at = mesh.positions.length / 3, z = r.z - slabThickness(kind, material);
    for (const [x, y] of w) vertex(mesh, x, y, z, KIT_COLOURS.soffit);
    mesh.indices.push(at, at + 2, at + 1);
  }
  return mesh;
}

/** How far past its end rows a dry slab counts as open underneath, metres: enough for `>` and `<`, too little to see. */
const SLAB_PAST_M = 0.01;

/** This piece's half of the wedge that opens on the outside of a bend between two pieces (DeckProfile.joinTurns), counter-clockwise
 *  from above; none at a straight joint or an end that joins nothing. `widths`: how far the deck reaches left and right there. */
export function joinWedge(p: DeckProfile, end: 0 | 1, widths: readonly [number, number]): [Vec2, Vec2, Vec2] | null {
  const turn = p.joinTurns?.[end] ?? 0, i = end ? p.s.length - 1 : 0;
  if (Math.abs(turn) < 1e-3 || !p.heldEnds?.[end] || !p.joinedEnds?.[end]) return null;
  const [dx, dy] = axisAt(p, i), l = Math.hypot(dx, dy) || 1, along = end ? 1 : -1, sg = turn > 0 ? 1 : -1, w = widths[turn > 0 ? 0 : 1];
  const c: Vec2 = [p.x[i], p.y[i]], e: Vec2 = [c[0] - dy / l * sg * w, c[1] + dx / l * sg * w], on = along * w * Math.abs(turn), o: Vec2 = [e[0] + dx / l * on, e[1] + dy / l * on];
  return sg * along > 0 ? [c, o, e] : [c, e, o];
}

/**
 * The deck top of a measured deck: a strip over its footprint (the deck span
 * plus half a metre), draped on the riding surface, under every street band.
 * `sinkPastSpan` lowers it past the deck span (the reach onto the banks): under
 * the survey's ground polygons (roads-v1), which drape on the land within a
 * couple of centimetres of the riding surface, an unsunk top poked through them
 * as grey wedges at both bridge ends (user 2026-10-16, Prinsengracht).
 */
export function measuredDeckTop(deck: DeckSurface, height: HeightFn, across = 4, stride = 2, reach?: [number, number], widths?: { left: Float64Array; right: Float64Array }, sinkPastSpan = 0): MeshArrays {
  const m = emptyMesh(true), p = deck.profile, road = p.roadHalfWidth ?? p.halfWidth, [r0, r1] = reach ?? [p.deck[0], p.deck[1]];
  const all: number[] = [];
  for (let i = 0; i < p.s.length; i++) if (p.s[i] >= r0 - 0.5 && p.s[i] <= r1 + 0.5) all.push(i);
  // Every `stride`-th station (1 m at 0.5 m stations): on a hump the coarser chords sag under the bands, never over them.
  // The stride keeps its phase from the measured span's first station, so a reach to the bank leaves the chords over the hump as they were.
  const k0 = Math.max(0, all.findIndex(i => p.s[i] >= p.deck[0] - 0.5)), k0m = ((k0 % stride) + stride) % stride;
  const idx = all.filter((_, k) => k % stride === k0m || k === 0 || k === all.length - 1);
  if (idx.length < 2) return m;
  // Columns across, left to right: the road's half-width in `across` steps, then every ≤ 4 m out to a wider outline
  // (DeckProfile.sides, clipped by deckWidths; the same count on every row, so the grid stays regular).
  const W = (i: number): [number, number] => (widths ? [widths.left[i], widths.right[i]] : sideWidths(p, i));
  const sideMax = !widths ? (p.sides ? [Math.max(0, p.sides[0] - Math.max(...idx.map(i => road[i]))), Math.max(0, p.sides[1] - Math.max(...idx.map(i => road[i])))] : [0, 0])
    : [0, 1].map(k => Math.max(0, ...idx.map(i => W(i)[k] - road[i])));
  const maxRoadW = Math.max(...idx.map(i => { const [hl, hr] = W(i), hw = road[i]; return Math.min(hw, hl) + Math.min(hw, hr); }));
  const A = Math.max(2, across, across >= 4 ? Math.ceil(maxRoadW / FLAT_TOP_EDGE_M) : 0);
  const stepExtra = across >= 4 ? FLAT_TOP_EDGE_M / 2 : 4;
  const extra = sideMax.map(w => (w > 0.01 ? Math.ceil(w / stepExtra) : 0));
  const J = A + extra[0] + extra[1], base = m.positions.length / 3;
  for (const i of idx) {
    const [dx, dy] = axisAt(p, i), l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l, hw = road[i], [hl, hr] = W(i);
    // The road's part, clipped where deckWidths (with the street bands) draws narrower than the road's half-width.
    const cl = Math.min(hw, hl), cr = Math.min(hw, hr);
    for (let j = 0; j <= J; j++) {
      const t = j < extra[0] ? hl - (hl - cl) * j / extra[0] : j > J - extra[1] ? -cr - (hr - cr) * (j - (J - extra[1])) / extra[1] : cl === hw && cr === hw ? hw * (1 - 2 * (j - extra[0]) / A) : cl - (cl + cr) * (j - extra[0]) / A;
      const x = p.x[i] + nx * t, y = p.y[i] + ny * t;
      // Past the measured span (a reach to the bank) the top stays on the riding surface too: the street bands drawn on it
      // must stay on top (BRU0077 in the belt audit, a top on the profile's z rose 2 cm over the klinker band).
      // Past the road's half-width on a wider outline: the deck's own level (the surface there is the canal).
      // With survey edges (bridgeGaps) the riding surface reaches the outline: the top follows it there too, so the
      // deck-level road drawn on that surface stays on top (Leidsestraat on BRU0043: the deck's z stood 2-5 cm over it).
      const z = Math.abs(t) > hw + 0.01 && !p.edges ? Math.max(deck.z[i], height(x, y)) : height(x, y);
      const sink = p.s[i] < p.deck[0] || p.s[i] > p.deck[1] ? sinkPastSpan : 0;
      vertex(m, x, y, z + DECK_TOP_LIFT - sink, DECK_TOP);
    }
  }
  // Left (+n) to right per row; the next row is +s. (+s) × (−n) is up, so a row's j → j+1 then the next row is counter-clockwise from above.
  for (let r = 0; r + 1 < idx.length; r++) for (let j = 0; j < J; j++) {
    const a = base + r * (J + 1) + j, b = a + 1, c = a + J + 2, d = a + J + 1;
    quad(m, a, b, c, d);
  }
  // At a bend between two pieces each draws its half of the wedge on the outside (DeckProfile.joinTurns).
  for (const end of [0, 1] as const) {
    if (idx[end ? idx.length - 1 : 0] !== (end ? p.s.length - 1 : 0)) continue;
    const i = end ? p.s.length - 1 : 0, w = joinWedge(p, end, W(i)); if (!w) continue;
    const z = height(p.x[i], p.y[i]) + DECK_TOP_LIFT, k = m.positions.length / 3;
    for (const [x, y] of w) vertex(m, x, y, z, DECK_TOP);
    m.indices.push(k, k + 1, k + 2);
  }
  return m;
}

/** Crossing axis of a flat footprint: the bridge ways through it if any, else its long axis. */
export function footprintAxis(ring: readonly Vec2[], ways: readonly (readonly Vec2[])[] = []): { centre: Vec2; u: Vec2; along: [number, number]; across: [number, number] } {
  const cx = ring.reduce((s, q) => s + q[0], 0) / ring.length, cy = ring.reduce((s, q) => s + q[1], 0) / ring.length;
  let ax = 0, ay = 0;
  for (const w of ways) for (let i = 0; i + 1 < w.length; i++) {
    const mx = (w[i][0] + w[i + 1][0]) / 2, my = (w[i][1] + w[i + 1][1]) / 2;
    if (!pointInRing(ring, mx, my)) continue;
    let dx = w[i + 1][0] - w[i][0], dy = w[i + 1][1] - w[i][1];
    if (ax * dx + ay * dy < 0) { dx = -dx; dy = -dy; }
    ax += dx; ay += dy;
  }
  if (Math.hypot(ax, ay) < 1) {
    let sxx = 0, syy = 0, sxy = 0;
    for (const [x, y] of ring) { sxx += (x - cx) ** 2; syy += (y - cy) ** 2; sxy += (x - cx) * (y - cy); }
    const th = 0.5 * Math.atan2(2 * sxy, sxx - syy);
    ax = Math.cos(th); ay = Math.sin(th);
  }
  const l = Math.hypot(ax, ay), u: Vec2 = [ax / l, ay / l];
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const [x, y] of ring) {
    const a = (x - cx) * u[0] + (y - cy) * u[1], b = -(x - cx) * u[1] + (y - cy) * u[0];
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
  }
  return { centre: [cx, cy], u, along: [a0, a1], across: [b0, b1] };
}

export function pointInRing(ring: readonly Vec2[], x: number, y: number): boolean {
  let inside = false;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
    const a = ring[i], b = ring[j], yi = a[1], yj = b[1];
    if ((yi > y) !== (yj > y)) { const xi = a[0]; if (x < ((b[0] - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside; }
  }
  return inside;
}


/** A footprint's frame on a given crossing axis `u`: vertex centroid, extents along and across. */
function ringFrame(ring: readonly Vec2[], u: Vec2): { centre: Vec2; v: Vec2; along: [number, number]; across: [number, number] } {
  const cx = ring.reduce((s, q) => s + q[0], 0) / ring.length, cy = ring.reduce((s, q) => s + q[1], 0) / ring.length, v: Vec2 = [-u[1], u[0]];
  let a0 = Infinity, a1 = -Infinity, b0 = Infinity, b1 = -Infinity;
  for (const [x, y] of ring) {
    const a = (x - cx) * u[0] + (y - cy) * u[1], b = (x - cx) * v[0] + (y - cy) * v[1];
    a0 = Math.min(a0, a); a1 = Math.max(a1, a); b0 = Math.min(b0, b); b1 = Math.max(b1, b);
  }
  return { centre: [cx, cy], v, along: [a0, a1], across: [b0, b1] };
}

/** Longest fixed approach movableApproaches adds on one side of a leaf, metres. */
export const APPROACH_MAX_M = 30;
/** A bridge way's point counts for the approaches only this far (metres) beyond the leaf's half-width off its axis. */
const APPROACH_AXIS_TOL_M = 2.5;

/**
 * The fixed spans either side of a movable bridge's leaf (ride review 2026-10-14, the Nijlpaardenbrug BRU1907 over the
 * Entrepotdok): the municipal footprint of a "Beweegbare brug" is the leaf alone (~10 × 4 m), while the OSM bridge way
 * runs 36 m from quay to quay, so the leaf floated mid-canal with water between it and both quays. Each bridge way
 * through the footprint (the same lines that give footprintAxis its axis) is projected on the axis; where it reaches
 * past the leaf, a rectangle as wide as the leaf continues it to the way's end (at most APPROACH_MAX_M). Returns 0-2
 * rings in the footprint's frame, each overlapping the leaf by 5 cm so no seam opens between them.
 */
export function movableApproaches(ring: readonly Vec2[], ways: readonly (readonly Vec2[])[]): Vec2[][] {
  const cross = (p: Vec2, q: Vec2, a: Vec2, b: Vec2) => {
    const d = (o: Vec2, s: Vec2, t: Vec2) => (s[0] - o[0]) * (t[1] - o[1]) - (s[1] - o[1]) * (t[0] - o[0]);
    return d(p, q, a) * d(p, q, b) < 0 && d(a, b, p) * d(a, b, q) < 0;
  };
  // A way meets the leaf if a vertex lies in it or a segment crosses its outline (a two-node way spanning the canal).
  const meets = (l: readonly Vec2[]) => l.some(q => pointInRing(ring, q[0], q[1]))
    || l.some((q, i) => i > 0 && ring.some((a, k) => cross(l[i - 1], q, a, ring[(k + 1) % ring.length])));
  const through = ways.filter(meets);
  if (!through.length) return [];
  const ax = footprintAxis(ring, through), { u, centre } = ax, v: Vec2 = [-u[1], u[0]];
  const half = (ax.across[1] - ax.across[0]) / 2, mid = (ax.across[0] + ax.across[1]) / 2;
  let w0 = Infinity, w1 = -Infinity;
  for (const l of through) for (const [x, y] of l) {
    const a = (x - centre[0]) * u[0] + (y - centre[1]) * u[1], b = (x - centre[0]) * v[0] + (y - centre[1]) * v[1];
    if (Math.abs(b - mid) > half + APPROACH_AXIS_TOL_M) continue;
    w0 = Math.min(w0, a); w1 = Math.max(w1, a);
  }
  const P = (a: number, b: number): Vec2 => [centre[0] + u[0] * a + v[0] * b, centre[1] + u[1] * a + v[1] * b];
  const rect = (a0: number, a1: number): Vec2[] => [P(a0, ax.across[0]), P(a1, ax.across[0]), P(a1, ax.across[1]), P(a0, ax.across[1])];
  const out: Vec2[][] = [];
  if (w0 < ax.along[0] - 0.5) out.push(rect(Math.max(w0, ax.along[0] - APPROACH_MAX_M), ax.along[0] + 0.05));
  if (w1 > ax.along[1] + 0.5) out.push(rect(ax.along[1] - 0.05, Math.min(w1, ax.along[1] + APPROACH_MAX_M)));
  return out;
}

/** Leaves of a movable footprint along its axis (basculeLeaves' shape: stations from the ring's vertex centroid). */
export type LeafPlan = ReturnType<typeof basculeLeaves>;
/** A movable leaf shorter than this along the OSM way is noise (a node on the heel), not a leaf. */
const LEAF_MIN_M = 2;
/** A leaf placed from its OSM way is drawn this deep (the steel leaf girders under a timber or steel deck, ~0.8 m): its white fascia reads from the chase camera. */
export const LEAF_DEPTH_M = 0.8;

/**
 * The leaves where the OSM way says the bridge moves (ride review 2026-10-14, P4: the Walter Süskindbrug BRU0237 over
 * the Nieuwe Herengracht mouth). Its register footprint runs 21.5 m with the quays' abutments, so basculeLeaves guessed
 * one 9 m leaf in the middle and one portal unit; OSM way 38322370 (bridge=movable, bridge:movable=bascule) is the
 * 12.7 m between the heels, a double bascule. The `bridge=movable` ways' points within the footprint's width are
 * projected on the crossing axis `u`; a stretch longer than FRAME.maxLeaf is two leaves meeting over its middle, each
 * with its portal at its heel. Null without a movable way through the footprint (basculeLeaves stays the guess).
 */
export function movableLeaves(ring: readonly Vec2[], u: Vec2, movableWays: readonly (readonly Vec2[])[]): LeafPlan | null {
  if (!movableWays.length) return null;
  const f = ringFrame(ring, u), half = (f.across[1] - f.across[0]) / 2, mid = (f.across[0] + f.across[1]) / 2;
  let a0 = Infinity, a1 = -Infinity;
  for (const w of movableWays) for (const [x, y] of w) {
    const a = (x - f.centre[0]) * u[0] + (y - f.centre[1]) * u[1], b = (x - f.centre[0]) * f.v[0] + (y - f.centre[1]) * f.v[1];
    if (Math.abs(b - mid) > half + APPROACH_AXIS_TOL_M || a < f.along[0] - APPROACH_AXIS_TOL_M || a > f.along[1] + APPROACH_AXIS_TOL_M) continue;
    a0 = Math.min(a0, a); a1 = Math.max(a1, a);
  }
  a0 = Math.max(a0, f.along[0]); a1 = Math.min(a1, f.along[1]);
  if (!(a1 - a0 >= LEAF_MIN_M)) return null;
  const length = a1 - a0, centre = (a0 + a1) / 2, double = length > FRAME.maxLeaf, leaf = double ? length / 2 : length;
  return { double, leaf, mid: centre, leaves: double ? [[a0, centre], [centre, a1]] : [[a0, a1]] };
}

/**
 * A movable bridge's portals (the Amsterdam ophaalbrug "galg" with its
 * "hameien"): one unit at the heel of each leaf, its balance beams sloping
 * down over the leaf. A footprint longer than FRAME.doubleOver is a double
 * bascule (the Magere Brug): two units facing each other, their beam heads
 * FRAME.tipGap apart over the middle. Colour from the register (timber
 * bridges white, steel and concrete green). `detail` false: the far ring's
 * posts and beams only.
 */
export function movableFrame(ring: readonly Vec2[], height: HeightFn, ways: readonly (readonly Vec2[])[] = [], topLift = 0.02, detail = true, plan?: LeafPlan | null): { mesh: MeshArrays; units: number } {
  const m = emptyMesh(true), ax = footprintAxis(ring, ways), { u } = ax, v: Vec2 = [-u[1], u[0]];
  const half = Math.max(1.5, (ax.across[1] - ax.across[0]) / 2), vc = (ax.across[0] + ax.across[1]) / 2;
  const P = (a: number, b: number): Vec2 => [ax.centre[0] + u[0] * a + v[0] * b, ax.centre[1] + u[1] * a + v[1] * b];
  const found = flatHintAt(ax.centre[0], ax.centre[1]), colour = basculeColour(found?.hint ?? null, found?.id);
  const { double, leaf, mid } = singleLeafPlan(plan ?? basculeLeaves(ax.along), found?.id);
  const deckZ = (q: Vec2) => height(q[0], q[1]) + topLift;
  const side = [vc + half + 0.45, vc - half - 0.45] as const;
  const style = basculeStyle(found?.id, found?.hint ?? null);
  if (style === 'swing') {
    // A swing bridge: no portal; its pivot drum is the body's (bridgeKit swingPier). Signal masts where the photo has them.
    if (found && SWING[found.id]?.masts) for (const at of [ax.along[0] - 1.2, ax.along[1] + 1.2]) basementEnd(m, P, u, at, [vc + half - 0.3, vc - half + 0.3], deckZ, !detail);
    return { mesh: m, units: 0 };
  }
  // A small timber footbridge whose leaf lifts by hand or from below (style 'plain'): no portal, no masts.
  if (style === 'plain') return { mesh: m, units: 0 };
  if (style === 'basement') {
    // No portal: signal masts and barrier boxes just off each end of the footprint, on the approach.
    const masts = [ax.along[0] - 1.2, ax.along[1] + 1.2], mastSide = [vc + half - 0.3, vc - half + 0.3] as const;
    for (const at of masts) basementEnd(m, P, u, at, mastSide, deckZ, !detail);
    // A brick bridge-keeper's tower beside the leaf's heel (BRIDGE_TOWER, the Berlagebrug).
    const tower = found ? BRIDGE_TOWER[found.id] : undefined;
    if (tower) {
      const heel = double ? (towardCompass(u, tower.along) ? mid + leaf : mid - leaf) : (towardCompass(u, tower.along) ? mid + leaf / 2 : mid - leaf / 2);
      const out = towardCompass(v, tower.across) ? 1 : -1, b = vc + out * (half + tower.base[1]);
      bridgeTower(m, P, u, heel, b, deckZ(P(heel, vc)), tower, !detail);
    }
    return { mesh: m, units: 0 };
  }
  // Hand-listed lattice members, rod colour and portal fit (LATTICE_FRAME, BASCULE_TRIM, PORTAL_FIT); absent for every other portal.
  const lattice = found ? LATTICE_FRAME[found.id] : undefined, rods = found ? BASCULE_TRIM[found.id]?.rods : undefined, fit = found ? PORTAL_FIT[found.id] : undefined;
  const look: FrameLook | undefined = lattice || rods || fit ? {
    ...(lattice ? { lattice } : {}), ...(rods ? { rods: KIT_COLOURS[rods] } : {}),
    ...(fit?.stays ? { stays: KIT_COLOURS[fit.stays] } : {}), ...(fit?.piers ? { piers: true } : {}), ...(fit?.ornate ? { ornate: true } : {}), ...(fit?.noBallast ? { noBallast: true } : {}),
    ...(fit?.height ? { height: fit.height } : {}), ...(fit?.back ? { back: fit.back } : {}),
  } : undefined;
  const tipGap = fit?.tipGap ?? FRAME.tipGap, reachK = fit?.reach ?? 1;
  const units: { at: number; dir: 1 | -1; reach: number }[] = double
    ? [{ at: mid - leaf, dir: 1, reach: Math.max(1.5, leaf - tipGap / 2) }, { at: mid + leaf, dir: -1, reach: Math.max(1.5, leaf - tipGap / 2) }]
    : heelAtEnd(found?.id, u) ? [{ at: mid + leaf / 2, dir: -1, reach: leaf * 0.85 * reachK }] : [{ at: mid - leaf / 2, dir: 1, reach: leaf * 0.85 * reachK }];
  for (const { at, dir, reach } of units) {
    // The posts stand on the deck: its level at the heel (beside the footprint the surface is the canal's relief, and a
    // base taken there left the portal floating or sunk: the Haarlemmerpoort report, 2026-10-14).
    const base = deckZ(P(at, vc));
    basculeUnit(m, P, u, at, dir, reach, side, base, deckZ, colour, !detail, look);
  }
  return { mesh: m, units: units.length };
}

/** Triangles of movableFrame's portals for a footprint this long along its axis. */
function frameTriangles(along: readonly [number, number], detail: boolean, style: BasculeStyle = 'portal', plan?: LeafPlan | null, id?: string): number {
  const L = plan ? (plan.double ? FRAME.doubleOver + 6 : Math.min(along[1] - along[0], FRAME.doubleOver)) : along[1] - along[0];
  if (style === 'swing') return id && SWING[id]?.masts ? frameTriangles(along, detail, 'basement') : 0;
  if (style === 'plain') return 0;
  if (style === 'basement' && id && BRIDGE_TOWER[id]) return frameTriangles(along, detail, 'basement') + towerTriangles(!detail);
  if (style === 'basement') { const m = emptyMesh(true); for (const at of [0, L]) basementEnd(m, (a, b) => [a, b], [1, 0], at, [3, -3], () => 0, !detail); return m.indices.length / 3; }
  return movableFrame([[0, -3], [L, -3], [L, 3], [0, 3]], () => 0, [], 0.02, detail).mesh.indices.length / 3;
}

/** An edge of a footprint that closes in toward its end by more than this (across per metre along, 22 degrees) is the end's, not the side's. */
const END_CUT_SLOPE = 0.4;
/**
 * Where each side of a footprint runs, [L, R]: `s`, the stations along `u` of its corners, without the ends, and `w`, how far
 * across (along the frame's `v`) each corner lies. A deck cut at
 * a slant ends sooner on one side than on the other, and the stations past that side's corner lie on the end's own edge:
 * the railing followed it across the path like a closing gate (Geert Geertsenbrug, David 2026-12-19: "why does the gate
 * still fold in here?"). Undefined for a side that is all ends (a triangle).
 */
export function flatSides(ring: readonly Vec2[], u: Vec2): ({ s: [number, number]; w: [number, number] } | undefined)[] {
  const f = ringFrame(ring, u), n = ring.length;
  const q = ring.map(p => [(p[0] - f.centre[0]) * u[0] + (p[1] - f.centre[1]) * u[1], (p[0] - f.centre[0]) * f.v[0] + (p[1] - f.centre[1]) * f.v[1]]);
  // The outline's outermost edge over station s on one side: its position across and its slope.
  const outer = (s: number, side: 1 | -1) => {
    let w = -Infinity, slope = 0;
    for (let k = 0; k < n; k++) {
      const a = q[k], b = q[(k + 1) % n];
      if ((a[0] > s) === (b[0] > s)) continue;
      const g = (b[1] - a[1]) / (b[0] - a[0]), at = (a[1] + g * (s - a[0])) * side;
      if (at > w) { w = at; slope = g * side; }
    }
    return { w, slope };
  };
  const stations = [...new Set(q.map(p => p[0]))].sort((a, b) => a - b);
  return ([1, -1] as const).map(side => {
    // Between two neighbouring corners the outermost edge is judged at the middle.
    // A slanted end narrows the deck (both sides' slopes sum past END_CUT_SLOPE); a curved arm shifts both sides together at constant width.
    let i = 0, j = stations.length - 1;
    while (i < j) {
      const mid = (stations[i] + stations[i + 1]) / 2, a = outer(mid, side).slope, b = outer(mid, -side as 1 | -1).slope;
      if (a > END_CUT_SLOPE && a + b > END_CUT_SLOPE && a >= b) i++;
      else break;
    }
    while (j > i) {
      const mid = (stations[j - 1] + stations[j]) / 2, a = outer(mid, side).slope, b = outer(mid, -side as 1 | -1).slope;
      if (a < -END_CUT_SLOPE && a + b < -END_CUT_SLOPE && a <= b) j--;
      else break;
    }
    if (j <= i) return undefined;
    const w = (s: number) => side * Math.max(...q.filter(p => p[0] === s).map(p => p[1] * side), outer(s, side).w);
    return { s: [stations[i], stations[j]], w: [w(stations[i]), w(stations[j])] };
  });
}

/** Width across a footprint at each station along `u` (ring ∩ the cross line), as the kit's rows; `corners`: stations to sample besides. */
function flatRows(ring: readonly Vec2[], u: Vec2, height: HeightFn, overWater: WaterTest, topLift: number, step: number, plein?: WaterTest, corners: readonly number[] = []): KitRow[] {
  const f = ringFrame(ring, u), { centre, v } = f, rows: KitRow[] = [];
  const n = ring.length, len = f.along[1] - f.along[0], count = Math.max(2, Math.ceil(len / step));
  const even = Array.from({ length: count + 1 }, (_, i) => f.along[0] + 0.05 + (len - 0.1) * i / count);
  for (const s of [...even, ...corners.filter(c => c > even[0] && c < even[count] && even.every(e => Math.abs(e - c) > 1e-3))].sort((a, b) => a - b)) {
    const O: Vec2 = [centre[0] + u[0] * s, centre[1] + u[1] * s];
    let t0 = Infinity, t1 = -Infinity;
    for (let k = 0; k < n; k++) {
      const a = ring[k], b = ring[(k + 1) % n];
      // Signed along-distances of the edge's ends; it crosses the line where they change sign.
      const da = (a[0] - O[0]) * u[0] + (a[1] - O[1]) * u[1], db = (b[0] - O[0]) * u[0] + (b[1] - O[1]) * u[1];
      if (Math.abs(da) < 1e-6) { const w = (a[0] - O[0]) * v[0] + (a[1] - O[1]) * v[1]; t0 = Math.min(t0, w); t1 = Math.max(t1, w); }
      if ((da > 0) === (db > 0) || da === db) continue;
      const t = da / (da - db), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, w = (x - O[0]) * v[0] + (y - O[1]) * v[1];
      t0 = Math.min(t0, w); t1 = Math.max(t1, w);
    }
    if (!(t1 - t0 > 0.5)) continue;
    const L: Vec2 = [O[0] + v[0] * t1, O[1] + v[1] * t1], R: Vec2 = [O[0] + v[0] * t0, O[1] + v[1] * t0], c: Vec2 = [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2];
    rows.push({ s, c, n: v, L, R, z: height(c[0], c[1]) + topLift, zL: height(L[0], L[1]) + topLift, zR: height(R[0], R[1]) + topLift,
      water: overWater(c[0], c[1]), wL: overWater(L[0], L[1]), wR: overWater(R[0], R[1]), gL: height(L[0], L[1]), gR: height(R[0], R[1]), ...waterOutside(L, R, v, overWater, plein) });
  }
  return rows;
}

/** Local direction of a flat deck near `end` (0 = start, 1 = end): follows a curved/L-shaped arm instead of global `u`. */
function endAxis(rows: readonly { s: number; c: Vec2 }[], end: 0 | 1, u: Vec2): Vec2 {
  const r = end === 0 ? rows[0] : rows[rows.length - 1], dir = end === 0 ? -1 : 1;
  const ref = end === 0 ? rows.find(q => q.s >= r.s + 2) ?? rows[rows.length - 1] : [...rows].reverse().find(q => q.s <= r.s - 2) ?? rows[0];
  if (!ref || ref === r) return u;
  const dx = (r.c[0] - ref.c[0]) * dir, dy = (r.c[1] - ref.c[1]) * dir, dl = Math.hypot(dx, dy);
  return dl > 1 && (dx * u[0] + dy * u[1]) / dl > 0.5 ? [dx / dl, dy / dl] : u;
}

/**
 * Apron rings for any end of a flat-deck footprint that still sits over water (same bank reach as `flatDeckBody`),
 * so the water mask's street channel (`deckRingsAround`) covers the extended bridge approaches too instead of cutting
 * survey paving/park paths right over the apron (e.g. Vondelpark footbridges BRU2557 / BRU2551).
 */
export function flatDeckAprons(ring: readonly Vec2[], overWater: WaterTest, axis?: Vec2): Vec2[][] {
  if (ring.length < 3) return [];
  const u = axis ?? footprintAxis(ring).u, f = ringFrame(ring, u), { centre, v } = f;
  const n = ring.length, len = f.along[1] - f.along[0];
  if (!(len > 0.2)) return [];
  const sides = flatSides(ring, u);
  const step = Math.max(1, len / 40), count = Math.max(2, Math.ceil(len / step));
  const rows: { s: number; c: Vec2; L: Vec2; R: Vec2 }[] = [];
  for (let i = 0; i <= count; i++) {
    const s = f.along[0] + 0.05 + (len - 0.1) * i / count, O: Vec2 = [centre[0] + u[0] * s, centre[1] + u[1] * s];
    let t0 = Infinity, t1 = -Infinity;
    for (let k = 0; k < n; k++) {
      const a = ring[k], b = ring[(k + 1) % n];
      const da = (a[0] - O[0]) * u[0] + (a[1] - O[1]) * u[1], db = (b[0] - O[0]) * u[0] + (b[1] - O[1]) * u[1];
      if (Math.abs(da) < 1e-6) { const w = (a[0] - O[0]) * v[0] + (a[1] - O[1]) * v[1]; t0 = Math.min(t0, w); t1 = Math.max(t1, w); }
      if ((da > 0) === (db > 0) || da === db) continue;
      const t = da / (da - db), x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, w = (x - O[0]) * v[0] + (y - O[1]) * v[1];
      t0 = Math.min(t0, w); t1 = Math.max(t1, w);
    }
    if (!(t1 - t0 > 0.5)) continue;
    const L: Vec2 = [O[0] + v[0] * t1, O[1] + v[1] * t1], R: Vec2 = [O[0] + v[0] * t0, O[1] + v[1] * t0];
    rows.push({ s, c: [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2] as Vec2, L, R });
  }
  if (rows.length < 2) return [];
  const out: Vec2[][] = [];
  for (const end of [0, 1] as const) {
    const e = end === 0 ? rows[0] : rows[rows.length - 1];
    if (!overWater(e.c[0], e.c[1]) && !overWater(e.L[0], e.L[1]) && !overWater(e.R[0], e.R[1])) continue;
    // Squared off past each side's corner, as flatDeckBody draws it.
    const past = sides.map(a => (a ? Math.max(0, end === 0 ? a.s[0] - e.s : e.s - a.s[1]) : 0));
    const O: Vec2 = [centre[0] + u[0] * e.s, centre[1] + u[1] * e.s], put = (i: 0 | 1, was: Vec2): Vec2 => (past[i] > 1e-6 ? [O[0] + v[0] * sides[i]!.w[end], O[1] + v[1] * sides[i]!.w[end]] : was);
    const L = put(0, e.L), R = put(1, e.R), r = { L, R, c: [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2] as Vec2 };
    const dir = end === 0 ? -1 : 1, hw: Vec2 = [(r.L[0] - r.R[0]) / 2, (r.L[1] - r.R[1]) / 2], eu = endAxis(rows, end, u);
    let land = -1;
    for (let d = 0.5; d <= DECK_REACH_MAX_M; d += 0.5) {
      const cx = r.c[0] + eu[0] * dir * d, cy = r.c[1] + eu[1] * dir * d;
      if (!overWater(cx, cy) && !overWater(cx + hw[0], cy + hw[1]) && !overWater(cx - hw[0], cy - hw[1])) { land = d; break; }
    }
    if (land < 0) continue;
    // Overlap 0.2 m back into the footprint so the 1 m mask raster has no slit between ring and apron.
    const back = -0.2 - Math.max(...past), reach = land + ABUTMENT_DEPTH_M;
    const L0: Vec2 = [r.L[0] + eu[0] * dir * back, r.L[1] + eu[1] * dir * back];
    const R0: Vec2 = [r.R[0] + eu[0] * dir * back, r.R[1] + eu[1] * dir * back];
    const R1: Vec2 = [r.R[0] + eu[0] * dir * reach, r.R[1] + eu[1] * dir * reach];
    const L1: Vec2 = [r.L[0] + eu[0] * dir * reach, r.L[1] + eu[1] * dir * reach];
    const cross = (R0[0] - L0[0]) * (L1[1] - L0[1]) - (R0[1] - L0[1]) * (L1[0] - L0[0]);
    out.push(cross > 0 ? [L0, R0, R1, L1] : [L0, L1, R1, R0]);
  }
  return out;
}

/** An edge of a flat top's triangles at most, metres (flatDeckBody's drapeTriangles). */
const FLAT_TOP_EDGE_M = 3;
/** How far under the riding surface a top with paving on every side lies: out of sight, and under any chord of the road. */
export const COVERED_DEEP_M = 0.18;
/**
 * Decks whose top stays at its own level. OSM7377715 (Coentunnelcircuit): the paving on it is a raised pavement 14 cm over
 * the top, so nothing grey shows; sunk, the grass of the bank beside it came through the top (check:viaducts' edge faults).
 */
export const TOP_KEPT: ReadonlySet<string> = new Set(['OSM7377715']);
type CrossTest = (x: number, y: number) => boolean;
/** A drawn street within this far under the riding surface lies on the deck (not in an underpass below it). */
const DRAWN_STREET_M = 0.25;
/** Maximum extra sink when a drawn street lies below the riding surface, keeping total sink within STREET_OVER_TOP_M (0.33 m). */
const MAX_DEFICIT_M = 0.15;
/** The deepest a corner of a top goes under the riding surface: over STREET_OVER_TOP_M (0.25 m) the street reads as another level. */
const MAX_TOP_SINK_M = 0.24;
/**
 * Between its corners a top's triangle is a straight chord, and the street on the side of a narrow hump is a hollow under
 * it: the corners lay under the street, the grey between them up to 20 cm over the bricks (12.5 m² on OSM7039534,
 * 52.351181, 4.999131). The corners of such a triangle go down by what its middle stands over the street.
 */
function sinkUnderChords(top: MeshArrays, height: HeightFn, drawn: HeightFn): void {
  const P = top.positions, I = top.indices, down = new Map<number, number>();
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3];
    let over = 0;
    for (const [u, v] of [[1 / 3, 1 / 3], [0.5, 0], [0, 0.5], [0.5, 0.5]] as const) {
      const w = 1 - u - v, x = P[a] * w + P[b] * u + P[c] * v, y = P[a + 1] * w + P[b + 1] * u + P[c + 1] * v, street = drawn(x, y);
      if (street === -Infinity || street < height(x, y) - DRAWN_STREET_M) continue;
      over = Math.max(over, P[a + 2] * w + P[b + 2] * u + P[c + 2] * v - street + 0.01);
    }
    if (over > 0.01) for (const v of [a, b, c]) down.set(v, Math.max(down.get(v) ?? 0, over));
  }
  for (const [v, d] of down) P[v + 2] = Math.min(P[v + 2], Math.max(P[v + 2] - d, height(P[v], P[v + 1]) - MAX_TOP_SINK_M));
}
/**
 * A bridge's plain top under the surveyed streets on it. The register's outline runs on over the bank, and the top stood
 * 4 to 14 mm over the paving there (a measured deck's side strips, at the deck's own level, up to 16 cm): flat grey
 * patches with the bricks coming through in jagged shapes wherever the two crossed (David 2026-12-19 on the Westerdok
 * drawbridge at 4.8901,52.3883). A corner goes COVERED_TOP_SINK_M under the riding surface where a surveyed street (or a
 * drawn street band/path via `drawn`) lies within a triangle's edge of it, so no triangle that reaches paving keeps a
 * corner over it. Where paving lies on every side it goes COVERED_DEEP_M down, and where `drawn` shows the street itself
 * sits lower than the riding surface it sinks further by that deficit (up to MAX_DEFICIT_M).
 */
export function sinkCoveredTop(top: MeshArrays, covered: CrossTest, height: HeightFn, bare?: BareStreets, drawn?: HeightFn, /** Also under the street between the corners (sinkUnderChords): not on a deck over dry land, whose end it pulled 7 to 14 cm under the road that meets it (Overschiestraat 52.343444, 4.840884). */ chords = true): number {
  let n = 0;
  const keep = bare?.points.length ? levelCorners(top, bare.points, bare.drawn) : undefined;
  for (let v = 0; v < top.positions.length; v += 3) {
    const x = top.positions[v], y = top.positions[v + 1], hz = height(x, y);
    const up = keep?.get(v / 3);
    if (up !== undefined) {
      if (up) top.positions[v + 2] = Math.min(top.positions[v + 2], hz - up);
      // Stay just under a drawn street on a kept dry-way-deck corner, capped at 0.03 m below hz so deck-end steps stay <= 0.05 m.
      if (drawn) { const sz = drawn(x, y); if (sz >= hz - DRAWN_STREET_M) top.positions[v + 2] = Math.min(top.positions[v + 2], Math.max(hz - RING_SINK_M, sz - 0.01)); }
      continue;
    }
    let hits = 0, maxDeficit = 0;
    const probe = (px: number, py: number) => {
      let hit = covered(px, py);
      if (drawn) {
        const sz = drawn(px, py);
        if (sz > -Infinity) {
          const ph = px === x && py === y ? hz : height(px, py);
          if (sz >= ph - DRAWN_STREET_M) {
            hit = true;
            const def = ph - sz;
            if (def > maxDeficit) maxDeficit = Math.min(MAX_DEFICIT_M, def);
          }
        }
      }
      if (hit) hits++;
    };
    probe(x, y);
    for (const r of [FLAT_TOP_EDGE_M / 2, FLAT_TOP_EDGE_M]) for (let a = 0; a < 8; a++) probe(x + Math.cos(a * Math.PI / 4) * r, y + Math.sin(a * Math.PI / 4) * r);
    if (hits) {
      const base = hits === 17 ? (bare ? DRY_DEEP_M : COVERED_DEEP_M) : COVERED_TOP_SINK_M;
      const sink = Math.max(base, COVERED_TOP_SINK_M + maxDeficit);
      top.positions[v + 2] = Math.min(top.positions[v + 2], hz - sink);
      n++;
    }
  }
  if (drawn && chords) sinkUnderChords(top, height, drawn);
  return n;
}

/** COVERED_DEEP_M for a dry way deck: still under the road's chords (10 cm at most), and a strip that is missed is no deeper. */
const DRY_DEEP_M = 0.12;
/** The triangles next to the level ones go this far under, so that the slope between level and deep does not start at the strip. */
const RING_SINK_M = 0.03;

/** The triangles of a mesh (their first index) that hold one of the points. */
function holding(m: MeshArrays, points: readonly Vec2[]): Set<number> {
  const P = m.positions, I = m.indices, out = new Set<number>(), bins = new Map<number, Vec2[]>(), key = (i: number, j: number) => (i + 32768) * 65536 + j + 32768;
  for (const p of points) { const k = key(Math.floor(p[0]), Math.floor(p[1])), l = bins.get(k); if (l) l.push(p); else bins.set(k, [p]); }
  for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, d = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (P[b + 1] - P[a + 1]);
    if (Math.abs(d) < 1e-9) continue;
    const j0 = Math.floor(Math.min(P[a + 1], P[b + 1], P[c + 1])), j1 = Math.floor(Math.max(P[a + 1], P[b + 1], P[c + 1])), i1 = Math.floor(Math.max(P[a], P[b], P[c]));
    search: for (let i = Math.floor(Math.min(P[a], P[b], P[c])); i <= i1; i++) for (let j = j0; j <= j1; j++) for (const [x, y] of bins.get(key(i, j)) ?? []) {
      const u = ((x - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (y - P[a + 1])) / d, v = ((P[b] - P[a]) * (y - P[a + 1]) - (x - P[a]) * (P[b + 1] - P[a + 1])) / d;
      if (u >= -1e-3 && v >= -1e-3 && u + v <= 1 + 1e-3) { out.add(t); break search; }
    }
  }
  return out;
}

/**
 * The corners of a top that stay level: those of the triangles with a bare point in them, where no street is drawn and the top
 * is what a rider sees. A dry way deck is as wide as its road, and strips of a few centimetres to decimetres between the road's
 * drawn pieces showed its sunk top as a slot up to 19 cm deep across the lane (the A10's deck ends, 2026-12-20). Such a
 * triangle stays up whole, so the top is cut in four first: less of it stays up, and it follows the road closer.
 */
function levelCorners(top: MeshArrays, bare: readonly Vec2[], covers?: CrossTest): Map<number, number> {
  // All of it once, so it follows the road closer, then round the bare points again.
  cutInFour(top, top.indices.map((_, t) => t).filter(t => t % 3 === 0));
  cutInFour(top, holding(top, bare));
  const keep = new Set<number>(), I = top.indices;
  for (const t of holding(top, bare)) keep.add(I[t]).add(I[t + 1]).add(I[t + 2]);
  // Where this cell draws no street, a neighbour does: its gaps are not seen from here.
  if (covers) for (let t = 0; t < I.length; t += 3) { const P = top.positions, [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3]; if (!covers((P[a] + P[b] + P[c]) / 3, (P[a + 1] + P[b + 1] + P[c + 1]) / 3)) keep.add(I[t]).add(I[t + 1]).add(I[t + 2]); }
  const out = new Map([...keep].map(v => [v, 0] as [number, number]));
  for (let t = 0; t < I.length; t += 3) if (keep.has(I[t]) || keep.has(I[t + 1]) || keep.has(I[t + 2])) for (let e = 0; e < 3; e++) if (!out.has(I[t + e])) out.set(I[t + e], RING_SINK_M);
  return out;
}

/** Where no street is drawn beside the drawn ones (`points`), and whether this cell draws one at a point. */
export interface BareStreets { points: Vec2[]; drawn: CrossTest }

/**
 * These triangles of a top in four, at their edges' middles, the ones beside them in two or three, so that no edge has a corner
 * on one side only. The top's outline is not cut: a corner on it rounds off the line (by under a millimetre, enough for
 * check:viaducts to read the street below at the Henk Sneevlietweg's deck end).
 */
function cutInFour(top: MeshArrays, tris: Iterable<number>): void {
  const I = top.indices, id = (a: number, b: number) => (a < b ? `${a},${b}` : `${b},${a}`), uses = new Map<string, number>(), mids = new Map<string, number>(), out: number[] = [];
  const edges = (t: number): [number, number][] => [[I[t], I[t + 1]], [I[t + 1], I[t + 2]], [I[t + 2], I[t]]];
  for (let t = 0; t < I.length; t += 3) for (const [a, b] of edges(t)) uses.set(id(a, b), (uses.get(id(a, b)) ?? 0) + 1);
  for (const t of tris) for (const [a, b] of edges(t)) {
    const k = id(a, b);
    if (uses.get(k) === 1 || mids.has(k)) continue;
    const n = top.positions.length / 3;
    for (const arr of [top.uvs, top.colors, top.positions]) if (arr?.length) { const s = arr.length / n; for (let q = 0; q < s; q++) arr.push((arr[a * s + q] + arr[b * s + q]) / 2); }
    mids.set(k, n);
  }
  for (let t = 0; t < I.length; t += 3) {
    let [a, b, c] = [I[t], I[t + 1], I[t + 2]], ab = mids.get(id(a, b)), bc = mids.get(id(b, c)), ca = mids.get(id(c, a));
    const n = [ab, bc, ca].filter(v => v !== undefined).length;
    if (n === 3) { out.push(a, ab!, ca!, ab!, b, bc!, ca!, bc!, c, ab!, bc!, ca!); continue; }
    if (!n) { out.push(a, b, c); continue; }
    // Turned so that ab is the one cut edge, or of two the whole one.
    while (n === 1 ? ab === undefined : ab !== undefined) [a, b, c, ab, bc, ca] = [b, c, a, bc, ca, ab];
    if (n === 1) out.push(a, ab!, c, ab!, b, c); else out.push(a, b, bc!, a, bc!, ca!, ca!, bc!, c);
  }
  top.indices = out;
}

/** How far outside a drawn street's edge bare ground is looked for, and how often along it, metres. */
const BARE_OFF_M = 0.01, BARE_STEP_M = 0.5;
/** Points just outside the edges of these streets, in the box, where none of them is drawn at the riding surface (a street DRAWN_NEAR_M lower passes under the deck). */
export function bareBeside(meshes: readonly MeshArrays[], box: readonly number[], height: HeightFn): BareStreets {
  const drawn = drawnOver(meshes, box), out: Vec2[] = [];
  for (const { positions: P, indices: I } of meshes) {
    const edges = new Map<number, number>(), N = P.length / 3, inBox = (v: number) => P[v * 3] > box[0] && P[v * 3] < box[2] && P[v * 3 + 1] > box[1] && P[v * 3 + 1] < box[3];
    // An edge of one triangle only is the mesh's border; kept with the side its triangle lies on.
    for (let t = 0; t < I.length; t += 3) { if (!inBox(I[t]) && !inBox(I[t + 1]) && !inBox(I[t + 2])) continue; for (let e = 0; e < 3; e++) { const a = I[t + e], b = I[t + (e + 1) % 3], k = a < b ? a * N + b : b * N + a; edges.set(k, edges.has(k) ? -1 : I[t + (e + 2) % 3]); } }
    for (const [k, c] of edges) {
      if (c < 0) continue;
      const a = Math.floor(k / N) * 3, b = (k % N) * 3, dx = P[b] - P[a], dy = P[b + 1] - P[a + 1], l = Math.hypot(dx, dy);
      if (l < 1e-6) continue;
      const side = dx * (P[c * 3 + 1] - P[a + 1]) - dy * (P[c * 3] - P[a]) > 0 ? -1 : 1, ox = -dy / l * side * BARE_OFF_M, oy = dx / l * side * BARE_OFF_M, n = Math.ceil(l / BARE_STEP_M);
      for (let i = 0; i < n; i++) { const f = (i + 0.5) / n, x = P[a] + dx * f + ox, y = P[a + 1] + dy * f + oy; if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) continue; if (drawn(x, y) < height(x, y) - DRAWN_NEAR_M) out.push([x, y]); }
    }
  }
  return { points: out, drawn: (x, y) => drawn(x, y) >= height(x, y) - DRAWN_NEAR_M };
}
/** A street drawn this far (m) under the riding surface or more is not on the deck. */
const DRAWN_NEAR_M = 0.15;

/** The highest of these meshes at a point in the box, -Infinity where none lies. Their triangles are binned, so a long deck costs no raster. */
export function drawnOver(meshes: readonly MeshArrays[], [x0, y0, x1, y1]: readonly number[]): HeightFn {
  const B = 4, bins = new Map<number, number[]>(), T: number[] = [], key = (i: number, j: number) => (i + 8192) * 16384 + j + 8192;
  for (const { positions: P, indices: I } of meshes) for (let t = 0; t < I.length; t += 3) {
    const a = I[t] * 3, b = I[t + 1] * 3, c = I[t + 2] * 3, xa = Math.min(P[a], P[b], P[c]), xb = Math.max(P[a], P[b], P[c]), ya = Math.min(P[a + 1], P[b + 1], P[c + 1]), yb = Math.max(P[a + 1], P[b + 1], P[c + 1]);
    if (xb < x0 || xa > x1 || yb < y0 || ya > y1) continue;
    const d = (P[b] - P[a]) * (P[c + 1] - P[a + 1]) - (P[c] - P[a]) * (P[b + 1] - P[a + 1]);
    if (Math.abs(d) < 1e-9) continue;
    const n = T.length; T.push(P[a], P[a + 1], P[a + 2], P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2], P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2], d);
    for (let i = Math.floor(Math.max(xa, x0) / B); i <= Math.floor(Math.min(xb, x1) / B); i++) for (let j = Math.floor(Math.max(ya, y0) / B); j <= Math.floor(Math.min(yb, y1) / B); j++) { const k = key(i, j), l = bins.get(k); if (l) l.push(n); else bins.set(k, [n]); }
  }
  return (x, y) => {
    let z = -Infinity;
    for (const n of bins.get(key(Math.floor(x / B), Math.floor(y / B))) ?? []) {
      const dx = x - T[n], dy = y - T[n + 1], u = (dx * T[n + 7] - T[n + 6] * dy) / T[n + 9], v = (T[n + 3] * dy - dx * T[n + 4]) / T[n + 9];
      if (u >= -1e-6 && v >= -1e-6 && u + v <= 1 + 1e-6) z = Math.max(z, T[n + 2] + T[n + 5] * u + T[n + 8] * v);
    }
    return z;
  };
}

/**
 * An unmeasured footprint (CCW ring, scene coords): its top draped on the
 * surface, and the kit's body over the stretch that crosses water (the
 * crossing axis `opts.axis`, from the bridge ways through it, else its long
 * axis). Masonry footprints (the Torensluis) get arches, movable ones the
 * bascule leaf, narrow ones the footbridge, the rest a girder.
 */
export function flatDeckBody(ring: readonly Vec2[], height: HeightFn, overWater: WaterTest, topLift = 0.02, thickness = 0.45, opts: { /** Where the survey draws a surface of its own (a road, a path, a pavement): the hidden top sinks under it. */ covered?: CrossTest; /** Drawn street surface height at (x, y) (including OSM bands and park paths not in the survey), -Infinity where none. */ drawn?: HeightFn; railings?: boolean; axis?: Vec2; movableWays?: readonly (readonly Vec2[])[]; crossing?: CrossingTest; /** Mapped water under a surveyed surface (a plein over a canal): no railing beside it (railingRuns.ts waterOutside `plein`). */ plein?: WaterTest } = {}): { top: MeshArrays; body: MeshArrays; railingPosts: number; kind: BridgeKind | null; triangles: number; level: number; floating: number } {
  const top = emptyMesh(true);
  const flat = ring.flatMap(p => [p[0], p[1]]);
  drapeTriangles(top, flat, earcut(flat), height, topLift, FLAT_TOP_EDGE_M, DECK_TOP);
  const u = opts.axis ?? footprintAxis(ring).u, lod = opts.railings === false ? 1 : 0;
  const sides = flatSides(ring, u), { along: [f0, f1], centre: mid, v } = ringFrame(ring, u);
  // A station a metre apart, at most ~40 along a long footprint (a lock complex: BRU0246 is 85 m with 127 ring vertices).
  const all = flatRows(ring, u, height, overWater, topLift, Math.max(1, (ringFrame(ring, u).along[1] - ringFrame(ring, u).along[0]) / 40), opts.plein, sides.flatMap(r => r?.s ?? []));
  // A footprint end still over water reaches on to the bank (ABUTMENT_DEPTH_M past the first land, at most DECK_REACH_MAX_M).
  let floating = 0;
  if (all.length >= 2) for (const end of [0, 1] as const) {
    const dir = end === 0 ? -1 : 1, e = end === 0 ? all[0] : all[all.length - 1];
    if (!e.water && !e.wL && !e.wR) continue;
    // An end cut at a slant is squared off first: past its corner each side runs straight on, so the reach is as wide as the deck.
    let inner = end === 0 ? 0 : all.length - 1;
    for (let k = inner; k >= 0 && k < all.length; k -= dir) {
      const q = all[k], past = sides.map(a => !!a && (end === 0 ? q.s < a.s[0] - 1e-6 : q.s > a.s[1] + 1e-6));
      if (!past[0] && !past[1]) break;
      const O: Vec2 = [mid[0] + u[0] * q.s, mid[1] + u[1] * q.s], put = (i: 0 | 1, was: Vec2): Vec2 => (past[i] ? [O[0] + v[0] * sides[i]!.w[end], O[1] + v[1] * sides[i]!.w[end]] : was);
      const L = put(0, q.L), R = put(1, q.R), c: Vec2 = [(L[0] + R[0]) / 2, (L[1] + R[1]) / 2];
      all[k] = { ...q, c, L, R, z: height(c[0], c[1]) + topLift, zL: height(L[0], L[1]) + topLift, zR: height(R[0], R[1]) + topLift, water: overWater(c[0], c[1]), wL: overWater(L[0], L[1]), wR: overWater(R[0], R[1]), gL: height(L[0], L[1]), gR: height(R[0], R[1]), ...waterOutside(L, R, q.n, overWater, opts.plein) };
      inner = Math.max(0, Math.min(all.length - 1, k - dir));
    }
    const r = end === 0 ? all[0] : all[all.length - 1];
    const hw: Vec2 = [(r.L[0] - r.R[0]) / 2, (r.L[1] - r.R[1]) / 2], eu = endAxis(all, end, u);
    const at = (d: number): KitRow => {
      const c: Vec2 = [r.c[0] + eu[0] * dir * d, r.c[1] + eu[1] * dir * d], L: Vec2 = [c[0] + hw[0], c[1] + hw[1]], R: Vec2 = [c[0] - hw[0], c[1] - hw[1]];
      const z = Math.max(r.z, height(c[0], c[1]) + topLift), zL = Math.max(r.zL, height(L[0], L[1]) + topLift), zR = Math.max(r.zR, height(R[0], R[1]) + topLift);
      return { s: r.s + dir * d, c, n: r.n, L, R, z, zL, zR, water: overWater(c[0], c[1]), wL: overWater(L[0], L[1]), wR: overWater(R[0], R[1]), gL: height(L[0], L[1]), gR: height(R[0], R[1]), ...waterOutside(L, R, r.n, overWater, opts.plein) };
    };
    let land = -1;
    for (let d = 0.5; d <= DECK_REACH_MAX_M; d += 0.5) { const q = at(d); if (!q.water && !q.wL && !q.wR) { land = d; break; } }
    if (land < 0) { floating++; continue; }
    const apron: KitRow[] = [];
    for (let d = 1; d < land + ABUTMENT_DEPTH_M; d += 1) apron.push(at(d));
    apron.push(at(land + ABUTMENT_DEPTH_M));
    // The apron's top: quads from the end row out, subdivided across so wide aprons follow the surface and sink under paving.
    const seq = [...(end === 0 ? all.slice(0, inner + 1).reverse() : all.slice(inner)), ...apron];
    const maxApronW = Math.max(...seq.map(q => Math.hypot(q.L[0] - q.R[0], q.L[1] - q.R[1])));
    const cols = Math.max(1, Math.ceil(maxApronW / FLAT_TOP_EDGE_M));
    const apronBase = top.positions.length / 3;
    for (const q of seq) {
      for (let c = 0; c <= cols; c++) {
        const f = c / cols, x = q.L[0] + (q.R[0] - q.L[0]) * f, y = q.L[1] + (q.R[1] - q.L[1]) * f;
        const z = c === 0 ? q.zL : c === cols ? q.zR : Math.max(q.zL + (q.zR - q.zL) * f, height(x, y) + topLift);
        vertex(top, x, y, z, DECK_TOP);
      }
    }
    for (let k = 0; k + 1 < seq.length; k++) {
      const a = seq[k], b = seq[k + 1], flip = (a.R[0] - a.L[0]) * (b.L[1] - a.L[1]) - (a.R[1] - a.L[1]) * (b.L[0] - a.L[0]) <= 0;
      for (let c = 0; c < cols; c++) {
        const i0 = apronBase + k * (cols + 1) + c, i1 = i0 + 1, i2 = i0 + cols + 2, i3 = i0 + cols + 1;
        if (!flip) top.indices.push(i0, i1, i2, i0, i2, i3); else top.indices.push(i0, i2, i1, i0, i3, i2);
      }
    }
    if (end === 0) all.unshift(...apron.reverse()); else all.push(...apron);
  }
  if (opts.covered || opts.drawn) sinkCoveredTop(top, opts.covered ?? (() => false), height, undefined, opts.drawn);
  const first = all.findIndex(r => r.water), last = all.length - 1 - [...all].reverse().findIndex(r => r.water);
  if (first < 0) return { top, body: emptyMesh(true), railingPosts: 0, kind: null, triangles: 0, level: 0, floating };
  const rows = all.slice(Math.max(0, first - 1), Math.min(all.length, last + 2));
  const spans: [number, number][] = [];
  for (let k = 0; k < rows.length; k++) if (rows[k].water) {
    const run = spans[spans.length - 1];
    // Runs a pier or a mapped island apart (under 6 m) are one span: the kit draws its own piers.
    if (run && (rows[k - 1]?.water || rows[k].s - run[1] < 6)) run[1] = rows[k].s; else spans.push([rows[k].s, rows[k].s]);
  }
  const centre = ringFrame(ring, u).centre, found = flatHintAt(centre[0], centre[1]), hint = found?.hint ?? null;
  const widths = rows.map(r => Math.hypot(r.L[0] - r.R[0], r.L[1] - r.R[1])).sort((a, b) => a - b);
  const facts = found ? bridgeFacts(found.id) : null;
  const kind = flatKind(false, widths[widths.length >> 1], hint, facts);
  const style = kind === 'bascule' ? basculeStyle(found?.id, hint) : null, swing = style === 'swing' && found ? SWING[found.id] : undefined;
  const plan = kind === 'bascule' && !swing ? movableLeaves(ring, u, opts.movableWays ?? []) : null;
  // A swing bridge turns as one leaf: the OSM movable way's stretch (bridge=movable), else the whole water; its pivot
  // read from the photo (SwingSpec).
  const moving = swing ? movableLeaves(ring, u, opts.movableWays ?? []) : null;
  const swingLeaf: [number, number] | null = !swing ? null : moving ? [moving.leaves[0][0], moving.leaves[moving.leaves.length - 1][1]] : [all[first].s - 0.3, all[last].s + 0.3];
  const leaves = swingLeaf ? [swingLeaf] : kind === 'bascule' ? singleLeafPlan(plan ?? basculeLeaves(ringFrame(ring, u).along), found?.id).leaves : undefined;
  const trim = found ? BASCULE_TRIM[found.id] : undefined;
  // Each side's railing stops at the deck's own corner; an end that reaches on over the water (the apron above) keeps its railing to the bank.
  const railSides = sides.map(r => [!r || all[0].s < f0 ? -Infinity : r.s[0], !r || all[all.length - 1].s > f1 ? Infinity : r.s[1]]) as [[number, number], [number, number]];
  const kitInput: KitInput = {
    id: found?.id ?? '', kind, material: kind === 'arch' ? 'masonry' : hint?.material ?? 'concrete', rows,
    parapet: [all[first].s - 0.5, all[last].s + 0.5], parapetSides: railSides, spans, waterZ: Math.min(...rows.map(r => r.z)) - FLAT_FREEBOARD_M, lod, thickness: plan || swing ? Math.max(thickness, LEAF_DEPTH_M) : thickness,
    leaves, colour: kind === 'bascule' ? (trim?.leaf ? KIT_COLOURS[trim.leaf] : basculeColour(hint, found?.id)) : undefined, lateralTol: 0.5, facts, ...(opts.crossing ? { crossing: opts.crossing } : {}),
    ...(kind === 'bascule' && trim?.rail ? { railColour: KIT_COLOURS[trim.rail] } : {}),
    ...(swing && swingLeaf ? { swing: { pivot: swingPivot(swing, swingLeaf, u), leafLen: swingLeaf[1] - swingLeaf[0], fenders: swing.fenders } } : {}),
    // A bascule's portals (movableFrame, drawn by the cell beside this body) share its budget.
    budget: kind === 'bascule' ? (lod === 0 ? (facts?.named ? KIT_BUDGET.named : KIT_BUDGET.near) : (facts?.named ? KIT_BUDGET.namedFar : KIT_BUDGET.far)) - frameTriangles(ringFrame(ring, u).along, lod === 0, basculeStyle(found?.id, hint), plan, found?.id) : undefined,
  };
  const { mesh, info } = buildKit(kitInput);
  // The far ring of a double bascule: its two portals are the silhouette; a fascia that does not fit beside them is dropped.
  if (kind === 'bascule' && lod === 1 && info.triangles - kitAllowance(kitInput) > (facts?.named ? KIT_BUDGET.namedFar : KIT_BUDGET.far) - frameTriangles(ringFrame(ring, u).along, false, basculeStyle(found?.id, hint), plan, found?.id)) return { top, body: emptyMesh(true), railingPosts: 0, kind, triangles: 0, level: info.level, floating };
  return { top, body: mesh, railingPosts: info.railingPosts, kind, triangles: info.triangles, level: info.level, floating };
}

/** An unmeasured footprint carries no water level: its kit body reaches this far under its lowest top (the belt quays stand ~1.8 m over the boezem). */
const FLAT_FREEBOARD_M = 1.8;

/**
 * Inside a measured deck's corridor over its water: within the water extent (the deck span where the profile has none)
 * shrunk by `inset` at both ends, and within the deck's half-width plus `pad`. The water polygons of the extract stop
 * at a wide bridge's faces (the BGT waterdeel leaves the overbruggingsdeel out), so their shores ran across the canal
 * under the Torensluis and the quay wall drawn there, topped at the deck's height, filled its arches (bridge-fidelity
 * e2e 2026-10-14). The quay walls skip shores in here.
 */
export function underDeck(decks: readonly DeckSurface[], inset = 1.5, pad = 2): (x: number, y: number) => boolean {
  const over = deckOver(decks, inset, pad);
  return (x, y) => !!over(x, y);
}

/**
 * Under a beam bridge's deck, a shore across the bridge's axis (n: its normal) is the bank the deck lands on: its wall is
 * seen beside and under the slab (Prins Hendrikkade, BRU0486: 8 m of sky there). A shore along the axis is where the
 * extract's water stops at the bridge's face, and an arch bridge's kit has its own abutments.
 */
export function bankUnderDeck(decks: readonly DeckSurface[]): (x: number, y: number, nx: number, ny: number) => boolean {
  const over = deckOver(decks, 1.5, 2);
  return (x, y, nx, ny) => { const o = over(x, y); return !!o && o.deck.profile.family !== 'masonry-arch' && Math.abs(nx * o.axis[0] + ny * o.axis[1]) > BANK_ACROSS_MIN; };
}
/** Within 45 degrees of square to the bridge. */
const BANK_ACROSS_MIN = Math.SQRT1_2;

/** The deck whose corridor over the water (see underDeck) holds a point, and its unit axis there. */
function deckOver(decks: readonly DeckSurface[], inset: number, pad: number): (x: number, y: number) => { deck: DeckSurface; axis: Vec2 } | null {
  const boxes = decks.map(d => d.profile.bbox);
  return (x, y) => {
    for (let k = 0; k < decks.length; k++) {
      const b = boxes[k];
      if (x < b[0] - 30 || x > b[2] + 30 || y < b[1] - 30 || y > b[3] + 30) continue;
      // The bridge itself: its ramps (surface.ts rampEnds) are ground, and the quay goes on beside them.
      const p = decks[k].profile, core = p.ramped ? p.core : undefined, ext = p.water ?? core ?? p.deck;
      let best = -1, bd = Infinity;
      for (let i = 0; i < p.s.length; i++) { const d = (p.x[i] - x) ** 2 + (p.y[i] - y) ** 2; if (d < bd) { bd = d; best = i; } }
      if (best < 0 || p.s[best] < ext[0] + inset || p.s[best] > ext[1] - inset) continue;
      // Which side of the road line, and that side's half-width (DeckProfile.sides).
      const [dx, dy] = axisAt(p, best), l = Math.hypot(dx, dy) || 1, c = (-(x - p.x[best]) * dy + (y - p.y[best]) * dx) / l, [wl, wr] = sideWidths(p, best);
      // A ramp takes the bridge's surveyed width over its first station; the terrace beside it kept no quay (Doelensluis).
      const ramp = core && (p.s[best] < core[0] || p.s[best] > core[1]), hl = ramp ? Math.min(wl, p.halfWidth[best]) : wl, hr = ramp ? Math.min(wr, p.halfWidth[best]) : wr;
      if ((c >= 0 ? c < hl + pad : -c < hr + pad)) return { deck: decks[k], axis: [dx / l, dy / l] };
    }
    return null;
  };
}

/** The widest deck a canal is followed under, m (Torensluis is 42 m wide). */
export const DECK_ACROSS_MAX_M = 60;

/**
 * What to do with a quay wall under a bridge: `false` draws it whole (not under a deck), `true` leaves it out (the
 * canal goes on behind it: a shore the water polygons drew across the canal at the bridge's face), 'under' draws it up
 * into the deck. `underDeck` alone left out every shore in the corridor, real banks too: where the bridge's own
 * abutment stands further in, the sky showed under its edge (BRU0096, Prinsengracht at the Leidsegracht, 2026-12-23).
 */
export function quayUnderDeck(under: (x: number, y: number) => boolean, overWater: (x: number, y: number) => boolean): (x: number, y: number, nx: number, ny: number) => boolean | 'under' {
  return (x, y, nx, ny) => {
    if (!under(x, y)) return false;
    // The first metre is the shore's own ragged line.
    for (let d = 1.5; d <= DECK_ACROSS_MAX_M; d++) {
      const px = x + nx * d, py = y + ny * d;
      if (overWater(px, py)) return true;
      if (!under(px, py)) return overWater(px + nx * 1.5, py + ny * 1.5) ? true : 'under';
    }
    return 'under';
  };
}

