/**
 * `kind: large` fit: intent + facts → `LargeBuildingRecipe` (a block-kit surface set and spec plus per-wall-group
 * component placements). Deterministic; every metre comes from the facts:
 *
 * - massing: the 3DBAG LoD2.2 walls and roofs verbatim (local metres, X east, Z south, Y up from `b3_h_maaiveld`);
 * - wall groups: the intent lists 3DBAG wall-surface indices; a block-kit panel (coplanar, edge-connected surfaces)
 *   takes the group holding most of its surfaces, unlisted panels take `otherWalls` (default blank);
 * - storeys: the group's widest ground-touching panel sets the eaves (highest line where the wall still spans 85% of
 *   its width); storey count from the intent, else the civic default (4.2 m before 1945, 3.6 m after); a shop or
 *   glazed ground floor is 1.25 storeys, a pre-1945 one 1.15; flat-topped walls keep 0.5 m of parapet;
 * - bays: `baysPerStorey` across the widest panel, else the system's default pitch; other panels share that pitch;
 * - entrance on the widest panel's middle bay (or `entrance.bay`), garage doors from its right end;
 * - roof plant: a lift overrun and a plant box at the most interior points of the largest flat roof.
 */
import {fitJulietRails, fitWindowHeads} from '../blockBuilding/windowTrim.ts';
import {ROOF_COLOURS} from './fit.ts';
import type {BuildingFacts} from './facts.ts';
import {resolveOtherWalls} from './otherWalls.ts';
import {LIKE_MIN_WIDTH_M, likeFrontsIntent, photographed, type PaintedWindow} from './likeFronts.ts';
import {OTHER_LIKE_FRONTS, OTHER_WINDOW_GRID, swatch, type LargeBuildingIntent, type LargeWallIntent, type RoofMaterial} from './intent.ts';
import {buildHost, insidePanel, pointInRing, type Panel} from '../blockBuilding/panels.ts';
import {MeshBuilder} from '../blockBuilding/mesh.ts';
import type {P3, SurfaceSet} from '../blockBuilding/types.ts';
import type {BlockSpec, System} from '../blockBuilding/spec.ts';
import {ARCADE_PROPORTIONS, DEFAULT_PITCH_M, largeSystem, LOGGIA, LOGGIA_BAND, PLINTH, SOUTERRAIN, type ArcadeFit, type LargeGround, type LargeSystemName} from '../blockBuilding/systems.ts';
import {panelRuns, runBayAxes, runLights} from '../blockBuilding/curve.ts';
import type {Lantern} from '../blockBuilding/components.ts';
import {MESH_SCREEN} from '../blockBuilding/components.ts';
import {CLADDING, PANEL_ROW_M, claddingHeights, type CladdingFit} from '../blockBuilding/cladding.ts';
import {wallFamilyCladding} from './wallFamily.ts';
import {fitArcadePiers, type ArcadePiersFit} from '../blockBuilding/arcadePiers.ts';
import {fitWindowBox, type WindowBoxFit} from '../blockBuilding/windowBox.ts';
import type {SignBoardFit} from '../blockBuilding/signBoards.ts';
import {TERRACE, type TerraceFit, type WallLightFit} from '../blockBuilding/wallFeatures.ts';
import {fitGallery, type GalleryFit} from '../blockBuilding/gallery.ts';
import {fitBoxBalconies, type BoxBalconyFit} from '../blockBuilding/boxBalcony.ts';
import {fitBowBalconies, type BowBalconyFit} from '../blockBuilding/bowBalcony.ts';
import {fitBalconyBands, type BalconyBandsFit} from '../blockBuilding/balconyBands.ts';
import {fitStackedBlocks, type StackedBlocksFit} from '../blockBuilding/stackedBlocks.ts';
import type {StoneDressings} from '../blockBuilding/dressings.ts';
import {roofHeightAt} from './facts.ts';
import {prepareShell, strictMergeClasses, type ShellRepairReport} from './shellRepair.ts';
import {levelRoofAbove, rooftopLevel, type RoofLevelReport} from './roofLevel.ts';
import {tidyRoof, type RoofTidyReport} from './roofTidy.ts';
import {houseCuts, rowCoherence, spanEaves, spanTop} from './rowSplit.ts';
import {houseCountsOwnBays, houseSystemFit} from './houseComponents.ts';
import {loggiaBackItems} from '../blockBuilding/loggia.ts';
import {fitFacePanels, type FacePanelFit} from '../blockBuilding/facePanels.ts';

/** The kit's dark glass, when the intent has no (measured) `palette.glass`. */
/**
 * A clear glass balustrade (`balconies.pane: "clearGlass"`, `terraces.glassRail: "clear"`): the glass cell in this pale
 * blue-grey, drawn as authored (a measured-glass tint), so the rail reads as light reflecting glass, not a dark window.
 */
export const CLEAR_GLASS = '#c6d2d6';

/** The block-kit slot of a large house's unlisted walls under `otherWalls: 'window-grid'` (painted like `wall`). */
export const WINDOW_GRID_WALL_SLOT = 'wall@grid';
export const KIT_GLASS = '#2a3a42';

/** A split fraction of a panel snapped to the nearest bay boundary (bays of ~`pitchM` filling the panel; never the ends). */
export function splitAtBay(uMin: number, uMax: number, pitchM: number, at: number): number {
  const W = uMax - uMin, n = Math.max(2, Math.round(W / Math.max(0.5, pitchM))), k = Math.max(1, Math.min(n - 1, Math.round(at * n)));
  return r3(uMin + k / n * W);
}
/** A stacked-block balcony's glass balustrade as it reads from the street: a pale grey-green sheet (Blend 2023 photo). */
export const STACKED_BLOCK_RAIL = '#c3cdcb';
/** Window reveal depth (m) for the large tier. */
export const LARGE_RECESS_M = 0.18;
export const CROSS_SIZE_M = {small: 1.4, medium: 2.2, large: 3.2} as const;
export const CIVIC_STOREY_M = {pre1945: 4.2, post1945: 3.6};
/** Default tint of a `render` wall group without its own palette colour. */
export const RENDER_WHITE = '#f1eee6';

export interface PlantBox { centre: [number, number]; baseY: number; size: [number, number, number]; angleRad: number; kind: 'lift-overrun' | 'plant' }
export interface LargeGroupFit {
  /** a wall group `otherWalls: 'like-fronts'` added (likeFronts.ts), not one the intent describes */
  likeFront?: true;
  index: number; system: LargeSystemName; specSystem: string;
  panels: number[]; surfaces: number[]; mainPanel: number | null; bearingDeg: number | null;
  widthM: number; eavesM: number; flatTop: boolean; storeys: number; storeyHeightsM: number[]; lines: number[];
  bays: number; pitchM: number; ground: LargeGround; cornice: boolean; deepBars?: boolean;
  /** second wall colour right of `uM` on the main panel (intent `wallSplit`, at a bay boundary; slot `wall@g<i>/r`) */
  split?: {panel: number; uM: number; slot: string};
  /** perforated-brick screen lattice over the group's walls */
  screen?: boolean;
  /** layered curtain wall: opaque spandrel panels (fractions of an upper storey over each floor line and under the next) in `slot` */
  spandrels?: {sill: number; head: number; slot: string};
  /** layered curtain wall: opaque floor bands `share` of a storey tall, centred `lift` of a storey over each floor line (and under the roof edge with `roof`), in `slot` */
  floorBands?: {share: number; lift: number; roof: boolean; slot: string};
  /** layered screen panels over the wall on `storeys` (intent `meshScreen`): `from`..`to` of each storey, panels `joint` m apart, in `slot` */
  meshScreen?: {storeys: number[]; from: number; to: number; joint: number; slot: string};
  /** mesh plinth panel slot when the group colours it (palette.plinth); default the door slot */
  plinthSlot?: string;
  entrance: {panel: number; bay: number; storeys: number; canopy: boolean; portal?: boolean} | null;
  /** storeys faced in stone, banded end pilasters (with the darker band slot) */
  stoneStoreys?: number[]; pilasters?: string;
  /** storeys faced in another brick colour (`painted@g<i>s<k>` slots, the brick texture) */
  brickStoreys?: {storeys: number[]; slot: string}[];
  /** stone dressings (intent `dressings`, drawn by blockBuilding/dressings.ts) and their slot: the group's stone, or `dress@g<i>` in `dressings.colour` */
  dressings?: StoneDressings & {slot: string};
  /** `slot`: the group's garage door colour (`palette.garage`, `door@garage<i>`); absent: the door slot */
  garage: {panel: number; bays: number[]; slot?: string} | null;
  signage: {text: string; colour: string; mount: 'fascia' | 'wall' | 'glazing' | 'canopy' | 'cornice'; along?: [number, number]; up?: [number, number]} | null;
  police: {stripe: boolean; lamp: boolean} | null;
  /** loading-door axis (bay % every === first) and the name boards over its ground portals on the main panel */
  hoist?: {every: number; first: number} | {bays: number[]};
  nameBoards?: string[];
  /** St Andrew's crosses stacked down a top corner of the main panel (slot `cross@g<index>`) */
  crosses?: {count: number; sizeM: number; side: 'left' | 'right'};
  /** `curve`: the linked facet runs carrying one bay rhythm (panel indices left to right, arc length, turn, bays) */
  curve?: {panels: number[]; lengthM: number; turnDeg: number; bays: number}[];
  slots: {wall: string; frame: string; stone: string; glass: string; door: string; curtain: string; sign: string};
  /** glazed-hall: brick base top (m) and the mullion grid (lights per bay, rows) */
  hall?: {baseM: number; lights: number; rows: number};
  /** glazed-columns: glass stripes over these bays (cycling per `bays`) from storey `from` */
  columns?: {bays: number[]; share: number; from: number; slabs: boolean; glass?: string};
  /** ground `arcade`: the fitted opening measures and whether the lintel band and pier facings are drawn */
  arcade?: ArcadeFit & {facing: boolean};
  /** loggias: the deepest loggia's back plane behind the wall face (m), so the likeness elevation sees its glazing */
  loggiaDepthM?: number;
  /** row split (intent `houses`): the main panel cut into houses, each with its own spec system, wall slot, eaves and crown */
  houses?: {panel: number; segs: LargeHouseFit[]};
  /** storeys drawn as ribbon bands (intent `ribbonStoreys`): a blank system with them is a front the photo judges */
  ribbonStoreys?: number[];
  /** render and accent panels on the main panel (intent `renderPanels` / `accentPanels`, blockBuilding/facePanels.ts) */
  facePanels?: FacePanelFit[];
  /** facade cladding (intent `cladding`, blockBuilding/cladding.ts): heights, profile and its sheet and line slots */
  cladding?: CladdingFit;
  /** free-standing piers and beam over a storey band on their own pitch (intent `arcadePiers`, blockBuilding/arcadePiers.ts), in the group's stone */
  arcadePiers?: ArcadePiersFit;
  /** a projecting glazed window box over a span of bays on one storey (intent `windowBox`, blockBuilding/windowBox.ts) */
  windowBox?: WindowBoxFit;
  /** flat sign boards on the main panel (intent `signBoards`, blockBuilding/signBoards.ts) */
  signBoards?: SignBoardFit[];
  /** more lettering on the main panel (intent `signs`): text, band and its `sign@g<i>k<k>` slot */
  signs?: {text: string; along: [number, number]; up: [number, number]; slot: string}[];
  /** framed glazed slots on the main panel (intent `wallLights`) */
  wallLights?: WallLightFit[];
  /** terrace floors (intent `terraces`) in `terrace@g<i>`, the rail in `rail@tg<i>` */
  terraces?: TerraceFit;
  /** a false front over the panels whose top rises above their eaves (intent `falseFront`), in this slot */
  falseFront?: {slot: string};
  /** open galleries (verandas) over a span of bays of the main panel (intent `gallery`, blockBuilding/gallery.ts), one entry per gallery */
  gallery?: GalleryFit[];
  /** closed box balconies on scattered (storey, bay) cells of the main panel (intent `boxBalconies`, blockBuilding/boxBalcony.ts) */
  boxBalconies?: BoxBalconyFit;
  /** a stack of round balconies on or beside the main panel (intent `bowBalconies`, blockBuilding/bowBalcony.ts) */
  bowBalconies?: BowBalconyFit;
  /** continuous balcony slabs with parapets on listed storeys, over every panel of the group (intent `balconyBands`, blockBuilding/balconyBands.ts) */
  balconyBands?: BalconyBandsFit;
  /** stacked offset blocks and recessed balconies, storey by storey on the main panel (intent `stackedBlocks`, blockBuilding/stackedBlocks.ts) */
  stackedBlocks?: StackedBlocksFit;
  /** mansard storeys and their slate-textured slot */
  mansard?: {storeys: number[]; slot: string};
}
/** One house of a row split on the main panel (u in panel metres; bays numbered from `bayOffset` across the row). */
export interface LargeHouseFit {
  u0: number; u1: number; system: string; slot: string; eavesM: number; topM: number; storeys: number; lines: number[]; bays: number; bayOffset: number; pitchM: number;
  crown: 'cornice' | 'flat' | 'gable';
  /** the 3DBAG eaves when row coherence clamped it to the row line */
  clampedFromM?: number;
  /** intent `houses[].dress`: the house's own dressings and their slot (drawn clipped to [u0, u1]) */
  dress?: StoneDressings & {slot: string};
  /** intent `houses[].brickStoreys`: facings in another brick, clipped to [u0, u1] */
  brickStoreys?: {storeys: number[]; slot: string}[];
  /** intent `houses[].ground`: the house's own ground system (its fascia follows it) */
  ground?: string;
  /** the house has bay-indexed fields of its own (`houseCountsOwnBays`): its rows' per-bay cycles count from its left bay */
  localBays?: true;
}
export interface LargeBuildingRecipe {
  /** the painted window of a courtyard wall's slot (likeFronts.ts `courtyardWalls`) */
  gridSlots?: Record<string, PaintedWindow & {frame: string}>;
  id: string; pandId: string; anchorRD: [number, number]; set: SurfaceSet; spec: BlockSpec;
  /** group index per panel (`-1` = otherWalls) */
  panelGroup: number[];
  /** group index per `set.walls` entry: the compose `mergeKey`, so panels never span two groups (with `shellRepair`, (group + 1) * 100000 + strict coplanar class) */
  wallGroup: number[];
  groups: LargeGroupFit[]; other: {system: LargeSystemName; specSystem: string; /** `otherWalls: 'window-grid'`: the unlisted walls' slot (WINDOW_GRID_WALL_SLOT) */ windowGrid?: true};
  roofPlant: PlantBox[]; recessM: number;
  roof: LargeRoofFit;
  wallMaterial: 'brick' | 'stucco';
  /** per-panel spec system replacing the group's (curved runs: bay axes along the arc); only present when a group opts in */
  panelSystem?: Record<number, string>;
  /** roof lanterns (`walls[].lantern`), local metres; only present when a group asks for one */
  lanterns?: Lantern[];
  /** recipe material slot per block-kit wall slot of a group with its own `wallMaterial` (only present when a group sets one) */
  slotMaterial?: Record<string, string>;
  /**
   * block-kit slots whose colour was measured from the photo (intent `measured.groups`: the group's own wall, glass,
   * wall-split and arch-ring slots): exported with `tintSource: "measured"` so the city look draws them as is; only present
   * when the intent is measured
   */
  measuredSlots?: string[];
}
export interface LargeFitReport {
  groups: {index: number; system: string; panels: number; surfaces: number; widthM: number; eavesM: number; storeys: number; storeyHeightsM: number[]; bays: number; pitchM: number; entrance: boolean; garageDoors: number}[];
  panels: {index: number; group: number; system: string; widthM: number; heightM: number; bearingDeg: number; surfaces: number[]}[];
  unlistedSurfaces: number[];
  warnings: string[];
  /** only with `shellRepair` / `footprint: "bag"` (shellRepair.ts) */
  shellRepair?: ShellRepairReport;
  /** only with `otherWalls: 'like-fronts'`: how many walls repeat a described front */
  likeFronts?: number;
  /** only with `roof.levelRooftop` (roofLevel.ts) */
  roofLevel?: RoofLevelReport;
  /** only with `roof.tidy` (roofTidy.ts) */
  roofTidy?: RoofTidyReport;
}

/**
 * The roof's materials: `material` by default; `flat` for the default's flat class; `regions` = the intent's
 * `roof.surfaces`, each 3DBAG roof plane as its local plan rings (X east, Z south) and height range, so a roof triangle
 * is matched to the plane it was cut from (largeCompile `roofMaterialOf`). `flat` and `regions` only when the intent sets them.
 */
export interface LargeRoofFit {
  material: RoofMaterial;
  flat?: RoofMaterial;
  /** measured colour of the flat class outside `regions` (intent `roof.flatHex`), lower case */
  flatHex?: string;
  /** measured colour of the default material's steep and low classes (intent `roof.pitchedHex`), lower case */
  pitchedHex?: string;
  regions?: {material: RoofMaterial; surface: number; rings: [number, number][][]; yMin: number; yMax: number}[];
}

/** Intent `roof` → `LargeRoofFit`; every listed surface must be a roof plane of the facts. */
export function largeRoofFit(roof: LargeBuildingIntent['roof'], facts: BuildingFacts, anchorRD: [number, number]): LargeRoofFit {
  const fit: LargeRoofFit = {material: roof?.material ?? 'bitumen'};
  if (roof?.flat) fit.flat = roof.flat;
  if (roof?.flatHex) fit.flatHex = roof.flatHex.toLowerCase();
  if (roof?.pitchedHex) fit.pitchedHex = roof.pitchedHex.toLowerCase();
  if (!roof?.surfaces?.length) return fit;
  const [ax, ay] = anchorRD, g = facts.heights.groundNAP;
  const byNumber = new Map(facts.roofsRD.map(r => [Number(r.surfaceId.split(':').at(-1)), r]));
  fit.regions = roof.surfaces.flatMap(s => s.roofSurfaces.map(n => {
    const r = byNumber.get(n);
    if (!r) throw Error(`${facts.pandId}: roof.surfaces lists ${n}, not a 3DBAG roof surface of this pand (roof-dump.ts --surfaces)`);
    const ys = r.ringsRD[0].map(p => p[2] - g);
    return {material: s.material, surface: n, rings: r.ringsRD.map(ring => ring.map(p => [r3(p[0] - ax), r3(ay - p[1])] as [number, number])), yMin: r3(Math.min(...ys)), yMax: r3(Math.max(...ys))};
  }));
  return fit;
}

const r3 = (v: number) => Math.round(v * 1000) / 1000;
/** #rrggbb scaled by k (k < 1 darker). */
const shade = (hex: string, k: number) => '#' + [1, 3, 5].map(i => Math.round(Math.min(255, parseInt(hex.slice(i, i + 2), 16) * k)).toString(16).padStart(2, '0')).join('');
export const bearingOfNormal = (n: number[]) => (Math.atan2(n[0], -n[2]) * 180 / Math.PI + 360) % 360;

/**
 * 3DBAG facts → block-kit surface set in local metres around the BAG footprint centroid. `groundClamp` (intent opt-in):
 * wall and roof vertices under the 3DBAG ground are lifted to it and faces left lying on the ground dropped (De Hallen's
 * LoD2.2 has a sunken ramp, roofs and walls 0.4-0.8 m into the ground, which the GLB audit fails as below-ground).
 */
export function largeSurfaceSet(facts: BuildingFacts, opts: {groundClamp?: boolean} = {}): {set: SurfaceSet; anchorRD: [number, number]} {
  if (!facts.wallsRD?.length) throw Error(`${facts.pandId}: facts have no wallsRD; rerun facts.ts with --large`);
  const all = facts.bagFootprintRD.flat(), g = facts.heights.groundNAP;
  const anchorRD: [number, number] = [Math.round(all.reduce((s, p) => s + p[0], 0) / all.length * 100) / 100, Math.round(all.reduce((s, p) => s + p[1], 0) / all.length * 100) / 100];
  const [ax, ay] = anchorRD, loc = (p: number[]): P3 => [r3(p[0] - ax), r3(p[2] - g), r3(ay - p[1])];
  const set: SurfaceSet = {
    pandId: facts.pandId, anchor: anchorRD, groundNap: g, heightMax: facts.heights.roofMaxM, constructionYear: facts.heights.builtYear,
    walls: !opts.groundClamp ? facts.wallsRD.map(w => ({rings: w.ringsRD.map(r => r.map(loc)), onFootprintEdge: w.onFootprintEdge, surface: w.surface}))
      : facts.wallsRD.map(w => ({rings: w.ringsRD.map(r => r.map(loc).map(([x, y, z]): P3 => [x, Math.max(0, y), z])), onFootprintEdge: w.onFootprintEdge, surface: w.surface}))
        .filter(w => w.rings[0].some(p => p[1] > 0.01)),
    roofs: !opts.groundClamp ? facts.roofsRD.map(r => ({rings: r.ringsRD.map(ring => ring.map(loc)), slopeDeg: r.slopeDeg}))
      : facts.roofsRD.map(r => ({rings: r.ringsRD.map(ring => ring.map(loc).map(([x, y, z]): P3 => [x, Math.max(0, y), z])), slopeDeg: r.slopeDeg}))
        .filter(r => r.rings[0].some(p => p[1] > 0.01)),
    ground: facts.surveyFootprintPolygonsRD.map(poly => ({rings: poly.map(ring => ring.map(p => [r3(p[0] - ax), 0, r3(ay - p[1])] as P3))})),
    neighbours: (facts.neighboursRD ?? []).map(n => ({id: n.id, height: n.heightM, ring: n.ringRD.map(p => [r3(p[0] - ax), r3(ay - p[1])] as [number, number])})),
  };
  return {set, anchorRD};
}

/** Highest height at which the panel still spans 85% of its width (gable walls: the eaves, not the apex). */
export function panelEaves(p: Panel): number {
  const W = p.uMax - p.uMin;
  for (let v = p.vMax - 0.05; v > p.vMin + 0.5; v -= 0.1) {
    let hit = 0;
    for (let k = 0; k < 40; k++) if (insidePanel(p, [p.uMin + W * (k + 0.5) / 40, v])) hit++;
    if (hit >= 34) return Math.min(p.vMax, v + 0.05);
  }
  return p.vMax;
}

/** Storey lines: N storeys under `eaves` (ground storey `gw` units tall), then the same unit up to `maxTop`. */
export function storeyLines(eaves: number, flatTop: boolean, storeys: number | undefined, civicM: number, gw: number, maxTop: number, parapetM?: number, weights?: Record<number, number>) {
  const parapet = parapetM ?? (flatTop ? 0.5 : 0.15), usable = Math.max(2.5, eaves - parapet);
  if (weights && Object.keys(weights).length) return weightedLines(usable, storeys, civicM, gw, maxTop, weights);
  const n = storeys ?? Math.max(1, Math.round(usable / civicM - (gw - 1)));
  const unit = usable / (n - 1 + gw), ground = unit * gw;
  const lines = [0, ground];
  for (let k = 1; k < n; k++) lines.push(ground + unit * k);
  // The last entry is the wall top (compose drops it and closes the top floor at the panel's own top).
  while (lines[lines.length - 1] + unit < maxTop - 1.0) lines.push(lines[lines.length - 1] + unit);
  lines.push(Math.max(maxTop, lines[lines.length - 1] + 0.01));
  return {lines: lines.map(r3), storeys: n, heights: [ground, ...Array(n - 1).fill(unit)].map(r3)};
}

/**
 * Storey lines with some upper storeys `weights[k]` units tall (a glazed plinth storey over the ground, intent
 * `plinth.factor`): N storeys under the usable height, the ground `gw` units, storey k `weights[k]` (default 1).
 */
function weightedLines(usable: number, storeys: number | undefined, civicM: number, gw: number, maxTop: number, weights: Record<number, number>) {
  const extra = Object.entries(weights).reduce((a, [, v]) => a + (v - 1), 0);
  const n = storeys ?? Math.max(1, Math.round(usable / civicM - (gw - 1) - extra));
  const wt = (k: number) => (k === 0 ? gw : weights[k] ?? 1);
  let sum = 0;
  for (let k = 0; k < n; k++) sum += wt(k);
  const unit = usable / sum, heights = Array.from({length: n}, (_, k) => unit * wt(k)), lines = [0];
  for (const h of heights) lines.push(lines[lines.length - 1] + h);
  while (lines[lines.length - 1] + unit < maxTop - 1.0) lines.push(lines[lines.length - 1] + unit);
  lines.push(Math.max(maxTop, lines[lines.length - 1] + 0.01));
  return {lines: lines.map(r3), storeys: n, heights: heights.map(r3)};
}

/** Another group's storey lines, re-closed at this group's top (more storeys at the same height where it is taller). */
export function alignLines(ref: ReturnType<typeof storeyLines>, maxTop: number): ReturnType<typeof storeyLines> {
  const lines = ref.lines.slice(0, ref.storeys + 1), unit = ref.heights[ref.heights.length - 1] ?? ref.heights[0];
  while (lines[lines.length - 1] + unit < maxTop - 1.0) lines.push(r3(lines[lines.length - 1] + unit));
  lines.push(Math.max(maxTop, lines[lines.length - 1] + 0.01));
  return {lines: lines.map(r3), storeys: ref.storeys, heights: ref.heights};
}

function polyArea(ring: number[][]) { let a = 0; for (let i = 0; i < ring.length; i++) { const p = ring[i], q = ring[(i + 1) % ring.length]; a += p[0] * q[1] - q[0] * p[1]; } return Math.abs(a) / 2; }
function segDist(p: number[], a: number[], b: number[]) {
  const dx = b[0] - a[0], dy = b[1] - a[1], den = dx * dx + dy * dy, t = den ? Math.max(0, Math.min(1, ((p[0] - a[0]) * dx + (p[1] - a[1]) * dy) / den)) : 0;
  return Math.hypot(p[0] - a[0] - t * dx, p[1] - a[1] - t * dy);
}

/** Lift overrun at the most interior point of the largest flat roof, a plant box at the next one >= 4 m away. */
export function placeRoofPlant(set: SurfaceSet): PlantBox[] {
  const flats = set.roofs.map(r => ({r, ring: r.rings[0].map(p => [p[0], p[2]]), holes: r.rings.slice(1).map(h => h.map(p => [p[0], p[2]])), y: Math.max(...r.rings[0].map(p => p[1]))}))
    .filter(f => f.r.slopeDeg < 5 && polyArea(f.ring) >= 40).sort((a, b) => polyArea(b.ring) - polyArea(a.ring) || b.y - a.y);
  const best = flats[0]; if (!best) return [];
  const rings = [best.ring, ...best.holes];
  let longest = 0, angle = 0;
  best.ring.forEach((p, i) => { const q = best.ring[(i + 1) % best.ring.length], l = Math.hypot(q[0] - p[0], q[1] - p[1]); if (l > longest) { longest = l; angle = Math.atan2(q[1] - p[1], q[0] - p[0]); } });
  const xs = best.ring.map(p => p[0]), zs = best.ring.map(p => p[1]), cand: {p: [number, number]; d: number}[] = [];
  for (let x = Math.min(...xs) + 0.25; x < Math.max(...xs); x += 0.5) for (let z = Math.min(...zs) + 0.25; z < Math.max(...zs); z += 0.5) {
    const p: [number, number] = [r3(x), r3(z)];
    if (!pointInRing(p, best.ring as [number, number][]) || best.holes.some(h => pointInRing(p, h as [number, number][]))) continue;
    cand.push({p, d: Math.min(...rings.flatMap(r => r.map((a, i) => segDist(p, a, r[(i + 1) % r.length]))))});
  }
  cand.sort((a, b) => b.d - a.d || a.p[0] - b.p[0] || a.p[1] - b.p[1]);
  const out: PlantBox[] = [];
  const lift = cand.find(c => c.d >= 2.4);
  if (lift) out.push({centre: lift.p, baseY: best.y, size: [2.6, 2.4, 2.2], angleRad: angle, kind: 'lift-overrun'});
  const plant = cand.find(c => c.d >= 2.0 && (!lift || Math.hypot(c.p[0] - lift.p[0], c.p[1] - lift.p[1]) >= 4.5));
  if (plant) out.push({centre: plant.p, baseY: best.y, size: [3.2, 1.6, 1.3], angleRad: angle, kind: 'plant'});
  return out;
}

const SYSTEM_SLOT = (k: number | 'o') => `g${k}`;

/** Roof lantern size (m, square) and how far it rises over the highest roof point under it. */
export const LANTERN = {sizeM: 2.4, riseM: 3.0};
/**
 * Lantern behind a wall panel: walk inward from the panel's middle (0.25 m steps, up to 30 m) over the 3DBAG roofs and
 * centre the lantern on the highest roof point, on the panel's axes; its base at the lowest roof point under its
 * corners (so it sits in a pitched roof), its top `riseM` over the highest.
 */
export function placeLantern(facts: BuildingFacts, anchorRD: [number, number], p: Panel): Lantern | null {
  const [ax, ay] = anchorRD, g = facts.heights.groundNAP, um = (p.uMin + p.uMax) / 2;
  const at = (u: number, d: number): [number, number] => [p.o[0] + p.r[0] * u + p.n[0] * d, p.o[2] + p.r[2] * u + p.n[2] * d];
  const roof = ([x, z]: [number, number]) => roofHeightAt(facts.roofsRD, [ax + x, ay - z], g);
  let best: {d: number; h: number} | null = null;
  for (let d = -0.5; d >= -30; d -= 0.25) { const h = roof(at(um, d)); if (h !== null && (!best || h > best.h + 1e-6)) best = {d, h}; }
  if (!best) return null;
  const s = LANTERN.sizeM / 2, corners: [number, number][] = [[-s, -s], [s, -s], [s, s], [-s, s]].map(([du, dd]) => at(um + du, best!.d + dd));
  const hs = corners.map(roof).filter((h): h is number => h !== null);
  if (hs.length < 4) return null;
  const c = at(um, best.d);
  return {centre: [r3(c[0]), r3(c[1])], baseY: r3(Math.min(...hs) - 0.1), topY: r3(Math.max(best.h, ...hs) + LANTERN.riseM), size: LANTERN.sizeM, angleRad: +Math.atan2(p.r[2], p.r[0]).toFixed(6)};
}

/** The 3DBAG shell (1-based) of each surface-set wall: multi-shell pands number each shell's surfaces from 1 in facts order, so a surface index not above the previous one starts the next shell. */
export function shellOfWalls(walls: readonly {surface?: number}[]): number[] {
  const out: number[] = [];
  walls.forEach((w, wi) => out.push(wi === 0 ? 1 : out[wi - 1] + (w.surface! <= walls[wi - 1].surface! ? 1 : 0)));
  return out;
}

/**
 * The facts the fit works on: the shell-repaired facts when the intent opts in (shellRepair.ts), else the input.
 * `described`: how many of the walls a photo describes (`like-fronts` adds copies after them); only those pin the roof.
 */
export function largeShellFacts(intent: LargeBuildingIntent, facts: BuildingFacts, described = intent.walls.length): {facts: BuildingFacts; shell?: ShellRepairReport; roofLevel?: RoofLevelReport; roofTidy?: RoofTidyReport} {
  const shelled: {facts: BuildingFacts; shell?: ShellRepairReport} = !intent.shellRepair && (intent.footprint ?? 'lod22') === 'lod22' ? {facts}
    : (r => ({facts: r.facts, shell: r.report}))(prepareShell(facts, {repair: !!intent.shellRepair, footprint: intent.footprint ?? 'lod22', ...(intent.shellClose ? {close: true} : {})}));
  const frontSurfaces = intent.walls.slice(0, described).flatMap(w => w.wallSurfaces);
  let out: {facts: BuildingFacts; shell?: ShellRepairReport; roofLevel?: RoofLevelReport; roofTidy?: RoofTidyReport} = shelled;
  if (intent.roof?.levelRooftop) {
    // roof.levelRooftop (roofLevel.ts): the rooftop above the photographed fronts becomes one flat level, after any shell repair
    const levelled = levelRoofAbove(shelled.facts, rooftopLevel(shelled.facts, frontSurfaces));
    out = {...shelled, facts: levelled.facts, roofLevel: levelled.report};
  }
  if (intent.roof?.tidy) {
    // roof.tidy (roofTidy.ts): level merge, sliver fold and spike clamp away from the photographed fronts
    const tidy = tidyRoof(out.facts, {frontSurfaces});
    out = {...out, facts: tidy.facts, roofTidy: tidy.report};
  }
  return out;
}

export interface LargeFit { recipe: LargeBuildingRecipe; report: LargeFitReport; facts: BuildingFacts; panels: Panel[] }

export function fitLarge(intent: LargeBuildingIntent, inputFacts: BuildingFacts): LargeFit {
  if (intent.otherWalls !== OTHER_LIKE_FRONTS) return fitLargeWalls(intent, inputFacts);
  // `like-fronts` (likeFronts.ts): fit the described walls first, then once more with the free unlisted walls as groups of their own
  const first = fitLargeWalls({...intent, otherWalls: OTHER_WINDOW_GRID}, inputFacts), {set, panelGroup, groups} = first.recipe;
  const surfaces = set.walls.map(w => w.surface!), shellOf = new Set(surfaces).size < surfaces.length ? shellOfWalls(set.walls) : undefined;
  const fronts = first.panels.map(p => ({panel: p, group: panelGroup[p.index], surfaces: p.walls.map(wi => surfaces[wi])}));
  const {intent: described, added, painted} = likeFrontsIntent(intent, fronts, groups, shellOf && (i => shellOf[first.panels[i].walls[0]]), p => photographed(p, inputFacts.photoWindows ?? [], first.recipe.anchorRD));
  const {recipe, report, facts, panels} = fitLargeWalls(described, inputFacts, intent.walls.length), like = recipe.groups.slice(intent.walls.length);
  for (const g of like) g.likeFront = true;
  const grids = like.flatMap(g => { const w = painted.get(g.index); return w ? [[g.slots.wall, {...w, frame: recipe.spec.palette[g.slots.frame]}] as const] : []; });
  return {recipe: {...recipe, ...(grids.length ? {gridSlots: Object.fromEntries(grids)} : {})}, report: {...report, likeFronts: added.length}, facts, panels};
}

function fitLargeWalls(intent: LargeBuildingIntent, inputFacts: BuildingFacts, described = intent.walls.length): LargeFit {
  const {facts, shell, roofLevel, roofTidy} = largeShellFacts(intent, inputFacts, described);
  const warnings: string[] = [];
  const {set, anchorRD} = largeSurfaceSet(facts, intent.groundClamp ? {groundClamp: true} : {});
  const known = new Set(set.walls.map(w => w.surface!));
  const groupOfSurface = new Map<number, number>();
  intent.walls.forEach((w, gi) => w.wallSurfaces.forEach(s => {
    if (!known.has(s)) throw Error(`${intent.id}: walls[${gi}] lists surface ${s}, which is not a LoD2.2 wall of pand ${facts.pandId} (see scripts/building-recipes/walls.ts)`);
    groupOfSurface.set(s, gi);
  }));
  // Multi-shell pands number each 3DBAG shell's surfaces from 1 (facts order); a group with `shell` claims its surfaces in
  // that shell only. Without `shell` anywhere, every wall takes its surface's group as before (byte-identical).
  const byShell = intent.walls.some(w => w.shell !== undefined);
  if (byShell && set.walls.length !== facts.wallsRD!.length) throw Error(`${intent.id}: walls[].shell needs every LoD2.2 wall in the surface set (not with groundClamp dropping walls)`);
  const shellOf = shellOfWalls(set.walls);
  const groupOfWall = set.walls.map((w, wi) => {
    if (!byShell) return groupOfSurface.get(w.surface!);
    let g: number | undefined;
    intent.walls.forEach((iw, gi) => { if (iw.wallSurfaces.includes(w.surface!) && (iw.shell === undefined || iw.shell === shellOf[wi])) g = gi; });
    return g;
  });
  if (byShell) intent.walls.forEach((w, gi) => { if (w.shell !== undefined) for (const s of w.wallSurfaces) if (!set.walls.some((x, wi) => x.surface === s && shellOf[wi] === w.shell)) throw Error(`${intent.id}: walls[${gi}] lists surface ${s} of shell ${w.shell}, which has no such LoD2.2 wall (shells: ${Math.max(...shellOf)})`); });
  // Group per surface-set wall; coplanar walls of different groups stay separate panels.
  // shellRepair: panels merge only truly coplanar walls (strictMergeClasses), so a dissolved face cannot stray off a roof edge
  const strict = intent.shellRepair || intent.footprint === 'bag' || intent.footprint === 'core' ? strictMergeClasses(set.walls) : null;
  const wallGroup = set.walls.map((w, wi) => strict ? ((groupOfWall[wi] ?? -1) + 1) * 100000 + strict[wi] : groupOfWall[wi] ?? -1);
  const {panels} = buildHost(set, new MeshBuilder(), 'roof', 'wall', {deferWalls: true, mergeKey: wi => wallGroup[wi]});
  // Panel -> group: the group holding most of its surfaces (by area), ties to the lower group.
  const panelGroup = panels.map(p => {
    const votes = new Map<number, number>();
    for (const wi of p.walls) {
      const s = set.walls[wi].surface!, g = groupOfWall[wi];
      if (g === undefined) continue;
      const area = byShell ? facts.wallsRD![wi].areaM2 : facts.wallsRD!.find(w => w.surface === s)!.areaM2;
      votes.set(g, (votes.get(g) ?? 0) + area);
    }
    let best = -1, top = 0;
    for (const [g, a] of [...votes].sort((x, y) => x[0] - y[0])) if (a > top + 1e-9) { best = g; top = a; }
    const listed = p.walls.filter(wi => groupOfWall[wi] !== undefined).length;
    if (best >= 0 && listed < p.walls.length && p.uMax - p.uMin > 2) warnings.push(`panel ${p.index}: ${p.walls.length - listed} of ${p.walls.length} surfaces unlisted, panel follows walls[${best}]`);
    return best;
  });
  const year = facts.heights.builtYear, civicM = year !== null && year < 1945 ? CIVIC_STOREY_M.pre1945 : CIVIC_STOREY_M.post1945;
  const pal = intent.palette, groups: LargeGroupFit[] = [], systems: Record<string, System> = {};
  const palette: Record<string, string> = {
    wall: swatch(pal.brick), frame: swatch(pal.frame), door: swatch(pal.door), stone: swatch(pal.stone ?? 'sandstone'), glass: pal.glass ? swatch(pal.glass) : KIT_GLASS,
    roof: '#555555', 'police-blue': '#1d3f8f', 'police-white': '#eeeeea', plant: '#8d8c88', sign: swatch(pal.frame),
  };
  if (intent.walls.some(w => w.nameBoards?.length)) Object.assign(palette, {board: '#ecebe4', 'board-text': '#1c1c1c'});
  const measuredSlots: string[] = [], measuredGroups = new Set(intent.measured?.groups ?? []);
  const aligned = new Map<number, ReturnType<typeof storeyLines>>(), panelSystem: Record<number, string> = {}, slotMaterial: Record<string, string> = {}, lanterns: Lantern[] = [];
  intent.walls.forEach((w: LargeWallIntent, gi) => {
    const own = panels.filter(p => panelGroup[p.index] === gi);
    const ground = w.ground ?? (w.system === 'plinth-shopfronts' ? 'plinth-shopfronts' : 'system');
    const slots = {wall: 'wall', frame: 'frame', stone: 'stone', glass: 'glass', door: 'door', curtain: `curtain@g${gi}`, sign: `sign@g${gi}`};
    if (w.palette?.brick) { slots.wall = `wall@g${gi}`; palette[slots.wall] = swatch(w.palette.brick); }
    // Group wall material: its own wall slot, exported with that material slot (render: white unless the group says otherwise).
    if (w.wallMaterial) {
      if (slots.wall === 'wall') { slots.wall = `wall@g${gi}`; palette[slots.wall] = w.wallMaterial === 'render' ? RENDER_WHITE : palette.wall; }
      slotMaterial[slots.wall] = w.wallMaterial === 'render' ? 'stucco' : w.wallMaterial;
    }
    // Cladding (GitHub #49): the group's wall gets a slot of its own (its triangles move to the sheet slot after compose),
    // the sheet and its lines their own slots; an authored colour is a measured one.
    // a painted or metal wall family (wallFamily.ts, #146) compiles to the same cladding with its own `paint`-slot names
    const fam = w.wallFamily ? wallFamilyCladding(w.wallFamily) : undefined;
    const clad = w.cladding ?? fam, cladSlot = fam ? `${fam.slot}@g${gi}` : clad ? `${clad.kind === 'paint' ? 'painted' : 'clad'}@g${gi}` : undefined, cladLine = fam ? `${fam.lineSlot}@g${gi}` : clad ? `cladline@g${gi}` : undefined;
    if (clad && cladSlot && cladLine) {
      if (slots.wall === 'wall') { slots.wall = `wall@g${gi}`; palette[slots.wall] = palette.wall; }
      palette[cladSlot] = clad.colour ? swatch(clad.colour) : palette[slots.wall];
      palette[cladLine] = clad.lines ? swatch(clad.lines) : shade(palette[cladSlot], clad.kind === 'louvres' ? 0.45 : 0.78);
      if (clad.colour) measuredSlots.push(cladSlot);
      if (clad.lines) measuredSlots.push(cladLine);
    }
    if (w.palette?.frame) { slots.frame = `frame@g${gi}`; palette[slots.frame] = swatch(w.palette.frame); }
    if (w.palette?.stone) { slots.stone = `stone@g${gi}`; palette[slots.stone] = swatch(w.palette.stone); }
    if (w.palette?.glass) { slots.glass = `glass@g${gi}`; palette[slots.glass] = swatch(w.palette.glass); }
    let splitSlot: string | undefined;
    if (w.wallSplit) {
      if (slots.wall === 'wall') { slots.wall = `wall@g${gi}`; palette[slots.wall] = palette.wall; }
      splitSlot = `${slots.wall}/r`; palette[splitSlot] = swatch(w.wallSplit.brick);
      if (slotMaterial[slots.wall]) slotMaterial[splitSlot] = slotMaterial[slots.wall];
    }
    if (measuredGroups.has(gi)) { if (w.palette?.brick) measuredSlots.push(slots.wall); if (w.palette?.glass) measuredSlots.push(slots.glass); if (splitSlot) measuredSlots.push(splitSlot); }
    // The glass columns' own glazing (columns.glass): a glass slot of its own beside the punched windows' glass.
    const colGlass = w.columns?.glass ? `glass@g${gi}c` : undefined;
    if (colGlass) { palette[colGlass] = swatch(w.columns!.glass!); if (measuredGroups.has(gi)) measuredSlots.push(colGlass); }
    palette[slots.curtain] = palette[slots.frame];
    // Spandrel panels of a layered curtain wall: their own slot, the measured colour or the group's frame colour.
    // A coloured mesh plinth (palette.plinth): a matte panel slot of its own instead of the door slot.
    const plinthSlot = w.palette?.plinth ? `plinth@g${gi}` : undefined;
    if (plinthSlot) { palette[plinthSlot] = swatch(w.palette!.plinth!); if (measuredGroups.has(gi)) measuredSlots.push(plinthSlot); }
    const spandrelSlot = w.spandrels || w.floorBands ? `spandrel@g${gi}` : undefined;
    // A loggia balustrade in its own colour (loggias.colour): a rail slot (joinery) of its own; otherwise the frame slot.
    const railSlot = w.loggias?.colour ? `rail@g${gi}` : undefined;
    if (railSlot) palette[railSlot] = swatch(w.loggias!.colour!);
    // A loggia lining (blockBuilding/loggia.ts): the returns and back wall in a wall slot of their own (`wall@lg<g>`, the wall material).
    const liningSlot = (tag: string, c: string | undefined) => { if (!c) return undefined; const sl = `wall@lg${tag}`; palette[sl] = swatch(c); if (slotMaterial[slots.wall]) slotMaterial[sl] = slotMaterial[slots.wall]; return sl; };
    const loggiaLining = liningSlot(`${gi}`, w.loggias?.lining), loggiaItems = loggiaBackItems(w.loggias?.back);
    // Balcony rails in their own colour (black iron): a slot of their own, `rail@bg<i>`.
    const balconyRail = w.balconies?.colour ? `rail@bg${gi}` : undefined;
    if (balconyRail) palette[balconyRail] = swatch(w.balconies!.colour!);
    // opt-in balcony slab edge, glass pane and gallery posts in their own slots (absent: byte-identical)
    const balconyEdge = w.balconies?.edge ? `edge@bg${gi}` : undefined, balconyPane = w.balconies?.pane === 'glass' ? slots.glass : w.balconies?.pane === 'clearGlass' ? `clearglass@bg${gi}` : w.balconies?.pane ? `pane@bg${gi}` : undefined, balconyPost = w.balconies?.posts ? `post@bg${gi}` : undefined;
    if (balconyEdge) palette[balconyEdge] = swatch(w.balconies!.edge!);
    if (balconyPane && w.balconies!.pane === 'clearGlass') { palette[balconyPane] = CLEAR_GLASS; measuredSlots.push(balconyPane); } else if (balconyPane && w.balconies!.pane !== 'glass') palette[balconyPane] = swatch(w.balconies!.pane!);
    if (balconyPost) palette[balconyPost] = swatch(w.balconies!.posts!.colour);
    // A window box in its own frame colour and its deck slab (windowBox.frame, windowBox.deck): slots of their own.
    // A side light's own frame colour (sideLight.colour, GitHub #86) and loggia-band rails in their own colour: joinery slots of their own.
    const sashSlot = w.sideLight ? `frame@sl${gi}` : undefined;
    if (sashSlot) palette[sashSlot] = swatch(w.sideLight!.colour);
    const tiltSlot = (Array.isArray(w.tiltedBays) ? w.tiltedBays : w.tiltedBays ? [w.tiltedBays] : []).some(t => t.colour) ? `stone@tb${gi}` : undefined;
    if (tiltSlot) palette[tiltSlot] = swatch((Array.isArray(w.tiltedBays) ? w.tiltedBays : [w.tiltedBays!]).find(t => t.colour)!.colour!);
    const tiltOne = (t: NonNullable<LargeWallIntent['tiltedBays']> extends infer U ? U extends unknown[] ? U[number] : U : never) => {
      const {colour, ...rest} = t;
      return colour && tiltSlot ? {...rest, slot: tiltSlot} : rest;
    };
    const tiltFit = (t: NonNullable<LargeWallIntent['tiltedBays']>) => (Array.isArray(t) ? t.map(tiltOne) : tiltOne(t));
    const headSlot = w.windowHeads ? `stone@wh${gi}` : undefined, julietSlot = w.julietRails ? `frame@jr${gi}` : undefined;
    if (headSlot) palette[headSlot] = swatch(w.windowHeads!.colour);
    if (julietSlot) palette[julietSlot] = swatch(w.julietRails!.colour);
    const gpSlot = w.groundPiers ? `frame@gp${gi}` : undefined, gpPlinth = w.groundPiers?.plinth ? `frame@gpp${gi}` : undefined;
    if (gpSlot) palette[gpSlot] = swatch(w.groundPiers!.colour);
    if (gpPlinth) palette[gpPlinth] = swatch(w.groundPiers!.plinth!.colour);
    // Ribbon storeys: the band's own frame colour and its spandrel and head panels, slots of their own per entry (`frame@rs<g>k<k>`, `spandrel@rs<g>k<k>`, `spandrel@rh<g>k<k>`).
    const ribbonSlots = (w.ribbonStoreys ?? []).map((r, k) => {
      const frame = r.frame ? `frame@rs${gi}k${k}` : slots.frame, spandrel = r.spandrel ? `spandrel@rs${gi}k${k}` : undefined, head = r.head ? `spandrel@rh${gi}k${k}` : undefined;
      if (r.frame) palette[frame] = swatch(r.frame);
      if (spandrel) palette[spandrel] = swatch(r.spandrel!.colour);
      if (head) palette[head] = swatch(r.head!.colour);
      return {frame, spandrel, head};
    });
    const bandRail = (k: number) => { const c = w.loggiaBands?.[k]?.colour; if (!c) return slots.frame; const sl = `rail@lb${gi}k${k}`; palette[sl] = swatch(c); return sl; };
    const hallFrame = w.hallDoors?.frame ? `frame@hd${gi}` : undefined;
    if (hallFrame) palette[hallFrame] = swatch(w.hallDoors!.frame!);
    const boxFrame = w.windowBox?.frame ? `frame@wb${gi}` : undefined;
    if (boxFrame) palette[boxFrame] = swatch(w.windowBox!.frame!);
    const boxDeck = w.windowBox?.deck ? (w.windowBox.deck.colour ? `slab@wb${gi}` : slots.stone) : undefined;
    if (boxDeck && w.windowBox!.deck!.colour) palette[boxDeck] = swatch(w.windowBox!.deck!.colour);
    const screenSlot = w.meshScreen ? `screen@g${gi}` : undefined;
    if (screenSlot) { palette[screenSlot] = swatch(w.meshScreen!.colour); if (measuredGroups.has(gi)) measuredSlots.push(screenSlot); }
    if (spandrelSlot) { const bandColour = (w.spandrels ?? w.floorBands)!.colour; palette[spandrelSlot] = bandColour ? swatch(bandColour) : palette[slots.frame]; if (measuredGroups.has(gi) && bandColour) measuredSlots.push(spandrelSlot); }
    // Flush brick arch bands (arches / hoist): a shade darker than the group's brick.
    const arch = (w.arches || w.hoist) && (w.arches?.band ?? 'brick') === 'brick' ? `arch@g${gi}` : undefined;
    if (arch) palette[arch] = w.palette?.arch ? swatch(w.palette.arch) : shade(palette[slots.wall], 0.82);
    if (arch && slotMaterial[slots.wall]) slotMaterial[arch] = slotMaterial[slots.wall];
    const sign = w.signage === undefined ? null : typeof w.signage === 'string' ? {text: w.signage, colour: undefined, mount: undefined} : w.signage;
    if (w.crosses) palette[`cross@g${gi}`] = swatch(w.crosses.colour ?? '#d9534f');
    palette[slots.sign] = swatch(sign?.colour ?? (w.police ? '#1d3f8f' : pal.frame));
    // Widest panel that reaches the ground carries the entrance, garage doors and the bay count.
    // `mainSurface` (opt-in): the panel holding that 3DBAG surface, when the widest one is a 3DBAG artefact.
    const named = w.mainSurface !== undefined ? own.find(p => p.walls.some(wi => set.walls[wi].surface === w.mainSurface)) : undefined;
    if (w.mainSurface !== undefined && !named) throw Error(`${intent.id}: walls[${gi}].mainSurface ${w.mainSurface} is not on a panel of this group`);
    const main = named ?? [...own].sort((a, b) => Number(b.vMin < 0.6) - Number(a.vMin < 0.6) || (b.uMax - b.uMin) - (a.uMax - a.uMin) || a.index - b.index)[0];
    if (!main) warnings.push(`walls[${gi}]: no panel takes this group (its surfaces are minorities of other panels)`);
    const widthM = main ? main.uMax - main.uMin : 0, eaves = main ? panelEaves(main) : 0, flatTop = main ? main.vMax - eaves < 0.5 : true;
    const plinthFactor = w.plinth?.factor, plinthStoreys = w.plinth ? w.plinth.storeys ?? [0] : [];
    const sf = w.storeyFactors;
    const gw = sf ? sf[0] : plinthFactor !== undefined && plinthStoreys.includes(0) ? plinthFactor : w.groundFactor !== undefined ? w.groundFactor : w.souterrain ? SOUTERRAIN.factor : ground === 'arcade' ? w.arcade?.storeyFactor ?? 1.6 : ground === 'plinth-shopfronts' || ground === 'glazed' ? 1.25 : year !== null && year < 1945 ? 1.15 : 1;
    const maxTop = Math.max(eaves, ...own.map(p => p.vMax));
    // alignWith: share another group's storey lines (wings whose windows line up with the centre block), extended to this group's top.
    const ref = w.alignWith !== undefined ? aligned.get(w.alignWith) : undefined;
    if (w.alignWith !== undefined && !ref) throw Error(`${intent.id}: walls[${gi}].alignWith ${w.alignWith} must name an earlier group without alignWith`);
    // A curtain wall with spandrels runs to the roof edge: its top storey's head spandrel covers the slab and parapet (no parapet allowance).
    const st = ref ? alignLines(ref, maxTop) : storeyLines(eaves, flatTop, w.storeys, civicM, gw, maxTop, w.spandrels ? 0 : undefined,
      sf ? Object.fromEntries(sf.slice(1).map((v, k) => [k + 1, v])) : plinthFactor !== undefined ? Object.fromEntries(plinthStoreys.filter(k => k > 0).map(k => [k, plinthFactor])) : undefined);
    if (w.alignWith === undefined) aligned.set(gi, st);
    // the upper storeys (window sills in metres): past any taller plinth storey
    const uppers = st.heights.slice(1).filter((_, k) => plinthFactor === undefined || !plinthStoreys.includes(k + 1));
    if (main && uppers.some(h => h < 2.3 || h > 6.2)) warnings.push(`walls[${gi}]: upper storeys ${uppers[0]} m (storeys ${st.storeys} under ${eaves.toFixed(2)} m eaves)`);
    // row split: each house's span and bays (default: the house width over the group's pitch); the row's bays are their sum
    const cuts = w.houses && main ? houseCuts(main.uMin, main.uMax, w.houses.map(h => h.w)) : null;
    const houseSpans = cuts && main ? w.houses!.map((_, k) => [k ? cuts[k - 1] : main.uMin, k < cuts.length ? cuts[k] : main.uMax] as [number, number]) : null;
    const housePitch = widthM / (w.baysPerStorey ?? Math.max(1, Math.round(widthM / DEFAULT_PITCH_M[w.system])));
    const houseBays = houseSpans ? w.houses!.map((h, k) => h.bays ?? Math.max(1, Math.round((houseSpans[k][1] - houseSpans[k][0]) / housePitch))) : null;
    const bays = houseBays ? houseBays.reduce((a, b) => a + b, 0) : w.baysPerStorey ?? Math.max(1, Math.round(widthM / DEFAULT_PITCH_M[w.system]));
    const pitchM = widthM > 0 ? widthM / bays : DEFAULT_PITCH_M[w.system];
    const e = w.entrance === undefined || w.entrance === false ? null : w.entrance === true ? {} : w.entrance;
    const entrance = e && main ? {panel: main.index, bay: Math.min(bays - 1, e.bay ?? Math.floor((bays - 1) / 2)), storeys: Math.min(e.storeys ?? 1, st.storeys), canopy: !!e.canopy, ...(e.portal ? {portal: true} : {})} : null;
    // Banded pilasters: their darker course slot.
    let pilasters: string | undefined;
    if (w.pilasters) { pilasters = `band@g${gi}`; palette[pilasters] = shade(palette[slots.stone] ?? palette.stone, 0.7); }
    // Stone dressings: the group's stone, or their own colour.
    let dressings: LargeGroupFit['dressings'];
    if (w.dressings) { const slot = w.dressings.colour ? `dress@g${gi}` : slots.stone; if (w.dressings.colour) palette[slot] = w.dressings.colour; dressings = {...w.dressings, slot}; }
    // A portal's crest: carved in the group's stone a shade darker, so it reads against the tympanum.
    if (entrance?.portal) palette[`crest@g${gi}`] = shade(palette[slots.stone] ?? palette.stone, 0.68);
    if (w.lantern && main) { const l = placeLantern(facts, anchorRD, main); if (l) lanterns.push(l); else warnings.push(`walls[${gi}].lantern: no roof behind the main panel`); }
    let garage: LargeGroupFit['garage'] = null;
    if (w.garageBays && main) garage = {panel: main.index, bays: w.garageBays.filter(b => b < bays && b !== entrance?.bay).sort((a, b) => a - b)};
    if (w.garageDoors && !w.garageBays && main) {
      const list: number[] = [];
      for (let b = bays - 1; b >= 0 && list.length < w.garageDoors; b--) if (b !== entrance?.bay) list.push(b);
      if (list.length < w.garageDoors) warnings.push(`walls[${gi}]: ${w.garageDoors} garage doors but only ${list.length} free bays`);
      garage = {panel: main.index, bays: list.sort((a, b) => a - b)};
    }
    if (garage && w.palette?.garage) { palette[`door@garage${gi}`] = swatch(w.palette.garage); garage.slot = `door@garage${gi}`; }
    const specSystem = SYSTEM_SLOT(gi);
    // Recessed arcade: the intent's measures over the kit defaults (Mercatorplein); the facing flag rides on the group fit.
    const ap = ground === 'arcade' ? {...ARCADE_PROPORTIONS, ...Object.fromEntries(Object.entries(w.arcade ?? {}).filter(([k, v]) => k in ARCADE_PROPORTIONS && v !== undefined))} as typeof ARCADE_PROPORTIONS : undefined;
    const arcade: ArcadeFit | undefined = ap ? {pierM: r3(ap.pier * pitchM), depthM: r3(ap.walk * st.heights[0]), head: ap.head, rise: ap.rise, chamfer: ap.chamfer} : undefined;
    const sysOpts: Parameters<typeof largeSystem>[1] = {pitchM, lines: st.lines, ground, windows: w.windows, stringCourses: w.stringCourses, piers: w.piers, balconyStoreys: w.balconies?.storeys, balconyRail: w.balconies?.rail, ...(w.balconies && (w.balconies.every !== undefined || w.balconies.bays) ? {balconyBays: {every: w.balconies.every, first: w.balconies.first, bays: w.balconies.bays}, bays} : {}), blankStoreys: w.blankStoreys, ...(w.glazedStoreys ? {glazedStoreys: w.glazedStoreys} : {}), slots: {...slots, ...(arch ? {arch} : {})},
      ...(w.columns ? {columnBays: w.columns.bays, bays} : {}),
      ...(w.windowShape ? {shape: {w: w.windowShape.w, h: w.windowShape.h, sillM: r3(w.windowShape.sill * (uppers[0] ?? st.heights[0]))}} : {}),
      ...(w.windowPattern ? {windowPattern: [...w.windowPattern]} : {}),
      ...(w.storeyShapes ? {storeyShapes: w.storeyShapes.flatMap(e => e.storeys.filter(q => q < st.heights.length).map(q => ({storey: q, w: e.w, h: e.h, sillM: r3(e.sill * st.heights[q])})))} : {}),
      ...(w.windowGroup ? {windowGroup: {count: w.windowGroup.count, gapM: r3((w.windowGroup.gap ?? 0.06) * pitchM), ...(w.windowGroup.storeys ? {storeys: [...w.windowGroup.storeys]} : {})}} : {}),
      ...(balconyRail ? {balconyRailSlot: balconyRail} : {}), ...(w.balconies?.deep !== undefined ? {balconyDeepM: r3(w.balconies.deep * (uppers[0] ?? st.heights[0]))} : {}), ...(w.balconies?.windows ? {balconyOnWindows: true} : {}), ...(w.balconies?.run ? {balconyRun: true} : {}), ...(w.balconies?.brick ? {balconyBrick: true} : {}),
      ...(balconyEdge ? {balconySlabSlot: balconyEdge} : {}), ...(balconyPane ? {balconyPaneSlot: balconyPane} : {}), ...(balconyPost ? {balconyPosts: {slot: balconyPost, w: r3((w.balconies!.posts!.w ?? 0.2 / pitchM) * pitchM)}} : {}),
      ...(w.arches ? {arches: w.arches} : {}), ...(w.hoist ? {hoist: w.hoist, bays} : {}), ...(w.gateways ? {gateways: w.gateways, bays} : {}), ...(w.hallDoors ? {hallDoors: hallFrame ? {...w.hallDoors, frameSlot: hallFrame} : w.hallDoors, bays} : {}), ...(w.sills === false ? {sills: false} : {}), ...(w.frames === false ? {frames: false} : {}), ...(w.deepBars ? {deepBars: true} : {}), ...(w.tiltedBays ? {tilted: tiltFit(w.tiltedBays), bays} : {}), ...(w.screen ? {screen: true} : {}), ...(intent.layeredKit !== false ? {layered: true} : {}), ...(arcade ? {arcade} : {}),
      ...(w.glazing === 'panes' ? {paneSplit: true} : {}), ...(w.courses ? {courses: [...w.courses]} : {}), ...(w.souterrain ? {souterrain: w.souterrain} : {}), ...(w.openBays ? {openBays: w.openBays, bays} : {}),
      ...(w.plinth ? {plinth: {storeys: [...plinthStoreys], ...(w.plinth.bays ? {bays: [...w.plinth.bays]} : {}), lights: w.plinth.lights, sill: w.plinth.sill ?? PLINTH.sill, h: w.plinth.h ?? PLINTH.h, pier: w.plinth.pier ?? PLINTH.pier, transom: w.plinth.transom ?? PLINTH.transom}, bays} : {}),
      ...(w.windowHeads ? {windowHeads: fitWindowHeads(w.windowHeads, headSlot!)} : {}), ...(w.julietRails ? {julietRails: fitJulietRails(w.julietRails, julietSlot!)} : {}),
      ...(w.sideLight ? {sideLight: {side: w.sideLight.side ?? 'left', w: w.sideLight.w, low: w.sideLight.low ?? 0, high: w.sideLight.high ?? 1, slot: sashSlot!, ...(w.sideLight.storeys ? {storeys: [...w.sideLight.storeys]} : {})}} : {}),
      ...(w.bayWindows ? {bayWindows: w.bayWindows.map(e => ({storeys: e.storeys.filter(q => q < st.heights.length), pattern: e.pattern.map(b => ({w: b.w, ...(b.at !== undefined ? {at: b.at} : {}), ...(b.h !== undefined ? {h: b.h} : {}), ...(b.light !== undefined ? {light: b.light} : {}), ...(b.door ? {door: true} : {}), ...(b.rail ? {rail: true} : {}),
        ...(b.sill !== undefined ? {sillM: r3(b.sill * (st.heights[e.storeys.find(q => q < st.heights.length) ?? 0] ?? st.heights[0]))} : {})}))}))} : {}),
      ...(w.loggiaBands ? {loggiaBands: w.loggiaBands.filter(b => b.storeys[1] < st.heights.length).map((b, k) => {
        const n = (b.bays[1] - b.bays[0] + 1) * pitchM, h0 = st.heights[b.storeys[0]], h1 = st.heights[b.storeys[1]];
        return {storeys: [b.storeys[0], b.storeys[1]] as [number, number], bays: [b.bays[0], b.bays[1]] as [number, number], sillM: r3((b.sill ?? LOGGIA_BAND.sill) * h0), headM: r3((b.head ?? LOGGIA_BAND.head) * h1),
          deepM: r3((b.deep ?? LOGGIA_BAND.deep) * h0), lights: b.lights ?? Math.max(1, Math.round(n / LOGGIA_BAND.lightM)), rail: b.rail ?? 'glass', railSlot: bandRail(k), ...(b.back ? {back: b.back.map(r => ({...r}))} : {}),
          ...(b.open ? {open: {posts: b.open.posts ?? 0, postW: r3((b.open.postW ?? 0.1) * pitchM), ...(b.open.every ? {every: b.open.every} : {})}} : {}), ...(b.lip ? {lip: {h: r3(b.lip.h * h1), out: r3(b.lip.out * h1)}} : {}),
          ...(b.lining ? {lining: liningSlot(`${gi}b${k}`, b.lining)} : {})};
      })} : {}),
      ...(w.groundPiers ? {groundPiers: {every: w.groundPiers.every, first: w.groundPiers.first ?? 0, w: r3(w.groundPiers.w * pitchM), out: 0.12, top: r3((w.groundPiers.h ?? 1) * st.heights[0]), slot: gpSlot!,
        ...(gpPlinth ? {plinth: {h: r3(w.groundPiers.plinth!.h * st.heights[0]), slot: gpPlinth}} : {})}} : {}),
      ...(w.ribbonStoreys ? {ribbonStoreys: w.ribbonStoreys.map((r, k) => ({storeys: r.storeys.filter(q => q < st.heights.length), ...(r.bays ? {bays: [...r.bays]} : {}), sill: r.sill, h: r.h, lights: r.lights,
        ...(r.rows ? {rows: [...r.rows]} : {}), ...(r.spandrel ? {spandrel: {h: r.spandrel.h, slot: ribbonSlots[k].spandrel!}} : {}), ...(r.head ? {head: {h: r.head.h, slot: ribbonSlots[k].head!}} : {}), frame: ribbonSlots[k].frame})), bays} : {}),
      ...(w.loggias ? {loggias: {storeys: [...w.loggias.storeys], ...(w.loggias.bays ? {bays: [...w.loggias.bays]} : {}), w: w.loggias.w ?? LOGGIA.w, h: w.loggias.h ?? LOGGIA.h, sill: w.loggias.sill ?? LOGGIA.sill, deep: w.loggias.deep ?? LOGGIA.deep, rail: w.loggias.rail ?? LOGGIA.rail, lights: w.loggias.lights ?? LOGGIA.lights, railSlot: railSlot ?? slots.frame,
        ...(loggiaLining ? {lining: loggiaLining} : {}), ...(loggiaItems ? {items: loggiaItems} : {})}, bays} : {}),
      ...(w.ground === 'residential' && w.residential ? {residential: {pattern: [...w.residential.pattern], ...(w.residential.doors ? {doorSlot: (palette[`door@rg${gi}`] = swatch(w.residential.doors), `door@rg${gi}`)} : {})}} : {})};
    systems[specSystem] = largeSystem(w.system, sysOpts);
    // Row split: per house its own eaves (the 3DBAG wall over its span, row-coherent), storey lines, bays, window shape
    // and wall slot, as a spec system of its own whose bays sit in the house's span (compose `segmentsFor`).
    let houses: LargeGroupFit['houses'];
    if (w.houses && main && houseSpans && houseBays) {
      const raw = houseSpans.map(([a, b]) => spanEaves(main, a, b)), tops = houseSpans.map(([a, b]) => spanTop(main, a, b));
      const coh = rowCoherence(raw, w.houses.map(h => h.storeys !== undefined || !!h.ownEaves));
      for (const c of coh.clamps) warnings.push(`walls[${gi}].houses[${c.house}]: eaves ${c.fromM} m -> row line ${c.toM} m (row coherence)`);
      let bayOffset = 0;
      const segs = w.houses.map((h, k): LargeHouseFit => {
        const [u0, u1] = houseSpans[k], eavesK = coh.eaves[k], topK = Math.max(tops[k], eavesK);
        const storeysK = h.storeys ?? (Math.abs(eavesK - eaves) <= 0.8 ? st.storeys : undefined);
        const stK = storeyLines(eavesK, topK - eavesK < 0.5, storeysK, civicM, gw, topK, undefined,
          plinthFactor !== undefined ? Object.fromEntries(plinthStoreys.filter(q => q > 0).map(q => [q, plinthFactor])) : undefined);
        let slot = slots.wall;
        if (h.brick || h.wallMaterial) {
          slot = `wall@g${gi}h${k}`; palette[slot] = h.brick ? swatch(h.brick) : h.wallMaterial === 'render' ? RENDER_WHITE : palette[slots.wall];
          if (h.wallMaterial) slotMaterial[slot] = h.wallMaterial === 'render' ? 'stucco' : h.wallMaterial;
          else if (slotMaterial[slots.wall]) slotMaterial[slot] = slotMaterial[slots.wall];
          if (measuredGroups.has(gi) && h.brick) measuredSlots.push(slot);
        }
        const nb = houseBays[k], pk = (u1 - u0) / nb, shape = h.windowShape ?? w.windowShape, upK = stK.heights.slice(1).filter((_, q) => plinthFactor === undefined || !plinthStoreys.includes(q + 1));
        const name = `${specSystem}h${k}`;
        // the house's own window frames (absent: the group's frame slot, byte-identical)
        let frameSlot: string | undefined;
        if (h.frame) { frameSlot = `frame@g${gi}h${k}`; palette[frameSlot] = swatch(h.frame); }
        // the house's own balconies / loggias (bays within the house) replace the group's; a brick balcony takes the house's brick
        const hb = h.balconies, hl = h.loggias, brickBalcony = !!(w.balconies?.brick && slot !== slots.wall && (hb || w.balconies));
        const houseSlots = frameSlot || brickBalcony ? {slots: {...sysOpts.slots, ...(frameSlot ? {frame: frameSlot} : {}), ...(brickBalcony ? {wall: slot} : {})}} : {};
        const hEdge = hb?.edge ? `edge@g${gi}h${k}` : undefined, hPane = hb?.pane === 'glass' ? slots.glass : hb?.pane === 'clearGlass' ? `clearglass@g${gi}h${k}` : hb?.pane ? `pane@g${gi}h${k}` : undefined;
        if (hEdge) palette[hEdge] = swatch(hb!.edge!);
        if (hPane && hb!.pane === 'clearGlass') { palette[hPane] = CLEAR_GLASS; measuredSlots.push(hPane); } else if (hPane && hb!.pane !== 'glass') palette[hPane] = swatch(hb!.pane!);
        const houseBalconies = hb ? {balconyStoreys: [...hb.storeys], balconyRail: hb.rail ?? w.balconies?.rail, balconyBays: hb.bays ? {bays: [...hb.bays]} : undefined,
          ...(hEdge ? {balconySlabSlot: hEdge} : {}), ...(hPane ? {balconyPaneSlot: hPane} : {})} : {};
        // the house loggia's own rail colour, lining and back (absent: the group's loggia look)
        const hRail = hl?.colour ? (palette[`rail@g${gi}h${k}`] = swatch(hl.colour), `rail@g${gi}h${k}`) : railSlot, hLining = hl?.lining ? liningSlot(`${gi}h${k}`, hl.lining) : loggiaLining, hItems = hl?.back ? loggiaBackItems(hl.back) : loggiaItems;
        const houseLoggias = hl ? {loggias: {storeys: [...hl.storeys], ...(hl.bays ? {bays: [...hl.bays]} : {}), w: hl.w ?? w.loggias?.w ?? LOGGIA.w, h: hl.h ?? w.loggias?.h ?? LOGGIA.h, sill: hl.sill ?? w.loggias?.sill ?? LOGGIA.sill,
          deep: hl.deep ?? w.loggias?.deep ?? LOGGIA.deep, rail: hl.rail ?? w.loggias?.rail ?? LOGGIA.rail, lights: hl.lights ?? w.loggias?.lights ?? LOGGIA.lights, railSlot: hRail ?? slots.frame,
          ...(hLining ? {lining: hLining} : {}), ...(hItems ? {items: hItems} : {})}} : {};
        // per-house components (houseComponents.ts): window preset, sills, blank / ribbon / bay-window storeys, ground
        const own = houseSystemFit(h, {group: gi, house: k, heights: stK.heights, frameSlot: frameSlot ?? slots.frame, palette, swatch});
        systems[name] = {...largeSystem(w.system, {...sysOpts, pitchM: pk, lines: stK.lines, bays: nb, ...houseSlots, ...houseBalconies, ...houseLoggias, ...own,
          ...(shape ? {shape: {w: shape.w, h: shape.h, sillM: r3(shape.sill * (upK[0] ?? stK.heights[0]))}} : {})}), minWidth: 0.5, bays: {first: r3(u0 - main.uMin + pk / 2), pitch: r3(pk), count: nb}};
        // the house's own dressings: their own colour, else the group's dressing slot, else its stone
        let dress: LargeHouseFit['dress'];
        if (h.dress) { const ds = h.dress.colour ? `dress@g${gi}h${k}` : dressings?.slot ?? slots.stone; if (h.dress.colour) palette[ds] = swatch(h.dress.colour); dress = {...h.dress, slot: ds}; }
        const fit: LargeHouseFit = {u0: r3(u0), u1: r3(u1), system: name, slot, eavesM: eavesK, topM: r3(topK), storeys: stK.storeys, lines: stK.lines, bays: nb, bayOffset, pitchM: r3(pk),
          crown: h.crown ?? (w.cornice ? 'cornice' : 'flat'), ...(eavesK !== raw[k] ? {clampedFromM: raw[k]} : {}), ...(dress ? {dress} : {}),
          ...(h.brickStoreys ? {brickStoreys: h.brickStoreys.map((b, j) => { const sl = `painted@g${gi}h${k}s${j}`; palette[sl] = swatch(b.brick); return {storeys: [...b.storeys], slot: sl}; })} : {}),
          ...(h.ground !== undefined ? {ground: h.ground} : {}), ...(houseCountsOwnBays(h) ? {localBays: true as const} : {})};
        bayOffset += nb;
        return fit;
      });
      houses = {panel: main.index, segs};
    }
    // Curved front: one bay rhythm along each run of linked facets (two or more panels of this group), at the group's pitch.
    let curve: LargeGroupFit['curve'];
    if (w.curve) {
      const sys = systems[specSystem], ww = sys.typical.win?.w ?? 0.5, halfWin = (ww <= 1 ? ww * pitchM : ww) / 2;
      curve = [];
      for (const run of panelRuns(panels, p => panelGroup[p.index] === gi)) {
        const copied = gi >= described && ww <= 1 && !intent.likeFronts?.plainBends, nb = Math.max(1, Math.round(run.lengthM / pitchM));
        if (run.panels.length < 2 && !(copied && run.lengthM >= (intent.likeFronts?.minWidth ?? LIKE_MIN_WIDTH_M) && run.lengthM < sys.pitch * 0.6)) continue;
        const axes = runBayAxes(panels, run, nb, halfWin, 0.12);
        // a copied bend: over facets narrower than its windows they run in slim lights (runLights), one per facet
        const lights = copied && [...axes.values()].reduce((n, c) => n + c.length, 0) < nb ? runLights(panels, run, nb, halfWin, pi => !axes.get(pi)!.length && panels[pi].uMax - panels[pi].uMin < 2 * halfWin + 0.24) : new Map<number, never>();
        for (const [pi, {centre, widthM}] of lights) { const name = `${specSystem}c${pi}`; systems[name] = {...sys, minWidth: 0.4, bays: {first: 0, pitch: r3(widthM / ww), count: 1, centres: [centre]}}; panelSystem[pi] = name; }
        for (const [pi, centres] of axes) { if (lights.has(pi)) continue; const name = `${specSystem}c${pi}`; systems[name] = {...sys, minWidth: 0.5, bays: {first: 0, pitch: run.lengthM / nb, count: centres.length, centres}}; panelSystem[pi] = name; }
        curve.push({panels: run.panels, lengthM: r3(run.lengthM), turnDeg: Math.round(run.turnDeg), bays: nb});
      }
      // a copied bend (like-fronts) may end in single facets: nobody described it, so it is no mistake in the intent
      if (!curve.length && gi < described) warnings.push(`walls[${gi}].curve: no two panels of this group link end to end`);
    }
    groups.push({index: gi, system: w.system, specSystem, panels: own.map(p => p.index), surfaces: [...w.wallSurfaces], mainPanel: main?.index ?? null, bearingDeg: main ? Math.round(bearingOfNormal(main.n)) : null,
      widthM: r3(widthM), eavesM: r3(eaves), flatTop, storeys: st.storeys, storeyHeightsM: st.heights, lines: st.lines, bays, pitchM: r3(pitchM), ground, cornice: !!w.cornice,
      ...(w.deepBars ? {deepBars: true} : {}), ...(w.screen ? {screen: true} : {}), ...(plinthSlot ? {plinthSlot} : {}), ...(spandrelSlot && w.spandrels ? {spandrels: {sill: w.spandrels.sill ?? 0, head: w.spandrels.head ?? 0, slot: spandrelSlot}} : {}), ...(spandrelSlot && w.floorBands ? {floorBands: {share: w.floorBands.share, lift: w.floorBands.lift ?? 0, roof: !!w.floorBands.roof, slot: spandrelSlot}} : {}), ...(screenSlot ? {meshScreen: {storeys: [...w.meshScreen!.storeys], from: w.meshScreen!.from ?? MESH_SCREEN.from, to: w.meshScreen!.to ?? MESH_SCREEN.to, joint: w.meshScreen!.joint ?? MESH_SCREEN.joint, slot: screenSlot}} : {}), ...(w.stoneStoreys ? {stoneStoreys: [...w.stoneStoreys]} : {}), ...(w.brickStoreys ? {brickStoreys: w.brickStoreys.map((b, k) => { const sl = `painted@g${gi}s${k}`; palette[sl] = swatch(b.brick); return {storeys: [...b.storeys], slot: sl}; })} : {}), ...(w.mansard ? {mansard: {storeys: [...w.mansard.storeys], slot: (palette[`mansard@g${gi}`] = swatch(w.mansard.colour ?? ROOF_COLOURS.slate.steep), `mansard@g${gi}`)}} : {}), ...(pilasters ? {pilasters} : {}), ...(dressings ? {dressings} : {}), entrance, garage, signage: sign ? {text: sign.text, colour: palette[slots.sign], mount: sign.mount ?? 'fascia', ...('along' in sign && sign.along ? {along: [sign.along[0], sign.along[1]] as [number, number]} : {}), ...('up' in sign && sign.up ? {up: [sign.up[0], sign.up[1]] as [number, number]} : {})} : null, police: w.police ? {stripe: !!w.police.stripe, lamp: !!w.police.lamp} : null,
      ...(w.hall ? {hall: {baseM: r3(w.hall.base * eaves), lights: w.hall.lights, rows: w.hall.rows}} : {}),
      ...(w.columns ? {columns: {bays: [...w.columns.bays], share: w.columns.share ?? 0.9, from: w.columns.from ?? 1, slabs: !!w.columns.slabs, ...(colGlass ? {glass: colGlass} : {})}} : {}),
      ...(w.hoist ? {hoist: w.hoist.bays ? {bays: [...w.hoist.bays]} : {every: w.hoist.every!, first: w.hoist.first ?? 0}} : {}), ...(w.nameBoards?.length ? {nameBoards: w.nameBoards} : {}), ...(curve ? {curve} : {}), ...(w.crosses ? {crosses: {count: w.crosses.count, sizeM: CROSS_SIZE_M[w.crosses.size ?? 'medium'], side: w.crosses.side ?? 'left'}} : {}),
      ...(w.wallSplit && main && splitSlot ? {split: {panel: main.index, uM: splitAtBay(main.uMin, main.uMax, pitchM, w.wallSplit.at), slot: splitSlot}} : {}),
      ...(arcade ? {arcade: {...arcade, facing: w.arcade?.facing !== false}} : {}),
      ...(houses ? {houses} : {}),
      ...(w.arcadePiers ? {arcadePiers: fitArcadePiers(w.arcadePiers, slots.stone)} : {}),
      ...(w.windowBox ? {windowBox: fitWindowBox(w.windowBox, {frame: boxFrame ?? slots.frame, glass: slots.glass, ...(boxDeck ? {deck: boxDeck} : {})}, main ? main.uMax - main.uMin : undefined, bays)} : {}),
      ...(w.signs ? {signs: w.signs.map((s, k) => { const sl = `sign@g${gi}k${k}`; palette[sl] = swatch(s.colour ?? '#e8e8e4'); return {text: s.text, along: [s.along[0], s.along[1]] as [number, number], up: [s.up[0], s.up[1]] as [number, number], slot: sl}; })} : {}),
      ...(w.wallLights ? {wallLights: w.wallLights.map(l => ({along: [l.along[0], l.along[1]] as [number, number], up: [l.up[0], l.up[1]] as [number, number], lights: l.lights ?? 1, rows: l.rows ?? 1}))} : {}),
      ...(w.terraces ? {terraces: ((t) => { const sl = `terrace@g${gi}`, rl = t.glassRail === 'clear' ? `clearglass@tg${gi}` : t.glassRail ? slots.glass : `rail@tg${gi}`; palette[sl] = swatch(t.colour ?? '#e4e4e0'); if (t.glassRail === 'clear') { palette[rl] = CLEAR_GLASS; measuredSlots.push(rl); } else if (!t.glassRail) palette[rl] = swatch(t.colour ?? '#e4e4e0'); return {storeys: [...t.storeys], deep: t.deep ?? TERRACE.deep, rail: t.rail ?? true, roof: !!t.roof, slot: sl, railSlot: rl, ...(t.posts ? {posts: t.posts} : {}), ...(t.wrap ? {wrap: true} : {})}; })(w.terraces)} : {}),
      ...(w.signBoards ? {signBoards: w.signBoards.map((b, k) => { const sl = `signboard@g${gi}k${k}`; palette[sl] = swatch(b.colour ?? pal.door); return {along: [b.along[0], b.along[1]] as [number, number], up: [b.up[0], b.up[1]] as [number, number], slot: sl}; })} : {}),
      ...(w.falseFront ? {falseFront: {slot: cladSlot ?? slots.wall}} : {}),
      ...(w.ribbonStoreys ? {ribbonStoreys: w.ribbonStoreys.flatMap(r => r.storeys)} : {}),
      ...(w.renderPanels || w.accentPanels ? {facePanels: [...fitFacePanels(w.renderPanels ?? [], 'renderPanels', gi, palette), ...fitFacePanels(w.accentPanels ?? [], 'accentPanels', gi, palette)]} : {}),
      ...(w.bowBalconies ? {bowBalconies: fitBowBalconies(w.bowBalconies, {slot: w.bowBalconies.colour ? (palette[`stone@bw${gi}`] = swatch(w.bowBalconies.colour), `stone@bw${gi}`) : slots.stone, railSlot: w.bowBalconies.rail ? (palette[`rail@bw${gi}`] = swatch(w.bowBalconies.rail), `rail@bw${gi}`) : slots.frame, wallSlot: slots.wall})} : {}),
      ...(w.boxBalconies ? {boxBalconies: fitBoxBalconies(w.boxBalconies, w.boxBalconies.colour ? (palette[`box@g${gi}`] = swatch(w.boxBalconies.colour), `box@g${gi}`) : slots.frame)} : {}),
      ...(w.balconyBands ? {balconyBands: fitBalconyBands(w.balconyBands, {slab: w.balconyBands.colour ? (palette[`slab@bb${gi}`] = swatch(w.balconyBands.colour), `slab@bb${gi}`) : slots.stone, rail: w.balconyBands.railColour ? (palette[`rail@bb${gi}`] = swatch(w.balconyBands.railColour), `rail@bb${gi}`) : slots.frame, glass: slots.glass})} : {}),
      ...(w.stackedBlocks ? {stackedBlocks: fitStackedBlocks(w.stackedBlocks, {wall: slots.wall, frame: slots.frame, glass: slots.glass, rail: (palette[`rail@sb${gi}`] = STACKED_BLOCK_RAIL, `rail@sb${gi}`)})} : {}),
      ...(w.gallery ? {gallery: fitGallery(w.gallery, {stone: slots.stone, timber: (k, colour) => { if (!colour) return slots.frame; const sl = `rail@gal${gi}k${k}`; palette[sl] = swatch(colour); return sl; },
        rail: (k, colour) => { const sl = `rail@gal${gi}k${k}r`; palette[sl] = swatch(colour); return sl; }})} : {}),
      ...(clad && cladSlot && cladLine ? {cladding: {kind: clad.kind, ...claddingHeights(eaves, clad.from, clad.to), pitchM: clad.pitch ?? (clad.kind === 'paint' ? 0 : CLADDING[clad.kind].pitch), rowPitchM: clad.rowPitch ?? PANEL_ROW_M, slot: cladSlot, lineSlot: cladLine,
        ...(w.wallSplit && main && splitSlot ? {side: {panel: main.index, uM: splitAtBay(main.uMin, main.uMax, pitchM, w.wallSplit.at), right: clad.side === 'right', ...(clad.side === 'right' ? {source: splitSlot} : {})}} : {})}} : {}),
      ...(w.loggias || w.loggiaBands ? {loggiaDepthM: Math.max(w.loggias ? r3(Math.max(...w.loggias.storeys.map(k => (st.lines[k + 1] ?? st.lines[k]) - st.lines[k])) * (w.loggias.deep ?? LOGGIA.deep)) : 0,
        ...(w.loggiaBands ?? []).map(b => r3(((st.lines[b.storeys[0] + 1] ?? st.lines[b.storeys[0]]) - st.lines[b.storeys[0]]) * (b.deep ?? LOGGIA_BAND.deep))))} : {}), slots});
  });
  // Unlisted walls: one system at the civic storey height and the system's default pitch.
  // `window-grid`: blank geometry; the unlisted walls take their own slot (WINDOW_GRID_WALL_SLOT, same colour as `wall`)
  // whose material the exporter marks `windowGrid`, and the city look paints windows on it in the shader.
  // Default and uncited `blank` (otherWalls.ts, lane blank-walls-20261114): the window grid; blank only on a photo.
  const otherResolved = resolveOtherWalls(intent), windowGrid = otherResolved.windowGrid;
  if (windowGrid) palette[WINDOW_GRID_WALL_SLOT] = palette.wall;
  const otherName: LargeSystemName = otherResolved.system, otherTop = Math.max(0, ...panels.map(p => p.vMax));
  const otherLines = storeyLines(otherTop, true, undefined, civicM, year !== null && year < 1945 ? 1.15 : 1, otherTop);
  systems.other = largeSystem(otherName, {pitchM: DEFAULT_PITCH_M[otherName], lines: otherLines.lines, ground: 'system', slots: {frame: 'frame', stone: 'stone', glass: 'glass', door: 'door', curtain: 'frame'}});
  // Measured groups (intent `measured`): their own wall, arch-ring and glass slots also carry the measured colour into the
  // look (with the wall, glass and split slots pushed above); deduplicated.
  // `measured.stone` (opt-in): the measured groups' stone slots (their own `stone@g<i>`, or the house stone they use) were
  // sampled too, so the look keeps a mid-grey stone instead of lifting it to cream (Park Centraal's #8a8a8c balcony slabs).
  if (intent.measured?.stone) for (const gi of intent.measured.groups) { const sl = groups[gi]?.slots.stone; if (sl && palette[sl] !== undefined) measuredSlots.push(sl); }
  for (const gi of intent.measured?.groups ?? []) { const g = groups[gi]; if (g) measuredSlots.push(...[g.slots.wall, `arch@g${gi}`, g.slots.glass, ...(g.brickStoreys?.map(b => b.slot) ?? [])].filter(sl => sl !== 'wall' && sl !== 'glass' && palette[sl] !== undefined)); }
  // `measured.otherWalls`: palette.brick was measured too (the rear and courtyard walls of the same brick as the fronts)
  if (intent.measured?.otherWalls) measuredSlots.push('wall', ...(windowGrid ? [WINDOW_GRID_WALL_SLOT] : []));
  const unlistedSurfaces = byShell ? set.walls.filter((_, wi) => groupOfWall[wi] === undefined).map(w => w.surface!) : set.walls.map(w => w.surface!).filter(s => !groupOfSurface.has(s));
  const spec: BlockSpec = {id: intent.id, pandId: intent.pandId, name: intent.address, palette, levels: {groundM: civicM, storeyM: civicM}, systems, default: 'other', roofSlot: 'roof', wallSlot: 'wall'};
  const roofPlant = intent.roofPlant ? placeRoofPlant(set) : [];
  if (intent.roofPlant && !roofPlant.length) warnings.push('roofPlant: no flat roof of 40 m² with room for a lift overrun');
  const recipe: LargeBuildingRecipe = {id: intent.id, pandId: intent.pandId, anchorRD, set, spec, panelGroup, wallGroup, groups, other: {system: otherName, specSystem: 'other', ...(windowGrid ? {windowGrid: true as const} : {})}, roofPlant, recessM: LARGE_RECESS_M,
    roof: largeRoofFit(intent.roof, facts, anchorRD), wallMaterial: (pal.wallMaterial === 'painted-brick' ? 'brick' : pal.wallMaterial) ?? 'brick', ...(Object.keys(panelSystem).length ? {panelSystem} : {}), ...(Object.keys(slotMaterial).length ? {slotMaterial} : {}), ...(lanterns.length ? {lanterns} : {}), ...(measuredSlots.length ? {measuredSlots: [...new Set(measuredSlots)]} : {})};
  const report: LargeFitReport = {
    groups: groups.map(g => ({index: g.index, system: g.system, panels: g.panels.length, surfaces: g.surfaces.length, widthM: g.widthM, eavesM: g.eavesM, storeys: g.storeys, storeyHeightsM: g.storeyHeightsM, bays: g.bays, pitchM: g.pitchM, entrance: !!g.entrance, garageDoors: g.garage?.bays.length ?? 0})),
    panels: panels.map(p => ({index: p.index, group: panelGroup[p.index], system: panelGroup[p.index] >= 0 ? groups[panelGroup[p.index]].system : otherName, widthM: r3(p.uMax - p.uMin), heightM: r3(p.vMax), bearingDeg: Math.round(bearingOfNormal(p.n)), surfaces: p.walls.map(wi => set.walls[wi].surface!)})),
    unlistedSurfaces, warnings, ...(shell ? {shellRepair: shell} : {}), ...(roofLevel ? {roofLevel} : {}), ...(roofTidy ? {roofTidy} : {}),
  };
  return {recipe, report, facts, panels};
}
