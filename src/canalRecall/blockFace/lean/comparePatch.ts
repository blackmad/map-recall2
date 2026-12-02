/**
 * Lean face pipeline, round 3, stage 5b (compare loop): a fresh-context call sees photo | render | overlay per plot and the
 * face's current designs, and returns a typed patch list. This module holds the pure parts: the patch types and schema,
 * the prompt, and `applyPatches`, which edits the face's designs one patch at a time and keeps only patches the kit's
 * validator accepts. The call and the crops are scripts/block-face/lean/compare.ts.
 *
 * What a patch may do:
 *   - set (or remove, value null) one field of a plot's front, roof or palette, or of a whole design;
 *   - split a plot into several house fronts (`split`: a pand the photo shows as N houses; the plot becomes its own design
 *     with N fronts of equal share, the current front copied into each, which later patches address by `front`);
 *   - restore a shopfront the strip shows (a `set` of `shopfront` on the plot; the kit's validator decides).
 * What it may never do: write a wall colour (palette.brick, wallTint, whitePoint, measuredPalette), which stays
 * measured (front read + wall fit); such a patch is refused here, before the validator.
 */
import {ACCENT_BALANCE, balanceAccent, whiteBandToStone} from './white.ts';
import type {BlockFaceIntent, GroundFloorUse, HouseDesign} from '../intent.ts';
import {GROUND_USES, validateBlockFace} from '../intent.ts';
import {CROWN_BODY_KEYS, CROWN_KEYS, GROUND_KEYS, resizePerStorey, resolvePlacement, type HouseTypeIntent} from '../houseType.ts';
import {expandToIntent, type FaceDesigns, type LeanDesign, type LeanPlot} from './designs.ts';
import {guardRailFronts} from './guardRails.ts';
import {PLATFORM_BALCONY_STYLES} from '../../buildingRecipe/intent.ts';

export type PatchScope = 'front' | 'roof' | 'palette';
export interface FieldPatch {
  op: 'set';
  /** 1-based plot number; null = every plot of `design`. */
  plot: number | null;
  /** Design id (required when plot is null). */
  design: string | null;
  /** After a split: which front of the plot (0-based); null = every front. */
  front: number | null;
  scope: PatchScope;
  /** Dot path inside the scope, e.g. `balconies.style`, `gable`, `shopfront`, `storeyHeights`. */
  field: string;
  /** The new value as JSON text; `null` removes the field. */
  valueJson: string;
  /** What in the photo shows it (plot, storey, element). */
  why: string;
  /** Needed to change a MEASURED field (front split, bayWidths, eaves): what the strip shows that the measurement missed. */
  newEvidence?: string | null;
}
export interface SplitPatch { op: 'split'; plot: number; houses: number; why: string; newEvidence?: string | null }
export type Patch = FieldPatch | SplitPatch;
export interface PatchAnswer { patches: Patch[]; note: string }

export const PATCH_SCHEMA = {
  type: 'object', additionalProperties: false, required: ['patches', 'note'],
  properties: {
    patches: {type: 'array', maxItems: 24, items: {type: 'object', additionalProperties: false, required: ['op', 'why'],
      properties: {
        op: {type: 'string', enum: ['set', 'split']},
        plot: {type: ['integer', 'null']}, design: {type: ['string', 'null']}, front: {type: ['integer', 'null']},
        scope: {type: 'string', enum: ['front', 'roof', 'palette']}, field: {type: 'string'}, valueJson: {type: 'string'},
        houses: {type: 'integer', minimum: 2, maximum: 4}, why: {type: 'string'}, newEvidence: {type: ['string', 'null']},
      }}},
    note: {type: 'string'},
  },
} as const;

/** Wall colour slots: measured, never patched. */
/** Wall colour slots and (round 4, white.ts) the cornice paint: measured, never patched. */
export const WALL_COLOUR_FIELDS = new Set(['brick', 'wallTint', 'whitePoint', 'cornice']);

export const PATCH_SYSTEM = `You compare a 3D model of one side of an Amsterdam street with the rectified street photo it was made from, and you fix the model's description so the drawing matches the photo. You see, per plot, three crops at the same scale: photo | model render | overlay (render over photo).
Fix what a passer-by would notice, in this order: house count per plot, roofline and gable shape, cornice line, storeys and window rows, windows per storey, balconies (projecting or flush, their style), white detail (bands, surrounds), the ground floor (shopfront or house door, door colour).
Rules:
- Change only fields in the KIT VOCABULARY, with allowed values. Use a field the vocabulary offers even if the current description does not use it yet (balconies.style stone-console for stone slabs on consoles, shouldered gables, groundFront kinds, shopfront).
- Never write a wall colour: palette brick, wallTint, whitePoint and the cornice paint (palette.cornice, measured against the white frames) are measured and refused. Door, frame, band and stone colours you may set as hex when the photo clearly differs.
- White detail: say each white element with its own field (palette.frame for frames and transom bars, bands + palette.band for string courses, windowSurround + palette.stone for sills, lintels and keystones); remove a white element the photo does not have. An arch is drawn only where the photo shows one: windowHead kind flat for rectangular heads; on a typed design's gabled variant, crowns.<variant>.windowHead / crowns.<variant>.windowSurround. A stepped gable ending in a point: gable step with crownStepCap "point". A brick frieze under the cornice is wall: cornice frieze only for a painted frieze.
- A plot whose photo shows several house fronts drawn as one house: a split patch (houses = the number of fronts), then set patches on that plot's fronts by index.
- A shared design's named crown or ground variant: plot null, design set, field "crowns.<variant>.<field>" or "grounds.<variant>.<field>" (e.g. crowns.big-gable.crownShoulder). A bare crown field (crownRise) changes every crown variant of the design.
- A plot the description draws without the shop the photo shows: if its ground is listed as residential, first a set patch with field "groundUse" and valueJson "\"shop\"" (scope front, that plot), then set shopfront (or groundFront) on that plot.
- Patch a whole design (plot null, design id) when every plot of it shows the miss; patch one plot when only it does.
- MEASURED fields (listed under the description) were read off the strip by measurement: a plot's front split (its fronts and their shares), a front's bayWidths, a plot's eaves line. Leave them; a patch that changes one is refused unless its newEvidence says what the strip shows that the measurement missed.
- Every patch says in why what in the photo shows it. If nothing structural is wrong, return an empty patch list.
Answer only with JSON matching the schema.`;

/**
 * The author's revision pass (face-kit lane, lennepkade-1-17 2026-12-01; David on the first batch: "not really capturing the
 * feel"): the author renders its description, sees it beside the photo and corrects it, up to `REVISE.passes` - 1 times
 * after the first pass, on every face (the compare loop runs only on a held face). Beyond structure it asks for the parts
 * that carry the feel at the review sheet's scale, each with its existing field (kitDigest.ts LIKENESS).
 */
export const REVISE = {passes: 3} as const;
/**
 * The roofline line of the revision focus (integrator 2026-12-02, on hals-69-79 and ruysch-307-393: the low-roof ask put
 * dormers 1.2-2.2 m over the 3DBAG max). A low roof is asked for only on the plots where the strip shows sky directly
 * above the cornice (skyRoof.ts skyOverCornice); `undefined` = not measured (the old wording, kept for the compare loop).
 */
/** Round 20 (hooch-8-22: four 1.8 m white flat dormers over a 1.07 m roof, install audit opening-outside 16.5 m2). */
export const DORMER_HOSTED = " A proud dormer over that low roof needs a body (dormerBody brick, stone, zinc or timber) or must rise no more than 0.3 m over the roof: a white trim box standing in the air is refused by the kit (dormers-hosted).";

/**
 * Round 20: the kit's refusals the revise must repair, as prompt lines, from the failing self-checks (compile-gates
 * detail `<pand6>/<gate>`). Only gates with a known author repair are listed; none = empty.
 */
export function kitRepairs(checks: readonly {id: string; pass: boolean; detail?: string; design?: string}[], plotOf: (pand6: string) => number | null): string[] {
  const out: string[] = [];
  // Round 20 (lairesse-7-19 round 19, held on opening-cols after two revise passes that never saw the count): the strip's
  // window columns against the model's, per design, as the self-check measured them.
  for (const c of checks) if (c.id === 'opening-cols' && !c.pass && c.detail) {
    const plots = [...c.detail.matchAll(/(\d{6}) (?:strip(?:-wide)?|read) ([\d-]+) vs model (\d+)/g)].map(m => `plot ${plotOf(m[1]) ?? m[1]} photo ${m[2]}, drawn ${m[3]}`);
    if (plots.length) out.push(`design ${c.design ?? '?'}: window columns per storey do not match the photo (${plots.join('; ')}): count the windows across one upper storey on the photo and set bays (or bayWidths/storeyAxes) to that count.`);
  }
  for (const c of checks) if (c.id === 'compile-gates' && !c.pass) for (const m of (c.detail ?? '').matchAll(/(\d{6})\/dormers-hosted/g)) {
    const n = plotOf(m[1]);
    out.push(`plot ${n ?? m[1]}: the kit refused its dormers (dormers-hosted): white trim boxes standing more than 0.3 m over the roof top, with nothing behind them. Lower them to the photo's height (dormerSize.rise), give them a body (dormerBody), or, only if the photo shows the roof that high, roof.dormerFloor true.`);
  }
  return out;
}

export function roofline(skyPlots?: readonly number[]): string {
  if (!skyPlots) return `- the roofline: dormers standing proud against the sky where the photo shows sky beside them (roof.pitchDeg 25-35, roof.rise 0.3, roof.dormerFloor null);${DORMER_HOSTED} A grey slate face only where the photo shows one;`;
  if (!skyPlots.length) return '- the roofline: the strip shows roof, not sky, directly above the cornice on every plot: keep the roof mass as drawn (do not lower it so dormers stand proud); dormers no taller than the photo shows;';
  return `- the roofline: only on plot(s) ${skyPlots.join(', ')} does the strip show sky directly above the cornice: there dormers may stand proud against the sky (roof.pitchDeg 25-35, roof.rise 0.3, roof.dormerFloor null), no taller than the photo shows;${DORMER_HOSTED} on the other plots keep the roof mass as drawn, a grey slate face where the photo shows one;`;
}
export function reviseFocus(pass: number, of: number, skyPlots?: readonly number[]): string {
  return `This is the author's own revision pass ${pass} of ${of}: the description was rendered and is shown beside the photo. Fix structure first, then the FEEL a passer-by sees at this scale, most visible first.
STRUCTURE (face-r4: the misses unaided authors left that the kit already draws), plot by plot against the photo:
- the outline: count the gables on each plot. Two or more gables on one front = crownGroups [{from, to}] (bay axes, inclusive) under one gable type, never one broad gable over the whole width; a flat-topped block (a cornice line, sky above it) between gabled plots is gable flat or cornice, never a pitched gable;
- the bay rhythm: unequal axes (wide-narrow-narrow-wide, a wide window beside a pair of narrow ones) = bayWidths weights per bay, counted by the brick piers between windows;
- a dark base storey (stone, tile or dark brick under a lighter wall) = paintedStoreys {storeys: [0], colour}; a light painted ground = groundFront wall colour;
- an arched entrance or gateway on the ground storey up to 2.6 m wide = doorArch {span, apex} on its doorBay; a wider carriage arch the kit cannot draw: name it in the note, and never draw a gable or tower for it;
- the window heads, storey by storey: a brick relieving arch or hood over the windows (darker red or light voussoirs) = windowHead {kind relieving, storeys, archRing {colour band|stone}} with palette.band the arch brick; an arched window = segmental or round. A ring in colour wall cannot be seen; never leave flat heads under arches the photo shows;
- the share of cream/white against brick on each front: deep cream cornices (entablature with its rise), cream stone stripes across the piers (bands painted + bandLines + bandHeights, pierBlocks), painted ground storeys (groundFront colour or paintedStoreys);
${roofline(skyPlots)}
- dormers: their body material and window size (dormerBody, dormerWindow, dormerSize);
- gable finish (renderedGable; brickStripes reaching into the gable);
- window widths and lights per bay as the photo shows them (one wide multi-light window is not two narrow ones).
If the render already reads like the photo, return an empty patch list.`;
}

export function patchPrompt(a: {street: string; plots: number; images: string[]; designs: string; digest: string; judge?: string; round: number; revise?: {pass: number; of: number; skyPlots?: readonly number[]; repairs?: readonly string[]}}): string {
  return `${a.street}: ${a.plots} plots, numbered left to right. ${a.revise ? `Revision pass ${a.revise.pass}.` : `Compare round ${a.round}.`}
Images: ${a.images.map((w, i) => `image ${i + 1} = ${w}`).join('; ')}.
${a.revise ? reviseFocus(a.revise.pass, a.revise.of, a.revise.skyPlots) + '\n' : ''}${a.revise?.repairs?.length ? `THE KIT AND THE SELF-CHECK FOUND (repair these first):\n${a.revise.repairs.map(r => `- ${r}`).join('\n')}\n` : ''}${a.judge ? `A structure judge held this face: ${a.judge}\n` : ''}
CURRENT DESCRIPTION (designs, and per plot its design, crown/ground variant and placement):
${a.designs}

KIT VOCABULARY (path: type [values] (how many lane designs use it)):
${a.digest}

Return the patches that make the drawing match the photo (at most 24, most visible first), and a one-sentence note.
A set patch: {op: "set", plot, design, front, scope: front|roof|palette, field (dot path), valueJson (JSON text of the new value, "null" to remove), why}.
A split patch: {op: "split", plot, houses, why}.`;
}

/** The description the patcher sees: designs without evidence and notes, plots with their design and placement. */
export function describeForPatch(fd: FaceDesigns): string {
  const strip = (o: unknown) => JSON.parse(JSON.stringify(o, (k, v) => k === 'evidence' || k === 'notes' || k === 'citation' || k === 'sources' ? undefined : v));
  const designs = fd.designs.filter(d => fd.plots.some(p => p.design === d.id)).map(d => d.type
    ? {id: d.id, kind: 'shared type', body: strip(d.type.body), crowns: strip(d.type.crowns), grounds: strip(d.type.grounds ?? {}), roof: strip(d.type.roof), palette: strip(Object.values(d.type.palettes)[0])}
    : {id: d.id, kind: 'own design', design: strip(d.design)});
  const plots = fd.plots.map((p, i) => ({n: i + 1, address: p.address, design: p.design, ground: p.groundFloor.use, ...(p.placement && Object.keys(p.placement).length ? {placement: strip(p.placement)} : {})}));
  const measured = [...measuredOf(fd)].map(([i, m]) => `plot ${i + 1}: ${[m.split ? `front split (${m.split} fronts, shares as written)` : '', m.bayWidthFronts.length ? `bayWidths on front(s) ${m.bayWidthFronts.join(', ')}` : '', m.eaves ? 'eaves line' : '', m.guardRails ? `no balconies on front(s) ${m.guardRails.join(', ')} (the strip's windows stand on a sill: a window guard, not a French window)` : ''].filter(Boolean).join('; ')}`);
  return JSON.stringify({designs, plots}) + (measured.length ? `\nMEASURED (refused without newEvidence): ${measured.join(' | ')}` : '');
}

/**
 * What the window lane measured on the strip, per plot (0-based): the front split (windowSize.ts fitFrontSplit, a receipt
 * in the design's notes), the fronts whose `bayWidths` were set from the strip's openings, and the eaves line
 * (continuity.measuredEaves). schuyt-18-34 restage 2026-12-02: a revision pass split plot 1 into four equal fronts and
 * redrew their bays over the window lane's measured 0.22/0.247/0.178/0.355 split.
 */
export interface MeasuredPlot { split: number | null; bayWidthFronts: number[]; eaves: boolean;
  /** Fronts whose guard balconies were dropped on the strip's sills (guardRails.ts); absent when none. */
  guardRails?: number[] }
export function measuredOf(fd: FaceDesigns): Map<number, MeasuredPlot> {
  const out = new Map<number, MeasuredPlot>(), eaves = new Set((fd.continuity?.measuredEaves ?? []).map(m => m.pand));
  fd.plots.forEach((p, i) => {
    const d = fd.designs.find(x => x.id === p.design);
    const notes: string[] = (d?.design?.notes ?? (d?.type as {notes?: string[]} | undefined)?.notes ?? []) as string[];
    const fronts = d?.design?.fronts ?? [];
    const split = fronts.length > 1 && notes.some(n => n.startsWith('lean front split (windowSize.ts fitFrontSplit)')) ? fronts.length : null;
    const bw = new Set<number>();
    for (const n of notes) { const m = /^lean window size(?:, front (\d+))? \(strip openings[^)]*\): bayWidths /.exec(n); if (m) bw.add(m[1] ? +m[1] : 0); }
    const guard = guardRailFronts(notes);
    const m: MeasuredPlot = {split, bayWidthFronts: [...bw].filter(k => (fronts[k] as {bayWidths?: unknown} | undefined)?.bayWidths || !d?.design).sort(), eaves: eaves.has(p.pandId), ...(guard.length ? {guardRails: guard} : {})};
    if (m.split || m.bayWidthFronts.length || m.eaves || guard.length) out.set(i, m);
  });
  return out;
}

/** The new evidence a patch must cite to change a measured field. */
const citesEvidence = (p: Patch) => typeof p.newEvidence === 'string' && p.newEvidence.trim().length >= 20;
/** Body height change (m) on a plot with a measured eaves line that is a change of the eaves, not a rounding. */
export const MEASURED_EAVES_TOLERANCE_M = 0.4;

/** Refuses a patch that changes a measured split or bayWidths without new evidence (throws with the reason). */
export function guardMeasured(fd: FaceDesigns, raw: Patch): void {
  const p = normalisePatch(raw);
  if (citesEvidence(p)) return;
  const at = (plot: number | null) => plot === null ? [] : [plot - 1];
  const plots = p.op === 'split' ? at(p.plot) : p.plot !== null ? at(p.plot) : fd.plots.map((x, i) => x.design === p.design ? i : -1).filter(i => i >= 0);
  const measured = measuredOf(fd);
  for (const i of plots) {
    const m = measured.get(i);
    if (!m) continue;
    if (p.op === 'split') { if (m.split) throw Error(`plot ${i + 1}: its front split (${m.split} fronts) is measured on the strip; give newEvidence to change it`); continue; }
    if (p.scope !== 'front') continue;
    const top = p.field.split('.')[0];
    if (m.split && (top === 'share' || top === 'fronts')) throw Error(`plot ${i + 1}: the front shares are measured on the strip; give newEvidence to change them`);
    const fr = p.front === null ? (m.split ? [] : [0]) : [p.front];
    if (/^(bayWidths|bayFill|bays)$/.test(top) && (p.front === null ? m.bayWidthFronts.length > 0 : fr.some(k => m.bayWidthFronts.includes(k)))) {
      throw Error(`plot ${i + 1}: ${top} on a front whose bayWidths are measured on the strip; give newEvidence to change them`);
    }
    if (top === 'balconies' && m.guardRails && (p.front === null ? m.guardRails.length > 0 : fr.some(k => m.guardRails!.includes(k)))) {
      throw Error(`plot ${i + 1}: balconies on a front whose windows the strip shows on a sill (a window guard, guardRails.ts); give newEvidence to add them`);
    }
  }
}

/** Body height of each front of each plot (its storey heights summed; null where the description gives none). */
export function bodyHeights(fd: FaceDesigns): (number | null)[][] {
  return fd.plots.map((_, i) => {
    try {
      return plotDesign(fd, i).fronts.map(f => { const h = (f as {storeyHeights?: number[]}).storeyHeights; return Array.isArray(h) ? h.reduce((a, b) => a + b, 0) : null; });
    } catch { return []; }
  });
}

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o));
// A bare windowHead/windowSurround patch stays a body field (one plot: a placement override); a named variant may set them.
const isCrown = (k: string) => (CROWN_KEYS as readonly string[]).includes(k) || k === 'cornice';
const isVariantCrown = (k: string) => isCrown(k) || (CROWN_BODY_KEYS as readonly string[]).includes(k);
const isGround = (k: string) => (GROUND_KEYS as readonly string[]).includes(k);

/** Sets (value !== null) or removes a dot path in an object (creating objects on the way). */
export function setPath(o: Record<string, unknown>, path: string, value: unknown): void {
  const parts = path.split('.').filter(Boolean);
  let cur: Record<string, unknown> = o;
  for (const k of parts.slice(0, -1)) {
    if (cur[k] === null || typeof cur[k] !== 'object') { if (value === null) return; cur[k] = {}; }
    cur = cur[k] as Record<string, unknown>;
  }
  const last = parts.at(-1)!;
  if (value === null) delete cur[last]; else cur[last] = value;
}

/** The current house design of one plot (a shared type resolved through its placement; an own design as written). */
export function plotDesign(fd: FaceDesigns, plotIndex: number): HouseDesign {
  const p = fd.plots[plotIndex], d = fd.designs.find(x => x.id === p.design)!;
  if (d.design) return clone(d.design);
  const {design} = resolvePlacement(d.type!, {type: d.type!.id, ...(p.placement ?? {})} as never, fd.street);
  const {notes: _n, ...rest} = design;
  return clone(rest) as HouseDesign;
}

/** Gives plot `i` its own design (a copy of what it draws now); returns the new design id. */
function detach(fd: FaceDesigns, i: number): string {
  const p = fd.plots[i], d = fd.designs.find(x => x.id === p.design)!;
  if (d.design && fd.plots.filter(x => x.design === d.id).length === 1) return d.id;
  const design = plotDesign(fd, i), id = `own-${p.pandId.slice(-6)}`;
  fd.designs = [...fd.designs.filter(x => x.id !== id), {id, design}];
  fd.plots[i] = {...p, design: id, placement: undefined, overrides: undefined, rhythm: {bays: 'as drawn', windowsPerStorey: 'as drawn', symmetry: 'as drawn', groundFloor: 'as drawn', signage: 'none', roofline: 'as drawn', ...(designRhythm(d) ?? {}), ...(p.rhythm ?? {})} as never};
  return id;
}
const designRhythm = (d: LeanDesign) => d.type?.rhythm;

/** Crown fields that only stand with a gable over the cornice (a front set to a plain top drops them). */
const GABLE_ONLY = (CROWN_KEYS as readonly string[]).filter(k => /^(crown|attic)/.test(k) || ['gableOrnament', 'renderedGable', 'shouldered'].includes(k));

/**
 * Sets one front field with the kit's coupled fields kept consistent, so a patch that is right on its own is not refused
 * for a field it did not touch (schuyt-18-34 round 3: a stone-console balcony refused for the old `projecting`, a cornice
 * top refused for the old `crownAt`, four storeys refused for three `storeyHeights`).
 */
function applyToFront(front: Record<string, unknown>, field: string, value: unknown) {
  const top = field.split('.')[0];
  // A shop and a ground front exclude each other, and a ground front stands on the street.
  if (value !== null && top === 'shopfront') delete front.groundFront;
  if (value !== null && top === 'groundFront') { delete front.shopfront; front.basement = 'none'; }
  if (top === 'storeys' && typeof value === 'number' && typeof front.storeys === 'number' && value !== front.storeys) {
    Object.assign(front, resizePerStorey(front as never, front.storeys, value));
  }
  if (top === 'storeyHeights' && Array.isArray(value) && typeof front.storeys === 'number' && value.length !== front.storeys && value.length !== front.storeys + 1) {
    Object.assign(front, resizePerStorey(front as never, front.storeys, value.length));
    front.storeys = value.length;
  }
  if (top === 'gable' && (value === 'cornice' || value === 'flat')) {
    for (const k of GABLE_ONLY) delete front[k];
    if (value === 'cornice' && (front.cornice === undefined || front.cornice === 'none')) front.cornice = 'simple';
  }
  setPath(front, field, value);
  const bal = front.balconies as Record<string, unknown> | undefined;
  if (bal && (top === 'balconies') && PLATFORM_BALCONY_STYLES.includes(bal.style as string)) delete bal.projecting;
  if (bal && (top === 'balconies') && bal.rail !== undefined && !PLATFORM_BALCONY_STYLES.includes(bal.style as string)) delete bal.rail;
}

/** A model leaves optional keys out where the schema says null: plot/design/front absent means null. */
export function normalisePatch(p: Patch): Patch {
  if (p.op !== 'set') return p;
  // A field written with its front in the path (`fronts[0].dormerWindow`, hals-69-79 restage 2026-12-02) landed as a
  // literal `fronts[0]` key inside the front, which the kit ignores: the index moves to `front`, the path keeps the rest.
  const m = /^fronts\[(\d+)\]\.(.+)$/.exec(p.field ?? '');
  return {...p, ...(m ? {field: m[2]} : {}), plot: p.plot ?? null, design: p.design ?? null, front: p.front ?? (m ? +m[1] : null), scope: p.scope ?? 'front', valueJson: p.valueJson ?? 'null'};
}

/** Placement fields of a plot on a shared type (a named crown or ground variant, the mirror). */
const PLACEMENT_FIELDS = new Set(['crown', 'ground', 'mirror']);

/** Applies one patch to the designs in place. Throws with the reason when it cannot apply. */
export function applyPatch(fd: FaceDesigns, raw: Patch): void {
  const patch = normalisePatch(raw), n = fd.plots.length;
  guardMeasured(fd, patch);
  if (patch.op === 'split') {
    const i = patch.plot - 1;
    if (!(i >= 0 && i < n)) throw Error(`no plot ${patch.plot}`);
    const id = detach(fd, i), d = fd.designs.find(x => x.id === id)!.design!;
    if (d.fronts.length > 1) throw Error(`plot ${patch.plot} already draws ${d.fronts.length} fronts`);
    const f0 = d.fronts[0], k = Math.max(2, Math.min(4, patch.houses));
    // Each house takes its share of the window axes; per-axis widths and the axis grid no longer apply.
    const part = clone(f0) as unknown as Record<string, unknown>;
    if (typeof part.bays === 'number') part.bays = Math.max(1, Math.round(part.bays / k));
    else if (Array.isArray(part.bays)) part.bays = (part.bays as number[]).map(b => Math.max(1, Math.round(b / k)));
    for (const key of ['bayWidths', 'axisGrid', 'storeyAxes', 'axisWindows', 'axisSizes', 'gridAt']) delete part[key];
    d.fronts = Array.from({length: k}, (_, j) => ({...clone(part), id: `h${j}`, share: +(1 / k).toFixed(4)})) as unknown as HouseDesign['fronts'];
    return;
  }
  let value: unknown;
  try { value = JSON.parse(patch.valueJson); } catch { throw Error(`valueJson is not JSON: ${patch.valueJson.slice(0, 60)}`); }
  const top = patch.field.split('.')[0];
  // The ground use as the photo shows it (a shop BAG lists as housing: ruysch-307-393 plots 6 and 9), per plot.
  if (patch.field === 'groundUse') {
    if (patch.plot === null || !(patch.plot >= 1 && patch.plot <= n)) throw Error('groundUse is set per plot');
    if (!(GROUND_USES as readonly string[]).includes(value as string)) throw Error(`groundUse ${String(value)} not in ${GROUND_USES.join('|')}`);
    const p = fd.plots[patch.plot - 1];
    fd.plots[patch.plot - 1] = {...p, groundFloor: {...p.groundFloor, use: value as GroundFloorUse['use'], agreement: 'photo-only', note: `lean compare loop: ${patch.why}`.slice(0, 200)}};
    return;
  }
  if (patch.scope === 'palette' && WALL_COLOUR_FIELDS.has(top)) throw Error(`palette.${top} is measured; never patched`);
  if (patch.scope === 'front' && (top === 'palette' || top === 'measuredPalette')) throw Error('wall colour is measured; never patched');
  if (!patch.field || /^(id|street|share)$/.test(top)) throw Error(`field ${patch.field} cannot be patched`);
  const targets: number[] = patch.plot !== null ? [patch.plot - 1] : fd.plots.map((p, i) => p.design === patch.design ? i : -1).filter(i => i >= 0);
  if (!targets.length || targets.some(i => !(i >= 0 && i < n))) throw Error(`no plot ${patch.plot ?? `of design ${patch.design}`}`);
  // A whole shared design: the type's body, every crown or ground variant, its roof or palettes.
  const shared = patch.plot === null ? fd.designs.find(x => x.id === patch.design)?.type : undefined;
  if (shared) { patchType(shared, patch, value); return; }
  if (/^(crowns|grounds|body)$/.test(top)) throw Error(`${patch.field}: a named variant is patched on the whole design (plot null); on one plot give the bare field`);
  for (const i of targets) {
    const d = fd.designs.find(x => x.id === fd.plots[i].design)!;
    if (d.type && patch.scope === 'front' && PLACEMENT_FIELDS.has(patch.field)) {
      if (patch.field === 'crown' && !(typeof value === 'string' && d.type.crowns[value])) throw Error(`design ${d.id} has no crown variant ${String(value)} (has ${Object.keys(d.type.crowns).join(', ')})`);
      if (patch.field === 'ground' && typeof value === 'string' && !d.type.grounds?.[value]) throw Error(`design ${d.id} has no ground variant ${value} (has ${Object.keys(d.type.grounds ?? {}).join(', ') || 'none'})`);
      const p = fd.plots[i], placement = {...(p.placement ?? {})} as Record<string, unknown>;
      if (value === null) delete placement[patch.field]; else placement[patch.field] = value;
      fd.plots[i] = {...p, placement: placement as LeanPlot['placement']};
      continue;
    }
    // One plot of a shared type, a body field: a placement override; a crown/ground/roof/palette field: its own design.
    if (d.type && patch.scope === 'front' && !isCrown(top) && !isGround(top) && !patch.field.includes('.') && patch.front === null) {
      // The coupled fields move with it, as on an own design (schuyt-18-34 approved 2026-12-02, plot 5 on type d2: five
      // storeys over the type's three windowHeights was refused); a field with nothing coupled overrides alone, as before.
      const p = fd.plots[i], prev = (p.placement?.overrides ?? {}) as Record<string, unknown>;
      const merged = structuredClone({...(d.type.body as unknown as Record<string, unknown>), ...prev}), was = structuredClone(merged);
      applyToFront(merged, patch.field, value);
      const coupled = Object.fromEntries(Object.keys(merged).filter(k => k !== top && JSON.stringify(merged[k]) !== JSON.stringify(was[k])).map(k => [k, merged[k]]));
      fd.plots[i] = {...p, placement: {...(p.placement ?? {}), overrides: {...prev, ...coupled, [top]: value}} as LeanPlot['placement']};
      continue;
    }
    const id = d.type ? detach(fd, i) : (fd.plots.filter(x => x.design === d.id).length > 1 ? detach(fd, i) : d.id);
    const own = fd.designs.find(x => x.id === id)!.design!;
    if (patch.scope === 'roof') { own.roof = {...own.roof}; setPath(own.roof as unknown as Record<string, unknown>, patch.field, value); continue; }
    if (patch.scope === 'palette') { own.palette = {...own.palette}; setPalette(own.palette as unknown as Record<string, unknown>, patch.field, value); continue; }
    const fronts = patch.front === null ? own.fronts : [own.fronts[patch.front]];
    if (fronts.some(f => !f)) throw Error(`plot ${i + 1} has no front ${patch.front}`);
    for (const f of fronts) applyToFront(f as unknown as Record<string, unknown>, patch.field, value);
  }
}

/**
 * Round 6 (white.ts balanceAccent): a frame, stone, band or sash hex the compare call reads off the photo is carried
 * through the palette's white point like the author's, or the white detail it fixes comes back tan.
 */
function setPalette(pal: Record<string, unknown>, field0: string, value: unknown) {
  // A palette-scope patch naming its field `palette.band` wrote a nested `palette` key the kit ignores (lennepkade-1-17).
  const field = field0.replace(/^palette\./, '');
  const wp = typeof pal.whitePoint === 'string' ? pal.whitePoint : undefined;
  setPath(pal, field, typeof value === 'string' && wp && (ACCENT_BALANCE.slots as readonly string[]).includes(field) ? balanceAccent(value, wp) : value);
  if (field === 'band') { const w = whiteBandToStone(pal); for (const k of Object.keys(pal)) if (!(k in w)) delete pal[k]; Object.assign(pal, w); }
}

function patchType(t: HouseTypeIntent, patch: FieldPatch, value: unknown) {
  const parts = patch.field.split('.'), top = parts[0];
  // A named variant: crowns.<name>.<field> / grounds.<name>.<field> (Ruyschstraat round 3 wrote these; they used to land
  // as a junk `crowns` key in the body and change nothing).
  if ((top === 'crowns' || top === 'grounds') && parts.length >= 3) {
    const set = (top === 'crowns' ? t.crowns : t.grounds) as Record<string, Record<string, unknown>> | undefined;
    const v = set?.[parts[1]];
    if (!v) throw Error(`no ${top} variant ${parts[1]} (has ${Object.keys(set ?? {}).join(', ') || 'none'})`);
    const sub = parts.slice(2).join('.');
    if (top === 'crowns') { if (!isVariantCrown(parts[2])) throw Error(`${parts[2]} is not a crown key`); setPath(v, sub, value); }
    else { if (!isGround(parts[2])) throw Error(`${parts[2]} is not a ground key`); applyToFront(v, sub, value); }
    return;
  }
  if (top === 'crowns' || top === 'grounds' || top === 'body') throw Error(`${patch.field}: name the variant (${top}.<name>.<field>) or give the bare field`);
  if (patch.scope === 'roof') { setPath(t.roof as unknown as Record<string, unknown>, patch.field, value); return; }
  if (patch.scope === 'palette') { for (const pal of Object.values(t.palettes)) setPalette(pal as unknown as Record<string, unknown>, patch.field, value); return; }
  if (isCrown(top)) { for (const c of Object.values(t.crowns)) setPath(c as unknown as Record<string, unknown>, patch.field, value); return; }
  if (isGround(top)) {
    t.grounds = t.grounds && Object.keys(t.grounds).length ? t.grounds : {main: {}};
    for (const g of Object.values(t.grounds)) applyToFront(g as Record<string, unknown>, patch.field, value);
    return;
  }
  applyToFront(t.body as unknown as Record<string, unknown>, patch.field, value);
}

export interface PatchOutcome { patch: Patch; applied: boolean; why?: string }

/**
 * Applies the patches one at a time to a copy of the designs; a patch the kit's validator refuses (or that cannot apply)
 * is rolled back and reported. Returns the patched designs and the outcome of every patch.
 */
export function applyPatches(fd: FaceDesigns, patches: Patch[], validate: (i: BlockFaceIntent) => void = i => validateBlockFace(JSON.parse(JSON.stringify(i)))): {fd: FaceDesigns; outcomes: PatchOutcome[]} {
  let cur = clone(fd);
  const outcomes: PatchOutcome[] = [];
  // Units applied and validated together: splits first (later patches address the split plot's fronts); a plot's
  // ground use with its shop or ground front (a shop ground without a shopfront is refused on its own).
  const isUse = (p: Patch): p is FieldPatch => p.op === 'set' && p.field === 'groundUse';
  const shopOf = (plot: number) => (p: Patch) => p.op === 'set' && p.plot === plot && /^(shopfront|groundFront)(\.|$)/.test(p.field);
  const used = new Set<Patch>(), units: Patch[][] = [];
  for (const p of patches) if (p.op === 'split') { units.push([p]); used.add(p); }
  for (const p of patches) if (isUse(p) && p.plot !== null) { const u = [p, ...patches.filter(shopOf(p.plot))]; u.forEach(x => used.add(x)); units.push(u); }
  for (const p of patches) if (!used.has(p)) units.push([p]);
  const eaves = measuredOf(fd);
  const tryUnit = (unit: Patch[]): string | null => {
    const next = clone(cur);
    try {
      for (const patch of unit) applyPatch(next, patch);
      // A measured eaves line (continuity.measuredEaves) is not moved by storeys or storey heights without new evidence.
      if (!unit.some(citesEvidence)) {
        const h0 = bodyHeights(cur), h1 = bodyHeights(next);
        h1.forEach((fronts, i) => {
          // A split changes the front count: compare like for like only.
          if (!eaves.get(i)?.eaves || fronts.length !== h0[i].length) return;
          fronts.forEach((h, k) => {
            const was = h0[i][k];
            if (h !== null && was !== null && Math.abs(h - was) > MEASURED_EAVES_TOLERANCE_M) throw Error(`plot ${i + 1}${fronts.length > 1 ? ` front ${k}` : ''}: body ${was.toFixed(1)} -> ${h.toFixed(1)} m moves its measured eaves line; give newEvidence to change it`);
          });
        });
      }
      validate(expandToIntent(next)); cur = next; return null;
    }
    catch (e) { return String((e as Error).message).split('\n').slice(0, 3).join(' | ').slice(0, 300); }
  };
  const refused: {unit: Patch[]; why: string}[] = [];
  for (const unit of units) { const why = tryUnit(unit); if (why) refused.push({unit, why}); else for (const patch of unit) outcomes.push({patch, applied: true}); }
  // Second pass: patches refused alone that touch the same plot front together (storeys with storeyHeights, bays with
  // bayWidths) are tried as one unit.
  const key = (p: Patch) => { const q = normalisePatch(p); return q.op === 'set' ? `${q.plot}|${q.design}|${q.front}` : `split|${q.plot}`; };
  const groups = new Map<string, {unit: Patch[]; why: string}[]>();
  for (const r of refused) groups.set(key(r.unit[0]), [...(groups.get(key(r.unit[0])) ?? []), r]);
  for (const g of groups.values()) {
    const all = g.flatMap(r => r.unit), why = g.length > 1 ? tryUnit(all) : g[0].why;
    for (const r of g) for (const patch of r.unit) outcomes.push(why ? {patch, applied: false, why: g.length > 1 ? r.why : why} : {patch, applied: true});
  }
  return {fd: cur, outcomes};
}
