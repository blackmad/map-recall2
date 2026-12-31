/**
 * Deterministic FIT: intent (components/counts) + facts (BAG/3DBAG metres)
 * → the canalhouse library's measured `CanalHouseRecipe`.
 *
 * Footprint and roof come verbatim from 3DBAG LoD2.2 via `surveyRecipe`
 * (no generated roof volumes). Facade metres are derived from the frontage
 * width and the 3DBAG front eaves/top profile with fixed proportion rules,
 * so the same intent always fits the same geometry.
 */
import {countedBars} from './paneBars.ts';
import type {CanalHouseRecipe, CanalhouseDoorPanel, CanalhouseDressing, CanalhouseElevation, CanalhouseFacadeBlock, CanalhouseOpening, CanalhousePoint} from '../canalhouseRecipes.ts';
import type {CanalhouseGlazedBay} from '../canalhouseGlazedBay.ts';
import {brickStripeBlocks} from './brickStripes.ts';
import {curvedErkerDepth, curvedErkerPlan} from './erkerPlan.ts';
import {parapetBandBlocks} from './parapetBand.ts';
import {corbelTableBlocks} from './corbelTable.ts';
import {stairLightOpenings} from './stairLight.ts';
import {frontLoggiaOpening, isLoggia} from './frontLoggia.ts';
import {doorRevealOpenings} from './doorReveal.ts';
import {bargeboardOrnaments} from './bargeboards.ts';
import {neckShare, capRiseOf, crownProfile} from '../crownOutline.ts';
import {surveyRecipe} from '../../../scripts/canalhouse-recipes/survey-recipe.ts';
import {unobservedHouse, type GableType} from '../facade/houseRecord.ts';
import {measured, type Observation} from '../facade/evidence.ts';
import type {BuildingFacts, FrontFacts} from './facts.ts';
import {pointInRing, roofHeightAt} from './facts.ts';
import {PARTY_DORMER_FASCIA, PLATFORM_BALCONY_STYLES, groundPaint, ZINC_BAND, swatch, DIMINISHING_WINDOW_HEIGHTS, DARK_TYMPANUM_K, ORIEL, TIMBER_DORMER, type CanalHouseIntent, type OrielConsoleCorbel, type FrontIntent, type GableIntent, type ShopAwningIntent, type ShopSign} from './intent.ts';
import {cleanRoof, type RoofCleanupReport} from './roofCleanup.ts';
import {gableOrnaments} from './gableOrnament.ts';
import {entablatureCornice} from './entablature.ts';
import {BELT_FRONT, basementDoorOpening, doorSurroundSlabs, earedFrame, earedStoreys} from './beltFront.ts';
import type {CanalhouseOrnament} from '../canalhouseRecipes.ts';
import {rosetteOrnaments, rosettesInPlaceOfWindows} from './rosettes.ts';
import {planStoop, stoopBlocks, type StoopPlan} from './stoop.ts';
import {RETAIL_VOID, retailFanlight, retailPiers, retailSlotShop, retailVoidFit, type RetailVoid} from './retailSlot.ts';
import {LEDGE, LUIFEL, ledgeSignSlots, luifelSignSlots, type LuifelIntent} from './luifel.ts';

/** Projection of a stone-faced tower's facing (`towers[].finish: 'stone'`): two of the kit's 4.5 cm relief steps (window sheets
 *  stand 4.5 / 9 / 13.5 cm proud, geometryAudit floatTol), past the audit's 2-8 cm near-z-fight band and its 3 cm zfight-tight. */
/** Mansard dormers with a stone or timber front stand this far behind the frontage (two relief steps past the cornice plane). */
const DORMER_HOST_FRONT_SETBACK_M = 0.14;
/**
 * Sill of a trim-bodied dormer (`dormerStyle` plain/pediment/pointed/arched/flat with no stone, timber, brick or zinc body), m over
 * the wall top (or the mansard's foot): its cheeks, front and glass are all opening material, so it has to stand clear of
 * the front wall under it by more than the install audit's FOOT_CLEARS_M (6 cm, geometryAudit.ts) to read as a dormer on the roof
 * and not as windows past the wall's top. At the old 5 cm the whole dormer was judged against the front: bilder-153622-156732
 * (pediment, 2.5 m2 "outside"), evertsen-145-155 and -152-160 (the 1939 type's flat dormer, 5.7 m2 each), wallen-oza-41-57 177915
 * (a pediment dormer on a mansard, 2.7 m2). Dormers with a host-material body keep 5 cm.
 */
export const TRIM_DORMER_SILL_M = 0.08;
/** The lowest dormer body a photo roof top (facts.photoTopM) cuts a dormer down to: under it the dormer is a slit. */
const DORMER_PHOTO_MIN_RISE_M = 0.6;
/** The glass of a dormer on a mansard starts this far over the line where the mansard face crosses the dormer front. */
const DORMER_CLEAR_M = 0.05;
/** Posts of the front wall a dormer without one gets when its glass is lifted clear of a mansard face. */
const DORMER_CLEAR_SIDE_M = 0.1;
const TOWER_FACING_DEPTH_M = 0.09;
/** The tower lights' frame trim; the facing stops this far from each light so it never lies over the frame. */
const TOWER_LIGHT_TRIM_M = 0.06;
/** The raised wall profile's edge trim up each side of a tower is 8 cm wide (measured in the clercq-236681 chunk, frame
 *  material about 6 cm proud); the facing's piers start this far in from the tower's edges so they never lie over it. */
const TOWER_EDGE_TRIM_M = 0.1;

/**
 * `windowSurround: 'jack-blocks'`: three squat blocks inside the lintel height, two ends past the jambs and a key over the
 * centre, nothing above the head (Round A, 2026-12-02, the Fable critique on nassau-145-152 and blasius-74-110: the five
 * 0.5/0.32 m teeth of Van Houweningenstraat 19 read as a comb; on the Nassaukade 145-150 strip at 40 px/m the blocks read as
 * a dashed line about 0.2 m high on the head). Ends `endW` wide, `pastM` past each jamb, `endH` tall; the key `keyW` x `keyH`.
 */
export const JACK_BLOCKS = {endW: 0.24, endH: 0.16, keyW: 0.24, keyH: 0.2, pastM: 0.08, depthM: 0.045} as const;
export const ROOF_COLOURS: Record<CanalHouseIntent['roof']['material'], {steep: string; low: string; flat: string}> = {
  slate: {steep: '#3b4047', low: '#4b5056', flat: '#6a6c6c'},
  'black-tile': {steep: '#2f2e2f', low: '#3d3b3b', flat: '#666462'},
  'red-tile': {steep: '#8a4632', low: '#7a4a3c', flat: '#6a6664'},
  bitumen: {steep: '#45474a', low: '#4f5154', flat: '#5d5f60'},
  zinc: {steep: '#8b9196', low: '#868c90', flat: '#77797a'},
  copper: {steep: '#5f8a78', low: '#5f8a78', flat: '#6a6c6a'},
};
const GLASS = '#2a3a42';

const GABLE_TYPE: Record<GableIntent, GableType> = {spout: 'tuit', neck: 'hals', 'raised-neck': 'verhoogde-hals', bell: 'klok', step: 'trap', point: 'punt', cornice: 'lijst', flat: 'lijst', shouldered: 'punt'};
type WindowBars = Pick<CanalhouseOpening, 'verticalBars' | 'horizontalBars' | 'horizontalBarWidthsM' | 'mullionWidthM' | 'diagonalBars'>;
/**
 * Lean faces round 4 (Ruyschstraat 371): an attic light in a low neck gable is too small for its window kind's bars, and
 * the opening builder refused the whole face ("Opening bar escapes pane"). The bars that would leave the pane are left
 * out (the light stays); when every bar fits, the same object comes back (byte-identical).
 */
export function barsThatFit(bars: WindowBars, widthM: number, heightM: number, trimM: number): WindowBars {
  const bw = bars.mullionWidthM ?? trimM;
  const v = (bars.verticalBars ?? []).filter(f => { const x = widthM * f - bw / 2; return x >= trimM && x + bw <= widthM - trimM; });
  const hk = (bars.horizontalBars ?? []).map((f, i) => ({f, w: bars.horizontalBarWidthsM?.[i] ?? bw})).filter(({f, w}) => { const y = heightM * f - w / 2; return y >= trimM && y + w <= heightM - trimM; });
  if (v.length === (bars.verticalBars ?? []).length && hk.length === (bars.horizontalBars ?? []).length) return bars;
  const {verticalBars: _v, horizontalBars: _h, horizontalBarWidthsM: _w, ...rest} = bars;
  return {...rest, ...(v.length ? {verticalBars: v} : {}), ...(hk.length ? {horizontalBars: hk.map(x => x.f), ...(bars.horizontalBarWidthsM ? {horizontalBarWidthsM: hk.map(x => x.w)} : {})} : {})};
}
/** `barsThatFit` on a whole opening (its own width, height and trim); the same object when every bar fits. */
export function fitOpeningBars<O extends WindowBars & {widthM: number; heightM: number; trimWidthM?: number}>(o: O): O {
  if (!o.verticalBars?.length && !o.horizontalBars?.length) return o;
  const {verticalBars, horizontalBars, horizontalBarWidthsM, mullionWidthM, diagonalBars} = o;
  const bars = {verticalBars, horizontalBars, horizontalBarWidthsM, mullionWidthM, diagonalBars};
  const fit = barsThatFit(bars, o.widthM, o.heightM, o.trimWidthM ?? 0.07);
  if (fit === bars) return o;
  const {verticalBars: _v, horizontalBars: _h, horizontalBarWidthsM: _w, ...rest} = o;
  return {...rest, ...(fit.verticalBars ? {verticalBars: fit.verticalBars} : {}), ...(fit.horizontalBars ? {horizontalBars: fit.horizontalBars} : {}), ...(fit.horizontalBarWidthsM ? {horizontalBarWidthsM: fit.horizontalBarWidthsM} : {})} as O;
}
/**
 * Multi-light casements whose lights stand apart (face round 9, honthorst-42-50 2026-12-02: three white-framed lights
 * between stone piers 0.15-0.2 m wide, drawn with 0.05 m mullions that vanish at street distance). With `windowFrames`
 * set, the mullions of these kinds are as wide as the frame (at least their own width). No installed front combines
 * `windowFrames` with a casement kind (70 intents checked, all sashes), so every installed front draws as before.
 */
/** Round B (`mullionWidth`): the window kinds whose vertical bars are mullions between lights, not sash glazing bars. */
export const MULLION_KINDS = /^(casement-|two-light$|cross$|cross-transom$|t-window$)/;
export const LIGHT_PIER_KINDS: ReadonlySet<string> = new Set(['casement-triple', 'casement-sidelights-toplight', 'casement-toplight-double', 'casement-pair', 'casement-gridded-toplight-double']);
export function lightPiers(kind: string, bars: WindowBars, frame: number | undefined): WindowBars {
  if (frame === undefined || !LIGHT_PIER_KINDS.has(kind) || !bars.verticalBars?.length) return bars;
  return {...bars, mullionWidthM: Math.max(bars.mullionWidthM ?? 0, frame)};
}
/** Canal-belt pane layouts (survey 2026-10-14): thin glazing bars, a heavier meeting rail/transom where the photo shows one. */
const SASH_RAILS = {horizontalBars: [.25, .5, .75], horizontalBarWidthsM: [.03, .06, .03], mullionWidthM: .03};
const WINDOW_BARS: Record<FrontIntent['windows'], WindowBars> = {
  sash: {verticalBars: [.5], horizontalBars: [.55]},
  'two-light': {verticalBars: [.5], horizontalBars: [.8]},
  'sash-small-panes': {verticalBars: [1 / 3, 2 / 3], horizontalBars: [.25, .5, .75]},
  cross: {verticalBars: [.5], horizontalBars: [.36]},
  plain: {},
  arched: {verticalBars: [.5], horizontalBars: [.55]},
  shop: {},
  // Tower and attic lights of a ladder front; storey windows get 4-6 bars by their height (ladderBars).
  ladder: {horizontalBars: [.2, .4, .6, .8]},
  'sash-6-over-6': {verticalBars: [1 / 3, 2 / 3], ...SASH_RAILS},
  'sash-8-over-8': {verticalBars: [.25, .5, .75], ...SASH_RAILS},
  'sash-4-over-4': {verticalBars: [.5], ...SASH_RAILS},
  // Keizersgracht 614 bel-etage (2023-03-27 strip): a large undivided sliding sash, one pane over one at the meeting rail.
  'sash-1-over-1': {horizontalBars: [.5], horizontalBarWidthsM: [.06]},
  'sash-9-over-9': {verticalBars: [1 / 3, 2 / 3], horizontalBars: [1 / 6, 1 / 3, .5, 2 / 3, 5 / 6], horizontalBarWidthsM: [.03, .03, .06, .03, .03], mullionWidthM: .03},
  'six-pane': {verticalBars: [.5], horizontalBars: [1 / 3, 2 / 3], mullionWidthM: .045},
  // T-venster: an undivided transom light over a pair of casements (the mullion stops under the transom).
  't-window': {horizontalBars: [.76], horizontalBarWidthsM: [.07], diagonalBars: [[[.5, .05], [.5, .73]]]},
  // A small-paned top sash (three across, two up) over a large lower pane.
  'small-over-one': {verticalBars: [.5], horizontalBars: [.62, .81], horizontalBarWidthsM: [.06, .03], mullionWidthM: .045, diagonalBars: [[[1 / 3, .65], [1 / 3, .95]], [[2 / 3, .65], [2 / 3, .95]]]},
  // Kruiskozijn: a heavy cross (mullion and a transom at 0.6) and thin glazing bars in the four lights.
  'cross-transom': {verticalBars: [.5], horizontalBars: [.6], horizontalBarWidthsM: [.07], diagonalBars: [[[.25, .05], [.25, .95]], [[.75, .05], [.75, .95]], [[.05, .3], [.95, .3]], [[.05, .8], [.95, .8]]]},
  // De Baarsjes (Jan Evertsenstraat 1925-1927): side-hung casements under a fixed top light (transom at 0.8, measured on
  // 101: the top light is 0.2 of the window), the mullion through both; the gridded top light adds two bars in it.
  'casement-toplight': {verticalBars: [.5], horizontalBars: [.8], horizontalBarWidthsM: [.05], mullionWidthM: .05},
  // Lampongstraat 2-10 (2025 strip): one undivided lower pane under a fixed top light (a transom, no mullion).
  'casement-transom': {horizontalBars: [.8], horizontalBarWidthsM: [.05]},
  'casement-gridded-toplight': {verticalBars: [.5], horizontalBars: [.8], horizontalBarWidthsM: [.05], mullionWidthM: .05, diagonalBars: [[[.25, .81], [.25, .95]], [[.75, .81], [.75, .95]]]},
  // A fixed centre light between two narrow casements (Jan Evertsenstraat 9-33: 0.35 | 0.6 | 0.35 m of a 1.3 m window).
  'casement-triple': {verticalBars: [.27, .73], mullionWidthM: .05},
  // Jan Evertsenstraat 129 / 93: two casement pairs under one top light (four lights); 133-135: a casement pair, no top light.
  'casement-toplight-double': {verticalBars: [.25, .5, .75], horizontalBars: [.8], horizontalBarWidthsM: [.05], mullionWidthM: .05},
  'casement-gridded-toplight-double': {verticalBars: [.25, .5, .75], horizontalBars: [.8], horizontalBarWidthsM: [.05], mullionWidthM: .05, diagonalBars: [.125, .375, .625, .875].map(x => [[x, .81], [x, .95]] as [[number, number], [number, number]])},
  'casement-pair': {verticalBars: [.5], mullionWidthM: .05},
  'casement-small-panes': {verticalBars: [.25, .5, .75], horizontalBars: [.36, .8], horizontalBarWidthsM: [.03, .05], mullionWidthM: .05},
  // Polanenstraat 229-311 (1935): narrow side lights either side of a wide fixed light, one top light band over all three.
  'casement-sidelights-toplight': {verticalBars: [.14, .86], horizontalBars: [.86], horizontalBarWidthsM: [.035], mullionWidthM: .035},
};
/** Share of the storey height above a window head when `windowHeights` is given (survey median, all eras). */
const HEAD_LINE = 0.86;
/** One brick course (Amsterdam waalformaat, 4.5 cm brick + joint): speklagen spacing and arch-ring depth are counted in courses. */
const COURSE_M = 0.055;

/** Ladder window (Amsterdam School): width range of one light, the brick pier between a pair, bars by height. */
export const LADDER = {minM: 0.55, maxM: 0.75, pierM: 0.16, heightK: 0.68, sillK: 0.17};
/** 4-6 horizontal glazing bars, one per ~0.5 m of light height, evenly spaced. */
/** `storeyRibbons`: brick between neighbouring ribbon lights; their frames (0.07 m trim, inside the opening) read as one white post. */
export const RIBBON_POST_M = 0.02;
export const ladderBars = (heightM: number): number[] => { const n = clamp(Math.round(heightM / 0.5), 4, 6); return Array.from({length: n}, (_, k) => round((k + 1) / (n + 1), 4)); };
/** Multi-bay erker (`bayWindows.bays`) proportions. */
export const ERKER = {depthM: 0.55, returnM: 0.25, insetM: 0.08, stallriserM: 0.85, headM: 0.2, closureM: 0.08};
/** Timber balcony on brackets (`balconies.style: timber-bracketed`): platform, guard and bracket proportions. */
export const TIMBER_BALCONY = {projectM: 0.75, slabM: 0.14, sideM: 0.25, guardM: 1.0, bracketPitchM: 1.1, balusterPitchM: 0.16, endInsetM: 0.05};
/** Stone balcony on two consoles (`balconies.style: stone-console`): slab, overhang past the window run, guard. */
export const STONE_BALCONY = {projectM: 0.6, slabM: 0.18, sideM: 0.15, guardM: 0.95, endInsetM: 0.05};
/** Iron balcony on iron brackets (`balconies.style: iron-bracketed`): a thin floor plate, a short overhang past the window run. */
export const IRON_BALCONY = {projectM: 0.7, slabM: 0.06, sideM: 0.12, guardM: 0.95, endInsetM: 0.05};
/** Springer blocks of `archRing.style: springers` (defaults: Nassaukade 147's small blocks at the feet of the round arches; the least gap between two springers over a pier: Kinkerstraat 8-10's 0.09 m). */
export const SPRINGER = {lengthM: 0.14, heightM: 0.18, gapM: 0.09};
/** Painted stucco dressings of the 1900 Oud-West set (`bands: painted`, `windowSurround: eared-keystone`, `windowSills: consoles`). */
export const PAINTED = {bandSillM: 0.14, bandTransomM: 0.1, bandHeadM: 0.17, transomK: 0.78, bandDepthM: 0.04, headM: 0.1, headDepthM: 0.08, headRunM: 0.12, blockM: 0.13, blockHM: 0.25, blockDepthM: 0.11, keyPitchM: 0.4,
  sillM: 0.08, sillDepthM: 0.1, sillRunM: 0.12, consoleWM: 0.1, consoleHM: 0.16, consoleDepthM: 0.08};
/** Rigid shop canopy (`awning.style: rigid`) proportions, from the streamed continuous canopy (shopCanopies.ts) widened to the Amsterdam School luifel. */
export const RIGID_CANOPY = {projectM: 1.2, thicknessM: 0.16, fasciaM: 0.3, fasciaDepthM: 0.06, clearM: 0.02, endInsetM: 0.05};
/**
 * De Baarsjes set (Jan Evertsenstraat, docs/de-baarsjes-types-20261014.md). `glassBlockM`: one glass block (rows of
 * `awning.glassBlocks.rows`); `copingM`/`copingDepthM`: the parapet coping; `box*`: the single-bay box frame with its
 * hood (survey: 0.2-0.3 m deep; hood 0.15 m on 101); `balcony*`: the stacked balconette (slab 0.15 m, 0.45 m deep on
 * 61/69/81) and the hood slab over the top door (0.2 m, 0.6 m deep).
 */
export const DE_BAARSJES = {glassBlockM: 0.2, copingM: 0.1, copingDepthM: 0.04, boxDepthM: 0.25, boxPanelM: 0.06, boxCapM: 0.04, hoodM: 0.15, hoodOverM: 0.1, pierDepthM: 0.02,
  balconyDepthM: 0.45, balconySlabM: 0.15, balconySideM: 0.15, balconyHoodM: 0.2, balconyHoodDepthM: 0.6};

/**
 * A rectangle on the shop front in viewer metres (leftM, measured from the viewer's left) plus where it sits in the
 * elevation frame (frontLeftM); `depthM` is its face's distance in front of the wall plane.
 */
export interface FasciaRect { leftM: number; widthM: number; bottomM: number; heightM: number; depthM: number; frontLeftM: number; mirrored: boolean; sign?: ShopSign | null }
/** Where the sign's lettering goes (signage.ts): the fascia board, the wall band above the glass, the head of the largest pane, or a fabric awning (`slope`: lying on its top). */
export interface SignBand extends FasciaRect { mount: NonNullable<ShopSign['mount']>; sign: ShopSign; slope?: number }

export interface FitReport {
  fronts: {id: string; widthM: number; eavesM: number; crownTopM: number; storeyHeightsM: number[]; mirrored: boolean; edge: [number, number]; frontageDeviationM: number; frontageOutsetM: number; polygonIndex: number; fascia?: FasciaRect; signBand?: SignBand;
    /** Mansard roof face over the cornice (elevation metres). */ mansard?: {bottomM: number; heightM: number; setbackM: number};
    /** Towers rising over the eaves (elevation metres, the facade frame's x). A corner tower (`tower.corner`) lists its
     * plan on the owning front (recipe-local footprint metres: corner, along this front, opposite, along the partner front)
     * and `partner` on the other front, whose wall only rises. */
    towers?: {leftM: number; widthM: number; bottomM: number; topM: number; cap: 'pyramid' | 'flat' | 'stepped' | 'merlons'; /** `towers[].finish`: a stone body and cap (addTowers) */ finish?: 'stone'; corner?: {role: 'owner' | 'partner'; plan?: CanalhousePoint[]; walls?: number[]}}[];
    /** Rigid shop canopy (facade x): slab underside `bottomM`; an end on a party wall (`partyStart`/`partyEnd`, facade-x order) runs to the party plane. */
    canopy?: {leftM: number; widthM: number; bottomM: number; projectM: number; thicknessM: number; fasciaM: number; fasciaDepthM: number; partyStart: boolean; partyEnd: boolean; colour: string; fasciaColour: string;
      /** Glass-block band over the canopy (`awning.glassBlocks`), facade x (leftM, widthM) and heights. */
      glassBlocks?: {leftM: number; widthM: number; bottomM: number; topM: number; cellM: number;
        /** `palette.glassBlock`: the band's measured colour (its own material, a measured tint). */
        colour?: string;
        /** `awning.glassBlocks.panel`: the band is a flat painted panel of this measured colour (no glass, no grid). */
        panel?: string};
      /** `awning.luifel`: the deep canopy (luifel.ts), drawn in place of the plain slab. */
      luifel?: LuifelIntent;
      /** `awning.ledge`: the thin slab with the tenant's board on it. */
      ledge?: true};
    /** Brick lisenes (`lisenes`), facade x; `party` marks the end whose outer face follows the party plane. */
    lisenes?: {leftM: number; widthM: number; bottomM: number; topM: number; party: 'start' | 'end' | null}[];
    /** Multi-bay erker (facade x): its stack's top, plan and cap. */
    erker?: {leftM: number; widthM: number; frontWidthM: number; depthM: number; topM: number; cap: 'hip' | 'flat' | 'none'; finish?: 'painted';
      /** A timber oriel (`bayWindows.oriel`): the storeys painted in the trim colour, the console under its foot. */
      oriel?: {paintedStoreys: number[]; paintFrom?: number; console: boolean; footM: number; storeys: number[]; consoleCorbel?: OrielConsoleCorbel;
        /** `oriel.twin`: the second stack's left edge (facade x), same width, plan and storeys. */
        twinLeftM?: number};
      /** Box frames (`bayWindows.hood`): one hood slab over each box, at the box tops (elevation metres). */
      hoods?: {topM: number}[];
      /** A curved plan (`bayWindows.plan`): the polyline from the erker's left edge, x along the facade, z outward (symmetric). */
      plan?: [number, number][]};
    /** Hood slabs over the top `slab-hood` balconettes (facade x). */
    balconyHoods?: {leftM: number; widthM: number; bottomM: number; heightM: number; projectM: number}[];
    /** `balconyRun`: the front-wide balcony, facade x 0..width, its floor (slab top) at `floorM`. */
    balconyRun?: {widthM: number; floorM: number; projectM: number; slabM: number; guard: 'iron' | 'brick'; guardM: number; slabColour?: string};
    /** Timber balconies on brackets (facade x): one per storey run of neighbouring balcony bays; `floorM` = platform top. */
    timberBalconies?: {id: string; leftM: number; widthM: number; floorM: number; projectM: number; slabM: number; guardM: number; rail: 'turned' | 'iron'; /** stone slab on consoles, or iron plate on iron brackets (absent: timber on brackets) */ kind?: 'stone-console' | 'iron-bracketed'}[];
    /** `stoop` (stoop.ts): one plan per module in its viewer frame, placed on the facade at x -> scale * x + offset. */
    stoops?: {plan: StoopPlan; scale: 1 | -1; offset: number}[];
    /** Eaves from a photo measurement (block-face strip) instead of the 3DBAG profile. */ measuredEaves?: boolean;
    /** Open retail bays (`retailSlot`, retailSlot.ts): the lined voids, facade x viewer-independent (leftM, widthM), heights over the facade's ground. */
    retailVoids?: RetailVoid[]}[];
  warnings: string[];
  /** Height the model may exceed the LoD2.2 roof max by: 3DBAG LoD2.2 has no dormers, so declared dormers stand above it. */
  roofAllowanceM?: number;
  /** 3DBAG roof artefacts removed before the survey conversion (roofCleanup.ts). */
  roofCleanup?: RoofCleanupReport;
}

const round = (v: number, d = 3) => Math.round(v * 10 ** d) / 10 ** d;
const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

/**
 * Split the frontage chain into consecutive sub-chains by shares, snapping to ring vertices within `snapM` (0.25 m: a
 * survey vertex that close is the party line; Bilderdijkstraat 135|137 lies 1.2 m from a dormer-ring vertex, which a 1.5 m
 * snap took for the cut). Where no footprint vertex is that close (several houses inside one BAG pand front), a vertex is
 * inserted on the chain at the split: `inserted` lists them (point and the chain edge it lies on) so the caller adds them
 * to the survey rings.
 */
export function splitChain(front: FrontFacts, shares: number[], snapM = 0.25): {pairs: [number[], number[]][]; inserted: {point: number[]; a: number[]; b: number[]}[]} {
  const chain = front.chainRD.map(p => [...p]), inserted: {point: number[]; a: number[]; b: number[]}[] = [];
  const lengths = () => { const c = [0]; for (let i = 1; i < chain.length; i++) c.push(c[i - 1] + Math.hypot(chain[i][0] - chain[i - 1][0], chain[i][1] - chain[i - 1][1])); return c; };
  let cumulative = lengths();
  const total = cumulative.at(-1)!, cutPoints: number[][] = [chain[0]];
  let acc = 0;
  for (const share of shares.slice(0, -1)) {
    acc += share * total;
    let best = -1;
    for (let i = 1; i < chain.length - 1; i++) if (best < 0 || Math.abs(cumulative[i] - acc) < Math.abs(cumulative[best] - acc)) best = i;
    if (best >= 0 && Math.abs(cumulative[best] - acc) <= snapM) { cutPoints.push(chain[best]); continue; }
    const i = cumulative.findIndex((c, k) => k + 1 < cumulative.length && c <= acc && cumulative[k + 1] >= acc);
    const t = (acc - cumulative[i]) / (cumulative[i + 1] - cumulative[i]), a = chain[i], b = chain[i + 1];
    const point = [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t];
    inserted.push({point, a: [...a], b: [...b]});
    chain.splice(i + 1, 0, point);
    cumulative = lengths();
    cutPoints.push(point);
  }
  cutPoints.push(chain.at(-1)!);
  return {pairs: cutPoints.slice(1).map((c, i) => [cutPoints[i], c] as [number[], number[]]), inserted};
}

/**
 * Insert `point` (on the frontage edge a-b) into every ring edge it lies inside: survey footprint rings, the front
 * chains, and roof rings (with the height interpolated along the roof edge), so the roof closures along the front still
 * find one footprint edge under each roof edge.
 */
export function insertFootprintVertex(facts: BuildingFacts, a: number[], b: number[], point: number[]) {
  const into = (ring: number[][], closed: boolean) => {
    for (let i = 0; i < ring.length - (closed ? 0 : 1); i++) {
      const p = ring[i], q = ring[(i + 1) % ring.length], dx = q[0] - p[0], dy = q[1] - p[1], len = Math.hypot(dx, dy);
      if (len < 1e-6) continue;
      const t = ((point[0] - p[0]) * dx + (point[1] - p[1]) * dy) / (len * len), off = Math.abs((point[0] - p[0]) * dy - (point[1] - p[1]) * dx) / len;
      if (off > 1e-3 || t * len < 1e-3 || (1 - t) * len < 1e-3) continue;
      ring.splice(i + 1, 0, p.length > 2 ? [point[0], point[1], p[2] + (q[2] - p[2]) * t] : [point[0], point[1]]);
      return true;
    }
    return false;
  };
  let hit = 0;
  for (const poly of facts.surveyFootprintPolygonsRD) for (const ring of poly) if (into(ring, true)) hit++;
  for (const fr of facts.fronts) into(fr.chainRD, false);
  for (const r of facts.roofsRD) { if (r.ringsRD) for (const ring of r.ringsRD) into(ring, true); else into(r.vertices, true); }
  if (!hit) throw Error(`Front split: the chain edge ${a.map(v => v.toFixed(2))}-${b.map(v => v.toFixed(2))} is not on a survey footprint ring`);
}

interface Layout { openings: CanalhouseOpening[]; glazedBays: CanalhouseGlazedBay[]; balconies: {storey: number; bay: number}[]; storeyHeights: number[]; groundBase: number; doorLeft: number | null; doorWidth: number; shopSpans: [number, number][]; shopGlass: [number, number] | null; warnings: string[]; /** Shop zone and riser top in viewer-left-to-right metres. */ shopZone: [number, number] | null; riserTopM: number; entrance: {leftM: number; widthM: number} | null; /** Bay boundaries of the shared grid, viewer-left to right. */ bayEdges: number[]; axisCentres: number[]; shopStoreys: 1 | 2; /** `groundFront` piers, beam and panels (viewer-left metres). */ groundBlocks?: CanalhouseFacadeBlock[];
  /** Amsterdam School set only (absent otherwise): storey bottoms and window heads (index = storey from the ground), and the multi-bay erker span (viewer-left metres). */
  school?: {bottoms: number[]; heads: (number | null)[]; erker?: {leftM: number; widthM: number; storeys: number[]; topM: number; hoods?: {topM: number}[]; plan?: [number, number][];
    /** A timber oriel (`bayWindows.oriel`): its plan, the painted storeys, a console under its foot (elevation metres). */
    oriel?: {depthM: number; frontWidthM: number; footM: number; paintedStoreys: number[]; paintFrom?: number; console: boolean; twinLeftM?: number; consoleCorbel?: OrielConsoleCorbel}}} }

/** Shopfront proportions: pier width, stall riser top, fascia depth below the ground-storey top. */
const SHOP = {pierM: 0.3, glassBottomM: 0.55, fasciaM: 0.62, fasciaGapM: 0.08};

/** Regular bay grid fitted to width/height. `heightTop` is where full storeys end. */
/**
 * Round A (2026-12-02, Fable critique 1, "frame weight"): pre-1940 window frames in the strips read 0.1-0.12 m wide (a
 * painted kozijn round a sash), against the kit's 0.07 m. A front built before `beforeYear` (3DBAG oorspronkelijkbouwjaar)
 * that states no `windowFrames.frame` draws its storey windows with `frameM` frames, and their mullions and rails at
 * `barM` (the sash's own meeting rail and stiles) instead of the frame width; kinds that state their bar widths keep them.
 * A stated frame, a later or unknown year: unchanged.
 */
export const PREWAR_JOINERY = {beforeYear: 1940, frameM: 0.115, barM: 0.06} as const;
/** Every point `depth` behind the front (sampled every 0.25 m, 0.3 m in from both ends) lies inside the footprint ring. */
function behindFrontInside(ring: CanalhousePoint[], a: CanalhousePoint, ux: number, uz: number, nx: number, nz: number, width: number, depth: number): boolean {
  const inside = (x: number, z: number) => { let c = false; for (let i = 0, j = ring.length - 1; i < ring.length; j = i++) { const [xi, zi] = ring[i], [xj, zj] = ring[j]; if ((zi > z) !== (zj > z) && x < (xj - xi) * (z - zi) / (zj - zi) + xi) c = !c; } return c; };
  for (let t = 0.3; t <= width - 0.3; t += 0.25) for (const d of [0.05, depth / 2, depth]) if (!inside(a[0] + ux * t - nx * d, a[1] + uz * t - nz * d)) return false;
  return true;
}
/** Round A item 6: the default house-door reveal of a pre-1940 front (doorReveal.ts, brick jambs, a stone threshold). */
export const PREWAR_DOOR = {deep: 0.25} as const;
/** Round A 7: the baked shadow band under a cornice (fit.ts, the bands). */
export const CORNICE_SHADOW_BAND = {minDepthM: 0.15, share: 1, minM: 0.15, maxM: 0.35, depthM: 0.05, shadow: 0.6} as const;
export const isPreWar = (builtYear: number | null | undefined) => typeof builtYear === 'number' && builtYear > 0 && builtYear < PREWAR_JOINERY.beforeYear;
/** Facade x of a module-local span on a front laid out from the viewer's right (`mirrored`). */
const flipXOf = (mirrored: boolean, width: number, x: number, w: number) => mirrored ? width - x - w : x;
function layoutFront(f: FrontIntent, width: number, heightTop: number, era: {preWar: boolean; doorRecess?: boolean} = {preWar: false}): Layout {
  const kitFrame = era.preWar && f.windowFrames?.frame === undefined, frameM = f.windowFrames?.frame ?? (kitFrame ? PREWAR_JOINERY.frameM : 0.07);
  // A souterrain (half-sunk storey under a bel-etage) is a full storey, not a 0.7-1.2 m plinth: one more storey unit.
  const souterrain = f.souterrain === true && f.basement !== 'none';
  let basement = f.basement !== 'none' && !souterrain ? clamp(heightTop * 0.07, 0.7, 1.2) : 0;
  const n = f.storeys, groundFactor = f.tallGround || (f.shopfront && !f.shopfront.bays) ? 1.32 : 1.1;
  // Upper storeys diminish by 4% each; solve for the first upper storey height.
  // `storeyHeights`: measured relative storey heights (bel-etage tall, upper storeys diminishing) replace the fixed rule.
  // With a souterrain, a list one longer than `storeys` weights the souterrain first.
  const ownSouterrain = !!f.storeyHeights && souterrain && f.storeyHeights.length === n + 1;
  const factors = f.storeyHeights ? f.storeyHeights.slice(ownSouterrain ? 1 : 0) : [groundFactor, ...Array.from({length: n - 1}, (_, k) => 0.96 ** k)];
  const souterrainWeight = ownSouterrain ? f.storeyHeights![0] : 1;
  const unit = (heightTop - basement) / (factors.reduce((s, x) => s + x, 0) + (souterrain ? souterrainWeight : 0));
  if (souterrain) basement = unit * souterrainWeight;
  const heights = factors.map(x => x * unit);
  const bays = Array.isArray(f.bays) ? f.bays : Array(n).fill(f.bays);
  const bars = f.panes ? countedBars(...f.panes) : WINDOW_BARS[f.windows], segmental = f.windows === 'arched' ? {head: 'segmental' as const, headRiseM: 0.18, headSegments: 4} : {};
  // Per-storey pane layout (`storeyWindows`), else the front's.
  const barsFor = (s: number, axis?: number | null) => {
    const b0 = barsOf(s, axis), b = kitFrame && (b0.verticalBars?.length || b0.horizontalBars?.length) && b0.mullionWidthM === undefined ? {...b0, mullionWidthM: PREWAR_JOINERY.barM} : b0;
    // `mullionWidth` (round B): the mullions of a multi-light window kind as measured (absent = the kind's own).
    if (f.mullionWidth === undefined || !b.verticalBars?.length) return b;
    const kind = (s > 0 && axis !== undefined && axis !== null ? f.axisWindows?.[String(axis)] : undefined) ?? f.storeyWindows?.[String(s)] ?? (s === n - 1 ? f.storeyWindows?.last : undefined) ?? f.windows;
    return MULLION_KINDS.test(kind) ? {...b, mullionWidthM: f.mullionWidth} : b;
  };
  const barsOf = (s: number, axis?: number | null) => {
    // `axisWindows`: a per-axis kind on the window storeys wins over the storey's and the front's.
    const ak = s > 0 && axis !== undefined && axis !== null ? f.axisWindows?.[String(axis)] : undefined;
    if (ak) return lightPiers(ak, WINDOW_BARS[ak], f.windowFrames?.frame);
    const k = f.storeyWindows?.[String(s)] ?? (s === n - 1 ? f.storeyWindows?.last : undefined); return k ? lightPiers(k, WINDOW_BARS[k], f.windowFrames?.frame) : lightPiers(f.windows, bars, f.windowFrames?.frame);
  };
  // `windowHead`: segmental (rise 0.14 x width) or round heads on the listed storeys (default every storey above the ground).
  const wh = f.windowHead, headStorey = (s: number) => !!wh && wh.kind !== 'flat' && wh.kind !== 'relieving' && (wh.storeys ? wh.storeys.includes(s) : s > 0);
  // Round-arched storeys: a semicircular head (rise = half the width).
  const headFor = (s: number, w: number) => headStorey(s) ? {head: 'segmental' as const, headRiseM: wh!.kind === 'round' ? Math.floor(w / 2 * 1000) / 1000 : wh!.rise ?? round(w * 0.08), headSegments: 6}
    : f.archedStoreys?.includes(s) ? {head: 'segmental' as const, headRiseM: Math.floor(w / 2 * 1000) / 1000, headSegments: 6} : segmental;
  const heightShares = f.windowHeights === 'diminishing' ? Array.from({length: n}, (_, s) => DIMINISHING_WINDOW_HEIGHTS[Math.min(s, DIMINISHING_WINDOW_HEIGHTS.length - 1)]) : f.windowHeights;
  const openings: CanalhouseOpening[] = [], glazedBays: CanalhouseGlazedBay[] = [], balconies: Layout['balconies'] = [];
  // `gridAt`: the window grid spans only the visual house module [gx0, gx0 + gw] of the front (0 and width when absent).
  const gx0 = f.gridAt ? width * f.gridAt.from : 0, gw = f.gridAt ? width * (f.gridAt.to - f.gridAt.from) : width;
  // `doorArch`: the measured round-arched portiek opening sets the door's width.
  // `doorReveal.span`: a portiek cavity wider than the kit's door.
  const doorWidth = f.doorReveal?.span ?? f.doorLeaf?.span ?? (f.doorArch && !f.shopfront?.residentialDoor ? f.doorArch.span : f.shopfront?.residentialDoor ? clamp(gw * 0.17, 0.95, 1.3) : clamp(gw * 0.2, 0.95, 1.4));
  let doorLeft: number | null = null;
  const warnings: string[] = [];
  const sf = f.shopfront, rd = sf?.residentialDoor;
  // Window axes: one grid per front so windows line up between storeys; equal piers unless the intent says `margin`.
  const grid = f.axisGrid ?? Math.max(...bays.slice(n > 1 ? 1 : 0));
  const equalPiers = f.piers !== 'margin';
  const gridOf = (g: number) => {
    if (equalPiers) {
      // `windowShare`: the windows of a storey take that share of the front (canal-belt median 0.66).
      const w = f.windowShare !== undefined && !f.bayWidths ? clamp(f.windowShare * gw / Math.max(1, g), 0.5, 2.2) : clamp(0.58 * gw / (g + 0.42), 0.6, f.windowProportion === 'tall' ? 1.9 : 1.5), gap = (gw - g * w) / (g + 1);
      return {winW: w, pitch: w + gap, first: gx0 + gap + w / 2};
    }
    const margin = clamp(gw * 0.09, 0.3, 1.2), pitch = g ? (gw - 2 * margin) / g : 0;
    return {winW: clamp(pitch * 0.58, 0.6, 1.5), pitch, first: gx0 + margin + pitch / 2};
  };
  const sharedGrid = gridOf(grid);
  /** Unequal bays: every cell holds one window, centred, 58 % of the cell (the equal-pier ratio), never wider than the cell allows. */
  const weighted = (weights: number[]) => {
    const total = weights.reduce((t, x) => t + x, 0), edges = [gx0];
    for (const w of weights) edges.push(edges.at(-1)! + gw * w / total);
    const cell = (a: number) => edges[a + 1] - edges[a];
    return {edges, cell, centre: (a: number) => (edges[a] + edges[a + 1]) / 2, w: (a: number) => Math.min(clamp(0.58 * cell(a), 0.5, 2.8), 0.82 * cell(a))};
  };
  const sharedWeighted = f.bayWidths ? weighted(f.bayWidths) : null;
  // `bayFill`: each axis's window takes that share of its bay (touching windows, a half window at the party wall).
  if (sharedWeighted && f.bayFill) { const fill = f.bayFill; sharedWeighted.w = (a: number) => round(sharedWeighted.cell(a) * fill[a]); }
  const ownWeights = (s: number) => f.storeyBayWidths?.[String(s)] ?? (s === n - 1 ? f.storeyBayWidths?.last : undefined);
  /** The axes storey `s` uses on the shared grid, or null when it has to space its windows on its own. */
  const axesFor = (s: number, count: number): number[] | null => {
    const named = f.storeyAxes?.[String(s)] ?? (s === n - 1 ? f.storeyAxes?.last : undefined);
    if (named) return named;
    if (count === grid) return Array.from({length: count}, (_, k) => k);
    if (count > 0 && count < grid && (grid - count) % 2 === 0) { const k0 = (grid - count) / 2; return Array.from({length: count}, (_, k) => k0 + k); }
    if (s > 0 && count > 0) warnings.push(`${f.id}: storey ${s} has ${count} windows on a ${grid}-axis front; add storeyAxes or windows drift off the axes`);
    return null;
  };
  /** Window `b` of a storey: centre, window width and the width of the cell around it. */
  const storeyPlan = (s: number, count: number) => {
    // `storeyRibbons`: the storey's windows side by side between two shares of the front, frames touching (one white post).
    const ribbon = f.storeyRibbons?.[String(s)] ?? (s === n - 1 ? f.storeyRibbons?.last : undefined);
    if (ribbon && count > 0 && ribbon.pier !== undefined) {
      const pier = ribbon.pier, w = (gw * (ribbon.to - ribbon.from) - pier * (count - 1)) / count, x0 = gx0 + gw * ribbon.from;
      return {centre: (b: number) => x0 + (w + pier) * b + w / 2, w: () => round(w), pitch: () => w + pier, axis: (): number | null => null};
    }
    if (ribbon && count > 0) {
      const cell = gw * (ribbon.to - ribbon.from) / count, x0 = gx0 + gw * ribbon.from;
      return {centre: (b: number) => x0 + cell * (b + 0.5), w: () => round(cell - RIBBON_POST_M), pitch: () => cell, axis: (): number | null => null};
    }
    const own = ownWeights(s);
    if (own) { const wg = weighted(own); return {centre: wg.centre, w: wg.w, pitch: wg.cell, axis: (): number | null => null}; }
    const axes = axesFor(s, count);
    const fixedW = f.storeyWindowWidths?.[String(s)] ?? (s === n - 1 ? f.storeyWindowWidths?.last : undefined);
    if (axes && sharedWeighted) return {centre: (b: number) => sharedWeighted.centre(axes[b]), w: (b: number) => fixedW ?? sharedWeighted.w(axes[b]), pitch: (b: number) => sharedWeighted.cell(axes[b]), axis: (b: number): number | null => axes[b]};
    const g = axes ? sharedGrid : gridOf(count);
    // `storeyWindowWidths`: this storey's windows keep their axes and take a measured width (small attic lights).
    return {centre: (b: number) => g.first + g.pitch * (axes ? axes[b] : b), w: () => fixedW ?? g.winW, pitch: () => g.pitch, axis: (b: number): number | null => axes ? axes[b] : null};
  };
  // Bay boundaries of the shared grid (left to right, `grid + 1` values): crown and shop spans follow them.
  const bayEdges = sharedWeighted ? sharedWeighted.edges : [f.gridAt ? Math.max(0, gx0) : 0, ...Array.from({length: grid - 1}, (_, a) => { const g = sharedGrid; return g.first + g.pitch * a + g.pitch / 2; }), f.gridAt ? Math.min(width, gx0 + gw) : width];
  const axisCentres = Array.from({length: grid}, (_, a) => sharedWeighted ? sharedWeighted.centre(a) : sharedGrid.first + sharedGrid.pitch * a);
  // A shopfront limited to some bays: its zone runs between the boundaries of those bays.
  const shopBays = sf?.bays ?? null;
  const shopEdge: [number, number] | null = shopBays ? [bayEdges[shopBays[0]], bayEdges[shopBays[1] + 1]] : null;
  const twoStorey = !!sf && sf.storeys === 2;
  // Amsterdam School set (absent = untouched): a multi-bay erker over bay axes, ladder windows, brick course banding.
  const erkerBays = f.bayWindows?.bays, ladder = f.windows === 'ladder';
  const school: Layout['school'] | null = erkerBays || ladder || f.bands === 'courses' ? {bottoms: [], heads: []} : null;
  // A timber oriel stands on the middle of its axes, `widthM` wide; the storey-high erker fills the bay span.
  const oriel = f.bayWindows?.oriel, orielCentre = oriel && erkerBays ? (axisCentres[erkerBays.from] + axisCentres[erkerBays.to]) / 2 : 0;
  // A box frame over filled axes (`bayFill`) wraps their windows exactly.
  const erkerSpan: [number, number] | null = !erkerBays ? null : oriel ? [orielCentre - oriel.span / 2, orielCentre + oriel.span / 2]
    : f.bayFill && sharedWeighted && f.bayWindows!.hood
      ? [round(sharedWeighted.centre(erkerBays.from) - sharedWeighted.w(erkerBays.from) / 2), round(sharedWeighted.centre(erkerBays.to) + sharedWeighted.w(erkerBays.to) / 2)]
      : [bayEdges[erkerBays.from] + ERKER.insetM, bayEdges[erkerBays.to + 1] - ERKER.insetM];
  // `oriel.twin`: a second identical stack centred on other axes (Retiefstraat 2-28: two canted bays per stair block).
  const twinSpan: [number, number] | null = oriel?.twin && erkerSpan ? (() => { const c = (axisCentres[oriel.twin.from] + axisCentres[oriel.twin.to]) / 2; return [c - oriel.span / 2, c + oriel.span / 2] as [number, number]; })() : null;
  const boxRows = new Map<number, {bottom: number; height: number}>();
  let y = basement;
  for (let s = 0; s < n; s++) {
    const h = heights[s], count = bays[s];
    const plan = storeyPlan(s, count);
    const tall = f.windowProportion === 'tall';
    let winH = tall ? h * (0.72 - 0.015 * s) : s === 0 ? h * 0.62 : h * (0.6 - 0.02 * s), sill = tall ? h * 0.16 : s === 0 ? h * 0.2 : h * 0.22;
    // Measured window heights: the head line stays at HEAD_LINE of the storey (or the storey's measured `headLines`), the sill moves.
    if (heightShares) { winH = h * heightShares[s]; sill = Math.max(h * 0.06, h * (f.headLines?.[s] ?? HEAD_LINE) - winH); }
    for (let b = 0; b < count; b++) {
      const centre = plan.centre(b), winW = plan.w(b), pitch = plan.pitch(b);
      if (s === 0 && f.groundFront) continue; // groundFrontLayout builds the ground storey
      // `extraDoorBays` / `doorPairs`: the further door bays, and the door pair of every door bay (Landlust slot blocks).
      const pairedDoors = (name: string) => {
        const doorH = Math.min(h * 0.78, 2.7), transomH = Math.min(0.6, h - doorH - 0.25), gap = 0.24;
        const slots: [string, number, number][] = f.doorPairs
          ? (() => { const dw = round(clamp((winW - gap) / 2, 0.7, 1.4)); return [[name, centre - gap / 2 - dw, dw], [`${name}-2`, centre + gap / 2, dw]] as [string, number, number][]; })()
          : [[name, clamp(centre - doorWidth / 2, 0.05, width - doorWidth - 0.05), doorWidth]];
        // `pairTransom`: no transom per door; one light spans the pair (below).
        const own = f.pairTransom && f.doorPairs ? 0 : transomH;
        const shared: CanalhouseOpening[] = own === 0 && transomH > 0.2 && f.pairTransom && f.doorPairs
          ? [{id: `${name}-transom`, kind: 'window' as const, leftM: round(slots[0][1]), bottomM: y + doorH + 0.06, widthM: round(slots[1][1] + slots[1][2] - slots[0][1]), heightM: transomH, trimWidthM: 0.06, verticalBars: [.5], frameSurface: 'trim' as const, barSurface: 'trim' as const}] : [];
        return [...slots.flatMap(([id, left, dw]) => {
          const made = f.doorReveal ? doorRevealOpenings(f.doorReveal, round(left), y, dw, doorH, own)
            : [{id: 'door', kind: 'door' as const, leftM: round(left), bottomM: y, widthM: dw, heightM: doorH, trimWidthM: 0.08, verticalBars: [.5], paneSurface: 'door' as const, frameSurface: 'trim' as const, barSurface: 'trim' as const},
              ...(own > 0.2 ? [{id: 'door-transom', kind: 'window' as const, leftM: round(left), bottomM: y + doorH + 0.06, widthM: dw, heightM: own, trimWidthM: 0.06, frameSurface: 'trim' as const, barSurface: 'trim' as const}] : [])];
          return made.map(o => ({...o, id: o.id.replace(/^door/, id)}));
        }), ...shared];
      };
      if (s === 0 && !rd && !f.groundFront && f.extraDoorBays?.includes(b)) { openings.push(...pairedDoors(`door-b${b}`)); continue; }
      if (s === 0 && f.doorBay === b && !rd) {
        doorLeft = clamp(centre - doorWidth / 2, 0.05, width - doorWidth - 0.05);
        if (f.doorPairs && !f.doorArch) { openings.push(...pairedDoors('door')); continue; }
        if (f.doorRow) {
          // A row of `count` single-leaf doors of `leaf` spread evenly over the span, each at the back of its own reveal; no fanlights, so the one canopy slab sits on the door heads.
          const {from, to, count, leaf: doorW} = f.doorRow, doorH = Math.min(h * 0.78, 2.7), transomH = 0, span = (to - from) * width, pitch = span / count;
          const dw = round(Math.min(doorW, Math.max(0.5, pitch - 0.1)));
          for (let k = 0; k < count; k++) {
            const left = round(from * width + pitch * (k + 0.5) - dw / 2), id = k === 0 ? 'door' : `door-${k + 1}`;
            const made = f.doorReveal ? doorRevealOpenings(f.doorReveal, left, y, dw, doorH, transomH)
              : [{id: 'door', kind: 'door' as const, leftM: left, bottomM: y, widthM: dw, heightM: doorH, trimWidthM: 0.08, verticalBars: [], paneSurface: 'door' as const, frameSurface: 'trim' as const, barSurface: 'trim' as const}];
            if (k === 0) doorLeft = left;
            openings.push(...made.map(o => ({...o, id: o.id.replace(/^door/, id)})));
          }
          continue;
        }
        if (f.doorReveal?.edge) doorLeft = centre > width / 2 ? round(width - doorWidth - 0.15) : 0.15;
        if (f.doorArch) {
          // Round-arched portiek: a semicircular head (rise = half the span) whose crown stands at `apex`, no transom.
          const rise = Math.floor(doorWidth / 2 * 1000) / 1000, apex = Math.min(f.doorArch.apex, h - 0.15);
          // With a `doorReveal` the arched opening is cut as an arched cavity, the leaf at its back (doorReveal.ts, #239).
          if (f.doorReveal) { openings.push(...doorRevealOpenings(f.doorReveal, doorLeft, y, doorWidth, round(apex), 0, {rise, segments: 12})); continue; }
          openings.push({id: 'door', kind: 'door', leftM: doorLeft, bottomM: y, widthM: doorWidth, heightM: round(apex), head: 'segmental', headRiseM: rise, headSegments: 12, trimWidthM: 0.08, paneSurface: 'door', frameSurface: 'trim', barSurface: 'trim'});
          continue;
        }
        const doorH = Math.min(h * 0.78, 2.7);
        const transomH = Math.min(0.6, h - doorH - 0.25);
        // `doorReveal` (doorReveal.ts): the door and fanlight stand at the back of a cavity cut into the wall.
        // `doorLeaf.fanlightPanes`: the fanlight's panes (equal lights).
        const fanBars = f.doorLeaf?.fanlightPanes && f.doorLeaf.fanlightPanes > 1 ? {verticalBars: Array.from({length: f.doorLeaf.fanlightPanes - 1}, (_, k) => round((k + 1) / f.doorLeaf!.fanlightPanes!, 3))} : {};
        if (f.doorReveal) {
          const made = doorRevealOpenings(f.doorReveal, doorLeft, y, doorWidth, doorH, transomH);
          openings.push(...(fanBars.verticalBars ? made.map(o => o.id === 'door-transom' ? {...o, ...fanBars} : o) : made));
          continue;
        }
        // Round A item 6: a pre-war front's plain house door (no reveal, arch or glazed upper leaf stated) stands at the back
        // of a PREWAR_DOOR.deep reveal in the wall brick, the leaf's panels and bars kept (the flush slab read as a painted door).
        // Not on a bent frontage (frontagePlan): its cavity would not reach the wall behind the chord (blasius-74-110).
        if (era.preWar && era.doorRecess && !sf && (!f.doorLeaf || !f.doorLeaf.glazedUpper)) {
          const made = doorRevealOpenings({form: 'reveal', deep: PREWAR_DOOR.deep}, doorLeft, y, doorWidth, doorH, transomH);
          const leaf = f.doorLeaf ? doorLeafOpenings(f.doorLeaf, doorLeft, y, doorWidth, doorH)[0] : undefined;
          openings.push(...made.map(o => o.id === 'door' && leaf ? {...o, verticalBars: leaf.verticalBars, ...(leaf.panels ? {panels: leaf.panels} : {})} : o.id === 'door-transom' && fanBars.verticalBars ? {...o, ...fanBars} : o));
          continue;
        }
        if (f.doorLeaf) { openings.push(...doorLeafOpenings(f.doorLeaf, doorLeft, y, doorWidth, doorH)); }
        else openings.push({id: 'door', kind: 'door', leftM: doorLeft, bottomM: y, widthM: doorWidth, heightM: doorH, trimWidthM: 0.08, verticalBars: [.5], paneSurface: 'door', frameSurface: 'trim', barSurface: 'trim'});
        if (transomH > 0.2) openings.push({id: 'door-transom', kind: 'window', leftM: doorLeft, bottomM: y + doorH + 0.06, widthM: doorWidth, heightM: transomH, trimWidthM: 0.06, frameSurface: 'trim', barSurface: 'trim', ...fanBars});
        continue;
      }
      if (s === 0 && f.shopfront && (!shopEdge || (centre > shopEdge[0] && centre < shopEdge[1]))) continue;
      if (s === 1 && twoStorey && (shopEdge ? centre > shopEdge[0] && centre < shopEdge[1] : !rd)) continue;
      // Windows inside a multi-bay erker's span become its glazing (built after the storeys).
      if (erkerSpan && f.bayWindows!.storeys.includes(s) && ((centre > erkerSpan[0] && centre < erkerSpan[1]) || (twinSpan && centre > twinSpan[0] && centre < twinSpan[1]))) {
        // A box frame (`hood`) keeps the window's sill and head (the plain window of its storey).
        if (f.bayWindows!.hood) boxRows.set(s, {bottom: y + Math.min(sill, h - 0.12 - winH), height: winH});
        continue;
      }
      if (f.bayWindows?.bay === b && f.bayWindows.storeys.includes(s)) {
        const bw = clamp(pitch * 1.05, 1.3, 2.7), bh = h * 0.74;
        glazedBays.push({id: `bay-s${s}-b${b}`, leftM: centre - bw / 2, bottomM: y + h * 0.12, widthM: bw, heightM: bh, depthM: 0.55, frontWidthM: bw * 0.72, lowerPanelM: 0.28, upperPanelM: 0.22, frameWidthM: 0.05, frameDepthM: 0.06, glassDepthM: 0.02, verticalBars: [.5], horizontalBars: [.3]});
        continue;
      }
      // `loggia` (frontLoggia.ts): the axis's window is a recessed loggia over a brick parapet.
      if (isLoggia(f.loggia, s, plan.axis(b))) { openings.push(frontLoggiaOpening(f.loggia, `loggia-s${s}-b${b}`, centre, winW, y, h, f.headLines?.[s] ?? HEAD_LINE)); continue; }
      const balcony = f.balconies?.storeys.includes(s) && (f.balconies.storeyBays?.[String(s)] ?? f.balconies.bays).includes(b);
      if (balcony) {
        balconies.push({storey: s, bay: b});
        const balW = Math.min(winW * 1.15, winW + 0.3 * Math.max(0, pitch - winW));
        openings.push({id: `s${s}-b${b}`, kind: 'window', leftM: centre - balW / 2, bottomM: y + 0.04, widthM: balW, heightM: Math.min(h - 0.2, winH + sill - 0.04), trimWidthM: frameM, ...barsFor(s, plan.axis(b)), ...segmental, frameSurface: 'trim', barSurface: 'trim'});
        continue;
      }
      if (ladder) {
        // Ladder lights: one narrow light, or a pair with a brick pier when the bay is wide enough for two (bayWidths pairing).
        const room = Math.min(pitch * 0.82, 2 * LADDER.maxM + LADDER.pierM), pair = room >= 2 * LADDER.minM + LADDER.pierM;
        const lw = round(pair ? clamp((room - LADDER.pierM) / 2, LADDER.minM, LADDER.maxM) : clamp(winW, LADDER.minM, Math.min(LADDER.maxM, pitch * 0.82)));
        const head = s > 0 || f.archedStoreys?.includes(s) ? headFor(s, lw) : {}, lh = round(h * LADDER.heightK), ls = round(h * LADDER.sillK);
        const lefts = pair ? [centre - LADDER.pierM / 2 - lw, centre + LADDER.pierM / 2] : [centre - lw / 2];
        lefts.forEach((left, k) => openings.push({id: `s${s}-b${b}${pair ? 'ab'[k] : ''}`, kind: 'window', leftM: round(left), bottomM: round(y + Math.min(ls, h - 0.12 - lh)), widthM: lw, heightM: lh, trimWidthM: 0.06, horizontalBars: ladderBars(lh), ...head, frameSurface: 'trim', barSurface: 'trim'}));
        continue;
      }
      // `wideGround`: the ground windows over axes from..to are one wide casement.
      if (s === 0 && f.wideGround && b >= f.wideGround.from && b <= f.wideGround.to) {
        if (b === f.wideGround.from) {
          const lights = f.wideGround.to - f.wideGround.from + 1, left = centre - winW / 2, right = plan.centre(f.wideGround.to) + plan.w(f.wideGround.to) / 2;
          openings.push({id: `s${s}-b${b}`, kind: 'window', leftM: round(left), bottomM: y + Math.min(sill, h - 0.12 - winH), widthM: round(right - left), heightM: winH, trimWidthM: 0.07, ...barsOf(s, plan.axis(b)), verticalBars: Array.from({length: lights - 1}, (_, k) => round((k + 1) / lights, 4)), frameSurface: 'trim', barSurface: 'trim'});
        }
        continue;
      }
      const axisHead = axisHeadFor(f, s, plan.axis(b));
      // `axisSizes` (round B): one axis's windows in their own size on the listed storeys (the stair window per house).
      const az = axisSizeFor(f, s, plan.axis(b));
      if (az) {
        const aw = round(Math.min(az.width ?? winW, pitch * 0.92)), ah = az.height !== undefined ? h * az.height : winH;
        const ahead = axisHead ? axisHead(aw) : s > 0 || f.archedStoreys?.includes(s) || headStorey(s) ? headFor(s, aw) : {};
        const ah2 = 'headRiseM' in ahead && ahead.headRiseM! > 0.3 ? Math.min(h - 0.25, Math.max(ah, ahead.headRiseM! / 0.42)) : ah;
        // The head stays on the storey's line (the neighbours' window head) unless the axis states its own.
        const top = az.head !== undefined ? h * az.head : Math.min(sill, h - 0.12 - winH) + winH;
        openings.push({id: `s${s}-b${b}`, kind: 'window', leftM: round(centre - aw / 2), bottomM: round(y + Math.max(h * 0.06, Math.min(top, h - 0.12) - ah2)), widthM: aw, heightM: round(ah2), trimWidthM: frameM, ...barsFor(s, plan.axis(b)), ...ahead, frameSurface: 'trim', barSurface: 'trim'});
        continue;
      }
      const head = axisHead ? axisHead(winW) : s > 0 || f.archedStoreys?.includes(s) || headStorey(s) ? headFor(s, winW) : {};
      // A round head needs height for its arch above the sash rail.
      const h2 = 'headRiseM' in head && head.headRiseM! > 0.3 ? Math.min(h - 0.25, Math.max(winH, head.headRiseM! / 0.42)) : winH;
      openings.push({id: `s${s}-b${b}`, kind: 'window', leftM: centre - winW / 2, bottomM: y + Math.min(sill, h - 0.12 - h2), widthM: winW, heightM: h2, trimWidthM: frameM, ...barsFor(s, plan.axis(b)), ...head, frameSurface: 'trim', barSurface: 'trim'});
    }
    if (school) {
      const mine = openings.filter(o => new RegExp(`^s${s}-b\\d+[ab]?$`).test(o.id));
      school.bottoms.push(y); school.heads.push(mine.length ? Math.max(...mine.map(o => o.bottomM + o.heightM)) : null);
    }
    y += h;
  }
  // Multi-bay erker: one glazed stack over the span, a module per storey (stallriser panel, two lights per axis in front,
  // one light per angled side), closed at foot and top. Its cap (hip/flat) is added after the library (amsterdamSchool.ts).
  if (school && erkerSpan && erkerBays && f.bayWindows!.hood) {
    // Box frames (De Baarsjes): a shallow square box round the window of each listed storey, white, a hood over each.
    const b = DE_BAARSJES, w = round(erkerSpan[1] - erkerSpan[0]), axes = erkerBays.to - erkerBays.from + 1, own = WINDOW_BARS[f.axisWindows?.[String(erkerBays.from)] ?? f.windows];
    const front = {verticalBars: axes > 1 ? Array.from({length: axes - 1}, (_, k) => round((k + 1) / axes, 4)) : own.verticalBars ?? [], horizontalBars: own.horizontalBars ?? []};
    const hoods: {topM: number}[] = [];
    for (const s of f.bayWindows!.storeys) {
      const r = boxRows.get(s);
      if (!r) { warnings.push(`${f.id}: box frame on storey ${s} has no window to frame`); continue; }
      const bottom = r.bottom - b.boxPanelM, height = r.height + 2 * b.boxPanelM;
      glazedBays.push({id: `erker-s${s}`, leftM: round(erkerSpan[0]), bottomM: round(bottom), widthM: w, heightM: round(height), depthM: b.boxDepthM, frontWidthM: w,
        lowerPanelM: b.boxPanelM, upperPanelM: b.boxPanelM, frameWidthM: 0.05, frameDepthM: 0.06, glassDepthM: 0.02, capM: b.boxCapM,
        faces: {front, left: {verticalBars: [], horizontalBars: front.horizontalBars}, right: {verticalBars: [], horizontalBars: front.horizontalBars}}});
      hoods.push({topM: round(bottom + height)});
    }
    if (hoods.length) school.erker = {leftM: round(erkerSpan[0]), widthM: w, storeys: f.bayWindows!.storeys, topM: hoods.at(-1)!.topM, hoods};
  } else if (school && erkerSpan && erkerBays && oriel) {
    // Timber oriel: a module per storey; brick (wall) panels unless painted (oudWest.ts paints `paintedStoreys`).
    const storeys = f.bayWindows!.storeys, w = round(erkerSpan[1] - erkerSpan[0]), ret = oriel.returns ?? ORIEL.returns, depth = oriel.projection ?? ORIEL.projection;
    const lights = oriel.frontLights ?? ORIEL.frontLights, bars = oriel.transom !== undefined ? [oriel.transom] : [];
    // `topGap`: the top module stops that far under its storey's top (wall over the stack; absent = to the top).
    const topGap = oriel.topGap ?? 0, moduleH = (s: number) => s === storeys.at(-1) ? heights[s] - topGap : heights[s];
    for (const s of storeys) {
      const own = oriel.panels?.[String(s)] ?? {}, lower = own.stallriser ?? oriel.stallriser ?? ORIEL.stallriser, upper = own.head ?? oriel.head ?? ORIEL.head;
      if (lower + upper > moduleH(s) - 0.3) { warnings.push(`${f.id}: oriel storey ${s}: panels ${lower} + ${upper} m leave no light in ${round(moduleH(s))} m`); continue; }
      for (const [id, left] of [[`erker-s${s}`, erkerSpan[0]], ...(twinSpan ? [[`twin-erker-s${s}`, twinSpan[0]]] : [])] as [string, number][])
      glazedBays.push({id, leftM: round(left), bottomM: round(school.bottoms[s]), widthM: w, heightM: round(moduleH(s)), depthM: depth, frontWidthM: round(w - 2 * ret),
        lowerPanelM: lower, upperPanelM: upper, frameWidthM: 0.06, frameDepthM: 0.07, glassDepthM: 0.02, capM: ERKER.closureM,
        faces: {front: {verticalBars: Array.from({length: lights - 1}, (_, k) => round((k + 1) / lights, 4)), horizontalBars: bars}, left: {verticalBars: [], horizontalBars: bars}, right: {verticalBars: [], horizontalBars: bars}}});
    }
    const top = storeys.at(-1)!;
    school.erker = {leftM: round(erkerSpan[0]), widthM: w, storeys, topM: round(school.bottoms[top] + moduleH(top)),
      oriel: {depthM: depth, frontWidthM: round(w - 2 * ret), footM: round(school.bottoms[storeys[0] === 0 ? storeys.find(v => v > 0) ?? 0 : storeys[0]]), paintedStoreys: oriel.paintedStoreys ?? [], ...(oriel.paintFrom !== undefined ? {paintFrom: oriel.paintFrom} : {}), console: !!oriel.console, ...(oriel.consoleCorbel ? {consoleCorbel: oriel.consoleCorbel} : {}), ...(twinSpan ? {twinLeftM: round(twinSpan[0])} : {})}};
  } else if (school && erkerSpan && erkerBays) {
    const storeys = f.bayWindows!.storeys, w = round(erkerSpan[1] - erkerSpan[0]), lights = 2 * (erkerBays.to - erkerBays.from + 1);
    // `plan: segmental | round` (erkerPlan.ts): the stack bows over the span, one light per facet.
    const curved = f.bayWindows!.plan === 'segmental' || f.bayWindows!.plan === 'round' ? f.bayWindows!.plan : null;
    const arc = curved ? curvedErkerPlan(curved, w) : null, depth = curved ? curvedErkerDepth(curved, w) : ERKER.depthM;
    for (const s of storeys) {
      const h = heights[s], clear = h - ERKER.stallriserM - ERKER.headM;
      const bars = ladder ? ladderBars(clear) : [0.75];
      glazedBays.push({id: `erker-s${s}`, leftM: round(erkerSpan[0]), bottomM: round(school.bottoms[s]), widthM: w, heightM: round(h), depthM: depth, frontWidthM: arc ? w : round(w - 2 * ERKER.returnM),
        lowerPanelM: ERKER.stallriserM, upperPanelM: ERKER.headM, frameWidthM: 0.05, frameDepthM: 0.06, glassDepthM: 0.02, capM: ERKER.closureM,
        faces: {front: {verticalBars: arc ? [] : Array.from({length: lights - 1}, (_, k) => round((k + 1) / lights, 4)), horizontalBars: bars}, left: {verticalBars: [], horizontalBars: bars}, right: {verticalBars: [], horizontalBars: bars}},
        ...(arc ? {plan: arc} : {})});
    }
    const top = storeys.at(-1)!;
    school.erker = {leftM: round(erkerSpan[0]), widthM: w, storeys, topM: round(school.bottoms[top] + heights[top]), ...(arc ? {plan: arc} : {})};
  }
  // Shopfront: piers at both ends, a stall riser, framed glazing with a transom and
  // mullions, and (with a fascia) a sign band above, all in the shopfront paint.
  const shopSpans: [number, number][] = [];
  let shopGlass: [number, number] | null = null, shopZone: [number, number] | null = null, entrance: Layout['entrance'] = null, riserTopM = 0;
  if (sf) {
    // A retail slot's void runs to the party jambs (RETAIL_VOID.pierM): Amsterdam puis span the house wall to wall, and the
    // 0.32 m shopfront pier left brick strips beside every live front (David 2026-12-25, Kinkerstraat 21 and Haarlemmerdijk 31-33).
    const h = heights[0], pier = f.retailSlot !== undefined ? RETAIL_VOID.pierM + 0.02 : SHOP.pierM + 0.02, shopH = h + (twoStorey ? heights[1] : 0);
    let left = pier, right = width - pier;
    if (shopEdge) { left = shopEdge[0] + pier; right = shopEdge[1] - pier; }
    if (rd) {
      // A separate street door to the dwellings at one end; the shop takes the rest.
      const edge = 0.12, resLeft = rd.side === 'right' ? width - doorWidth - edge : edge;
      doorLeft = resLeft;
      const doorH = Math.min(h * 0.78, 2.7), ground = basement;
      const transomH = Math.min(0.5, h - doorH - 0.25);
      if (f.doorReveal) openings.push(...doorRevealOpenings(f.doorReveal, resLeft, ground, doorWidth, doorH, transomH));
      else openings.push({id: 'door', kind: 'door', leftM: resLeft, bottomM: ground, widthM: doorWidth, heightM: doorH, trimWidthM: 0.08, verticalBars: [.5], paneSurface: 'door', frameSurface: 'trim', barSurface: 'trim'});
      if (!f.doorReveal && transomH > 0.2) openings.push({id: 'door-transom', kind: 'window', leftM: resLeft, bottomM: ground + doorH + 0.06, widthM: doorWidth, heightM: transomH, trimWidthM: 0.06, frameSurface: 'trim', barSurface: 'trim'});
      if (rd.side === 'right') right = resLeft - 0.18; else left = resLeft + doorWidth + 0.18;
      if (sf.shopShare !== undefined) { const span = (width - 2 * pier) * sf.shopShare; if (rd.side === 'right') right = Math.min(right, left + span); else left = Math.max(left, right - span); }
    }
    shopZone = [left, right];
    const zw = right - left, entr = sf.entrance ?? (rd ? 'none' : 'none');
    let door: [number, number] | null = null;
    if (!rd && !shopEdge && doorLeft !== null) door = [doorLeft - 0.1, doorLeft + doorWidth + 0.1]; // legacy: the doorBay door stands in the shopfront
    else if (entr !== 'none') {
      const ew = clamp(zw * 0.26, 0.95, 1.5), pos = entr.startsWith('centre') ? left + (zw - ew) / 2 : entr.startsWith('left') ? left + 0.15 : right - ew - 0.15;
      const recessed = entr.endsWith('recessed');
      const doorH = Math.min(h * 0.74, 2.5);
      entrance = {leftM: pos, widthM: ew};
      openings.push({id: 'shop-door', kind: 'door', leftM: pos, bottomM: basement + 0.02, widthM: ew, heightM: doorH, trimWidthM: 0.07, verticalBars: [], paneSurface: 'glass', frameSurface: 'shop', barSurface: 'shop', ...(recessed ? {recessM: 0.5, frameDepthM: 0.1} : {})} as CanalhouseOpening);
      door = [pos - 0.08, pos + ew + 0.08];
    }
    // A retail slot's void runs from the storey floor to its lintel: the live front draws its own riser and fascia in it.
    const slot = f.retailSlot !== undefined;
    const riserH = slot ? 0 : {none: 0.12, low: 0.3, medium: SHOP.glassBottomM, high: 0.9}[sf.stallriser ?? 'medium'];
    riserTopM = riserH;
    // A sign on the wall above the glass (no fascia board) needs a band of wall: lower the glass head.
    let top = basement + shopH - (slot ? RETAIL_VOID.lintelM : sf.fascia ? SHOP.fasciaM + SHOP.fasciaGapM + 0.04 : sf.sign?.mount === 'wall' ? 0.75 : 0.3);
    const bottom = basement + riserH;
    // A measured wall band (`awning.wallCourses`) and/or a counted glass-block band over a rigid canopy: the canopy and the
    // shop-glass head drop so the band(s) end at the first-storey sills (De Baarsjes).
    const aw = sf.awning, rows = aw?.style === 'rigid' && typeof aw.glassBlocks === 'object' ? aw.glassBlocks.rows : 0;
    if (aw?.style === 'rigid' && (rows || aw.wallCourses !== undefined)) {
      const sills = [...openings.filter(o => /^s1-b\d+[ab]?$/.test(o.id)).map(o => o.bottomM), ...(boxRows.has(1) ? [boxRows.get(1)!.bottom] : [])];
      if (sills.length) {
        const canopyTop = Math.min(...sills) - (aw.wallCourses ?? 0) * COURSE_M - (rows ? rows * DE_BAARSJES.glassBlockM + 0.02 : 0);
        top = Math.min(top, canopyTop - RIGID_CANOPY.thicknessM - RIGID_CANOPY.clearM - luifelStripM(aw));
        if (top - bottom < 1.8) warnings.push(`${f.id}: the measured canopy line leaves ${round(top - bottom, 2)} m of shop glass`);
      } else warnings.push(`${f.id}: awning wallCourses/glassBlocks rows need first-storey windows; canopy left at the glass head`);
    }
    // A stair door beside an open bay under a rigid canopy: door and fanlight end under the canopy, like the bay.
    if (slot && rd && aw?.style === 'rigid') for (let i = openings.length - 1; i >= 0; i--) {
      const o = openings[i];
      if (o.id !== 'door' && o.id !== 'door-transom') continue;
      const heightM = round(Math.min(o.heightM, top - (o.trimWidthM ?? 0) - 0.02 - o.bottomM));
      if (heightM > (o.id === 'door' ? 1.9 : 0.2)) openings[i] = {...o, heightM}; else if (o.id === 'door-transom') openings.splice(i, 1);
    }
    shopGlass = [bottom, top];
    // Double-height shop: a transom bar at the mezzanine floor (storey 1 bottom) and one over the ground-floor door height.
    const mezzanineBars = (glassH: number) => [round((basement + h - bottom) / glassH, 4)].filter(v => v > 0.1 && v < 0.9);
    if (twoStorey && rd) {
      // Storey-1 windows standing in front of the shop zone belong to the shop glass.
      const inZone = (o: CanalhouseOpening) => o.leftM + o.widthM / 2 > left - pier && o.leftM + o.widthM / 2 < right + pier;
      for (let i = openings.length - 1; i >= 0; i--) if (/^s1-b\d+$/.test(openings[i].id) && inZone(openings[i])) openings.splice(i, 1);
    }
    if (!door) shopSpans.push([left, right]);
    else { if (door[0] - left > 0.6) shopSpans.push([left, door[0]]); if (right - door[1] > 0.6) shopSpans.push([door[1], right]); }
    if (slot) {
      // Open retail bays (retailSlot.ts): one lined void per span, no pui, glass or bars; a span too narrow for a unit stays wall.
      shopSpans.filter(([a, b]) => b - a >= RETAIL_VOID.minWidthM).forEach(([a, b], i) => {
        // An arched bay (`retailSlot.head`): the arch and its fanlight stay architecture over a stone transom; the void stops under it.
        const arch = sf.head ? retailFanlight(sf.head, `retail-fan-${i}`, round(a), round(b - a), round(bottom), round(top)) : null;
        if (sf.head && !arch) warnings.push(`${f.id}: retail-void-${i} has no room for its ${sf.head} head; the bay stays square`);
        openings.push({id: `retail-void-${i}`, kind: 'window', leftM: round(a), bottomM: round(bottom), widthM: round(b - a), heightM: arch ? arch.voidHeightM : round(top - bottom), trimWidthM: RETAIL_VOID.trimM, recessM: RETAIL_VOID.depthM, void: true});
        if (arch) { const {riseM, ...o} = arch.fan; const bars = Math.max(0, Math.round(o.widthM / 1.6) - 1); openings.push({...o, kind: 'window', trimWidthM: RETAIL_VOID.fanTrimM, verticalBars: Array.from({length: bars}, (_, k) => round((k + 1) / (bars + 1), 4)), horizontalBars: [], head: 'segmental', headRiseM: riseM, frameSurface: 'shop', barSurface: 'shop'}); }
      });
      shopSpans.length = 0;
    }
    const glazing = sf.glazing ?? 'split';
    // `displayWindows` fixes the pane count across the shop glass (shared between spans by width); else split by width.
    const totalGlass = shopSpans.reduce((t, [a, b]) => t + b - a, 0);
    if (!slot) shopSpans.forEach(([a, b], i) => {
      const w = b - a, panes = sf.displayWindows ? Math.max(1, Math.round(sf.displayWindows * w / totalGlass)) : glazing === 'split' ? Math.round(w / 1.6) : 1;
      const mullions = Math.max(0, panes - 1), glassH = top - bottom;
      openings.push({id: `shop-${i}`, kind: 'window', leftM: a, bottomM: bottom, widthM: w, heightM: glassH, trimWidthM: 0.08,
        verticalBars: Array.from({length: mullions}, (_, k) => round((k + 1) / (mullions + 1), 4)), horizontalBars: twoStorey ? mezzanineBars(glassH) : glazing === 'single' ? [] : glazing === 'transom' ? [0.8] : glassH > 1.9 ? [0.8] : [], frameSurface: 'shop', barSurface: 'shop',
        ...shopDisplay(sf, w, glassH)} as CanalhouseOpening);
    });
  }
  // Basement lights below the ground-storey windows, away from the stoop.
  if (f.basement === 'windows' || f.basement === 'stoop-and-windows') {
    const count = bays[0], bp = storeyPlan(0, count);
    for (let b = 0; b < count; b++) {
      const centre = bp.centre(b), w = clamp(bp.pitch(b) * 0.5, 0.5, 1.2);
      // `basementDoor` (beltFront.ts): the street-level entrance of a souterrain under an all-window bel-etage.
      if (f.basementDoor === b) { openings.push(basementDoorOpening(centre, bp.pitch(b), basement)); continue; }
      // A souterrain has storey windows (the stoop runs up beside them); a low basement keeps 0.9 m clear of the stoop.
      const clear = souterrain ? 0.25 : 0.9;
      if (doorLeft !== null && centre + w / 2 > doorLeft - clear && centre - w / 2 < doorLeft + doorWidth + clear) continue;
      openings.push({id: `basement-b${b}`, kind: 'window', leftM: centre - w / 2, bottomM: souterrain ? round(basement * 0.3) : 0.12, widthM: w, heightM: souterrain ? round(basement * 0.58) : Math.max(0.35, basement - 0.3), trimWidthM: 0.05, ...(f.basementBars ? {verticalBars: [.2, .4, .6, .8], mullionWidthM: .025} : {verticalBars: [.5]}), frameSurface: 'trim', barSurface: 'trim'});
    }
  }
  // `stairLight` (stairLight.ts): the staircase light on its grid axis, foot and head on the fitted storeys.
  if (f.stairLight) { const floors = heights.reduce((a, h) => [...a, a[a.length - 1] + h], [basement]); openings.push(...stairLightOpenings(f.stairLight, axisCentres[f.stairLight.axis], floors, width)); }
  const groundBlocks = f.groundFront ? groundFrontLayout(f.groundFront, width, heights[0], openings) : undefined;
  return {openings, glazedBays, balconies, storeyHeights: [basement, ...heights].filter(h => h > 0).map(h => round(h)), groundBase: basement, doorLeft, doorWidth, shopSpans, shopGlass, warnings, shopZone, riserTopM, entrance, bayEdges, axisCentres, shopStoreys: twoStorey ? 2 : 1, ...(groundBlocks ? {groundBlocks} : {}), ...(school ? {school} : {})};
}

/**
 * `axisHeads`: the head of the windows of one axis on the listed storeys where it differs from the front's (Eerste
 * Helmersstraat 233-239: the round-arched centre window of the top storey over segmental ones). Null = the front's head.
 */
/**
 * `axisSizes` (round B, the stair window per house: heije-40-56, bellamy-127-141, hasebroek-105-115): the window size of
 * one axis on its storeys (`storeys`, default every storey above the ground): `height` a share of the storey, `width`
 * metres, `head` the head line as a share of the storey (default the storey's own line). Null when absent (byte-identical).
 */
export function axisSizeFor(f: FrontIntent, s: number, axis: number | null): {height?: number; width?: number; head?: number} | null {
  const a = axis === null || axis === undefined || s < 1 ? undefined : f.axisSizes?.[String(axis)];
  if (!a || (a.storeys ? !a.storeys.includes(s) : false)) return null;
  return a;
}

export function axisHeadFor(f: FrontIntent, s: number, axis: number | null): ((w: number) => {head?: 'segmental'; headRiseM?: number; headSegments?: number}) | null {
  const a = axis === null || axis === undefined ? undefined : f.axisHeads?.[String(axis)];
  if (!a || !a.storeys.includes(s)) return null;
  return w => a.kind === 'flat' ? {} : {head: 'segmental' as const, headRiseM: a.kind === 'round' ? Math.floor(w / 2 * 1000) / 1000 : round(w * 0.08), headSegments: 6};
}

/** A glazing-bar end (fractions of the opening) moved 1.5 cm inside the pane: past the frame and under a segmental head. */
function clampToPane(o: CanalhouseOpening, [x, y]: CanalhousePoint): CanalhousePoint {
  const t = o.trimWidthM, w = o.widthM, h = o.heightM, eps = 0.015;
  const cx = clamp(x, (t + eps) / w, 1 - (t + eps) / w);
  const pw = w - 2 * t, ph = h - 2 * t, rise = o.head === 'segmental' ? Math.min(o.headRiseM ?? 0, pw / 2) : 0;
  const r = rise ? pw * pw / (8 * rise) + rise / 2 : 0, rx = cx * w - t;
  const paneTop = rise ? ph - r + Math.sqrt(Math.max(0, r * r - (rx - pw / 2) ** 2)) : ph;
  return [round(cx, 4), round(clamp(y, (t + eps) / h, (paneTop + t - eps) / h), 4)];
}

/** Proportions of the historic ground fronts: pier/post width, beam height, panel (riser) top. */
/**
 * Depth of a ground-front riser or door panel: 10 cm, 4 cm proud of the 6 cm plinth band it stands on. At 5 cm its face lay
 * 1 cm in front of the plinth's over the plinth height, coplanar in the geometry audit (Kinkerstraat 26 pui, #98).
 */
export const GROUND_FRONT_PANEL_DEPTH_M = 0.1;
const GROUND_FRONT = {arcade: {pierM: 0.34, beamM: 0.32, riserM: 0.5}, pui: {pierM: 0.2, beamM: 0.42, riserM: 0.62}, wall: {pierM: 0.45, beamM: 0, riserM: 0}} as const;

/**
 * Ground storey of separate openings (`groundFront`): equal bays between piers (arcade), timber posts (pui) or brick
 * piers (wall); each bay a door, glazed door, glazed window, roller shutter or closed panel. Pushes the openings and
 * returns the frame blocks (piers, beam, panels) in viewer-left metres; the ground storey runs from 0 to `h`.
 */
export function groundFrontLayout(g: NonNullable<FrontIntent['groundFront']>, width: number, h: number, openings: CanalhouseOpening[]): CanalhouseFacadeBlock[] {
  const k = GROUND_FRONT[g.kind], n = g.bays.length, framed = g.kind !== 'wall';
  const pier = Math.min(k.pierM, width * 0.06), ow = (width - (n + 1) * pier) / n;
  // `bayWeights`: measured bay widths (Rapenburg 99); absent = equal bays, the arithmetic below is the stock one.
  const wsum = g.bayWeights ? g.bayWeights.reduce((a, b) => a + b, 0) : 0;
  const bw = (i: number) => g.bayWeights ? (width - (n + 1) * pier) * g.bayWeights[i] / wsum : ow;
  const bl = (i: number) => g.bayWeights ? pier + Array.from({length: i}, (_, j) => bw(j) + pier).reduce((a, b) => a + b, 0) : pier + i * (ow + pier);
  if (Array.from({length: n}, (_, i) => bw(i)).some(v => v < 0.45)) throw Error(`groundFront: ${n} bays do not fit a ${round(width, 2)} m front`);
  const top = framed ? h - k.beamM - 0.04 : h * 0.86, blocks: CanalhouseFacadeBlock[] = [];
  const joinery = framed ? 'shop' as const : 'trim' as const;
  if (framed) {
    for (let i = 0; i <= n; i++) blocks.push({id: `gf-pier-${i}`, leftM: Math.min(round(g.bayWeights ? bl(i) - pier : i * (ow + pier)), Math.floor((width - round(pier)) * 1000 - 1) / 1000), bottomM: 0.3, widthM: round(pier), heightM: round(h - k.beamM - 0.3), depthM: g.kind === 'arcade' ? 0.12 : 0.08, surface: 'shop'});
    blocks.push({id: 'gf-beam', leftM: 0, bottomM: round(h - k.beamM), widthM: Math.floor(width * 1000) / 1000, heightM: round(k.beamM - 0.02), depthM: g.kind === 'arcade' ? 0.14 : 0.1, surface: 'shop'});
  }
  // `transom`: one line for the door heads and the window transom bars (absent: the stock heights).
  const line = g.transom !== undefined ? Math.min(g.transom, top - 0.36) : null;
  g.bays.forEach((kind, i) => {
    const left = bl(i) + (framed ? 0.02 : 0), w = bw(i) - (framed ? 0.04 : 0), id = `gf-b${i}`;
    if (kind === 'door' || kind === 'glazed-door') {
      const dw = Math.min(w, kind === 'door' ? 1.25 : 1.6), dl = left + (w - dw) / 2, dh = line !== null ? line - 0.08 : Math.min(top - 0.55, 2.6);
      openings.push({id: `${id}-door`, kind: 'door', leftM: round(dl), bottomM: 0.02, widthM: round(dw), heightM: round(dh), trimWidthM: 0.07, verticalBars: [.5], paneSurface: kind === 'door' ? 'door' : 'glass', frameSurface: joinery, barSurface: joinery});
      const th = top - (0.02 + dh + 0.06);
      if (th >= 0.3) openings.push({id: `${id}-transom`, kind: 'window', leftM: round(left), bottomM: round(0.02 + dh + 0.06), widthM: round(w), heightM: round(th), trimWidthM: 0.06, ...(w > 1.1 ? {verticalBars: [.5]} : {}), frameSurface: joinery, barSurface: joinery});
      // A door narrower than its bay stands in a panel of the frame colour.
      if (framed && w - dw > 0.2) for (const [side, x, pw] of [['l', left, dl - left], ['r', dl + dw, left + w - dl - dw]] as const) if (pw > 0.08) blocks.push({id: `${id}-door-panel-${side}`, leftM: round(x), bottomM: 0.02, widthM: round(pw), heightM: round(dh), depthM: GROUND_FRONT_PANEL_DEPTH_M, surface: 'shop'});
      return;
    }
    if (kind === 'blank') return;
    const sill = framed ? k.riserM : h * 0.2;
    if (framed) blocks.push({id: `${id}-riser`, leftM: round(left), bottomM: 0.02, widthM: round(w), heightM: round(sill - 0.02), depthM: GROUND_FRONT_PANEL_DEPTH_M, surface: 'shop'});
    if (kind === 'panel') { openings.push({id: `${id}-panel`, kind: 'window', leftM: round(left), bottomM: round(sill), widthM: round(w), heightM: round(top - sill), trimWidthM: 0.07, paneSurface: 'door', frameSurface: joinery, barSurface: joinery}); return; }
    if (kind === 'shutter') { openings.push({id: `${id}-shutter`, kind: 'window', leftM: round(left), bottomM: round(sill), widthM: round(w), heightM: round(top - sill), trimWidthM: 0.07, paneSurface: 'door', horizontalBars: [0.15, 0.3, 0.45, 0.6, 0.75, 0.9], frameSurface: joinery, barSurface: joinery}); return; }
    const bars = g.lights ? {verticalBars: Array.from({length: g.lights - 1}, (_, j) => round((j + 1) / g.lights!, 4))} : w > 1.1 ? {verticalBars: [.5]} : {};
    const bar = line !== null && line > sill + 0.3 ? round((line - sill) / (top - sill), 4) : 0.74;
    openings.push({id: `${id}-window`, kind: 'window', leftM: round(left), bottomM: round(sill), widthM: round(w), heightM: round(top - sill), trimWidthM: 0.07, ...bars, horizontalBars: [bar], frameSurface: joinery, barSurface: joinery});
  });
  return blocks;
}

/** The relieving arch over a square head (Round A): 3 cm past each jamb, rise 0.12 x span, six chords. */
export const RELIEVING_ARCH = {outM: 0.03, rise: 0.12, segments: 6} as const;
/** A voussoir ring over a segmental/round head: outer arc left to right, inner arc back. `from`/`to` (0..1, left to right) cut one span of it (a block). */
function archRing(left: number, top: number, w: number, rise: number, ringM: number, from = 0, to = 1, segments?: number): CanalhousePoint[] {
  const radius = w * w / (8 * rise) + rise / 2, cx = left + w / 2, cy = top - radius;
  const start = Math.asin(clamp((top - rise - cy) / radius, -1, 1)), n = from > 0 || to < 1 ? 1 : segments ?? (rise < w * 0.3 ? 3 : 4);
  const arc = (r: number) => Array.from({length: n + 1}, (_, i) => { const a = Math.PI - start - (Math.PI - 2 * start) * (from + (to - from) * i / n); return [round(cx + r * Math.cos(a), 4), round(cy + r * Math.sin(a), 4)] as CanalhousePoint; });
  return [...arc(radius + ringM), ...arc(radius + 0.005).reverse()];
}

/** The arch segment of a segmental/round head (springing line to crown), as a closed outline: the arc left to right, then the chord back. */
export function archSegment(left: number, top: number, w: number, rise: number): CanalhousePoint[] {
  const radius = w * w / (8 * rise) + rise / 2, cx = left + w / 2, cy = top - radius, n = rise < w * 0.3 ? 4 : 8;
  const start = Math.asin(clamp((top - rise - cy) / radius, -1, 1));
  return Array.from({length: n + 1}, (_, i) => { const a = Math.PI - start - (Math.PI - 2 * start) * i / n; return [round(cx + radius * Math.cos(a), 4), round(cy + radius * Math.sin(a), 4)] as CanalhousePoint; });
}

interface GableLight { left: number; width: number; bottom: number; height: number }
/** Crown height at x (the upper value on a vertical step, as the library's wall support). */
function profileHeightAt(profile: CanalhousePoint[], x: number): number {
  let h = -Infinity;
  for (let i = 1; i < profile.length; i++) {
    const [x0, y0] = profile[i - 1], [x1, y1] = profile[i];
    if (x < Math.min(x0, x1) - 1e-6 || x > Math.max(x0, x1) + 1e-6) continue;
    h = Math.max(h, Math.abs(x1 - x0) < 1e-9 ? Math.max(y0, y1) : y0 + (y1 - y0) * (x - x0) / (x1 - x0));
  }
  return h;
}
/**
 * Gable lights must stand under the crown outline (the library rejects an opening that escapes its wall). Lights that
 * fit are returned unchanged; otherwise the row shrinks around its centre (width, gap and height) until every corner
 * and every crown vertex over it clears the outline by 12 cm, and at worst drops to one centred light.
 */
export function fitGableLights(profile: CanalhousePoint[], lights: GableLight[], warnings: string[], id: string): GableLight[] {
  const clear = 0.12;
  const fits = (ls: GableLight[]) => ls.every(l => [l.left, l.left + l.width, ...profile.map(p => p[0]).filter(x => x > l.left && x < l.left + l.width)].every(x => l.bottom + l.height <= profileHeightAt(profile, x) - clear + 1e-9));
  if (fits(lights)) return lights;
  const n = lights.length, centre = (lights[0].left + lights.at(-1)!.left + lights.at(-1)!.width) / 2, bottom = lights[0].bottom;
  for (let s = 0.92; s > 0.3; s *= 0.92) {
    const w = lights[0].width * s, gap = w * 0.5, total = n * w + (n - 1) * gap;
    // The height is whatever the outline over the row allows.
    const room = Math.min(...Array.from({length: 2 * n}, (_, k) => profileHeightAt(profile, centre - total / 2 + Math.floor(k / 2) * (w + gap) + (k % 2) * w))) - clear - bottom;
    const h = Math.min(lights[0].height, room);
    if (h < 0.4 || w < 0.3) continue;
    const ls = Array.from({length: n}, (_, k) => ({left: round(centre - total / 2 + k * (w + gap)), width: round(w), bottom, height: round(h)}));
    if (fits(ls)) { warnings.push(`${id}: ${n} gable lights shrunk to ${round(w, 2)} x ${round(h, 2)} m to stand under the crown`); return ls; }
  }
  const w = lights[0].width * 0.6, room = Math.min(profileHeightAt(profile, centre - w / 2), profileHeightAt(profile, centre + w / 2)) - clear - bottom;
  const one = [{left: round(centre - w / 2), width: round(w), bottom, height: round(Math.max(0.3, Math.min(lights[0].height, room)))}];
  warnings.push(`${id}: ${n} gable lights do not fit the crown; one centred light`);
  return fits(one) ? one : [];
}

export {shoulderedProfile, halfCrown} from '../crownOutline.ts';

export function fitIntent(intent: CanalHouseIntent, surveyFacts: BuildingFacts): {recipe: CanalHouseRecipe; anchorRD: [number, number]; report: FitReport; facts: BuildingFacts} {
  if (intent.pandId !== surveyFacts.pandId) throw Error('Intent and facts describe different Pand');
  // A generated (recipe) roof has no LoD2.2 artefacts to clean.
  const cleanup = surveyFacts.roofSource ? {facts: surveyFacts, report: {actions: [], surveyRoofMaxM: surveyFacts.heights.roofMaxM, roofMaxM: surveyFacts.heights.roofMaxM, removedAreaM2: 0, roofAreaM2: 0} as RoofCleanupReport} : cleanRoof(surveyFacts, {horizontalFronts: intent.fronts.filter(f => f.gable === 'cornice' || f.gable === 'flat' || (f.cornice !== 'none' && f.crownRise !== undefined && (f.crownAt || f.crownBays))).map(f => f.street)});
  let facts = cleanup.facts;
  const warnings: string[] = [];
  const bagObservation: Observation = {id: '3dbag', pandId: intent.pandId, kind: 'registry-record', elevation: 'roof', capturedAt: facts.source.fetchedAt.length === 10 ? facts.source.fetchedAt : '2025-01-01', sourceUrl: facts.source.threeDBag, license: 'CC BY 4.0 (3DBAG)'};
  const photoObservations: Observation[] = intent.sources.map(s => ({id: s.id, pandId: intent.pandId, kind: s.kind === 'monument-record' ? 'monument-record' : s.kind === 'archive-photo' ? 'archive-photo' : s.kind === 'human-review' ? 'human-review' : 'street-panorama', elevation: 'front', capturedAt: s.capturedAt, sourceUrl: s.url ?? null, license: s.license ?? null}));
  const photo = photoObservations[0];
  // Intent values are photo classifications, not rectified measurements: the
  // evidence ledger records them as street-level with low confidence.
  const seen = <V>(v: V) => measured(v, 'streetlevel-measured', 0.4, photo);
  const surveyed = <V>(v: V) => measured(v, '3dbag', 0.9, bagObservation);

  // Group fronts by street so several fronts can share one discovered frontage.
  const byStreet = new Map<string, FrontIntent[]>();
  // A `retailSlot` front lays out as the shopfront it replaces (retailSlot.ts retailSlotShop); only its ground differs.
  for (const f0 of intent.fronts) { const f = f0.retailSlot ? retailSlotShop(f0) : f0; byStreet.set(f.street, [...(byStreet.get(f.street) ?? []), f]); }
  const pieces: {front: FrontIntent; facts: FrontFacts; endpoints: [number[], number[]]}[] = [];
  for (const [street, fronts] of byStreet) {
    const ff = facts.fronts.find(x => x.street === street);
    if (!ff) throw Error(`facts.json has no frontage for ${street}; re-run facts`);
    const shares = fronts.map(f => f.share ?? 1 / fronts.length), total = shares.reduce((s, x) => s + x, 0);
    let split = [ff.endpointsRD as [number[], number[]]];
    if (fronts.length > 1) {
      const cut = splitChain(ff, shares.map(s => s / total));
      split = cut.pairs;
      if (cut.inserted.length) {
        facts = structuredClone(facts);
        for (const v of cut.inserted) insertFootprintVertex(facts, v.a, v.b, v.point);
        warnings.push(`${street}: no footprint vertex near ${cut.inserted.length} front split(s); vertex inserted on the frontage`);
      }
    }
    fronts.forEach((front, i) => pieces.push({front, facts: ff, endpoints: split[i]}));
  }
  // The first front seeds the shared footprint/roof conversion.
  const survey = surveyRecipe({attributes: facts.attributes, roofsRD: facts.roofsRD}, facts.surveyFootprintPolygonsRD, pieces[0].endpoints);
  // A photo-measured cornice can sit below 3DBAG's lowest roof point: LoD2.2 draws a steep mansard as wall (De
  // Clercqstraat 2-6), or reads a gable's shoulders / a raised parapet as the shell (nassau-145-152 164843, strip 17.0 m
  // under a 17.9 m shell). The shell then stops at the measured cornice and the roof skirt closes the walls behind it.
  // Before lane p1-lean-faces round 2 only mansard fronts were lowered; any other front measured under its shell threw
  // ("Shell top exceeds observed frontage body"), so no compiling face changes.
  const measuredLow = intent.fronts.map(f => ({f, m: facts.measuredEavesM?.[f.id]})).filter((x): x is {f: typeof x.f; m: number} => x.m !== undefined);
  if (measuredLow.length && round(Math.min(...measuredLow.map(x => x.m))) < survey.shellTopM) {
    const low = round(Math.min(...measuredLow.map(x => x.m))), mansard = measuredLow.some(x => x.f.roofFront === 'mansard' && round(x.m) === low);
    warnings.push(`shell top lowered from ${round(survey.shellTopM)} m (3DBAG) to the measured cornice ${low} m${mansard ? ' under the mansard' : ''}`);
    (survey as {shellTopM: number}).shellTopM = low;
  }
  const anchor = survey.anchorRD, toLocal = (p: number[]): CanalhousePoint => [p[0] - anchor[0], anchor[1] - p[1]];
  const polygons = survey.polygons;
  const house = unobservedHouse(intent.pandId);
  const elevations: CanalhouseElevation[] = [];
  const reports: FitReport['fronts'] = [];
  let mainEaves = Infinity;
  const corner = cornerTowerPlan(pieces, polygons, toLocal, warnings);
  for (const {front, facts: ff, endpoints} of pieces) {
    const [left, right] = endpoints.map(toLocal);
    // Locate both endpoints on one ring and walk forward along the chain.
    let polygonIndex = -1, iLeft = -1, iRight = -1;
    polygons.forEach((p, pi) => {
      const l = p.outer.findIndex(v => Math.hypot(v[0] - left[0], v[1] - left[1]) < 1e-4), r = p.outer.findIndex(v => Math.hypot(v[0] - right[0], v[1] - right[1]) < 1e-4);
      if (l >= 0 && r >= 0) { polygonIndex = pi; iLeft = l; iRight = r; }
    });
    if (polygonIndex < 0) throw Error(`${front.id}: frontage endpoints are not footprint vertices`);
    const ring = polygons[polygonIndex].outer, n = ring.length;
    const pathLength = (from: number, to: number) => { let s = 0; for (let i = from; i !== to; i = (i + 1) % n) s += Math.hypot(ring[(i + 1) % n][0] - ring[i][0], ring[(i + 1) % n][1] - ring[i][1]); return s; };
    const forward = pathLength(iLeft, iRight) <= pathLength(iRight, iLeft);
    const edgeIndex = forward ? iLeft : iRight, endIndex = forward ? iRight : iLeft;
    // The facade x axis starts at ring[edgeIndex]; mirror authored left-to-right layouts when that is the viewer's right.
    const mirrored = !forward;
    const a = ring[edgeIndex], b = ring[endIndex], width = Math.hypot(b[0] - a[0], b[1] - a[1]);
    // Signed offsets of intermediate frontage vertices, using the compiler's outward normal.
    const ringSign = ring.reduce((s, p, i) => { const q = ring[(i + 1) % n]; return s + p[0] * q[1] - q[0] * p[1]; }, 0) > 0 ? 1 : -1;
    const ux = (b[0] - a[0]) / width, uz = (b[1] - a[1]) / width, nx = ringSign * uz, nz = -ringSign * ux;
    let deviation = 0, maxOut = 0, maxIn = 0;
    for (let i = (edgeIndex + 1) % n; i !== endIndex; i = (i + 1) % n) {
      const o = (ring[i][0] - a[0]) * nx + (ring[i][1] - a[1]) * nz;
      deviation = Math.max(deviation, Math.abs(o)); maxOut = Math.max(maxOut, o); maxIn = Math.max(maxIn, -o);
    }
    if (maxOut > 0.5) warnings.push(`${front.id}: frontage vertex ${round(maxOut, 2)} m proud of the chord; facade plane approximated`);
    // Heights from the 3DBAG roof profile inside this piece of frontage.
    const along = ff.topProfile.filter(p => { const pt = [ff.endpointsRD[0][0] + (ff.endpointsRD[1][0] - ff.endpointsRD[0][0]) * p.alongM / ff.widthM, ff.endpointsRD[0][1] + (ff.endpointsRD[1][1] - ff.endpointsRD[0][1]) * p.alongM / ff.widthM];
      const t = ((pt[0] - endpoints[0][0]) * (endpoints[1][0] - endpoints[0][0]) + (pt[1] - endpoints[0][1]) * (endpoints[1][1] - endpoints[0][1])) / ((endpoints[1][0] - endpoints[0][0]) ** 2 + (endpoints[1][1] - endpoints[0][1]) ** 2);
      return t >= 0 && t <= 1; }).map(p => p.heightM).sort((x, y) => x - y);
    if (along.length < 3) throw Error(`${front.id}: no 3DBAG roof profile along this front`);
    // A photo-measured eaves line (block-face strip, `measuredEavesM` in the facts) replaces the 3DBAG 10th percentile:
    // a cornice front hiding a gabled roof reads the roof's low sides as eaves. The wall then rises to it as a crown
    // fill above the lowest roof edge of this front (`bodyEaves`, what the library knows as the elevation's eaves).
    const measuredEaves = facts.measuredEavesM?.[front.id];
    const eaves = measuredEaves !== undefined ? round(measuredEaves) : round(along[Math.floor(along.length * 0.1)]), profileTop = along.at(-1)!;
    // A front roof (blockFace/recipeRoof.ts, a saddle under a gable) can meet the facade below the cornice at its sides: the
    // body eaves drop to its lowest edge there, so the crown fills the facade from that edge up to the outline.
    const frontRoofMin = facts.roofSource?.kind === 'front' ? (() => {
      const [p0, p1] = endpoints, w = Math.hypot(p1[0] - p0[0], p1[1] - p0[1]), nn = ff.outwardNormalRD, nl = Math.hypot(nn[0], nn[1]) || 1;
      let lo = Infinity;
      for (let x = 0.05; x < w - 0.05; x += 0.1) {
        const h = roofHeightAt(facts.roofsRD, [p0[0] + (p1[0] - p0[0]) * x / w - nn[0] / nl * 0.05, p0[1] + (p1[1] - p0[1]) * x / w - nn[1] / nl * 0.05], facts.heights.groundNAP);
        if (h !== null) lo = Math.min(lo, h);
      }
      return Number.isFinite(lo) ? lo : eaves;
    })() : undefined;
    const bodyEaves = frontRoofMin !== undefined ? round(Math.min(eaves, Math.max(frontRoofMin, survey.shellTopM + 0.002))) : measuredEaves !== undefined ? round(Math.min(eaves, Math.max(along[0], survey.shellTopM + 0.002))) : eaves;
    // Gabled crowns rise above the roof meeting line; their top is the higher
    // of the profile peak and a proportion of the width, capped by the ridge.
    const gabled = !['cornice', 'flat'].includes(front.gable);
    // Repeated module: one house design laid out `count` times along this front
    // (19th-century rows, double fronts). Layout is fitted once per module width.
    const count = front.repeat ? (front.repeat.count === 'fit' ? Math.max(1, Math.round(width / 6)) : front.repeat.count) : 1;
    const mw = width / count, alternate = !!front.repeat?.mirrorAlternate;
    // `repeat.mirrored`: the alternating row seen in a mirror, so its last module is the authored one.
    const flipped = (k: number) => alternate && (front.repeat!.mirrored ? (count - 1 - k) % 2 === 0 : k % 2 === 1);
    const place = (k: number, x: number, w = 0) => k * mw + (flipped(k) ? mw - x - w : x);
    // `frieze`: a tall plain attic frieze under the cornice (18th-c. Keizersgracht fronts, often with oculi): 1.6 m, 0.25 m deep.
    // `entablature` (buildingRecipe/entablature.ts): the measured crown band's height replaces the style's.
    const corniceH = front.entablature && front.cornice !== 'none' ? front.entablature.rise : {none: 0, simple: 0.35, bracketed: 0.55, heavy: 0.8, frieze: 1.6}[front.cornice];
    // A tall plain parapet (`parapet`, De Baarsjes): the full storeys end `courses` brick courses under the eaves.
    const parapetM = front.parapet && !gabled ? round(front.parapet.courses * COURSE_M) : null;
    const layout = layoutFront(front, mw, eaves - (gabled ? 0.2 : parapetM ?? corniceH + 0.15), {preWar: isPreWar(facts.heights.builtYear), doorRecess: deviation <= .3 && maxOut + 0.1 <= PREWAR_DOOR.deep && isPreWar(facts.heights.builtYear) && behindFrontInside(polygons[polygonIndex].outer, a, ux, uz, nx, nz, width, PREWAR_DOOR.deep + 0.3)});
    // Open retail bays (retailSlot.ts): each void as deep as the footprint allows behind it, up to the contract's 4 m, sampled
    // over its own span (in every module) from behind the frontage's jogs to its back, as the library's recess check reads it.
    if (front.retailSlot) for (const o of layout.openings) if (o.void) {
      const poly = polygons[polygonIndex], inside = (p: number[]) => pointInRing(p, poly.outer) && !poly.holes.some(h => pointInRing(p, h));
      const from = maxIn + 0.05;
      // A notch behind a jamb narrows the void instead (retailVoidFit); a void whose whole span fits is unchanged.
      const fitV = retailVoidFit(front.retailSlot, o.widthM, (d, tl, tr) => Array.from({length: count}, (_, k) => k).every(k => {
        const left = o.leftM + tl, w = o.widthM - tl - tr;
        const x0 = flipXOf(mirrored, width, place(k, left, w), w), steps = Math.max(2, Math.ceil(w / 0.1));
        for (let i = 0; i <= steps; i++) {
          const x = x0 - RETAIL_VOID.partyClearM + (w + 2 * RETAIL_VOID.partyClearM) * i / steps;
          for (let dd = from; ; dd = Math.min(dd + 0.1, d + 0.1 - maxOut)) { if (!inside([a[0] + ux * x - nx * dd, a[1] + uz * x - nz * dd])) return false; if (dd >= d + 0.1 - maxOut) break; }
        }
        return true;
      }));
      o.recessM = fitV.depthM;
      if (fitV.trimLeftM || fitV.trimRightM) {
        o.leftM = round(o.leftM + fitV.trimLeftM); o.widthM = round(o.widthM - fitV.trimLeftM - fitV.trimRightM);
        warnings.push(`${front.id}: retail ${o.id} narrowed ${fitV.trimLeftM}/${fitV.trimRightM} m (left/right) to fit the footprint at ${fitV.depthM} m`);
      }
    }
    // Wall rosettes on blind axes (rosettes.ts): their windows leave the layout before anything is derived from it.
    const rosetteCut = front.rosettes ? rosettesInPlaceOfWindows(layout.openings, front.rosettes) : null;
    if (rosetteCut) { layout.openings = rosetteCut.openings; warnings.push(...rosetteCut.missing.map(m => `${front.id}: rosette ${m}`)); }
    // A crown on part of the front: [x0, x1] in module metres from the viewer's left (`crownAt` fractions or `crownBays` axes).
    const crownSpan: [number, number] | null = front.crownAt ? [front.crownAt.from * mw, front.crownAt.to * mw]
      : front.crownBays ? [layout.bayEdges[front.crownBays.from], layout.bayEdges[front.crownBays.to + 1]] : null;
    const crownW = crownSpan ? crownSpan[1] - crownSpan[0] : mw;
    const upperStoreyM = layout.storeyHeights.at(-1)!;
    const crownTop = front.gable === 'shouldered' && front.shouldered ? eaves + front.shouldered.shoulder + front.shouldered.rise
      : front.crownRise !== undefined ? eaves + front.crownRise * upperStoreyM
      : gabled ? Math.max(profileTop + 0.3, Math.min(facts.heights.ridgeM + 0.3, eaves + (front.crownHalf ? 2 : 1) * crownW * (front.gable === 'step' ? 1 : 0.9))) : eaves + (front.crownCap && front.crownCap !== 'flat' ? (front.crownCapRise === 'low' ? 0.55 : 1.1) : 0);
    const moduleOpenings = Array.from({length: count}, (_, k) => layout.openings.map(o => ({...o, id: count > 1 ? `${o.id}-m${k}` : o.id, leftM: place(k, o.leftM, o.widthM)}))).flat();
    let lintelBands: NonNullable<CanalhouseElevation['bands']>['value'] = [];
    let fasciaRect: FasciaRect | undefined, signBand: SignBand | undefined;
    warnings.push(...layout.warnings);
    const sashed = !!({...intent.palette, ...(front.palette ?? {})}).sash;
    const flipX = (x: number, w: number) => mirrored ? width - x - w : x;
    const flip = (o: CanalhouseOpening): CanalhouseOpening => ({...o, leftM: flipX(o.leftM, o.widthM)});
    const elevation: CanalhouseElevation = {
      id: front.id, polygonIndex, edgeIndex, ...(endIndex !== (edgeIndex + 1) % n ? {endEdgeIndex: endIndex, frontageToleranceM: surveyed(round(Math.min(.3, deviation + .01)))} : {}),
      ...(deviation > .3 ? {frontagePlan: surveyed({maxInsetM: round(Math.min(1, Math.max(maxIn, .01) + .02)), maxOutsetM: round(Math.min(.5, maxOut + .02))})} : {}),
      openings: seen(moduleOpenings.map(flip).map(o => (sashed && o.kind === 'window' && /^s\d+-b\d/.test(o.id) ? {...o, barSurface: 'joinery' as const} : o))
        // `glassTone`: the front's windows (not shop glass or doors) take the photo's pane colour as a measured tint.
        .map(o => front.glassTone && o.kind === 'window' && /^s\d+-b\d/.test(o.id) && !o.paneTint ? {...o, paneTint: front.glassTone.colour.toLowerCase()} : o).map(o => pieces.length > 1 ? {...o, id: `${front.id}-${o.id}`} : o)),
      ...(front.palette ? {palette: seen(paletteFor(intent, front))} : {}),
    };
    // Relieving arches over arched heads: a brick-on-edge ring (band brick or stone dressing).
    const headRing = front.windowHead ? front.windowHead.archRing : undefined;
    const ringSurface = front.windowHead ? (headRing && front.windowHead.kind !== 'flat' ? ({stone: 'stone', band: 'accent', frame: 'trim', wall: 'wall'} as const)[headRing.colour] : null)
      : front.archRings === 'none' ? null : front.archRings === 'stone' ? 'stone' as const : front.archRings === 'band' || (front.palette?.band ?? intent.palette.band) ? 'accent' as const : 'stone' as const;
    const ringM = front.windowHead ? round((headRing?.widthCourses ?? 3) * COURSE_M + 0.005) : 0.13;
    const onHeadStorey = (id: string) => { const m = /(?:^|-)s(\d+)-b\d+(?:-m\d+)?$/.exec(id), s = m ? Number(m[1]) : -1; return !!m && (front.windowHead?.storeys ? front.windowHead.storeys.includes(s) : s > 0); };
    // Relieving arch over a square head: springs 4 cm above the frame (`archRing.springGap`). Round A (2026-12-02, Fable
    // critique 5; Van Mierisstraat 24-30, Lennepkade 19-43): a shallow segmental ring as wide as the opening, 3 cm past
    // each jamb, rise RELIEVING_ARCH.rise x its span, drawn smooth (the 0.25-rise ring 6 cm out read as a stepped hat).
    // `archRing.shape: round`: a semicircle, rise half the span, 6 cm out as before.
    // A filled tympanum (dark/band) keeps the old taller ring, 6 cm out, rise 0.25 x span: nassau-145-152 160273's arched
    // top storey read flat under the shallow ring (Round A blocking check); the archTone settle drops a tympanum that
    // reads as the wall, so the shallow ring is what a plain relieving arch draws.
    const roundRing = headRing?.shape === 'round', tallRing = !roundRing && !!front.windowHead?.tympanum;
    const outM = roundRing || tallRing ? 0.06 : RELIEVING_ARCH.outM;
    const relievingRise = (span: number) => roundRing ? Math.floor(span / 2 * 1000) / 1000 : round(span * (tallRing ? 0.25 : RELIEVING_ARCH.rise));
    const relieving = (o: CanalhouseOpening) => { const span = o.widthM + 2 * outM, rise = relievingRise(span); return {left: o.leftM - outM, top: o.bottomM + o.heightM + (headRing?.springGap ?? 0.04) + rise, w: span, rise}; };
    const ringSegments = front.windowHead?.kind === 'relieving' && !roundRing && !tallRing ? RELIEVING_ARCH.segments : undefined;
    const archOf = (o: CanalhouseOpening) => front.windowHead?.kind === 'relieving' ? relieving(o) : {left: o.leftM, top: o.bottomM + o.heightM, w: o.widthM, rise: o.headRiseM!};
    const ringedOpenings = () => elevation.openings.value.filter(o => !o.id.includes('shop') && !o.id.startsWith('retail-fan-') && (front.windowHead?.kind === 'relieving' ? o.kind === 'window' && onHeadStorey(o.id) : o.head === 'segmental' && !!o.headRiseM && !(front.doorArch && o.id === 'door')));
    // `style: springers` draws no ring (the springer blocks are dressings, below). A `doorArch` portiek is laid in the wall brick: no ring.
    if (ringSurface && headRing?.style !== 'none' && headRing?.style !== 'springers') {
      const ringed = ringedOpenings();
      const rings = ringed.flatMap(o => {
        const a = archOf(o);
        // Blocks: nine equal voussoir spans, the even ones in stone (five blocks, the middle one at the crown).
        if (headRing?.style === 'blocks') return [0, 2, 4, 6, 8].map(k => ({id: `arch-${o.id}-${k}`, profile: archRing(a.left, a.top, a.w, a.rise, ringM, k / 9, (k + 1) / 9), depthM: 0.03, fill: ringSurface}));
        return [{id: `arch-${o.id}`, profile: archRing(a.left, a.top, a.w, a.rise, ringM, 0, 1, ringSegments), depthM: 0.03, fill: ringSurface}];
      });
      if (rings.length) elevation.ornaments = seen(rings);
    }
    // `doorLeaf.arch`: a segmental ring over the door's fanlight (or the door), in the window heads' ring, else band or stone.
    if (front.doorLeaf?.arch) {
      const surf = ringSurface ?? ((front.palette?.band ?? intent.palette.band) ? 'accent' as const : 'stone' as const);
      const ops = elevation.openings.value, fan = ops.filter(o => /(?:^|-)door-transom(?:-m\d+)?$/.test(o.id));
      const over = fan.length ? fan : ops.filter(o => /(?:^|-)door(?:-m\d+)?$/.test(o.id) || /(?:^|-)door-glass(?:-m\d+)?$/.test(o.id)).filter((o, _, a) => !a.some(b => b !== o && Math.abs(b.leftM - o.leftM) < 0.01 && b.bottomM > o.bottomM));
      const doorRings = over.map(o => { const span = o.widthM + 0.12, a = {left: o.leftM - 0.06, top: o.bottomM + o.heightM + 0.04 + round(span * DOOR_LEAF.archRise), w: span, rise: round(span * DOOR_LEAF.archRise)}; return {id: `arch-${o.id}`, profile: archRing(a.left, a.top, a.w, a.rise, ringM), depthM: 0.03, fill: surf}; });
      if (doorRings.length) elevation.ornaments = seen([...(elevation.ornaments?.value ?? []), ...doorRings]);
    }
    // Tympanum (`windowHead.tympanum`): the glass stops square at the springing line and the arch segment over it is a fill.
    const headTop = new Map<string, number>();
    if (front.windowHead?.tympanum && (front.windowHead.kind === 'segmental' || front.windowHead.kind === 'round')) {
      const fill = front.windowHead.tympanum === 'band' || front.windowHead.tympanum === 'dark' ? 'accent' as const : 'stone' as const, tymp: CanalhouseOrnament[] = [];
      elevation.openings.value = elevation.openings.value.map(o => {
        if (o.kind !== 'window' || o.head !== 'segmental' || !o.headRiseM || o.id.includes('shop') || !onHeadStorey(o.id)) return o;
        const top = o.bottomM + o.heightM, rise = o.headRiseM;
        headTop.set(o.id, top);
        tymp.push({id: `tympanum-${o.id}`, profile: archSegment(o.leftM, top, o.widthM, rise), depthM: 0.02, fill});
        const {head: _h, headRiseM: _r, headSegments: _s, ...square} = o;
        return {...square, heightM: round(o.heightM - rise)};
      });
      if (tymp.length) elevation.ornaments = seen([...(elevation.ornaments?.value ?? []), ...tymp]);
    }
    // Dark tympanum under a relieving arch (`tympanum: dark`): the arch field over the square head, in the shadowed wall brick.
    if ((front.windowHead?.tympanum === 'dark' || front.windowHead?.tympanum === 'band') && front.windowHead.kind === 'relieving') {
      const tymp: CanalhouseOrnament[] = ringedOpenings().map(o => { const a = relieving(o); return {id: `tympanum-${o.id}`, profile: archSegment(a.left, a.top, a.w, a.rise), depthM: 0.02, fill: (front.windowHead?.tympanum === 'dark' && (front.palette?.band ?? intent.palette.band) ? 'shade' : 'accent') as 'shade' | 'accent'}; });
      if (tymp.length) elevation.ornaments = seen([...(elevation.ornaments?.value ?? []), ...tymp]);
    }
    // Bay windows, balcony guards and masonry courses (street-house features).
    const idFor = (k: number, base: string) => `${pieces.length > 1 ? `${front.id}-` : ''}${base}${count > 1 ? `-m${k}` : ''}`;
    if (layout.glazedBays.length) elevation.glazedBays = seen(Array.from({length: count}, (_, k) => layout.glazedBays.map(g => ({...g, id: idFor(k, g.id), leftM: round(flipX(place(k, g.leftM!, g.widthM), g.widthM))}))).flat());
    // Timber balconies on brackets are built after the library (oudWest.ts); the library keeps only the French windows.
    // `styleStoreys` keeps the library guard on the other balcony storeys.
    const timberAt = (s: number) => PLATFORM_BALCONY_STYLES.includes(front.balconies?.style as string) && (front.balconies!.styleStoreys ?? front.balconies!.storeys).includes(s);
    const timberBalconies = layout.balconies.some(b => timberAt(b.storey)) ? timberBalconyRuns(front, {...layout, balconies: layout.balconies.filter(b => timberAt(b.storey))}, elevation.openings.value, pieces.length > 1 ? `${front.id}-` : '', width, warnings) : undefined;
    const guarded = timberBalconies ? layout.balconies.filter(b => !timberAt(b.storey)) : layout.balconies;
    // Stacked balconettes (`style: slab-hood`, De Baarsjes): the library's projecting balcony at the measured slab and depth,
    // and a hood slab over each top-storey door (built after the library, amsterdamSchool.ts).
    const slabHood = front.balconies?.style === 'slab-hood', balconyHoods: NonNullable<FitReport['fronts'][number]['balconyHoods']> = [];
    if (guarded.length) {
      const projecting = !!front.balconies?.projecting, bb = DE_BAARSJES;
      elevation.balconies = seen(Array.from({length: count}, (_, k) => guarded.map(b => {
        const opening = moduleOpenings.find(o => o.id === `${count > 1 ? '' : ''}s${b.storey}-b${b.bay}${count > 1 ? `-m${k}` : ''}`)!;
        if (slabHood) return {id: idFor(k, `rail-s${b.storey}-b${b.bay}`), openingId: pieces.length > 1 ? `${front.id}-${opening.id}` : opening.id, heightM: 0.9, depthM: bb.balconyDepthM, barWidthM: 0.02, posts: 7, projection: {widthM: round(opening.widthM + 2 * bb.balconySideM), slabThicknessM: bb.balconySlabM, pierWidthM: 0.04}};
        return {id: idFor(k, `rail-s${b.storey}-b${b.bay}`), openingId: pieces.length > 1 ? `${front.id}-${opening.id}` : opening.id, heightM: 0.9, depthM: projecting ? 0.6 : 0.12, barWidthM: 0.02, posts: projecting ? 9 : 7, ...(projecting ? {projection: {widthM: round(opening.widthM + 0.5), slabThicknessM: 0.12, pierWidthM: 0.06}} : {})};
      })).flat());
      if (slabHood) {
        const top = Math.max(...guarded.map(g => g.storey)), bays = new Set(guarded.filter(g => g.storey === top).map(g => g.bay));
        for (const o of elevation.openings.value) {
          const m = /(?:^|-)s(\d+)-b(\d+)(?:-m\d+)?$/.exec(o.id);
          if (!m || Number(m[1]) !== top || !bays.has(Number(m[2]))) continue;
          const l = Math.max(0.01, o.leftM - bb.balconySideM), r = Math.min(width - 0.01, o.leftM + o.widthM + bb.balconySideM);
          balconyHoods.push({leftM: round(l), widthM: round(r - l), bottomM: round(o.bottomM + o.heightM + 0.04), heightM: bb.balconyHoodM, projectM: bb.balconyHoodDepthM});
        }
      }
    }
    const bandBrick = !!(front.palette?.band ?? intent.palette.band);
    if (front.bands === 'courses' && layout.school) lintelBands = brickCourses(front, layout, width, flipX);
    else if (front.bands === 'painted') lintelBands = paintedBands(front, layout, elevation.openings.value, width, flipX);
    else if (front.bands && front.bands !== 'none') {
      const bottoms: number[] = []; let acc = layout.groundBase;
      for (const h of layout.storeyHeights.slice(layout.groundBase > 0 ? 1 : 0)) { bottoms.push(acc); acc += h; }
      const courses: NonNullable<CanalhouseElevation['bands']>['value'] = [];
      if (front.bands === 'speklagen' && front.speklagen) {
        // Stone courses through the brick at a fixed spacing (17th-c. speklagen), from the plinth to under the cornice.
        const pitch = front.speklagen.spacing * COURSE_M, bandH = round((front.speklagen.courses ?? 2) * COURSE_M), top = eaves - corniceH - 0.1;
        for (let k = 1, y0 = layout.groundBase > 0 ? layout.groundBase : 0.3; y0 + k * pitch + bandH < top; k++)
          courses.push({id: `spek-${k}`, leftM: 0, bottomM: round(y0 + k * pitch), widthM: Math.floor(width * 1000) / 1000, heightM: bandH, depthM: 0.02, surface: bandBrick ? 'accent' : 'stone'});
      }
      bottoms.forEach((bottom, s) => {
        if (s === 0 || front.bands === 'speklagen') return;
        if (front.bands === 'storey' || front.bands === 'both') courses.push({id: `course-s${s}`, leftM: 0, bottomM: round(bottom - 0.06), widthM: Math.floor(width * 1000) / 1000, heightM: 0.12, depthM: front.palette?.brick ? COURSE_OVER_FACING_M : 0.04, surface: 'stone'});
        // With a band brick in the palette, lintel courses are stripes of that brick (two-colour banding), not stone.
        if (front.bands === 'lintel' || front.bands === 'both') courses.push(bandBrick
          ? {id: `lintel-s${s}`, leftM: 0, bottomM: round(bottom + layout.storeyHeights[s + (layout.groundBase > 0 ? 1 : 0)] * 0.8), widthM: Math.floor(width * 1000) / 1000, heightM: 0.26, depthM: 0.02, surface: 'accent'}
          : {id: `lintel-s${s}`, leftM: 0, bottomM: round(bottom + layout.storeyHeights[s + (layout.groundBase > 0 ? 1 : 0)] * 0.84), widthM: Math.floor(width * 1000) / 1000, heightM: 0.1, depthM: 0.035, surface: 'stone'});
      });
      lintelBands = courses;
    }
    if (corniceH > 0 && front.entablature) elevation.cornice = seen(entablatureCornice(front.entablature, eaves, width, front.cornice === 'heavy'));
    else if (corniceH > 0) elevation.cornice = seen({bottomM: round(eaves - corniceH), heightM: corniceH, depthM: front.cornice === 'frieze' ? 0.25 : round(corniceH * 0.5), brackets: front.cornice === 'bracketed' ? Math.max(2, Math.round(width / 1.6)) : 0});
    // The parapet's thin coping, drawn as a shallow cornice slab on the wall top (cornice colour).
    else if (parapetM !== null && front.parapet!.coping) elevation.cornice = seen({bottomM: round(eaves - DE_BAARSJES.copingM), heightM: DE_BAARSJES.copingM, depthM: DE_BAARSJES.copingDepthM, brackets: 0});
    // Non-straight frontages need an explicit wall top (the library only reads
    // roof edges lying on the chord); a flat crown at the eaves supplies it.
    let rawProfile = crownProfile(front, crownW, eaves, crownTop, !!crownSpan);
    if (rawProfile && front.crownFinial) {
      // A finial block on the flat top: widen the longest top-level segment into a small plinth + block.
      const topY = Math.max(...rawProfile.map(p => p[1])), at = rawProfile.findIndex((p, i) => i + 1 < rawProfile!.length && p[1] >= topY - 1e-6 && rawProfile![i + 1][1] >= topY - 1e-6 && rawProfile![i + 1][0] - p[0] > 0.3);
      if (at < 0) warnings.push(`${front.id}: crownFinial needs a flat top segment; none on this crown`);
      else {
        const [a, b] = [rawProfile[at], rawProfile[at + 1]], cx = (a[0] + b[0]) / 2, half = Math.min(0.28, (b[0] - a[0]) * 0.3), fh = 0.4;
        rawProfile = [...rawProfile.slice(0, at + 1), [cx - half, topY], [cx - half, topY + fh], [cx + half, topY + fh], [cx + half, topY], ...rawProfile.slice(at + 1)];
      }
    }
    // A partial crown stands between two stretches of plain eaves line.
    let moduleProfile = rawProfile && crownSpan ? [...(crownSpan[0] > 0.01 ? [[0, eaves] as CanalhousePoint] : []), ...rawProfile.map(([x, y]) => [x + crownSpan[0], y] as CanalhousePoint), ...(crownSpan[1] < mw - 0.01 ? [[mw, eaves] as CanalhousePoint] : [])] : rawProfile;
    // Several gables on one front (`crownGroups`): one crown per bay group, eaves line between them.
    const groupCrowns = front.crownGroups ? front.crownGroups.map(c => {
      const span: [number, number] = [layout.bayEdges[c.from], layout.bayEdges[c.to + 1]], w = span[1] - span[0];
      const top = front.gable === 'shouldered' && front.shouldered ? eaves + front.shouldered.shoulder + front.shouldered.rise : front.crownRise !== undefined ? eaves + front.crownRise * upperStoreyM : gabled ? Math.max(profileTop + 0.3, Math.min(facts.heights.ridgeM + 0.3, eaves + w * (front.gable === 'step' ? 1 : 0.9))) : crownTop;
      return {span, top, profile: crownProfile(front, w, eaves, top, true)?.map(([x, y]) => [x + span[0], y] as CanalhousePoint) ?? null};
    }) : null;
    if (groupCrowns) {
      const pts: CanalhousePoint[] = [];
      for (const g of groupCrowns) { if (!g.profile) continue; if (!pts.length && g.span[0] > 0.01) pts.push([0, eaves]); pts.push(...g.profile); }
      if (pts.length && pts.at(-1)![0] < mw - 0.01) pts.push([mw, eaves]);
      moduleProfile = pts.length ? pts : null;
    }
    // A tower over some bays: the front wall rises `tower.rise` storeys there (its 3D body and cap: compile.ts addTowers).
    let towerSpan: [number, number] | null = null, towerTop = 0;
    // A corner tower (`tower.corner` on this pand) rises over the corner end of both fronts that meet there, to one top.
    const cornerEnd = corner?.fronts.get(front.id);
    const towerAt: {span: [number, number]; rise: number} | null = cornerEnd ? {span: cornerEnd.end === 'right' ? [round(mw - cornerEnd.spanM), mw] : [0, cornerEnd.spanM], rise: corner!.rise}
      : front.tower?.bays ? {span: [layout.bayEdges[front.tower.bays.from], layout.bayEdges[front.tower.bays.to + 1]], rise: front.tower.rise} : null;
    if (towerAt) {
      const span = towerAt.span, top = cornerEnd ? (corner!.topM ??= round(eaves + towerAt.rise * upperStoreyM)) : round(eaves + towerAt.rise * upperStoreyM);
      if (moduleProfile && moduleProfile.some(([x, y]) => y > eaves + 1e-6 && x > span[0] - 0.05 && x < span[1] + 0.05)) warnings.push(`${front.id}: tower overlaps a crown; tower skipped`);
      else {
        towerSpan = span; towerTop = top;
        const base = moduleProfile ?? [[0, eaves], [mw, eaves]] as CanalhousePoint[];
        moduleProfile = [...base.filter(p => p[0] <= span[0] + 1e-6), [span[0], eaves], [span[0], top], [span[1], top], [span[1], eaves], ...base.filter(p => p[0] >= span[1] - 1e-6)];
        if (moduleProfile[0][0] > 0.01) moduleProfile.unshift([0, eaves]);
        if (moduleProfile.at(-1)![0] < mw - 0.01) moduleProfile.push([mw, eaves]);
      }
    }
    // More towers over bays (`towers`, lane H7 round 2: the Nassaukade corner's two stone towers on the cornice): each rises
    // like `tower` (the front wall's profile, one light, compile.ts addTowers body and cap); `finish: stone` faces it in stone.
    const extraTowers: {span: [number, number]; top: number; t: NonNullable<FrontIntent['towers']>[number]}[] = [];
    for (const t of front.towers ?? []) {
      const span: [number, number] = [layout.bayEdges[t.bays.from], layout.bayEdges[t.bays.to + 1]], top = round(eaves + t.rise * upperStoreyM);
      if ((moduleProfile && moduleProfile.some(([x, y]) => y > eaves + 1e-6 && x > span[0] - 0.05 && x < span[1] + 0.05)) || (towerSpan && span[0] < towerSpan[1] + 0.05 && span[1] > towerSpan[0] - 0.05)) { warnings.push(`${front.id}: tower over bays ${t.bays.from}-${t.bays.to} overlaps a crown or tower; skipped`); continue; }
      const base = moduleProfile ?? [[0, eaves], [mw, eaves]] as CanalhousePoint[];
      moduleProfile = [...base.filter(p => p[0] <= span[0] + 1e-6), [span[0], eaves], [span[0], top], [span[1], top], [span[1], eaves], ...base.filter(p => p[0] >= span[1] - 1e-6)];
      if (moduleProfile[0][0] > 0.01) moduleProfile.unshift([0, eaves]);
      if (moduleProfile.at(-1)![0] < mw - 0.01) moduleProfile.push([mw, eaves]);
      extraTowers.push({span, top, t});
    }
    const profile = moduleProfile ? Array.from({length: count}, (_, k) => moduleProfile!.map(([x, y]) => [place(k, x), y] as CanalhousePoint)).flat() : [[0, eaves], [width, eaves]] as CanalhousePoint[];
    // Stone ornament of a historic front (wings, ears, cartouche, finial on gables; a gablet/crest on a cornice front).
    if (front.gableOrnament) {
      const crowns = groupCrowns ? groupCrowns.filter(g => g.profile).map((g, i) => ({profile: g.profile!, tag: `c${i}-`}))
        : rawProfile ? [{profile: (crownSpan ? rawProfile.map(([x, y]) => [x + crownSpan[0], y] as CanalhousePoint) : rawProfile), tag: ''}]
        : [{profile: [[0, eaves], [mw, eaves]] as CanalhousePoint[], tag: ''}];
      const pieces2: CanalhouseOrnament[] = [];
      for (let m = 0; m < count; m++) for (const c of crowns) {
        const made = gableOrnaments({ornament: front.gableOrnament, profile: c.profile, eavesM: eaves, widthM: mw, idPrefix: `${pieces.length > 1 ? front.id + '-' : ''}${c.tag}${count > 1 ? `m${m}-` : ''}`});
        if (m === 0) warnings.push(...made.warnings.map(w => `${front.id}: ${w}`));
        for (const o of made.ornaments) pieces2.push({...o, profile: o.profile.map(([x, y]) => [clamp(round(mirrored ? width - place(m, x) : place(m, x), 4), 0, Math.floor(width * 1e4) / 1e4), y] as CanalhousePoint)});
      }
      if (pieces2.length) elevation.ornaments = seen([...(elevation.ornaments?.value ?? []), ...pieces2]);
    }
    if (rosetteCut?.discs.length) {
      const made: CanalhouseOrnament[] = [];
      for (let m = 0; m < count; m++) for (const d of rosetteCut.discs) for (const o of rosetteOrnaments(d, `${pieces.length > 1 ? front.id + '-' : ''}${count > 1 ? `m${m}-` : ''}`))
        made.push({...o, profile: o.profile.map(([x, y]) => [round(mirrored ? width - place(m, x) : place(m, x), 4), y] as CanalhousePoint)});
      elevation.ornaments = seen([...(elevation.ornaments?.value ?? []), ...made]);
    }
    if (towerSpan && front.tower?.lights === 'per-axis' && front.tower.bays) {
      // One light per spanned axis on the body's axis centres, the top-storey windows' width (a wall dormer over two axes).
      const tb = front.tower.bays, topWins = layout.openings.filter(o => o.kind === 'window' && new RegExp(`^s${front.storeys - 1}-b\\d+[ab]?$`).test(o.id));
      const ww = topWins.length ? Math.min(...topWins.map(o => o.widthM)) : clamp((towerSpan[1] - towerSpan[0]) / (tb.to - tb.from + 1) * 0.5, 0.45, 1.2);
      const wh = round(upperStoreyM * (front.tower.lightRise ?? 0.5)), sill = round(eaves + upperStoreyM * (front.tower.lightSill ?? 0.3));
      if (sill + wh <= towerTop - 0.2) for (let m = 0; m < count; m++) for (let a = tb.from; a <= tb.to; a++)
        elevation.openings.value.push({id: `${pieces.length > 1 ? front.id + '-' : ''}tower-a${a}${count > 1 ? `-m${m}` : ''}`, kind: 'window', leftM: round(flipX(place(m, layout.axisCentres[a] - ww / 2, ww), ww)), bottomM: sill, widthM: round(ww), heightM: wh, trimWidthM: 0.06, ...WINDOW_BARS[front.windows === 'shop' ? 'sash' : front.windows], frameSurface: 'trim', barSurface: 'trim'});
      else warnings.push(`${front.id}: tower lights (${sill}+${wh} m) do not fit under the tower top ${towerTop} m`);
    } else if (towerSpan) {
      // One light per storey of rise, centred in the tower.
      const tw = towerSpan[1] - towerSpan[0], ww = clamp(tw * 0.38, 0.45, 1.0), wh = clamp(upperStoreyM * 0.5, 0.6, 1.6), cx = (towerSpan[0] + towerSpan[1]) / 2;
      for (let m = 0; m < count; m++) for (let r = 0; eaves + r * upperStoreyM + 0.3 * upperStoreyM + wh <= towerTop - 0.25; r++)
        elevation.openings.value.push({id: `${pieces.length > 1 ? front.id + '-' : ''}tower-${r}${count > 1 ? `-m${m}` : ''}`, kind: 'window', leftM: round(flipX(place(m, cx - ww / 2, ww), ww)), bottomM: round(eaves + r * upperStoreyM + 0.3 * upperStoreyM), widthM: round(ww), heightM: round(wh), trimWidthM: 0.06, ...WINDOW_BARS[front.windows === 'shop' ? 'sash' : front.windows], frameSurface: 'trim', barSurface: 'trim'});
    }
    const towerFacings: NonNullable<CanalhouseElevation['bands']>['value'] = [];
    for (const [k, x] of extraTowers.entries()) {
      // One light centred in the tower per storey of rise (as `tower`); `lightRise`/`lightSill` size it (default 0.5 / 0.3).
      const tw = x.span[1] - x.span[0], ww = clamp(tw * 0.38, 0.45, 1.0), wh = round(upperStoreyM * (x.t.lightRise ?? 0.5)), cx = (x.span[0] + x.span[1]) / 2, sill = x.t.lightSill ?? 0.3;
      for (let m = 0; m < count; m++) for (let r = 0; eaves + (r + sill) * upperStoreyM + wh <= x.top - 0.25; r++)
        elevation.openings.value.push({id: `${pieces.length > 1 ? front.id + '-' : ''}towers${k}-${r}${count > 1 ? `-m${m}` : ''}`, kind: 'window', leftM: round(flipX(place(m, cx - ww / 2, ww), ww)), bottomM: round(eaves + (r + sill) * upperStoreyM), widthM: round(ww), heightM: wh, trimWidthM: TOWER_LIGHT_TRIM_M, ...WINDOW_BARS[front.windows === 'shop' ? 'sash' : front.windows], frameSurface: 'trim', barSurface: 'trim'});
      // Stone facing: piers either side of the lights and panels below, between and above them, never over a light, and
      // TOWER_FACING_DEPTH_M proud of the wall (a facing a few cm off the brick z-fights at distance: glb audit zfight-tight).
      if (x.t.finish === 'stone') {
        const lights: [number, number][] = [];
        const t = TOWER_LIGHT_TRIM_M;
        for (let r = 0; eaves + (r + sill) * upperStoreyM + wh <= x.top - 0.25; r++) lights.push([eaves + (r + sill) * upperStoreyM - t, eaves + (r + sill) * upperStoreyM + wh + t]);
        const top = x.top - 0.02, l0 = x.span[0] + TOWER_EDGE_TRIM_M, l1 = cx - ww / 2 - t, r0 = cx + ww / 2 + t, r1 = x.span[1] - TOWER_EDGE_TRIM_M;
        const parts: [string, number, number, number, number][] = [['l', l0, l1, eaves, top], ['r', r0, r1, eaves, top]];
        let y = eaves;
        for (const [j, [below, above]] of lights.entries()) { parts.push([`p${j}`, l1, r0, y, below]); y = above; }
        parts.push([`p${lights.length}`, l1, r0, y, top]);
        for (let m = 0; m < count; m++) for (const [id, a, b, lo, hi] of parts) if (b - a > 0.02 && hi - lo > 0.02)
          towerFacings.push({id: `${pieces.length > 1 ? front.id + '-' : ''}towers${k}-facing-${id}${count > 1 ? `-m${m}` : ''}`, leftM: round(flipX(place(m, a, b - a), b - a)), bottomM: round(lo), widthM: round(b - a), heightM: round(hi - lo), depthM: TOWER_FACING_DEPTH_M, surface: 'stone'});
      }
    }
    if (groupCrowns) {
      // Gable lights per crown, side by side (or stacked up a neck), centred on each crown.
      const attic = front.atticWindows ?? 0;
      for (const g of groupCrowns) {
        const rise = g.top - eaves, cw = g.span[1] - g.span[0];
        if (!g.profile || attic < 1 || rise <= 1.2) continue;
        const w = clamp(cw * 0.2, 0.5, 0.9), h = clamp(rise * 0.4, 0.6, 1.4), gap = w * 0.5, total = attic * w + (attic - 1) * gap, centre = (g.span[0] + g.span[1]) / 2;
        const lights = fitGableLights(g.profile, Array.from({length: attic}, (_, k) => ({left: centre - total / 2 + k * (w + gap), width: w, bottom: eaves + 0.25, height: h})), warnings, front.id);
        for (let m = 0; m < count; m++) lights.forEach((l, k) => elevation.openings.value.push({id: `${pieces.length > 1 ? front.id + '-' : ''}attic-${groupCrowns.indexOf(g)}-${k}${count > 1 ? `-m${m}` : ''}`, kind: 'window', leftM: flipX(place(m, l.left, l.width), l.width), bottomM: l.bottom, widthM: l.width, heightM: l.height, trimWidthM: 0.06, ...barsThatFit(WINDOW_BARS[front.windows === 'shop' ? 'sash' : front.windows], l.width, l.height, 0.06), frameSurface: 'trim', barSurface: 'trim'}));
      }
    }
    if (profile) {
      // Plumb sides (a shouldered gable, a half crown's party edge) are two vertices at one x: a mirrored outline is read
      // right to left first so the stable sort keeps each riser's foot before its head.
      // A riser's two vertices can differ by an ulp once a crown on part of the front is offset (Van Breestraat 129,
      // Museumkwartier #159: 3.5980496799642876 vs 3.598049679964287 put the head before the foot and cut a V into a
      // step gable's top), so x within 1e-9 counts as equal, the stable sort keeps the outline's own order and the riser takes one x.
      const plumb = front.gable === 'shouldered' || !!front.crownHalf;
      elevation.crown = seen({profile: (plumb && mirrored ? [...profile].reverse() : profile).map(([x, y]) => [Math.min(width, Math.max(0, mirrored ? width - x : x)), Math.max(eaves, y)] as CanalhousePoint).sort((p, q) => Math.abs(p[0] - q[0]) < 1e-9 ? 0 : p[0] - q[0]).map((p, i, a) => i > 0 && p[0] < a[i - 1][0] ? [a[i - 1][0], p[1]] as CanalhousePoint : p), depthM: 0.18, trimWidthM: front.renderedGable || front.crownEdge === 'none' ? 0 : 0.08, surface: 'wall'});
      // `renderedGable.bargeboard`: painted boards inside each raking edge of the crown, in the trim colour (bargeboards.ts);
      // they replace the crown's trim edge boxes (a frame-class box past the gable end is judged an opening outside its wall).
      if (front.renderedGable) { const boards = bargeboardOrnaments(elevation.crown.value.profile, eaves, front.renderedGable.bargeboard, width); if (boards.length) elevation.ornaments = elevation.ornaments ? {...elevation.ornaments, value: [...elevation.ornaments.value, ...boards]} : seen(boards); }
      // A measured entablature under a neck/bell cap: a stone frieze and cap (the crown head clipped above the frieze
      // foot) and a cornice ledge projecting past the neck. One crown per front only.
      const k = front.crownCapCornice;
      if (k && rawProfile && ['neck', 'raised-neck', 'bell'].includes(front.gable)) {
        if (groupCrowns || count > 1) warnings.push(`${front.id}: crownCapCornice is drawn on a single crown only; skipped`);
        else {
          const capBase = crownTop - capRiseOf(front, crownTop - eaves, crownW), neck = crownW * neckShare(front), project = k.projection * neck, ledge = k.ledge * neck;
          const local = (crownSpan?.[0] ?? 0) + (crownW - neck) / 2 - project, w = neck + 2 * project;
          const ledgeBottom = round(capBase - ledge), faceBottom = round(ledgeBottom - (k.frieze ?? 0) * neck);
          const shoulderTop = Math.max(...rawProfile.filter(([x]) => x < (crownW - neck) / 2 - 1e-6).map(([, y]) => y), eaves);
          if (faceBottom <= shoulderTop + 0.05) warnings.push(`${front.id}: crownCapCornice reaches below the neck (${faceBottom} m vs shoulder ${round(shoulderTop)} m); skipped`);
          else elevation.crown.value = {...elevation.crown.value, capFacing: {bottomM: faceBottom, depthM: 0.05, surface: 'stone'}, capCornice: {leftM: round(clamp(flipX(place(0, local, w), w), 0, width - w)), widthM: round(w), bottomM: ledgeBottom, heightM: round(ledge), depthM: round(clamp(project, 0.06, 0.3)), surface: 'stone'}};
        }
      }
      // Attic windows inside the crown.
      const attic = front.atticWindows ?? 0, rise = crownTop - eaves;
      if (attic > 0 && rise > 1.2 && !groupCrowns) {
        // `atticSize` (belt GG-West): span x rise (+ sill); `atticLight` (Nieuwmarkt): the measured light width and sill; absent: the stock 0.5-0.9 m.
        const size = front.atticSize, w = size ? size.span : front.atticLight ? front.atticLight.light : front.atticWindowWidth ?? clamp((crownSpan ? crownW * 0.2 : mw * 0.14), 0.5, 0.9), h = size ? size.rise : clamp(rise * 0.4, 0.6, 1.4), gap = w * 0.5, total = attic * w + (attic - 1) * gap;
        // Gable lights follow a partial crown: on its bay axes when there is one light per bay, else centred on it.
        const onAxes = front.crownBays && front.crownBays.to - front.crownBays.from + 1 === attic ? layout.axisCentres.slice(front.crownBays.from, front.crownBays.to + 1) : null;
        // A half crown (crownHalves.ts, one gable over the party wall) has its apex on the party edge: its lights stand on
        // that side, under the outline (Round A 8, mieris-14-22: a neck light centred on the half crown's shoulder escaped it).
        const hs = crownSpan ?? [0, mw], crownCentre = front.crownHalf === 'left' ? hs[1] - w / 2 - 0.15 : front.crownHalf === 'right' ? hs[0] + w / 2 + 0.15 : (hs[0] + hs[1]) / 2;
        const round = front.atticShape === 'round', od = clamp(Math.min(crownW * 0.22, rise * 0.28), 0.5, 0.95);
        const atticLeft = (k: number) => onAxes ? onAxes[k] - w / 2 : stack ? (crownSpan || front.crownHalf ? crownCentre - w / 2 : (mw - w) / 2) : crownSpan || front.crownHalf ? crownCentre - total / 2 + k * (w + gap) : (mw - total) / 2 + k * (w + gap);
        // Neck gables stack their attic lights up the neck; other crowns set them side by side.
        const stack = front.gable === 'neck' || front.gable === 'raised-neck', hh = stack && !size ? Math.min(h, (rise - 0.8) / attic - 0.3) : h, sill = size?.sill ?? 0.25;
        if (round) for (let m = 0; m < count; m++) for (let k = 0; k < attic; k++) elevation.openings.value.push({id: `${pieces.length > 1 ? front.id + "-" : ""}attic-${k}${count > 1 ? `-m${m}` : ''}`, kind: 'window', head: 'oval', leftM: flipX(place(m, (onAxes ? onAxes[k] : crownCentre) - od / 2, od), od), bottomM: eaves + Math.min(rise - od - 0.3, rise * 0.3), widthM: od, heightM: od, trimWidthM: 0.06, frameSurface: 'trim', barSurface: 'trim'});
        else {
          // Side-by-side lights that would escape a narrow crown (three lights in a gable) shrink until they fit under it.
          const planned = Array.from({length: attic}, (_, k) => ({left: atticLeft(k), width: w, bottom: eaves + (size ? sill : front.atticLight && !stack ? front.atticLight.sill : 0.25) + (stack ? k * (hh + 0.3) : 0), height: stack ? hh : h}));
          const lights = (stack && !front.crownHalf) || !moduleProfile ? planned : fitGableLights(moduleProfile, planned, warnings, front.id);
          // `atticShape: arched`: each light ends in a semicircular head (rise half its width), as the round-headed storeys do.
          const arch = (w: number) => front.atticShape === 'arched' ? {head: 'segmental' as const, headRiseM: Math.floor(w / 2 * 1000) / 1000, headSegments: 6} : {};
          for (let m = 0; m < count; m++) lights.forEach((l, k) => elevation.openings.value.push({id: `${pieces.length > 1 ? front.id + "-" : ""}attic-${k}${count > 1 ? `-m${m}` : ''}`, kind: 'window', leftM: flipX(place(m, l.left, l.width), l.width), bottomM: l.bottom, widthM: l.width, heightM: l.height, trimWidthM: 0.06, ...barsThatFit(WINDOW_BARS[front.windows === 'shop' ? 'sash' : front.windows], l.width, l.height, 0.06), ...arch(l.width), frameSurface: 'trim', barSurface: 'trim'}));
        }
      }
    }
    // A mansard: a steep roof face from the cornice top, `heightM` high, leaning back `setbackM` (compile.ts addMansards).
    const mansard = front.roofFront === 'mansard' ? {bottomM: round(eaves), heightM: round(clamp(0.65 * upperStoreyM, 1.4, 2.6)), setbackM: 0} : undefined;
    if (mansard) mansard.setbackM = round(mansard.heightM / Math.tan(72 * Math.PI / 180));
    if (front.dormers) {
      const k = front.dormers, w0 = clamp(mw / (k * 2.2), 0.9, 1.6), gap = (mw - k * w0) / (k + 1);
      // `dormerAt`: authored spans (a half dormer against a party wall); else `k` dormers evenly spaced, or (a raised crown on
      // part of the front that an evenly spaced dormer would stand through) spread over the roof beside the crown.
      const even = (i: number) => ({left: gap + i * (w0 + gap), w: w0});
      const besideCrown = !front.dormerAt && crownSpan && crownTop > eaves + 0.05 ? dormersBesideCrown(k, w0, mw, crownSpan, even) : null;
      if (besideCrown?.dropped) warnings.push(`${front.id}: ${besideCrown.dropped} dormer(s) find no roof beside the crown (${round(crownSpan![0], 2)}..${round(crownSpan![1], 2)} m); not drawn`);
      const span = (i: number) => front.dormerAt ? {left: front.dormerAt[i].from * mw, w: (front.dormerAt[i].to - front.dormerAt[i].from) * mw} : besideCrown ? besideCrown.spans[i] ?? {left: 0, w: 0} : even(i);
      // A dormer standing on a tower's bays (`tower`, `towers`) is drawn by the tower: the tower is the wall dormer there (its
      // light, its cap). An evenly spaced dormer centred on such a front lands half inside the tower body and leaves only its
      // side light standing on the roof beside it with no wall behind (helmers-2-10 164710, Tweede Helmersstraat 2: one flat
      // dormer centred on a 3-bay front whose tower is bay 1; install audit opening-outside 0.9 m2). Such a dormer is not
      // drawn, with a warning; no tower, or no overlap past 5 cm: byte-identical.
      const towerSpans = [...(towerSpan ? [towerSpan] : []), ...extraTowers.map(t => t.span)];
      const onTower = new Set(Array.from({length: k}, (_, i) => i).filter(i => { const {left, w} = span(i); return towerSpans.some(([a, b]) => Math.min(b, left + w) - Math.max(a, left) > 0.05); }));
      const noRoom = new Set(Array.from({length: k}, (_, i) => i).filter(i => span(i).w <= 0));
      if (onTower.size) warnings.push(`${front.id}: dormer ${[...onTower].join(', ')} stands on a tower's bays; the tower draws it, not drawn`);
      const style = front.dormerStyle ?? 'plain';
      // Pediment: a triangular trim pediment over a projecting frame. Pointed: a tall pointed roof. On a mansard the dormer
      // stands on the roof face, its front just behind the cornice.
      const shape = (w: number) => style === 'pediment' ? {roofRiseM: round(clamp(w * 0.32, 0.4, 0.6)), frontOverhangM: 0.12} : style === 'pointed' ? {roofRiseM: round(clamp(w * 0.85, 0.8, 1.4))} : style === 'arched' ? {roofRiseM: round(clamp(w * 0.5, 0.45, 1)), frontOverhangM: 0.12, roofProfile: 'arch' as const} : style === 'box' || style === 'flat' ? {roofRiseM: 0} : {roofRiseM: 0.45};
      // A brick roof box (`box`) is low: 0.75 m over the wall top, its front 5 cm behind the facade (Kinkerstraat 109-161 strip: 0.6-0.8 m).
      // A stone or timber dormer front is host material (posts, apron, head): 5 cm behind the cornice its head stands in the
      // cornice's plane and its glass was judged against the cornice (H7 r3, clercq-236681 installed: 2 parts, 0.51 m2).
      const hostFrontDormer = front.dormerBody === 'timber' || front.dormerBody === 'stone';
      const placeOnMansard = mansard ? {setbackM: round(hostFrontDormer ? Math.max(DORMER_HOST_FRONT_SETBACK_M, maxOut + DORMER_HOST_FRONT_SETBACK_M) : Math.max(0.05, maxOut + 0.03)), heightM: round(clamp(mansard.heightM - 0.25, 1.1, 1.6))} : style === 'box' ? {setbackM: 0.05, heightM: 0.75} : style === 'flat' ? {setbackM: 0.35, heightM: 1.8} : {setbackM: 0.35, heightM: 1.45};
      // The photo's roof top over this front (block-face `continuity.measuredEaves[].photoTopRow`, facts.photoTopM): a dormer
      // drawn taller than the roof the photo shows is cut down to it, the body no lower than 0.6 m (beets-42-48 pediment
      // dormers 15.17 m under a 14.45 m photo top, round 18). Absent, or a dormer already under it: byte-identical.
      const wallSurface = dormerWallSurface(front.dormerBody, style), sill = front.dormerSize?.sill ?? (wallSurface === 'trim' ? TRIM_DORMER_SILL_M : 0.05);
      const photoTop = facts.photoTopM?.[front.id], dormerFoot = round(Math.max(eaves, survey.shellTopM) + sill);
      const dormerHeight = (rise: number) => { const h = front.dormerSize?.rise ?? placeOnMansard.heightM; return photoTop === undefined || dormerFoot + h + rise <= photoTop ? h : round(Math.max(DORMER_PHOTO_MIN_RISE_M, photoTop - dormerFoot - rise)); };
      // A dormer front standing behind the mansard face at its foot (a stone or timber front 14 cm back, the face 72 degrees
      // from 2 cm behind the facade): the face crosses the dormer front `mansardCross` m over the dormer's foot, and glass
      // under that line is glass through the roof (brouwers-6-18 166436, round 18: a stone pediment dormer with no front
      // wall, its 3.9 m2 pane crossed by the slate, the install audit's opening-outside). Crossed more than 5 cm over its
      // foot (a trim dormer 5 cm back is crossed 4 cm up, under its frame), the glass starts above the crossing: the front
      // wall's apron rises to it (a dormer without one gets a plain apron and posts in its body).
      const dormerSetback = front.dormerSize?.setback ?? placeOnMansard.setbackM;
      const mansardCross = mansard && mansard.setbackM > 0 ? round(Math.min(mansard.heightM, (dormerSetback - 0.02) / mansard.setbackM * mansard.heightM) - (dormerFoot - mansard.bottomM)) : 0;
      const clearRoof = (fw: {apronM: number; sideM: number; headM?: number} | undefined) => mansardCross <= (fw?.apronM ?? 0) + DORMER_CLEAR_M ? fw : {...(fw ?? {sideM: DORMER_CLEAR_SIDE_M}), apronM: round(mansardCross + DORMER_CLEAR_M)};
      // A dormer on a mansard whose ridge would stand over the mansard's flat top with its back end inside that top (the top
      // runs 1.2 m back from the face's head, the dormer 1.3 m deep from just behind the cornice): its rear gable and trim stood
      // through the top (effen-2-12-r1 084995, Van Effenstraat 8: a 1.9 m mansard, the plain dormer's ridge 0.19 m over it;
      // install audit opening-outside 2 parts). A plain dormer's roof rise is cut so the ridge stays 2 cm under the top. A
      // dormer that clears the top, one reaching past its back, the other styles (clercq-236681's pediments over the top read
      // as drawn) and every front off a mansard: byte-identical.
      const deckRise = (rise: number, h: number) => dormerRiseUnderMansardTop(rise, {style, mansard, footM: dormerFoot, heightM: h, setbackM: dormerSetback});
      // A `dormerAt` span ending on the party wall keeps inside the front after rounding (bellamy-127-141 108097: 12.184 + 1.506 over 13.68993 m).
      if (onTower.size + noRoom.size < k) elevation.dormers = seen(Array.from({length: k * count}, (_, j) => { const {left, w} = span(j % k), sh = shape(w), lm = round(flipX(place(Math.floor(j / k), left, w), w)), wr = round(w); return {id: `dormer-${j}`, leftM: lm, widthM: lm + wr > width ? Math.floor((width - lm) * 1000) / 1000 : wr, bottomM: dormerFoot, heightM: dormerHeight(sh.roofRiseM), depthM: 1.3, roofRiseM: deckRise(sh.roofRiseM, dormerHeight(sh.roofRiseM)), ...('frontOverhangM' in sh ? {frontOverhangM: sh.frontOverhangM} : {}), ...('roofProfile' in sh ? {roofProfile: sh.roofProfile} : {}), setbackM: front.dormerSize?.setback ?? placeOnMansard.setbackM, trimWidthM: 0.07, verticalBars: front.dormerBody === 'zinc-band' ? [1 / 3, 2 / 3] : front.dormerParty ? [] : front.dormerLights ? Array.from({length: front.dormerLights - 1}, (_, i) => round((i + 1) / front.dormerLights!)) : [.5], ...(front.dormerBody === 'zinc-band' ? {bodyColour: ZINC_BAND.cheek, capColour: ZINC_BAND.cap, frontOverhangM: ZINC_BAND.capOverhangM} : {}), ...(front.dormerParty ? {partyEdge: lm + w / 2 > mw / 2 ? 'right' as const : 'left' as const, frontOverhangM: 0.12, fasciaColour: PARTY_DORMER_FASCIA.colour, fasciaHeightM: PARTY_DORMER_FASCIA.heightM} : {}), ...((fw => fw ? {frontWall: fw} : {})(clearRoof(front.dormerWindow ? {apronM: front.dormerWindow.apron, sideM: round(Math.max(0.1, (w - front.dormerWindow.light) / 2)), ...(front.dormerWindow.tall !== undefined ? {headM: round(Math.max(0, dormerHeight(sh.roofRiseM) - front.dormerWindow.apron - front.dormerWindow.tall))} : {})} : front.dormerBody === 'timber' ? {apronM: TIMBER_DORMER.apronM, sideM: round(clamp(w * TIMBER_DORMER.sideShare, TIMBER_DORMER.sideMinM, TIMBER_DORMER.sideMaxM))} : undefined))), ...(front.dormerBody === 'stone' && front.dormerWindow && style === 'pediment' ? {aedicule: true} : {}), wallSurface, roofSurface: 'roof' as const}; }).filter((_, j) => !onTower.has(j % k) && !noRoom.has(j % k)));
    }
    // `dormerHoist`: one beam per dormer, over its frame in the pediment, from inside the dormer to `reach` in front of it.
    if (front.dormerHoist && elevation.dormers) {
      const reach = front.dormerHoist.reach ?? 0.8;
      elevation.hoists = seen(elevation.dormers.value.map(d => ({id: `hoist-${d.id}`, centerM: round(d.leftM + d.widthM / 2), heightM: round(d.bottomM + d.heightM + 0.08), widthM: 0.14, beamHeightM: 0.16, projectionM: round(Math.max(0.05, reach - (d.setbackM ?? 0))), setbackM: round((d.setbackM ?? 0) + 0.3), endRiseM: 0.1, surface: front.dormerBody === 'stone' || front.dormerBody === 'timber' ? 'stone' as const : 'trim' as const})));
    }
    if (front.hoist) elevation.hoists = seen(Array.from({length: count}, (_, m) => ({id: count > 1 ? `hoist-m${m}` : 'hoist', centerM: flipX(place(m, crownSpan ? (crownSpan[0] + crownSpan[1]) / 2 : mw / 2), 0), heightM: round(gabled ? crownTop - 0.9 : eaves + 0.1), widthM: 0.14, beamHeightM: 0.18, projectionM: 1.1, setbackM: 0.1, surface: 'door' as const})));
    let stoops: NonNullable<FitReport['fronts'][number]['stoops']> | undefined;
    if (front.stoop && (front.basement === 'stoop' || front.basement === 'stoop-and-windows') && layout.doorLeft !== null && layout.groundBase > 0) {
      // `stoop` (stoop.ts, K-stoep #360): a measured stoop per module, drawn by the post-library pass (stoopMesh.ts)
      // instead of the library's straight front flight; basement lights under its masonry leave the front.
      const sp = planStoop(front.stoop, {doorLeftM: layout.doorLeft, doorWidthM: layout.doorWidth, sillM: layout.groundBase, frontWidthM: mw});
      if (!sp.plan) throw Error(`${front.id}: ${sp.problems.join('; ')}`);
      const blocked = stoopBlocks(sp.plan, layout.openings);
      const fatal = blocked.filter(id => !id.startsWith('basement-'));
      if (fatal.length) throw Error(`${front.id}: stoop covers ${fatal.join(', ')} below the landing`);
      if (blocked.length) {
        const ids = new Set(Array.from({length: count}, (_, k) => blocked.map(id => `${pieces.length > 1 ? front.id + '-' : ''}${id}${count > 1 ? `-m${k}` : ''}`)).flat());
        elevation.openings.value = elevation.openings.value.filter(o => !ids.has(o.id));
      }
      stoops = Array.from({length: count}, (_, m) => {
        const t0 = flipX(place(m, 0), 0), t1 = flipX(place(m, 1), 0);
        return {plan: sp.plan!, scale: (t1 > t0 ? 1 : -1) as 1 | -1, offset: round(t0, 6)};
      });
    } else if ((front.basement === 'stoop' || front.basement === 'stoop-and-windows') && layout.doorLeft !== null && layout.groundBase > 0) {
      // The library admits one entrance per elevation: the first module's stoop.
      const dl = flipX(place(0, layout.doorLeft, layout.doorWidth), layout.doorWidth);
      // A door against the party wall: the stoop's 0.15 m margins stay on the front (face round 11, ruysdael-41-57
      // 570892 refused the face "Invalid measured entrance"); a stoop that fits is unchanged.
      const sl = Math.max(0, dl - 0.15), sr = Math.min(width, dl + layout.doorWidth + 0.15);
      elevation.entrance = seen({leftM: round(sl), widthM: round(sr - sl), riseM: round(layout.groundBase), runM: round(Math.min(1.4, layout.groundBase * 1.4)), approximateRiserM: 0.18, surface: 'stone',
        ...(front.stoopRails ? {rails: {heightM: front.stoopRails.rail, widthM: BELT_FRONT.railWidthM, sides: ['left', 'right'] as ('left' | 'right')[]}} : {})});
    }
    // Stone plinth band under ground storey, or across a shopfront.
    const plinth = layout.groundBase > 0 ? layout.groundBase : 0.3;
    // `plinth: "low"`: a 0.45 m stone plinth under a brick basement wall instead of stone over the whole basement height.
    const plinthBand = front.plinth === 'low' ? Math.min(plinth, 0.45) : plinth;
    elevation.bands = seen([{id: 'plinth', leftM: 0, bottomM: 0, widthM: Math.floor(width * 1000) / 1000, heightM: round(plinthBand), depthM: 0.06, surface: 'stone'}]);
    // A front with its own palette gets a thin masonry facing: the shell and
    // roof closures behind it are shared by the whole owner and keep the main colour.
    elevation.bands.value.push(...lintelBands);
    if (front.palette?.brick) elevation.bands.value.push({id: 'facing', leftM: 0, bottomM: round(plinthBand), widthM: Math.floor(width * 1000) / 1000, heightM: round(eaves - plinthBand - 0.02), depthM: 0.03, surface: 'wall'});
    // Storeys painted in a second colour (`paintedStoreys`): a wall facing per storey, recoloured and marked measured in oudWest.ts.
    // A `wall` ground front's `colour` paints the ground storey the same way (intent.ts `groundPaint`).
    const paint = groundPaint(front);
    if (paint) elevation.bands.value.push(...paintedStoreyBands({...front, paintedStoreys: paint}, layout, width, eaves, flipX));
    // Its panels (`paintedStoreys.panels`): a second paint on a grid axis, 1 cm proud of the painted storeys.
    if (front.paintedStoreys?.panels) elevation.bands.value.push(...paintedPanelBlocks(front, layout, width, eaves, flipX));
    // Horizontal brick stripes (`brickStripes`, brickStripes.ts): band-brick facings the library cuts around the openings.
    // A zone reaching into a gabled crown is clipped to the crown outline (brickStripes.ts, lennepkade-1-17).
    if (front.brickStripes) elevation.bands.value.push(...brickStripeBlocks(front.brickStripes, width, flipX, elevation.crown && front.brickStripes.some(z => z.rise[1] > eaves) ? {eavesM: eaves, profile: elevation.crown.value.profile} : undefined, elevation.bands.value.find(b => b.id === 'plinth')?.heightM ?? 0));
    // A dark band of the parapet's top courses (`parapet.band`, parapetBand.ts), stopped at a tower and laid under its top.
    if (parapetM !== null && front.parapet!.band) elevation.bands.value.push(...parapetBandBlocks(front.parapet!.band, {count, mw, eaves, copingM: front.parapet!.coping ? DE_BAARSJES.copingM : 0, tower: towerSpan ? {span: towerSpan, top: towerTop} : null, place, flipX}));
    // The brick corbel table on the cornice foot (`corbelTable`, corbelTable.ts): under an entablature, on its cap's foot.
    if (front.corbelTable && elevation.cornice) elevation.bands.value.push(...corbelTableBlocks(front.corbelTable, width, front.entablature ? round(eaves - front.entablature.cap) : elevation.cornice.value.bottomM));
    if (layout.groundBlocks?.length) elevation.blocks = seen([...(elevation.blocks?.value ?? []), ...Array.from({length: count}, (_, k) => layout.groundBlocks!.map(b => ({...b, id: idFor(k, b.id), leftM: round(flipX(place(k, b.leftM, b.widthM), b.widthM))}))).flat()]);
    let retailVoids: RetailVoid[] | undefined;
    if (front.retailSlot && layout.shopGlass && layout.shopZone) {
      // Open retail bay (retailSlot.ts): piers and a lintel in the wall's own masonry round each lined void; the pui,
      // fascia, sign and riser are the live layer's. A rigid canopy (below) stands on the void head instead of a lintel.
      const at = (x: number, w: number) => round(flipX(place(0, x, w), w)), rigid = front.shopfront?.awning?.style === 'rigid';
      const voids = layout.openings.filter(o => o.void);
      const piers = new Map(voids.map(o => [o, retailPiers(o, layout.openings, mw)]));
      const blocks = voids.flatMap(o => { const p = piers.get(o)!, heightM = round(o.bottomM + o.heightM - plinth); return [
        ...(p.leftM ? [{id: `shop-pier-left-${o.id}`, leftM: at(o.leftM - p.leftM, p.leftM), bottomM: round(plinth), widthM: p.leftM, heightM, depthM: RETAIL_VOID.pierDepthM, surface: 'wall' as const}] : []),
        ...(p.rightM ? [{id: `shop-pier-right-${o.id}`, leftM: at(o.leftM + o.widthM, p.rightM), bottomM: round(plinth), widthM: p.rightM, heightM, depthM: RETAIL_VOID.pierDepthM, surface: 'wall' as const}] : [])]; });
      elevation.blocks = seen([...(elevation.blocks?.value ?? []), ...blocks]);
      // The lintel stands its projection proud of whatever band it is laid on (a measured brick `facing`, 3 cm): on the bare
      // plane it sat 3 cm in front of the facing, the GLB audit's tight z-fight band (Vijzelstraat 105-111A front c, 0.54 m2).
      if (!rigid) for (const o of voids) {
        const p = piers.get(o)!, w = round(o.widthM + p.leftM + p.rightM), left = at(o.leftM - p.leftM, w), bottom = round(o.bottomM + o.heightM), top = bottom + RETAIL_VOID.lintelBandM;
        const under = Math.max(0, ...elevation.bands.value.filter(b => b.leftM < left + w && b.leftM + b.widthM > left && b.bottomM < top && b.bottomM + b.heightM > bottom).map(b => b.depthM ?? 0));
        elevation.bands.value.push({id: `retail-lintel-${o.id}`, leftM: left, bottomM: bottom, widthM: w, heightM: RETAIL_VOID.lintelBandM, depthM: round(RETAIL_VOID.lintelDepthM + under), surface: 'stone'});
      }
      retailVoids = Array.from({length: count}, (_, k) => voids.map(o => ({id: count > 1 ? `${o.id}-m${k}` : o.id, leftM: round(flipX(place(k, o.leftM, o.widthM), o.widthM)), widthM: o.widthM, bottomM: o.bottomM, heightM: o.heightM, depthM: o.recessM!, storeys: layout.shopStoreys}))).flat();
    } else if (front.shopfront && layout.shopGlass && layout.shopZone) {
      const g0 = layout.groundBase > 0 ? 1 : 0, floor = layout.groundBase + layout.storeyHeights[g0];
      const top = floor + (layout.shopStoreys === 2 ? layout.storeyHeights[g0 + 1] : 0), full = Math.floor(width * 1000) / 1000;
      // The shop band spans the whole front, or only the shop zone when a residential door or wall bays stand beside it.
      const zone: [number, number] = front.shopfront.residentialDoor || front.shopfront.bays ? [Math.max(0, layout.shopZone[0] - SHOP.pierM - 0.02), Math.min(mw, layout.shopZone[1] + SHOP.pierM + 0.02)] : [0, mw];
      const zw = Math.floor((zone[1] - zone[0]) * 1000 - 1) / 1000, at = (x: number, w: number) => round(flipX(place(0, x, w), w));
      const sign = front.shopfront.sign;
      // Piers and stall riser in the shopfront paint. With a fascia the piers stop under it: both end on the zone edge,
      // and their coplanar end faces counted as z-fight in the geometry audit (~0.05 m2 per shop end; with 6-8 shops a
      // face failed --install, bilder-161259-236206 / 236022-167243).
      const pierH = round((front.shopfront.fascia ? top - SHOP.fasciaM - SHOP.fasciaGapM : top) - plinth - 0.02);
      const blocks = [{id: 'shop-pier-left', leftM: at(zone[0], SHOP.pierM), bottomM: round(plinth), widthM: SHOP.pierM, heightM: pierH, depthM: 0.1, surface: 'shop' as const},
        {id: 'shop-pier-right', leftM: at(zone[1] - SHOP.pierM - 0.001, SHOP.pierM), bottomM: round(plinth), widthM: SHOP.pierM, heightM: pierH, depthM: 0.1, surface: 'shop' as const}];
      // Note 029bcfd1 (Kinkerstraat 224, face kinker-206-242: Fat Phill's dark timber pui): a residential door painted the
      // shopfront's colour stands in the same pui, so the pui closes round it: the strip from the party wall to the door
      // and the head over the door's transom take the shop paint too, not brick (the photo's one continuous front; two
      // modules of brick-edged narrow fronts before). A door in another colour, or none, draws as before.
      const rd = front.shopfront.residentialDoor;
      let puiHeadDepth = 0;
      if (rd?.colour && front.shopfront.colour && rd.colour.toLowerCase() === front.shopfront.colour.toLowerCase() && layout.doorLeft !== null) {
        // The head starts over the door's own openings (its leaf, and its transom light when one is drawn).
        const doorTops = layout.openings.filter(o => o.id === 'door' || o.id === 'door-transom' || o.id.startsWith('door-reveal')).map(o => o.bottomM + o.heightM);
        const d0 = layout.doorLeft, d1 = layout.doorLeft + layout.doorWidth, headZ = round((doorTops.length ? Math.max(...doorTops) : layout.groundBase + 2.2) + 0.04);
        const [e0, e1] = rd.side === 'right' ? [d1, mw] : [0, d0], ew = Math.floor((e1 - e0) * 1000 - 1) / 1000;
        const encl = [
          ...(ew > 0.02 ? [{id: 'shop-pui-end', leftM: at(rd.side === 'right' ? mw - ew - 0.001 : e0, ew), bottomM: round(plinth), widthM: ew, heightM: pierH, depthM: 0.1, surface: 'shop' as const}] : []),
          // The head over the glass across the module (the dark timber band the photo's neon sits on).
          ...(round(plinth) + pierH - round(layout.shopGlass[1] + 0.02) > 0.05 ? [{id: 'shop-pui-head', leftM: at(0, Math.floor(mw * 1000 - 1) / 1000), bottomM: round(layout.shopGlass[1] + 0.02), widthM: Math.floor(mw * 1000 - 1) / 1000, heightM: round(round(plinth) + pierH - round(layout.shopGlass[1] + 0.02)), depthM: 0.08, surface: 'shop' as const}] : []),
          ...(round(plinth) + pierH - headZ > 0.05 ? [{id: 'shop-pui-door-head', leftM: at(d0, round(d1 - d0)), bottomM: headZ, widthM: round(d1 - d0), heightM: round(round(plinth) + pierH - headZ), depthM: 0.1, surface: 'shop' as const}] : []),
        ];
        elevation.blocks = seen([...(elevation.blocks?.value ?? []), ...encl]);
        puiHeadDepth = 0.08;
        // The shop entrance stops at its door head while the glass beside it runs higher: a transom panel in the pui's
        // paint closes the wall over it to the glass head (brick showed there).
        const sd = layout.openings.find(o => o.id === 'shop-door');
        if (sd && layout.shopGlass[1] - (sd.bottomM + sd.heightM) > 0.1) {
          const z0 = round(sd.bottomM + sd.heightM + 0.02), w = round(sd.widthM);
          blocks.push({id: 'shop-door-head', leftM: at(sd.leftM, w), bottomM: z0, widthM: w, heightM: round(layout.shopGlass[1] - z0), depthM: 0.06, surface: 'shop' as const});
        }
      }
      // `shopfront.doorPui` (feedback 64515296 / 12e1715a, P.C. Hooftstraat 123 Dolce & Gabbana, 114 Isabel Marant; lane
      // pch-20261217): a shop door, not only one inside a residential-door pui, stops at its door head while the display glass beside it
      // runs to the glass head, and its frame stands 8 cm inside the glass spans' frames. Brick showed over the door and in
      // the two 8 cm strips beside it. The pui closes round it: a head panel over the door from frame to frame, and a
      // jamb strip either side from the stall riser to the head, in the shop paint.
      const sd = front.shopfront.doorPui ? layout.openings.find(o => o.id === 'shop-door') : undefined;
      if (sd && !blocks.some(b => b.id === 'shop-door-head')) {
        // Clipped to the shop zone: a door against the pier or the party wall keeps its pieces on the front (a jamb 8 cm
        // past the front's end stood outside the wall, hooft-29-63 / hooft-30-78 geometry audit).
        const glassTop = layout.shopGlass[1], doorTop = round(sd.bottomM + sd.heightM), gap = 0.08, lo = zone[0], hi = zone[1] - 0.001;
        const riserTop = round(round(plinth) + round(Math.max(0.05, layout.shopGlass[0] - plinth - 0.01)));
        const piece = (id: string, x0: number, x1: number, bottomM: number, heightM: number) => {
          const a = Math.max(lo, x0), b = Math.min(hi, x1), w = round(b - a);
          if (w >= 0.02) blocks.push({id, leftM: at(a, w), bottomM, widthM: w, heightM, depthM: 0.06, surface: 'shop' as const});
        };
        if (glassTop - doorTop > 0.1) piece('shop-door-head', sd.leftM - gap, sd.leftM + sd.widthM + gap, doorTop, round(glassTop - doorTop));
        if (doorTop - riserTop > 0.1) {
          piece('shop-door-jamb-0', sd.leftM - gap, sd.leftM, riserTop, round(doorTop - riserTop));
          piece('shop-door-jamb-1', sd.leftM + sd.widthM, sd.leftM + sd.widthM + gap, riserTop, round(doorTop - riserTop));
        }
      }
      elevation.blocks = seen([...(elevation.blocks?.value ?? []), ...blocks]);
      elevation.bands.value.push({id: 'shop-riser', leftM: at(zone[0], zw), bottomM: round(plinth), widthM: zw, heightM: round(Math.max(0.05, layout.shopGlass[0] - plinth - 0.01)), depthM: 0.05, surface: 'shop'});
      if (layout.shopStoreys === 2) elevation.bands.value.push({id: 'shop-mezzanine', leftM: at(zone[0], zw), bottomM: round(floor - 0.12), widthM: zw, heightM: 0.24, depthM: 0.06, surface: 'shop'});
      if (front.shopfront.fascia) {
        elevation.bands.value.push({id: 'fascia', leftM: at(zone[0], zw), bottomM: round(top - SHOP.fasciaM - SHOP.fasciaGapM), widthM: zw, heightM: SHOP.fasciaM, depthM: 0.12, surface: 'shop'});
        fasciaRect = {leftM: zone[0], widthM: zw, bottomM: round(top - SHOP.fasciaM - SHOP.fasciaGapM), heightM: SHOP.fasciaM, depthM: 0.12, frontLeftM: at(zone[0], zw), mirrored, sign};
      }
      // The sign is real lettering (signage.ts) only when the intent carries one; otherwise nothing is drawn (no invented text).
      if (sign) {
        const mount = sign.mount ?? 'fascia', glassTop = layout.shopGlass[1];
        if (mount === 'fascia' && fasciaRect) signBand = {...fasciaRect, mount, sign};
        else if (mount === 'wall') {
          const l = zone[0] + SHOP.pierM + 0.05, w = round(zone[1] - zone[0] - 2 * SHOP.pierM - 0.1);
          signBand = {mount, sign, leftM: round(l), widthM: w, bottomM: round(glassTop + 0.06), heightM: round(top - glassTop - 0.14), depthM: round(0.03 + puiHeadDepth), frontLeftM: at(l, w), mirrored};
        } else if (mount === 'glazing' && layout.shopSpans.length) {
          // On the glass: lettering across the head of the widest pane, standing just proud of the shop frames.
          const [a, b] = layout.shopSpans.reduce((p, q) => (q[1] - q[0] > p[1] - p[0] ? q : p)), w = round(b - a - 0.16);
          signBand = {mount, sign, leftM: round(a + 0.08), widthM: w, bottomM: round(glassTop - 0.55), heightM: 0.45, depthM: 0.07, frontLeftM: at(a + 0.08, w), mirrored};
        }
      }
    }
    // Stone dressings (window surrounds, quoins) and the shop awning: attached slabs/canopies, see CanalhouseDressing.
    const dressings: CanalhouseDressing[] = [], full = Math.floor(width * 1000) / 1000;
    if (front.windowSurround && front.windowSurround !== 'none') {
      const wanted = front.surroundStoreys ?? Array.from({length: front.storeys}, (_, k) => k).filter(k => k > 0 || !front.shopfront);
      for (const o of elevation.openings.value) {
        const m = /(?:^|-)s(\d+)-b(\d+)[ab]?(?:-m\d+)?$/.exec(o.id);
        if (!m || o.kind !== 'window' || !wanted.includes(Number(m[1]))) continue;
        if (front.surroundBays && !front.surroundBays.includes(Number(m[2]))) continue;
        const top = o.bottomM + o.heightM, ox = 0.07, oy = o.id;
        if (front.windowSurround === 'eared-keystone') { dressings.push(...earedHead(o, oy, width)); continue; }
        if (front.windowSurround === 'sill') {
          dressings.push({id: `sill-${oy}`, kind: 'slab', leftM: round(o.leftM - ox - 0.05), bottomM: round(o.bottomM - 0.07), widthM: round(o.widthM + 2 * ox + 0.1), heightM: 0.08, depthM: 0.07, surface: 'stone'});
        } else if (front.windowSurround === 'jack-blocks') {
          // Two end blocks past the jambs and a key over the centre, all inside the lintel height (JACK_BLOCKS, Round A).
          const {endW, endH, keyW, keyH, pastM, depthM} = JACK_BLOCKS, x0 = o.leftM - pastM, x1 = o.leftM + o.widthM + pastM - endW;
          ([[0, x0, endW, endH], [1, o.leftM + o.widthM / 2 - keyW / 2, keyW, keyH], [2, x1, endW, endH]] as const)
            .forEach(([k, x, w, hh]) => dressings.push({id: `jack-${k}-${oy}`, kind: 'slab', leftM: round(x), bottomM: round(top + 0.02), widthM: w, heightM: hh, depthM, surface: 'stone'}));
          dressings.push({id: `sill-${oy}`, kind: 'slab', leftM: round(o.leftM - ox - 0.05), bottomM: round(o.bottomM - 0.07), widthM: round(o.widthM + 2 * ox + 0.1), heightM: 0.08, depthM: 0.07, surface: 'stone'});
        } else if (front.windowSurround === 'keystone') {
          const kw = clamp(o.widthM * 0.2, 0.15, 0.26);
          dressings.push({id: `key-${oy}`, kind: 'slab', leftM: round(o.leftM + o.widthM / 2 - kw / 2), bottomM: round(top - 0.02), widthM: round(kw), heightM: 0.22, depthM: 0.06, surface: 'stone'});
        } else {
          const lw = o.widthM + 2 * ox + 0.12;
          dressings.push({id: `lintel-${oy}`, kind: 'slab', leftM: round(o.leftM - ox - 0.06), bottomM: round(top - 0.04), widthM: round(lw), heightM: 0.14, depthM: 0.05, surface: 'stone'});
          dressings.push({id: `sill-${oy}`, kind: 'slab', leftM: round(o.leftM - ox - 0.05), bottomM: round(o.bottomM - 0.07), widthM: round(o.widthM + 2 * ox + 0.1), heightM: 0.08, depthM: 0.07, surface: 'stone'});
          // `dentil-lintel`: a row of stone teeth standing on the lintel, brick between (Frederik Hendrikbuurt 1885-90).
          if (front.windowSurround === 'dentil-lintel') {
            const tw = 0.1, tp = 0.2, count = Math.max(2, Math.round((lw - tw) / tp) + 1), x0 = o.leftM - ox - 0.06, step = (lw - tw) / (count - 1);
            for (let k = 0; k < count; k++) dressings.push({id: `dentil-${k}-${oy}`, kind: 'slab', leftM: round(x0 + step * k), bottomM: round(top + 0.1), widthM: tw, heightM: 0.12, depthM: 0.045, surface: 'stone'});
          }
          if (front.windowSurround === 'full-frame') for (const [side, x] of [['l', o.leftM - ox - 0.06], ['r', o.leftM + o.widthM + ox - 0.02]] as const)
            dressings.push({id: `jamb-${side}-${oy}`, kind: 'slab', leftM: round(x), bottomM: round(o.bottomM - 0.01), widthM: 0.08, heightM: round(o.heightM + 0.02), depthM: 0.045, surface: 'stone'});
        }
      }
    }
    // `windowFrames.eared` and `doorSurround` (beltFront.ts): painted surrounds of the belt fronts.
    if (front.windowFrames?.eared) {
      const wanted = earedStoreys(front.windowFrames, front.storeys);
      for (const o of elevation.openings.value) {
        const m = /(?:^|-)s(\d+)-b\d+[ab]?(?:-m\d+)?$/.exec(o.id);
        if (m && o.kind === 'window' && wanted.includes(Number(m[1]))) dressings.push(...earedFrame(o, o.id, width, front.windowFrames.eared));
      }
    }
    if (front.doorSurround) {
      const door = elevation.openings.value.find(o => o.id === 'door' || o.id === 'basement-door'), fan = elevation.openings.value.find(o => o.id === 'door-transom');
      if (door) dressings.push(...doorSurroundSlabs(door, fan && door.id === 'door' ? fan.bottomM + fan.heightM : door.bottomM + door.heightM, width, front.doorSurround));
    }
    if (headRing?.style === 'springers' && ringSurface) {
      // Springer blocks: one at each foot of the arch, on the springing line, running outward from the arch (clipped to the front).
      // Two springers that would meet over a narrow pier are cut back to leave SPRINGER.gapM between them (the iron anchor's place).
      const [len, hm] = headRing.springerSize ?? [SPRINGER.lengthM, SPRINGER.heightM];
      const blocks = ringedOpenings().flatMap(o => {
        const a = archOf(o), y = round(a.top - a.rise);
        return ([['l', a.left - len, a.left], ['r', a.left + a.w, a.left + a.w + len]] as const).map(([side, x0, x1]) => ({id: `springer-${side}-${o.id}`, y, l: Math.max(0.01, x0), r: Math.min(full - 0.01, x1), side}));
      }).sort((p, q) => p.y - q.y || p.l - q.l);
      for (let k = 1; k < blocks.length; k++) {
        const p = blocks[k - 1], q = blocks[k];
        if (Math.abs(p.y - q.y) < 0.01 && p.side === 'r' && q.side === 'l' && q.l - p.r < SPRINGER.gapM) { const mid = (p.r + q.l) / 2; p.r = Math.min(p.r, mid - SPRINGER.gapM / 2); q.l = Math.max(q.l, mid + SPRINGER.gapM / 2); }
      }
      for (const x of blocks) if (x.r - x.l >= 0.04) dressings.push({id: x.id, kind: 'slab', leftM: round(x.l), bottomM: x.y, widthM: round(x.r - x.l), heightM: round(hm), depthM: 0.06, surface: ringSurface});
    }
    if (headRing?.keystone) {
      // A keystone block at the crown of every ringed (or flat) head on the head storeys, standing proud of the ring.
      for (const o of elevation.openings.value) {
        const m = /(?:^|-)s(\d+)-b\d+(?:-m\d+)?$/.exec(o.id), s = m ? Number(m[1]) : -1;
        if (!m || o.kind !== 'window' || !(front.windowHead!.storeys ? front.windowHead!.storeys.includes(s) : s > 0)) continue;
        const kw = round(clamp(o.widthM * 0.18, 0.16, 0.26)), top = front.windowHead!.kind === 'relieving' ? relieving(o).top : headTop.get(o.id) ?? o.bottomM + o.heightM;
        // Springer heads (a round relieving arch can reach the eaves): the keystone is cut at the wall top, and dropped when under 8 cm.
        const kh = headRing.style === 'springers' ? Math.min(ringM + 0.08, eaves - 0.01 - (top - 0.02)) : ringM + 0.08;
        if (kh < 0.08) continue;
        dressings.push({id: `keystone-${o.id}`, kind: 'slab', leftM: round(o.leftM + o.widthM / 2 - kw / 2), bottomM: round(top - 0.02), widthM: kw, heightM: round(kh), depthM: 0.06, surface: ringSurface ?? 'stone'});
      }
    }
    if (front.windowSills === 'consoles') {
      const wanted = front.surroundStoreys ?? Array.from({length: front.storeys}, (_, k) => k).filter(k => k > 0 || !front.shopfront);
      for (const o of elevation.openings.value) {
        const m = /(?:^|-)s(\d+)-b\d+[ab]?(?:-m\d+)?$/.exec(o.id);
        if (!m || o.kind !== 'window' || !wanted.includes(Number(m[1])) || layout.balconies.some(b => o.id.endsWith(`s${b.storey}-b${b.bay}`))) continue;
        dressings.push(...consoleSill(o, o.id, width));
      }
    }
    if (front.quoins === 'stone') {
      // Alternating long/short corner blocks from the plinth to the eaves; blocks that would cross an opening are skipped.
      const base = layout.groundBase > 0 ? layout.groundBase : 0.3, pitch = 0.62, topLimit = eaves - corniceH - 0.2;
      for (let row = 0, y = base + 0.1; y + 0.5 < topLimit; row++, y += pitch) for (const side of ['l', 'r'] as const) {
        const w = (row + (side === 'l' ? 0 : 1)) % 2 ? 0.28 : 0.5, x = side === 'l' ? 0.02 : full - w - 0.02;
        if (elevation.openings.value.some(o => x < o.leftM + o.widthM + 0.1 && x + w > o.leftM - 0.1 && y < o.bottomM + o.heightM + 0.1 && y + 0.5 > o.bottomM - 0.1)) continue;
        dressings.push({id: `quoin-${side}${row}`, kind: 'slab', leftM: round(x), bottomM: round(y), widthM: w, heightM: 0.5, depthM: 0.04, surface: 'stone'});
      }
    }
    const awning = front.shopfront?.awning;
    if (awning && awning.style !== 'none' && awning.style !== 'rigid' && layout.shopGlass) {
      // `fit: 'shop'` (no extent): the shop zone, in the elevation frame like the fascia over it.
      const shopFit = awning.fit === 'shop' && !awning.extent && layout.shopZone ? round(flipX(place(0, layout.shopZone[0], layout.shopZone[1] - layout.shopZone[0]), layout.shopZone[1] - layout.shopZone[0])) : null;
      const from = shopFit !== null ? shopFit : (awning.extent?.from ?? 0) * width, to = shopFit !== null ? shopFit + layout.shopZone![1] - layout.shopZone![0] : (awning.extent?.to ?? 1) * width, left = Math.max(0.05, Math.min(from, to)), right = Math.min(width - 0.05, Math.max(from, to));
      const top = layout.shopGlass[1] + 0.05, drop = awning.style === 'fabric-dutch' ? 0.6 : 0.5, valance = awning.style === 'fabric-dutch' ? 0.22 : 0.2;
      // Never lower than 2.1 m at the valance: lift the attachment line instead.
      const attach = Math.max(top, 2.1 + drop + valance);
      const project = awning.style === 'fabric-dutch' ? 0.9 : 1.0;
      dressings.push({id: 'awning', kind: 'awning', style: awning.style === 'fabric-dutch' ? 'dutch' : 'straight', leftM: round(left), widthM: round(right - left), topM: round(attach), dropM: drop, projectM: project, valanceM: valance, surface: 'awning'});
      // `sign.mount: awning`: the lettering 3 mm off the straight awning's sloped top (centred on it), or on the dutch valance.
      const asign = front.shopfront?.sign;
      if (asign?.mount === 'awning') {
        const l = round(left), w = round(right - left), band = {mount: 'awning' as const, sign: asign, leftM: mirrored ? round(width - l - w) : l, widthM: w, frontLeftM: l, mirrored};
        if (awning.style === 'fabric-dutch') signBand = {...band, bottomM: round(attach - drop - valance), heightM: valance, depthM: round(project + 0.003 - 0.03)};
        else {
          const len = Math.hypot(project, drop), ny = project / len, nz = drop / len, a = Math.asin(ny);
          signBand = {...band, bottomM: round(attach - drop / 2 + 0.003 * ny - len / 2), heightM: round(len), depthM: round(project / 2 + 0.003 * nz - 0.03), slope: -a};
        }
      }
    }
    // Rigid canopy (`awning.style: rigid`): reported for the post-library pass (amsterdamSchool.ts addCanopies).
    const canopy = awning?.style === 'rigid' && layout.shopGlass ? rigidCanopy(front, layout, width, mirrored, fasciaRect, facts.canopyM?.[front.id], warnings, front.palette?.glassBlock ?? intent.palette.glassBlock) : undefined;
    if (canopy && elevation.blocks) elevation.blocks.value = elevation.blocks.value.map(b => shopPierUnderCanopy(b, canopy.bottomM));
    if (dressings.length) elevation.dressings = seen(dressings);
    // Glazing-bar segments (t-window, small-over-one, cross-transom) are fractions of the opening: keep their ends inside the pane.
    for (const o of elevation.openings.value) if (o.diagonalBars) o.diagonalBars = o.diagonalBars.map(seg => seg.map(p => clampToPane(o, p)) as [CanalhousePoint, CanalhousePoint]);
    // Straight bars too (face round 10, evertsen-145-155 plot 1): an opening squeezed by a low plot leaves out the bars
    // that would leave its pane instead of refusing the face; an opening whose bars all fit is untouched.
    elevation.openings.value = elevation.openings.value.map(fitOpeningBars);
    mainEaves = Math.min(mainEaves, bodyEaves);
    elevation.bodyEavesM = surveyed(round(bodyEaves));
    elevations.push(elevation);
    if (cornerEnd) corner!.bottomM = Math.min(corner!.bottomM, round(bodyEaves));
    const erker = layout.school?.erker;
    // Lisenes: from the top of the ground storey (or the canopy) to 0.3 m under the body eaves, at the chosen ends.
    const lisenes = front.lisenes ? [...(['leftEnd', 'rightEnd'] as const).flatMap(side => {
      const kind = front.lisenes![side];
      if (!kind) return [];
      const w = kind === 'half' ? 0.25 : 0.45, viewerLeft = side === 'leftEnd' ? 0 : width - w;
      const groundTop = layout.storeyHeights.slice(0, layout.groundBase > 0 ? 2 : 1).reduce((a, b) => a + b, 0);
      // Over a counted glass-block band the lisene starts on the band; under a tall parapet it stops 0.3 m above the storeys.
      const rowsBand = canopy?.glassBlocks && typeof front.shopfront?.awning?.glassBlocks === 'object' ? canopy.glassBlocks.topM : null;
      const bottomM = round(rowsBand ?? (canopy ? canopy.bottomM + canopy.thicknessM : groundTop)), topM = round(parapetM !== null ? bodyEaves - parapetM + 0.3 : bodyEaves - 0.3);
      if (topM - bottomM < 2) { warnings.push(`${front.id}: lisene ${side} has no height (${bottomM}..${topM} m)`); return []; }
      const atStart = (side === 'leftEnd') !== mirrored;
      return [{leftM: round(flipX(viewerLeft, w)), widthM: w, bottomM, topM, party: kind === 'half' ? (atStart ? 'start' as const : 'end' as const) : null}];
    }), ...innerLisenes(front, layout, width, bodyEaves, parapetM, canopy, flipX, warnings)] : undefined;
    // Stone facings of `towers` (finish stone), after every other band of the front.
    if (towerFacings.length) elevation.bands = seen([...(elevation.bands?.value ?? []), ...towerFacings]);
    // Round A 7 (Fable critique: "no shadow under the cornice"): the wall in the cornice's shadow, a band as tall as the
    // cornice's projection at CORNICE_SHADOW_BAND.shadow of the wall colour, 5 cm proud (any 3-4.5 cm facing or stripe
    // under it lies inside it), cut around the openings like every band. It stops over any opening, dressing or ornament
    // or band (a course) that reaches into it (a stone course 1.5 cm behind it was a coplanar overlap, helmers-79-97).
    if (elevation.cornice && elevation.bands && elevation.cornice.value.depthM >= CORNICE_SHADOW_BAND.minDepthM) {
      const c = elevation.cornice.value, want = round(clamp(c.depthM * CORNICE_SHADOW_BAND.share, CORNICE_SHADOW_BAND.minM, CORNICE_SHADOW_BAND.maxM));
      const tops = [...elevation.openings.value.map(o => o.bottomM + o.heightM), ...(elevation.dressings?.value ?? []).map(d => 'heightM' in d && 'bottomM' in d ? d.bottomM + d.heightM : -Infinity), ...(elevation.ornaments?.value ?? []).map(o => Math.max(...o.profile.map(p => p[1]))), ...elevation.bands.value.filter(b => b.heightM < 1.5).map(b => b.bottomM + b.heightM)];
      const bottom = Math.max(c.bottomM - want, ...tops.filter(t => t > c.bottomM - want - 1e-9 && t < c.bottomM + 1e-9).map(t => t + 0.01)), h = round(c.bottomM - bottom);
      if (h >= CORNICE_SHADOW_BAND.minM / 2 && bottom > layout.groundBase + 0.5) {
        // A painted storey (4 cm) or the per-front facing (3 cm) running up under the band lay 1-2 cm behind it: a
        // coplanar overlap across the front at the install audit (P.C. Hooftstraat 17, hooft-13-27 160173: 0.8 m2; Van
        // Baerlestraat 50, baerle-32-50 162838: 0.9 m2; Oudezijds Achterburgwal, wallen-oza-41-57 177943 front b: 1.2 m2).
        // It stops at the band's foot, the band in front of it covering what it drew there.
        for (const b of elevation.bands.value) if ((b.id.startsWith(PAINTED_STOREY_ID) || b.id === 'facing') && b.bottomM < bottom - 0.1 && b.bottomM + b.heightM > bottom + 1e-9) b.heightM = round(bottom - b.bottomM);
        elevation.bands.value.push({id: 'cornice-shadow', leftM: 0, bottomM: round(bottom), widthM: Math.floor(width * 1000) / 1000, heightM: h, depthM: CORNICE_SHADOW_BAND.depthM, surface: 'wall', shadow: CORNICE_SHADOW_BAND.shadow});
      }
    }
    reports.push({id: front.id, widthM: round(width), eavesM: round(eaves), crownTopM: round(groupCrowns ? Math.max(...groupCrowns.map(g => g.top)) : crownTop), storeyHeightsM: layout.storeyHeights, mirrored, edge: [edgeIndex, endIndex], frontageDeviationM: round(deviation), frontageOutsetM: round(maxOut, 4), polygonIndex, ...(fasciaRect ? {fascia: fasciaRect} : {}), ...(signBand ? {signBand} : {}),
      ...(mansard ? {mansard} : {}), ...(towerSpan ? {towers: Array.from({length: count}, (_, m) => ({leftM: round(flipX(place(m, towerSpan![0], towerSpan![1] - towerSpan![0]), towerSpan![1] - towerSpan![0])), widthM: round(towerSpan![1] - towerSpan![0]), bottomM: round(bodyEaves), topM: towerTop, cap: cornerEnd ? corner!.cap : front.tower!.cap,
        ...(cornerEnd ? {corner: {role: cornerEnd.role, ...(cornerEnd.role === 'owner' ? {plan: corner!.plan, walls: corner!.walls} : {})}} : {})}))} : {}),
      ...(extraTowers.length ? {towers: [...(towerSpan ? Array.from({length: count}, (_, m) => ({leftM: round(flipX(place(m, towerSpan![0], towerSpan![1] - towerSpan![0]), towerSpan![1] - towerSpan![0])), widthM: round(towerSpan![1] - towerSpan![0]), bottomM: round(bodyEaves), topM: towerTop, cap: cornerEnd ? corner!.cap : front.tower!.cap, ...(cornerEnd ? {corner: {role: cornerEnd.role, ...(cornerEnd.role === 'owner' ? {plan: corner!.plan, walls: corner!.walls} : {})}} : {})})) : []), ...extraTowers.flatMap(x => Array.from({length: count}, (_, m) => ({leftM: round(flipX(place(m, x.span[0], x.span[1] - x.span[0]), x.span[1] - x.span[0])), widthM: round(x.span[1] - x.span[0]), bottomM: round(bodyEaves), topM: x.top, cap: x.t.cap, ...(x.t.finish === 'stone' ? {finish: 'stone' as const} : {})})))]} : {}), ...(measuredEaves !== undefined ? {measuredEaves: true} : {}),
      ...(canopy ? {canopy} : {}),
      ...(retailVoids ? {retailVoids: canopy ? retailVoids.map(v => ({...v, canopySoffitM: canopy.bottomM, ...(canopy.luifel ? {signs: luifelSignSlots(canopy.luifel, canopy.bottomM)} : canopy.ledge ? {signs: ledgeSignSlots(canopy.bottomM)} : {})})) : retailVoids} : {}),
      ...(lisenes ? {lisenes} : {}),
      ...(erker?.oriel ? {erker: {leftM: round(flipX(erker.leftM, erker.widthM)), widthM: erker.widthM, frontWidthM: erker.oriel.frontWidthM, depthM: erker.oriel.depthM, topM: erker.topM, cap: 'none' as const,
        oriel: {paintedStoreys: erker.oriel.paintedStoreys, ...(erker.oriel.paintFrom !== undefined ? {paintFrom: erker.oriel.paintFrom} : {}), console: erker.oriel.console, footM: erker.oriel.footM, storeys: erker.storeys, ...(erker.oriel.consoleCorbel ? {consoleCorbel: erker.oriel.consoleCorbel} : {}), ...(erker.oriel.twinLeftM !== undefined ? {twinLeftM: round(flipX(erker.oriel.twinLeftM, erker.widthM))} : {})}}}
      : erker ? {erker: erker.hoods ? {leftM: round(flipX(erker.leftM, erker.widthM)), widthM: erker.widthM, frontWidthM: erker.widthM, depthM: DE_BAARSJES.boxDepthM, topM: erker.topM, cap: 'none' as const, finish: 'painted' as const, hoods: erker.hoods}
        : {leftM: round(flipX(erker.leftM, erker.widthM)), widthM: erker.widthM, frontWidthM: erker.plan ? erker.widthM : round(erker.widthM - 2 * ERKER.returnM), depthM: erker.plan ? Math.max(...erker.plan.map(p => p[1])) : ERKER.depthM, topM: erker.topM, cap: front.bayWindows!.cap ?? 'none', ...(front.bayWindows!.finish ? {finish: front.bayWindows!.finish} : {}), ...(erker.plan ? {plan: erker.plan} : {})}} : {}),
      ...(timberBalconies ? {timberBalconies} : {}), ...(stoops ? {stoops} : {}), ...(balconyHoods.length ? {balconyHoods} : {}), ...(front.balconyRun ? {balconyRun: balconyRunFor(front.balconyRun, layout, width)} : {})});
  }
  // The corner tower's body stands on the lower of the two fronts' eaves, to the shared top.
  if (corner) for (const r of reports) for (const t of r.towers ?? []) if (t.corner) { t.bottomM = corner.bottomM; t.topM = corner.topM!; }
  house.eavesHeightM = surveyed(round(Math.max(mainEaves, survey.shellTopM)));
  house.gable = seen(GABLE_TYPE[intent.fronts[0].gable]);
  const recipe: CanalHouseRecipe = {
    schemaVersion: 1, id: intent.id, house, observations: [bagObservation, ...photoObservations],
    shellTopM: surveyed(survey.shellTopM), footprint: surveyed(polygons), palette: seen(paletteFor(intent)),
    roof: surveyed(survey.roof), elevations, ...(intent.roof.stepWeld ? {stepWeld: true} : {}),
    simplifications: ['Facade metres fitted from intent counts and 3DBAG heights by fixed proportion rules; not rectified from photos.', ...warnings],
  };
  return {recipe, anchorRD: anchor, facts, report: {fronts: reports, warnings, roofAllowanceM: intent.fronts.some(f => f.dormers) ? 1.9 : 0, ...(cleanup.report.actions.length ? {roofCleanup: cleanup.report} : {})}};
}

/**
 * Brick course banding (`bands: courses`): the `courseStoreys` laid whole in the band brick (a 4 cm facing the library
 * cuts around the openings), and 2-3 thin raised courses (5 cm high, 11 cm apart, 7 cm proud) from 5 cm over the window
 * heads of every storey above the ground. A multi-bay erker interrupts both on its storeys. Facade-x metres.
 */
function brickCourses(front: FrontIntent, layout: Layout, width: number, flipX: (x: number, w: number) => number): CanalhouseFacadeBlock[] {
  const school = layout.school!, heights = layout.storeyHeights.slice(layout.groundBase > 0 ? 1 : 0), full = Math.floor(width * 1000) / 1000, out: CanalhouseFacadeBlock[] = [];
  const erker = school.erker, gap = erker ? [flipX(erker.leftM, erker.widthM) - 0.01, flipX(erker.leftM, erker.widthM) + erker.widthM + 0.01] : null;
  const runs = (s: number): [number, number][] => gap && erker!.storeys.includes(s) ? ([[0, gap[0]], [gap[1], full]] as [number, number][]).filter(([a, b]) => b - a > 0.1) : [[0, full]];
  const push = (id: string, s: number, bottom: number, height: number, depth: number) => runs(s).forEach(([a, b], k, all) =>
    out.push({id: all.length > 1 ? `${id}-${k}` : id, leftM: round(Math.max(0, a)), bottomM: round(bottom), widthM: Math.floor((Math.min(full, b) - Math.max(0, a)) * 1000) / 1000, heightM: round(height), depthM: depth, surface: 'accent'}));
  for (const s of front.courseStoreys ?? []) push(`course-band-s${s}`, s, school.bottoms[s], heights[s], 0.04);
  for (let s = 1; s < heights.length; s++) {
    const head = school.heads[s] ?? school.bottoms[s] + heights[s] * 0.82, n = heights[s] < 2.8 ? 2 : 3;
    const limit = s + 1 < heights.length ? school.bottoms[s] + heights[s] + heights[s + 1] * 0.12 : school.bottoms[s] + heights[s] - 0.02;
    for (let k = 0; k < n; k++) { const bottom = head + 0.05 + k * 0.11; if (bottom + 0.05 > limit) break; push(`course-s${s}-${k}`, s, bottom, 0.05, 0.07); }
  }
  return out;
}

/**
 * Lisenes on bay boundaries (`lisenes.at`): a whole lisene `width` m wide centred on each listed edge of the shared grid,
 * from the top of the ground storey (or the canopy) to 0.3 m under the body eaves, or to 0.05 m under the floor of
 * `stopStorey`. Facade x.
 */
function innerLisenes(front: FrontIntent, layout: Layout, width: number, bodyEaves: number, parapetM: number | null, canopy: {bottomM: number; thicknessM: number} | undefined, flipX: (x: number, w: number) => number, warnings: string[]) {
  const l = front.lisenes!;
  if (!l.at?.length) return [];
  const w = l.breadth ?? 0.45, g0 = layout.groundBase > 0 ? 1 : 0;
  const floorOf = (s: number) => layout.groundBase + layout.storeyHeights.slice(g0, g0 + s).reduce((a, b) => a + b, 0);
  const bottomM = round(canopy ? canopy.bottomM + canopy.thicknessM : floorOf(1));
  const topM = round(l.stopStorey !== undefined ? floorOf(l.stopStorey) - 0.05 : parapetM !== null ? bodyEaves - parapetM + 0.3 : bodyEaves - 0.3);
  if (topM - bottomM < 2) { warnings.push(`${front.id}: inner lisenes have no height (${bottomM}..${topM} m)`); return []; }
  return l.at.map(k => {
    const centre = layout.bayEdges[k], left = clamp(centre - w / 2, 0.05, width - w - 0.05);
    return {leftM: round(flipX(left, w)), widthM: w, bottomM, topM, party: null};
  });
}

/**
 * Under a rigid canopy the shop piers (`shop-pier-*`) stop at the canopy's underside: the pui ends there, and over the
 * canopy stand the glass-block band and the lisenes. Run to the first floor they stood 1.5 cm from the lisenes' feet
 * over 0.8 m at every party wall (Jan Evertsenstraat 59-87, evertsen-59-89: 2.8 m2 of coplanar overlap; evertsen-94-142)
 * and through the canopy and the band. Other blocks, and piers already under the canopy, are unchanged.
 */
export function shopPierUnderCanopy<B extends {id: string; bottomM: number; heightM: number}>(b: B, canopyBottomM: number): B {
  return b.id.startsWith('shop-pier') && b.bottomM + b.heightM > canopyBottomM + 1e-9 && canopyBottomM - b.bottomM > 1 ? {...b, heightM: round(canopyBottomM - b.bottomM)} : b;
}

/** A storey course on a front with its own brick lies on that 3 cm facing, not on the wall: 4 cm would leave them 1 cm apart. */
const COURSE_OVER_FACING_M = 0.07;
/** Depth of a painted-storey facing: 1 cm proud of the 3 cm per-front facing, so the two never share a face. */
export const PAINTED_STOREY_DEPTH_M = 0.04;
/** Band id of a painted storey (oudWest.ts `paintStoreys` finds its meshes by it). */
const PAINTED_STOREY_ID = 'painted-storey-s';
export const paintedStoreyId = (s: number) => `${PAINTED_STOREY_ID}${s}`;

/**
 * Painted storeys (`paintedStoreys`): each listed storey whole, floor to next floor (the top storey to 2 cm under the
 * eaves), as a wall facing the library cuts around the openings. Facade x; the whole front width, or the bays of
 * `axes` only (PC Hooftstraat 86: one pand of two houses, the left three axes white stucco over the right three in brick).
 */
function paintedStoreyBands(front: FrontIntent, layout: Layout, width: number, eaves: number, flipX: (x: number, w: number) => number): CanalhouseFacadeBlock[] {
  const heights = layout.storeyHeights.slice(layout.groundBase > 0 ? 1 : 0), full = Math.floor(width * 1000) / 1000;
  // `axes` [first, last]: only those grid axes are painted, from the bay edge before the first to the bay edge after
  // the last (the front's ends at the first and last axis); viewer-left numbering, mirrored into facade x like the panels.
  const axes = front.paintedStoreys!.axes, edges = layout.bayEdges;
  const span = axes ? (() => { const l = axes[0] === 0 ? 0 : edges[axes[0]], r = axes[1] + 1 >= edges.length - 1 ? width : edges[axes[1] + 1], w = Math.floor((r - l) * 1000) / 1000; return {leftM: round(flipX(l, w)), widthM: w}; })() : {leftM: 0, widthM: full};
  let acc = layout.groundBase;
  const bottoms = heights.map(h => { const b = acc; acc += h; return b; });
  return front.paintedStoreys!.storeys.filter(s => s < heights.length).map(s => {
    // `from`: brick under the paint (the paint starts at the window sills).
    const lift = front.paintedStoreys!.from ?? 0;
    const bottom = (s === 0 ? Math.max(bottoms[0], 0.3) : bottoms[s]) + lift, top = Math.min(bottoms[s] + heights[s], eaves - 0.02);
    return {id: paintedStoreyId(s), leftM: span.leftM, bottomM: round(bottom), widthM: span.widthM, heightM: round(top - bottom), depthM: PAINTED_STOREY_DEPTH_M, surface: 'wall' as const};
  }).filter(b => b.heightM > 0.1);
}

/** Band id of a painted panel (oudWest.ts `paintStoreys` gives it the panel's colour). */
export const paintedPanelId = (k: number) => `painted-panel-${k}`;

/**
 * Painted panels (`paintedStoreys.panels`): per panel a facing `breadth` wide centred on its grid axis, from the floor of
 * the first painted storey (plus `from`) to the top of the painted storeys, 1 cm proud of them; cut around the openings.
 */
function paintedPanelBlocks(front: FrontIntent, layout: Layout, width: number, eaves: number, flipX: (x: number, w: number) => number): CanalhouseFacadeBlock[] {
  const ps = front.paintedStoreys!, heights = layout.storeyHeights.slice(layout.groundBase > 0 ? 1 : 0);
  const floor = (s: number) => layout.groundBase + heights.slice(0, s).reduce((a, h) => a + h, 0), top = eaves - 0.02;
  return ps.panels!.flatMap((q, k) => {
    const s = q.fromStorey ?? ps.storeys[0], bottom = (s === 0 ? Math.max(floor(0), 0.3) : floor(s)) + (q.fromStorey === undefined ? ps.from ?? 0 : 0);
    if (s >= heights.length || top - bottom <= 0.1) return [];
    const w = Math.min(q.breadth, width - 0.1), left = Math.min(Math.max(layout.axisCentres[q.axis] - w / 2, 0.05), width - w - 0.05);
    return [{id: paintedPanelId(k), leftM: round(flipX(left, w)), bottomM: round(bottom), widthM: round(w), heightM: round(top - bottom), depthM: PAINTED_STOREY_DEPTH_M + 0.01, surface: 'wall' as const}];
  });
}

/**
 * Timber balconies (`balconies.style: timber-bracketed`): per storey, the French windows of neighbouring balcony bays form
 * one run; the platform reaches `sideM` past the run on both sides (kept 5 cm inside the front) at the storey floor.
 * Facade x (the openings are already in the facade frame).
 */
function timberBalconyRuns(front: FrontIntent, layout: Layout, openings: CanalhouseOpening[], prefix: string, width: number, warnings: string[]): NonNullable<FitReport['fronts'][number]['timberBalconies']> {
  const style = front.balconies?.style, stone = style === 'stone-console', ironB = style === 'iron-bracketed', t = stone ? STONE_BALCONY : ironB ? IRON_BALCONY : TIMBER_BALCONY, out: NonNullable<FitReport['fronts'][number]['timberBalconies']> = [];
  for (const s of [...new Set(layout.balconies.map(b => b.storey))].sort((a, b) => a - b)) {
    const bays = layout.balconies.filter(b => b.storey === s).map(b => b.bay).sort((a, b) => a - b), runs: number[][] = [];
    for (const b of bays) { const last = runs.at(-1); if (last && b === last.at(-1)! + 1) last.push(b); else runs.push([b]); }
    runs.forEach((run, k) => {
      const os = run.map(b => openings.find(o => o.id === `${prefix}s${s}-b${b}`)).filter((o): o is CanalhouseOpening => !!o);
      if (!os.length) return;
      const left = Math.max(t.endInsetM, Math.min(...os.map(o => o.leftM)) - t.sideM), right = Math.min(width - t.endInsetM, Math.max(...os.map(o => o.leftM + o.widthM)) + t.sideM);
      if (right - left < 0.8) { warnings.push(`${front.id}: ${stone ? 'stone' : ironB ? 'iron' : 'timber'} balcony s${s} is ${round(right - left, 2)} m wide; skipped`); return; }
      out.push({id: `${prefix}timber-s${s}${runs.length > 1 ? `-${k}` : ''}`, leftM: round(left), widthM: round(right - left), floorM: round(Math.min(...os.map(o => o.bottomM)) - 0.04), projectM: t.projectM, slabM: t.slabM, guardM: t.guardM, rail: front.balconies?.rail ?? (stone || ironB ? 'iron' : 'turned'), ...(stone ? {kind: 'stone-console' as const} : ironB ? {kind: 'iron-bracketed' as const} : {})});
    });
  }
  return out;
}

/** The front-wide balcony (`balconyRun`): its floor is the bottom of `storey` (0 = ground, above any basement). */
function balconyRunFor(run: NonNullable<FrontIntent['balconyRun']>, layout: Layout, width: number): NonNullable<FitReport['fronts'][number]['balconyRun']> {
  const heights = layout.storeyHeights.slice(layout.groundBase > 0 ? 1 : 0);
  const floor = layout.groundBase + heights.slice(0, run.storey).reduce((s, h) => s + h, 0);
  return {widthM: Math.floor(width * 1000) / 1000, floorM: round(floor), projectM: run.projection, slabM: run.slab ?? 0.25, guard: run.guard, guardM: run.guardRise ?? 1.0, ...(run.slabColour ? {slabColour: run.slabColour} : {})};
}

/** The storey (0 = ground) of a storey window id (`s2-b1`, `front-s2-b1a`), or null. */
const storeyOf = (id: string) => { const m = /(?:^|-)s(\d+)-b\d+[ab]?(?:-m\d+)?$/.exec(id); return m ? Number(m[1]) : null; };

/**
 * Painted stucco bands (`bands: painted`): on every band storey one band under the window sills and one at the window
 * heads, across the whole front (stone colour; the library cuts them around the openings). Sill and head lines are the
 * storey's ordinary windows (French windows and doors, which reach the floor, are left out); a storey without any uses
 * the fitted proportions. A multi-bay erker interrupts them on its storeys. Facade x.
 */
function paintedBands(front: FrontIntent, layout: Layout, openings: CanalhouseOpening[], width: number, flipX: (x: number, w: number) => number): CanalhouseFacadeBlock[] {
  const heights = layout.storeyHeights.slice(layout.groundBase > 0 ? 1 : 0), full = Math.floor(width * 1000) / 1000, out: CanalhouseFacadeBlock[] = [];
  const hs = front.bandHeights?.sill ?? PAINTED.bandSillM, hh = front.bandHeights?.head ?? PAINTED.bandHeadM, ht = front.bandHeights?.transom ?? PAINTED.bandTransomM;
  const lines = front.bandLines ?? ['sill', 'head'];
  const storeys = front.bandStoreys ?? heights.map((_, s) => s).filter(s => s > 0 || !(front.shopfront || front.groundFront));
  const erker = layout.school?.erker, gap = erker ? [flipX(erker.leftM, erker.widthM) - 0.01, flipX(erker.leftM, erker.widthM) + erker.widthM + 0.01] : null;
  let bottom = layout.groundBase;
  const bottoms = heights.map(h => { const b = bottom; bottom += h; return b; });
  for (const s of storeys) {
    const h = heights[s], b0 = bottoms[s], mine = openings.filter(o => o.kind === 'window' && storeyOf(o.id) === s && o.bottomM > b0 + 0.15);
    const sill = mine.length ? Math.min(...mine.map(o => o.bottomM)) : b0 + h * 0.22, head = mine.length ? Math.max(...mine.map(o => o.bottomM + o.heightM)) : b0 + h * 0.8;
    const transom = sill + (head - sill) * (front.bandTransomAt ?? PAINTED.transomK);
    const runs: [number, number][] = gap && erker!.storeys.includes(s) ? ([[0, gap[0]], [gap[1], full]] as [number, number][]).filter(([a, c]) => c - a > 0.1) : [[0, full]];
    // On a painted storey (`paintedStoreys`, itself a facing PAINTED_STOREY_DEPTH_M proud) the bands stand proud of the paint, not coplanar with it.
    const depth = front.paintedStoreys?.storeys.includes(s) ? PAINTED.bandDepthM + PAINTED_STOREY_DEPTH_M : PAINTED.bandDepthM;
    const push = (id: string, y: number, bh: number) => runs.forEach(([a, c], k) => out.push({id: runs.length > 1 ? `${id}-${k}` : id, leftM: round(Math.max(0, a)), bottomM: round(y), widthM: Math.floor((Math.min(full, c) - Math.max(0, a)) * 1000) / 1000, heightM: round(bh), depthM: depth, surface: 'stone'}));
    if (lines.includes('sill')) push(`painted-sill-s${s}`, Math.max(b0 + 0.02, sill - hs), Math.min(hs, sill - b0 - 0.02));
    if (lines.includes('transom')) push(`painted-transom-s${s}`, transom - ht / 2, ht);
    // Extra impost bands on this storey (`bandImposts`).
    (front.bandImposts ?? []).forEach((b, k) => { if (b.storey === s) { const bh = b.height ?? ht; push(`painted-impost-s${s}-${k}`, sill + (head - sill) * b.at - bh / 2, bh); } });
    // The head band stays under the next storey's sill band.
    const lift = front.bandHeights?.headLift ?? 0;
    if (lines.includes('head')) push(`painted-head-s${s}`, head + lift, Math.min(hh, b0 + h - head - lift - 0.02));
    // Two-tone piers (`bandPiers`, De Baarsjes): the window zone between the bands in the band brick, behind the bands.
    if (front.bandPiers) runs.forEach(([a, c], k) => out.push({id: runs.length > 1 ? `band-piers-s${s}-${k}` : `band-piers-s${s}`, leftM: round(Math.max(0, a)), bottomM: round(sill), widthM: Math.floor((Math.min(full, c) - Math.max(0, a)) * 1000) / 1000, heightM: round(head - sill), depthM: DE_BAARSJES.pierDepthM, surface: 'accent'}));
  }
  // Floor ledges (`bandFloors`): one painted ledge on the floor line of each listed storey.
  for (const s of front.bandFloors?.storeys ?? []) if (bottoms[s] !== undefined) out.push({id: `painted-floor-s${s}`, leftM: 0, bottomM: round(bottoms[s]), widthM: full, heightM: round(front.bandFloors!.courses * COURSE_M), depthM: PAINTED.bandDepthM, surface: 'stone'});
  return out.filter(b => b.heightM >= 0.04 && b.widthM > 0.1);
}

/**
 * Eared head with keystones (`windowSurround: eared-keystone`) over one window: a head band `headRunM` past both jambs,
 * an ear block standing on each end of it and keystone blocks between them (one per `keyPitchM` of window width, at least
 * one). Facade x; blocks that would leave the front are dropped.
 */
export function earedHead(o: CanalhouseOpening, id: string, width: number) {
  const p = PAINTED, top = o.bottomM + o.heightM, out: Extract<CanalhouseDressing, {kind: 'slab'}>[] = [];
  const l = Math.max(0.01, o.leftM - p.headRunM), r = Math.min(width - 0.01, o.leftM + o.widthM + p.headRunM);
  out.push({id: `head-${id}`, kind: 'slab', leftM: round(l), bottomM: round(top - 0.01), widthM: round(r - l), heightM: p.headM, depthM: p.headDepthM, surface: 'stone'});
  const keys = Math.max(1, Math.round(o.widthM / p.keyPitchM) - 1), xs = [l, ...Array.from({length: keys}, (_, k) => o.leftM + o.widthM * (k + 1) / (keys + 1) - p.blockM / 2), r - p.blockM];
  xs.forEach((x, k) => out.push({id: `${k === 0 ? 'ear-l' : k === xs.length - 1 ? 'ear-r' : `key-${k}`}-${id}`, kind: 'slab', leftM: round(x), bottomM: round(top + 0.01), widthM: p.blockM, heightM: p.blockHM, depthM: p.blockDepthM, surface: 'stone'}));
  return out;
}

/** Sill slab under one window (`windowSills: consoles`) on two console blocks. Facade x. */
export function consoleSill(o: CanalhouseOpening, id: string, width: number) {
  const p = PAINTED, l = Math.max(0.01, o.leftM - p.sillRunM), r = Math.min(width - 0.01, o.leftM + o.widthM + p.sillRunM), y = o.bottomM - p.sillM + 0.01;
  const out: Extract<CanalhouseDressing, {kind: 'slab'}>[] = [{id: `sill-${id}`, kind: 'slab', leftM: round(l), bottomM: round(y), widthM: round(r - l), heightM: p.sillM, depthM: p.sillDepthM, surface: 'stone'}];
  if (y - p.consoleHM > 0.05) for (const [side, x] of [['l', l + 0.04], ['r', r - 0.04 - p.consoleWM]] as const)
    out.push({id: `console-${side}-${id}`, kind: 'slab', leftM: round(x), bottomM: round(y - p.consoleHM), widthM: p.consoleWM, heightM: p.consoleHM, depthM: p.consoleDepthM, surface: 'stone'});
  return out;
}

/** Rigid canopy of one front (facade x): its own height at the shop-glass head, or its `continuity.canopy` group's (facts.canopyM). */
function rigidCanopy(front: FrontIntent, layout: Layout, width: number, mirrored: boolean, fascia: FasciaRect | undefined, group: {bottomM: number; joinLeft: boolean; joinRight: boolean} | undefined, warnings: string[], glassBlockColour?: string): NonNullable<FitReport['fronts'][number]['canopy']> {
  const aw = front.shopfront!.awning!, c = RIGID_CANOPY;
  const bottom = group?.bottomM ?? round(canopyHead(layout, fascia) + luifelStripM(aw));
  const from = (aw.extent?.from ?? 0) * width, to = (aw.extent?.to ?? 1) * width;
  const left = group?.joinLeft ? 0 : Math.max(c.endInsetM, Math.min(from, to)), right = group?.joinRight ? width : Math.min(width - c.endInsetM, Math.max(from, to));
  const sill = Math.min(Infinity, ...layout.openings.filter(o => /^s1-/.test(o.id)).map(o => o.bottomM));
  if (bottom + c.thicknessM > sill - 0.03) warnings.push(`${front.id}: rigid canopy top ${round(bottom + c.thicknessM, 2)} m reaches the first-storey sills (${round(sill, 2)} m)`);
  if (bottom + c.thicknessM - c.fasciaM < 2.2) warnings.push(`${front.id}: rigid canopy fascia ${round(bottom + c.thicknessM - c.fasciaM, 2)} m above the street (< 2.2 m)`);
  // Glass-block band: in the wall between the canopy and the first-storey sills, brick piers kept at the ends.
  let glassBlocks: NonNullable<FitReport['fronts'][number]['canopy']>['glassBlocks'];
  if (aw.glassBlocks) {
    const rows = typeof aw.glassBlocks === 'object' ? aw.glassBlocks.rows : 0, panel = typeof aw.glassBlocks === 'object' ? aw.glassBlocks.panel : undefined;
    const b0 = bottom + c.thicknessM + 0.02, b1 = rows ? Math.min(b0 + rows * DE_BAARSJES.glassBlockM, (Number.isFinite(sill) ? sill : Infinity) - 0.05) : Math.min(b0 + 1.1, (Number.isFinite(sill) ? sill : b0 + 1.1) - 0.08);
    // The brick pier between two bands is half a brick wide on 43-73; the light-jointed bands and the white cladding run on past it.
    const pier = aw.luifel && (panel || aw.luifel.joints !== 'dark') ? 0.07 : 0.25, gl = left + (group?.joinLeft ? pier : 0.05), gr = right - (group?.joinRight ? pier : 0.05);
    if (b1 - b0 < 0.4 || gr - gl < 0.6) warnings.push(`${front.id}: no room for the glass-block band (${round(b1 - b0, 2)} m high, ${round(gr - gl, 2)} m wide)`);
    else glassBlocks = {leftM: round(mirrored ? width - gr : gl), widthM: round(gr - gl), bottomM: round(b0), topM: round(b1), cellM: 0.2, ...(rows && glassBlockColour ? {colour: swatch(glassBlockColour)} : {}), ...(panel ? {panel: swatch(panel)} : {})};
  }
  return {leftM: round(mirrored ? width - right : left), widthM: round(right - left), bottomM: round(bottom), projectM: c.projectM, thicknessM: c.thicknessM, fasciaM: c.fasciaM, fasciaDepthM: c.fasciaDepthM,
    partyStart: !!(mirrored ? group?.joinRight : group?.joinLeft), partyEnd: !!(mirrored ? group?.joinLeft : group?.joinRight), colour: swatch(aw.colour), fasciaColour: swatch(aw.fasciaColour ?? aw.colour), ...(glassBlocks ? {glassBlocks} : {}), ...(aw.luifel ? {projectM: LUIFEL.projectM, luifel: aw.luifel} : {}), ...(aw.ledge ? {projectM: LEDGE.projectM, thicknessM: LEDGE.thicknessM, fasciaM: LEDGE.thicknessM, ledge: true as const} : {})};
}
/** The frosted strip a `nose` luifel keeps between the shop head and its soffit (0 for every other canopy). */
const luifelStripM = (aw: ShopAwningIntent) => (aw.luifel?.edge === 'nose' ? LUIFEL.strip.heightM : 0);
/** Underside of a rigid canopy: 2 cm over the shop-glass head, or over the fascia board when the shop has one. */
const canopyHead = (layout: Layout, fascia: FasciaRect | undefined) => round((fascia ? fascia.bottomM + fascia.heightM : layout.shopGlass![1]) + RIGID_CANOPY.clearM);

/**
 * A corner tower on a multi-front pand: its plan (recipe-local), the plan edges that need a body wall (the edges in the
 * two front planes are the fronts themselves, which rise), and how far along each front from its corner end it reaches.
 */
interface CornerTower { rise: number; cap: NonNullable<FrontIntent['tower']>['cap']; plan: CanalhousePoint[]; walls: number[]; fronts: Map<string, {end: 'left' | 'right'; role: 'owner' | 'partner'; spanM: number}>; topM?: number; bottomM: number }
/**
 * The tower square stands on the corner of the two front PLANES: their shared footprint vertex, or (a chamfered corner,
 * fronts ending up to 3 m short of the planes' intersection) the intersection, with the chamfer cut off the square and
 * closed by a body wall. Side clamp(0.3 x the shorter front, 2.4, 4.2) m along each plane.
 */
function cornerTowerPlan(pieces: {front: FrontIntent; endpoints: [number[], number[]]}[], polygons: {outer: CanalhousePoint[]}[], toLocal: (p: number[]) => CanalhousePoint, warnings: string[]): CornerTower | null {
  const owner = pieces.find(p => p.front.tower?.corner);
  if (!owner) return null;
  const skip = (why: string) => { warnings.push(`${owner.front.id}: tower.corner: ${why}; tower skipped`); return null; };
  const len = (p: typeof owner) => Math.hypot(p.endpoints[1][0] - p.endpoints[0][0], p.endpoints[1][1] - p.endpoints[0][1]);
  const dist = (a: number[], b: number[]) => Math.hypot(a[0] - b[0], a[1] - b[1]);
  // The partner: the front whose end is nearest one of this front's ends (within 3 m), preferring another street.
  let hit: {partner: typeof owner; i: number; j: number; d: number} | null = null;
  for (const p of pieces) if (p !== owner) for (const i of [0, 1]) for (const j of [0, 1]) {
    const d = dist(owner.endpoints[i], p.endpoints[j]) + (p.front.street === owner.front.street ? 100 : 0);
    if (d <= 3 && (!hit || d < hit.d)) hit = {partner: p, i, j, d};
  }
  if (!hit) return skip('no other front ends within 3 m of this front\'s ends');
  const {partner, i, j} = hit, short = Math.min(len(owner), len(partner)), side = round(clamp(0.3 * short, 2.4, 4.2));
  const Eo = toLocal(owner.endpoints[i]), Ep = toLocal(partner.endpoints[j]);
  const away = (p: typeof owner, k: number) => { const a = toLocal(p.endpoints[k]), b = toLocal(p.endpoints[1 - k]), l = dist(a, b); return [(b[0] - a[0]) / l, (b[1] - a[1]) / l]; };
  const uO = away(owner, i), uP = away(partner, j), chamfer = dist(Eo, Ep) > 0.3;
  let C: number[] = Eo;
  if (chamfer) {
    // Intersection of the two front lines: Eo - uO*a = Ep - uP*b.
    const det = -uO[0] * uP[1] + uO[1] * uP[0];
    if (Math.abs(det) < 0.2) return skip('the two fronts are nearly parallel');
    const dx = Ep[0] - Eo[0], dz = Ep[1] - Eo[1], a = (dx * uP[1] - dz * uP[0]) / det, b = (uO[1] * dx - uO[0] * dz) / det;
    if (!(a >= 0 && a <= 3 && b >= 0 && b <= 3)) return skip('the fronts do not end short of a common corner (chamfer > 3 m)');
    C = [Eo[0] - uO[0] * a, Eo[1] - uO[1] * a];
  }
  const spanO = side - dist(C, Eo), spanP = side - dist(C, Ep);
  if (side > short - 0.3 || spanO < 1 || spanP < 1) return skip(`a ${side} m tower does not fit (${round(short, 2)} m front, ${round(dist(C, Eo), 2)}/${round(dist(C, Ep), 2)} m chamfer)`);
  const at = (a: number, b: number) => [round(C[0] + uO[0] * a + uP[0] * b, 4), round(C[1] + uO[1] * a + uP[1] * b, 4)] as CanalhousePoint;
  const plan = chamfer ? [[round(Eo[0], 4), round(Eo[1], 4)] as CanalhousePoint, at(side, 0), at(side, side), at(0, side), [round(Ep[0], 4), round(Ep[1], 4)] as CanalhousePoint] : [at(0, 0), at(side, 0), at(side, side), at(0, side)];
  const centre = [plan.reduce((s, p) => s + p[0], 0) / plan.length, plan.reduce((s, p) => s + p[1], 0) / plan.length];
  if (!polygons.some(poly => pointInRing(centre, poly.outer))) return skip('the corner is re-entrant (the tower plan lies outside the footprint)');
  return {rise: owner.front.tower!.rise, cap: owner.front.tower!.cap, plan, walls: chamfer ? [1, 2, 4] : [1, 2], bottomM: Infinity,
    fronts: new Map([[owner.front.id, {end: i ? 'right' : 'left', role: 'owner', spanM: round(spanO)}], [partner.front.id, {end: j ? 'right' : 'left', role: 'partner', spanM: round(spanP)}]])};
}

/** A hex colour with every channel scaled by `k`. */
const shadeHex = (hex: string, k: number) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * k).toString(16).padStart(2, '0')).join('');
export function paletteFor(intent: CanalHouseIntent, front?: FrontIntent) {
  const p = {...intent.palette, ...(front?.palette ?? {})}, roof = ROOF_COLOURS[intent.roof.material];
  const shopFront = (front ?? intent.fronts.find(f => f.shopfront))?.shopfront, groundFront = (front ?? intent.fronts.find(f => f.groundFront))?.groundFront;
  // A historic ground front paints its piers/posts/beam in `shop` (default: the frame colour).
  const shop = shopFront?.colour ?? (groundFront ? groundFront.colour ?? p.frame : undefined);
  const awningFront = (front ?? intent.fronts.find(f => f.shopfront?.awning && f.shopfront.awning.style !== 'none'))?.shopfront?.awning, awning = awningFront && awningFront.style !== 'none' ? awningFront.colour : undefined;
  // A dark tympanum without a band brick: the wall colour in shadow.
  const darkTymp = (front ? [front] : intent.fronts).some(f => f.windowHead?.tympanum === 'dark'), dark = !p.band && darkTymp;
  return {wall: swatch(p.brick), roof: roof.steep, trim: swatch(p.frame), glass: GLASS, door: swatch(p.door), stone: swatch(p.stone ?? 'sandstone'), joinery: swatch(p.sash ?? p.frame),
    ...(p.band ? {accent: swatch(p.band)} : {}), ...(dark ? {accent: shadeHex(swatch(p.brick), DARK_TYMPANUM_K)} : {}), ...(!p.band || !darkTymp ? {} : {shade: shadeHex(swatch(p.brick), DARK_TYMPANUM_K)}), ...(shop ? {shop: swatch(shop)} : {}), ...(awning ? {awning: swatch(awning)} : {})};
}

/** `doorLeaf` (mieris-14-22): the door's leaves, raised panels and glazed upper part. */
/** `panelShadow` (Round A item 6): the panel ring drawn at this share of the door colour, the recessed panel's shadow line. */
export const DOOR_LEAF = {archRise: 0.15, panelFrameM: 0.035, panelReliefM: 0.02, panelFieldM: 0.008, glassGapM: 0.02, panelShadow: 0.55} as const;
export function doorLeafOpenings(d: NonNullable<FrontIntent['doorLeaf']>, left: number, y: number, w: number, doorH: number): CanalhouseOpening[] {
  const two = d.leaves !== 1, bars = two ? [.5] : [];
  const lowH = d.glazedUpper ? round(doorH * (1 - d.glazedUpper)) : doorH;
  // Panels on each leaf (normalised to the opening inside its trim): one tall field under a glazed upper, else two stacked.
  const xs: [number, number][] = two ? [[0.07, 0.36], [0.57, 0.36]] : [[0.14, 0.72]];
  const ys: [number, number][] = d.glazedUpper ? [[0.1, 0.78]] : [[0.07, 0.4], [0.53, 0.4]];
  const panels: CanalhouseDoorPanel[] = d.panels ? xs.flatMap(([px, pw]) => ys.map(([py, ph]) => ({rect: [px, py, pw, ph] as [number, number, number, number], frameWidthM: DOOR_LEAF.panelFrameM, reliefM: DOOR_LEAF.panelReliefM, fieldReliefM: DOOR_LEAF.panelFieldM, frameSurface: 'door' as const, shadow: DOOR_LEAF.panelShadow}))) : [];
  const out: CanalhouseOpening[] = [{id: 'door', kind: 'door', leftM: left, bottomM: y, widthM: w, heightM: lowH, trimWidthM: 0.08, verticalBars: bars, paneSurface: 'door', frameSurface: 'trim', barSurface: 'trim', ...(panels.length ? {panels} : {})}];
  if (d.glazedUpper) out.push({id: 'door-glass', kind: 'window', leftM: left, bottomM: round(y + lowH + DOOR_LEAF.glassGapM), widthM: w, heightM: round(doorH - lowH - DOOR_LEAF.glassGapM), trimWidthM: 0.06,
    verticalBars: two ? [.25, .5, .75] : [.5], horizontalBars: [.5], frameSurface: 'door', barSurface: 'door'});
  return out;
}

/** `kind: large` fit (3DBAG walls → facade systems per wall group); lives in fitLarge.ts. */
export {fitLarge, type LargeBuildingRecipe, type LargeFitReport} from './fitLarge.ts';

/**
 * Shop-glass extras of a measured luxury front (`shopfront.display`, `shopfront.head`; PC Hooftstraat 2026-11-22): the lit
 * display's measured pane colour and an arched head over the span. Empty when neither is set (byte-identical). Pure.
 */
export function shopDisplay(sf: {display?: string; head?: 'round' | 'segmental'}, widthM: number, heightM: number): Partial<CanalhouseOpening> {
  const out: Partial<CanalhouseOpening> = {};
  if (sf.display) out.paneTint = sf.display.toLowerCase();
  if (sf.head) {
    // pane width = span - 2 x 0.08 trim; a round head is the half pane, never more than 0.45 of the glass height
    const pane = widthM - 0.16, rise = sf.head === 'round' ? pane / 2 : 0.18 * widthM;
    out.head = 'segmental';
    out.headRiseM = round(Math.min(rise, 0.45 * heightM), 3);
  }
  return out;
}

/**
 * Dormers beside a raised crown on part of the front (`crownAt` / `crownBays` with a crown over the eaves): when an evenly
 * spaced dormer would stand through the crown (more than 5 cm of overlap), the `k` dormers are spread over the roof left and
 * right of it instead, shared by width, each span holding its dormers evenly with at least 0.15 m to the crown and the
 * party walls; dormers that find no room are dropped (`dropped`). null when no evenly spaced dormer touches the crown, so
 * such fronts stay byte-identical. Van Baerlestraat 22-30 (baerle-22-30 122051): two dormers on a 13.7 m front with its
 * point crown on 0.3-0.7 stood half inside the crown wall (install audit opening-outside 2.9 m2).
 */
export function dormersBesideCrown(k: number, w0: number, mw: number, crown: [number, number], even: (i: number) => {left: number; w: number}): {spans: {left: number; w: number}[]; dropped: number} | null {
  if (!Array.from({length: k}, (_, i) => even(i)).some(d => Math.min(crown[1], d.left + d.w) - Math.max(crown[0], d.left) > 0.05)) return null;
  const free = [[0, crown[0]], [crown[1], mw]].map(([a, b]) => ({a, b, fits: Math.max(0, Math.floor((b - a - 0.15) / (w0 + 0.15)))}));
  const total = free[0].b - free[0].a + free[1].b - free[1].a;
  let left = Math.min(free[0].fits, Math.round(k * (free[0].b - free[0].a) / Math.max(total, 1e-9)));
  let right = Math.min(free[1].fits, k - left);
  left = Math.min(free[0].fits, k - right);
  const spans: {left: number; w: number}[] = [];
  for (const [n, f] of [[left, free[0]], [right, free[1]]] as const) {
    const g = (f.b - f.a - n * w0) / (n + 1);
    for (let i = 0; i < n; i++) spans.push({left: f.a + g + i * (w0 + g), w: w0});
  }
  return {spans, dropped: k - spans.length};
}

/** The surface a dormer's body is drawn in: host material (stone, wall, roof) or opening trim (`trim`). */
export function dormerWallSurface(body: FrontIntent['dormerBody'], style: string): 'stone' | 'roof' | 'wall' | 'trim' {
  return body === 'zinc-band' ? 'stone' : body === 'zinc' ? 'roof' : style === 'box' && body !== 'stone' || body === 'brick' ? 'wall' : body === 'stone' || body === 'timber' ? 'stone' : 'trim';
}
/** Depth of a dormer the fit draws (m) and of a mansard's flat top behind its face (historicPasses.ts addMansards). */
export const DORMER_DEPTH_M = 1.3, MANSARD_TOP_DEPTH_M = 1.2;
/**
 * A plain dormer on a mansard (`roofFront: 'mansard'`) whose ridge would stand over the mansard's flat top while its back end
 * lies inside that top: the roof rise that keeps the ridge 2 cm under the top (never under 0). Every other case returns `rise`.
 */
export function dormerRiseUnderMansardTop(rise: number, d: {style: string; mansard?: {bottomM: number; heightM: number; setbackM: number}; footM: number; heightM: number; setbackM: number}): number {
  const m = d.mansard;
  if (!m || d.style !== 'plain' || !(rise > 0)) return rise;
  const top = m.bottomM + m.heightM;
  if (d.footM + d.heightM + rise <= top || d.setbackM + DORMER_DEPTH_M >= m.setbackM + MANSARD_TOP_DEPTH_M) return rise;
  return Math.round(Math.max(0, top - 0.02 - d.footM - d.heightM) * 1000) / 1000;
}
