/**
 * Lean face pipeline calibration: score each stage for each candidate model on held-out lane-authored faces (the answer
 * key: intent.authoring.author not starting with auto-place/review) and on the judge's pass/fail set.
 *
 *   node --import tsx scripts/block-face/lean/calibrate.ts --stage=partition [--faces=a,b]
 *   node --import tsx scripts/block-face/lean/calibrate.ts --stage=author --models=claude-haiku-5-5,claude-sonnet-5-5,claude-opus-5-5[,ollama:qwen3-vl:8b-instruct] [--faces=a,b]
 *   node --import tsx scripts/block-face/lean/calibrate.ts --stage=judge --models=...
 *   node --import tsx scripts/block-face/lean/calibrate.ts --report        (writes docs/reports/lean-faces-calibration-20261129.md)
 *
 * Results: artifacts/lean-faces/calibration/<stage>.json (one row per face x model). Model calls are labelled
 * `cal:<model>:<face>` in the ledger, so each calibration run has its own 150k cap and its tokens are measured.
 * The author stage writes designs with the LANE's grouping (so the fields compare design for design), then compiles the
 * candidate and the lane intent and compares openings (rows, columns per plot) and outline (mask IoU of the renders).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {houseIntents, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {authoredGroups, designsFromIntent, expandToIntent, type FaceDesigns, type LeanDesign, type LeanPlot} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import {groupingAgreement, type PartitionDesign} from '../../../src/canalRecall/blockFace/lean/partition.ts';
import {cheapestWithin, fieldAgreement, maskIoU, openingAgreement} from '../../../src/canalRecall/blockFace/lean/calibrate.ts';
import {ledgerSummary, readLedger, type Backend} from '../../lib/modelCall.ts';
import {faceFacts, FACES, LEAN_OUT} from './facts.ts';
import {partitionFace} from './partition.ts';
import {authorDesign, EXEMPLAR_FACES} from './author.ts';
import {selfCheck} from './selfCheck.ts';
import {judgeFace} from './judge.ts';
import {leanContinuity} from './run-face.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const OUT = path.join(LEAN_OUT, 'calibration');
/** Held-out lane-authored faces with an archived strip (none is an author exemplar). */
export const HELD_OUT = ['evertsen-52-66', 'kinker-31-49', 'kinker-49-63', 'kinker-56-84', 'luthuli-21-41-r1'];
/** The judge's calibration set: lane faces it must pass, auto-placed installs and review holds it must fail. */
export const JUDGE_SET: {face: string; expect: 'pass' | 'hold'; render?: 'archive'}[] = [
  {face: 'nassau-145-152', expect: 'pass'}, {face: 'schuyt-18-34', expect: 'pass', render: 'archive'}, {face: 'hooft-13-27', expect: 'pass', render: 'archive'},
  {face: 'ruysch-307-393-r1', expect: 'hold'}, {face: 'bloemgracht-121-197-r1', expect: 'hold'}, {face: 'bloem-3-25-r1', expect: 'hold'}, {face: 'egelantiersgracht-47-101-r1', expect: 'hold'},
];
const MODELS = (s?: string) => (s ?? 'claude-haiku-5-5,claude-sonnet-5-5,claude-opus-5-5').split(',').map(m => m.startsWith('ollama:') ? {backend: 'ollama' as Backend, model: m.slice(7)} : {backend: 'claude' as Backend, model: m});
const readIntent = (face: string): BlockFaceIntent => JSON.parse(fs.readFileSync(path.join(FACES, face, 'intent.json'), 'utf8'));
const save = (stage: string, rows: unknown[]) => { fs.mkdirSync(OUT, {recursive: true}); fs.writeFileSync(path.join(OUT, `${stage}.json`), JSON.stringify(rows, null, 1) + '\n'); };
const load = (stage: string): any[] => fs.existsSync(path.join(OUT, `${stage}.json`)) ? JSON.parse(fs.readFileSync(path.join(OUT, `${stage}.json`), 'utf8')) : [];
const upsert = (stage: string, row: any) => { const rows = load(stage).filter((r: any) => !(r.face === row.face && r.model === row.model)); rows.push(row); save(stage, rows); };

async function mask(png: string, W: number, H: number): Promise<Uint8Array> {
  const {data} = await sharp(png).resize(W, H, {fit: 'fill'}).removeAlpha().raw().toBuffer({resolveWithObject: true});
  const m = new Uint8Array(W * H);
  for (let i = 0; i < W * H; i++) m[i] = Math.abs(data[i * 3] - 159) + Math.abs(data[i * 3 + 1] - 184) + Math.abs(data[i * 3 + 2] - 207) > 30 ? 1 : 0;
  return m;
}

async function partitionStage(faces: string[]) {
  for (const face of faces) {
    const key = authoredGroups(designsFromIntent(readIntent(face)));
    const ff = await faceFacts(face);
    const {partition, why} = await partitionFace(ff, {noModel: true});
    const code = groupingAgreement(partition.designs.map(d => d.plots), key);
    const row: any = {face, model: 'code', plots: ff.plots.length, keyDesigns: key.length, designs: partition.designs.length, unclear: why ?? '', ...code};
    // The whole-face model regrouping, per candidate, only where the code is unclear.
    if (why) for (const {backend, model} of MODELS(arg('models'))) {
      const {partition: p} = await partitionFace(ff, {model, backend, ledgerFace: `cal:${model}:${face}`});
      upsert('partition', {face, model, plots: ff.plots.length, keyDesigns: key.length, designs: p.designs.length, unclear: why, ...groupingAgreement(p.designs.map(d => d.plots), key)});
    }
    upsert('partition', row);
    console.log(`${face}: code ${partition.designs.length} designs vs key ${key.length}; rand ${code.rand} recall ${code.recall} precision ${code.precision}; unclear: ${why ?? 'no'}`);
  }
}

async function authorStage(faces: string[]) {
  for (const face of faces) {
    if ((EXEMPLAR_FACES as readonly string[]).includes(face)) throw Error(`${face} is an author exemplar; not a held-out face`);
    const laneIntent = readIntent(face), lane = designsFromIntent(laneIntent);
    const ff = await faceFacts(face);
    const groups = authoredGroups(lane);
    const designOf = new Map(groups.flatMap((g, k) => g.map(p => [p, `d${k + 1}`] as const)));
    const laneRun = await selfCheck(ff, laneIntent, designOf, 'lane');
    const W = ff.strip.width, H = ff.strip.height, laneMask = await mask(laneRun.modelOrtho, W, H);
    for (const {backend, model} of MODELS(arg('models'))) {
      const tag = model.replace(/[^a-z0-9.-]+/gi, '_'), ledgerFace = `calA:${model}:${face}`;
      const designs: LeanDesign[] = [], plots: LeanPlot[] = [], calls: any[] = [], errors: string[] = [], firstErrors: string[] = [];
      for (const [k, g] of groups.entries()) {
        const d: PartitionDesign = {id: `d${k + 1}`, plots: g, crowns: [g], mirrored: []};
        const r = await authorDesign(ff, d, {backend, model, stage: 'cal-author', ledgerFace});
        calls.push(...r.calls.map(c => ({...c, design: d.id})));
        if (r.firstErrors?.length) firstErrors.push(...r.firstErrors.filter(e => !/^Invalid (block face|intent)/.test(e)).map(e => `${d.id}: ${e}`));
        if (!r.design) { errors.push(`${d.id}: ${r.errors.filter(e => !/^Invalid (block face|intent)/.test(e)).slice(0, 3).join('; ')}`); continue; }
        designs.push(r.design); plots.push(...r.plots!);
      }
      const tokens = calls.filter(c => !c.cached).reduce((s, c) => s + c.usage.total, 0);
      const row: any = {face, model, designs: groups.length, authored: designs.length, repairs: calls.filter(c => c.repair).length, tokens, calls: calls.length, errors, firstErrors};
      if (designs.length === groups.length) {
        const number = (id: string) => ff.plots.findIndex(p => p.pandId === id);
        plots.sort((a, b) => number(a.pandId) - number(b.pandId));
        const fd: FaceDesigns = {face, street: ff.street, designs, plots, sources: laneIntent.sources, continuity: leanContinuity(ff, {designs: groups.map((g, k) => ({id: `d${k + 1}`, plots: g, crowns: [g], mirrored: []})), unclear: [], scores: [], method: 'code'})};
        const intent = expandToIntent(fd);
        const fields = fieldAgreement(houseIntents(intent), houseIntents(laneIntent));
        try {
          const run = await selfCheck(ff, intent, designOf, `cal-${tag}`);
          const open = openingAgreement(run.readings.map(r => r.modelUpper), laneRun.readings.map(r => r.modelUpper));
          const iou = maskIoU(await mask(run.modelOrtho, W, H), laneMask);
          Object.assign(row, {fields: fields.overall, byField: fields.byField, misses: fields.misses.slice(0, 30), openingsRows: open.rows, openingsCols: open.cols, outlineIoU: iou, selfCheck: run.checks.filter(c => !c.pass).map(c => c.id)});
        } catch (e) { Object.assign(row, {fields: fields.overall, byField: fields.byField, compileError: (e as Error).message.slice(0, 300)}); }
      }
      upsert('author', row);
      console.log(`${face} ${model}: ${row.authored}/${row.designs} designs, fields ${row.fields}, openings ${row.openingsRows}/${row.openingsCols}, IoU ${row.outlineIoU}, ${tokens} tokens, repairs ${row.repairs}${errors.length ? ' ERR ' + errors.join(' | ') : ''}`);
    }
  }
}

async function judgeStage() {
  for (const j of JUDGE_SET.filter(x => !arg('faces') || arg('faces')!.split(',').includes(x.face))) {
    const disc = JSON.parse(fs.readFileSync(path.join(FACES, j.face, 'discovery.json'), 'utf8')), strip = JSON.parse(fs.readFileSync(path.join(FACES, j.face, 'strip.json'), 'utf8'));
    let stripImg: string, ortho: string;
    if (j.render === 'archive') {
      const a = path.join(process.env.HOME!, 'Code/map-recall2-archive/liked-faces-20261122', j.face);
      stripImg = path.join(a, 'strip.jpg'); ortho = path.join(a, 'review', 'model-ortho.png');
    } else {
      const ff = await faceFacts(j.face);
      const run = await selfCheck(ff, readIntent(j.face), new Map(), 'lane');
      stripImg = ff.strip.image; ortho = run.modelOrtho;
    }
    for (const {backend, model} of MODELS(arg('models'))) {
      const r = await judgeFace({face: j.face, street: disc.street, strip: stripImg, modelOrtho: ortho, spans: strip.spans.map((s: any) => s.px), outDir: path.join(OUT, 'judge', j.face)},
        {backend, model, stage: 'cal-judge', ledgerFace: `cal:${model}:${j.face}`});
      upsert('judge', {face: j.face, model, expect: j.expect, verdict: r.verdict, correct: r.verdict === j.expect, tags: r.tags, holds: r.holds, note: r.answer?.note, identical: r.answer?.identicalPlots, error: r.error, tokens: r.cached ? 0 : r.usage.total});
      console.log(`${j.face} ${model}: ${r.verdict} (expect ${j.expect}) ${r.tags.join(',')} ${r.usage.total} tokens ${r.error ?? ''}`);
    }
  }
}

/** Hand-written findings for the report (kept with the generator so a re-run does not lose them). */
const NOTES = fs.existsSync('scripts/block-face/lean/calibration-notes.md') ? ['## Notes', '', ...fs.readFileSync('scripts/block-face/lean/calibration-notes.md', 'utf8').trim().split('\n'), ''] : [];

function report() {
  const part = load('partition'), auth = load('author'), judge = load('judge');
  const models = [...new Set([...auth, ...judge].map(r => r.model))];
  const mean = (v: number[]) => v.length ? +(v.reduce((s, x) => s + x, 0) / v.length).toFixed(3) : NaN;
  // Author tokens per design from the ledger (re-scoring replays cached calls at 0): first calls plus repairs over first calls.
  const ledAll = ledgerSummary(readLedger());
  const perDesign = (m: string) => { const f = ledAll.find(x => x.stage === 'cal-author' && x.model.endsWith(m)), r = ledAll.find(x => x.stage === 'cal-author-repair' && x.model.endsWith(m));
    return f && f.calls - f.cached ? Math.round((f.tokens + (r?.tokens ?? 0)) / (f.calls - f.cached)) : NaN; };
  const authBy = models.map(m => { const r = auth.filter(x => x.model === m); const ok = r.filter(x => Number.isFinite(x.fields));
    return {model: m, faces: r.length, complete: r.filter(x => x.authored === x.designs).length, fields: mean(ok.map(x => x.fields)), rows: mean(ok.filter(x => x.openingsRows !== undefined).map(x => x.openingsRows)), cols: mean(ok.filter(x => x.openingsCols !== undefined).map(x => x.openingsCols)), iou: mean(ok.filter(x => x.outlineIoU !== undefined).map(x => x.outlineIoU)), repairs: r.reduce((s, x) => s + x.repairs, 0), tokensPerDesign: perDesign(m)}; }).filter(x => x.faces);
  const judgeBy = models.map(m => { const r = judge.filter(x => x.model === m); return {model: m, faces: r.length, correct: r.filter(x => x.correct).length, tokens: Math.round(mean(r.filter(x => x.tokens).map(x => x.tokens)))}; }).filter(x => x.faces);
  // Author score: mean of fields, openings and outline over the designs it completed, times its completion rate (a
  // design the validator still refuses after the repair and the code settlement cannot be staged).
  const authorScore = (a: typeof authBy[number]) => +(((a.fields + a.rows + a.cols + a.iou) / 4) * (a.complete / a.faces)).toFixed(3);
  const authorPick = cheapestWithin(authBy.map(a => ({model: a.model, score: authorScore(a)})), 'best', 0.05);
  const judgePick = cheapestWithin(judgeBy.map(j => ({model: j.model, score: j.correct / j.faces})), 'best', 0);
  const partModels = [...new Set(part.filter(p => p.model !== 'code').map(p => p.model as string))];
  const partFaces = [...new Set(part.filter(p => p.model !== 'code').map(p => p.face as string))].filter(f => partModels.every(m => part.some(p => p.face === f && p.model === m)));
  const partBy = ['code', ...partModels].map(m => ({model: m, score: mean(partFaces.map(f => part.find(p => p.face === f && p.model === m)?.rand).filter((x): x is number => Number.isFinite(x)))}));
  const partPick = cheapestWithin(partBy.filter(p => p.model !== 'code'), 'best', 0.05);
  const led = ledgerSummary(readLedger());
  const lines = [
    '# Lean face pipeline: calibration (2026-11-29)', '',
    'Lane `lane/p1-lean-faces-20261129`. Generated by `scripts/block-face/lean/calibrate.ts --report` from `artifacts/lean-faces/calibration/*.json` and the model-call ledger. Every model call ran through `scripts/lib/modelCall.ts` (claude -p on the subscription; ollama locally); no API key.', '',
    '## Per-stage model choice', '',
    '| Stage | Uses | Candidates scored | Pick (cheapest, by price tier haiku < sonnet < opus, within tolerance of the best observed) |', '|---|---|---|---|',
    `| 1 Seed | code (measureFace, wallFit, strip structure, register, uses) | - | code |`,
    `| 2 Partition | code (body/crown image correlation + eaves/width/year); model only for unclear design pairs | code${part.some(p => p.model !== 'code') ? ', ' + [...new Set(part.filter(p => p.model !== 'code').map(p => p.model))].join(', ') : ''} | ${partPick ?? '-'} for the one regroup call (mean Rand on faces every model saw: ${partBy.map(p => `${p.model.replace('claude-', '').replace('-5-5', '')} ${p.score}`).join(', ')}) |`,
    `| 3 Design | one call per design (+1 repair) | ${authBy.map(a => a.model).join(', ')} | ${authorPick ?? '-'} (score = quality x completion: ${authBy.map(a => `${a.model.replace('claude-', '').replace('-5-5', '')} ${authorScore(a)}`).join(', ')}) |`,
    `| 4 Expand | code (designs.ts expandToIntent) | - | code |`,
    `| 5 Self-check | code (compile, review, numeric gates, colour patch) | - | code |`,
    `| 6 Judge | one call per face | ${judgeBy.map(j => j.model).join(', ')} | ${judgePick ?? '-'} (correct of 7: ${judgeBy.map(j => `${j.model.replace('claude-', '').replace('-5-5', '')} ${j.correct}`).join(', ')}) |`, '', ...NOTES,
    '## Partition (code) against the lanes\' grouping', '',
    '| Face | Plots | Lane designs | Code designs | Unclear pairs | Rand | Recall | Precision | Model |', '|---|---|---|---|---|---|---|---|---|',
    ...part.map(p => `| ${p.face} | ${p.plots} | ${p.keyDesigns} | ${p.designs} | ${p.unclear} | ${p.rand} | ${p.recall} | ${p.precision} | ${p.model} |`), '',
    '## Design (author) against the lanes\' designs', '',
    'Fields = share of 14 read fields equal on the resolved street front (storeys, upper axes, gable, cornice, window kind, basement, door, balconies, dormers, bay windows, head kind, bands, roof covering, wall material), plot by plot. Openings = share of plots whose compiled render has the lane render\'s number of upper window storeys / median columns. IoU = outline overlap of the two orthographic renders.', '',
    '| Model | Faces | Complete | Fields | Openings rows | Openings cols | Outline IoU | Repairs | Tokens per design |', '|---|---|---|---|---|---|---|---|---|',
    ...authBy.map(a => `| ${a.model} | ${a.faces} | ${a.complete} | ${a.fields} | ${a.rows} | ${a.cols} | ${a.iou} | ${a.repairs} | ${a.tokensPerDesign} |`), '',
    '| Face | Model | Designs | Fields | Rows | Cols | IoU | Tokens | Errors |', '|---|---|---|---|---|---|---|---|---|',
    ...auth.map(a => `| ${a.face} | ${a.model} | ${a.authored}/${a.designs} | ${a.fields ?? '-'} | ${a.openingsRows ?? '-'} | ${a.openingsCols ?? '-'} | ${a.outlineIoU ?? '-'} | ${a.tokens} | ${(a.errors ?? []).join('; ').slice(0, 120) || (a.compileError ?? '').slice(0, 120)} |`), '',
    '## Judge', '',
    '| Model | Faces | Correct | Tokens per call |', '|---|---|---|---|', ...judgeBy.map(j => `| ${j.model} | ${j.faces} | ${j.correct} | ${j.tokens} |`), '',
    '| Face | Expect | ' + judgeBy.map(j => j.model).join(' | ') + ' |', '|---|---|' + judgeBy.map(() => '---|').join(''),
    ...JUDGE_SET.map(s => `| ${s.face} | ${s.expect} | ${judgeBy.map(j => { const r = judge.find(x => x.face === s.face && x.model === j.model); return r ? `${r.verdict}${r.correct ? '' : ' (WRONG)'}${r.tags?.length ? ' ' + r.tags.join(',') : ''}` : '-'; }).join(' | ')} |`), '',
    '## Tokens per call (ledger, uncached calls)', '',
    '| Stage | Model | Calls | Cached | Failed | Tokens | Tokens per uncached call |', '|---|---|---|---|---|---|---|',
    ...led.map(s => `| ${s.stage} | ${s.model} | ${s.calls} | ${s.cached} | ${s.failed} | ${s.tokens} | ${s.calls - s.cached ? Math.round(s.tokens / (s.calls - s.cached)) : '-'} |`), '',
    `Total uncached tokens in the ledger: ${led.reduce((s, x) => s + x.tokens, 0)}.`, '',
  ];
  fs.mkdirSync('docs/reports', {recursive: true});
  fs.writeFileSync('docs/reports/lean-faces-calibration-20261129.md', lines.join('\n') + '\n');
  console.log('wrote docs/reports/lean-faces-calibration-20261129.md');
}

if (process.argv[1]?.endsWith('lean/calibrate.ts')) {
  if (process.argv.includes('--report')) report();
  else {
    const stage = arg('stage'), faces = arg('faces')?.split(',') ?? HELD_OUT;
    if (stage === 'partition') await partitionStage(faces);
    else if (stage === 'author') await authorStage(faces);
    else if (stage === 'judge') await judgeStage();
    else throw Error('Use --stage=partition|author|judge or --report');
  }
}
