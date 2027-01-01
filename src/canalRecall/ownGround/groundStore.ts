// Streaming data for the own ground in the game (DOM-free; runs in the ground
// worker and on the main thread). docs/research/own-ground-20261009.md.
//
// Cells are the elevation-v1 1 km cells (axis-aligned rectangles in the game's
// local frame, since both frames are equirectangular about the same origin).
// Per cell the store provides: the relief around it (RD 1 km tiles from
// ground-height-v1), its water polygons and shores (elevation-v1), its
// measured and flat bridge decks (elevation-v1 bridges.json, placed on the
// relief), and its OSM ground (own-ground-osm-v1/cells: a way belongs to the
// cell of its midpoint, an area to the cell of its bbox centre).
//
// One `GroundSurface` serves the whole streamed area: its local → RD map is a
// quadratic fit about the origin over ±9 km (residual < 1 cm, measured), so
// heights agree exactly between the worker and the main thread.

import { packLine, unpackLine, type PackedLine } from '../rendererShared/packedLine';
import { EMBANKMENTS, embankmentFront, embankmentRelief, embankmentsIn } from './embankment.js';
import { ChangeLog } from './changeLog.js';
import { trialOn, type GroundTrialFlags } from './groundFixes.js';
import { lngLatToRd } from '../facade/rdNew.js';
import { cellKey, localToLngLat, validateIndex, type BridgeExtract, type ElevationIndex, type WaterCell } from '../elevation/elevationData.js';
import { DRY_OVERPASSES, dryOverpassProfile, isDryOverpass, isDryOverpassReplaced } from './dryOverpasses.js';
import { decodeFallback, decodeProfile, type DeckProfile } from '../elevation/bridgeDeck.js';
import { applyLocalToRdInto, extendTile, fitLocalToRd, GroundField, readGroundTile, tileKey, type GroundIndex } from './heightField.js';
import { GroundSurface, type DeckSurface, type Vec2 } from './surface.js';
import type { OsmGroundExtract } from './osmGround.js';
import type { ParksCell, ParksManifest } from './parks.js';
import { decodeLine } from './parks.js';
import { decodePhotoEvidence, EMPTY_EVIDENCE, isPhotoEvidence, PHOTO_EVIDENCE_FILE, type PhotoEvidence } from './photoEvidence.js';
import { wetGroundRings } from './wetGround.js';
import { decodeRoadLine, roadCellDir, ROAD_CELL_VERSIONS, type RoadCell, type RoadsManifest } from './roadCells.js';
import { decodeMarks, isRoadMarksCell, type RoadMark, type RoadMarksManifest } from './roadMarks.js';
import { decodePlatforms, decodeRail, isRailCell, RAIL_EXTRACT, type RailManifest, type RailPlatform, type RailWay } from './railTracks.js';
import type { CourtyardsCell, CourtyardsManifest } from './courtyards.js';
import { GROUND_EXTRAS_EXTRACT, type GroundExtrasCell, type GroundExtrasManifest } from './groundExtras.js';
import { OPEN_GROUND_CLIPPED_EXTRACT, OPEN_GROUND_EXTRACT, type OpenGroundCell, type OpenGroundManifest } from './groundSurface.js';
import { openUnderFootbridges, shoreLevelsFromWater, waterZAt, type OpeningDeck, type WaterGeometry } from './water.js';
import { openUnderHouseboats, type Boat } from './moorings.js';
import type { CellDetail, CellInput } from './groundCell.js';
import { farBlockCells, type FarBlockInput } from './farRing.js';
import type { CellPlan, DeckSurvey, WayDeckPlan } from './cellPlan.js';
import { bridgeRoads, cutWays, isTunnelTags, planCutsSteps, type Cut, type CutWay } from './tunnels.js';
import { CROSSINGS, crossingIndex, insideRing, slopeOf, type CrossingCutStats, type CrossingIndex, type CrossingRuntime } from './crossings.js';
import { MODEL_ENVELOPES_PATH, RAIL_DECK_DEPTH_M, type EnvelopeRecord, type ModelEnvelopesFile } from './levels/envelopes.js';
import { LEVELS_HEIGHTS_PATH, levelsDrawn, outsideLevelsOff, withLevelHeights, type LevelHeightsFile } from './levels/levelHeights.js';
import { groundSlicesOn, pageFrameBudget } from './frameBudget.js';
import { loadSliceOn } from '../engine/loadSlice.js';
import { nearRings } from './claimRings.js';
import { crossersFinder } from './crossLines.js';
import { retrying } from './groundResidency.js';

/** Relief ensured (and scanned) this far around a cell with tunnel portals, metres: a ramp's reach from its portal. */

/**
 * End the current task so a frame can run (#129 stutter: a cell's relief, decks, way decks and tunnel cuts ran as one
 * microtask chain after its fetch, 50-90 ms on the main thread at 1x). On the page only; a worker has no frames to keep.
 * scheduler.yield where the browser has it (continues ahead of other tasks), else a zero-delay timeout.
 */
export const yieldToFrame = (step?: string, fresh = false): Promise<void> => {
  const g = globalThis as { document?: unknown; scheduler?: { yield?: () => Promise<void> } };
  if (!g.document) return Promise.resolve();
  // One budget per frame across every slice in flight (frameBudget.ts, lane E2): `?groundFrameBudget=0` restores
  // the plain yield.
  const budget = pageFrameBudget();
  // `fresh`: this slice resumed from a fetch or a pool decode, not from a yield, so its start is now; the time since the
  // last resume of any slice was idle or other work (lane hitch-aerial-ground: `parse-in` read p50 9 ms of no ground work).
  if (budget) return budget.yield(fresh && groundSlicesOn() ? performance.now() : undefined, step);
  return g.scheduler?.yield ? g.scheduler.yield() : new Promise(resolve => setTimeout(resolve, 0));
};

/**
 * A yieldToFrame that yields only once `budgetMs` of work ran since the pacer's last yield (or its making): a loop
 * calls it after each step and ends its task every few milliseconds instead of after every step (#129).
 */
export const PACE_BUDGET_MS = 6;

/**
 * Before a fetched cell's JSON.parse (lane E5, #218): end the task that resolved the fetch, so the parse is a slice the
 * frame budget can count and defer (`?groundFrameBudget=1`), not work tacked onto whichever continuation ran first. At
 * ride start the parses ran back to back after `Response.arrayBuffer` with no frame between them (100-133 ms frames on
 * the desktop cold start). `?groundParseYield=0` parses at once, as before.
 */
let parseYieldOn: boolean | undefined;
export const beforeParse = (step = 'parse-in'): Promise<void> => {
  if (parseYieldOn === undefined) {
    try { parseYieldOn = new URLSearchParams((globalThis as { location?: { search?: string } }).location?.search ?? '').get('groundParseYield') !== '0'; } catch { parseYieldOn = true; }
  }
  return parseYieldOn ? yieldToFrame(step, true) : Promise.resolve();
};
export const pacer = (budgetMs = PACE_BUDGET_MS, step?: string): ((at?: string) => Promise<void>) => {
  let last = performance.now();
  // `at`: the step that just ran, when one pacer serves several loops (the ground-slice mark's id).
  return async (at?: string) => {
    if (performance.now() - last < budgetMs) return;
    await yieldToFrame(at ?? step);
    last = performance.now();
  };
};

export const CUT_REACH_M = 600;
/** Store phases that end a page slice as a step of their own (frameBudget.ts `close`, the ground-slice mark's id). */
const CLOSING_PHASES: ReadonlySet<string> = new Set(['parse:osm', 'parse:parks', 'parse:roads', 'parse:marks', 'parse:rail', 'parse:courtyards', 'parse:openGround', 'parse:water', 'relief:insert', 'relief:synth', 'cuts:ways', 'decks:place']);
import { deckReach, flatDeckAprons, footprintAxis, movableApproaches, pointInRing } from './decks.js';
import { prepareWays, isBridgeWay } from './streets.js';
import { DIP_BLEND_M, DIP_FOOT_REACH_M, DIP_MAX_M, DIP_PAD_M, DIP_STEP_M, emptyDipStats, loadFill, planStreetDips, STREET_DIPS_EXTRACT, type DipCellFile, type DipCellsManifest, type DipStats, type Fill } from './streetDips.js';
import { FLOORS_OFF, UNDER_RAIL_FLOORS, fillOnFloor, floorsOffRecords, underRailRelief, type UnderRailFloor } from './underRail.js';
import { allFloorCaps, capZ, reliefCapIndex, taperedCapIndex, underFloorCap, type FloorCap } from './groundV2Caps.js';
import { SURVEYED_STREETS } from './surveyedUnder.js';
import { CARRIED_PROBE_M, carriedStretches, claimSpan, cutWaterDeckAt, DEFAULT_ROAD_DECK_RECORDS, decksOverFloors, ROAD_CARRIES, endLiftFor, END_LIFT_CLASSES, END_LIFT_REACH_M, endLiftEdges, registeredDeckAt, REGISTERED_WATER_MAX_M, waterDeckUnder, nearRegistered, registeredDeckProfile, registeredRoadDecks, slicePolyline, type RegisteredDeck } from './registeredDecks.js';
import { STACK_DECKS, STACK_FLOORS, STACK_RAMPS, DECK_ENDS, DECK_SIDES, deckEndsNear, measuredStart, placeStackDecks, raisedPast, reachesPiece, seamEdges, stackDeckProfile, standingReaches, type DeckEnd, type PlacedStackDeck, type StackDeckFile } from './stackDecks.js';
import { LIGHT_HIGHWAY, fitLightDeck, APPROACH_M, trackHoldStation, joinVoidEnds, deckLines, passesUnder, PASS_CLEAR_M, PASS_NO_EXTEND, OVER_FLAT_REACH_M, wayEndWindows, WAY_DECK_CLEAR_M, WAY_OPENING_REACH_M, bridgeWayBundles, capDeckSides, deckEdgeSides, setDeckSides, ROAD_EDGE_REACH_MAX_M, roadEdgeSides, joinChains, groupWayDecks, wayDeckCrossing, WAY_DECK_GROUP_M, dryWayDeckProfile, narrowDryDeck, isWayDeckFamily, crossesTrack, runOverEndHoles, wayDeckHighway, wayOpeningDeck, type WayDeckInput, bankPasses, narrowOnSurvey } from './wayDecks.js';
import { RoadIndex } from './roadSurfaces.js';
import { DRY_EDGE_M, edgesBox, footwaysAtEnd, holeCarry, holeCrossStations, LEVEL_AT_LINE_M, LEVEL_DOWN_M, WALK_UNDER_M, surveyDeckCaps, endCarry, HOLE_CARRY_CROSS_M, squareEnds, surveyDeckEdges, surveyDeckEdgesSteps, taperDeckEdges, approachSides } from './bridgeGaps.js';
import { landedPlatformRings } from './landedPlatforms.js';
import { TRAM_PLATFORMS_FILE, type Platform, type TramPlatformsExtract } from './stopIslands.js';
import { placePillars, pillarOf, unpackOutline, type ViaductPillarsExtract } from './viaductPillars.js';
import { placePiers, pierTopAt, type PiersExtract, type PlacedPier } from './piers.js';

import { GAME_FRAME_SCALE, GAME_ORIGIN, fromLocal, toLocal } from './gameFrame.js';
export { GAME_FRAME_SCALE, GAME_ORIGIN, fromLocal, toLocal };
const KX = GAME_FRAME_SCALE.kx, KY = GAME_FRAME_SCALE.ky;

export const EXTRACTS = { relief: 'ground-height-v1', osm: 'own-ground-osm-v1', water: 'elevation-v1', parks: 'parks-v1', roads: 'roads-v1', courtyards: 'courtyards-v1', piers: 'piers-v1', pillars: 'viaduct-pillars-v1', openGround: OPEN_GROUND_EXTRACT, marks: 'road-marks-v1', rail: RAIL_EXTRACT } as const;
/** Water surface, scene z (canal level −0.40 NAP below the +1.37 NAP datum). */
export const WATER_Z = -1.77;
/** Relief loaded this far around a cell before it is built (decks and streets reach past its edge). */
export const CELL_RELIEF_PAD_M = 350;
/** cellInput reads the decks and cuts whose box meets the cell ± this, metres. */
export const CELL_INPUT_PAD_M = 200;
/** Deterministic way decks: bridge ways whose boxes lie within this of each other may join (CHAIN_JOIN_M) or group (WAY_DECK_GROUP_M) and are planned together, metres. */
export const WAY_DECK_LINK_M = WAY_DECK_GROUP_M + 1;

/** Fetch an extract file (path relative to the extract root), gunzipped. */
export type FetchBytes = (path: string) => Promise<Uint8Array>;

/** elevation-v1/water-levels.json (scripts/own-ground/build-polder-levels.ts): NAP metres per cell polygon / shore, a number when uniform. */
export interface WaterLevels { version: 1; defaultNap: number; cells: Record<string, { p: number | number[]; s: number | number[] }> }

export interface OsmCellsManifest { version: 1; area: string; cellSizeM: number; cells: string[]; fetched?: string; attribution?: string }

export type Rect = [number, number, number, number];

/** Inside any of the water polygons (outer ring and holes, even-odd), each tested only within its box. */
/**
 * The OSM bridge ways of these cells a way deck may carry (wayDecks.ts wayDeckHighway), once each, inside `box`,
 * skipping `skip` ids. Only the bridge ways go through prepareWays (the cell's whole street graph is the costly part).
 */
export function bridgeWayInputs(osms: readonly (OsmGroundExtract | null)[], skip: (id: number) => boolean, box: readonly [number, number, number, number]): WayDeckInput[] {
  const ways: WayDeckInput[] = [];
  for (const osm of osms) for (const w of osm ? prepareWays(osm.ways.filter(q => q.tags.bridge && q.tags.bridge !== 'no' && wayDeckHighway(q.tags.highway) && !skip(q.id)), p => toLocal(p[0], p[1])) : []) {
    if (skip(w.id) || ways.some(q => q.id === w.id) || !isBridgeWay(w) || !wayDeckHighway(w.tags.highway)) continue;
    const xs = w.points.map(p => p[0]), ys = w.points.map(p => p[1]);
    if (Math.min(...xs) < box[0] || Math.max(...xs) > box[2] || Math.min(...ys) < box[1] || Math.max(...ys) > box[3]) continue;
    ways.push({ id: w.id, name: w.tags.name ?? '', points: w.points, halfWidth: w.section.halfWidth, ...(LIGHT_HIGHWAY.has(w.tags.highway) ? { light: true } : {}) });
  }
  return ways;
}

/** A road way without the bridge tag that may lie on a registered deck (registeredDecks.ts carriedVerdict reads it). */
/**
 * A stretch of an OSM road way without the bridge tag that may lie on a registered deck (registeredDecks.ts
 * carriedStretches reads it): the way cut to one stretch inside the rings plus CARRIED_SLICE_M each side (its
 * approaches). `id` is synthetic (-(osmId * 64 + k + 1)), unique per stretch, so a long way through several records
 * (the A10's ways run for 400 m and more) links only the bridge pieces around each stretch into a planning component.
 */
export type CarriedWayInput = WayDeckInput & { osmId: number; k: number; tunnel: boolean; layer: number };
/** A carried stretch's cut reaches this past the stretch: the approach probes (CARRIED_PROBE_M) and a metre. */
export const CARRIED_SLICE_M = CARRIED_PROBE_M[1] + 1;

/**
 * `dryWayDecks: 'registered'`: the stretches (CarriedWayInput) of the OSM road ways of these cells without the bridge
 * tag (bridgeWayInputs has those) inside a registered deck's ring, once each, inside `box`, skipping `skip` ids. Not
 * yet judged: carriedStretches needs the relief at their approaches, loaded after the component is known.
 */
export function carriedWayInputs(osms: readonly (OsmGroundExtract | null)[], decks: readonly RegisteredDeck[], skip: (id: number) => boolean, box: readonly [number, number, number, number]): CarriedWayInput[] {
  const ways: CarriedWayInput[] = [];
  if (!decks.length) return ways;
  const seen = new Set<number>();
  for (const osm of osms) {
    const raw = osm ? osm.ways.filter(q => wayDeckHighway(q.tags.highway) && !(q.tags.bridge && q.tags.bridge !== 'no') && !seen.has(q.id) && nearRegistered(decks, q.g.map(g => toLocal(g[0], g[1])))) : [];
    for (const w of prepareWays(raw, p => toLocal(p[0], p[1]))) {
      if (seen.has(w.id) || w.points.length < 2) continue;
      seen.add(w.id);
      const layer = Number.parseFloat(w.tags.layer ?? '0'), tunnel = !!w.tags.tunnel && w.tags.tunnel !== 'no';
      const runs = carriedStretches({ id: w.id, points: w.points, bridge: false, tunnel, layer: 0 }, decks, () => 0);
      runs.forEach((v, k) => {
        const id = -(w.id * 64 + k + 1);
        if (!v.run || skip(id)) return;
        const points = slicePolyline(w.points, v.run[0] - CARRIED_SLICE_M, v.run[1] + CARRIED_SLICE_M);
        if (points.length < 2) return;
        const xs = points.map(p => p[0]), ys = points.map(p => p[1]);
        if (Math.min(...xs) < box[0] || Math.max(...xs) > box[2] || Math.min(...ys) < box[1] || Math.max(...ys) > box[3]) return;
        ways.push({ id, osmId: w.id, k, name: w.tags.name ?? '', points, halfWidth: w.section.halfWidth, tunnel, layer: Number.isFinite(layer) ? layer : 0 });
      });
    }
  }
  return ways;
}

/**
 * A dry way deck lies on the chord between its ends' ground: steeper than this, one end has landed in a trench or a
 * tunnel ramp (Nieuwe Leeuwarderweg 1221605945 at the IJtunnel, 22 %: the deck dove to the trench floor at −4.8 m).
 */
export const DRY_DECK_MAX_GRADE = 0.12;
/** Distance from (x, y) to a deck's nearest station inside its span (Infinity outside its box, grown by DRY_EDGE_M). */
export function stationDistance(p: DeckProfile, x: number, y: number): number {
  const [x0, y0, x1, y1] = p.bbox;
  if (x < x0 - DRY_EDGE_M || x > x1 + DRY_EDGE_M || y < y0 - DRY_EDGE_M || y > y1 + DRY_EDGE_M) return Infinity;
  let d = Infinity;
  for (let i = 0; i < p.x.length; i++) if (p.s[i] >= p.deck[0] && p.s[i] <= p.deck[1]) d = Math.min(d, Math.hypot(p.x[i] - x, p.y[i] - y));
  return d;
}
/** The chord grade of a deck between its ends' ground heights. */
export function dryDeckGrade(p: DeckProfile, ground: (x: number, y: number) => number): number {
  // The ends the surface lays the deck between (surface.ts: the profile's first and last stations; an end in the
  // void takes the other's level, DeckProfile.voidEnds).
  const n = p.s.length - 1, len = p.s[n] - p.s[0], v = p.voidEnds;
  if (v && v[0] !== v[1]) return 0;
  return len > 0 ? Math.abs(ground(p.x[n], p.y[n]) - ground(p.x[0], p.y[0])) / len : 0;
}

/** Survey classes on the ground that keep a dry way deck out (bridgeGaps step 3): a road, cycle path or parking under it. */
export const DRY_DECK_BLOCKERS: ReadonlySet<string> = new Set(['carriage', 'cycle', 'parking']);

/** Within this of a ground-level street or track, a bridge station crosses it (water.ts OpeningOptions.under). */
export const GROUND_CROSSING_M = 1.5;
/** A ground way this close to parallel with the bridge axis is its approach, not something it crosses. */
export const GROUND_CROSSING_PARALLEL = 0.9;
/**
 * True near a mapped way at ground level (no bridge, no tunnel, no layer) running across the bridge axis: what a
 * viaduct crosses, not cut water. The approaches carry on along the axis and do not count.
 */
export function groundCrossing(osms: readonly (OsmGroundExtract | null)[]): GroundCrossingTest {
  const steps = groundCrossingSteps(osms);
  for (;;) { const r = steps.next(); if (r.done) return r.value; }
}

export type GroundCrossingTest = (x: number, y: number, ux: number, uy: number) => boolean;

/** groundCrossing paced: a task ends every PACE_BUDGET_MS between ways and segments (#129: one 33-37 ms task at 4x). */
export async function groundCrossingPaced(osms: readonly (OsmGroundExtract | null)[], pace: () => Promise<void>): Promise<GroundCrossingTest> {
  const steps = groundCrossingSteps(osms);
  for (;;) { const r = steps.next(); if (r.done) return r.value; await pace(); }
}

/** groundCrossing's work as steps (a way collected, a block of segments bucketed); the last returns the test. */
export function* groundCrossingSteps(osms: readonly (OsmGroundExtract | null)[]): Generator<void, GroundCrossingTest, void> {
  const segs: [number, number, number, number][] = [];
  const seen = new Set<number>();
  for (const osm of osms) for (const w of osm?.ways ?? []) {
    if (seen.has(w.id)) continue;
    seen.add(w.id);
    const t = w.tags;
    if (!(t.highway || t.railway) || (t.bridge && t.bridge !== 'no') || (t.tunnel && t.tunnel !== 'no') || (t.layer && t.layer !== '0') || w.g.length < 2) continue;
    for (let i = 0; i + 1 < w.g.length; i++) { const a = toLocal(w.g[i][0], w.g[i][1]), b = toLocal(w.g[i + 1][0], w.g[i + 1][1]); segs.push([a[0], a[1], b[0], b[1]]); }
    yield;
  }
  const R = GROUND_CROSSING_M;
  // Bucket each segment under every grid cell its R-padded box touches: a point outside that box cannot pass the
  // test below, so looking only at the point's own cell is exact (a linear scan made 200+ ms tasks, #129).
  const G = 32, buckets = new Map<number, [number, number, number, number][]>();
  const cellKey = (i: number, j: number) => i * 1_000_003 + j;
  let n = 0;
  for (const s of segs) {
    const i0 = Math.floor((Math.min(s[0], s[2]) - R) / G), i1 = Math.floor((Math.max(s[0], s[2]) + R) / G);
    const j0 = Math.floor((Math.min(s[1], s[3]) - R) / G), j1 = Math.floor((Math.max(s[1], s[3]) + R) / G);
    for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
      const k = cellKey(i, j), b = buckets.get(k);
      if (b) b.push(s); else buckets.set(k, [s]);
    }
    if (++n % 256 === 0) yield;
  }
  return (x, y, ux, uy) => (buckets.get(cellKey(Math.floor(x / G), Math.floor(y / G))) ?? []).some(([ax, ay, bx, by]) => {
    if (x < Math.min(ax, bx) - R || x > Math.max(ax, bx) + R || y < Math.min(ay, by) - R || y > Math.max(ay, by) + R) return false;
    const dx = bx - ax, dy = by - ay, l = Math.hypot(dx, dy) || 1e-9;
    if (Math.abs(dx * ux + dy * uy) / l > GROUND_CROSSING_PARALLEL) return false;
    const t = Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / (l * l)));
    return Math.hypot(ax + dx * t - x, ay + dy * t - y) <= R;
  });
}

export function waterTest(polygons: readonly (readonly (readonly Vec2[])[])[], banded = true): (x: number, y: number) => boolean {
  if (banded) return bandedWaterTest(polygons);
  const polys = polygons.map(poly => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [px, py] of poly[0] ?? []) { a = Math.min(a, px); b = Math.min(b, py); c = Math.max(c, px); d = Math.max(d, py); } return { poly, box: [a, b, c, d] }; });
  return (x, y) => polys.some(({ poly, box }) => { if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return false; let inside = false; for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, yi] = ring[i], [xj, yj] = ring[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; } return inside; });
}

/** Height of one band of a water polygon's edge index, metres (bandedWaterTest). */
export const WATER_BAND_M = 8;

/**
 * waterTest with each polygon's edges indexed by horizontal band (lane R5-A #260 step 4). Measured 2026-11-09: a LOD 0
 * cell's input spent ~0.5 s in wetGroundRings, nearly all of it in this test, because a canal polygon's box covers most
 * of a cell and the plain test walks every edge of it for every sample. A point in band k only tests the edges whose
 * y-range meets band k; an edge it skips lies wholly above or below the point's y and could not toggle the crossing
 * parity, and the edges it tests run the same comparison in the same arithmetic, so the answer is exactly the plain
 * test's (`banded = false`, `?groundPlanShare=0`).
 */
function bandedWaterTest(polygons: readonly (readonly (readonly Vec2[])[])[]): (x: number, y: number) => boolean {
  const B = WATER_BAND_M;
  const polys = polygons.map(poly => {
    let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity;
    for (const [px, py] of poly[0] ?? []) { a = Math.min(a, px); b = Math.min(b, py); c = Math.max(c, px); d = Math.max(d, py); }
    const n = b <= d ? Math.floor((d - b) / B) + 1 : 0, lists: number[][] = Array.from({ length: n }, () => []);
    for (const ring of poly) for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) {
      const [xi, yi] = ring[i], [xj, yj] = ring[j];
      // Bands [b + kB, b + (k+1)B] the edge's y-range meets (closed: a point on a band line tests both neighbours' edges).
      const k0 = Math.max(0, Math.floor((Math.min(yi, yj) - b) / B)), k1 = Math.min(n - 1, Math.floor((Math.max(yi, yj) - b) / B));
      for (let k = k0; k <= k1; k++) lists[k].push(xi, yi, xj, yj);
    }
    return { box: [a, b, c, d] as const, bands: lists.map(l => Float64Array.from(l)) };
  });
  return (x, y) => polys.some(({ box, bands }) => {
    if (x < box[0] || x > box[2] || y < box[1] || y > box[3]) return false;
    const e = bands[Math.min(bands.length - 1, Math.floor((y - box[1]) / B))];
    let inside = false;
    for (let i = 0; i < e.length; i += 4) { const xi = e[i], yi = e[i + 1], xj = e[i + 2], yj = e[i + 3]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) inside = !inside; }
    return inside;
  });
}

/** A street's floor under a deck lies this far under the ground it was cut from, metres: not the survey's noise. */
const FLOOR_LET_DOWN_M = 0.3;

export class GroundStore {
  relief!: GroundIndex;
  elevation!: ElevationIndex;
  osmCells = new Set<string>();
  /** Cells of the parks-v1 extract (empty when parks are off or the extract is missing). */
  parkCells = new Set<string>();
  /** Cells of the roads-v1 extract (empty when roads are off or the extract is missing); other cells keep the OSM bands. */
  roadCells = new Set<string>();
  /** Cells of the courtyards-v1 extract (BGT block interiors, courtyards.ts; empty when off or missing). */
  courtyardCells = new Set<string>();
  /** Cells of the open-ground-v1 extract (BGT open ground, groundSurface.ts; empty when off or missing). */
  openGroundCells = new Set<string>();
  /** Cells of the ground-extras-v1 extract (pitches, plaza walls, site fences; groundExtras.ts); empty when off or unpublished. */
  extrasCells = new Set<string>();
  /** The open ground extract the cells are read from: open-ground-v1, or open-ground-v2 (lane G1 item A) where published. */
  openGroundDir: string = EXTRACTS.openGround;
  field!: GroundField;
  surface!: GroundSurface;
  private bridges: BridgeExtract | null = null;
  private readonly reliefTiles = new Set<string>();
  private readonly reliefLoading = new Map<string, Promise<void>>();
  private readonly water = new Map<string, Promise<WaterGeometry | null>>();
  private readonly osm = new Map<string, Promise<OsmGroundExtract | null>>();
  private readonly parks = new Map<string, Promise<ParksCell | null>>();
  private readonly roads = new Map<string, Promise<RoadCell | null>>();
  /** road-marks-v1 (roadMarks.ts): crossing / signal / give-way nodes, loaded with the roads. */
  private readonly marks = new Map<string, Promise<RoadMark[]>>();
  markCells = new Set<string>();
  /** rail-v1 (railTracks.ts): railway tracks on their own corridor, per cell (default on; off for the regression's before). */
  private readonly rail = new Map<string, Promise<{ ways: RailWay[]; platforms: RailPlatform[] }>>();
  railCells = new Set<string>();
  /**
   * Rail cell fetch outcome per key (lane R3-C #232, the owner split of the missing ballast beds): `ok:<ways>`,
   * `empty` (the payload failed isRailCell: a RAIL_VERSION mismatch), `error:<message>`, `absent` (not in the manifest).
   * Diagnostics only; read by the worker's cell message and `OwnGround.cellStats(key).railFetch`.
   */
  readonly railOutcomes = new Map<string, string>();
  /** Extract loads that failed after their retries (the rail manifest, rail cells), newest last; OwnGround.status shows them. */
  readonly loadErrors: string[] = [];
  /** road-marks-v1 photo-evidence.json (photoEvidence.ts), loaded with the roads. */
  evidence: PhotoEvidence = EMPTY_EVIDENCE;
  private readonly courtyards = new Map<string, Promise<CourtyardsCell | null>>();
  private readonly openGround = new Map<string, Promise<OpenGroundCell | null>>();
  private readonly extras = new Map<string, Promise<GroundExtrasCell | null>>();
  /** stopIslands (`?stopIslands=1`): the OSM platforms of tram-platforms-v1 in local metres, with their bboxes; empty when off or unpublished. */
  private platforms: { p: Platform; box: [number, number, number, number] }[] = [];
  /** Polder water levels (null: the extract has none, every polygon sits at WATER_Z). */
  waterLevels: WaterLevels | null = null;
  /** Resident cells' water, for `waterZAt`. */
  private readonly waterResident = new Map<string, WaterGeometry>();
  /** Every cell whose water became resident or was forgotten, over its rectangle (a bridge-house seat reads wetAt; baseStamp.ts). */
  readonly waterLog = new ChangeLog();
  private noteWater(key: string): void { const [x0, y0, x1, y1] = this.cellRect(key); this.waterLog.note(Math.min(x0, x1), Math.min(y0, y1), Math.max(x0, x1), Math.max(y0, y1)); }
  /** Measured deck surfaces per cell (placed once the cell's relief is resident). */
  private readonly decksByCell = new Map<string, DeckSurface[]>();
  private readonly flatByCell = new Map<string, Vec2[][]>();
  private measuredByCell = new Map<string, BridgeExtract['measured']>();
  private fallbackByCell = new Map<string, BridgeExtract['fallback']>();
  readonly loadedBytes = { relief: 0, water: 0, osm: 0, parks: 0, roads: 0, courtyards: 0, openGround: 0 };
  /**
   * Lane R5-A #260 step 4 (measurement only): told the CPU each data-in phase took, by phase and key (parse per extract,
   * relief tiles, decks, way decks, tunnel cuts, the input's assembly). Null (the default): nothing is timed.
   */
  phaseHook: ((phase: string, key: string, ms: number) => void) | null = null;
  /**
   * Ground determinism (#260 follow-up, diagnostics only): told which plan placed a shared result. `wayDeck`: an OSM
   * bridge way given to a way-deck plan (id: the way id), `deck`: a way deck placed (id: its profile id), `cutScan`: a way
   * scanned for cuts (negative: a tunnel run tried as a slot), `cut`: a cut placed. `plan`: the cell whose plan did it.
   */
  planTrace: ((kind: 'wayDeck' | 'deck' | 'cutScan' | 'cut', id: string, plan: string) => void) | null = null;
  private timed<T>(phase: string, key: string, fn: () => T): T {
    const hook = this.phaseHook;
    // A parse or a relief insert ends its slice on the page (frameBudget.ts close): what its awaiters run next is theirs.
    if (!hook) { const out = fn(); if (CLOSING_PHASES.has(phase)) pageFrameBudget()?.close(phase); return out; }
    const t = performance.now();
    try { return fn(); } finally { hook(phase, key, performance.now() - t); if (CLOSING_PHASES.has(phase)) pageFrameBudget()?.close(phase); }
  }
  /** A phase's wall time from `t0`, less what it spent waiting (`waitMs`), told to the hook. */
  private told(phase: string, key: string, t0: number, waitMs = 0): void { this.phaseHook?.(phase, key, performance.now() - t0 - waitMs); }
  /** Await `p`, adding the wait to `box.ms` (a phase's own CPU excludes waiting for a fetch). */
  // `?loadSlice` ground (engine/loadSlice.ts): the slice that resumes here starts now; before, it was timed from the last
  // resume of any slice, so a `waydecks-chains` mark took in the wait for the relief and whatever ran beside it.
  private async waited<T>(p: Promise<T>, box: { ms: number }): Promise<T> { const t = performance.now(); try { return await p; } finally { box.ms += performance.now() - t; if (loadSliceOn('ground')) pageFrameBudget()?.resume(); } }

  /** `parks`: load the parks-v1 extract (BGT park surfaces and furniture, parks.ts); off with `?parks=0`. */
  /** `courtyards`: load the courtyards-v1 extract (BGT courtyard and back-garden cover); off for the regression's before. */
  /** `moorings`: open the water under houseboats the generalised water cuts (moorings.ts); off for the regression's before. */
  /** `roads`: load the roads-v1 extract (BGT road partition, roadSurfaces.ts); phase 1 is opt-in (`?roads=bgt`), so the default is off. */
  /**
   * `reliefTile`: fetch and decode one relief tile elsewhere (the game passes a worker, so the gunzip and
   * the predictor decode of every tile under the rider's ring leave the main thread; the motion profile had
   * them in 100–200 ms bursts, docs/perf-motion-stutter-20261016.md). Same decode, same heights.
   */
  constructor(private readonly fetchBytes: FetchBytes, private readonly options: { /** false: no pillars under the road viaducts, as before 2026-12-26 (viaductPillars.ts). */ viaductPillars?: boolean; /** false: the measured decks end where they were measured, without their declared ends (deckEnds.json), as before 2026-12-25. */ deckEndLines?: boolean; /** false: a measured bridge's climb squeezed into its deck's ends, as before 2026-12-22 (surface.ts RAMP_GRADE; the checks' before). */ approachRamps?: boolean; /** false: the survey's own slope before a bridge over dry land (embankment.ts). */ embankments?: boolean; /** false: bridge tops over the paving, as before 2026-12-19 (decks.ts sinkCoveredTop; the checks' before). */ coveredTops?: boolean; /** false: the relief as AHN has it under rail bridges (underRail.ts; its planner reads that). */ underRail?: boolean; /** Street trials moved off their defaults (groundFixes.ts GROUND_TRIALS / trialOn); absent: the defaults. */ trials?: GroundTrialFlags; parks?: boolean; courtyards?: boolean; /** `groundExtras`: load ground-extras-v1 (groundExtras.ts); default on, off: `?groundExtras=0`. */ groundExtras?: boolean; /** G1 / G3 signs where roads closed to bikes begin (groundExtras.ts); default on, off: `?motorSigns=0`. */ motorSigns?: boolean; /** Cycle bands across mouths laid fietspad centre to centre (cycleThrough.ts); default on, off: `?laneAlign=0`. */ laneAlign?: boolean; /** Berth edges draw quay walls only near the old shore (moorings.ts BERTH_WALL_REACH_M); default on, off: `?berthReach=0`. */ berthReach?: boolean; /** `openGround`: load open-ground-v1 (groundSurface.ts); default on, off: `?openGround=0` (the lane's before). */ openGround?: boolean; openings?: boolean; moorings?: boolean; /** OSM piers drawn over the water (piers.ts, feedback ee2b30); default on, off: `?piers=0`. */ piers?: boolean; approaches?: boolean; clipDecks?: boolean; roads?: boolean; reliefTile?: ReliefTileLoader; /** Decks for OSM bridge ways the extract does not carry (wayDecks.ts); default on. */ wayDecks?: boolean; /** Deck ends landed under the survey (footprints over the reach, covered tops sunk past the span); default on, off only for the regression's pin. */ deckEnds?: boolean; /** Way decks run on over a hole in the relief past the water (wayDecks.ts HOLE_M); default on. */ wayDeckHoles?: boolean; /** Bridge ways meeting end to end join before the way decks are drawn (wayDecks.ts joinChains); default on. */ wayDeckChains?: boolean; /** Open the water under OSM bridge ways whose water stops at the bridge (wayDecks.ts WAY_OPENING_REACH_M); default on, off only for the regression's before. */ wayOpenings?: boolean; /** roads-v1: way decks widen to the road surfaces' outer edges (wayDecks.ts roadEdgeSides); default on. */ wayDeckCarriage?: boolean; /** Road surfaces carried across bridges without gaps (lane road-bridge-gaps 2026-11-01, issue #178); default on, off: `?bridgeGaps=0` (the A/B's before). */ bridgeGaps?: boolean; /** Road surfaces carried across bridges (deckCarry.ts, lane R5-C1 issue #262); default on, off: `?bridgeCarry=0`. */ bridgeCarry?: boolean; /** One red owner per junction mouth, red on its own plane (lane R5-C1 issue #262); default on, off: `?redDedupe=0`. */ redDedupe?: boolean; /** bridgeGaps step 3: way decks for bridge ways over land (wayDecks.ts dryWayDeckProfile); default off (integrator 2026-11-02: slivers and hairlines at the bus station, the IJtunnel trench height), `?dryWayDecks=1` turns it on. `'registered'` (lane viaduct-decks-20261217, `?dryWayDecks=registered`): only the bridge ways inside a reviewed crossing record's road deck (registeredDecks.ts), at the record's levels, with the register's floor caps in the relief (`floorCaps`); the rail decks as by default. */ dryWayDecks?: boolean | 'registered'; /** The crossing register's floor caps in the relief (groundV2Caps.ts reliefCapIndex: under each reviewed deck ring the relief never stands above the record's street level, the ground v2 bake's caps); default off, on with `dryWayDecks: 'registered'`. Not with `?groundV2=1` alone (lane ground-v2-reland-20261217): without the register's decks the caps sank the roads and rails drawn on the relief into a pit (the A10 over the Overschiestraat 3.3 → −0.9 m); the baked ground's caps are the worker's own zone there instead (groundV2Keep.ts). */ floorCaps?: boolean; /** With `dryWayDecks: 'registered'`, the floor caps tapered into the relief around them and closed over the gaps between a record's decks (groundV2Caps.ts taperedCapIndex, CAP_GRADE); default on, off: the plain caps (the before). */ capTaper?: boolean; /** A dry rail deck's end on the survey's deck polygon laid at its other end's level, not on the DTM's void (DeckProfile.voidEnds, lane ground-tunnel-joins 2026-12-17); default on, off only for the rail-joins A/B. */ voidEnds?: boolean; /** With `dryWayDecks: 'registered'`, each ground surface layer's T-junctions sealed after the build (tjSeal.ts, lane viaduct-draw 2026-12-17); default on, off: `?tjSeal=0`. */ tjSeal?: boolean; /** Seam skirts (seamTears.ts, lane ground-tears-20261218, Vossiusstraat 0497d907); default on, off: `?seamSkirts=0`. */ seamSkirts?: boolean; /** Green beds level with the paving round them (greenBeds.ts, lane green-beds-20261219); default on, off: `?greenBeds=0`. */ greenBeds?: boolean; /** With `dryWayDecks: 'registered'`, records whose rings overlap or lie within CAP_GAP_M taper as one region (groundV2Caps.ts capGroups `across`, lane viaduct-draw 2026-12-17); default on, off: `?capAcross=0`. */ capAcross?: boolean; /** With dryWayDecks off, the dry way decks of the bridge ways over a railway track only (wayDecks.ts crossesTrack, lane rails-uncover 2026-11-10: the Radarweg bridge over the Sloterdijk rail trench); default on, off: `?railDecks=0` (the before). */ railDecks?: boolean; /** Decks for bridge ways over a street that nothing else carries, at their measured levels (stackDecks.ts); false: none (the before). */ stackDecks?: boolean; /** Tests and staging: these instead of stackDecks.json. */ stackDeckData?: StackDeckFile; /** The streets under them on their own level (stackDecks.ts STACK_FLOORS); default as stackDecks. */ stackFloors?: boolean; /** Tunnel cuts: ramps into tunnels and slots through embankments (tunnels.ts); default on. */ tunnels?: boolean; /** The crossing register (crossings.ts, lane G3): reviewed records replace inferred cuts, portals and rail spans in their zones; default on (G3 round 2, 2026-11-12), off: `?crossings=0`. */ crossings?: boolean; /** Ground triangles clipped at the tunnel walls (tunnels.ts clipMeshAtCuts, R5-C2); default on, off: `?portalClip=0`. */ portalClip?: boolean; /** The portal clip across a mouth's end line and along the walls up to it (tunnels.ts PortalClipOptions.ends, #269); default on, off: `?portalEnds=0`. */ portalEnds?: boolean; /** A long same-side wall gap in a ramp bridged where the bank carries on (tunnels.ts bridgeBankGaps, #270); default on, off: `?rampGaps=0`. */ rampGaps?: boolean; /** Lane G1 item A: read open-ground-v2 (cut free of the road polygons) where published; default on, off: `?openGroundClip=0`. */ openGroundClip?: boolean; /** Lane G1 item B: the roads-v1 min-area gate only for compact triangles; default on, off: `?roadStrips=0`. */ roadStrips?: boolean; /** Lane G1 item D: the land grid's float bound (drape.ts floatBoundGrid); default on, off: `?floatBound=0`. */ floatBound?: boolean; /** Portal sanity (tunnels.ts PORTAL_SANITY, lane G1 #376): mouths only with a tunnel way ahead and both sides bounded, motor ramps bounded both sides, parallel tunnel ways one slot, median slot floor; default on, off: `?portalSanity=0`. */ portalSanity?: boolean; /** roads-v1 version-3 cells (junction slivers merged, roadSlivers.ts) where the manifest publishes them; default on, off: `?roadSlivers=0` reads the version-2 cells. */ roadSlivers?: boolean; /** Railway tracks from rail-v1 (railTracks.ts); default on. */ rails?: boolean; /** Rail cell and manifest fetches retried, a failed cell fetch never cached as "no rails" (groundResidency.ts, #232); default on, off: `?railRetry=0`. */ railRetry?: boolean; /** Rail fetch backoff, ms (groundResidency.ts RAIL_RETRY_MS; tests pass short ones). */ railRetryMs?: readonly number[]; /** The rail manifest's cell keys as the main thread loaded them (the worker is handed them: one source of truth, #232); absent (or a promise that settles null): fetch cells.json. A promise lets a worker start its init before the page has the manifest (gameGround.ts groundEarlyWorkersFlag). */ railManifest?: readonly string[] | PromiseLike<readonly string[] | null>; /** Rail corridors in the far ring (farRing.ts); default on, off: `?farRail=0`. */ farRails?: boolean; /** Far rail bands draped on the far land (farRing.ts FAR_RAIL_STEP_M, #232); default on, off: `?farRailDrape=0`. */ farRailDrape?: boolean; /** Rail levels and the never-under-the-ground floor (railProfile.ts); default on, off: the #145 build (for measuring). */ railLevels?: boolean; /** Piers, girders and railings under the rail decks (railBridge.ts); default on, off: the round-2 build (for measuring). */ railBridges?: boolean; /** rail-v1 as shipped in build 04e3c88 (railTracks `legacy`): the rail regressions' pre-fix build only. */ railLegacy?: boolean; /** Rails flat on the street they lie on or cross within the bed's reach (railTracks.ts onStreetTest, lane rails-class); default on, off: the centreline-crossing test only (for measuring). */ railOnStreet?: boolean; /** false: a tram in a paved street keeps its bed, as before 2026-12-22 (the checks' before). */ railPaved?: boolean; /** A street far under the bed passes under it, not across at grade (railTracks.ts UNDER_STREET_M, lane R2-A); default on, off: the before (for measuring). */ railUnderStreets?: boolean; /** Short runs off the bridges between bridges are levelled with the decks (railProfile.ts ISLAND_M, lane R2-A); default on, off: the before (for measuring). */ railIslands?: boolean; /** Approaches held level up to their deck's end (railProfile.ts ABUTMENT_M, lane R2-A); default on, off: the before (for measuring). */ railAbutments?: boolean; /** Deck spans where a street passes under a track off the bridges (railSpans.ts, lane rails-classb); default on, off: the build before it (for measuring). */ railSpans?: boolean; /** Level crossings ramp the bed at the track's grade (railTracks.ts `ramps`, lane rails-uncover); default on, off: the before (for measuring). */ railRamps?: boolean; /** The deck spans' headroom, metres (railSpans.ts SPAN_HEADROOM_M); measuring only. */ railSpanHeadroom?: number; /** roads-v1 ground polygons over water at street height count as decks for the water mask (wetGround.ts); default on, off only for the regression's pin. */ wetGround?: boolean; /** Ground polygons split across a measured deck's lateral blend (roadSurfaces.ts DeckSideFine, lane fb-bridges-20261119); default on, off: `?deckSideFine=0`. */ deckSideFine?: boolean; /** Triangles that miss the ground are halved near the rider (roadSurfaces.ts DRAPE_MISS_M); off: `?drapeMiss=0`. */ drapeMiss?: boolean; /** Land kept in narrow strips between greens (greenStrips.ts); off: `?greenStrips=0`. */ greenStrips?: boolean; /** Tram rails centred in their carriageway (railCentre.ts, lane fb-bridges-20261119); default on, off: `?railCentre=0`. */ railCentre?: boolean; /** A covered deck's top in the survey's edge material (groundCell, lane fb-bridges-20261119); default on, off: `?coveredTopTone=0`. */ coveredTopTone?: boolean; /** Survey deck edges that narrow abruptly taper at DECK_EDGE_TAPER (bridgeGaps.ts taperDeckEdges, lane fb-ground2-20261120, 3b8ca68b); default on, off: `?edgeTaper=0`. */ edgeTaper?: boolean; /** A bridge kerb run takes the deck's level only where a deck polygon is under it (roadSurfaces.ts kerbLevels, lane fb-night-20261130, Korte Prinsengracht 434f9ae2); default on, off: `?kerbLevels=0`. */ kerbLevels?: boolean; /** A deck's reach finds the bank where the deck's own width is on land, not the approach's (decks.ts deckReach `deckWidth`, lane fb-night-20261130, Javakade over the Lamonggracht BRU1992, 7c2b76a1); default on, off: `?reachDeckWidth=0`. */ reachDeckWidth?: boolean; /** The land's water cut lifted inside wet-ground rings (wetGroundEdges.ts liftLandInRings, lane fb-ground2-20261120, the Doelensluis hole 4c1344ce); default on, off: `?wetHoles=0`. */ wetHoles?: boolean; /** Quay faces along wet-ground ring edges over open water, the OSM shore under a ring buried (wetGroundEdges.ts wetGroundShores, lane fb-ground2-20261120, 4c1344ce); default on, off: `?wetFaces=0`. */ wetFaces?: boolean; /** The survey's deck polygons (h ≥ 1) seed wetGround's narrow-polygon rounds (wetGround.ts WetGroundInput.decks, lane fb-bridges-20261119, the Torensluis slit and the Doelensluis notch); default on, off: `?wetNearDecks=0`. */ wetNearDecks?: boolean; /** The quay heads a bridge rests on are land where the mapped water runs over them (wetGround.ts HEAD_CLEAR_M, David 2026-12-26, the Hennetjesbrug); default on, off only for the checks' before. */ quayHeads?: boolean; /** Deck bodies and tops stop where the survey's deck polygons end short of the half-width over open water (bridgeGaps.ts surveyDeckCaps, lane fb-bridges 2026-11-13); default on, off: `?surveyCaps=0` (the before). */ surveyCaps?: boolean; /** No railing beside a surveyed surface over mapped water (groundCell plein, lane fb-bridges 2026-11-13, the Muntplein); default on, off: `?pleinRails=0`. */ pleinRails?: boolean; /** A way deck over an end hole runs on to the top of the bank's climb (wayDecks.ts HOLE_CLIMB_GRADE, lane fb-bridges 2026-11-13, the Lelylaan); default on, off: `?holeClimb=0`. */ holeClimb?: boolean; /** A gap between deck-level survey polygons inside a deck's half-width does not end its edge walk (bridgeGaps.ts surveyDeckEdges `median`, lane F1b 2026-11-14, Ringweg-Noord); default on, off: `?medianEdges=0`. */ medianEdges?: boolean; /** Survey caps smoothed along the deck (bridgeGaps.ts surveyDeckCaps `smooth`, lane F1b 2026-11-14): a pier bay or a short capped run no longer steps the railing; default on, off: `?capSmooth=0`. */ capSmooth?: boolean; /** Streets under a way deck's hole ranges drape on the relief (groundCell onStreet, surface.ts streetHeight, lane F1b 2026-11-14, Lelylaan); default on, off: `?holeStreets=0`. */ holeStreets?: boolean; /** holeStreets leaves the deck's own road alone where the survey draws it at ground level over the hole (bridgeGaps.ts holeCarry, lane f1b-jagged 2026-11-14, Ringweg-Noord 7376770 / 7376548); default on, off: `?holeCarried=0`. */ holeCarried?: boolean; /** Way decks run on to the top of each bank's climb away from the water (wayDecks.ts BANK_CLIMB_MAX_M, lane f1b-jagged 2026-11-14, the Lelylaan slip 7382983); default on (lane crossing-grade 2026-11-14), off: `?bankClimb=0`. */ bankClimb?: boolean; /** Way decks run on to the way's own end nodes over a sag in the relief, and over a flat footprint's sag (wayDecks.ts WAY_END_DIP_M, lane dips-deck-ends 2026-11-14, Haarlemmer Houttuinen 7376117); default on, off: `?wayEnds=0`. */ wayEnds?: boolean; /** Shore segments cut at a bridge opening's edges before the walls inside it are dropped (water.ts splitAtRings, lane quay-corner 2026-11-14, the Bilderdijkgracht end quay at De Clercqstraat); default on, off: `?openingShores=0`. */ openingShores?: boolean; /** The main thread's store: it prepares cells (decks, way decks, tunnel cuts) and answers heights but never builds one (the worker does), so cells keep only what prepareCell reads: OSM ways without the areas, road surfaces without kerbs and cover ways. cellInput/farInput refuse. */ prepareOnly?: boolean; /** Lane R5-A #260 step 4: the water tests use the banded edge index (bandedWaterTest, exact) and the 3×3 planning a cell repeats is shared; default on, off: `?groundPlanShare=0`. */ planShare?: boolean; /** Ground determinism (#260 follow-up): a cell's mesh does not depend on which cells its store prepared before it (way decks planned per bridge component, tunnel cuts per portal cell with the lowest-keyed plan winning an overlap, decks laid on the bare relief, inputs in id order); default on, off: `?groundDeterministic=0` (first plan to reach a way wins). */ deterministic?: boolean; /** Ask every init manifest at once, read in the old order (lane LS); default on, off: `?groundParallelInit=0`. */ parallelInit?: boolean; /** deckLevelHeight's lateral bound (roadSurfaces.ts, 0725b9c62b); default on, off only for the Korte Prinsengracht kerb pin's before. */ deckLevelReach?: boolean; /** Work between yields while planning way decks and cuts on the page (pacer), ms; default PACE_BUDGET_MS, 0: yield after every step (the exactness pin). */ paceMs?: number; /** The crossing register's covered passages (crossings.ts CrossingIndexOptions.coveredPassages: the `game.passage` slots, covered portals' wing walls, and the street over a roof, groundCell CellInput.coveredPassages; lane covered-passages-20261218 round 3); default off, on: `?coveredPassages=1`. */ coveredPassages?: boolean; /** With `dryWayDecks: 'registered'`, the riding surface's lift reaches across the survey beside each registered deck's approaches (registeredDecks.ts endLiftEdges, lane deck-ends-20261218); default on, off: the before. */ deckEndLift?: boolean; /** The level model (levels step 2, levels/levelHeights.ts): the registered decks and floor caps (as `dryWayDecks: 'registered'`) at the model's heights, the street under each deck straight across on its own long profile; default off, on: `?levels=1`. */ levels?: boolean; /** With `levels`, car carriageways on a smoothed long profile, flat across (levels/carriageSmooth.ts); on with levels, off: `?levelsSmooth=0`. */ levelsSmooth?: boolean; /** `?levelsHold=1` with levels: the records' sloped levels held, untapered (FloorCap.held). */ levelsHold?: boolean; /** The reviewed records whose road decks draw in default mode without a lowered floor under them (registeredDecks.ts DEFAULT_ROAD_DECK_RECORDS, defaultRoadDecks.json); absent: that list. The checks set it to measure a candidate (VIADUCT_OPTS). */ defaultRoadDecks?: readonly string[] } = {}) {}
  /** Houseboat footprints (houseboats.json, game frame), by elevation cell of their centroid. */
  private boatsByCell = new Map<string, { id: string; ring: PackedLine }[]>();
  /** OSM piers (piers-v1, piers.ts) by every cell their box touches; empty with `piers: false` (`?piers=0`). */
  private piersByCell = new Map<string, PlacedPier[]>();
  /** The survey's pillars (viaduct-pillars-v1, viaductPillars.ts) by the cell of their middle; empty with `viaductPillars: false`. */
  private pillarsByCell = new Map<string, PackedLine[]>();
  private readonly wetTests = new WeakMap<WaterGeometry, (x: number, y: number) => boolean>();
  /** Boats whose berth was opened, per cell (named regressions, the lane report). */
  readonly openedBerths = new Map<string, string[]>();

  private async json<T>(path: string): Promise<T> {
    const bytes = await this.fetchBytes(path);
    await beforeParse();
    return JSON.parse(new TextDecoder().decode(bytes)) as T;
  }

  /**
   * Load the manifests once. A second load replaced `surface` and dropped the decks earlier cell builds had registered
   * on it while the per-cell caches stayed, so a later cell's deck road polygons stood over no deck
   * (check:own-ground-cells -1_-1: 13 -> 58 once a regression re-inited the shared roads store, 2026-10-16).
   */
  /** The crossing register placed in the local frame (crossings.ts); null when off or empty (byte-identical builds). */
  private crossingIdx: CrossingIndex | null | undefined;
  /** What the register did to the planned cuts (diagnostics). */
  readonly crossingCutStats: CrossingCutStats = { dropped: 0, sliced: 0, portalsDropped: 0 };
  /** `dryWayDecks: 'registered'` (registeredDecks.ts). */
  private get registeredOn(): boolean { return this.options.dryWayDecks === 'registered' || this.options.levels === true; }
  private levelRecords: readonly CrossingRuntime[] | undefined;
  /** The register's records; with `levels` (levels step 2), at the level model's heights where it has them (levels/levelHeights.ts). */
  private get records(): readonly CrossingRuntime[] { return this.options.levels === true && this.levelHeights ? (this.levelRecords ??= withLevelHeights(CROSSINGS, this.levelHeights)) : CROSSINGS; }
  private drawnRecordList: readonly CrossingRuntime[] | undefined;
  /** The records the registered drawing takes: with `levels`, without those marked `game.levelsOff` (they stay as the default draws them). */
  private get drawnRecords(): readonly CrossingRuntime[] { return this.options.levels === true ? (this.drawnRecordList ??= levelsDrawn(this.records)) : this.records; }
  private envelopeList: EnvelopeRecord[] | undefined;
  /** levels-v1/envelopes.json (levels only), folded into envelopeList on first use. */
  private modelEnvelopes: ModelEnvelopesFile | null = null;
  private modelFolded = false;
  /**
   * The model envelopes' floors as caps (levels only): each envelope's footprint a cap at its lower end with a sloped
   * level over it (the lower's long profile, held: no taper), so the relief under a crossing no record holds opens to
   * the street (Haarlemmer Houttuinen: the passage was the relief across it).
   */
  private modelCaps(datum: number, recordCaps: readonly FloorCap[]): FloorCap[] {
    if (!this.modelEnvelopes) return [];
    const L = (p: readonly [number, number]) => toLocal(p[0], p[1]) as Vec2;
    return this.modelEnvelopes.envelopes.flatMap(e => {
      const ring = e.ring.map(L), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
      const box: [number, number, number, number] = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)];
      const z = Math.min(e.nap, e.to.nap) - datum;
      if (e.onRecord) {
        // On a record's deck ring the record's caps rule (a region and level of its own moved the record's saddle and
        // its taper: amstelveenseweg-ring-decks 0.40 m, auto-motorway-link-layer-1-3532-3244 0.80 m). The envelope's
        // floor joins each record it meets as a held level of the record's own (no taper over it), never above the
        // record's lowest floor there: it only lowers the relief inside the record's region, which keeps the envelope
        // clear. These levels go ahead of the record's own (the first level over a point sets it: groundV2Caps zAt).
        const met = new Map<string, number>();
        // Each record's lowest floor over the envelope's corners: its ring's level, or any of its levels' there (sloped too).
        const low = (c: FloorCap) => (c.level ? Math.min(...ring.map(p => capZ(c, p[0], p[1]))) : c.z);
        // Only a record the level model holds (levels-v1/heights.json): elsewhere the level only moved the record's deck
        // edges (check:viaducts edges at auto-motorway-link-bridge-viaduct-layer-1-3880-1177, auto-ringweg-west-3425-3389).
        const modelled = this.levelHeights?.records ?? {};
        for (const c of recordCaps) if (c.level || !modelled[c.id]) continue; else if (c.box[0] <= box[2] && box[0] <= c.box[2] && c.box[1] <= box[3] && box[1] <= c.box[3] && (ring.some(p => insideRing(c.ring, p[0], p[1])) || c.ring.some(p => insideRing(ring, p[0], p[1])))) met.set(c.id, Math.min(met.get(c.id) ?? Infinity, ...recordCaps.filter(q => q.id === c.id).map(low)));
        // The lower street's own long profile (as off a record), let down where it would stand over the record's floor.
        const grad = slopeOf(L(e.from), e.nap, L(e.to.at), e.to.nap), z0 = e.nap - datum, top = Math.max(...ring.map(p => capZ({ z: z0, grad }, p[0], p[1])));
        return [...met].map(([id, rz]) => ({ id, ring, box, z: z0 + Math.min(0, rz - top), grad, level: true as const, held: true as const }));
      }
      return [{ id: e.id, ring, box, z }, { id: e.id, ring, box, z: e.nap - datum, level: true as const, held: true as const, grad: slopeOf(L(e.from), e.nap, L(e.to.at), e.to.nap) }];
    });
  }
  /** The model records' clear envelopes (levels/envelopes.ts) whose deck rings reach the cell (`levels` only). */
  private envelopesNear(key: string): EnvelopeRecord[] {
    if (!this.relief || !this.levelHeights) return [];
    const datum = this.relief.sceneDatumNAP, ids = this.levelHeights.records;
    this.envelopeList ??= this.drawnRecords.filter(r => ids[r.id] && r.reviewed && r.plan.decks.length && r.heights.deckTop !== undefined && (r.heights.streetUnder !== undefined || r.heights.streetsUnder?.length)).map(r => ({
      id: r.id, rings: r.plan.decks.map(d => d.ring.map(p => toLocal(p[0], p[1]))), top: r.heights.deckTop! - datum, ...(r.plan.decks.some(d => d.carries === 'rail' || d.carries === 'metro' || d.carries === 'tram') ? { depth: RAIL_DECK_DEPTH_M } : {}),
      ...(r.heights.streetUnder !== undefined ? { streetZ: r.heights.streetUnder - datum } : {}),
      levels: (r.heights.streetsUnder ?? []).map(s => ({ ring: s.ring.map(p => toLocal(p[0], p[1])), z: s.nap - datum, ...(s.from && s.to ? { grad: slopeOf(toLocal(s.from[0], s.from[1]), s.nap, toLocal(s.to.at[0], s.to.at[1]), s.to.nap) } : {}) })),
    }));
    if (this.modelEnvelopes && !this.modelFolded) {
      this.modelFolded = true;
      const L = (p: readonly [number, number]) => toLocal(p[0], p[1]);
      for (const e of this.modelEnvelopes.envelopes) {
        // A way a dry overpass replaces (BRU0095, the Haarlemmer Houttuinen viaduct) is open by its own measured spans: the model's
        // envelope only cut its end walls away (the sky showed through beside the Westerdokskade).
        if (isDryOverpassReplaced(`OSM${e.upper}`)) continue;
        const ring = e.ring.map(L);
        this.envelopeList.push({ id: e.id, rings: [ring], top: e.top - datum, ...(e.rail ? { depth: RAIL_DECK_DEPTH_M } : {}), levels: [{ ring, z: e.nap - datum, grad: slopeOf(L(e.from), e.nap, L(e.to.at), e.to.nap) }] });
      }
    }
    const [ax, ay, bx, by] = this.cellRect(key), x0 = Math.min(ax, bx), y0 = Math.min(ay, by), x1 = Math.max(ax, bx), y1 = Math.max(ay, by);
    return this.envelopeList.filter(e => e.rings.some(g => g.some(p => p[0] >= x0 - 60 && p[0] <= x1 + 60 && p[1] >= y0 - 60 && p[1] <= y1 + 60)));
  }
  private smoothOffList: { ring: Vec2[]; box: [number, number, number, number] }[] | undefined;
  /** Rings the smoothed carriageways are blended out round: every record's decks (drawn or left out) and the model's envelopes. */
  private smoothOffNear(key: string): Vec2[][] {
    this.smoothOffList ??= [...CROSSINGS.flatMap(r => r.plan.decks.map(d => d.ring)), ...(this.modelEnvelopes?.envelopes ?? []).map(e => e.ring)].map(r => {
      const ring = r.map(p => toLocal(p[0], p[1]) as Vec2), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
      return { ring: [...ring, ring[0]], box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
    });
    const [ax, ay, bx, by] = this.cellRect(key), x0 = Math.min(ax, bx) - 120, y0 = Math.min(ay, by) - 120, x1 = Math.max(ax, bx) + 120, y1 = Math.max(ay, by) + 120;
    return this.smoothOffList.filter(o => o.box[0] <= x1 && o.box[2] >= x0 && o.box[1] <= y1 && o.box[3] >= y0).map(o => o.ring);
  }
  /** levels-v1/heights.json, fetched by `load` only with `levels` (300 KB the default never fetches). */
  private levelHeights: LevelHeightsFile | null = null;
  /** The register's floor caps in the relief (the `floorCaps` option, or `dryWayDecks: 'registered'`). */
  private get floorCapsOn(): boolean { return this.options.floorCaps === true || this.registeredOn; }
  /** The floor caps placed in the relief (empty unless floorCapsOn). */
  private floorCapList: FloorCap[] = [];
  /** What the tunnel and street-dip planners read: the relief, or with the caps' taper the plain caps (undefined: surface.relief). */
  /** The floors whose walls may stand in this cell. */
  private wallFloors(key: string): UnderRailFloor[] {
    const [x0, y0, x1, y1] = this.cellRect(key);
    return (this.underRailFloors ?? []).filter(f => f.walls && f.pts.some(p => { const [x, y] = toLocal(p[0], p[1]); return x > x0 - 60 && x < x1 + 60 && y > y0 - 60 && y < y1 + 60; }));
  }
  /** The streets under rail bridges no drawn record owns (underRail.ts floorsOffRecords); undefined: all of them. */
  private underRailFloors: UnderRailFloor[] | undefined;
  private plannerRelief: ((x: number, y: number) => number) | undefined;
  /** Not with the whole register on: its records are not staged round these. */
  private get stackDecksOn(): boolean { return this.options.stackDecks !== false && !this.registeredOn && (this.options.dryWayDecks ?? false) === false; }
  private stackDeckList: PlacedStackDeck[] | undefined;
  private stackDecksLow: Set<string> | undefined;
  private stackDecksDone = new Set<string>();
  private registeredList: RegisteredDeck[] | undefined;
  /** The reviewed records' road decks in the local frame (registeredDecks.ts); empty unless `dryWayDecks: 'registered'`. */
  private railRingList?: RegisteredDeck[];
  /** The reviewed records' rail, metro and tram deck rings (registeredDecks.ts endLiftEdges stops at them), as RegisteredDeck rings. */
  private get railRings(): readonly RegisteredDeck[] {
    return (this.railRingList ??= CROSSINGS.filter(r => r.reviewed && r.kind !== 'level' && r.kind !== 'none').flatMap(r => r.plan.decks.filter(d => !ROAD_CARRIES.has(d.carries)).map(d => {
      const ring = d.ring.map(p => toLocal(p[0], p[1])) as Vec2[], xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
      return { id: r.id, ring, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] as [number, number, number, number], carries: d.carries, grades: [] };
    })));
  }
  get registeredDecks(): readonly RegisteredDeck[] {
    if (this.options.crossings === false || !this.relief) return [];
    if (this.registeredList) return this.registeredList;
    const datum = this.relief.sceneDatumNAP, L = (p: readonly [number, number]) => toLocal(p[0], p[1]) as Vec2;
    /** The road decks the default drawing takes from these records: over a lowered street floor, or on the reviewed list. */
    const byDefault = (records: readonly CrossingRuntime[], floors: readonly UnderRailFloor[]) => decksOverFloors(registeredRoadDecks(records, L, datum), floors, L, this.options.defaultRoadDecks ? new Set(this.options.defaultRoadDecks) : DEFAULT_ROAD_DECK_RECORDS);
    if (this.registeredOn) {
      // With `levels` a record marked `game.levelsOff` stands as the default draws it, and the default draws some of them
      // from the register since 2026-12-20 (levels/levelsOff.test.ts: the Cornelis Lelylaan lost 90 % of its deck).
      const asDefault = this.options.levels === true && this.options.underRail !== false ? byDefault(this.records.filter(r => r.game?.levelsOff), UNDER_RAIL_FLOORS) : [];
      if (!asDefault.length) return (this.registeredList = registeredRoadDecks(this.drawnRecords, L, datum));
      // In the register's order: the first ring over a point rules (registeredDeckAt), as in the default.
      const order = new Map(this.records.map((r, i) => [r.id, i]));
      return (this.registeredList = [...registeredRoadDecks(this.drawnRecords, L, datum), ...asDefault].sort((a, b) => order.get(a.id)! - order.get(b.id)!));
    }
    if (this.options.underRail === false || this.options.dryWayDecks === false) return [];
    return (this.registeredList = byDefault(this.drawnRecords, this.underRailFloors ?? UNDER_RAIL_FLOORS));
  }
  /** A deck the registered drawing holds: not one the default draws, nor (with `levels`) a `game.levelsOff` record's, which stands as the default draws it. */
  private byRegister(p: DeckProfile): boolean { return !!p.registered && this.registeredOn && !(this.options.levels === true && (this.levelsOffIds ??= new Set(this.records.filter(r => r.game?.levelsOff).map(r => r.id))).has(p.registered)); }
  private levelsOffIds: ReadonlySet<string> | undefined;
  private railGradeList: { at: [number, number]; z: number }[] | undefined;
  /** The rail-carrying reviewed records' gradeSides (scene z) for railProfile.ts `grades`; read with `dryWayDecks: 'registered'`. */
  get railGrades(): { at: [number, number]; z: number }[] {
    if (this.options.crossings === false || !this.relief) return [];
    const datum = this.relief.sceneDatumNAP;
    return (this.railGradeList ??= this.drawnRecords.filter(r => r.reviewed && r.kind === 'rail-over-road' && r.plan.decks.some(d => d.carries === 'rail' || d.carries === 'metro' || d.carries === 'tram'))
      .flatMap(r => (r.heights.gradeSides ?? []).map(g => ({ at: toLocal(g.at[0], g.at[1]) as [number, number], z: g.z - datum }))));
  }
  get crossings(): CrossingIndex | null {
    if (this.crossingIdx === undefined) { const idx = this.options.crossings === false ? null : crossingIndex(this.records, p => toLocal(p[0], p[1]), this.options.coveredPassages ? { coveredPassages: true } : {}); this.crossingIdx = idx && idx.size ? idx : null; }
    return this.crossingIdx;
  }

  init(): Promise<void> {
    return (this.loading ??= this.load());
  }
  private loading?: Promise<void>;

  private async load(): Promise<void> {
    if (this.options.levels === true) { this.levelHeights = await this.json<LevelHeightsFile>(LEVELS_HEIGHTS_PATH); this.modelEnvelopes = await this.json<ModelEnvelopesFile>(MODEL_ENVELOPES_PATH).catch(() => null); if (this.modelEnvelopes) this.modelEnvelopes = { ...this.modelEnvelopes, envelopes: outsideLevelsOff(this.modelEnvelopes.envelopes, CROSSINGS, p => toLocal(p[0], p[1]) as Vec2) }; }
    // The manifests after the first five were fetched one after another (eight round trips, ~2–3 s of a cold start
    // under load, lane LS 2026-11-14). With `parallelInit` (default on; off: `?groundParallelInit=0`) every one of them
    // is asked now, beside the first five, and read in the same order as before, so the store comes out the same.
    const ask = <T>(on: boolean, path: string): (() => Promise<T | null>) => {
      if (!on) return () => Promise.resolve(null);
      const get = () => this.json<T>(path).catch(() => null);
      if (this.options.parallelInit === false) return get;
      const asked = get();
      return () => asked;
    };
    const early = {
      boats: ask<{ boats: { id: string; ring: [number, number][] }[] }>(this.options.moorings !== false, 'houseboats.json'),
      piers: ask<PiersExtract>(this.options.piers !== false, `${EXTRACTS.piers}/piers.json.gz`),
      pillars: ask<ViaductPillarsExtract>(this.options.viaductPillars !== false, `${EXTRACTS.pillars}/pillars.json.gz`),
      parks: ask<ParksManifest>(this.options.parks !== false, `${EXTRACTS.parks}/cells.json`),
      roads: ask<RoadsManifest>(this.options.roads === true, `${EXTRACTS.roads}/cells.json`),
      marks: ask<RoadMarksManifest>(this.options.roads === true, `${EXTRACTS.marks}/cells.json`),
      evidence: ask<unknown>(this.options.roads === true, `${EXTRACTS.marks}/${PHOTO_EVIDENCE_FILE}`),
      courtyards: ask<CourtyardsManifest>(this.options.courtyards !== false, `${EXTRACTS.courtyards}/cells.json`),
      extras: ask<GroundExtrasManifest>(this.options.groundExtras !== false && !this.options.prepareOnly, `${GROUND_EXTRAS_EXTRACT}/cells.json`),
      dips: ask<DipCellsManifest>(trialOn(this.options.trials, 'streetDips'), `${STREET_DIPS_EXTRACT}/cells.json`),
      platforms: ask<TramPlatformsExtract>(trialOn(this.options.trials, 'stopIslands') && !this.options.prepareOnly, TRAM_PLATFORMS_FILE),
      clipped: ask<OpenGroundManifest>(!(this.options.openGround === false || this.options.prepareOnly || this.options.openGroundClip === false), `${OPEN_GROUND_CLIPPED_EXTRACT}/cells.json`),
    };
    const [relief, elevation, bridges, manifest, levels] = await Promise.all([
      this.json<GroundIndex>(`${EXTRACTS.relief}/index.json`),
      this.json<unknown>(`${EXTRACTS.water}/index.json`).then(validateIndex),
      this.json<BridgeExtract>(`${EXTRACTS.water}/bridges.json`),
      this.json<OsmCellsManifest>(`${EXTRACTS.osm}/cells.json`).catch(() => null),
      this.json<WaterLevels>(`${EXTRACTS.water}/water-levels.json`).catch(() => null),
    ]);
    const boats = await early.boats();
    const parks = await early.parks();
    this.parkCells = new Set(parks?.version === 1 ? parks.cells : []);
    const roads = await early.roads();
    this.roadCells = new Set(roads?.version === 1 ? roads.cells : []);
    // Version-3 cells (junction slivers merged, roadSlivers.ts) live beside the version-2 ones until `?roadSlivers=0` is retired.
    this.roadCellDir = roads?.version === 1 && this.options.roadSlivers !== false ? roadCellDir(roads) : 'cells';
    const marks = await early.marks();
    this.markCells = new Set(marks?.version === 1 ? marks.cells : []);
    const handed = this.options.rails !== false && this.options.railRetry !== false ? await this.options.railManifest : null;
    if (handed) this.railCells = new Set(handed);
    else {
      const path = `${EXTRACTS.rail}/cells.json`;
      // A manifest that fails to load turned every rail off for the ride, silently (#232): retried, then logged.
      const rail = this.options.rails === false ? null : this.options.railRetry === false ? await this.json<RailManifest>(path).catch(() => null)
        : await retrying(() => this.json<RailManifest>(path), this.options.railRetryMs).catch(error => { this.loadErrors.push(`rail manifest: ${String((error as Error)?.message ?? error).slice(0, 160)}`); return null; });
      this.railCells = new Set(rail?.version === 1 ? rail.cells : []);
    }
    // What the orthophoto backs of the tag-driven paint (photoEvidence.ts): absent → no lane ribbons, no centre dashes.
    const evidence = await early.evidence();
    this.evidence = decodePhotoEvidence(isPhotoEvidence(evidence) ? evidence : null);
    const courtyards = await early.courtyards();
    this.courtyardCells = new Set(courtyards?.version === 1 ? courtyards.cells : []);
    // Lane G1 item A: the clipped extract (open-ground-v2) where it is published, unless `?openGroundClip=0`.
    const clipped = await early.clipped();
    if (clipped?.version === 1) this.openGroundDir = OPEN_GROUND_CLIPPED_EXTRACT;
    const openGround = this.options.openGround === false || this.options.prepareOnly ? null : clipped?.version === 1 ? clipped : await this.json<OpenGroundManifest>(`${EXTRACTS.openGround}/cells.json`).catch(() => null);
    this.openGroundCells = new Set(openGround?.version === 1 ? openGround.cells : []);
    const extras = await early.extras();
    this.extrasCells = new Set(extras?.version === 1 ? extras.cells : []);
    const dips = await early.dips();
    if (dips?.version === 1) this.dipCells = new Set(dips.cells);
    const platforms = await early.platforms();
    if (platforms?.version === 1) this.platforms = platforms.features.map(f => {
      const pts = f.g.map(q => toLocal(q[0], q[1])) as Vec2[];
      return { p: { k: f.k, tram: f.tram, pts }, box: [Math.min(...pts.map(q => q[0])), Math.min(...pts.map(q => q[1])), Math.max(...pts.map(q => q[0])), Math.max(...pts.map(q => q[1]))] as [number, number, number, number] };
    });
    this.waterLevels = levels?.version === 1 ? levels : null;
    this.relief = relief;
    this.elevation = elevation;
    this.bridges = bridges;
    this.osmCells = new Set(manifest?.cells ?? []);
    this.field = new GroundField(relief.stepM, relief.tileSizeM);
    const toRd = (x: number, y: number): [number, number] => { const p = lngLatToRd(fromLocal(x, y)); return [p.x, p.y]; };
    const { map } = fitLocalToRd(toRd, 0, 0, 9000);
    this.surface = new GroundSurface(this.field, map, relief.sceneDatumNAP);
    const datumNAP = relief.sceneDatumNAP;
    type Relief = (x: number, y: number) => number;
    let taper: ((relief: Relief) => Relief) | undefined, untapered: Relief | undefined;
    // The register's floor caps (lane viaduct-decks-20261217): the relief itself, so every reader (decks, streets, rails,
    // the land grid) stands on the capped field. Off by default: the relief is the published extract's, untouched.
    if (this.floorCapsOn && this.options.crossings !== false) { this.floorCapList = allFloorCaps(this.drawnRecords, p => toLocal(p[0], p[1]), relief.sceneDatumNAP); if (this.options.levels === true) { if (this.options.levelsHold === true) this.floorCapList = this.floorCapList.map(c => (c.grad ? { ...c, held: true as const } : c)); { const model = this.modelCaps(relief.sceneDatumNAP, this.floorCapList), ids = new Set(this.floorCapList.map(c => c.id)), onRecord = model.filter(c => ids.has(c.id)); this.floorCapList = [...onRecord, ...this.floorCapList, ...model.filter(c => !ids.has(c.id))]; } } const raw = this.surface.relief, capped = reliefCapIndex(raw, this.floorCapList);
      // The taper (registered decks): the surfaces stand on the tapered relief; the tunnel and street-dip planners keep
      // reading the plain caps (their walls and dips are judged as before: the taper's slope beside an A10 carriageway
      // read as a cut's wall, Overschiestraat 7381785).
      if (this.registeredOn && this.options.capTaper !== false) { taper = relief => taperedCapIndex(relief, this.floorCapList, undefined, undefined, this.options.capAcross !== false); untapered = raw; this.surface.relief = taper(raw); this.plannerRelief = capped; } else this.surface.relief = capped; }
    // Streets under a rail bridge on their own level, not on AHN's climb to the embankment (underRail.ts).
    // The tunnel and street-dip planners keep reading AHN's own (street-dips-v1 was planned on it).
    if (this.options.underRail !== false) {
      if (this.floorCapsOn && this.options.crossings !== false) {
        const zones = (list: readonly CrossingRuntime[]) => list.filter(r => r.reviewed && r.plan.decks.length).map(r => r.zone.map(p => toLocal(p[0], p[1]) as Vec2));
        this.underRailFloors = floorsOffRecords(zones(this.drawnRecords.filter(r => FLOORS_OFF.has(r.id))), undefined, this.options.levels === true ? zones(this.records.filter(r => r.game?.levelsOff)) : []);
      }
      this.plannerRelief ??= this.surface.relief;
      const unfloored = this.surface.relief, floor = (relief: Relief) => underRailRelief(relief, datumNAP, (this.options.stackFloors ?? this.stackDecksOn) ? [...(this.underRailFloors ?? UNDER_RAIL_FLOORS), ...STACK_FLOORS] : this.underRailFloors);
      // The floors first, then the records' taper over them: it starts from the relief at its region's edge, and a street let
      // down there afterwards left the taper's own ground standing as a hump behind it (32 records in check:viaducts, 2026-12-20).
      const sunk = taper && untapered ? taper(floor(untapered)) : floor(unfloored);
      // The bridge records bring their own heights; without them the embankment runs on level to the bridge (embankment.ts),
      // after the floors: the bank of a street let down under the bridge would cut into it.
      const strips = this.options.embankments === false ? [] : !this.registeredOn ? ((this.options.stackFloors ?? this.stackDecksOn) ? [...EMBANKMENTS, ...STACK_RAMPS] : undefined) : this.options.levels === true ? embankmentsIn(this.records.filter(r => r.game?.levelsOff && r.reviewed && r.plan.decks.length).map(r => r.zone.map(p => toLocal(p[0], p[1]) as Vec2))) : [];
      const floored = embankmentRelief(sunk, datumNAP, strips);
      this.surface.relief = floored;
      this.surface.nearFront = embankmentFront(strips);
      if (this.bridgeGapsOn && this.stackDecksOn) this.surface.nearEnd = deckEndsNear(this.stackEnds, p => toLocal(p[0], p[1]));
      if (floored !== unfloored) this.surface.floorDrop = this.registeredOn ? (x, y) => unfloored(x, y) - floored(x, y) : (x, y) => Math.max(0, unfloored(x, y) - floored(x, y));
    }
    if (trialOn(this.options.trials, 'deckBisect')) this.surface.bisectStations = true;
    const quant = elevation.quantization.xy, size = elevation.cellSizeM;
    const cellOf = (x: number, y: number) => cellKey(Math.floor(x * quant / size), Math.floor(y * quant / size));
    this.measuredByCell = new Map();
    for (const b of bridges.measured) {
      if (this.options.wayEnds !== false && isDryOverpassReplaced(b.id)) continue;
      const k = cellOf(b.p[0], b.p[1]);
      (this.measuredByCell.get(k) ?? this.measuredByCell.set(k, []).get(k)!).push(b);
    }
    this.fallbackByCell = new Map();
    for (const b of bridges.fallback) { const k = cellOf(b.ring[0], b.ring[1]); (this.fallbackByCell.get(k) ?? this.fallbackByCell.set(k, []).get(k)!).push(b); }
    this.boatsByCell = new Map();
    for (const b of boats?.boats ?? []) {
      if (b.ring.length < 4) continue;
      const ring = b.ring.map(([lng, lat]) => toLocal(lng, lat));
      const k = this.cellAt(ring.reduce((s, p) => s + p[0], 0) / ring.length, ring.reduce((s, p) => s + p[1], 0) / ring.length);
      (this.boatsByCell.get(k) ?? this.boatsByCell.set(k, []).get(k)!).push({ id: b.id, ring: packLine(ring) });
    }
    const pillars = await early.pillars();
    this.pillarsByCell = new Map();
    for (const p of pillars?.version === 1 ? placePillars(pillars.g.map(unpackOutline), q => toLocal(q[0], q[1])) : []) { const k = this.cellAt(p.centre[0], p.centre[1]); (this.pillarsByCell.get(k) ?? this.pillarsByCell.set(k, []).get(k)!).push(packLine(p.ring)); }
    const piers = await early.piers();
    this.piersByCell = new Map();
    for (const p of piers?.version === 1 ? placePiers(piers.piers, q => toLocal(q[0], q[1])) : []) {
      const keys = new Set([[p.bbox[0], p.bbox[1]], [p.bbox[2], p.bbox[1]], [p.bbox[0], p.bbox[3]], [p.bbox[2], p.bbox[3]]].map(([x, y]) => this.cellAt(x, y)));
      for (const k of keys) (this.piersByCell.get(k) ?? this.piersByCell.set(k, []).get(k)!).push(p);
    }
  }

  /** Piers whose box comes within `pad` of the rectangle (piers.ts; the cell's own and its neighbours'). */
  piersNear(rect: Rect, pad = 0, keys?: readonly string[]): PlacedPier[] {
    const seen = new Set<PlacedPier>(), out: PlacedPier[] = [];
    for (const k of keys ?? [...this.piersByCell.keys()]) for (const p of this.piersByCell.get(k) ?? []) {
      if (seen.has(p) || p.bbox[2] < rect[0] - pad || p.bbox[0] > rect[2] + pad || p.bbox[3] < rect[1] - pad || p.bbox[1] > rect[3] + pad) continue;
      seen.add(p); out.push(p);
    }
    return out.sort((a, b) => a.id - b.id || a.bbox[0] - b.bbox[0]);
  }

  /** A pier deck's top at a game-frame point over resident water (piers.ts pierTopAt), else undefined. */
  pierTopAt(x: number, y: number): number | undefined {
    const key = this.cellAt(x, y), piers = this.piersByCell.get(key), geo = this.waterResident.get(key);
    if (!piers?.length || !geo) return undefined;
    let wet = this.wetTests.get(geo);
    if (!wet) { wet = waterTest(geo.polygons, true); this.wetTests.set(geo, wet); }
    return pierTopAt(piers, x, y, wet, (px, py) => this.waterZ(px, py), this.surface.height);
  }

  /** Is a game-frame point over resident water (the cell's water polygons)? Undefined where its cell's water is not resident. */
  wetAt(x: number, y: number): boolean | undefined {
    const geo = this.waterResident.get(this.cellAt(x, y));
    if (!geo) return undefined;
    let wet = this.wetTests.get(geo);
    if (!wet) { wet = waterTest(geo.polygons, true); this.wetTests.set(geo, wet); }
    return wet(x, y);
  }

  /** elevation-v1 storage metres → game local metres. */
  toScene = (x: number, y: number): Vec2 => { const [lng, lat] = localToLngLat(this.elevation, x, y); return toLocal(lng, lat); };

  /** A cell's rectangle in the game frame. */
  cellRect(key: string): Rect {
    const [cx, cy] = key.split('_').map(Number), s = this.elevation.cellSizeM;
    const [x0, y0] = this.toScene(cx * s, cy * s), [x1, y1] = this.toScene((cx + 1) * s, (cy + 1) * s);
    return [x0, y0, x1, y1];
  }

  /** Cell key containing a game-frame point. */
  cellAt(x: number, y: number): string {
    const [lng, lat] = fromLocal(x, y), s = this.elevation.cellSizeM;
    const ex = (lng - this.elevation.origin[0]) * this.elevation.metresPerDegree[0], ey = (lat - this.elevation.origin[1]) * this.elevation.metresPerDegree[1];
    return cellKey(Math.floor(ex / s), Math.floor(ey / s));
  }

  /**
   * Does the ground draw this cell? It needs its OSM cell and relief under at
   * least part of it: a partly covered edge cell is drawn whole, its missing
   * relief tiles extended from their neighbours (`synthesiseTile`), so the
   * basemap no longer shows through at the streaming area's edge.
   */
  covers(key: string): boolean {
    // Asked for every cell around the rider several times a frame; the answer hangs on the two manifests alone.
    if (this.coversOf.osm !== this.osmCells || this.coversOf.relief !== this.relief) this.coversOf = { osm: this.osmCells, relief: this.relief, cells: new Map() };
    let covered = this.coversOf.cells.get(key);
    if (covered === undefined) {
      covered = false;
      if (this.osmCells.has(key)) {
        const [x0, y0, x1, y1] = this.cellRect(key);
        covered = this.rdTilesFor([x0 + 1, y0 + 1, x1 - 1, y1 - 1]).some(k => this.hasReliefTile(k));
      }
      this.coversOf.cells.set(key, covered);
    }
    return covered;
  }
  private coversOf: { osm: unknown; relief: unknown; cells: Map<string, boolean> } = { osm: null, relief: null, cells: new Map() };

  /** Is the cell's relief all measured (no extended tiles)? Diagnostics. */
  fullyCovered(key: string): boolean {
    if (!this.osmCells.has(key)) return false;
    const [x0, y0, x1, y1] = this.cellRect(key);
    return this.rdTilesFor([x0 + 1, y0 + 1, x1 - 1, y1 - 1]).every(k => this.hasReliefTile(k));
  }

  private tileSet: Map<string, readonly number[]> | null = null;
  private tileEntry(k: string): readonly number[] | undefined { return (this.tileSet ??= new Map(this.relief.tiles.map(t => [tileKey(t[0], t[1]), t]))).get(k); }
  private hasReliefTile(k: string): boolean { return !!this.tileEntry(k); }
  /** Extract tiles among the 8 neighbours of a tile key. */
  private reliefNeighbours(k: string): string[] {
    const [tx, ty] = k.split('_').map(Number), out: string[] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) if ((dx || dy) && this.hasReliefTile(tileKey(tx + dx, ty + dy))) out.push(tileKey(tx + dx, ty + dy));
    return out;
  }
  /** Relief is available for a tile: in the extract, or extendable from an extract neighbour. */
  private reliefAvailable(k: string): boolean { return this.hasReliefTile(k) || this.reliefNeighbours(k).length > 0; }

  /** Does the extract have relief at this game-frame point at all (resident or not, measured or extended)? */
  reliefCovered(x: number, y: number): boolean {
    const p = lngLatToRd(fromLocal(x, y)), T = this.relief.tileSizeM;
    return this.reliefAvailable(tileKey(Math.floor(p.x / T), Math.floor(p.y / T)));
  }

  /** Tiles extended from their neighbours (not in the extract), resident now. */
  readonly synthesised = new Set<string>();

  /**
   * A tile the extract lacks, next to tiles it has: the neighbours' samples
   * on a 3×3-tile canvas, pull-push filled (heightField.ts), centre kept. The
   * relief continues smoothly past the extract's edge and flattens toward
   * the neighbours' mean instead of dropping to the flat fallback in a step.
   * Deterministic from the extract, so worker and main thread agree.
   */
  private synthesiseTile(k: string): void {
    const [tx, ty] = k.split('_').map(Number);
    // Extract tiles only (never another extended tile): deterministic. Smooth fill, so no finer than the coarsest data.
    const coarsest = this.relief.tiles.reduce((m, t) => Math.max(m, t[3] ?? this.relief.stepM), this.relief.stepM);
    this.field.addTile(tx, ty, extendTile(this.field, tx, ty, (a, b) => this.hasReliefTile(tileKey(a, b))), coarsest);
    this.reliefTiles.add(k);
    this.synthesised.add(k);
  }

  private rdTilesFor([x0, y0, x1, y1]: Rect): string[] {
    const T = this.relief.tileSizeM, keys = new Set<string>();
    const toRd = (x: number, y: number) => lngLatToRd(fromLocal(x, y));
    const cs = [toRd(x0, y0), toRd(x1, y0), toRd(x0, y1), toRd(x1, y1)];
    for (let tx = Math.floor(Math.min(...cs.map(c => c.x)) / T); tx <= Math.floor(Math.max(...cs.map(c => c.x)) / T); tx++)
      for (let ty = Math.floor(Math.min(...cs.map(c => c.y)) / T); ty <= Math.floor(Math.max(...cs.map(c => c.y)) / T); ty++) keys.add(tileKey(tx, ty));
    return [...keys];
  }

  /** Load the relief tiles under a game-frame rectangle (missing tiles are simply absent: flat fallback). */
  async ensureRelief(rect: Rect): Promise<void> {
    const keys = this.rdTilesFor(rect);
    // Tiles to extend need all their extract neighbours resident first.
    const extend = keys.filter(k => !this.hasReliefTile(k) && !this.reliefTiles.has(k) && this.reliefNeighbours(k).length);
    const load = new Set([...keys.filter(k => this.hasReliefTile(k)), ...extend.flatMap(k => this.reliefNeighbours(k))]);
    await this.loadTiles([...load]);
    for (const k of extend) if (!this.reliefTiles.has(k)) this.timed('relief:synth', k, () => this.synthesiseTile(k));
  }

  private async loadTiles(keys: string[]): Promise<void> {
    await Promise.all(keys.map(k => {
      if (this.reliefTiles.has(k)) return undefined;
      let p = this.reliefLoading.get(k);
      if (!p) {
        const path = `${EXTRACTS.relief}/tiles/${k}.bin`, entry = this.tileEntry(k)!;
        const load = this.options.reliefTile
          ? this.options.reliefTile(path, this.relief, entry)
          : this.fetchBytes(path).then(bytes => ({ heights: this.timed('relief:decode', k, () => readGroundTile(this.relief, entry, bytes)), bytes: bytes.byteLength }));
        p = load.then(async ({ heights, bytes }) => {
          await yieldToFrame('relief-in', true); // one relief tile's field insert per task, not every tile of the batch in one
          this.loadedBytes.relief += bytes;
          const [tx, ty] = k.split('_').map(Number);
          this.timed('relief:insert', k, () => this.field.addTile(tx, ty, heights, entry[3] ?? this.relief.stepM));
          this.reliefTiles.add(k);
        }).finally(() => this.reliefLoading.delete(k));
        this.reliefLoading.set(k, p);
      }
      return p;
    }));
  }

  get reliefTileCount(): number { return this.reliefTiles.size; }

  private readonly rdScratch = new Float64Array(2);
  /** Is measured (or filled) relief resident under this game-frame point? */
  hasRelief(x: number, y: number): boolean {
    if (!this.surface) return false;
    const rd = applyLocalToRdInto(this.surface.localToRd, x, y, this.rdScratch);
    const h = this.field.heightRd(rd[0], rd[1]);
    return h === h;
  }

  /** Drop relief tiles whose centre is farther than `keepM` from a game-frame point, but none under `cells` (their relief pad included). */
  evictRelief(x: number, y: number, keepM: number, cells: Iterable<string> = []): number {
    const held = new Set([...cells].flatMap(key => { const [x0, y0, x1, y1] = this.cellRect(key), pad = CELL_RELIEF_PAD_M; return this.rdTilesFor([x0 - pad, y0 - pad, x1 + pad, y1 + pad]); }));
    const T = this.relief.tileSizeM, [rx, ry] = (() => { const p = lngLatToRd(fromLocal(x, y)); return [p.x, p.y]; })();
    let n = 0;
    for (const k of [...this.reliefTiles]) {
      if (held.has(k)) continue;
      const [tx, ty] = k.split('_').map(Number);
      if (Math.hypot((tx + 0.5) * T - rx, (ty + 0.5) * T - ry) <= keepM) continue;
      this.field.removeTile(tx, ty);
      this.reliefTiles.delete(k);
      this.synthesised.delete(k);
      n++;
    }
    return n;
  }

  /**
   * Make a cell ready to build or sample: its relief (plus pad) and its
   * measured decks placed on it. Decks are placed once and kept (a few
   * hundred at most city-wide; their heights are fixed at placement).
   */
  async prepareCell(key: string): Promise<void> {
    const [x0, y0, x1, y1] = this.cellRect(key), pad = CELL_RELIEF_PAD_M;
    await this.ensureRelief([x0 - pad, y0 - pad, x1 + pad, y1 + pad]);
    await yieldToFrame('relief');
    this.placeDecks(key);
    // A bridge belongs to the cell of its first station but may reach into
    // this one: place neighbours' decks too, so streets and the rider here
    // see the hump (their approach ends lie within the relief pad).
    // Deterministic: as far as cellInput reads them (its `near`, 200 m), so a fresh store holds every deck the cell draws.
    const m = this.det ? CELL_INPUT_PAD_M : 60;
    for (const n of GroundStore.neighbours(key)) if (n !== key) this.placeDecks(n, [x0 - m, y0 - m, x1 + m, y1 + m]);
    await yieldToFrame('decks-place');
    // One width per deck side (bridgeGaps, issue #178): the measured decks around take the survey's deck-level edges
    // before anything here reads them (each deck once, from its owner cell's roads, so every store agrees).
    if (this.bridgeGapsOn) await Promise.all(GroundStore.neighbours(key).flatMap(n => this.surveyedDecks(n).map(d => this.deckEdges(n, d))));
    if (this.options.wayDecks !== false) await this.placeWayDecks(key);
    await yieldToFrame('prepare-waydecks');
    if (this.options.tunnels !== false) await Promise.all(GroundStore.neighbours(key).map(n => this.planCutsFor(n)));
    if (trialOn(this.options.trials, 'streetDips')) await Promise.all(GroundStore.neighbours(key).map(n => this.planDipsFor(n)));
    pageFrameBudget()?.close('prepare-end');
  }

  /**
   * Way decks and tunnel cuts are planned one at a time (placeWayDecks, planCutsFor): a plan now spans several tasks
   * (pacer), and plans share state (the way ids given a deck, the ways scanned for cuts, the surface they read), so one
   * plan runs to its end before the next starts, in the order they asked, as they did when each was a single task.
   */
  private planQueue: Promise<unknown> = Promise.resolve();
  /** Ground determinism on (the default): see the `deterministic` option. */
  private get det(): boolean { return this.options.deterministic !== false; }
  /** What decks stand on: the bare relief when deterministic (no dependence on the cuts planned so far), else the surface's ground. */
  /** The measured decks' declared ends (stackDecks.ts DeckEnd); decks of a check's own have none. */
  private get stackEnds(): readonly DeckEnd[] { return this.options.stackDeckData || this.options.deckEndLines === false ? [] : DECK_ENDS; }
  private get deckGround(): (x: number, y: number) => number { return this.det ? this.surface.relief : this.surface.ground; }
  private planning<T>(plan: () => Promise<T>): Promise<T> {
    const run = this.planQueue.then(plan);
    this.planQueue = run.catch(() => undefined);
    return run;
  }

  /** Tunnel cuts planned per cell (the cell holding the portals), once each. */
  private readonly cutPlans = new Map<string, Promise<void>>();
  /** Way ids scanned for cuts (each scanned once, by the first plan that reaches it; deterministic: by any plan, a record only); negative ids: tunnel runs tried as slots. */
  private readonly cutScanned = new Set<number>();
  /**
   * Plan the tunnel cuts whose portals lie in cell `n` (tunnels.ts planCuts) and place them on the surface: the OSM of
   * its 3×3 neighbourhood is the road graph, the relief is ensured over the cell and CUT_REACH_M around it (a ramp runs
   * a few hundred metres from its portal) and only stations in that box are scanned, so the worker and the main thread
   * plan the same cuts whatever else they hold.
   */
  /** A cell's candidate roads for the cuts (tunnels.ts cutWays), converted once (each plan reads its 3×3). */
  private readonly cutWayCells = new Map<string, Promise<CutWay[]>>();
  private cutWaysOf(k: string): Promise<CutWay[]> {
    let p = this.cutWayCells.get(k);
    if (!p) { p = this.osmCell(k).then(async o => { await yieldToFrame('cut-ways-in'); return this.timed('cuts:ways', k, () => cutWays(o?.ways ?? [], q => toLocal(q[0], q[1]))); }); this.cutWayCells.set(k, p); } // a task per cell's conversion (#129)
    return p;
  }

  /** Where a cell's plan is read from (finishedGround.ts); null, or null for a cell: planned here. */
  plansFrom: ((n: string) => Promise<CellPlan | null>) | null = null;
  private readonly readyPlans = new Map<string, Promise<CellPlan | null>>();
  /** A plan is a pure function of the cell (deterministic), so a published one is the one this page would make. */
  private readyPlan(n: string): Promise<CellPlan | null> | null {
    if (!this.det || !this.plansFrom) return null;
    let p = this.readyPlans.get(n);
    if (!p) this.readyPlans.set(n, p = this.plansFrom(n));
    return p;
  }
  /** Everything planned for cell `n`, to be published. */
  async cellPlan(n: string): Promise<CellPlan> {
    const cuts = await this.plannedCuts(n), decks: Record<string, DeckSurvey> = {}, [x0, y0, x1, y1] = this.cellRect(n), pad = CELL_RELIEF_PAD_M;
    await this.ensureRelief([x0 - pad, y0 - pad, x1 + pad, y1 + pad]);
    this.placeDecks(n);
    if (this.bridgeGapsOn) for (const d of this.surveyedDecks(n)) decks[d.profile.id] = await this.deckSurvey(n, d);
    const wayDecks = await this.wayDeckPlan(n), geo = await this.waterCell(n);
    return { cuts, decks, wayDecks, water: geo && { geo, sides: this.openingSidesOf.get(n) ?? [] } };
  }
  /** The way decks a store plans that holds nothing but cell `n`: what was planned here before is set aside meanwhile. */
  private async wayDeckPlan(n: string): Promise<WayDeckPlan> {
    if (this.options.wayDecks === false) return { profiles: [], done: [], ways: [], stack: [] };
    const around = GroundStore.neighbours(n);
    const [osms, waters] = await Promise.all([Promise.all(around.map(k => this.osmCell(k))), Promise.all(around.map(k => this.waterCell(k)))]);
    return this.planning(async () => {
      const held = { done: this.wayDeckDone, ids: this.wayDeckIds, stack: this.stackDecksDone, sides: this.wayOpeningSides };
      this.wayDeckDone = new Set(); this.wayDeckIds = new Set(); this.stackDecksDone = new Set();
      this.wayOpeningSides = new Map(around.flatMap(k => this.openingSidesOf.get(k) ?? []));
      try {
        const profiles = await this.planWayDecks(n, around, osms, waters), ids = (s: ReadonlySet<number>) => [...s].sort((a, b) => a - b);
        return { profiles, done: ids(this.wayDeckDone), ways: ids(this.wayDeckIds), stack: [...this.stackDecksDone] };
      } finally { this.wayDeckDone = held.done; this.wayDeckIds = held.ids; this.stackDecksDone = held.stack; this.wayOpeningSides = held.sides; }
    });
  }
  /** The measured decks of cell `n` that take their edges from the road survey. */
  private surveyedDecks(n: string): DeckSurface[] { return this.decks(n).filter(d => !isWayDeckFamily(d.profile.family) && !isDryOverpass(d.profile.id)); }

  planCutsFor(n: string): Promise<void> {
    let p = this.cutPlans.get(n);
    if (!p) {
      p = (async () => {
        const ready = await this.readyPlan(n);
        if (ready) { this.placeCuts(n, ready.cuts); return; }
        const planned = await this.plannedCuts(n);
        if (this.det) this.placeCuts(n, planned); else for (const c of planned) { this.surface.addCut(c); this.planTrace?.('cut', c.id, n); }
      })();
      this.cutPlans.set(n, p);
    }
    return p;
  }

  /** The ramps and tunnels of cell `n`, planned from the streets and the relief around it; not placed. */
  async plannedCuts(n: string): Promise<Cut[]> {
    const osm = await this.osmCell(n);
    // A covered passage record (crossings.ts game.passage) plans its slot in its first portal's cell.
    if (!osm?.ways.some(w => isTunnelTags(w.tags) || w.tags.railway === 'rail') && !this.crossings?.passageIn(this.cellRect(n))) return [];
    const [x0, y0, x1, y1] = this.cellRect(n), box: Rect = [x0 - CUT_REACH_M, y0 - CUT_REACH_M, x1 + CUT_REACH_M, y1 + CUT_REACH_M];
    const [around, osms, railCells] = await Promise.all([
      Promise.all(GroundStore.neighbours(n).map(k => this.cutWaysOf(k))),
      Promise.all(GroundStore.neighbours(n).map(k => this.osmCell(k))),
      Promise.all(GroundStore.neighbours(n).map(k => this.railCell(k).catch(() => [] as RailWay[]))),
      this.ensureRelief(box),
    ]);
    // Only the tracks on the ground: a road under a rail bridge passes under its deck, and a slot cut beside the
    // abutment lowered the embankment under the tracks that join it (Czaar Peterstraat 328849644 and the cycleway
    // 737950168 east of Centraal: 12 rail-joins steps and the Frans de Wollantstraat tram's tear, 7a473c5d8d).
    const railLines = railCells.flat().filter(r => !r.bridge).map(r => r.points);
    let out: Cut[] = [];
    await this.planning(async () => {
      const t0 = performance.now();
      await yieldToFrame('cuts-in');
      // A way crossing a cell edge is in both cells' extracts: once each.
      const seen = new Set<number>(), ways = around.flat().filter(w => !seen.has(w.id) && !!seen.add(w.id));
      const inCell = (q: Vec2) => q[0] >= x0 && q[0] < x1 && q[1] >= y0 && q[1] < y1;
      // A step per way scanned, a task every PACE_BUDGET_MS (one plan was a 60-120 ms task while riding, #129).
      // Deterministic: each portal cell's plan scans with its own skip set (a pure function of the cell), and placeCuts
      // settles overlaps between plans by key; otherwise a way is scanned once, by the first plan to reach it.
      const skip = this.det ? new Set<number>() : this.cutScanned;
      const fine = loadSliceOn('ground') && pageFrameBudget() !== null;
      const steps = planCutsSteps(ways, this.plannerRelief ?? this.surface.relief, inCell, skip, box, { ...(this.surface.floorDrop ? { floored: this.surface.relief } : {}), portalEnds: this.options.portalEnds !== false, rampGaps: this.options.rampGaps !== false, portalSanity: this.options.portalSanity !== false, rails: railLines, over: () => bridgeRoads(osms.flatMap(o => o?.ways ?? []), q => toLocal(q[0], q[1])), ...(fine ? { fine: true } : {}) }), pace = pacer(this.options.paceMs, 'cuts-plan');
      const scannedBefore = this.planTrace ? new Set(this.cutScanned) : null;
      for (let r = steps.next(); ; r = steps.next()) {
        if (r.done) {
          const relief = this.plannerRelief ?? this.surface.relief;
          const planned = this.crossings ? [...this.crossings.cuts(r.value, this.crossingCutStats, relief), ...this.crossings.passages(ways, inCell, relief, this.relief.sceneDatumNAP)] : r.value;
          // `?loadSlice` ground: the register's pass and the placing as two slices (one `cuts-end` of up to 13-19 ms).
          if (fine) await pace('cuts-register');
          out = planned;
          break;
        }
        await pace();
      }
      // Deterministic: the ways this plan scanned are still recorded (diagnostics, the prepareOnly pin), never skipped.
      if (this.det) for (const id of skip) this.cutScanned.add(id);
      if (scannedBefore) for (const id of this.cutScanned) if (!scannedBefore.has(id)) this.planTrace?.('cutScan', String(id), n);
      this.told('cuts:plan', n, t0);
      pageFrameBudget()?.close('cuts-end');
    });
    return out;
  }

  /** streetDips (GROUND_TRIALS): the dip fills planned per cell, once each, and their counts. */
  private readonly dipPlans = new Map<string, Promise<void>>();
  readonly dipStats = emptyDipStats();
  /** The OSM ways a placed fill lies on (dipStats.ways counts them). */
  readonly dipWays = new Set<number>();
  /** street-dips-v1's cells (null: not published, or the trial off; the fills are then planned in place). */
  private dipCells: Set<string> | null = null;
  /**
   * The street dip fills of cell `n` (streetDips.ts) placed on the surface. Published (street-dips-v1): read from the
   * cell's file, no planning. Unpublished (tests, a dev checkout): planned in place (planDipsCell).
   */
  planDipsFor(n: string): Promise<void> {
    let p = this.dipPlans.get(n);
    if (!p) {
      p = (async () => {
        let fills: Fill[];
        if (this.dipCells) {
          if (!this.dipCells.has(n)) return;
          const file = await this.json<DipCellFile>(`${STREET_DIPS_EXTRACT}/cells/${n}.json.gz`).catch(() => null);
          fills = file?.version === 1 ? file.fills.map(loadFill) : [];
        } else {
          const planned = await this.planDipsCell(n);
          fills = planned.fills;
          for (const k of Object.keys(planned.stats.skipped) as (keyof typeof planned.stats.skipped)[]) this.dipStats.skipped[k] += planned.stats.skipped[k];
        }
        // Floor caps on: no street dip fill under a reviewed deck (groundV2Caps.ts underFloorCap).
        if (this.floorCapList.length) fills = fills.filter(f => !underFloorCap(f.pts, this.floorCapList, f.half + DIP_PAD_M + DIP_BLEND_M));
        const drop = this.surface.floorDrop;
        if (drop) fills = fills.filter(f => !fillOnFloor(f, this.surface.relief, drop));
        for (const f of fills) { this.surface.addFill(f); if (f.of) { if (!f.id.endsWith(':verge')) this.dipStats.footways++; continue; } this.dipStats.dips++; this.dipStats.metres += (f.pts.length - 1) * DIP_STEP_M; if (f.culvert) this.dipStats.culverts++; for (const id of f.ways) this.dipWays.add(id); }
        this.dipStats.ways = this.dipWays.size;
      })();
      this.dipPlans.set(n, p);
    }
    return p;
  }

  /**
   * Plan the street dip fills of the ways in cell `n` whose dip starts in the cell, on the bare relief (no placing): a
   * pure function of the cell's OSM, the relief and the water, so every store and the offline stager agree.
   */
  async planDipsCell(n: string): Promise<{ fills: Fill[]; stats: DipStats }> {
    const osm = await this.osmCell(n);
    if (!osm?.ways.length) return { fills: [], stats: emptyDipStats() };
    // The relief over the cell and a fill's reach past it, plus the footways' stations beside it (planFootways).
    const [x0, y0, x1, y1] = this.cellRect(n), pad = 2 * DIP_MAX_M + 2 * DIP_FOOT_REACH_M + 10;
    const [, geos] = await Promise.all([this.ensureRelief([x0 - pad, y0 - pad, x1 + pad, y1 + pad]), Promise.all(GroundStore.neighbours(n).map(k => this.waterCell(k)))]);
    const dipWays = (o: OsmGroundExtract | null) => prepareWays(o?.ways ?? [], q => toLocal(q[0], q[1])).map(w => ({ id: w.id, points: w.points, half: w.section.halfWidth, tags: w.tags }));
    const ways = dipWays(osm);
    // The footways beside a culvert fill are searched over the 3×3 (one beside a fill at the cell's edge may lie only in the next cell's OSM).
    const context = new Map(ways.map(w => [w.id, w]));
    for (const o of await Promise.all(GroundStore.neighbours(n).filter(k => k !== n).map(k => this.osmCell(k)))) for (const w of dipWays(o)) if (!context.has(w.id)) context.set(w.id, w);
    const inCell = (q: Vec2) => q[0] >= x0 && q[0] < x1 && q[1] >= y0 && q[1] < y1;
    const wet = waterTest(geos.flatMap(g => g?.polygons ?? []), true);
    // Railway bridges and viaducts over the 3×3 (the street extract holds no railways): a dip one crosses is an underpass.
    // Rails off (no rail manifest), none are known: the stager plans with rails on.
    const over = (await Promise.all(GroundStore.neighbours(n).map(k => this.railCell(k).catch(() => [] as RailWay[])))).flat().filter(r => r.bridge).map(r => r.points);
    const { fills, stats } = planStreetDips(ways, this.plannerRelief ?? this.surface.relief, wet, [...context.values()], over);
    // A footway's fill goes with its culvert fill's cell.
    const kept = new Set(fills.filter(f => !f.of && inCell(f.pts[0])).map(f => f.id));
    return { fills: fills.filter(f => (f.of ? kept.has(f.of) : kept.has(f.id))), stats };
  }

  /** Deterministic cut plans: every plan's cuts by kind and way, with the plan's cell key. */
  private readonly cutPool = new Map<string, { cut: Cut; plan: string; on: boolean }[]>();
  /**
   * Place plan `plan`'s cuts. Where two plans cut the same way (kind and way id) and their boxes overlap, the cut of the
   * lower-keyed plan stands and the other is off the surface; the outcome is a function of the plans run, not their order.
   */
  private placeCuts(plan: string, cuts: readonly Cut[]): void {
    const touched = new Set<string>();
    for (const cut of cuts) {
      const k = `${cut.kind}:${cut.way}`;
      (this.cutPool.get(k) ?? this.cutPool.set(k, []).get(k)!).push({ cut, plan, on: false });
      touched.add(k);
    }
    const meets = (a: Cut, b: Cut) => a.bbox[0] <= b.bbox[2] && b.bbox[0] <= a.bbox[2] && a.bbox[1] <= b.bbox[3] && b.bbox[1] <= a.bbox[3];
    for (const k of touched) for (const e of this.cutPool.get(k)!) {
      const on = !this.cutPool.get(k)!.some(o => o !== e && o.plan < e.plan && meets(o.cut, e.cut));
      if (on === e.on) continue;
      e.on = on;
      if (on) { this.surface.addCut(e.cut); this.planTrace?.('cut', e.cut.id, e.plan); } else this.surface.removeCut(e.cut);
    }
  }

  /**
   * True where a measured deck (placed or not) or a flat footprint of these cells carries the point (within
   * WAY_DECK_CLEAR_M): a way deck or a way opening there would be a second bridge beside it.
   */
  private readonly claimProfiles = new Map<string, ReturnType<typeof decodeProfile>>();
  private claimedBy(around: readonly string[], withFlats = true): (x: number, y: number) => boolean {
    const flats = withFlats ? around.flatMap(k => this.flatDecks(k)) : [];
    // Every measured bridge around, placed or not (a deck is placed only near the cell being prepared).
    const quant = this.elevation.quantization.xy;
    // Decoded once per register id (lane hitch-aerial-ground: ~120 ms of decodes per aerial ride, every plan of every cell
    // decoding its 3x3's bridges again); read only here.
    const cache = groundSlicesOn() ? this.claimProfiles : null;
    const measuredProfiles = around.flatMap(k => this.measuredByCell.get(k) ?? []).map(b => {
      let p = cache?.get(b.id);
      if (!p) { p = decodeProfile(b, quant, this.toScene); cache?.set(b.id, p); }
      return p;
    });
    // Each footprint tested only near its box (claimRings.ts, lane hitch-aerial-ground): the same answer, a fraction of the walk.
    const nearFlat = nearRings(flats, WAY_DECK_CLEAR_M, groundSlicesOn());
    return (x: number, y: number) => measuredProfiles.some(p => {
      const [a0, b0, a1, b1] = p.bbox;
      if (x < a0 - 30 || x > a1 + 30 || y < b0 - 30 || y > b1 + 30) return false;
      let best = Infinity, at = 0;
      for (let i = 0; i + 1 < p.x.length; i++) { const dx = p.x[i + 1] - p.x[i], dy = p.y[i + 1] - p.y[i], t = Math.max(0, Math.min(1, ((x - p.x[i]) * dx + (y - p.y[i]) * dy) / (dx * dx + dy * dy || 1e-9))), d = Math.hypot(p.x[i] + dx * t - x, p.y[i] + dy * t - y); if (d < best) { best = d; at = i; } }
      const half = Math.max(p.halfWidth[at], ...(p.sides ?? []));
      return p.s[at] >= p.deck[0] - 1 && p.s[at] <= p.deck[1] + 1 && best <= half + WAY_DECK_CLEAR_M;
    })
      || nearFlat(x, y);
  }

  /** Water found beside each edge of an OSM bridge way's opening, by deck id (wayDecks.ts capDeckSides). */
  private wayOpeningSides = new Map<string, [number, number]>();
  /** The same by the cell whose water was opened, for its published plan. */
  private readonly openingSidesOf = new Map<string, [string, [number, number]][]>();
  /** OSM bridge ways given a deck (wayDecks.ts), by way id. */
  private wayDeckIds = new Set<number>();
  /**
   * Decks for the OSM bridge ways of this cell and its neighbours that no measured deck or flat footprint carries
   * (wayDecks.ts, user 2026-10-16: the Jan Evertsenstraat over the Erasmusgracht drew no bridge). Each is placed once,
   * owned by the cell of its first point, when its box lies within this cell's relief pad.
   */
  /** Deterministic way decks: bridge way ids whose component has been planned. */
  private wayDeckDone = new Set<number>();
  /** Ids of the way decks on the surface: two cells' published plans both hold a deck between them. */
  private readonly wayDecksPlaced = new Set<string>();
  /**
   * Deterministic way decks: the bridge ways of this plan's box (`box`) and those owned by its cell (`cell`), widened to everything they may join or group
   * with (a chain end or a group within WAY_DECK_LINK_M, transitively, over the 3×3's bridge ways), less components an
   * earlier plan did, in id order. A component's decks then come out the same whichever cell plans it.
   */
  private wayDeckComponents(osms: readonly (OsmGroundExtract | null)[], box: Rect, cell: Rect, extra: readonly WayDeckInput[] = []): WayDeckInput[] {
    const all = [...bridgeWayInputs(osms, () => false, [-Infinity, -Infinity, Infinity, Infinity]), ...extra].sort((a, b) => a.id - b.id);
    const boxes = all.map(w => [Math.min(...w.points.map(q => q[0])), Math.min(...w.points.map(q => q[1])), Math.max(...w.points.map(q => q[0])), Math.max(...w.points.map(q => q[1]))] as Rect);
    const L = WAY_DECK_LINK_M, linked = (i: number, j: number) => boxes[i][0] - L <= boxes[j][2] && boxes[j][0] - L <= boxes[i][2] && boxes[i][1] - L <= boxes[j][3] && boxes[j][1] - L <= boxes[i][3];
    const comp = all.map((_, i) => i), root = (i: number): number => comp[i] === i ? i : (comp[i] = root(comp[i]));
    for (let i = 0; i < all.length; i++) for (let j = i + 1; j < all.length; j++) if (linked(i, j)) { const a = root(i), b = root(j); if (a !== b) comp[Math.max(a, b)] = Math.min(a, b); }
    // In the box, or owned here (its first point in this cell: the deck is this cell's to draw, wherever the way runs).
    const inBox = (i: number) => (boxes[i][0] >= box[0] && boxes[i][2] <= box[2] && boxes[i][1] >= box[1] && boxes[i][3] <= box[3])
      || (all[i].points[0][0] >= cell[0] && all[i].points[0][0] < cell[2] && all[i].points[0][1] >= cell[1] && all[i].points[0][1] < cell[3]);
    const wanted = new Set<number>();
    for (let i = 0; i < all.length; i++) if (inBox(i)) wanted.add(root(i));
    const out = all.filter((w, i) => wanted.has(root(i)) && !all.some((q, j) => root(j) === root(i) && this.wayDeckDone.has(q.id)));
    for (const w of out) this.wayDeckDone.add(w.id);
    return out;
  }

  private async placeWayDecks(key: string): Promise<void> {
    const around = GroundStore.neighbours(key), ready = (await this.readyPlan(key))?.wayDecks;
    if (ready) {
      await Promise.all(around.map(k => this.waterCell(k))); // the page asks where water lies (wetAt, waterZ)
      await this.planning(async () => {
        this.addWayDecks(key, ready.profiles.filter(p => !this.wayDecksPlaced.has(p.id)));
        for (const id of ready.done) this.wayDeckDone.add(id);
        for (const id of ready.ways) this.wayDeckIds.add(id);
        for (const id of ready.stack) this.stackDecksDone.add(id);
      });
      return;
    }
    const [osms, waters] = await Promise.all([Promise.all(around.map(k => this.osmCell(k))), Promise.all(around.map(k => this.waterCell(k)))]);
    await this.planning(async () => { this.addWayDecks(key, await this.planWayDecks(key, around, osms, waters)); pageFrameBudget()?.close('waydecks-add'); });
  }
  /** Places way decks on the surface, with the cell each starts in. */
  private addWayDecks(key: string, profiles: readonly DeckProfile[]): void {
    for (const profile of profiles) {
      this.wayDecksPlaced.add(profile.id);
      const first = measuredStart(profile), owner = this.cellAt(profile.x[first], profile.y[first]);
      (this.decksByCell.get(owner) ?? this.decksByCell.set(owner, []).get(owner)!).push(this.surface.addDeck(profile, this.deckGround));
      this.planTrace?.('deck', profile.id, key);
    }
  }

  private async planWayDecks(key: string, around: string[], osms: (OsmGroundExtract | null)[], waters: (WaterGeometry | null)[]): Promise<DeckProfile[]> {
    const t0 = performance.now(), wait = { ms: 0 };
    try { return await this.planWayDecksTimed(key, around, osms, waters, wait); } finally { this.told('waydecks', key, t0, wait.ms); }
  }
  private async planWayDecksTimed(key: string, around: string[], osms: (OsmGroundExtract | null)[], waters: (WaterGeometry | null)[], wait: { ms: number }): Promise<DeckProfile[]> {
    const [x0, y0, x1, y1] = this.cellRect(key), pad = CELL_RELIEF_PAD_M - 50;
    await yieldToFrame('waydecks-in'); // the cells' JSON decode above and the deck grouping below are separate tasks
    // Each step below is short; a task ends every PACE_BUDGET_MS (the grouping, the road index and the edge search
    // ran as one 60-120 ms task while riding, #129). Same steps in the same order as one task.
    const pace = pacer(this.options.paceMs, 'waydecks');
    // Each polygon with its box: a station tests only the polygons around it.
    const wet = waterTest(waters.flatMap(w => w?.polygons ?? []), this.options.planShare !== false);
    const claimed = this.claimedBy(around);
    const wayEnds = this.options.wayEnds !== false;
    // Registered road decks (full register with `dryWayDecks: 'registered'`, or decks over lowered `underRailFloors`
    // in default mode): untagged road ways that may lie on a deck join the components; carriedVerdict judges them below.
    const carryIn = this.bridgeGapsOn && this.registeredDecks.length ? carriedWayInputs(osms, this.registeredDecks, id => !this.det && this.wayDeckIds.has(id), this.det ? [-Infinity, -Infinity, Infinity, Infinity] : [x0 - pad, y0 - pad, x1 + pad, y1 + pad]) : [];
    const carryIds = new Set(carryIn.map(w => w.id));
    const planned = this.det ? this.wayDeckComponents(osms, [x0 - pad, y0 - pad, x1 + pad, y1 + pad], [x0, y0, x1, y1], carryIn) : [...bridgeWayInputs(osms, id => this.wayDeckIds.has(id), [x0 - pad, y0 - pad, x1 + pad, y1 + pad]), ...carryIn];
    const carryWays = carryIds.size ? planned.filter(w => carryIds.has(w.id)) as CarriedWayInput[] : [];
    const rawWays = carryIds.size ? planned.filter(w => !carryIds.has(w.id)) : planned;
    const ways = wayEnds ? rawWays.filter(w => !isDryOverpassReplaced(`OSM${w.id}`)) : rawWays;
    pageFrameBudget()?.close('waydecks-setup');
    // A component may reach past this cell's relief pad: its relief too, so the answer does not depend on what else is loaded.
    if (this.det && ways.length) {
      const r = WAY_DECK_LINK_M + ROAD_EDGE_REACH_MAX_M + 10;
      await this.waited(this.ensureRelief([Math.min(...ways.flatMap(w => w.points.map(q => q[0]))) - r, Math.min(...ways.flatMap(w => w.points.map(q => q[1]))) - r, Math.max(...ways.flatMap(w => w.points.map(q => q[0]))) + r, Math.max(...ways.flatMap(w => w.points.map(q => q[1]))) + r]), wait);
    }
    // The carried candidates' approaches (CARRIED_PROBE_M past the rings) and their decks' ends read the relief too.
    if (carryWays.length) {
      const r = CARRIED_PROBE_M[1] + APPROACH_M + 10, b = carryWays.flatMap(w => w.points);
      await this.waited(this.ensureRelief([Math.min(...b.map(q => q[0])) - r, Math.min(...b.map(q => q[1])) - r, Math.max(...b.map(q => q[0])) + r, Math.max(...b.map(q => q[1])) + r]), wait);
    }
    // Consecutive pieces of one bridge join first (wayDecks.ts joinChains).
    const joined = this.options.wayDeckChains === false ? { ways, members: new Map(ways.map(w => [w.id, [w.id]])) } : joinChains(ways, loadSliceOn('ground')), chained = joined.ways, ground = this.options.wayDeckHoles === false ? undefined : this.deckGround;
    pageFrameBudget()?.close('waydecks-chains');
    await pace();
    const crossings: ReturnType<typeof wayDeckCrossing>[] = [];
    // wayEnds: holes from the way's end nodes; a claim by a flat footprint alone may take an overFlat deck (hard: the measured decks' claim).
    const hard = wayEnds ? this.claimedBy(around, false) : undefined;
    const climb = this.options.bankClimb !== false ? { hole: this.options.holeClimb !== false, bank: true, ...(wayEnds ? { ends: true, hard } : {}) } : this.options.holeClimb !== false;
    for (const w of chained) { crossings.push(wayDeckCrossing(w, wet, claimed, ground, climb)); pageFrameBudget()?.close('waydecks-crossing'); await pace(); }
    const { profiles, covered } = groupWayDecks(crossings, wet, ground, climb), dry = new Set<DeckProfile>();
    pageFrameBudget()?.close('waydecks-group');
    // wayEnds: a deck under a flat footprint's sag lifts the surface at the footprint's width (wayDecks.ts WAY_END_DIP_M),
    // so the footprint's top and kit, drawn on that surface, stand level across it.
    if (profiles.some(p => p.overFlat)) {
      const flats = around.flatMap(k => this.flatDecks(k)), inFlat = (x: number, y: number) => flats.some(r => pointInRing(r, x, y));
      for (const p of profiles) {
        if (!p.overFlat) continue;
        if (p.light) { fitLightDeck(p, inFlat); continue; }
        const hw = Math.max(...p.halfWidth), e = deckEdgeSides(p, inFlat, hw + OVER_FLAT_REACH_M);
        if (e[0] !== undefined || e[1] !== undefined) setDeckSides(p, [Math.max(hw, e[0] ?? hw), Math.max(hw, e[1] ?? hw)]);
      }
    }
    // `dryWayDecks: 'registered'` (registeredDecks.ts): the joined bridge ways with no deck yet that cross a reviewed
    // record's road deck over land, at the record's levels. Their width is the way's (the survey's edges widen it below).
    // Before the rail dry decks: a registered way is the record's, not an inferred deck over the track under it.
    const registeredIds = new Set<number>();
    if (this.bridgeGapsOn && this.registeredDecks.length) {
      const decks = this.registeredDecks, done = new Set(covered);
      const near = (p: DeckProfile, x: number, y: number) => {
        const [a0, b0, a1, b1] = p.bbox;
        if (x < a0 || x > a1 || y < b0 || y > b1) return false;
        const span = claimSpan(p);
        for (let i = 0; i < p.x.length; i++) if (p.s[i] >= span[0] && p.s[i] <= span[1] && Math.hypot(p.x[i] - x, p.y[i] - y) <= p.halfWidth[i]) return true;
        return false;
      };
      const wetRegistered = (x: number, y: number) => wet(x, y);
      for (let i = 0; i < chained.length; i++) {
        const w = chained[i];
        if (!nearRegistered(decks, w.points)) continue;
        // Another deck's carriageway (a measured deck, a flat footprint, a deck planned above) keeps the way off.
        const taken = (x: number, y: number) => claimed(x, y) || wetRegistered(x, y) || profiles.some(q => !q.registered && near(q, x, y));
        if (crossings[i].p || done.has(w.id)) {
          // A chain whose water span has its way deck (a canal bridge running on over the quay road onto a land span: the
          // Kraaienplein over the Buiksloterweg, the A10's Jan Evertsenstraat ramps past the Erasmusgracht): the chain's
          // stretches inside a record's road deck, cut out as a carried way's are, get the registered deck; the water
          // deck trims their ends (`trim`), and one over the stretch itself keeps it off. Before (lane viaduct-draw
          // 2026-12-17) the whole chain was skipped and the land span drew at the floor cap.
          // The water decks (this chain's and its bundle's) do not keep the land span off, and each one's span is cut
          // back to end where the registered deck's begins.
          // The water under the stretch (a ditch between two records' rings) is the deck's to span (`alsoOn`).
          const takenDry = (x: number, y: number) => claimed(x, y) || profiles.some(q => !q.registered && !q.water && near(q, x, y));
          const stretches = carriedStretches({ id: w.id, points: w.points, bridge: true, tunnel: false, layer: 0 }, decks, this.deckGround);
          // A short water span (its deck the chain's own, by id) is the record's structure
          // crossing a ditch or a canal at the deck's level (the A10 West slips 75919465 and 75919474 over the ditch
          // beside the Jan Evertsenstraat): the registered deck takes the whole chain, the water deck goes.
          const k = crossings[i].p ? profiles.findIndex(q => !q.registered && q.id === `OSM${w.id}`) : -1, wp = k >= 0 ? profiles[k] : null;
          const carriedBy = stretches.find(v => v.carried)?.record, rec = carriedBy ? decks.find(d => d.id === carriedBy) : undefined;
          if (k >= 0 && wp!.water && rec && (wp!.water[1] - wp!.water[0] <= REGISTERED_WATER_MAX_M || waterDeckUnder(wp!, rec, this.deckGround))) {
            const p = registeredDeckProfile(w, decks, this.deckGround, (x, y) => claimed(x, y) || profiles.some(q => q !== wp && !q.registered && near(q, x, y)), { trim: true, alsoOn: wetRegistered });
            if (p) { profiles.splice(k, 1); profiles.push(p); dry.add(p); for (const id of joined.members.get(w.id) ?? [w.id]) registeredIds.add(id); await pace('waydecks-registered'); continue; }
          }
          for (const v of stretches) {
            if (!v.carried || !v.run) continue;
            const points = slicePolyline(w.points, v.run[0], v.run[1]);
            if (points.length < 2) continue;
            const p = registeredDeckProfile({ ...w, points }, decks, this.deckGround, takenDry, { trim: true, idSuffix: `-r${Math.round(v.run[0])}`, alsoOn: wetRegistered });
            if (!p) continue;
            profiles.push(p); dry.add(p);
            for (const q of profiles) if (!q.registered && q.water) cutWaterDeckAt(q, (x, y) => near(p, x, y));
          }
          await pace('waydecks-registered');
          continue;
        }
        const p = registeredDeckProfile(w, decks, this.deckGround, taken, { trim: true });
        if (p) { profiles.push(p); dry.add(p); for (const id of joined.members.get(w.id) ?? [w.id]) registeredIds.add(id); }
        await pace('waydecks-registered');
      }
      // Then the ways the deck carries without the bridge tag (registeredDecks.ts carriedVerdict), each cut to its
      // stretch inside the rings, in id order; a tagged deck already there trims its ends.
      for (const w of carryWays) {
        // The slice holds one stretch (the next is more than CARRIED_GAP_M away, past the slice's margin).
        const v = carriedStretches({ id: w.osmId, points: w.points, bridge: false, tunnel: w.tunnel, layer: w.layer }, decks, this.deckGround)[0];
        const points = v?.carried && v.run ? slicePolyline(w.points, v.run[0], v.run[1]) : [];
        if (points.length >= 2) {
          const taken = (x: number, y: number) => claimed(x, y) || wetRegistered(x, y) || profiles.some(q => !q.registered && near(q, x, y));
          const p = registeredDeckProfile({ id: w.osmId, name: w.name, points, halfWidth: w.halfWidth }, decks, this.deckGround, taken, { trim: true, ...(w.k ? { idSuffix: `-${w.k}` } : {}) });
          if (p) { profiles.push(p); dry.add(p); registeredIds.add(w.id); }
        }
        await pace('waydecks-registered');
      }
    }
    // bridgeGaps step 3 (issue #178): bridge ways over land the survey draws as a deck with no road under it.
    // With step 3 off, only the bridge ways over a railway track (wayDecks.ts crossesTrack, lane rails-uncover): `railDecks`.
    const allDry = this.options.dryWayDecks === true, railDry = !allDry && this.options.railDecks !== false && this.options.rails !== false;
    let dryTracks: Vec2[][] = [];
    if (this.bridgeGapsOn && (allDry || railDry)) {
      // Piece by piece (not the joined chains): a bus station's platform ways chain into one long line that bends.
      const done = new Set(covered), open = new Set(chained.flatMap((w, i) => crossings[i].p || done.has(w.id) ? [] : joined.members.get(w.id) ?? [w.id]).filter(id => !registeredIds.has(id)));
      let rest = ways.filter(w => open.has(w.id)), tracks: Vec2[][] = [];
      if (railDry && rest.length) {
        tracks = (await this.waited(Promise.all(around.map(k => this.railCell(k).catch(() => [] as RailWay[]))), wait)).flat().filter(t => !t.bridge).map(t => t.points);
        dryTracks = tracks;
        rest = tracks.length ? rest.filter(w => crossesTrack(w.points, tracks)) : [];
      }
      if (rest.length) {
        const pad = Math.max(...rest.map(w => w.halfWidth)) + 12;
        const box: Rect = [Math.min(...rest.flatMap(w => w.points.map(q => q[0]))) - pad, Math.min(...rest.flatMap(w => w.points.map(q => q[1]))) - pad, Math.max(...rest.flatMap(w => w.points.map(q => q[0]))) + pad, Math.max(...rest.flatMap(w => w.points.map(q => q[1]))) + pad];
        const idx = await RoadIndex.paced([null, ...await this.waited(Promise.all(around.map(k => this.roadCell(k))), wait)], box, () => pace('waydecks-index'), groundSlicesOn());
        const roadBelow = (x: number, y: number) => idx.onGround(x, y, DRY_DECK_BLOCKERS);
        const dryAt = (x: number, y: number) => !wet(x, y) && idx.onDeck(x, y) && !roadBelow(x, y);
        // On another deck's carriageway (no clearance: a bus station's platform lanes run side by side on one structure).
        const near = (p: DeckProfile, x: number, y: number) => {
          const [a0, b0, a1, b1] = p.bbox;
          if (x < a0 || x > a1 || y < b0 || y > b1) return false;
          const span = claimSpan(p);
        for (let i = 0; i < p.x.length; i++) if (p.s[i] >= span[0] && p.s[i] <= span[1] && Math.hypot(p.x[i] - x, p.y[i] - y) <= p.halfWidth[i]) return true;
          return false;
        };
        for (const w of rest) {
          // A claimed end (the deck of the lane it merges into) trims the run; a claim inside it keeps the way off.
          const taken = (x: number, y: number) => claimed(x, y) || profiles.some(q => near(q, x, y));
          const p = dryWayDeckProfile(w, (x, y) => dryAt(x, y) && !taken(x, y), taken);
          // A rail deck's end still on the survey's deck polygon lies mid-structure, over the DTM's void (voidEnds).
          // It holds its other end's level over the tracks it passes (voidHold), and runs down toward the void end past them.
          if (p && railDry && this.options.voidEnds !== false) {
            const n = p.x.length - 1, v: [boolean, boolean] = [idx.onDeck(p.x[0], p.y[0]), idx.onDeck(p.x[n], p.y[n])];
            if (v[0] !== v[1]) { p.voidEnds = v; const h = trackHoldStation(p, tracks, v[0]); if (h !== null) p.voidHold = h; }
          }
          if (p && dryDeckGrade(p, this.deckGround) <= DRY_DECK_MAX_GRADE) { if (railDry) runOverEndHoles(p, this.deckGround); profiles.push(p); dry.add(p); }
          await pace('waydecks-dry');
        }
        // Only now (the loop above reads the earlier decks' half-widths as their carriageways): the survey sets the width.
        for (const p of dry) if (!p.registered) narrowDryDeck(p);
        // Pieces of one structure whose void ends meet stand level there (DeckProfile.voidJoinZ).
        if (railDry && this.options.voidEnds !== false) joinVoidEnds([...dry], this.deckGround);
      }
    }
    // Bridge ways over a street that nothing else carries (stackDecks.ts): their own measured levels.
    if (this.bridgeGapsOn && this.stackDecksOn) {
      const low = this.stackDecksLow ??= new Set((this.options.stackDeckData ?? STACK_DECKS).drop);
      for (let i = profiles.length - 1; i >= 0; i--) if (low.has(profiles[i].id)) profiles.splice(i, 1);
      const datum = this.relief.sceneDatumNAP, rect = this.cellRect(key), past = raisedPast(this.options.roads === true ? await this.waited(this.roadCell(key), wait) : null, rect);
      for (const d of this.stackDeckList ??= placeStackDecks(this.options.stackDeckData ?? STACK_DECKS, p => toLocal(p[0], p[1]), datum, this.stackEnds, this.stackEnds.length ? DECK_SIDES : [])) {
        if (this.stackDecksDone.has(d.id) || !reachesPiece(d.box, rect, past)) continue;
        this.stackDecksDone.add(d.id);
        await this.waited(this.ensureRelief([d.box[0] - 20, d.box[1] - 20, d.box[2] + 20, d.box[3] + 20]), wait);
        const p = stackDeckProfile(d, this.deckGround);
        if (p) { profiles.push(p); dry.add(p); }
        await pace('waydecks-stack');
      }
    }
    for (const w of ways) { this.wayDeckIds.add(w.id); this.planTrace?.('wayDeck', String(w.id), key); }
    for (const w of carryWays) this.wayDeckIds.add(w.id);
    // roads-v1: the parapets stand at the road surfaces' outer edges (carriageway, cycle path, footway), not the way's drawn half-width (wayDecks.ts roadEdgeSides).
    if (profiles.length && this.options.roads === true && this.options.wayDeckCarriage !== false) {
      const cells = await this.waited(Promise.all(around.map(k => this.roadCell(k))), wait);
      await yieldToFrame('waydecks-roads-in');
      // Only the road polygons the edge search can reach (the profiles' boxes, padded by the widest reach): the full
      // 3×3 earcut was the largest main-thread task while riding (#129, 50-90 ms). A null first cell, because
      // SurfaceIndex keeps every polygon of its first cell.
      const reach = Math.max(...profiles.map(p => Math.max(...p.halfWidth))) + ROAD_EDGE_REACH_MAX_M + 2;
      const within: Rect = [
        Math.min(...profiles.map(p => p.bbox[0])) - reach, Math.min(...profiles.map(p => p.bbox[1])) - reach,
        Math.max(...profiles.map(p => p.bbox[2])) + reach, Math.max(...profiles.map(p => p.bbox[3])) + reach,
      ];
      const index = await RoadIndex.paced([null, ...cells], within, () => pace('waydecks-index'), groundSlicesOn());
      await yieldToFrame('waydecks-road-index');
      const onRoad = (x: number, y: number) => index.classAt(x, y, true) !== null;
      for (const profile of profiles) {
        if (dry.has(profile) || profile.overFlat) continue; // the survey's deck polygon (a flat footprint) sets a dry (overFlat) deck's width, not the road surfaces beside it
        const sides = roadEdgeSides(profile, onRoad);
        await pace('waydecks-roadedges');
        if (!sides) continue;
        profile.sides = sides;
        const r = Math.max(0, Math.max(...sides) - Math.max(...profile.halfWidth));
        profile.bbox = [profile.bbox[0] - r, profile.bbox[1] - r, profile.bbox[2] + r, profile.bbox[3] + r];
      }
    }
    // Over water opened under the way (withOpenings), the deck stops where the water beside the bridge begins: a bundle's
    // half-width or the road edges can reach past it (the De Clercqstraat's four ways, 41 m, over a 30 m bridge).
    let deckIndex: RoadIndex | null = null;
    // Only the polygons deckEdgeSides can probe: each opened profile's box padded by its reach (onDeck asks which
    // polygons contain a point, so the rest cannot answer). The full 3x3 earcut was a 100+ ms task while riding (#129).
    let deckWithin: Rect | null = null;
    for (const profile of profiles) {
      const open = this.wayOpeningSides.get(profile.id);
      if (!open) continue;
      const r = Math.max(...profile.halfWidth, ...open) + ROAD_EDGE_REACH_MAX_M + 2, b = profile.bbox;
      deckWithin = deckWithin
        ? [Math.min(deckWithin[0], b[0] - r), Math.min(deckWithin[1], b[1] - r), Math.max(deckWithin[2], b[2] + r), Math.max(deckWithin[3], b[3] + r)]
        : [b[0] - r, b[1] - r, b[2] + r, b[3] + r];
    }
    for (const profile of profiles) {
      const open = this.wayOpeningSides.get(profile.id);
      if (!open) continue;
      // The survey's deck-level polygons outline the bridge (wayDecks.ts deckEdgeSides); the opening's water is the cap.
      if (this.options.roads === true) {
        if (!deckIndex) { deckIndex = await RoadIndex.paced([null, ...await this.waited(Promise.all(around.map(k => this.roadCell(k))), wait)], deckWithin ?? undefined, () => pace('waydecks-index'), groundSlicesOn()); await yieldToFrame('waydecks-deck-index'); }
        const idx = deckIndex, e = deckEdgeSides(profile, (x, y) => idx.onDeck(x, y), Math.max(...profile.halfWidth, ...open) + ROAD_EDGE_REACH_MAX_M);
        if (e[0] !== undefined || e[1] !== undefined) setDeckSides(profile, [e[0] ?? open[0], e[1] ?? open[1]]);
        else capDeckSides(profile, open);
      } else capDeckSides(profile, open);
      await pace('waydecks-openings');
    }
    // One width per deck side (bridgeGaps): the way decks too reach the survey's deck-level edges.
    if (profiles.length && this.bridgeGapsOn) {
      const reach = Math.max(...profiles.map(p => Math.max(...p.halfWidth, ...(p.sides ?? []), dry.has(p) ? DRY_EDGE_M : 0, p.registered ? Math.max(...p.halfWidth) + END_LIFT_REACH_M : 0))) + 4;
      const within: Rect = [Math.min(...profiles.map(p => p.bbox[0])) - reach, Math.min(...profiles.map(p => p.bbox[1])) - reach, Math.max(...profiles.map(p => p.bbox[2])) + reach, Math.max(...profiles.map(p => p.bbox[3])) + reach];
      const idx = await RoadIndex.paced([null, ...await this.waited(Promise.all(around.map(k => this.roadCell(k))), wait)], within, () => pace('waydecks-index'), groundSlicesOn());
      // holeCarry's crossers: the ground-level streets and tracks (not bridges) that may pass under a deck's hole range,
      // with their boxes; built only when a deck has a hole range.
      // Converted only where a deck's box meets them (crossLines.ts, lane hitch-aerial-ground); the same lines in the same order.
      let crossLines: ((box: readonly number[]) => Vec2[][]) | null = null;
      const crossersIn = (box: readonly number[]): Vec2[][] => {
        crossLines ??= crossersFinder(osms.flatMap(o => o?.ways ?? []).filter(w => (w.tags.highway || w.tags.railway) && !(w.tags.bridge && w.tags.bridge !== 'no')), toLocal, groundSlicesOn());
        return crossLines(box);
      };
      let passStreets: ((box: readonly number[]) => Vec2[][]) | null = null;
      const passCrossersIn = (box: readonly number[]): Vec2[][] => {
        passStreets ??= crossersFinder(osms.flatMap(o => o?.ways ?? []).filter(w => w.tags.highway && !(w.tags.bridge && w.tags.bridge !== 'no') && !(w.tags.tunnel && w.tags.tunnel !== 'no')), toLocal, groundSlicesOn());
        return dryTracks.length ? [...passStreets(box), ...dryTracks] : passStreets(box);
      };
      // Streets for cars at ground level: where one passes under a measured deck's end, that carriageway is not the deck's own.
      let carStreets: ((box: readonly number[]) => Vec2[][]) | null = null;
      const carStreetsIn = (box: readonly number[]): Vec2[][] => (carStreets ??= crossersFinder(osms.flatMap(o => o?.ways ?? []).filter(w => w.tags.highway && !LIGHT_HIGHWAY.has(w.tags.highway) && !(w.tags.bridge && w.tags.bridge !== 'no') && !(w.tags.tunnel && w.tags.tunnel !== 'no')), toLocal, groundSlicesOn()))(box);
      const stepSurvey = loadSliceOn('ground') && pageFrameBudget() !== null;
      for (const profile of profiles) {
        // A dry way deck's edge also stops halfway to the next dry way deck (the bus station's lanes share one structure:
        // each takes its own half of the survey polygon, so the pieces meet edge to edge instead of overlapping).
        const others = dry.has(profile) ? [...dry].filter(q => q !== profile) : [];
        const nearer = (x: number, y: number) => {
          if (!others.length) return false;
          const own = stationDistance(profile, x, y);
          return others.some(q => stationDistance(q, x, y) < own);
        };
        const onDeck = (x: number, y: number) => idx.onDeck(x, y), offDeck = (x: number, y: number) => (idx.onGround(x, y) && !idx.onDeck(x, y)) || nearer(x, y);
        if (dry.has(profile) && profile.registered && !this.byRegister(profile)) narrowOnSurvey(profile, onDeck);
        let edges: ReturnType<typeof surveyDeckEdges>;
        if (stepSurvey) {
          // `?loadSlice` ground: station by station under the pacer (a long deck's walk was one 20-27 ms slice).
          const steps = surveyDeckEdgesSteps(profile, onDeck, offDeck, dry.has(profile) ? DRY_EDGE_M : 0, this.options.medianEdges !== false);
          for (let r = steps.next(); ; r = steps.next()) { if (r.done) { edges = r.value; break; } await pace('waydecks-survey'); }
        } else edges = surveyDeckEdges(profile, onDeck, offDeck, dry.has(profile) ? DRY_EDGE_M : 0, this.options.medianEdges !== false);
        if (edges && profile.heldEnds) edges = squareEnds(profile, edges, onDeck);
        if (edges) { profile.edges = edges; profile.bbox = edgesBox(profile, edges); }
        if (dry.has(profile) && profile.registered && !this.byRegister(profile)) {
          // Up to another deck's half, but not one along the same line (a carriageway mapped twice: Ringweg-Zuid 7381715 and 495529526).
          const taken = (x: number, y: number) => { const own = stationDistance(profile, x, y) - 1; return others.some(q => stationDistance(q, x, y) < own); };
          const sides = approachSides(profile, onDeck, (x, y) => END_LIFT_CLASSES.has(idx.classAt(x, y) ?? ''), taken);
          if (sides) { profile.edges = sides.edges; profile.caps = sides.caps; profile.bbox = edgesBox(profile, sides.edges); }
        }
        if (stepSurvey) await pace('waydecks-survey-edges');
        // Where a dry way deck stands over ground with a crossing street or railway track beneath it, mark those stretches
        // `under` after surveyDeckEdges and joinVoidEnds so widened edges and joined void ends are included (station RAI,
        // Ringweg-West/Oost, Klimopbrug, Sloterdijk, Johan van Hasseltweg).
        const addUnder = (ranges: readonly [number, number][]) => {
          if (!ranges.length) return;
          const all = [...(profile.under ?? []), ...ranges].sort((a, b) => a[0] - b[0]);
          const merged: [number, number][] = [];
          for (const [a, b] of all) { const prev = merged[merged.length - 1]; if (prev && a <= prev[1]) prev[1] = Math.max(prev[1], b); else merged.push([a, b]); }
          profile.under = merged;
        };
        let bankOpen = false;
        if (dry.has(profile) && !this.byRegister(profile)) {
          addUnder(passesUnder(profile, this.deckGround, (x, y) => idx.onDeck(x, y) && idx.onGround(x, y), deckLines(profile).flatMap(l => holeCrossStations(l, passCrossersIn(profile.bbox))), (profile.registered || (this.registeredOn && PASS_NO_EXTEND.has(profile.id))) ? PASS_CLEAR_M : undefined));
        } else if (!dry.has(profile) && profile.banks?.length) {
          // A way-deck's bank-climb stretch can still clear a crossing street or cycle path (Saskia van Uijlenburgkade
          // cycleway w667342070 under OSM7382981 at s=21.9, 3.5 m below the deck): mark those high-clearance stretches under.
          // Only on a bank a street really crosses (wayDecks.ts bankPasses): the other bank is the deck's own approach.
          const crossS = deckLines(profile).flatMap(l => holeCrossStations(l, passCrossersIn(profile.bbox)));
          const passes = passesUnder(profile, this.deckGround, (x, y) => idx.onDeck(x, y) && idx.onGround(x, y), crossS, PASS_CLEAR_M);
          // And on a bank whose ground a street's floor let down: the pass reaches it because the floor does, and lifting the road
          // there again drew its pavement through the carriageway (Ringweg-Oost 1485097481, 52.33486,4.93616: 4 m of floor).
          const sunk = (i: number) => (this.surface.floorDrop?.(profile.x[i], profile.y[i]) ?? 0) > FLOOR_LET_DOWN_M;
          const open = bankPasses(passes, profile.banks, crossS, (lo, hi) => profile.s.some((v, i) => v >= lo && v <= hi && sunk(i)));
          bankOpen = open.length > 0;
          addUnder(open);
        }
        // wayEnds: hole windows where a street crosses under the deck's way-end stretches (wayDecks.ts wayEndWindows).
        // On an overFlat deck (e.g. Haarlemmer Houttuinen 7376117 over BRU0095), the dry way-end stretches are under
        // so h=0 ground polygons (parking, footways, frontage roads) beneath or beside the viaduct stay on the ground
        // instead of climbing to the deck; holeCarry keeps the approach road lifted at the ends.
        if (profile.wayEnds) {
          // A registered deck (registeredDecks.ts) is under over its whole stretch too (lane viaduct-draw 2026-12-17): the
          // survey's ground polygons inside the record's rings are the streets, paths and verges under it at the floor
          // cap's level. Hole windows around the streets crossing alone left the ground polygons between them lifted onto
          // the deck: the street under drawn at the deck's level (clearance 0), a ground polygon 0.1 m over the deck-level
          // one (end steps). holeCarry below keeps the deck's own approach road lifted where the survey carries it on.
          // Only with a measured street level (heights.streetUnder): without one there is no cap to lay that ground at,
          // and the whole-stretch hole only doubled the carried road on its deck top (A10 Coen junction, its levels held:
          // asphalt/deckTop z-fight 36 m2, edge faults 381 → 423); the windows stay.
          // A light bridge's end stretch (wayDecks.ts LIGHT_DIP_M) is the path itself: nothing passes under it.
          if ((profile.overFlat && !profile.light) || (profile.registered && this.registeredDecks.some(d => d.id === profile.registered && d.streetZ !== undefined))) addUnder(profile.wayEnds);
          else addUnder(wayEndWindows(profile.wayEnds, holeCrossStations(profile, crossersIn(profile.bbox))));
        }
        if (stepSurvey) await pace('waydecks-survey-ends');
        // A registered deck's hole range is its way-end stretch: holeCarry reads it from the stretch's ends, not the span's.
        // Deck ends (registeredDecks.ts endLiftEdges): the lift reaches across the survey beside a registered deck's approaches.
        if (profile.registered && this.options.deckEndLift !== false && this.registeredDecks.some(d => d.id === profile.registered && endLiftFor(d))) {
          const ride = endLiftEdges(profile, (x, y) => END_LIFT_CLASSES.has(idx.classAt(x, y) ?? ''), this.deckGround, (x, y) => !!registeredDeckAt(this.registeredDecks, x, y), (x, y) => !!registeredDeckAt(this.railRings, x, y) || profiles.some(q => q !== profile && !!q.registered && stationDistance(q, x, y) <= Math.max(...q.halfWidth)));
          if (ride) { profile.rideEdges = ride; const b = edgesBox(profile, ride); profile.bbox = [Math.min(profile.bbox[0], b[0]), Math.min(profile.bbox[1], b[1]), Math.max(profile.bbox[2], b[2]), Math.max(profile.bbox[3], b[3])]; }
        }
        const seam = seamEdges(profile); if (seam) { profile.rideEdges = seam; const b = edgesBox(profile, seam); profile.bbox = [Math.min(profile.bbox[0], b[0]), Math.min(profile.bbox[1], b[1]), Math.max(profile.bbox[2], b[2]), Math.max(profile.bbox[3], b[3])]; }
        if (profile.heldEnds) {
          // The road itself, not a path below: a path only where the ground lies at the deck's level already.
          const last = profile.s.length - 1, g0 = this.deckGround(profile.x[0], profile.y[0]), g1 = this.deckGround(profile.x[last], profile.y[last]), top = (i: number) => g0 + (g1 - g0) * profile.s[i] / (profile.s[last] || 1) + profile.h[i];
          const streets = holeCrossStations(profile, carStreetsIn(profile.bbox)), onEndRoad = (x: number, y: number, i: number): boolean => { if (!idx.onGround(x, y) || streets.some(v => Math.abs(v - profile.s[i]) < HOLE_CARRY_CROSS_M)) return false; const c = idx.classAt(x, y) ?? ''; if (c && ((profile.landing?.[0] ?? 0) > profile.s[i] || profile.s[last] - (profile.landing?.[1] ?? 0) < profile.s[i])) return true; return c === 'carriage' || c === 'berm' || top(i) - this.deckGround(x, y) < (c === 'verge' ? 0.5 : 1.5); },
            // The bridge's own pavement hangs on into the hole at a slanted end and is no path below: a footway that runs up to the line, too low to walk under (52.405857, 4.922182), or one level with the deck at its line (52.405859, 4.922171: 2.5 m down).
            footAt = (x: number, y: number) => idx.findAll(x, y).find(k => { const r = idx.records[k]; return r.h === 0 && (r.c === 'foot' || r.c === 'pedestrian'); }) ?? -1,
            ownFoot = profile.landing ? ([0, 1] as const).map(e => footwaysAtEnd(profile, e, footAt)) : null,
            levelFoot = profile.landing ? ([0, 1] as const).map(e => { const z = top(e ? last : 0) - LEVEL_AT_LINE_M; return footwaysAtEnd(profile, e, (x, y) => (this.deckGround(x, y) >= z ? footAt(x, y) : -1)); }) : null,
            carry = endCarry(profile, onEndRoad, (x, y) => idx.onDeck(x, y), (x, y, i) => { const clear = top(i) - this.deckGround(x, y); if (clear < 1.5 || !idx.onGround(x, y, SURVEYED_STREETS)) return false; const e = profile.s[i] * 2 > profile.s[last] ? 1 : 0; return !(ownFoot && levelFoot && ((clear < WALK_UNDER_M && ownFoot[e].has(footAt(x, y))) || (clear < LEVEL_DOWN_M && levelFoot[e].has(footAt(x, y))))); }, (x, y) => idx.findAll(x, y).some(k => { const r = idx.records[k]; return r.h === 0 && (r.c === 'carriage' || r.c === 'cycle' || r.c === 'foot'); }), (x, y, e) => !!ownFoot?.[e].has(footAt(x, y))); if (carry) profile.underCarry = carry;
        }
        if (profile.under && (!dry.has(profile) || profile.registered) && !profile.heldEnds && this.options.holeCarried !== false) { const carry = holeCarry(profile.registered && profile.wayEnds ? { ...profile, deck: profile.wayEnds[0] } : profile, (x, y) => idx.onGround(x, y) && !idx.onDeck(x, y), crossersIn(profile.bbox), !!profile.registered && !this.byRegister(profile), bankOpen ? (x, y) => !idx.onGround(x, y) && !idx.onDeck(x, y) : undefined); if (carry) profile.underCarry = carry; }
        await pace('waydecks-survey');
      }
    }
    return profiles;
  }

  /** bridgeGaps (issue #178): on by default with the road survey; `bridgeGaps: false` keeps the pre-fix decks (the A/B's before). */
  private get bridgeGapsOn(): boolean { return this.options.roads === true && this.options.bridgeGaps !== false; }
  /** Survey edges per measured deck id (bridgeGaps), planned once. */
  private readonly edgePlans = new Map<string, Promise<void>>();
  /**
   * A measured deck's riding edges from the road survey's deck-level polygons around its owner cell (bridgeGaps.ts
   * surveyDeckEdges): the riding surface, its weight, the deck footprint and the kit's widths then all read them.
   */
  private deckEdges(owner: string, deck: DeckSurface): Promise<void> {
    let plan = this.edgePlans.get(deck.profile.id);
    if (!plan) {
      plan = (async () => {
        const p = deck.profile, held = (await this.readyPlan(owner))?.decks[p.id];
        const ready = held && [held.edges, held.caps].every(e => !e || e.left.length === p.s.length) ? held : null;
        const { edges, caps } = ready ?? await this.deckSurvey(owner, deck);
        // edgeTaper (lane fb-ground2-20261120, 3b8ca68b): an edge that narrows abruptly tapers for the riding surface alone (rideEdges), so the lift ends at a slant.
        const ride = edges && this.options.edgeTaper !== false ? taperDeckEdges(p.s, edges) : null;
        if (edges) this.surface.widenDeck(deck, edges, edgesBox(p, edges), ride ? { edges: ride, bbox: edgesBox(p, ride) } : undefined);
        if (caps) p.caps = caps;
      })();
      this.edgePlans.set(deck.profile.id, plan);
    }
    return plan;
  }

  /** What the road survey around its owner cell says of a measured deck's sides. */
  private async deckSurvey(owner: string, deck: DeckSurface): Promise<DeckSurvey> {
    const cells = await Promise.all(GroundStore.neighbours(owner).map(k => this.roadCell(k)));
    if (loadSliceOn('ground')) pageFrameBudget()?.resume(); // resumed from the fetch: timed from now (as `waited`)
    if (!cells.some(c => c)) return { edges: null, caps: null };
    const t0 = performance.now();
    const p = deck.profile, reach = Math.max(...p.halfWidth, ...(p.sides ?? [])) + 4, [x0, y0, x1, y1] = p.bbox;
    // A null first cell: SurfaceIndex keeps every polygon of its first cell (only the deck's box is wanted).
    const index = await RoadIndex.paced([null, ...cells], [x0 - reach, y0 - reach, x1 + reach, y1 + reach], pacer(this.options.paceMs, 'deck-edges-index'), groundSlicesOn());
    const edges = surveyDeckEdges(p, (x, y) => index.onDeck(x, y), (x, y) => index.onGround(x, y) && !index.onDeck(x, y), 0, this.options.medianEdges !== false);
    // Sides the survey says stop well inside the half-width over open water: the kit and deck top stop there too.
    const caps = this.options.surveyCaps !== false ? surveyDeckCaps(p, (x, y) => index.onDeck(x, y), (x, y) => index.findAll(x, y).length > 0, this.options.capSmooth !== false) : null;
    this.told('decks:edges', p.id, t0);
    pageFrameBudget()?.close('deck-edges');
    return { edges, caps };
  }

  /** Measured decks assigned to `key` (optionally only those whose bbox meets `within`), each placed once. */
  private placeDecks(key: string, within?: Rect): void {
    this.timed('decks:place', key, () => this.placeDecksNow(key, within));
  }
  private placeDecksNow(key: string, within?: Rect): void {
    const quant = this.elevation.quantization.xy;
    let placed = this.decksByCell.get(key);
    if (!placed) { placed = []; this.decksByCell.set(key, placed); }
    const done = new Set(placed.map(d => d.profile.id));
    for (const b of this.measuredByCell.get(key) ?? []) {
      if (done.has(b.id)) continue;
      const profile = decodeProfile(b, quant, this.toScene);
      if (within) {
        const [a0, b0, a1, b1] = profile.bbox;
        if (a1 < within[0] || a0 > within[2] || b1 < within[1] || b0 > within[3]) continue;
      }
      placed.push(this.surface.addDeck(profile, this.deckGround, this.options.approachRamps !== false));
    }
    for (const spec of DRY_OVERPASSES) {
      if (done.has(spec.id)) continue;
      if (this.options.wayEnds === false && this.fallbackByCell.get(key)?.some(b => b.id === spec.id)) continue;
      const sx = spec.origin[0] + spec.axis[0] * spec.range[0], sy = spec.origin[1] + spec.axis[1] * spec.range[0];
      if (this.cellAt(sx, sy) !== key) continue;
      const profile = dryOverpassProfile(spec, this.deckGround);
      if (within) {
        const [a0, b0, a1, b1] = profile.bbox;
        if (a1 < within[0] || a0 > within[2] || b1 < within[1] || b0 > within[3]) continue;
      }
      placed.push(this.surface.addDeck(profile, this.deckGround));
    }
  }

  /** The cells that own a measured bridge. */
  measuredCells(): string[] { return [...this.measuredByCell.keys()].sort(); }

  decks(key: string): DeckSurface[] { return this.decksByCell.get(key) ?? []; }

  /** Unmeasured (flat) deck footprints whose first vertex lies in the cell, game frame. */
  flatDecks(key: string): Vec2[][] {
    let rings = this.flatByCell.get(key);
    if (!rings) {
      const quant = this.elevation.quantization.xy;
      const list = (this.fallbackByCell.get(key) ?? []).filter(b => this.options.wayEnds === false || !isDryOverpass(b.id));
      rings = list.map(b => {
        const ring = decodeFallback(b, quant, this.toScene).ring, pts: Vec2[] = [];
        for (let i = 0; i < ring.length; i += 2) pts.push([ring[i], ring[i + 1]]);
        return pts;
      });
      this.flatByCell.set(key, rings);
    }
    return rings;
  }
  /** Register id and movable flag of each flat deck of `flatDecks(key)`, same order. */
  flatDeckMeta(key: string): { id: string; movable: boolean }[] {
    return (this.fallbackByCell.get(key) ?? [])
      .filter(b => this.options.wayEnds === false || !isDryOverpass(b.id))
      .map(b => ({ id: b.id, movable: b.type === 'Beweegbare brug' }));
  }

  /** Measured bridge ids per cell, for diagnostics and named regressions. */
  deckIds(key: string): string[] { return this.decks(key).map(d => d.profile.id); }

  /** A cell's water polygons and shores in the game frame (null: no water cell). */
  waterCell(key: string): Promise<WaterGeometry | null> {
    let p = this.water.get(key);
    if (!p) {
      const [ex, ey] = key.split('_').map(Number);
      if (!this.elevation.cells.some(([cx, cy]) => cx === ex && cy === ey)) p = Promise.resolve(null);
      else p = this.plannedWater(key).then(ready => ready ?? this.fetchBytes(`${EXTRACTS.water}/cells/${key}.json`).then(async bytes => {
        this.loadedBytes.water += bytes.byteLength;
        await beforeParse('water-in');
        const geo = this.timed('parse:water', key, () => {
          const cell = JSON.parse(new TextDecoder().decode(bytes)) as WaterCell;
          const quant = this.elevation.quantization.xy, ox = cell.cell[0] * this.elevation.cellSizeM, oy = cell.cell[1] * this.elevation.cellSizeM;
          const ring = (r: number[]) => { const out: Vec2[] = []; for (let i = 0; i < r.length; i += 2) out.push(this.toScene(ox + r[i] * quant, oy + r[i + 1] * quant)); return out; };
          const geo: WaterGeometry = { polygons: cell.water.map(poly => poly.map(ring)), shores: cell.shore.map(ring) };
          this.attachLevels(key, geo);
          return geo;
        });
        return (this.options.openings === false ? Promise.resolve(geo) : this.withOpenings(key, geo)).then(out => { this.waterResident.set(key, out); this.noteWater(key); return out; });
      })).catch(() => null);
      this.water.set(key, p);
    }
    return p;
  }

  /** The cell's water from its published plan, opened under the bridges; null: there is none, work it out. */
  private async plannedWater(key: string): Promise<WaterGeometry | null> {
    const ready = (await this.readyPlan(key))?.water;
    if (!ready) return null;
    for (const [id, sd] of ready.sides) this.wayOpeningSides.set(id, sd);
    this.openingSidesOf.set(key, ready.sides);
    this.waterResident.set(key, ready.geo); this.noteWater(key);
    return ready.geo;
  }

  /** Measured deck profiles decoded for the openings rule (not placed on the surface), by register id. */
  private readonly openingProfiles = new Map<string, OpeningDeck & { bbox: [number, number, number, number] }>();
  /** Water ids opened per cell (named regressions, the lane report). */
  readonly openedDecks = new Map<string, string[]>();

  /** Open the water under footbridges whose water polygon stops at the bridge (water.ts openUnderFootbridges). */
  private async withOpenings(key: string, geo: WaterGeometry): Promise<WaterGeometry> {
    const t0 = performance.now(), wait = { ms: 0 };
    try { return await this.withOpeningsTimed(key, geo, wait); } finally { this.told('water:openings', key, t0, wait.ms); }
  }
  private async withOpeningsTimed(key: string, geo: WaterGeometry, wait: { ms: number }): Promise<WaterGeometry> {
    const rect = this.cellRect(key), quant = this.elevation.quantization.xy, decks: OpeningDeck[] = [];
    for (const k of GroundStore.neighbours(key)) for (const b of this.measuredByCell.get(k) ?? []) {
      let p = this.openingProfiles.get(b.id);
      if (!p) { p = decodeProfile(b, quant, this.toScene); this.openingProfiles.set(b.id, p); }
      const [a0, b0, a1, b1] = p.bbox;
      if (!(a1 < rect[0] || a0 > rect[2] || b1 < rect[1] || b0 > rect[3])) decks.push(p);
    }
    let r = openUnderFootbridges(geo, decks, rect, WATER_Z, { splitShores: this.options.openingShores !== false });
    if (this.options.wayOpenings !== false) {
      // OSM bridge ways over water cut at the bridge, no register outline carrying them (wayDecks.ts WAY_OPENING_REACH_M).
      const around = GroundStore.neighbours(key), osms = await this.waited(Promise.all(around.map(k => this.osmCell(k))), wait);
      // The cell's decode, the bridge ways and the ground crossings are separate tasks (#129: one water cell's decode
      // chain was an 11+ ms task while riding at 1x). Same steps, same order.
      await yieldToFrame('openings-in');
      const claimed = this.claimedBy(around), m = 30;
      const ways = bridgeWayInputs(osms, () => false, [rect[0] - m, rect[1] - m, rect[2] + m, rect[3] + m]);
      if (loadSliceOn('ground')) await yieldToFrame('openings-setup'); // `?loadSlice` ground: the claims and bridge ways apart from the first way's test
      // A way with any station a measured deck or footprint carries is that bridge's (its end nodes can lie past the deck span).
      // Tested a way per step (#129 hand-back 16: the whole filter was one 18-32 ms task at 4x); same test, same order.
      const unclaimed: typeof ways = [], paceWays = pacer(this.options.paceMs, 'openings-ways');
      for (const w of ways) {
        const d = wayOpeningDeck(w);
        let free = true;
        for (let i = 0; i < d.x.length && free; i++) if (claimed(d.x[i], d.y[i])) free = false;
        if (free) unclaimed.push(w);
        await paceWays();
      }
      const free = bridgeWayBundles(unclaimed);
      if (free.length) {
        await yieldToFrame('openings-bundles');
        // Paced like the planning (#129: groundCrossing alone was a 33-37 ms task at 4x); the same test either way.
        const under = await groundCrossingPaced(osms, pacer(this.options.paceMs, 'openings-crossing'));
        await yieldToFrame('openings-crossed');
        const w = openUnderFootbridges(r.geo, free.map(wayOpeningDeck), rect, WATER_Z, { maxWidth: Infinity, reach: WAY_OPENING_REACH_M, under, splitShores: this.options.openingShores !== false });
        for (const [id, sd] of w.sides) this.wayOpeningSides.set(id, sd);
        this.openingSidesOf.set(key, [...w.sides]);
        r = { ...w, opened: [...r.opened, ...w.opened] };
      }
    }
    if (r.opened.length) this.openedDecks.set(key, r.opened);
    const boats: Boat[] | undefined = this.boatsByCell.get(key)?.map(b => ({ id: b.id, ring: unpackLine(b.ring) }));
    if (!boats?.length) { pageFrameBudget()?.close('openings-end'); return r.geo; }
    await yieldToFrame('openings-boats');
    const m = openUnderHouseboats(r.geo, boats, rect, WATER_Z, true, this.options.berthReach !== false);
    if (m.opened.length) this.openedBerths.set(key, m.opened);
    pageFrameBudget()?.close('openings-end');
    return m.geo;
  }

  /** Scene z of a NAP level under this extract's datum. */
  sceneZ(nap: number): number { return +(nap - this.relief.sceneDatumNAP).toFixed(3); }

  /** Per-polygon / per-shore water surface from water-levels.json (ignored when its counts do not match the cell). */
  private attachLevels(key: string, geo: WaterGeometry): void {
    const e = this.waterLevels?.cells[key];
    if (!e) return;
    const expand = (v: number | number[], n: number) => Array.isArray(v) ? (v.length === n ? v : null) : Array.from({ length: n }, () => v);
    const p = expand(e.p, geo.polygons.length), s = expand(e.s, geo.shores.length);
    if (p) geo.levels = p.map(v => this.sceneZ(v));
    if (s) geo.shoreLevels = s.map(v => this.sceneZ(v));
    if (geo.levels && geo.shoreLevels) geo.shoreLevels = shoreLevelsFromWater(geo.polygons, geo.levels, geo.shores, geo.shoreLevels);
  }

  /** Water surface (scene z) at a game-frame point if it lies on resident water, else the canal level. */
  waterZ(x: number, y: number): number {
    return waterZAt([...this.waterResident.values()], x, y, WATER_Z);
  }

  /** A cell's OSM ground (null: outside the fetched area). */
  osmCell(key: string): Promise<OsmGroundExtract | null> {
    let p = this.osm.get(key);
    if (!p) {
      p = this.osmCells.has(key)
        ? this.fetchBytes(`${EXTRACTS.osm}/cells/${key}.json.gz`).then(async bytes => { this.loadedBytes.osm += bytes.byteLength; await beforeParse(); const o = this.timed('parse:osm', key, () => JSON.parse(new TextDecoder().decode(bytes)) as OsmGroundExtract); return this.options.prepareOnly ? { ...o, areas: [] } : o; }).catch(() => null)
        : Promise.resolve(null);
      this.osm.set(key, p);
    }
    return p;
  }

  /** A cell's parks (null: no park in it, or parks off). */
  parkCell(key: string): Promise<ParksCell | null> {
    let p = this.parks.get(key);
    if (!p) {
      p = this.parkCells.has(key)
        ? this.fetchBytes(`${EXTRACTS.parks}/cells/${key}.json.gz`).then(async bytes => { this.loadedBytes.parks += bytes.byteLength; await beforeParse(); return this.timed('parse:parks', key, () => JSON.parse(new TextDecoder().decode(bytes)) as ParksCell); }).catch(() => null)
        : Promise.resolve(null);
      this.parks.set(key, p);
    }
    return p;
  }

  /** The roads-v1 directory the cells are read from (roadCells.ts roadCellDir; `cells` with `?roadSlivers=0`). */
  roadCellDir = 'cells';

  /** A cell's road partition (null: no roads-v1 cell for it, or roads off). */
  roadCell(key: string): Promise<RoadCell | null> {
    let p = this.roads.get(key);
    if (!p) {
      p = this.roadCells.has(key)
        ? this.fetchBytes(`${EXTRACTS.roads}/${this.roadCellDir}/${key}.json.gz`).then(async bytes => { this.loadedBytes.roads += bytes.byteLength; await beforeParse(); const c = this.timed('parse:roads', key, () => JSON.parse(new TextDecoder().decode(bytes)) as RoadCell); return ROAD_CELL_VERSIONS.includes(c.version) ? (this.options.prepareOnly ? { ...c, kerbs: [], coverWays: [] } : c) : null; }).catch(() => null)
        : Promise.resolve(null);
      this.roads.set(key, p);
    }
    return p;
  }

  /** A cell's road-marking nodes (empty: none, or roads off). */
  markCell(key: string): Promise<RoadMark[]> {
    let p = this.marks.get(key);
    if (!p) {
      p = this.markCells.has(key)
        ? this.fetchBytes(`${EXTRACTS.marks}/cells/${key}.json.gz`).then(async bytes => { this.loadedBytes.roads += bytes.byteLength; await beforeParse(); return this.timed('parse:marks', key, () => { const c = JSON.parse(new TextDecoder().decode(bytes)); return isRoadMarksCell(c) ? decodeMarks(c) : []; }); }).catch(() => [])
        : Promise.resolve([]);
      this.marks.set(key, p);
    }
    return p;
  }

  /** A cell's railway tracks (empty: none, or rails off). */
  railCell(key: string): Promise<RailWay[]> {
    return this.railData(key).then(r => r.ways);
  }

  /** A cell's railway platforms above ground (railTracks.ts RailPlatform; empty: none, or an extract without them). */
  railPlatformCell(key: string): Promise<RailPlatform[]> {
    return this.railData(key).then(r => r.platforms);
  }

  private railData(key: string): Promise<{ ways: RailWay[]; platforms: RailPlatform[] }> {
    let p = this.rail.get(key);
    if (!p) {
      const none = { ways: [], platforms: [] };
      const outcome = (o: string) => { this.railOutcomes.set(key, o); };
      const path = `${EXTRACTS.rail}/cells/${key}.json.gz`, retry = this.options.railRetry !== false;
      const fetchBytes = () => retry ? retrying(() => this.fetchBytes(path), this.options.railRetryMs) : this.fetchBytes(path);
      const loaded = this.railCells.has(key)
        ? fetchBytes().then(async bytes => { this.loadedBytes.osm += bytes.byteLength; await beforeParse(); const c = this.timed('parse:rail', key, () => JSON.parse(new TextDecoder().decode(bytes))); if (!isRailCell(c)) { outcome('empty'); if (retry) this.loadErrors.push(`rail ${key}: not a rail-v1 cell`); return none; } const r = { ways: decodeRail(c), platforms: decodePlatforms(c) }; outcome(`ok:${r.ways.length}`); return r; })
        : (outcome('absent'), Promise.resolve(none));
      p = loaded.catch(error => {
        const message = String((error as Error)?.message ?? error).slice(0, 120);
        outcome(`error:${message}`);
        // `?railRetry=0`: cached as "no rails" until forgetCells, and the cell built without its tracks (the pre-#232 build).
        if (!retry) return none;
        // Not cached: the next build asks again. This build fails (and is retried) rather than drawing a cell without rails.
        if (this.rail.get(key) === p) this.rail.delete(key);
        this.loadErrors.push(`rail ${key}: ${message}`);
        throw new Error(`rail cell ${key}: ${message}`);
      });
      this.rail.set(key, p);
    }
    return p;
  }

  /** A cell's BGT courtyards (null: none, or courtyards off). */
  courtyardCell(key: string): Promise<CourtyardsCell | null> {
    let p = this.courtyards.get(key);
    if (!p) {
      p = this.courtyardCells.has(key)
        ? this.fetchBytes(`${EXTRACTS.courtyards}/cells/${key}.json.gz`).then(async bytes => { this.loadedBytes.courtyards += bytes.byteLength; await beforeParse(); return this.timed('parse:courtyards', key, () => JSON.parse(new TextDecoder().decode(bytes)) as CourtyardsCell); }).catch(() => null)
        : Promise.resolve(null);
      this.courtyards.set(key, p);
    }
    return p;
  }

  /** A cell's ground extras (null: none, or extras off). */
  extrasCell(key: string): Promise<GroundExtrasCell | null> {
    let p = this.extras.get(key);
    if (!p) {
      p = this.extrasCells.has(key)
        ? this.fetchBytes(`${GROUND_EXTRAS_EXTRACT}/cells/${key}.json.gz`).then(async bytes => { await beforeParse(); return this.timed('parse:extras', key, () => JSON.parse(new TextDecoder().decode(bytes)) as GroundExtrasCell); }).catch(() => null)
        : Promise.resolve(null);
      this.extras.set(key, p);
    }
    return p;
  }

  /** A cell's BGT open ground (null: none, or open ground off). */
  openGroundCell(key: string): Promise<OpenGroundCell | null> {
    let p = this.openGround.get(key);
    if (!p) {
      p = this.openGroundCells.has(key)
        ? this.fetchBytes(`${this.openGroundDir}/cells/${key}.json.gz`).then(async bytes => { this.loadedBytes.openGround += bytes.byteLength; await beforeParse(); return this.timed('parse:openGround', key, () => JSON.parse(new TextDecoder().decode(bytes)) as OpenGroundCell); }).catch(() => null)
        : Promise.resolve(null);
      this.openGround.set(key, p);
    }
    return p;
  }

  private readonly wetGroundMemo = new WeakMap<RoadCell, Vec2[][]>();
  /** The road cell's ground polygons over water that stand as a deck (wetGround.ts), memoised per loaded cell. */
  private wetGroundOf(cell: RoadCell | null, waterAround: readonly (WaterGeometry | null)[], roadsAround: readonly (RoadCell | null)[] = []): Vec2[][] {
    if (!cell) return [];
    const hit = this.wetGroundMemo.get(cell);
    if (hit) return hit;
    const geos = waterAround.filter((g): g is WaterGeometry => !!g), polys = geos.flatMap(g => g.polygons);
    let box: [number, number, number, number] | null = null;
    for (const poly of polys) for (const [x, y] of poly[0] ?? []) box = box ? [Math.min(box[0], x), Math.min(box[1], y), Math.max(box[2], x), Math.max(box[3], y)] : [x, y, x, y];
    // wetNearDecks (lane fb-bridges-20261119): the survey's deck polygons of the 3×3 seed the narrow-polygon rounds.
    const decks = this.options.wetNearDecks === false ? undefined : roadsAround.flatMap(r => (r ? r.surfaces.filter(q => q.h >= 1 && q.r.length).map(q => decodeRoadLine(q.r[0])).filter(ring => ring.length >= 3) : []));
    const rings = wetGroundRings(cell.surfaces, { wet: waterTest(polys, this.options.planShare !== false), ground: (x, y) => this.surface.ground(x, y), waterZ: (x, y) => waterZAt(geos, x, y, WATER_Z), waterBox: box, ...(decks?.length ? { decks, ...(this.options.quayHeads !== false ? { heads: true } : {}) } : {}) });
    this.wetGroundMemo.set(cell, rings);
    return rings;
  }

  /** Forget cached water/OSM data for cells far away (relief is evicted separately). */
  forgetCells(keep: ReadonlySet<string>): void {
    for (const k of this.waterResident.keys()) if (!keep.has(k)) this.noteWater(k);
    for (const map of [this.water, this.osm, this.parks, this.roads, this.marks, this.rail, this.courtyards, this.openGround, this.extras, this.waterResident, this.cutWayCells, this.readyPlans] as Map<string, unknown>[]) for (const k of [...map.keys()]) if (!keep.has(k)) map.delete(k);
  }

  /**
   * Everything a cell build needs, loaded: its relief and decks, the water and
   * OSM of its 3×3 neighbourhood, and the deck footprints near it.
   */
  async cellInput(key: string, lod: 0 | 1, detail: CellDetail = 'full'): Promise<CellInput> {
    if (this.options.prepareOnly) throw new Error('GroundStore: a prepareOnly store keeps no OSM areas or kerbs and cannot build a cell');
    await this.prepareCell(key);
    const around = GroundStore.neighbours(key);
    const [water, waterAround, osm, osmAround, parksAround, roadsAround, courtyardsAround, marksAround, railsAround, openGroundAround, extras] = await Promise.all([
      this.waterCell(key),
      Promise.all(around.map(k => this.waterCell(k))),
      this.osmCell(key),
      Promise.all(around.filter(k => k !== key).map(k => this.osmCell(k))),
      Promise.all(around.map(k => this.parkCell(k))),
      Promise.all(around.map(k => this.roadCell(k))),
      Promise.all(around.map(k => this.courtyardCell(k))),
      Promise.all(around.map(k => this.markCell(k))),
      Promise.all(around.map(k => this.railCell(k))),
      Promise.all(around.map(k => this.openGroundCell(k))),
      this.extrasCell(key),
    ]);
    const tAssemble = performance.now();
    const rails = railsAround[around.indexOf(key)] ?? [];
    // Platforms of the 3×3 (a platform crossing a seam is in both cells' lists: once here).
    const platformSeen = new Set<string>(), railPlatforms = rails.length ? (await Promise.all(around.map(k => this.railPlatformCell(k)))).flat().filter(p => { const k = p.ring.map(q => `${q[0]},${q[1]}`).join(';'); return !platformSeen.has(k) && !!platformSeen.add(k); }) : [];
    // Path ways a park's BGT path polygons replace may run into the neighbours' junction graph: drop them everywhere.
    const dropWays = parksAround.flatMap(p => p?.dropWays ?? []);
    // Ways the road polygons cover (roads-v1) likewise: a covered way's bands are gone wherever it is drawn.
    const coverWays = [...new Set(roadsAround.flatMap(r => r?.coverWays ?? []))];
    const hasRoads = roadsAround.some(r => !!r);
    const rect = this.cellRect(key), pad = CELL_INPUT_PAD_M;
    // Deterministic: decks and cuts in id order (a store's arrival order is its history).
    const byId = <T>(id: (t: T) => string) => (a: T, b: T) => id(a) < id(b) ? -1 : id(a) > id(b) ? 1 : 0;
    const deckOrder = <T extends DeckSurface>(list: readonly T[]): T[] => this.det ? [...list].sort(byId<T>(d => d.profile.id)) : [...list];
    const near = (b: [number, number, number, number]) => !(b[2] < rect[0] - pad || b[0] > rect[2] + pad || b[3] < rect[1] - pad || b[1] > rect[3] + pad);
    // Movable leaves get the fixed spans to the quays their bridge way crosses (decks.ts movableApproaches).
    const bridgeLines = this.options.approaches === false ? [] : [osm, ...osmAround].flatMap(o => o?.ways ?? [])
      .filter(w => w.tags.bridge && w.tags.bridge !== 'no').map(w => w.g.map(p => toLocal(p[0], p[1])));
    const approaches = (k: string) => {
      const meta = this.flatDeckMeta(k);
      return this.flatDecks(k).flatMap((ring, i) => meta[i]?.movable && bridgeLines.length ? movableApproaches(ring, bridgeLines).map(r => ({ ring: r, id: `${meta[i].id}-approach` })) : []);
    };
    const own = approaches(key);
    // A measured deck's footprint reaches over the water past its span to the bank (decks.ts deckReach, as the deck top
    // and the kit draw it): the survey's ground polygons (h = 0) that end at the bridge's surveyed start overlie that
    // water, and the street mask cut them there, leaving the grey deck top as a jagged band across the road at both
    // ends (user 2026-10-16, a Prinsengracht bridge). The reach is read off the water polygons (the mask is built from these rings).
    const wetAround = waterTest(waterAround.flatMap(g => g?.polygons ?? []), this.options.planShare !== false);
    const wetGround = this.options.wetGround === false ? [] : this.wetGroundOf(roadsAround[around.indexOf(key)] ?? null, waterAround, roadsAround);
    const flatAprons = (rings: readonly Vec2[][]): Vec2[][] => rings.flatMap(ring => {
      if (ring.length < 3) return [];
      let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
      for (const [rx, ry] of ring) { if (rx < bx0) bx0 = rx; if (rx > bx1) bx1 = rx; if (ry < by0) by0 = ry; if (ry > by1) by1 = ry; }
      if (!near([bx0, by0, bx1, by1])) return [];
      const through = bridgeLines.filter(l => l.some(q => pointInRing(ring, q[0], q[1])) || l.some((q, i) => i > 0 && pointInRing(ring, (q[0] + l[i - 1][0]) / 2, (q[1] + l[i - 1][1]) / 2)));
      return flatDeckAprons(ring, wetAround, footprintAxis(ring, through).u);
    });
    const past = raisedPast(roadsAround[around.indexOf(key)], this.cellRect(key));
    const deckRingsAround: Vec2[][] = [
      // Deterministic: the decks of the 3×3 (a store that prepared the neighbours also holds decks of cells beyond it).
      ...deckOrder((this.det ? around.flatMap(k => this.decks(k)) : this.surface.decks).filter(d => near(d.profile.bbox) && (!this.det || !d.profile.heldEnds || standingReaches(d.profile, this.cellRect(key), past)))).map(d => GroundSurface.footprint(d, this.options.deckEnds === false ? undefined : deckReach(d, wetAround, this.options.reachDeckWidth !== false).reach)),
      ...around.flatMap(k => { const fl = this.flatDecks(k); return [...fl, ...flatAprons(fl), ...(k === key ? own : approaches(k)).map(a => a.ring)]; }),
      // Ground polygons standing over mapped water at street height (a plein over a canal: the Muntplein over the Singel,
      // wetGround.ts): decks too, so the water mask never cuts them (user 2026-10-30, water through the Muntplein).
      ...wetGround,
      // roads-v1 deck polygons (h ≥ 1): the water mask never cuts a surveyed bridge surface (or the bands over it).
      ...roadsAround.flatMap(r => (r ? r.surfaces.filter(s => s.h >= 1).map(s => decodeRoadLine(s.r[0])).filter(ring => ring.length >= 3 && near([Math.min(...ring.map(p => p[0])), Math.min(...ring.map(p => p[1])), Math.max(...ring.map(p => p[0])), Math.max(...ring.map(p => p[1]))])) : [])),
    ];
    const input: CellInput = {
      key, lod, detail, rect, surface: this.surface, water,
      waterAround: waterAround.filter((g): g is WaterGeometry => !!g),
      decks: this.det ? deckOrder(this.decks(key)) : this.decks(key), decksAround: deckOrder(around.filter(k => k !== key).flatMap(k => this.decks(k)).filter(({ profile: { bbox: b } }) => b[0] < rect[2] + 6 && b[2] > rect[0] - 6 && b[1] < rect[3] + 6 && b[3] > rect[1] - 6)), deckRingsAround, wetGround, ...(this.options.underRail === false ? { underRail: [] } : this.underRailFloors ? { underRail: this.wallFloors(key) } : {}), ...(this.options.coveredTops === false ? { coveredTops: false } : {}), ...(this.options.pleinRails === false ? { pleinRails: false } : {}), ...(this.options.deckSideFine === false ? { deckSideFine: false } : {}), ...(this.options.drapeMiss === false ? { drapeMiss: false } : {}), ...(this.options.greenStrips === false ? { greenStrips: false } : {}), ...(this.options.railCentre === false ? { railCentre: false } : {}), ...(this.options.coveredTopTone === false ? { coveredTopTone: false } : {}), ...(this.options.wetHoles === false ? { wetHoles: false } : {}), ...(this.options.seamSkirts === false ? { seamSkirts: false } : {}), ...(this.options.greenBeds === false ? { greenBeds: false } : {}), ...(this.options.wetFaces === false ? { wetFaces: false } : {}), ...(this.options.holeStreets === false ? { holeStreets: false } : {}), ...(this.registeredOn && this.options.tjSeal !== false ? { tjSeal: true } : {}), ...(this.options.levels === true && this.options.levelsSmooth !== false ? { levelsSmooth: true, levelsSmoothOff: this.smoothOffNear(key) } : {}), ...(this.options.levels === true ? { settle: true } : {}), ...(this.options.levels === true ? (() => { const env = this.envelopesNear(key); return env.length ? { levelsEnvelopes: env } : {}; })() : {}),
      cuts: this.det ? this.surface.cuts.filter(c => near(c.bbox)).sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : a.bbox[0] - b.bbox[0] || a.bbox[1] - b.bbox[1]) : this.surface.cuts.filter(c => near(c.bbox)),
      flatDecks: [...this.flatDecks(key), ...own.map(a => a.ring)],
      // bridgeGaps: the survey's deck polygons are drawn on the flat footprints around (a polygon's point may lie in a neighbour's).
      ...(this.bridgeGapsOn ? { flatDecksAround: around.flatMap(k => this.flatDecks(k)) } : {}),
      flatDeckMeta: [...this.flatDeckMeta(key), ...own.map(a => ({ id: a.id, movable: false }))],
      // Landed platforms near the cell (landedPlatforms.ts): the quay wall leaves them out, their own stone walls meet it.
      ...(this.piersByCell.size ? { piers: this.piersNear(rect, 0, around) } : {}),
      // A deck runs on past its cell: the pillars of the cells around too.
      ...(this.pillarsByCell.size ? { pillars: around.flatMap(k => (this.pillarsByCell.get(k) ?? []).map(r => pillarOf(unpackLine(r)))) } : {}),
      landedPlatforms: landedPlatformRings(toLocal).filter(r => near(r.reduce((b, p) => [Math.min(b[0], p[0]), Math.min(b[1], p[1]), Math.max(b[2], p[0]), Math.max(b[3], p[1])], [Infinity, Infinity, -Infinity, -Infinity] as [number, number, number, number]))),
      osm, osmAround: osmAround.filter((o): o is OsmGroundExtract => !!o),
      parks: parksAround[around.indexOf(key)] ?? null, parksAround, dropWays, ...(this.options.trials ? { trials: this.options.trials } : {}), ...(this.options.clipDecks === false ? { clipDecks: false } : {}), ...(this.options.deckEnds === false ? { deckEnds: false } : {}), ...(this.options.bridgeGaps === false ? { bridgeGaps: false } : {}), ...(this.options.bridgeCarry === false ? { bridgeCarry: false } : {}), ...(this.options.redDedupe === false ? { redDedupe: false } : {}), ...(this.options.portalClip === false ? { portalClip: false } : {}), ...(this.options.portalEnds === false ? { portalEnds: false } : {}), ...(this.options.floatBound === false ? { floatBound: false } : {}), ...(this.options.roadStrips === false ? { roadStrips: false } : {}), ...(this.options.kerbLevels === false ? { kerbLevels: false } : {}), ...(this.options.deckLevelReach === false ? { deckLevelReach: false } : {}), ...(this.options.coveredPassages ? { coveredPassages: true } : {}), ...(this.options.reachDeckWidth === false ? { reachDeckWidth: false } : {}),
      ...(hasRoads ? { roads: roadsAround[around.indexOf(key)] ?? null, roadsAround, coverWays, marks: marksAround.flat(), evidence: this.evidence } : {}),
      courtyards: courtyardsAround[around.indexOf(key)] ?? null, courtyardsAround,
      // open-ground-v1 only where the neighbourhood has some: a cell without it builds byte-identical to before.
      ...(openGroundAround.some(o => !!o) ? { openGround: openGroundAround[around.indexOf(key)] ?? null, openGroundAround } : {}),
      // ground-extras-v1 only where the cell has some: a cell without (or `?groundExtras=0`) builds byte-identical to before.
      ...(extras ? { extras } : {}),
      ...(this.options.motorSigns !== false ? { motorSigns: true } : {}),
      // stopIslands: the OSM platforms near the cell (only with the trial on and the extract published).
      ...(this.platforms.length ? { platforms: this.platforms.filter(q => near(q.box)).map(q => q.p) } : {}),
      ...(this.options.laneAlign === false ? { laneAlign: false } : {}),
      ...(rails.length ? { rails, railsAround: railsAround.flat(), ...(railPlatforms.length ? { railPlatforms } : {}), ...(this.options.railLevels === false ? { railLevels: false } : {}), ...(this.options.railBridges === false ? { railBridges: false } : {}), ...(this.options.railLegacy ? { railLegacy: true } : {}), ...(this.options.railOnStreet === false ? { railOnStreet: false } : {}), ...(this.options.railPaved === false ? { railPaved: false } : {}), ...(this.options.railUnderStreets === false ? { railUnderStreets: false } : {}), ...(this.options.railIslands === false ? { railIslands: false } : {}), ...(this.options.railAbutments === false ? { railAbutments: false } : {}), ...(this.registeredOn && this.railGrades.length ? { railGrades: this.railGrades } : {}), ...(this.options.railSpans === false ? { railSpans: false } : {}), ...(this.options.railRamps === false ? { railRamps: false } : {}), ...(this.options.railSpanHeadroom !== undefined ? { railSpanHeadroom: this.options.railSpanHeadroom } : {}), ...(this.crossings ? { crossings: true } : {}) } : {}),
      project: p => toLocal(p[0], p[1]),
    };
    this.told('assemble', key, tAssemble);
    return input;
  }

  /**
   * A far block's input (farRing.ts): its streamed cells that the OSM extract and the relief cover, their water and
   * OSM ground, and the relief over the block (loaded here; the next eviction drops it again). Null: nothing to draw.
   */
  async farInput(blockKey: string): Promise<FarBlockInput | null> {
    return this.farCellsInput(blockKey, farBlockCells(blockKey));
  }

  /**
   * One streamed cell as a far block of its own (roadsFirst.ts, lane roads-first 2026-11-30): the input of a stand-in
   * drawn while the cell's full build is on its way. It reads only the cell's own OSM, water, rails, parks and relief, which
   * that build (or a neighbour's) loads anyway.
   */
  async standInInput(key: string): Promise<FarBlockInput | null> {
    // The lawns and shrubs of a park are in the park survey only: OSM has a park as one relation over several cells.
    const [input, park] = await Promise.all([this.farCellsInput(key, [key]), this.parkCell(key).catch(() => null)]);
    const greens = (park?.surfaces ?? []).filter(s => s.k === 'lawn' || s.k === 'shrub').map(s => ({ ring: decodeLine(s.r[0]), wood: s.k === 'shrub' }));
    return input && greens.length ? { ...input, cells: input.cells.map(c => ({ ...c, greens })) } : input;
  }

  private async farCellsInput(blockKey: string, cells: readonly string[]): Promise<FarBlockInput | null> {
    if (this.options.prepareOnly) throw new Error('GroundStore: a prepareOnly store keeps no OSM areas and cannot build a far block');
    const keys = cells.filter(k => this.osmCells.has(k) && this.covers(k));
    if (!keys.length) return null;
    const rects = keys.map(k => this.cellRect(k));
    const rect: Rect = [Math.min(...rects.map(r => r[0])), Math.min(...rects.map(r => r[1])), Math.max(...rects.map(r => r[2])), Math.max(...rects.map(r => r[3]))];
    await this.ensureRelief(rect);
    // Far rail corridors (farRing.ts, lane R1-B #224) unless `farRails: false` (`?farRail=0`) or rails are off.
    const farRails = this.options.rails !== false && this.options.farRails !== false;
    const [water, osm, rails] = await Promise.all([Promise.all(keys.map(k => this.waterCell(k))), Promise.all(keys.map(k => this.osmCell(k))), farRails ? Promise.all(keys.map(k => this.railCell(k).catch(() => [] as RailWay[]))) : Promise.resolve(null)]);
    return {
      key: blockKey, rect, ...(this.options.farRailDrape === false ? { railDrape: false } : {}),
      cells: keys.map((k, i) => ({ key: k, rect: rects[i], water: water[i], osm: osm[i], ...(rails?.[i]?.length ? { rails: rails[i] } : {}) })),
      ground: (x, y) => { const z = this.surface.ground(x, y); return z === z ? z : 0; },
      project: p => toLocal(p[0], p[1]),
    };
  }

  /** The 3×3 neighbourhood of a cell. */
  static neighbours(key: string): string[] {
    const [cx, cy] = key.split('_').map(Number), out: string[] = [];
    for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) out.push(cellKey(cx + dx, cy + dy));
    return out;
  }
}

/** Fetches and decodes one relief tile (extract-relative path, the relief index, the tile's index entry). */
export type ReliefTileLoader = (path: string, index: GroundIndex, entry: readonly number[]) => Promise<{ heights: Float32Array; bytes: number }>;

/** Gunzip if the bytes are gzip (the dev server may or may not decode .gz for us). */
export async function maybeGunzip(bytes: Uint8Array): Promise<Uint8Array> {
  if (bytes[0] !== 0x1f || bytes[1] !== 0x8b) return bytes;
  const stream = new Blob([bytes as BlobPart]).stream().pipeThrough(new DecompressionStream('gzip'));
  return new Uint8Array(await new Response(stream).arrayBuffer());
}

/** A FetchBytes over HTTP for an extract root URL. */
export function httpFetchBytes(root: string): FetchBytes {
  return async path => {
    const r = await fetch(`${root}/${path}`);
    if (!r.ok) throw new Error(`${path}: ${r.status}`);
    return maybeGunzip(new Uint8Array(await r.arrayBuffer()));
  };
}
