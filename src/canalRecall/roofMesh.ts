// Roofs and gables for the three.js building layer.
//
// MapLibre extrusions are prisms, so every building ends in a flat lid. This
// module decides, per building, whether it gets a real roof and builds it:
//   gable      – ridge along the long axis, a shaped gable on each short end: the canal
//                house. Shapes: step, neck, raised neck with white claws, bell, clock,
//                spout (warehouse, with shutters), plain, and the flat-topped cornice
//                front (lijstgevel) with a deep white cornice and the roof hipped behind it
//   pitched    – the same slopes with plain triangular ends: a terrace or a block
//   mansard    – steep lower slope, shallow top, dormers on the steep faces
//   mansardHip – a mansard on all four sides with a flat top: the 19th-century row
//                house, dormers to the street and a white eaves cornice
//   hipped     – four slopes (schilddak): villas and 19th-century blocks
//   halfHipped – gable ends clipped by a small hip (wolfdak)
//   school     – steep Amsterdam School tile roof: deep eaves, softened hip corners, a dormer band
//   sawtooth   – north-light sheds on big low industrial footprints
//   parapet    – flat roof behind a parapet with a coping: post-war and modern blocks
// plus a small corner turret with a spire where a 19th-century block has a cut corner.
// The plan (`planBuildingRoof`) is pure and deterministic from the building id
// and its footprint, so it runs in the tile decorator (to lower the plain wall to
// the eaves) and again in the mesh builder (to build the geometry) and agrees.
// Convex nonrectangular footprints can slope inward from their actual perimeter
// to a flat deck. Concave wings roof inscribed rectangles over a flat lid.

import { seedIdOf } from './designUnits/drawProps.js';
import earcut from 'earcut';
import { largeTierProperties } from './largeBuildingTier.js';
import { RoofSink, type V2, type V3 } from './roofSink.js';
import { buurtRoofKitOf, drawKitFront, kitDrawsFront, pitchBandM, type BuurtRoofKit } from './buurtGenerator/kit/roofKit.js';
import { findChamfer, inscribedRects, insetRing, openRing, parapetRingOk, perimeterRoofInset, rectHangM, ringAreaM2, signedArea, uncoveredShare } from './roofFootprint.js';
import { gableAccents, outlineBand, vergeBoards } from './gableTrim.js';
import { carveGable, carvingOf, type GableCarvingKind } from './gableCarving.js';
import { cutTrimOn, frontChord, onChord, wallTopSegments, type FrontChord } from './roofs/cutEdges.js';
import { repeatedTerraceRoofTriangles, type RepeatedTerraceRoof } from './repeatedTerraceRoof.js';
import { secondStreetFront, streetGableEnds, type StreetFacing } from './streetGableEnds.js';
import { saddleOnWall, seatedOn, streetWalls, wholeWalls } from './roofs/frontSaddle.js';
import { turnRect, turnRidgeToAxis, turnRidgeToStreet, TURN_MAX_FRONT_M } from './streetRidge.js';
import { gableEndWalls } from './streetGableEnds.js';
import { DORMER_WALL_M, dormersInside, type DormerMark } from './roofs/dormersInside.js';
import { axisGapDeg } from './roofs/ridgeAxis.js';
import { chimneyShare, SADDLE_MIN_M2, saddleOf, saddleRiseM, type SaddleStamp } from './roofs/measuredSaddle.js';
import { zeroArea } from './roofOverhang.js';
import { terraceSeedOf } from './terraceRows.js';
import { runDesignOf } from './look/runDesign.js';
import { flatRoofsOn } from './look/flatRoofs.js';
import { parapetCopingHex } from './roofs/roofEdge.js';
import { isRowCrown, ROW_STONE, rowCrownAccents, rowCrownProfile, rowCrownStone, type RowCrown } from './houseLine/crownProfile.js';

/** House rows: the dormer kinds a row roof draws. `ornate-pinnacle`: a tall light-stone dormer, stepped, with a crowned top and
 *  raking cornices and a pinnacle on its apex (Kinkerstraat 100), drawn only when stated. */
export const ROW_DORMER_DRAW_KINDS = ['pediment', 'gabled', 'plain', 'ornate-pinnacle'] as const;
export type RowDormerKind = (typeof ROW_DORMER_DRAW_KINDS)[number];
export type RoofKind = 'gable' | 'pitched' | 'mansard' | 'mansardHip' | 'hipped' | 'halfHipped' | 'school' | 'sawtooth' | 'parapet';
export type GableShape = 'step' | 'neck' | 'bell' | 'spout' | 'plain' | 'clock' | 'raisedNeck' | 'cornice';
export const GABLE_SHAPES: readonly GableShape[] = ['step', 'neck', 'bell', 'spout', 'plain', 'clock', 'raisedNeck', 'cornice'];
export const ROOF_KINDS: readonly RoofKind[] = ['gable', 'pitched', 'mansard', 'mansardHip', 'hipped', 'halfHipped', 'school', 'sawtooth', 'parapet'];

export type RoofPlan = {
  repeatedTerrace?: RepeatedTerraceRoof;
  kind: RoofKind;
  gable: GableShape;
  /** Inscribed roofs may decorate only ends supported by the exterior outline: negative u, positive u. */
  gableEnds?: [boolean, boolean];
  /** Ends that face a street (streetGableEnds.ts): an ornamental crown stands only there, the other end is a plain
   *  gable under the saddle. Absent = unknown, both ends crowned as before. */
  streetEnds?: [boolean, boolean];
  /** The end that is a second street front (streetGableEnds.ts secondStreetFront): a through-lot's other street gets a
   *  plain cornice front, not the crown and not the rear's bare triangle. Absent = none. */
  secondFront?: [boolean, boolean];
  /** A pre-1940 saddle (canal, c19) whose ridge turns across its street front when a long side is the front
   *  (streetRidge.ts); `gables` are the crowns of the second and later split saddles. Absent = never turned. */
  streetRidge?: { gables: GableShape[] };
  /** The ridge direction 3DBAG measured (degrees counter-clockwise from east, 0-180, `roofs/ridgeAxis.ts`), when the pand's
   *  roof is a clean saddle. The piece is drawn along it and the street guess (`streetRidge`) never turns it away. */
  ridgeDeg?: number;
  /** The gable is described (the register, a photo), not drawn by lot: it must stand on the street front (onStreetFront). */
  named?: boolean;
  /** Nothing describes the street front (canal and c19 styles): a saddle end on the street wears a straight cornice (corniceOnStreet). */
  undescribed?: boolean;
  /** A small gabled dormer with a hoist beam behind the cornice, over the middle of the front: the usual top of a street house of 1860 to 1915. */
  hoistDormer?: boolean;
  /** Roof rise above the eaves, metres (for a gable plate, the roof's own rise; the plate stands higher). */
  riseM: number;
  /** Source-admitted crown geometry must fit the native total-height envelope. */
  nativeEnvelopeM?: number;
  /** Admitted surveyed frontage in the same local footprint frame as pieces. */
  sourceCrownFront?: {start: Vec2; end: Vec2; normal: Vec2; shape: GableShape; pairedOculi?: boolean};
  dormers: boolean;
  material: 'tile' | 'slate';
  /** 0..1, picks the roof colour from the look's palette. */
  tone: number;
  /** Per-building seed for small extras (chimney placement). */
  seed: string;
  /** Set false for churches and other roofs that should not grow a chimney. */
  chimney?: boolean;
  /** White stone and paint: copings, gable edging, cornices, barge boards, dormer cheeks. Off for landmarks. */
  accents?: boolean;
  /** The accent colour (white sandstone, cream, aluminium...). */
  trimHex?: string;
  /** Sandstone scrolls, cap and crest on a described gable (gableCarving.ts). */
  carving?: GableCarvingKind;
  /** Painted loading-door shutters in a spout gable. */
  shutters?: boolean;
  shutterHex?: string;
  /** Roofed rectangles in the footprint frame (`localOuterRing`), when the roof does not cover the whole outline's box. */
  pieces?: Array<{ rect: Rect; plan: RoofPlan }>;
  /** Draw the flat lid at the eaves as well (around pieces, or inside a parapet). */
  keepLid?: boolean;
  /** The roof box is larger than the footprint (a cut corner, a notch, a skewed row): cut the slopes at the walls and close them. */
  clipToOutline?: boolean;
  /** Lane 1 (houseLine/crownProfile.ts, rowFront flag): a front record's measured crown, drawn in place of `gable`'s profile. */
  rowCrown?: RowCrown;
  /** House rows (lane R, houseLine/rowFront.ts `rowRoof`): the series' dormers, on the street end only, each at its stated
   *  place across the front (`a`, 0..1 left to right as seen) and of its stated kind; no dice, no side dormers. */
  rowDormers?: ReadonlyArray<{ a: number; kind: RowDormerKind; hoist?: boolean }>;
  /** House rows: how far a stated dormer stands back from its stock place (outlineRoof: a stepped front's dormer). */
  rowDormerBackM?: number;
  /** House rows: the mansard runs on into the neighbour's on the left / right as seen from the street (no hip there). */
  rowJoins?: { left?: boolean; right?: boolean };
  /** House rows: the street front's width (m); rowRoofBox faces the roof on the wall that width matches (a corner). */
  rowFrontM?: number;
  /** Buurt kit (round 15, lane R): the member's street normal (metres east/north). A row box whose street end does not
   *  face it (a corner member whose side street is nearer, Europaplein 145394, Patroclosstraat 133916) is squared to it. */
  rowFrontN?: Vec2;
  /** Buurt generator kit (buurtGenerator/kit/roofKit.ts; only on a `buurtKit` record): pitch and erkers of the row roof. */
  buurtKit?: BuurtRoofKit;
  /** Sloping perimeter and flat deck following a convex, nonrectangular wall outline. */
  perimeterInsetM?: number;
  /** Parapet height above the lid, metres (kind 'parapet'). */
  parapetM?: number;
  /** A corner turret: centre and radius in the footprint frame. */
  turret?: { x: number; y: number; r: number };
};

export type Rect = { cx: number; cy: number; ux: number; uy: number; len: number; wid: number; coverage: number; /** Farthest any footprint vertex sits from the rectangle's border, metres. */ maxDev: number };
type Vec2 = [number, number];

/** slope/plate/dormer: textured as before; trim: flat-coloured closed solid; decal: flat-coloured one-sided paint just proud of a surface. */
export type RoofPart = 'slope' | 'plate' | 'dormerFace' | 'dormerSide' | 'trim' | 'decal';
export type RoofTri = { p: [V3, V3, V3]; uv: [V2, V2, V2]; part: RoofPart; n: V3; /** Buurt generator kit: an erker on the wall, outside the roof's outline cut. */ kit?: true; /** Flat colour for trim and decals (or a tint override). */ hex?: string; /** Shape of an explicitly admitted, exterior crown plate. */ sourceCrownShape?: GableShape; sourceCrownPairedOculi?: boolean; /** The dormer it belongs to: one object for all its pieces (roofs/dormersInside.ts). */ dormer?: DormerMark };

/** The generated eave overhang (0.3 m) the hang measure allows for. */
export const ROOF_CLIP_OVERHANG_M = 0.32;
/** A roof box whose eave line runs this far past the wall outline is cut at the walls. */
export const ROOF_HANG_CLIP_M = 0.5;
/** A gable crown is already warped onto its end walls and carries trim a cut would lose: cut only a real hang. */
export const ROOF_HANG_CLIP_GABLE_M = 2.0;
/** Bare flat deck beside the roof: this share of the footprint and this many square metres make the roof a hat on a box. */
export const ROOF_BARE_DECK_SHARE = 0.15;
export const ROOF_BARE_DECK_MIN_M2 = 8;
export const TRIM_WHITE = '#efebe2';
const TRIM_CREAM = '#e6dcc5';

export function hash01(text: string): number {
  let h = 2166136261;
  for (let i = 0; i < text.length; i++) { h ^= text.charCodeAt(i); h = Math.imul(h, 16777619); }
  h ^= h >>> 15; h = Math.imul(h, 2246822519); h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

/** Smallest-area oriented rectangle over the footprint's own edge directions. */
export function fitRect(points: readonly Vec2[], maxVertices = 14): Rect | null {
  const pts = points.length > 1 && points[0][0] === points[points.length - 1][0] && points[0][1] === points[points.length - 1][1] ? points.slice(0, -1) : points;
  if (pts.length < 4 || pts.length > maxVertices) return null;
  let area2 = 0;
  for (let i = 0, j = pts.length - 1; i < pts.length; j = i++) area2 += pts[j][0] * pts[i][1] - pts[i][0] * pts[j][1];
  const polyArea = Math.abs(area2) / 2;
  let best: { area: number; ux: number; uy: number; minU: number; maxU: number; minV: number; maxV: number } | null = null;
  for (let i = 0; i < pts.length; i++) {
    const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length];
    const dx = x1 - x0, dy = y1 - y0, l = Math.hypot(dx, dy);
    if (l < 0.5) continue;
    const ux = dx / l, uy = dy / l;
    let minU = Infinity, maxU = -Infinity, minV = Infinity, maxV = -Infinity;
    for (const [x, y] of pts) {
      const u = x * ux + y * uy, v = -x * uy + y * ux;
      if (u < minU) minU = u; if (u > maxU) maxU = u; if (v < minV) minV = v; if (v > maxV) maxV = v;
    }
    const area = (maxU - minU) * (maxV - minV);
    if (!best || area < best.area) best = { area, ux, uy, minU, maxU, minV, maxV };
  }
  if (!best || best.area <= 0) return null;
  let { ux, uy, minU, maxU, minV, maxV } = best;
  let len = maxU - minU, wid = maxV - minV;
  let cu = (minU + maxU) / 2, cv = (minV + maxV) / 2;
  if (wid > len) { // make u the long axis
    [ux, uy] = [-uy, ux];
    [len, wid] = [wid, len];
    [cu, cv] = [cv, -cu];
  }
  // How far each vertex is from the nearest side of the box: a slanted or notched footprint
  // would leave a roof (and its gable plates) hanging off the walls.
  const U = [ux, uy], V = [-uy, ux];
  let maxDev = 0;
  for (const [x, y] of pts) {
    const du = x * U[0] + y * U[1] - cu, dv = x * V[0] + y * V[1] - cv;
    maxDev = Math.max(maxDev, Math.min(len / 2 - Math.abs(du), wid / 2 - Math.abs(dv)) < 0 ? 0 : Math.min(len / 2 - Math.abs(du), wid / 2 - Math.abs(dv)));
  }
  return { cx: cu * ux - cv * uy, cy: cu * uy + cv * ux, ux, uy, len, wid, coverage: polyArea / (len * wid), maxDev };
}

const pick = <T>(r: number, weights: Array<[T, number]>): T => {
  let acc = 0; const total = weights.reduce((s, [, w]) => s + w, 0);
  for (const [item, w] of weights) { acc += w / total; if (r < acc) return item; }
  return weights[weights.length - 1][0];
};

/** OSM `roof:shape` values the planner honours, and the kinds they allow. */
const TAGGED: Record<string, RoofKind[]> = {
  gabled: ['gable', 'pitched'], double_saltbox: ['gable', 'pitched', 'mansard'], saltbox: ['pitched'],
  hipped: ['hipped'], quadruple_saltbox: ['mansardHip', 'hipped'], 'half-hipped': ['halfHipped'],
  mansard: ['mansardHip', 'mansard'], gambrel: ['mansard'],
};
/** Mapped roof shapes whose ridge direction is free: a pre-1940 street house may turn it across its front (streetRidge.ts). */
const TURNABLE_TAGS: ReadonlySet<string> = new Set(['gabled', 'double_saltbox']);
export const honouredRoofTag = (tag: unknown): boolean => typeof tag === 'string' && tag in TAGGED;

const riseFor = (kind: RoofKind, wid: number): number =>
  kind === 'mansard' ? 2.6 : kind === 'mansardHip' ? 3.0 : kind === 'school' ? Math.max(2.8, Math.min(6.5, wid * 0.5))
    : kind === 'hipped' ? Math.max(1.6, Math.min(4.2, wid * 0.33)) : kind === 'sawtooth' ? 2.4 : Math.max(1.6, Math.min(4.6, wid * 0.36));

/**
 * The roof for one rectangle, or null to keep the flat lid. `style` is the
 * building's facade style (canal, c19, school, postwar...), which sets the odds;
 * `tag` an OSM roof shape to honour (gabled, hipped, quadruple_saltbox...).
 */
/** The narrowest house a described gable stands on: the canal belt has them from 3.1 m, and they were drawn with a flat lid. */
const NAMED_GABLE_MIN_M = 3;
/**
 * `own` (`?runDesign=1`, look/runDesign.ts): the pand's own seed when `id` is its run's. The run draws the roof kind, rise,
 * dormers, material, tone and trim (one roofline); each house keeps its own gable shape, warehouse spout, shutters,
 * street-ridge crowns and plan seed (chimneys), so a long gabled run is not one gable repeated. Default `id`: unchanged.
 */
export function planRoof(id: string, style: string, heightM: number, minHeightM: number, rect: Rect | null, tag?: string, year?: number | null, measured?: GableShape | null, own: string = id): RoofPlan | null {
  if (!rect || minHeightM > 0.5 || heightM < 6.5 || rect.wid < (measured && measured !== 'cornice' ? NAMED_GABLE_MIN_M : 3.6) || rect.len < 4.5 || rect.coverage < 0.88 || rect.maxDev > 1.0) return null;
  // A gable the monuments register names (monumentGables.ts) outranks the style's odds and any OSM tag.
  if (measured) { tag = undefined; if (style !== 'canal' && style !== 'c19' && style !== 'school') style = 'canal'; }
  if (style === 'modern' || style === 'tower') return null;
  // A run member (`own` differs: ?runDesign) is a terraced house: it draws from the terraced (narrow) table whatever its
  // footprint's proportion, so one run seed lands every member on one kind (a deep plot and a shallow one drew from two
  // tables with one die, mansardHip beside pitched, on 17 of 352 runs of one tile).
  const r = hash01(`${id}:roof`), narrow = own !== id || (rect.wid <= 8.5 && rect.len >= 1.25 * rect.wid);
  const area = rect.len * rect.wid;
  const industrial = (style === 'c19' || style === 'school' || style === 'postwar') && area >= 350 && rect.wid >= 14 && heightM <= 12;
  const villa = (style === 'c19' || style === 'school') && !narrow && rect.len <= 1.5 * rect.wid && area <= 260 && heightM <= 14;
  let kind: RoofKind | 'flat';
  const allowed = tag ? TAGGED[tag] : undefined;
  if (measured) kind = 'gable';
  else if (allowed) {
    // A mapped roof shape: only its kinds, picked with the style's taste where there is a choice.
    kind = allowed.length === 1 ? allowed[0] : allowed.includes('gable') && !narrow ? 'pitched'
      : pick(r, allowed.map(k => [k, k === 'gable' ? (style === 'canal' || style === 'c19' ? 0.5 : 0.1) : 1 / allowed.length] as [RoofKind, number]));
  } else if (industrial) kind = pick(r, [['sawtooth', 0.55], ['pitched', 0.15], ['flat', 0.3]]);
  else if (style === 'school') kind = narrow ? pick(r, [['pitched', 0.3], ['school', 0.3], ['mansard', 0.08], ['flat', 0.32]]) : pick(r, [['school', 0.45], ['pitched', 0.15], ['hipped', 0.08], ['mansard', 0.05], ['flat', 0.27]]);
  else if (style === 'postwar') kind = heightM <= 14 ? pick(r, [['pitched', 0.2], ['hipped', 0.06], ['flat', 0.74]]) : 'flat';
  else if (style === 'canal') kind = narrow ? pick(r, [['gable', 0.45], ['pitched', 0.2], ['mansard', 0.2], ['flat', 0.15]]) : pick(r, [['pitched', 0.25], ['mansard', 0.25], ['hipped', 0.2], ['flat', 0.3]]);
  else if (villa) kind = pick(r, [['hipped', 0.45], ['halfHipped', 0.25], ['mansardHip', 0.15], ['flat', 0.15]]);
  else kind = narrow ? pick(r, [['gable', 0.32], ['mansardHip', 0.3], ['pitched', 0.1], ['mansard', 0.08], ['halfHipped', 0.05], ['flat', 0.15]])
    : pick(r, [['mansardHip', 0.25], ['hipped', 0.18], ['mansard', 0.2], ['pitched', 0.12], ['halfHipped', 0.07], ['flat', 0.18]]);
  if (kind === 'flat') return null;
  if ((kind === 'mansard' || kind === 'mansardHip') && rect.wid < 5.2) kind = 'pitched';
  if ((kind === 'school' && rect.wid < 6) || (kind === 'halfHipped' && rect.wid < 5)) kind = 'pitched';
  // A half-hip (wolfdak) belongs to a free-standing roof. On a narrow plot at least twice as deep as wide (a terraced
  // house, its narrow end on the street) that end is a bare brick trapezoid under a hip, a brown wedge above the
  // cornice between crowned neighbours (Nassaukade 171, note ba8499fa): it gets the row's gable crown instead.
  // A mapped half-hip, and a shallow row lying along its street, keep theirs.
  if (kind === 'halfHipped' && narrow && rect.len >= 2 * rect.wid && !allowed) kind = 'gable';
  const riseM = riseFor(kind, rect.wid);
  if (heightM - riseM < 4.5) return null;
  // No description says what stands on the street: a straight cornice, never a gable by lot. Of 60 such houses looked at
  // beside their photo (2026-12-26) about 8 have a gable across the front, and the lot had the shape right on hardly any.
  const street = style === 'canal' || style === 'c19', gable: GableShape = measured ?? (street ? 'cornice' : 'plain');
  const accents = style === 'canal' || style === 'c19' || style === 'school';
  const plan: RoofPlan = {
    kind, gable, riseM,
    dormers: kind === 'mansard' || kind === 'mansardHip' || kind === 'school' || ((kind === 'pitched' || kind === 'hipped') && !narrow && hash01(`${id}:dorm`) < 0.45) || (kind === 'gable' && hash01(`${id}:dorm`) < 0.2),
    material: kind === 'mansard' || kind === 'mansardHip' || kind === 'sawtooth' ? 'slate' : kind === 'school' ? 'tile' : hash01(`${id}:mat`) < 0.62 ? 'tile' : 'slate',
    tone: hash01(`${id}:tone2`),
    seed: own,
  };
  if (measured) plan.named = true;
  else if (street) { plan.undescribed = true; if (style === 'c19') plan.hoistDormer = true; }
  if (kind === 'sawtooth') plan.chimney = false;
  if (accents) { plan.accents = true; plan.trimHex = hash01(`${id}:trim`) < 0.8 ? TRIM_WHITE : TRIM_CREAM; }
  if (kind === 'gable' && gable === 'spout') { plan.shutters = true; plan.shutterHex = pick(hash01(`${own}:shut`), [['#2f4a3a', 0.5], ['#6e2620', 0.3], ['#253129', 0.2]]); }
  // A pre-1940 street house turns its ridge across its street front (streetRidge.ts, decided in the mesh with the street
  // test); split saddles after the first take these crowns.
  // A mapped `gabled` or `double_saltbox` shape says nothing about the ridge's direction (OSM keeps that in
  // roof:orientation, which the tiles do not carry), so it may turn too; every other tag keeps its roof as planned.
  if ((style === 'canal' || style === 'c19') && (!tag || TURNABLE_TAGS.has(tag)) && !measured && (kind === 'pitched' || kind === 'mansard' || kind === 'gable')) {
    plan.streetRidge = { gables: ['cornice'] };
  }
  return plan;
}

/** Parapet odds and heights for flat-roofed periods. */
const PARAPET: Record<string, { p: number; h: [number, number]; hex: string }> = {
  school: { p: 0.85, h: [0.8, 1.0], hex: TRIM_WHITE },
  postwar: { p: 0.75, h: [0.5, 0.8], hex: '#d9d5cc' },
  modern: { p: 0.7, h: [0.6, 1.0], hex: '#c9ccce' },
  tower: { p: 0.55, h: [0.9, 1.3], hex: '#c9ccce' },
};

/** A facade ornament needs an exterior wall across its width, not an interior roof-piece edge. */
function exteriorGableEnds(rect: Rect, ring: readonly Vec2[]): [boolean, boolean] {
  const distanceToOutline = (x: number, y: number): number => {
    let nearest = Infinity;
    for (let i = 0; i < ring.length; i++) {
      const a = ring[i], b = ring[(i + 1) % ring.length];
      const dx = b[0] - a[0], dy = b[1] - a[1], length2 = dx * dx + dy * dy;
      if (!length2) continue;
      const t = Math.max(0, Math.min(1, ((x - a[0]) * dx + (y - a[1]) * dy) / length2));
      nearest = Math.min(nearest, Math.hypot(x - a[0] - t * dx, y - a[1] - t * dy));
    }
    return nearest;
  };
  // Sample most of the end width; a single corner touching a side wall is insufficient.
  return [-1, 1].map(end => [-0.45, -0.225, 0, 0.225, 0.45].every(across => {
    const u = end * rect.len / 2, v = across * rect.wid;
    return distanceToOutline(rect.cx + u * rect.ux - v * rect.uy, rect.cy + u * rect.uy + v * rect.ux) <= 0.35;
  })) as [boolean, boolean];
}

/**
 * The roof for a building from its footprint ring (metres, any frame), or null
 * for the plain flat lid. Rectangles get `planRoof`; convex outlines can get a
 * perimeter roof, concave wings get inscribed pieces, and flat periods a parapet.
 */
/** `own`: the pand's seed when `id` is its run's (`?runDesign=1`, planRoof); its turret is its own. Default `id`. */
export function planBuildingRoof(id: string, style: string, heightM: number, minHeightM: number, ring: readonly Vec2[], tag?: string, year?: number | null, measured?: GableShape | null, ridgeDeg?: number | null, own: string = id): RoofPlan | null {
  if (minHeightM > 0.5 || heightM < 6.5) return null;
  const pts = openRing(ring);
  if (pts.length < 4) return null;
  const rect = fitRect(pts);
  const simple = !!rect && rect.coverage >= 0.88 && rect.maxDev <= 1.0;
  const tagged = tag && TAGGED[tag] ? tag : undefined;
  if (simple) {
    const planned = planRoof(id, style, heightM, minHeightM, rect, tagged, year, measured, own);
    // 3DBAG's measured ridge outranks the box's long axis and the street guess (roofs/ridgeAxis.ts).
    const along = planned ? alongMeasuredRidge(rect!, planned, heightM, measured ? null : ridgeDeg) : null;
    const plan = along?.plan ?? planned;
    if (plan) {
      const out: RoofPlan = { ...plan, pieces: [{ rect: along?.rect ?? rect!, plan }] };
      // A roof box over a cut corner or a skewed wall hangs over the street: cut it at the walls.
      // Gable ends are warped onto their own walls by the mesh, so a gable only measures its long sides.
      const endsWarped = ['pitched', 'halfHipped', 'mansard'].includes(plan.kind);
      if (!measured && rectHangM(rect!, pts, ROOF_CLIP_OVERHANG_M, !endsWarped) > (plan.kind === 'gable' ? ROOF_HANG_CLIP_GABLE_M : ROOF_HANG_CLIP_M)) out.clipToOutline = true;
      // A cut corner on a 19th-century block: a small turret with a spire.
      if (style === 'c19' && plan.kind !== 'gable' && plan.kind !== 'sawtooth' && rect!.len * rect!.wid >= 90 && hash01(`${own}:turret`) < 0.6) {
        const ch = findChamfer(pts, rect!);
        // The drum stands over the cut corner, bulging past the chamfer by the eave overhang at most (lane S3, #315: a
        // drum centred on the chamfer hung its radius, 1.1–1.9 m, over the street).
        // A drum that still does not fit (a skewed end wall on a narrow wedge read as a chamfer) is left off.
        if (ch) {
          const r = Math.max(1.1, Math.min(1.9, ch.len * 0.42)), back = r - ROOF_CLIP_OVERHANG_M, x = ch.x - ch.dx * back, y = ch.y - ch.dy * back;
          const drum = Array.from({ length: 8 }, (_, i) => { const a = ((i + 0.5) / 8) * Math.PI * 2; return [x + r * Math.cos(a), y + r * Math.sin(a)]; });
          if (pointsHangM(drum, pts) <= ROOF_OUTLINE_HANG_M) out.turret = { x, y, r };
        }
      }
      return out;
    }
  } else if (style === 'canal' || style === 'c19' || style === 'school' || tagged) {
    const frame = fitRect(pts, 40);
    const ins = frame ? inscribedRects(pts, frame) : null;
    if (ins && ins.mainShare >= 0.5 && ins.main.len * ins.main.wid >= 24) {
      const plan = planRoof(id, style, heightM, minHeightM, ins.main, tagged, year, measured, own);
      if (plan && plan.kind !== 'sawtooth') {
        const perimeterInsetM = frame && !tagged && !measured && plan.kind !== 'gable' ? perimeterRoofInset(pts, frame.wid) : null;
        if (perimeterInsetM !== null) {
          return { ...plan, kind: 'mansardHip', gable: 'plain', dormers: false, chimney: false, perimeterInsetM };
        }
        // A roof over half the plan with a bare flat deck beside it reads as a hat on a box: roof the whole footprint
        // from its fitted box instead, cut at the walls. Too low for that roof, the building stays flat (a parapet period
        // keeps its parapet) rather than wearing the hat.
        const area = ringAreaM2(pts), bareShare = uncoveredShare(pts, ins.second ? [ins.main, ins.second] : [ins.main]);
        if (frame && !measured && bareShare * area >= ROOF_BARE_DECK_MIN_M2 && bareShare >= ROOF_BARE_DECK_SHARE) {
          const kind: RoofKind = plan.kind === 'gable' ? 'pitched' : plan.kind;
          const riseM = Math.min(riseFor(kind, frame.wid), heightM - 4.5);
          if (frame.coverage >= 0.5 && riseM >= 1.2) {
            const box: Rect = { ...frame, coverage: 1, maxDev: 0 };
            const boxPlan: RoofPlan = { ...plan, kind, gable: 'plain', riseM, chimney: false, shutters: undefined };
            return { ...boxPlan, pieces: [{ rect: box, plan: boxPlan }], clipToOutline: true };
          }
          return finishFlat(id, style, heightM, pts, tagged);
        }
        const al = alongMeasuredRidge(ins.main, plan, heightM, measured ? null : ridgeDeg);
        const mainRect = al?.rect ?? ins.main, mainBase = al?.plan ?? plan;
        const mainPlan = mainBase.kind === 'gable' ? { ...mainBase, gableEnds: exteriorGableEnds(mainRect, pts) } : mainBase;
        // A described gable needs an end on the wall to stand on: with none, the fitted box below carries it.
        const nowhere = !!measured && measured !== 'cornice' && !tagged && mainPlan.gableEnds?.every(end => !end) === true;
        const pieces: RoofPlan['pieces'] = [{ rect: mainRect, plan: mainPlan }];
        if (ins.second) {
          const w = ins.second, wingKind: RoofKind = plan.kind === 'hipped' || plan.kind === 'school' && w.wid >= 6 ? plan.kind : 'pitched';
          const riseM = Math.min(plan.riseM, riseFor(wingKind, w.wid));
          if (heightM - riseM >= 4.5) pieces.push({ rect: w, plan: { ...plan, kind: wingKind, gable: 'plain', riseM, dormers: false, seed: `${own}:wing`, chimney: false, shutters: undefined } });
        }
        if (!nowhere) return { ...mainBase, pieces, keepLid: true };
      }
    }
  }
  // A front the monuments register names (lane #316 step 0, Nieuwmarkt 14 and 18: bell gables on 9- and 11-vertex
  // plans) was a flat lid or a parapet when neither the fitted rectangle nor the inscribed ones took the plan: 719 of
  // the 4,314 register-gable pands. Roof the fitted box instead, cut at the walls, with the register's crown.
  if (measured && !tagged) {
    const frame = fitRect(pts, 40);
    if (frame && frame.coverage >= 0.5) {
      // planRoof takes a box (coverage 1), as the bare-deck branch above hands it; the cut restores the outline.
      const box: Rect = { ...frame, coverage: 1, maxDev: 0 };
      const plan = planRoof(id, style, heightM, minHeightM, box, undefined, year, measured, own);
      if (plan && plan.kind !== 'sawtooth' && plan.kind !== 'parapet') return { ...plan, pieces: [{ rect: box, plan }], clipToOutline: true };
    }
  }
  return finishFlat(id, style, heightM, pts, tagged);
}

/** Kinds whose ridge direction a measured 3DBAG axis may set (a hip has no single ridge to be wrong about). */
const MEASURED_RIDGE_KINDS: ReadonlySet<RoofKind> = new Set<RoofKind>(['gable', 'pitched', 'mansard', 'halfHipped']);
const rectAxisDeg = (r: Pick<Rect, 'ux' | 'uy'>): number => ((Math.atan2(r.uy, r.ux) * 180 / Math.PI) % 180 + 180) % 180;

/**
 * Draw a saddle along the ridge 3DBAG measured. The box's long axis is only a guess (feedback 2026-11-13, Jan
 * Hanzenstraat and Bilderdijkkade: 13 of 18 pitched houses within 70 m ran their ridge across the street where 3DBAG
 * has it along). Turned, the span is the old box length, so the rise follows it (the walls were lowered to the plan's
 * rise); a turned span wider than TURN_MAX_FRONT_M or a rise that would leave the wall under 4.5 m keeps the guess.
 * Null: no measurement, a kind with no single ridge, or the guess could not be turned (nothing changes then).
 */
export function alongMeasuredRidge(rect: Rect, plan: RoofPlan, heightM: number, ridgeDeg: number | null | undefined): { rect: Rect; plan: RoofPlan } | null {
  if (ridgeDeg === null || ridgeDeg === undefined || !Number.isFinite(ridgeDeg) || !MEASURED_RIDGE_KINDS.has(plan.kind)) return null;
  const deg = ((ridgeDeg % 180) + 180) % 180;
  if (axisGapDeg(rectAxisDeg(rect), deg) <= 45) return { rect, plan: { ...plan, ridgeDeg: deg } };
  const turned = turnRect(rect);
  if (turned.wid > TURN_MAX_FRONT_M) return { rect, plan: { ...plan, ridgeDeg: deg } }; // too wide for one saddle: meshPieces splits it into bays
  const riseM = Math.min(riseFor(plan.kind, turned.wid), heightM - 4.5);
  if (riseM < 1.2) return null;
  return { rect: turned, plan: { ...plan, riseM, ridgeDeg: deg } };
}

/** The box a measured saddle stands on, its length along the ridge; `plain` when the outline is that box. Also the stamper's (stamp-saddles.ts). */
export function measuredSaddleBox(ring: readonly Vec2[], ridgeDeg: number): { rect: Rect; plain: boolean; deg: number } | null {
  const pts = openRing(ring);
  if (pts.length < 4 || ringAreaM2(pts) < SADDLE_MIN_M2) return null;
  const fit = fitRect(pts), plain = !!fit && fit.coverage >= 0.88 && fit.maxDev <= 1.0, box = plain ? fit : fitRect(pts, 40);
  if (!box || box.coverage < 0.6) return null;
  const base: Rect = plain ? box : { ...box, coverage: 1, maxDev: 0 }, deg = ((ridgeDeg % 180) + 180) % 180;
  return { rect: axisGapDeg(rectAxisDeg(base), deg) <= 45 ? base : turnRect(base), plain, deg };
}

/**
 * The saddle the laser measured (roofs/measuredSaddle.ts), along its ridge, with the building's top at the measured ridge.
 * An outline that is no plain box takes the roof of the box around it, cut at the walls. Null: no saddle can stand there.
 */
export function measuredSaddlePlan(seed: string, saddle: SaddleStamp, ring: readonly Vec2[], ridgeDeg: number, year: number | null): RoofPlan | null {
  const box = measuredSaddleBox(ring, ridgeDeg);
  if (!box) return null;
  const { plain, deg } = box, [, , from, to] = saddle;
  let { rect } = box;
  // The saddle stands on the house; the kitchen behind it keeps the flat lid.
  const part = from !== undefined && to !== undefined;
  if (part) {
    const a = (deg * Math.PI) / 180, sign = rect.ux * Math.cos(a) + rect.uy * Math.sin(a) < 0 ? -1 : 1, by = (sign * (from + to)) / 2;
    rect = { ...rect, cx: rect.cx - rect.uy * by, cy: rect.cy + rect.ux * by, wid: to - from };
  }
  const riseM = saddleRiseM(saddle[0], saddle[1], rect.wid);
  if (riseM === null) return null;
  const plan: RoofPlan = { kind: 'pitched', gable: 'plain', riseM, dormers: false, material: year !== null && year >= 1945 || hash01(`${seed}:mat`) < 0.75 ? 'tile' : 'slate', tone: hash01(`${seed}:tone2`), seed, ridgeDeg: deg, ...(hash01(`${seed}:chim`) < chimneyShare(year) ? {} : { chimney: false }) };
  return { ...plan, pieces: [{ rect, plan }], ...(plain ? {} : { clipToOutline: true }), ...(part ? { keepLid: true } : {}) };
}

/** No pitched roof: the flat lid, or a parapet in the flat-roofed periods. */
function finishFlat(id: string, style: string, heightM: number, pts: readonly Vec2[], tagged: string | undefined): RoofPlan | null {
  if (tagged) return null;
  const par = PARAPET[style];
  if (par && hash01(`${id}:parapet`) < par.p && parapetRingOk(pts, 0.25, 40)) {
    const parapetM = par.h[0] + (par.h[1] - par.h[0]) * hash01(`${id}:parapetH`);
    if (heightM - parapetM < 4) return null;
    return { kind: 'parapet', gable: 'plain', riseM: parapetM, dormers: false, material: 'slate', tone: hash01(`${id}:tone2`), seed: id, chimney: false, accents: true, trimHex: par.hex, parapetM, keepLid: true };
  }
  return null;
}

/**
 * Height of the flat top of a cornice front (lijstgevel) above the eaves. The cornice and its frieze close the wall right
 * above the top windows, as on all 48 street fronts looked at: half the roof's rise put up to 2 m of bare brick between
 * them (Prinsengracht by the Westermarkt, note 3c9dfe51).
 */
export const CORNICE_TOP_M = 0.6;
export const corniceHeight = (roofRiseM: number) => Math.min(CORNICE_TOP_M, roofRiseM * 0.5 + 0.3);

/** The raised neck gable's claw arcs (left, then right), for the white claw pieces. */
function raisedNeckDims(widthM: number, R: number) {
  const half = widthM / 2, neck = half * 0.4, s0 = Math.max(0.9, R * 0.6 + 0.2), topN = R * 1.45 + 0.9, top = topN + neck * 0.6;
  let rc = Math.min(half - neck - 0.12, (topN - s0) * 0.45);
  if (rc < 0.3) rc = 0;
  const arc: Vec2[] = [];
  for (let i = 0; i <= 3 && rc > 0; i++) { const t = (i / 3) * Math.PI / 2; arc.push([-neck - rc * Math.cos(t), s0 + rc * Math.sin(t)]); }
  return { half, neck, s0, topN, top, rc, arc };
}
export function clawArcs(widthM: number, roofRiseM: number): Vec2[][] {
  const { arc } = raisedNeckDims(widthM, roofRiseM);
  return arc.length ? [arc, arc.map(([x, y]) => [-x, y] as Vec2).reverse()] : [];
}

/** Where the white crown of a raised neck (its pediment) or a clock gable (its arch) begins. */
function crownBaseOf(shape: GableShape, widthM: number, R: number): number | undefined {
  if (shape === 'raisedNeck') return raisedNeckDims(widthM, R).topN;
  if (shape === 'clock') return clockDims(widthM, R).nt;
  return undefined;
}
function clockDims(widthM: number, R: number) {
  const half = widthM / 2, neck = half * 0.46, slopeAtNeck = R * (1 - 0.46);
  const sh = Math.max(slopeAtNeck + 0.3, R * 0.75), nt = Math.max(sh + 0.5, R * 1.35 + 0.7);
  return { neck, sh, nt, top: nt + neck * 0.6 };
}

/** A gable plate's outline above the eaves: x across (−W/2..W/2, never going back), y up. */
export function gableProfile(shape: GableShape, widthM: number, roofRiseM: number): Vec2[] {
  const half = widthM / 2, pts: Vec2[] = [];
  const slope = (x: number) => roofRiseM * (1 - Math.abs(x) / half);
  const add = (x: number, y: number) => pts.push([x, Math.max(y, slope(x) + 0.04)]);
  const mirror = (left: Vec2[]): Vec2[] => {
    const right = left.slice(0, -1).reverse().map(([x, y]) => [-x, y] as Vec2);
    const all = [...left, ...right];
    all[0] = [all[0][0], 0]; all[all.length - 1] = [all[all.length - 1][0], 0];
    return dedupe(all);
  };
  const N = 10;
  if (shape === 'plain') { add(-half, 0); add(0, roofRiseM); add(half, 0); pts[0][1] = 0; pts[2][1] = 0; return pts; }
  if (shape === 'cornice') { const hc = corniceHeight(roofRiseM); return [[-half, 0], [-half, hc], [half, hc], [half, 0]]; }
  if (shape === 'step') {
    // Stairs up to a flat crown: `steps` treads each side, risers vertical.
    const top = roofRiseM * 1.18 + 0.55, steps = 3, w = half / (steps + 0.6);
    const left: Vec2[] = [[-half, 0]];
    let prev = 0;
    for (let j = 0; j <= steps; j++) {
      const x0 = -half + j * w, x1 = j === steps ? 0 : -half + (j + 1) * w;
      const h = Math.max((top * (j + 1)) / (steps + 1), slope(x1) + 0.12);
      if (h > prev) { left.push([x0, h]); prev = h; } else left.push([x0, prev]);
      left.push([x1, prev]);
    }
    const right = left.slice(0, -1).reverse().map(([x, y]) => [-x, y] as Vec2);
    return dedupe([...left, ...right].map(([x, y], i, all) => [x, i === 0 || i === all.length - 1 ? 0 : y] as Vec2));
  }
  if (shape === 'neck') {
    const top = roofRiseM * 1.45 + 0.7, neck = half * 0.42, shoulder = roofRiseM * 0.62;
    add(-half, 0);
    for (let i = 1; i <= 4; i++) { const t = i / 4, x = -half + (half - neck) * t; add(x, 0.15 + (shoulder - 0.15) * Math.pow(t, 1.7)); }
    add(-neck, top); add(neck, top);
    for (let i = 4; i >= 1; i--) { const t = i / 4, x = half - (half - neck) * t; add(x, 0.15 + (shoulder - 0.15) * Math.pow(t, 1.7)); }
    add(half, 0);
    pts[0][1] = 0; pts[pts.length - 1][1] = 0;
    return dedupe(pts);
  }
  if (shape === 'raisedNeck') {
    // Verhoogde halsgevel: a short upright, a level shoulder, white claws against a tall neck, a pediment.
    const d = raisedNeckDims(widthM, roofRiseM);
    add(-half, 0); add(-half, d.s0);
    if (d.arc.length) { if (d.arc[0][0] > -half + 0.01) add(d.arc[0][0], d.s0); for (const [x, y] of d.arc) add(x, y); } else add(-d.neck, d.s0);
    add(-d.neck, d.topN); add(0, d.top);
    return mirror(pts);
  }
  if (shape === 'clock') {
    // Klokgevel: S-curved shoulders up to an upright neck, closed by an arch.
    const { neck, sh, nt, top } = clockDims(widthM, roofRiseM);
    for (let i = 0; i <= 4; i++) { const t = i / 4; add(-half + (half - neck) * t, sh * (3 * t * t - 2 * t * t * t)); }
    for (let i = 0; i <= 3; i++) { const a = Math.PI - (i / 3) * (Math.PI / 2); add(neck * Math.cos(a), nt + (top - nt) * Math.sin(a)); }
    return mirror(pts);
  }
  const bell = shape === 'bell', top = roofRiseM * (bell ? 1.3 : 1.55) + (bell ? 0.6 : 0.9);
  for (let i = 0; i <= N; i++) {
    const x = -half + (widthM * i) / N, t = Math.abs(x) / half;
    let f: number;
    if (bell) f = t < 0.18 ? 1 : 0.12 + 0.88 * (0.5 + 0.5 * Math.cos(Math.PI * Math.pow((t - 0.18) / 0.82, 0.85)));
    else { const tt = t < 0.26 ? 0 : (t - 0.26) / 0.74; f = t < 0.26 ? 1 : 0.1 + 0.9 * (1 - Math.pow(tt, 0.6)); }
    add(x, top * f);
  }
  pts[0][1] = 0; pts[pts.length - 1][1] = 0;
  return dedupe(pts);
}
const dedupe = (pts: Vec2[]): Vec2[] => pts.filter((p, i) => i === 0 || p[0] !== pts[i - 1][0] || p[1] !== pts[i - 1][1]);

export type RoofDims = { bayM: number; storeyM: number; cellM: number };

// --- builders ------------------------------------------------------------------

/** A gable plate as a slab `t` deep behind the end plane: front, back, top (coping) and risers. */
function gableSlab(s: RoofSink, prof: readonly Vec2[], e: number, L: number, topPart: 'plate' | 'trim', topHex?: string, t = 0.32): void {
  const f = e * L / 2, b = e * (L / 2 - t), st = s.dims.storeyM;
  for (let i = 0; i < prof.length - 1; i++) {
    const [x0, y0] = prof[i], [x1, y1] = prof[i + 1];
    if (Math.abs(x1 - x0) > 1e-4) {
      s.quad([f, x0, 0], [f, x1, 0], [f, x1, y1], [f, x0, y0], s.wallUv(x0, 0), s.wallUv(x1, 0), s.wallUv(x1, y1), s.wallUv(x0, y0), 'plate', [e, 0, 0]);
      s.quad([b, x0, 0], [b, x1, 0], [b, x1, y1], [b, x0, y0], s.wallUv(x0, 0), s.wallUv(x1, 0), s.wallUv(x1, y1), s.wallUv(x0, y0), 'plate', [-e, 0, 0]);
      s.quad([f, x0, y0], [f, x1, y1], [b, x1, y1], [b, x0, y0], [0, 0], [1, 0], [1, 1], [0, 1], topPart, [0, 0, 1], topPart === 'trim' ? topHex : undefined);
    } else {
      // A riser: its side faces the opposite way to the step it climbs.
      const hi = Math.max(y0, y1), lo = Math.min(y0, y1), faceV = y1 > y0 ? -1 : 1;
      s.quad([f, x0, lo], [b, x0, lo], [b, x0, hi], [f, x0, hi], [0, lo / st], [0.1, lo / st], [0.1, hi / st], [0, hi / st], 'plate', [0, faceV, 0]);
    }
  }
}

type DormerSpec = { axis: 'u' | 'v'; side: number; c: number; pf: number; dw: number; hd: number; surf: (a: number) => number; band?: boolean;
  /** House rows: `pediment` a white raking pediment with a bed course over the face, `gabled` the stock cap, `plain` a flat top. */
  kind?: RowDormerKind; hoist?: boolean;
  /** Buurt generator kit: a plain dormer's stated hoist beam is drawn too (Plan Zuid dormers). */
  kitHoist?: boolean;
  /** House rows: a dormer the record states always stands. On a roof too low to take its back (Weteringschans' 1.3 m
   *  mansard), it stands on the front slope and rises above the roof, its back closed by its own wall (a dakkapel). */
  standing?: boolean };

/**
 * One dormer standing on a roof face: window face, cheeks (white with accents)
 * and a small pitched cap with a pediment, or a flat top for a dormer band. Its
 * back sits where the roof has risen over it, so it is closed against the roof.
 */
function dormer(s: RoofSink, d: DormerSpec, plan: RoofPlan): boolean {
  const from = s.out.length, stands = drawDormer(s, d, plan), way = s.dir(d.axis === 'v' ? [-d.c, 0, 0] : [0, -d.c, 0]);
  const mark: DormerMark = { stated: !!d.standing, ...(d.band ? { bandRepeats: Math.max(1, Math.round(d.dw / 1.5)) } : {}), toMiddle: [way[0], way[1]],
    back: by => { const at = new RoofSink(s.rect, s.h0, s.dims); return drawDormer(at, { ...d, pf: d.pf - by }, plan) ? at.out : []; } };
  for (let i = from; i < s.out.length; i++) s.out[i].dormer = mark;
  return stands;
}

function drawDormer(s: RoofSink, d: DormerSpec, plan: RoofPlan): boolean {
  const P = (a: number, b: number, z: number): V3 => (d.axis === 'v' ? [b, d.side * a, z] : [d.side * a, b, z]);
  const n: V3 = d.axis === 'v' ? [0, d.side, 0] : [d.side, 0, 0];
  const tan = (sg: number): V3 => (d.axis === 'v' ? [sg, 0, 0] : [0, sg, 0]);
  const flat = d.band || d.kind === 'plain';
  const zf = d.surf(d.pf), zb = zf - 0.15, ph = flat ? 0 : d.kind === 'ornate-pinnacle' ? Math.min(0.75, d.dw * 0.55) : Math.min(0.5, d.dw * 0.4);
  let hd = d.hd, pb = -1;
  for (; hd >= 0.75; hd -= 0.1) {
    const need = zb + hd + ph + 0.06;
    for (let a = d.pf - 0.2; a >= 0; a -= 0.05) if (d.surf(a) >= need) { pb = a; break; }
    if (pb >= 0) break;
  }
  let back: number | null = null;
  if (pb < 0 && d.standing) { hd = d.hd; pb = Math.max(0, d.pf - 1.0); back = d.surf(pb); }
  if (pb < 0) return false;
  const zt = zb + hd, b0 = d.c - d.dw / 2, b1 = d.c + d.dw / 2, accents = !!plan.accents, trim = plan.trimHex ?? TRIM_WHITE;
  const rep = d.band ? Math.max(1, Math.round(d.dw / 1.5)) : 1;
  s.quad(P(d.pf, b0, zb), P(d.pf, b1, zb), P(d.pf, b1, zt), P(d.pf, b0, zt), [0, 0], [rep, 0], [rep, 1], [0, 1], 'dormerFace', n);
  for (const [b, sg] of [[b0, -1], [b1, 1]] as const) s.quad(P(d.pf, b, zb), P(pb, b, zb), P(pb, b, zt), P(d.pf, b, zt), [0, 0], [1, 0], [1, 1], [0, 1], accents ? 'trim' : 'dormerSide', tan(sg), accents ? trim : undefined);
  if (back !== null) {
    // The standing dormer's own back wall, from the roof it stands on up to its cap.
    const nb: V3 = [-n[0], -n[1], 0], z0 = Math.min(back, zt);
    s.quad(P(pb, b1, z0), P(pb, b0, z0), P(pb, b0, zt), P(pb, b1, zt), [0, 0], [1, 0], [1, 1], [0, 1], 'dormerSide', nb);
    if (!flat) s.tri(P(pb, b1, zt), P(pb, b0, zt), P(pb, d.c, zt + ph), [0, 0], [0, 0], [0, 0], 'dormerSide', nb);
  }
  if (d.kind) rowDormerDress(s, d, P, n, b0, b1, zb, zt, ph, trim);
  if (flat) {
    s.quad(P(d.pf, b0, zt), P(d.pf, b1, zt), P(pb, b1, zt), P(pb, b0, zt), [0, 0], [1, 0], [1, 1], [0, 1], 'dormerSide', [0, 0, 1]);
    if (accents) s.quad(P(d.pf + 0.012, b0, zt - 0.14), P(d.pf + 0.012, b1, zt - 0.14), P(d.pf + 0.012, b1, zt), P(d.pf + 0.012, b0, zt), [0, 0], [0, 0], [0, 0], [0, 0], 'decal', n, trim);
  } else {
    s.tri(P(d.pf, b0, zt), P(d.pf, b1, zt), P(d.pf, d.c, zt + ph), [0, 0], [0, 0], [0, 0], accents ? 'trim' : 'plate', n, accents ? trim : undefined);
    for (const sg of [-1, 1]) {
      const b = sg < 0 ? b0 : b1;
      s.slopeTri(P(d.pf, b, zt), P(pb, b, zt), P(pb, d.c, zt + ph), [...tan(sg).slice(0, 2), 0.8] as V3, 'dormerSide');
      s.slopeTri(P(d.pf, b, zt), P(pb, d.c, zt + ph), P(d.pf, d.c, zt + ph), [...tan(sg).slice(0, 2), 0.8] as V3, 'dormerSide');
    }
  }
  return true;
}

/**
 * House rows (lane R): the white dressing a stated dormer kind adds to the stock dormer. Pediment: pilaster cheeks
 * standing proud of the face, a bed course at the head and a raking cornice over the cap (Kinkerstraat 86-110,
 * Weteringschans 169016); gabled: the stock cap only; plain: a white head board. A hoist beam projects from the apex.
 */
/** The ornate dormer's light stone (Kinkerstraat 100: a white stone front, stepped, with a crowned top). */
const ORNATE_STONE = '#e6e0d2';
/** The hoist beam's dark timber. */
const HOIST_HEX = '#3b2f27';
function rowDormerDress(s: RoofSink, d: DormerSpec, P: (a: number, b: number, z: number) => V3, n: V3, b0: number, b1: number, zb: number, zt: number, ph: number, trim: string): void {
  const f = d.pf + 0.02, o = 0.1, box = (a0: number, a1: number, c0: number, c1: number, z0: number, z1: number, hex = trim) => {
    // A small closed box in the dormer frame: a along the face normal (a0 nearer the roof), c across, z up.
    s.quad(P(a1, c0, z0), P(a1, c1, z0), P(a1, c1, z1), P(a1, c0, z1), [0, 0], [0, 0], [0, 0], [0, 0], 'trim', n, hex);
    s.quad(P(a0, c0, z1), P(a1, c0, z1), P(a1, c1, z1), P(a0, c1, z1), [0, 0], [0, 0], [0, 0], [0, 0], 'trim', [0, 0, 1], hex);
    for (const [c, sg] of [[c0, -1], [c1, 1]] as const) s.quad(P(a0, c, z0), P(a1, c, z0), P(a1, c, z1), P(a0, c, z1), [0, 0], [0, 0], [0, 0], [0, 0], 'trim', d.axis === 'v' ? [sg, 0, 0] : [0, sg, 0], hex);
  };
  if (d.kind === 'plain') {
    box(d.pf - 0.1, f + o, b0 - 0.06, b1 + 0.06, zt - 0.06, zt + 0.12);
    if (d.hoist && d.kitHoist) { box(d.pf - 0.2, f + 0.9, d.c - 0.11, d.c + 0.11, zt - 0.3, zt - 0.08, HOIST_HEX); box(f + 0.72, f + 0.86, d.c - 0.05, d.c + 0.05, zt - 0.65, zt - 0.3, HOIST_HEX); }
    return;
  }
  if (d.kind !== 'pediment' && d.kind !== 'ornate-pinnacle') return;
  if (d.kind === 'ornate-pinnacle') {
    // Light stone pilasters beside the light, a head course, a stepped front of three narrowing courses, a crowning
    // cap and a short finial (no spire).
    const S = ORNATE_STONE, c = d.c, half = (b1 - b0) / 2 + 0.16;
    box(d.pf - 0.1, f + 0.07, b0 - 0.16, b0 + 0.04, zb, zt, S);
    box(d.pf - 0.1, f + 0.07, b1 - 0.04, b1 + 0.16, zb, zt, S);
    box(d.pf - 0.1, f + o, b0 - 0.2, b1 + 0.2, zt - 0.02, zt + 0.12, S);
    let z = zt + 0.12;
    for (const [k, hh] of [[1, 0.24], [0.72, 0.22], [0.46, 0.2]] as const) { box(d.pf - 0.1, f + 0.08, c - half * k, c + half * k, z, z + hh, S); z += hh; }
    box(d.pf - 0.1, f + o, c - half * 0.56, c + half * 0.56, z, z + 0.08, S);
    box(d.pf - 0.06, f + 0.06, c - 0.08, c + 0.08, z + 0.08, z + 0.32, S);
    box(d.pf - 0.06, f + 0.07, c - 0.12, c + 0.12, z + 0.32, z + 0.38, S);
    return;
  }
  box(d.pf - 0.1, f + 0.06, b0 - 0.1, b0 + 0.06, zb, zt);
  box(d.pf - 0.1, f + 0.06, b1 - 0.06, b1 + 0.1, zb, zt);
  box(d.pf - 0.1, f + o, b0 - 0.14, b1 + 0.14, zt - 0.02, zt + 0.1);
  // The raking cornice: two thin boards along the cap's slopes, proud of the face.
  const apex = zt + 0.1 + ph + 0.08, c = d.c;
  for (const [c0, c1] of [[b0 - 0.14, c], [c, b1 + 0.14]] as const) {
    const z0 = c0 < c ? zt + 0.1 : apex, z1 = c0 < c ? apex : zt + 0.1;
    s.quad(P(f + o, c0, z0), P(f + o, c1, z1), P(f + o, c1, z1 + 0.12), P(f + o, c0, z0 + 0.12), [0, 0], [0, 0], [0, 0], [0, 0], 'trim', n, trim);
  }
  s.tri(P(f + o - 0.02, b0 - 0.1, zt + 0.1), P(f + o - 0.02, b1 + 0.1, zt + 0.1), P(f + o - 0.02, c, apex - 0.02), [0, 0], [0, 0], [0, 0], 'trim', n, trim);
  // The hoist beam (hijsbalk): dark timber out of the pediment under its apex, a hook block hanging off its end.
  if (d.hoist) {
    const beam = (a0: number, a1: number, c0: number, c1: number, z0: number, z1: number) => {
      s.quad(P(a1, c0, z0), P(a1, c1, z0), P(a1, c1, z1), P(a1, c0, z1), [0, 0], [0, 0], [0, 0], [0, 0], 'trim', n, HOIST_HEX);
      s.quad(P(a0, c0, z1), P(a1, c0, z1), P(a1, c1, z1), P(a0, c1, z1), [0, 0], [0, 0], [0, 0], [0, 0], 'trim', [0, 0, 1], HOIST_HEX);
      for (const [cc, sg] of [[c0, -1], [c1, 1]] as const) s.quad(P(a0, cc, z0), P(a1, cc, z0), P(a1, cc, z1), P(a0, cc, z1), [0, 0], [0, 0], [0, 0], [0, 0], 'trim', d.axis === 'v' ? [sg, 0, 0] : [0, sg, 0], HOIST_HEX);
    };
    beam(d.pf - 0.2, f + 0.9, c - 0.11, c + 0.11, apex - 0.5, apex - 0.28);
    beam(f + 0.72, f + 0.86, c - 0.05, c + 0.05, apex - 0.85, apex - 0.5);
  }
  // The finial on the pediment's apex (Kinkerstraat 98-104 dormers).
  box(d.pf - 0.05, f + o, c - 0.05, c + 0.05, apex + 0.08, apex + 0.38);
}

/** A chimney stack: brick box on the roof at one end, a pale cap. `surf(u, v)` is the roof height there. */
function chimney(s: RoofSink, plan: RoofPlan, L: number, W: number, R: number, surf: (u: number, v: number) => number): void {
  if (plan.chimney === false || hash01(`${plan.seed}:chim`) >= 0.62) return;
  const side = hash01(`${plan.seed}:chimside`) < 0.5 ? -1 : 1, cu = side * (L / 2 - 1.2), cv = (hash01(`${plan.seed}:chimv`) - 0.5) * W * 0.25;
  const cw = 0.42, top = R + 1.15 + hash01(`${plan.seed}:chimh`) * 0.5;
  const c = [[cu - cw, cv - cw], [cu + cw, cv - cw], [cu + cw, cv + cw], [cu - cw, cv + cw]] as Vec2[];
  const base = Math.max(-0.3, Math.min(...c.map(([u, v]) => surf(u, v))) - 0.4), st = s.dims.storeyM;
  for (let i = 0; i < 4; i++) {
    const [a, b] = [c[i], c[(i + 1) % 4]];
    s.quad([a[0], a[1], base], [b[0], b[1], base], [b[0], b[1], top], [a[0], a[1], top], [0, 0], [0.5, 0], [0.5, 1.2 / st * 2], [0, 1.2 / st * 2], 'plate', [(a[0] + b[0]) / 2 - cu, (a[1] + b[1]) / 2 - cv, 0]);
  }
  s.quad([c[0][0], c[0][1], top], [c[1][0], c[1][1], top], [c[2][0], c[2][1], top], [c[3][0], c[3][1], top], [0, 0], [1, 0], [1, 1], [0, 1], 'slope', [0, 0, 1]);
}

/** A thin white board hanging under an eave edge from a to b (local), facing `out`. */
function fascia(s: RoofSink, a: V3, b: V3, out: V3, hex: string, h = 0.16): void {
  s.quad(a, b, [b[0], b[1], b[2] - h], [a[0], a[1], a[2] - h], [0, 0], [0, 0], [0, 0], [0, 0], 'decal', out, hex);
}

function buildMansard(s: RoofSink, plan: RoofPlan, L: number, W: number, R: number): void {
  const k = Math.min(1.0, W * 0.16), h1 = R * 0.88, trim = plan.trimHex ?? TRIM_WHITE;
  const prof: Vec2[] = [[-W / 2, 0], [-W / 2 + k, h1], [0, R], [W / 2 - k, h1], [W / 2, 0]];
  for (let i = 0; i < prof.length - 1; i++) {
    const [v0, z0] = prof[i], [v1, z1] = prof[i + 1];
    s.slopePoly([[-L / 2, v0, z0], [L / 2, v0, z0], [L / 2, v1, z1], [-L / 2, v1, z1]], [0, (v0 + v1) / 2, (z0 + z1) / 2 - R * 0.4]);
  }
  // The end wall is a fan about an inner point, closed along the eaves too: without the
  // eaves edge a triangle was missing and every mansard end showed a hole (user report 2026-10-02).
  for (const e of [-1, 1]) for (let i = 0; i < prof.length; i++) {
    const a = prof[i], b = prof[(i + 1) % prof.length];
    s.tri([e * L / 2, a[0], a[1]], [e * L / 2, b[0], b[1]], [e * L / 2, 0, R * 0.4], s.wallUv(a[0], a[1]), s.wallUv(b[0], b[1]), s.wallUv(0, R * 0.4), 'plate', [e, 0, 0]);
  }
  for (const sg of [-1, 1]) {
    s.quad([-L / 2, sg * W / 2, 0], [L / 2, sg * W / 2, 0], [L / 2, sg * (W / 2 + 0.28), -0.1], [-L / 2, sg * (W / 2 + 0.28), -0.1], [0, 0], [L / s.dims.cellM, 0], [L / s.dims.cellM, 0.25], [0, 0.25], plan.accents ? 'trim' : 'slope', [0, sg * 0.3, 1], plan.accents ? trim : undefined);
    if (plan.accents) fascia(s, [-L / 2, sg * (W / 2 + 0.28), -0.1], [L / 2, sg * (W / 2 + 0.28), -0.1], [0, sg, 0], trim, 0.22);
  }
  if (plan.dormers) {
    const n = Math.min(3, Math.floor((L - 2) / 3.6));
    const surf = (a: number) => (a >= W / 2 - k ? h1 * (W / 2 - a) / k : h1 + (R - h1) * (1 - a / (W / 2 - k)));
    for (const sd of [-1, 1]) for (let i = 0; i < n; i++) dormer(s, { axis: 'v', side: sd, c: -L / 2 + ((i + 0.5) * L) / n, pf: W / 2 - k * 0.5, dw: 1.05, hd: 1.25, surf }, plan);
  }
}

/** Mansard on all four sides: steep slate band to a flat top, dormers to the street ends, a white eaves cornice. */
function buildMansardHip(s: RoofSink, plan: RoofPlan, L: number, W: number, R: number): void {
  // A row's low mansard (Weteringschans: ~1.3 m) keeps its steep lower slope (about 63 degrees): the band narrows with
  // the rise. At the period rise (2.2 m) this is the stock 1.1 m band.
  const k = plan.buurtKit?.pitchDeg ? pitchBandM(R, L, plan.buurtKit.pitchDeg) : plan.rowDormers ? Math.min(1.1, W * 0.17, R * 0.5) : Math.min(1.1, W * 0.17), trim = plan.trimHex ?? TRIM_WHITE, ov = 0.3, lip = -0.12;
  // House rows: a side the mansard runs on into its neighbour's (rowJoins, left/right as seen from the street end e,
  // where right = e * v) has no hip, no eaves return and no overhang; a plate closes the profile at the party wall.
  const e = plan.streetEnds?.[1] && !plan.streetEnds?.[0] ? 1 : -1;
  const open = (sv: number) => !!plan.rowJoins && (sv === e ? !!plan.rowJoins.right : !!plan.rowJoins.left);
  const kv = (sv: number) => (open(sv) ? 0 : k), ovv = (sv: number) => (open(sv) ? 0 : ov);
  const o: Vec2[] = [[-L / 2, -W / 2], [L / 2, -W / 2], [L / 2, W / 2], [-L / 2, W / 2]];
  const inn: Vec2[] = [[-L / 2 + k, -W / 2 + kv(-1)], [L / 2 - k, -W / 2 + kv(-1)], [L / 2 - k, W / 2 - kv(1)], [-L / 2 + k, W / 2 - kv(1)]];
  // Edge i: 0 runs along v = -W/2, 2 along v = +W/2 (the party-wall sides); 1 and 3 are the street and back ends.
  const sideOf = (i: number) => (i === 0 ? -1 : i === 2 ? 1 : 0);
  for (let i = 0; i < 4; i++) {
    if (sideOf(i) && open(sideOf(i))) continue;
    const j = (i + 1) % 4, mid: V3 = [(o[i][0] + o[j][0]) / 2, (o[i][1] + o[j][1]) / 2, 0];
    s.slopePoly([[o[i][0], o[i][1], 0], [o[j][0], o[j][1], 0], [inn[j][0], inn[j][1], R], [inn[i][0], inn[i][1], R]], [mid[0], mid[1], 0.5]);
  }
  for (const sv of [-1, 1]) if (open(sv)) {
    const v = sv * W / 2, pts: Vec2[] = [[-L / 2, 0], [L / 2, 0], [L / 2 - k, R], [-L / 2 + k, R]];
    for (let i = 1; i < 3; i++) s.tri([pts[0][0], v, pts[0][1]], [pts[i][0], v, pts[i][1]], [pts[i + 1][0], v, pts[i + 1][1]], s.wallUv(pts[0][0], pts[0][1]), s.wallUv(pts[i][0], pts[i][1]), s.wallUv(pts[i + 1][0], pts[i + 1][1]), 'plate', [0, sv, 0]);
  }
  s.slopePoly(inn.map(([u, v]) => [u, v, R] as V3), [0, 0, 1]);
  // The eaves cornice: a white ledge all round with its fascia (not along a joined side).
  const ex: Vec2[] = [[-L / 2 - ov, -W / 2 - ovv(-1)], [L / 2 + ov, -W / 2 - ovv(-1)], [L / 2 + ov, W / 2 + ovv(1)], [-L / 2 - ov, W / 2 + ovv(1)]];
  for (let i = 0; i < 4; i++) {
    if (sideOf(i) && open(sideOf(i))) continue;
    if (plan.buurtKit?.chequer?.flush) continue; // the attic storey's walls run on up from this line: no ledge at its foot
    const j = (i + 1) % 4, out: V3 = [(ex[i][0] + ex[j][0]) / 2, (ex[i][1] + ex[j][1]) / 2, 0];
    const part = plan.accents ? 'trim' : 'slope', hex = plan.accents ? trim : undefined;
    s.quad([o[i][0], o[i][1], 0], [o[j][0], o[j][1], 0], [ex[j][0], ex[j][1], lip], [ex[i][0], ex[i][1], lip], [0, 0], [1, 0], [1, 0.25], [0, 0.25], part, [out[0] * 0.05, out[1] * 0.05, 1], hex);
    if (plan.accents) fascia(s, [ex[i][0], ex[i][1], lip], [ex[j][0], ex[j][1], lip], [out[0], out[1], 0], trim, 0.26);
  }
  if (plan.buurtKit && kitDrawsFront(plan.buurtKit)) { const from = s.out.length; drawKitFront(s, plan.buurtKit, L, W, e); for (let i = from; i < s.out.length; i++) s.out[i].kit = true; }
  if (!plan.dormers) return;
  if (plan.rowDormers) { rowDormersOnEnds(s, plan, L, W, (a: number) => (a >= L / 2 - k ? R * (L / 2 - a) / k : R), L / 2 - k * (plan.buurtKit?.dormer?.setback ?? 0.3)); return; }
  // Dormers on the short ends (the street front of a row house); on the long sides only when they are not party walls.
  const nE = W >= 7.5 ? 2 : 1, dwE = Math.min(1.3, (W - 2 * k) / nE - 0.5);
  const surfU = (a: number) => (a >= L / 2 - k ? R * (L / 2 - a) / k : R);
  if (dwE >= 0.7) for (const e of [-1, 1]) for (let i = 0; i < nE; i++) dormer(s, { axis: 'u', side: e, c: nE === 1 ? 0 : (i - 0.5) * (W / 2), pf: L / 2 - k * 0.35, dw: dwE, hd: 1.2, surf: surfU }, plan);
  const narrow = W <= 8.5 && L >= 1.25 * W;
  if (!narrow) {
    const n = Math.min(4, Math.floor((L - 2 * k - 1) / 3));
    const surfV = (a: number) => (a >= W / 2 - k ? R * (W / 2 - a) / k : R);
    for (const sd of [-1, 1]) for (let i = 0; i < n; i++) dormer(s, { axis: 'v', side: sd, c: -(L / 2 - k) + ((i + 0.5) * (L - 2 * k)) / n, pf: W / 2 - k * 0.35, dw: 1.2, hd: 1.2, surf: surfV }, plan);
  }
}

/**
 * House rows: the series' dormers on the street end(s) of a roof box (`streetEnds`; unknown: the -u end only, never both:
 * a dice-free row draws nothing it was not told). Seen from the street at end e the front runs left to right along e*v,
 * so a dormer at `a` stands at v = e * (a - 0.5) * W. Sized to its share of the front, at most 1.3 m wide.
 */
const HOIST_DORMER: NonNullable<RoofPlan['rowDormers']> = [{ a: 0.5, kind: 'pediment', hoist: true }];
function rowDormersOnEnds(s: RoofSink, plan: RoofPlan, L: number, W: number, surf: (a: number) => number, pf: number): void {
  const ds = plan.rowDormers ?? [];
  if (!ds.length) return;
  const ends = plan.streetEnds ? ([-1, 1] as const).filter((_, i) => plan.streetEnds![i]) : [-1] as const;
  // Small and set back behind the cornice (pf), as the Kinkerstraat photos show them: at most 1.0 m wide, 1.15 m high.
  const dw = Math.max(0.7, Math.min(1.0, W / ds.length - 1.1));
  for (const e of ends) for (const dm of ds) {
    const ornate = dm.kind === 'ornate-pinnacle';
    const kd = plan.buurtKit?.dormer;
    dormer(s, { axis: 'u', side: e, c: e * (dm.a - 0.5) * W, pf: pf - (plan.rowDormerBackM ?? 0), dw: kd ? Math.min(kd.widthM, W / ds.length - 0.6) : ornate ? Math.min(1.25, dw + 0.25) : dw, hd: kd ? kd.heightM : ornate ? 1.45 : 1.15, surf, kind: dm.kind, hoist: dm.hoist, standing: true, ...(plan.buurtKit ? { kitHoist: true } : {}) }, plan);
  }
}

/**
 * House rows (rowFront `pitched` roof storey, lane D round 9): a pitched roof whose ridge runs along the row behind the
 * cornice, the street slope at 45 degrees carrying the series' dormers, the back slope running down to the back eaves.
 * A side that runs on into a neighbour's roof storey (rowJoins) is open, closed by a plate at the party wall; a row end,
 * or a neighbour without one, is hipped. The Centrum judges called the old per-house hip a pyramid roof on narrow fronts
 * (Marnixstraat 172599, Willemsstraat, Bloemgracht, Groenburgwal).
 */
function buildRowPitched(s: RoofSink, plan: RoofPlan, L: number, W: number, R: number): void {
  const e = plan.streetEnds?.[1] && !plan.streetEnds?.[0] ? 1 : -1, trim = plan.trimHex ?? TRIM_WHITE;
  const open = (sv: number) => !!plan.rowJoins && (sv === e ? !!plan.rowJoins.right : !!plan.rowJoins.left);
  // The ridge stands `d` behind the street eaves; a hipped side slopes in by the same run (45 degrees), at most to the middle.
  const d = Math.min(R, L * 0.45), uS = e * L / 2, uR = e * (L / 2 - d), uB = -e * L / 2;
  const hv = (sv: number) => (open(sv) ? W / 2 : Math.max(0, W / 2 - Math.min(R, W / 2)));
  const top = (sv: number): V3 => [uR, sv * hv(sv), R];
  s.slopePoly([[uS, -W / 2, 0], [uS, W / 2, 0], top(1), top(-1)], [e, 0, 1]);
  s.slopePoly([[uB, -W / 2, 0], [uB, W / 2, 0], top(1), top(-1)], [-e, 0, 1]);
  for (const sv of [-1, 1]) {
    const a: V3 = [uS, sv * W / 2, 0], b: V3 = [uB, sv * W / 2, 0], c = top(sv);
    if (open(sv)) s.tri(a, b, c, s.wallUv(a[0], 0), s.wallUv(b[0], 0), s.wallUv(c[0], R), 'plate', [0, sv, 0]);
    else s.slopeTri(a, b, c, [0, sv, 1]);
  }
  if (plan.accents) fascia(s, [uS, -W / 2, 0], [uS, W / 2, 0], [e, 0, 0], trim);
  if (plan.dormers) rowDormersOnEnds(s, plan, L, W, (a: number) => (a >= L / 2 - d ? R * (L / 2 - a) / d : R), L / 2 - d * 0.35);
}

/** Four slopes to a ridge (a pyramid on a square), optionally with softened corners. */
function buildHipped(s: RoofSink, plan: RoofPlan, L: number, W: number, R: number, ov: number, rc: number): void {
  const drop = ov * (R / (W / 2)), E = W / 2 + ov, Ue = L / 2 + ov, a = Math.max(0, L / 2 - W / 2);
  const apex = (su: number): V3 => [su * a, 0, R], trim = plan.trimHex ?? TRIM_WHITE;
  rc = Math.min(rc, ov * 2.2);
  for (const sv of [-1, 1]) s.slopePoly([[-Ue + rc, sv * E, -drop], [Ue - rc, sv * E, -drop], apex(1), apex(-1)], [0, sv, 1]);
  for (const su of [-1, 1]) {
    s.slopeTri([su * Ue, -E + rc, -drop], [su * Ue, E - rc, -drop], apex(su), [su, 0, 1]);
    if (rc > 0) for (const sv of [-1, 1]) {
      const cu = su * (Ue - rc), cv = sv * (E - rc), arc: V3[] = [];
      for (let i = 0; i <= 3; i++) { const f = (i / 3) * Math.PI / 2; arc.push([cu + su * rc * Math.sin(f), cv + sv * rc * Math.cos(f), -drop]); }
      for (let i = 0; i < 3; i++) s.slopeTri(arc[i], arc[i + 1], apex(su), [su, sv, 1.4]);
    }
  }
  if (plan.accents) {
    for (const sv of [-1, 1]) fascia(s, [-Ue + rc, sv * E, -drop], [Ue - rc, sv * E, -drop], [0, sv, 0], trim);
    for (const su of [-1, 1]) fascia(s, [su * Ue, -E + rc, -drop], [su * Ue, E - rc, -drop], [su, 0, 0], trim);
  }
  const surfV = (v: number) => R * (1 - Math.abs(v) / (W / 2));
  const surf = (u: number, v: number) => Math.min(surfV(v), Math.abs(u) > a ? R * (1 - (Math.abs(u) - a) / (W / 2)) : R);
  if (plan.kind === 'school') {
    // A dormer band along each long slope, as wide as the hip lets it be.
    const pf = (W / 2) * 0.7, need = surfV(pf) - 0.15 + 1.3 + 0.06, reach = a + (W / 2) * (1 - need / R) - 0.4;
    const dw = Math.min(L * 0.7, 2 * reach);
    if (dw >= 2) for (const sd of [-1, 1]) dormer(s, { axis: 'v', side: sd, c: 0, pf, dw, hd: 1.3, surf: (q: number) => surfV(q), band: true }, plan);
  } else if (plan.rowDormers) {
    // House rows (rowFront `pitched`): the series' dormers on the street hip behind the cornice, no dice, no side dormers.
    if (plan.dormers) rowDormersOnEnds(s, plan, L, W, (u: number) => (u > a ? R * (1 - (u - a) / (W / 2)) : R), L / 2 - Math.min(0.9, W * 0.15));
  } else if (plan.dormers) {
    const n = Math.min(3, Math.floor((2 * a + 1) / 3.2));
    for (const sd of [-1, 1]) for (let i = 0; i < n; i++) dormer(s, { axis: 'v', side: sd, c: n === 1 ? 0 : -a + ((i + 0.5) * 2 * a) / n, pf: (W / 2) * 0.72, dw: 1.05, hd: 1.3, surf: (q: number) => surfV(q) }, plan);
  }
  chimney(s, plan, L, W, R, surf);
}

/** Long slopes with ends clipped at `zc` by a small hip; the ends below `zc` are gable plates (or a cornice front's slab). */
function halfHipSlopes(s: RoofSink, L: number, W: number, R: number, zc: number, ov: number): void {
  const drop = ov * (R / (W / 2)), E = W / 2 + ov, vc = (W / 2) * (1 - zc / R), d = vc;
  for (const sv of [-1, 1]) s.slopePoly([[-L / 2, sv * E, -drop], [L / 2, sv * E, -drop], [L / 2, sv * vc, zc], [L / 2 - d, 0, R], [-L / 2 + d, 0, R], [-L / 2, sv * vc, zc]], [0, sv, 1]);
  for (const su of [-1, 1]) s.slopeTri([su * L / 2, -vc, zc], [su * L / 2, vc, zc], [su * (L / 2 - d), 0, R], [su, 0, 1]);
}

/** A saddle hipped at one end only (`e`), its other end a full gable. */
function oneHipSlopes(s: RoofSink, L: number, W: number, R: number, zc: number, ov: number, e: -1 | 1): void {
  const drop = ov * (R / (W / 2)), E = W / 2 + ov, vc = (W / 2) * (1 - zc / R), f = e * L / 2, tip = f - e * Math.min(vc, L / 2);
  for (const sv of [-1, 1]) s.slopePoly([[-f, sv * E, -drop], [f, sv * E, -drop], [f, sv * vc, zc], [tip, 0, R], [-f, 0, R]], [0, sv * R, W / 2]);
  s.slopeTri([f, -vc, zc], [f, vc, zc], [tip, 0, R], [e, 0, 1]);
}

function buildSawtooth(s: RoofSink, plan: RoofPlan, L: number, W: number, R: number): void {
  const n = Math.max(2, Math.round(L / 7)), p = L / n;
  for (let k = 0; k < n; k++) {
    const u0 = -L / 2 + k * p, u1 = u0 + p;
    s.slopePoly([[u0, -W / 2, 0], [u0, W / 2, 0], [u1, W / 2, R], [u1, -W / 2, R]], [-R, 0, p]);
    const rep = Math.max(1, Math.round(W / 1.6));
    s.quad([u1, -W / 2, 0], [u1, W / 2, 0], [u1, W / 2, R], [u1, -W / 2, R], [0, 0], [rep, 0], [rep, 1], [0, 1], 'dormerFace', [1, 0, 0]);
    for (const sv of [-1, 1]) s.tri([u0, sv * W / 2, 0], [u1, sv * W / 2, 0], [u1, sv * W / 2, R], s.wallUv(u0, 0), s.wallUv(u1, 0), s.wallUv(u1, R), 'plate', [0, sv, 0]);
  }
  void plan;
}

/** A corner turret: an octagonal oriel from a storey below the eaves, a white band, a slate spire. */
function buildTurret(s: RoofSink, tu: number, tv: number, r: number, R: number, trim: string): void {
  const zb = -3.0, zt = R + 0.6, band = 0.35, hs = 2.6 + r * 1.2, k = 8, st = s.dims.storeyM;
  const ring: Vec2[] = [];
  for (let i = 0; i < k; i++) { const a = ((i + 0.5) / k) * Math.PI * 2; ring.push([tu + r * Math.cos(a), tv + r * Math.sin(a)]); }
  const arc = 2 * Math.PI * r / k;
  for (let i = 0; i < k; i++) {
    const [a, b] = [ring[i], ring[(i + 1) % k]], out: V3 = [(a[0] + b[0]) / 2 - tu, (a[1] + b[1]) / 2 - tv, 0];
    s.quad([a[0], a[1], zb], [b[0], b[1], zb], [b[0], b[1], zt - band], [a[0], a[1], zt - band], s.wallUv(i * arc, 0), s.wallUv((i + 1) * arc, 0), s.wallUv((i + 1) * arc, zt - band - zb), s.wallUv(i * arc, zt - band - zb), 'plate', out);
    s.quad([a[0], a[1], zt - band], [b[0], b[1], zt - band], [b[0], b[1], zt], [a[0], a[1], zt], [0, 0], [0, 0], [0, 0], [0, 0], 'trim', out, trim);
    s.slopeTri([a[0], a[1], zt], [b[0], b[1], zt], [tu, tv, zt + hs], [out[0], out[1], 0.4], 'slope', '#545b63');
  }
  s.flatPoly(ring.map(([u, v]) => [u, v, zb] as V3), 'trim', [0, 0, -1], trim);
  void st;
}

/** How deep a cut roof's edge board hangs and how far it stands off the wall (m). */
const CUT_BOARD_M = 0.18, CUT_BOARD_PROUD_M = 0.06;
const triAreaM2 = (p: RoofTri['p']) => { const a = p[1].map((v, i) => v - p[0][i]), b = p[2].map((v, i) => v - p[0][i]); return Math.hypot(a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]) / 2; };
const trimAreaM2 = (tris: readonly RoofTri[]) => tris.reduce((sum, t) => sum + (t.part === 'trim' || t.part === 'decal' ? triAreaM2(t.p) : 0), 0);
/** The trim of the edges alone: a dormer stands inside the walls before the cut (dormersInside), and its cheeks kept a bare edge bare (0363100012170966). */
const edgeTrimM2 = (tris: readonly RoofTri[]) => trimAreaM2(tris.filter(t => !t.dormer));
/**
 * Puts back what the cut at the walls took off (roofs/cutEdges.ts): a street gable whose crown was cut is built again on the
 * wall it stands on, and every other bare roof edge gets the thin board an uncut roof has. A roof that kept its trim is
 * returned as it was. `front`: what a buurt kit draws before the wall, outside the cut; a wall under its broad eaves needs no board.
 */
function trimCutRoof(before: readonly RoofTri[], cut: RoofTri[], ring: Vec2[], pieces: readonly { rect: Rect; plan: RoofPlan }[], h0: number, dims: RoofDims, front: readonly RoofTri[] = []): RoofTri[] {
  const trimmed = pieces.find(p => p.plan.accents);
  if (!trimmed || trimmed.plan.buurtKit?.chequer?.flush || edgeTrimM2(cut) >= 0.6 * edgeTrimM2(before)) return cut;
  let out = [...cut]; const crowned: FrontChord[] = [];
  for (const { rect, plan } of pieces) {
    if (plan.kind !== 'gable' || !plan.accents) continue;
    for (const e of [-1, 1]) {
      const i = e < 0 ? 0 : 1, second = !!plan.secondFront?.[i];
      if (plan.gableEnds?.[i] === false || (!second && (plan.streetEnds?.[i] === false || plan.rowCrown || plan.gable === 'plain'))) continue;
      const shape = second ? 'cornice' : plan.gable, riseM = second && plan.gable !== 'cornice' ? plan.riseM : plan.riseM;
      const c = frontChord(ring, rect, e);
      if (!c || crowned.some(k => k.a === c.a && k.b === c.b)) continue;
      const atEnd = (t: RoofTri) => (t.part === 'plate' || t.part === 'trim' || t.part === 'decal') && onChord(t.p, c, 0.6, 0.6);
      const s = new RoofSink({ cx: (c.a[0] + c.b[0]) / 2 - c.n[0] * 0.16, cy: (c.a[1] + c.b[1]) / 2 - c.n[1] * 0.16, ux: c.n[0], uy: c.n[1], len: 0.32, wid: c.len, coverage: 1, maxDev: 0 }, h0, dims);
      const prof = gableProfile(shape, c.len, riseM), trim = plan.trimHex ?? TRIM_WHITE;
      gableSlab(s, prof, 1, 0.32, 'trim', trim);
      gableAccents(s, { shape, prof, f: 0.16, e: 1, W: c.len, R: riseM, trimHex: trim, shutterHex: plan.shutterHex ?? '#2f4a3a', shutters: !second && !!plan.shutters, claws: shape === 'raisedNeck' ? clawArcs(c.len, riseM) : undefined, crownBase: crownBaseOf(shape, c.len, riseM) });
      if (plan.carving && !second) carveGable(s, { shape, prof, f: 0.16, e: 1, hex: trim, kind: plan.carving });
      out = [...out.filter(t => !atEnd(t)), ...s.out];
      crowned.push(c);
    }
  }
  const hex = trimmed.plan.trimHex ?? TRIM_WHITE, has = out.filter(t => t.part === 'trim' || t.part === 'decal'), eaves = front.filter(t => t.part === 'trim' && triAreaM2(t.p) > 0.05 && t.p.every(p => p[2] > h0 - 0.4));
  for (const g of wallTopSegments(ring, cut.filter(t => t.part === 'slope').map(t => t.p), h0)) {
    const len = Math.hypot(g.b[0] - g.a[0], g.b[1] - g.a[1]), edge: FrontChord = { a: [g.a[0], g.a[1]], b: [g.b[0], g.b[1]], n: g.n, len };
    if (len < 0.3 || crowned.some(c => onChord([g.a, g.b], c, 0.3, 0.3)) || has.some(t => triAreaM2(t.p) > 0.05 && onChord(t.p, edge, 0.35, 0.35, 0.5)) || eaves.some(t => onChord(t.p, edge, 1.2, 1.2, 0.8))) continue;
    const [nx, ny] = g.n, off = (p: V3, z: number): V3 => [p[0] + nx * CUT_BOARD_PROUD_M, p[1] + ny * CUT_BOARD_PROUD_M, p[2] + z], n: V3 = [nx, ny, 0], zero: V2 = [0, 0];
    const a = off(g.a, 0.02), b = off(g.b, 0.02), c = off(g.b, -CUT_BOARD_M), d = off(g.a, -CUT_BOARD_M), ia: V3 = [g.a[0], g.a[1], g.a[2] + 0.02], ib: V3 = [g.b[0], g.b[1], g.b[2] + 0.02];
    // A closed box: from the street below, along the wall or over the slope behind it, an open board shows its hollow inside.
    const ic: V3 = [g.b[0], g.b[1], c[2]], id: V3 = [g.a[0], g.a[1], d[2]], t: V3 = [(g.b[0] - g.a[0]) / len, (g.b[1] - g.a[1]) / len, 0], back: V3 = [-t[0], -t[1], 0], inward: V3 = [-nx, -ny, 0], up: V3 = [0, 0, 1], down: V3 = [0, 0, -1];
    for (const [p, q, r, m] of [[a, d, c, n], [a, c, b, n], [ia, a, b, up], [ia, b, ib, up], [ia, id, d, back], [ia, d, a, back], [ib, b, c, t], [ib, c, ic, t], [id, ic, c, down], [id, c, d, down], [ia, ib, ic, inward], [ia, ic, id, inward]] as const) out.push({ p: windTo(p, q, r, m as V3), uv: [zero, zero, zero], part: 'trim', n: m as V3, hex });
  }
  return out;
}
/** The triangle wound so its face looks along `n`. */
const windTo = (p: V3, q: V3, r: V3, n: V3): RoofTri['p'] => {
  const a = q.map((v, i) => v - p[i]), b = r.map((v, i) => v - p[i]), d = (a[1] * b[2] - a[2] * b[1]) * n[0] + (a[2] * b[0] - a[0] * b[2]) * n[1] + (a[0] * b[1] - a[1] * b[0]) * n[2];
  return d >= 0 ? [p, q, r] : [p, r, q];
};

/** Census hook (scripts/look/gable-trim-census.ts): a roof cut at its walls, before and after. */
export const roofCutProbe: { sink?: (plan: RoofPlan, before: readonly RoofTri[], after: readonly RoofTri[]) => void } = {};

/** Roof geometry for one rectangle, in the same metre frame as the rect. `h0` is the eaves height. */
function buildRoofTriangles(rect: Rect, plan: RoofPlan, h0: number, dims: RoofDims): RoofTri[] {
  const s = new RoofSink(rect, h0, dims);
  const { len: L, wid: W } = rect, R = plan.riseM, trim = plan.trimHex ?? TRIM_WHITE, accents = !!plan.accents;
  if (plan.kind === 'mansard') { buildMansard(s, plan, L, W, R); return s.out; }
  if (plan.kind === 'mansardHip') { buildMansardHip(s, plan, L, W, R); chimney(s, plan, L, W, R, () => R); return s.out; }
  if (plan.kind === 'hipped' && plan.rowDormers) { buildRowPitched(s, plan, L, W, R); return s.out; }
  if (plan.kind === 'hipped') { buildHipped(s, plan, L, W, R, 0.3, 0); return s.out; }
  if (plan.kind === 'school') { buildHipped(s, plan, L, W, R, 0.45, Math.min(0.9, W * 0.12)); return s.out; }
  if (plan.kind === 'sawtooth') { buildSawtooth(s, plan, L, W, R); return s.out; }
  if (plan.kind === 'parapet') return s.out;

  const cornice = plan.kind === 'gable' && plan.gable === 'cornice' && !plan.rowCrown;
  // Behind a cornice the roof ends at the party walls: a 0.3 m eave hung as a loose white line beside the lower house next door.
  const ov = cornice ? 0.1 : 0.3, drop = ov * (R / (W / 2));
  const surfV = (v: number) => R * (1 - Math.abs(v) / (W / 2));
  if (plan.kind === 'halfHipped' || cornice) {
    const zc = cornice ? corniceHeight(R) : R * 0.55, vc = (W / 2) * (1 - zc / R);
    halfHipSlopes(s, L, W, R, zc, ov);
    for (const e of [-1, 1]) {
      const f = e * L / 2;
      if (cornice && plan.gableEnds?.[e < 0 ? 0 : 1] !== false && (plan.streetEnds?.[e < 0 ? 0 : 1] !== false || plan.secondFront?.[e < 0 ? 0 : 1])) {
        const prof = gableProfile('cornice', W, R);
        gableSlab(s, prof, e, L, accents ? 'trim' : 'plate', trim);
        if (accents) gableAccents(s, { shape: 'cornice', prof, f, e, W, R, trimHex: trim, shutterHex: '', shutters: false });
        if (accents && plan.carving) carveGable(s, { shape: 'cornice', prof, f, e, hex: trim, kind: plan.carving });
      } else {
        s.quad([f, -W / 2, 0], [f, W / 2, 0], [f, vc, zc], [f, -vc, zc], s.wallUv(-W / 2, 0), s.wallUv(W / 2, 0), s.wallUv(vc, zc), s.wallUv(-vc, zc), 'plate', [e, 0, 0]);
        if (accents && plan.gableEnds?.[e < 0 ? 0 : 1] !== false && plan.streetEnds?.[e < 0 ? 0 : 1] !== false) vergeBoards(s, f, e, [[[-W / 2, 0], [-vc, zc]], [[vc, zc], [W / 2, 0]]], trim);
      }
    }
    const d = vc;
    chimney(s, plan, L, W, R, (u, v) => Math.min(surfV(v), Math.abs(u) > L / 2 - d ? zc + (R - zc) * (L / 2 - Math.abs(u)) / d : R));
    // House rows: a cornice front's stated dormers stand on the hip behind the cornice plate (they used to return
    // before any dormer call, so a cornice reading could never carry its dormer: Weteringschans 169016).
    const dormers = plan.rowDormers ? plan.dormers && plan.rowDormers : plan.hoistDormer && plan.streetEnds && W >= 4.5 && HOIST_DORMER;
    if (dormers) rowDormersOnEnds(s, { ...plan, rowDormers: dormers }, L, W, (a: number) => a >= L / 2 - d ? zc + (R - zc) * (L / 2 - a) / d : R, L / 2 - d * 0.6);
    if (accents) for (const sv of [-1, 1]) fascia(s, [-L / 2, sv * (W / 2 + ov), -drop], [L / 2, sv * (W / 2 + ov), -drop], [0, sv, 0], trim);
    return s.out;
  }

  // gable and pitched: two slopes about a ridge along u.
  // The slope runs on past the wall: a 0.3 m eave overhang that casts the shadow line a roof needs.
  const second = plan.kind === 'gable' && plan.secondFront ? ([-1, 1] as const).find((e, i) => plan.secondFront![i] && plan.gableEnds?.[i] !== false) : undefined;
  const zs = corniceHeight(R);
  const hipped = second !== undefined && zs < R;
  if (hipped) oneHipSlopes(s, L, W, R, zs, ov, second);
  else for (const sv of [-1, 1]) s.slopePoly([[-L / 2, sv * (W / 2 + ov), -drop], [L / 2, sv * (W / 2 + ov), -drop], [L / 2, 0, R], [-L / 2, 0, R]], [0, sv * R, W / 2]);
  if (accents) for (const sv of [-1, 1]) fascia(s, [-L / 2, sv * (W / 2 + ov), -drop], [L / 2, sv * (W / 2 + ov), -drop], [0, sv, 0], trim);
  chimney(s, plan, L, W, R, (u, v) => hipped ? Math.min(surfV(v), zs + (L / 2 - u * second) * R / (W / 2)) : surfV(v));
  for (const e of [-1, 1]) {
    const f = e * L / 2;
    if (e === second) {
      // A through-lot's other street: a plain cornice front, the saddle hipped behind it.
      const rise = R, prof = gableProfile('cornice', W, rise);
      gableSlab(s, prof, e, L, accents ? 'trim' : 'plate', trim);
      if (accents) gableAccents(s, { shape: 'cornice', prof, f, e, W, R: rise, trimHex: trim, shutterHex: '', shutters: false });
      continue;
    }
    const exterior = plan.gableEnds?.[e < 0 ? 0 : 1] !== false;
    // A gable roof's rear end (not on a street) is a plain brick triangle under the saddle: no crown, no trim.
    const rear = plan.kind === 'gable' && plan.streetEnds?.[e < 0 ? 0 : 1] === false;
    if (plan.kind === 'pitched' || !exterior || rear) {
      s.tri([f, -W / 2, 0], [f, W / 2, 0], [f, 0, R], s.wallUv(-W / 2, 0), s.wallUv(W / 2, 0), s.wallUv(0, R), 'plate', [e, 0, 0]);
      if (accents && exterior && !rear) vergeBoards(s, f, e, [[[-W / 2, 0], [0, R]], [[0, R], [W / 2, 0]]], trim);
      continue;
    }
    if (plan.rowCrown) {
      const prof = rowCrownProfile(plan.rowCrown, W, R);
      // A crown in stone (stated, or the belt dress) stands deeper, so its sides read as a wall, not a cut-out.
      // Its top stays brick behind the stone coping (David 2026-11-15: a white top 0.45 m deep read as a thick white edge).
      const stoneCrown = accents && !!rowCrownStone(plan.rowCrown);
      gableSlab(s, prof, e, L, accents && !stoneCrown ? 'trim' : 'plate', trim, stoneCrown ? ROW_STONE.plate : 0.32);
      if (accents) rowCrownAccents(s, plan.rowCrown, prof, f, e, W, R, trim);
      continue;
    }
    const prof = gableProfile(plan.gable, W, R);
    gableSlab(s, prof, e, L, accents && plan.gable !== 'plain' ? 'trim' : 'plate', trim);
    if (accents && plan.carving) carveGable(s, { shape: plan.gable, prof, f, e, hex: trim, kind: plan.carving });
    if (accents) gableAccents(s, { shape: plan.gable, prof, f, e, W, R, trimHex: trim, shutterHex: plan.shutterHex ?? '#2f4a3a', shutters: !!plan.shutters, claws: plan.gable === 'raisedNeck' ? clawArcs(W, R) : undefined, crownBase: crownBaseOf(plan.gable, W, R) });
  }
  if (plan.dormers) {
    const n = Math.min(3, Math.floor((L - 2) / 3.4));
    for (const sd of [-1, 1]) for (let i = 0; i < n; i++) dormer(s, { axis: 'v', side: sd, c: -L / 2 + ((i + 0.5) * L) / n, pf: (W / 2) * 0.72, dw: 1.05, hd: 1.35, surf: surfV }, plan);
  }
  // Round 18 (lane R): a gabled kit record's front parts on the street end, under its crown.
  const ke = plan.rowCrown && plan.buurtKit && plan.rowFrontN ? kitEndOf(rect, plan.rowFrontN) : null;
  if (ke !== null && kitDrawsFront(plan.buurtKit!)) { const from = s.out.length; drawKitFront(s, plan.buurtKit!, L, W, ke); for (let i = from; i < s.out.length; i++) s.out[i].kit = true; }
  return s.out;
}

/** Fit only an explicitly admitted crown to its native envelope, keeping its eaves connected.
 * Normals follow the same vertical transform; ordinary city roof defaults are untouched. */
export function roofTriangles(rect: Rect, plan: RoofPlan, h0: number, dims: RoofDims): RoofTri[] {
  const triangles = buildRoofTriangles(rect, plan, h0, dims);
  if (!plan.nativeEnvelopeM || !triangles.length) return triangles;
  const top = Math.max(...triangles.filter(t => !t.kit).flatMap(t => t.p.map(p => p[2] - h0)));
  if (top <= 0) return triangles;
  const scale = plan.nativeEnvelopeM / top;
  // A kit's front parts stand on the wall, not in the crown's envelope: never scaled.
  return triangles.map(t => {
    if (t.kit) return t;
    const nz = t.n[2] / scale, length = Math.hypot(t.n[0], t.n[1], nz);
    const endDot = t.n[0]*rect.ux+t.n[1]*rect.uy;
    const sourceCrownShape = plan.kind === 'gable' && t.part === 'plate' && Math.abs(endDot) > .9 && plan.gableEnds?.[endDot < 0 ? 0 : 1] !== false && plan.streetEnds?.[endDot < 0 ? 0 : 1] !== false ? plan.gable : undefined;
    return {...t, sourceCrownShape, p: t.p.map(([x,y,z]) => [x,y,h0+(z-h0)*scale]) as RoofTri['p'],
      n: [t.n[0]/length,t.n[1]/length,nz/length] as RoofTri['n']};
  });
}

/** A parapet round a footprint ring (mesh frame): outer and inner faces, a coping band and top. */
export function parapetTriangles(ring: readonly Vec2[], h0: number, hp: number, dims: RoofDims, trimHex: string, t = 0.25): RoofTri[] {
  const pts = openRing(ring), inner = insetRing(pts, t);
  if (!inner) return [];
  const s = new RoofSink({ cx: 0, cy: 0, ux: 1, uy: 0, len: 1, wid: 1, coverage: 1, maxDev: 0 }, h0, dims);
  const ccw = signedArea(pts) > 0, band = Math.min(0.16, hp * 0.3);
  let along = 0;
  for (let i = 0; i < pts.length; i++) {
    const j = (i + 1) % pts.length, a = pts[i], b = pts[j], a2 = inner[i], b2 = inner[j];
    const dx = b[0] - a[0], dy = b[1] - a[1], l = Math.hypot(dx, dy);
    const out: V3 = ccw ? [dy / l, -dx / l, 0] : [-dy / l, dx / l, 0];
    const zb = hp - band;
    s.quad([a[0], a[1], 0], [b[0], b[1], 0], [b[0], b[1], zb], [a[0], a[1], zb], s.wallUv(along, 0), s.wallUv(along + l, 0), s.wallUv(along + l, zb), s.wallUv(along, zb), 'plate', out);
    s.quad([a[0], a[1], zb], [b[0], b[1], zb], [b[0], b[1], hp], [a[0], a[1], hp], [0, 0], [0, 0], [0, 0], [0, 0], 'trim', out, trimHex);
    s.quad([a2[0], a2[1], 0], [b2[0], b2[1], 0], [b2[0], b2[1], hp], [a2[0], a2[1], hp], s.wallUv(along, 0), s.wallUv(along + l, 0), s.wallUv(along + l, hp), s.wallUv(along, hp), 'plate', [-out[0], -out[1], 0]);
    s.quad([a[0], a[1], hp], [b[0], b[1], hp], [b2[0], b2[1], hp], [a2[0], a2[1], hp], [0, 0], [0, 0], [0, 0], [0, 0], 'trim', [0, 0, 1], trimHex);
    along += l;
  }
  return s.out;
}

function pointInOutline(x:number,y:number,ring:readonly Vec2[]):boolean{
  let inside=false;
  for(let i=0,j=ring.length-1;i<ring.length;j=i++){const a=ring[i],b=ring[j];if((a[1]>y)!==(b[1]>y)&&x<((b[0]-a[0])*(y-a[1]))/(b[1]-a[1])+a[0])inside=!inside;}
  return inside;
}

/** A non-slope roof part (trim, plate, dormer) may stand this far past the kept outline before it is cut (lane S3, #315). */
export const ROOF_PART_HANG_M = 0.6;

function outlineDistance(x:number,y:number,ring:readonly Vec2[]):number{
  let d=Infinity;
  for(let i=0;i<ring.length;i++){const a=ring[i],b=ring[(i+1)%ring.length],dx=b[0]-a[0],dy=b[1]-a[1],t=Math.max(0,Math.min(1,((x-a[0])*dx+(y-a[1])*dy)/(dx*dx+dy*dy||1)));d=Math.min(d,Math.hypot(x-a[0]-t*dx,y-a[1]-t*dy));}
  return d;
}

/** The pieces of one roof triangle (any orientation, a vertical one included) that stand over `ring`, seen from above:
 *  clipped by every triangle of the ring's triangulation, winding, normal, part and colour kept. */
function clipTriToRing(t:RoofTri,ring:readonly Vec2[],indices:readonly number[]):RoofTri[]{
  type Vertex={p:V3;uv:V2};
  const cross=(a:Vec2,b:Vec2,p:readonly number[])=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]),out:RoofTri[]=[];
  for(let k=0;k<indices.length;k+=3){
    const cut=[ring[indices[k]],ring[indices[k+1]],ring[indices[k+2]]],sign=cross(cut[0],cut[1],cut[2])>=0?1:-1;
    let polygon:Vertex[]=t.p.map((p,i)=>({p,uv:t.uv[i]}));
    for(let e=0;e<3&&polygon.length;e++){
      const a=cut[e],b=cut[(e+1)%3],next:Vertex[]=[];
      for(let i=0;i<polygon.length;i++){
        const v=polygon[i],w=polygon[(i+1)%polygon.length],dv=cross(a,b,v.p)*sign,dw=cross(a,b,w.p)*sign;
        if(dv>=-1e-8)next.push(v);
        if((dv>=0)!==(dw>=0)){const f=dv/(dv-dw);next.push({p:v.p.map((x,j)=>x+(w.p[j]-x)*f) as V3,uv:v.uv.map((x,j)=>x+(w.uv[j]-x)*f) as V2});}
      }
      polygon=next;
    }
    for(let i=1;i<polygon.length-1;i++){
      const p=[polygon[0].p,polygon[i].p,polygon[i+1].p] as RoofTri['p'],ab=p[1].map((v,j)=>v-p[0][j]),ac=p[2].map((v,j)=>v-p[0][j]);
      if(Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])<1e-8)continue;
      out.push({...t,p,uv:[polygon[0].uv,polygon[i].uv,polygon[i+1].uv]});
    }
  }
  return out;
}

/** Clip admitted generated slopes to the actual surveyed footprint.
 * Approximate rectangular end closures can stick through a trapezoid's street wall;
 * native boundary closures replace them, while the source frontage owns its crown. */
function sourceRoofWithinOutline(triangles:RoofTri[],outline:Vec2[],h0:number,dims:RoofDims,keepOthers?:Vec2[]):RoofTri[] {
  const ring=openRing(outline),indices=earcut(ring.flat()),result:RoofTri[]=[];
  // Roof trim, dormers and gable plates that stand inside the cut outline stay; a gable plate that already closes a
  // wall edge makes a second closure there redundant.
  const closed=new Set<number>();
  let keepIndices:number[]|undefined;
  type Vertex={p:V3;uv:V2};
  const half=(poly:Vertex[],a:Vec2,b:Vec2,sign:number):Vertex[]=>{
    const side=(p:V3)=>((b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]))*sign,next:Vertex[]=[];
    for(let i=0;i<poly.length;i++){
      const v=poly[i],w=poly[(i+1)%poly.length],dv=side(v.p),dw=side(w.p);
      if(dv>=-1e-8)next.push(v);
      if((dv>=0)!==(dw>=0)){const f=dv/(dv-dw);next.push({p:v.p.map((x,j)=>x+(w.p[j]-x)*f) as V3,uv:v.uv.map((x,j)=>x+(w.uv[j]-x)*f) as V2});}
    }
    return next;
  };
  if(keepOthers){
    const near=(p:V3,a:Vec2,b:Vec2)=>{const dx=b[0]-a[0],dy=b[1]-a[1],l=Math.hypot(dx,dy)||1;return Math.abs(((p[0]-a[0])*dy-(p[1]-a[1])*dx)/l)<.08;};
    for(const t of triangles){
      if(t.part==='slope')continue;
      // A dormer already stands inside the walls (dormersInside), and its face is never a wall plate (it can fall on a
      // stepped front's edge: Herengracht 65).
      if(t.dormer){result.push(t);continue;}
      // A vertical plate standing on one wall edge (a gable or mansard end) is cut to that edge's extent and keeps closing it.
      const wall=Math.abs(t.n[2])<.05?ring.findIndex((r0,j)=>t.p.every(q=>near(q,r0,ring[(j+1)%ring.length]))):-1;
      if(wall>=0){
        const r0=ring[wall],r1=ring[(wall+1)%ring.length],dx=r1[0]-r0[0],dy=r1[1]-r0[1];
        let poly:Vertex[]=half(t.p.map((p,i)=>({p,uv:t.uv[i]})),r0,[r0[0]-dy,r0[1]+dx],-1);
        poly=half(poly,r1,[r1[0]-dy,r1[1]+dx],1);
        if(poly.length<3)continue;
        for(let i=1;i<poly.length-1;i++){
          const p=[poly[0].p,poly[i].p,poly[i+1].p] as RoofTri['p'],ab=p[1].map((v,k)=>v-p[0][k]),ac=p[2].map((v,k)=>v-p[0][k]);
          if(Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])<1e-8)continue;
          const piece:RoofTri={...t,p,uv:[poly[0].uv,poly[i].uv,poly[i+1].uv]};
          // A plate matched to a short or kinked edge can still run past the walls along it (lane S3): cut it too.
          if(pointsHangM(p,keepOthers)>ROOF_PART_HANG_M)result.push(...clipTriToRing(piece,keepOthers,keepIndices??=earcut(keepOthers.flat())));
          else result.push(piece);
        }
        if(t.part==='plate'&&Math.max(...t.p.map(q=>q[2]))>h0+.2)closed.add(wall);
        continue;
      }
      const [cx,cy]=[(t.p[0][0]+t.p[1][0]+t.p[2][0])/3,(t.p[0][1]+t.p[1][1]+t.p[2][1])/3];
      if(!pointInOutline(cx,cy,keepOthers))continue;
      // Lane S3 (#315): a long trim run, firewall or dormer cheek centred inside can still reach metres past the walls
      // (a mansard's cross slabs over a notched block, 9.5 m into the street at the Spui). Cut those at the walls; parts
      // within ROOF_PART_HANG_M of the keep ring stay exactly as they were.
      if(pointsHangM(t.p,keepOthers)<=ROOF_PART_HANG_M){result.push(t);continue;}
      result.push(...clipTriToRing(t,keepOthers,keepIndices??=earcut(keepOthers.flat())));
    }
  }
  const cross=(a:Vec2,b:Vec2,p:V3)=>(b[0]-a[0])*(p[1]-a[1])-(b[1]-a[1])*(p[0]-a[0]);
  const ccw=signedArea(ring)>0;
  for(const t of triangles.filter(t=>t.part==='slope'))for(let k=0;k<indices.length;k+=3){
    const cut=[ring[indices[k]],ring[indices[k+1]],ring[indices[k+2]]];
    const sign=cross(cut[0],cut[1],[...cut[2],0])>=0?1:-1;
    let polygon:Vertex[]=t.p.map((p,i)=>({p,uv:t.uv[i]}));
    for(let e=0;e<3&&polygon.length;e++){
      const a=cut[e],b=cut[(e+1)%3],next:Vertex[]=[];
      for(let i=0;i<polygon.length;i++){
        const v=polygon[i],w=polygon[(i+1)%polygon.length],dv=cross(a,b,v.p)*sign,dw=cross(a,b,w.p)*sign;
        if(dv>=-1e-8)next.push(v);
        if((dv>=0)!==(dw>=0)){const f=dv/(dv-dw);next.push({p:v.p.map((x,j)=>x+(w.p[j]-x)*f) as V3,uv:v.uv.map((x,j)=>x+(w.uv[j]-x)*f) as V2});}
      }
      polygon=next;
    }
    if(polygon.length<3)continue;
    for(let i=1;i<polygon.length-1;i++){
      const p=[polygon[0].p,polygon[i].p,polygon[i+1].p] as RoofTri['p'];
      if(Math.abs(cross([p[0][0],p[0][1]],[p[1][0],p[1][1]],p[2]))<1e-8)continue;
      result.push({...t,p,uv:[polygon[0].uv,polygon[i].uv,polygon[i+1].uv]});
    }
    for(let i=0;i<polygon.length;i++){
      const a=polygon[i].p,b=polygon[(i+1)%polygon.length].p,l=Math.hypot(b[0]-a[0],b[1]-a[1]);if(l<1e-5)continue;
      const edge=ring.findIndex((v,j)=>Math.abs(cross(v,ring[(j+1)%ring.length],a))<1e-6&&Math.abs(cross(v,ring[(j+1)%ring.length],b))<1e-6);
      if(edge<0||Math.max(a[2],b[2])<=h0+1e-6||closed.has(edge))continue;
      // A closure stands on a wall. One matched by a repeated vertex (a zero-length edge every line passes) or by a wall's
      // line beyond its end closed 2.2 m out over the street (lane S3, #315): left off.
      if(pointsHangM([a,b],ring)>ROOF_PART_HANG_M)continue;
      const r0=ring[edge],r1=ring[(edge+1)%ring.length],dx=r1[0]-r0[0],dy=r1[1]-r0[1],el=Math.hypot(dx,dy),n:V3=ccw?[dy/el,-dx/el,0]:[-dy/el,dx/el,0];
      const aTop:V3=[a[0],a[1],Math.max(h0,a[2])],bTop:V3=[b[0],b[1],Math.max(h0,b[2])];
      let p:RoofTri['p']=[[a[0],a[1],h0],[b[0],b[1],h0],bTop],q:RoofTri['p']=[[a[0],a[1],h0],bTop,aTop];
      const facing=(b[0]-a[0])*n[1]-(b[1]-a[1])*n[0];if(facing>0){p=[p[0],p[2],p[1]];q=[q[0],q[2],q[1]];}
      for(const tri of [p,q]) {
        const ab=tri[1].map((v,i)=>v-tri[0][i]),ac=tri[2].map((v,i)=>v-tri[0][i]);
        if(Math.hypot(ab[1]*ac[2]-ab[2]*ac[1],ab[2]*ac[0]-ab[0]*ac[2],ab[0]*ac[1]-ab[1]*ac[0])<1e-8)continue;
        result.push({p:tri,uv:tri.map(v=>[Math.hypot(v[0]-a[0],v[1]-a[1])/dims.bayM,(v[2]-h0)/dims.storeyM]) as RoofTri['uv'],n,part:'plate'});
      }
    }
  }
  return result;
}

/** Gable end slabs must stand on the surveyed wall, not the fitted box.
 * A small trapezoid error is visible as sky below the cornice in upward views.
 * Warp the complete connected piece between its actual end edges; heights,
 * trim, chimneys and roof material stay unchanged. */
function gablePieceOnNativeWalls(triangles:RoofTri[],rect:Rect,outline:Vec2[],plan:RoofPlan,seated?:RoofPiece['corners']):RoofTri[] {
  const ring=openRing(outline),ccw=signedArea(ring)>0;
  const corners=(e:number):[Vec2,Vec2]=>[-1,1].map(v=>[rect.cx+rect.ux*e*rect.len/2-rect.uy*v*rect.wid/2,rect.cy+rect.uy*e*rect.len/2+rect.ux*v*rect.wid/2] as Vec2) as [Vec2,Vec2];
  const ends:[Vec2,Vec2][]=seated??[corners(-1),corners(1)];let recovered=!!seated;
  const fronts=wholeWalls(ring);
  if(!seated)for(const e of [-1,1]){
    if(plan.gableEnds?.[e<0?0:1]===false)continue;
    const cx=rect.cx+rect.ux*e*rect.len/2,cy=rect.cy+rect.uy*e*rect.len/2;let nearest=1.05;
    for(const [a,b] of fronts){
      const dx=b[0]-a[0],dy=b[1]-a[1],length=Math.hypot(dx,dy);
      if(length<rect.wid*.6||length>rect.wid*1.5)continue;
      const nx=(ccw?dy:-dy)/length,ny=(ccw?-dx:dx)/length;
      if((nx*rect.ux+ny*rect.uy)*e<.9)continue;
      const distance=Math.hypot((a[0]+b[0])/2-cx,(a[1]+b[1])/2-cy);
      if(distance>=nearest)continue;nearest=distance;
      const av=-a[0]*rect.uy+a[1]*rect.ux,bv=-b[0]*rect.uy+b[1]*rect.ux;
      ends[e<0?0:1]=(av<bv?[a,b]:[b,a]) as [Vec2,Vec2];recovered=true;
    }
  }
  if(!recovered)return triangles;
  const at=([x,y,z]:V3):V3=>{
    const dx=x-rect.cx,dy=y-rect.cy,u=(dx*rect.ux+dy*rect.uy)/rect.len+.5,v=(-dx*rect.uy+dy*rect.ux)/rect.wid+.5;
    const a:Vec2=[ends[0][0][0]+(ends[0][1][0]-ends[0][0][0])*v,ends[0][0][1]+(ends[0][1][1]-ends[0][0][1])*v],b:Vec2=[ends[1][0][0]+(ends[1][1][0]-ends[1][0][0])*v,ends[1][0][1]+(ends[1][1][1]-ends[1][0][1])*v];
    return [a[0]+(b[0]-a[0])*u,a[1]+(b[1]-a[1])*u,z];
  };
  const onWalls=(t:RoofTri):RoofTri=>{
    const p=t.p.map(at) as RoofTri['p'],a=p[1].map((v,i)=>v-p[0][i]),b=p[2].map((v,i)=>v-p[0][i]),n:V3=[a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]],l=Math.hypot(...n);
    return {...t,p,n:n.map(v=>v/l) as V3};
  };
  // A dormer drawn again further back (dormersInside) goes through the same warp as the roof it stands on.
  const marks=new Map<DormerMark,DormerMark>();
  const markOf=(m:DormerMark):DormerMark=>{let w=marks.get(m);if(!w)marks.set(m,w={...m,back:by=>m.back(by).map(onWalls)});return w;};
  return triangles.map(t=>t.dormer?{...onWalls(t),dormer:markOf(t.dormer)}:onWalls(t));
}

/**
 * The whole roof of a building in the mesh frame: `outer` is its outer ring in
 * lng/lat, `origin` and `kx` (metres per degree of longitude there) the mesh
 * frame. A plan's pieces and turret live in the footprint frame of
 * `localOuterRing` (metres about the ring's first vertex) and are carried over.
 */
export function roofTrianglesForOutline(outer: readonly number[][], origin: { lng: number; lat: number }, plan: RoofPlan, h0: number, dims: RoofDims, kx: number, facing?: StreetFacing): RoofTri[] {
  return outlineRoof(outer, origin, plan, h0, dims, kx, facing, true);
}

/** The roof as its plan draws it, without the measured cut at the walls (audits: how far would it hang). */
export function roofTrianglesForOutlineUncut(outer: readonly number[][], origin: { lng: number; lat: number }, plan: RoofPlan, h0: number, dims: RoofDims, kx: number, facing?: StreetFacing): RoofTri[] {
  return outlineRoof(outer, origin, { ...plan, clipToOutline: false }, h0, dims, kx, facing, false);
}

/** Lane S3 (#315): no roof stands more than this far past its walls, seen from above; the generated eave is 0.3 m. */
export const ROOF_OUTLINE_HANG_M = 0.6;

/** The farthest any vertex of `tris` stands outside `ring` (mesh metres), from above; 0 when all stand over it. */
export function trianglesHangM(tris: readonly RoofTri[], ring: readonly Vec2[]): number {
  let hang = 0;
  for (const t of tris) if (!zeroArea(t)) hang = Math.max(hang, pointsHangM(t.p, ring));
  return hang;
}


/** The farthest any of `points` (x, y first) stands outside `ring`, metres; 0 when all stand over it. */
export function pointsHangM(points: readonly (readonly number[])[], ring: readonly Vec2[]): number {
  let hang = 0;
  for (const q of points) if (!pointInOutline(q[0], q[1], ring)) hang = Math.max(hang, outlineDistance(q[0], q[1], ring));
  return hang;
}

function outlineRoof(outer: readonly number[][], origin: { lng: number; lat: number }, plan: RoofPlan, h0: number, dims: RoofDims, kx: number, facing: StreetFacing | undefined, measuredCut: boolean): RoofTri[] {
  if (outer.length < 4) return [];
  if(plan.repeatedTerrace)return repeatedTerraceRoofTriangles(outer,origin,plan.repeatedTerrace,h0,plan.riseM,dims,kx);
  const toMesh = ([lng, lat]: readonly number[]): Vec2 => [(lng - origin.lng) * kx, (lat - origin.lat) * M_PER_DEG_LAT];
  const mesh = outer.map(toMesh);
  if (plan.perimeterInsetM !== undefined) {
    const ring = openRing(mesh), inner = insetRing(ring, plan.perimeterInsetM);
    if (!inner) return [];
    const s = new RoofSink({ cx: 0, cy: 0, ux: 1, uy: 0, len: 1, wid: 1, coverage: 1, maxDev: 0 }, h0, dims);
    for (let i = 0; i < ring.length; i++) {
      const j = (i + 1) % ring.length;
      s.slopePoly([[...ring[i], 0], [...ring[j], 0], [...inner[j], plan.riseM], [...inner[i], plan.riseM]], [0, 0, 1]);
    }
    s.slopePoly(inner.map(([x, y]) => [x, y, plan.riseM]), [0, 0, 1]);
    return s.out;
  }
  // `?roofEdge=1` (roofs/roofEdge.ts, feedback 8022e3): the parapet's coping band dark; off, the plan's trim colour.
  if (plan.kind === 'parapet') return parapetTriangles(mesh, h0, plan.parapetM ?? plan.riseM, dims, parapetCopingHex(plan.trimHex ?? TRIM_WHITE));
  if (!plan.pieces) { const rect = fitRect(mesh); return rect ? roofTriangles(rect, withStreetEnds(plan, rect, facing), h0, dims) : []; }
  const { at, mapRect, sx } = footprintToMesh(outer, mesh, kx);
  const out: RoofTri[] = [];
  // The admitted exact frontage owns its street crown. Inscribed roof ends
  // behind it are plain closures, never a second shaped crown in the sky.
  const ends: { rect: Rect; plan: RoofPlan }[] = [];
  let lid = false;
  // The crown of a saddle seated on its front stands before the wall by design: the cut would leave crumbs of its carving.
  const crown: RoofTri[] = [];
  const pieces = meshPieces(plan, plan.pieces, mapRect, facing, mesh), several = pieces.length > 1 ? mesh : undefined;
  for (const piece of pieces) {
    const rect=piece.rect;
    // House rows: the row roof's box is drawn inside the walls (a box skewed to a front stood past it and the cut closed it
    // in wall colour, a brick wedge over the cornice); the lid at the eaves closes the strip between box and walls.
    if (piece.plan.rowDormers) {
      const box = rowRoofBox(mesh, facing, piece.plan.rowFrontM, !!piece.plan.buurtKit), inside = box ? rowBoxDepth(box, mesh) : boxInside(piece.rect, mesh);
      const turned = rowBoxOnFront(mesh, box ?? inside, piece.plan.rowFrontN, !!box);
      if (turned) { const tp = { ...piece.plan, streetEnds: [false, true] as [boolean, boolean] }; ends.push({ rect: turned, plan: tp }); out.push(...roofTriangles(turned, tp, h0, dims)); continue; }
      const rp = withStreetEnds(piece.plan, inside, facing, several);
      let tris = roofTriangles(inside, rp, h0, dims);
      // A stated dormer standing outside the walls (a front stepped back behind a part that stands forward, Herengracht 51:
      // the box's end is the forward part's) would be cut away at the walls: it stands back by its overhang instead.
      const keep = insetRing(openRing(mesh), -0.05) ?? openRing(mesh), hang = trianglesHangM(tris.filter(t => t.dormer?.stated), keep);
      if (hang > ROOF_PART_HANG_M) tris = roofTriangles(inside, { ...rp, rowDormerBackM: +(hang + 0.2).toFixed(2) }, h0, dims);
      // A row roof cut at its walls loses its ledge like any other: without its box here it got no board back.
      ends.push({ rect: inside, plan: rp }); out.push(...tris); continue;
    }
    // Round 18 (lane R): a gabled kit record's crown faces its kit's street front: a box fitted across it is rebuilt on
    // the front normal (rowBoxOnFront), its +u end the street.
    const kitTurn = piece.plan.rowCrown && piece.plan.buurtKit && piece.plan.rowFrontN ? rowBoxOnFront(mesh, rect, piece.plan.rowFrontN, true) : null;
    if (kitTurn) { out.push(...roofTriangles(kitTurn, { ...piece.plan, streetEnds: [false, true] }, h0, dims)); continue; }
    const innerPlan = plan.sourceCrownFront ? {...piece.plan, kind: piece.plan.kind === 'gable' ? 'pitched' as const : piece.plan.kind, accents:false, sourceCrownFront:undefined} : withStreetEnds(piece.plan, rect, facing, several);
    if (piece.lid) lid = true;
    const triangles=roofTriangles(rect,innerPlan,h0,dims);
    const seated=!plan.sourceCrownFront&&['gable','pitched','halfHipped','mansard'].includes(piece.plan.kind)?gablePieceOnNativeWalls(triangles,rect,mesh,piece.plan,piece.corners):triangles;
    ends.push({rect,plan:piece.corners?{...innerPlan,streetEnds:[!!innerPlan.streetEnds?.[0],false]}:innerPlan});
    if(!piece.corners){out.push(...seated);continue;}
    const behind=(p:V3)=>rect.len/2-(p[0]-rect.cx)*rect.ux-(p[1]-rect.cy)*rect.uy;
    for(const t of seated)(t.part!=='slope'&&!t.dormer&&t.p.every(p=>behind(p)<0.6)?crown:out).push(t);
  }
  if(plan.sourceCrownFront) {
    const clipped=sourceRoofWithinOutline(out,mesh,h0,dims);out.length=0;out.push(...clipped);
    const front=plan.sourceCrownFront,a=at(...front.start),b=at(...front.end),width=Math.hypot(b[0]-a[0],b[1]-a[1]);
    const nx=front.normal[0]*sx,ny=front.normal[1],nl=Math.hypot(nx,ny),ux=nx/nl,uy=ny/nl;
    const rect:Rect={cx:(a[0]+b[0])/2-ux*.16,cy:(a[1]+b[1])/2-uy*.16,ux,uy,len:.32,wid:width,coverage:1,maxDev:0};
    const sink=new RoofSink(rect,h0,dims),prof=gableProfile(front.shape,width,plan.riseM),f=.16;
    gableSlab(sink,prof,1,.32,plan.accents?'trim':'plate',plan.trimHex);
    if(plan.accents) {
      if(front.shape==='cornice') {
        // Observed fronts need a readable ledge, not the stock deep cornice's
        // broad white belt. Keep the same top/envelope and closed masonry slab;
        // these display proportions apply only to an admitted source frontage.
        const top=corniceHeight(plan.riseM),trim=plan.trimHex??TRIM_WHITE,half=width/2;
        sink.box(f,f+.18,-half-.05,half+.05,top-.20,top+.05,'trim',trim);
        const band=(v0:number,v1:number,z0:number,z1:number)=>sink.quad(
          [f+.012,v0,z0],[f+.012,v1,z0],[f+.012,v1,z1],[f+.012,v0,z1],
          [0,0],[0,0],[0,0],[0,0],'decal',[1,0,0],trim);
        band(-half,half,top-.34,top-.24);
      } else gableAccents(sink,{shape:front.shape,prof,f,e:1,W:width,R:plan.riseM,trimHex:plan.trimHex??TRIM_WHITE,shutterHex:'',shutters:false,claws:front.shape==='raisedNeck'?clawArcs(width,plan.riseM):undefined,crownBase:crownBaseOf(front.shape,width,plan.riseM)});
      if(plan.carving)carveGable(sink,{shape:front.shape,prof,f,e:1,hex:plan.trimHex??TRIM_WHITE,kind:plan.carving});
    }
    const top=Math.max(...sink.out.flatMap(t=>t.p.map(p=>p[2]-h0)));
    // Cornices sit below the hidden rear ridge; raised silhouettes own the full envelope.
    const envelope=front.shape==='cornice'?Math.min(plan.riseM,corniceHeight(plan.riseM)+.05):plan.riseM;
    const scale=envelope/top;
    out.push(...sink.out.map(t=>{const nz=t.n[2]/scale,l=Math.hypot(t.n[0],t.n[1],nz);return {...t,p:t.p.map(([x,y,z])=>[x,y,h0+(z-h0)*scale]) as RoofTri['p'],n:[t.n[0]/l,t.n[1]/l,nz/l] as V3,sourceCrownShape:front.shape,sourceCrownPairedOculi:front.pairedOculi};}));
  }
  // A plan that was not marked for the cut but still stands past its walls (a gable box or a measured monument gable
  // over a notched or skewed block: 4.2 m over the street at the Leidsegracht, lane S3) takes the same cut. Roofs within
  // ROOF_OUTLINE_HANG_M are untouched, byte for byte.
  // A buurt kit's erkers stand in front of the wall by design: they are kept out of the hang test and the cut.
  const erkers = plan.buurtKit ? out.filter(t => t.kit) : [];
  if (erkers.length) { const roof = out.filter(t => !t.kit); out.length = 0; out.push(...roof); }
  const cut = plan.clipToOutline || (measuredCut && ends.some(e => e.plan.clipToOutline)) || (measuredCut && !plan.sourceCrownFront && trianglesHangM(out, openRing(mesh)) > ROOF_OUTLINE_HANG_M);
  if (cut && !plan.sourceCrownFront) {
    // Cut the fitted box at the walls, so every eave stands on a wall top and the cut faces are closed. Fascia boards and
    // end plates that stood on the old box edge outside the walls are dropped; those on the walls stay (0.05 m of slack).
    const wallRing = openRing(mesh), keepRing = insetRing(wallRing, -0.05) ?? wallRing, dormerRing = insetRing(wallRing, DORMER_WALL_M) ?? wallRing;
    const standing = dormersInside(out, p => pointsHangM(p, keepRing), p => pointsHangM(p, dormerRing));
    const clipped = sourceRoofWithinOutline(standing, wallRing, h0, dims, keepRing);
    const finished = cutTrimOn() && ends.length ? trimCutRoof(standing, clipped, wallRing, ends, h0, dims, [...erkers, ...crown]) : clipped;
    roofCutProbe.sink?.(plan, out, finished);
    out.length = 0; out.push(...finished);
  }
  out.push(...erkers, ...crown);
  // The wing a front's saddle passes by: flat at the eaves, under the saddle as well.
  if (lid && !plan.keepLid) {
    const ring = openRing(mesh), s = new RoofSink({ cx: 0, cy: 0, ux: 1, uy: 0, len: 1, wid: 1, coverage: 1, maxDev: 0 }, h0, dims), cut = earcut(ring.flat());
    for (let i = 0; i < cut.length; i += 3) s.slopePoly([cut[i], cut[i + 1], cut[i + 2]].map(k => [ring[k][0], ring[k][1], 0] as V3), [0, 0, 1]);
    out.push(...s.out);
  }
  if (plan.turret) {
    const main = mapRect(plan.pieces[0].rect), [tx, ty] = at(plan.turret.x, plan.turret.y);
    const s = new RoofSink(main, h0, dims), du = tx - main.cx, dv = ty - main.cy;
    buildTurret(s, du * main.ux + dv * main.uy, -du * main.uy + dv * main.ux, plan.turret.r, plan.riseM, plan.trimHex ?? TRIM_WHITE);
    out.push(...s.out);
  }
  return out;
}
void outlineBand;

/** A plan made on the filed outline, for a building drawn with another outline of the same walls (drawnOutline): its pieces
 *  and turret are metres about the ring's first vertex, and a straightened front can lose that vertex. Without this the
 *  roof stands beside the house and is cut away at the walls (Prinsengracht 126). */
export function planOnOutline(plan: RoofPlan, filed: readonly number[] | undefined, drawn: readonly number[] | undefined): RoofPlan {
  if (!filed || !drawn || filed[0] === drawn[0] && filed[1] === drawn[1]) return plan;
  const dx = (filed[0] - drawn[0]) * 111_320 * Math.cos(filed[1] * Math.PI / 180), dy = (filed[1] - drawn[1]) * M_PER_DEG_LAT;
  const moved = (p: readonly number[]): Vec2 => [p[0] + dx, p[1] + dy], front = plan.sourceCrownFront;
  return { ...plan,
    ...(plan.pieces ? { pieces: plan.pieces.map(pc => ({ ...pc, rect: { ...pc.rect, cx: pc.rect.cx + dx, cy: pc.rect.cy + dy } })) } : {}),
    ...(plan.turret ? { turret: { ...plan.turret, x: plan.turret.x + dx, y: plan.turret.y + dy } } : {}),
    ...(front ? { sourceCrownFront: { ...front, start: moved(front.start), end: moved(front.end) } } : {}) };
}

/** The footprint frame (`localOuterRing`, metres about the ring's first vertex) carried into the mesh frame. */
function footprintToMesh(outer: readonly number[][], mesh: readonly Vec2[], kx: number): { at: (x: number, y: number) => Vec2; mapRect: (r: Rect) => Rect; sx: number } {
  const lat0 = outer[0][1], sx = kx / (111_320 * Math.cos(lat0 * Math.PI / 180)), [x0, y0] = mesh[0];
  const at = (x: number, y: number): Vec2 => [x0 + x * sx, y0 + y];
  const mapRect = (r: Rect): Rect => {
    const [cx, cy] = at(r.cx, r.cy), ax = r.ux * sx, ay = r.uy, al = Math.hypot(ax, ay), bl = Math.hypot(r.uy * sx, r.ux);
    return { ...r, cx, cy, ux: ax / al, uy: ay / al, len: r.len * al, wid: r.wid * bl };
  };
  return { at, mapRect, sx };
}

/**
 * The generated gable pieces of a roof in the mesh frame, with the street ends `roofTrianglesForOutline` gives them
 * (audits and tests read which ends carry a crown). Empty for plans with no generated gable piece: an admitted source
 * frontage (its crown is its own front), a repeated terrace, a perimeter deck or a parapet.
 */
export function gablePiecesForOutline(outer: readonly number[][], origin: { lng: number; lat: number }, plan: RoofPlan, kx: number, facing?: StreetFacing): Array<{ rect: Rect; plan: RoofPlan }> {
  if (outer.length < 4 || plan.repeatedTerrace || plan.perimeterInsetM !== undefined || plan.kind === 'parapet' || plan.sourceCrownFront) return [];
  const mesh = outer.map(([lng, lat]): Vec2 => [(lng - origin.lng) * kx, (lat - origin.lat) * M_PER_DEG_LAT]);
  if (!plan.pieces) { const rect = fitRect(mesh); return rect && plan.kind === 'gable' ? [{ rect, plan: withStreetEnds(plan, rect, facing) }] : []; }
  const { mapRect } = footprintToMesh(outer, mesh, kx);
  return meshPieces(plan, plan.pieces, mapRect, facing, mesh).filter(piece => piece.plan.kind === 'gable').map(({ rect, plan: p }, _, all) => ({ rect, plan: withStreetEnds(p, rect, facing, all.length > 1 ? mesh : undefined) }));
}

/** Every roof piece of a plan in the mesh frame, as `roofTrianglesForOutline` builds them (audits read ridge directions). */
export function roofPiecesForOutline(outer: readonly number[][], origin: { lng: number; lat: number }, plan: RoofPlan, kx: number, facing?: StreetFacing): Array<{ rect: Rect; plan: RoofPlan }> {
  if (outer.length < 4 || plan.repeatedTerrace || plan.perimeterInsetM !== undefined || plan.kind === 'parapet') return [];
  const mesh = outer.map(([lng, lat]): Vec2 => [(lng - origin.lng) * kx, (lat - origin.lat) * M_PER_DEG_LAT]);
  if (!plan.pieces) { const rect = fitRect(mesh); return rect ? [{ rect, plan: withStreetEnds(plan, rect, facing) }] : []; }
  const { mapRect } = footprintToMesh(outer, mesh, kx);
  return meshPieces(plan, plan.pieces, mapRect, facing, mesh).map(({ rect, plan: p }, _, all) => ({ rect, plan: withStreetEnds(p, rect, facing, all.length > 1 ? mesh : undefined) }));
}

/** A plan's pieces, each in the mesh frame, with a `streetRidge` saddle turned across its street front (streetRidge.ts).
 *  Only a single-piece roof turns (an inscribed wing's ends are interior walls); no `facing`, nothing turns. */
function meshPieces(plan: RoofPlan, pieces: NonNullable<RoofPlan['pieces']>, mapRect: (r: Rect) => Rect, facing: StreetFacing | undefined, mesh: readonly Vec2[]): RoofPiece[] {
  const own = ownPieces(plan, pieces, mapRect, facing), whole = onStreetFront(plan, own, mesh, facing) ?? own;
  if (!facing || plan.sourceCrownFront) return whole;
  return whole.length === 1 ? [seatOnFront(whole[0], mesh, facing)] : whole.map(piece => corniceOnStreet(piece, mesh, facing));
}

/** A piece of a roof in the mesh frame; `corners`: the walls its two ends are fitted to ([back, front], roofs/frontSaddle.ts); `lid`: it leaves a wing uncovered. */
interface RoofPiece { rect: Rect; plan: RoofPlan; corners?: [[Vec2, Vec2], [Vec2, Vec2]]; lid?: boolean }

const asCornice = (plan: RoofPlan): RoofPlan => ({ ...plan, kind: 'gable', gable: 'cornice', dormers: false });

/**
 * A house's one saddle whose ridge runs to its street front: its end stands on the middle of that front, and an undescribed
 * one wears a cornice there (it showed a bare brick point: Beursstraat, note 3b59f783). A corner house whose ridge runs along
 * its longer street keeps the brick point on the side street.
 */
function seatOnFront(piece: RoofPiece, mesh: readonly Vec2[], facing: StreetFacing): RoofPiece {
  const { rect, plan } = piece, bare = !!plan.undescribed && (plan.kind === 'pitched' || plan.kind === 'mansard');
  if ((plan.kind !== 'gable' && !bare) || plan.rowCrown || plan.rowDormers || plan.buurtKit) return piece;
  // A house between two streets: the front its box misses, when nothing says which front the gable belongs to. A pointed gable
  // shows at both ends, and stands square on the narrower front.
  const { ahead: walls, besideM } = streetWalls(mesh, rect, facing), pointed = !bare && plan.gable === 'plain', missed = (bare || plan.undescribed || pointed ? walls : []).filter(w => !seatedOn(rect, w) && walls.some(o => o.end !== w.end));
  const ahead = missed[pointed ? missed.length - 1 : 0] ?? walls[0];
  if (!ahead || (bare && (ahead.len > TURN_MAX_FRONT_M || (besideM > ahead.len && (rect.wid > 8.5 || rect.len < 1.25 * rect.wid))))) return piece;
  if (!seatedOn(rect, ahead)) {
    const on = saddleOnWall(mesh, ahead);
    if (on) return { rect: on.rect, corners: on.corners as RoofPiece['corners'], lid: on.lid, plan: { ...(bare ? asCornice(plan) : plan), gableEnds: [true, true], streetEnds: [false, true], clipToOutline: true } };
    if (bare) return piece;
  }
  if (!bare) return piece;
  const gableEnds = exteriorGableEnds(rect, mesh), front = ahead.end < 0 ? 0 : 1;
  gableEnds[front] = true;
  return { rect, plan: { ...asCornice(plan), gableEnds, streetEnds: [front === 0, front === 1] } };
}

/** The same for one saddle of several, on its own box. */
function corniceOnStreet(piece: RoofPiece, mesh: readonly Vec2[], facing: StreetFacing): RoofPiece {
  const { rect, plan } = piece, sees = (r: Rect) => gableEndWalls(r).some(w => facing(w) < Infinity);
  if (!plan.undescribed || (plan.kind !== 'pitched' && plan.kind !== 'mansard') || rect.wid > TURN_MAX_FRONT_M || !sees(rect)) return piece;
  if ((rect.wid > 8.5 || rect.len < 1.25 * rect.wid) && sees(turnRect(rect))) return piece;
  const cornice = { rect, plan: { ...asCornice(plan), gableEnds: exteriorGableEnds(rect, mesh) } };
  return showsCrown(cornice, facing) ? cornice : piece;
}

/** The end of a piece where its crown stands: on an outside wall and on the street. */
const showsCrown = ({ rect, plan }: { rect: Rect; plan: RoofPlan }, facing: StreetFacing): boolean => {
  const { gableEnds, streetEnds } = withStreetEnds(plan, rect, facing);
  return plan.kind === 'gable' && [0, 1].some(i => gableEnds?.[i] !== false && streetEnds?.[i] !== false);
};
/**
 * A described gable on a house that is no neat rectangle: the pieces inscribed in its plan can have their only outside end
 * at the back, and the street front was left without its gable (515 houses of the centre, 2026-12-26). The box round the
 * whole house carries it instead, cut at the walls. Null: the pieces show it, or no end of that box sees a street either.
 */
function onStreetFront(plan: RoofPlan, own: ReadonlyArray<{ rect: Rect; plan: RoofPlan }>, mesh: readonly Vec2[], facing: StreetFacing | undefined): Array<{ rect: Rect; plan: RoofPlan }> | null {
  if (!plan.named || !facing || plan.kind !== 'gable' || plan.sourceCrownFront || plan.rowCrown || plan.rowDormers || own.some(p => showsCrown(p, facing))) return null;
  const box = fitRect(openRing(mesh), 40);
  if (!box || box.coverage < 0.5 || !gableEndWalls(box).some(w => facing(w) < Infinity)) return null;
  const { pieces: _pieces, gableEnds: _ends, ridgeDeg: _ridge, ...whole } = plan;
  return [{ rect: { ...box, coverage: 1, maxDev: 0 }, plan: { ...whole, clipToOutline: true } }];
}
function ownPieces(plan: RoofPlan, pieces: NonNullable<RoofPlan['pieces']>, mapRect: (r: Rect) => Rect, facing: StreetFacing | undefined): Array<{ rect: Rect; plan: RoofPlan }> {
  return pieces.flatMap(piece => {
    const rect = mapRect(piece.rect);
    // A measured ridge is never street-turned. Where its ends meet no street but a long side does, the ridge runs along
    // the street and the ornamental end crown (a gable front) has no street end to stand on: a plain pitched roof.
    if (piece.plan.ridgeDeg !== undefined) {
      const sees = (r: Rect) => !!facing && gableEndWalls(r).some(w => facing(w) < Infinity);
      return (turnRidgeToAxis(rect, piece.plan, piece.plan.ridgeDeg) ?? [{ rect, plan: piece.plan }]).map(b => {
        const alongStreet = b.plan.kind === 'gable' && !!facing && !sees(b.rect) && sees(turnRect(b.rect));
        return alongStreet ? { rect: b.rect, plan: { ...b.plan, kind: 'pitched' as const, shutters: undefined, shutterHex: undefined } } : b;
      });
    }
    // House rows: the row roof's street wall is a u-end (its dormers stand there), whichever side of the box it is.
    if (piece.plan.rowDormers) return [{ rect: rowRoofFacing(rect, facing), plan: piece.plan }];
    const turned = facing && pieces.length === 1 && !plan.keepLid && !plan.sourceCrownFront ? turnRidgeToStreet(rect, piece.plan, facing) : null;
    return turned ?? [{ rect, plan: piece.plan }];
  });
}

/**
 * House rows: the roof box squared to the street front. The outline edge that sees a street (the nearest, at least 2 m
 * long; else the nearest within the fallback reach) is the +u end, the box spans the outline's extent along and across
 * it. A box fitted to the whole plan stood skewed to a front a few degrees off square, and its mansard foot ran
 * across the cornice (a brick wedge over Kinkerstraat 104-100). No street known: null (the fitted box).
 */
function rowRoofBox(ring: readonly Vec2[], facing: StreetFacing | undefined, frontM?: number, kitFront = false): Rect | null {
  if (!facing) return null;
  const pts = openRing(ring), ccw = signedArea(pts) > 0;
  let walls: Array<{ n: Vec2; d: number }> = [];
  for (const pass of [false, true]) {
    for (let i = 0; i < pts.length; i++) {
      const [x0, y0] = pts[i], [x1, y1] = pts[(i + 1) % pts.length], len = Math.hypot(x1 - x0, y1 - y0);
      if (len < 2) continue;
      const nx = (ccw ? y1 - y0 : y0 - y1) / len, ny = (ccw ? x0 - x1 : x1 - x0) / len;
      const d = facing({ x0, y0, x1, y1, nx, ny, len }, pass);
      if (d < Infinity) walls.push({ n: [nx, ny], d });
    }
    if (walls.length) break;
  }
  if (!walls.length) return null;
  walls = walls.sort((a, b) => a.d - b.d);
  const box = ([ux, uy]: Vec2): Rect => {
    const along = pts.map(([x, y]) => x * ux + y * uy), across = pts.map(([x, y]) => -x * uy + y * ux);
    const a0 = Math.min(...along), a1 = Math.max(...along);
    // The width is the street front's, party wall to party wall: the outline's points within ROW_FRONT_BAND_M of the front
    // (a plot that narrows or widens behind it no longer insets the roof and notches the row line, Kinkerstraat 104/98/96).
    const front = across.filter((_, i) => along[i] >= a1 - ROW_FRONT_BAND_M);
    const b0 = Math.min(...front), b1 = Math.max(...front);
    const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
    return { cx: ca * ux - cb * uy, cy: ca * uy + cb * ux, ux, uy, len: a1 - a0, wid: b1 - b0, coverage: 1, maxDev: 0 };
  };
  const nearest = box(walls[0].n);
  // A corner member: the side street can stand nearer than the row's own (Kinkerstraat 110: its side wall 6.9 m from the
  // cross street, its 5.2 m front 8.0 m from Kinkerstraat), and a box faced on it ran the mansard across the plot, a
  // pyramid over a 5 m front. The member's stated front width picks the wall when the nearest one does not match it.
  // A buurt kit member states its front line exactly (the straightened outline's own edge), so its width is matched
  // tightly: Patroclosstraat 133916's 8.0 m side wall stood within the loose tolerance of its 9.01 m front.
  const off = (r: Rect) => Math.abs(r.wid - frontM!), tol = (m: number) => kitFront ? ROW_FRONT_MATCH.kitM : Math.max(ROW_FRONT_MATCH.m, ROW_FRONT_MATCH.share * m);
  if (!frontM || off(nearest) <= tol(frontM)) return nearest;
  const matched = walls.slice(1).map(w => box(w.n)).filter(r => off(r) <= tol(frontM)).sort((a, b) => off(a) - off(b))[0];
  return matched ?? nearest;
}

/** The row box squared to a kit's street normal `n` when the chosen box does not face it (round 15): the facing box's +u
 *  end is its street (`faced`), a fitted box's either end; more than ROW_FRONT_TURN_DEG off, the box is rebuilt on `n`
 *  (+u the street end) as rowRoofBox builds it, then shortened from the back. Facing it: null (the box as chosen). */
function rowBoxOnFront(ring: readonly Vec2[], chosen: Rect, n: Vec2 | undefined, faced: boolean): Rect | null {
  if (!n || !faced) return null;
  if (chosen.ux * n[0] + chosen.uy * n[1] >= Math.cos(ROW_FRONT_TURN_DEG * Math.PI / 180)) return null;
  const pts = openRing(ring), [ux, uy] = n;
  const along = pts.map(([x, y]) => x * ux + y * uy), across = pts.map(([x, y]) => -x * uy + y * ux);
  const a0 = Math.min(...along), a1 = Math.max(...along);
  const front = across.filter((_, i) => along[i] >= a1 - ROW_FRONT_BAND_M), b0 = Math.min(...front), b1 = Math.max(...front);
  const ca = (a0 + a1) / 2, cb = (b0 + b1) / 2;
  return rowBoxDepth({ cx: ca * ux - cb * uy, cy: ca * uy + cb * ux, ux, uy, len: a1 - a0, wid: b1 - b0, coverage: 1, maxDev: 0 }, ring);
}
const ROW_FRONT_TURN_DEG = 45;

/** How far a row roof box's front width may stand from the member's stated front before another street wall is tried. */
const ROW_FRONT_MATCH = { m: 1.5, share: 0.3, kitM: 0.5 } as const;

/** How deep behind the street front the outline's points set a row roof's width (m). */
const ROW_FRONT_BAND_M = 1.5;
/** House rows: a row roof keeps the front's width and is shortened from the back only, until the back's centre and
 *  middle stand inside the outline; its party-wall sides may overhang a skewed plot (the neighbour's roof meets it). */
function rowBoxDepth(rect: Rect, ring: readonly Vec2[]): Rect {
  const pts = openRing(ring);
  for (let i = 0; i <= 80; i++) {
    const len = Math.max(1, rect.len - 0.1 * i), shift = (rect.len - len) / 2, cx = rect.cx + rect.ux * shift, cy = rect.cy + rect.uy * shift;
    const back = (f: number) => pointInOutline(cx - rect.ux * (len / 2 - 0.05) * f, cy - rect.uy * (len / 2 - 0.05) * f, pts);
    if (back(1) && back(0.5)) return { ...rect, len, cx, cy };
  }
  return rect;
}

/** House rows: the box shrunk until its corners stand inside the outline: its depth first (0.1 m steps, at most 3 m; a
 *  skewed front), then its width, so row mansards keep the front's width and meet their neighbours'. `front`: the +u
 *  end (the street front of rowRoofBox) stays where it is and the box shortens from the back. */
function boxInside(rect: Rect, ring: readonly Vec2[], front = false): Rect {
  const pts = openRing(ring);
  const inside = (r: Rect) => {
    const hl = r.len / 2 - 0.03, hw = r.wid / 2 - 0.03, vx = -r.uy, vy = r.ux;
    return [[-1, -1], [1, -1], [1, 1], [-1, 1]].every(([a, b]) => pointInOutline(r.cx + a * hl * r.ux + b * hw * vx, r.cy + a * hl * r.uy + b * hw * vy, pts));
  };
  const sized = (dl: number, dw: number): Rect => {
    const len = Math.max(1, rect.len - dl), shift = front ? (rect.len - len) / 2 : 0;
    return { ...rect, len, wid: Math.max(1, rect.wid - dw), cx: rect.cx + rect.ux * shift, cy: rect.cy + rect.uy * shift };
  };
  for (let i = 0; i <= 30; i++) { const r = sized(0.1 * i, 0); if (inside(r)) return r; }
  for (let j = 1; j <= 20; j++) for (let i = 0; i <= 30; i += 5) { const r = sized(0.1 * i, 0.1 * j); if (inside(r)) return r; }
  return rect;
}

/** House rows: the box turned so that the wall nearest a street is one of its u-ends (no facing: as fitted). */
function rowRoofFacing(rect: Rect, facing: StreetFacing | undefined): Rect {
  if (!facing) return rect;
  const near = (r: Rect) => Math.min(...gableEndWalls(r).map(w => facing(w)), ...gableEndWalls(r).map(w => facing(w, true) + 1e3));
  const turned = turnRect(rect);
  return near(turned) < near(rect) ? turned : rect;
}

/** A crowned gable piece learns which of its ends face a street; every other plan is returned as is (same object). */
function withStreetEnds(plan: RoofPlan, rect: Rect, facing: StreetFacing | undefined, /** the walls, for one of several saddles */ mesh?: readonly Vec2[]): RoofPlan {
  if (!facing || (plan.kind !== 'gable' && !plan.rowDormers) || plan.streetEnds) return plan;
  const streetEnds = streetGableEnds(rect, facing);
  if (!streetEnds) return plan;
  const secondFront = plan.kind === 'gable' && !plan.rowDormers && !plan.buurtKit ? secondStreetFront(rect, facing) : undefined;
  // Several saddles behind one wide wall: no wall of its own under this end, so the cut at the walls would leave it bare (0363100012175917).
  const bare = secondFront && mesh && !frontChord(openRing(mesh), rect, secondFront[0] ? -1 : 1);
  return secondFront && !bare ? { ...plan, streetEnds, secondFront } : { ...plan, streetEnds };
}

type GeoFeature = { type: 'Feature'; properties: Record<string, unknown>; geometry: unknown };
const M_PER_DEG_LAT = 110_540;

/** The outer ring of a feature's first polygon in metres around its first vertex. */
export function localOuterRing(geometry: unknown): Vec2[] | null {
  const g = geometry as { type?: string; coordinates?: any } | null;
  const polygon = g?.type === 'Polygon' ? g.coordinates : g?.type === 'MultiPolygon' && g.coordinates.length === 1 ? g.coordinates[0] : null;
  const ring = polygon?.[0] as number[][] | undefined;
  if (!ring || ring.length < 4) return null;
  const [lng0, lat0] = ring[0], kx = 111_320 * Math.cos(lat0 * Math.PI / 180);
  return ring.map(([lng, lat]) => [(lng - lng0) * kx, (lat - lat0) * M_PER_DEG_LAT] as Vec2);
}

/** The roof plan for a decorated feature (needs `facadeStyle`), or null. */
export function roofPlanForFeature(feature: GeoFeature): RoofPlan | null {
  const p = feature.properties;
  const ring = localOuterRing(feature.geometry);
  if (!ring) return null;
  const height = Number(p.height), minHeight = Number(p.minHeight) || 0;
  if (!Number.isFinite(height)) return null;
  const tag = typeof p.roofShapeTag === 'string' ? p.roofShapeTag : typeof p.roofShape === 'string' && !p.roofPlanned ? p.roofShape : undefined;
  const year = p.constructionYear === null || p.constructionYear === undefined ? null : Number(p.constructionYear);
  const measured = typeof p.monumentGable === 'string' && (GABLE_SHAPES as readonly string[]).includes(p.monumentGable) ? p.monumentGable as GableShape : null;
  // Design units (`?designUnits=1`): a segment member's dice are its segment's (designUnits/drawProps.ts); a post-war
  // terrace member's (`?terraceRows=1`, terraceRows.ts) its row's; absent: the pand id.
  // One design per run (`?runDesign=1`, look/runDesign.ts): an undescribed run member's roof kind and rise are its run's
  // (last in the chain: a terrace row or design unit keeps its own seed); its gables and turret stay its own (`own`).
  const runSeed = terraceSeedOf(p) || p.designUnit ? null : runDesignOf(p, feature.geometry)?.run ?? null;
  // The saddle the laser measured outranks every draw (decorateRoof stamps `roofSaddleDrawn` where it applies).
  const saddle = p.roofSaddleDrawn ? saddleOf(p.roofSaddle) : null;
  if (saddle) return measuredSaddlePlan(terraceSeedOf(p) ?? runSeed ?? seedIdOf(p), saddle, ring, Number(p.roofRidgeDeg), Number.isFinite(year) ? year : null);
  const plan = planBuildingRoof(terraceSeedOf(p) ?? runSeed ?? seedIdOf(p), String(p.facadeStyle ?? ''), height, minHeight, ring, tag && honouredRoofTag(tag) ? tag : undefined, Number.isFinite(year) ? year : null, measured, Number.isFinite(Number(p.roofRidgeDeg)) && p.roofRidgeDeg !== null && p.roofRidgeDeg !== '' ? Number(p.roofRidgeDeg) : null, runSeed ? seedIdOf(p) : undefined);
  const g = feature.geometry as { type: string; coordinates: number[][][] | number[][][][] };
  const polygon = g.type === 'Polygon' ? g.coordinates : g.coordinates[0];
  // A perimeter deck must not cover an open courtyard.
  if (plan?.perimeterInsetM !== undefined && polygon.length > 1) return null;
  // House rows (lane R, houseLine/rowFront.ts `rowRoof`): the series' roof storey, never the dice: a slate mansard on
  // the fitted box, cut at the walls, its dormers stated, no chimney, toned by the series.
  const rr = rowRoofOf(p.rowRoof);
  if (rr) {
    const pts = openRing(ring), rect = fitRect(pts, 40);
    if (!rect || !(height - rr.riseM >= 2)) return null;
    const box: Rect = { ...rect, coverage: 1, maxDev: 0 };
    const rowPlan: RoofPlan = { kind: rr.shape === 'hipped' ? 'hipped' : 'mansardHip', gable: 'plain', riseM: rr.riseM, dormers: rr.dormers.length > 0, material: rr.material === 'tile' ? 'tile' : 'slate',
      tone: rr.tone ?? ROW_SLATE_TONE, seed: rr.series, chimney: false, accents: true, trimHex: TRIM_WHITE, rowDormers: rr.dormers, ...(rr.joins ? { rowJoins: rr.joins } : {}), ...(rr.frontM ? { rowFrontM: rr.frontM } : {}), ...(rr.kit ? { buurtKit: rr.kit } : {}), ...(rr.kit && rr.frontN ? { rowFrontN: rr.frontN } : {}) };
    return { ...rowPlan, pieces: [{ rect: box, plan: rowPlan }], keepLid: true };
  }
  // Lane 1 (houseLine/rowFront.ts sets `rowCrown` and the matching height): the measured crown, its saddle inside it,
  // no chimney stub or dice dormers through it.
  if (plan && plan.kind === 'gable' && isRowCrown(p.rowCrown) && Number(p.rowCrownRoofRiseM) > 0) {
    // Round 18 (lane R): a kit record's front parts under its stated gable (rowFront.ts `rowKit`), on the street end.
    const rk = rowKitOf(p.rowKit);
    const crowned = (q: RoofPlan): RoofPlan => ({ ...q, rowCrown: p.rowCrown as RowCrown, riseM: Number(p.rowCrownRoofRiseM), chimney: false, dormers: false, accents: true, trimHex: q.trimHex ?? TRIM_WHITE, shutters: false, ...(rk ? { buurtKit: rk.kit, rowFrontN: rk.frontN } : {}) });
    return { ...crowned(plan), ...(plan.pieces ? { pieces: plan.pieces.map(pc => ({ rect: pc.rect, plan: crowned(pc.plan) })) } : {}) };
  }
  const carving = plan ? carvingOf(p) : undefined;
  if (plan && carving) {
    const carved = (q: RoofPlan): RoofPlan => ({ ...q, carving });
    return { ...carved(plan), ...(plan.pieces ? { pieces: plan.pieces.map(pc => ({ ...pc, plan: carved(pc.plan) })) } : {}) };
  }
  return plan;
}

/** Round 18: a gabled kit record's `rowKit` (houseLine/rowFront.ts), validated; null when absent or malformed. */
export function rowKitOf(v: unknown): { kit: BuurtRoofKit; frontN: Vec2 } | null {
  if (!v || typeof v !== 'object') return null;
  const r = v as { kit?: unknown; frontN?: unknown }, kit = buurtRoofKitOf(r.kit);
  const fn = Array.isArray(r.frontN) && r.frontN.length === 2 && r.frontN.every(Number.isFinite) && Math.abs(Math.hypot(r.frontN[0], r.frontN[1]) - 1) < 0.01 ? [Number(r.frontN[0]), Number(r.frontN[1])] as Vec2 : null;
  return kit && fn && kitDrawsFront(kit) ? { kit, frontN: fn } : null;
}
/** The street end of a roof box whose u axis runs along the front normal `n` (within 45 degrees); null when it does not. */
export function kitEndOf(rect: Pick<Rect, 'ux' | 'uy'>, n: Vec2): -1 | 1 | null {
  const d = rect.ux * n[0] + rect.uy * n[1];
  return Math.abs(d) < Math.SQRT1_2 ? null : d > 0 ? 1 : -1;
}

/** House rows: a feature's `rowRoof` (houseLine/rowFront.ts), validated; null when absent or malformed. */
/** House rows: every row mansard is the one dark slate (look/palette.ts MEASURED_SLATE[1], #606b79): one tone per
 *  series and the same across a row (blind review 2026-11-14: Weteringschans 169016 and 171218 differed). */
export const ROW_SLATE_TONE = 0.5;
export function rowRoofOf(v: unknown): { riseM: number; material: string; series: string; tone?: number; dormers: NonNullable<RoofPlan['rowDormers']>; joins?: NonNullable<RoofPlan['rowJoins']>; frontM?: number; kit?: BuurtRoofKit; frontN?: Vec2; shape?: 'hipped' } | null {
  if (!v || typeof v !== 'object') return null;
  const r = v as { tone?: unknown; riseM?: unknown; material?: unknown; series?: unknown; dormers?: unknown; joins?: { left?: unknown; right?: unknown }; frontM?: unknown; kit?: unknown; frontN?: unknown; shape?: unknown };
  if (!(Number(r.riseM) > 0.5) || typeof r.series !== 'string' || !Array.isArray(r.dormers)) return null;
  const dormers = (r.dormers as Array<{ a?: unknown; kind?: unknown; hoist?: unknown }>).filter(d => Number.isFinite(Number(d.a)) && (ROW_DORMER_DRAW_KINDS as readonly unknown[]).includes(d.kind))
    .map(d => ({ a: Math.max(0.05, Math.min(0.95, Number(d.a))), kind: d.kind as RowDormerKind, ...(d.hoist === true ? { hoist: true } : {}) }));
  const joins = r.joins && typeof r.joins === 'object' ? { ...(r.joins.left === true ? { left: true } : {}), ...(r.joins.right === true ? { right: true } : {}) } : null;
  const kit = r.kit === undefined ? null : buurtRoofKitOf(r.kit);
  const fn = Array.isArray(r.frontN) && r.frontN.length === 2 && r.frontN.every(Number.isFinite) && Math.abs(Math.hypot(r.frontN[0], r.frontN[1]) - 1) < 0.01 ? [Number(r.frontN[0]), Number(r.frontN[1])] as Vec2 : null;
  // Design units: a segment roof's tone (designUnits/draw.ts segmentRoof); absent: the row slate, as before.
  const tone = typeof r.tone === 'number' && r.tone >= 0 && r.tone <= 1 ? r.tone : null;
  return { ...(fn ? { frontN: fn } : {}), ...(tone !== null ? { tone } : {}), riseM: Number(r.riseM), material: typeof r.material === 'string' ? r.material : 'slate', series: r.series, dormers, ...(joins && (joins.left || joins.right) ? { joins } : {}), ...(Number(r.frontM) > 1 ? { frontM: Number(r.frontM) } : {}), ...(kit ? { kit } : {}), ...(r.shape === 'hipped' ? { shape: 'hipped' as const } : {}) };
}

/**
 * The plan `decorateRoof` reads (kind and rise), memoised per footprint geometry and planning inputs.
 * The tile streamer restyles every resident building whenever a decorator input arrives (shopfronts,
 * monument gables, landmark ids: up to four times at the start of a ride), and roof planning was the
 * bulk of each restyle (hundreds of ms per flush, docs/perf-motion-stutter-20261016.md). The plan is a
 * pure function of the ring and these properties, so a geometry seen with the same inputs reuses it.
 */
const decoratedPlans = new WeakMap<object, Map<string, Pick<RoofPlan, 'kind' | 'riseM'> | null>>();
function decoratedRoofPlan(feature: GeoFeature): Pick<RoofPlan, 'kind' | 'riseM'> | null {
  const geometry = feature.geometry;
  if (!geometry || typeof geometry !== 'object') return roofPlanForFeature(feature);
  const p = feature.properties;
  const key = [p.id, p.facadeStyle, p.roofSaddleDrawn, p.height, p.minHeight, p.roofShapeTag, p.roofShape, p.roofPlanned, p.constructionYear, p.monumentGable, p.roofRidgeDeg, p.designUnit ? seedIdOf(p) : terraceSeedOf(p) ?? runDesignOf(p, geometry)?.run ?? undefined].map(v => typeof v === 'string' ? `s${v}` : String(v)).join('|');
  let byKey = decoratedPlans.get(geometry);
  if (!byKey) decoratedPlans.set(geometry, byKey = new Map());
  if (byKey.has(key)) return byKey.get(key)!;
  const plan = roofPlanForFeature(feature);
  const kept = plan ? { kind: plan.kind, riseM: plan.riseM } : null;
  byKey.set(key, kept);
  return kept;
}

/**
 * A post-war terrace member (`?terraceRows=1`, terraceRows.ts) re-planned on its row's seed after the tile decorator
 * planned it on its own id: the row's one roof kind, and the wall lowered to that kind's eaves. A pand the decorator
 * left unplanned (no facade, measured eaves, an unhonoured tag) is left alone.
 */
export function replanTerraceRoof<T extends GeoFeature>(feature: T): T {
  const p = feature.properties;
  if (!p.roofPlanned || !terraceSeedOf(p)) return feature;
  const plan = decoratedRoofPlan(feature);
  if (!plan) return feature;
  return { ...feature, properties: { ...p, roofShape: plan.kind, roofEavesHeightM: Number(p.height) - plan.riseM } as T['properties'] };
}

/**
 * A flat of 1945 or later, on which the laser saw no saddle: the draw gave it a pitched roof, and took 2 to 5 m of wall for
 * it (Archimedesplantsoen, David 2026-12-25). On street photos of 20 of the 323 in Amsterdam every wall that could be seen
 * runs up to the building's height.
 */
const postwarFlat = (p: Record<string, unknown>): boolean => Number(p.constructionYear) >= 1945 && Number(p.height) >= 10.5 && !saddleOf(p.roofSaddle);

/**
 * Tile decorator for the three.js looks: buildings that get a real roof have
 * their plain wall lowered to the eaves (`roofEavesHeightM`, which the wall-top
 * expression already honours) and stop drawing the flat lid (a shaped
 * `roofShape`). A mapped OSM `roofShape` we can draw (gabled, hipped,
 * quadruple_saltbox...) picks the kind and is kept as `roofShapeTag`.
 * Measured eaves and anything without a facade are left alone.
 */
export function decorateRoof<T extends GeoFeature>(feature: T): T {
  const p = feature.properties;
  if (!p.facade || p.roofPlanned) return feature;
  // A measured eaves height is never overridden; an OSM roof shape we can draw is honoured, others left alone.
  const tagged = p.roofShape !== undefined && p.roofShape !== null && p.roofShape !== '' && p.roofShape !== 'flat';
  if (Number(p.roofEavesHeightM) > 0 || (tagged && !honouredRoofTag(p.roofShape) && !p.monumentGable)) return feature;
  // The pieces of a building cut open for a street (buildingPassages.ts) are not outlines a roof can be planned on: each drew
  // its own ridge, 286 of the city's 466 with a step or a gap over the street. They keep the plain lid at the building's height.
  if (p.passage === true && !tagged && !p.monumentGable) return feature;
  const plan = decoratedRoofPlan(feature);
  // Nobody described this roof and the laser saw one saddle: that one, up to its measured ridge, not the draw. The canal
  // and 19th-century fronts keep a crown they drew; their saddles stand behind it.
  const saddle = tagged || p.roofShape === 'flat' || p.monumentGable || p.rowRoof || p.rowCrown || p.rowSeries || p.designUnit || p.kitWall || p.kitRoof || p.industrial || p.frontCarrier || Number(p.minHeight) > 0.5
    || (plan && plan.kind !== 'parapet' && (p.facadeStyle === 'canal' || p.facadeStyle === 'c19')) ? null : saddleOf(p.roofSaddle);
  if (saddle) {
    const measured = { ...feature, properties: { ...p, height: saddle[1], roofSaddleDrawn: true } as T['properties'] }, own = roofPlanForFeature(measured);
    if (own) return { ...feature, properties: { ...measured.properties, roofPlanned: true, roofShape: 'pitched', roofEavesHeightM: saddle[1] - own.riseM } as T['properties'] };
  }
  if (!plan) return feature;
  if (postwarFlat(p) && !tagged && !p.monumentGable && !p.rowRoof && (plan.kind === 'pitched' || plan.kind === 'hipped')) return feature;
  // `?flatRoofs` (look/flatRoofs.ts): a mapped 'flat' is a tag, so the dice may draw only what planRoof draws for a flat
  // roof (its lid, or the flat periods' parapet); any other kind, run seed or not, gives the plain lid at the tile height.
  // A register or HouseSpec gable (`monumentGable`) still outranks it, as it does any tag.
  if (p.roofShape === 'flat' && !p.monumentGable && plan.kind !== 'parapet' && flatRoofsOn()) return feature;
  const props: Record<string, unknown> = { ...p, roofPlanned: true, roofShape: plan.kind, roofEavesHeightM: Number(p.height) - plan.riseM };
  if (tagged) props.roofShapeTag = p.roofShape;
  return { ...feature, properties: props as T['properties'] };
}

/**
 * Landmarks keep their own form: churches, museums, Centraal. Wrap a tile
 * decorator so any building in `ids` (the resolved landmark buildings) is
 * passed through untouched, with no generic facade or roof. `ids` is read at
 * call time, so it can fill in after the decorator is installed.
 *
 * Unless a kit models it (`modelled`), a landmark used to stand as one bare box in the
 * unmeasured identity palette (user 2026-10-03, after Fatih's 37 m green block: "More?
 * Landmarks?"). Now an old landmark the size of a house (built before 1945, at most
 * 26 m: Felix Meritis, a canal-house museum) takes the generic period facade and roof,
 * and a larger one keeps its bare form in period brick or concrete instead of a palette guess.
 * `listed`: landmark buildings in the monuments register (monument-gables.json), counted as old.
 */
export const OLD_LANDMARK_MAX_M = 26;
const UNMODELLED_OLD_WALL = '#7a4535', UNMODELLED_NEW_WALL = '#b9ad9a';
export function exceptLandmarks<T extends GeoFeature>(decorate: (feature: T) => T, ids: ReadonlySet<string>, modelled: ReadonlySet<string> = new Set(), listed: ReadonlySet<string> = new Set()): (feature: T) => T {
  return (feature: T) => {
    const id = String(feature.properties.id ?? '');
    // A kit part is the kit's own, landmark list or not: the Beurs van Berlage is not in the landmark
    // list, so its halls took house windows under the kit roofs (user 2026-10-03: "why does it have windows???").
    if (modelled.has(id)) return feature;
    if (!ids.size || !ids.has(id)) return decorate(feature);
    const p = feature.properties, height = Number(p.height), year = Number(p.constructionYear);
    const dated = p.constructionYear !== null && p.constructionYear !== undefined && Number.isFinite(year);
    if (dated && year < 1945 && height <= OLD_LANDMARK_MAX_M) return decorate(feature);
    // Not the generic facade for the big ones: tried 2026-10-03, Carré and the Oosterkerk read as nine-storey flats.
    // A listed landmark is old whatever BAG says: its year is often a restoration (Carré, the Oosterkerk).
    const old = (dated && year < 1945) || listed.has(id);
    const guessed = typeof p.appearanceStyleSource === 'string' && p.appearanceStyleSource.includes('not-measured');
    const wall = old ? UNMODELLED_OLD_WALL : UNMODELLED_NEW_WALL;
    // Not a bare box either (user 2026-10-09: big flat-coloured blocks between modelled canal
    // houses): the large-building tier gives it civic storeys, a plinth and a parapet in that colour.
    const coloured = guessed ? { ...p, sideColour: wall, groundColour: wall } : p;
    return { ...feature, properties: largeTierProperties(coloured, wall, listed.has(id)) as T['properties'] };
  };
}
