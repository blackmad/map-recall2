/**
 * Lane 1 (Haarlemmerdijk renderer, 2026-11-13): the ordinary generic house drawn from its front record, behind ONE flag
 * (`?rowFront=1`, ROW_FRONT=1 in Node), only for pands that carry a record (the block's list).
 *
 * Step a, front height: the street wall rises to the record's measured cornice top or gable foot, above or below 3DBAG
 *   (house-line.md "Not wired" item 1: Haarlemmerdijk 18 drew 7.94 m against an 11.0 m measured cornice).
 * Step b, roof from the front: a cornice front has a flat lid at its top (no roof face over the cornice, #87); a gabled
 *   front gets the planner's saddle with its eaves at the measured foot, the gable profile in front of it.
 *
 * The record type meets lane 2's front records (`src/canalRecall/houseLine/frontRecord.ts`, `data/front-records/`):
 * `rowFrontFromRecord` is the one adapter. Flag off, or no record: the same feature object back (byte-identical).
 */
import { drawnReadWall } from '../look/readWall.js';
import { interimBoxes } from './boxPlacement.js';
import { GABLE_SHAPES, roofPlanForFeature, type GableShape } from '../roofMesh.js';
import { heightAbovePandGround, type FrontRecord, type FrontRecordTable } from './frontRecord.js';
import { hexToOklab, oklabToHex, paleWarmHeld } from '../houseSpec/wallColour.js';
import { SOUTERRAIN_FACTOR } from '../houseSpec/storeyPlan.js';
import { ROW_CROWN_SHAPES, ROW_GABLE_SHAPES, rowCrownRoofRise, type RowCrown, type RowCrownShape } from './crownProfile.js';
import { buurtKitEnabled } from '../buurtGenerator/kitFlag.js';
import { buurtKitOf, frontNormalOf, kitFrontM, KIT_FLAT_RISE_M, KIT_MULLION_SHARE, kitWantsCoping, straightenFeature, type BuurtKitFront } from '../buurtGenerator/kit/frontKit.js';
import { buurtRoofKitFor, kitDrawsFront } from '../buurtGenerator/kit/roofKit.js';
import { centrumLookOn, CENTRUM_LOOK_BROWSER_PATH } from '../centrumLook/flag.js';

export type RowCrownFamily = 'cornice' | 'neck' | 'bell' | 'point' | 'step' | 'spout' | 'raised-cornice-dormer';
export interface RowFrontRecord {
  pandId: string;
  /** A chunk-owned pand whose street wall the row draws (lane D's member `wallOnly`, Kinkerstraat 86-88): the chunk's
   *  ROW_FRONT variant leaves that face out and keeps the rest; the row draws a thin wall slab on `edge` (lng/lat, left
   *  to right as seen from the street) in its series' dress, under the chunk's roof. */
  wallOnly?: RowWallOnly;
  face?: string;
  /** The front's highest line above its ground (m): a cornice top, or a gable's apex. */
  topM: number | null;
  /** Where the crown starts (m): a cornice front's top (= topM), a gable's foot. */
  eavesM: number | null;
  crown: { family: RowCrownFamily; riseM?: number; widthM?: number; neckWidthM?: number; atticWindows?: number; hoist?: boolean; coping?: string; shutterHex?: string; atticSideLights?: number;
    /** A step gable's treads up each side (house rows: RowDesign.gable.steps). */
    steps?: number;
    /** House rows' stated gable (RowDesign.gable): the neck's cap, finials, the neck's height over the shoulders, the attic light's head. */
    cap?: 'pediment' | 'segmental' | 'rounded' | 'flat'; finials?: boolean; shoulder?: 'sloped'; neckOverM?: number; atticHead?: 'round' | 'segmental'; upperLight?: boolean; dress?: 'belt';
    /** The gable's white sandstone as stated (RowDesign.gable.stone). */
    stone?: import('../houseSpec/row/types.ts').RowGableStone;
    /** Traced attic lights in the crown, [x0, x1, z0, z1]: x from the front's centre as seen, z above the crown's foot. */
    lights?: Array<[number, number, number, number]>;
    /** A chimney stack on the crown: its top (pand datum) and width. */
    chimney?: { topM: number; widthM: number };
    /** A raised centre piece on a cornice front (lane 2's dormer or raised attic): its top (pand datum), kind and width. */
    piece?: { topM: number; kind: string; widthM?: number } };
  /** Storey lines above the ground (m), from measured window heights or stated storey heights. */
  rowLines?: number[];
  /** Measured upper window rows (sill, head) and the ground storey's top, above the pand's own ground (m). */
  rows?: Array<{ sillM: number; headM: number }>;
  groundTopM?: number;
  /** Window axes on the first upper storey (lane 2 `bays`). */
  bays?: number;
  /** Lane 2's wall colour (exposure taken out), its source and finish; absent = no hex (blocked or unread). */
  wall?: { hex: string; source: 'reviewed' | 'strip-measured' | 'judged'; finish?: string };
  storeys?: number;
  confidence: number;
  /** Low confidence: the row line from measured neighbours and a plain cornice. */
  fallback?: 'row-line';
  /** Lane 2's traced upper-storey openings (step d): a0/a1 fractions of the front left to right as seen from the street,
   *  sill/head above the pand's ground. Crown openings (attic lights over the front's top) are left to the crown. */
  windows?: Array<{ a0: number; a1: number; sillM: number; headM: number; kind?: string }>;
  /** Lane 2's traced ground-storey openings (doors, shop windows, ground windows): a0/a1 fractions of the front as
   *  `windows`, sill/head above the pand's ground. */
  ground?: Array<{ a0: number; a1: number; sillM: number; headM: number; kind: 'door' | 'shop' | 'window' }>;
  /** The front's width the trace's fractions are of (lane 2 `bagWidthM`, m). */
  spanM?: number;
  /** The traced shop band's top (pand datum) and the photo's fascia colour (muted by lane 2). */
  shopTopM?: number;
  fasciaHex?: string;
  /** Sub-fronts of one pand (left to right as seen, fractions of the span) and their wall colours. */
  subFronts?: SubFrontRecord[];
  /** A fallback front whose crown is the skyline's gable (skylineGable), not a plain cornice. */
  crownFromSkyline?: true;
  skyline?: Record<string, number | null>;
  /** House rows (lane R, docs/handoffs/house-rows-plan-20261114.md): the front is a member of a described series and draws
   *  its series' one design (houseLine/rowSeries.ts joins lane D's row record). Absent: the record draws as before, byte for byte. */
  series?: RowSeriesDraw;
  /** Buurt generator kit (buurtGenerator/kit/frontKit.ts, drawn only under `buurtKit`): the measured front line, its erkers
   *  and the series' pitched roof. Absent, or flag off: the record draws as before, byte for byte. */
  buurtKit?: BuurtKitFront;
  sources: Record<string, string>;
}

/** House rows: a head dressing over a span of the front's windows (fractions of the pand front, left to right as seen). */
export interface RowHeadsDraw {
  a0: number; a1: number;
  shape: 'flat' | 'segmental' | 'round' | 'relieving';
  dressing: 'none' | 'block-course' | 'keystone' | 'segmental-tympanum' | 'dentil-lintel' | 'jack-blocks' | 'stone-lintel' | 'arch-ring' | 'block-surround' | 'tablet' | 'arched-frame' | 'voussoirs' | 'corner-blocks' | 'moulded-hood' | 'brick-band' | 'brick-arch-ring';
  /** Upper storeys (1 = first above the ground) the dressing is on; absent = every upper storey. */
  storeys?: number[];
}
/** House rows: a dormer in the roof storey, its centre as a fraction of the pand front (left to right as seen). */
export interface RowDormerDraw { a: number; kind: 'pediment' | 'gabled' | 'plain' | 'ornate-pinnacle'; hoist?: boolean }
/** House rows: what a series member draws beyond the front record's top, storeys and windows. */
export interface RowSeriesDraw {
  /** The series id: it seeds the bay preset, the extras' dice and the roof tone, so every member draws alike. */
  id: string;
  /** Plain extras (ROW_FRONT_EXTRAS) the series leaves out (Herengracht belt rows: the wall-anchor crosses read as
   *  crosshairs, 2026-11-15). Absent: all of them may draw. */
  omitExtras?: string[];
  /** The cornice moulding at the wall top (`row-cornice`); none or absent: the plain band. */
  cornice?: 'none' | 'simple' | 'bracketed' | 'heavy' | 'frieze' | 'attic-frieze';
  /** A stated timber cornice (RowDesign.corniceDress): drawn by `row-cornice` in place of the kind's moulding. */
  corniceDress?: import('../houseSpec/row/types.js').RowCorniceDress;
  /** The storey behind the cornice: a slate mansard face (`riseM` over the wall top) with its dormers, a pitched (hipped)
   *  roof with its dormers on the street slope (`pitched`), or a flat lid. */
  roofStorey?: { kind: 'mansard' | 'pitched' | 'none'; riseM?: number; material?: 'slate' | 'tile' | 'zinc'; dormers: RowDormerDraw[];
    /** The mansard runs on into the neighbour's on this side (left/right as seen): no hip, no eaves return there. */
    joins?: { left?: boolean; right?: boolean };
    /** The member's street front width (lane D `members[].widthM`, m): which outline wall the roof faces on a corner. */
    frontM?: number };
  heads?: RowHeadsDraw[];
  /** Wall components the series states beyond the heads and cornice (bands: `floor-cornices`, `string-courses`,
   *  `speklagen`); each must be a facade component id. */
  extras?: string[];
  /** A souterrain under the stated storeys (houseSpec/storeyPlan.ts): the ground cell is the souterrain. */
  souterrain?: boolean;
  /** The series' one window look (threeBuildingFeatures bayLookFor): window axes per house front, the series' year and
   *  cornice line, so every member picks the same preset whatever its own height, year or position. */
  look?: { bays: number; year?: number | null; heightM?: number | null; seed?: string; whiteFrames?: boolean; /** The record's glazing as the painter's sash. */ sash?: 'plain' | 'transom' | 'paired-transom' | 'six-over-six' };
  /** A stoop up to the bel-etage street door (a souterrain front), the door on this side as seen from the street. */
  stoop?: { side: 'left' | 'right' | 'centre'; /** false: a raised ground door with no stoop read (no steps drawn). */ steps?: false;
    /** The flight's form and an iron railing, as the ground states (RowGround.stoopForm / stoopRailing). */
    form?: 'straight' | 'side' | 'double'; railing?: true; doorcase?: import('../houseSpec/row/types.ts').RowDoorcase };
  /** The basement row's share of the upper pitch, when not SOUTERRAIN_FACTOR (low basement windows). */
  souterrainFactor?: number;
  /** The street door as read (left/right/centre as seen; `index` of `bays` ground openings, left to right as seen). */
  door?: { side: 'left' | 'right' | 'centre'; index?: number; bays?: number; /** A stated doorcase (RowGround.doorcase). */ doorcase?: import('../houseSpec/row/types.ts').RowDoorcase };
  /** The ground storey's use: a shop ground draws the shop window (specShop), a dwelling ground none. */
  shop?: boolean;
  /** The ground (shopfront) colour as the record states it (`ground.colour`), drawn as stated. */
  groundHex?: string;
  /** Stated shop units (`ground.shopUnits`); 1 = one opening, not split by width (row-shopfront). */
  shopUnits?: number;
  /** The stated balcony: renderer upper storeys (1 = the first upper row) and axis. */
  balcony?: { storeys: number[]; axis: 'centre' | 'all' };
  /** The stated erker (lane R round 24): renderer rows (0 = ground, 1 = the first upper row), plan, roof balcony. */
  erker?: { storeys: number[]; kind: 'box' | 'canted'; roofBalcony?: true; width?: 'full'; side?: 'left' | 'right' };
  /** Upper windows' share of their axis pitch, frames included (the row type's window width, rowSeries.ts ROW_TYPE_LOOK). */
  windowShare?: number;
  /** The stated window joinery (RowDesign.glazing): kind, white frame and bar widths (m), panes per sash. */
  glazing?: RowGlazingDraw;
  /** Floor lines over the ground (m above the street datum) when the storeys are laid out by stated window heights. */
  floorsM?: number[];
  /** Ground storeys faced apart from the wall (RowDesign.groundWall), per front span. */
  groundWalls?: RowGroundWallDraw[];
  /** Stated basement fronts (RowGround.basementFront), per front span. */
  basements?: RowBasementDraw[];
  /** Stated warehouse loading-door bays (RowDesign.warehouseBay), per front span. */
  warehouseBays?: RowWarehouseBayDraw[];
}
export type RowGlazingDraw = { kind: string; frameM: number; barM: number; panes?: number };
/** A front's ground-storey facing as drawn (row-ground-wall): its span as fractions of the pand front, colour and top. */
export type RowGroundWallDraw = { a0: number; a1: number; hex: string; top: 'plain' | 'ledge' | 'scrolled' };
/** A front's basement as drawn (row-basement): its span, the plinth's colour, its doorways' spans (fractions of the pand
 *  front, as seen) and their head. */
export type RowBasementDraw = { a0: number; a1: number; hex: string; head: 'round' | 'segmental'; doors: Array<[number, number]> };
/** A warehouse front's centred loading-door bay as drawn (row-warehouse-bay). */
export type RowWarehouseBayDraw = {
  a0: number; a1: number; shutterHex?: string; groundShutters?: boolean; shutterStoreys?: number[];
  quoins?: boolean; archedImposts?: boolean; hoist?: boolean; sideBays?: number;
  groundDoorHex?: string; frameHex?: string; sideFrameHex?: string; sideShape?: 'arch' | 'square';
  continuousShaft?: boolean; variant?: 'pakhuis' | 'modern-split';
};

/** One sub-front of a pand (fractions of the span, left to right as seen) with its own measured top and crown. */
export interface SubFrontRecord { a0: number; a1: number; wallHex?: string; eavesM?: number | null; topM?: number | null; crown?: RowFrontRecord['crown']; fallback?: 'row-line' }

export { ROW_FRONT_DEFAULT, rowFrontEnabled } from './rowFrontFlag.js';
import { rowFrontEnabled } from './rowFrontFlag.js';
import { offerStatedHouses } from './statedHouses.js';
import { flatTablesOn } from '../engine/flatTables.js';
/**
 * Step e, subtract before adding: the only wall extras a front record's house draws unless a register or spec states
 * more. Gone: flower boxes, iron and Juliet balconies, corner pilasters and pale masonry quoins, cornice vases (the roof
 * finials), door canopies, 3D shutters, shop canopies, stucco hoods, floor cornices; the Haarlemmerdijk strips show none.
 */
export const ROW_FRONT_EXTRAS: readonly string[] = ['window-sills', 'white-window-frames', 'door-surround', 'wall-anchors', 'plinth', 'downpipe'];
/** A record house's shopfront paint (sign, fascia, awning accent): the photo's shopfronts are dark and muted. */
export const ROW_FRONT_SHOP_HEX = '#2e2b29';
let flagNow: boolean | undefined;
export function rowFrontOn(): boolean {
  if (flagNow !== undefined) return flagNow;
  const g = globalThis as { location?: { search?: string }; process?: { env?: Record<string, string | undefined> } };
  return (flagNow = rowFrontEnabled(g.location?.search ?? null, g.process?.env?.ROW_FRONT ?? null));
}
/** Tests and harnesses: forget the cached flag. */
export const resetRowFront = () => { flagNow = undefined; };

/** Lane 2 crown family -> this renderer's family; a flat parapet, an unplaced crown and no read draw a plain cornice. */
const LANE2_FAMILY: Readonly<Record<string, RowCrownFamily>> = {
  neck: 'neck', bell: 'bell', step: 'step', spout: 'spout', point: 'point', 'straight-cornice': 'cornice', 'flat-parapet': 'cornice',
  'raised-dormer-hoist': 'raised-cornice-dormer', other: 'cornice',
};
/** Interim: lane 2 writes a crown's chimney in its note ("a chimney stands on the neck to about 14.0 m"). */
const CHIMNEY_NOTE = /chimney[^.;]*?(?:to|at) (?:about )?(\d+(?:\.\d+)?) m/i;
const CONFIDENCE = { high: 0.9, medium: 0.7, low: 0.3 } as const;
const r2 = (v: number) => Math.round(v * 100) / 100;
/**
 * Lane 2's datum: every height is above the face's street ground (`streetGroundNAP`); the renderer's is the pand's own
 * 3DBAG ground. On the dijk the two differ by up to 1.9 m between neighbours. Pand height = value + street - ground.
 */
export const toPandDatum = (r: Pick<FrontRecord, 'streetGroundNAP' | 'groundNAP'>, value: number): number => heightAbovePandGround(r, value);

/**
 * The one adapter from lane 2's front record to this renderer's record. A record without a measured front top
 * (`fallback: 'row-line'`) takes the row line: the median front top of its measured neighbours on the same face (two
 * either side, in the table's street order), in the street datum, then moved to its own ground; with no measured
 * neighbour, `interim` (lane 1's skyline read) if given; else the record keeps a null top and the house its 3DBAG wall.
 */
/**
 * A pand with sub-fronts (lane 2 `fronts`, HD22/24 167819): one record for the mesh, which draws one pand. The wall
 * top, storeys and crown are the tallest front's (the mesher's run has one top), the ground the lowest; the traced
 * openings of every sub-front go into one trace (x is already along the pand's span); each sub-front keeps its span and
 * wall colour (`subFronts`), which the mesher tints and parts with a party-wall break.
 */
export function mergeSubFronts(fr: FrontRecord): FrontRecord {
  const fs = (fr.fronts ?? []).filter(f => f.to > f.from);
  if (fs.length < 2) return fr;
  const measured = fs.filter(f => !f.fallback && f.frontTopM !== null);
  if (!measured.length) return fr;
  const tallest = measured.reduce((a, b) => b.frontTopM! > a.frontTopM! ? b : a), widest = measured.reduce((a, b) => b.to - b.from > a.to - a.from ? b : a);
  const traced = fs.filter(f => f.trace && f.trace.confidence !== 'low');
  const trace = traced.length ? { ...widest.trace ?? traced[0].trace!, storeys: Array.from({ length: Math.max(...traced.map(f => f.trace!.storeys.length)) }, (_, i) => traced.flatMap(f => f.trace!.storeys[i] ?? [])),
    shopBandTopM: Math.min(...traced.map(f => f.trace!.shopBandTopM ?? Infinity)) === Infinity ? null : Math.min(...traced.map(f => f.trace!.shopBandTopM ?? Infinity)),
    confidence: traced.some(f => f.trace!.confidence === 'medium') ? 'medium' as const : 'high' as const } : undefined;
  const grounds = measured.map(f => f.groundStoreyTopM).filter((v): v is number => v !== null);
  return { ...fr, frontTopM: tallest.frontTopM, frontTopKind: tallest.frontTopKind, crown: tallest.crown, storeys: Math.max(...measured.map(f => f.storeys ?? 0)) || null,
    groundStoreyTopM: grounds.length ? Math.min(...grounds) : null, rows: widest.rows, bays: measured.reduce((n, f) => n + (f.bays ?? 0), 0) || null, wall: widest.wall,
    confidence: tallest.confidence, fallback: undefined, ...(trace ? { trace } : {}) } as FrontRecord;
}

export function rowFrontFromRecord(whole: FrontRecord, neighbours: readonly FrontRecord[] = [], interim?: RowFrontRecord | null): RowFrontRecord {
  const fr = mergeSubFronts(whole);
  const at = (v: number | null) => v === null ? null : toPandDatum(fr, v);
  const sources: Record<string, string> = { record: `front-records ${fr.face} ${fr.confidence}` };
  const family: RowCrownFamily = fr.fallback ? 'cornice' : LANE2_FAMILY[fr.crown.family ?? 'other'];
  let eavesM = at(fr.frontTopM), topM: number | null = null;
  if (eavesM !== null) sources.eaves = `front record ${fr.frontTopKind}`;
  else {
    const near = neighbours.filter(n => n.pandId !== fr.pandId && n.face === fr.face && !n.fallback && n.frontTopM !== null).map(n => n.frontTopM!).sort((a, b) => a - b);
    if (near.length) { eavesM = at(near[Math.floor(near.length / 2)]); sources.eaves = `row line (median of ${near.length} measured neighbours, street datum)`; }
    else if (interim?.eavesM != null) { eavesM = interim.eavesM; sources.eaves = `interim ${interim.sources.eaves ?? 'skyline'}`; }
  }
  const gabled = family !== 'cornice' && family !== 'raised-cornice-dormer';
  if (gabled && eavesM !== null) topM = at(fr.crown.topM) ?? r2(eavesM + 1.5);
  else topM = eavesM;
  const crown: RowFrontRecord['crown'] = { family };
  if (gabled && topM !== null && eavesM !== null) crown.riseM = r2(topM - eavesM);
  if (gabled && fr.crown.widthM !== null) crown.widthM = fr.crown.widthM;
  if (gabled && fr.crown.neckWidthM !== null) crown.neckWidthM = fr.crown.neckWidthM;
  // A cornice front's raised centre: a crowned, lantern, pediment or box dormer (or a raised attic) standing on the
  // cornice, 0.4 to 4 m over it. Not a set-back dormer (behind the cornice) nor a mansard face.
  const pieceTop = fr.crown.dormer?.topM ?? fr.crown.topM;
  if (!gabled && !fr.fallback && fr.frontTopM !== null && pieceTop !== null && pieceTop - fr.frontTopM >= 0.4 && pieceTop - fr.frontTopM <= 4
    && fr.crown.dormer?.kind !== 'set-back' && !/mansard/i.test(fr.crown.note ?? '')) {
    crown.piece = { topM: at(pieceTop)!, kind: fr.crown.dormer?.kind ?? 'raised', ...(fr.crown.widthM ?? fr.crown.neckWidthM ? { widthM: (fr.crown.widthM ?? fr.crown.neckWidthM)! } : {}) };
  }
  if (fr.crown.atticWindows !== null) crown.atticWindows = fr.crown.atticWindows;
  if (fr.crown.hoist !== null) crown.hoist = fr.crown.hoist;
  // The crown's own openings and stack (gabled crowns): the trace's attic lights above the gable foot, and a chimney
  // standing on the crown (lane 2's note until the record carries a field: CHIMNEY_NOTE).
  const tr = fr.trace, sp = fr.bagWidthM;
  if (gabled && eavesM !== null && tr && tr.confidence !== 'low' && sp && sp > 1) {
    const lights = tr.storeys.flat().filter(o => o.kind === 'attic' && at(o.y)! >= eavesM - 0.3 && o.w > 0.1 && o.h > 0.1);
    if (lights.length) crown.lights = lights.map(o => [r2(o.x - sp / 2), r2(o.x + o.w - sp / 2), r2(at(o.y)! - eavesM), r2(at(o.y + o.h)! - eavesM)]);
  }
  const chim = gabled && eavesM !== null ? CHIMNEY_NOTE.exec(fr.crown.note ?? '') : null;
  if (chim && topM !== null && at(+chim[1])! > topM + 0.3) { crown.chimney = { topM: at(+chim[1])!, widthM: 0.6 }; sources.chimney = 'lane 2 crown note'; }
  const out: RowFrontRecord = { pandId: fr.pandId, face: fr.face, topM, eavesM, crown, confidence: CONFIDENCE[fr.confidence], sources };
  if (fr.storeys !== null && !fr.fallback) out.storeys = fr.storeys;
  if (fr.rows.length && !fr.fallback) out.rows = fr.rows.map(r => ({ sillM: at(r.sillM)!, headM: at(r.headM)! }));
  if (fr.bays !== null && !fr.fallback) out.bays = fr.bays;
  if (fr.groundStoreyTopM !== null && !fr.fallback) out.groundTopM = at(fr.groundStoreyTopM)!;
  if (fr.wall?.hex && fr.wall.source) out.wall = { hex: fr.wall.hex, source: fr.wall.source, ...(fr.wall.finish ? { finish: fr.wall.finish } : {}) };
  const t = fr.trace, span = fr.bagWidthM;
  if (t && t.confidence !== 'low' && span && span > 1) {
    const top = fr.frontTopM ?? Infinity;
    const wins = t.storeys.slice(1).flat().filter(o => o.kind !== 'attic' && o.kind !== 'door' && o.kind !== 'shop' && o.y + o.h <= top + 0.05 && o.w > 0.1 && o.h > 0.1);
    out.spanM = span;
    if (wins.length) out.windows = wins.map(o => ({ a0: r2(Math.max(0, o.x) / span * 1000) / 1000, a1: r2(Math.min(span, o.x + o.w) / span * 1000) / 1000, sillM: at(o.y)!, headM: at(o.y + o.h)!, kind: o.kind }));
    const doors = (t.storeys[0] ?? []).filter(o => o.w > 0.1 && o.h > 0.1 && o.x < span && o.x + o.w > 0);
    if (doors.length) out.ground = doors.map(o => ({ a0: r2(Math.max(0, o.x) / span * 1000) / 1000, a1: r2(Math.min(span, o.x + o.w) / span * 1000) / 1000, sillM: at(o.y)!, headM: at(o.y + o.h)!,
      kind: o.kind === 'door' ? 'door' as const : o.kind === 'shop' ? 'shop' as const : 'window' as const }));
    if (t.shopBandTopM !== null) out.shopTopM = at(t.shopBandTopM)!;
    if (t.fascia?.hex) out.fasciaHex = t.fascia.hex;
  }
  // Each sub-front through this adapter on its own (its width, the pand's datum): its own top and crown for the stepped
  // wall top (stepCrown, the mesher's stepped run).
  if (fr !== whole && span) out.subFronts = whole.fronts!.map(f => {
    const own = rowFrontFromRecord({ ...whole, ...f, fronts: undefined, bagWidthM: f.to - f.from, trace: undefined } as FrontRecord);
    return { a0: Math.round(f.from / span * 1000) / 1000, a1: Math.round(Math.min(span, f.to) / span * 1000) / 1000, ...(f.wall?.hex ? { wallHex: f.wall.hex } : {}),
      eavesM: own.eavesM, topM: own.topM, crown: own.crown, ...(own.fallback ? { fallback: own.fallback } : {}) };
  });
  if (fr.fallback) out.fallback = 'row-line';
  // A fallback keeps lane 1's skyline read: a gable standing over the row line still draws (skylineGable).
  if (fr.fallback && interim?.skyline) out.skyline = interim.skyline;
  return out;
}

/** Every record of a lane 2 table through the adapter; `interim` fills only where the table has no height at all. */
export function rowFrontsFromTable(table: Pick<FrontRecordTable, 'records'>, interim: readonly RowFrontRecord[] = []): RowFrontRecord[] {
  const byPand = new Map(interim.map(r => [key(r.pandId), r]));
  return table.records.map((fr, i) => {
    const sameFace = table.records.filter((n, j) => n.face === fr.face && Math.abs(j - i) <= 2);
    return rowFrontFromRecord(fr, sameFace, byPand.get(key(fr.pandId)));
  });
}
/** A records file: lane 2's table (records carry `streetGroundNAP`) or lane 1's interim list. */
export function rowFrontsFromFile(json: { records?: unknown[] }, interim: readonly RowFrontRecord[] = []): RowFrontRecord[] {
  const list = (json.records ?? []) as Array<Record<string, unknown>>;
  return list.length && typeof list[0].streetGroundNAP === 'number' ? rowFrontsFromTable(json as FrontRecordTable, interim) : list as unknown as RowFrontRecord[];
}

/**
 * A record, or its JSON (`keepRowFrontText`). The page holds 8,000 of them all ride and reads few: the compiled cells carry what
 * they say. As objects they were 200,000 of the 2.35 million that a full memory clean-up walks (2 Jan 2027), as text 8,000.
 */
const records = new Map<string, RowFrontRecord | string>();
const key = (id: string) => String(id).replace(/^NL\.IMBAG\.Pand\./, '').slice(-16);
offerStatedHouses(id => rowFrontOn() && records.has(key(id)));
/** Install the block's records (Node: scripts/world/pipeline.ts from ROW_FRONT_RECORDS; tests directly). */
export function setRowFrontRecords(list: readonly RowFrontRecord[]): void { records.clear(); added.clear(); for (const r of list) records.set(key(r.pandId), r); }
/** Add records under the ones installed: a pand that already has a record keeps it (the centrum look, centrumLook/flag.ts). */
export function addRowFrontRecords(list: readonly RowFrontRecord[]): number { let n = 0; for (const r of list) if (!records.has(key(r.pandId))) { records.set(key(r.pandId), r); added.add(key(r.pandId)); n++; } return n; }
/** Pands whose record came in through addRowFrontRecords (the centrum look): their features carry `centrumLook: true`
 *  (the coarse mesher draws their gables as outlines, threeBuildingFeatures). Empty unless the look is on. */
const added = new Set<string>();
/** A record held as text is read anew for each call, so what a caller does to it stays with that caller. */
export function rowFrontFor(id: unknown): RowFrontRecord | null {
  const found = typeof id === 'string' || typeof id === 'number' ? records.get(key(String(id))) : undefined;
  return typeof found === 'string' ? JSON.parse(found) as RowFrontRecord : found ?? null;
}
/** From here on the installed records are held as text (the page, where they came out of a JSON file and say the same). */
export function keepRowFrontText(): void { for (const [k, r] of records) if (typeof r !== 'string') records.set(k, JSON.stringify(r)); }

/** The browser's records, under the site root (scripts/house-line/row-front/publish-browser.ts writes them). */
export const ROW_FRONT_BROWSER_PATH = 'data/front-records/row-front.json';

/**
 * Browser wiring (`?rowFront=1`): fetch the published records once and install them before the block's tiles are
 * decorated. The decorator (withRowFront) runs on the main thread and writes everything the chunk worker's mesher reads
 * into the feature's properties, so the worker needs no records. Resolves false with the flag off or on a failed read.
 */
let loading: Promise<boolean> | null = null;
export function loadRowFrontRecords(base = '', fetchFn: typeof fetch | undefined = (globalThis as { fetch?: typeof fetch }).fetch): Promise<boolean> {
  if (!rowFrontOn() || !fetchFn) return Promise.resolve(false);
  return loading ??= fetchFn(`${base}${ROW_FRONT_BROWSER_PATH}`).then(r => r.ok ? r.json() : null).then(async json => {
    if (!json) return false;
    setRowFrontRecords(rowFrontsFromFile(json));
    // The centrum look (`?centrumLook=1`, src/canalRecall/centrumLook): its records under the published ones.
    if (centrumLookOn()) {
      const look = await fetchFn(`${base}${CENTRUM_LOOK_BROWSER_PATH}`).then(r => r.ok ? r.json() : null).catch(() => null);
      if (look) addRowFrontRecords(rowFrontsFromFile(look));
    }
    if (flatTablesOn()) keepRowFrontText();
    return records.size > 0;
  }).catch(() => false);
}

/** House rows: the wall dressing a series states (the mesher hands it to the extras as `rowDress`). */
/** A single shopfront's frame when the record states no ground colour. */
export const ROW_SHOP_FRAME = '#e6e1d6';
/** The widths the casement cells paint themselves (bayLook.ts PLAN_ZUID_CASEMENT's openingOccupancy). */
const CASEMENT_CELL_SHARE = 0.71;
/** A front whose cells already paint its casements at the stated width, set in the wall with their own glass: flat panes over them (row-glazing) would only hide that. */
export const cellGlazed = (s: Pick<RowSeriesDraw, 'look' | 'windowShare'>): boolean =>
  (s.look?.sash === 'transom' || s.look?.sash === 'paired-transom') && s.windowShare !== undefined && Math.abs(s.windowShare - CASEMENT_CELL_SHARE) < 0.02;
export function rowDressOf(series: RowSeriesDraw): { omitExtras?: string[]; cornice?: string; corniceDress?: RowSeriesDraw['corniceDress']; heads?: RowHeadsDraw[]; extras?: string[]; stoop?: RowSeriesDraw['stoop']; door?: RowSeriesDraw['door']; balcony?: RowSeriesDraw['balcony']; erker?: RowSeriesDraw['erker']; windowShare?: number; glazing?: RowGlazingDraw; floorsM?: number[]; groundWalls?: RowGroundWallDraw[]; basements?: RowBasementDraw[]; warehouseBays?: RowWarehouseBayDraw[]; shopFront?: { frameHex: string; side: 'left' | 'right' | 'centre' } } {
  const single = series.shop === true && series.shopUnits === 1;
  const extras = [...(series.extras ?? []), ...(series.stoop ? ['row-stoop'] : []), ...(series.door?.doorcase && !series.stoop ? ['row-doorcase'] : []), ...(series.windowShare && !cellGlazed(series) ? ['row-glazing'] : []), ...(series.glazing ? ['row-sash'] : []), ...(series.floorsM?.length ? ['row-floors'] : []), ...(series.groundWalls?.length ? ['row-ground-wall'] : []), ...(single ? ['row-shopfront'] : []), ...(series.basements?.length ? ['row-basement'] : []), ...(series.warehouseBays?.length ? ['row-warehouse-bay'] : [])];
  return { ...(series.omitExtras?.length ? { omitExtras: series.omitExtras } : {}), ...(series.cornice && series.cornice !== 'none' ? { cornice: series.cornice } : {}), ...(series.corniceDress ? { corniceDress: series.corniceDress } : {}), ...(series.heads?.length ? { heads: series.heads } : {}), ...(extras.length ? { extras } : {}), ...(series.stoop ? { stoop: series.stoop } : {}), ...(series.door ? { door: series.door } : {}), ...(series.balcony ? { balcony: series.balcony } : {}), ...(series.erker ? { erker: series.erker } : {}), ...(series.windowShare ? { windowShare: series.windowShare } : {}), ...(series.glazing ? { glazing: series.glazing } : {}), ...(series.floorsM?.length ? { floorsM: series.floorsM } : {}), ...(series.groundWalls?.length ? { groundWalls: series.groundWalls } : {}), ...(series.basements?.length ? { basements: series.basements } : {}), ...(series.warehouseBays?.length ? { warehouseBays: series.warehouseBays } : {}), ...(single ? { shopFront: { frameHex: series.groundHex ?? ROW_SHOP_FRAME, side: series.door?.side ?? 'left' } } : {}) };
}

/** Crown family -> the roof planner's gable profile. */
export const FAMILY_GABLE: Readonly<Record<RowCrownFamily, GableShape | null>> = {
  cornice: null, 'raised-cornice-dormer': null, neck: 'neck', bell: 'bell', point: 'plain', step: 'step', spout: 'spout',
};
/** The lowest front the planner roofs (planBuildingRoof refuses under 6.5 m); a record below it keeps a flat lid. */
const MIN_PLANNED_M = 6.5;

type Feature = { type?: string; properties: Record<string, unknown>; geometry: unknown };

/**
 * The record's wall as measured (exposure-corrected, no display lift). A `reviewed` wall (a strip
 * measurement a read checked against the photo) skips the pale-warm guard, as `reviewedWallSource` does; a
 * `strip-measured` one goes through it and is held (null: today's wall) when it trips. Plaster and stucco are renders.
 */
export function recordWall(rec: RowFrontRecord): string | null {
  const w = rec.wall;
  if (!w || !/^#[0-9a-f]{6}$/i.test(w.hex)) return null;
  // Lane 2's hex already has the capture's exposure taken out (lane WC option c): no second lift (the spec display's
  // lift drew 167816 at L 0.40 for a 0.36 reading and 176101 at 0.62 for 0.53).
  const drawn = w.hex.toLowerCase();
  // `judged` (house rows): the series' family tone (houseSpec/judgedColour.ts), never a reading, so no pale-warm hold.
  if (w.source === 'reviewed' || w.source === 'judged') return drawn;
  const render = w.finish === 'plaster';
  return paleWarmHeld(drawn, { render, readingL: hexToOklab(w.hex)[0] }) ? null : drawn;
}

/** The measured windows' height as a share of their storey (sill-to-sill pitch; the top row's storey runs to the wall top). */
export function windowShare(rec: RowFrontRecord, eavesM: number): number | null {
  const rows = rec.rows ?? [];
  if (!rows.length) return null;
  const shares = rows.map((r, i) => { const next = rows[i + 1]?.sillM ?? Math.min(eavesM, r.headM + (r.sillM - (rows[i - 1]?.headM ?? rec.groundTopM ?? r.sillM - 0.6))); return (r.headM - r.sillM) / Math.max(0.5, next - r.sillM); });
  const v = shares.reduce((a, b) => a + b, 0) / shares.length;
  return Number.isFinite(v) && v > 0.3 && v < 0.95 ? Math.round(v * 100) / 100 : null;
}

/**
 * Step d, levels: a measured record's storey count is drawn exactly (`storeysFit`), its ground storey at the measured
 * shop or fascia top, and its rows up to the wall top: the cornice's, or a gable's foot, so the roof storey is the gable's
 * light and never a full row (`roofStorey` dropped). A type preset's count (haarlemmer-shop-cornice-*) gives way, and so
 * does the structure prior (it only runs without a stated count). A row-line record keeps today's count.
 */
/** How far a street run's length may differ from the traced span (m, or this share of it) for the run to take the
 *  traced boxes: a longer run is a corner or a front the strip only partly covers (167821), not this front. */
export const ROW_FRONT_SPAN_TOLERANCE = { m: 0.5, share: 0.12 } as const;
export const runTakesTrace = (runM: number, spanM: number | undefined): boolean =>
  !spanM || Math.abs(runM - spanM) <= Math.max(ROW_FRONT_SPAN_TOLERANCE.m, ROW_FRONT_SPAN_TOLERANCE.share * spanM);
/** A stated sub-front crown (a step gable) also stands on a street run shorter than the front, down to this share of it: the
 *  outline's front breaks at a party-wall overlap or a kink, so the visible run is part of this front, never a corner
 *  (lane D round 8: 6 of 12 belt gables in held-out rounds 5-7 were dropped, Prinsengracht 175981-175984 on 2.5-2.7 m
 *  runs of 4.1-4.2 m fronts, 168411 4.1 of 8.8 m). */
export const STEP_RUN_MIN_SHARE = 0.45;
export const runTakesSteps = (runM: number, spanM: number | undefined): boolean =>
  runTakesTrace(runM, spanM) || (!!spanM && runM < spanM && runM >= STEP_RUN_MIN_SHARE * spanM);

/** Interim window width as a share of the bay (coordinator: about 60-70 %). */
export const ROW_FRONT_WINDOW_SHARE = 0.64;

export function levels(sr: Record<string, unknown> | null, rec: RowFrontRecord, eavesM: number, corniceCrown: boolean): { specRecipe?: Record<string, unknown> } {
  const measured = !rec.fallback && rec.storeys !== undefined && rec.storeys >= 1;
  // A generated row's record names no source for its wall: 6,568 of the 6,578 (2026-12-22), 2,430 of them one brown. That
  // is a guess, and what an eye read off the row's photo beats it (look/readWall.ts); so do its bays and balconies.
  const guessed = !!rec.wall && rec.wall.source === 'judged' && !rec.sources?.wall;
  const wallHex = (guessed && rec.pandId ? drawnReadWall(rec.pandId, rec.series?.id ?? rec.pandId) : null) ?? recordWall(rec);
  if (!sr && !measured && !wallHex) return {};
  const out: Record<string, unknown> = { ...(sr ?? {}), eavesM, ...(corniceCrown ? { corniceCrown: true } : {}) };
  if (wallHex) { out.wallHex = wallHex; delete out.heldBrick; }
  if (guessed && !buurtKitOf(rec.buurtKit)?.erkers.length && !rec.series?.erker) out.guessedFront = true;
  // The photo's fascia colour per front, muted by lane 2's trace (drawn as is: threeBuildingFeatures).
  if (rec.fasciaHex) out.fasciaHex = rec.fasciaHex;
  if (rec.subFronts) out.subFronts = rec.subFronts;
  // The traced ground openings (doors and shop windows) the mesher cuts the ground storey at.
  if (rec.ground?.length) out.groundBoxes = rec.ground;
  if (rec.spanM && (rec.ground?.length || rec.windows?.length)) out.frontSpanM = rec.spanM;
  if (measured) {
    out.storeys = rec.storeys; out.storeysFit = true; out.storeysSrc = 'front-record';
    delete out.roofStorey; delete out.souterrain;
    if (rec.bays) out.bays = rec.bays;
    const h = windowShare(rec, eavesM);
    if (h !== null) out.windowH = h;
    // Step d (option c): the boxes the mesher places cells on. Interim: each measured row x the bay count, centred in
    // its bay at ROW_FRONT_WINDOW_SHARE of it (fractions of the front); lane 2's traced boxes replace these.
    if (rec.windows?.length) out.windowBoxes = rec.windows;
    else if (rec.rows?.length && rec.bays) out.windowBoxes = interimBoxes(rec.rows, rec.bays, 1, ROW_FRONT_WINDOW_SHARE);
    // The ground storey stops under the lowest placed window's sill (its frame and sill fit in between).
    const lowSill = Math.min(...((out.windowBoxes as Array<{ sillM: number }> | undefined) ?? []).map(b => b.sillM));
    const groundTop = rec.groundTopM !== undefined ? Math.min(rec.groundTopM, lowSill - 0.3) : undefined;
    if (groundTop !== undefined && groundTop > 2.4 && groundTop < eavesM - 2) out.groundM = r2(groundTop); else delete out.groundM;
  }
  return { specRecipe: out };
}

/** How far a photo's shopfront colour is muted for the fascia: chroma kept, lightness cap. */
export const ROW_FRONT_SHOP_MUTE = { chroma: 0.55, maxL: 0.82 } as const;

/**
 * The shopfront band's colour on a record's front: the photo's own shopfront colour (the HouseSpec's `shopHex`, read
 * from the ground-floor band) muted, so the row keeps its variety without the saturated brand paint; without one, the
 * plain dark band.
 */
export function rowFrontShopHex(photoHex: unknown): string {
  if (typeof photoHex !== 'string' || !/^#[0-9a-f]{6}$/i.test(photoHex)) return ROW_FRONT_SHOP_HEX;
  const [L, a, b] = hexToOklab(photoHex);
  return oklabToHex([Math.min(L, ROW_FRONT_SHOP_MUTE.maxL), a * ROW_FRONT_SHOP_MUTE.chroma, b * ROW_FRONT_SHOP_MUTE.chroma]);
}

/** Skyline gable thresholds: a peak this far over the front top, over this share of the front's width. */
export const SKYLINE_GABLE = { riseM: 1.5, share: 0.4 } as const;

/**
 * A low-confidence front (no strip read: seam, scaffold) whose skyline still shows a gable standing over the row line
 * (167820, Haarlemmerdijk 26: peak 2.2 m over the front top across 60 % of it) draws a neck gable from the skyline's
 * foot to its peak instead of a flat cornice. Its levels stay on the grid (it is still a fallback).
 */
export function skylineGable(rec: RowFrontRecord): RowFrontRecord | null {
  const sk = rec.skyline, peak = sk?.peakM, foot = sk?.footM ?? sk?.frontTopM, top = sk?.frontTopM, share = sk?.crownShare;
  if (!rec.fallback || peak == null || foot == null || top == null || share == null) return null;
  if (!(peak - top >= SKYLINE_GABLE.riseM && share >= SKYLINE_GABLE.share)) return null;
  return { ...rec, eavesM: foot, topM: peak, crown: { family: 'neck' }, crownFromSkyline: true };
}

/** A sub-front's own wall top and crown on a stepped run (the mesher draws the crown on its span, `widthM` wide). */
export interface StepCrown { wallTopM: number; crown?: RowCrown; gable?: GableShape; riseM?: number }
/**
 * What one sub-front stands to and wears: a cornice with a raised piece (the wall a band under the measured top, the
 * piece on it), a measured gable crown (neck, bell, point, step: the wall to its foot), else a plain top. The same
 * shapes withRowFront gives a whole pand, sized to the sub-front's width.
 */
export function stepCrown(f: SubFrontRecord, widthM: number): StepCrown | null {
  if (f.eavesM == null || !(f.eavesM > 2) || f.fallback || !f.crown) return null;
  const family = f.crown.family, piece = (family === 'cornice' || family === 'raised-cornice-dormer') ? f.crown.piece : undefined;
  if (piece && f.eavesM >= MIN_PLANNED_M + 0.5) {
    const band = 0.5, wallTopM = +(f.eavesM - band).toFixed(2);
    const crown: RowCrown = { shape: 'raised', riseM: +(piece.topM - wallTopM).toFixed(2), bandM: band, cap: piece.kind === 'pediment' ? 'pediment' : piece.kind === 'box' ? 'flat' : 'segmental' };
    if (piece.widthM) crown.neckW = Math.min(piece.widthM, widthM - 0.1);
    return { wallTopM, crown, gable: 'cornice', riseM: rowCrownRoofRise(crown, widthM) };
  }
  const shape = (family === 'point' ? 'point' : family) as RowCrownShape, gable = FAMILY_GABLE[family];
  if (gable && (ROW_CROWN_SHAPES as readonly string[]).includes(shape) && f.topM != null && f.topM - f.eavesM > 0.5) {
    const crown: RowCrown = { shape, riseM: +(f.topM - f.eavesM).toFixed(2) };
    if (f.crown.widthM) crown.footW = Math.min(f.crown.widthM, widthM);
    if (f.crown.neckWidthM) crown.neckW = f.crown.neckWidthM;
    if (f.crown.atticWindows !== undefined) crown.attic = f.crown.atticWindows;
    if (f.crown.chimney) crown.chimney = { topM: +(f.crown.chimney.topM - f.eavesM).toFixed(2), widthM: f.crown.chimney.widthM };
    return { wallTopM: f.eavesM, crown, gable, riseM: rowCrownRoofRise(crown, widthM) };
  }
  return { wallTopM: f.topM ?? f.eavesM };
}

/** A sub-front this much over its member's series line draws its own raised front (m). */
export const ROW_RAISED_FRONT_M = 0.5;
/** The sub-fronts of a series member with their steps when any front's top stands ROW_RAISED_FRONT_M over the series
 *  line `top`: every wall stops at the line, and a taller front carries a full-width raised front (a cornice band to
 *  its own top, `raised` crown with the band over the whole rise) on its span. Null when none is taller, the record has
 *  no span, or steps are off. */
export function rowRaisedFronts(rec: RowFrontRecord, top: number): Array<SubFrontRecord & { step: StepCrown }> | null {
  const span = rec.spanM, subs = rec.subFronts;
  if (!rowFrontStepsOn() || !span || !subs || subs.length < 2) return null;
  const topOf = (f: SubFrontRecord) => f.topM ?? f.eavesM ?? top;
  // A front standing to a lower line than the pand's (rowSeries: the pand takes its tallest line) steps down to it.
  const lowOf = (f: SubFrontRecord) => f.eavesM != null && f.eavesM < top - ROW_RAISED_FRONT_M ? f.eavesM : null;
  if (!subs.some(f => topOf(f) > top + ROW_RAISED_FRONT_M || lowOf(f) !== null)) return null;
  return subs.map(f => {
    const foot = lowOf(f) ?? top, rise = +(topOf(f) - foot).toFixed(2), W = (f.a1 - f.a0) * span;
    // A front stating its gable (step, neck, bell, point, spout with its rise) draws that outline from its line to its top.
    const g = f.crown ? rowGableCrown(f.crown, rise) : null;
    if (g) return { ...f, step: { wallTopM: foot, crown: g.crown, gable: g.gable, riseM: rowCrownRoofRise(g.crown, W) } };
    if (foot < top) return { ...f, step: { wallTopM: foot } };
    if (!(rise > ROW_RAISED_FRONT_M)) return { ...f, step: { wallTopM: top } };
    const crown: RowCrown = { shape: 'raised', riseM: rise, bandM: rise, cap: 'flat', onWall: true };
    return { ...f, step: { wallTopM: top, crown, gable: 'cornice' as const, riseM: rowCrownRoofRise(crown, W) } };
  });
}

/**
 * House rows: a stated gable crown (lane D's RowDesign.gable: the record's crown carries `riseM`) as the kit's
 * symmetric outline, `rise` over the series line: step treads (`steps`), neck, bell or point, white coping and edge
 * trim, the attic lights as stated (none stated: one where it fits). Null for a cornice crown or one without a rise.
 */
export function rowGableCrown(c: RowFrontRecord['crown'], rise: number): { crown: RowCrown; gable: GableShape } | null {
  const gable = FAMILY_GABLE[c.family], shape = c.family as RowCrownShape;
  if (!gable || !(ROW_GABLE_SHAPES as readonly string[]).includes(shape) || shape === 'raised' || !(typeof c.riseM === 'number' && c.riseM > 0) || !(rise > ROW_RAISED_FRONT_M)) return null;
  const crown: RowCrown = { shape, riseM: rise };
  if (c.steps) crown.steps = c.steps;
  if (c.atticWindows !== undefined) crown.attic = c.atticWindows;
  if (c.neckWidthM) crown.neckW = c.neckWidthM;
  if (c.hoist) crown.hoist = true;
  if (c.coping) crown.coping = c.coping;
  if (c.shutterHex) crown.shutterHex = c.shutterHex;
  if (c.atticSideLights) crown.atticSideLights = c.atticSideLights;
  const necked = shape === 'neck' || shape === 'bell';
  if (necked && c.cap) crown.cap = c.cap;
  // The neck over the shoulders: the shoulders end that far under the top (kit crownShoulderRise, a share of the rise).
  if (necked && c.neckOverM && c.neckOverM > 0) crown.shoulderRise = +Math.max(0.1, Math.min(0.9, 1 - c.neckOverM / rise)).toFixed(3);
  if (c.finials) crown.finials = true;
  if (shape === 'step' && c.shoulder === 'sloped') crown.shoulder = 'sloped';
  if (c.atticHead) crown.atticHead = c.atticHead;
  if (c.upperLight) crown.upperLight = true;
  if (c.stone) crown.stone = { ...c.stone };
  if (c.dress === 'belt') crown.dress = 'belt';
  return { crown, gable };
}
/** A one-front series member stating its gable: the whole front as one stepped span, its wall at the line, the gable on it. */
export function rowGableFront(rec: RowFrontRecord, top: number): Array<SubFrontRecord & { step: StepCrown }> | null {
  const span = rec.spanM;
  if (!rowFrontStepsOn() || !span || rec.subFronts?.length || rec.topM === null) return null;
  const g = rowGableCrown(rec.crown, +(rec.topM - top).toFixed(2));
  if (!g) return null;
  return [{ a0: 0, a1: 1, eavesM: top, topM: rec.topM, crown: rec.crown, step: { wallTopM: top, crown: g.crown, gable: g.gable, riseM: rowCrownRoofRise(g.crown, span) } }];
}
/** A series member whose crown is a stated gable (house rows): drawn by the series branch, the gable on its line. */
export const rowStatedGable = (rec: RowFrontRecord): boolean =>
  !!rec.series && rec.eavesM !== null && rec.topM !== null && rowGableCrown(rec.crown, +(rec.topM - rec.eavesM).toFixed(2)) !== null;

/** `ROW_FRONT_STEPS=0` / `?rowFrontSteps=0`: a pand with sub-fronts keeps one top and one crown (the tallest front's). */
export function rowFrontStepsOn(search?: string): boolean {
  try {
    if (search === undefined && typeof process !== 'undefined' && process.env?.ROW_FRONT_STEPS === '0') return false;
    const q = search ?? (typeof location !== 'undefined' ? location.search : '');
    return new URLSearchParams(q).get('rowFrontSteps') !== '0';
  } catch { return true; }
}

/** House rows: a mansard's rise over the wall top. A stated rise wins; else 3DBAG's roof over the series line (2.2-3.6 m,
 *  the mansard storey a 3DBAG plate can hold); else the period default 3.0 m (a 3DBAG roof below the line reads nothing). */
/** The row mansard's rise when the series states none: low, so the roof storey barely shows over the cornice (the
 *  Kinkerstraat photos; blind review 2026-11-14 read 3.0 m and 3DBAG's per-pand rise as too tall and saw-toothed). One
 *  rise per series: 3DBAG's per-pand roof is not read (98 stood above its neighbours on it). */
export const MANSARD_RISE = { period: 2.2 } as const;
/** A row series' ground storey over its upper pitch (a shop or raised ground floor: Kinkerstraat ~3.8 m under ~3.45 m). */
export const ROW_GROUND_FACTOR = 1.1;
/** The ground storey height every member of a series draws: from the series line and its storey count only. */
export function rowGroundM(topM: number, storeys: number): number {
  return +(ROW_GROUND_FACTOR * topM / (storeys - 1 + ROW_GROUND_FACTOR)).toFixed(2);
}
/** A pitched roof storey's rise over the cornice line (m): a hipped roof behind a belt cornice, its dormers on the street
 *  slope (lane D round 8). One rise per series, as the mansard's. */
export const PITCHED_RISE = { period: 3.0 } as const;
export function mansardRise(stated: number | undefined): number {
  return typeof stated === 'number' && Number.isFinite(stated) && stated > 0 ? stated : MANSARD_RISE.period;
}

export interface RowWallOnly { chunk: string; edge: [[number, number], [number, number]] }
/** The mesh id suffix of a row-drawn wall slab (a chunk-owned pand's street wall). */
export const ROW_WALL_SUFFIX = '#row-wall';
/** A row wall slab's depth behind its street face, and how far its back corners are pulled in along the face (m): its ends
 *  slant into the building, never in the plane of the chunk's side wall at a corner. */
export const ROW_WALL_SLAB = { depthM: 0.4, taperM: 0.15 } as const;
/** A feature withRowFront turned into a row wall slab (its own `#row-wall` id and the chunk it stands in front of). */
export function isRowWallSlab(f: { properties?: Record<string, unknown> | null }): boolean {
  const p = f.properties;
  return !!p && typeof p.rowWallOnly === 'string' && String(p.id ?? '').endsWith(ROW_WALL_SUFFIX);
}

export function rowWallOnlyOf(v: unknown): RowWallOnly | null {
  const w = v as { chunk?: unknown; edge?: unknown } | null;
  const pt = (q: unknown) => Array.isArray(q) && q.length === 2 && q.every(n => typeof n === 'number' && Number.isFinite(n));
  return w && typeof w.chunk === 'string' && Array.isArray(w.edge) && w.edge.length === 2 && w.edge.every(pt) ? { chunk: w.chunk, edge: [[...w.edge[0]], [...w.edge[1]]] as RowWallOnly['edge'] } : null;
}

/** The slab polygon on a stated street edge: its face on the edge, ROW_WALL_SLAB deep towards the footprint's middle. */
export function rowWallSlab(edge: RowWallOnly['edge'], geometry: unknown): { type: 'Polygon'; coordinates: number[][][] } | null {
  const g = geometry as { type?: string; coordinates?: any } | null;
  const ring: number[][] | undefined = g?.type === 'Polygon' ? g.coordinates?.[0] : g?.type === 'MultiPolygon' ? g.coordinates?.[0]?.[0] : undefined;
  if (!ring || ring.length < 4) return null;
  const [[lng0, lat0], [lng1, lat1]] = edge, kx = 111_320 * Math.cos(lat0 * Math.PI / 180), ky = 110_540;
  const ex = (lng1 - lng0) * kx, ey = (lat1 - lat0) * ky, len = Math.hypot(ex, ey);
  if (!(len > 1)) return null;
  const ux = ex / len, uy = ey / len;
  const pts = ring.slice(0, -1), mx = pts.reduce((t, q) => t + (q[0] - lng0) * kx, 0) / pts.length, my = pts.reduce((t, q) => t + (q[1] - lat0) * ky, 0) / pts.length;
  // Inward: the edge normal on the footprint's side.
  let nx = -uy, ny = ux;
  if (nx * mx + ny * my < 0) { nx = -nx; ny = -ny; }
  const { depthM: d, taperM: t } = ROW_WALL_SLAB;
  // On the world cells' 1e-7 degree grid (cellFormat.ts FOOT): the compile bakes the slab as the pand's footprint.
  const grid = (v: number) => Math.round(v * 1e7) / 1e7;
  const at = (x: number, y: number) => [grid(lng0 + x / kx), grid(lat0 + y / ky)];
  const a = at(0, 0), b = at(ex, ey), c = at(ex - ux * t + nx * d, ey - uy * t + ny * d), e = at(ux * t + nx * d, uy * t + ny * d);
  return { type: 'Polygon', coordinates: [[a, b, c, e, a]] };
}

/**
 * Decorator step after withHouseSpecCrown, before decorateRoof (galleryPipeline.ts). Applies steps a and b to a pand
 * with a record when the flag is on; otherwise returns the same object.
 */
export function withRowFront<T extends Feature>(feature: T): T {
  if (!rowFrontOn()) return feature;
  const found = rowFrontFor(feature.properties.id);
  const rec = found && skylineGable(found) || found;
  if (!rec || rec.eavesM === null || !(rec.eavesM > 2)) return feature;
  const p = feature.properties;
  const family: RowCrownFamily = rec.fallback && !rec.crownFromSkyline ? 'cornice' : rec.crown.family;
  const gable = FAMILY_GABLE[family];
  const { monumentGable, roofShapeTag: _tag, ...rest } = p;
  // A centrum-look record (addRowFrontRecords) stamps `centrumLook` on every branch below (threeBuildingFeatures' coarse outline).
  const held = { ...(typeof monumentGable === 'string' ? { historicGable: monumentGable } : {}), ...(added.has(key(rec.pandId)) ? { centrumLook: true } : {}) };
  const sr = p.specRecipe && typeof p.specRecipe === 'object' ? p.specRecipe as Record<string, unknown> : null;
  // House rows (lane R): a series member draws its series' design. A cornice front (the round-1 rows) stands to the
  // series cornice line with the series roof storey behind it; a gabled member takes the record's crown as before.
  if (rec.series && (family === 'cornice' || family === 'raised-cornice-dormer' || rowStatedGable(rec))) {
    // Buurt generator kit (`buurtKit`): the outline straightened onto the record's front line (one street run, so the
    // series' bays fit the whole front), the roof at the kit's rise and pitch, its erkers on the roof kit. No kit: as before.
    const kit = buurtKitEnabled() ? buurtKitOf(rec.buurtKit) : null;
    if (kit) feature = straightenFeature(feature, kit);
    const top = rec.eavesM, rs = rec.series.roofStorey, rise = rs?.kind === 'mansard' ? mansardRise(kit?.roof?.riseM ?? rs.riseM) : rs?.kind === 'pitched' ? (rs.riseM && rs.riseM > 0 ? rs.riseM : PITCHED_RISE.period) : kit && kitWantsCoping(kit) ? KIT_FLAT_RISE_M : 0;
    const mansard = rs && rise > 0.5 ? { ...rs, riseM: rise, ...(rs.kind !== 'mansard' && kit?.joins ? { joins: kit.joins } : {}) } : null;
    const lv = levels(sr, rec, top, true);
    // The series' souterrain reaches the storey plan (levels drops a spec's own); a lone spec read never does.
    // A front record's count is drawn as stated (storeyPlanDraws: advisory), so the series draws the plan's souterrain
    // itself, as storeyDraw would: every stated storey one row over a souterrain ground cell of SOUTERRAIN_FACTOR the
    // pitch (Weteringschans 169016, 171218). Measured rows (windowBoxes) already place the storeys and win.
    const sr2 = lv.specRecipe;
    if (sr2 && rec.series.souterrain) {
      sr2.souterrain = true;
      const k = rec.series.souterrainFactor ?? SOUTERRAIN_FACTOR;
      if (!sr2.windowBoxes && rec.storeys && rec.storeys >= 1) Object.assign(sr2, { storeys: rec.storeys + 1, groundM: +(k * top / (rec.storeys + k)).toFixed(2) });
    } else if (sr2 && !sr2.windowBoxes && rec.storeys && rec.storeys >= 2) {
      // Series members draw identical storey lines: the ground storey is ROW_GROUND_FACTOR of the upper pitch, from the
      // series line and count alone (the mesher's own fit scaled it with each front's width: Kinkerstraat 102 3.59 m,
      // 104 3.78 m, so 102's first-storey windows sat lower).
      sr2.groundM = rowGroundM(top, rec.storeys);
    }
    // Stated window rows (rowSeries.ts rowWindowRows): the ground storey, or the souterrain cell, they stand on.
    if (sr2?.windowBoxes && rec.rows?.length && rec.groundTopM !== undefined) {
      sr2.groundM = rec.groundTopM;
      if (rec.series.souterrain && rec.storeys) sr2.storeys = rec.storeys + 1;
    }
    // A stated ground colour is the shopfront's paint, drawn as stated (threeBuildingFeatures takes fasciaHex as is).
    if (sr2 && rec.series.groundHex) sr2.fasciaHex = rec.series.groundHex;
    // A member whose fronts carry their own taller tops (Kinkerstraat 126-138: two fronts of another series to 16.45 m
    // over 13.45 m): the wall keeps the series line and each taller front stands a raised front of its own to its top,
    // the step mesher's crown on its span (threeBuildingMesh steps). Without one, nothing changes.
    // A stated gable (house rows round 3: RowDesign.gable) is the same step on the gabled front's span.
    const raised = sr2 ? rowRaisedFronts(rec, top) ?? rowGableFront(rec, top) : null;
    if (sr2 && raised) sr2.subFronts = raised;
    // The centrum look's split houses (addRowFrontRecords): their tints on the bay grid (threeBuildingMesh tintBySubFront).
    if (sr2 && added.has(key(rec.pandId)) && Array.isArray(sr2.subFronts) && sr2.subFronts.length > 1) sr2.subFrontTint = true;
    // The raised fronts and the stated heads belong to the row's own street run: a corner member (126-138, 23 m down
    // the side street) keeps them off its other run by the member's width (runTakesTrace).
    if (sr2 && raised && rec.spanM && !sr2.frontSpanM) sr2.frontSpanM = rec.spanM;
    const props: Record<string, unknown> = { ...rest, ...held, rowFront: family, rowSeries: rec.series.id, rowDress: kit?.sash ? { ...rowDressOf(rec.series), mullionShare: KIT_MULLION_SHARE } : rowDressOf(rec.series), ...(rec.series.shop !== undefined ? { specShop: rec.series.shop } : {}), ...(rec.series.look ? { rowLook: kit?.sash ? { ...rec.series.look, sash: kit.sash } : rec.series.look } : {}), ...lv };
    const pitched = mansard?.kind === 'pitched';
    if (mansard) Object.assign(props, { height: +(top + mansard.riseM).toFixed(3), roofEavesHeightM: top, roofPlanned: true, roofShape: pitched ? 'hipped' : 'mansardHip', roofDormer: mansard.dormers.length > 0,
      rowRoof: { riseM: mansard.riseM, material: mansard.material ?? (pitched ? 'tile' : 'slate'), dormers: mansard.dormers, series: rec.series.id, ...(pitched ? { shape: 'hipped' } : {}), ...(mansard.joins ? { joins: mansard.joins } : {}), ...(kit ? { frontM: kitFrontM(kit) } : mansard.frontM ? { frontM: mansard.frontM } : {}),
        ...(kit && rec.storeys ? { kit: buurtRoofKitFor(kit, top, rec.storeys, Number(sr2?.groundM) || rowGroundM(top, rec.storeys)), frontN: frontNormalOf(kit.frontLine) } : {}) } });
    else Object.assign(props, { height: top, roofEavesHeightM: top, roofPlanned: false, roofShape: 'flat' });
    const slab = rec.wallOnly ? rowWallSlab(rec.wallOnly.edge, feature.geometry) : null;
    if (slab) {
      // The chunk keeps the roof and every other wall: the row draws the stated wall only, under its own mesh id so the
      // chunk's suppression of the pand does not hide it.
      delete props.rowRoof; delete props.roofDormer;
      Object.assign(props, { id: `${String(p.id)}${ROW_WALL_SUFFIX}`, height: top, roofEavesHeightM: top, roofPlanned: false, roofShape: 'flat', rowWallOnly: rec.wallOnly!.chunk });
      return { ...feature, properties: props, geometry: slab };
    }
    return { ...feature, properties: props };
  }
  // Sub-fronts with their own tops (HD22/24): a flat lid at the tallest wall top; the mesher steps each front's wall
  // down to its own top and stands its crown on it (stepCrown, threeBuildingMesh stepped run).
  const span = rec.spanM;
  const steps = rowFrontStepsOn() && span && rec.subFronts && rec.subFronts.length > 1 ? rec.subFronts.map(f => ({ ...f, step: stepCrown(f, (f.a1 - f.a0) * span) })) : null;
  if (steps && steps.every(f => f.step)) {
    const top = Math.max(...steps.map(f => f.step!.wallTopM));
    const out = levels(sr, rec, top, true);
    if (out.specRecipe) out.specRecipe.subFronts = steps;
    return { ...feature, properties: { ...rest, ...held, height: top, roofEavesHeightM: top, roofPlanned: false, roofShape: 'flat', rowFront: family, rowFrontSteps: true, ...out } };
  }
  const piece = !rec.fallback && (family === 'cornice' || family === 'raised-cornice-dormer') ? rec.crown.piece : undefined;
  if (piece && rec.topM !== null && rec.eavesM >= MIN_PLANNED_M + 0.5) {
    // Step c, cornice with a raised centre (HD22, HD12, HD6): a gable plate that is a full-width cornice band with the
    // piece standing on it, a low saddle hidden behind the band. The wall stops a band under the measured top.
    const band = 0.5, eaves = +(rec.eavesM - band).toFixed(2);
    const crown: RowCrown = { shape: 'raised', riseM: +(piece.topM - eaves).toFixed(2), bandM: band,
      cap: piece.kind === 'pediment' ? 'pediment' : piece.kind === 'box' ? 'flat' : 'segmental' };
    if (piece.widthM) crown.neckW = piece.widthM;
    if (rec.crown.atticWindows !== undefined) crown.attic = rec.crown.atticWindows;
    if (rec.crown.hoist) crown.hoist = true;
    const ptrial = (h: number) => roofPlanForFeature({ ...feature, properties: { ...rest, height: h, monumentGable: 'cornice', roofPlanned: true } } as never);
    const probe = ptrial(eaves + 3), W = probe?.pieces?.[0]?.rect.wid;
    if (probe && W) {
      const R = rowCrownRoofRise(crown, W), h = +(eaves + R).toFixed(3);
      if (ptrial(h)?.kind === 'gable') return { ...feature, properties: { ...rest, ...held, height: h, monumentGable: 'cornice', roofPlanned: true, roofShape: 'gable', roofEavesHeightM: eaves,
        rowFront: family, ...(rec.crown.hoist ? { rowFrontHoist: true } : {}), rowCrown: crown, rowCrownRoofRiseM: R, roofDormer: false, ...levels(sr, rec, eaves, true) } };
    }
  }
  // A kit record's stated gable whose apex the planner roofs keeps it on a low foot (round 18: 182846, foot 6.3 m).
  const gk = buurtKitEnabled() ? buurtKitOf(rec.buurtKit) : null;
  const lowKitGable = !!gk && rec.topM !== null && rec.topM - rec.eavesM > 0.5 && rec.topM >= MIN_PLANNED_M;
  if (!gable || (rec.eavesM < MIN_PLANNED_M && !lowKitGable)) {
    // A cornice (or a fallback) front: the wall to the measured top, a flat lid there, nothing over it from the street.
    const top = rec.topM ?? rec.eavesM;
    return { ...feature, properties: { ...rest, ...held, height: top, roofEavesHeightM: top, roofPlanned: false, roofShape: 'flat', rowFront: family,
      ...levels(sr, rec, top, true) } };
  }
  // Round 18 (lane R): a kit record whose crown is a stated gable keeps it; the kit's front parts (window fronts, entries,
  // cants...) stand under the crown on the street end, drawn by the gable roof's hook (`rowKit`). Absent: as before.
  if (gk) feature = straightenFeature(feature, gk);
  const crownKit = (lv: { specRecipe?: Record<string, unknown> }): Record<string, unknown> => {
    if (!gk || !rec.storeys || rec.storeys < 2) return {};
    const rk = buurtRoofKitFor(gk, rec.eavesM!, rec.storeys, Number(lv.specRecipe?.groundM) || rowGroundM(rec.eavesM!, rec.storeys));
    if (!rk || !kitDrawsFront(rk)) return {};
    // The coping hex is the flat series' roof; a gable keeps the planner's roof colour.
    const { roofHex: _flatRoof, ...kit } = rk;
    return { rowKit: { kit, frontN: frontNormalOf(gk.frontLine) } };
  };
  const trial = (h: number) => roofPlanForFeature({ ...feature, properties: { ...rest, height: h, monumentGable: gable, roofPlanned: true } } as never);
  // Step c: a crown the record sizes (neck, bell, point, step) is drawn from its own measured profile, the saddle
  // lowered inside it (houseLine/crownProfile.ts); the chimney stub and the dice dormers go.
  const shape = (family === 'point' ? 'point' : family) as RowCrownShape;
  if ((ROW_CROWN_SHAPES as readonly string[]).includes(shape) && rec.topM !== null && rec.topM - rec.eavesM > 0.5) {
    const crown: RowCrown = { shape, riseM: +(rec.topM - rec.eavesM).toFixed(2) };
    if (rec.crown.widthM) crown.footW = rec.crown.widthM;
    if (rec.crown.neckWidthM) crown.neckW = rec.crown.neckWidthM;
    if (rec.crown.atticWindows !== undefined) crown.attic = rec.crown.atticWindows;
    if (rec.crown.hoist) crown.hoist = true;
    if (rec.crown.lights) crown.lights = rec.crown.lights;
    if (rec.crown.chimney) crown.chimney = { topM: +(rec.crown.chimney.topM - rec.eavesM).toFixed(2), widthM: rec.crown.chimney.widthM };
    const probe = trial(rec.eavesM + 3), W = probe?.pieces?.[0]?.rect.wid;
    if (probe && W) {
      const R = rowCrownRoofRise(crown, W), h = +(rec.eavesM + R).toFixed(3);
      const plan = trial(h);
      const lv = levels(sr, rec, rec.eavesM, false);
      if (plan?.kind === 'gable') return { ...feature, properties: { ...rest, ...held, height: h, monumentGable: gable, roofPlanned: true, roofShape: 'gable', roofEavesHeightM: rec.eavesM,
        rowFront: family, ...(rec.crown.hoist ? { rowFrontHoist: true } : {}), rowCrown: crown, rowCrownRoofRiseM: R, roofDormer: false, ...lv, ...crownKit(lv) } };
    }
  }
  // A gabled front: the planner's saddle behind the record's gable, its eaves on the measured foot.
  let height = rec.topM ?? rec.eavesM + 3;
  let plan = trial(height);
  for (let i = 0; i < 3 && plan; i++) { const next = rec.eavesM + plan.riseM; if (Math.abs(next - height) < 0.01) break; height = next; plan = trial(height); }
  if (!plan || !(GABLE_SHAPES as readonly string[]).includes(gable)) return feature;
  return { ...feature, properties: { ...rest, ...held, height, monumentGable: gable, roofPlanned: true, roofShape: plan.kind, roofEavesHeightM: height - plan.riseM, rowFront: family,
    ...levels(sr, rec, rec.eavesM, false) } };
}
