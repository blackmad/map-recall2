/**
 * Restage a staged lean round on the current kit, intent unchanged (kit lanes: a compile gate fixed under a face that
 * the judge already passed). No author, no settle, no model call: the front read comes from the model-call cache only.
 *
 *   node --import tsx scripts/block-face/lean/r6/restage.ts --face=<id> --from=<staged round dir> [--round=kit]
 *        [--judge-from=<lean.json of the run that staged it>] (its judge samples, reused because the intent is unchanged)
 *        [--guard] drop guard balconies the strip shows on a sill (guardRails.ts) and recompile, before --windows
 *        [--windows] settle window size on this render (windowSize.ts) and recompile when it changes anything: the intent
 *        then differs from the staged one, so the judge samples are not reused ("not judged")
 *        [--dormer-tops] settle dormer tops on this render (dormerTop.ts, continuity.photoTops) and recompile when a plot's
 *        drawn dormers stand over the photo's roof top: the intent then changes, so the judge samples are not reused
 *        [--judge=<model>] when no samples are reused, judge this render once (one sample; stageVerdict rule 7 then
 *        needs that one sample) and score the verdict with it
 *        [--no-judge] decide as run-face.ts --no-judge does: every gating self-check, with opening-rows and colour unread
 *        on strips the exposure check flags (stageVerdict.exposureUnread); writes `numeric` beside the verdict
 *
 * Recompiles and self-checks the source round's intent.json byte for byte (round dir artifacts/lean-faces/<face>/<round>),
 * scores the stage verdict with the source run's judge samples, and writes verdict.json there.
 */
import fs from 'node:fs';
import path from 'node:path';
import {faceFacts, LEAN_OUT} from '../facts.ts';
import {applyFrontRead, frontRead} from '../front-read.ts';
import {selfCheck} from '../selfCheck.ts';
import {designsFromIntent, expandToIntent} from '../../../../src/canalRecall/blockFace/lean/designs.ts';
import {settleGuardRails} from '../../../../src/canalRecall/blockFace/lean/guardRails.ts';
import {settleDormerTops} from '../../../../src/canalRecall/blockFace/lean/dormerTop.ts';
import {readRaw} from '../windowSize.ts';
import {settleFaceWindows} from '../../../../src/canalRecall/blockFace/lean/windowSize.ts';
import {houseIntents, type BlockFaceIntent} from '../../../../src/canalRecall/blockFace/intent.ts';
import {isParapetFront, RECAL_CHECKS} from '../../../../src/canalRecall/blockFace/lean/faceDefects.ts';
import {exposureUnread, stageVerdict} from '../../../../src/canalRecall/blockFace/lean/stageVerdict.ts';
import {judgeFace} from '../judge.ts';
import {keepBetterJudged, RESCORE_ROUND} from '../never-worse.ts';
import {spawnSync} from 'node:child_process';
import {LAST_STAGED_DIR} from '../../../../src/canalRecall/blockFace/lean/neverWorse.ts';
import type {JudgeAnswer} from '../../../../src/canalRecall/blockFace/lean/judge.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const face = arg('face')!, from = arg('from')!, round = arg('round') ?? 'kit', judgeFrom = arg('judge-from');
if (!face || !from) throw Error('--face=<id> --from=<staged round dir>');

const ff = await faceFacts(face);
const fr = await frontRead(ff, {model: 'claude-sonnet-5-5', ledgerFace: `${face}#kit`, faceCapTokens: 1});
if (fr.answer) await applyFrontRead(ff, fr.answer); else console.log(`${face}: front read not in the cache (${fr.error}); not re-asked`);
let intent = JSON.parse(fs.readFileSync(path.join(from, 'intent.json'), 'utf8')) as BlockFaceIntent;
// The source round's strip eaves are the reference (as r6/souterrain.ts).
const src = fs.existsSync(path.join(from, 'self-check.json')) ? JSON.parse(fs.readFileSync(path.join(from, 'self-check.json'), 'utf8')) : {};
for (const r of (src.readings ?? []) as {pandId: string; stripEavesM: number}[]) { const p = ff.plots.find(x => x.pandId === r.pandId); if (p && Number.isFinite(r.stripEavesM)) p.eaves = {...p.eaves, useM: r.stripEavesM}; }
const fd = designsFromIntent(intent);
const designOf = new Map(fd.plots.map(p => [p.pandId, p.design] as const));
const line = (r: typeof run, name: string) => console.log(`${face} ${name}: ${r.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}${c.design ? '/' + c.design : ''}`).join(' | ')}`);
let run = await selfCheck(ff, intent, designOf, round);
line(run, round);
let changed = false;
const windows: {design: string; changes: Record<string, unknown>; receipt: string}[] = [];
// `--guard`: guard balconies the strip shows on a sill are dropped (guardRails.ts) and the face recompiled first.
if (process.argv.includes('--guard')) {
  const g = settleGuardRails(fd, run.windows);
  if (g.length) {
    changed = true;
    for (const a of g) { console.log(`  guard ${a.design}${a.front ? '#' + a.front : ''}: ${a.receipt}`); windows.push({design: `${a.design}${a.front ? '#' + a.front : ''}`, changes: {balconies: null}, receipt: a.receipt}); }
    const continuity = intent.continuity;
    intent = expandToIntent(fd);
    intent.continuity = continuity;
    intent.schemaLimits = [...(intent.schemaLimits ?? []), ...g.map(a => ({component: 'balconies', what: `read, not drawn: ${a.design}${a.front ? ' front ' + a.front : ''}: a low iron window guard across the sash at sill height on storeys ${a.storeys.join(',')} (the kit's balcony is a French window to the floor; strip sill ${a.sillShare} up the storey)`}))];
    run = await selfCheck(ff, intent, designOf, `${round}-g`);
    line(run, `${round}-g`);
  }
}
if (process.argv.includes('--windows')) {
  const applied = settleFaceWindows(fd, houseIntents(intent), run.windows), settled: typeof windows = [];
  for (const a of applied) if (Object.keys(a.changes).length) settled.push({design: `${a.design}${a.front ? '#' + a.front : ''}`, changes: a.changes, receipt: a.receipt});
  windows.push(...settled);
  if (settled.length) {
    changed = true;
    for (const w of settled) console.log(`  windows ${w.design}: ${w.receipt}`);
    const continuity = intent.continuity;
    intent = expandToIntent(fd);
    intent.continuity = continuity;
    run = await selfCheck(ff, intent, designOf, `${round}-ws`);
    line(run, `${round}-ws`);
  }
}
const dormerTops: {pand: string; receipt: string; unread?: true}[] = [];
if (process.argv.includes('--dormer-tops')) {
  dormerTops.push(...settleDormerTops(intent.continuity, {img: await readRaw(ff.strip.image), ppm: ff.pixelsPerMetre, plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px}))},
    JSON.parse(fs.readFileSync(path.join(run.dir, 'report.json'), 'utf8')).perPand ?? []));
  for (const d of dormerTops) console.log(`  dormer top ${d.pand}: ${d.receipt}`);
  if (dormerTops.some(d => !d.unread)) {
    changed = true;
    // Into `<round>-dt`: the newest judged* verdict is the one staged (never-worse.ts judgedDir).
    run = await selfCheck(ff, intent, designOf, `${round}-dt`);
    line(run, `${round}-dt`);
  }
}

const samples: JudgeAnswer[] = [];
if (judgeFrom && !changed) {
  const st = JSON.parse(fs.readFileSync(judgeFrom, 'utf8'));
  if (st.stages?.judge) samples.push(st.stages.judge, ...(st.stages.verdict?.judgeSamples ?? []));
}
const judgeModel = arg('judge'), reused = samples.length > 0;
if (judgeModel && !samples.length) {
  const j = await judgeFace({face, street: ff.street, strip: ff.strip.image, modelOrtho: run.modelOrtho, spans: ff.plots.map(p => p.px), outDir: run.dir}, {model: judgeModel, ledgerFace: `${face}#judge-${round}`, stage: 'judge'});
  if (j.answer) samples.push(j.answer as JudgeAnswer); else console.log(`${face}: judge failed (${j.error})`);
  console.log(`${face} judge: ${j.verdict} plots ${JSON.stringify(j.answer?.plots?.filter((p: any) => p.tags?.length).map((p: any) => `${p.n}:${p.tags.join('/')}`) ?? [])} tokens ${j.usage?.total ?? 0}${j.cached ? ' (cached)' : ''}`);
}
const parapetPlots = houseIntents(intent).map((h, i) => isParapetFront((h.fronts?.[0] ?? {}) as Record<string, unknown>) ? i + 1 : 0).filter(n => n);
const v = stageVerdict({plots: ff.plots.map((p, i) => ({n: i + 1, pandId: p.pandId})), checks: run.checks, judge: samples, exposure: run.exposure, colourRatios: run.colour.ratios, parapetPlots,
  eaves: run.readings.map(r => ({pandId: r.pandId, stripM: r.stripEavesM, modelM: r.modelEavesM, bagM: ff.plots.find(p => p.pandId === r.pandId)?.eaves.bagM ?? null}))});
const judgeNote = samples.length ? (!reused ? `1 judge sample (${judgeModel}) on this render` : `${samples.length} judge sample(s) of the staging run, reused (intent unchanged)`) : changed ? `not judged: the intent changed (${dormerTops.some(d => !d.unread) ? 'dormer tops' : 'windows'} settled)` : 'not judged';
const exp = exposureUnread({plots: ff.plots, checks: run.checks, exposure: run.exposure, colourRatios: run.colour.ratios});
const numeric = {verdict: exp.checks.filter(c => !RECAL_CHECKS.includes(c.id)).every(c => c.pass) ? 'stage' : 'hold',
  holds: exp.checks.filter(c => !c.pass && !RECAL_CHECKS.includes(c.id)).map(c => `${c.id}${c.design ? '/' + c.design : ''}: ${c.detail}`),
  unread: exp.unread.map(c => `${c.id}${c.design ? '/' + c.design : ''}: ${c.detail}`)};
fs.writeFileSync(path.join(run.dir, 'verdict.json'), JSON.stringify({face, from, verdict: v.verdict, holds: v.holds, repairs: v.repairs, judgeNote, windows, dormerTops, judge: samples, numeric}, null, 1) + '\n');
// Round 13 (never-worse.ts): a final restage that judges worse than the face's previous judged result keeps that one.
if (/^judged/.test(path.basename(run.dir)) && !process.argv.includes('--no-keep-previous')) {
  // Round 16: the previous draw is re-scored under the current code first (its intent and strip readings restaged into
  // RESCORE_ROUND, the judge on its render: a cache hit when the render did not move), so both verdicts use one set of gates.
  const snap = path.resolve(LEAN_OUT, LAST_STAGED_DIR, face), outDir = path.dirname(run.dir), rescoreDir = path.join(outDir, RESCORE_ROUND);
  let rescored: string | null = null;
  if (fs.existsSync(path.join(snap, 'judged', 'intent.json')) && !process.argv.includes('--no-rescore')) {
    fs.rmSync(rescoreDir, {recursive: true, force: true});
    const r = spawnSync(process.execPath, [...process.execArgv, process.argv[1], `--face=${face}`, `--from=${path.join(snap, 'judged')}`, `--round=${RESCORE_ROUND}`, '--no-keep-previous', ...(judgeModel ? [`--judge=${judgeModel}`] : []), ...(process.argv.includes('--no-judge') ? ['--no-judge'] : [])], {encoding: 'utf8', env: process.env});
    const last = (r.stdout ?? '').trim().split('\n').filter(l => l.startsWith(`${face}: `)).at(-1);
    if (r.status === 0 && fs.existsSync(path.join(rescoreDir, 'verdict.json'))) { rescored = rescoreDir; console.log(`${face}: previous draw re-scored under the current code: ${last?.slice(face.length + 2) ?? '?'}`); }
    else console.log(`${face}: previous draw could not be re-scored (exit ${r.status}: ${(r.stderr ?? '').trim().split('\n').at(-1)}); its stored verdict is compared`);
  }
  const k = keepBetterJudged(outDir, run.dir, snap, rescored);
  if (k.keep === 'prev') console.log(`${face}: kept the previous judged draw (${k.why}${k.rescored ? ', re-scored' : ''}); the new one is in rejected-draw/`);
  else console.log(`${face}: the new draw kept over the previous (${k.why}${k.rescored ? ', previous re-scored' : ''})`);
}
if (process.argv.includes('--no-judge')) console.log(`${face} (no judge): ${numeric.verdict}${numeric.holds.length ? `\n  holds: ${numeric.holds.join('; ')}` : ''}${numeric.unread.length ? `\n  unread: ${numeric.unread.join('; ')}` : ''}`);
console.log(`${face}: ${v.verdict} (${judgeNote})${v.holds.length ? `\n  holds: ${v.holds.map(h => `${h.id} [${h.rule}] ${h.what}`).join('; ')}` : ''}\n  repairs: ${v.repairs.map(h => `${h.id} [${h.rule}] ${h.what}`).join('; ') || '-'}`);
