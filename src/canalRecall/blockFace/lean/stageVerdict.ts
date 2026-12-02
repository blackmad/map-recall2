/**
 * Lean faces, recalibration (2026-11-30): the stage-or-hold decision, from David's marks on the twelve round-6 pilot faces
 * (review-data/lean-pilot/marks.json: nine good, hartplein-13-21 wrong). The checks used to hold almost every face he
 * marked good (the strip row counter on schuyt/helmers/lennepkade, footprint-vs-BAG on ruysch/hals, a colour ratio on an
 * overexposed strip, the judge flipping on the same misses). The rules:
 *
 *  1. Named visible defects hold: a dormer over its roof (`dormers-on-roof`), a strip gap or an undrawn stretch
 *     (`strip-gaps`, `render-gaps`, `plots-drawn`), roof mass over a parapet front (`parapet-roof`), a roof drawn more
 *     than 0.6 m over the photo's roof top (`roof-over-sky`; 0.45-0.6 m is a repair). The kit's own gates
 *     (interference, storey height, triangle budget) hold as before.
 *  2. The judge's per-plot structural misses go on a repair list; the face holds only when MORE than
 *     `STAGE_RULES.plotMissHoldShare` of its plots miss (he accepted bilder at 3/7, nassau-139 at 2/6, blasius at 4/17).
 *     Colour tags (wall-colour, white-detail) and identical-plots-differ are repairs only.
 *  3. Warnings on the repair list: the strip opening-row counter; the strip's window-column counter unless the front read
 *     counted the columns; footprint-vs-BAG unless the judge sees a structural miss on that plot.
 *     Held (2026-12-01): a souterrain the strip reads on a design by consensus and the model does not draw (`souterrain`,
 *     openingRows.ts / souterrain.ts), and drawn windows far off the strip's (`window-size`).
 *  4. The colour ratio reads only plots whose strip wall is neither clipped nor crushed (`exposure`), and holds only when
 *     at least `colourReadShare` of the plots read.
 *  5/6. The eaves gate holds (hals 77A/79's cornice 1 m high), except where 3DBAG sides with the model against the strip
 *     read (blasius 165397/155620: the read stopped at a sun flare 1.9 m under 3DBAG): the measured front decides, 3DBAG
 *     only bounds a read that cannot be right.
 *  7. The judge runs twice; a plot counts toward rule 2 when `persistSamples` samples name a structural miss on it.
 *
 * `legacyVerdict` is the old rule (every failing check and any judge hold), kept so a run can compare (`--verdict=legacy`).
 */
import {codedPlots, faceVerdict, type JudgeAnswer, type JudgeTag} from './judge.ts';
import type {CheckResult} from './selfCheck.ts';
import {RECAL_CHECKS, type Exposure} from './faceDefects.ts';
import {COLOUR_PATCH} from './colourPatch.ts';

export const STAGE_RULES = {
  /** Rule 2: the face holds when MORE than this share of its plots carry a persistent structural miss. */
  plotMissHoldShare: 0.5,
  /** Rule 7: judge samples per face, and how many must name a structural miss on a plot for it to count. */
  judgeSamples: 2,
  persistSamples: 2,
  /** Rule 4: a plot's wall reads for the colour ratio when its strip wall is neither clipped nor crushed. */
  exposure: {clippedMax: 0.1, lumaMin: 70, lumaMax: 185},
  /** Rule 4: the ratio holds only when at least this share of the brick plots read. */
  colourReadShare: 0.5,
  /** Rule 4: the ratio bar (selfCheck.SELF_CHECK.overDrawn). */
  overDrawn: [0.8, 1.25] as const,
  /** Rule 5: model eaves this far off the strip's (selfCheck.SELF_CHECK.eavesM). */
  eavesM: 0.6,
};
export type StageRules = typeof STAGE_RULES;

/** Judge tags that are structure (count toward rule 2); the others are colour or face-level and only repair. */
export const STRUCTURAL_TAGS: JudgeTag[] = ['roofline', 'gable', 'cornice', 'window-rows', 'window-count', 'house-count', 'ground-floor', 'balconies', 'not-drawn'];
/** Structural misses that mean a plot's outline is wrong on the sheet (footprint-vs-BAG shows there). */
export const OUTLINE_TAGS: JudgeTag[] = ['roofline', 'house-count', 'not-drawn'];

/** The kit gap a parapet front's roofline miss is filed under (coordinator ruling 2026-11-30). */
export const PARAPET_KIT_GAP = {component: 'parapet', what: 'raised central parapet over lower wings drawn flat'} as const;

export interface Finding { id: string; rule: string; what: string; plots?: number[] }
export interface StageInput {
  plots: {n: number; pandId: string}[];
  /** The last self-check round's checks. */
  checks: CheckResult[];
  /** Judge samples on the same render (one or more). */
  judge: JudgeAnswer[];
  /** Per plot (order of `plots`): strip wall exposure. */
  exposure?: (Exposure | null)[];
  /** Strip over drawn wall ratios (linear) by pand (selfCheck colourCheck). */
  colourRatios?: Record<string, number>;
  /**
   * Plots drawn as a parapet front (faceDefects.isParapetFront). Coordinator ruling 2026-11-30 on nassau-139-144: a
   * `roofline` miss there (a raised central parapet over lower wings drawn as one flat top, which David marked good)
   * is a kit gap on the repair list (`PARAPET_KIT_GAP`), never toward the hold share; gable or house-count misses still count.
   */
  parapetPlots?: number[];
  /** Per plot eaves: the strip read the gate used, the compiled eaves, the 3DBAG eaves. */
  eaves?: {pandId: string; stripM: number; modelM: number; bagM: number | null}[];
}
export interface PlotMisses { plots: number; perSample: number[][]; persistent: number[]; share: number; tags: Map<number, {tags: JudgeTag[]; seen: number}> }
export interface StageVerdict { verdict: 'stage' | 'hold'; holds: Finding[]; repairs: Finding[]; misses: PlotMisses }

const median = (v: number[]) => { const s = v.filter(Number.isFinite).sort((a, b) => a - b); return s.length ? s[s.length >> 1] : NaN; };

/** Rules 2 and 7: per sample, the plots with a structural miss (code-settled tags); persistent = named in `persist` samples. */
export function plotMisses(samples: JudgeAnswer[], plots: number, r: StageRules = STAGE_RULES, parapetPlots: number[] = []): PlotMisses {
  const tags = new Map<number, {tags: JudgeTag[]; seen: number}>();
  const perSample = samples.map(a => {
    const out: number[] = [];
    for (const p of codedPlots(a)) {
      if (p.tags.length) { const t = tags.get(p.n) ?? {tags: [], seen: 0}; t.tags = [...new Set([...t.tags, ...p.tags])]; tags.set(p.n, t); }
      if (p.tags.some(t => STRUCTURAL_TAGS.includes(t) && !(t === 'roofline' && parapetPlots.includes(p.n)))) { out.push(p.n); }
    }
    return out;
  });
  for (const [n, t] of tags) t.seen = perSample.filter(s => s.includes(n)).length;
  const need = Math.min(r.persistSamples, samples.length);
  const persistent = [...new Set(perSample.flat())].filter(n => perSample.filter(s => s.includes(n)).length >= need).sort((a, b) => a - b);
  return {plots, perSample, persistent, share: plots ? persistent.length / plots : 0, tags};
}

/** compile-gates detail: `<pand6>/<gate>, ... | interference <a6>|<b6>, ...`. */
export function parseGates(detail: string): {gates: {pand: string; id: string}[]; interference: [string, string][]} {
  if (/^all compile gates/.test(detail)) return {gates: [], interference: []};
  const [g, i] = detail.split('| interference');
  const gates = g.split(',').map(s => s.trim()).filter(Boolean).map(s => { const [pand, id] = s.split('/'); return {pand, id}; }).filter(x => x.id);
  const interference = (i ?? '').split(',').map(s => s.trim()).filter(Boolean).map(s => s.split('|') as [string, string]);
  return {gates, interference};
}

/** opening-cols detail entries: `<pand6> <source> <lo>[-<hi>] vs model <m>`; the strip-only form yields none. */
export function parseColumnEntries(detail: string): {pand: string; source: 'read' | 'strip' | 'strip-wide'; lo: number; hi: number; model: number; drawn?: number}[] {
  const out: ReturnType<typeof parseColumnEntries> = [];
  for (const m of detail.matchAll(/(\d{6}) (read|strip-wide|strip) (\d+)(?:-(\d+))? vs model (\d+(?:\.\d+)?)(?: \(intent (\d+)\))?/g))
    out.push({pand: m[1], source: m[2] as 'read', lo: +m[3], hi: m[4] ? +m[4] : +m[3], model: +m[5], ...(m[6] ? {drawn: +m[6]} : {})});
  return out;
}
const inRange = (v: number | undefined, lo: number, hi: number) => v !== undefined && v >= lo - (lo >= 5 ? 1 : 0) && v <= hi + (hi >= 5 ? 1 : 0);

export function stageVerdict(i: StageInput, r: StageRules = STAGE_RULES): StageVerdict {
  const holds: Finding[] = [], repairs: Finding[] = [];
  const nOf = (pand: string) => i.plots.find(p => p.pandId === pand || p.pandId.endsWith(pand))?.n ?? 0;
  const misses = plotMisses(i.judge, i.plots.length, r, i.parapetPlots ?? []);
  const outlineMiss = (n: number) => i.judge.length > 0 && misses.persistent.includes(n) && (misses.tags.get(n)?.tags ?? []).some(t => OUTLINE_TAGS.includes(t));
  const notDrawn = new Set((i.checks.find(c => c.id === 'plots-drawn' && !c.pass)?.detail.match(/plot (\d+)/g) ?? []).map(s => +s.slice(5)));

  const exposedOk = (n: number) => { const e = i.exposure?.[n - 1]; return !e || (e.clippedShare <= r.exposure.clippedMax && e.meanLuma <= r.exposure.lumaMax); };
  for (const c of i.checks) {
    if (c.pass) continue;
    switch (c.id) {
      case 'compile-gates': {
        const {gates, interference} = parseGates(c.detail);
        for (const g of gates) {
          const n = nOf(g.pand);
          if (g.id === 'footprint-vs-bag' && !outlineMiss(n) && !notDrawn.has(n)) repairs.push({id: 'footprint-vs-bag', rule: '3', plots: [n], what: `plot ${n} (${g.pand}): footprint off BAG; the sheet shows no outline miss there`});
          else holds.push({id: g.id, rule: g.id === 'footprint-vs-bag' ? '3' : 'kit', plots: [n], what: `plot ${n} (${g.pand}): compile gate ${g.id}${g.id === 'footprint-vs-bag' ? ', and the judge sees the outline wrong there' : ''}`});
        }
        for (const [a, b] of interference) holds.push({id: 'interference', rule: 'kit', plots: [nOf(a), nOf(b)], what: `plots ${nOf(a)} and ${nOf(b)} (${a}|${b}): the kit's interference gate (overlap, z-fight or an unsupported eaves step)`});
        if (!gates.length && !interference.length) holds.push({id: 'compile-gates', rule: 'kit', what: c.detail});
        break;
      }
      case 'opening-rows':
        repairs.push({id: 'opening-rows', rule: '3', what: `${c.design ?? ''}: ${c.detail}`.trim()});
        break;
      case 'opening-cols': {
        const read = parseColumnEntries(c.detail).filter(e => e.source === 'read');
        const off = read.filter(e => !inRange(e.model, e.lo, e.hi) && !inRange(e.drawn, e.lo, e.hi));
        if (read.length && off.length / read.length >= 0.6) holds.push({id: 'opening-cols', rule: '3', plots: off.map(e => nOf(e.pand)), what: `window columns (front read): ${off.map(e => `plot ${nOf(e.pand)} read ${e.lo === e.hi ? e.lo : `${e.lo}-${e.hi}`}, drawn ${e.model}`).join('; ')}`});
        else repairs.push({id: 'opening-cols', rule: '3', what: `${c.design ?? ''}: strip column count, not the front read: ${c.detail}`.trim()});
        break;
      }
      case 'colour': break; // rule 4, below, from the ratios
      case 'eaves': break; // rules 5/6, below
      case 'parapet-roof': {
        // Rule 1 needs the photo to SHOW the parapet against the sky: on a clipped strip (helmers-79-97, walls 30-55 %
        // clipped, the roof zone pure white) a slate roof would read white too, so the roof mass is a repair, not a hold.
        const bad = (c.pands ?? []).map(p => ({p, n: nOf(p)})), seen = bad.filter(x => exposedOk(x.n)), blind = bad.filter(x => !exposedOk(x.n));
        if (seen.length) holds.push({id: c.id, rule: '1', plots: seen.map(x => x.n), what: `roof mass over a parapet front on plots ${seen.map(x => x.n).join(', ')} (${c.detail})`});
        if (blind.length) repairs.push({id: c.id, rule: '1', plots: blind.map(x => x.n), what: `roof mass over a parapet front on plots ${blind.map(x => x.n).join(', ')}, unverifiable: the strip is clipped there`});
        if (!bad.length) holds.push({id: c.id, rule: '1', what: c.detail});
        break;
      }
      case 'install-audit':
        // Round 17: what compile.ts --install would refuse (faceDefects.installAuditCheck) never stages.
        holds.push({id: c.id, rule: 'kit', what: c.detail});
        break;
      case 'roof-over-sky': case 'roof-over-sky-near': {
        // Rule 1 (round 15, faceDefects.ROOF_TOP): a roof drawn taller than the photo's roof top. Over holdM it holds,
        // in the dead band it is a repair; on a clipped strip a white roof reads as sky, so it is a repair there too.
        const bad = (c.pands ?? []).map(nOf), seen = bad.filter(n => exposedOk(n)), blind = bad.filter(n => !exposedOk(n));
        if (c.id === 'roof-over-sky' && seen.length) holds.push({id: c.id, rule: '1', plots: seen, what: c.detail});
        const soft = c.id === 'roof-over-sky' ? blind : bad;
        if (soft.length) repairs.push({id: c.id, rule: '1', plots: soft, what: c.detail});
        if (!bad.length) repairs.push({id: c.id, rule: '1', what: c.detail});
        break;
      }
      case 'souterrain':
        // Rule 3 (David 2026-12-01, koninginneweg-5-13): the strip reads a souterrain under a raised ground floor on a
        // design by consensus and the model draws none (or one far off the floor line): a missing storey, held.
        holds.push({id: c.id, rule: '3', what: `${c.design ?? ''}: ${c.detail}`.trim(), ...(c.pands?.length ? {plots: [...new Set(c.pands.map(nOf))]} : {})});
        break;
      case 'window-size':
        // Rule 3 (David 2026-12-01): drawn windows much narrower or shorter than the photo's on a design the strip reads.
        holds.push({id: c.id, rule: '3', what: c.detail, ...(c.pands?.length ? {plots: [...new Set(c.pands.map(nOf))]} : {})});
        break;
      case 'dormers-on-roof': case 'strip-gaps': case 'render-gaps': case 'plots-drawn':
        holds.push({id: c.id, rule: '1', what: c.detail, ...(c.pands?.length ? {plots: [...new Set(c.pands.map(nOf))]} : {})});
        break;
      default:
        holds.push({id: c.id, rule: 'unclassified', what: c.detail});
    }
  }

  // Rule 4: the colour ratio on the plots the strip exposes well, and reads within the colour patch's trust band.
  if (i.colourRatios) {
    const ok = (pand: string) => { const k = i.plots.findIndex(p => p.pandId === pand), e = i.exposure?.[k]; return !!e && e.clippedShare <= r.exposure.clippedMax && e.meanLuma >= r.exposure.lumaMin && e.meanLuma <= r.exposure.lumaMax; };
    const exposed = Object.entries(i.colourRatios).filter(([p]) => ok(p)), distrust = exposed.filter(([, v]) => !trusted(v));
    const all = Object.entries(i.colourRatios).filter(([p]) => !distrust.some(([q]) => q === p)), read = all.filter(([p]) => ok(p)), med = median(read.map(([, v]) => v));
    const [lo, hi] = r.overDrawn;
    if (distrust.length) repairs.push({id: 'colour', rule: '4', what: `authored colour kept on ${distrust.length} plot(s): the strip reads ${distrust.map(([p, v]) => `${p.slice(-6)} x${v.toFixed(2)}`).join(', ')}, beyond the colour patch's trust band ${COLOUR_PATCH.trust.join('-')} (the panorama's exposure, not the brick)`});
    if (!all.length) { /* no brick plot, or every exposed reading distrusted */ }
    else if (read.length / all.length < r.colourReadShare) repairs.push({id: 'colour', rule: '4', what: `colour ratio not read: ${all.length - read.length} of ${all.length} plots clipped or crushed on the strip (${all.map(([p]) => { const e = i.exposure?.[i.plots.findIndex(x => x.pandId === p)]; return e ? `${p.slice(-6)} luma ${Math.round(e.meanLuma)} clip ${Math.round(e.clippedShare * 100)} %` : `${p.slice(-6)} unread`; }).join(', ')})`});
    else if (med < lo || med > hi) holds.push({id: 'colour', rule: '4', what: `strip over drawn wall (linear) median ${med.toFixed(3)} on ${read.length} well-exposed plots, bar ${lo}-${hi}`});
  } else {
    const c = i.checks.find(x => x.id === 'colour' && !x.pass);
    if (c) repairs.push({id: 'colour', rule: '4', what: `${c.detail} (exposure unread: not held)`});
  }

  // Rules 5/6: eaves.
  if (i.eaves) {
    for (const e of i.eaves) {
      const d = e.modelM - e.stripM;
      if (Math.abs(d) <= r.eavesM) continue;
      const n = nOf(e.pandId);
      const bagSides = e.bagM !== null && Math.abs(e.modelM - e.bagM) < Math.abs(e.stripM - e.bagM);
      (bagSides ? repairs : holds).push({id: 'eaves', rule: bagSides ? '6' : '5', plots: [n],
        what: `plot ${n} (${e.pandId.slice(-6)}): eaves drawn ${e.modelM} m, strip ${e.stripM} m${e.bagM !== null ? `, 3DBAG ${e.bagM} m` : ''}${bagSides ? ' (3DBAG sides with the model: the strip read cannot be right)' : ''}`});
    }
  } else {
    const c = i.checks.find(x => x.id === 'eaves' && !x.pass);
    if (c) holds.push({id: 'eaves', rule: '5', what: c.detail});
  }

  // Rule 2: the judge.
  for (const [n, t] of [...misses.tags].sort((a, b) => a[0] - b[0]))
    repairs.push({id: 'judge', rule: '2', plots: [n], what: `plot ${n}: ${t.tags.join(', ')} (${t.seen}/${i.judge.length} samples structural)`});
  const gap = [...misses.tags].filter(([n, t]) => t.tags.includes('roofline') && (i.parapetPlots ?? []).includes(n)).map(([n]) => n).sort((a, b) => a - b);
  if (gap.length) repairs.push({id: 'kit-gap', rule: '2', plots: gap, what: `plots ${gap.join(', ')}: roofline on a parapet front, a kit gap (schemaLimits ${PARAPET_KIT_GAP.component}: ${PARAPET_KIT_GAP.what})`});
  const differ = i.judge.filter(a => a.identicalPlots === 'drawn-different').length;
  if (differ) repairs.push({id: 'identical-plots-differ', rule: '2', what: `plots of one design drawn differently (${differ}/${i.judge.length} samples)`});
  if (misses.share > r.plotMissHoldShare) holds.push({id: 'judge', rule: '2', plots: misses.persistent, what: `${misses.persistent.length}/${i.plots.length} plots (${Math.round(misses.share * 100)} %) miss in ${Math.min(r.persistSamples, i.judge.length)} of ${i.judge.length} samples: ${misses.persistent.map(n => `${n} ${(misses.tags.get(n)?.tags ?? []).filter(t => STRUCTURAL_TAGS.includes(t)).join('/')}`).join(', ')}`});
  if (!i.judge.length) holds.push({id: 'judge', rule: '2', what: 'not judged'});

  return {verdict: holds.length ? 'hold' : 'stage', holds, repairs, misses};
}

/** The old rule: any failing check holds, and the judge (one sample, its face verdict) holds on any plot. */
export function legacyVerdict(i: Pick<StageInput, 'checks' | 'judge'>): {verdict: 'stage' | 'hold'; why: string[]} {
  const why = i.checks.filter(c => !c.pass && !RECAL_CHECKS.includes(c.id)).map(c => `${c.id}${c.design ? '/' + c.design : ''}`);
  const j = i.judge[0] ? faceVerdict(i.judge[0]) : null;
  if (!j) why.push('not judged');
  else if (j.verdict === 'hold') why.push(`judge ${j.holds.join(',')}: ${j.tags.join(',')}`);
  return {verdict: why.length ? 'hold' : 'stage', why};
}

/**
 * Face round 12: a strip-over-drawn reading outside the colour patch's trust band is the reading the patch distrusted
 * (it left the design's authored colour, colourPatch.ts designRatios); it neither holds the face nor votes in the median.
 * The authored colour is still kept in its front-read family (keepInFamily), which is the tolerance it is judged by.
 */
const trusted = (v: number) => v >= COLOUR_PATCH.trust[0] && v <= COLOUR_PATCH.trust[1];
/** A strip wall the exposure check flags: clipped past `clippedMax` or mean luma outside `lumaMin..lumaMax`. */
export function exposureFlagged(e: Exposure | null | undefined, r: StageRules = STAGE_RULES): boolean {
  return !!e && (e.clippedShare > r.exposure.clippedMax || e.meanLuma < r.exposure.lumaMin || e.meanLuma > r.exposure.lumaMax);
}

/**
 * Integrator 2026-12-02 (round 3, item 4): with no judge (`--no-judge`) the self-check alone decides, and the strip's
 * opening-row counter and colour ratio cannot be read off a strip the exposure check flags (helmers-79-97: walls 30-54 %
 * clipped, ratio 6.9; bilder: luma 45-52, ratio 0.50). Such a failing check is "unread", neither pass nor hold:
 * - `opening-rows` per design, when at least half its plots are flagged;
 * - `colour`, when fewer than `colourReadShare` of its brick plots are well exposed; otherwise its median is re-read on
 *   the well-exposed plots alone and gates on that.
 * Returns the checks that still gate and the unread ones (with the exposure that made them so).
 */
export function exposureUnread(i: {plots: {pandId: string}[]; checks: CheckResult[]; exposure?: (Exposure | null)[]; colourRatios?: Record<string, number>}, r: StageRules = STAGE_RULES): {checks: CheckResult[]; unread: CheckResult[]} {
  const expOf = (pand: string) => i.exposure?.[i.plots.findIndex(p => p.pandId === pand)] ?? null;
  const say = (pands: string[]) => pands.map(p => { const e = expOf(p); return e ? `${p.slice(-6)} luma ${Math.round(e.meanLuma)} clip ${Math.round(e.clippedShare * 100)} %` : `${p.slice(-6)} unread`; }).join(', ');
  const checks: CheckResult[] = [], unread: CheckResult[] = [];
  for (const c of i.checks) {
    if (c.pass || !i.exposure) { checks.push(c); continue; }
    if (c.id === 'opening-rows') {
      const pands = c.pands ?? [], flagged = pands.filter(p => exposureFlagged(expOf(p), r));
      if (pands.length && flagged.length * 2 >= pands.length) unread.push({...c, detail: `unread (${flagged.length}/${pands.length} plots flagged by exposure: ${say(flagged)}): ${c.detail}`});
      else checks.push(c);
    } else if (c.id === 'colour' && i.colourRatios) {
      const exposed = (p: string) => { const e = expOf(p); return !!e && !exposureFlagged(e, r); };
      const every = Object.entries(i.colourRatios), lit = every.filter(([p]) => exposed(p));
      // Exposure first, as before: too few well-exposed plots and the ratio is unread.
      if (!every.length) checks.push(c);
      else if (lit.length / every.length < r.colourReadShare) unread.push({...c, detail: `unread (${every.length - lit.length} of ${every.length} plots flagged by exposure: ${say(every.filter(([p]) => !exposed(p)).map(([p]) => p))}): ${c.detail}`});
      else {
        // Round 12: a well-exposed reading outside the colour patch's trust band does not vote (authored colour kept).
        const distrust = lit.filter(([, v]) => !trusted(v)), read = lit.filter(([, v]) => trusted(v));
        if (!read.length) unread.push({...c, detail: `unread (the strip reads ${distrust.map(([p, v]) => `${p.slice(-6)} x${v.toFixed(2)}`).join(', ')}, beyond the colour patch's trust band: authored colour kept): ${c.detail}`});
        else {
          const med = median(read.map(([, v]) => v)), [lo, hi] = r.overDrawn;
          checks.push({...c, pass: med >= lo && med <= hi, detail: `strip over drawn (linear) median ${med.toFixed(3)} on ${read.length} well-exposed plots of ${every.length}${distrust.length ? ` (${distrust.length} beyond the trust band, authored colour kept)` : ''}, bar ${lo}-${hi}`});
        }
      }
    } else checks.push(c);
  }
  return {checks, unread};
}
