/**
 * Lean faces Round E 2, the roofline inventory (David on mieris-24-30, 2026-12-02, approved the stepped-crest vocabulary:
 * towerLine raised blocks, shouldered stepped gables with `stepPinnacles: "shoulders"`, `crestFill`, a finial, a mansard
 * face). Its transfer to mieris-14-22 worked but took five hand edits (three plots re-expressed as own designs with a
 * tower over the axis the strip shows, two crowns to the shouldered stepped crest); the kit has the vocabulary and the
 * authors leave it unstated (`crownStepCap` 0 uses, `finial` 1, `gableOrnament.wings` 6). This is the reader that
 * writes those edits.
 *
 * The read (scripts/block-face/lean/roofline-read.ts): one sonnet call per face over roofline crops with a metre ruler
 * (heights over the pavement, x along the strip from its left edge), an ordered inventory of every element above the
 * cornice from a closed list. The map (pure, here): each element onto existing intent fields of the plot(s) it stands
 * on, with a receipt; what has no field goes to `schemaLimits` as `{component, what}`, counted across faces by the run.
 * The claim (pure, here): every skyline bump of the strip at least `bumpWidthM` wide and `bumpRiseM` over the eaves is
 * claimed by an element, else the face is held with a receipt (no silent drop at the roofline).
 */
import type {BlockFaceIntent} from '../intent.ts';
import {plumbRise, type StripCamera} from './stripProjection.ts';

export const ROOFLINE_KINDS = ['raised-block', 'gable', 'wall-dormer', 'dormer', 'mansard', 'tower', 'balustrade', 'roof-box'] as const;
export const ROOFLINE_OUTLINES = ['plumb', 'stepped', 'neck', 'bell', 'point', 'flat-top', 'round', 'box'] as const;
export const ROOFLINE_SHOULDERS = ['none', 'plain', 'stepped', 'scrolled'] as const;
export const ROOFLINE_CRESTS = ['flat', 'point', 'round', 'segmental', 'pediment', 'stepped', 'none'] as const;
export const ROOFLINE_BODIES = ['brick', 'stone', 'render', 'slate', 'zinc', 'tile', 'timber', 'glass'] as const;
export const ROOFLINE_CREST_COLOURS = ['stone', 'white', 'brick', 'dark-brick', 'none'] as const;
export const ROOF_KINDS = ['mansard', 'pitched', 'flat', 'hidden'] as const;
export const ROOF_COVERS = ['slate', 'tile', 'zinc', 'bitumen', 'unseen'] as const;
export const APEX_READS = ['none', 'crab', 'tip', 'knob', 'ball', 'spike'] as const;

export interface RooflineElement {
  kind: typeof ROOFLINE_KINDS[number];
  /** Along the strip from its left edge (m, the top ruler). */ x0M: number; x1M: number;
  /** Highest point of its body over the pavement (m), the finial left out. */ topM: number;
  /** Top of its plumb sides (m over the pavement): the shoulders; = topM for a flat-topped block. */ shoulderM: number;
  body: typeof ROOFLINE_BODIES[number];
  outline: typeof ROOFLINE_OUTLINES[number];
  shoulders: typeof ROOFLINE_SHOULDERS[number];
  /** Treads per side of a stepped rake or crest (0: straight or curved). */ steps: number;
  crest: typeof ROOFLINE_CRESTS[number];
  /** A tip or pinnacle on every tread. */ pinnacles: boolean;
  crestColour: typeof ROOFLINE_CREST_COLOURS[number];
  finial: boolean;
  /** A thin spike or pole on the apex (crest read only): no kit finial says it. */ spike?: boolean;
  /** Round E 3: what stands on the apex (the one-call read's `apexPiece`): a carved crab, a plain tip, knob or ball, a spike. */
  apex?: typeof APEX_READS[number];
  /** Round E 3: the tips on every tread are separate pieces of one size, clearly seen (else the claws-and-finial crest). */
  tipsEqual?: boolean;
  /** Round E 3: the gable's outline measured on the strip skyline (measureGableShape). */
  shape?: GableShape;
  /** Its wall starts below the cornice line (the cornice stops at its sides). */ belowCornice: boolean;
  windows: number; windowWM: number; windowHM: number; /** m over the pavement. */ windowSillM: number;
  evidence: string;
}
export interface RooflineRead { roof: {kind: typeof ROOF_KINDS[number]; cover: typeof ROOF_COVERS[number]}; elements: RooflineElement[]; note?: string }

const S = (e: readonly string[]) => ({type: 'string', enum: [...e]});
export const ROOFLINE_READ_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['roof', 'elements', 'note'],
  properties: {
    roof: {type: 'object', additionalProperties: false, required: ['kind', 'cover'], properties: {kind: S(ROOF_KINDS), cover: S(ROOF_COVERS)}},
    elements: {type: 'array', items: {type: 'object', additionalProperties: false,
      required: ['kind', 'x0M', 'x1M', 'topM', 'shoulderM', 'body', 'outline', 'shoulders', 'steps', 'crest', 'pinnacles', 'crestColour', 'finial', 'belowCornice', 'windows', 'windowWM', 'windowHM', 'windowSillM', 'evidence'],
      properties: {kind: S(ROOFLINE_KINDS), x0M: {type: 'number'}, x1M: {type: 'number'}, topM: {type: 'number'}, shoulderM: {type: 'number'}, body: S(ROOFLINE_BODIES),
        outline: S(ROOFLINE_OUTLINES), shoulders: S(ROOFLINE_SHOULDERS), steps: {type: 'integer'}, crest: S(ROOFLINE_CRESTS), pinnacles: {type: 'boolean'},
        crestColour: S(ROOFLINE_CREST_COLOURS), finial: {type: 'boolean'}, belowCornice: {type: 'boolean'}, windows: {type: 'integer'},
        windowWM: {type: 'number'}, windowHM: {type: 'number'}, windowSillM: {type: 'number'}, evidence: {type: 'string'}}}},
    note: {type: 'string'},
  },
} as const;

export const ROOFLINE_READ_SYSTEM = `You inventory the roofline of a row of Amsterdam house fronts on a rectified street photo: every element that stands above the cornice (the main eaves line), left to right. The photo is to scale: a horizontal metre is as long as a vertical one. The cyan lines are heights over the pavement (labelled on both sides, every 0.25 m); the yellow ticks along the top are metres along the strip from its left edge (labelled every metre). Red lines are party walls; plots are numbered on the labels.
For every element give:
  kind: raised-block (a plumb brick or stone block flush with the front, carried up from the wall below over part of the front to a flat or near-flat top well over the cornice, often over one or two window axes, with a window in it), gable (a crown flush with the front that narrows to its top: stepped, neck, bell, pointed, or a plumb block ending in a stepped or pointed crest), wall-dormer (a small flush window front over one axis standing on the cornice line with its own little top), dormer (a window structure on the roof behind the cornice, white, timber, zinc or brick, its top usually under 1.5 m over the cornice; a small box with one window standing on the cornice line is a dormer, not a raised block), mansard (a steep roof face rising behind the cornice; one element per continuous run), tower (a turret as wide at its top as at its foot, under a pyramid, flat or stepped cap), balustrade (a railing or baluster row on the cornice), roof-box (a box, glazed structure, lift house or penthouse set on the roof).
  x0M, x1M: its left and right edge on the top ruler (m). A gable or block that meets another at a party wall is two elements; list each crown separately.
  topM: its highest point over the pavement (m), the finial left out. shoulderM: the top of its plumb sides (where the outline starts to step, slope or curve in); equal to topM for a flat top. For a mansard or dormer: its top as the photo shows it.
  body: brick, stone, render, slate, zinc, tile, timber or glass.
  outline: plumb (straight plumb sides, then a crest), stepped (steps climb from the cornice), neck, bell, point (a triangle from the cornice), flat-top (sloping or curved flanks into a short flat top), round, box (a rectangle).
  shoulders: what is on each shoulder (the corner where the plumb side ends and the crest begins): none, plain (a plain ledge or kneeler), stepped, scrolled (a curled claw, hook, scroll or volute piece, often darker than the wall).
  steps: treads per side of a stepped rake or crest: count the notches along each sloping edge on the close-up; a notched or saw-toothed edge is stepped (1 or more) even when the treads are small; 0 only for a smooth straight or curved edge.
  crest: the very top: flat, point, round, segmental, pediment, stepped (a stepped crest ending in a narrow flat top), none.
  pinnacles: true only when separate pale stone tips or pinnacles stand proud on every tread (not the treads' own brick corners).
  crestColour: the colour of the crest pieces (claws, tips, finial): stone (pale stone), white, brick (the wall's own brick), dark-brick (darker or browner than the wall), none.
  finial: true when a piece (a tip, crab, ball or spike) stands on the apex, above the rakes.
  belowCornice: true when its wall and window start below the cornice line and the cornice stops at its sides.
  windows: its windows; windowWM, windowHM their width and height (m); windowSillM the lowest sill over the pavement (0 when no window).
  evidence: what in the photo shows it (at most eight words).
roof: the roof seen between the elements: kind mansard (a steep face rising behind the cornice), pitched, flat, hidden (nothing seen over the cornice); cover slate, tile, zinc, bitumen, unseen.
List every dormer and every run of mansard face too (a window structure on the roof behind the cornice is a dormer, whatever its colour); the inventory must account for every place where the skyline rises over the cornice.
Answer only from what is visible. Leave out trees, chimneys and aerials. An element hidden by a tree or lost in a blown white sky is left out and said in the note.`;

export function rooflineReadPrompt(a: {street: string; plots: {n: number; x0M: number; x1M: number; eavesM: number}[]; images: string[]; bumps?: {x0M: number; x1M: number; topM: number}[]}): string {
  return `${a.street}: ${a.plots.length} plots, numbered left to right on the labels.${a.bumps?.length ? `
Measured on the photo, the skyline rises 0.8 m or more over the cornice at: ${a.bumps.map(b => `x ${b.x0M.toFixed(1)}-${b.x1M.toFixed(1)}`).join('; ')}. Every part of these spans belongs to one of your elements (a span may hold a crown and the mansard or dormers beside it; give each element its own edges).` : ''}
Plots (x along the strip, m; cornice height over the pavement, m): ${a.plots.map(p => `plot ${p.n} x ${p.x0M.toFixed(1)}-${p.x1M.toFixed(1)}, cornice ${p.eavesM.toFixed(1)}`).join('; ')}.
Images: ${a.images.map((w, i) => `image ${i + 1} = ${w}`).join('; ')}.
List every element above the cornice, left to right, with all its fields, then the roof and a short note.`;
}

// ---------------------------------------------------------------------------------------------------------------------
// Round E 3: one call. The inventory and the crest pieces in one answer, over the row crops plus close-ups of the tall
// narrowing peaks (only when the strip has one): E 2's second call cost 3.5-12k tokens a face for the same fields.

const E3_ELEMENT_KEYS = ['kind', 'x0M', 'x1M', 'topM', 'shoulderM', 'body', 'outline', 'shoulders', 'steps', 'crest', 'pinnacles', 'tipsEqual', 'crestColour', 'apexPiece', 'belowCornice', 'windows', 'windowWM', 'windowHM', 'windowSillM', 'evidence'] as const;
export const ROOFLINE_READ1_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['roof', 'elements', 'note'],
  properties: {
    roof: ROOFLINE_READ_SCHEMA.properties.roof,
    elements: {type: 'array', items: {type: 'object', additionalProperties: false, required: [...E3_ELEMENT_KEYS],
      properties: {...Object.fromEntries(Object.entries(ROOFLINE_READ_SCHEMA.properties.elements.items.properties).filter(([k]) => k !== 'finial')), tipsEqual: {type: 'boolean'}, apexPiece: S(APEX_READS)}}},
    note: {type: 'string'},
  },
} as const;

export const ROOFLINE_READ1_SYSTEM = ROOFLINE_READ_SYSTEM
  .replace('  finial: true when a piece (a tip, crab, ball or spike) stands on the apex, above the rakes.\n',
    '  apexPiece: what stands on the very top above the rakes: crab (a carved leafy crest piece with some body), tip (a small plain pointed stone or iron tip), knob (a small rounded knob), ball (a ball on a stem), spike (a thin pole, rod or lightning spike), none.\n')
  .replace('  pinnacles: true only when separate pale stone tips or pinnacles stand proud on every tread (not the treads\' own brick corners).\n',
    '  pinnacles: true when separate small pieces (tips, tufts, hooks or claws, pale or dark, often only a few pixels on the close-up) stand on the corners of the treads of a stepped crest; false for bare treads (only the brick corners).\n  tipsEqual: true only when the close-up clearly shows a separate piece of the same size on every tread; false when the pieces are a claw or tip on each shoulder and a taller piece on top, or when unsure.\n')
  .replace('  evidence: what in the photo shows it (at most eight words).', '  evidence: what in the photo shows it (at most six words).')
  + '\nThe close-ups after the row crops enlarge the tallest crowns (a crest piece is a few pixels on the row crops): read steps, shoulders, pinnacles, tipsEqual, apexPiece and crestColour from them.';

/** The one-call answer as the map reads it: `apexPiece` gives finial (a crab, tip, knob or ball), spike and apex. */
export function normaliseRead1(v: {roof: RooflineRead['roof']; elements: (Omit<RooflineElement, 'finial'> & {apexPiece: typeof APEX_READS[number]})[]; note?: string}): RooflineRead {
  return {roof: v.roof, note: v.note, elements: v.elements.map(({apexPiece, ...e}) => ({...e, finial: apexPiece !== 'none' && apexPiece !== 'spike', spike: apexPiece === 'spike', apex: apexPiece}))};
}

// ---------------------------------------------------------------------------------------------------------------------
// The crest read: the crown tops' small pieces, on close-ups only (a second call: the pieces are a few pixels at the
// strip's 40 px/m, and the whole-row crops lose them).

export const CREST_READ_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['crowns'],
  properties: {crowns: {type: 'array', items: {type: 'object', additionalProperties: false, required: ['image', 'x0M', 'x1M', 'steps', 'shoulderPiece', 'apexPiece', 'tipsOnTreads', 'pieceColour', 'evidence'],
    properties: {image: {type: 'integer'}, x0M: {type: 'number'}, x1M: {type: 'number'}, steps: {type: 'integer'}, shoulderPiece: S(['none', 'claw', 'pinnacle', 'ball', 'plain']), apexPiece: S(['none', 'finial', 'spike', 'pinnacle', 'ball']),
      tipsOnTreads: {type: 'boolean'}, pieceColour: S(ROOFLINE_CREST_COLOURS), evidence: {type: 'string'}}}}},
} as const;

export const CREST_READ_SYSTEM = `You read the tops of gables and raised blocks on enlarged close-ups of a rectified Amsterdam street photo (the source is about 40 pixels a metre, so a crest piece is only a few pixels: a small dark hook, spike or blob counts). Rulers: cyan lines are heights over the pavement, yellow ticks metres along the strip.
For every crown top on each close-up (one entry per crown, left to right; two crowns meeting at a party wall are two entries):
  x0M, x1M: its edges on the top ruler.
  steps: the notches or treads along EACH sloping edge (count them; a saw-toothed edge has as many steps as teeth; 0 for a smooth edge or a flat top).
  shoulderPiece: what stands on each shoulder, the corner where the plumb side ends: claw (a curled hook or claw piece), pinnacle (a pointed tip), ball, plain (a plain corner), none.
  apexPiece: what stands on the very top above the rakes: finial (a carved crab, crest or ornament with some body), spike (a thin pole, rod or lightning spike), pinnacle, ball, none.
  tipsOnTreads: true when a separate pale tip stands on every tread.
  pieceColour: the pieces' colour: stone (pale), white, brick (the wall's brick), dark-brick (darker or browner than the wall), none.
  evidence: at most eight words.`;

export interface CrestReadCrown { image: number; x0M: number; x1M: number; steps: number; shoulderPiece: 'none' | 'claw' | 'pinnacle' | 'ball' | 'plain'; apexPiece: 'none' | 'finial' | 'spike' | 'pinnacle' | 'ball'; tipsOnTreads: boolean; pieceColour: typeof ROOFLINE_CREST_COLOURS[number]; evidence: string }

/** The crest read over the inventory's crowns (gables and stepped or crested blocks it overlaps by half its width). */
export function mergeCrests(read: RooflineRead, crowns: readonly CrestReadCrown[]): {read: RooflineRead; merged: string[]} {
  const merged: string[] = [];
  const elements = read.elements.map(e => {
    if (e.kind !== 'gable') return e;
    const c = crowns.filter(c => Math.min(c.x1M, e.x1M) - Math.max(c.x0M, e.x0M) >= 0.5 * Math.min(c.x1M - c.x0M, e.x1M - e.x0M)).sort((a, b) => Math.abs((a.x0M + a.x1M) - (e.x0M + e.x1M)) - Math.abs((b.x0M + b.x1M) - (e.x0M + e.x1M)))[0];
    if (!c) return e;
    const n: RooflineElement = {...e, steps: Math.max(0, c.steps), shoulders: c.shoulderPiece === 'claw' ? 'scrolled' : c.shoulderPiece === 'plain' ? 'plain' : c.shoulderPiece === 'none' ? 'none' : e.shoulders,
      pinnacles: c.tipsOnTreads, finial: c.apexPiece !== 'none' && c.apexPiece !== 'spike', spike: c.apexPiece === 'spike', crestColour: c.pieceColour};
    merged.push(`gable x ${e.x0M}-${e.x1M}: steps ${e.steps} -> ${n.steps}, shoulders ${e.shoulders} -> ${n.shoulders}, finial ${e.finial} -> ${n.finial}, tips ${e.pinnacles} -> ${n.pinnacles}, colour ${e.crestColour} -> ${n.crestColour} (${c.evidence})`);
    return n;
  });
  return {read: {...read, elements}, merged};
}

// ---------------------------------------------------------------------------------------------------------------------
// The map.

export const ROOFLINE_MAP = {
  /** An element stands on a plot it overlaps by at least this (m). */
  minOverlapM: 0.3,
  /** An element across a party wall is one crown in two halves (crownHalf) when the wall is within this share of its centre. */
  halfShare: 0.15,
  /** crownAt ends within this share of a plot edge snap to it. */
  snap: 0.06,
  /** An element edge this far (m) inside an axis is said: the kit's tower follows the axis grid. */
  axisEdgeM: 0.3,
  /** A plumb gable is a shouldered crown when its plumb sides rise at least this (m) over the eaves. */
  minShoulderM: 0.8,
  /** A raised block or tower rises at least this (m) over the eaves; lower is a dormer-sized structure. */
  minTowerRiseM: 1.2,
  /** Tolerances of an element already stated on the front (claimed, not rewritten). */
  stated: {rise: 0.15, at: 0.1},
  /** The same for a gable measured on the strip (measureGableShape): its span and pitch are the strip's. */
  statedShaped: {rise: 0.05, at: 0.03},
  /** Round E 3: a stated crownAt is kept when the read's span sits inside it within `statedInM` (m) and it is at most `statedSlackShapeM` wider than the strip's measured base (`statedSlackM` than the read's span when unmeasured). */
  statedInM: 0.15, statedSlackM: 1.3, statedSlackShapeM: 0.5,
  /** Unmeasured, a stated crownAt widens to the read's span by at most this a side (m). */
  statedWidenM: 0.5,
  /** A kneeler ledge narrower than this (m) is not drawn. */
  kneelerMinM: 0.08,
} as const;

type Obj = Record<string, any>;
export interface RooflinePlot { pandId: string; px: [number, number]; eavesM: number; camera?: StripCamera }
export interface RooflineLimit { component: string; what: string }
export interface RooflineMapped {
  edits: {pand: string; at: string; value: unknown; why: string}[];
  /** Per element (index into read.elements): how it was used. */
  claims: {element: number; plots: string[]; how: 'written' | 'stated' | 'limit' | 'none'; receipt: string}[];
  limits: RooflineLimit[];
}

const r2 = (v: number) => Math.round(v * 100) / 100;
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const clone = <T>(v: T): T => JSON.parse(JSON.stringify(v));

/**
 * The fitted upper storey (m) of a front at its eaves (fit.ts scales the storey weights to the eaves). A gabled front's
 * storeys fill `eaves - 0.2` (fit.ts layoutFront), so its crownRise unit is that much shorter (`gabled`, Round E 3: the
 * map divided by the eaves while the kit multiplied by eaves - 0.2, about 1.5 % of the rise).
 */
export function upperStoreyM(f: {storeyHeights?: number[]}, eavesM: number, gabled = false): number {
  const w = f.storeyHeights;
  return w?.length ? w.at(-1)! * (eavesM - (gabled ? GABLED_STOREY_CUT_M : 0)) / w.reduce((s, x) => s + x, 0) : 3;
}
/** fit.ts lays a gabled front's storeys out under `eaves - 0.2`. */
export const GABLED_STOREY_CUT_M = 0.2;

/** The axes of a front whose centres stand inside a share span [a, b] of the front (the axis of most overlap if none). */
export function axesUnder(f: {bays?: number | number[]; bayWidths?: number[]}, a: number, b: number): {from: number; to: number; edgeOff: number} | null {
  const n = f.bayWidths?.length ?? (typeof f.bays === 'number' ? f.bays : Array.isArray(f.bays) ? f.bays.at(-1)! : 0);
  if (!n) return null;
  const w = f.bayWidths ?? Array.from({length: n}, () => 1), sum = w.reduce((s, x) => s + x, 0);
  const edges = [0]; for (const x of w) edges.push(edges.at(-1)! + x / sum);
  const inside = Array.from({length: n}, (_, k) => k).filter(k => { const c = (edges[k] + edges[k + 1]) / 2; return c >= a && c <= b; });
  let from: number, to: number;
  if (inside.length) { from = inside[0]; to = inside.at(-1)!; }
  else { let best = 0, bo = -1; for (let k = 0; k < n; k++) { const o = Math.min(b, edges[k + 1]) - Math.max(a, edges[k]); if (o > bo) { bo = o; best = k; } } from = to = best; }
  // How far (share of the front) the element's edges sit from the axis edges it was given.
  const edgeOff = Math.max(Math.abs(edges[from] - a), Math.abs(edges[to + 1] - b));
  return {from, to, edgeOff};
}

const capOf = (e: RooflineElement): 'flat' | 'pyramid' | 'stepped' => e.crest === 'point' ? 'pyramid' : e.crest === 'stepped' || e.steps > 0 ? 'stepped' : 'flat';
const CROWN_CLEAR = ['crownNeckWidth', 'crownShoulderRise', 'crownCap', 'crownFinial', 'crownRise', 'crownSteps', 'crownStepCap', 'crownStepPointRise', 'crownStepNeck', 'shouldered', 'crownBays', 'crownGroups', 'crownHalf'];

/** The crown fields an element of kind gable maps to (the plot's eaves and the crownAt span given), or a limit. */
export function gableCrown(e: RooflineElement, eavesM: number, crownAt: {from: number; to: number}, half?: 'left' | 'right', r = ROOFLINE_MAP, o: {spanM?: number; upperM?: number} = {}): {crown: Obj; said: string[]; limits: string[]} | {limit: string} {
  const said: string[] = [], crown: Obj = {}, limits: string[] = [];
  // Round E 3: a measured strip outline (smooth rakes) gives the plumb top and the apex.
  const sh = e.shape && e.steps === 0 ? e.shape : undefined;
  if (sh && e.outline === 'plumb') e = {...e, shoulderM: Math.max(sh.footM, eavesM + 0.1), topM: sh.apexM};
  const plumbM = e.shoulderM - eavesM, riseM = e.topM - Math.max(e.shoulderM, eavesM);
  if (e.outline === 'plumb' || (e.outline === 'flat-top' && plumbM >= r.minShoulderM)) {
    if (plumbM < 0.1) return {limit: `a plumb gable whose shoulders stand ${r2(plumbM)} m over the eaves`};
    crown.gable = 'shouldered';
    crown.shouldered = {shoulder: r2(clamp(plumbM, 0.1, 3)), rise: r2(clamp(riseM, 0.3, 5)), ...(e.outline === 'flat-top' ? {flatTop: 1.5} : {}), ...(e.steps >= 1 ? {steps: clamp(Math.round(e.steps), 1, 6)} : {})};
    // The pitch from the strip (gables are flush, so the strip's rake is plumb-true): where the crown span is wider than
    // the measured rakes, a kneeler ledge at each shoulder keeps the strip's slope instead of a shallower rake.
    if (sh && o.spanM && !half && e.outline === 'plumb' && crown.shouldered.flatTop === undefined) {
      const k = o.spanM / 2 - crown.shouldered.rise / sh.slope;
      if (k >= r.kneelerMinM) { crown.shouldered.kneeler = r2(Math.min(k, 0.25 * o.spanM, 1.5)); said.push(`kneeler ${crown.shouldered.kneeler} m (the strip's rake ${r2(sh.slope)} over a ${r2(o.spanM)} m span)`); }
    }
    said.push(`shouldered: plumb ${crown.shouldered.shoulder} m, crest ${crown.shouldered.rise} m${e.steps ? `, ${crown.shouldered.steps} treads a side` : ''}`);
    // A raised brick block carries the wall up and the cornice reads simple; a gable keeps the plot's cornice, which
    // runs on beside it (bellamy-127-141, heije-41-53: bracketed timber eaves either side of the plain brick gables).
    if (e.body === 'brick') { crown.crownEdge = 'none'; if (e.kind === 'gable') said.push('a plain brick gable (no coping edge)'); else { crown.cornice = 'simple'; said.push('a plain brick block (no coping edge, simple cornice)'); } }
  } else if (e.outline === 'stepped') { crown.gable = 'step'; if (e.steps >= 1) crown.crownSteps = clamp(Math.round(e.steps), 1, 8); if (e.crest === 'point') crown.crownStepCap = 'point'; said.push(`step gable${e.steps ? ` of ${e.steps} steps` : ''}${e.crest === 'point' ? ' to a point' : ''}`); }
  else if (e.outline === 'neck' || e.outline === 'bell' || e.outline === 'point') {
    // Round E 3: the measured apex over the fitted upper storey (E 2 divided by a nominal 3 m).
    const top = sh && e.outline === 'point' ? sh.apexM : e.topM;
    crown.gable = e.outline; crown.crownRise = r2(clamp((top - eavesM) / (o.upperM ?? 3), o.upperM ? 0.3 : 0.2, 3)); said.push(`${e.outline} gable`);
  }
  else if (e.outline === 'flat-top') { crown.gable = 'shouldered'; crown.shouldered = {shoulder: r2(clamp(Math.max(plumbM, 0.1), 0.1, 3)), rise: r2(clamp(riseM, 0.3, 5)), flatTop: 1.5}; said.push('broken-pitch shouldered crown'); }
  else return {limit: `a ${e.outline} gable outline`};
  crown.crownAt = crownAt;
  if (half) crown.crownHalf = half;
  const orn: Obj = {};
  if (e.shoulders === 'scrolled') {
    if (crown.gable === 'shouldered' || crown.gable === 'step') { orn.stepPinnacles = 'shoulders'; said.push('a claw on each shoulder'); }
    else if (crown.gable === 'neck' || crown.gable === 'bell') { orn.wings = 'scrolls'; said.push('scroll wing pieces'); }
  }
  const stepped = crown.gable === 'step' || !!crown.shouldered?.steps;
  // Tips read on every tread: the approved mieris-24-30 crest (a claw on each shoulder and a crab on top) unless the
  // close-up clearly shows pieces of one size on every tread (E 2 drew a tip on each tread: a sawtooth on mieris-14-22).
  if (e.pinnacles && !orn.stepPinnacles && stepped) {
    if (e.tipsEqual) { orn.stepPinnacles = true; said.push('a tip of one size on every tread'); }
    else { orn.stepPinnacles = 'shoulders'; orn.finial = 'crab'; said.push('tips read on the treads: a claw on each shoulder and a crab on top'); }
  }
  // The kit's crab is a carved crest piece: drawn on stepped or clawed crests; a plain crest takes a plain apex piece.
  if (e.finial && !orn.finial && (stepped || e.shoulders === 'scrolled')) { orn.finial = 'crab'; said.push('a finial'); }
  else if (e.finial && !orn.finial) { orn.apexPiece = e.apex === 'knob' || e.apex === 'ball' ? e.apex : 'tip'; said.push(`a ${orn.apexPiece} on the apex`); }
  else if (e.spike && !orn.finial) { orn.apexPiece = 'spike'; said.push('a thin spike on the apex'); }
  // A spike is iron: drawn dark (the shade brick) unless read pale.
  if (orn.apexPiece === 'spike' && !['stone', 'white', 'brick'].includes(e.crestColour)) { orn.crestFill = 'shade'; said.push('the spike dark'); }
  else if ((orn.stepPinnacles || orn.finial || orn.apexPiece) && (e.crestColour === 'dark-brick' || e.crestColour === 'brick')) { orn.crestFill = e.crestColour === 'dark-brick' ? 'shade' : 'wall'; said.push(`crest pieces in ${e.crestColour === 'dark-brick' ? 'the darker' : 'the wall'} brick`); }
  // Pale stone tips on a brick crest: the pieces are drawn in stone by default (crestFill absent).
  if ((orn.stepPinnacles || orn.finial) && (e.crestColour === 'stone' || e.crestColour === 'white') && e.body === 'brick') said.push('crest pieces in pale stone (the default)');
  if (Object.keys(orn).length) crown.gableOrnament = orn;
  if (e.windows >= 1) {
    crown.atticWindows = Math.min(3, e.windows);
    if (e.windowWM > 0 && e.windowHM > 0) crown.atticSize = {span: r2(clamp(e.windowWM, 0.4, 2.5)), rise: r2(clamp(e.windowHM, 0.4, 3)), sill: e.belowCornice ? 0 : r2(clamp(e.windowSillM - eavesM, 0, 2))};
    said.push(`${crown.atticWindows} window(s)${crown.atticSize ? ` ${crown.atticSize.span} x ${crown.atticSize.rise} m` : ''}`);
  }
  return {crown, said, limits};
}

/**
 * Map a roofline read onto a face intent (mutates `intent`). `resolved` is `houseIntents(intent)` before the map (plot
 * order), `plots` the strip spans in plot order with their eaves, `ppm` the strip's pixels per metre.
 */
export function mapRoofline(intent: BlockFaceIntent, resolved: Obj[], plots: RooflinePlot[], ppm: number, read: RooflineRead, r = ROOFLINE_MAP): RooflineMapped {
  const out: RooflineMapped = {edits: [], claims: [], limits: []};
  const I = intent as unknown as {houses: Obj[]; types?: Obj[]};
  const houseOf = (pand: string) => I.houses.findIndex(h => h.pandId === pand);
  const limit = (k: number, component: string, what: string, pands: string[]) => { out.limits.push({component, what}); out.claims.push({element: k, plots: pands, how: 'limit', receipt: `${component}: ${what}`}); };
  /** The plot's own design front 0 (a type plot becomes an own design: the resolved front, the type's roof and rhythm). */
  const ownFront = (pand: string, why: string): Obj => {
    const k = houseOf(pand), h = I.houses[k];
    if (h.design) return h.design.fronts[0];
    const t = I.types?.find(x => x.id === h.type?.type), res = resolved[k];
    h.design = {fronts: clone(res.fronts), ...(res.roof ? {roof: clone(res.roof)} : t?.roof ? {roof: clone(t.roof)} : {}), palette: clone(res.palette)};
    h.rhythm = {...clone(t?.rhythm ?? {}), ...(h.rhythm ?? {})};
    delete h.type;
    out.edits.push({pand, at: `houses[${pand.slice(-6)}].design`, value: `own design from type ${t?.id ?? '?'}`, why});
    return h.design.fronts[0];
  };
  const crowned = new Map<string, {from: number; to: number}[]>();
  const els = read.elements.map((e, k) => ({e, k})).sort((a, b) => a.e.x0M - b.e.x0M);
  for (const {e, k} of els) {
    const ex = [e.x0M * ppm, e.x1M * ppm] as const;
    const on = plots.map(p => ({p, o: (Math.min(ex[1], p.px[1]) - Math.max(ex[0], p.px[0])) / ppm})).filter(x => x.o >= r.minOverlapM);
    if (!on.length || !(e.x1M > e.x0M)) { out.claims.push({element: k, plots: [], how: 'none', receipt: `element ${k + 1} (${e.kind}) on no plot`}); continue; }
    const pands = on.map(x => x.p.pandId), where = `${e.kind} x ${e.x0M.toFixed(1)}-${e.x1M.toFixed(1)} m, top ${e.topM.toFixed(1)} m`;
    if (e.belowCornice && ['raised-block', 'gable', 'wall-dormer', 'tower'].includes(e.kind)) out.limits.push({component: 'cornice stop at a raised element', what: `${where}: its wall and window start below the cornice, which stops at its sides; the kit runs the cornice under it`});
    if (e.kind === 'balustrade') { limit(k, 'roof balustrade', `${where}: a balustrade on the cornice`, pands); continue; }
    if (e.kind === 'roof-box' || (e.kind === 'raised-block' && e.body === 'glass')) { limit(k, 'roof box', `${where}: a ${e.body} structure set on the roof`, pands); continue; }
    if (e.kind === 'mansard') {
      const said: string[] = [];
      for (const {p} of on) {
        const hk = houseOf(p.pandId), h = I.houses[hk], res = resolved[hk], f = res.fronts[0], roof = h.design ? h.design.roof : I.types?.find(x => x.id === h.type?.type)?.roof;
        const seen = e.topM - p.eavesM;
        if (roof && (roof.rise ?? 0) >= 0.3 || f.roofFront === 'mansard') { said.push(`${p.pandId.slice(-6)} stated (roof rise ${roof?.rise ?? '-'}${f.roofFront ? ', ' + f.roofFront : ''})`); continue; }
        if (seen < 0.3) { said.push(`${p.pandId.slice(-6)} under 0.3 m seen`); continue; }
        const upper = upperStoreyM(f, p.eavesM), plumb = p.camera ? plumbRise(p.camera, p.eavesM, seen) : seen;
        if (!Number.isFinite(plumb)) { said.push(`${p.pandId.slice(-6)} no 70 degree face reaches ${r2(seen)} m on the strip`); continue; }
        const rise = r2(clamp(plumb / upper, 0.3, 1.0)), host = h.design ? h.design : I.types!.find(x => x.id === h.type.type)!;
        host.roof = {...(host.roof ?? {}), rise, ...(['slate', 'zinc', 'tile'].includes(read.roof.cover) ? {material: read.roof.cover} : {})};
        out.edits.push({pand: p.pandId, at: `${h.design ? `houses[${p.pandId.slice(-6)}].design` : `types[${host.id}]`}.roof`, value: host.roof, why: `mansard ${r2(seen)} m over the eaves on the strip = ${r2(plumb)} m plumb at 70 degrees (stripProjection.ts)`});
        said.push(`${p.pandId.slice(-6)} roof rise ${rise}`);
      }
      out.claims.push({element: k, plots: pands, how: said.some(s => s.includes('rise ') && !s.includes('stated')) ? 'written' : 'stated', receipt: `mansard: ${said.join('; ')}`});
      continue;
    }
    if (e.kind === 'dormer') {
      // Dormers are read and settled by the dormer settles (crownAnchor.ts); claimed by a front stating dormers.
      const stated = on.filter(({p}) => Number(resolved[houseOf(p.pandId)].fronts[0].dormers ?? 0) > 0);
      if (stated.length) out.claims.push({element: k, plots: pands, how: 'stated', receipt: `dormer: stated on ${stated.map(x => x.p.pandId.slice(-6)).join(', ')}`});
      else {
        const {p} = on.sort((a, b) => b.o - a.o)[0], f = ownFront(p.pandId, `a dormer at ${where}`), w = p.px[1] - p.px[0];
        f.dormers = 1; f.dormerAt = [{from: r2(clamp((ex[0] - p.px[0]) / w, 0, 1)), to: r2(clamp((ex[1] - p.px[0]) / w, 0, 1))}];
        f.dormerStyle = e.crest === 'point' ? 'pointed' : e.crest === 'pediment' ? 'pediment' : e.crest === 'round' || e.crest === 'segmental' ? 'arched' : 'flat';
        if (['brick', 'stone', 'timber', 'zinc'].includes(e.body)) f.dormerBody = e.body;
        out.edits.push({pand: p.pandId, at: `houses[${p.pandId.slice(-6)}].design.fronts[0] dormers`, value: {dormers: 1, dormerAt: f.dormerAt, dormerStyle: f.dormerStyle, dormerBody: f.dormerBody}, why: `${where}: ${e.evidence}`});
        out.claims.push({element: k, plots: [p.pandId], how: 'written', receipt: `dormer on ${p.pandId.slice(-6)}`});
      }
      continue;
    }
    if (e.kind === 'gable') {
      const said: string[] = [], written: string[] = [];
      // One crown across a party wall near its centre: two halves; else each plot's part (a crown per plot it stands on
      // by at least a metre), else the plot holding most of it.
      const big = on.filter(x => x.o >= 1.0);
      const centre = (ex[0] + ex[1]) / 2, wall = big.length === 2 ? big[0].p.px[1] : null;
      const halves = wall !== null && Math.abs(wall - centre) <= r.halfShare * (ex[1] - ex[0]);
      const parts = big.length ? big : [on.sort((a, b) => b.o - a.o)[0]];
      for (const [j, {p}] of parts.entries()) {
        const w = p.px[1] - p.px[0];
        let a = clamp((ex[0] - p.px[0]) / w, 0, 1), b = clamp((ex[1] - p.px[0]) / w, 0, 1);
        // Round E 3, the width rule: a stated crownAt holding the read's span is kept (the read sees the rakes, not the
        // base); otherwise the gable's full base measured on the strip (kneelers included; the strip is the facade plane
        // and the gable is flush, so its x needs no projection).
        const front0 = resolved[houseOf(p.pandId)].fronts[0];
        let width = '';
        if (!halves) {
          const st = front0.crownAt && !['flat', 'cornice'].includes(front0.gable) && !front0.crownGroups && !front0.crownHalf ? front0.crownAt as {from: number; to: number} : null;
          const tol = r.statedInM * ppm / w, baseM = e.shape ? e.shape.base[1] - e.shape.base[0] : e.x1M - e.x0M;
          if (st && a >= st.from - tol && b <= st.to + tol && (st.to - st.from) * w / ppm <= baseM + (e.shape ? r.statedSlackShapeM : r.statedSlackM)) { a = st.from; b = st.to; width = `stated crownAt ${st.from}-${st.to} kept (the read's span sits inside it)`; }
          // Unmeasured (a tree, a blown sky or a stepped crest over the rakes), the read's ruler estimate never narrows a
          // stated crown; where it runs up to `statedWidenM` wider on a side, the crown widens to hold both (mieris-14-22:
          // read 0.58, stated 0.62); further out it is a tree or a dormer, and the stated side stays (heije-41-53 117355).
          else if (st && !e.shape && Math.min(b, st.to) - Math.max(a, st.from) > 0.5 * (st.to - st.from)) {
            const wM = r.statedWidenM * ppm / w;
            a = st.from - a <= wM ? Math.min(a, st.from) : st.from; b = b - st.to <= wM ? Math.max(b, st.to) : st.to; width = a === st.from && b === st.to ? `stated crownAt ${st.from}-${st.to} kept (the strip does not measure this gable)` : `stated crownAt ${st.from}-${st.to} widened to the read's span`; }
          else if (e.shape) { a = clamp((e.shape.base[0] * ppm - p.px[0]) / w, 0, 1); b = clamp((e.shape.base[1] * ppm - p.px[0]) / w, 0, 1); width = `the strip's base ${e.shape.base[0]}-${e.shape.base[1]} m`; }
        }
        // A measured base snaps to a party wall only within 0.2 m (the share rule would move a kneeler half a metre).
        const snap = width.startsWith('stated') && width.includes('kept') ? 0 : width.startsWith('the strip') ? Math.min(r.snap, 0.2 * ppm / w) : r.snap;
        if (a < snap) a = 0; if (b > 1 - snap) b = 1;
        if (b - a < 0.2) { const c = (a + b) / 2; a = clamp(c - 0.1, 0, 0.8); b = a + 0.2; }
        const m = gableCrown(e, p.eavesM, {from: r2(a), to: r2(b)}, halves ? (j === 0 ? 'left' : 'right') : undefined, r, {spanM: (r2(b) - r2(a)) * w / ppm, upperM: upperStoreyM(front0, p.eavesM, true)});
        if (width && !('limit' in m)) m.said.unshift(width);
        if ('limit' in m) { out.limits.push({component: 'gable outline', what: `${where} on ${p.pandId.slice(-6)}: ${m.limit}`}); said.push(`${p.pandId.slice(-6)} limit`); continue; }
        const hk = houseOf(p.pandId), cur = resolved[hk].fronts[0];
        for (const l of m.limits) out.limits.push({component: 'apex piece', what: `${where} on ${p.pandId.slice(-6)}: ${l}`});
        if (e.spike && m.crown.gableOrnament?.apexPiece !== 'spike') out.limits.push({component: 'spike finial', what: `${where} on ${p.pandId.slice(-6)}: a thin spike on the apex; the kit's finials are crab, vase and ball`});
        // A front stating several crowns keeps them (a crown the read does not see is behind a tree, not gone).
        if (cur.crownGroups && !crowned.has(p.pandId)) { said.push(`${p.pandId.slice(-6)} stated (crownGroups ${cur.crownGroups.length})`); continue; }
        // A strip-measured gable is stated only when the front already draws it (span and rise within the shaped tolerances).
        const tol = e.shape ? r.statedShaped : r.stated;
        if (cur.gable === m.crown.gable && cur.gable !== 'shouldered' && cur.crownAt && Math.abs(cur.crownAt.from - m.crown.crownAt.from) <= tol.at && Math.abs(cur.crownAt.to - m.crown.crownAt.to) <= tol.at && !m.crown.gableOrnament
          && !(e.shape && cur.crownRise !== undefined && m.crown.crownRise !== undefined && Math.abs(cur.crownRise - m.crown.crownRise) > tol.rise)) { said.push(`${p.pandId.slice(-6)} stated (${cur.gable})`); continue; }
        const prev = crowned.get(p.pandId);
        if (prev) {
          // A second gable on one front: the front's crown repeated over axis groups (crownGroups), when it is the same kind.
          const f = ownFront(p.pandId, `a gable at ${where}`), spans = [...prev, m.crown.crownAt as {from: number; to: number}];
          const groups = spans.map(x => axesUnder(cur, x.from, x.to)).filter((x): x is NonNullable<typeof x> => !!x).map(x => ({from: x.from, to: x.to})).sort((x, y) => x.from - y.from);
          const clash = groups.some((g, j) => j && g.from <= groups[j - 1].to);
          if (f.gable !== m.crown.gable || f.crownHalf || m.crown.crownHalf || clash || groups.length !== spans.length) {
            out.limits.push({component: 'several gables on one front', what: `${where} on ${p.pandId.slice(-6)}: a ${m.crown.gable} gable beside its ${f.gable} gable${clash ? ' over the same axes' : ''}; crownGroups repeats one crown kind over separate axes`});
            said.push(`${p.pandId.slice(-6)} limit (second gable)`); continue;
          }
          delete f.crownAt; f.crownGroups = groups; prev.push(m.crown.crownAt);
          out.edits.push({pand: p.pandId, at: `houses[${p.pandId.slice(-6)}].design.fronts[0].crownGroups`, value: groups, why: `${where}: a second ${f.gable} gable on the front (${e.evidence})`});
          written.push(p.pandId); said.push(`${p.pandId.slice(-6)} crownGroups ${groups.map(g => `${g.from}-${g.to}`).join(', ')}`);
          continue;
        }
        crowned.set(p.pandId, [m.crown.crownAt]);
        const f = ownFront(p.pandId, `a gable at ${where}`);
        for (const key of CROWN_CLEAR) delete f[key];
        if (f.gableOrnament) { delete f.gableOrnament.stepPinnacles; delete f.gableOrnament.crestFill; if (!Object.keys(f.gableOrnament).length) delete f.gableOrnament; }
        Object.assign(f, clone(m.crown));
        if (m.crown.gableOrnament) f.gableOrnament = {...(f.gableOrnament ?? {}), ...m.crown.gableOrnament};
        out.edits.push({pand: p.pandId, at: `houses[${p.pandId.slice(-6)}].design.fronts[0] crown`, value: m.crown, why: `${where}: ${m.said.join(', ')} (${e.evidence})`});
        written.push(p.pandId); said.push(`${p.pandId.slice(-6)} ${m.crown.gable}`);
      }
      out.claims.push({element: k, plots: pands, how: written.length ? 'written' : said.some(s => s.includes('stated')) ? 'stated' : 'limit', receipt: `gable: ${said.join('; ')}`});
      continue;
    }
    // raised-block, tower, wall-dormer: a tower over the axes under it, on every plot it stands on by at least 0.5 m.
    const said: string[] = [], written: string[] = [];
    for (const {p, o} of on) {
      if (o < 0.5) continue;
      const hk = houseOf(p.pandId), cur = resolved[hk].fronts[0], w = p.px[1] - p.px[0];
      // A low block (under minTowerRiseM over the eaves) is a dormer-sized structure: claimed by a front stating dormers.
      if (e.topM - p.eavesM < r.minTowerRiseM) {
        if (Number(cur.dormers ?? 0) > 0) said.push(`${p.pandId.slice(-6)} stated (a low ${e.kind}, ${r2(e.topM - p.eavesM)} m over the eaves: the front's dormers)`);
        else out.limits.push({component: 'low roof structure', what: `${where} on ${p.pandId.slice(-6)}: ${r2(e.topM - p.eavesM)} m over the eaves, too low for a tower; no dormer stated`});
        continue;
      }
      const a = clamp((ex[0] - p.px[0]) / w, 0, 1), b = clamp((ex[1] - p.px[0]) / w, 0, 1), ax = axesUnder(cur, a, b);
      const n = cur.bayWidths?.length ?? (typeof cur.bays === 'number' ? cur.bays : 0);
      if (!ax || !n) { limit(k, 'raised block on a front without an axis grid', `${where} on ${p.pandId.slice(-6)}`, [p.pandId]); continue; }
      if (ax.from === 0 && ax.to === n - 1) { out.limits.push({component: 'raised block over the whole front', what: `${where} on ${p.pandId.slice(-6)}: a plumb block over every axis (an attic storey); a tower must leave an axis`}); said.push(`${p.pandId.slice(-6)} whole front`); continue; }
      if (cur.gable && !['flat', 'cornice'].includes(cur.gable)) {
        const ca = cur.crownAt ?? {from: 0, to: 1};
        if (Math.min(b, ca.to) - Math.max(a, ca.from) > 0) { out.limits.push({component: 'raised block beside a crown', what: `${where} on ${p.pandId.slice(-6)}: overlaps its ${cur.gable} crown`}); said.push(`${p.pandId.slice(-6)} crown overlap`); continue; }
      }
      if (ax.edgeOff * w / ppm > r.axisEdgeM) out.limits.push({component: 'tower edge off the axis grid', what: `${where} on ${p.pandId.slice(-6)}: its edge stands ${r2(ax.edgeOff * w / ppm)} m inside an axis; the tower covers axes ${ax.from}-${ax.to} (bayWidths would move the windows)`});
      const upper = upperStoreyM(cur, p.eavesM), rise = r2(clamp((e.topM - p.eavesM) / upper, 0.3, 3));
      const tower: Obj = {bays: {from: ax.from, to: ax.to}, cap: capOf(e), rise};
      if (e.windows >= 1) { tower.lights = 'per-axis'; tower.lightSill = e.belowCornice ? 0 : r2(clamp((e.windowSillM - p.eavesM) / upper, 0, 0.6)); tower.lightRise = r2(clamp((e.windowHM > 0 ? e.windowHM : 0.5 * upper) / upper, 0.2, 0.9)); }
      if (cur.tower?.bays && cur.tower.bays.from === ax.from && cur.tower.bays.to === ax.to) { said.push(`${p.pandId.slice(-6)} stated (tower ${ax.from}-${ax.to})`); continue; }
      if (cur.tower) { out.limits.push({component: 'second tower', what: `${where} on ${p.pandId.slice(-6)}: the front states a tower over other axes`}); continue; }
      const f = ownFront(p.pandId, `a ${e.kind} at ${where}`);
      f.tower = tower;
      if (e.kind !== 'tower' && e.crest !== 'flat' && e.crest !== 'none') out.limits.push({component: 'raised block crest', what: `${where}: a ${e.crest} top on a raised block; drawn ${tower.cap}`});
      out.edits.push({pand: p.pandId, at: `houses[${p.pandId.slice(-6)}].design.fronts[0].tower`, value: tower, why: `${where}: axes ${ax.from}-${ax.to} (${e.evidence})`});
      written.push(p.pandId); said.push(`${p.pandId.slice(-6)} tower ${ax.from}-${ax.to}`);
    }
    out.claims.push({element: k, plots: pands, how: written.length ? 'written' : said.some(s => s.includes('stated')) ? 'stated' : 'limit', receipt: `${e.kind}: ${said.join('; ') || 'nothing written'}`});
  }
  // A type no house places any more is dropped (its plots are own designs).
  if (I.types) I.types = I.types.filter(t => I.houses.some(h => h.type?.type === t.id));
  return out;
}

// ---------------------------------------------------------------------------------------------------------------------
// The claim: no silent drops at the roofline.

export const ROOFLINE_CLAIM = {bumpWidthM: 1.0, bumpRiseM: 0.8, gapM: 0.2, slackM: 0.3, cover: 0.7} as const;

export interface SkylineBump { pandId: string; x0M: number; x1M: number; topM: number; riseM: number }

/**
 * Bumps of a plot's strip skyline (columns every `stepM` across `px`, m over the foot; null where unread): runs of
 * columns at least `bumpRiseM` over the eaves, at least `bumpWidthM` wide, gaps of `gapM` bridged; abstaining columns
 * (blown, leafy, clipped) neither start nor carry a bump.
 */
export function skylineBumps(p: {pandId: string; px: [number, number]; eavesM: number; tops: (number | null)[]; abstain?: boolean[]}, ppm: number, stepM: number, r = ROOFLINE_CLAIM): SkylineBump[] {
  const out: SkylineBump[] = [], x0 = p.px[0] / ppm, n = p.tops.length, gap = Math.round(r.gapM / stepM);
  const up = (k: number) => !p.abstain?.[k] && p.tops[k] !== null && p.tops[k]! - p.eavesM >= r.bumpRiseM;
  for (let k = 0; k < n; k++) {
    if (!up(k)) continue;
    let j = k, miss = 0;
    while (j + 1 < n && (up(j + 1) || (miss < gap && j + 2 < n && up(j + 2)))) { if (!up(j + 1)) miss++; else miss = 0; j++; }
    if ((j - k + 1) * stepM >= r.bumpWidthM) {
      const top = Math.max(...p.tops.slice(k, j + 1).filter((v): v is number => v !== null));
      out.push({pandId: p.pandId, x0M: r2(x0 + k * stepM), x1M: r2(x0 + (j + 1) * stepM), topM: r2(top), riseM: r2(top - p.eavesM)});
    }
    k = j;
  }
  return out;
}

/** Bumps no element claims (at least `cover` of the bump inside an element's span, `slackM` either side). */
export function unclaimedBumps(bumps: SkylineBump[], elements: readonly Pick<RooflineElement, 'x0M' | 'x1M' | 'kind'>[], r = ROOFLINE_CLAIM): SkylineBump[] {
  return bumps.filter(b => {
    const w = b.x1M - b.x0M, spans = elements.map(e => [e.x0M - r.slackM, e.x1M + r.slackM] as const).sort((x, y) => x[0] - y[0]);
    let covered = 0, at = b.x0M;
    for (const [s0, s1] of spans) { const a = Math.max(at, s0), z = Math.min(b.x1M, s1); if (z > a) { covered += z - a; at = z; } }
    return covered < r.cover * w;
  });
}

/**
 * Measured edges: a flush element's edge (raised block, gable, tower, wall dormer) within `snapM` of the edge of a
 * skyline bump it overlaps takes the bump's edge (the read's ruler estimate is ±0.5 m; the skyline is the strip's own).
 * Plumb-sided elements (a raised block, a tower, a plumb gable) snap to `tall` bumps (their own outline: the 0.8 m bumps
 * run on into a mansard face beside them); a gable that narrows from the cornice (point, neck, bell, stepped) snaps to the
 * `low` bumps, whose edges are its foot. Returns new elements and what moved.
 */
export function snapElements(elements: readonly RooflineElement[], low: readonly SkylineBump[], tall: readonly SkylineBump[] = low, snapM = 1.5): {elements: RooflineElement[]; moved: string[]} {
  const moved: string[] = [];
  const out = elements.map(e => {
    if (!['raised-block', 'gable', 'tower', 'wall-dormer'].includes(e.kind)) return e;
    const plumb = e.kind !== 'gable' || e.outline === 'plumb' || e.outline === 'box';
    const bumps = plumb ? tall : low;
    const over = bumps.filter(b => Math.min(b.x1M, e.x1M) - Math.max(b.x0M, e.x0M) > 0.3);
    if (!over.length || (plumb && e.topM - Math.min(...over.map(b => b.topM - b.riseM)) < 1.6)) return e;
    const n = {...e};
    const l = over.map(b => b.x0M).sort((a, b) => Math.abs(a - e.x0M) - Math.abs(b - e.x0M))[0], r = over.map(b => b.x1M).sort((a, b) => Math.abs(a - e.x1M) - Math.abs(b - e.x1M))[0];
    if (Math.abs(l - e.x0M) <= snapM && Math.abs(l - e.x0M) >= 0.05) { n.x0M = l; moved.push(`${e.kind} left edge ${e.x0M} -> ${l} m (strip skyline)`); }
    if (Math.abs(r - e.x1M) <= snapM && Math.abs(r - e.x1M) >= 0.05) { n.x1M = r; moved.push(`${e.kind} right edge ${e.x1M} -> ${r} m (strip skyline)`); }
    return n;
  });
  return {elements: out, moved};
}

/**
 * The gable's outline measured on the strip skyline (`cols`: x along the strip, the solid top, abstain): plumb sides when
 * the top near both edges (outer `edge` share) stands at least `plumbM` over the eaves and the middle rises `riseM` more;
 * the shoulder is the lower edge's median top and the top the middle's 90th percentile. The read's outline is a guess at
 * the strip's 40 px/m (heije-40-56: steep wall gables read as points from the cornice); this is the strip's own line.
 */
export const GABLE_OUTLINE = {edge: 0.12, minEdgeM: 0.2, plumbM: 0.6, riseM: 0.3, pointM: 0.3, minCols: 3, plateauM: 0.15, reachM: 0.5, overTopM: 0.5} as const;
export function measureGableOutline(e: RooflineElement, cols: readonly {xM: number; top: number | null; abstain?: boolean}[], eavesM: number, r = GABLE_OUTLINE): {element: RooflineElement; receipt: string} | null {
  if (e.kind !== 'gable') return null;
  const w = e.x1M - e.x0M, band = Math.max(r.minEdgeM, r.edge * w);
  const tops = (a: number, b: number) => cols.filter(c => c.xM >= a && c.xM < b && c.top !== null && !c.abstain).map(c => c.top!).sort((x, y) => x - y);
  const med = (v: number[]) => v[v.length >> 1], q2 = (v: number[]) => v[Math.floor(0.2 * v.length)], q9 = (v: number[]) => v[Math.min(v.length - 1, Math.floor(0.9 * v.length))];
  const L = tops(e.x0M + 0.05, e.x0M + band), R = tops(e.x1M - band, e.x1M - 0.05), M = tops(e.x0M + 0.35 * w, e.x1M - 0.35 * w);
  if (L.length < r.minCols || R.length < r.minCols || M.length < r.minCols) return null;
  // Round E 3: the strip's edges over the read's top, or a middle far over it, are a tree or a blown sky (heije-41-53 no. 53:
  // branches read 6.4 m over the eaves), not the gable.
  const shoulder = Math.min(med(L), med(R)), apex = Math.min(q9(M), e.topM + r.overTopM);
  if (shoulder > e.topM + 0.3) return null;
  if (shoulder - eavesM >= r.plumbM && apex - shoulder >= r.riseM && e.outline !== 'plumb') {
    // The plumb top is the edges' plateau (their low quantile: the median of a band climbing the rake stands too high),
    // and the sides run out over that plateau where the read stopped short of it.
    const lo = Math.min(q2(L), q2(R)), sh = lo - eavesM >= r.plumbM ? lo : shoulder;
    const out = (x: number, dir: -1 | 1) => { let at = x; for (const c of [...cols].filter(c => dir < 0 ? c.xM < x && c.xM > x - r.reachM : c.xM > x && c.xM < x + r.reachM).sort((a, b) => dir * (a.xM - b.xM))) { if (c.top === null || c.abstain || Math.abs(c.top - sh) > r.plateauM) break; at = c.xM + dir * 0.05; } return r2(at); };
    const x0M = out(e.x0M, -1), x1M = out(e.x1M, 1);
    return {element: {...e, outline: 'plumb', x0M, x1M, shoulderM: r2(sh), topM: r2(apex)}, receipt: `gable x ${e.x0M}-${e.x1M}: read ${e.outline}; the strip's edges stand ${r2(sh - eavesM)} m over the eaves and its middle ${r2(apex - eavesM)} m: plumb sides${x0M !== e.x0M || x1M !== e.x1M ? `, sides out over the plateau to ${x0M}-${x1M}` : ''}`};
  }
  if (shoulder - eavesM < r.pointM && e.outline === 'plumb') {
    return {element: {...e, outline: 'point', shoulderM: eavesM, topM: r2(apex)}, receipt: `gable x ${e.x0M}-${e.x1M}: read plumb; the strip's edges stand ${r2(shoulder - eavesM)} m over the eaves: a point from the cornice`};
  }
  return null;
}

/**
 * Round E 3: a smooth-raked gable's outline on the strip skyline (`cols`: x along the strip, the solid top in m over the
 * pavement, abstain). The apex is the highest 3-column running median in the middle of the read's span (a spike or a
 * finial pole is thinner than that); the slope is the median fall per metre from the apex over the inner rakes, both
 * sides (gables are symmetric); each rake runs out while the skyline keeps within `lineTolM` of that line (gaps up to
 * `maxGapM`: a pole, a leaf); past its foot a plateau within `plateauTolM` for at most `reachM` is a kneeler and the base
 * ends where it does (a plateau running on is a neighbour's roof: the base is the foot). A side lost to a tree or a blown
 * sky mirrors the other. The integrator's E-2 review: heije-40-56, hasebroek-105-115 and bellamy-127-141 came out too
 * narrow (the read gives the rakes, not the base); hasebroek-90-98 and heije-41-53 a little shallow.
 */
export interface GableShape { apexXM: number; apexM: number; slope: number; foot: [number, number]; base: [number, number]; footM: number; fit: number; receipt: string }
export const GABLE_SHAPE = {lineTolM: 0.13, plateauTolM: 0.12, plateauDropM: 0.3, reachM: 0.6, maxGapM: 0.35, minSideM: 0.6, minFit: 0.7, minFitAgreed: 0.45, agreeShare: 0.2, lowFootM: 0.3, shoulderFootM: 0.5, minSlope: 0.5, maxSlope: 2.5, inner: [0.2, 0.85], minPairM: 0.3} as const;
export function measureGableShape(e: RooflineElement, cols: readonly {xM: number; top: number | null; abstain?: boolean}[], eavesM: number, r = GABLE_SHAPE): GableShape | null {
  if (e.kind !== 'gable' || e.steps > 0 || !['point', 'plumb', 'flat-top'].includes(e.outline)) return null;
  const good = cols.filter(c => c.top !== null && !c.abstain).sort((a, b) => a.xM - b.xM) as {xM: number; top: number}[];
  const w = e.x1M - e.x0M, half = w / 2, med = (v: number[]) => [...v].sort((a, b) => a - b)[v.length >> 1];
  const mid = good.filter(c => c.xM >= e.x0M + 0.25 * w && c.xM <= e.x1M - 0.25 * w);
  if (mid.length < 3) return null;
  let top0 = -Infinity, x0 = 0;
  for (let k = 1; k + 1 < mid.length; k++) { const m = med([mid[k - 1].top, mid[k].top, mid[k + 1].top]); if (m > top0) { top0 = m; x0 = mid[k].xM; } }
  // The rake slope: the median of pairwise slopes along each inner rake (Theil-Sen; the rounded apex and a finial left out).
  const inner = (dir: -1 | 1) => good.filter(c => { const d = dir * (c.xM - x0); return d >= r.inner[0] * half && d <= r.inner[1] * half; });
  const Ls = inner(-1), Rs = inner(1), pairs: number[] = [], bySide: number[][] = [[], []];
  for (const [side, dir, at] of [[Ls, -1, 0], [Rs, 1, 1]] as const) for (let i = 0; i < side.length; i++) for (let j = i + 1; j < side.length; j++) if (Math.abs(side[j].xM - side[i].xM) >= r.minPairM) { const v = -dir * (side[j].top - side[i].top) / (side[j].xM - side[i].xM); pairs.push(v); bySide[at].push(v); }
  // Both rakes give the same slope on their own (a tree or a blown sky on one side does not).
  const agreed = bySide.every(v => v.length >= 3) && Math.abs(med(bySide[0]) - med(bySide[1])) <= r.agreeShare * Math.max(med(bySide[0]), med(bySide[1]));
  if (pairs.length < 6) return null;
  const slope = med(pairs);
  if (!(slope >= r.minSlope && slope <= r.maxSlope)) return null;
  // Each rake's line (left: top = cL + s x, right: top = cR - s x); they meet at the sharp apex the kit draws.
  const cL = Ls.length >= 3 ? med(Ls.map(c => c.top - slope * c.xM)) : null, cR = Rs.length >= 3 ? med(Rs.map(c => c.top + slope * c.xM)) : null;
  const apexXM = cL !== null && cR !== null ? (cR - cL) / (2 * slope) : x0;
  const apexM = Math.min(top0 + 0.15, cL !== null && cR !== null ? (cL + cR) / 2 : cL !== null ? cL + slope * x0 : cR! - slope * x0);
  const line = (x: number) => apexM - slope * Math.abs(x - apexXM);
  const side = (dir: -1 | 1) => {
    const run = good.filter(c => dir * (c.xM - apexXM) > 0 && Math.abs(c.xM - apexXM) <= half + 2).sort((a, b) => dir * (a.xM - b.xM));
    let foot: number | null = null, footTop = Infinity, gap = 0, flat = 0, on = 0, n = 0;
    for (let k = 0; k < run.length; k++) {
      const c = run[k];
      if (line(c.xM) < eavesM + 0.1) break;
      n++;
      // On the rake: near its line and still falling (a kneeler plateau or a neighbour's ledge stops falling).
      if (Math.abs(c.top - line(c.xM)) <= r.lineTolM && (foot === null || c.top <= footTop - 0.3 * slope * Math.abs(c.xM - foot))) { foot = c.xM; footTop = c.top; gap = 0; flat = 0; on++; }
      else if (foot !== null && Math.abs(c.top - footTop) <= 0.06 && ++flat >= 2) { n -= flat; break; }
      else if ((gap += Math.abs(c.xM - (run[k - 1]?.xM ?? apexXM))) > r.maxGapM) { n -= Math.round(gap / 0.1); break; }
    }
    if (foot === null || Math.abs(foot - apexXM) < r.minSideM) return null;
    // Past the foot: a kneeler plateau (or nothing).
    const rest = run.filter(c => dir * (c.xM - foot!) > 0.01), level = rest[0]?.top;
    let base = foot + dir * 0.05, footM = line(foot);
    if (level !== undefined && level <= footM + 0.05 && level >= footM - r.plateauDropM) {
      let end: number | null = null;
      for (const c of rest) { if (Math.abs(c.xM - foot) > r.reachM + 0.05) break; if (Math.abs(c.top - level) <= r.plateauTolM) end = c.xM; else break; }
      const ranOn = end !== null && rest.some(c => Math.abs(c.xM - foot) > r.reachM && Math.abs(c.xM - foot) <= r.reachM + 0.15 && Math.abs(c.top - level) <= r.plateauTolM);
      if (end !== null && !ranOn) { base = end + dir * 0.05; footM = level; }
    }
    return {foot, base, footM, fit: n ? on / Math.max(1, n) : 0};
  };
  let L = side(-1), R = side(1);
  if (!L && !R) return null;
  // A rake that ran down to the eaves while the other stopped at a shoulder ran on into a neighbour's lower roof: mirror.
  if (L && R && L.footM < eavesM + r.lowFootM && R.footM >= eavesM + r.shoulderFootM) L = null;
  else if (L && R && R.footM < eavesM + r.lowFootM && L.footM >= eavesM + r.shoulderFootM) R = null;
  if (!L) L = {foot: 2 * apexXM - R!.foot, base: 2 * apexXM - R!.base, footM: R!.footM, fit: R!.fit};
  if (!R) R = {foot: 2 * apexXM - L.foot, base: 2 * apexXM - L.base, footM: L.footM, fit: L.fit};
  const fit = Math.min(1, L.fit, R.fit);
  if (fit < (agreed ? r.minFitAgreed : r.minFit)) return null;
  const footM = r2(Math.min(L.footM, R.footM));
  return {apexXM: r2(apexXM), apexM: r2(apexM), slope: r2(slope), foot: [r2(L.foot), r2(R.foot)], base: [r2(L.base), r2(R.base)], footM, fit: r2(fit),
    receipt: `gable x ${e.x0M}-${e.x1M}${agreed ? '' : ' (one rake read)'}: the strip's apex ${r2(apexM - eavesM)} m over the eaves at ${r2(apexXM)}, rakes ${r2(slope)} m/m to feet ${r2(L.foot)} / ${r2(R.foot)} (${r2(footM - eavesM)} m over the eaves), base ${r2(L.base)}-${r2(R.base)} m, fit ${r2(fit)}`};
}

/** Count schemaLimits across faces by component, most first. */
export function rankLimits(perFace: {face: string; limits: RooflineLimit[]}[]): {component: string; count: number; faces: string[]}[] {
  const m = new Map<string, {count: number; faces: Set<string>}>();
  for (const f of perFace) for (const l of f.limits) { const x = m.get(l.component) ?? {count: 0, faces: new Set<string>()}; x.count++; x.faces.add(f.face); m.set(l.component, x); }
  return [...m.entries()].map(([component, x]) => ({component, count: x.count, faces: [...x.faces]})).sort((a, b) => b.count - a.count || b.faces.length - a.faces.length);
}
