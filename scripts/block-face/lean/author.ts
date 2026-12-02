/**
 * Lean face pipeline, stage 3 (design) I/O: one model call per design (the kit digest, two lane-authored exemplars, the
 * measured draft, the cleanest plot upscaled and one crop per other crown group), validated by the kit's own validator;
 * the validator's errors feed ONE repair call. Pure parts: src/canalRecall/blockFace/lean/author.ts.
 */
import {rowLineOf} from '../../../src/canalRecall/blockFace/lean/continuity.ts';
import fs from 'node:fs';
import {validateBlockFace, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {AUTHOR_SCHEMA, AUTHOR_SYSTEM, assembleDesign, authorPrompt, cleanestPlot, faceAuthorPrompt, faceRepairPrompt, FACE_AUTHOR_SCHEMA, repairPrompt, settleRefusals, type AuthorAnswer, type FaceAuthorAnswer} from '../../../src/canalRecall/blockFace/lean/author.ts';
import {expandToIntent, type LeanDesign, type LeanPlot} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import type {FaceFacts, PlotFacts} from '../../../src/canalRecall/blockFace/lean/facts.ts';
import type {PartitionDesign} from '../../../src/canalRecall/blockFace/lean/partition.ts';
import {modelCall, type Backend, type Usage} from '../../lib/modelCall.ts';
import {measuredFixes, readMismatches, reconcileInCode, reconcileRepairPrompt, type ReadMismatch, type ReadPlot, type ReadReceipt} from '../../../src/canalRecall/blockFace/lean/reconcile.ts';
import path from 'node:path';
import {plotCrop, STAGING} from './facts.ts';
import {compactDigest, keysOf} from '../../../src/canalRecall/blockFace/lean/kitDigest.ts';

const labelled = (face: string) => path.resolve(STAGING, face, 'strip-labelled.png');

/** Exemplar faces: never calibrated on (they are in every author prompt). */
export const EXEMPLAR_FACES = ['schuyt-18-34', 'hooft-13-27'] as const;
const EXEMPLARS: [string, number][] = [['schuyt-18-34', 1], ['hooft-13-27', 4]];
let exemplarText: string | null = null;
/** A face never sees itself as an exemplar (schuyt-18-34 is a pilot face too): its exemplar is left out. */
export function exemplars(exclude?: string): string {
  if (exclude && EXEMPLARS.some(([f]) => f === exclude)) return exemplarList(EXEMPLARS.filter(([f]) => f !== exclude));
  if (exemplarText) return exemplarText;
  exemplarText = exemplarList(EXEMPLARS);
  return exemplarText;
}
function exemplarList(list: [string, number][]): string {
  return list.map(([face, i]) => {
    // A frozen exemplar (lean/exemplars/<face>.json) outlives a re-authored face record, so prompts stay put.
    const frozen = `scripts/block-face/lean/exemplars/${face}.json`;
    const h: BlockFaceIntent['houses'][number] = fs.existsSync(frozen) ? JSON.parse(fs.readFileSync(frozen, 'utf8')).house : (JSON.parse(fs.readFileSync(`scripts/block-face/faces/${face}/intent.json`, 'utf8')) as BlockFaceIntent).houses[i];
    const {citation: _c, schemaLimits: _s, ...rhythm} = h.rhythm;
    const design = JSON.parse(JSON.stringify(h.design, (k, v) => k === 'notes' || k === 'evidence' ? undefined : v));
    return `${h.address} (${face}):\n${JSON.stringify({design, rhythm})}`;
  }).join('\n\n');
}

export const DIGEST = () => fs.readFileSync('scripts/block-face/lean/kit-digest.txt', 'utf8');

export interface AuthorOptions { backend?: Backend; model?: string; effort?: 'low' | 'medium' | 'high'; stage?: string; ledgerFace?: string; /** round 5: hold the design to the front read (default on) */ reconcile?: boolean }
export interface AuthorResult { design?: LeanDesign; plots?: LeanPlot[]; answer?: AuthorAnswer; errors: string[]; firstErrors?: string[]; settled?: {component: string; what: string}[]; calls: {ok: boolean; cached: boolean; usage: Usage; ms: number; repair: boolean}[] }

/** Problems of one assembled design, on a mini face of its own plots. */
export function designProblems(ff: FaceFacts, design: LeanDesign, plots: LeanPlot[]): string[] {
  try {
    const intent = expandToIntent({face: `${ff.face}-${design.id}`, street: ff.street, sources: [{id: 'strip', kind: 'street-panorama', capturedAt: ff.stripDate, image: ff.strip.image, license: 'Gemeente Amsterdam panorama, CC BY 4.0'}] as any,
      designs: [design], plots, continuity: {streetLevel: 'shared', corniceGroups: [], identical: [], ...(plots.length === 1 ? {lonePand: {evidence: 'validation of one design'}} : {})}});
    validateBlockFace(JSON.parse(JSON.stringify(intent)));
    return [];
  } catch (e) {
    return String((e as Error).message).split('\n').map(s => s.replace(/^\s*-\s*/, '').trim()).filter(Boolean).slice(0, 25);
  }
}

export async function authorDesign(ff: FaceFacts, d: PartitionDesign, o: AuthorOptions = {}): Promise<AuthorResult> {
  const plots = d.plots.map(id => ff.plots.find(p => p.pandId === id)!) as PlotFacts[];
  const number = (pandId: string) => ff.plots.findIndex(p => p.pandId === pandId) + 1;
  const main = cleanestPlot(plots);
  const images = [{path: plotCrop(ff.face, number(main.pandId) - 1, main.pandId, true), what: `plot ${number(main.pandId)} upscaled (the cleanest of the group)`}];
  for (const c of d.crowns.slice(0, 4)) if (!c.includes(main.pandId)) images.push({path: plotCrop(ff.face, number(c[0]) - 1, c[0]), what: `plot ${number(c[0])} (its top differs)`});
  // A plot with a different ground use than the main plot shows its ground.
  // A row of three or more: the labelled strip, so the tops and grounds of every plot can be assigned.
  if (plots.length >= 3 && fs.existsSync(labelled(ff.face))) images.push({path: labelled(ff.face), what: 'the whole face, plots numbered on the labels under the photo (assign each plot its crown and ground variant from this)'});
  const other = plots.find(p => p.ground.use !== main.ground.use && !images.some(im => im.path.includes(p.pandId.slice(-6))));
  if (other) images.push({path: plotCrop(ff.face, number(other.pandId) - 1, other.pandId), what: `plot ${number(other.pandId)} (its ground floor differs: ${other.ground.use})`});
  const prompt = authorPrompt({street: ff.street, stripDate: ff.stripDate, digest: DIGEST(), exemplars: exemplars(), d, plots, number, images});
  const base = {backend: o.backend ?? 'claude' as Backend, model: o.model ?? 'claude-sonnet-5-5', system: AUTHOR_SYSTEM, schema: AUTHOR_SCHEMA as object, images: images.map(i => i.path), stage: o.stage ?? 'author', face: o.ledgerFace ?? ff.face, effort: o.effort, timeoutMs: 600_000};
  const calls: AuthorResult['calls'] = [];
  const r = await modelCall<AuthorAnswer>({...base, prompt});
  calls.push({ok: r.ok, cached: r.cached, usage: r.usage, ms: r.ms, repair: false});
  if (!r.ok || !r.value || typeof r.value !== 'object') return {errors: [`author call failed: ${r.error ?? 'no answer'}`], calls};
  let answer = r.value;
  const assemble = (ans: AuthorAnswer) => { try { return assembleDesign({face: ff.face, street: ff.street, stripDate: ff.stripDate, d, plots, answer: ans, number}); } catch (e) { return {error: (e as Error).message}; } };
  let built = assemble(answer), errors = 'error' in built ? [built.error] : designProblems(ff, built.design, built.plots);
  const firstErrors = errors;
  if (errors.length) {
    // The repair sees the vocabulary, its answer and the validator's problems only: no images, no exemplars (cheap).
    const rr = await modelCall<AuthorAnswer>({...base, images: [], prompt: repairPrompt(answer, errors, DIGEST()), stage: `${base.stage}-repair`});
    calls.push({ok: rr.ok, cached: rr.cached, usage: rr.usage, ms: rr.ms, repair: true});
    if (rr.ok && rr.value && typeof rr.value === 'object') {
      answer = rr.value; built = assemble(answer);
      errors = 'error' in built ? [built.error] : designProblems(ff, built.design, built.plots);
    }
  }
  // Still refused after the repair: settle in code (drop the refused optional field, fill a missing required one),
  // twice at most, each settlement a schema limit. No further model call.
  let settled: {component: string; what: string}[] = [];
  for (let k = 0; k < 2 && !('error' in built) && errors.length; k++) {
    const s = settleRefusals(answer, errors);
    if (!s.limits.length) break;
    answer = {...s.answer, schemaLimits: [...(s.answer.schemaLimits ?? []), ...s.limits]}; settled = [...settled, ...s.limits];
    built = assemble(answer); errors = 'error' in built ? [built.error] : designProblems(ff, built.design, built.plots);
  }
  if ('error' in built || errors.length) return {answer, errors, firstErrors, calls, settled};
  return {design: built.design, plots: built.plots, answer, errors: [], firstErrors, calls, settled};
}

export interface FaceAuthorResult { byDesign: Map<string, AuthorResult>; calls: AuthorResult['calls']; errors: string[]; reconcile?: {mismatches: ReadMismatch[]; receipts: ReadReceipt[]} }

/**
 * Round 2: every design of the face in ONE call (labelled strip + the cleanest plot of each design upscaled, read in one
 * turn; digest and exemplars once), then ONE repair call for all refused designs (no images), then the code settlement.
 */
export async function authorFace(ff: FaceFacts, designs: PartitionDesign[], o: AuthorOptions = {}): Promise<FaceAuthorResult> {
  const number = (pandId: string) => ff.plots.findIndex(p => p.pandId === pandId) + 1;
  const rowLineM = rowLineOf(ff.plots);
  const plotsOf = (d: PartitionDesign) => d.plots.map(id => ff.plots.find(p => p.pandId === id)!) as PlotFacts[];
  const images: {path: string; what: string}[] = [];
  if (fs.existsSync(labelled(ff.face))) images.push({path: labelled(ff.face), what: 'the whole face, plots numbered on the labels under the photo'});
  for (const d of designs) { const m = cleanestPlot(plotsOf(d)); images.push({path: plotCrop(ff.face, number(m.pandId) - 1, m.pandId, true), what: `plot ${number(m.pandId)} upscaled (design ${d.id})`}); }
  const digest = DIGEST();
  const prompt = faceAuthorPrompt({street: ff.street, stripDate: ff.stripDate, digest, exemplars: exemplars(ff.face), designs, plots: ff.plots, number, images});
  const base = {backend: o.backend ?? 'claude' as Backend, model: o.model ?? 'claude-sonnet-5-5', system: AUTHOR_SYSTEM, schema: FACE_AUTHOR_SCHEMA as object, stage: o.stage ?? 'author', face: o.ledgerFace ?? ff.face, effort: o.effort, timeoutMs: 900_000};
  const calls: AuthorResult['calls'] = [], byDesign = new Map<string, AuthorResult>();
  const r = await modelCall<FaceAuthorAnswer>({...base, prompt, images: images.map(i => i.path)});
  calls.push({ok: r.ok, cached: r.cached, usage: r.usage, ms: r.ms, repair: false});
  if (!r.ok || !Array.isArray(r.value?.designs)) return {byDesign, calls, errors: [`author call failed: ${r.error ?? 'no answer'}`]};
  const answers = new Map<string, AuthorAnswer>(r.value!.designs.map(a => [a.id, a]));
  const check = (d: PartitionDesign, ans: AuthorAnswer | undefined) => {
    if (!ans) return {errors: [`${d.id}: no answer for this design`]};
    try { const b = assembleDesign({face: ff.face, street: ff.street, stripDate: ff.stripDate, d, plots: plotsOf(d), answer: ans, number, rowLineM}); return {built: b, errors: designProblems(ff, b.design, b.plots)}; }
    catch (e) { return {errors: [(e as Error).message]}; }
  };
  const state = new Map(designs.map(d => [d.id, {answer: answers.get(d.id), ...check(d, answers.get(d.id)), first: [] as string[]}]));
  for (const st of state.values()) st.first = st.errors;
  // Face round 7 (budget): the refusals with one exact fix are settled in code first; the repair call (17-24k tokens) runs
  // only for designs still refused, and sees only the digest lines of the fields its designs use.
  const exact = new Map<string, {component: string; what: string}[]>();
  for (const d of designs) {
    const st = state.get(d.id)!;
    if (!st.answer || !st.errors.length) continue;
    const sr = settleRefusals(st.answer, st.errors, p6 => { const i = d.plots.findIndex(id => id.endsWith(p6)); return i < 0 ? undefined : number(d.plots[i]); }, {drop: false});
    if (!sr.limits.length) continue;
    const answer = {...sr.answer, schemaLimits: [...(sr.answer.schemaLimits ?? []), ...sr.limits]};
    Object.assign(st, {answer, built: undefined}, check(d, answer));
    exact.set(d.id, sr.limits);
  }
  const failed = designs.filter(d => state.get(d.id)!.errors.length && state.get(d.id)!.answer);
  if (failed.length) {
    const used = keysOf(failed.map(d => state.get(d.id)!.answer));
    for (const d of failed) for (const e of state.get(d.id)!.errors) for (const w of e.match(/[A-Za-z][A-Za-z0-9]+/g) ?? []) used.add(w);
    const rr = await modelCall<FaceAuthorAnswer>({...base, images: [], prompt: faceRepairPrompt(failed.map(d => ({id: d.id, answer: state.get(d.id)!.answer, errors: state.get(d.id)!.errors})), compactDigest(digest, used)), stage: `${base.stage}-repair`});
    calls.push({ok: rr.ok, cached: rr.cached, usage: rr.usage, ms: rr.ms, repair: true});
    for (const a of (rr.ok && Array.isArray(rr.value?.designs) ? rr.value!.designs : [])) {
      const d = failed.find(x => x.id === a.id);
      if (d) { const st = state.get(d.id)!; Object.assign(st, {answer: a, built: undefined}, check(d, a)); }
    }
  }
  const errors: string[] = [], settledOf = new Map<string, {component: string; what: string}[]>();
  for (const d of designs) {
    const st = state.get(d.id)! as {answer?: AuthorAnswer; built?: ReturnType<typeof assembleDesign>; errors: string[]; first: string[]};
    let settled: {component: string; what: string}[] = exact.get(d.id) ?? [];
    for (let k = 0; k < 2 && st.answer && st.errors.length; k++) {
      const sr = settleRefusals(st.answer, st.errors, p6 => { const i = d.plots.findIndex(id => id.endsWith(p6)); return i < 0 ? undefined : number(d.plots[i]); });
      if (!sr.limits.length) break;
      st.answer = {...sr.answer, schemaLimits: [...(sr.answer.schemaLimits ?? []), ...sr.limits]}; settled = [...settled, ...sr.limits];
      Object.assign(st, {built: undefined}, check(d, st.answer));
    }
    settledOf.set(d.id, settled);
  }
  // Round 5 (reconcile.ts): the design must carry what the front read states and the kit can say. One targeted repair
  // call for every design that disagrees, then code applies what still disagrees, field by field, with receipts.
  const readPlots = (d: PartitionDesign): ReadPlot[] => plotsOf(d).map(p => ({n: number(p.pandId), read: p.read, use: p.ground.use, gableOverFullWidth: p.gableOverFullWidth, year: p.builtYear ?? undefined, storeys: p.storeys, eavesM: p.eaves.useM, roofMaxM: p.roofMaxM ?? undefined, groundStripe: p.groundStripe}));
  const receipts: ReadReceipt[] = [];
  const valid = (d: PartitionDesign) => { const st = state.get(d.id)!; return !!st.answer && !st.errors.length; };
  const off = designs.filter(valid).map(d => ({d, mismatches: readMismatches(d.id, state.get(d.id)!.answer!, readPlots(d))})).filter(x => x.mismatches.length);
  let reconcileCall: AuthorResult['calls'][number] | undefined;
  if (off.length && o.reconcile !== false) {
    const rr = await modelCall<FaceAuthorAnswer>({...base, images: [], prompt: reconcileRepairPrompt(off.map(x => ({id: x.d.id, answer: state.get(x.d.id)!.answer, mismatches: x.mismatches})), digest), stage: `${base.stage}-reconcile`});
    reconcileCall = {ok: rr.ok, cached: rr.cached, usage: rr.usage, ms: rr.ms, repair: true};
    calls.push(reconcileCall);
    for (const a of (rr.ok && Array.isArray(rr.value?.designs) ? rr.value!.designs : [])) {
      const x = off.find(y => y.d.id === a.id);
      if (!x) continue;
      const c = check(x.d, a);
      if (c.errors.length) continue; // a repair the kit refuses is dropped whole; code applies the read instead
      const st = state.get(x.d.id)!;
      const still = readMismatches(x.d.id, a, readPlots(x.d));
      for (const m of x.mismatches) if (!still.some(s => s.n === m.n && s.field === m.field)) receipts.push({design: m.design, n: m.n, field: m.field, read: m.read, drawn: m.drawn, how: 'repair'});
      Object.assign(st, {answer: a, built: undefined}, c);
    }
  }
  if (o.reconcile !== false) for (const x of off) {
    const st = state.get(x.d.id)!;
    const r = reconcileInCode(x.d.id, st.answer!, readPlots(x.d), ans => check(x.d, ans).errors);
    receipts.push(...r.receipts);
    if (r.receipts.some(rc => rc.how === 'code')) Object.assign(st, {answer: r.answer, built: undefined}, check(x.d, r.answer));
    const notDrawn = r.receipts.filter(rc => rc.how === 'not-drawn');
    if (notDrawn.length) settledOf.set(x.d.id, [...settledOf.get(x.d.id)!, ...notDrawn.map(rc => ({component: `frontRead.${rc.field}`, what: `plot ${rc.n}: read ${rc.read}, drawn ${rc.drawn}; not drawn: ${rc.why}`}))]);
  }
  // Round 6 (reconcile.ts measuredFixes): the 1.6 m attic frieze on a post-1850 row becomes the heavy
  // cornice, and a roof that cannot carry the design's dormers rises to them (dormerFloor), in code with receipts.
  if (o.reconcile !== false) for (const d of designs.filter(valid)) {
    const st = state.get(d.id)!;
    const r = measuredFixes(d.id, st.answer!, readPlots(d), ans => check(d, ans).errors);
    receipts.push(...r.receipts);
    if (r.receipts.some(rc => rc.how === 'code')) Object.assign(st, {answer: r.answer, built: undefined}, check(d, r.answer));
  }
  for (const d of designs) {
    const st = state.get(d.id)! as {answer?: AuthorAnswer; built?: ReturnType<typeof assembleDesign>; errors: string[]; first: string[]};
    if (st.errors.length || !st.built) errors.push(...st.errors.map(e => `${d.id}: ${e}`));
    byDesign.set(d.id, {design: st.errors.length ? undefined : st.built?.design, plots: st.errors.length ? undefined : st.built?.plots, answer: st.answer, errors: st.errors, firstErrors: st.first, settled: settledOf.get(d.id) ?? [], calls: []});
  }
  return {byDesign, calls, errors, reconcile: {mismatches: off.flatMap(x => x.mismatches), receipts}};
}
