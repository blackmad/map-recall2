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
import type {BlockFaceIntent, GroundFloorUse, HouseDesign} from '../intent.ts';
import {GROUND_USES, validateBlockFace} from '../intent.ts';
import {CROWN_BODY_KEYS, CROWN_KEYS, GROUND_KEYS, resolvePlacement, type HouseTypeIntent} from '../houseType.ts';
import {expandToIntent, type FaceDesigns, type LeanDesign, type LeanPlot} from './designs.ts';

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
}
export interface SplitPatch { op: 'split'; plot: number; houses: number; why: string }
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
        houses: {type: 'integer', minimum: 2, maximum: 4}, why: {type: 'string'},
      }}},
    note: {type: 'string'},
  },
} as const;

/** Wall colour slots: measured, never patched. */
export const WALL_COLOUR_FIELDS = new Set(['brick', 'wallTint', 'whitePoint']);

export const PATCH_SYSTEM = `You compare a 3D model of one side of an Amsterdam street with the rectified street photo it was made from, and you fix the model's description so the drawing matches the photo. You see, per plot, three crops at the same scale: photo | model render | overlay (render over photo).
Fix what a passer-by would notice, in this order: house count per plot, roofline and gable shape, cornice line, storeys and window rows, windows per storey, balconies (projecting or flush, their style), white detail (bands, surrounds), the ground floor (shopfront or house door, door colour).
Rules:
- Change only fields in the KIT VOCABULARY, with allowed values. Use a field the vocabulary offers even if the current description does not use it yet (balconies.style stone-console for stone slabs on consoles, shouldered gables, groundFront kinds, shopfront).
- Never write a wall colour: palette brick, wallTint and whitePoint are measured and refused. Door, frame, band and stone colours you may set as hex when the photo clearly differs.
- A plot whose photo shows several house fronts drawn as one house: a split patch (houses = the number of fronts), then set patches on that plot's fronts by index.
- A plot the description draws without the shop the photo shows: if its ground is listed as residential, first a set patch with field "groundUse" and valueJson "\"shop\"" (scope front, that plot), then set shopfront (or groundFront) on that plot.
- Patch a whole design (plot null, design id) when every plot of it shows the miss; patch one plot when only it does.
- Every patch says in why what in the photo shows it. If nothing structural is wrong, return an empty patch list.
Answer only with JSON matching the schema.`;

export function patchPrompt(a: {street: string; plots: number; images: string[]; designs: string; digest: string; judge?: string; round: number}): string {
  return `${a.street}: ${a.plots} plots, numbered left to right. Compare round ${a.round}.
Images: ${a.images.map((w, i) => `image ${i + 1} = ${w}`).join('; ')}.
${a.judge ? `A structure judge held this face: ${a.judge}\n` : ''}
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
  return JSON.stringify({designs, plots});
}

const clone = <T>(o: T): T => JSON.parse(JSON.stringify(o));
const isCrown = (k: string) => (CROWN_KEYS as readonly string[]).includes(k) || (CROWN_BODY_KEYS as readonly string[]).includes(k);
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

function applyToFront(front: Record<string, unknown>, field: string, value: unknown) {
  // A shop and a ground front exclude each other, and a ground front stands on the street.
  if (value !== null && field.split('.')[0] === 'shopfront') delete front.groundFront;
  if (value !== null && field.split('.')[0] === 'groundFront') { delete front.shopfront; front.basement = 'none'; }
  setPath(front, field, value);
}

/** Applies one patch to the designs in place. Throws with the reason when it cannot apply. */
export function applyPatch(fd: FaceDesigns, patch: Patch): void {
  const n = fd.plots.length;
  if (patch.op === 'split') {
    const i = patch.plot - 1;
    if (!(i >= 0 && i < n)) throw Error(`no plot ${patch.plot}`);
    const id = detach(fd, i), d = fd.designs.find(x => x.id === id)!.design!;
    if (d.fronts.length > 1) throw Error(`plot ${patch.plot} already draws ${d.fronts.length} fronts`);
    const f0 = d.fronts[0], k = Math.max(2, Math.min(4, patch.houses));
    d.fronts = Array.from({length: k}, (_, j) => ({...clone(f0), id: `h${j}`, share: +(1 / k).toFixed(4)})) as HouseDesign['fronts'];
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
  for (const i of targets) {
    const d = fd.designs.find(x => x.id === fd.plots[i].design)!;
    // One plot of a shared type, a body field: a placement override; a crown/ground/roof/palette field: its own design.
    if (d.type && patch.scope === 'front' && !isCrown(top) && !isGround(top) && !patch.field.includes('.') && patch.front === null) {
      const p = fd.plots[i];
      fd.plots[i] = {...p, placement: {...(p.placement ?? {}), overrides: {...((p.placement?.overrides ?? {}) as object), [top]: value}} as LeanPlot['placement']};
      continue;
    }
    const id = d.type ? detach(fd, i) : (fd.plots.filter(x => x.design === d.id).length > 1 ? detach(fd, i) : d.id);
    const own = fd.designs.find(x => x.id === id)!.design!;
    if (patch.scope === 'roof') { own.roof = {...own.roof}; setPath(own.roof as unknown as Record<string, unknown>, patch.field, value); continue; }
    if (patch.scope === 'palette') { own.palette = {...own.palette}; setPath(own.palette as unknown as Record<string, unknown>, patch.field, value); continue; }
    const fronts = patch.front === null ? own.fronts : [own.fronts[patch.front]];
    if (fronts.some(f => !f)) throw Error(`plot ${i + 1} has no front ${patch.front}`);
    for (const f of fronts) applyToFront(f as unknown as Record<string, unknown>, patch.field, value);
  }
}

function patchType(t: HouseTypeIntent, patch: FieldPatch, value: unknown) {
  const top = patch.field.split('.')[0];
  if (patch.scope === 'roof') { setPath(t.roof as unknown as Record<string, unknown>, patch.field, value); return; }
  if (patch.scope === 'palette') { for (const pal of Object.values(t.palettes)) setPath(pal as unknown as Record<string, unknown>, patch.field, value); return; }
  if (isCrown(top)) { for (const c of Object.values(t.crowns)) setPath(c as unknown as Record<string, unknown>, patch.field, value); return; }
  if (isGround(top)) {
    t.grounds = t.grounds && Object.keys(t.grounds).length ? t.grounds : {main: {}};
    for (const g of Object.values(t.grounds)) applyToFront(g as Record<string, unknown>, patch.field, value);
    return;
  }
  setPath(t.body as unknown as Record<string, unknown>, patch.field, value);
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
  for (const unit of units) {
    const next = clone(cur);
    try {
      for (const patch of unit) applyPatch(next, patch);
      validate(expandToIntent(next));
      cur = next;
      for (const patch of unit) outcomes.push({patch, applied: true});
    } catch (e) {
      const why = String((e as Error).message).split('\n').slice(0, 3).join(' | ').slice(0, 300);
      for (const patch of unit) outcomes.push({patch, applied: false, why});
    }
  }
  return {fd: cur, outcomes};
}
