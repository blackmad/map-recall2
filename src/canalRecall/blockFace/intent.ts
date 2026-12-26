/**
 * Block-face intent: ONE typed JSON per block face, written by one person or
 * vision model while looking at the face's rectified facade strip.
 *
 * Houses are listed left to right as seen from the street, each with the
 * existing canal-house design (src/canalRecall/buildingRecipe/intent.ts, minus
 * identity), a ground-floor use reconciled from BAG + OSM + the dated photo,
 * and a facade rhythm spec with a photo citation (the acceptance checklist in
 * docs/buildings-pipeline.md). Face-level continuity is stated once: one
 * street level, which cornices form one line, which houses are the same
 * design. Like the house intent it names components and counts, never
 * coordinates or metres: everything metric comes from facts.
 */
import {validateIntent, type CanalHouseIntent, type IntentSource} from '../buildingRecipe/intent.ts';
import {resolveTypeList, defaultTypeLoader, type TypeLoader} from './typeLibrary.ts';
import {placementProblems, resolvePlacement, typeProblems, type HousePlacement, type HouseTypeIntent} from './houseType.ts';

export const GROUND_USES = ['residential', 'shop', 'restaurant', 'cafe', 'bar', 'services', 'office', 'vacant', 'other'] as const;
export const USE_AGREEMENT = ['osm-and-photo', 'photo-only', 'osm-only', 'conflict', 'bag-only'] as const;

/** The house design as in a canal-house intent, without identity (the face gives id, pand, address, sources). */
export type HouseDesign = Omit<CanalHouseIntent, 'schemaVersion' | 'kind' | 'id' | 'pandId' | 'address' | 'sources'>;

export interface GroundFloorUse {
  use: typeof GROUND_USES[number];
  /** Trading name as signed on the photo (or OSM name when the photo has no legible sign). */
  name?: string;
  /** OSM category, e.g. `shop=bicycle`, `amenity=restaurant`. */
  category?: string;
  osm?: {type: string; id: number; name?: string; tags?: string};
  /** BAG gebruiksdoel of the street-level unit(s). */
  bag?: string[];
  /** Date of the photo this was read from (shops change). */
  photoDate: string;
  agreement: typeof USE_AGREEMENT[number];
  note?: string;
}

/** Facade rhythm spec for one wall, from the strip (acceptance checklist item 1). */
export interface RhythmSpec {
  bays: string;
  identicalBays?: string;
  windowsPerStorey: string;
  symmetry: string;
  groundFloor: string;
  signage: string;
  roofline: string;
  setbacks?: string;
  /** Where on the strip: `strip.jpg pand <n>` or another image; `inferred: <why>` when the photo does not show it. */
  citation: string;
  /** Machine-checkable counts from the photo for facade-compare: glazed openings per row bottom→top (ground row = shop glass + fanlights), silhouette peaks. */
  photoRows?: number[];
  /** How many leading `photoRows` entries belong to the ground band (ground floor/pui incl. its transom or mezzanine row,
   * and a basement). Default: 1, or 2 when the second row is a lone transom/mezzanine row (fewer openings than the rows
   * on either side, e.g. `[2, 1, 3, 3, 3, 1]`). See `blockFace/openingCount.ts`. */
  photoGroundRows?: number;
  photoGables?: number;
  /** Things the schema cannot express that the model will therefore get wrong (shown on the review sheet). */
  schemaLimits?: string[];
}

export interface BlockFaceHouse {
  pandId: string;
  /** Slug for the pand (`<face prefix>-<last 6 digits>`). */
  slug: string;
  address: string;
  /** A full design, or `sameAs` another pand of this face with overrides (a declared identical design), or a house
   * `type` placement (blockFace/houseType.ts: one of the face's `types` plus crown/ground/palette/mirror variants). */
  design?: HouseDesign;
  sameAs?: string;
  overrides?: Partial<HouseDesign> & {fronts?: Partial<HouseDesign['fronts'][number]>[]};
  type?: HousePlacement;
  groundFloor: GroundFloorUse;
  /** Required for `design`/`sameAs` houses; a typed house inherits its type's rhythm and gives only what differs. */
  rhythm: RhythmSpec;
  /** A photograph shows this pand's side return blank (blockFace/returnGrid.ts): `blank` is the citation (image and what it
   *  shows). Absent: a street-facing return takes the painted window grid on its upper storeys. `ground`: the return's
   *  ground storey as a panorama shows it (ReturnGroundStatement); a stated ground wins over the one copied from the front. */
  returns?: {blank?: string; ground?: ReturnGroundStatement[]; upper?: ReturnUpperStatement[]; wall?: ReturnWallStatement[];
    /** Citation: the return's main block reaches the upper storeys though a low wing stands on part of the same flank
     *  (returnGrid.ts ReturnOptions.partSpan; P.C. Hooftstraat 99, feedback 428d7b28). Absent: such a return draws no grid. */
    partSpan?: string};
}

/**
 * A street-facing return's ground storey as read from a panorama (lane return-ground round 2, returnGrid.ts). `street`
 * picks the return by the street it faces (the edge report's `street`); absent, every painted return of the pand.
 * `openings` lists the ground bays from the corner with the front outward, space-separated: `w` window, `d` door, `p`
 * blank wall; the ground storey is divided into that many equal bays. `finish`: `render` (painted or rendered, `colour`
 * required) or `brick` (the wall as the return already draws it). `frame` is the ground's own frame colour where it
 * differs from the face's. Measured off the panorama against the door (metres above the street): `windowM` the windows'
 * outer [width, height] (absent: the front's ground window), `sillM` their sill (absent 0.9), `doorM` the door's
 * [width, height] and `door` its leaf colour (absent: the front's), `lights` the window's equal lights (vertical
 * mullions; absent: one) or `sideLightsM` the width of a narrow light either side of a wide pane, `transomM` a row of small transom panes over every
 * window and door bay, `topM` the top of the ground storey's facing (absent: the model's storey top), `plinth` a low
 * brick plinth the render stops on, `band` a moulded band along the top of the ground storey. The evidence is the read
 * itself: which panorama, when, who read it and what it shows.
 */
export interface ReturnGroundStatement {
  street?: string;
  finish: 'render' | 'brick';
  colour?: string;
  openings: string;
  frame?: string;
  windowM?: [number, number];
  sillM?: number;
  lights?: number;
  sideLightsM?: number;
  doorM?: [number, number];
  door?: string;
  transomM?: number;
  topM?: number;
  plinth?: {heightM: number};
  band?: {heightM: number; colour: string};
  evidence: {source: 'panorama'; pano: string; capturedAt: string; readBy: string; read: string};
}

/**
 * What a panorama shows of a return's upper storeys (lane return-ground round 53). The painted window grid draws only on
 * a return read `windows`; `blank` (no glass: plain brick, blind niches, an oculus the grid cannot draw) and `unseen`
 * (the cut does not show it: trees, distance, scaffold) leave the wall plain, as does a return with no read at all:
 * unstated never means dice. `perStorey`, where counted, is the grid's bay count. One statement per street, as
 * `returns.ground`; `street` absent covers every return of the house.
 */
export interface ReturnUpperStatement {
  street?: string;
  read: 'windows' | 'blank' | 'unseen';
  perStorey?: number;
  /** Count of round oculi on a `blank` return wall (e.g. Louis Vuitton Honthorststraat return). */
  oculi?: number;
  evidence: {source: 'panorama'; pano: string; capturedAt: string; readBy: string; read: string};
}

/**
 * The return wall's own colour as a panorama shows it (lane return-ground round 54): read with the face fronts' strip
 * method on the return rectified out of the panorama (scripts/block-face/return-wall-colour.ts), the colour of its
 * sunlit patch. Drawn as a measured wall (`tintSource: measured`, the look's sunlit gain from `whitePoint`, the light
 * trim of the same reading; absent: the look's fallback gain), brick over the brick cell, render as stucco. A return
 * with no statement keeps its front's wall. One statement per street; `street` absent covers every return of the house.
 */
export interface ReturnWallStatement {
  street?: string;
  finish: 'brick' | 'render';
  /** The patch's median colour, raw from the panorama (#rrggbb). */
  colour: string;
  /** The light-trim white of the same reading (#rrggbb), the exposure the colour was recorded under. */
  whitePoint?: string;
  /**
   * Read but not drawn, and why (round 54c): the return keeps the row's wall and the edge report carries the read with
   * this reason. An unanchored brick (no measured front in the same photograph) would take the look's fallback gain
   * (~1.17x) and draw lighter than the photograph.
   */
  notDrawn?: string;
  evidence: {source: 'panorama'; pano: string; capturedAt: string; readBy: string; read: string;
    /** The sunlit patch: 1 m tiles [along0, along1, up0, up1] (m) on the rectified return. */
    patch: [number, number, number, number][]};
}

export const RETURN_GROUND_TOKENS = /^[wdp](?: [wdp])*$/;

/** Problems with one house's `returns` (an empty list: valid). */
export function returnsProblems(r: BlockFaceHouse['returns'], at: string): string[] {
  const out: string[] = [];
  if (r === undefined) return out;
  if (r.blank !== undefined && (typeof r.blank !== 'string' || !r.blank.trim())) out.push(`${at}.returns.blank must be a citation string (the photograph that shows the return blank)`);
  if (r.partSpan !== undefined && (typeof r.partSpan !== 'string' || !r.partSpan.trim())) out.push(`${at}.returns.partSpan must be a citation string (what shows the main block's flank above the low wing)`);
  if (r.blank === undefined && r.ground === undefined && r.upper === undefined && r.wall === undefined && r.partSpan === undefined) out.push(`${at}.returns needs blank, ground, upper, wall or partSpan`);
  if (r.blank !== undefined && (r.ground !== undefined || r.upper !== undefined || r.wall !== undefined || r.partSpan !== undefined)) out.push(`${at}.returns: a blank return has no ground, upper, wall or partSpan statement`);
  for (const [k, w] of (r.wall ?? []).entries()) {
    const wat = `${at}.returns.wall[${k}]`;
    if (w.finish !== 'brick' && w.finish !== 'render') out.push(`${wat}.finish must be brick|render`);
    if (!/^#[0-9a-f]{6}$/i.test(w.colour ?? '')) out.push(`${wat}.colour must be #rrggbb`);
    if (w.whitePoint !== undefined && !/^#[0-9a-f]{6}$/i.test(w.whitePoint)) out.push(`${wat}.whitePoint must be #rrggbb`);
    if (w.notDrawn !== undefined && (typeof w.notDrawn !== 'string' || !w.notDrawn.trim())) out.push(`${wat}.notDrawn: the reason the read is not drawn`);
    if (w.street !== undefined && (typeof w.street !== 'string' || !w.street.trim())) out.push(`${wat}.street must be a street name`);
    const ev = w.evidence;
    if (!ev || ev.source !== 'panorama' || !ev.pano || !/^\d{4}-\d{2}-\d{2}/.test(ev.capturedAt ?? '') || !ev.readBy || !ev.read) out.push(`${wat}.evidence needs {source: 'panorama', pano, capturedAt, readBy, read, patch}`);
    else if (!Array.isArray(ev.patch) || !ev.patch.length || !ev.patch.every(t => Array.isArray(t) && t.length === 4 && t.every(v => typeof v === 'number'))) out.push(`${wat}.evidence.patch: the sunlit patch's tiles [along0, along1, up0, up1] (m)`);
  }
  for (const [k, u] of (r.upper ?? []).entries()) {
    const uat = `${at}.returns.upper[${k}]`;
    if (!['windows', 'blank', 'unseen'].includes(u.read)) out.push(`${uat}.read must be windows|blank|unseen`);
    if (u.perStorey !== undefined && !(Number.isInteger(u.perStorey) && u.perStorey >= 1 && u.perStorey <= 20)) out.push(`${uat}.perStorey must be an integer 1-20`);
    if (u.perStorey !== undefined && u.read !== 'windows') out.push(`${uat}.perStorey only on a windows read`);
    if (u.oculi !== undefined && !(Number.isInteger(u.oculi) && u.oculi >= 1 && u.oculi <= 10)) out.push(`${uat}.oculi must be an integer 1-10`);
    if (u.oculi !== undefined && u.read !== 'blank') out.push(`${uat}.oculi only on a blank read`);
    if (u.street !== undefined && (typeof u.street !== 'string' || !u.street.trim())) out.push(`${uat}.street must be a street name`);
    const ev = u.evidence;
    if (!ev || ev.source !== 'panorama' || !ev.pano || !/^\d{4}-\d{2}-\d{2}/.test(ev.capturedAt ?? '') || !ev.readBy || !ev.read) out.push(`${uat}.evidence needs {source: 'panorama', pano, capturedAt, readBy, read}`);
  }
  for (const [k, g] of (r.ground ?? []).entries()) {
    const gat = `${at}.returns.ground[${k}]`;
    if (g.finish !== 'render' && g.finish !== 'brick') out.push(`${gat}.finish must be render|brick`);
    if (g.finish === 'render' && !/^#[0-9a-f]{6}$/i.test(g.colour ?? '')) out.push(`${gat}.colour (#rrggbb) required for a render finish`);
    if (g.colour !== undefined && !/^#[0-9a-f]{6}$/i.test(g.colour)) out.push(`${gat}.colour must be #rrggbb`);
    if (g.frame !== undefined && !/^#[0-9a-f]{6}$/i.test(g.frame)) out.push(`${gat}.frame must be #rrggbb`);
    if (g.windowM !== undefined && !(Array.isArray(g.windowM) && g.windowM.length === 2 && g.windowM.every(v => typeof v === 'number' && v > 0.3 && v < 4))) out.push(`${gat}.windowM must be [width, height] in metres (0.3-4)`);
    const m = (v: unknown, lo: number, hi: number) => typeof v === 'number' && v >= lo && v <= hi;
    if (g.doorM !== undefined && !(Array.isArray(g.doorM) && g.doorM.length === 2 && m(g.doorM[0], 0.6, 3) && m(g.doorM[1], 1.8, 4))) out.push(`${gat}.doorM must be [width 0.6-3, height 1.8-4] m`);
    if (g.lights !== undefined && !(Number.isInteger(g.lights) && g.lights >= 1 && g.lights <= 6)) out.push(`${gat}.lights must be an integer 1-6`);
    if (g.sideLightsM !== undefined && !m(g.sideLightsM, 0.15, 0.8)) out.push(`${gat}.sideLightsM must be 0.15-0.8 m`);
    if (g.sillM !== undefined && !m(g.sillM, 0, 2.5)) out.push(`${gat}.sillM must be 0-2.5 m`);
    if (g.transomM !== undefined && !m(g.transomM, 0.1, 1)) out.push(`${gat}.transomM must be 0.1-1 m`);
    if (g.topM !== undefined && !m(g.topM, 2, 8)) out.push(`${gat}.topM must be 2-8 m`);
    if (g.plinth !== undefined && !m(g.plinth?.heightM, 0.05, 1.5)) out.push(`${gat}.plinth.heightM must be 0.05-1.5 m`);
    if (g.band !== undefined && !(m(g.band?.heightM, 0.05, 1) && /^#[0-9a-f]{6}$/i.test(g.band?.colour ?? ''))) out.push(`${gat}.band must be {heightM 0.05-1, colour #rrggbb}`);
    if (g.door !== undefined && !/^#[0-9a-f]{6}$/i.test(g.door)) out.push(`${gat}.door must be #rrggbb`);
    if (typeof g.openings !== 'string' || !RETURN_GROUND_TOKENS.test(g.openings)) out.push(`${gat}.openings must be space-separated w|d|p from the corner`);
    const e = g.evidence;
    if (!e || e.source !== 'panorama' || !e.pano?.trim() || !/^\d{4}-\d{2}-\d{2}/.test(e.capturedAt ?? '') || !e.readBy?.trim() || !e.read?.trim()) out.push(`${gat}.evidence must be {source:'panorama', pano, capturedAt (ISO date), readBy, read}`);
  }
  return out;
}

export interface BlockFaceIntent {
  schemaVersion: 1;
  kind: 'block-face';
  id: string;
  street: string;
  /** The strip and panoramas the author looked at. */
  sources: IntentSource[];
  /** House types the houses place (blockFace/houseType.ts): inline, or a string id of a shared library type
   * (`scripts/block-face/types/<district>/<id>.json`, blockFace/typeLibrary.ts). Absent = every house has its own design or sameAs. */
  types?: (HouseTypeIntent | string)[];
  houses: BlockFaceHouse[];
  /** What the photo shows that no type and no kit key can say, per pand (`<pand6>: <what>`); left out of the model rather
   * than approximated with the nearest option. Documentation only (not read by fit/compile). */
  limitations?: string[];
  /**
   * Kit limits the strip shows on this face, one per component the kit cannot yet express: `component` names the kit
   * part (a window kind, a crown ornament, a roof form), `what` says what the photo has and which pands. Documentation
   * for the kit-gap queue (not read by fit/compile).
   */
  schemaLimits?: {component: string; what: string}[];
  continuity: {
    /** `shared`: one street level for the face (median 3DBAG ground). */
    streetLevel: 'shared' | 'stepped';
    /**
     * With `shared`: pands set on the shared street level although their 3DBAG ground is more than 1 m off it (the usual
     * limit), e.g. a maaiveld read 1.4 m high on a flat shopping street (Jan Evertsenstraat 43-45). Evidence = what on the
     * strip shows the shared level (canopy, shop sills). Absent = the 1 m limit for every pand.
     */
    streetLevelPands?: {pands: string[]; evidence: string};
    /** Houses whose eaves/cornice read as ONE line on the photo; evidence = what on the strip shows it. */
    corniceGroups: {pands: string[]; evidence: string;
      /** The photo overrules 3DBAG for this line: snap every member to `reference`'s surveyed eaves even beyond the usual
       * spread limit (<= 2.5 m). For gable fronts whose LoD2.2 profile picks up a lower rear roof. The gate then reports
       * the survey delta as an override instead of failing. */
      trust?: 'photo'; reference?: string}[];
    /** Houses with the same design (the later ones use `sameAs`); evidence on the strip. */
    identical: {pands: string[]; evidence: string}[];
    /**
     * Houses whose front roofs read as ONE attic line on the photo although their cornices are measured one by one
     * (`measuredEaves`, so no cornice group): with a recipe/front roof every attic member is capped at the lowest member's
     * attic top, as a cornice group's members are. Ruyschstraat 331/355 (round 4): a set-back roof storey 3DBAG reads at
     * 18.2 m let the design's attic rise stand 2.2 m over the cornice on two houses of a row whose others show 0.6 m.
     * Absent = byte-identical.
     */
    atticLines?: {pands: string[]; evidence: string}[];
    /**
     * Eaves read off the rectified strip where 3DBAG misreads them (a cornice front hiding a gabled roof, a gable foot
     * under a dormer): `stripRow` is the pixel row of the cornice top / gable foot on `strip.jpg` (strip.json gives the
     * scale and ground); `front` names the front of a multi-front pand (default: every front of the pand).
     * `frontRoof` (a front whose cornice sits BELOW 3DBAG's eaves; on a multi-front pand only that front's stretch): LoD2.2 carries a mansard's flat top, or a
     * dormer merged into the roof, out to the facade (Bilderdijkstraat 133, 145, 147, 153: eaves 2.5-3.5 m above the photo
     * cornice). The front strip of the roof is re-pitched from the measured eaves at `pitchDeg` (default 72, a mansard
     * face) up to the survey's height (blockFace/compile.ts repitchFrontRoof), so the shell stops at the cornice; `topRow`
     * first caps the front roof at that strip row (the roof top beside a dormer 3DBAG merged into the roof).
     */
    measuredEaves?: {pand: string; front?: string; stripRow: number; frontRoof?: {topRow?: number; pitchDeg?: number}; evidence: string}[];
    /**
     * The photo's roof top per pand (round 18): `row` is the strip row of the highest roof the rectified strip shows over
     * the pand (sky above it; lean faceDefects photoTopM over the dormer columns); `front` names one front of a multi-front
     * pand (default every front). The kit draws no dormer taller than it (buildingRecipe/fit.ts, facts.photoTopM), the body
     * kept at 0.6 m or more. A list of its own, not a `measuredEaves` field: most dormered plots sit in a cornice group and
     * carry no measured eaves. Dormers drawn 0.5-1.2 m over the dormers the strip shows: hooch-30-48 plots 1-8, maes-113-121
     * plots 1-3, hondecoeter-18-30 plots 4-6 (maes-32-42, miereveld-1-13 too; beets-42-48 is not one: its dormers rise
     * 0.4 m over the drawn ones).
     * Absent = byte-identical.
     */
    photoTops?: {pand: string; front?: string; row: number; evidence: string}[];
    /**
     * Crowns read off the strip instead of authored (blockFace/gableFromStrip.ts): the photo's gable type, step count,
     * rise and (when it differs from the authored placement) span replace the front's crown fields at compile time.
     * `front` names one front of a multi-front pand (default: every front). A front whose photo reading abstains keeps
     * its authored crown (reported). Absent = the authored crown, byte-identical.
     */
    crownFromPhoto?: {pand: string; front?: string; evidence: string}[];
    /**
     * What the chunk's walls are drawn at in the game (scripts/look/build-chunk-wall-exposure.ts). Absent: the strip is
     * the exposure reference: the walls are lifted by the strip wall over the drawn wall (`stripOverDrawn`), so the
     * game draws the strip's own brightness whatever the palette says. `palette`: the strip's walls are not a reference
     * (a cast or over-bright capture) and the palette was measured on other captures, so `stripOverDrawn` is 1 and
     * the game draws the palette under the strip white's gain. Van Baerlestraat 2026-11-22: the 2024-12-11 strips read
     * every wall about 0.19 L lighter and 2.9x as chromatic as the 2023-01-10 and 2025-07-30 captures, and lifted the
     * darkened 22-30 bricks 1.74x straight back. Absent = byte-identical.
     */
    wallExposure?: {reference: 'palette'; evidence: string};
    /**
     * Roof mass source (blockFace/recipeRoof.ts). `recipe`: generated from the design (front eaves, attic storey, plot
     * depth) with 3DBAG as footprint and upper bound only; `keepSurvey` lists pands that keep their 3DBAG roof (with a
     * reason in `evidence`). Absent = `survey` (3DBAG LoD2.2 after roofCleanup), byte-identical to before.
     */
    roof?: {source: 'recipe' | 'survey'; keepSurvey?: string[]; evidence?: string;
      /** Pitch of the attic face (degrees, default 70: a steep tiled attic over the eaves, Bilderdijkstraat). A low pitch
       * (about 30) keeps the roof out of sight from the street, for fronts where the photo shows sky above the cornice. */
      pitchDeg?: number};
    /**
     * Row coherence (blockFace/rowCoherence.ts, default ON at 0.8 m): consecutive houses of one type built within two
     * years of each other are one row; a member whose 3DBAG eaves stand more than `thresholdM` off the row's line
     * without a photo measurement takes the row line (LoD2.2 reads a mansard top or a rear roof as the eaves on one
     * house in a uniform row), and a ridge more than `thresholdM` over the row ridge is capped. `false` = off,
     * byte-identical to before. Explicit `measuredEaves` always win.
     */
    rowCoherence?: false | {thresholdM: number};
    /** Clip street-side details at oblique party walls on every house of the face (FrontIntent `partyClip`). */
    partyClip?: boolean;
    /**
     * Rigid shop canopies that read as ONE continuous slab across party walls (Amsterdam School shop rows): each group
     * lists neighbouring pands (street order, adjacent) whose street front has `shopfront.awning.style: "rigid"`. The
     * compile gives every member the group's one slab height (the median of the members' own glass-head heights) and runs
     * each joined end onto the shared party plane, so neighbours' pieces meet without a gap or an overlap; each pand keeps
     * its own piece (pandRanges). Absent = every canopy on its own, byte-identical. `evidence`: what on the strip shows it.
     */
    canopy?: {pands: string[]; evidence: string}[];
    /**
     * A pand of this row that a hand-made model of its own draws whole (Mercatorplein 10 in the Jan Evertsenstraat): it
     * is no member of the face, and the two members on either side of it (`between`, street order) may stand that far
     * apart. Every other pair must meet within 5 cm. `model` is the landmark's id. Absent = byte-identical.
     */
    ownModels?: {pand: string; model: string; between: [string, string]}[];
    /** Houses that stand on one level although the ground beside them climbs (ownGround/rowLevels.ts), where no canopy
     * group says so already: `evidence` = the survey heights or what on the strip shows it. Not read by fit/compile. */
    level?: {pands: string[]; evidence: string}[];
    /**
     * A one-house face: an auto-placed pand that stands on its own (autoPlace.ts `TypeMatchRule.lonePand`: a stair block
     * of a type that opts in, its neighbours held). `evidence` says why it is a face of one. Only valid with exactly one
     * house; every other face needs two or more. Absent = byte-identical.
     */
    lonePand?: {evidence: string};
    /**
     * Baked shop rooms (blockFace/shopRooms.ts, lane pch-20261217): every shop display pane of the face gives way to a 3D
     * room of the shop's archetype behind its frame, the wall cut behind it. `evidence`: what the strip shows through the
     * glass. Absent = the opaque lit pane, byte-identical.
     */
    shopRooms?: {evidence: string};
    notes?: string[];
  };
  /** Per pand: a wall colour re-fitted on another capture than the strip (house:preview measures the wall against it; houseSpec/wallRefit.ts). Absent = the strip's. */
  wallRefit?: Record<string, {hex: string; source: string; crop?: string}>;
  authoring?: {author: string; startedAt?: string; finishedAt?: string; passes: number; note?: string};
}

const merge = (a: any, b: any): any => {
  if (Array.isArray(a) && Array.isArray(b)) return b.length && typeof b[0] === 'object' && !Array.isArray(b[0]) ? a.map((x, i) => i < b.length ? merge(x, b[i]) : x).concat(b.slice(a.length)) : b;
  if (a && b && typeof a === 'object' && typeof b === 'object' && !Array.isArray(b)) { const out = {...a}; for (const [k, v] of Object.entries(b)) out[k] = k in a ? merge(a[k], v) : v; return out; }
  return b === undefined ? a : b;
};

/** Resolve every house to a validated canal-house intent (identity from the face, design from itself or its `sameAs`). */
export function houseIntents(face: BlockFaceIntent, load: TypeLoader = defaultTypeLoader): CanalHouseIntent[] {
  const byPand = new Map(face.houses.map(h => [h.pandId, h]));
  const types = new Map(resolveFaceTypes(face, load).map(t => [t.id, t]));
  const designOf = (h: BlockFaceHouse, depth = 0): HouseDesign => {
    if (h.design) return h.design;
    if (h.type) {
      const t = types.get(h.type.type);
      if (!t) throw Error(`${h.pandId}: unknown house type ${h.type.type}`);
      return resolvePlacement(t, h.type, face.street).design;
    }
    if (!h.sameAs || depth > 4) throw Error(`${h.pandId}: needs design, sameAs or type`);
    const base = byPand.get(h.sameAs);
    if (!base) throw Error(`${h.pandId}: sameAs ${h.sameAs} is not on this face`);
    return merge(designOf(base, depth + 1), h.overrides ?? {});
  };
  // Face-wide party-wall clipping: every front opts in unless it says otherwise.
  const withClip0 = (d: HouseDesign): HouseDesign => face.continuity?.partyClip ? {...d, fronts: d.fronts.map(f => ({partyClip: true, ...f}))} : d;
  // Face-wide with shop rooms: every shopfront closes its pui round the shop door (ShopfrontIntent.doorPui), unless it says otherwise.
  const withClip = (d: HouseDesign): HouseDesign => { const c = withClip0(d); return face.continuity?.shopRooms ? {...c, fronts: c.fronts.map(f => f.shopfront ? {...f, shopfront: {doorPui: true, ...f.shopfront}} : f)} : c; };
  return face.houses.map(h => validateIntent({schemaVersion: 1, kind: 'canal-house', id: h.slug, pandId: h.pandId, address: h.address, sources: face.sources, ...withClip(designOf(h)),
    notes: [...(designOf(h).notes ?? []), ...(h.sameAs ? [`sameAs ${h.sameAs} (block face ${face.id})`] : [])]}));
}

/** The street front of a face house that carries a rigid canopy, if any. */
export const rigidCanopyFront = (intent: CanalHouseIntent, street: string) => intent.fronts.find(f => f.street === street && hasRigidCanopy(f));
/** A front with a rigid canopy, stated by its shopfront or by its open shop slot. */
export const hasRigidCanopy = (f: CanalHouseIntent['fronts'][number] | undefined) => (f?.shopfront?.awning ?? (typeof f?.retailSlot === 'object' ? f.retailSlot.awning : undefined))?.style === 'rigid';

/** Problems with `continuity.canopy`: adjacent members in street order, each with a rigid canopy on the face street, evidence. */
function canopyProblems(face: BlockFaceIntent, intents: CanalHouseIntent[]): string[] {
  const groups = face?.continuity?.canopy;
  if (groups === undefined) return [];
  if (!Array.isArray(groups)) return ['continuity.canopy must be a list of {pands, evidence} groups'];
  const p: string[] = [], seen = new Set<string>(), order = (face.houses ?? []).map(h => h.pandId);
  groups.forEach((g, k) => {
    const at = `continuity.canopy[${k}]`, idx = (g?.pands ?? []).map(x => order.indexOf(x));
    if (!Array.isArray(g?.pands) || g.pands.length < 2) p.push(`${at}: a continuous canopy joins two or more pands`);
    if (!g?.evidence) p.push(`${at}: needs evidence (what on the strip shows one continuous slab)`);
    idx.forEach((i, j) => {
      const pand = g.pands[j];
      if (i < 0) { p.push(`${at}: ${pand} is not on this face`); return; }
      if (j > 0 && i !== idx[j - 1] + 1) p.push(`${at}: members must be neighbours in street order (${pand.slice(-6)} does not follow ${g.pands[j - 1].slice(-6)})`);
      if (seen.has(pand)) p.push(`${at}: ${pand.slice(-6)} is in two canopy groups`);
      seen.add(pand);
      if (intents[i] && !rigidCanopyFront(intents[i], face.street)) p.push(`${at}: ${pand.slice(-6)} has no rigid canopy (shopfront.awning.style "rigid") on its ${face.street} front`);
    });
  });
  return p;
}

/** Is the open joint between two members the place of a pand with a model of its own (`continuity.ownModels`)? */
export const ownModelBetween = (face: BlockFaceIntent, left: string, right: string): boolean => (face.continuity.ownModels ?? []).some(o => o.between[0] === left && o.between[1] === right);

/** Problems with `continuity.ownModels`: a pand off the face, between two members that follow each other. */
function ownModelProblems(face: BlockFaceIntent): string[] {
  const order = (face?.houses ?? []).map(h => h.pandId);
  return (face?.continuity?.ownModels ?? []).flatMap((o, k) => {
    const at = `continuity.ownModels[${k}]`, i = order.indexOf(o?.between?.[0]);
    return [...(!o?.pand || !o.model ? [`${at}: needs the pand and the id of its model`] : []), ...(order.includes(o?.pand) ? [`${at}: ${o.pand.slice(-6)} is still a member of this face`] : []),
      ...(i < 0 || order[i + 1] !== o.between[1] ? [`${at}: between must name two members that follow each other in street order`] : [])];
  });
}

/** The face's types with library ids resolved to inline types (what the compiler and the recipe hash see). */
export function resolveFaceTypes(face: BlockFaceIntent, load: TypeLoader = defaultTypeLoader): HouseTypeIntent[] {
  const r = resolveTypeList(face.types, load);
  if (r.problems.length) throw Error(r.problems.join('; '));
  return r.types;
}

/** Validate a parsed face intent: houses, uses vs shopfronts, continuity references. Throws one error listing every problem. */
/** The `stripOverDrawn` exposure entry of a face (look/chunkWallExposureData.ts): the strip reading, or 1 when the face says its palette is the reference. */
export function faceStripOverDrawn(face: Pick<BlockFaceIntent, 'continuity'>, stripRatio: number | null): number | null {
  return face.continuity.wallExposure?.reference === 'palette' ? 1 : stripRatio;
}

export function validateBlockFace(input: unknown, order?: string[], load: TypeLoader = defaultTypeLoader): BlockFaceIntent {
  const face = input as BlockFaceIntent, problems: string[] = [];
  if (face?.kind !== 'block-face' || face.schemaVersion !== 1) problems.push('kind must be "block-face", schemaVersion 1');
  const lone = face?.continuity?.lonePand;
  const rooms = face?.continuity?.shopRooms;
  if (rooms !== undefined && (typeof rooms?.evidence !== 'string' || !rooms.evidence.trim())) problems.push('continuity.shopRooms: {evidence}');
  if (lone !== undefined && (!lone?.evidence || !Array.isArray(face?.houses) || face.houses.length !== 1)) problems.push('continuity.lonePand: one house and an evidence string');
  if (!Array.isArray(face?.houses) || face.houses.length < (lone ? 1 : 2)) problems.push('a block face needs at least two houses');
  const pands = new Set(face?.houses?.map(h => h.pandId) ?? []);
  // House types: definitions, then placements; a typed house's rhythm is its type's plus what the house states.
  if (face?.types !== undefined && !Array.isArray(face.types)) problems.push('types must be a list of house types');
  const resolved = resolveTypeList(Array.isArray(face?.types) ? face.types : undefined, load);
  problems.push(...resolved.problems);
  const types = new Map(resolved.types.map(t => [t?.id, t]));
  for (const t of resolved.types) problems.push(...typeProblems(t));
  problems.push(...placementProblems(types, face?.houses ?? [], face?.street));
  for (const h of face?.houses ?? []) {
    if ([h.design, h.sameAs, h.type].filter(x => x !== undefined).length > 1) problems.push(`house ${h.pandId?.slice(-6)}: design, sameAs and type are alternatives`);
    if (h.type && types.has(h.type.type)) h.rhythm = {...types.get(h.type.type)!.rhythm, ...(h.rhythm ?? {})} as RhythmSpec;
  }
  for (const t of resolved.types) if (!(face?.houses ?? []).some(h => h.type?.type === t.id)) problems.push(`type ${t.id} is placed by no house`);
  if (order && face?.houses && face.houses.map(h => h.pandId).join() !== order.join()) problems.push(`houses must be listed left to right in street order: ${order.map(p => p.slice(-6)).join(' ')}`);
  let intents: CanalHouseIntent[] = [];
  try { intents = houseIntents(face, load); } catch (e) { problems.push((e as Error).message); }
  for (const [i, h] of (face?.houses ?? []).entries()) {
    const at = `house ${h.pandId?.slice(-6)}`;
    const g = h.groundFloor;
    if (!g || !GROUND_USES.includes(g.use)) problems.push(`${at}.groundFloor.use must be one of ${GROUND_USES.join('|')}`);
    if (!/^\d{4}-\d{2}-\d{2}$/.test(g?.photoDate ?? '')) problems.push(`${at}.groundFloor.photoDate must be YYYY-MM-DD`);
    if (g && !USE_AGREEMENT.includes(g.agreement)) problems.push(`${at}.groundFloor.agreement must be one of ${USE_AGREEMENT.join('|')}`);
    const front = intents[i]?.fronts[0];
    if (front && g) {
      const trading = !['residential', 'office', 'vacant'].includes(g.use);
      if (g.use === 'residential' && (front.shopfront || front.retailSlot)) problems.push(`${at}: residential ground floor must not have a shopfront`);
      if (trading && !front.shopfront && !front.retailSlot && !front.groundFront) problems.push(`${at}: ${g.use} ground floor needs a retailSlot, shopfront or historic groundFront`);
      if (front.shopfront?.sign && g.name && !g.name.toUpperCase().replace(/[^A-Z0-9]/g, '').includes(front.shopfront.sign.text.toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 4))) problems.push(`${at}: sign "${front.shopfront.sign.text}" does not match the use name "${g.name}"`);
    }
    problems.push(...returnsProblems(h.returns, at));
    for (const k of ['bays', 'windowsPerStorey', 'symmetry', 'groundFloor', 'signage', 'roofline', 'citation'] as const) if (!h.rhythm?.[k]) problems.push(`${at}.rhythm.${k} required (acceptance checklist: rhythm spec before modelling)`);
  }
  for (const g of [...(face?.continuity?.corniceGroups ?? []), ...(face?.continuity?.identical ?? []), ...(face?.continuity?.atticLines ?? [])]) {
    for (const p of g.pands) if (!pands.has(p)) problems.push(`continuity group lists ${p}, not on this face`);
    if (!g.evidence) problems.push(`continuity group ${g.pands.map(p => p.slice(-6)).join('+')} needs evidence`);
  }
  for (const g of face?.continuity?.corniceGroups ?? []) if (g.trust === 'photo' && (!g.reference || !g.pands.includes(g.reference))) problems.push(`cornice group ${g.pands.map(p => p.slice(-6)).join('+')}: trust photo needs a reference pand in the group`);
  for (const g of face?.continuity?.identical ?? []) for (const p of g.pands.slice(1)) {
    const h = face.houses.find(x => x.pandId === p);
    if (h && h.sameAs !== g.pands[0]) problems.push(`identical group: ${p.slice(-6)} should be sameAs ${g.pands[0].slice(-6)}`);
  }
  const seen = new Set<string>();
  for (const g of face?.continuity?.corniceGroups ?? []) for (const p of g.pands) { if (seen.has(p)) problems.push(`${p} in two cornice groups`); seen.add(p); }
  const topSeen = new Set<string>();
  for (const [k, t] of (face?.continuity?.photoTops ?? []).entries()) {
    const at = `continuity.photoTops[${k}]`, i = face.houses.findIndex(h => h.pandId === t?.pand);
    if (i < 0) { problems.push(`${at}: pand ${t?.pand} is not on this face`); continue; }
    if (!(Number.isInteger(t.row) && t.row >= 0)) problems.push(`${at}.row: a pixel row on strip.jpg`);
    if (!t.evidence) problems.push(`${at}: needs evidence (what on the strip marks the roof top)`);
    if (t.front !== undefined && intents[i] && !intents[i].fronts.some(f => f.id === t.front)) problems.push(`${at}.front: ${t.front} is not a front of ${t.pand.slice(-6)}`);
    const key = `${t.pand}/${t.front ?? '*'}`;
    if (topSeen.has(key)) problems.push(`${at}: ${key} read twice`);
    topSeen.add(key);
  }
  const measuredSeen = new Set<string>();
  for (const [k, m] of (face?.continuity?.measuredEaves ?? []).entries()) {
    const at = `continuity.measuredEaves[${k}]`, i = face.houses.findIndex(h => h.pandId === m?.pand);
    if (i < 0) { problems.push(`${at}: pand ${m?.pand} is not on this face`); continue; }
    if (!(Number.isInteger(m.stripRow) && m.stripRow >= 0)) problems.push(`${at}.stripRow: a pixel row on strip.jpg`);
    if (!m.evidence) problems.push(`${at}: needs evidence (what on the strip marks the line)`);
    if (m.frontRoof !== undefined) {
      const r = m.frontRoof;
      if (r.topRow !== undefined && !(Number.isInteger(r.topRow) && r.topRow >= 0 && r.topRow < m.stripRow)) problems.push(`${at}.frontRoof.topRow: a pixel row above stripRow (the roof top is higher than the eaves)`);
      if (r.pitchDeg !== undefined && !(r.pitchDeg >= 30 && r.pitchDeg <= 80)) problems.push(`${at}.frontRoof.pitchDeg: 30..80`);
      if (intents[i] && intents[i].fronts.length > 1 && m.front === undefined) problems.push(`${at}.frontRoof: name the front of a multi-front pand`);
    }
    if (m.front !== undefined && intents[i] && !intents[i].fronts.some(f => f.id === m.front)) problems.push(`${at}.front: ${m.front} is not a front of ${m.pand.slice(-6)}`);
    const key = `${m.pand}/${m.front ?? '*'}`;
    if (measuredSeen.has(key)) problems.push(`${at}: ${key} measured twice`);
    measuredSeen.add(key);
    if (face.continuity.corniceGroups.some(g => g.pands.includes(m.pand))) problems.push(`${at}: ${m.pand.slice(-6)} is also in a cornice group; measure it or group it, not both`);
  }
  const photoSeen = new Set<string>();
  for (const [k, c] of (face?.continuity?.crownFromPhoto ?? []).entries()) {
    const at = `continuity.crownFromPhoto[${k}]`, i = face.houses.findIndex(h => h.pandId === c?.pand);
    if (i < 0) { problems.push(`${at}: pand ${c?.pand} is not on this face`); continue; }
    if (!c.evidence) problems.push(`${at}: needs evidence (why the photo crown beats the authored one)`);
    if (c.front !== undefined && intents[i] && !intents[i].fronts.some(f => f.id === c.front)) problems.push(`${at}.front: ${c.front} is not a front of ${c.pand.slice(-6)}`);
    const key = `${c.pand}/${c.front ?? '*'}`;
    if (photoSeen.has(key)) problems.push(`${at}: ${key} listed twice`);
    photoSeen.add(key);
  }
  const roof = face?.continuity?.roof;
  if (roof !== undefined) {
    if (!['recipe', 'survey'].includes(roof?.source)) problems.push('continuity.roof.source must be "recipe" or "survey"');
    for (const p of roof?.keepSurvey ?? []) if (!pands.has(p)) problems.push(`continuity.roof.keepSurvey lists ${p}, not on this face`);
    if (roof?.pitchDeg !== undefined && !(roof.pitchDeg >= 15 && roof.pitchDeg <= 80)) problems.push('continuity.roof.pitchDeg: 15-80 degrees');
    if (roof?.keepSurvey?.length && !roof.evidence) problems.push('continuity.roof.keepSurvey needs evidence (why those pands keep the 3DBAG roof)');
  }
  if (face?.continuity?.partyClip !== undefined && typeof face.continuity.partyClip !== 'boolean') problems.push('continuity.partyClip must be boolean');
  (face?.continuity?.level ?? []).forEach((g, k) => {
    if (!Array.isArray(g?.pands) || g.pands.length < 2 || g.pands.some(p => !pands.has(p))) problems.push(`continuity.level[${k}].pands: two or more pands of this face`);
    if (!g?.evidence) problems.push(`continuity.level[${k}] needs evidence (what shows one level)`);
  });
  const sl = face?.continuity?.streetLevelPands;
  if (sl !== undefined) {
    if (face.continuity.streetLevel !== 'shared') problems.push('continuity.streetLevelPands: only with streetLevel "shared"');
    if (!Array.isArray(sl?.pands) || !sl.pands.length || sl.pands.some(p => !pands.has(p))) problems.push('continuity.streetLevelPands.pands: pands of this face');
    if (!sl?.evidence) problems.push('continuity.streetLevelPands needs evidence (what on the strip shows the shared street level)');
  }
  const we = face?.continuity?.wallExposure;
  if (we !== undefined && !(we && typeof we === 'object' && we.reference === 'palette' && typeof we.evidence === 'string' && we.evidence.length > 0 && Object.keys(we).every(k => k === 'reference' || k === 'evidence'))) problems.push('continuity.wallExposure: {reference: "palette", evidence} (the captures the palette was measured on)');
  const rc = face?.continuity?.rowCoherence;
  if (rc !== undefined && rc !== false && !(rc && typeof rc === 'object' && typeof rc.thresholdM === 'number' && rc.thresholdM >= 0.2 && rc.thresholdM <= 3)) problems.push('continuity.rowCoherence: false, or {thresholdM} between 0.2 and 3 m');
  problems.push(...canopyProblems(face, intents), ...ownModelProblems(face));
  if (problems.length) throw Error(`Invalid block face ${face?.id ?? '?'}:\n - ${problems.join('\n - ')}`);
  return face;
}
