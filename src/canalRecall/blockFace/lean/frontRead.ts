/**
 * Lean face pipeline, round 3: the front read (pure). One cheap model call per face reads, per plot, two inputs the
 * strip measurement code gets wrong, on a ruler-marked crop of the face's top:
 *   - the wall family by eye (David 2026-11-14, wall colour by judgement): red-orange, red-brown, brown, yellow, dark or
 *     painted. The measured colour is then kept inside that family (wallFit.ts `family`); the model never writes a hex.
 *   - the cornice line: where the front wall's crowning cornice or gutter ends and the roof begins. The skyline reads the
 *     top of whatever stands against the sky, which on a front with a visible roof slope over the cornice is the roof
 *     ridge, a dormer or bare branches (schuyt-18-34: skyline 11.8-13.2 m, cornice 11.05 m; nassau-145-152: 15.7-17.2 m,
 *     cornice 15.0-15.5 m; the lane-authored faces' measured eaves are the answer key, calibrate-front-read.ts).
 * The call and its images are scripts/block-face/lean/front-read.ts.
 */
import {labToRgb, rgbToLab, type Rgb} from '../../look/brickTone.ts';
import {toHex} from '../wallColour.ts';

/** The families the front read's model chooses from (its schema enum; unchanged so cached reads stay valid). */
export const READ_FAMILIES = ['red-orange', 'red-brown', 'brown', 'yellow', 'dark', 'painted'] as const;
/**
 * Every wall family: the read's, plus `grey-buff` (round 17), which only the balanced check assigns (the grey-buff rule,
 * cronj-1-17 plots 1-4): a grey, faintly warm brick around L* 60, C* 5 that neither brown (C* from 8) nor yellow (C* from
 * 18) holds; drawn into brown or yellow it came out brown or yellow, two plots of one design in two tints.
 */
export const WALL_FAMILIES = [...READ_FAMILIES, 'grey-buff'] as const;
export type WallFamily = typeof WALL_FAMILIES[number];

/**
 * Each family as a box in CIE Lab cylinder coordinates (L*, chroma C*, hue angle in degrees), as photographed on a
 * neutral (white-balanced) day. `painted` has no box: paint can be any colour, the measurement stands.
 * Set from the lane-authored palettes David liked: schuyt-18-34's red-orange fronts (#9a6a50..#a87a5a: L* 48-55,
 * C* 26-33, hue 53-60), bilder-236022-167243's red-brown (#5a3a30, #4e3027: L* 23-28, C* 17-18, hue 42-43) and
 * nassau-145-152's subdued red-brown and tan (#886957, #957d73: C* 12-18).
 */
export const FAMILY_BOX: Record<Exclude<WallFamily, 'painted'>, {L: [number, number]; C: [number, number]; hue: [number, number]}> = {
  'red-orange': {L: [40, 62], C: [24, 45], hue: [35, 62]},
  'red-brown': {L: [22, 46], C: [12, 34], hue: [28, 58]},
  brown: {L: [24, 52], C: [8, 24], hue: [50, 80]},
  yellow: {L: [55, 82], C: [18, 48], hue: [68, 98]},
  dark: {L: [8, 30], C: [0, 12], hue: [0, 360]},
  'grey-buff': {L: [52, 72], C: [2, 12], hue: [60, 105]},
};
/** Families the lightness rule may move a read into: not `grey-buff`, which only the grey-buff rule assigns. */
const LIGHT_TARGETS = (Object.keys(FAMILY_BOX) as Exclude<WallFamily, 'painted'>[]).filter(f => f !== 'grey-buff');

const lch = (lab: readonly number[]) => ({L: lab[0], C: Math.hypot(lab[1], lab[2]), hue: (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360});
const clampN = (v: number, [a, b]: readonly [number, number]) => Math.max(a, Math.min(b, v));
/** The hue in [a, b] nearest to h (degrees, circular). */
function clampHue(h: number, [a, b]: readonly [number, number]): number {
  if (b - a >= 360 || (h >= a && h <= b)) return h;
  const d = (x: number) => Math.min(Math.abs(h - x), 360 - Math.abs(h - x));
  return d(a) <= d(b) ? a : b;
}

/** Is a Lab colour inside a family's box? `painted` holds anything. */
export function inFamily(lab: readonly number[], family: WallFamily): boolean {
  if (family === 'painted') return true;
  const box = FAMILY_BOX[family], c = lch(lab), e = 1e-6;
  return c.L >= box.L[0] - e && c.L <= box.L[1] + e && c.C >= box.C[0] - e && c.C <= box.C[1] + e && Math.abs(clampHue(c.hue, [box.hue[0] - e, box.hue[1] + e]) - c.hue) < 1e-9;
}

/** How far a Lab colour lies outside a family's box (0 inside): L*, chroma (x1.5) and hue (x0.5, degrees) overshoots. */
export function familyDistance(lab: readonly number[], family: Exclude<WallFamily, 'painted'>): number {
  const box = FAMILY_BOX[family], c = lch(lab);
  const over = (v: number, [a, b]: readonly [number, number]) => v < a ? a - v : v > b ? v - b : 0;
  const dh = box.hue[1] - box.hue[0] >= 360 ? 0 : Math.abs(clampHue(c.hue, box.hue) - c.hue);
  return Math.hypot(over(c.L, box.L), over(c.C, box.C) * 1.5, Math.min(dh, 360 - dh) * 0.5);
}

/**
 * Round 13 (hondecoeter-18-30, wenslauer-1-35): the family by eye checked against the wall measured on the strip and
 * white-balanced on its own white paint (colourPatch.ts whiteGains). Only two confusions are overruled; a blanket nearest
 * box is not a family reader: measured against the boxes (set from drawn palettes), 60 of 140 ring plots read brown where
 * the eye said red-brown, maes-113-121 and mieris-14-22 among them, and their drawn red-brown is liked.
 *   1. Lightness the read family cannot have: the balanced wall lies `lightOver` or more outside the family's L* range
 *      (hondecoeter plots 1-3: sunlit buff at L* 86-91 read red-brown, L* 22-46, drawn #8b5942): the nearest family.
 *   2. Overcast buff: read yellow, the balanced wall inside the brown box and `yellowUnder` or more under the yellow
 *      L* range (wenslauer plots 3-4: L* 43-48, C* 20-22, hue 75, lifted into the yellow box and drawn #d3ae81): brown,
 *      so the wall is drawn as the photo shows it.
 * Crushed walls (L* under `minL`) and `painted` reads keep the eye's family.
 */
/**
 * `lightClipMax` (round 14): the lightness rule reads only a wall that is not clipped. hondecoeter-18-30 plots 1-3 (walls
 * 4-14 % clipped, mean luma 161-187, low sun) balanced to L* 86-91 and flipped to yellow; the brick is salmon-red washed
 * out by the sun, as the judge and a crop say. A clipped wall's lightness is the exposure's, not the brick's.
 */
/*
 * `greyC` / `greyOver` (round 16, cronj-1-17 plots 1-4): grey-buff brick read red-brown. Balanced, the walls measure
 * L* 56-63 at C* 4-10: greyer than any red-brown brick (C* from 12) and lighter than its box (L* to 46), 19-26 off it
 * by familyDistance, yet the light rule reads L* alone (10-17 over the box, under its 20) and flipped none. Over the 171
 * front-read plots of 98 faces no other red-brown read is under C* 10.5 and over L* 51 (the nearest: mieris-14-22 plot 5
 * and mieris-24-30 plot 3 at C* 11, maes-113-121 plot 4 at L* 51). Per plot, like the overcast rule; since round 17 to
 * the `grey-buff` family (round 16 took the nearest of brown and yellow). No clip guard: washed-out red brick keeps its chroma (hondecoeter-18-30 plots 1-3, 4-14 % clipped,
 * C* 14-19), and cronj's plots 2-3 are 6-12 % clipped by their white frames.
 */
export const FAMILY_CHECK = {lightOver: 20, yellowUnder: 5, minL: 15, run: 2, darkBrickC: 8, lightClipMax: 0.03, greyC: 1.5, greyOver: 5} as const;
export function balancedFamily(lab: readonly number[], read: WallFamily, c = FAMILY_CHECK, exposure?: {clippedShare: number} | null): {family: WallFamily; changed: boolean; why: string; rule?: FamilyRule} {
  if (read === 'painted' || lab[0] < c.minL) return {family: read, changed: false, why: read === 'painted' ? 'painted' : 'crushed'};
  const L = lab[0], box = FAMILY_BOX[read], why = `balanced L*${L.toFixed(0)} C*${Math.hypot(lab[1], lab[2]).toFixed(0)} hue ${((Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360).toFixed(0)}`;
  if ((L - box.L[1] >= c.lightOver || box.L[0] - L >= c.lightOver) && !(exposure && exposure.clippedShare > c.lightClipMax)) {
    const best = LIGHT_TARGETS.map(f => [f, familyDistance(lab, f)] as const).sort((a, b) => a[1] - b[1])[0][0];
    if (best !== read) return {family: best, changed: true, rule: 'light', why: `${why}: outside ${read}'s L* ${box.L.join('-')} by ${Math.max(L - box.L[1], box.L[0] - L).toFixed(0)}`};
  }
  const C = Math.hypot(lab[1], lab[2]);
  if (read === 'red-brown' && C <= box.C[0] - c.greyC && L > box.L[1] + c.greyOver) {
    return {family: 'grey-buff', changed: true, rule: 'grey-buff', why: `${why}: greyer and lighter than red-brown brick (C* under ${box.C[0]}, L* over ${box.L[1]}), grey-buff`};
  }
  if (read === 'yellow' && box.L[0] - L >= c.yellowUnder && familyDistance(lab, 'brown') === 0) return {family: 'brown', changed: true, rule: 'overcast', why: `${why}: buff under an overcast sky, ${(box.L[0] - L).toFixed(0)} under yellow's L* and inside brown`};
  // wenslauer-1-35 plots 5-8 (round 13): dark brown brick read `dark` (the vocabulary's black or anthracite paint) drew
  // neutral grey #3c3c3c-#434343; the balanced wall keeps a brown hue (C* 10-11, hue 63-80) inside brown's box.
  if (read === 'dark' && Math.hypot(lab[1], lab[2]) >= c.darkBrickC && familyDistance(lab, 'brown') === 0) return {family: 'brown', changed: true, rule: 'dark-brick', why: `${why}: a dark wall with brick's hue, inside brown`};
  return {family: read, changed: false, why};
}

/**
 * The face's families after the balanced check: a lightness overrule (rule 1) stands only on a run of `run` or more
 * neighbouring plots that all take it (hondecoeter plots 1-3, one sunlit row); a lone plot that light is one washed-out
 * panorama (mieris-14-22 plot 3 at L* 80 between red-brown neighbours at 50-54). The overcast rule is per plot.
 */
export type FamilyRule = 'light' | 'overcast' | 'dark-brick' | 'grey-buff';
export function balancedFamilies(checks: readonly ({family: WallFamily; changed: boolean; why: string; rule?: FamilyRule} | null)[], reads: readonly WallFamily[], c = FAMILY_CHECK): {family: WallFamily; why?: string}[] {
  const light = checks.map(x => !!x?.changed && x.rule === 'light');
  const runOk = light.map((v, i) => { if (!v) return false; let a = i, b = i; while (a > 0 && light[a - 1]) a--; while (b + 1 < light.length && light[b + 1]) b++; return b - a + 1 >= c.run; });
  return reads.map((r, i) => {
    const x = checks[i];
    if (x?.changed && (x.rule === 'overcast' || x.rule === 'dark-brick' || x.rule === 'grey-buff' || runOk[i])) return {family: x.family, why: `read ${r}, measured ${x.family} (${x.why})`};
    return {family: r};
  });
}

/**
 * The nearest Lab colour inside the family box, clamped into its inner part (each range shrunk by `inset` of its width on
 * both ends), so a colour moved into the family reads as that family rather than on its border (a hue clamped to the
 * red-orange edge, 62 degrees, still reads tan). L*, C* and hue clamp separately; a neutral input takes the middle hue.
 */
export const FAMILY_INSET = 0.25;
export function clampToFamily(lab: readonly number[], family: WallFamily, inset = FAMILY_INSET): Rgb {
  if (family === 'painted') return [lab[0], lab[1], lab[2]];
  const box = FAMILY_BOX[family], c = lch(lab);
  const inner = ([a, b]: readonly [number, number]): [number, number] => b - a >= 360 ? [a, b] : [a + (b - a) * inset, b - (b - a) * inset];
  const L = clampN(c.L, inner(box.L)), C = clampN(c.C, inner(box.C));
  const hue = c.C < 2 ? (box.hue[0] + box.hue[1]) / 2 : clampHue(c.hue, inner(box.hue)), r = hue * Math.PI / 180;
  return [L, C * Math.cos(r), C * Math.sin(r)];
}

export const familyHex = (lab: readonly number[], family: WallFamily) => toHex(labToRgb(clampToFamily(lab, family)));
export const labOfHex = (hex: string): Rgb => rgbToLab([1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)));

/** Keep a palette hex in its family (after a colour patch moved it). */
export function keepInFamily(hex: string, family: WallFamily | undefined): string {
  if (!family || family === 'painted') return hex;
  const lab = labOfHex(hex);
  return inFamily(lab, family) ? hex : familyHex(lab, family);
}

/**
 * Round 5: the front read also names, per plot, the fields the kit can say and the author kept ignoring (ruysch-307-393
 * plot 6 read "stepped gable" and was drawn a neck with a flat cap; plots 3 and 9 have square heads under arched
 * neighbours): the gable kind over the cornice, a stepped gable's cap, the upper window heads, the ground front, an erker,
 * and the window openings on a typical upper storey (wide two-light windows counted once and also in `wideCols`).
 * `reconcile.ts` makes the design carry them. Optional in the type: an answer cached before round 5 has none.
 */
export const READ_GABLES = ['none', 'step', 'neck', 'bell', 'point', 'spout', 'shouldered', 'unsure'] as const;
export const READ_STEP_CAPS = ['point', 'flat', 'none'] as const;
export const READ_HEADS = ['flat', 'relieving', 'segmental', 'round', 'unsure'] as const;
export const READ_GROUNDS = ['house', 'shop-window', 'unsure'] as const;
export const READ_ERKERS = ['none', 'white', 'brick', 'unsure'] as const;
/** Round 12: what covers the front in the photo. scaffold (a scaffold, with or without sheeting) or screen (a construction
 * screen, hoarding or printed wrap over the front): the author would draw the wrap (ruysdael-59-99's sheeted plot). */
export const READ_SCREENS = ['none', 'scaffold', 'screen'] as const;
/**
 * Round B item 2 (David 2026-12-02, the Fable critique: "make the description say what the photos show"): five more
 * questions per plot, each answered with the evidence. Optional in the type: an answer cached before round B has none.
 *  - frame: the window frame colour class (white, cream, dark, colour), settled into `palette.frame` when the strip's
 *    frame measurement (frameRead.ts) has no reading of its own;
 *  - roof: whether the roof over the cornice is seen at all (visible, hidden by a tree, hidden behind a parapet, not in
 *    the frame); a hidden roof gets the cornice only, the reason printed (frontAnswers.ts), never a neighbour's roof;
 *  - groundRun: the ground storey belongs to one shop or one stucco run across neighbouring plots (groundRun.ts);
 *  - transient: what stands in front of the building now (scaffold, a screen or hoarding, boarded windows, a lit shop
 *    interior, graffiti shutters); the building behind it draws in its plain period default, never the transient.
 */
export const READ_FRAMES = ['white', 'cream', 'dark', 'colour', 'unsure'] as const;
export const READ_ROOFS = ['visible', 'tree', 'parapet', 'not-in-frame'] as const;
export const READ_GROUND_RUNS = ['own', 'shop-run', 'stucco-run'] as const;
export const READ_TRANSIENTS = ['none', 'scaffold', 'screen', 'boarded', 'lit-shop', 'shutter'] as const;
export interface FrontReadFields {
  gable: typeof READ_GABLES[number]; stepCap: typeof READ_STEP_CAPS[number]; windowHead: typeof READ_HEADS[number];
  ground: typeof READ_GROUNDS[number]; erker: typeof READ_ERKERS[number]; cols: number; wideCols: number; colsSure: boolean;
  frame?: typeof READ_FRAMES[number]; roof?: typeof READ_ROOFS[number]; groundRun?: typeof READ_GROUND_RUNS[number];
  transient?: typeof READ_TRANSIENTS[number]; evidence?: string;
}
/** The round-5 fields of one plot's read, or undefined when the answer predates them. */
export function readFields(r: FrontReadPlot): FrontReadFields | undefined {
  if (r.gable === undefined || r.windowHead === undefined || r.ground === undefined) return undefined;
  // 'mixed' was an option of the first round-5 read (every ruysch plot answered it); it is no head kind.
  return {gable: r.gable, stepCap: r.stepCap ?? 'none', windowHead: (r.windowHead as string) === 'mixed' ? 'unsure' : r.windowHead, ground: r.ground, erker: r.erker ?? 'unsure', cols: r.cols ?? 0, wideCols: r.wideCols ?? 0, colsSure: !!r.colsSure && (r.cols ?? 0) > 0,
    ...(r.frame ? {frame: r.frame} : {}), ...(r.roof ? {roof: r.roof} : {}), ...(r.groundRun ? {groundRun: r.groundRun} : {}),
    ...(r.transient ? {transient: r.transient} : {}), ...(r.evidence ? {evidence: r.evidence} : {})};
}
export interface FrontReadPlot extends Partial<FrontReadFields> { n: number; family: WallFamily; corniceM: number; gableOverFullWidth: boolean; note: string; screen?: typeof READ_SCREENS[number] }

/**
 * Round 12 candidate screening: a face with a plot read under scaffold or a construction screen is held after the front
 * read (~12k tokens), before the author (~200k): the photo shows the wrap, not the front. Answers cached before round 12
 * carry no `screen` and never hold.
 * Round B item 2: a round-B answer (one with `transient`) holds only when more than `SCREEN_HOLD_SHARE` of the plots are
 * wrapped; a lesser wrap draws the plots behind it in their plain period default (the series' design), said on the sheet
 * as read, not drawn (ruysdael-59-99: one sheeted plot of 21 held the whole face).
 */
export const SCREEN_HOLD_SHARE = 0.5;
const wrapped = (p: FrontReadPlot) => p.screen === 'scaffold' || p.screen === 'screen' || p.transient === 'scaffold' || p.transient === 'screen';
export function screenedHold(plots: readonly FrontReadPlot[], pandIds: readonly string[]): string | null {
  const hit = plots.filter(wrapped);
  if (!hit.length) return null;
  if (plots.some(p => p.transient !== undefined) && hit.length <= SCREEN_HOLD_SHARE * pandIds.length) return null;
  return `${hit.length} of ${pandIds.length} plot(s) under scaffold or a construction screen in the photo: ${hit.map(p => `${p.n} ${(pandIds[p.n - 1] ?? '?').slice(-6)} ${wrapped({...p, transient: undefined}) ? p.screen : p.transient}`).join(', ')}`;
}
/** Round B: the plots a transient state covers, as "read, not drawn" lines for the sheet (empty for cached answers). */
export function transientLines(plots: readonly FrontReadPlot[], pandIds: readonly string[]): string[] {
  return plots.filter(p => p.transient && p.transient !== 'none').map(p => `plot ${p.n} ${(pandIds[p.n - 1] ?? '?').slice(-6)}: ${TRANSIENT_WORDS[p.transient!]} in the photo${p.evidence ? ` (${p.evidence})` : ''}; read, not drawn: the building behind it draws in its plain period default`);
}
const TRANSIENT_WORDS: Record<typeof READ_TRANSIENTS[number], string> = {none: '', scaffold: 'scaffold', screen: 'a construction screen or hoarding', boarded: 'boarded windows', 'lit-shop': 'a lit shop interior', shutter: 'roller or graffiti shutters'};
export interface FrontReadAnswer { plots: FrontReadPlot[] }

export const FRONT_READ_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['plots'],
  properties: {plots: {type: 'array', items: {type: 'object', additionalProperties: false, required: ['n', 'family', 'corniceM', 'gableOverFullWidth', 'note', 'gable', 'stepCap', 'windowHead', 'ground', 'erker', 'cols', 'wideCols', 'colsSure', 'screen', 'frame', 'roof', 'groundRun', 'transient', 'evidence'],
    properties: {n: {type: 'integer'}, family: {type: 'string', enum: [...READ_FAMILIES]}, corniceM: {type: 'number'}, gableOverFullWidth: {type: 'boolean'}, note: {type: 'string'},
      gable: {type: 'string', enum: [...READ_GABLES]}, stepCap: {type: 'string', enum: [...READ_STEP_CAPS]}, windowHead: {type: 'string', enum: [...READ_HEADS]},
      ground: {type: 'string', enum: [...READ_GROUNDS]}, erker: {type: 'string', enum: [...READ_ERKERS]}, cols: {type: 'integer'}, wideCols: {type: 'integer'}, colsSure: {type: 'boolean'}, screen: {type: 'string', enum: [...READ_SCREENS]},
      frame: {type: 'string', enum: [...READ_FRAMES]}, roof: {type: 'string', enum: [...READ_ROOFS]}, groundRun: {type: 'string', enum: [...READ_GROUND_RUNS]},
      transient: {type: 'string', enum: [...READ_TRANSIENTS]}, evidence: {type: 'string'}}}}},
} as const;

export const FRONT_READ_SYSTEM = `You read a few facts per house front off a rectified Amsterdam street photo with a height ruler drawn on it. You never guess colours as numbers and never describe anything else.
1. family: the colour family of the front's main wall as a person would name it on a neutral day, discounting the photo's colour cast, shade and dusk: red-orange (bright orange-red brick), red-brown (darker red or purple-brown brick), brown (brown or khaki brick without red), yellow (yellow or buff brick), dark (black, anthracite or very dark grey painted brick), painted (any other painted or plastered wall: white, cream, grey, coloured). Judge the brick between the windows, not white bands, frames, shopfronts, shade or trees.
2. corniceM: the height, read on the ruler (metres, to 0.1), of the TOP of the front wall's crowning cornice or gutter: where the vertical front ends and the roof, attic or sky begins. Ignore everything above it: roof slopes, dormers, small gables over part of the front, chimneys, trees and bare branches, overhead wires. When a gable or crown rises over the whole width of the front, give the height of its shoulders (where the gable's sides begin) and set gableOverFullWidth true.
3. From the whole-face image (plots numbered on the labels), per plot:
   gable: the gable standing over the cornice, over part or all of the front: none (a plain cornice, with or without dormers), step (stepped flanks), neck (plumb neck on curved or straight shoulders; also a gable block with plumb brick sides standing over the cornice, small scrolls or ears at its foot, under a triangular, stepped or curved top: the plumb sides make it a neck), bell (curved flanks into a narrow top), point (a plain triangle whose flanks slope straight from the cornice), spout, shouldered (a broad front whose flanks slope in to a flat top); unsure when trees or the crop hide it.
   stepCap: for a step gable, how its top ends: point (the steps climb to a pointed apex) or flat; none for any other gable.
   windowHead: the arches over the upper-storey windows. flat only when NO upper storey has an arch over its windows (square heads: a lintel, a dark brick band or keystones); otherwise the kind on the storeys that have arches, even when the top storey has none: relieving (a square window under a brick segmental arch), segmental or round (the window itself is arched); unsure. Neighbours in a row often differ here: look at each plot.
   ground: house (a front door and ordinary windows) or shop-window (large display glazing, a shop pui, whatever is behind it now); unsure.
   erker: a projecting bay window on the upper storeys: none, white (painted or stucco), brick; unsure.
   cols: the separate window openings on a typical upper storey (a wide window of two lights side by side counts once); wideCols: how many of those are wide; colsSure: false when trees, balconies or the crop make the count doubtful.
   screen: what covers the front: none (the front itself is seen, trees and parked vans included), scaffold (a scaffold stands in front of it, sheeted or not), screen (a construction screen, hoarding or printed wrap hides the front).
   frame: the colour of the upper window frames: white (bright white paint), cream (off-white, ivory, sand), dark (black, anthracite, dark brown or dark green that reads near-black), colour (a clear colour: green, red, blue, brown wood); unsure when the frames cannot be told.
   roof: whether the roof over the cornice can be seen: visible (roof slope, dormers or a gable seen over the cornice), tree (a tree crown hides what is over the cornice), parapet (a raised parapet or balustrade hides it; also a flat roof), not-in-frame (the photo's top cuts it off).
   groundRun: own (this plot's ground storey is its own), shop-run (one shopfront runs across this plot and a neighbour), stucco-run (one plastered or painted ground band runs across this plot and a neighbour with one finish and one top line).
   transient: what stands in front of the building now, not the building: none, scaffold, screen (hoarding or printed wrap), boarded (windows boarded or blinded with panels), lit-shop (a lit shop interior or posters behind the glass), shutter (closed roller or graffiti shutters).
   evidence: one short sentence per plot saying what in the photo shows the frame, roof, groundRun and transient answers.
Answer only with JSON matching the schema.`;

export function frontReadPrompt(a: {street: string; plots: number; images: string[]}): string {
  return `${a.street}: ${a.plots} plots, numbered left to right on the labels over the photo.
Images: ${a.images.map((w, i) => `image ${i + 1} = ${w}`).join('; ')}.
The cyan ruler lines are every 0.5 m, labelled in metres above the street at both edges of each image. For every plot give family, corniceM, gableOverFullWidth, gable, stepCap, windowHead, ground, erker, cols, wideCols, colsSure, screen, frame, roof, groundRun, transient, evidence and a short note (what the cornice is: a stucco cornice, a gutter, a parapet; or why the read is uncertain).`;
}

/** How far a cornice read may sit from the skyline / 3DBAG before it is refused (a misread line, not a front). */
export const CORNICE_READ = {belowSkyM: 5, overSkyM: 0.6, offBagM: 4} as const;

/**
 * The eaves a plot uses once the front read is in: the read cornice when it is plausible (under the trusted skyline by at
 * most belowSkyM and over it by at most overSkyM; without a trusted skyline, within offBagM of 3DBAG; above 6 m), else
 * the earlier choice. Pure.
 */
export function eavesWithRead(e: {bagM: number; skylineM: number | null; useM: number; why: string}, readM: number | undefined): {useM: number; why: string; readM?: number} {
  if (readM === undefined || !Number.isFinite(readM) || readM < 6) return {useM: e.useM, why: e.why};
  // The skyline is the reference only when the seed trusted it (it read under clean sky and near 3DBAG); a skyline the
  // seed refused (branches: schuyt-18-34 plot 6 read 17.3 m over a 11 m cornice) is no bound, 3DBAG is.
  const sky = e.skylineM !== null && e.useM === e.skylineM ? e.skylineM : null, ref = sky ?? e.bagM;
  const ok = sky !== null ? readM <= sky + CORNICE_READ.overSkyM && readM >= sky - CORNICE_READ.belowSkyM : Math.abs(readM - e.bagM) <= CORNICE_READ.offBagM;
  if (!ok) return {useM: e.useM, why: `${e.why}; front read ${readM} m refused (${+ref.toFixed(2)} m reference)`, readM};
  return {useM: +readM.toFixed(2), why: `front read cornice ${readM} m (skyline ${e.skylineM ?? 'unread'}, 3DBAG ${+e.bagM.toFixed(2)})`, readM};
}

/**
 * Series consensus (round 17): the family a plot's own palette override keeps. A plot in a design of several plots takes
 * the design's family (its plots' most common) when both are brick families: one design is one series, so its plots
 * differ in tint within one family, never across two (cronj-1-17 plots 3 and 4, design d2, drew brown and yellow).
 * Painted plots and a design of one keep the plot's own reading.
 */
export function seriesFamily(plot: WallFamily | undefined, design: WallFamily | undefined, designPlots: number): WallFamily | undefined {
  if (designPlots < 2 || !plot || !design || plot === 'painted' || design === 'painted') return plot;
  return design;
}
