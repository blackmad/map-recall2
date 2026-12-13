/**
 * Lean face pipeline: stages 1-6 for ONE face, state in files, staged output only (never installs).
 *
 *   node --import tsx scripts/block-face/lean/run-face.ts --face=<id> [--author-model=claude-sonnet-5-5] [--judge-model=claude-sonnet-5-5]
 *        [--partition-model=claude-haiku-5-5] [--no-judge] [--patch-rounds=2] [--retail=allow|hold] [--ledger-face=<face>#2 (a rerun's own cap account)]
 *        [--no-front-read] [--read-model=claude-sonnet-5-5] [--compare-rounds=2] [--compare-model=claude-sonnet-5-5] [--verdict=legacy]
 *        [--revise-passes=3 (author passes in all: render beside the photo, author patches; 1 = the old single pass)]
 *   Round 3 adds stage 1b (front read: cornice line and wall family by eye, front-read.ts) and stage 5b (the compare
 *   loop, compare.ts, only on a face the judge holds). The cap is env FACE_CAP_TOKENS (250000 for round 3), else 150k.
 *
 * State: scripts/block-face/faces/<face>/lean.json (facts summary, partition, designs, checks, judge, tokens, status).
 * Images and rounds: artifacts/lean-faces/<face>/{plots/, r0/, r1/, ...}; the staged result is
 * artifacts/lean-faces/<face>/{intent.json, chunk.glb, manifest-entry.json, report.json, review/}.
 * A face stops at the per-face token cap (modelCall refuses further calls; logged, never retried automatically). A face that
 * carries a retail-template shopfront on an un-authored face is held as `retail-conflict` before any model call (design
 * correction 4), except ceintuurbaan-157-191, which the pilot shows both ways (`--retail=allow`).
 */
import fs from 'node:fs';
import sharp from 'sharp';
import {measureCorniceBand} from '../../../src/canalRecall/blockFace/lean/white.ts';
import path from 'node:path';
import {expandToIntent, type FaceDesigns, type LeanDesign, type LeanPlot} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import type {FaceFacts} from '../../../src/canalRecall/blockFace/lean/facts.ts';
import type {Partition} from '../../../src/canalRecall/blockFace/lean/partition.ts';
import {scaleWall, SELF_CHECK, wallTowardPhoto} from '../../../src/canalRecall/blockFace/lean/selfCheck.ts';
import type {BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {faceCapTokens, faceTokens, readLedger, type Backend} from '../../lib/modelCall.ts';
import {LAST_STAGED_DIR} from '../../../src/canalRecall/blockFace/lean/neverWorse.ts';
import {snapshotJudged} from './never-worse.ts';
import {foldThinTopStoreys, settleCrownSeries} from '../../../src/canalRecall/blockFace/lean/crownSeries.ts';
import {measureStripePitch} from '../../../src/canalRecall/blockFace/lean/groundStripes.ts';
import {keepInFamily, screenedHold, seriesFamily, transientLines, type WallFamily} from '../../../src/canalRecall/blockFace/lean/frontRead.ts';
import {settleFrontAnswers} from '../../../src/canalRecall/blockFace/lean/frontAnswers.ts';
import {storeyRowsFromRound} from './storeyRows.ts';
import {crownSettlesFromRound, stripCameras} from './skyline.ts';
import {FRAME_READ} from '../../../src/canalRecall/blockFace/lean/frameRead.ts';
import {balance, designChroma, designHue, designRatios, keepHueInFamily, scaleLightness, whiteGains} from '../../../src/canalRecall/blockFace/lean/colourPatch.ts';
import {kitRepairs} from '../../../src/canalRecall/blockFace/lean/comparePatch.ts';
import {failingPerPlot, guardPatches, judgeRevise, plotShape, type PlotScore} from '../../../src/canalRecall/blockFace/lean/reviseGuard.ts';
import {applyFrontRead, frontRead} from './front-read.ts';
import {capDesignCrowns} from '../../../src/canalRecall/blockFace/lean/author.ts';
import {compareRound} from './compare.ts';
import {applyPatches, REVISE} from '../../../src/canalRecall/blockFace/lean/comparePatch.ts';
import {faceFacts, FACES, LEAN_OUT} from './facts.ts';
import {partitionFace} from './partition.ts';
import {authorFace} from './author.ts';
import {selfCheck, type SelfCheckRun} from './selfCheck.ts';
import {judgeFace} from './judge.ts';
import {leanContinuity, rowLineOf} from '../../../src/canalRecall/blockFace/lean/continuity.ts';
import {settleTowerRises} from '../../../src/canalRecall/blockFace/lean/towerRise.ts';
import {holdSeriesCells} from '../../../src/canalRecall/blockFace/lean/seriesCell.ts';
import {settleDormerTops} from '../../../src/canalRecall/blockFace/lean/dormerTop.ts';
import {compareRoundFits, flaggedPlots, judgeMayRun} from '../../../src/canalRecall/blockFace/lean/tokenReserve.ts';
import {exposureFlagged, exposureUnread, PARAPET_KIT_GAP, STAGE_RULES, stageVerdict, type StageVerdict} from '../../../src/canalRecall/blockFace/lean/stageVerdict.ts';
import type {JudgeAnswer} from '../../../src/canalRecall/blockFace/lean/judge.ts';
import {isParapetFront, RECAL_CHECKS} from '../../../src/canalRecall/blockFace/lean/faceDefects.ts';
import {houseIntents} from '../../../src/canalRecall/blockFace/intent.ts';
import {isPreWar} from '../../../src/canalRecall/buildingRecipe/fit.ts';
import {poolPlotStoreys, settleFaceWindows} from '../../../src/canalRecall/blockFace/lean/windowSize.ts';
import {settleGuardRails} from '../../../src/canalRecall/blockFace/lean/guardRails.ts';
import {frontReadings, measureSplits, readRaw} from './windowSize.ts';
import {archToneReads} from './archTone.ts';
import {groundReads} from './groundRun.ts';
import {glassReads} from './glassRead.ts';
import {dropWallGlass, settleGlassTones} from '../../../src/canalRecall/blockFace/lean/glassRead.ts';
import {frameReads} from './frameRead.ts';
import {settleFrameColours} from '../../../src/canalRecall/blockFace/lean/frameRead.ts';
import {settleSeriesTints} from '../../../src/canalRecall/blockFace/lean/seriesTint.ts';
import {settleCorniceShadows} from '../../../src/canalRecall/blockFace/lean/white.ts';
import {settleGroundRuns} from '../../../src/canalRecall/blockFace/lean/groundRun.ts';
import {crownTopReader} from './crownTops.ts';
import {settleCrownHalves} from '../../../src/canalRecall/blockFace/lean/crownHalves.ts';
import {doorRead} from './door-read.ts';
import {settleDoorLeaves} from '../../../src/canalRecall/blockFace/lean/doorRead.ts';
import {settleArchTones} from '../../../src/canalRecall/blockFace/lean/archTone.ts';
import {recordedStripHold, spanGreyShare} from '../../../src/canalRecall/blockFace/strip.ts';
import {frontageRefusal, probeIntent} from '../../../src/canalRecall/blockFace/lean/frontageProbe.ts';
import {compileFace} from '../compile.ts';
import {hasSouterrain, settleFromRound, skyPlotsFromStrip, skyRoofFromStrip} from './openingRows.ts';
import {footRead} from './foot-read.ts';
import {settleEntrances} from '../../../src/canalRecall/blockFace/lean/entrance.ts';
import {whiteCornices} from '../../../src/canalRecall/blockFace/lean/cornice.ts';
import {courseStoreysTowardPhoto} from '../../../src/canalRecall/blockFace/lean/courseWall.ts';

export {leanContinuity};

export const RETAIL_BOTH_WAYS = new Set(['ceintuurbaan-157-191']);

export interface RunOptions { /** Round C: a previous accepted run (intent.json + review/model-ortho.png) whose crowns anchor this one's (crownAnchor.ts). */ anchor?: string; /** Round 20: the door read (doorRead.ts); false skips it. */ doorRead?: boolean; authorModel?: string; authorBackend?: Backend; judgeModel?: string; judgeBackend?: Backend; partitionModel?: string; partitionBackend?: Backend; judge?: boolean; patchRounds?: number; retail?: 'hold' | 'allow'; ledgerFace?: string;
  /** Round 3: the front read (cornice line and wall family by eye; default on) and the compare loop (default 2 rounds, only on a face the judge holds). */
  frontRead?: boolean; readModel?: string; readBackend?: Backend; compareRounds?: number; compareModel?: string; compareBackend?: Backend;
  /** Recalibration (2026-11-30): `recal` (default) stages by stageVerdict.ts (named defects hold, the rest a repair list,
   *  the judge sampled twice); `legacy` is the old rule (every failing check, any judge-held plot). */
  verdict?: 'recal' | 'legacy';
  /** Author passes in all (comparePatch.ts REVISE, default 3): the first authoring plus revision passes on the render. */
  revisePasses?: number;
  /** The frontage probe before authoring (default on; `--no-frontage-probe` skips it). */
  frontageProbe?: boolean }

export type LeanStatus = 'staged' | 'held:strip' | 'held:frontage' | 'held:retail-conflict' | 'held:author-invalid' | 'held:judge' | 'held:self-check' | 'stopped:cap' | 'failed';

const laneAuthored = (face: string) => {
  const f = path.join(FACES, face, 'intent.json');
  if (!fs.existsSync(f)) return false;
  const a = JSON.parse(fs.readFileSync(f, 'utf8')).authoring?.author ?? '';
  return !/^(auto-place|review)/.test(a);
};

function writeState(face: string, state: Record<string, unknown>) {
  fs.writeFileSync(path.join(FACES, face, 'lean.json'), JSON.stringify(state, null, 1) + '\n');
}

export async function runFace(face: string, o: RunOptions = {}) {
  const t0 = Date.now(), ledgerFace = o.ledgerFace ?? face;
  const tokens = () => faceTokens(ledgerFace, readLedger());
  const outDir = path.resolve(LEAN_OUT, face);
  // Round 13 (neverWorse.ts): the face's judged result is kept aside before this run overwrites it; the restage puts it
  // back when the new draw judges worse.
  snapshotJudged(outDir, path.resolve(LEAN_OUT, LAST_STAGED_DIR, face));
  fs.mkdirSync(outDir, {recursive: true});
  const state: Record<string, any> = {face, startedAt: new Date().toISOString(), models: {author: o.authorModel ?? 'claude-sonnet-5-5', judge: o.judgeModel ?? 'claude-sonnet-5-5', partition: o.partitionModel ?? 'claude-haiku-5-5'}, stages: {}};
  const stop = (status: LeanStatus, why: string) => { state.status = status; state.why = why; state.tokens = tokens(); state.seconds = Math.round((Date.now() - t0) / 1000); writeState(face, state); console.log(`${face}: ${status} (${why}); ${state.tokens} tokens`); return state; };

  // 0. A strip planned with the sight test that leaves a plot without a clear panorama (strip.ts stripHold) is held before
  // any model call: the author would read a grey plot, or another building through a blocked view.
  const stripRecord = JSON.parse(fs.readFileSync(path.join(FACES, face, 'strip.json'), 'utf8'));
  if (stripRecord.held?.status === 'held:strip') return stop('held:strip', stripRecord.held.why);
  // The same on the recorded strip (strip.ts recordedStripHold): plots grey or seen only far off square (laurierdwars-19-97).
  const stripImage = path.resolve(stripRecord.image ?? path.join('staging/block-face', face, 'strip.jpg'));
  if (fs.existsSync(stripImage) && Array.isArray(stripRecord.spans)) {
    const raw = await readRaw(stripImage);
    const rec = recordedStripHold(stripRecord.spans, stripRecord.spans.map((sp: any) => Array.isArray(sp.px) ? spanGreyShare(raw.rgb, raw.width, raw.height, sp.px) : null));
    if (rec.hold) { state.stages.recordedStrip = {unseen: rec.unseen, oblique: rec.oblique}; return stop('held:strip', rec.hold); }
  }
  // 1. Seed.
  const ff = await faceFacts(face);
  // 1a. Frontage probe (frontageProbe.ts): a plain design per plot compiled before any model call; a surveyed frontage
  // the kit refuses with any design is held here (helmers-14-26, toussaint-53-71, eeghen-59-67 spent ~415k tokens first).
  if (o.frontageProbe !== false) {
    const probeDir = path.join(outDir, 'frontage-probe');
    try { await compileFace(face, {intent: probeIntent(ff), outDir: probeDir}); state.stages.frontageProbe = {ok: true}; }
    catch (e) {
      const msg = (e as Error).message, held = frontageRefusal(msg);
      state.stages.frontageProbe = {ok: false, error: msg.split('\n')[0].slice(0, 300)};
      if (held) return stop('held:frontage', held);
    }
    fs.rmSync(probeDir, {recursive: true, force: true});
  }
  state.stages.facts = {plots: ff.plots.map(p => ({pandId: p.pandId, address: p.address, year: p.builtYear, widthM: p.widthM, eaves: p.eaves, storeys: p.storeys, cols: p.windowCols, rows: p.upperWindowRows, wall: p.wall?.hex ?? null, ground: p.ground.use, retailTemplate: p.retailTemplate}))};
  const retail = ff.plots.filter(p => p.retailTemplate).map(p => p.pandId);
  const transients: string[] = [];
  // Round B item 2: the front read's ground runs (groundRun.ts `joined`); undefined when no plot answered one.
  const joinedGround = () => ff.plots.some(p => p.read?.groundRun && p.read.groundRun !== 'own') ? ff.plots.map(p => !!p.read?.groundRun && p.read.groundRun !== 'own') : undefined;
  // 1b. Front read (round 3): the cornice line and the wall family by eye, one call; the wall re-fitted inside the family.
  if (o.frontRead !== false && !(retail.length && !laneAuthored(face) && o.retail !== 'allow' && !(o.retail === undefined && RETAIL_BOTH_WAYS.has(face)))) {
    const fr = await frontRead(ff, {model: o.readModel, backend: o.readBackend, ledgerFace});
    if (fr.answer) {
      const changes = await applyFrontRead(ff, fr.answer);
      state.stages.frontRead = {plots: changes, notes: fr.answer.plots.map(p => `${p.n}: ${p.note}`)};
      console.log(`${face}: front read ${changes.map(c => `${c.n} ${c.family} eaves ${c.eaves[0]}->${c.eaves[1]} wall ${c.wall[0]}->${c.wall[1]}`).join('; ')}`);
      // Round 12: a plot under scaffold or a construction screen holds the face before the author (frontRead.ts screenedHold).
      const screened = screenedHold(fr.answer.plots, ff.plots.map(p => p.pandId));
      if (screened) return stop('held:strip', screened);
      // Round B item 2: a lesser wrap (and boarded windows, lit shops, shutters) draws the building behind it, said on the sheet.
      transients.push(...transientLines(fr.answer.plots, ff.plots.map(p => p.pandId)));
      if (transients.length) console.log(`${face}: ${transients.join('; ')}`);
    } else state.stages.frontRead = {error: fr.error};
  }
  // 1c. Round 4 (white.ts): the cornice band on each plot under the cornice line now in use (after the front read).
  {
    const {data, info} = await sharp(ff.strip.image).removeAlpha().raw().toBuffer({resolveWithObject: true});
    const rgb = new Uint8Array(data.buffer, data.byteOffset, data.length);
    for (const p of ff.plots) { const b = measureCorniceBand({rgb, width: info.width, height: info.height, x0: p.px[0], x1: p.px[1], pixelsPerMetre: ff.pixelsPerMetre, eavesM: p.eaves.useM}); if (b) p.corniceBand = b.hex; }
    state.stages.corniceBands = ff.plots.map(p => p.corniceBand ?? null);
    // Round 13 (groundStripes.ts): the ground storey's stripe pitch per plot, for a striped ground the author names.
    for (const p of ff.plots) p.groundStripe = measureStripePitch({rgb, width: info.width, height: info.height}, p.px, ff.pixelsPerMetre);
  }
  if (retail.length && !laneAuthored(face) && o.retail !== 'allow' && !(o.retail === undefined && RETAIL_BOTH_WAYS.has(face))) return stop('held:retail-conflict', `${retail.length} plot(s) carry a retail-template shopfront the chunk would replace: ${retail.map(p => p.slice(-6)).join(', ')}`);

  // 2. Partition.
  const {partition} = await partitionFace(ff, {model: o.partitionModel, backend: o.partitionBackend, noModel: false, ledgerFace});
  state.stages.partition = {method: partition.method, designs: partition.designs, unclear: partition.unclear};
  const number = (id: string) => ff.plots.findIndex(p => p.pandId === id) + 1;
  console.log(`${face}: partition ${partition.designs.map(d => `${d.id}[${d.plots.map(number).join(',')}]`).join(' ')} (${partition.method})`);

  // 3. Design: ONE author call for every design of the face (+ at most one repair call), then the code settlement.
  const designs: LeanDesign[] = [], plots: LeanPlot[] = [], schemaLimits: {component: string; what: string}[] = [], authorLog: any[] = [];
  if (tokens() >= faceCapTokens()) return stop('stopped:cap', 'cap reached before authoring');
  const fa = await authorFace(ff, partition.designs, {model: o.authorModel, backend: o.authorBackend, ledgerFace});
  state.stages.authorCalls = fa.calls;
  if (fa.reconcile) state.stages.reconcile = fa.reconcile;
  for (const d of partition.designs) {
    const r = fa.byDesign.get(d.id);
    authorLog.push({design: d.id, plots: d.plots.map(number), firstErrors: r?.firstErrors, errors: r?.errors, settled: r?.settled ?? []});
    if (!r?.design) { state.stages.author = authorLog; return stop(tokens() >= faceCapTokens() ? 'stopped:cap' : 'held:author-invalid', fa.errors.slice(0, 3).join('; ') || `${d.id}: no design`); }
    designs.push(r.design); plots.push(...r.plots!);
    for (const l of r.answer?.schemaLimits ?? []) schemaLimits.push({component: l.component, what: `${l.what} (plots ${d.plots.map(number).join(', ')})`});
  }
  // A front rebuilt over a stepped street wall (bayOutline.ts chordOverFrontStep, hartplein-13-21): the kit draws one plane
  // per front, so the recessed stretch stands flush with the front; said, not hidden.
  for (const p of ff.plots) {
    const fp = path.join(FACES, face, 'pands', p.pandId, 'facts.json');
    const step = fs.existsSync(fp) ? (JSON.parse(fs.readFileSync(fp, 'utf8')).fronts?.[0]?.uncertainty as string[] | undefined)?.find(u => u.startsWith('Frontage rebuilt over a stepped street wall')) : undefined;
    const curve = fs.existsSync(fp) ? (JSON.parse(fs.readFileSync(fp, 'utf8')).fronts?.[0]?.uncertainty as string[] | undefined)?.find(u => u.startsWith('Frontage squared over a rounded corner')) : undefined;
    if (curve) schemaLimits.push({component: 'front.curve', what: `plot ${number(p.pandId)}: the street wall curves round the corner (${/: (.*) \(was/.exec(curve)?.[1] ?? 'a rounded end'}); the kit has one plane per front, so the curve is drawn square, read, not drawn`});
    if (step) schemaLimits.push({component: 'front.step', what: `plot ${number(p.pandId)}: the street wall steps back (${/: (.*) \(was/.exec(step)?.[1] ?? 'a recessed stretch'}); the kit has one plane per front, so the recessed stretch is drawn flush with the front, read, not drawn as a recess`});
  }
  for (const t of transients) schemaLimits.push({component: 'transient', what: t});
  state.stages.author = authorLog;
  plots.sort((a, b) => number(a.pandId) - number(b.pandId));
  const rowEaves = new Set(plots.filter(p => p.eavesAtRow).map(p => p.pandId));

  // 4. Expand.
  const fd: FaceDesigns = {face, street: ff.street, designs, plots, schemaLimits,
    sources: [{id: `strip-${ff.stripDate}`, kind: 'street-panorama', capturedAt: ff.stripDate, image: path.relative(process.cwd(), ff.strip.image), license: 'Gemeente Amsterdam panorama, CC BY 4.0'}] as any,
    continuity: leanContinuity(ff, partition, rowEaves),
    authoring: {author: `lean-faces pipeline (author ${state.models.author})`, passes: 1, startedAt: state.startedAt, note: 'scripts/block-face/lean/run-face.ts: measured seed, code partition, one author call per face, numeric self-check, structure judge'}};
  const designOf = new Map(partition.designs.flatMap(d => d.plots.map(p => [p, d.id] as const)));
  // Round B (windowSize.ts preWarCell): a design whose plots were all built before 1940 takes the pre-1940 window cell where the strip reads nothing.
  const preWarOf = (design: string) => { const ps = fd.plots.filter(p => p.design === design); return ps.length > 0 && ps.every(p => isPreWar(ff.plots.find(x => x.pandId === p.pandId)?.builtYear)); };
  const printFallbacks = (applied: ReturnType<typeof settleFaceWindows>, when: string) => { for (const a of applied) for (const f of a.fallback ?? []) console.log(`${face}: window size ${when}: ${a.design}${a.front ? '#' + a.front : ''} falls back: ${f}`); };
  // The wall family a palette keeps (front read): a plot's own, a design's most common among its plots.
  const familyOfPlot = (pandId: string) => ff.plots.find(p => p.pandId === pandId)?.family as WallFamily | undefined;
  const familyOfDesign = (id: string) => { const c = new Map<string, number>(); for (const p of fd.plots.filter(x => x.design === id)) { const f = familyOfPlot(p.pandId); if (f) c.set(f, (c.get(f) ?? 0) + 1); } return [...c].sort((a, b) => b[1] - a[1])[0]?.[0] as WallFamily | undefined; };
  // After a measured colour patch the family keeps hue and chroma only; the lightness is the strip's (colourPatch.ts).
  // Only the designs a patch moved (round 11: a design whose ratio was beyond the clamp stays as authored).
  const patchedDesigns = new Set<string>();
  let patchChroma = new Map<string, number>(), patchHue = new Map<string, number>();
  const keep = (hex: string, fam: WallFamily | undefined, design: string) => patchedDesigns.has(design) ? keepHueInFamily(hex, fam, patchChroma.get(design), undefined, patchHue.get(design)) : keepInFamily(hex, fam);
  // Round 18 (seriesCell.ts): a series keeps one window cell; a much narrower member draws fewer bays, not slits (cronj-1-17 141046).
  let stripCounts = new Map<string, number | null>();
  const plotWidths = new Map(ff.plots.map(p => [p.pandId, (p.px[1] - p.px[0]) / ff.pixelsPerMetre]));
  const holdCells = () => {
    const held = holdSeriesCells(fd, plotWidths, stripCounts);
    for (const h of held) console.log(`${face}: series cell ${h.receipt}`);
    if (held.length) state.stages.seriesCell = [...(state.stages.seriesCell ?? []), ...held];
  };
  const keepFamilies = () => {
    // Round B item 5: no glassTone equal to the wall (an author's, a revise patch's or a read's).
    for (const n of dropWallGlass(fd)) { console.log(`${face}: ${n}`); schemaLimits.push({component: 'glassTone', what: n}); }
    for (const d of fd.designs) {
      const pal = d.type ? Object.values(d.type.palettes)[0] : d.design?.palette, fam = familyOfDesign(d.id);
      if (pal?.brick && fam && pal.wallMaterial !== 'stucco') pal.brick = keep(pal.brick, fam, d.id);
    }
    // Round 17 (frontRead.ts seriesFamily): a plot of a several-plot design keeps the design's brick family.
    for (const p of fd.plots) { const po = p.placement?.paletteOverrides; if (po?.brick) po.brick = keep(po.brick, seriesFamily(familyOfPlot(p.pandId), familyOfDesign(p.design), fd.plots.filter(x => x.design === p.design).length), p.design); }
    // Round 12: no crown taller than its span or 3DBAG allows, after any patch (author.ts crownShapeCap).
    for (const n of capDesignCrowns(fd.designs, fd.plots as any, ff.plots)) console.log(`${face}: crown cap ${n}`);
    // Round 13: twin crowns share one rise, gables and raised blocks carry their lights (crownSeries.ts).
    for (const n of settleCrownSeries(fd.designs, fd.plots)) console.log(`${face}: crown series ${n}`);
    for (const n of foldThinTopStoreys(fd.designs)) console.log(`${face}: storey fold ${n}`);
    holdCells();
  };

  // Round C 1 (storeyRows.ts): the strip's window rows settle a storey count taken from the plot facts.
  const settleStoreys = async (runDir: string, when: string) => {
    const sr = storeyRowsFromRound(await readRaw(ff.strip.image), {plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px, storeys: p.storeys, roofMaxM: p.roofMaxM, eavesM: p.eaves.useM})), ppm: ff.pixelsPerMetre, fd,
      report: JSON.parse(fs.readFileSync(path.join(runDir, 'report.json'), 'utf8'))});
    for (const x of sr.settled) console.log(`${face}: ${when}: ${x.receipt}`);
    if (sr.settled.length) state.stages.storeyRows = [...(state.stages.storeyRows ?? []), ...sr.settled.map(x => ({...x, when}))];
    return sr.settled;
  };
  // Round C 2-3 (crownAnchor.ts, skyline.ts): the anchor run's crown structure where the strip shows it, the gable apex
  // and the dormers from the strip's skyline. A plot whose crown the strip settled keeps it against a hidden-roof read.
  const stripCrowns = new Set<string>();
  const roofSeen = (pand: string) => { const r = ff.plots.find(p => p.pandId === pand)?.read?.roof; return r === 'visible' ? true : r ? false : undefined; };
  const settleCrowns = async (runDir: string, when: string) => {
    const cs = await crownSettlesFromRound(await readRaw(ff.strip.image), {plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px, roofMaxM: p.roofMaxM})), ppm: ff.pixelsPerMetre, fd, runDir, anchor: o.anchor, roofSeen, cameras: stripCameras(ff.strip)});
    for (const x of cs) console.log(`${face}: ${when}: ${x.receipt}`);
    for (const x of cs.filter(y => y.drawn)) for (const p of x.pands) stripCrowns.add(p);
    if (cs.length) state.stages.crownAnchor = [...(state.stages.crownAnchor ?? []), ...cs.map(x => ({...x, when}))];
    for (const x of cs.filter(y => !y.drawn)) schemaLimits.push({component: `crown ${x.settle}`, what: x.receipt});
    return cs.filter(x => x.drawn);
  };
  const answerPlots = () => ff.plots.map((p, i) => ({pandId: p.pandId, n: i + 1, read: stripCrowns.has(p.pandId) ? undefined : p.read}));

  // 5. Self-check, with at most `patchRounds` code patches (colour by the measured ratio).
  let gains: [number, number, number] | undefined;
  const rounds: SelfCheckRun[] = [];
  holdCells();
  let intent = expandToIntent(fd), windowsSettled = false, splitSettled = false, splits = new Map<string, number>(), baseChanged = false, baseWindowsSettled = false, guardSettled = false, crownsSettled = false;
  for (let k = 0; k <= (o.patchRounds ?? 2); k++) {
    let run: SelfCheckRun;
    // A compile the kit refuses (ceintuurbaan-157-191: pand 163860's BAG front is no straight wall) ends the run as
    // `failed` with the reason, after the tokens are spent; the page shows it rather than a stack trace.
    try { run = await selfCheck(ff, intent, designOf, k === 0 && crownsSettled ? 'r0c' : k === 0 && splitSettled ? 'r0s' : k === 0 && windowsSettled ? 'r0w' : k === 0 && guardSettled ? 'r0g' : `r${k}`, rowEaves, splits); }
    catch (e) {
      // Round 5 (bilder-236022-167243 162572): a projecting balcony platform the canal-house kit refuses ends the first
      // compile; the plot's design drops `projecting` (a flush balcony on the same storeys and bays) and recompiles once,
      // the refusal a schema limit ("read, not drawn").
      const msg = (e as Error).message.split('\n')[0], m = /^(\d{16}): Unsupported projecting balcony platform/.exec(msg);
      const lp = m && fd.plots.find(x => x.pandId === m[1]), d = lp && fd.designs.find(x => x.id === lp.design);
      const holder: any = d && (d.design ? d.design.fronts[0] : d.type?.body);
      if (!holder?.balconies?.projecting || state.stages.projectingDropped?.includes(d!.id)) { state.stages.author = authorLog; return stop('failed', `compile: ${msg}`); }
      delete holder.balconies.projecting;
      state.stages.projectingDropped = [...(state.stages.projectingDropped ?? []), d!.id];
      schemaLimits.push({component: 'balconies.projecting', what: `read, not drawn: the kit refused the projecting balcony platform on ${d!.id} (plot ${number(m![1])}); drawn flush`});
      intent = expandToIntent(fd);
      console.log(`${face}: ${msg}; ${d!.id} balconies drawn flush, recompiling`);
      k--; continue;
    }
    rounds.push(run);
    stripCounts = new Map(run.windows.filter(w => w.front === 0).map(w => [w.pandId, w.strip?.count ?? null]));
    console.log(`${face} r${k}: ${run.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}${c.design ? '/' + c.design : ''}`).join(' | ')}`);
    // Window size (windowSize.ts, David 2026-12-01): after the first compile, the strip's window width, height and head
    // line per design front are written into the design's window fields (with a receipt in its notes) and the face
    // recompiled once (round r0w). What the vocabulary cannot settle (a `piers: margin` front's width) is a schema limit.
    // Guard rails (guardRails.ts, face round 7): `guard` balconies whose windows the strip shows on a sill are a window
    // guard, not a French window; dropped and recompiled before the window size is read off a render that drew them.
    if (k === 0 && !guardSettled) {
      guardSettled = true;
      const g = settleGuardRails(fd, run.windows);
      if (g.length) {
        state.stages.guardRails = g;
        for (const a of g) schemaLimits.push({component: 'balconies', what: `read, not drawn: ${a.design}${a.front ? ' front ' + a.front : ''}: a low iron window guard across the sash at sill height on storeys ${a.storeys.join(',')} (the kit's balcony is a French window to the floor; strip sill ${a.sillShare} up the storey)`});
        keepFamilies();
        intent = expandToIntent(fd);
        console.log(`${face}: guard balconies dropped on ${g.map(a => `${a.design}${a.front ? '#' + a.front : ''} (sill ${a.sillShare}, ${a.readings} readings)`).join('; ')}; recompiling`);
        k--; continue;
      }
    }
    if (k === 0 && !windowsSettled) {
      windowsSettled = true;
      const applied = settleFaceWindows(fd, houseIntents(intent), run.windows, undefined, preWarOf);
      printFallbacks(applied, 'r0');
      state.stages.windows = applied.map(a => ({design: a.design, front: a.front, where: a.where, changes: a.changes, receipt: a.receipt, unsettled: a.unsettled}));
      for (const a of applied) for (const u of a.unsettled) schemaLimits.push({component: 'windowShare', what: `read, not drawn: ${a.design}: ${u}`});
      // Band-brick storeys the photo does not show (courseWall.ts, bilder-236022-167243 plot 1 drawn buff over brown).
      const courses = courseStoreysTowardPhoto(fd, run.walls.map(w => w?.photo ?? null));
      if (courses.length) state.stages.courseStoreys = courses;
      // Multi-front own designs: the front split measured on the strip (windowSize.ts fitFrontSplit); their fronts' windows
      // are settled on the next round (r0s), once the render draws the measured split.
      const ms = measureSplits(await readRaw(ff.strip.image), {face, strip: JSON.parse(fs.readFileSync(path.join(FACES, face, 'strip.json'), 'utf8')),
        fc: JSON.parse(fs.readFileSync(path.join(run.dir, 'review', 'facade-compare.json'), 'utf8')), fd, intent});
      splits = ms.measured;
      if (ms.log.length) state.stages.frontSplits = ms.log.map(l => ({design: l.design, pand: l.pand, receipt: l.receipt}));
      // Souterrain and stoop (openingRows.ts, souterrain.ts, David 2026-12-01 on koninginneweg-5-13): a design whose plots
      // read a half-height souterrain row under a raised ground floor draws one, with the stoop to the bel-etage door.
      const sout = settleFromRound(await readRaw(ff.strip.image), {plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px, eavesM: rowEaves.has(p.pandId) ? rowLineOf(ff.plots) : p.eaves.useM})), ppm: ff.pixelsPerMetre, fd,
        fc: JSON.parse(fs.readFileSync(path.join(run.dir, 'review', 'facade-compare.json'), 'utf8')), report: JSON.parse(fs.readFileSync(path.join(run.dir, 'report.json'), 'utf8'))});
      const souterrains = sout.settled.filter(x => x.mode !== 'skip');
      if (sout.settled.length) state.stages.souterrain = sout.settled.map(x => ({design: x.design, mode: x.mode, changes: x.changes, receipt: x.receipt}));
      for (const x of sout.settled.filter(y => y.mode === 'skip')) schemaLimits.push({component: 'souterrain', what: `read, not drawn: ${x.design}: ${x.receipt}`});
      const storeyRows = await settleStoreys(run.dir, 'r0');
      // The roof over a plain cornice (skyRoof.ts): flat where the strip shows sky over the eaves and the front read says so.
      const frNotes = new Map(((state.stages.frontRead?.notes ?? []) as string[]).map(n => { const m = /^(\d+): (.*)$/s.exec(n); return m && ff.plots[+m[1] - 1] ? [ff.plots[+m[1] - 1].pandId, m[2]] as const : null; }).filter(x => x !== null));
      // On the sky band alone: none of the 8 first-batch faces' plain cornice designs qualifies (dormers, mansards or a
      // stated roof form), koninginneweg-5-13 plots 4-5 do.
      const eavesUse = (p: typeof ff.plots[number]) => rowEaves.has(p.pandId) ? rowLineOf(ff.plots) : p.eaves.useM;
      const skyRoofs = skyRoofFromStrip(await readRaw(ff.strip.image), {plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px, eavesM: eavesUse(p)})), ppm: ff.pixelsPerMetre, fd, notes: 'sky'});
      if (skyRoofs.length) state.stages.skyRoof = skyRoofs;
      // Round 15 (towerRise.ts): a tower over bays rises to the photo's roof top over its bays (hofmeyr-2-14 077463).
      const towers = settleTowerRises(fd.designs, fd.plots, {img: await readRaw(ff.strip.image), ppm: ff.pixelsPerMetre, plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px, eavesM: eavesUse(p)}))});
      if (towers.length) state.stages.towerRise = towers;
      // Round 18 (dormerTop.ts, continuity.photoTops): dormers no taller than the photo's roof top over their plots (beets-42-48).
      const dormerTops = settleDormerTops(fd.continuity, {img: await readRaw(ff.strip.image), ppm: ff.pixelsPerMetre, plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px}))},
        JSON.parse(fs.readFileSync(path.join(run.dir, 'report.json'), 'utf8')).perPand ?? []);
      if (dormerTops.length) state.stages.dormerTop = dormerTops;
      // A white cornice the front read names (cornice.ts) and, on a face with a souterrain, each plot's entrance and base
      // from the foot read (foot-read.ts, entrance.ts); a door off a short stoop is read, not drawn (a schema limit).
      const cornices = whiteCornices(fd, frNotes);
      if (cornices.length) state.stages.whiteCornice = cornices;
      // Round 20 (archTone.ts, David on bast-18-30): a wall-coloured relieving ring the strip shows darker or lighter is
      // drawn in the band brick or stone, so the arches survive at sheet size and in the game.
      const archTones = settleArchTones(fd, archToneReads(await readRaw(ff.strip.image), {plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px})), ppm: ff.pixelsPerMetre,
        fc: JSON.parse(fs.readFileSync(path.join(run.dir, 'review', 'facade-compare.json'), 'utf8')), windows: run.windows, fd, resolved: houseIntents(intent)}));
      if (archTones.length) state.stages.archTone = archTones;
      // Round A (glassRead.ts): a design front without a glassTone takes the strip's glass (lighter than the wall in 37 of 44).
      const glasses = settleGlassTones(fd, glassReads(await readRaw(ff.strip.image), {plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px})), ppm: ff.pixelsPerMetre,
        fc: JSON.parse(fs.readFileSync(path.join(run.dir, 'review', 'facade-compare.json'), 'utf8')), windows: run.windows, fd}));
      if (glasses.length) state.stages.glassRead = glasses;
      // Round A item 1b (frameRead.ts): a frame class the strip clearly contradicts takes the measured frame colour.
      const frRaw = frameReads(await readRaw(ff.strip.image), {plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px})), ppm: ff.pixelsPerMetre,
        fc: JSON.parse(fs.readFileSync(path.join(run.dir, 'review', 'facade-compare.json'), 'utf8')), windows: run.windows, fd});
      const frameCols = settleFrameColours(fd, frRaw);
      if (frameCols.length) state.stages.frameRead = frameCols;
      // Round B item 2 (frontAnswers.ts): a roof the photo does not show is the cornice only; the eye's frame class where the
      // strip measured no frame.
      const answers = settleFrontAnswers(fd, answerPlots(),
        {frameMeasured: new Set(frRaw.filter(x => x.front === 0 && x.windows.filter(Boolean).length >= FRAME_READ.minWindows).map(x => x.design))});
      if (answers.settled.length) state.stages.frontAnswers = answers.settled;
      for (const l of answers.limits) schemaLimits.push({component: l.split(':')[0], what: l.slice(l.indexOf(':') + 2)});
      // Round A items 4-5: a cornice in its own shadow draws white; one median wall tint per series of one design.
      const shadowCornices = settleCorniceShadows(fd as any), seriesTints = settleSeriesTints(fd);
      if (shadowCornices.length) state.stages.corniceShadow = shadowCornices;
      if (seriesTints.length) state.stages.seriesTint = seriesTints;
      for (const x of archTones.filter(y => y.mode === 'read-not-drawn')) schemaLimits.push({component: 'windowHead', what: `${x.design}: ${x.receipt}`});
      // Round 20 (doorRead.ts, David on mieris-14-22): the house door read off the strip (span, leaves, panels, glazing,
      // fanlight, arch) and settled per design as `doorLeaf`.
      let doors: ReturnType<typeof settleDoorLeaves> = [];
      if (o.doorRead !== false) {
        const dr = await doorRead(ff, {ledgerFace});
        const kitSpanOf = (design: string) => { const i = fd.plots.findIndex(p => p.design === design); const w = ff.plots[i]?.widthM ?? 6; return Math.min(1.4, Math.max(0.95, 0.2 * w)); };
        doors = dr.error ? [] : settleDoorLeaves(fd, dr.plots, kitSpanOf);
        state.stages.doorRead = {error: dr.error, tokens: dr.usage.total, settled: doors};
      }
      // Round 20 (groundRun.ts, David on hals-5-19): neighbouring ground fronts that read one finish on the strip keep one
      // ground storey top (the strip's band line) and one ground colour.
      const stripRaw = await readRaw(ff.strip.image);
      const gr = groundReads(stripRaw, {plots: ff.plots, ppm: ff.pixelsPerMetre, fc: JSON.parse(fs.readFileSync(path.join(run.dir, 'review', 'facade-compare.json'), 'utf8'))});
      const groundRuns = settleGroundRuns(fd, gr.plots, gr.reads, undefined, joinedGround());
      if (groundRuns.length) state.stages.groundRun = groundRuns;
      // Round 20 (crownHalves.ts, David on mieris-32-50): two gables standing on one party wall are one gable over it.
      const halves = settleCrownHalves(fd, crownTopReader(stripRaw, {plots: ff.plots, ppm: ff.pixelsPerMetre}));
      if (halves.length) state.stages.crownHalves = halves;
      for (const x of halves.filter(y => !y.drawn && !y.two)) schemaLimits.push({component: 'crownHalf', what: x.receipt});
      let entrances: ReturnType<typeof settleEntrances> = [];
      if (hasSouterrain(fd)) {
        const foot = await footRead(ff, {ledgerFace});
        entrances = settleEntrances(fd, foot.plots, new Map(ff.plots.map(p => [p.pandId, eavesUse(p)])));
        state.stages.entrances = {error: foot.error, tokens: foot.usage.total, settled: entrances};
        for (const e of entrances.filter(x => x.mode === 'read-not-drawn')) schemaLimits.push({component: 'stoop', what: e.receipt});
      }
      // A souterrain or a base door moves the storey lines: the windows are settled again on the next render (r0b).
      baseChanged = souterrains.length > 0 || storeyRows.length > 0 || entrances.some(e => e.mode === 'design' || e.mode === 'plot');
      if (applied.some(a => Object.keys(a.changes).length) || storeyRows.length > 0 || courses.length || ms.measured.size || souterrains.length || skyRoofs.length || towers.length || dormerTops.some(d => !d.unread) || cornices.length || doors.length || groundRuns.some(g => g.moved.length || g.colour) || halves.some(x => x.drawn) || glasses.some(g => g.colour) || frameCols.length > 0 || answers.settled.length > 0 || shadowCornices.length > 0 || seriesTints.length > 0 || archTones.some(x => x.mode === 'band' || x.mode === 'stone') || entrances.some(e => e.mode !== 'skip' && e.mode !== 'read-not-drawn')) {
        keepFamilies();
        intent = expandToIntent(fd);
        console.log(`${face}: window size settled on ${applied.filter(a => Object.keys(a.changes).length).map(a => `${a.design}${a.front ? '#' + a.front : ''} (${Object.keys(a.changes).join(', ')})`).join('; ') || 'none'}${courses.length ? `; course storeys dropped on ${courses.map(c => c.design).join(', ')}` : ''}${souterrains.length ? `; souterrain on ${souterrains.map(x => x.design).join(', ')}` : ''}${skyRoofs.length ? `; flat roof on ${skyRoofs.map(x => x.design).join(', ')}` : ''}${towers.length ? `; tower ${towers.map(x => `${x.design} (${x.receipt})`).join(', ')}` : ''}${cornices.length ? `; white cornice on ${cornices.map(x => x.design).join(', ')}` : ''}${entrances.length ? `; entrances ${entrances.map(e => `${e.pandId.slice(-6)} ${e.mode}`).join(', ')}` : ''}; recompiling`);
        k--; continue;
      }
    }
    if (k === 0 && windowsSettled && baseChanged && !baseWindowsSettled) {
      baseWindowsSettled = true;
      const sb = settleFaceWindows(fd, houseIntents(intent), run.windows, undefined, preWarOf);
      state.stages.windows = [...(state.stages.windows ?? []), ...sb.map(a => ({design: a.design, front: a.front, where: `${a.where} (after the souterrain)`, changes: a.changes, receipt: a.receipt, unsettled: a.unsettled}))];
      if (sb.some(a => Object.keys(a.changes).length)) {
        keepFamilies();
        intent = expandToIntent(fd);
        console.log(`${face}: window size settled again over the souterrain (${sb.filter(a => Object.keys(a.changes).length).map(a => `${a.design} (${Object.keys(a.changes).join(', ')})`).join(', ')}); recompiling`);
        k--; continue;
      }
    }
    if (k === 0 && windowsSettled && !splitSettled && splits.size) {
      splitSettled = true;
      const sa = settleFaceWindows(fd, houseIntents(intent), run.windows.filter(r => splits.has(r.pandId)), undefined, preWarOf);
      state.stages.windows = [...(state.stages.windows ?? []), ...sa.map(a => ({design: a.design, front: a.front, where: a.where, changes: a.changes, receipt: a.receipt, unsettled: a.unsettled}))];
      if (sa.some(a => Object.keys(a.changes).length)) {
        keepFamilies();
        intent = expandToIntent(fd);
        console.log(`${face}: window size settled on the measured front splits (${sa.filter(a => Object.keys(a.changes).length).map(a => `${a.design}#${a.front}`).join(', ')}); recompiling`);
        k--; continue;
      }
    }
    // Round C 2-3: the crowns settle on a render with the settled storeys and windows (the apex is read against it).
    if (k === 0 && windowsSettled && !crownsSettled) {
      crownsSettled = true;
      if ((await settleCrowns(run.dir, 'r0')).length) {
        keepFamilies();
        intent = expandToIntent(fd);
        console.log(`${face}: crowns settled from the strip; recompiling`);
        k--; continue;
      }
    }
    const col = run.colour;
    const [lo, hi] = SELF_CHECK.overDrawn;
    if (k === (o.patchRounds ?? 2)) break;
    if (col.pass || !Number.isFinite(col.median)) {
      // Per-plot wall patch (wallTowardPhoto): plots facade-compare reads off the photo get their own brick.
      // Round 6: a `dark` (black paint) plot is drawn neutral on purpose; the photo's olive cast is not its hue, so it is
      // never patched toward the photo (nassau-145-152 149/147A/150 read "too grey" against a golden-hour strip).
      const off = ff.plots.map((p, i) => ({p, w: run.walls[i]})).filter(x => x.w && !x.w.pass && x.p.family !== 'dark');
      if (!off.length) break;
      // Round 10: the photo wall white-balanced on the strip's white paint (colourPatch.ts whiteGains); the raw strip
      // carried its warm cast into the brick (honthorst-42-50 plots 3-5 drew salmon).
      gains ??= whiteGains(await readRaw(ff.strip.image), ff.pixelsPerMetre);
      for (const {p, w} of off) {
        w!.photo = balance(w!.photo, gains);
        const lp = fd.plots.find(x => x.pandId === p.pandId)!, d = fd.designs.find(x => x.id === lp.design)!;
        // A coursed wall (`bands: courses`) shows its band colour over much of the wall (bilder-236022-167243 plot 1
        // drew a dark brick front yellow): the band moves with the brick.
        if (d.design) {
          const pal = d.design.palette as any, coursed = (d.design.fronts?.[0] as any)?.bands === 'courses';
          if (pal?.brick) pal.brick = wallTowardPhoto(pal.brick, w!.photo, w!.model);
          if (coursed && pal?.band) pal.band = wallTowardPhoto(pal.band, w!.photo, w!.model);
          continue;
        }
        const base = lp.placement?.paletteOverrides?.brick ?? (d.type ? Object.values(d.type.palettes)[0]?.brick : undefined);
        if (!base) continue;
        lp.placement = {...(lp.placement ?? {}), paletteOverrides: {...(lp.placement?.paletteOverrides ?? {}), brick: wallTowardPhoto(base, w!.photo, w!.model), wallTint: 'measured'}} as any;
      }
      keepFamilies();
      intent = expandToIntent(fd);
      console.log(`${face}: wall patch toward the photo on plots ${off.map(x => number(x.p.pandId)).join(', ')}`);
      continue;
    }
    // Colour patch (round 9, colourPatch.ts): each design scaled by its own plots' strip-over-drawn ratio (a strip that
    // joins a sunlit and a shaded panorama no longer darkens the sunlit plots), then kept in family by hue only.
    const expOf = (pand: string) => run.exposure[ff.plots.findIndex(p => p.pandId === pand)];
    const ratios = designRatios(col.ratios, fd.plots.map(p => ({pandId: p.pandId, design: p.design})), pand => { const e = expOf(pand); return !!e && !exposureFlagged(e); }, STAGE_RULES.colourReadShare, undefined, (d, v) => console.log(`${face}: colour patch: ${d} strip reads x${v}, beyond the clamp; left as authored`));
    if ([...ratios.values()].every(v => v === 1)) { console.log(`${face}: colour patch skipped: no design reads on a well-exposed strip`); break; }
    for (const d of fd.designs) {
      const pal = d.type ? Object.values(d.type.palettes)[0] : d.design?.palette;
      if (pal?.brick) pal.brick = scaleLightness(pal.brick, ratios.get(d.id)!);
    }
    for (const p of fd.plots) if (p.placement?.paletteOverrides?.brick) p.placement.paletteOverrides.brick = scaleLightness(p.placement.paletteOverrides.brick, ratios.get(p.design)!);
    for (const [d, v] of ratios) if (v !== 1) patchedDesigns.add(d);
    gains ??= whiteGains(await readRaw(ff.strip.image), ff.pixelsPerMetre);
    patchChroma = designChroma(run.walls, ff.plots.map(p => ({pandId: p.pandId, design: fd.plots.find(x => x.pandId === p.pandId)?.design ?? ''})), pand => { const e = expOf(pand); return !!e && !exposureFlagged(e); }, gains);
    patchHue = designHue(run.walls, ff.plots.map(p => ({pandId: p.pandId, design: fd.plots.find(x => x.pandId === p.pandId)?.design ?? ''})), pand => { const e = expOf(pand); return !!e && !exposureFlagged(e); }, gains);
    keepFamilies();
    intent = expandToIntent(fd);
    console.log(`${face}: colour patch ${[...ratios].map(([d, r]) => `${d} x${r.toFixed(3)}`).join(', ')} (bar ${lo}-${hi})`);
  }
  // 5a. The author's revision passes (comparePatch.ts REVISE, face-kit lane 2026-12-01): the render beside the photo, one
  // call returns patches for structure and feel, the accepted ones are applied and the face recompiled; up to
  // `revisePasses` passes in all (the first is the authoring above), stopping on an empty patch list or the token reserve.
  const passes = o.revisePasses ?? REVISE.passes, revise: any[] = [];
  let stripRaw: Awaited<ReturnType<typeof readRaw>> | undefined;
  // Where the strip shows sky directly above the cornice (skyRoof.ts): the only plots the revise prompt asks a low roof on.
  const skyPlots = passes > 1 ? skyPlotsFromStrip(await readRaw(ff.strip.image), {plots: ff.plots.map(p => ({px: p.px, eavesM: rowEaves.has(p.pandId) ? rowLineOf(ff.plots) : p.eaves.useM})), ppm: ff.pixelsPerMetre}) : [];
  if (passes > 1) state.stages.skyOverCornice = skyPlots;
  for (let pass = 2; pass <= passes; pass++) {
    const prev = rounds.at(-1)!;
    const fits = compareRoundFits({spent: tokens(), cap: faceCapTokens(), lastRound: revise.filter(c => c.tokens).at(-1)?.tokens});
    if (!fits.ok) { revise.push({pass, stopped: 'reserve', why: fits.why}); break; }
    const cr = await compareRound(fd, {street: ff.street, strip: ff.strip.image, modelOrtho: prev.modelOrtho, overlay: prev.overlay, spans: ff.plots.map(p => p.px), outDir: path.join(prev.dir, 'revise'), round: pass, revise: {pass, of: passes, skyPlots, repairs: kitRepairs(prev.checks, p6 => { const i = ff.plots.findIndex(p => p.pandId.endsWith(p6)); return i < 0 ? null : i + 1; })}, focus: flaggedPlots(prev.checks, ff.plots.map(p => ({pandId: p.pandId, design: designOf.get(p.pandId) ?? ''})))},
      {model: o.authorModel, backend: o.authorBackend, ledgerFace});
    const applied = cr.outcomes.filter(x => x.applied).map(x => x.patch), refused = cr.outcomes.filter(x => !x.applied);
    revise.push({pass, tokens: cr.usage.total, error: cr.error, note: cr.answer?.note, applied, refused: refused.map(x => ({patch: x.patch, why: x.why}))});
    console.log(`${face} revise p${pass}: ${applied.length} applied, ${refused.length} refused${cr.error ? ` (${cr.error})` : ''}; ${cr.answer?.note ?? ''}`);
    if (!applied.length) break;
    const before = JSON.parse(JSON.stringify({designs: fd.designs, plots: fd.plots}));
    fd.designs = cr.fd.designs; fd.plots = cr.fd.plots;
    keepFamilies();
    intent = expandToIntent(fd);
    let run: SelfCheckRun | null = null;
    try { run = await selfCheck(ff, intent, designOf, `p${pass}`, rowEaves, splits); }
    catch (e) { revise.push({pass, compileError: (e as Error).message.split('\n')[0], rolledBack: applied.length}); }
    if (!run) { fd.designs = before.designs; fd.plots = before.plots; intent = expandToIntent(fd); break; }
    rounds.push(run);
    // Round 10 (reviseGuard.ts): a patch stays only where the plots it touched do not get worse on the measured
    // per-plot score (self-checks, silhouette, roof colour against the strip); the others are dropped and the rest
    // re-applied to the pre-revise designs (bree-151-195 round 9: d6's red roof grew, the self-checks did not move).
    {
      stripRaw ??= await readRaw(ff.strip.image);
      const scoresOf = async (r: SelfCheckRun): Promise<PlotScore[]> => {
        const m = await readRaw(r.modelOrtho), plots = ff.plots.map(p => ({pandId: p.pandId, design: fd.plots.find(x => x.pandId === p.pandId)?.design ?? ''})), fail = failingPerPlot(r.checks, plots);
        return ff.plots.map((p, i) => ({...plots[i], failing: fail[i], ...plotShape(stripRaw!, m, p.px, stripRaw!.height - (r.readings[i]?.stripEavesM ?? p.eaves.useM) * ff.pixelsPerMetre, ff.pixelsPerMetre)}));
      };
      const designAt = (n: number) => fd.plots[n - 1]?.design;
      const touched = [...new Set(applied.map((x: any) => x.design ?? (x.plot ? designAt(x.plot) : undefined)).filter(Boolean))] as string[];
      const g = judgeRevise(await scoresOf(prev), await scoresOf(run), touched);
      const rec = revise.at(-1);
      rec.guard = {kept: g.keep, worse: g.worse};
      if (g.worse.length) {
        const {kept, dropped} = guardPatches(applied, g.worse, designAt);
        rec.guard.dropped = dropped.map(x => ({patch: x.patch, why: x.why}));
        console.log(`${face} revise p${pass} guard: ${dropped.length} patch(es) dropped on ${g.worse.map(w => `${w.design} (${w.why})`).join(', ')}; ${kept.length} kept`);
        const re = applyPatches({...fd, designs: before.designs, plots: before.plots}, kept as any);
        fd.designs = re.fd.designs; fd.plots = re.fd.plots;
        rounds.pop();
        keepFamilies();
        intent = expandToIntent(fd);
        if (kept.length) {
          try { rounds.push(await selfCheck(ff, intent, designOf, `p${pass}g`, rowEaves, splits)); }
          catch (e) { rec.guard.compileError = (e as Error).message.split('\n')[0]; fd.designs = before.designs; fd.plots = before.plots; intent = expandToIntent(fd); break; }
        } else break;
      }
    }
    const run2 = rounds.at(-1)!;
    fd.authoring = {...(fd.authoring ?? {}), passes: pass} as any;
    // A plot the pass split into equal fronts (schuyt-18-34 plot 1, restage 2026-12-02) takes the split measured on the
    // strip (windowSize.ts fitFrontSplit), as an authored split does after r0, and is recompiled once.
    const droppedNow = new Set((revise.at(-1)?.guard?.dropped ?? []).map((d: any) => d.patch));
    const splitPands = new Set(applied.filter((x: any) => x.op === 'split' && !droppedNow.has(x)).map((x: any) => ff.plots[x.plot - 1]?.pandId).filter(Boolean));
    if (splitPands.size) {
      const unsplit = JSON.stringify(fd.designs);
      const ms = measureSplits(await readRaw(ff.strip.image), {face, strip: JSON.parse(fs.readFileSync(path.join(FACES, face, 'strip.json'), 'utf8')),
        fc: JSON.parse(fs.readFileSync(path.join(run2.dir, 'review', 'facade-compare.json'), 'utf8')), fd, intent});
      const fresh = ms.log.filter(l => splitPands.has(l.pand));
      if (fresh.length) state.stages.frontSplits = [...(state.stages.frontSplits ?? []), ...fresh.map(l => ({design: l.design, pand: l.pand, receipt: `revise p${pass}: ${l.receipt}`}))];
      for (const [k, v] of ms.measured) splits.set(k, v);
      if (fresh.some(l => l.split && !l.split.confirmed)) {
        keepFamilies();
        intent = expandToIntent(fd);
        console.log(`${face} revise p${pass}: front split measured on ${fresh.map(l => l.pand.slice(-6)).join(', ')}; recompiling`);
        try { rounds.push(await selfCheck(ff, intent, designOf, `p${pass}s`, rowEaves, splits)); }
        catch (e) { revise.push({pass, compileError: `after the measured split: ${(e as Error).message.split('\n')[0]}`}); fd.designs = JSON.parse(unsplit); intent = expandToIntent(fd); }
      }
    }
  }
  // Round 20 (bilder-52-58, David "windows are off here"): a plot the revise split into fronts was settled at r0 as part
  // of a shared design, whose reading cut its windows by the design's shares (unread storeys kept the kit's 0.5 default).
  // Its fronts are read once the split is measured: their windows settle on the last round (width, per-cell rhythm,
  // heights), and the face is recompiled once.
  if (revise.length && splits.size) {
    // The last round was read before its split was measured (a confirmed split does not recompile): read it again.
    const lastRun = rounds.at(-1)!, raw = await readRaw(ff.strip.image);
    const reread = frontReadings(raw, {spans: ff.plots.map(p => ({pandId: p.pandId, px: p.px})), ppm: ff.pixelsPerMetre, heightM: raw.height / ff.pixelsPerMetre,
      fc: JSON.parse(fs.readFileSync(path.join(lastRun.dir, 'review', 'facade-compare.json'), 'utf8')), intent, designOf: p => fd.plots[ff.plots.findIndex(x => x.pandId === p)]?.design ?? '?', measured: splits, preWar: p => isPreWar(ff.plots.find(x => x.pandId === p)?.builtYear)});
    const sa = settleFaceWindows(fd, houseIntents(intent), poolPlotStoreys(reread.filter(r => splits.has(r.pandId))), undefined, preWarOf);
    const moved = sa.filter(a => Object.keys(a.changes).length);
    if (moved.length) {
      const unsettledDesigns = JSON.stringify(fd.designs);
      state.stages.windows = [...(state.stages.windows ?? []), ...moved.map(a => ({design: a.design, front: a.front, where: `${a.where} (after the revise)`, changes: a.changes, receipt: a.receipt, unsettled: a.unsettled}))];
      keepFamilies();
      intent = expandToIntent(fd);
      console.log(`${face}: window size settled on the revised front splits (${moved.map(a => `${a.design}#${a.front}`).join(', ')}); recompiling`);
      try { rounds.push(await selfCheck(ff, intent, designOf, 'pw', rowEaves, splits)); }
      catch (e) { revise.push({pass: 'pw', compileError: `after the window settle: ${(e as Error).message.split('\n')[0]}`}); fd.designs = JSON.parse(unsettledDesigns); intent = expandToIntent(fd); }
    }
  }
  // Round C: a revise patch can restore the facts' storey count, re-author a crown's height or kind, or drop the
  // dormers; the storey rows and the crowns settle again on the last revised round, with one recompile (rolled back if it
  // fails), before the final window settle reads it.
  if (revise.length) {
    const lastDir = rounds.at(-1)!.dir, before = JSON.stringify(fd.designs), beforePlots = JSON.stringify(fd.plots);
    const sr = await settleStoreys(lastDir, 'after the revise');
    let cs: Awaited<ReturnType<typeof settleCrowns>> = [];
    if (sr.length) {
      keepFamilies();
      intent = expandToIntent(fd);
      try { rounds.push(await selfCheck(ff, intent, designOf, 'pst', rowEaves, splits)); }
      catch (e) { revise.push({pass: 'pst', compileError: `after the storey rows: ${(e as Error).message.split('\n')[0]}`}); fd.designs = JSON.parse(before); fd.plots = JSON.parse(beforePlots); intent = expandToIntent(fd); }
    }
    const crownsBefore = JSON.stringify(fd.designs), crownPlotsBefore = JSON.stringify(fd.plots);
    cs = await settleCrowns(rounds.at(-1)!.dir, 'after the revise');
    if (cs.length) {
      keepFamilies();
      intent = expandToIntent(fd);
      console.log(`${face}: crowns settled again after the revise; recompiling`);
      try { rounds.push(await selfCheck(ff, intent, designOf, 'pcr', rowEaves, splits)); }
      catch (e) { revise.push({pass: 'pcr', compileError: `after the crown settle: ${(e as Error).message.split('\n')[0]}`}); fd.designs = JSON.parse(crownsBefore); fd.plots = JSON.parse(crownPlotsBefore); intent = expandToIntent(fd); }
    }
  }
  // Round B item 3 (heights not landing on bast-18-30, mieris-24-30, hals-69-79, ruysdaelkade-61-71, heije-40-56): the
  // window size settled at r0 did not survive the revise passes, which rewrite storey heights and window fields (patches
  // set storeyHeights on mieris plot 1 and ruysdaelkade d3's windowHeights), so the final draw was never measured against
  // the strip. Every design front settles once more on the last round, with one recompile (rolled back if it fails).
  if (revise.length) {
    const lastRun = rounds.at(-1)!, unsettledDesigns = JSON.stringify(fd.designs), unsettledPlots = JSON.stringify(fd.plots);
    const sw = settleFaceWindows(fd, houseIntents(intent), poolPlotStoreys(lastRun.windows), undefined, preWarOf);
    printFallbacks(sw, 'after the revise');
    const moved = sw.filter(a => Object.keys(a.changes).length);
    if (moved.length) {
      state.stages.windows = [...(state.stages.windows ?? []), ...moved.map(a => ({design: a.design, front: a.front, where: `${a.where} (final, after the revise)`, changes: a.changes, receipt: a.receipt, unsettled: a.unsettled, fallback: a.fallback}))];
      keepFamilies();
      intent = expandToIntent(fd);
      console.log(`${face}: window size settled on the final draw (${moved.map(a => `${a.design}${a.front ? '#' + a.front : ''} (${Object.keys(a.changes).join(', ')})`).join(', ')}); recompiling`);
      try { rounds.push(await selfCheck(ff, intent, designOf, 'pwf', rowEaves, splits)); }
      catch (e) { revise.push({pass: 'pwf', compileError: `after the final window settle: ${(e as Error).message.split('\n')[0]}`}); fd.designs = JSON.parse(unsettledDesigns); fd.plots = JSON.parse(unsettledPlots); intent = expandToIntent(fd); }
    }
  }
  // Round A 8 (round 20b leftover): a revise patch can draw two gables on a party wall again (a crown variant, crownAt);
  // the crown halves settle again on the revised designs, with one recompile.
  // The ground run too: a revise patch that rewrites a plot's ground front or storey heights (the author's own ground)
  // broke the run settled at r0; it settles again on the last round's drawn storeys.
  if (revise.length) {
    const unhalved = JSON.stringify(fd.designs), unplaced = JSON.stringify(fd.plots), stripRaw = await readRaw(ff.strip.image);
    const lastDir = rounds.at(-1)!.dir;
    const gr = groundReads(stripRaw, {plots: ff.plots, ppm: ff.pixelsPerMetre, fc: JSON.parse(fs.readFileSync(path.join(lastDir, 'review', 'facade-compare.json'), 'utf8'))});
    const runsAgain = settleGroundRuns(fd, gr.plots, gr.reads, undefined, joinedGround());
    if (runsAgain.length) state.stages.groundRun = [...(state.stages.groundRun ?? []), ...runsAgain.map(x => ({...x, receipt: `after the revise: ${x.receipt}`}))];
    const again = settleCrownHalves(fd, crownTopReader(stripRaw, {plots: ff.plots, ppm: ff.pixelsPerMetre}));
    if (again.length) state.stages.crownHalves = [...(state.stages.crownHalves ?? []), ...again.map(x => ({...x, receipt: `after the revise: ${x.receipt}`}))];
    for (const x of again.filter(y => !y.drawn && !y.two)) schemaLimits.push({component: 'crownHalf', what: x.receipt});
    // Round B item 2: a revise patch that drew a roof or gable back over a plot whose roof the photo does not show.
    const beforeRoof = JSON.stringify([fd.designs, fd.plots]);
    settleFrontAnswers(fd, answerPlots(), {frameMeasured: new Set(fd.designs.map(d => d.id))});
    const roofAgain = JSON.stringify([fd.designs, fd.plots]) !== beforeRoof;
    if (roofAgain) console.log(`${face}: hidden roof settled again after the revise`);
    if (again.some(x => x.drawn) || runsAgain.some(g => g.moved.length || g.colour) || roofAgain) {
      intent = expandToIntent(fd);
      console.log(`${face}: ground run / crown halves settled after the revise; recompiling`);
      try { rounds.push(await selfCheck(ff, intent, designOf, 'ph', rowEaves, splits)); }
      catch (e) { revise.push({pass: 'ph', compileError: `after the ground run / crown halves: ${(e as Error).message.split('\n')[0]}`}); fd.designs = JSON.parse(unhalved); fd.plots = JSON.parse(unplaced); intent = expandToIntent(fd); }
    }
  }
  if (revise.length) state.stages.revise = revise;
  if (fd.authoring && (fd.authoring as any).passes > 1) {
    fd.authoring.note = `${fd.authoring.note ?? ''}; ${(fd.authoring as any).passes - 1} revision pass(es): render beside the photo, author patches (comparePatch.ts REVISE)`;
    intent = expandToIntent(fd);
    // The staged intent carries the pass count: the last round's intent file is rewritten with it.
    fs.writeFileSync(path.join(rounds.at(-1)!.dir, 'intent.json'), JSON.stringify(intent, null, 1) + '\n');
  }
  const last = rounds.at(-1)!;
  state.stages.selfCheck = rounds.map(r => ({dir: path.relative(process.cwd(), r.dir), checks: r.checks.map(c => ({id: c.id, pass: c.pass, detail: c.detail, ...(c.design ? {design: c.design} : {})})), triangles: r.report.triangles?.chunk, instancing: {groups: r.instancing.groups.map((g: any) => g.members.map((m: string) => number(m))), savedPercent: r.instancing.savedPercent}}));

  // 6. Judge.
  let judged: any = null;
  if (o.judge !== false) {
    if (tokens() >= faceCapTokens()) return stop('stopped:cap', 'cap reached before the judge');
    judged = await judgeFace({face, street: ff.street, strip: ff.strip.image, modelOrtho: last.modelOrtho, spans: ff.plots.map(p => p.px), outDir: last.dir}, {model: o.judgeModel, backend: o.judgeBackend, ledgerFace});
    state.stages.judge = {verdict: judged.verdict, tags: judged.tags, holds: judged.holds, note: judged.answer?.note, identicalPlots: judged.answer?.identicalPlots, plots: judged.answer?.plots, error: judged.error};
  }

  // 5b. Compare loop (round 3): only on a face the judge holds. Per round one call sees photo | render | overlay and the
  // designs and returns typed patches; the validator-accepted ones are applied and the face recompiled. At most
  // `compareRounds` rounds, stopping early on an empty patch; then the judge once more.
  let final = last;
  if (judged && judged.verdict === 'hold' && (o.compareRounds ?? 2) > 0) {
    const compare: any[] = [];
    let judgeNote = `plots ${judged.holds.join(', ')} held for ${judged.tags.join(', ')}${judged.answer?.note ? `: ${judged.answer.note}` : ''}`;
    for (let k = 1; k <= (o.compareRounds ?? 2); k++) {
      // Round 5 (tokenReserve.ts): a round starts only when it leaves the final judge its reserve.
      const fits = compareRoundFits({spent: tokens(), cap: faceCapTokens(), lastRound: compare.filter(c => c.tokens).at(-1)?.tokens});
      if (!fits.ok) { compare.push({round: k, stopped: 'reserve', why: fits.why}); console.log(`${face} compare r${k}: ${fits.why}`); break; }
      const cr = await compareRound(fd, {street: ff.street, strip: ff.strip.image, modelOrtho: final.modelOrtho, overlay: final.overlay, spans: ff.plots.map(p => p.px), outDir: path.join(final.dir, 'compare'), round: k, judge: judgeNote},
        {model: o.compareModel, backend: o.compareBackend, ledgerFace});
      const applied = cr.outcomes.filter(x => x.applied).map(x => x.patch), refused = cr.outcomes.filter(x => !x.applied);
      compare.push({round: k, tokens: cr.usage.total, error: cr.error, note: cr.answer?.note, applied, refused: refused.map(x => ({patch: x.patch, why: x.why}))});
      console.log(`${face} compare r${k}: ${applied.length} applied, ${refused.length} refused${cr.error ? ` (${cr.error})` : ''}; ${cr.answer?.note ?? ''}`);
      if (!applied.length) break;
      const before = JSON.parse(JSON.stringify({designs: fd.designs, plots: fd.plots}));
      fd.designs = cr.fd.designs; fd.plots = cr.fd.plots;
      keepFamilies();
      intent = expandToIntent(fd);
      // A patch the validator passed can still be refused by the compiler (schuyt-18-34: "Unsupported projecting balcony
      // platform"): the round's patches on that plot (and on its design) are rolled back and the rest recompiled, twice at most.
      let compiled: SelfCheckRun | null = null, kept = applied;
      for (let t = 0; t < 3 && !compiled; t++) {
        try { compiled = await selfCheck(ff, intent, designOf, `c${k}`, rowEaves); }
        catch (e) {
          const msg = (e as Error).message.split('\n')[0], m = /^(\d{16})/.exec(msg), bad = m ? number(m[1]) : 0;
          const badDesign = bad ? before.plots[bad - 1]?.design : undefined;
          const keep = kept.filter(p => !(p.op === 'split' ? p.plot === bad : (p.plot ?? null) === bad || (p.plot == null && p.design === badDesign)));
          compare.push({round: k, compileError: msg, rolledBack: kept.length - keep.length});
          if (!bad || keep.length === kept.length) break;
          kept = keep;
          const redo = applyPatches({...fd, designs: JSON.parse(JSON.stringify(before.designs)), plots: JSON.parse(JSON.stringify(before.plots))}, kept);
          fd.designs = redo.fd.designs; fd.plots = redo.fd.plots;
          keepFamilies();
          intent = expandToIntent(fd);
        }
      }
      if (!compiled) { fd.designs = before.designs; fd.plots = before.plots; intent = expandToIntent(fd); break; }
      final = compiled;
      rounds.push(final);
      judgeNote = `after compare round ${k}; the previous round changed ${applied.map(p => p.op === 'split' ? `split plot ${p.plot}` : `${p.plot ? `plot ${p.plot}` : p.design} ${p.field}`).join(', ')}`;
    }
    state.stages.compare = compare;
    if (final !== last) {
      state.stages.selfCheck = rounds.map(r => ({dir: path.relative(process.cwd(), r.dir), checks: r.checks.map(c => ({id: c.id, pass: c.pass, detail: c.detail, ...(c.design ? {design: c.design} : {})})), triangles: r.report.triangles?.chunk, instancing: {groups: r.instancing.groups.map((g: any) => g.members.map((m: string) => number(m))), savedPercent: r.instancing.savedPercent}}));
      state.stages.judgeBeforeCompare = state.stages.judge;
      if (judgeMayRun(tokens(), faceCapTokens())) {
        judged = await judgeFace({face, street: ff.street, strip: ff.strip.image, modelOrtho: final.modelOrtho, spans: ff.plots.map(p => p.px), outDir: final.dir}, {model: o.judgeModel, backend: o.judgeBackend, ledgerFace, stage: 'judge-after-compare'});
        state.stages.judge = {verdict: judged.verdict, tags: judged.tags, holds: judged.holds, note: judged.answer?.note, identicalPlots: judged.answer?.identicalPlots, plots: judged.answer?.plots, error: judged.error};
      } else state.stages.judge = {...state.stages.judge, note: `${state.stages.judge.note ?? ''} (before the compare loop; the cap left no tokens to judge again)`};
    }
  }
  const lastRun = final;

  // 7. Stage: copy the last round's outputs to the face's staging folder (never installs).
  for (const f of ['intent.json', 'chunk.glb', 'manifest-entry.json', 'report.json']) fs.copyFileSync(path.join(lastRun.dir, f), path.join(outDir, f));
  fs.rmSync(path.join(outDir, 'review'), {recursive: true, force: true});
  fs.cpSync(path.join(lastRun.dir, 'review'), path.join(outDir, 'review'), {recursive: true});
  state.designs = fd.designs.map(d => ({id: d.id, kind: d.type ? 'shared' : 'own', plots: fd.plots.filter(p => p.design === d.id).map(p => number(p.pandId))}));
  state.schemaLimits = schemaLimits;
  state.staged = {intent: path.relative(process.cwd(), path.join(outDir, 'intent.json')), manifestEntry: path.relative(process.cwd(), path.join(outDir, 'manifest-entry.json')), sheet: path.relative(process.cwd(), path.join(outDir, 'review', 'strip-sheet.png'))};
  // Recalibration: a second judge sample on the final render (rule 7), then stageVerdict decides.
  let verdict: StageVerdict | null = null;
  if (o.verdict !== 'legacy' && judged?.answer) {
    const samples = [judged.answer as JudgeAnswer];
    for (let k = 2; k <= STAGE_RULES.judgeSamples && judgeMayRun(tokens(), faceCapTokens()); k++) {
      const more = await judgeFace({face, street: ff.street, strip: ff.strip.image, modelOrtho: lastRun.modelOrtho, spans: ff.plots.map(p => p.px), outDir: lastRun.dir},
        {model: o.judgeModel, backend: o.judgeBackend, ledgerFace, stage: `judge-sample-${k}`, sample: k, images: judged.imageSet});
      if (more.answer) samples.push(more.answer);
    }
    const parapetPlots = houseIntents(intent).map((h, i) => isParapetFront((h.fronts?.[0] ?? {}) as Record<string, unknown>) ? i + 1 : 0).filter(n => n);
    verdict = stageVerdict({plots: ff.plots.map((p, i) => ({n: i + 1, pandId: p.pandId})), checks: lastRun.checks, judge: samples, exposure: lastRun.exposure, colourRatios: lastRun.colour.ratios, parapetPlots,
      eaves: lastRun.readings.map(r => ({pandId: r.pandId, stripM: r.stripEavesM, modelM: r.modelEavesM, bagM: ff.plots.find(p => p.pandId === r.pandId)?.eaves.bagM ?? null}))});
    state.stages.verdict = {rules: STAGE_RULES, verdict: verdict.verdict, holds: verdict.holds, samples: samples.length, perSample: verdict.misses.perSample, persistent: verdict.misses.persistent, share: verdict.misses.share,
      judgeSamples: samples.slice(1).map(a => ({verdict: a.verdict, plots: a.plots, identicalPlots: a.identicalPlots, note: a.note}))};
    state.repairList = verdict.repairs;
    // A parapet front's roofline miss is a kit gap, filed for the kit lane (coordinator ruling 2026-11-30).
    const gap = verdict.repairs.find(r => r.id === 'kit-gap');
    if (gap) state.schemaLimits = [...(state.schemaLimits ?? []), {component: PARAPET_KIT_GAP.component, what: `${PARAPET_KIT_GAP.what} (plots ${gap.plots!.join(', ')})`}];
  }
  // Round 3 item 4: opening-rows and colour on a strip the exposure check flags are unread, neither pass nor hold.
  const exp = exposureUnread({plots: ff.plots, checks: lastRun.checks, exposure: lastRun.exposure, colourRatios: lastRun.colour.ratios});
  if (exp.unread.length) state.stages.unread = exp.unread.map(c => ({id: c.id, ...(c.design ? {design: c.design} : {}), detail: c.detail}));
  const numericOk = exp.checks.filter(c => !RECAL_CHECKS.includes(c.id)).every(c => c.pass);
  state.tokensByStage = Object.fromEntries(readLedger().filter(r => r.face === ledgerFace && !r.cached).reduce((m, r) => m.set(r.stage, (m.get(r.stage) ?? 0) + r.usage.total), new Map<string, number>()));
  if (verdict) {
    if (verdict.verdict === 'stage') return stop('staged', `stage verdict: no named defect${verdict.repairs.length ? `; ${verdict.repairs.length} item(s) on the repair list` : ''}; manifest entry staged, not installed`);
    const why = verdict.holds.map(h => `${h.id} (rule ${h.rule}): ${h.what}`).join('; ');
    return stop(verdict.holds.every(h => h.id === 'judge') ? 'held:judge' : 'held:self-check', why);
  }
  if (judged && judged.verdict === 'hold') return stop('held:judge', `judge holds plots ${judged.holds.join(', ')}: ${judged.tags.join(', ')}${numericOk ? '' : '; self-check fails too'}`);
  if (!numericOk) return stop('held:self-check', exp.checks.filter(c => !c.pass).map(c => `${c.id}${c.design ? '/' + c.design : ''}: ${c.detail}`).join('; '));
  return stop('staged', `self-check and judge pass${exp.unread.length ? ` (unread on exposure: ${exp.unread.map(c => `${c.id}${c.design ? '/' + c.design : ''}`).join(', ')})` : ''}; manifest entry staged, not installed`);
}

if (process.argv[1]?.endsWith('lean/run-face.ts')) {
  const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
  const parseSpec = (s?: string): {model?: string; backend?: Backend} => !s ? {} : s.startsWith('ollama:') ? {backend: 'ollama', model: s.slice(7)} : {model: s};
  const shared = parseSpec(arg('model'));
  const a = parseSpec(arg('author-model')), j = parseSpec(arg('judge-model')), p = parseSpec(arg('partition-model')), r = parseSpec(arg('read-model')), c = parseSpec(arg('compare-model'));
  const face = arg('face');
  if (!face) throw Error('Use --face=<id>');
  await runFace(face, {
    authorModel: a.model ?? shared.model, authorBackend: a.backend ?? shared.backend,
    judgeModel: j.model ?? shared.model, judgeBackend: j.backend ?? shared.backend,
    partitionModel: p.model ?? shared.model, partitionBackend: p.backend ?? shared.backend,
    readModel: r.model ?? shared.model, readBackend: r.backend ?? shared.backend,
    compareModel: c.model ?? shared.model, compareBackend: c.backend ?? shared.backend,
    judge: !process.argv.includes('--no-judge'),
    patchRounds: arg('patch-rounds') ? +arg('patch-rounds')! : undefined, frontRead: !process.argv.includes('--no-front-read'), compareRounds: arg('compare-rounds') ? +arg('compare-rounds')! : undefined, retail: arg('retail') === 'allow' ? 'allow' : arg('retail') === 'hold' ? 'hold' : undefined, ledgerFace: arg('ledger-face'), anchor: arg('anchor'), revisePasses: arg('revise-passes') ? +arg('revise-passes')! : undefined, frontageProbe: !process.argv.includes('--no-frontage-probe'), verdict: arg('verdict') === 'legacy' ? 'legacy' : 'recal'});
}
