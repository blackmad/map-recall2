/**
 * Lean face pipeline, stage 3 (design): one front per design, written by ONE model call that corrects the measured draft,
 * then assembled by code. Pure: prompt text, the answer schema, and the assembly (measured colours in, model colours for
 * the wall out, crown/ground variants and per-plot placements) live here; the call is scripts/block-face/lean/author.ts.
 *
 * Rules the assembly enforces whatever the model wrote:
 *   - the wall hex is measured (wallFit over the design's plots, median), never the model's: `palette.brick`,
 *     `wallTint: measured` (not on stucco), `whitePoint` from the strip's white frames when they read; a plot whose own
 *     measured wall is far from the design's (dE76 > PLOT_WALL_DE) keeps its own wall as a placement override;
 *   - kit gaps go to `schemaLimits` as {component, what}; the model is told never to fit the nearest option.
 */
import {lineOf} from './continuity.ts';
import type {HouseDesign, RhythmSpec} from '../intent.ts';
import type {HouseTypeIntent, HousePlacement} from '../houseType.ts';
import {rgbToLab} from '../../buildingRecipe/measureFacade.ts';
import {swatch} from '../../buildingRecipe/intent.ts';
import type {PlotFacts} from './facts.ts';
import {measuredDraft} from './facts.ts';
import type {PartitionDesign} from './partition.ts';
import {typeFromDesign, type LeanDesign, type LeanPlot} from './designs.ts';
import {balanceAccents, corniceTone, whiteBandToStone} from './white.ts';

export const PLOT_WALL_DE = 18;

export interface AuthorAnswer {
  description: string;
  design: HouseDesign;
  crowns?: Record<string, Record<string, unknown>>;
  grounds?: Record<string, Record<string, unknown>>;
  plots: {n: number; crown?: string; ground?: string; doorBay?: number | null; /** `row`: the body ends at the row's cornice line, only its gable rises above */ eaves?: 'row' | 'own'}[];
  rhythm: Partial<RhythmSpec>;
  schemaLimits: {component: string; what: string}[];
}

export const AUTHOR_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['description', 'design', 'plots', 'rhythm', 'schemaLimits'],
  properties: {
    description: {type: 'string'},
    design: {type: 'object', required: ['fronts', 'roof', 'palette'], properties: {fronts: {type: 'array', minItems: 1, maxItems: 1, items: {type: 'object'}}, roof: {type: 'object'}, palette: {type: 'object'}}},
    crowns: {type: 'object', additionalProperties: {type: 'object'}},
    grounds: {type: 'object', additionalProperties: {type: 'object'}},
    plots: {type: 'array', items: {type: 'object', additionalProperties: false, required: ['n'], properties: {n: {type: 'integer'}, crown: {type: 'string'}, ground: {type: 'string'}, doorBay: {type: ['integer', 'null']}, eaves: {type: 'string', enum: ['row', 'own']}}}},
    rhythm: {type: 'object', properties: {bays: {type: 'string'}, windowsPerStorey: {type: 'string'}, symmetry: {type: 'string'}, groundFloor: {type: 'string'}, signage: {type: 'string'}, roofline: {type: 'string'}, photoRows: {type: 'array', items: {type: 'integer'}}, photoGroundRows: {type: 'integer'}, photoGables: {type: 'integer'}}},
    schemaLimits: {type: 'array', items: {type: 'object', additionalProperties: false, required: ['component', 'what'], properties: {component: {type: 'string'}, what: {type: 'string'}}}},
  },
} as const;

export const AUTHOR_SYSTEM = `You author house fronts for a 3D street kit of Amsterdam, from rectified street photos. You correct a measured draft; you do not invent.
Rules:
- Use only the kit fields and values in the KIT VOCABULARY. A field you leave out takes a plain default.
- Never write a wall colour: palette.brick, wallTint and whitePoint are measured by code and overwritten. You may name wallMaterial (brick, stucco, painted-brick) and give frame/door/stone/band/cornice hex colours as seen.
- When the photo shows something the kit cannot express, do NOT pick the nearest option: leave it out and list it in schemaLimits as {component, what} (component = the kit part that is missing, what = what the photo shows, on which plots).
- One design covers every plot of the group: the shared architecture. Differences between plots go in named crown variants (everything above the cornice: dormer, gable, flat), named ground variants (shop or door ground) and a per-plot doorBay (door position counted from the left, 0-based, as seen).
- Use every field the photo calls for, including those few lane designs use yet: balconies.style stone-console (a stone slab on two consoles with an iron rail) for balconies that project on consoles, shouldered or curved gable shapes, a stepped gable that ends in a point (gable step + crownStepCap point; never bell for a gable with steps), a crown variant's own windowHead/windowSurround when the gabled houses have square heads where their neighbours have arches, groundFront kinds, door colour (palette.door) as seen.
- A plot's frontRead in the measured draft was read by eye on the photo, and code holds the design to it: gable (and stepCap point = crownStepCap "point") on that plot's crown, windowHeads flat = no arch over any upper window (windowHead.kind flat), arched = an arch over the windows on some storeys (relieving when a square-headed window sits under a brick arch, segmental or round only when the window itself is arched: decide from the image; a crown variant's own windowHead when it differs from its neighbours), ground shop-window = display glazing (a residential ground takes groundFront kind pui, never a shopfront), erker white = bayWindows with finish "painted", windowOpenings = the upper-storey axes (a wide two-light window may be one or two bays).
- eavesM in the measured draft is the cornice line read by eye on a height ruler: the front body ends there. A gable or dormer stands above it; a plain wall band under the cornice is part of the top storey, never a window row.
- Storeys count the ground storey. Read storeys, window axes, window kinds, heads, bands, balconies, cornice and roofline off the photo; the measured numbers are from code and may be wrong where the photo is clear.
- Two fields authors have skipped where the photo shows them (Round C): an axis whose windows differ in size from the others on the upper storeys (a narrow stair window on the door axis, a wider middle light) takes axisSizes.<axis> {width, height, head, storeys}, never the same window on every axis; a multi-light window whose posts read thick (broad white timber, stone) or thin (slim iron) takes mullionWidth in metres as the photo shows them. Write them whenever you see them; state in schemaLimits when you could not.
- Answer only with JSON matching the schema.`;

const hexToRgb = (h: string): [number, number, number] => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)) as [number, number, number];
const toHex = (c: number[]) => '#' + c.map(v => Math.round(Math.max(0, Math.min(255, v))).toString(16).padStart(2, '0')).join('');
const median = (v: number[]) => { const s = [...v].sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };
export const deltaE = (a: string, b: string) => { const p = rgbToLab(hexToRgb(a)), q = rgbToLab(hexToRgb(b)); return Math.hypot(p[0] - q[0], p[1] - q[1], p[2] - q[2]); };
export const medianHex = (hexes: string[]) => toHex([0, 1, 2].map(c => median(hexes.map(h => hexToRgb(h)[c]))));
const luma = (h: string) => { const [r, g, b] = hexToRgb(h); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };

/** The cleanest plot of a design: most usable strip, then the most wall pixels. */
export function cleanestPlot(plots: PlotFacts[]): PlotFacts {
  return [...plots].sort((a, b) => (b.quality?.usable ?? 0) - (a.quality?.usable ?? 0) || (b.wall?.pixels ?? 0) - (a.wall?.pixels ?? 0))[0];
}

/** The author prompt for one design. `number(p)` is the plot's label on the strip (1-based, street order). */
export function authorPrompt(a: {street: string; stripDate: string; digest: string; exemplars: string; d: PartitionDesign; plots: PlotFacts[]; number: (pandId: string) => number;
  images: {path: string; what: string}[]}): string {
  const lines = a.plots.map(p => `plot ${a.number(p.pandId)} (${p.address}): ${JSON.stringify(measuredDraft(p))}; ground use ${p.ground.use}${p.ground.name ? ` (${p.ground.name})` : ''}`);
  const crownGroups = a.d.crowns.length > 1 ? `\nCode grouped the tops (above the cornice) like this; confirm or correct with your crown variants: ${a.d.crowns.map(c => c.map(a.number).join('+')).join(' / ')}.` : '';
  return `Street: ${a.street}. Photo date ${a.stripDate}. This design group has ${a.plots.length} plot(s): ${a.plots.map(p => a.number(p.pandId)).join(', ')}.${crownGroups}
Images: ${a.images.map((im, i) => `image ${i + 1} = ${im.what}`).join('; ')}.

MEASURED DRAFT (code; heights in metres over the pavement; may be wrong where the photo is clear):
${lines.join('\n')}

KIT VOCABULARY (path: type [values] (how many lane designs use it)):
${a.digest}

TWO REAL EXEMPLARS (lane-authored designs the user liked; the same shape as your answer's design and rhythm):
${a.exemplars}

Write: description (one line), design (fronts: exactly one front with id "front0", the shared architecture with the main crown and main ground; roof; palette without brick), crowns (only if plots differ above the cornice: name -> crown fields incl. gable), grounds (only if plots differ at the ground: name -> ground fields such as shopfront, doorBay, basement), plots (every plot number with its crown and ground variant names, "main" for the design's own, and doorBay), rhythm (bays, windowsPerStorey, symmetry, groundFloor, signage, roofline as short text; photoRows = glazed openings per row bottom to top as seen on the main plot; photoGables), schemaLimits.`;
}

/**
 * One call for the whole face (round 2, cost): every design of the partition authored together, the digest and
 * exemplars sent once, all images read in one turn. Each design answer has the single-design shape plus its `id`.
 */
export interface FaceAuthorAnswer { designs: (AuthorAnswer & {id: string})[] }
export const FACE_AUTHOR_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['designs'],
  properties: {designs: {type: 'array', minItems: 1, items: {...AUTHOR_SCHEMA, required: ['id', ...AUTHOR_SCHEMA.required], properties: {id: {type: 'string'}, ...AUTHOR_SCHEMA.properties}}}},
} as const;

export function faceAuthorPrompt(a: {street: string; stripDate: string; digest: string; exemplars: string; designs: PartitionDesign[]; plots: PlotFacts[]; number: (pandId: string) => number;
  images: {path: string; what: string}[]}): string {
  const byId = new Map(a.plots.map(p => [p.pandId, p]));
  const groups = a.designs.map(d => {
    const ps = d.plots.map(id => byId.get(id)!);
    const lines = ps.map(p => `  plot ${a.number(p.pandId)} (${p.address}): ${JSON.stringify(measuredDraft(p))}; ground use ${p.ground.use}${p.ground.name ? ` (${p.ground.name})` : ''}`);
    const crowns = d.crowns.length > 1 ? `\n  code grouped its tops: ${d.crowns.map(c => c.map(a.number).join('+')).join(' / ')} (confirm or correct with crown variants)` : '';
    return `DESIGN ${d.id}: plots ${d.plots.map(a.number).join(', ')}${crowns}\n${lines.join('\n')}`;
  });
  return `Street: ${a.street}. Photo date ${a.stripDate}. The face has ${a.plots.length} plots, numbered left to right on the labelled strip. Code partitioned them into ${a.designs.length} design(s); author EVERY design, one entry each, with its id.
Images: ${a.images.map((im, i) => `image ${i + 1} = ${im.what}`).join('; ')}.

MEASURED DRAFT per design (code; heights in metres over the pavement; may be wrong where the photo is clear):
${groups.join('\n\n')}

KIT VOCABULARY (path: type [values] (how many lane designs use it)):
${a.digest}

REAL EXEMPLARS (lane-authored designs the user liked; the same shape as each design's design and rhythm):
${a.exemplars}

For each design write: id, description (one line), design (fronts: exactly one front with id "front0", the shared architecture with the main crown and main ground; roof; palette without brick), crowns (only if its plots differ above the cornice: name -> crown fields incl. gable and cornice), grounds (only if its plots differ at the ground: name -> ground fields such as shopfront, groundFront, doorBay, basement), plots (each of ITS plot numbers with crown and ground variant names, "main" for the design's own, doorBay, and eaves: "row" when the plot's front body ends at the same cornice line as its neighbours and only its gable or roof front rises above it (code may have read the gable's shoulders or a mansard's break as eaves), else leave it out), rhythm (bays, windowsPerStorey, symmetry, groundFloor, signage, roofline as short text; photoRows = glazed openings per row bottom to top on its main plot; photoGables), schemaLimits.
A plot whose ground use is not residential has a shop or another non-house ground: give it a shopfront when the photo shows display windows, otherwise a groundFront (the plain ground-front kinds in the vocabulary), never a bare house door alone.`;
}

/** One repair call for every design the validator refused (no images). */
export function faceRepairPrompt(failed: {id: string; answer: unknown; errors: string[]}[], digest: string): string {
  return `KIT VOCABULARY (path: type [values]):\n${digest}\n\nThese designs failed the kit validator. Fix exactly the listed problems and answer with {"designs": [...]} holding the full corrected JSON of each listed design (same shape, same id). Where a problem shows the kit cannot say something, remove that field and add a schemaLimits entry instead.\n\n` +
    failed.map(f => `DESIGN ${f.id}\nPROBLEMS:\n${f.errors.map(e => `- ${e}`).join('\n')}\nPREVIOUS ANSWER:\n${JSON.stringify(f.answer)}`).join('\n\n');
}

export function repairPrompt(previous: unknown, errors: string[], digest?: string): string {
  return `${digest ? `KIT VOCABULARY (path: type [values]):\n${digest}\n\n` : ''}Your previous answer failed the kit validator. Fix exactly these problems and answer with the full corrected JSON (same schema). Where a problem shows the kit cannot say something, remove that field and add a schemaLimits entry instead.\n\nPROBLEMS:\n${errors.map(e => `- ${e}`).join('\n')}\n\nPREVIOUS ANSWER:\n${JSON.stringify(previous)}`;
}

/** Plain defaults for required rhythm fields the model left out. */
function rhythmOf(r: Partial<RhythmSpec>, citation: string): RhythmSpec {
  return {bays: r.bays || 'as drawn', windowsPerStorey: r.windowsPerStorey || 'as drawn', symmetry: r.symmetry || 'as drawn', groundFloor: r.groundFloor || 'as drawn',
    signage: r.signage || 'none', roofline: r.roofline || 'as drawn', citation, ...(r.photoRows ? {photoRows: r.photoRows} : {}),
    ...(r.photoGroundRows !== undefined ? {photoGroundRows: r.photoGroundRows} : {}), ...(r.photoGables !== undefined ? {photoGables: r.photoGables} : {})};
}

/** Palette colour slots: a hex or a kit swatch name; anything else (an enum written into a colour) is dropped. */
const COLOUR_SLOTS = ['frame', 'door', 'shutters', 'stone', 'band', 'cornice', 'glassBlock', 'sash'];
export function cleanPalette(pal: Record<string, unknown>, isSwatch: (v: string) => boolean): Record<string, unknown> {
  const out = {...pal};
  for (const k of COLOUR_SLOTS) if (out[k] !== undefined && !(typeof out[k] === 'string' && (/^#[0-9a-f]{6}$/i.test(out[k] as string) || isSwatch(out[k] as string)))) delete out[k];
  return out;
}

/** Measured palette: the wall from wallFit (median over the plots), white point from the strip's white frames. */
export function measuredPalette(design: HouseDesign, plots: PlotFacts[]): HouseDesign['palette'] {
  const pal = cleanPalette(design.palette as unknown as Record<string, unknown>, v => swatch(v) !== v);
  delete pal.brick; delete pal.wallTint; delete pal.whitePoint;
  const walls = plots.map(p => p.wall?.hex).filter((h): h is string => !!h);
  const brick = walls.length ? medianHex(walls) : (plots.map(p => p.palette.wall).find(Boolean) ?? '#7a4a3a');
  const frames = plots.map(p => p.palette.frame).filter((h): h is string => !!h && luma(h) > 140);
  const stucco = pal.wallMaterial === 'stucco';
  const stripWhite = frames.length ? medianHex(frames) : undefined, whitePoint = !stucco ? stripWhite : undefined;
  // Round 6 (white.ts balanceAccent): the author's frame, stone, band and cornice hexes are read off the cast photo
  // (nassau-145-152's white lintels and bands drew tan, #b8b392); carried through the strip's white balance first.
  const bal = whiteBandToStone(balanceAccents(pal, stripWhite));
  // Round 4 (white.ts): the cornice paint from the strip's cornice band against the white frames, not the author's hex.
  const tone = corniceTone(plots.map(p => p.corniceBand).filter((h): h is string => !!h), whitePoint, typeof bal.frame === 'string' ? swatch(bal.frame) : undefined);
  if (tone) bal.cornice = tone.cornice;
  // Round 6: a design whose plots all read `dark` (black or anthracite paint) is painted brick, not brick.
  const families = plots.map(p => p.family).filter(Boolean);
  if (families.length && families.every(f => f === 'dark') && (bal.wallMaterial === undefined || bal.wallMaterial === 'brick')) bal.wallMaterial = 'painted-brick';
  return {...bal, brick, ...(!stucco ? {wallTint: 'measured' as const} : {}), ...(whitePoint ? {whitePoint} : {})} as HouseDesign['palette'];
}

/**
 * Assemble the model's answer into a lean design and its plots. A group of one plot is an own design; a larger group is
 * an inline face-local type placed by every plot.
 */
/**
 * A front naming `storeyAxes` on a single `bays` count: the kit checks storeyAxes against bays only when bays is a
 * per-storey array, and with a number the recipe's assembly goes non-finite (evertsen-52-66, 131498). The model means
 * "this storey uses these axes of the full grid": bays becomes per storey (the axes' count where named) on that grid.
 */
export function normaliseAxes(front: Record<string, unknown>): Record<string, unknown> {
  const axes = front.storeyAxes as Record<string, number[]> | undefined, n = front.bays, storeys = front.storeys;
  if (!axes || typeof n !== 'number' || typeof storeys !== 'number') return front;
  const at = (s: number) => axes[String(s)] ?? (s === storeys - 1 ? axes.last : undefined);
  return {...front, axisGrid: front.axisGrid ?? n, bays: Array.from({length: storeys}, (_, s) => at(s)?.length ?? n)};
}

/**
 * Crown variants the model names often leave out `cornice`, which every front needs (ruysch-307-393 159606). A variant
 * with a flat top, or a gable over part of the front (`crownAt`, the cornice runs beside it), keeps the main front's
 * cornice; a full-width gable variant (step, neck, bell, spout, ...) takes none.
 */
export function completeCrowns(crowns: AuthorAnswer['crowns'], front: Record<string, unknown>): AuthorAnswer['crowns'] {
  if (!crowns) return crowns;
  return Object.fromEntries(Object.entries(crowns).map(([k, c]) => {
    const v = c as Record<string, unknown>;
    const at = v.crownAt as {from: number; to: number} | undefined, partial = !!at && (at.from > 0.02 || at.to < 0.98);
    return [k, v.cornice !== undefined ? v : {...v, cornice: !v.gable || v.gable === 'flat' || partial ? front.cornice ?? 'none' : 'none'}];
  })) as AuthorAnswer['crowns'];
}

/** Fields a refusal never drops (the front cannot stand without them); a missing one gets the plain period value. */
const REQUIRED_FILL: Record<string, unknown> = {cornice: 'none'};
const ROOF_FILL: Record<string, unknown> = {material: 'slate'};
/** The kit's ground front bay limit (`groundFront.bays: 1..8`). */
export const GROUND_FRONT_MAX_BAYS = 8;
const KEEP = new Set(['storeys', 'bays', 'storeyHeights', 'windows', 'gable', 'id', 'street']);

/**
 * After the one repair, refusals the validator still names are settled in code instead of another call: the refused
 * optional field is dropped from the front and every crown/ground variant (a path with an index drops its top-level
 * field), a required one missing (`cornice`, `roof.material`) takes the plain period value. Every settlement is returned
 * as a schema limit ("read, not drawn"), never silent. Validator lines look like `front front0.<path>: <why>` or
 * `<path>: <why>` for roof/palette.
 */
export function settleRefusals(answer: AuthorAnswer, errors: string[], plotOfPand?: (pand6: string) => number | undefined, o: {drop?: boolean} = {}): {answer: AuthorAnswer; limits: {component: string; what: string}[]} {
  // `drop: false` (face round 7, before the repair call): only the exact fixes (ground fronts, required fills, projecting,
  // timber box, basement); a refusal whose only settlement is dropping the read field is left for the repair.
  const drop = o.drop !== false;
  const a: AuthorAnswer = JSON.parse(JSON.stringify(answer)), limits: {component: string; what: string}[] = [];
  // A trading ground (BAG use other than housing) the author gave no shop or ground front: a plain wall ground front, its
  // bays the front's ground axes with the plot's door (round 2, item 4: never refuse a non-residential ground).
  for (const e of errors) {
    const t = /^house (\d{6}): (\S+) ground floor needs a shopfront/.exec(e), n = t && plotOfPand?.(t[1]);
    if (!t || !n) continue;
    // A ground front says at most 8 bays (lairesse-7-19 d5, 2026-12-02: a 10-axis 1925 front was refused again and held).
    const f0 = a.design.fronts[0] as any, axes = Math.min(GROUND_FRONT_MAX_BAYS, Array.isArray(f0.bays) ? f0.bays[0] : f0.bays ?? 3), plot = a.plots.find(p => p.n === n);
    const door = Math.min(axes - 1, plot?.doorBay ?? (typeof f0.doorBay === 'number' ? f0.doorBay : 0));
    const name = `plain-${n}`;
    a.grounds = {...(a.grounds ?? {}), [name]: {groundFront: {kind: 'wall', bays: Array.from({length: Math.max(1, axes)}, (_, i) => i === door ? 'door' : 'window'), evidence: `lean pipeline: BAG ${t[2]} ground with no display windows read; plain wall ground front`}, basement: 'none'}};
    if (plot) plot.ground = name; else a.plots.push({n, ground: name});
    limits.push({component: 'groundFront', what: `plot ${n}: ${t[2]} ground without a shop read; plain wall ground front (door at axis ${door})`});
  }
  // The reverse (schuyt-18-34 plot 2): a residential plot left on its design's shop ground. A ground variant replaces
  // the type ground whole, so a door-only variant is the plain house ground (the body's windows continue).
  for (const e of errors) {
    const t = /^house (\d{6}): residential ground floor must not have a shopfront/.exec(e), n = t && plotOfPand?.(t[1]);
    if (!t || !n) continue;
    const f0 = a.design.fronts[0] as any, plot = a.plots.find(p => p.n === n);
    const door = plot?.doorBay ?? (typeof f0.doorBay === 'number' ? f0.doorBay : 0), name = `house-${n}`;
    a.grounds = {...(a.grounds ?? {}), [name]: {doorBay: door, basement: 'none'}};
    if (plot) plot.ground = name; else a.plots.push({n, ground: name});
    limits.push({component: 'shopfront', what: `plot ${n}: residential ground (BAG and photo) given its design's shop ground; plain house ground (door at axis ${door})`});
  }
  // Round 13 (reij-8-24 d4, 2026-12-02): a door counted past the front's axes (`doorBay: expected integer 0..2`) held the
  // face even after the repair call. An exact fix: the door at the nearest axis, on the front, its variants and the plots.
  for (const e of errors) {
    const t = /^front front0\.doorBay: expected integer 0\.\.(\d+)/.exec(e);
    if (!t) continue;
    const hi = +t[1], fix = (h: any) => { if (h && typeof h.doorBay === 'number' && (h.doorBay > hi || h.doorBay < 0 || !Number.isInteger(h.doorBay))) { const was = h.doorBay; h.doorBay = Math.max(0, Math.min(hi, Math.round(was))); return was; } return undefined; };
    const was = [a.design.fronts[0], ...Object.values(a.crowns ?? {}), ...Object.values(a.grounds ?? {}), ...a.plots].map(fix).filter(v => v !== undefined);
    if (was.length) limits.push({component: 'doorBay', what: `door at axis ${was.join(', ')} past the front's ${hi + 1} axes: drawn at the nearest axis (${hi})`});
  }
  const del = (o: any, path: string[]) => { for (const k of path.slice(0, -1)) { if (!o || typeof o !== 'object') return false; o = o[k]; } if (o && typeof o === 'object' && path.at(-1)! in o) { delete o[path.at(-1)!]; return true; } return false; };
  for (const e of errors) {
    let m = /^front front0\.([A-Za-z0-9_.[\]]+): (.*)$/.exec(e);
    if (m) {
      // An undefined value cannot be dropped (it is already absent): the part that needs it goes (`shopfront.awning.colour`
      // undefined drops the awning). A path with an index drops its top-level field.
      const raw = m[1], why = m[2], parts = raw.includes('[') ? [raw.split(/[.[]/)[0]] : raw.split('.');
      const path = /undefined/.test(why) && parts.length > 1 ? parts.slice(0, -1) : parts;
      const holders = [a.design.fronts[0] as any, ...Object.values(a.crowns ?? {}), ...Object.values(a.grounds ?? {})];
      if (path.length === 1 && path[0] in REQUIRED_FILL && /undefined not in/.test(why)) {
        for (const h of holders) if (h && h[path[0]] === undefined && h === a.design.fronts[0]) h[path[0]] = REQUIRED_FILL[path[0]];
        for (const h of Object.values(a.crowns ?? {}) as any[]) if (h[path[0]] === undefined) h[path[0]] = REQUIRED_FILL[path[0]];
        limits.push({component: raw, what: `not stated by the author; plain ${String(REQUIRED_FILL[path[0]])} (${why})`});
        continue;
      }
      if (KEEP.has(path[0])) continue;
      // Face round 7 (the repair call saved): two refusals with one exact fix, kept to the author's read.
      if (/already projects; drop projecting/.test(why)) { for (const h of holders) if (h?.balconies?.projecting) delete h.balconies.projecting; limits.push({component: 'balconies.projecting', what: `the platform balcony already projects: projecting dropped (${why})`}); continue; }
      if (/a box dormer is brick/.test(why)) {
        // A white timber roof box (heije-40-56, honthorst-42-50) is the flat dormer with a timber body; a box of another
        // body is the brick box.
        for (const h of holders) if (h?.dormerStyle === 'box' && h.dormerBody !== undefined && !['zinc', 'zinc-band', 'stone'].includes(h.dormerBody)) { if (h.dormerBody === 'timber') h.dormerStyle = 'flat'; else delete h.dormerBody; }
        limits.push({component: 'dormerBody', what: `a box dormer is brick, zinc or stone: a timber box is drawn as the flat timber dormer (${why})`});
        continue;
      }
      if (/use basement "none"/.test(why)) { for (const h of holders) if (h && h.groundFront) h.basement = 'none'; limits.push({component: 'basement', what: `a ground front stands on the street: basement none (${why})`}); continue; }
      if (!drop) continue;
      let dropped = false;
      for (const h of holders) dropped = del(h, path) || dropped;
      // Round 5 (schuyt-18-34 d3): an empty sign text, dropped, leaves a sign the kit still refuses for want of its
      // text; when the leaf is already gone the part that needs it goes (`shopfront.sign`).
      if (!dropped && path.length > 1) for (const h of holders) dropped = del(h, path.slice(0, -1)) || dropped;
      if (dropped) limits.push({component: raw, what: `read but refused by the kit, not drawn: ${why}`});
      continue;
    }
    m = /^(roof|palette)\.([A-Za-z0-9_]+): (.*)$/.exec(e);
    if (m) {
      const [, where, key, why] = m, o = (a.design as any)[where];
      if (!o) continue;
      if (where === 'roof' && key in ROOF_FILL && /undefined not in/.test(why)) { o[key] = ROOF_FILL[key]; limits.push({component: `roof.${key}`, what: `not stated by the author; plain ${String(ROOF_FILL[key])}`}); }
      else if (drop && where === 'palette' && key in o) { delete o[key]; limits.push({component: `palette.${key}`, what: `refused by the kit, not drawn: ${why}`}); }
    }
  }
  return {answer: a, limits};
}

/**
 * Crown proportions from the strip (round 2, item 2a): authors misread `crownRise` (4.5 m necks where the photo shows
 * 2.5 m, ruysch-307-393 plot 6). For a gabled crown, the measured top (skyline eaves + measured crown rise) over the
 * design's cornice line (median eaves of its plots), in top-storey heights, replaces the author's value when they differ
 * by more than 30 %. A `shouldered` gable scales its shoulder and rise together. Returns the corrected crown and a note.
 */
/**
 * Front read eaves on a gable over part of the front (face round 7, heije-40-56 plots 4-8, 2026-12-02): the read gave the
 * gable's shoulders (13.9 m) as the cornice and said the gable stands over the whole width, while the author drew it over
 * the right two of three axes (`crownAt` 0.24-0.88) with the gutter and a roof box beside it at 13.0 m on the strip
 * (3DBAG 13.27). The row line went to the shoulders, the storeys stretched and the gables were measured 1.8 m tall over it
 * (the strip: 2.6 m). A plot whose eaves are the front read's line, read as a full-width gable, drawn as one gable over
 * part of the front (crownAt off its edges by more than `edge`) and standing at least `overBagM` over 3DBAG's eaves takes
 * 3DBAG's eaves; every other plot is unchanged.
 */
export const PARTIAL_GABLE_EAVES = {overBagM: 0.4, edge: 0.05} as const;
export function partialGableEaves(p: Pick<PlotFacts, 'eaves' | 'gableOverFullWidth'>, crown: Record<string, unknown>, r = PARTIAL_GABLE_EAVES): PlotFacts['eaves'] | null {
  const e = p.eaves as PlotFacts['eaves'] & {readM?: number}, gable = crown.gable as string | undefined, at = crown.crownAt as {from: number; to: number} | undefined;
  if (!p.gableOverFullWidth || !gable || gable === 'cornice' || gable === 'flat' || crown.crownGroups || !at) return null;
  if (!(at.from > r.edge || at.to < 1 - r.edge)) return null;
  if (e.readM === undefined || e.useM !== +e.readM.toFixed(2) || !(e.useM - e.bagM >= r.overBagM)) return null;
  return {...e, useM: +e.bagM.toFixed(2), why: `${e.why}; the read line is the shoulders of a gable over part of the front (crownAt ${at.from}-${at.to}): 3DBAG eaves ${+e.bagM.toFixed(2)} m`};
}

export const CROWN_RISE_TOL = 0.3;
/**
 * A skyline crown reading the kit can believe: no taller than 4.5 m, nor than 1.25 x its width + 0.6 m. Branches over
 * the sky stretch the reading (schuyt-18-34 plots 2 and 5: step gables read 6.8 m tall over 2-2.6 m, drawn as spires).
 */
export const plausibleCrown = (c: {widthM: number; riseM: number}) => c.riseM <= Math.min(4.5, 1.25 * c.widthM + 0.6);
/**
 * Crown proportions the photo can show (face round 12). Necks were drawn as chimneys a storey too tall: on
 * obrecht-19-27 the author's crownRise 1.1 was "measured" up to 1.93 (a skyline eaves 2 m over 3DBAG's plus the crown
 * reading: the top 6.57 m over the cornice where 3DBAG's roof max stands 4.5 m over it), and vermeer-16-28 plot 2's author
 * wrote a stepped point 1.4 storeys (5.7 m) tall over a 2.5 m span. A measured top never stands more than `overMaxM` over
 * the plot's 3DBAG roof max, and no gabled crown rises more than `aspect` x its span + `baseM` (the plausibility rule the
 * skyline reading already obeys) nor more than 3DBAG's roof max over the cornice line allows.
 */
export const CROWN_SHAPE = {aspect: 1.25, baseM: 0.6, overMaxM: 0.3} as const;
export function crownShapeCap(crown: Record<string, unknown>, plots: PlotFacts[], lineM: number, topStoreyM: number, c = CROWN_SHAPE): {crown: Record<string, unknown>; note?: string} {
  const gable = crown.gable as string | undefined, rise = crown.crownRise as number | undefined;
  if (!gable || gable === 'cornice' || gable === 'flat' || gable === 'shouldered' || rise === undefined || !(topStoreyM > 0) || !plots.length || crown.crownGroups || crown.crownHalf) return {crown};
  const at = crown.crownAt as {from: number; to: number} | undefined, widths = plots.map(p => p.widthM).sort((a, b) => a - b), w = widths[widths.length >> 1];
  const span = (at ? at.to - at.from : 1) * w;
  const maxes = plots.map(p => p.roofMaxM).filter((v): v is number => typeof v === 'number' && v > lineM).sort((a, b) => a - b);
  const bag = maxes.length ? maxes[maxes.length >> 1] - lineM + c.overMaxM : Infinity;
  const capM = Math.min(c.aspect * span + c.baseM, bag), riseM = rise * topStoreyM;
  if (!(riseM > capM + 0.05) || !(capM > 0.3 * topStoreyM)) return {crown};
  const capped = +(capM / topStoreyM).toFixed(2);
  return {crown: {...crown, crownRise: capped}, note: `crownRise ${rise} -> ${capped} (${riseM.toFixed(2)} m over a ${span.toFixed(2)} m span; cap ${capM.toFixed(2)} m)`};
}
/**
 * `crownShapeCap` over a face's designs after any patch (the revise rewrites crowns after assembly: vermeer-16-28 plot 2's
 * stepped point came from the revise). Shared designs per crown variant over the plots that take it; own designs on
 * their front. Returns the notes; changes the designs in place.
 */
export function capDesignCrowns(designs: {id: string; type?: any; design?: any}[], plots: {pandId: string; design: string; placement?: {crown?: string}}[], facts: PlotFacts[]): string[] {
  const notes: string[] = [], factOf = new Map(facts.map(f => [f.pandId, f]));
  const lineOf = (ps: PlotFacts[]) => { const v = ps.map(p => p.eaves.useM).sort((a, b) => a - b); return v[v.length >> 1]; };
  for (const d of designs) {
    const own = plots.filter(p => p.design === d.id).map(p => ({p, f: factOf.get(p.pandId)})).filter((x): x is {p: typeof x.p; f: PlotFacts} => !!x.f);
    if (!own.length) continue;
    if (d.type?.crowns) {
      const top = (d.type.body?.storeyHeights as number[] | undefined)?.at(-1) ?? 3.2, mainGable = d.type.crowns.main?.gable;
      for (const [k, c] of Object.entries(d.type.crowns as Record<string, Record<string, unknown>>)) {
        const ps = own.filter(x => (x.p.placement?.crown ?? 'main') === k).map(x => x.f);
        if (!ps.length) continue;
        const r = crownShapeCap({gable: mainGable, ...c}, ps, lineOf(ps), top);
        if (r.note) { c.crownRise = r.crown.crownRise; notes.push(`${d.id}.${k}: ${r.note}`); }
      }
    } else if (d.design?.fronts?.[0]) {
      const f = d.design.fronts[0], top = (f.storeyHeights as number[] | undefined)?.at(-1) ?? 3.2, ps = own.map(x => x.f);
      const r = crownShapeCap(f, ps, lineOf(ps), top);
      if (r.note) { f.crownRise = r.crown.crownRise; notes.push(`${d.id}: ${r.note}`); }
    }
  }
  return notes;
}
export function measuredCrown(crown: Record<string, unknown>, plots: PlotFacts[], lineM: number, topStoreyM: number): {crown: Record<string, unknown>; note?: string} {
  const gable = crown.gable as string | undefined;
  if (!gable || gable === 'cornice' || gable === 'flat' || !(topStoreyM > 0)) return {crown};
  // A skyline the eaves choice refused (facts.ts chooseEaves: more than 2.5 m off 3DBAG) reads no crown either
  // (toussaint-53-71 164812, 2026-12-02: skyline 17.95 m over 3DBAG 13.89 m scaled a shouldered gable past the kit).
  const over = plots.filter(p => p.crown && p.eaves.skylineM !== null && !(Math.abs(p.eaves.skylineM - p.eaves.bagM) > 2.5) && plausibleCrown(p.crown)).map(p => Math.min(p.eaves.skylineM! + p.crown!.riseM, p.roofMaxM ? p.roofMaxM + CROWN_SHAPE.overMaxM : Infinity) - lineM).filter(v => v > 0.4).sort((a, b) => a - b);
  if (!over.length) return {crown};
  const m = over[over.length >> 1];
  if (gable === 'shouldered' && crown.shouldered) {
    const sh = crown.shouldered as {shoulder: number; rise: number; flatTop?: number}, total = sh.shoulder + sh.rise;
    if (Math.abs(total - m) / m <= CROWN_RISE_TOL) return {crown};
    const k = m / total;
    // Kept inside the kit's ranges (shoulder 0.1..3, rise 0.3..5): scaled past them the design was refused whole, the
    // repair could not undo a code change and the face was held (toussaint-53-71 d7, 2026-12-02: rise 3.6 scaled over 5).
    const clampTo = (v: number, lo: number, hi: number) => +Math.max(lo, Math.min(hi, v)).toFixed(2);
    return {crown: {...crown, shouldered: {...sh, shoulder: clampTo(sh.shoulder * k, 0.1, 3), rise: clampTo(sh.rise * k, 0.3, 5)}}, note: `shouldered ${total.toFixed(2)} m -> measured ${m.toFixed(2)} m`};
  }
  const want = +(m / topStoreyM).toFixed(2), had = crown.crownRise as number | undefined;
  if (had !== undefined && Math.abs(had - want) / want <= CROWN_RISE_TOL) return {crown};
  return {crown: {...crown, crownRise: Math.max(0.3, Math.min(2.5, want))}, note: `crownRise ${had ?? 'default'} -> measured ${want} (top ${m.toFixed(2)} m over the cornice line)`};
}

export function assembleDesign(a: {face: string; street: string; stripDate: string; d: PartitionDesign; plots: PlotFacts[]; answer: AuthorAnswer; number: (pandId: string) => number; /** the face's row cornice line (median eaves of every plot) */ rowLineM?: number}): {design: LeanDesign; plots: LeanPlot[]} {
  const {answer, plots} = a;
  const front = normaliseAxes({...(answer.design.fronts[0] as unknown as Record<string, unknown>), id: 'front0', street: a.street});
  // The roof is the one the street front implies (blockFace/recipeRoof.ts, `source: front`): the photo cannot see behind
  // the front, and 3DBAG's rear volumes stood up to 3 m over the dormers in the render (ruysch-307-393 plots 4 and 7).
  const roof = {...(answer.design.roof as unknown as Record<string, unknown>), source: 'front'} as Record<string, unknown>;
  const f0 = front as Record<string, any>, heights = (f0.storeyHeights as number[] | undefined) ?? [], topStorey = heights.at(-1) ?? 3.2;
  // A dormered cornice row shares one attic line (`roof.rise`): left to the 3DBAG p95 per plot, two identical plots of
  // ruysch-307-393 stood a storey-tall slate block over their neighbours. The attic reaches the dormer top plus 0.25 m.
  if (roof.rise === undefined && !roof.hip && (f0.gable === 'cornice' || f0.gable === 'flat') && f0.dormers) {
    const dz = (f0.dormerSize as {sill?: number; rise?: number} | undefined) ?? {};
    roof.rise = +Math.max(0.3, Math.min(1, ((dz.sill ?? 0.3) + (dz.rise ?? 1.5) + 0.25) / topStorey)).toFixed(2);
  }
  // A gable over part of the front read as full width (partialGableEaves): the eaves go back to 3DBAG's.
  for (const p of plots) {
    const v = answer.plots.find(x => x.n === a.number(p.pandId))?.crown ?? 'main';
    const c = v === 'main' ? front : (answer.crowns as Record<string, Record<string, unknown>> | undefined)?.[v] ?? front;
    const e = partialGableEaves(p, c);
    if (e) p.eaves = e;
  }
  // The crown proportions from the strip (measuredCrown): the main crown and every gabled crown variant.
  const atRow = (p: PlotFacts) => a.rowLineM !== undefined && answer.plots.find(x => x.n === a.number(p.pandId))?.eaves === 'row';
  const line = lineOf(plots.map(p => atRow(p) ? a.rowLineM! : p.eaves.useM)), crownNotes: string[] = [];
  const variantPlots = (name: string) => plots.filter(p => (answer.plots.find(x => x.n === a.number(p.pandId))?.crown ?? 'main') === name);
  const mainFix = measuredCrown(front, variantPlots('main'), line, topStorey);
  if (mainFix.note) { Object.assign(front, mainFix.crown); crownNotes.push(`main: ${mainFix.note}`); }
  if (answer.crowns) for (const [k, c] of Object.entries(answer.crowns)) { const r = measuredCrown(c, variantPlots(k), line, topStorey); if (r.note) { answer.crowns[k] = r.crown; crownNotes.push(`${k}: ${r.note}`); } }
  const mainCap = crownShapeCap(front, variantPlots('main'), line, topStorey);
  if (mainCap.note) { Object.assign(front, mainCap.crown); crownNotes.push(`main: ${mainCap.note}`); }
  if (answer.crowns) for (const [k, c] of Object.entries(answer.crowns)) { const r = crownShapeCap({gable: front.gable, ...c}, variantPlots(k), line, topStorey); if (r.note) { answer.crowns[k] = {...c, crownRise: r.crown.crownRise}; crownNotes.push(`${k}: ${r.note}`); } }
  if (crownNotes.length) (roof as Record<string, unknown>).evidence = `${roof.evidence ?? ''}${roof.evidence ? '; ' : ''}crowns from the strip: ${crownNotes.join('; ')}`;
  const design: HouseDesign = {...answer.design, roof: roof as unknown as HouseDesign['roof'], fronts: [front as unknown as HouseDesign['fronts'][number]], palette: measuredPalette(answer.design, plots)};
  const cite = (p: PlotFacts) => `strip.jpg ${a.stripDate} plot ${a.number(p.pandId)} (lean pipeline)`;
  const typeBrick = design.palette.brick;
  if (plots.length === 1) {
    const p = plots[0];
    // A one-plot design is drawn from its front: a named ground variant its plot takes (the settlement's plain ground for
    // a trading plot without a shop read, lairesse-7-19 d5 2026-12-02) is laid onto that front, or it was never drawn.
    const g = answer.plots.find(x => x.n === a.number(p.pandId))?.ground, variant = g && g !== 'main' ? (answer.grounds as Record<string, Record<string, unknown>> | undefined)?.[g] : undefined;
    if (variant) {
      const f0 = design.fronts[0] as unknown as Record<string, unknown>;
      if (variant.groundFront) delete f0.shopfront;
      if (variant.shopfront) delete f0.groundFront;
      Object.assign(f0, variant);
    }
    return {design: {id: a.d.id, design}, plots: [{pandId: p.pandId, slug: p.slug, address: p.address, groundFloor: p.ground, design: a.d.id, rhythm: rhythmOf(answer.rhythm, cite(p)), ...(atRow(p) ? {eavesAtRow: true as const} : {})}]};
  }
  const id = `${a.face}-${a.d.id}`;
  const type: HouseTypeIntent = typeFromDesign({id, description: answer.description || id, design, rhythm: rhythmOf(answer.rhythm, cite(cleanestPlot(plots))),
    evidence: [{face: a.face, pands: plots.map(p => p.pandId.slice(-6)), citation: `strip.jpg ${a.stripDate}, plots ${plots.map(p => a.number(p.pandId)).join(', ')}`}],
    crowns: completeCrowns(answer.crowns, front), grounds: answer.grounds});
  const byN = new Map(answer.plots.map(x => [x.n, x]));
  const out: LeanPlot[] = plots.map(p => {
    const x = byN.get(a.number(p.pandId));
    const placement: Omit<HousePlacement, 'type'> = {};
    if (x?.crown && x.crown !== 'main' && type.crowns[x.crown]) placement.crown = x.crown;
    if (x?.ground && x.ground !== 'main' && type.grounds?.[x.ground]) placement.ground = x.ground;
    const groundName = typeof placement.ground === 'string' ? placement.ground : 'main';
    if (x && x.doorBay !== undefined && x.doorBay !== (type.grounds?.[groundName] as {doorBay?: number | null} | undefined)?.doorBay) placement.doorBay = x.doorBay;
    if (p.wall && typeBrick && deltaE(p.wall.hex, typeBrick) > PLOT_WALL_DE) placement.paletteOverrides = {brick: p.wall.hex, ...(design.palette.wallMaterial !== 'stucco' ? {wallTint: 'measured' as const} : {})};
    return {pandId: p.pandId, slug: p.slug, address: p.address, groundFloor: p.ground, design: a.d.id, placement, rhythm: {citation: cite(p)}, ...(atRow(p) ? {eavesAtRow: true as const} : {})};
  });
  return {design: {id: a.d.id, type}, plots: out};
}
