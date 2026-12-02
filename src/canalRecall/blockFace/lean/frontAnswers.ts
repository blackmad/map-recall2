/**
 * Lean faces, Round B item 2 (David 2026-12-02, the Fable critique: "make the description say what the photos show"):
 * the front read's round-B answers settled into existing fields, each with its receipt.
 *
 *  - Hidden roof (`roof` tree / not-in-frame, the gable read none or unsure): the design draws the cornice only. Its
 *    crown loses every gable, attic and dormer field (reconcile.ts regable to none), and its roof becomes
 *    `{form: 'flat', source: 'front'}` with the reason as evidence: the kit then draws no roof mass over the cornice.
 *    Never a neighbour's roof, never an invented one (maes-106-114 plot 1: "roof hidden behind the tree; slate saddle
 *    roof" with a point gable the photo cannot show). A type shared with plots whose roof is seen keeps its crown; the
 *    hidden plots take a placement roof override, and any gable their crown draws is printed as read, not drawn.
 *  - Frame class (`frame` white / cream / dark): `palette.frame` takes the class's plain swatch when the stated frame is
 *    the other class and the strip's own frame measurement (frameRead.ts) had no reading for the design (the measurement
 *    outranks the eye). `colour` is printed, not drawn (no hue from a class).
 *  - Ground run and transient states are settled in groundRun.ts (`joined`) and frontRead.ts (`screenedHold`,
 *    `transientLines`).
 * Pure: mutates `fd`, returns receipts and sheet lines.
 */
import type {FaceDesigns} from './designs.ts';
import type {FrontReadFields} from './frontRead.ts';
import {regable} from './reconcile.ts';
import {statedClass} from './frameRead.ts';

export const FRONT_ANSWERS = {
  /** The plain swatch per read frame class (white is the kit's drawn white, cream an ivory, dark an anthracite). */
  frame: {white: '#f2f0ea', cream: '#e6dcc4', dark: '#2c2b29'} as Record<string, string>,
  /** A design's plots agree on a frame class when this share of its read plots name it. */
  share: 0.6,
} as const;

export interface AnswerPlot { pandId: string; n: number; read?: FrontReadFields }
export interface AnswerSettled { design: string; field: 'roof' | 'frame'; receipt: string; drawn: boolean }

type Obj = Record<string, unknown>;
const DORMER = ['dormers', 'dormerStyle', 'dormerAt', 'dormerParty', 'dormerCap', 'dormerSize', 'dormerWindow', 'dormerLights', 'dormerBody', 'dormerHoist', 'roofFront'];
const hidden = (r?: FrontReadFields) => !!r && (r.roof === 'tree' || r.roof === 'not-in-frame') && (r.gable === 'none' || r.gable === 'unsure');
const why = (r: FrontReadFields) => r.roof === 'tree' ? 'a tree hides the roof' : 'the photo cuts the roof off';
const gabled = (c: Obj) => !!c.gable && c.gable !== 'cornice' && c.gable !== 'flat' && c.gable !== 'none';

/** The cornice only: the crown regabled to none, its dormers and roof front dropped. */
export function corniceOnly(c: Obj): Obj {
  // A plain cornice or flat front stays as drawn (regable would turn a parapet's 'flat' into 'cornice'); the hoist beam
  // is a required boolean of the front and stands under the cornice, so it stays (maes-106-114 r1 compile).
  const o = c.gable === 'cornice' || c.gable === 'flat' ? {...c} : regable(c, {gable: 'none'} as FrontReadFields, undefined);
  for (const k of DORMER) delete o[k];
  return o;
}

export function settleFrontAnswers(fd: FaceDesigns, plots: readonly AnswerPlot[], o: {frameMeasured?: ReadonlySet<string>} = {}, c = FRONT_ANSWERS): {settled: AnswerSettled[]; limits: string[]} {
  const settled: AnswerSettled[] = [], limits: string[] = [];
  const readOf = (pandId: string) => plots.find(p => p.pandId === pandId);
  for (const d of fd.designs) {
    const mine = fd.plots.filter(p => p.design === d.id).map(p => readOf(p.pandId)).filter((p): p is AnswerPlot => !!p);
    const host = (d.design ?? d.type) as unknown as {notes?: string[]} | undefined;
    const note = (r: string) => { if (host) host.notes = [...(host.notes ?? []).filter(n => !n.startsWith(r.slice(0, 40))), r]; };
    // Hidden roof.
    const hid = mine.filter(p => hidden(p.read));
    if (hid.length) {
      const reason = `${hid.map(p => `plot ${p.n}: ${why(p.read!)}${p.read!.evidence ? ` (${p.read!.evidence})` : ''}`).join('; ')}`;
      if (d.design && hid.length === mine.length) {
        const before = d.design.fronts.map(f => String((f as unknown as Obj).gable ?? 'none'));
        d.design.fronts = d.design.fronts.map(f => corniceOnly(f as unknown as Obj)) as unknown as typeof d.design.fronts;
        const roof = (d.design.roof ?? {}) as unknown as Obj;
        d.design.roof = {...(roof.material ? {material: roof.material} : {}), form: 'flat', source: 'front', evidence: `roof not seen in the photo, cornice only (${reason})`} as typeof d.design.roof;
        const receipt = `lean hidden roof (frontAnswers.ts): ${reason}; the cornice only, no gable, dormers or roof form drawn (was gable ${before.join('/')}${roof.form ? `, roof ${String(roof.form)}` : ''})`;
        note(receipt); settled.push({design: d.id, field: 'roof', receipt, drawn: true});
        limits.push(`roof: ${d.id}: ${reason}; read, not drawn: the cornice only`);
      } else if (d.type) {
        const t = d.type as unknown as {body: Obj; crowns?: Record<string, Obj>};
        for (const p of hid) {
          const pl = fd.plots.find(x => x.pandId === p.pandId)!;
          const place = ((pl as unknown as {placement?: Obj}).placement ??= {}) as Obj;
          place.roof = {form: 'flat', source: 'front', evidence: `roof not seen in the photo, cornice only (plot ${p.n}: ${why(p.read!)})`};
          const crown = t.crowns?.[String(place.crown ?? 'main')] ?? (place.crown === undefined ? t.body : undefined);
          const g = crown && gabled({...t.body, ...crown});
          const receipt = `lean hidden roof (frontAnswers.ts): plot ${p.n}: ${why(p.read!)}; its roof is drawn flat behind the cornice (placement roof)${g ? `; its crown ${String(place.crown ?? 'main')} still draws the type's ${String({...t.body, ...crown}.gable)} gable (the type is shared with plots that show it)` : ''}`;
          note(receipt); settled.push({design: d.id, field: 'roof', receipt, drawn: true});
          limits.push(`roof: plot ${p.n}: ${why(p.read!)}; read, not drawn: no roof over the cornice${g ? ', the shared crown kept' : ''}`);
        }
      } else limits.push(`roof: ${d.id}: ${reason} on ${hid.length} of ${mine.length} plots; the design is shared with plots whose roof is seen, so its roof is kept`);
    }
    // Frame class.
    const classes = mine.map(p => p.read?.frame).filter((f): f is NonNullable<FrontReadFields['frame']> => !!f && f !== 'unsure');
    if (!classes.length || o.frameMeasured?.has(d.id)) continue;
    const count = new Map<string, number>();
    for (const f of classes) count.set(f, (count.get(f) ?? 0) + 1);
    const [cls, n] = [...count.entries()].sort((a, b) => b[1] - a[1])[0];
    if (n < c.share * classes.length) continue;
    if (cls === 'colour') { limits.push(`frame: ${d.id}: the frames read a clear colour on ${n} of ${classes.length} plots; read, not drawn (a class gives no hue)`); continue; }
    const want = cls === 'dark' ? 'dark' : 'light';
    const pals = (d.design ? [d.design.palette] : Object.values(d.type?.palettes ?? {})) as unknown as Obj[];
    const wrong = pals.filter(p => { const s = statedClass(p.frame); return s !== null && s !== want; });
    if (!wrong.length) continue;
    const colour = c.frame[cls], ev = mine.find(p => p.read?.frame === cls && p.read.evidence)?.read?.evidence;
    const receipt = `lean frame class (frontAnswers.ts): ${d.id} frames read ${cls} on ${n} of ${classes.length} plots${ev ? ` (${ev})` : ''}, stated ${wrong.map(p => p.frame).join('/')}, no strip frame reading: frame ${colour}`;
    for (const p of wrong) p.frame = colour;
    note(receipt); settled.push({design: d.id, field: 'frame', receipt, drawn: true});
  }
  return {settled, limits};
}
