/**
 * Lean faces round 5: author compliance. The Sonnet author ignored fields the front read stated and the kit can say
 * (ruysch-307-393: plot 6 read a stepped gable with a pointed top, drawn a neck with a flat cap; plots 3 and 9 read square
 * heads, drawn under brick arches like their neighbours; a display window on a BAG-residential ground drawn as a house
 * door). After the author (and its validator repair), code compares every plot's front read with what the design draws:
 *   1. mismatches go to ONE targeted repair call naming the fields (scripts/block-face/lean/author.ts);
 *   2. what still disagrees is applied by code from the front read, one field at a time, each kept only when the kit's
 *      validator accepts it, with a receipt per field (`code`), or `not-drawn` with the reason.
 * Pure: the comparison, the code fixes and the repair prompt; the call is in the script.
 *
 * Comparison classes (the read is by eye and confuses near neighbours, the repair must not chase noise): no gable =
 * cornice / flat / absent; neck, bell and raised-neck are one curved class; relieving and segmental heads are one arched
 * class. Columns: the drawn upper-storey bays must lie in [cols, cols + wideCols] (a wide two-light window may be drawn
 * as one or two bays).
 */
import type {AuthorAnswer} from './author.ts';
import type {FrontReadFields} from './frontRead.ts';
import {DORMER_FLOOR_MARGIN_M} from '../recipeRoof.ts';
import {groundStripeZone, saysStripedGround} from './groundStripes.ts';

export type ReadField = 'gable' | 'stepCap' | 'windowHead' | 'ground' | 'erker' | 'bays' | 'cornice' | 'storeys' | 'roof' | 'stripes';
export interface ReadMismatch { design: string; n: number; field: ReadField; read: string; drawn: string; fix: string }
export interface ReadReceipt { design: string; n: number; field: ReadField; read: string; drawn: string; how: 'repair' | 'code' | 'not-drawn'; why?: string }
export interface ReadPlot { n: number; read?: FrontReadFields; use: string; gableOverFullWidth?: boolean;
  /** Round 6 (measuredFixes): the BAG build year and the storey counts BAG and the strip give. */
  year?: number; storeys?: {bag: number | null; strip: number};
  /** Round 6 (measuredFixes, dormer roof): the eaves the pipeline uses and the 3DBAG roof max, m above the pand ground. */
  eavesM?: number; roofMaxM?: number;
  /** Round 13 (groundStripes.ts): the ground storey's stripe pitch and depth read off the strip, when a period reads. */
  groundStripe?: {pitchM: number; stripeM: number} | null }

type Obj = Record<string, any>;
const NO_GABLE = new Set(['cornice', 'flat', undefined, null, 'none']);
const CURVED = new Set(['neck', 'bell', 'raised-neck']);
export const gableClass = (g: unknown) => NO_GABLE.has(g as string) ? 'none' : CURVED.has(g as string) ? 'curved' : String(g);
/**
 * A plumb-sided gable block under a triangular top (face round 11: mieris-14-22 plots 3-4, bree-151-195 plots 4 and 6):
 * a neck or bell crown with a pediment cap reads to the eye as a "point", and the read must not turn it back into a
 * triangle that rises from the cornice (a spike: a plain triangle or a stepped point over a third of the front).
 */
export const plumbBlock = (crown: Record<string, unknown>) => CURVED.has(crown.gable as string) && crown.crownCap === 'pediment';
const ARCHED = new Set(['relieving', 'segmental']);
/**
 * Arched window or relieving arch (face round 12, mieris-14-22): the comparison folds relieving and segmental into one
 * arched class because the read confuses them plot by plot. When most of a design's arched reads (at least 2, and two
 * thirds) agree on one side, a design drawn on the other side is a mismatch: round 11's author drew relieving arches
 * over square windows where 4 of 5 plots read segmental (round 9's drew segmental), and nothing caught it.
 */
const sideOf = (k: unknown): 'window' | 'relieving' | null => k === 'segmental' || k === 'round' ? 'window' : k === 'relieving' ? 'relieving' : null;
export function archMajority(plots: readonly ReadPlot[]): 'window' | 'relieving' | null {
  const sides = plots.map(p => sideOf(p.read?.windowHead)).filter((x): x is 'window' | 'relieving' => x !== null);
  const w = sides.filter(x => x === 'window').length, r = sides.length - w;
  return sides.length >= 2 && Math.max(w, r) >= (2 / 3) * sides.length ? (w > r ? 'window' : 'relieving') : null;
}
export const headClass = (k: unknown) => k === undefined || k === null || k === 'flat' ? 'flat' : ARCHED.has(k as string) ? 'arched' : String(k);

/** The front, crown and ground a plot draws under an author answer (one-plot designs draw front0 only). */
export function drawnOf(a: AuthorAnswer, n: number, plotCount: number): {crown: Obj; crownName: string; ground: Obj; groundName: string; front: Obj; windowHead: Obj | undefined} {
  const front = a.design.fronts[0] as unknown as Obj, x = a.plots.find(p => p.n === n);
  const crownName = plotCount > 1 && x?.crown && x.crown !== 'main' && a.crowns?.[x.crown] ? x.crown : 'main';
  const groundName = plotCount > 1 && x?.ground && x.ground !== 'main' && a.grounds?.[x.ground] ? x.ground : 'main';
  const crown = crownName === 'main' ? front : {gable: front.gable, ...a.crowns![crownName]};
  const ground = groundName === 'main' ? front : a.grounds![groundName] as Obj;
  const windowHead = (crownName !== 'main' && a.crowns![crownName].windowHead) || front.windowHead;
  return {crown, crownName, ground, groundName, front, windowHead};
}

const upperBays = (f: Obj): number | null => {
  const b = f.bays;
  if (typeof b === 'number') return b;
  if (Array.isArray(b) && b.length) { const up = b.slice(1).filter((v: unknown) => typeof v === 'number'); const s = (up.length ? up : b).slice().sort((p: number, q: number) => p - q); return s[s.length >> 1]; }
  return null;
};

/** Every disagreement between a design's front read and what it draws, per plot. */
export function readMismatches(design: string, a: AuthorAnswer, plots: ReadPlot[]): ReadMismatch[] {
  const out: ReadMismatch[] = [];
  const archSide = archMajority(plots);
  for (const p of plots) {
    const r = p.read;
    if (!r) continue;
    const d = drawnOf(a, p.n, plots.length), at = d.crownName === 'main' ? (plots.length > 1 ? 'the design front (main crown)' : 'front0') : `crowns.${d.crownName}`;
    if (r.gable !== 'unsure') {
      const want = gableClass(r.gable), have = gableClass(d.crown.gable);
      if (want !== have && !(want === 'point' && plumbBlock(d.crown))) out.push({design, n: p.n, field: 'gable', read: r.gable, drawn: String(d.crown.gable ?? 'none'), fix: `plot ${p.n} reads gable ${r.gable}${r.gable === 'step' && r.stepCap === 'point' ? ' ending in a point' : ''}; give its crown (${at}) gable ${r.gable === 'none' ? 'cornice (no gable; dormers stay)' : r.gable}${plots.length > 1 ? ' (a crown variant of its own when its neighbours differ)' : ''}`});
      else if (r.gable === 'step' && r.stepCap === 'point' && d.crown.crownStepCap !== 'point') out.push({design, n: p.n, field: 'stepCap', read: 'point', drawn: String(d.crown.crownStepCap ?? 'flat'), fix: `plot ${p.n}'s stepped gable ends in a pointed apex: set crownStepCap "point" on ${at}`});
    }
    if (r.windowHead !== 'unsure') {
      const want = headClass(r.windowHead), have = headClass(d.windowHead?.kind);
      if (want !== have) out.push({design, n: p.n, field: 'windowHead', read: r.windowHead, drawn: String(d.windowHead?.kind ?? 'flat'), fix: `plot ${p.n}'s upper windows read ${r.windowHead} heads: windowHead.kind ${r.windowHead}${plots.length > 1 ? ' (a crown variant\'s own windowHead when its neighbours differ)' : ''}`});
      else if (want === 'arched' && archSide && archSide === sideOf(r.windowHead) && sideOf(d.windowHead?.kind) !== archSide) out.push({design, n: p.n, field: 'windowHead', read: r.windowHead, drawn: String(d.windowHead?.kind), fix: archSide === 'window'
        ? `plot ${p.n}'s windows are arched themselves (${r.windowHead}), as most of this design's plots read: windowHead.kind ${r.windowHead}, no tympanum (a relieving arch draws a square window under the arch)`
        : `plot ${p.n}'s windows are square under a brick arch, as most of this design's plots read: windowHead.kind relieving with its tympanum`});
    }
    if (r.ground === 'shop-window' && !d.ground.shopfront && !d.ground.groundFront) out.push({design, n: p.n, field: 'ground', read: 'shop-window', drawn: 'house door', fix: `plot ${p.n}'s ground shows display glazing (BAG ${p.use}): ${p.use === 'residential' ? 'groundFront kind pui (a residential ground never takes a shopfront)' : 'a shopfront, or groundFront pui'} in a ground variant`});
    if (r.ground === 'house' && (d.ground.shopfront || d.ground.groundFront?.kind === 'pui') && p.use === 'residential') out.push({design, n: p.n, field: 'ground', read: 'house', drawn: d.ground.shopfront ? 'shopfront' : 'pui', fix: `plot ${p.n}'s ground reads a house door and ordinary windows: the plain house ground (doorBay, no shopfront or pui)`});
    if (r.erker === 'white' || r.erker === 'brick') {
      const bw = d.front.bayWindows as Obj | undefined;
      if (!bw) out.push({design, n: p.n, field: 'erker', read: r.erker, drawn: 'none', fix: `plot ${p.n} has a ${r.erker} erker (projecting bay window) on its upper storeys: bayWindows {bays, storeys${r.erker === 'white' ? ', finish "painted"' : ''}}`});
      else if (r.erker === 'white' && bw.finish !== 'painted' && !bw.oriel) out.push({design, n: p.n, field: 'erker', read: 'white', drawn: 'brick erker', fix: `plot ${p.n}'s erker is white: bayWindows.finish "painted"`});
    }
    if (r.colsSure && r.cols > 0) {
      const drawn = upperBays(d.front);
      if (drawn !== null && (drawn < r.cols || drawn > r.cols + r.wideCols)) out.push({design, n: p.n, field: 'bays', read: r.wideCols ? `${r.cols} (${r.wideCols} wide)` : String(r.cols), drawn: String(drawn), fix: `plot ${p.n} shows ${r.cols} window openings per upper storey${r.wideCols ? ` (${r.wideCols} of them wide: ${r.cols}-${r.cols + r.wideCols} bays)` : ''}; the design draws ${drawn}`});
    }
  }
  // A bays mismatch on a shared design is one design-level problem only when every read plot agrees.
  const bays = out.filter(m => m.field === 'bays');
  if (plots.length > 1 && bays.length && bays.length < plots.filter(p => p.read?.colsSure).length) return out.filter(m => m.field !== 'bays');
  return out;
}

const STEP_ONLY = ['crownSteps', 'crownStepCap', 'crownStepPointRise', 'crownStepNeck'];
const CURVE_ONLY = ['crownCap', 'crownCapSpan', 'crownCapRise', 'crownShoulder', 'crownNeckWidth', 'crownShoulderRise', 'crownCapCornice', 'crownCapRatio', 'crownCapWidth'];
const GABLE_ONLY = ['crownAt', 'crownRise', 'crownFinial', 'gableOrnament', 'crownBays', 'atticWindows', 'atticShape', 'atticLight', 'atticSize', 'atticWindowWidth', 'shouldered', 'crownEdge', 'crownHalf', 'crownOutline', 'corniceStop', ...STEP_ONLY, ...CURVE_ONLY];
const CROWN_COPY = ['gable', 'cornice', 'crownCap', 'crownCapSpan', 'crownCapRise', 'crownShoulder', 'crownNeckWidth', 'crownShoulderRise', 'crownCapCornice', 'crownCapRatio', 'crownCapWidth', 'crownEdge', 'crownAt', 'crownBays', 'crownRise', 'crownSteps', 'crownStepCap', 'crownStepPointRise', 'crownStepNeck', 'crownFinial',
  'atticWindows', 'atticShape', 'atticLight', 'atticSize', 'dormers', 'dormerStyle', 'dormerAt', 'dormerParty', 'dormerCap', 'gableOrnament', 'roofFront', 'hoist', 'parapet', 'dormerSize', 'dormerWindow', 'dormerLights', 'dormerBody', 'dormerHoist', 'shouldered', 'atticWindowWidth', 'windowHead', 'windowSurround', 'crownOutline', 'corniceStop'];

/** The gable fields of a crown moved to another kind: fields of the old kind dropped, the new kind's defaults where needed. */
export function regable(c: Obj, read: FrontReadFields, fullWidth: boolean | undefined): Obj {
  const o: Obj = {...c};
  if (read.gable === 'none') { for (const k of GABLE_ONLY) delete o[k]; o.gable = 'cornice'; if (!o.cornice || o.cornice === 'none') o.cornice = 'simple'; return o; }
  const wasNone = gableClass(c.gable) === 'none';
  o.gable = read.gable;
  if (read.gable !== 'step') for (const k of STEP_ONLY) delete o[k];
  if (!CURVED.has(read.gable)) for (const k of CURVE_ONLY) delete o[k];
  if (read.gable !== 'shouldered') delete o.shouldered;
  if (read.gable === 'step' && read.stepCap === 'point') o.crownStepCap = 'point';
  if (read.gable === 'shouldered') { if (!o.shouldered) o.shouldered = {shoulder: 0.3, rise: 1.6, flatTop: 1.2}; delete o.crownRise; }
  if (wasNone) {
    // A gable where the author drew none: over the whole front when the read says so (the cornice gives way), else a
    // dormer gable over the middle third standing on the cornice; its rise is then measured off the strip (measuredCrown).
    if (fullWidth) { delete o.crownAt; o.cornice = 'none'; } else o.crownAt = {from: 0.33, to: 0.67};
    if (o.crownRise === undefined && read.gable !== 'shouldered') o.crownRise = 0.6;
    delete o.dormers; delete o.dormerStyle; delete o.dormerSize; delete o.dormerBody;
    if (o.atticWindows === undefined) o.atticWindows = 1;
  }
  return o;
}

const suffix = (m: ReadMismatch) => `${m.field}-${m.read.replace(/[^a-z0-9]+/gi, '')}`;

/**
 * One code fix for a mismatch on a copy of the answer, or a reason it cannot be applied. A one-plot design writes front0;
 * a shared design gives the plot a crown/ground variant of its own (cloned from what it drew, `<name>-<field><read>`,
 * shared by every plot needing the same change), except a bays change, which is design-wide by construction.
 */
export function applyReadFix(a0: AuthorAnswer, m: ReadMismatch, plots: ReadPlot[]): {answer: AuthorAnswer} | {why: string} {
  const a: AuthorAnswer = JSON.parse(JSON.stringify(a0)), p = plots.find(x => x.n === m.n), r = p?.read;
  if (!r) return {why: 'no read'};
  const one = plots.length === 1, front = a.design.fronts[0] as unknown as Obj, d = drawnOf(a, m.n, plots.length);
  const plot = () => { let x = a.plots.find(q => q.n === m.n); if (!x) { x = {n: m.n}; a.plots.push(x); } return x; };
  const crownVariant = (change: (c: Obj) => Obj) => {
    if (one) { const next = change({...front}); for (const k of Object.keys(front)) if (!(k in next) || next[k] === undefined) delete front[k]; for (const [k, v] of Object.entries(next)) if (v !== undefined) front[k] = v; return; }
    const base: Obj = d.crownName === 'main' ? Object.fromEntries(CROWN_COPY.filter(k => front[k] !== undefined && k !== 'windowHead' && k !== 'windowSurround').map(k => [k, front[k]])) : {...a.crowns![d.crownName]};
    if (d.crownName === 'main' && base.cornice === undefined) base.cornice = front.cornice ?? 'none';
    const name = `${d.crownName}-${suffix(m)}`;
    const next = change(base);
    for (const k of Object.keys(next)) if (next[k] === undefined) delete next[k];
    a.crowns = {...(a.crowns ?? {}), [name]: next};
    plot().crown = name;
  };
  switch (m.field) {
    case 'gable': crownVariant(c => regable(c, r, p!.gableOverFullWidth)); break;
    case 'stepCap': crownVariant(c => ({...c, crownStepCap: 'point'})); break;
    case 'windowHead': {
      if (r.windowHead === 'round' || r.windowHead === 'segmental') crownVariant(c => ({...c, windowHead: {kind: r.windowHead}}));
      else if (r.windowHead === 'relieving') crownVariant(c => ({...c, windowHead: {kind: 'relieving', tympanum: 'band', archRing: {colour: 'wall', style: 'solid'}}}));
      else crownVariant(c => ({...c, windowHead: {kind: 'flat'}}));
      break;
    }
    case 'ground': {
      const axes = Array.isArray(front.bays) ? front.bays[0] : front.bays ?? 3, door = plot().doorBay ?? (d.ground.doorBay as number | undefined) ?? (front.doorBay as number | undefined) ?? 0;
      const g: Obj = r.ground === 'shop-window'
        ? {groundFront: {kind: 'pui', bays: Array.from({length: Math.max(1, axes)}, (_, i) => i === door ? 'door' : 'window'), evidence: `lean front read: display glazing on a ${p!.use} ground (round 5 reconciliation)`}, basement: 'none', doorBay: null}
        : {doorBay: door, basement: 'none'};
      if (one) { for (const k of ['shopfront', 'groundFront', 'doorBay', 'basement']) delete front[k]; Object.assign(front, g); if (front.doorBay === null) delete front.doorBay; break; }
      const name = `read-${r.ground}`;
      a.grounds = {...(a.grounds ?? {}), [name]: g};
      plot().ground = name;
      break;
    }
    case 'erker': {
      const bw = front.bayWindows as Obj | undefined;
      if (!bw) return {why: 'an erker where the design has none: its axes and storeys are not read, the repair must place it'};
      if (!one) return {why: 'bayWindows is a body field; a shared design cannot give one plot its own finish'};
      // finish "painted" exists on the box erker over axes (`bays`); a one-axis erker (`bay: k`) is the same box over
      // axes k..k+1 (schuyt-18-34 plot 1: the white two-storey erker of Schuytstraat 30 drawn as brick).
      if (!bw.bays) { if (typeof bw.bay !== 'number') return {why: 'an erker without its axes'}; bw.bays = {from: bw.bay, to: bw.bay + 1}; delete bw.bay; }
      bw.finish = 'painted';
      break;
    }
    case 'bays': {
      if (front.storeyAxes || Array.isArray(front.bays)) return {why: 'the design gives axes per storey; code does not re-place them'};
      const drawn = upperBays(front)!, want = drawn < r.cols ? r.cols : r.cols + r.wideCols;
      front.bays = want;
      break;
    }
  }
  return {answer: a};
}

/**
 * Code reconciliation after the repair: each remaining mismatch is applied alone and kept when `problems` (the kit's
 * validator on the assembled design) stays empty; otherwise it is `not-drawn` with the validator's first line.
 */
export function reconcileInCode(design: string, a0: AuthorAnswer, plots: ReadPlot[], problems: (a: AuthorAnswer) => string[]): {answer: AuthorAnswer; receipts: ReadReceipt[]} {
  let a = a0;
  const receipts: ReadReceipt[] = [];
  // Re-read the mismatches after each fix: a gable change can settle its step cap, a shared variant several plots.
  for (let guard = 0; guard < 40; guard++) {
    const m = readMismatches(design, a, plots).find(x => !receipts.some(r => r.n === x.n && r.field === x.field));
    if (!m) break;
    const fx = applyReadFix(a, m, plots);
    if ('why' in fx) { receipts.push({design, n: m.n, field: m.field, read: m.read, drawn: m.drawn, how: 'not-drawn', why: fx.why}); continue; }
    const errs = problems(fx.answer);
    if (errs.length) { receipts.push({design, n: m.n, field: m.field, read: m.read, drawn: m.drawn, how: 'not-drawn', why: `kit refused: ${errs[0]}`}); continue; }
    a = fx.answer;
    receipts.push({design, n: m.n, field: m.field, read: m.read, drawn: m.drawn, how: 'code'});
  }
  // A variant this pass made and a later fix moved its plot off (centreBell-gable-shouldered, then -windowHead-flat) goes.
  if (a !== a0) {
    a = JSON.parse(JSON.stringify(a));
    for (const kind of ['crowns', 'grounds'] as const) {
      const made = Object.keys(a[kind] ?? {}).filter(k => !(k in (a0[kind] ?? {})));
      for (const k of made) if (!a.plots.some(p => (kind === 'crowns' ? p.crown : p.ground) === k)) delete a[kind]![k];
    }
  }
  return {answer: a, receipts};
}

/** The targeted repair: no images; per design its previous answer and the fields the front read disagrees on. */
export function reconcileRepairPrompt(items: {id: string; answer: unknown; mismatches: ReadMismatch[]}[], digest: string): string {
  return `KIT VOCABULARY (path: type [values]):\n${digest}\n\nA separate read of the photo, by eye, states these fields for the plots below, and your design draws something else. Change exactly these fields so each plot draws what was read (use crown or ground variants for plots that differ from their design's other plots; a one-plot design changes its front). Keep everything else as it was. Answer with {"designs": [...]} holding the full corrected JSON of each listed design (same shape, same id). If the kit cannot say a field, leave it and add a schemaLimits entry.\n\n` +
    items.map(i => `DESIGN ${i.id}\nFIELDS THE READ STATES:\n${i.mismatches.map(m => `- ${m.fix} (drawn now: ${m.drawn})`).join('\n')}\nPREVIOUS ANSWER:\n${JSON.stringify(i.answer)}`).join('\n\n');
}

/**
 * Lean round 6: one measured correction code makes after the reconciliation, no call (nassau-145-152: "an oversized
 * cornice band cuts off the top-floor windows"):
 *   1. cornice `frieze` is the kit's 1.6 m plain attic frieze of 18th-century fronts (intent.ts CORNICES). On a design whose
 *      plots were all built from MEASURED_FIXES.friezeBeforeYear on (the 1870-1910 rows), the author means the deep
 *      moulded cornice: it becomes `heavy` (0.8 m), on the front and on every crown variant. The frieze took 1.6 m off the
 *      storeys under it and drew a tan band where the photo's top windows stand.
 *   2. dormers in the sky (`dormerRoofNeed`) and 3. slabs over a parapet (`parapetFlat`): see below.
 *   (A storey rule from BAG and the strip was tried and dropped: on nassau both read 5 where the front has 4 window
 *   storeys and an attic; BAG counts the attic, so it added a row the photo does not have.)
 * Each change is kept only when `problems` stays empty; receipts like the reconciliation's (`how: code`).
 */
export const MEASURED_FIXES = {friezeBeforeYear: 1850} as const;
export function measuredFixes(design: string, a0: AuthorAnswer, plots: ReadPlot[], problems: (a: AuthorAnswer) => string[]): {answer: AuthorAnswer; receipts: ReadReceipt[]} {
  let a = a0;
  const receipts: ReadReceipt[] = [], n0 = plots[0]?.n ?? 0;
  const tryFix = (field: ReadField, read: string, drawn: string, change: (x: AuthorAnswer) => void) => {
    const next: AuthorAnswer = JSON.parse(JSON.stringify(a));
    change(next);
    const errs = problems(next);
    if (errs.length) { receipts.push({design, n: n0, field, read, drawn, how: 'not-drawn', why: `kit refused: ${errs[0]}`}); return; }
    a = next;
    receipts.push({design, n: n0, field, read, drawn, how: 'code'});
  };
  const years = plots.map(p => p.year).filter((y): y is number => typeof y === 'number' && y > 0);
  const front = a.design.fronts[0] as unknown as Obj;
  const friezes = [front.cornice, ...Object.values(a.crowns ?? {}).map(c => (c as Obj).cornice)].some(c => c === 'frieze');
  if (friezes && years.length === plots.length && years.every(y => y >= MEASURED_FIXES.friezeBeforeYear))
    tryFix('cornice', `built ${Math.min(...years)}-${Math.max(...years)}: a moulded cornice`, 'frieze (1.6 m attic frieze)', x => {
      const f = x.design.fronts[0] as unknown as Obj;
      if (f.cornice === 'frieze') f.cornice = 'heavy';
      for (const c of Object.values(x.crowns ?? {})) if ((c as Obj).cornice === 'frieze') (c as Obj).cornice = 'heavy';
    });
  // 2. Dormers need a roof to stand on (dormerRoofNeed).
  const need = dormerRoofNeed(a, plots);
  if (need) tryFix('roof', need.read, need.drawn, x => {
    const roof = x.design.roof as unknown as Obj;
    roof.rise = need.rise; roof.dormerFloor = true;
  });
  // 3. A parapet front draws no roof mass over it (parapetFlat).
  const flat = parapetFlat(a, plots);
  if (flat) tryFix('roof', flat.read, flat.drawn, x => { (x.design.roof as unknown as Obj).form = 'flat'; });
  // 4. Round 13: a striped ground storey the design's own words state and its fields leave out (stripedGround).
  const stripes = stripedGround(a, plots);
  if (stripes) tryFix('stripes', stripes.read, 'plain brick', x => {
    const f = x.design.fronts[0] as unknown as Obj, pal = x.design.palette as unknown as Obj;
    f.brickStripes = [stripes.zone];
    if (!pal.band) pal.band = pal.stone ?? STRIPE_BAND_FALLBACK;
  });
  return {answer: a, receipts};
}

/** The stripe brick when the palette names neither a band nor a stone colour (a cream course). */
export const STRIPE_BAND_FALLBACK = '#e2d6bd';
/**
 * Round 13 (reij-8-24): the design says its ground storey is striped (description or rhythm.groundFloor) and draws no
 * brickStripes or speklagen: the zone over its ground storey, at the pitch the strip reads (the median over the plots
 * where a period reads; groundStripes.ts defaults otherwise).
 */
export function stripedGround(a: AuthorAnswer, plots: ReadPlot[]): {read: string; zone: {rise: [number, number]; pitch: number; stripe: number}} | null {
  const front = a.design.fronts[0] as unknown as Obj;
  if (front.brickStripes || front.speklagen || front.bands === 'speklagen') return null;
  if (!saysStripedGround(a.description, (a.rhythm as Obj | undefined)?.groundFloor)) return null;
  const read = plots.map(p => p.groundStripe).filter((g): g is {pitchM: number; stripeM: number} => !!g).sort((x, y) => x.pitchM - y.pitchM);
  const m = read.length ? read[read.length >> 1] : null;
  const groundTop = (front.storeyHeights as number[] | undefined)?.[0] ?? 3.2;
  return {read: `the design's own words: a striped ground storey${m ? ` (strip pitch ${m.pitchM} m, stripe ${m.stripeM} m)` : ' (no period read on the strip: default pitch)'}`, zone: groundStripeZone(groundTop, m)};
}

/**
 * Lean round 6, slabs over a parapet (nassau-139-144, Nassaukade 139-144: "where did the grey slabs on top come from?"):
 * the author drew every crown `gable: flat` (a parapet line, no dormers, no rise) and the roof was left to the kit's
 * 3DBAG-bounded attic, which stood a 70 degree slate face 2.6-2.9 m over the parapets of plots 2 and 5 (3DBAG p95 17.6 m:
 * the set-back roof storeys behind them) with the neighbours' step walls as brick ends; the strip shows sky over every
 * parapet. The photo decides the roof mass: a design whose every crown is a parapet (`flat`), with no dormers, no stated
 * rise or form and no plot read with a gable, takes `roof.form: flat` (the band's top at its eaves). The dormer rule never
 * meets it (no dormers), and a cornice front keeps the attic the kit gives it.
 */
export function parapetFlat(a: AuthorAnswer, plots: ReadPlot[]): {read: string; drawn: string} | null {
  const front = a.design.fronts[0] as unknown as Obj, roof = (a.design.roof ?? {}) as unknown as Obj;
  if (roof.form !== undefined || roof.hip || roof.rise !== undefined || roof.dormerFloor) return null;
  const crowns: Obj[] = [front, ...Object.values(a.crowns ?? {}).map(c => ({gable: front.gable, ...(c as Obj)}))];
  if (!crowns.every(c => c.gable === 'flat' && !((c.dormers ?? 0) > 0) && c.roofFront !== 'mansard')) return null;
  if (plots.some(p => p.read && p.read.gable !== 'unsure' && gableClass(p.read.gable) !== 'none')) return null;
  const over = plots.filter(p => typeof p.eavesM === 'number' && typeof p.roofMaxM === 'number' && p.roofMaxM - p.eavesM >= 0.5);
  return {read: 'every crown a parapet (gable flat), no dormers: no roof mass over the parapet line',
    drawn: over.length ? `the 3DBAG-bounded attic (3DBAG max over the eaves on plots ${over.map(p => `${p.n} (${(p.roofMaxM! - p.eavesM!).toFixed(2)} m)`).join(', ')})` : 'the 3DBAG-bounded attic'};
}

/** The kit's dormer heights (buildingRecipe/fit.ts `placeOnMansard` defaults and `shape` roof rises, upper bounds). */
const DORMER_DEFAULT_RISE: Record<string, number> = {box: 0.75, flat: 1.8}, DORMER_CAP_RISE: Record<string, number> = {pediment: 0.6, pointed: 1.4, arched: 1, box: 0, flat: 0};
/** How high a crown's dormers stand over the eaves as the kit draws them: sill + body + their own roof (m). */
export function dormerHeightM(c: Obj): number {
  const z = (c.dormerSize ?? {}) as {sill?: number; rise?: number}, style = String(c.dormerStyle ?? 'pitched');
  return (z.sill ?? 0.05) + (z.rise ?? DORMER_DEFAULT_RISE[style] ?? 1.45) + (DORMER_CAP_RISE[style] ?? 0.45);
}

/**
 * Lean round 6, dormers in the sky (hals-69-79, Frans Halsstraat 69-79, 1878): the author read "only a sliver of roof
 * behind the cornice" (`roof.rise` 0.7) and drew a dormer on every plot; seen from the street a pitched roof behind a
 * cornice is foreshortened, and the dormers are themselves the evidence of a roof behind them. The kit bounds the attic
 * by the 3DBAG max and the cornice group's lowest top: with the strip eaves at the cornice top (14.8 m) and the row's
 * lowest 3DBAG max at 15.03 m, every attic stood 0.2 m over the cornice and the dormers 2.5 m over it, in the sky.
 * When a design draws dormers on a cornice/flat crown and either its rise or any plot's 3DBAG max over the eaves falls
 * short of the dormers' height (sill + body + their roof + `DORMER_FLOOR_MARGIN_M`), the roof rises to the 3DBAG rise
 * (median of roof max - eaves over the design's plots), at least to the dormers, and `roof.dormerFloor` lets the band's
 * top carry the drawn dormers over the survey caps. Designs without dormers are untouched: the roof mass stays the
 * front's ("roofs from the front, not 3DBAG").
 * A LOW ROOF the author states (`LOW_DORMER_ROOF`: pitchDeg and rise at or under its limits, lennepkade-1-17 2026-12-01:
 * every plot's strip shows sky beside the dormers just over a 1.3 m cornice, sky 0.73-0.81, slate 0-0.02 in skyRoof.ts's
 * band) is the photo's own evidence and is kept: the dormers stand proud against the sky as the photo shows them.
 */
export const LOW_DORMER_ROOF = {maxPitchDeg: 35, maxRise: 0.4} as const;
export function dormerRoofNeed(a: AuthorAnswer, plots: ReadPlot[]): {rise: number; read: string; drawn: string} | null {
  const front = a.design.fronts[0] as unknown as Obj, roof = (a.design.roof ?? {}) as unknown as Obj;
  if (typeof roof.pitchDeg === 'number' && roof.pitchDeg <= LOW_DORMER_ROOF.maxPitchDeg && typeof roof.rise === 'number' && roof.rise <= LOW_DORMER_ROOF.maxRise) return null;
  // A `saddle` form on a cornice front has no crown outline to pitch under and draws the attic face (frontRoofSpecs.ts),
  // so it is carried like the attic (bilder-236022-167243 plot 1, Bilderdijkstraat 135: saddle, rise 0.6, 2.3 m dormers).
  if (roof.hip || roof.form === 'flat' || roof.dormerFloor) return null;
  const crowns: Obj[] = [front, ...Object.values(a.crowns ?? {}).map(c => ({gable: front.gable, ...(c as Obj)}))];
  const dormered = crowns.filter(c => (c.dormers ?? 0) > 0 && gableClass(c.gable) === 'none' && c.roofFront !== 'mansard');
  if (!dormered.length) return null;
  const top = (front.storeyHeights as number[] | undefined)?.at(-1) ?? 3, needM = +(Math.max(...dormered.map(dormerHeightM)) + DORMER_FLOOR_MARGIN_M).toFixed(2);
  // The rise the kit draws: the author's, else the default assembleDesign gives a dormered cornice row (author.ts).
  const z0 = (front.dormerSize ?? {}) as {sill?: number; rise?: number};
  const rise = typeof roof.rise === 'number' ? roof.rise : Math.max(0.3, Math.min(1, ((z0.sill ?? 0.3) + (z0.rise ?? 1.5) + 0.25) / top));
  const riseM = rise * top;
  const survey = plots.filter(p => typeof p.eavesM === 'number' && typeof p.roofMaxM === 'number').map(p => ({n: p.n, over: p.roofMaxM! - p.eavesM!}));
  const short = survey.filter(s => s.over < needM);
  if (riseM >= needM && !short.length) return null;
  const overs = survey.map(s => s.over).sort((x, y) => x - y), bagRise = overs.length ? overs[overs.length >> 1] : NaN;
  const wantM = Math.max(needM, Number.isFinite(bagRise) ? bagRise : 0), next = Math.min(2.5, Math.max(0.2, Math.ceil(wantM / top * 100) / 100));
  return {rise: next,
    read: `dormers stand ${needM} m over the eaves (sill + body + roof + ${DORMER_FLOOR_MARGIN_M} m); 3DBAG rises ${Number.isFinite(bagRise) ? `${bagRise.toFixed(2)} m (median roof max - eaves)` : 'unknown'}: roof.rise ${next} (${(next * top).toFixed(2)} m) and dormerFloor`,
    drawn: `roof.rise ${+rise.toFixed(2)} (${riseM.toFixed(2)} m)${short.length ? `; 3DBAG max under the dormers on plots ${short.map(s => `${s.n} (${s.over.toFixed(2)} m)`).join(', ')}` : ''}`};
}
