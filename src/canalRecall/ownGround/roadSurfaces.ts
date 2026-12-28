// Surveyed road surfaces on the own ground (pure, DOM-free; built in the ground
// worker). Roads runtime lane 2026-10-16, docs: .claude/plans/parsed-inventing-magpie.md Part 1.
//
// The OSM centreline bands (streets.ts) draw every way as its own cross-section,
// and the only junction model is one fill per shared node: ways that cross
// without a node, compound junctions, dual carriageways and separate paths
// overlap, so red cycle bands lay over the grey, pavement wedges sat inside
// junctions and zebras ran across them (user screenshot 2026-10-16,
// Marnixstraat / Lijnbaansgracht). roads-v1 (roadCells.ts) carries the
// municipality's surveyed partition instead: BGT `wegdeel` polygons, one class
// and one mesh each, nothing overlapping at one height. This module draws that
// partition as it is, no polygon booleans:
//
//   polygons  earcut + drapeBisect on the land surface (h = 0) or the deck
//             surface (h ≥ 1, when a measured deck or water lies under it; else
//             skipped and counted), lifted by class: carriage / parking at the
//             carriageway lift, cycle paths a centimetre over, footways and
//             pedestrian areas and inritten at the sidewalk top
//   kerbs     a kerb face along every shared low/high edge the extract lists,
//             facing the lower side, with the 0.15 m granite line on top, and
//             Amsterdammertjes along canal-side kerbs
//   index     RoadIndex: which polygon, class and height lies under a point
//             (the street pass clips paint, rails and lane ribbons by it), and a
//             raster for the land culling under the cell's own polygons
//
// OSM stays for routing, paint and the fallback: covered ways (roadCells
// coverWays) emit no bands; cells without the extract and the far ring keep bands.

import { flipThin } from './flipThin.js';
import { darkLanePieces, type DarkLane } from './darkLanes.js';
import { densify, densifyOnRelief, withoutJumps, edgeWall, emptyMesh, ribbon, stations, vertex, type MeshArrays } from './drape.js';
import { interiorPoint, SurfaceIndex, type SurfaceRaster } from './parks.js';
import { bollards, LIFT, ROAD_MARK_LIFT } from './streets.js';
import { ANCILLARY_CLASSES, KERB_LOW_CLASSES, type RoadCell, type RoadClass, type RoadMesh, type RoadSurface } from './roadCells.js';
import { GroundSurface, type DeckSurface, type HeightFn, type Vec2 } from './surface.js';
import { traceMark, type GroundSource } from './sourceTrace.js';
import type { DrapeSealCtx } from './drapeSeal.js';
import type { CalmZones } from './wayDecks.js';
import { linesThroughRing, plateauVerdict, ringArea, ZONE_PLATEAU_MAX_M2, ZONE_PLATEAU_PASSES, ZONE_PLATEAU_PROBE_M, ZONE_PLATEAU_TRAM_M, type EdgeSide } from './zonePlateaus.js';
import { clipToRings, cutUnderDecks, deckDecision, runsOutside, type CarryInput, type DeckDecision } from './deckCarry.js';
import { SURVEYED_STREETS } from './surveyedUnder.js';
import { append, cutAbove, fallsAway, gridPoints, MEET_M, meetDecks, type OnRailway, UNDER_TOP_M } from './underStanding.js';
import earcut from 'earcut';
import { flatten } from './parks.js';
import { ROAD_LOOK_OPTIONS, roadLookTones, type RoadLookId, groundPalette, GROUND_LOOK_DEFAULT, type GroundPalette } from './groundLook.js';

/** Pavements are long and narrow: ear clipping alone draws them, and the strips along the fronts, as needles tens of metres long (Ten Katestraat 52.36733, 4.86653). */
const PAVED_ROUND: ReadonlySet<RoadClass> = new Set<RoadClass>(['foot', 'pedestrian', 'square']);
/** The trace source of a polygon by class (sourceTrace.ts; a red rijbaan section is 'fietsstraat'). */
const BGT_SOURCE: Record<RoadClass, GroundSource> = { carriage: 'bgtCarriage', parking: 'bgtParking', foot: 'bgtFoot', pedestrian: 'bgtPedestrian', cycle: 'bgtCycle', driveway: 'bgtDriveway', island: 'bgtIsland', berm: 'bgtBerm', verge: 'bgtVerge', square: 'bgtSquare' };

/** Sidewalk top over the relief: osmGround's raised sidewalk band (LIFT.raisedBase + KERB_M 0.11). */
export const SIDEWALK_TOP = LIFT.raisedBase + 0.11;
/** Lift over the relief per class, metres: the same planes the OSM bands use, so a band and a polygon never z-fight by class. */
export const ROAD_LIFT: Record<RoadClass, number> = {
  carriage: LIFT.carriageway, parking: LIFT.carriageway, cycle: LIFT.path, foot: SIDEWALK_TOP, pedestrian: SIDEWALK_TOP, driveway: SIDEWALK_TOP,
  // Version-2 classes (roads lane R1): at pavement level, the kerb against the carriageway as the footway has it.
  island: SIDEWALK_TOP, berm: SIDEWALK_TOP, verge: SIDEWALK_TOP, square: SIDEWALK_TOP,
};
/** The lift of a polygon: its class's, or the carriageway's for one drawn flush with the road (roadVerges.ts, RoadSurface.f). */
export const surfaceLift = (cls: RoadClass, flush: boolean): number => (flush && ROAD_LIFT[cls] > LIFT.carriageway ? LIFT.carriageway : ROAD_LIFT[cls]);
/**
 * The kerb face runs from the sidewalk top down into the ground: 10 cm under the carriageway's lift, on a bridge 1 cm (its
 * deck is thin). It was 1 cm everywhere until 2026-12-23, but the street's triangles lie up to 5 cm under the relief
 * (DRAPE_MISS_M), so in one kilometre square 3.7 of 60 km of kerb stood over a thin line of sky (Erasmusgracht 52.37534, 4.84756).
 */
export const KERB_FACE_BOTTOM = LIFT.carriageway - 0.1, BRIDGE_KERB_BOTTOM = LIFT.carriageway - 0.01;
/** Granite kerb line width (as streets.ts draws along raised bands). */
export const KERB_LINE_M = 0.25;
/** Either side of a kerb line the class is read this far off it. */
export const KERB_PROBE_M = 0.2;
/** kerbLevels: the point and four probes KERB_PROBE_M round it (a kerb lies on a polygon's edge). */
const KERB_LEVEL_PROBES: readonly (readonly [number, number])[] = [[0, 0], [KERB_PROBE_M, 0], [-KERB_PROBE_M, 0], [0, KERB_PROBE_M], [0, -KERB_PROBE_M]];

const isLow = (c: RoadClass | null) => c !== null && (KERB_LOW_CLASSES as readonly RoadClass[]).includes(c);
/** The fast lookup raster's texel (metres): paint and rails end within a quarter metre of the kerb. */
export const FAST_RES_M = 0.5;
/**
 * Ground polygons (h = 0): a triangle is split while the land at an edge midpoint or the centroid lies more than
 * `sag` under its plane (the land would show through: the lift minus a margin) or more than `float` over it (a plane
 * over a hollow would swallow the markings the band model lays on the land surface). Only the carriageway carries
 * paint, lane ribbons and rails, which in roads mode take ROAD_MARK_LIFT above its plane's float; the pavements carry the
 * kerb lines (KERB_TOP). The fietspad and the parkeervlak carry neither and floated freely until 2026-12-23: beside a
 * ramp a bay stood 15 cm over the asphalt (Wielingenstraat 52.344544, 4.885958) and on an embankment an 80 m bay tore
 * by 37 cm between two of its own triangles (Erasmusgracht 52.375707, 4.843696). Bounding both costs 0.5 % triangles.
 * DRAPE_MAX_EDGE caps the chord, DRAPE_MIN_EDGE is the finest split. Measured on -3_-1 against the cell without
 * roads (lane roads-runtime 2026-10-16): every class two-sided at 0.012 1.30×; carriageway 0.02, fietspad and
 * parkeervlak free 1.15× (1.10× with the land culled under several polygons and no pockets on the survey); earlier,
 * cutting the polygons along the land grid's facets (exact) 2.2–2.7×, earcut's slivers crossing many facets each.
 */
export const DRAPE_TOL: Record<RoadClass, { sag: number; float: number }> = {
  carriage: { sag: ROAD_LIFT.carriage - 0.008, float: 0.02 }, parking: { sag: ROAD_LIFT.parking - 0.008, float: 0.03 }, cycle: { sag: ROAD_LIFT.cycle - 0.008, float: 0.03 },
  foot: { sag: 0.1, float: 0.03 }, pedestrian: { sag: 0.1, float: 0.03 }, driveway: { sag: 0.1, float: 0.03 },
  island: { sag: 0.1, float: 0.03 }, berm: { sag: 0.1, float: 0.03 }, verge: { sag: 0.1, float: 0.03 }, square: { sag: 0.1, float: 0.03 },
};
/** A flush polygon (surfaceLift) lies as low over the land as the carriageway: its sag tolerance, the pavement's float. */
const FLUSH_TOL = { sag: ROAD_LIFT.carriage - 0.008, float: 0.03 } as const;
export const DRAPE_MAX_EDGE_M = 24, DRAPE_MIN_EDGE_M = 3;
/**
 * redDedupe: the fietspad polygon's drape float bounded like the carriageway's (was free: over a hollow its plane rose
 * past the zebra paint, ROAD_MARK_LIFT.paint 0.062, that crosses it). Its lift stays ROAD_LIFT.cycle: the brief's +6 cm
 * over the carriageway put the red over every zebra across a fietspad (measured at the IJ-side bus station, lane R5-C1);
 * the fietspad meets the asphalt edge to edge, so no plan area of it lies under the grey (probe-bridge-roads).
 */
export const RED_CYCLE_TOL = { sag: ROAD_LIFT.cycle - 0.008, float: 0.02 } as const;
/** On coarse relief a triangle under this many square data steps is not split (drapeAdaptive `minArea`). */
export const DRAPE_MIN_AREA_STEPS = 0.5;
/**
 * Lane G1 item B (`roadStrips`): the min-area gate holds only for a compact triangle, its longest edge within this many
 * data steps. A long strip under the area (a verge or a footway 0.5 m wide and 20 m long is 5 m2) is tested like any
 * other triangle: unsplit, its plane cut through the relief between its ends.
 */
export const ROAD_STRIP_GATE_STEPS = 2;
/**
 * The kerb wall's top and the granite line over SIDEWALK_TOP: the pavement plane may float DRAPE_TOL.foot.float over
 * the land, so the wall reaches above it (a kerb stone's lip where it does not) and the line lies over both.
 */
export const KERB_TOP = SIDEWALK_TOP + DRAPE_TOL.foot.float, KERB_LINE_Z = KERB_TOP + 0.004;
/** Deck polygons (h ≥ 1) follow the hump both ways: a 1 m hump over 20 m sags 25 cm under an 8 m chord. */
export const DECK_DRAPE_TOL_M = 0.01, DECK_DRAPE_MAX_EDGE_M = 6;
/**
 * Kerb runs are simplified to this before drawing (the survey's 0.1 m vertices are 4 triangles each), then
 * densified where the relief bends more than KERB_RELIEF_TOL_M off the chord, no finer than the relief's data step
 * and no coarser than DRAPE_MAX_EDGE_M (roads lane R1: a fixed 4 m step was 1.2 triangles per metre on graded streets).
 * It was 0.2 m until 2026-12-25, but the pavement's own edge is not simplified: along 12 % of the kerb the pavement stuck
 * out in front of the stone with nothing under it (David, Saltetstraat: "part meets the street, parts doesn't").
 * What a run is (its sides, on a deck or under it, where it stops) is still read along the line at KERB_READ_M; only the
 * stone follows the finer one. Read along the finer line, the middle of a 264 m run fell on a bridge it passes under, and
 * its kerb lay across the footway below (Hoogoorddreef 52.312506, 4.952431).
 */
export const KERB_SIMPLIFY_M = 0.05, KERB_READ_M = 0.2, KERB_RELIEF_TOL_M = 0.02, KERB_PROBE_STEP_M = 4;
/**
 * A `touch` cell (gameGround.ts, CANAL-RECALL-7): the far ring on a touch device. Its polygons drape at
 * TOUCH_DRAPE_TOL_SCALE × DRAPE_TOL and never split finer than TOUCH_MIN_EDGE_SCALE × DRAPE_MIN_EDGE_M, and its kerbs
 * simplify at TOUCH_KERB_SIMPLIFY_SCALE × KERB_SIMPLIFY_M with TOUCH_KERB_RELIEF_SCALE × KERB_RELIEF_TOL_M stations.
 * Measured 2026-10-27 at the Westerkerk place (scripts/gpu-load-ipad.mjs). Every polygon and kerb is still drawn: the
 * footprint never changes, only the number of vertices following the relief.
 */
export const TOUCH_DRAPE_TOL_SCALE = 8, TOUCH_MIN_EDGE_SCALE = 4, TOUCH_KERB_SIMPLIFY_SCALE = 20, TOUCH_KERB_RELIEF_SCALE = 6;
/**
 * The kerb's shadow line (issue #52, user 2026-10-24: "no kerbs or edges anywhere, so the whole junction reads as a
 * diagram"; islands "flat lighter grey slabs with no kerb"): a dark strip on the low side at the foot of every sided
 * kerb face. The 11 cm face is a few pixels from the chase camera and lit like the pavement; on the panoramas
 * (Haarlemmerplein, the Nassaukade bascule) and the 8 cm orthophoto every kerb reads as a dark line where its shaded
 * face and the gutter meet the road. Drawn in the kerb mesh with a vertex tint (the kerb material multiplies it), so
 * it costs no draw call: the tint takes the kerb tone to the rails' dark-groove tone.
 */
export const KERB_SHADOW_M = 0.45;
/** The shadow line's vertex tint (sRGB 0..1): the palette's dark groove over its kerb tone, per channel. */
export function kerbShadowTint(palette: GroundPalette = groundPalette(GROUND_LOOK_DEFAULT), look: RoadLookId | null = null): [number, number, number] {
  const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const groove = roadLookTones(palette.street, look).kerbShadow, kerb = rgb(palette.street.kerb);
  return [0, 1, 2].map(c => Math.min(1, groove[c] / Math.max(1, kerb[c]))) as [number, number, number];
}
let KERB_SHADOW_TINT = kerbShadowTint();
type Tint = [number, number, number];
/**
 * The shadow's outer end per low-side surface (lane road-look-continuity 2026-10-29): the kerb mesh is opaque and
 * tinted from the kerb tone, so a ramp to white would end in a light granite strip on the road. It ends in the low
 * side's own base over the kerb tone instead (the textures mip to their base at chase distance), so the shadow fades
 * into the asphalt, klinker or red path. `look`: the road look option under review (groundLook ROAD_LOOK_OPTIONS).
 */
export function kerbShadowEnds(palette: GroundPalette = groundPalette(GROUND_LOOK_DEFAULT), look: RoadLookId | null = null): Partial<Record<RoadLayer, Tint>> {
  const rgb = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16));
  const kerb = rgb(palette.street.kerb), over = (c: readonly number[]): Tint => [0, 1, 2].map(i => Math.min(1, c[i] / Math.max(1, kerb[i]))) as Tint;
  const t = roadLookTones(palette.street, look);
  return { asphalt: over(t.asphalt), klinker: over(t.klinker), cycle: over(palette.street.cycle.base), gravel: over(palette.tones.gravel), paving: over(t.pavement) };
}
let KERB_SHADOW_ENDS = kerbShadowEnds();
/** The ends in use and the kerb's own tone, for the paving looks (paving/applyLooks.ts KerbEnds). */
export const kerbEndTones = () => ({ ends: KERB_SHADOW_ENDS as Partial<Record<string, readonly number[]>>, kerb: [1, 3, 5].map(i => parseInt(groundPalette(GROUND_LOOK_DEFAULT).street.kerb.slice(i, i + 2), 16)) });
/** The worker's road look option (groundWorker init `roadLook`): the shadow ramps end in that option's tones. */
export function setKerbShadowRoadLook(look: RoadLookId | null): void {
  KERB_SHADOW_ENDS = kerbShadowEnds(groundPalette(GROUND_LOOK_DEFAULT), look); KERB_SHADOW_TINT = kerbShadowTint(groundPalette(GROUND_LOOK_DEFAULT), look);
  kerbShadowWidth = look ? ROAD_LOOK_OPTIONS[look].kerbShadowM : KERB_SHADOW_M;
}
/**
 * kerbGutter (lane street-fixes-20261211, feedback 92c11038 De Clercqstraat, 82a2c4e9 Nicolaas Beetsstraat: "black-ish
 * shading that moves when I move the camera"; 1c053e46 and 3802ecd9 showed the same band in red). Measured at the notes'
 * first-person poses (pitch 85, eye 1.6 m), with and without the sun's shadow map (identical: not a cast shadow): the
 * band is the kerb shadow ramp. Road look B made it 0.8 m wide so the step reads from the phone's chase camera; it is an
 * untextured vertex-tinted strip in the kerb material, so from the rider's eye it reads as a metre-wide smooth smudge
 * over the klinkers and the cycle path, its apparent size swinging with the view, and a 30 % tail (round 1 of this
 * trial) still drew the smooth strip. The panoramas show a gutter: a dark line a hand wide at the foot of the face.
 * KERB_GUTTER draws only that, on the kerb's face itself: its own tone at the top, `shade` of it where the street lies.
 * Until 2026-12-25 it was a strip 0.2 m wide on the road, 2 to 4 cm over it: beside the kerb it read as a gap (David, Dam
 * 52.37255, 4.89255: "the curb doesn't meet the road"), and it broke off wherever something higher covered it (Saltetstraat,
 * Burgemeester De Vlugtlaan). A shade on the face cannot hang loose, and it costs no triangles.
 */
export const KERB_GUTTER = { shade: 0.42 } as const;
/** The grey at a face's lower edge, `bottom` over the relief, that makes it KERB_GUTTER.shade at the street's lift. */
export const kerbFootTint = (bottom: number): Tint => { const t = Math.max(0, 1 - (1 - KERB_GUTTER.shade) * (KERB_TOP - bottom) / (KERB_TOP - LIFT.carriageway)); return [t, t, t]; };
/**
 * kerbEnds (lane street-fixes-20261211, feedback 1c053e46 Jacob van Lennepstraat "why is there only a little sliver of
 * red here?" and 3802ecd9 Brederodestraat): the shadow ramp ends in the low side's own tone so it fades into it, but the
 * tone was read once per kerb run, at its middle station. A run that bends round a corner from a klinker street onto a
 * red fietspad (or the reverse) drew its whole length ending in that one surface's tone: 0.8 m of red along a klinker
 * street's kerb with no cycle path, read as a sliver of cycle lane. Per vertex of the drawn line the low side is probed
 * KERB_PROBE_M out (as the run's own probe) and the line split where the tone changes; a vertex whose probe finds no low
 * surface keeps its neighbour's. Pieces share their joint vertex, so the ribbons meet.
 */
export function kerbEndPieces(line: readonly Vec2[], into: number, fallback: Tint, _cls: RoadClass, endAt: (x: number, y: number) => Tint | null): { pts: Vec2[]; end: Tint }[] {
  if (line.length < 2) return [{ pts: line.slice(), end: fallback }];
  const ends: (Tint | null)[] = line.map((p, i) => {
    const a = line[Math.max(0, i - 1)], b = line[Math.min(line.length - 1, i + 1)], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1;
    const nx = -dy / l, ny = dx / l; // way-left
    return endAt(p[0] - into * nx * KERB_PROBE_M, p[1] - into * ny * KERB_PROBE_M);
  });
  // Fill the unknowns from the nearest known neighbour (forward, then back), else the run's own tone.
  for (let i = 1; i < ends.length; i++) if (!ends[i] && ends[i - 1]) ends[i] = ends[i - 1];
  for (let i = ends.length - 2; i >= 0; i--) if (!ends[i] && ends[i + 1]) ends[i] = ends[i + 1];
  const tone = ends.map(e => e ?? fallback), same = (a: Tint, b: Tint) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];
  // Segment [i - 1, i] takes its start vertex's tone; a piece runs while that tone holds.
  const out: { pts: Vec2[]; end: Tint }[] = [];
  let from = 0;
  for (let i = 1; i < line.length; i++) {
    if (i === line.length - 1 || !same(tone[i], tone[from])) { out.push({ pts: line.slice(from, i + 1) as Vec2[], end: tone[from] }); from = i; }
  }
  return out.length ? out : [{ pts: line.slice(), end: fallback }];
}
/** The shadow ramp's width: KERB_SHADOW_M, or the road look option's (round 2: 0.45 m did not read at 1:1 on the phone). */
let kerbShadowWidth = KERB_SHADOW_M;

/**
 * Lane fb-bridges-20261119 (`deckSideFine`, feedback 3b8ca68b "slight breaks in the bridge road", De Clercqstraat over
 * the Da Costagracht): a ground-level (h 0) polygon running across a measured deck's lateral edge climbs the deck's
 * DECK_BLEND_M blend (0.6 m in 0.75 m on BRU0108). Its 3 m minimum edge (DRAPE_MIN_EDGE_M) left a chord 12-15 cm under the
 * surface there and the deck top showed through the asphalt as thin lines across the carriageway. A triangle touching
 * that blend splits on to `minEdge` while it is off the surface by more than the tolerance.
 */
export interface DeckSideFine { minEdge: number; at: (x: number, y: number) => number }
/** deckSideFine's minimum edge, metres: the chord error on the steepest blend (0.6 m over DECK_BLEND_M) stays under 2 cm. */
export const DECK_SIDE_MIN_EDGE_M = 0.15;

/** What a bridge may carry, besides a carriageway, for a square below to be cut under it where it is carried up onto the deck: a metre of one lay
 * across the cycle path of a bridge for cycles and walkers alone (52.404592, 4.925632). */
const CARRIED_ON: ReadonlySet<string> = new Set(['cycle', 'foot', 'pedestrian', 'island']);
/**
 * Under the finest split, or the coarse relief's area gate, a triangle is still halved, down to DRAPE_MISS_EDGE_M, but
 * only while it misses the surface by more than this (m): on a bend in a steep slope 3 m triangles cut the corner by 11 cm, and the red lane strip over them, one row a
 * metre, showed the sky under its edge (Erasmusgracht 52.37512, 4.84325). On the road at the end of a deck over dry land (`calm`) only down to DRAPE_CALM_EDGE_M: its end
 * climbs 25 cm in 2.5 m, which the long triangles lay over as a slope and the short ones as a sill (Gooiseweg 52.316807, 4.9633).
 */
export const DRAPE_MISS_M = 0.05, DRAPE_MISS_EDGE_M = 0.75, DRAPE_CALM_EDGE_M = 4;
/** The same for a pavement or a square there: a piece of it under the deck shows its edge through the road above when it is cut finer (wayDecks.ts calmZones). */
export const DRAPE_CALM_WALK_EDGE_M = 8;
/** A stretch of a kerb on a deck of fewer stations than this (KERB_PROBE_STEP_M) is no part of its own. */
const DECK_STRETCH_MIN = 3;
/** A kerb of `n` steps cut where it goes on to a deck and off it: `on` the steps (1..n) on the deck, as pairs of the first and last station of each part. */
export function deckStretches(n: number, on: readonly number[]): [number, number][] {
  const deck = new Set(on), cuts = new Set([0, n]);
  for (let i = 1; i <= n;) {
    let j = i; while (j <= n && deck.has(j) === deck.has(i)) j++;
    if (deck.has(i) && j - i >= DECK_STRETCH_MIN) { cuts.add(i - 1); cuts.add(j - 1); }
    i = j;
  }
  const at = [...cuts].sort((a, b) => a - b);
  return at.slice(1).map((b, i) => [at[i], b]);
}

/** The shortest piece of a kerb line cut for that reason (densifyOnRelief `minStep`), metres. */
export const KERB_MISS_STEP_M = 0.5;

/**
 * Earcut triangles draped where the relief needs it: a triangle is split at its longest edge while that edge is
 * longer than `maxEdge`, or longer than `minEdge` with the surface at any edge's midpoint or the centroid more than
 * `tol` off the triangle's plane (`sagOnly`: only a surface rising over the plane counts, the land showing through;
 * a plane floating over a hollow is left). parks.ts drapeBisect splits by length alone (8 m), which on the survey's
 * slivers cost 3.4× the earcut triangles of a cell (203k against 60k on -2_-1); streets are graded flat, so most
 * triangles pass the test unsplit, and the ramps, humps and quay edges get the splits. Testing the longest edge alone
 * left the Kinkerstraat asphalt 2.3 cm under the land at a quay mouth. A triangle under `minArea` m² splits by
 * `maxEdge` alone. Winding CCW from above, as drapeBisect.
 */
export function drapeAdaptive(m: MeshArrays, coords: ArrayLike<number>, tris: ArrayLike<number>, height: HeightFn, lift: number, maxEdge: number, tol: number, minEdge: number, floatTol = tol, minArea = 0, gateEdge = Infinity, fine?: DeckSideFine, sealCtx?: DrapeSealCtx, missEdge = Infinity, calm?: (x: number, y: number) => boolean, calmEdge = DRAPE_CALM_EDGE_M): void {
  const max2 = maxEdge * maxEdge, min2 = minEdge * minEdge, area2 = 2 * minArea, gate2 = gateEdge * gateEdge, fine2 = fine ? fine.minEdge * fine.minEdge : Infinity;
  /** deckSideFine: the triangle (its corners or the longest edge's midpoint) touches a deck's lateral blend (0 < w < 1, or a corner on and a corner off). */
  const blend = (x1: number, y1: number, x2: number, y2: number, x3: number, y3: number, mx: number, my: number): boolean => {
    let lo = Infinity, hi = -Infinity;
    for (const w of [fine!.at(x1, y1), fine!.at(x2, y2), fine!.at(x3, y3), fine!.at(mx, my)]) { lo = Math.min(lo, w); hi = Math.max(hi, w); if (w > 0 && w < 1) return true; }
    return hi > 0 && lo < 1;
  };
  // Each corner carries its height and its emitted vertex (-1: not yet): the earcut corners are drawn once and shared
  // by every triangle on them, and every height is asked once per corner (the tested midpoint becomes the split's).
  const nv = coords.length >> 1, zs = new Float64Array(nv), ids = new Int32Array(nv).fill(-1);
  for (let v = 0; v < nv; v++) zs[v] = height(coords[v * 2], coords[v * 2 + 1]);
  const stack: number[] = [];
  const miss2 = missEdge * missEdge, calm2 = calmEdge * calmEdge, off = (d: number, missed: boolean) => (missed ? Math.abs(d) > DRAPE_MISS_M : d > tol || -d > floatTol);
  // drapeSeal.ts (a `sealCtx`): the split points (x,y → z) and the leaves (12 numbers each), sealed after the build.
  const seal = !!sealCtx, splitAt = sealCtx ? sealCtx.splitAt : null, leaves: number[] = [];
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t], b0 = tris[t + 1], c0 = tris[t + 2];
    const cross = (coords[b0 * 2] - coords[a * 2]) * (coords[c0 * 2 + 1] - coords[a * 2 + 1]) - (coords[b0 * 2 + 1] - coords[a * 2 + 1]) * (coords[c0 * 2] - coords[a * 2]);
    // earcut's zero-area triangles on a ring's repeated or collinear vertices: nothing to draw (a sliver of one surface
    // lying on its neighbour's edge, under the pavement, in the junction-overlap probe).
    if (Math.abs(cross) < 1e-6) continue;
    const ccw = cross > 0;
    const b = ccw ? b0 : c0, c = ccw ? c0 : b0;
    // Corner records (x, y, z, earcut index or -1) × 3.
    stack.push(coords[a * 2], coords[a * 2 + 1], zs[a], a, coords[b * 2], coords[b * 2 + 1], zs[b], b, coords[c * 2], coords[c * 2 + 1], zs[c], c);
    while (stack.length) {
      const k3 = stack.pop()!, z3 = stack.pop()!, y3 = stack.pop()!, x3 = stack.pop()!, k2 = stack.pop()!, z2 = stack.pop()!, y2 = stack.pop()!, x2 = stack.pop()!, k1 = stack.pop()!, z1 = stack.pop()!, y1 = stack.pop()!, x1 = stack.pop()!;
      const e1 = (x2 - x1) ** 2 + (y2 - y1) ** 2, e2 = (x3 - x2) ** 2 + (y3 - y2) ** 2, e3 = (x1 - x3) ** 2 + (y1 - y3) ** 2;
      const longest = Math.max(e1, e2, e3), edge = longest === e1 ? 1 : longest === e2 ? 2 : 3;
      // The longest edge's midpoint first: its height is the split vertex's if the triangle splits.
      const mx = edge === 1 ? (x1 + x2) / 2 : edge === 2 ? (x2 + x3) / 2 : (x3 + x1) / 2, my = edge === 1 ? (y1 + y2) / 2 : edge === 2 ? (y2 + y3) / 2 : (y3 + y1) / 2;
      let mz = NaN, split = longest > max2, missed = false;
      if (!split && ((longest > min2 ? (!area2 || longest > gate2 || Math.abs((x2 - x1) * (y3 - y1) - (y2 - y1) * (x3 - x1)) > area2) : longest > fine2 && blend(x1, y1, x2, y2, x3, y3, mx, my)) || (missed = longest > miss2 && (longest > calm2 || !(calm && (calm(mx, my) || calm(x1, y1) || calm(x2, y2) || calm(x3, y3))))))) {
        const bad = (d: number) => off(d, missed);
        mz = height(mx, my);
        split = bad(mz - (edge === 1 ? (z1 + z2) : edge === 2 ? (z2 + z3) : (z3 + z1)) / 2)
          || (edge !== 1 && bad(height((x1 + x2) / 2, (y1 + y2) / 2) - (z1 + z2) / 2))
          || (edge !== 2 && bad(height((x2 + x3) / 2, (y2 + y3) / 2) - (z2 + z3) / 2))
          || (edge !== 3 && bad(height((x3 + x1) / 2, (y3 + y1) / 2) - (z3 + z1) / 2))
          || bad(height((x1 + x2 + x3) / 3, (y1 + y2 + y3) / 3) - (z1 + z2 + z3) / 3);
      }
      if (!split || stack.length > 1.2e6) {
        if (seal) { leaves.push(x1, y1, z1, k1, x2, y2, z2, k2, x3, y3, z3, k3); continue; }
        const i = k1 >= 0 ? (ids[k1] >= 0 ? ids[k1] : (ids[k1] = vertex(m, x1, y1, z1 + lift))) : vertex(m, x1, y1, z1 + lift);
        const j = k2 >= 0 ? (ids[k2] >= 0 ? ids[k2] : (ids[k2] = vertex(m, x2, y2, z2 + lift))) : vertex(m, x2, y2, z2 + lift);
        const k = k3 >= 0 ? (ids[k3] >= 0 ? ids[k3] : (ids[k3] = vertex(m, x3, y3, z3 + lift))) : vertex(m, x3, y3, z3 + lift);
        m.indices.push(i, j, k);
        continue;
      }
      if (Number.isNaN(mz)) mz = height(mx, my);
      if (splitAt) splitAt.set(`${mx},${my}`, mz);
      if (edge === 1) stack.push(x1, y1, z1, k1, mx, my, mz, -1, x3, y3, z3, k3, mx, my, mz, -1, x2, y2, z2, k2, x3, y3, z3, k3);
      else if (edge === 2) stack.push(x1, y1, z1, k1, x2, y2, z2, k2, mx, my, mz, -1, x1, y1, z1, k1, mx, my, mz, -1, x3, y3, z3, k3);
      else stack.push(x1, y1, z1, k1, x2, y2, z2, k2, mx, my, mz, -1, mx, my, mz, -1, x2, y2, z2, k2, x3, y3, z3, k3);
    }
  }
  if (sealCtx) sealCtx.jobs.push(() => sealLeaves(m, leaves, ids, height, lift, splitAt!));
}

/**
 * drapeSeal.ts: draw the leaves; a leaf with split points on an edge is fanned from the corner opposite that edge
 * through them (each piece keeps the leaf's height over that edge, so no thin shard), the pieces sealed in turn against
 * the split points on their own edges. A split point takes this polygon's own height there (`height`), not the
 * neighbour's: across a deck end the neighbour drapes on another surface (OSM7377715, the Coentunnelcircuit).
 */
function sealLeaves(m: MeshArrays, leaves: readonly number[], ids: Int32Array, height: HeightFn, lift: number, splitAt: ReadonlyMap<string, number>): void {
  const corner = (k: number, x: number, y: number, z: number) => (k >= 0 ? (ids[k] >= 0 ? ids[k] : (ids[k] = vertex(m, x, y, z + lift))) : vertex(m, x, y, z + lift));
  /** The split points on edge p→q in order (the neighbours' midpoints, recursively). */
  const onEdge = (px: number, py: number, qx: number, qy: number, out: number[], depth = 0): void => {
    if (depth > 12) return;
    const mx = (px + qx) / 2, my = (py + qy) / 2;
    // A neighbour may have split the edge from either end: (p+q)/2 and (q+p)/2 are the same float.
    if (!splitAt.has(`${mx},${my}`)) return;
    onEdge(px, py, mx, my, out, depth + 1);
    out.push(mx, my);
    onEdge(mx, my, qx, qy, out, depth + 1);
  };
  type P = { x: number; y: number; v: number };
  const seal = (a: P, b: P, c: P, depth: number): void => {
    const tri: P[] = [a, b, c];
    if (depth < 4) for (let e = 0; e < 3; e++) {
      const p = tri[e], q = tri[(e + 1) % 3], o = tri[(e + 2) % 3], pts: number[] = [];
      onEdge(p.x, p.y, q.x, q.y, pts);
      if (!pts.length) continue;
      const chain: P[] = [p];
      for (let i = 0; i < pts.length; i += 2) chain.push({ x: pts[i], y: pts[i + 1], v: vertex(m, pts[i], pts[i + 1], height(pts[i], pts[i + 1]) + lift) });
      chain.push(q);
      // (p, q, o) is CCW, so is every (chain[i], chain[i + 1], o).
      for (let i = 0; i + 1 < chain.length; i++) seal(chain[i], chain[i + 1], o, depth + 1);
      return;
    }
    m.indices.push(a.v, b.v, c.v);
  };
  for (let l = 0; l < leaves.length; l += 12) {
    const x1 = leaves[l], y1 = leaves[l + 1], z1 = leaves[l + 2], k1 = leaves[l + 3], x2 = leaves[l + 4], y2 = leaves[l + 5], z2 = leaves[l + 6], k2 = leaves[l + 7], x3 = leaves[l + 8], y3 = leaves[l + 9], z3 = leaves[l + 10], k3 = leaves[l + 11];
    const a = { x: x1, y: y1, v: corner(k1, x1, y1, z1) }, b = { x: x2, y: y2, v: corner(k2, x2, y2, z2) }, c = { x: x3, y: y3, v: corner(k3, x3, y3, z3) };
    if (!splitAt.size) { m.indices.push(a.v, b.v, c.v); continue; }
    seal(a, b, c, 0);
  }
}

/** A height function memoised on a 1 cm grid of its arguments (the drape asks the same points many times). */
export function memoHeight(height: HeightFn): HeightFn {
  const cache = new Map<number, number>();
  return (x, y) => {
    const k = (Math.round(x * 100) + 8_388_608) * 16_777_216 + (Math.round(y * 100) + 8_388_608);
    let z = cache.get(k);
    if (z === undefined) { z = height(x, y); cache.set(k, z); }
    return z;
  };
}

/** Douglas–Peucker on an open polyline, `tol` metres. */
export function simplifyLine(pts: readonly Vec2[], tol: number): Vec2[] {
  if (pts.length <= 2) return pts.map(p => [p[0], p[1]] as Vec2);
  const keep = new Array<boolean>(pts.length).fill(false);
  keep[0] = true; keep[pts.length - 1] = true;
  const todo: [number, number][] = [[0, pts.length - 1]];
  while (todo.length) {
    const [a, b] = todo.pop()!;
    if (b - a < 2) continue;
    const p = pts[a], q = pts[b], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
    let worst = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = l > 1e-9 ? Math.abs((pts[i][0] - p[0]) * dy - (pts[i][1] - p[1]) * dx) / l : Math.hypot(pts[i][0] - p[0], pts[i][1] - p[1]);
      if (d > worst) { worst = d; at = i; }
    }
    if (worst > tol && at > 0) { keep[at] = true; todo.push([a, at], [at, b]); }
  }
  return pts.filter((_, i) => keep[i]).map(p => [p[0], p[1]] as Vec2);
}

/**
 * Point lookup over the roads-v1 polygons of a cell neighbourhood (parks.ts SurfaceIndex over RoadSurface
 * records). Polygons [0, own) are the first cell's: the ones its build draws.
 */
/** Largest footway polygon between parking bays that draws as street (RoadIndex.parkingIslands). */
export const PARKING_ISLAND_MAX_M2 = 40;
/** Largest footway polygon across a carriageway at a crossing that draws as the carriageway (RoadIndex.crossingStrips). */
export const CROSSING_STRIP_MAX_M2 = 120;
/** A crossing strip's edges against the carriageway run across the road: within this of the road's normal. */
export const CROSS_EDGE_DEG = 30;
export class RoadIndex extends SurfaceIndex<RoadSurface> {
  /** `within`: the neighbours' polygons only where the build can ask (the cell, its own ways' reach): earcut of the full 3×3 was a fifth of the roads cost. */
  constructor(cells: readonly (RoadCell | null | undefined)[], within?: readonly [number, number, number, number], deferred = false) { super(cells, () => true, within, deferred); }
  /** The same index built a step per task (`pace` between steps). */
  static paced(cells: readonly (RoadCell | null | undefined)[], within: readonly [number, number, number, number] | undefined, pace: () => Promise<void>, fine = false): Promise<RoadIndex> {
    return SurfaceIndex.pacedSteps(new RoadIndex(cells, within, true), pace, fine);
  }

  /** Meshes the runtime overrides (parkingIslands): polygon id → mesh. */
  private readonly meshOver = new Map<number, RoadMesh>();
  /**
   * The mesh polygon `k` is drawn with: the extract's (which decides a fietsstraat's red per section, roadCells
   * fietsstraatSection), unless parkingIslands overrode it.
   */
  mesh(k: number): RoadMesh { return this.meshOver.get(k) ?? this.records[k].k; }

  /** Classes the runtime overrides (parkingIslands): polygon id → class drawn. */
  private readonly classOver = new Map<number, RoadClass>();
  /** True when parkingIslands, crossingStrips or zonePlateaus overrode at least one polygon's class. */
  get hasClassOverrides(): boolean { return this.classOver.size > 0; }
  /** The class polygon `k` is drawn and probed as (the extract's, unless overridden). */
  drawClass(k: number): RoadClass { return this.classOver.get(k) ?? this.records[k].c; }
  /** Is polygon `k` drawn at the sidewalk top (a pavement-level class that is not flush with the road)? */
  raised(k: number): boolean { return surfaceLift(this.drawClass(k), this.records[k].f === 1) === SIDEWALK_TOP; }
  /** zonePlateaus.ts (GROUND_TRIALS `zonePlateaus`): road-level polygons drawn as plateaus of their pedestrian zone → the layer they keep. */
  private readonly plateauLayer = new Map<number, RoadLayer>();
  /** The layer a plateau keeps (its road-level surface), or undefined for any other polygon. */
  plateauLayerOf(k: number): RoadLayer | undefined { return this.plateauLayer.get(k); }
  /** Is the ground polygon under (x, y) a zone plateau? */
  plateauAt(x: number, y: number): boolean { if (!this.plateauLayer.size) return false; const k = this.findAtLevel(x, y, false); return k >= 0 && this.plateauLayer.has(k); }
  /**
   * zonePlateaus.ts: road-level polygons (carriage, parking; not a fietsstraat) lying in a pedestrian zone are drawn at
   * the zone's level as plateaus (drawClass `pedestrian`, their own surface kept). `trams`: tram track lines; a polygon
   * a track passes through stays at road level. Returns the count.
   */
  zonePlateaus(trams: readonly (readonly Vec2[])[] = []): number {
    let n = 0;
    const sideOf = (k: number) => (mx: number, my: number, nx: number, ny: number): EdgeSide => {
      for (const s of [1, -1]) {
        const hit = this.findAll(mx + s * nx * ZONE_PLATEAU_PROBE_M, my + s * ny * ZONE_PLATEAU_PROBE_M).find(j => j !== k && this.records[j].h === 0);
        if (hit === undefined) continue;
        const c = this.drawClass(hit);
        return this.plateauLayer.has(hit) || c === 'pedestrian' ? 'zone' : isLow(c) ? 'low' : 'high';
      }
      return null;
    };
    for (let pass = 0; pass < ZONE_PLATEAU_PASSES; pass++) {
      const joined: number[] = [];
      for (let k = 0; k < this.records.length; k++) {
        if (this.records[k].h !== 0 || this.plateauLayer.has(k)) continue;
        const c = this.drawClass(k);
        if ((c !== 'carriage' && c !== 'parking') || this.mesh(k) === 'cycle') continue;
        const ring = this.ringsOf(k)[0];
        if (!ring || ring.length < 3 || ringArea(ring) > ZONE_PLATEAU_MAX_M2) continue;
        if (!plateauVerdict(ring, sideOf(k)).plateau || (trams.length && linesThroughRing(ring, trams, ZONE_PLATEAU_TRAM_M))) continue;
        joined.push(k);
      }
      // A pass decides on the previous passes' plateaus only (order-free within a pass).
      for (const k of joined) { this.plateauLayer.set(k, surfaceLayer(this.drawClass(k), this.mesh(k))); this.classOver.set(k, 'pedestrian'); n++; }
      if (!joined.length) break;
    }
    return n;
  }
  /** The edges of the own plateaus against a road-level neighbour, as kerb runs (the survey has no kerb there). */
  plateauKerbRuns(): Vec2[][] {
    const out: Vec2[][] = [];
    if (!this.plateauLayer.size) return out;
    for (let k = 0; k < this.own; k++) {
      if (!this.plateauLayer.has(k)) continue;
      const ring = this.ringsOf(k)[0];
      let run: Vec2[] = [];
      const flush = () => { if (run.length >= 2) out.push(run); run = []; };
      for (let i = 0; i < ring.length; i++) {
        const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
        const nx = len ? -(b[1] - a[1]) / len : 0, ny = len ? (b[0] - a[0]) / len : 0, mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2;
        let low = false;
        if (len >= 0.05) for (const s of [1, -1]) {
          const hit = this.findAll(mx + s * nx * ZONE_PLATEAU_PROBE_M, my + s * ny * ZONE_PLATEAU_PROBE_M).find(j => j !== k && this.records[j].h === 0);
          if (hit === undefined) continue;
          low = isLow(this.drawClass(hit)) && !this.plateauLayer.has(hit);
          break;
        }
        if (!low) { flush(); continue; }
        if (!run.length) run.push([a[0], a[1]]);
        run.push([b[0], b[1]]);
      }
      flush();
    }
    return out;
  }
  /**
   * Rijbaan sections the extract paints red as a fietsstraat (roadCells fietsstraatSection) where the orthophoto shows
   * grey asphalt (photoEvidence greyFiets: one interior point per section): drawn as asphalt. Lane roads-lanes
   * 2026-10-23: the Marnixstraat busway by the Frederik Hendrikplantsoen read 44 % red in the photo against 77 % on the
   * fietspad beside it. Returns the sections turned grey.
   */
  greyFietsstraat(points: readonly Vec2[]): number {
    let n = 0;
    for (const p of points) {
      const k = this.findAtLevel(p[0], p[1], false);
      if (k < 0 || this.records[k].h !== 0 || this.records[k].c !== 'carriage' || this.mesh(k) !== 'cycle') continue;
      this.meshOver.set(k, 'asphalt'); n++;
    }
    return n;
  }

  /** Fietspad polygons along a lane OSM calls black or grey (darkLanes.ts) draw as the street beside them, on a bridge too (the lane turned red halfway, Jan van Galenstraat 52.37541, 4.84760). Returns the polygons changed. */
  greyLanes(lanes: readonly DarkLane[]): number {
    if (!lanes.length) return 0;
    const cycleAt = (x: number, y: number) => { const k = this.findAtLevel(x, y, false); return k >= 0 && this.records[k].c === 'cycle' && this.mesh(k) === 'cycle' ? k : -1; };
    const lengthOf = (k: number) => { const r = this.ringsOf(k)[0]; let m = 0; for (let i = 0; i < r.length; i++) { const q = r[(i + 1) % r.length]; m += Math.hypot(q[0] - r[i][0], q[1] - r[i][1]); } return m / 2; };
    const streetAt = (x: number, y: number) => { const k = this.findAtLevel(x, y, false); return k >= 0 && this.records[k].c === 'carriage' && this.mesh(k) !== 'cycle' ? this.mesh(k) : null; };
    const pieces = darkLanePieces(lanes, cycleAt, streetAt, lengthOf);
    for (const { piece, surface } of pieces) this.meshOver.set(piece, surface);
    return pieces.length;
  }

  /**
   * Small footway polygons between parking bays (the pale islands and tree pits between the bays of a quay street)
   * draw as part of the street: the parking bays' mesh, at road height, without kerbs. User 2026-10-16 on the
   * Prinsengracht by the Pulitzer: "I don't think we need to draw parking spots" — every bay read as a stripe
   * because the islands between them were raised pale paving with granite kerb lines. A foot polygon of at most
   * `maxArea` m² whose perimeter borders parking for at least `minShare` of its length. Returns the count.
   */
  parkingIslands(maxArea = PARKING_ISLAND_MAX_M2, minShare = 0.5): number {
    let n = 0;
    for (let k = 0; k < this.records.length; k++) {
      const r = this.records[k];
      if (r.c !== 'foot' || this.classOver.has(k)) continue;
      const ring = this.ringsOf(k)[0];
      if (!ring || ring.length < 3) continue;
      let a2 = 0;
      for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a2 += p[0] * q[1] - q[0] * p[1]; }
      if (Math.abs(a2) / 2 > maxArea) continue;
      let total = 0, park = 0; const parkMesh = new Map<RoadMesh, number>();
      for (let i = 0; i < ring.length; i++) {
        const p = ring[i], q = ring[(i + 1) % ring.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]);
        if (len < 1e-6) continue;
        total += len;
        const mx = (p[0] + q[0]) / 2, my = (p[1] + q[1]) / 2, nx = -(q[1] - p[1]) / len, ny = (q[0] - p[0]) / len;
        for (const s of [1, -1]) {
          const hit = this.findAll(mx + s * nx * 0.3, my + s * ny * 0.3).find(j => j !== k);
          if (hit !== undefined && this.records[hit].c === 'parking') { park += len; parkMesh.set(this.mesh(hit), (parkMesh.get(this.mesh(hit)) ?? 0) + len); break; }
        }
      }
      if (!total || park / total < minShare) continue;
      const mesh = [...parkMesh.entries()].sort((x, y) => y[1] - x[1])[0][0];
      this.classOver.set(k, 'parking'); this.meshOver.set(k, mesh); n++;
    }
    return n;
  }

  /**
   * Footway strips across a carriageway at a mapped crossing draw as the carriageway (its mesh, at road height,
   * without kerbs), so the zebra is painted on them. BGT maps many crossings as a `voetpad` polygon across the road
   * (Leidseplein: every zebra of the plein), which drew as a raised pale pavement strip with granite kerbs across the
   * road and kept the zebra off it (crossing audit 2026-10-17, user: "crossings sit on cobbles and in odd places").
   * A foot polygon of at most `maxArea` m² that holds a crossing point `p` (on the road way, `r` the road's direction
   * there), and borders a carriageway along edges running across the road (within CROSS_EDGE_DEG of the normal to
   * `r`) on both sides of the point, at least `minEdge` metres each, and whose edges along the road meet no
   * carriageway for at least half their length (a strip runs kerb to kerb; a refuge island has road beside it and
   * stays). Returns the count. The road beside the strip may be any road-level class (KERB_LOW_CLASSES): BGT maps the
   * zebra across a fietspad and between a cycle lane and the carriageway as voetpad strips too (user 2026-10-30 at the
   * Prins Hendrikkade by Arcam: pale kerbed strips cut every zebra into pieces); the strip takes the class and mesh it
   * borders most.
   */
  crossingStrips(points: readonly { p: Vec2; r: Vec2 }[], maxArea = CROSSING_STRIP_MAX_M2, minEdge = 1.5): number {
    let n = 0;
    const done = new Set<number>(), cosMax = Math.cos((90 - CROSS_EDGE_DEG) * Math.PI / 180);
    for (const { p, r } of points) {
      for (const k of this.findAll(p[0], p[1])) {
        if (done.has(k) || this.records[k].h !== 0 || this.drawClass(k) !== 'foot') continue;
        const ring = this.ringsOf(k)[0];
        if (!ring || ring.length < 3) continue;
        let a2 = 0;
        for (let i = 0; i < ring.length; i++) { const a = ring[i], b = ring[(i + 1) % ring.length]; a2 += a[0] * b[1] - b[0] * a[1]; }
        if (Math.abs(a2) / 2 > maxArea) continue;
        const side = [0, 0], meshLen = new Map<RoadMesh, number>(), clsLen = new Map<RoadClass, number>(), along = [0, 0];
        for (let i = 0; i < ring.length; i++) {
          const a = ring[i], b = ring[(i + 1) % ring.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
          if (len < 1e-6) continue;
          const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len;
          const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = -uy, ny = ux;
          if (Math.abs(ux * r[0] + uy * r[1]) > cosMax) {
            // An edge along the road: a strip meets the pavement or a cycle path here; an island the carriageway.
            if (Math.abs(ux * r[0] + uy * r[1]) >= Math.cos(CROSS_EDGE_DEG * Math.PI / 180)) {
              along[1] += len;
              if ([1, -1].some(s => { const hit = this.findAll(mx + s * nx * 0.3, my + s * ny * 0.3).find(j => j !== k && this.records[j].h === 0); return hit !== undefined && this.drawClass(hit) === 'carriage'; })) along[0] += len;
            }
            continue;
          }
          for (const s of [1, -1]) {
            const hit = this.findAll(mx + s * nx * 0.3, my + s * ny * 0.3).find(j => j !== k && this.records[j].h === 0);
            if (hit === undefined || !isLow(this.drawClass(hit))) continue;
            // Which side of the crossing point (along the road) the edge lies on.
            side[(mx - p[0]) * r[0] + (my - p[1]) * r[1] >= 0 ? 0 : 1] += len;
            meshLen.set(this.mesh(hit), (meshLen.get(this.mesh(hit)) ?? 0) + len);
            clsLen.set(this.drawClass(hit), (clsLen.get(this.drawClass(hit)) ?? 0) + len);
            break;
          }
        }
        if (side[0] < minEdge || side[1] < minEdge || along[0] > 0.5 * along[1]) continue;
        const mesh = [...meshLen.entries()].sort((x, y) => y[1] - x[1])[0][0], cls = [...clsLen.entries()].sort((x, y) => y[1] - x[1])[0][0];
        this.classOver.set(k, cls); this.meshOver.set(k, mesh); done.add(k); n++;
      }
    }
    return n;
  }

  private fast: { raster: SurfaceRaster; box: readonly [number, number, number, number] } | null = null;
  /**
   * A raster of polygon ids over `box` at `res` (FAST_RES_M) that answers the point lookups inside it (a texel
   * takes the polygon under its centre): the street pass asks for the class under every paint dash, rail station
   * and band station, and an exact ring test against a 3,000-vertex pavement polygon per ask made the pass seconds
   * long. Outside the box, and for a deck/ground level the texel's polygon does not have, the exact test runs.
   */
  prepareFast(box: readonly [number, number, number, number], res = FAST_RES_M): SurfaceRaster {
    const raster = this.raster(box, res);
    this.fast = { raster, box };
    return raster;
  }

  /**
   * The polygon under (x, y) at the wanted level: `bridge` prefers a deck polygon (h ≥ 1), else a ground one
   * (h = 0); when none at that level, whatever lies there. -1: none.
   */
  findAtLevel(x: number, y: number, bridge = false): number {
    const f = this.fast;
    if (f && x >= f.box[0] && x < f.box[2] && y >= f.box[1] && y < f.box[3]) {
      const k = f.raster.find(x, y);
      if (k < 0) return -1;
      const h = this.records[k].h;
      if (bridge ? h >= 1 : h === 0) return k;
    }
    const all = this.findAll(x, y);
    if (!all.length) return -1;
    const want = all.find(k => (bridge ? this.records[k].h >= 1 : this.records[k].h === 0));
    return want ?? all[0];
  }
  /** Any polygon under the point (the fast raster inside its box). */
  findFast(x: number, y: number): number {
    const f = this.fast;
    if (f && x >= f.box[0] && x < f.box[2] && y >= f.box[1] && y < f.box[3]) return f.raster.find(x, y);
    return this.find(x, y);
  }
  classAt(x: number, y: number, bridge = false): RoadClass | null { const k = this.findAtLevel(x, y, bridge); return k < 0 ? null : this.drawClass(k); }
  heightAt(x: number, y: number, bridge = false): number | null { const k = this.findAtLevel(x, y, bridge); return k < 0 ? null : this.records[k].h; }
  meshAt(x: number, y: number, bridge = false): RoadMesh | null { const k = this.findAtLevel(x, y, bridge); return k < 0 ? null : this.mesh(k); }
  /** A fietspad drawn grey here (pavingRegister.ts). */
  greyCycleAt(x: number, y: number): boolean { const k = this.find(x, y); return k >= 0 && this.drawClass(k) === 'cycle' && this.mesh(k) !== 'cycle'; }
  /** May road paint, a rail or a lane ribbon lie here: a carriageway or parking polygon, or no survey at all (the bands' fallback). */
  onRoad(x: number, y: number, bridge = false): boolean { const c = this.classAt(x, y, bridge); return c === null || c === 'carriage' || c === 'parking'; }
  /** Is any deck polygon (h ≥ 1) under the point? */
  onDeck(x: number, y: number): boolean { return this.findAll(x, y).some(k => this.records[k].h >= 1); }
  /** A ground-level (h 0) polygon (of one of `classes`, when given) here (bridgeGaps: a widened deck or a dry way deck stops at it). */
  onGround(x: number, y: number, classes?: ReadonlySet<string>): boolean { return this.findAll(x, y).some(k => this.records[k].h === 0 && (!classes || classes.has(this.drawClass(k)))); }
  /**
   * Is a band's station covered by the survey: any polygon under the point is the surface there (a footway band over
   * a rijbaan, a carriageway band over a voetpad: the survey wins), except a cycle band over a rijbaan or parkeervlak,
   * which stays as the painted lane on the road (the data lane: cycleway ways are fietspad for ~60 % of their length
   * and cross rijbaan for the rest). Off the survey nothing is covered (streets.ts coverCuts).
   */
  coversBand(x: number, y: number, surface: RoadMesh, bridge = false): boolean {
    const c = this.classAt(x, y, bridge);
    if (c === null) return false;
    if (surface === 'cycle') return c !== 'carriage' && c !== 'parking';
    return true;
  }
  /** Does the index hold any deck polygon at all (the deck-top rule asks before probing)? */
  get hasDecks(): boolean { return this.records.some(r => r.h >= 1); }
}

export interface RoadBuildStats {
  /** Polygons drawn, by class. */
  drawn: Record<RoadClass, number>;
  /** Deck polygons (h ≥ 1) drawn on the deck surface. */
  onDeck: number;
  /** Deck polygons over neither a measured deck nor water: not drawn. */
  skippedHigh: number;
  /** Paths up on a railway bridge over water (underStanding.ts onRailway): not drawn. */
  onRailway?: number;
  /** Ground polygons that came up through a standing deck and were cut there, and by how much, m2 (underStanding.ts cutAbove). */
  roseThrough?: number;
  roseThroughM2?: number;
  /** Polygons too small to triangulate. */
  degenerate: number;
  kerbs: number;
  kerbM: number;
  /** Kerb lines whose lower side could not be told (no low class on exactly one side): drawn without a face. */
  kerbUnsided: number;
  /** bridgeCarry (deckCarry.ts): deck polygons drawn only because of the carry; ground polygons cut under a low deck (of them, wholly under it); kerb runs cut. */
  carried?: number;
  groundCut?: number;
  groundUnder?: number;
  /** Kerb runs drawn on bridges where the survey has none. */ kerbAdded?: number; kerbCut?: number;
  /** redDedupe: pavement-level polygons cut under a red fietspad of their own level. */
  redCut?: number;
  /** RoadBuildInput.covers: deck polygons drawn on a passage's roof, ground polygons drawn (in part) on a passage floor. */
  onCover?: number;
  coverFloor?: number;
  bollards: number;
  ms: number;
}

export type RoadLayer = RoadMesh | 'brick' | 'kerb' | 'bollard' | 'lawn';

/**
 * The layer a polygon draws in: its mesh, except klinker inritten and parking bays (and the footway islands drawn
 * with them), which take the muted grey `brick` (road look v2, 2026-10-16: on the orthophoto they read as greyish
 * brick close to the pavement; drawn as the klinker carriageway they were saturated brown wedges across pavements).
 */
export function surfaceLayer(cls: RoadClass, mesh: RoadMesh): RoadLayer {
  // The park grass material (the `lawn` layer parks-v1 draws) for green verges and grass islands (roads lane R1).
  if (mesh === 'grass') return 'lawn';
  // One material per level (lane road-look-continuity 2026-10-29, user: "why isn't the grey continuous?"). Every
  // pavement-level class draws the one paving: within the Witte de Withstraat crop the islands, berms, squares and
  // inritten drew asphalt, brick and paving at the sidewalk top, and the joins between them read as pale wedges at
  // every corner. The kerb (the level step) is the edge the rider reads; the survey's surface under a pavement is not.
  // Issue #52's island rule (asphalt islands as raised paving) is the special case of this one.
  // A footpath through the green touches no other paving, and roads-v1 gives it a material of its own (build-road-paving.ts).
  if (PAVEMENT_LEVEL.has(cls)) return cls === 'foot' && (mesh === 'asphalt' || mesh === 'gravel') ? mesh : 'paving';
  // Carriage level: asphalt or klinker by surface alone, parking bays included (no separate brick, which drew a third
  // grey beside the road and the pavement); a fietsstraat section stays red, gravel stays gravel.
  return mesh === 'paving' ? 'asphalt' : mesh;
}
/**
 * A big asphalt `square` is a carriageway the survey filed as terrain (lane R2-D 2026-11-13, feedback a5806a8e "ground
 * still looks really bad", the Lelylaan / A10 interchange): Rijkswaterstaat's L0002 `onbegroeidterreindeel` polygons of
 * `gesloten verharding` with no function cover whole slip roads, lanes with arrows on the 2025 photo, and roads-v1 files
 * them as `square` (ancillaryClass), which drew in the one pale pavement material: dark asphalt slip roads read as pale
 * footways between the grass strips. A square of asphalt of at least this area draws as asphalt (275 ha of `square/asphalt`
 * city-wide, 199 ha of it in the 496 polygons over 1,000 m²; asphalt squares under 800 m² stay pavement-level grey, as
 * the one-material-per-level rule of 2026-10-29 has it). The kerb and the lift are the square's own.
 */
export const ASPHALT_SQUARE_MIN_M2 = 800;
export function ringAreaM2(ring: readonly (readonly [number, number])[]): number {
  let a = 0;
  for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) a += ring[j][0] * ring[i][1] - ring[i][0] * ring[j][1];
  return Math.abs(a) / 2;
}
/** The classes drawn at the sidewalk top (ROAD_LIFT SIDEWALK_TOP): one material, `paving`, unless green. */
export const PAVEMENT_LEVEL: ReadonlySet<RoadClass> = new Set<RoadClass>(['foot', 'pedestrian', 'driveway', ...ANCILLARY_CLASSES]);

/** covers: how far past a roof strip's edge a floor piece's vertex still takes the passage floor (m). */
const COVER_EDGE_REACH_M = 0.5;

export interface RoadBuildInput {
  /** Where a ground triangle is split for DRAPE_MISS_M only down to DRAPE_CALM_EDGE_M, and a kerb not at all: the road at the ends of decks over dry land; a pavement or a square down to DRAPE_CALM_WALK_EDGE_M (wayDecks.ts calmZones). */
  calm?: CalmZones;
  /** false: nothing is split for DRAPE_MISS_M (groundFixes.ts `drapeMiss`). */
  drapeMiss?: boolean;
  /** The land surface the h = 0 polygons drape on (groundCell `onLand`). */
  height: HeightFn;
  /** Ground polygons (h 0) and their kerbs drape on this when given (groundCell onStreet: no lift under a way deck's hole ranges, lane F1b); absent: `height`. */
  streetHeight?: HeightFn;
  /**
   * The land bridgeCarry measures a deck polygon's rise over (deckCarry.ts CarryInput.land); absent: `height`. A cell with
   * a registered dry deck (registeredDecks.ts, `?dryWayDecks=registered`) passes `streetHeight`: under the deck's hole
   * windows the street is at its own level, so a deck polygon 6 m over it is no low deck and the street under it stays.
   * So does a cell with a dry way deck streets pass under (wayDecks.ts passesUnder; the Europaboulevard under the A10 was cut away).
   */
  carryLand?: HeightFn;
  /** Boxes of the stretches of canal bridges with a surveyed street under them: the ground there gets rounder triangles than ear clipping's fans (flipThin.ts). */
  rounderNear?: readonly (readonly number[])[];
  /** The same for cutting ground polygons that are no street (verges, berms); absent: as `carryLand`. */
  carryGreen?: HeightFn;
  /** The riding surface with the decks (GroundSurface.height), for h ≥ 1 polygons; see `deckLevelHeight`. */
  deckHeight: HeightFn;
  /** The height of one deck polygon where that differs: another bridge lies over a part of it (ownDeck.ts). Null: `deckHeight`. */
  deckHeightFor?: (flat: readonly number[], tris: readonly number[]) => HeightFn | null;
  /**
   * Covered passages near the cell (tunnels.ts Cut.cover; lane covered-passages-20261218): `rings` the strips under the
   * roofs, `floor` the passage floor there (GroundSurface.coverFloor, NaN off every roof). The survey maps the passage
   * at h 0 and the street over the roof at h ≥ 1: a deck polygon over a roof with no deck under it draws on the land
   * (the roof's top), and the ground polygons under it are cut away there and drawn on the floor inside the strips, so
   * the street runs on unbroken over the roof and the passage's surfaces show only in it. Absent: as before.
   */
  covers?: { rings: readonly Vec2[][]; floor: (x: number, y: number, reach?: number) => number };
  /** 1 on a measured deck, 0 off every deck (GroundSurface.deckWeight). */
  deckWeight: (x: number, y: number) => number;
  /** deckWeight without the stretches to declared ends (GroundSurface.measuredDeckWeight): what decides whether a raised piece is drawn. Absent: deckWeight. */
  measuredDeckWeight?: (x: number, y: number) => number;
  /** The cell's own raised polygons that lie on the climbing ground with no bridge there (climbingRoads.ts), each with its level. */
  climbs?: ReadonlyMap<number, HeightFn>;
  /** On a measured deck standing over a street, and on no other measured deck (CarryInput.standing). */
  standingDeck?: (x: number, y: number) => boolean;
  /** The footprints of the decks standing over streets: beside them no raised paving is drawn over a road on the ground. */
  standingFeet?: readonly (readonly Vec2[])[];
  /**
   * The footprints of those decks' declared ends, as far as they lie on the ground (stackDecks.ts landedStretches). A raised road is one
   * long polygon, high over most of what it crosses, so the rule for low decks (deckCarry.ts) never took it: at its end the pavement of
   * the street below lay in the road at the same height. In these rings the ground polygons under it are cut as under a low deck.
   */
  landedEnds?: readonly (readonly Vec2[])[];
  /** Rings further on from those where a raised carriageway, and nothing else raised, is the one surface (groundCell.ts landedRings). */
  landedRoads?: readonly (readonly Vec2[])[];
  /** The same, where only squares are cut under it, not the streets. */
  landedCarried?: readonly (readonly Vec2[])[];
  /** deckSideFine (lane fb-bridges-20261119): is a measured deck near this box (GroundSurface.decksIn)? A ground polygon near one splits across the deck's lateral blend to DECK_SIDE_MIN_EDGE_M. Absent: as before (`?deckSideFine=0`). */
  decksNear?: (x0: number, y0: number, x1: number, y1: number) => boolean;
  overWater: (x: number, y: number) => boolean;
  /** Inside an unmeasured (flat) deck footprint (bridgeGaps, issue #178): a deck polygon there drapes on the riding surface, as the footprint's top does. Absent: flat footprints carry no deck polygon (the pre-fix build). */
  onFlatDeck?: (x: number, y: number) => boolean;
  /** A deck polygon's triangulation lies up on a railway bridge (underStanding.ts onRailway). */
  onRailway?: OnRailway;
  /** bridgeGaps (issue #178): a deck polygon whose interior point misses every deck is still drawn when DECK_SHARE_MIN of it lies on one, without its triangles over a ground polygon. */
  bridgeGaps?: boolean;
  /**
   * The carry across bridges (deckCarry.ts, lane R5-C1 issue #262): deck polygons low over the ground polygons they
   * overlap are drawn whole and cut those out from under them; skipped deck polygons at a bridge are drawn on the
   * riding surface. Absent / false: the build before it (`?bridgeCarry=0`).
   */
  bridgeCarry?: boolean;
  /**
   * redDedupe (lane R5-C1, issue #262): the BGT fietspad's drape float bounded like the carriageway's (RED_CYCLE_TOL),
   * and a pavement-level polygon the survey overlaps with a fietspad of its own level cut under it. Absent / false: as
   * before (`?redDedupe=0`).
   */
  redDedupe?: boolean;
  lod: 0 | 1;
  /** Ground drape sag / float tolerance overrides for the road classes (measurement scripts); the defaults are DRAPE_TOL. */
  drapeTol?: number;
  drapeFloatTol?: number;
  /** Lane G1 item B: the min-area gate only for compact triangles (ROAD_STRIP_GATE_STEPS); default off here, buildCell passes it on (`?roadStrips=0` off). */
  roadStrips?: boolean;
  /**
   * kerbLevels (lane fb-night-20261130, feedback 434f9ae2): a kerb run is classed bridge or ground once, at its middle
   * probe, but a BGT kerb line can run on from a bridge along the quay (Korte Prinsengracht beside the Haarlemmer
   * Houttuinen: 81 vertices, 3.4-4.1 m over the street for 30 m, its Amsterdammertjes with it). With it, a bridge run
   * takes the deck's level only at points with a deck polygon (h ≥ 1) under them or within KERB_PROBE_M, the street's
   * elsewhere. Default off here, buildCell passes it on (`?kerbLevels=0` off).
   */
  kerbLevels?: boolean;
  /** kerbGutter (lane street-fixes-20261211, `?kerbGutter=1`): the kerb shadow on the kerb's own face (KERB_GUTTER), not a ramp on the road. */
  kerbGutter?: boolean;
  /** kerbEnds (lane street-fixes-20261211, `?kerbEnds=1`): the shadow ramp's outer tone per piece of the kerb run (kerbEndPieces), not one per run. */
  kerbEnds?: boolean;
  /** drapeSeal (lane feedback-late-20261211, GROUND_TRIALS, default on): the ground polygons' T-junctions sealed (drapeSeal.ts). */
  drapeSeal?: boolean;
  /**
   * 'touch': a cell far from the rider on a touch device (gameGround.ts, CANAL-RECALL-7). The polygons, kerbs and lines
   * are all still drawn (the footprint is unchanged); the drape and the kerb stations are coarser, as the relief's
   * shape barely shows at that distance.
   */
  detail?: 'full' | 'touch';
  /** Canal-side test for the Amsterdammertjes (streets.ts bollards); near ring only. */
  canalSide?: (x: number, y: number) => boolean;
  /**
   * The relief's measured sample spacing under a point (GroundSurface.dataStepAt): the drape splits no finer than
   * this, since detail between samples is interpolation (the coarse ring's 4 m tiles upsampled to the 2 m grid).
   */
  dataStep?: (x: number, y: number) => number;
}

/**
 * A height for the deck polygons: the riding surface, never under the deck's own level at that station (beside
 * the road's half-width GroundSurface.height falls back to the relief, which under a bridge is the canal; a
 * voetpad polygon at the parapet would drape into the water). The decks whose box meets `rect` ± `pad`.
 */
export function deckLevelHeight(surface: GroundSurface, rect: readonly [number, number, number, number], pad = 60, /** 0725b9c62b: a point more than P off a deck's half-width never takes its level; false only for a regression's before. */ reachBound = true, /** Base riding surface off measured decks (groundCell passes `onLand` so flat-deck h≥1 polygons meet h=0 abutment paving flush on the land grid). */ baseHeight: HeightFn = surface.height, /** Decks that do not count (ownDeck.ts). */ without?: ReadonlySet<DeckSurface>, /** Decks past `pad` that count all the same: those under the cell's own raised road polygons (stackDecks.ts raisedPast). */ also: (d: DeckSurface) => boolean = () => false): HeightFn {
  const decks = surface.decks.filter(d => { if (without?.has(d)) return false; const [x0, y0, x1, y1] = d.profile.bbox; return !(x1 < rect[0] - pad || x0 > rect[2] + pad || y1 < rect[1] - pad || y0 > rect[3] + pad) || also(d); });
  const P = 15;
  return (x, y) => {
    let z = baseHeight(x, y), inside = false, plain = -Infinity, banked = -Infinity, g = NaN;
    for (const d of decks) {
      const [x0, y0, x1, y1] = d.profile.bbox;
      if (x < x0 - P || x > x1 + P || y < y0 - P || y > y1 + P) continue;
      const at = GroundSurface.locate(d, x, y);
      if (at.d === Infinity || (reachBound && at.lateral > at.halfWidth + P)) continue;
      if (at.lateral <= at.halfWidth) inside = true;
      // Apply the same longitudinal end-ease as GroundSurface.height so h >= 1 deck polygons meet h === 0 approach
      // polygons seamlessly at abutments instead of holding full un-eased deck height into a vertical cliff.
      const e = GroundSurface.easeWeight(at.s, d.span, d.ease);
      let top = at.z;
      if (e < 1 || at.own > 0) {
        if (g !== g) g = surface.ground(x, y);
        top = surface.topAt(d, at, x, y, g);
      }
      // A way deck's bank climb (DeckProfile.banks, lane crossing-grade 2026-11-14) lifts it to the bank tops: a point
      // inside another deck and off this one keeps its own deck's level. The Lelylaan slip (OSM 7382983) stood 0.4 m
      // over the bundled carriageway beside it, whose deck-level asphalt floated over its deck in a saw-toothed seam;
      // without banks (`?bankClimb=0`) the rule is the old one, so the A10 over the Diemen tram keeps its level.
      if (d.profile.banks && at.lateral > at.halfWidth) banked = Math.max(banked, top);
      else if (!d.profile.edges || at.lateral <= at.halfWidth + 0.5) plain = Math.max(plain, top);
    }
    return Math.max(z, inside ? plain : Math.max(plain, banked));
  };
}

/**
 * The road meshes of one cell: the index's own polygons [0, own) and the cell's kerb lines. Returns the layers,
 * the stats and the ids of the own polygons that were not drawn (the land under them must stay).
 */
/** A deck polygon is drawn when at least this share of its area lies on a deck or over water (bridgeGaps, deckShare). */
export const DECK_SHARE_MIN = 0.25;
/**
 * bridgeGaps (issue #178): a deck-level polygon whose interior point lies off every deck (a long survey polygon over a
 * flat footprint and its ramp, a polygon wider than the deck) is drawn when DECK_SHARE_MIN of its area (by triangle
 * centroids) lies on a deck, without the triangles whose centroid lies over a ground polygon (never a bridge painted
 * over the street under it). Null: not drawn.
 */
export function deckShare(flat: readonly number[], tris: readonly number[], onDeck: (x: number, y: number) => boolean, overGround: (x: number, y: number) => boolean): number[] | null {
  let total = 0, on = 0;
  const kept: number[] = [];
  for (let t = 0; t < tris.length; t += 3) {
    const a = tris[t] * 2, b = tris[t + 1] * 2, c = tris[t + 2] * 2;
    const area = Math.abs((flat[b] - flat[a]) * (flat[c + 1] - flat[a + 1]) - (flat[c] - flat[a]) * (flat[b + 1] - flat[a + 1])) / 2;
    const cx = (flat[a] + flat[b] + flat[c]) / 3, cy = (flat[a + 1] + flat[b + 1] + flat[c + 1]) / 3;
    total += area;
    const deck = onDeck(cx, cy);
    if (deck) on += area;
    if (deck || !overGround(cx, cy)) kept.push(tris[t], tris[t + 1], tris[t + 2]);
  }
  return total > 0 && on >= DECK_SHARE_MIN * total && kept.length ? kept : null;
}

/** A deck this far or more over the street has kerbs of its own, whatever the survey has under it, metres. */
const KERB_CLEAR_M = 0.75;
const inRing = (ring: readonly Vec2[], x: number, y: number): boolean => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) if ((ring[i][1] > y) !== (ring[j][1] > y) && x < (ring[j][0] - ring[i][0]) * (y - ring[i][1]) / (ring[j][1] - ring[i][1]) + ring[i][0]) c = !c; return c; };
/** Spacing of the points that ask whether a ground polygon comes up through a deck over it, metres. */
const COMES_UP_STEP_M = 0.5;
/** A polygon is cut at a deck when at least this much of it goes, m2. */
const RISE_MIN_M2 = 0.5;
/** How near a `rounderNear` box a ground polygon's own box comes, metres. */
const AT_BRIDGE_M = 10;
const pointInFlat = (r: readonly Vec2[], x: number, y: number): boolean => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return c; };
const boxOfFlat = (f: ArrayLike<number>): [number, number, number, number] => { let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity; for (let i = 0; i < f.length; i += 2) { x0 = Math.min(x0, f[i]); y0 = Math.min(y0, f[i + 1]); x1 = Math.max(x1, f[i]); y1 = Math.max(y1, f[i + 1]); } return [x0, y0, x1, y1]; };

export function buildRoadSurfaces(cell: RoadCell, index: RoadIndex, input: RoadBuildInput): { layers: Partial<Record<RoadLayer, MeshArrays>>; stats: RoadBuildStats; skipped: Set<number>; /** bridgeCarry: a deck polygon of any cell of the index that is drawn low over the ground (the land under it may go). */ lowDeck?: (k: number) => boolean; /** The ground's streets are cut here, under a bridge's own road at its declared end (landedEnds). */ landedCut?: (x: number, y: number) => boolean } {
  const t0 = Date.now();
  const layers: Partial<Record<RoadLayer, MeshArrays>> = {};
  // The kerb mesh carries vertex colours (white: the kerb material's own tone; KERB_SHADOW_TINT: the shadow line).
  const get = (l: RoadLayer) => (layers[l] ??= emptyMesh(l === 'kerb'));
  const stats: RoadBuildStats = { drawn: { carriage: 0, foot: 0, cycle: 0, pedestrian: 0, parking: 0, driveway: 0, island: 0, berm: 0, verge: 0, square: 0 }, onDeck: 0, skippedHigh: 0, degenerate: 0, kerbs: 0, kerbM: 0, kerbUnsided: 0, bollards: 0, ms: 0 };
  const skipped = new Set<number>();
  const far = input.lod === 1;
  /** A `touch` cell: coarser drape tolerances and kerb stations (RoadBuildInput.detail). */
  const touch = input.detail === 'touch';
  const tolScale = touch ? TOUCH_DRAPE_TOL_SCALE : 1;
  const minEdgeM = DRAPE_MIN_EDGE_M * (touch ? TOUCH_MIN_EDGE_SCALE : 1);
  // The drape carries each corner's height and asks once per corner and tested point (drapeAdaptive); a 1 cm memo
  // of the heights on top cost more in Map lookups than the land grid's own lookup (the deck surface keeps it).
  const landHeight = input.height, deckHeight = memoHeight(input.deckHeight), street0 = input.streetHeight ?? landHeight;
  /** The street, raised over its last metres to a deck it runs on to (set once the standing decks are known). */
  let met: HeightFn | null = null;
  const streetHeight: HeightFn = (x, y) => (met ?? street0)(x, y);
  /** Deck polygons that keep to their own deck under or over another bridge (ownDeck.ts), and their height. */
  const ownDecks = new Map<number, HeightFn | null>();
  const ownDeck = (k: number): HeightFn | null => {
    if (!input.deckHeightFor || index.records[k].h < 1) return null;
    let f = ownDecks.get(k);
    if (f === undefined) { const { flat, tris } = index.flatOf(k), own = input.deckHeightFor(flat, tris); ownDecks.set(k, f = own && memoHeight(own)); }
    return f;
  };
  /** A bridge kerb's: its polygons' own deck where every deck polygon beside it has one. */
  const ownDeckAt = (x: number, y: number): HeightFn | null => {
    if (!input.deckHeightFor) return null;
    const on = KERB_LEVEL_PROBES.flatMap(([dx, dy]) => index.findAll(x + dx, y + dy)).filter(j => index.records[j].h >= 1).map(ownDeck);
    return on.length && on.every(f => f) ? on[0] : null;
  };
  /** The surface a deck polygon (or a kerb on one) drapes on, or null when nothing carries it. */
  const deckSurface = (p: Vec2 | null): HeightFn | null => (p && (input.deckWeight(p[0], p[1]) > 0 || input.overWater(p[0], p[1]) || !!input.onFlatDeck?.(p[0], p[1])) ? deckHeight : null);
  /** The surveyed paths up on a railway bridge: no deck here carries them, the bridge draws its own top (underStanding.ts). */
  const railwayPaths = new Map<number, boolean>(), hasDeck = (x: number, y: number) => input.deckWeight(x, y) > 0 || !!input.onFlatDeck?.(x, y);
  const onRailway = (k: number): boolean => {
    if (!input.onRailway || index.records[k].h < 1) return false;
    let v = railwayPaths.get(k);
    if (v === undefined) { const { flat, tris } = index.flatOf(k); railwayPaths.set(k, v = input.onRailway(flat, tris, hasDeck, input.overWater)); }
    return v;
  };
  const groundAt = (x: number, y: number) => index.findAll(x, y).some(j => index.records[j].h === 0);
  /**
   * deckSurface by the decks as measured: whether a raised piece is drawn, and which of its triangles. Where the survey has nothing on the
   * ground below, the stretch to a declared end carries it too: left out, 770 m2 of road and pavement in 3_-7 showed bare land.
   */
  const carrier = !input.measuredDeckWeight ? deckSurface : (p: Vec2 | null): HeightFn | null => (p && (input.measuredDeckWeight!(p[0], p[1]) > 0 || (input.deckWeight(p[0], p[1]) > 0 && !groundAt(p[0], p[1])) || input.overWater(p[0], p[1]) || !!input.onFlatDeck?.(p[0], p[1])) ? deckHeight : null);
  /** The build without the carry for a deck polygon: drawn on what, with which triangles (null: skipped). */
  const deckBefore = (k: number): readonly number[] | null => {
    if (onRailway(k)) return null;
    const { flat, tris } = index.flatOf(k);
    const p = interiorPoint(index.ringsOf(k));
    // On a deck standing over a street only the part near it: the rest of the polygon has no deck to lie on.
    if (carrier(p) && !(p && input.bridgeGaps && index.records[k].c !== 'carriage' && input.standingDeck?.(p[0], p[1]))) return tris;
    return input.bridgeGaps ? deckShare(flat, tris, (x, y) => !!carrier([x, y]), groundAt) : null;
  };
  // bridgeCarry (deckCarry.ts): one decision per deck polygon of the index, the same in every cell that sees it.
  const carry = input.bridgeCarry === true && !far;
  /** redDedupe: the fietspad's bounded float, the pavement cut under it. */
  const redOwn = input.redDedupe === true;
  const carryIn: CarryInput = { land: input.carryLand ?? landHeight, deck: deckHeight, overWater: input.overWater, carried: (x, y) => !!carrier([x, y]), ...(input.standingDeck ? { standing: (x: number, y: number) => input.standingDeck!(x, y) && !input.overWater(x, y) && !input.onFlatDeck?.(x, y) } : {}) };
  const decisions = new Map<number, { d: DeckDecision; before: readonly number[] | null }>();
  const decide = (k: number) => {
    let e = decisions.get(k);
    if (!e) { const before = deckBefore(k); e = { d: onRailway(k) ? { draw: false, whole: false, low: false, carriedOnly: false } : deckDecision(index, k, { ...carryIn, ...(ownDeck(k) ? { deck: ownDeck(k)! } : {}), ...(index.records[k].c === 'carriage' ? { standing: undefined } : {}) }, !!before), before }; decisions.set(k, e); }
    return e;
  };
  /** Deck polygons (any cell) drawn low over the ground, with their boxes: the ground under them is cut. */
  const lowDecks: { k: number; box: [number, number, number, number] }[] = [], deckBoxes: typeof lowDecks = [];
  if (carry) for (let k = 0; k < index.records.length; k++) {
    if (index.records[k].h < 1) continue;
    const ring = index.ringsOf(k)[0];
    if (!ring || ring.length < 3) continue;
    const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of ring) { box[0] = Math.min(box[0], p[0]); box[1] = Math.min(box[1], p[1]); box[2] = Math.max(box[2], p[0]); box[3] = Math.max(box[3], p[1]); }
    // Only a deck polygon that overlaps a ground polygon can be low; the decision walks its triangles.
    const d = decide(k).d;
    deckBoxes.push({ k, box });
    if (d.draw && d.low) lowDecks.push({ k, box });
  }
  const lowDeckSet = new Set(lowDecks.map(l => l.k));
  /** Decks standing over streets, and the roads on the ground (any cell's), by box: raised paving off those decks is cut over them. */
  const standingFeet = far ? [] : (input.standingFeet ?? []).filter(r => r.length > 2).map(ring => ({ ring, box: boxOfFlat(ring.flat()) }));
  /** Deck polygons drawn over a surface of the ground that stays under them (underStanding.ts), and how high that may come. */
  const standingDecks = deckBoxes.filter(({ k }) => !lowDeckSet.has(k) && decide(k).d.draw), standingSet = new Set(standingDecks.map(l => l.k));
  /**
   * The drawn triangles of those polygons (one can be drawn in part: deckShare) on a grid of COMES_UP_STEP_M: which decks stand over
   * a point. Asking the index and the deck's height at every point of every polygon near a deck made a square four times as slow.
   */
  const deckGrid = new Map<number, number[]>(), S = COMES_UP_STEP_M, gridKey = (i: number, j: number) => (i + 2 ** 20) * 2 ** 21 + j + 2 ** 20;
  for (const { k } of standingDecks) {
    const { d, before } = decide(k), { flat, tris } = index.flatOf(k);
    // Raised paving is cut off its deck's own foot where a street lies below (the same rule as the drawing's, `streetBoxes`): it hides nothing there.
    const cut = standingFeet.length > 0 && index.records[k].c !== 'carriage' ;
    gridPoints(flat, d.whole || !before ? tris : before, S, (i, j) => { if (cut && !standingFeet.some(f => inRing(f.ring, i * S, j * S)) && index.findAll(i * S, j * S).some(o => index.records[o].h === 0 && ['carriage', 'parking', 'cycle'].includes(index.records[o].c))) return; const q = gridKey(i, j), at = deckGrid.get(q); if (!at) deckGrid.set(q, [k]); else if (!at.includes(k)) at.push(k); });
  }
  const tops = new Map<number, number>();
  /** The ceiling at a grid point, read once. */
  const gridCeiling = (i: number, j: number): number => {
    const q = gridKey(i, j), over = deckGrid.get(q);
    if (!over) return NaN;
    let z = tops.get(q);
    if (z === undefined) {
      z = NaN;
      const x = i * S, y = j * S;
      if (deckSurface([x, y])) for (const k of over) { const h = (ownDeck(k) ?? deckHeight)(x, y) - UNDER_TOP_M; if (!(z <= h)) z = h; }
      tops.set(q, z);
    }
    return z;
  };
  /** The four grid points round (x, y). */
  const some4 = (x: number, y: number, f: (i: number, j: number) => boolean): boolean => { const i = Math.floor(x / S), j = Math.floor(y / S); return f(i, j) || f(i + 1, j) || f(i, j + 1) || f(i + 1, j + 1); };
  const ceiling: HeightFn = (x, y) => {
    let z = NaN;
    if (!some4(x, y, (i, j) => deckGrid.has(gridKey(i, j)))) return z;
    for (const j of index.findAll(x, y)) if (standingSet.has(j) && some4(x, y, (a, b) => !!deckGrid.get(gridKey(a, b))?.includes(j)) && deckSurface([x, y])) { const d = (ownDeck(j) ?? deckHeight)(x, y) - UNDER_TOP_M; if (!(z <= d)) z = d; }
    return z;
  };
  /** Standing deck polygons that fall into a pit at an edge: what came up through them stays, it hides the pit. */
  const pits = new Map<number, boolean>();
  const pitted = (k: number): boolean => {
    let v = pits.get(k);
    if (v === undefined) pits.set(k, v = fallsAway((x, y) => (deckSurface([x, y]) ? (ownDeck(k) ?? deckHeight)(x, y) : NaN), (x, y) => index.findAll(x, y).includes(k), index.ringsOf(k)));
    return v;
  };
  if (deckGrid.size) {
    const reach = Math.ceil(MEET_M / S) + 1, round = new Map<number, number[]>();
    // Only the grid points at a polygon's edge matter: the ones inside have all their neighbours.
    for (const { k } of standingDecks) for (const ring of index.ringsOf(k)) for (const [x, y] of densify([...ring, ring[0]], S)) {
      const i0 = Math.round(x / S), j0 = Math.round(y / S);
      for (let i = i0 - reach; i <= i0 + reach; i++) for (let j = j0 - reach; j <= j0 + reach; j++) { const q = gridKey(i, j), at = round.get(q); if (!at) round.set(q, [k]); else if (!at.includes(k)) at.push(k); }
    }
    const near = (x: number, y: number) => round.get(gridKey(Math.round(x / S), Math.round(y / S)));
    met = meetDecks(street0, near, k => index.ringsOf(k), (k, at) => (deckSurface([at.x, at.y]) ? (ownDeck(k) ?? deckHeight)(at.x, at.y) : NaN));
  }
  let streets: { k: number; box: [number, number, number, number] }[] | undefined;
  const streetBoxes = () => (streets ??= index.records.flatMap((r, j) => (r.h === 0 && (r.c === 'carriage' || r.c === 'parking' || r.c === 'cycle') && index.ringsOf(j)[0]?.length > 2 ? [{ k: j, box: boxOfFlat(index.ringsOf(j)[0].flat()) }] : [])));
  /** landedEnds: the parts of the drawn raised polygons in those rings, and which polygons have one. */
  const landedParts: { k: number; rings: Vec2[][]; box: [number, number, number, number]; carried: boolean }[] = [], landedSet = new Set<number>();
  const landedRings = !carry ? [] : [...(input.landedEnds ?? []).map(ring => ({ ring, road: false, carried: false })), ...(input.landedRoads ?? []).map(ring => ({ ring, road: true, carried: false })), ...(input.landedCarried ?? []).map(ring => ({ ring, road: true, carried: true }))].filter(r => r.ring.length > 2).map(r => ({ ...r, box: boxOfFlat(r.ring.flat()) }));
  const inLanded = (x: number, y: number) => landedRings.some(r => !r.carried && x >= r.box[0] && x <= r.box[2] && y >= r.box[1] && y <= r.box[3] && pointInFlat(r.ring, x, y));
  if (landedRings.length) for (const { k, box } of deckBoxes) {
    if (lowDeckSet.has(k)) continue;
    const near = landedRings.filter(r => (!r.road || index.records[k].c === 'carriage' || (r.carried && CARRIED_ON.has(index.records[k].c))) && r.box[0] < box[2] && r.box[2] > box[0] && r.box[1] < box[3] && r.box[3] > box[1]);
    if (!near.length) continue;
    // Only one that is drawn with all its triangles: under one left out over a ground polygon the cut would be a hole.
    const { d, before } = decide(k);
    if (!d.draw || (before && before.length !== index.flatOf(k).tris.length)) continue;
    for (const carried of [false, true]) { const own = near.filter(r => r.carried === carried); if (own.length) for (const rings of clipToRings(index.ringsOf(k), own.map(r => [r.ring]))) { landedParts.push({ k, rings, box: boxOfFlat(rings[0].flat()), carried }); landedSet.add(k); } }
  }
  /** carryGreen: the deck polygons the green under them is cut for: also those drawn that are low over that land alone. */
  const greenDecks = !carry || !input.carryGreen ? lowDecks : deckBoxes.filter(({ k }) => lowDeckSet.has(k) || (decide(k).d.draw && deckDecision(index, k, { ...carryIn, land: input.carryGreen! }, true).low));
  /** redDedupe: the fietspad polygons' boxes, red or grey, by level (own and neighbours'), shrunk by RED_OVERLAP_MIN_M. */
  const redBoxes: { h: number; box: [number, number, number, number] }[] = [];
  if (redOwn) for (let j = 0; j < index.records.length; j++) {
    if (index.drawClass(j) !== 'cycle') continue;
    const ring = index.ringsOf(j)[0];
    if (!ring || ring.length < 3) continue;
    const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity];
    for (const p of ring) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); }
    redBoxes.push({ h: index.records[j].h, box: [b[0] + RED_OVERLAP_MIN_M, b[1] + RED_OVERLAP_MIN_M, b[2] - RED_OVERLAP_MIN_M, b[3] - RED_OVERLAP_MIN_M] });
  }
  /** The red boxes of level `h` overlapping the polygon's box (`flat` its vertices), shrunk past a shared edge. */
  const redBoxesOver = (flat: readonly number[], h: number): [number, number, number, number][] => {
    if (!redBoxes.length) return [];
    let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
    for (let i = 0; i < flat.length; i += 2) { x0 = Math.min(x0, flat[i]); y0 = Math.min(y0, flat[i + 1]); x1 = Math.max(x1, flat[i]); y1 = Math.max(y1, flat[i + 1]); }
    x0 += RED_OVERLAP_MIN_M; y0 += RED_OVERLAP_MIN_M; x1 -= RED_OVERLAP_MIN_M; y1 -= RED_OVERLAP_MIN_M;
    return redBoxes.filter(r => r.h === h && r.box[0] < x1 && r.box[2] > x0 && r.box[1] < y1 && r.box[3] > y0).map(r => r.box);
  };
  /** Inside a low deck polygon by more than KERB_ON_DECK_EDGE_M from its rings (a ground kerb the deck covers). */
  /** kerbLevels: `deck` where a deck polygon lies under the point or within KERB_PROBE_M of it, `street` elsewhere. */
  const kerbLevel = (deck: HeightFn, street: HeightFn): HeightFn => (x, y) => (KERB_LEVEL_PROBES.some(([dx, dy]) => index.onDeck(x + dx, y + dy)) ? deck(x, y) : street(x, y));
  const insideLowDeck = (x: number, y: number) => (lowDecks.length > 0 && index.findAll(x, y).some(j => lowDeckSet.has(j) && ringDistance(index.ringsOf(j), x, y) > KERB_ON_DECK_EDGE_M))
    || (landedParts.length > 0 && inLanded(x, y) && index.findAll(x, y).some(j => landedSet.has(j) && ringDistance(index.ringsOf(j), x, y) > KERB_ON_DECK_EDGE_M));
  // covers: the deck polygons (any cell's) over a passage's roof with no deck under them, drawn on the roof's top; the
  // ground polygons under them and inside the strips are cut there (`coverCutters`), the parts in the strips drawn on the floor.
  const covers = input.covers?.rings.length && !far ? input.covers : null;
  const coverBox = (r: readonly Vec2[]): [number, number, number, number] => { const b: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]; for (const p of r) { b[0] = Math.min(b[0], p[0]); b[1] = Math.min(b[1], p[1]); b[2] = Math.max(b[2], p[0]); b[3] = Math.max(b[3], p[1]); } return b; };
  const coverRings = covers ? covers.rings.map(r => ({ rings: [r] as readonly Vec2[][], box: coverBox(r) })) : [];
  const coverDecks = new Set<number>(), coverDeckBoxes: { k: number; box: [number, number, number, number] }[] = [];
  if (covers) for (let k = 0; k < index.records.length; k++) {
    if (index.records[k].h < 1) continue;
    const ring = index.ringsOf(k)[0];
    if (!ring || ring.length < 3) continue;
    const box = coverBox(ring);
    if (!coverRings.some(c => c.box[0] < box[2] && c.box[2] > box[0] && c.box[1] < box[3] && c.box[3] > box[1])) continue;
    if (deckSurface(interiorPoint(index.ringsOf(k)))) continue;
    const { flat, tris } = index.flatOf(k);
    let over = false;
    for (let t = 0; t < tris.length && !over; t += 3) {
      const a = tris[t] * 2, b = tris[t + 1] * 2, c = tris[t + 2] * 2;
      const f = covers.floor((flat[a] + flat[b] + flat[c]) / 3, (flat[a + 1] + flat[b + 1] + flat[c + 1]) / 3);
      over = f === f;
    }
    if (over) { coverDecks.add(k); coverDeckBoxes.push({ k, box }); }
  }
  const onCoverDeck = (x: number, y: number) => coverDecks.size > 0 && index.findAll(x, y).some(j => coverDecks.has(j));
  /** Ground polygons and their kerbs: the passage floor under a roof, else the street. */
  const groundHeight: HeightFn = covers ? (x, y) => { const f = covers.floor(x, y); return f === f ? f : streetHeight(x, y); } : streetHeight;
  /** Under a path that lies up on a railway bridge: that path used to cut the street into short pieces, and whole it needs rounder triangles. */
  const railwayPathsOn = input.onRailway ? deckBoxes.filter(({ k }) => onRailway(k)) : [];
  const underRailway = (flat: ArrayLike<number>): boolean => { if (!railwayPathsOn.length) return false; const b = boxOfFlat(flat); return railwayPathsOn.some(({ box: o }) => o[0] < b[2] && o[2] > b[0] && o[1] < b[3] && o[3] > b[1]); };
  /** The pieces in a strip: its floor up to its edges (a vertex on the wall line takes the floor, not the street). */
  const floorHeight: HeightFn = covers ? (x, y) => { const f = covers.floor(x, y, COVER_EDGE_REACH_M); return f === f ? f : streetHeight(x, y); } : streetHeight;
  const atBridge = (flat: ArrayLike<number>): boolean => { if (!input.rounderNear?.length) return false; const b = boxOfFlat(flat); return input.rounderNear.some(o => o[0] - AT_BRIDGE_M < b[2] && o[2] + AT_BRIDGE_M > b[0] && o[1] - AT_BRIDGE_M < b[3] && o[3] + AT_BRIDGE_M > b[1]); };
  const layerOf = (k: number): RoadLayer => {
    const cls = index.drawClass(k);
    return index.plateauLayerOf(k) ?? (cls === 'square' && index.mesh(k) === 'asphalt' && ringAreaM2(index.ringsOf(k)[0]) >= ASPHALT_SQUARE_MIN_M2 ? 'asphalt' : surfaceLayer(cls, index.mesh(k)));
  };
  /** Does a ground polygon, drawn `lift` over the street, come up through a standing deck anywhere? Read every COMES_UP_STEP_M. */
  const comesUp = (flat: readonly number[], tris: readonly number[], lift: number): boolean => {
    let up = false;
    gridPoints(flat, tris, S, (i, j) => { const top = up ? NaN : gridCeiling(i, j); if (top === top && street0(i * S, j * S) + lift > top + UNDER_TOP_M) up = true; });
    return up;
  };
  // drapeSeal.ts (GROUND_TRIALS, buildCell passes it): the ground polygons' T-junctions sealed across the whole build.
  const sealCtx: DrapeSealCtx | undefined = input.drapeSeal ? { splitAt: new Map(), jobs: [] } : undefined;
  for (let k = 0; k < index.own; k++) {
    const rec = index.records[k];
    // The index's own earcut of the polygon (SurfaceIndex flatOf): the raster and the drawn mesh are the same triangles.
    const { flat, tris: tris0 } = index.flatOf(k);
    if (flat.length < 6) { stats.degenerate++; skipped.add(k); continue; }
    if (!tris0.length) { stats.degenerate++; skipped.add(k); continue; }
    let height = streetHeight;
    let tris = tris0;
    let pieces: Vec2[][][] | null = null;
    // covers: the passage's surface under the roofs, drawn on its floor (h 0).
    let floorPieces: Vec2[][][] = [];
    if (coverDecks.has(k)) {
      // A street over a passage's roof (no deck there): on the land, which lies on the roof's top.
      height = landHeight;
      stats.onCover = (stats.onCover ?? 0) + 1;
    } else if (input.climbs?.has(k) && (!carry || !decide(k).d.draw)) {
      // Not where a street runs below: there it does stand clear.
      tris = tris0.filter((_, i) => { const t = i - i % 3, [a, b, c] = [tris0[t] * 2, tris0[t + 1] * 2, tris0[t + 2] * 2]; return !groundAt((flat[a] + flat[b] + flat[c]) / 3, (flat[a + 1] + flat[b + 1] + flat[c + 1]) / 3); });
      if (!tris.length) { stats.skippedHigh++; skipped.add(k); continue; }
      height = input.climbs.get(k)!;
    } else if (rec.h >= 1 && carry) {
      // bridgeCarry: drawn whole when low over the ground (the ground is cut under it), else as before; carried at a bridge.
      const { d, before } = decide(k);
      if (onRailway(k) && deckSurface(interiorPoint(index.ringsOf(k)))) stats.onRailway = (stats.onRailway ?? 0) + 1;
      if (!d.draw) { stats.skippedHigh++; skipped.add(k); continue; }
      tris = d.whole || !before ? tris0 : before;
      if (d.carriedOnly) stats.carried = (stats.carried ?? 0) + 1;
      height = ownDeck(k) ?? deckHeight;
      stats.onDeck++;
    } else if (rec.h >= 1) {
      let on = carrier(interiorPoint(index.ringsOf(k)));
      if (!on && input.bridgeGaps) {
        const kept = deckShare(flat, tris, (x, y) => !!carrier([x, y]), (x, y) => index.findAll(x, y).some(j => index.records[j].h === 0));
        if (kept) { tris = kept; on = deckHeight; }
      }
      if (!on || onRailway(k)) { stats.skippedHigh++; skipped.add(k); continue; }
      height = ownDeck(k) ?? on;
      stats.onDeck++;
    }
    // redDedupe: a pavement-level polygon the survey overlaps with a red fietspad of its own level (the Beltbrug's berm
    // over the fietspad, 25 m² of grey on the red) gives way to the red; triangle centroids find the overlap.
    const redCutters: number[] = [];
    const nearRed = redOwn && PAVEMENT_LEVEL.has(index.drawClass(k)) ? redBoxesOver(flat, rec.h) : [];
    if (nearRed.length) {
      const seen = new Set<number>();
      for (let t = 0; t < tris0.length; t += 3) {
        const a = tris0[t] * 2, b = tris0[t + 1] * 2, c = tris0[t + 2] * 2;
        const tx0 = Math.min(flat[a], flat[b], flat[c]), tx1 = Math.max(flat[a], flat[b], flat[c]), ty0 = Math.min(flat[a + 1], flat[b + 1], flat[c + 1]), ty1 = Math.max(flat[a + 1], flat[b + 1], flat[c + 1]);
        if (!nearRed.some(r => r[0] < tx1 && r[2] > tx0 && r[1] < ty1 && r[3] > ty0)) continue;
        const cx = (flat[a] + flat[b] + flat[c]) / 3, cy = (flat[a + 1] + flat[b + 1] + flat[c + 1]) / 3;
        // The centroid, the edge midpoints and half-way to each corner (a thin overlap along an edge misses the centroid).
        const probes: Vec2[] = [[cx, cy], [(flat[a] + flat[b]) / 2, (flat[a + 1] + flat[b + 1]) / 2], [(flat[b] + flat[c]) / 2, (flat[b + 1] + flat[c + 1]) / 2], [(flat[c] + flat[a]) / 2, (flat[c + 1] + flat[a + 1]) / 2],
          [(cx + flat[a]) / 2, (cy + flat[a + 1]) / 2], [(cx + flat[b]) / 2, (cy + flat[b + 1]) / 2], [(cx + flat[c]) / 2, (cy + flat[c + 1]) / 2]];
        for (const [px, py] of probes) for (const j of index.findAll(px, py)) {
          if (j === k || seen.has(j) || index.records[j].h !== rec.h || index.drawClass(j) !== 'cycle') continue;
          // On the shared edge of two neighbours (no overlap): not a cutter (the polygon difference would change nothing).
          if (ringDistance(index.ringsOf(j), px, py) <= RED_OVERLAP_MIN_M || ringDistance(index.ringsOf(k), px, py) <= RED_OVERLAP_MIN_M) continue;
          seen.add(j); redCutters.push(j);
        }
      }
    }
    if (rec.h >= 1 && standingFeet.length && rec.c !== 'carriage' && !lowDeckSet.has(k) && !coverDecks.has(k)) {
      const box = boxOfFlat(flat), over = (b: readonly number[]) => b[0] < box[2] && b[2] > box[0] && b[1] < box[3] && b[3] > box[1], feet = standingFeet.filter(f => over(f.box));
      if (feet.length) {
        const cutters = streetBoxes().filter(s => over(s.box)).flatMap(s => cutUnderDecks(index.ringsOf(s.k), feet.map(f => [f.ring])) ?? [index.ringsOf(s.k)]);
        pieces = cutters.length ? cutUnderDecks(index.ringsOf(k), cutters) : null;
      }
    }
    if (rec.h === 0 && (lowDecks.length || landedParts.length || redCutters.length || covers)) {
      // bridgeCarry: a ground polygon under a low deck polygon loses the part under it (a polygon difference).
      const rings = index.ringsOf(k), ring = rings[0];
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (const p of ring) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
      const hits = (b: readonly number[]) => b[0] < x1 && b[2] > x0 && b[1] < y1 && b[3] > y0;
      // covers: under a roof's street (its deck polygons) and in the roofs' strips the polygon is cut; in the strips it
      // is drawn on the passage floor (floorPieces), under the street beside them not at all.
      const inStrips = coverRings.filter(c => hits(c.box)).map(c => c.rings);
      const coverCutters = inStrips.length || coverDeckBoxes.some(c => hits(c.box)) ? [...inStrips, ...coverDeckBoxes.filter(c => hits(c.box)).map(c => index.ringsOf(c.k))] : [];
      if (inStrips.length) floorPieces = clipToRings(rings, inStrips);
      if (floorPieces.length) stats.coverFloor = (stats.coverFloor ?? 0) + 1;
      const cutters = [...(SURVEYED_STREETS.has(rec.c) ? lowDecks : greenDecks).filter(l => l.box[0] < x1 && l.box[2] > x0 && l.box[1] < y1 && l.box[3] > y0).map(l => index.ringsOf(l.k)), ...landedParts.filter(l => hits(l.box) && (!l.carried || rec.c === 'square')).map(l => l.rings), ...redCutters.map(j => index.ringsOf(j)), ...coverCutters];
      pieces = cutters.length ? cutUnderDecks(rings, cutters) : null;
      if (pieces && redCutters.length) stats.redCut = (stats.redCut ?? 0) + 1;
      if (pieces) {
        stats.groundCut = (stats.groundCut ?? 0) + 1;
        // Wholly under the deck: nothing of it is drawn; the deck covers it (not `skipped`: the land under it may go).
        if (!pieces.length && !floorPieces.length) { stats.groundUnder = (stats.groundUnder ?? 0) + 1; continue; }
      }
    }
    const cls = index.drawClass(k);
    const layer = get(layerOf(k));
    // redDedupe: the fietspad's float bounded (RED_CYCLE_TOL), whatever its colour: a path that turned grey lay loose again.
    const redPlane = redOwn && cls === 'cycle';
    const flush = rec.f === 1 && !isLow(cls), lift = surfaceLift(cls, flush);
    const src: GroundSource = cls === 'carriage' && index.mesh(k) === 'cycle' ? 'fietsstraat' : BGT_SOURCE[cls];
    if (sealCtx) sealCtx.jobs.push(() => traceMark(layer, src)); else traceMark(layer, src);
    // The street under a canal bridge and the ground beside it (rounderNear).
    const shape = (c: ArrayLike<number>, q: ArrayLike<number>): ArrayLike<number> => (rec.h === 0 && (PAVED_ROUND.has(rec.c) || atBridge(flat) || underRailway(flat)) ? flipThin(c, q, height) : q);
    // Under a path up on a railway bridge the street keeps the pieces that path used to cut it into: whole, ear clipping spans it with long thin triangles.
    if (rec.h === 0 && underRailway(flat)) {
      const b = boxOfFlat(flat), over = railwayPathsOn.filter(({ box: o }) => o[0] < b[2] && o[2] > b[0] && o[1] < b[3] && o[3] > b[1]).map(l => index.ringsOf(l.k));
      pieces = (pieces ?? [[...index.ringsOf(k)] as Vec2[][]]).flatMap(p => { const out = cutUnderDecks(p, over); return out ? [...out, ...clipToRings(p, over)] : [p]; });
    }
    // A ground polygon that comes up through a standing deck: its part under that deck is drawn by itself and cut at the deck.
    if (rec.h === 0 && standingDecks.length) {
      const box = boxOfFlat(flat), over = standingDecks.filter(l => l.box[0] < box[2] && l.box[2] > box[0] && l.box[1] < box[3] && l.box[3] > box[1] && !pitted(l.k)).map(l => index.ringsOf(l.k));
      if (over.length && comesUp(flat, tris0, lift)) {
        const whole = pieces ?? [[...index.ringsOf(k)] as Vec2[][]], tol = redPlane ? RED_CYCLE_TOL : flush ? FLUSH_TOL : DRAPE_TOL[cls], below = emptyMesh();
        for (const piece of whole.flatMap(p => clipToRings(p, over))) { const f = flatten(piece); if (f.flat.length >= 6) drapeAdaptive(below, f.flat, earcut(f.flat, f.holes), height, lift, DRAPE_MAX_EDGE_M / 2, tol.sag * tolScale, minEdgeM, tol.float * tolScale); }
        const { mesh, cutM2 } = cutAbove(below, ceiling);
        // Cut only where something goes: a split changes the triangles beside it.
        if (cutM2 >= RISE_MIN_M2) {
          pieces = whole.flatMap(p => cutUnderDecks(p, over) ?? [p]);
          append(layer, mesh);
          stats.roseThrough = (stats.roseThrough ?? 0) + 1;
          stats.roseThroughM2 = (stats.roseThroughM2 ?? 0) + cutM2;
        }
      }
    }
    const walked = cls === 'foot' || cls === 'pedestrian', calmHere = walked ? input.calm?.walk : cls === 'square' ? input.calm?.square : input.calm?.road;
    const calmEdge = walked || cls === 'square' ? DRAPE_CALM_WALK_EDGE_M : DRAPE_CALM_EDGE_M;
    // deckSideFine: a ground polygon near a measured deck (LOD 0 only).
    let fine: DeckSideFine | undefined;
    if (rec.h === 0 && !far && input.decksNear) {
      let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
      for (let i = 0; i < flat.length; i += 2) { x0 = Math.min(x0, flat[i]); y0 = Math.min(y0, flat[i + 1]); x1 = Math.max(x1, flat[i]); y1 = Math.max(y1, flat[i + 1]); }
      if (input.decksNear(x0, y0, x1, y1)) fine = { minEdge: DECK_SIDE_MIN_EDGE_M * (touch ? TOUCH_MIN_EDGE_SCALE : 1), at: input.deckWeight };
    }
    if (rec.h >= 1) for (const f of pieces ? pieces.map(p => { const q = flatten(p); return { flat: q.flat, tris: earcut(q.flat, q.holes) }; }) : [{ flat, tris }]) drapeAdaptive(layer, f.flat, f.tris, height, lift, far ? 2 * DECK_DRAPE_MAX_EDGE_M : DECK_DRAPE_MAX_EDGE_M, DECK_DRAPE_TOL_M, 1.5, DECK_DRAPE_TOL_M, 0, Infinity, undefined, sealCtx);
    else if (pieces) {
      const tol = redPlane ? RED_CYCLE_TOL : flush ? FLUSH_TOL : DRAPE_TOL[cls], low = isLow(cls);
      const sagTol = ((low && input.drapeTol) || tol.sag) * tolScale, floatTol = ((low && input.drapeFloatTol) || tol.float) * tolScale;
      for (const piece of pieces) {
        const f = flatten(piece);
        if (f.flat.length < 6) continue;
        const step = input.dataStep?.(f.flat[0], f.flat[1]) ?? 0, coarse = step > DRAPE_MIN_EDGE_M;
        drapeAdaptive(layer, f.flat, shape(f.flat, earcut(f.flat, f.holes)), height, lift, DRAPE_MAX_EDGE_M, sagTol, coarse ? step : minEdgeM, floatTol, coarse ? DRAPE_MIN_AREA_STEPS * step * step : 0, coarse && input.roadStrips ? ROAD_STRIP_GATE_STEPS * step : Infinity, fine, sealCtx, far || input.drapeMiss === false ? Infinity : DRAPE_MISS_EDGE_M, calmHere, calmEdge);
      }
    } else {
      const tol = redPlane ? RED_CYCLE_TOL : flush ? FLUSH_TOL : DRAPE_TOL[cls], low = isLow(cls);
      // Where the relief was measured coarser than the drape's own minimum (the 4 m ring), no triangle splits finer
      // than a data sample: not by edge, and not by area, which on a verge strip's slivers is what the edge test misses.
      const step = input.dataStep?.(flat[0], flat[1]) ?? 0, coarse = step > DRAPE_MIN_EDGE_M;
      const sagTol = ((low && input.drapeTol) || tol.sag) * tolScale;
      const floatTol = ((low && input.drapeFloatTol) || tol.float) * tolScale;
      drapeAdaptive(layer, flat, shape(flat, tris), height, lift, far ? 2 * DRAPE_MAX_EDGE_M : DRAPE_MAX_EDGE_M, sagTol, coarse ? step : minEdgeM, far ? Infinity : floatTol, coarse ? DRAPE_MIN_AREA_STEPS * step * step : 0, coarse && input.roadStrips ? ROAD_STRIP_GATE_STEPS * step : Infinity, fine, sealCtx, far || input.drapeMiss === false ? Infinity : DRAPE_MISS_EDGE_M, calmHere, calmEdge);
    }
    // covers: the parts in a roof's strip on the passage floor (the drape is measured there: no coarse gates).
    for (const piece of floorPieces) {
      const f = flatten(piece);
      if (f.flat.length < 6) continue;
      const tol = redPlane ? RED_CYCLE_TOL : flush ? FLUSH_TOL : DRAPE_TOL[cls];
      drapeAdaptive(layer, f.flat, earcut(f.flat, f.holes), floorHeight, lift, DRAPE_MAX_EDGE_M, tol.sag * tolScale, minEdgeM, tol.float * tolScale, 0, Infinity, undefined, sealCtx);
    }
    stats.drawn[cls]++;
  }
  // drapeSeal.ts: every ground polygon's leaves drawn once all are split, sealed against the neighbours' split points.
  if (sealCtx) for (const job of sealCtx.jobs) job();
  // Kerbs: the face toward the lower side, the granite line on the upper edge, posts along canal-side pavements.
  const kerb = get('kerb');
  traceMark(kerb, 'bgtKerb');
  /**
   * The classes either side of a kerb of a standing deck (left, right), or null: a road and a pavement that both lie on the deck.
   * The index answers with the street under such a deck first, so its kerb read as one between two halves of the path below
   * and was left out (Flierbosdreef 52.313692, 4.957426), or was drawn down there.
   */
  const deckKerb = (x: number, y: number, nx: number, ny: number): [RoadClass, RoadClass] | null => {
    if (!input.standingDeck || !(input.deckWeight(x, y) > 0) || deckHeight(x, y) - streetHeight(x, y) < KERB_CLEAR_M) return null;
    const side = (s: number): RoadClass | null => { const k = index.findAll(x + s * nx * KERB_PROBE_M, y + s * ny * KERB_PROBE_M).find(j => index.records[j].h >= 1); return k === undefined ? null : index.drawClass(k); };
    const left = side(1), right = side(-1);
    return left && right && isLow(left) !== isLow(right) ? [left, right] : null;
  };
  /** What the finer line has between two points of the run as it is read (KERB_READ_M), for the kerb being drawn. */
  let finer: [Vec2, Vec2, Vec2[]][] = [];
  const refined = (run: readonly Vec2[]): Vec2[] => (finer.length ? run.flatMap((p, i) => (i ? [...between(finer, run[i - 1], p), onFiner(finer, p)] : [onFiner(finer, p)])) : [...run]);
  const kerbRuns = (e: readonly number[]): Vec2[][] => {
    const run = decodeKerb(e, touch ? KERB_SIMPLIFY_M * TOUCH_KERB_SIMPLIFY_SCALE : KERB_READ_M);
    finer = touch ? [] : finerPoints(decodeKerb(e, KERB_SIMPLIFY_M), run);
    let parts: Vec2[][];
    if ((!lowDecks.length && !landedParts.length) || run.length < 2) parts = [run];
    else {
      // bridgeCarry: a ground-level kerb inside a low deck polygon is not drawn (the ground it divides was cut away). A
      // kerb on a deck polygon's own edge (the deck's kerbs, or a ground kerb meeting the deck) lies on its ring: kept.
      parts = runsOutside(run, insideLowDeck);
      if (parts.length !== 1 || parts[0].length !== run.length) stats.kerbCut = (stats.kerbCut ?? 0) + 1;
    }
    if (!index.hasClassOverrides) return parts;
    // Where crossingStrips or parkingIslands turned a footway strip into carriageway/parking, a merged kerb run can
    // still contain segments that now have road-level polygons on both sides (Marnixstraat 2cf12154: kerb walls right
    // across the zebra crossing). Split out any segment whose two sides are both low at ground level.
    const out: Vec2[][] = [];
    for (const p of parts) {
      if (p.length < 2) continue;
      let cur: Vec2[] = [];
      for (let i = 0; i + 1 < p.length; i++) {
        const a = p[i], b = p[i + 1], dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
        let drop = false;
        if (l > 1e-4) {
          const mx = (a[0] + b[0]) / 2, my = (a[1] + b[1]) / 2, nx = -dy / l, ny = dx / l;
          if ((index.heightAt(mx, my) ?? 0) === 0 && !deckKerb(mx, my, nx, ny)) {
            const lc = index.classAt(mx + nx * KERB_PROBE_M, my + ny * KERB_PROBE_M, false);
            const rc = index.classAt(mx - nx * KERB_PROBE_M, my - ny * KERB_PROBE_M, false);
            if (isLow(lc) && isLow(rc)) drop = true;
          }
        }
        if (drop) { if (cur.length >= 2) out.push(cur); cur = []; }
        else { if (!cur.length) cur.push(a); cur.push(b); }
      }
      if (cur.length >= 2) out.push(cur);
    }
    return out;
  };
  const drawKerb = (run: Vec2[], split = true): void => {
    if (run.length < 2) return;
    const st = stations(run), total = st[st.length - 1];
    if (total < 0.3) return;
    // The sides are probed at the middle 4 m station, as before the relief-adaptive stations.
    const probe = densify(run, KERB_PROBE_STEP_M), middle = Math.floor(probe.length / 2);
    // A standing deck's own kerb: along half its stations or more. It is read at the one nearest its middle.
    const onDeckAt: number[] = [];
    if (input.standingDeck) for (let i = 1; i < probe.length; i++) {
      const p = probe[i - 1], q = probe[i], len = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1;
      if (deckKerb((p[0] + q[0]) / 2, (p[1] + q[1]) / 2, -(q[1] - p[1]) / len, (q[0] - p[0]) / len)) onDeckAt.push(i);
    }
    const ofDeck = onDeckAt.length * 2 >= probe.length - 1 && onDeckAt.length > 0;
    // One run round a whole island, at street level and then over a viaduct: a kerb of its own for each part, or the deck's part
    // lay on the street below (Karspeldreef 52.308124, 4.955900: 26 of 91 stations).
    if (split && !ofDeck && onDeckAt.length) {
      const parts = deckStretches(probe.length - 1, onDeckAt);
      if (parts.length > 1) { for (const [i, j] of parts) drawKerb(probe.slice(i, j + 1)); return; }
    }
    const mid = ofDeck ? onDeckAt.reduce((m, i) => (Math.abs(i - middle) < Math.abs(m - middle) ? i : m)) : middle, a = probe[Math.max(0, mid - 1)], b = probe[Math.min(probe.length - 1, mid)];
    const cx = (a[0] + b[0]) / 2, cy = (a[1] + b[1]) / 2, dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy) || 1, nx = -dy / l, ny = dx / l;
    const h = index.heightAt(cx, cy) ?? 0, bridge = ofDeck || h >= 1, own = ofDeck ? deckKerb(cx, cy, nx, ny) : null;
    const left = own ? own[0] : index.classAt(cx + nx * KERB_PROBE_M, cy + ny * KERB_PROBE_M, bridge), right = own ? own[1] : index.classAt(cx - nx * KERB_PROBE_M, cy - ny * KERB_PROBE_M, bridge);
    // Both sides low: a kerb of a footway island drawn as street (parkingIslands); the street has none there.
    if (isLow(left) && isLow(right)) return;
    // zonePlateaus.ts: no kerb line between a plateau and the zone or a footway (one flush surface).
    if (!bridge && !isLow(left) && !isLow(right) && (index.plateauAt(cx + nx * KERB_PROBE_M, cy + ny * KERB_PROBE_M) || index.plateauAt(cx - nx * KERB_PROBE_M, cy - ny * KERB_PROBE_M))) return;
    const lowLeft = isLow(left) && !isLow(right), lowRight = isLow(right) && !isLow(left);
    if (!bridge && split && coverDecks.size) {
      // covers: a ground kerb under a roof's street, off the passage's strip, is not drawn (its polygons were cut there).
      const parts = runsOutside(run, (x, y) => { if (!onCoverDeck(x, y)) return false; const f = covers!.floor(x, y); return f !== f; });
      if (parts.length !== 1 || parts[0].length !== run.length) { for (const p of parts) drawKerb(p, false); return; }
    }
    let height = bridge ? streetHeight : groundHeight;
    if (bridge) {
      let on = deckSurface([cx, cy]) ?? (onCoverDeck(cx, cy) ? landHeight : null) ?? (carry && index.findAll(cx, cy).some(j => index.records[j].h >= 1 && decide(j).d.draw) ? deckHeight : null);
      if (!on) return;
      on = ownDeckAt(cx, cy) ?? on;
      height = input.kerbLevels ? kerbLevel(on, streetHeight) : on;
    }
    // Decks hump within a span (DECK_DRAPE_MAX_EDGE_M); on land, no finer than the relief was measured.
    // Near the rider a kerb that still misses the ground by DRAPE_MISS_M goes finer, as the street's triangles do: with a
    // station every 4 m it stood 17 cm over the road at the foot of a ramp (Erasmusgracht 52.375372, 4.847540).
    const stone = refined(run);
    let whole = bridge ? densifyOnRelief(stone, height, KERB_RELIEF_TOL_M, 1, DECK_DRAPE_MAX_EDGE_M)
      : densifyOnRelief(stone, height, KERB_RELIEF_TOL_M * (touch ? TOUCH_KERB_RELIEF_SCALE : 1), Math.max(KERB_PROBE_STEP_M / 2, input.dataStep?.(cx, cy) ?? 0), DRAPE_MAX_EDGE_M);
    if (!bridge && !far && !touch && input.drapeMiss !== false) whole = densifyOnRelief(whole, height, DRAPE_MISS_M, KERB_MISS_STEP_M, DRAPE_MAX_EDGE_M, input.calm?.road);
    stats.kerbs++; stats.kerbM += total;
    if (!lowLeft && !lowRight) stats.kerbUnsided++;
    for (const line of withoutJumps(whole, height)) {
      if (!lowLeft && !lowRight) {
        // No face: the line alone (a kerb between two pavements of different heights the survey does not say).
        ribbon(kerb, line, 0, KERB_LINE_M, height, KERB_LINE_Z, { step: Infinity });
        continue;
      }
      const facing: 1 | -1 = lowLeft ? 1 : -1, into = lowLeft ? -1 : 1; // `into`: toward the upper side (way-left is +)
      const foot = bridge ? BRIDGE_KERB_BOTTOM : KERB_FACE_BOTTOM;
      edgeWall(kerb, line, 0, height, KERB_TOP, foot, facing, { step: Infinity, footColour: input.kerbGutter ? kerbFootTint(foot) : undefined });
      ribbon(kerb, line, into * KERB_LINE_M / 2, KERB_LINE_M, height, KERB_LINE_Z, { step: Infinity });
      if (!input.kerbGutter) {
        // The shadow line on the low side at the face's foot, at the rails' lift over the relief (ROAD_MARK_LIFT.rail).
        // Lane road-look-continuity 2026-10-29: 0.14 m of flat tint was under a pixel from the phone's chase camera, so the
        // level step vanished and the road grey ran into the pavement grey. A 0.45 m ramp from the groove tone at the face
        // to none reads at chase distance and has no hard outer edge. `into` > 0: the upper side is the ribbon's left, so
        // the face (and the dark end) is the ramp's left edge.
        const lowCls = (lowLeft ? left : right)!, lowMesh = index.meshAt(cx - into * nx * KERB_PROBE_M, cy - into * ny * KERB_PROBE_M, bridge) ?? 'asphalt';
        const end = KERB_SHADOW_ENDS[surfaceLayer(lowCls, lowMesh)] ?? KERB_SHADOW_ENDS.asphalt!;
        // kerbEnds: the ramp ends in the low side's tone where each piece of the run lies, not the run's middle probe's.
        const pieces = input.kerbEnds ? kerbEndPieces(line, into, end, lowCls, (x, y) => { const c = index.classAt(x, y, bridge); return c && isLow(c) ? KERB_SHADOW_ENDS[surfaceLayer(c, index.meshAt(x, y, bridge) ?? 'asphalt')] ?? null : null; }) : [{ pts: line, end }];
        for (const { pts, end } of pieces) ribbon(kerb, pts, -into * kerbShadowWidth / 2, kerbShadowWidth, height, ROAD_MARK_LIFT.rail, { step: Infinity, ramp: into > 0 ? { left: KERB_SHADOW_TINT, right: end } : { left: end, right: KERB_SHADOW_TINT } });
      }
      // Posts along the pavement's kerb, not round the planted berms, islands and squares (roads lane R1 doubled the
      // kerbs of -1_-1 with those; the bollards stay at main's count, 25k against 24k triangles).
      const upper = lowLeft ? right : left;
      if (input.canalSide && input.lod === 0 && !(upper && ANCILLARY_CLASSES.includes(upper))) {
        const before = get('bollard').positions.length;
        traceMark(get('bollard'), 'bgtKerb');
        bollards(get('bollard'), line, into * 0.3, height, KERB_TOP, input.canalSide);
        stats.bollards += (get('bollard').positions.length - before) / 27;
      }
    }
  };
  for (const e of cell.kerbs) for (const run of kerbRuns(e)) drawKerb(run);
  // zonePlateaus.ts: a plateau's edges against road level get the kerb face the survey has no run for.
  for (const run of index.plateauKerbRuns()) drawKerb(run);
  // A raised strip on a bridge against its road, where the survey has no kerb: it stood 10 cm over the road without a face (Gooiseweg, 52.318672, 4.961664).
  if (input.bridgeGaps && !far) {
    const deckPolys: { c: RoadClass; h: number; rings: readonly (readonly Vec2[])[] }[] = [];
    for (let k = 0; k < index.own; k++) if (index.records[k].h >= 1 && (isLow(index.drawClass(k)) || index.raised(k))) deckPolys.push({ c: index.drawClass(k), h: index.records[k].h, rings: index.ringsOf(k) });
    if (deckPolys.length > 1) for (const run of bareKerbRuns(kerbEdges(deckPolys, 0.05), cell.kerbs.map(e => decodeKerb(e, 0)))) { stats.kerbAdded = (stats.kerbAdded ?? 0) + 1; drawKerb(run); }
  }
  for (const l of Object.keys(layers) as RoadLayer[]) if (!layers[l]!.indices.length) delete layers[l];
  stats.ms = Date.now() - t0;
  return { layers, stats, skipped, ...(carry ? { lowDeck: (k: number) => lowDeckSet.has(k) } : {}), ...(landedParts.length ? { landedCut: (x: number, y: number) => landedParts.some(l => x >= l.box[0] && x <= l.box[2] && y >= l.box[1] && y <= l.box[3] && pointInFlat(l.rings[0], x, y)) } : {}) };
}

/** redDedupe: a probe this close to either polygon's ring is on their shared edge, not in an overlap. */
export const RED_OVERLAP_MIN_M = 0.05;
/** bridgeCarry: a kerb this close to a low deck polygon's ring is on the deck's edge and stays. */
export const KERB_ON_DECK_EDGE_M = 0.1;
function ringDistance(rings: readonly (readonly Vec2[])[], x: number, y: number): number {
  let best = Infinity;
  for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const ax = r[j][0], ay = r[j][1], dx = r[i][0] - ax, dy = r[i][1] - ay, l2 = dx * dx + dy * dy;
    const t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
    best = Math.min(best, Math.hypot(x - ax - t * dx, y - ay - t * dy));
  }
  return best;
}

/** A kerb run as metres (roadCells decodeRoadLine), simplified to `simplifyM` (densifyOnRelief adds the stations). */
function decodeKerb(e: readonly number[], simplifyM: number = KERB_SIMPLIFY_M): Vec2[] {
  const out: Vec2[] = [];
  let x = 0, y = 0;
  for (let i = 0; i + 1 < e.length; i += 2) { x += e[i]; y += e[i + 1]; out.push([x / 10, y / 10]); }
  return out.length >= 2 ? simplifyLine(out, simplifyM) : out;
}

/** Per stretch of `coarse` that `fine` follows more closely (both simplified from one line, so in the same order): its two ends and the points between. */
export function finerPoints(fine: readonly Vec2[], coarse: readonly Vec2[]): [Vec2, Vec2, Vec2[]][] {
  const out: [Vec2, Vec2, Vec2[]][] = [];
  let at = 0;
  for (let i = 0; i + 1 < coarse.length; i++) {
    const b = coarse[i + 1], last = i + 2 === coarse.length;
    let to = at + 1;
    while (to < fine.length - 1 && (last || fine[to][0] !== b[0] || fine[to][1] !== b[1])) to++;
    if (to > at + 1) out.push([coarse[i], b, fine.slice(at + 1, to)]);
    at = to;
  }
  return out;
}

/** A point where a run was cut, moved from the coarse stretch it lies on to the finer line there; any other point as it is. */
function onFiner(finer: readonly [Vec2, Vec2, Vec2[]][], v: Vec2): Vec2 {
  for (const [p, q, pts] of finer) {
    const l = Math.hypot(q[0] - p[0], q[1] - p[1]);
    if (l < 1e-6) continue;
    const t = ((v[0] - p[0]) * (q[0] - p[0]) + (v[1] - p[1]) * (q[1] - p[1])) / l;
    if (t < 0.01 || t > l - 0.01 || Math.abs((v[0] - p[0]) * (q[1] - p[1]) - (v[1] - p[1]) * (q[0] - p[0])) / l > 0.01) continue;
    let best = v, d = Infinity;
    [...pts, q].forEach((b, i) => {
      const a = i ? pts[i - 1] : p, dx = b[0] - a[0], dy = b[1] - a[1], f = Math.max(0, Math.min(1, ((v[0] - a[0]) * dx + (v[1] - a[1]) * dy) / (dx * dx + dy * dy || 1))), c: Vec2 = [a[0] + dx * f, a[1] + dy * f], m = Math.hypot(c[0] - v[0], c[1] - v[1]);
      if (m < d) { d = m; best = c; }
    });
    return best;
  }
  return v;
}
/** The finer points (finerPoints) on the way from `a` to `b`, which lie on one of the coarse stretches: its ends, or where a run was cut. */
function between(finer: readonly [Vec2, Vec2, Vec2[]][], a: Vec2, b: Vec2): Vec2[] {
  for (const [p, q, pts] of finer) {
    const dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
    if (l < 1e-6) { if (a[0] === p[0] && a[1] === p[1] && b[0] === q[0] && b[1] === q[1]) return pts; continue; }
    const along = (v: Vec2) => ((v[0] - p[0]) * dx + (v[1] - p[1]) * dy) / l, off = (v: Vec2) => Math.abs((v[0] - p[0]) * dy - (v[1] - p[1]) * dx) / l;
    const ta = along(a), tb = along(b);
    if (off(a) > 0.01 || off(b) > 0.01 || ta < -0.01 || tb > l + 0.01 || tb <= ta) continue;
    return ta < 0.01 && tb > l - 0.01 ? pts : pts.filter(v => along(v) > ta + 0.01 && along(v) < tb - 0.01);
  }
  return [];
}

// ------------------------------------------------------------------ extractor helpers (also the fixture and tests)

/**
 * Shared edges between a low-class and a high-class polygon at equal `h` (roadCells kerbBetween), merged into
 * runs. Vertices match exactly after rounding to `tol` metres (the survey's neighbours share vertices to the
 * centimetre within one bronhouder). Returns polylines in metres.
 */
export function kerbEdges(polys: readonly { c: RoadClass; h: number; rings: readonly (readonly Vec2[])[] }[], tol = 0.01): Vec2[][] {
  const q = (v: number) => Math.round(v / tol);
  const vkey = (p: readonly number[]) => `${q(p[0])},${q(p[1])}`;
  const edges = new Map<string, { a: Vec2; b: Vec2; owners: number[] }>();
  polys.forEach((poly, k) => {
    for (const ring of poly.rings) {
      const pts = ring.length > 1 && ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1] ? ring.slice(0, -1) : ring;
      for (let i = 0; i < pts.length; i++) {
        const a = pts[i], b = pts[(i + 1) % pts.length], ka = vkey(a), kb = vkey(b);
        if (ka === kb) continue;
        const key = ka < kb ? `${ka}|${kb}` : `${kb}|${ka}`;
        const e = edges.get(key);
        if (e) e.owners.push(k); else edges.set(key, { a: [a[0], a[1]], b: [b[0], b[1]], owners: [k] });
      }
    }
  });
  const low = (c: RoadClass) => (KERB_LOW_CLASSES as readonly RoadClass[]).includes(c);
  const segs: [Vec2, Vec2][] = [];
  for (const e of edges.values()) {
    if (e.owners.length !== 2) continue;
    const p = polys[e.owners[0]], r = polys[e.owners[1]];
    if (p.h !== r.h || low(p.c) === low(r.c)) continue;
    // Both classes must be kerb classes (a parking bay beside a carriageway is low/low, skipped above; a driveway beside a footway high/high).
    segs.push([e.a, e.b]);
  }
  // Chain segments into runs by shared endpoints.
  const byEnd = new Map<string, number[]>();
  segs.forEach((s, i) => { for (const p of s) { const k = vkey(p); (byEnd.get(k) ?? byEnd.set(k, []).get(k)!).push(i); } });
  const used = new Set<number>(), out: Vec2[][] = [];
  const extend = (run: Vec2[], fromEnd: boolean) => {
    for (;;) {
      const tip = fromEnd ? run[run.length - 1] : run[0], k = vkey(tip);
      const next = (byEnd.get(k) ?? []).find(i => !used.has(i));
      if (next === undefined) return;
      used.add(next);
      const [a, b] = segs[next], other = vkey(a) === k ? b : a;
      if (fromEnd) run.push(other); else run.unshift(other);
    }
  };
  segs.forEach((s, i) => {
    if (used.has(i)) return;
    used.add(i);
    const run: Vec2[] = [s[0], s[1]];
    extend(run, true); extend(run, false);
    out.push(run);
  });
  return out;
}

/** A kerb of the survey this near an edge, metres, is that edge's own. */
const KERB_THERE_M = 0.6;
/** The parts of `runs` that no line of `kerbs` runs along, segment by segment (judged at the middle). */
export function bareKerbRuns(runs: readonly (readonly Vec2[])[], kerbs: readonly (readonly Vec2[])[]): Vec2[][] {
  if (!runs.length) return [];
  let x0 = Infinity, y0 = Infinity, x1 = -Infinity, y1 = -Infinity;
  for (const r of runs) for (const p of r) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
  const M = KERB_THERE_M, segs: [Vec2, Vec2][] = [];
  for (const k of kerbs) for (let i = 1; i < k.length; i++) { const a = k[i - 1], b = k[i]; if (Math.max(a[0], b[0]) >= x0 - M && Math.min(a[0], b[0]) <= x1 + M && Math.max(a[1], b[1]) >= y0 - M && Math.min(a[1], b[1]) <= y1 + M) segs.push([a, b]); }
  const there = (x: number, y: number) => segs.some(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / l2)) : 0; return Math.hypot(a[0] + dx * t - x, a[1] + dy * t - y) < M; });
  const out: Vec2[][] = [];
  for (const r of runs) {
    let cur: Vec2[] = [];
    for (let i = 1; i < r.length; i++) {
      if (there((r[i - 1][0] + r[i][0]) / 2, (r[i - 1][1] + r[i][1]) / 2)) { if (cur.length > 1) out.push(cur); cur = []; continue; }
      if (!cur.length) cur.push(r[i - 1]);
      cur.push(r[i]);
    }
    if (cur.length > 1) out.push(cur);
  }
  return out;
}

/**
 * Share of a polyline's stations (every `step` metres, the ends included) lying inside a polygon `inside`
 * accepts: the cover test for roadCells coverWays (≥ 0.8 → the way emits no bands).
 */
export function coveredShare(line: readonly Vec2[], inside: (x: number, y: number) => boolean, step = 2): number {
  const st = stations(line), total = st[st.length - 1];
  if (!(total > 0)) return 0;
  let n = 0, hit = 0;
  for (let s = 0; s <= total + 1e-6; s += step) {
    const t = Math.min(s, total);
    let i = 1; while (i < st.length - 1 && st[i] < t) i++;
    const u = (t - st[i - 1]) / ((st[i] - st[i - 1]) || 1), p: Vec2 = [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * u, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * u];
    n++;
    if (inside(p[0], p[1])) hit++;
  }
  return hit / n;
}
export const COVER_SHARE = 0.8;

/** Douglas–Peucker simplification of an open or closed ring to `tol` metres (the extract's 0.1 m). */
export function simplifyRing(pts: readonly Vec2[], tol: number): Vec2[] {
  if (pts.length <= 4) return pts.map(p => [p[0], p[1]]);
  const closed = pts[0][0] === pts[pts.length - 1][0] && pts[0][1] === pts[pts.length - 1][1];
  const open = closed ? pts.slice(0, -1) : pts;
  // A closed ring: split at the farthest vertex from the first so both halves are open chains.
  let far = 1, best = -1;
  for (let i = 1; i < open.length; i++) { const d = (open[i][0] - open[0][0]) ** 2 + (open[i][1] - open[0][1]) ** 2; if (d > best) { best = d; far = i; } }
  const dp = (a: number, b: number, keep: boolean[]) => {
    if (b - a < 2) return;
    const p = open[a], q = open[b], dx = q[0] - p[0], dy = q[1] - p[1], l = Math.hypot(dx, dy);
    let worst = 0, at = -1;
    for (let i = a + 1; i < b; i++) {
      const d = l > 1e-9 ? Math.abs((open[i][0] - p[0]) * dy - (open[i][1] - p[1]) * dx) / l : Math.hypot(open[i][0] - p[0], open[i][1] - p[1]);
      if (d > worst) { worst = d; at = i; }
    }
    if (worst > tol && at > 0) { keep[at] = true; dp(a, at, keep); dp(at, b, keep); }
  };
  const keep = new Array<boolean>(open.length).fill(false);
  keep[0] = true; keep[far] = true; keep[open.length - 1] = true;
  dp(0, far, keep); dp(far, open.length - 1, keep);
  const out = open.filter((_, i) => keep[i]).map(p => [p[0], p[1]] as Vec2);
  // Consecutive duplicates (the survey repeats vertices) go; the closing vertex is not repeated.
  const dedup: Vec2[] = [];
  for (const p of out) if (!dedup.length || Math.hypot(p[0] - dedup[dedup.length - 1][0], p[1] - dedup[dedup.length - 1][1]) > 1e-9) dedup.push(p);
  if (dedup.length > 1 && Math.hypot(dedup[0][0] - dedup[dedup.length - 1][0], dedup[0][1] - dedup[dedup.length - 1][1]) <= 1e-9) dedup.pop();
  return dedup;
}
