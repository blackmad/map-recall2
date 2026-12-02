/**
 * Lean recalibration (2026-11-30): score the revised stage rules (src/canalRecall/blockFace/lean/stageVerdict.ts) against
 * David's marks on the twelve round-6 pilot faces, from each face's staged run (lean.json + its last self-check round),
 * plus the known-bad early render ruysch-307-393-r1. Extra judge samples are drawn on the SAME judge images as the run's
 * final judge (sample k has its own cache entry, so a rerun re-reads them), for the flip rate and rule 7.
 *
 *   node --import tsx scripts/block-face/lean/r6/recalibrate.ts [--samples=3] [--faces=a,b] [--no-calls]
 * Writes artifacts/lean-faces/calibration/recal.json and prints the table, the threshold sensitivity and the flip rate.
 */
import fs from 'node:fs';
import path from 'node:path';
import {FACES, LEAN_OUT} from '../facts.ts';
import {defectChecks} from '../selfCheck.ts';
import {judgeFace} from '../judge.ts';
import {colourCheck, dormersOnRoofCheck, type CheckResult, type PlotReading} from '../../../../src/canalRecall/blockFace/lean/selfCheck.ts';
import {faceVerdict, type JudgeAnswer} from '../../../../src/canalRecall/blockFace/lean/judge.ts';
import {legacyVerdict, plotMisses, STAGE_RULES, stageVerdict, type StageInput} from '../../../../src/canalRecall/blockFace/lean/stageVerdict.ts';
import {readLedger} from '../../../lib/modelCall.ts';
import {houseIntents} from '../../../../src/canalRecall/blockFace/intent.ts';
import {isParapetFront} from '../../../../src/canalRecall/blockFace/lean/faceDefects.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const SAMPLES = +(arg('samples') ?? 3), CALLS = !process.argv.includes('--no-calls');
const PILOT = JSON.parse(fs.readFileSync('review-data/lean-pilot/pilot.json', 'utf8'));
const MARKS = JSON.parse(fs.readFileSync('review-data/lean-pilot/marks.json', 'utf8')).faces;
const FACE_IDS: string[] = arg('faces')?.split(',') ?? [...PILOT.faces.map((f: any) => f.face), 'ruysch-307-393-r1'];
const readJson = (f: string) => JSON.parse(fs.readFileSync(f, 'utf8'));
const ledgerBefore = readLedger().length;

/** The judge images of a round dir, with the texts judgeImages gives them. */
const imagesOf = (dir: string) => fs.readdirSync(dir).filter(f => /^judge-(overview|plots-\d+-\d+)\.jpg$/.test(f))
  .sort((a, b) => (a === 'judge-overview.jpg' ? -1 : b === 'judge-overview.jpg' ? 1 : +a.split('-')[2] - +b.split('-')[2]))
  .map(f => ({path: path.resolve(dir, f), what: f === 'judge-overview.jpg' ? 'the whole face: the photo on top, the model below, same scale' : (([, a, b]) => `plots ${a}-${b}, each as photo | model side by side`)(/plots-(\d+)-(\d+)/.exec(f)!)}));

interface Row { face: string; mark: string | null; note: string; old: string; oldWhy: string; legacy: string; verdict: string; holds: string[]; repairs: string[]; shares: number[]; persistentShare: number; samples: JudgeAnswer[]; input: StageInput; dir: string }
const rows: Row[] = [];

for (const face of FACE_IDS) {
  const pilot = PILOT.faces.find((f: any) => f.face === face);
  const lean = fs.existsSync(path.join(FACES, face, 'lean.json')) ? readJson(path.join(FACES, face, 'lean.json')) : null;
  const strip = readJson(path.join(FACES, face, 'strip.json'));
  // ruysch-307-393-r1: the auto-placed install judged in calibration; its round is artifacts/lean-faces/ruysch-307-393-r1/lane.
  // --round=<face>:<dir name> scores another round of a face (hals-69-79:reline, the row-line fix).
  const override = (arg('round') ?? '').split(',').map(x => x.split(':')).find(([f]) => f === face)?.[1];
  const dir = override ? path.join(LEAN_OUT, face, override) : face === 'ruysch-307-393-r1' ? path.join(LEAN_OUT, face, 'lane') : lean?.stages?.selfCheck?.at(-1)?.dir;
  if (!dir || !fs.existsSync(path.join(dir, 'self-check.json'))) { console.log(`${face}: no self-check round (${lean?.status ?? 'no run'}: ${lean?.why ?? ''})`); rows.push({face, mark: MARKS[face]?.mark ?? null, note: MARKS[face]?.note ?? '', old: pilot?.status ?? lean?.status ?? '-', oldWhy: pilot?.why ?? '', legacy: '-', verdict: '-', holds: [lean?.why ?? 'no render'], repairs: [], shares: [], persistentShare: NaN, samples: [], input: null as any, dir: ''}); continue; }
  const sc = readJson(path.join(dir, 'self-check.json')), report = readJson(path.join(dir, 'report.json')), intent = readJson(path.join(dir, 'intent.json'));
  const readings: PlotReading[] = sc.readings;
  const plots = strip.spans.map((s: any, i: number) => ({pandId: s.pandId, px: s.px as [number, number], eavesM: readings[i]?.stripEavesM ?? lean?.stages?.facts?.plots?.[i]?.eaves?.useM ?? 12}));
  const strip0 = path.join('staging/block-face', face, 'strip.jpg');
  const d = await defectChecks({plots, pixelsPerMetre: strip.pixelsPerMetre, stripImage: strip0, stripWidth: strip.width, stripHeight: strip.height, modelOrtho: path.join(dir, 'review', 'model-ortho.png'), perPand: report.perPand, intent});
  const stored: CheckResult[] = sc.checks;
  const checks: CheckResult[] = [...stored.filter(c => !['strip-gaps', 'render-gaps', 'parapet-roof', 'roof-over-sky', 'roof-over-sky-near'].includes(c.id)), ...d.checks];
  if (!checks.some(c => c.id === 'dormers-on-roof')) checks.push(dormersOnRoofCheck(report.perPand ?? []));
  // Sample 1: the run's final judge answer; samples 2..SAMPLES drawn on the same images.
  const samples: JudgeAnswer[] = [];
  const j0 = lean?.stages?.judge;
  if (j0?.plots && face !== 'ruysch-307-393-r1' && !override) samples.push({plots: j0.plots, identicalPlots: j0.identicalPlots, verdict: j0.verdict, note: j0.note});
  // A round never judged (ruysch-307-393-r1's lane compile) gets its images from the first sample's call.
  let images: {path: string; what: string}[] | undefined = imagesOf(dir);
  if (!images.length) images = undefined;
  const disc = readJson(path.join(FACES, face, 'discovery.json'));
  for (let k = samples.length ? 2 : 1; k <= SAMPLES; k++) {
    if (!CALLS) break;
    while (fs.existsSync('/tmp/canal-ride-hold')) { console.log('waiting: ride hold'); await new Promise(r => setTimeout(r, 30_000)); }
    const r = await judgeFace({face, street: disc.street, strip: strip0, modelOrtho: path.join(dir, 'review', 'model-ortho.png'), spans: strip.spans.map((s: any) => s.px), outDir: dir},
      {model: 'claude-sonnet-5-5', stage: `recal-judge-${k}`, ledgerFace: `recal:${face}`, sample: k, images});
    images ??= r.imageSet;
    if (r.answer) samples.push(r.answer); else console.log(`${face} sample ${k}: ${r.error}`);
  }
  const bag = (i: number) => lean?.stages?.facts?.plots?.[i]?.eaves?.bagM ?? null;
  const input: StageInput = {plots: strip.spans.map((s: any, i: number) => ({n: i + 1, pandId: s.pandId})), checks, judge: samples.slice(0, STAGE_RULES.judgeSamples), exposure: d.exposure,
    colourRatios: colourCheck(readings).ratios, parapetPlots: houseIntents(intent).map((h: any, i: number) => isParapetFront(h.fronts?.[0] ?? {}) ? i + 1 : 0).filter((n: number) => n), eaves: readings.map((r, i) => ({pandId: r.pandId, stripM: r.stripEavesM, modelM: r.modelEavesM, bagM: bag(i)}))};
  const v = stageVerdict(input), legacy = legacyVerdict({checks: stored, judge: samples.slice(0, 1)});
  rows.push({face, mark: MARKS[face]?.mark ?? null, note: MARKS[face]?.note ?? '', old: pilot?.status ?? lean?.status ?? (face === 'ruysch-307-393-r1' ? 'calibration: expect hold' : '-'), oldWhy: pilot?.why ?? '',
    legacy: legacy.verdict, verdict: v.verdict, holds: v.holds.map(h => `${h.id} [${h.rule}]: ${h.what}`), repairs: v.repairs.map(h => `${h.id} [${h.rule}]: ${h.what}`),
    shares: samples.map(a => plotMisses([a], strip.spans.length).share), persistentShare: v.misses.share, samples, input, dir});
  console.log(`${face}: ${v.verdict} (legacy ${legacy.verdict}); samples ${samples.length}, structural shares ${rows.at(-1)!.shares.map(x => Math.round(x * 100)).join('/')} %`);
}

// Sensitivity of rule 2's threshold, and the flip rate (pairwise, over the samples of each face).
const at = (share: number) => rows.filter(r => r.input).map(r => ({face: r.face, verdict: stageVerdict(r.input, {...STAGE_RULES, plotMissHoldShare: share}).verdict}));
const sens = Object.fromEntries([0.4, 0.5, 0.6].map(s => [s, at(s)]));
const pairs = (r: Row) => { const out: [JudgeAnswer, JudgeAnswer][] = []; for (let a = 0; a < r.samples.length; a++) for (let b = a + 1; b < r.samples.length; b++) out.push([r.samples[a], r.samples[b]]); return out; };
let n = 0, oldFlips = 0, newFlips = 0, persFlips = 0, persN = 0;
for (const r of rows.filter(x => x.input && x.samples.length > 1)) {
  for (const [a, b] of pairs(r)) {
    n++;
    if (faceVerdict(a).verdict !== faceVerdict(b).verdict) oldFlips++;
    const one = (x: JudgeAnswer) => stageVerdict({...r.input, judge: [x]}, {...STAGE_RULES, persistSamples: 1}).holds.some(h => h.id === 'judge');
    if (one(a) !== one(b)) newFlips++;
  }
  // The two-sample rule: every pair of samples against every other pair sharing at most one sample.
  const s = r.samples, two = (p: JudgeAnswer[]) => stageVerdict({...r.input, judge: p}).holds.some(h => h.id === 'judge');
  if (s.length >= 3) for (const [p, q] of [[[s[0], s[1]], [s[0], s[2]]], [[s[0], s[1]], [s[1], s[2]]], [[s[0], s[2]], [s[1], s[2]]]] as JudgeAnswer[][][]) { persN++; if (two(p) !== two(q)) persFlips++; }
}

const out = {at: new Date().toISOString(), rules: STAGE_RULES, rows: rows.map(({input: _i, samples, ...r}) => ({...r, samples: samples.map(a => ({verdict: a.verdict, plots: a.plots.map(p => ({n: p.n, verdict: p.verdict, tags: p.tags})), identicalPlots: a.identicalPlots, note: a.note}))})),
  sensitivity: sens, flips: {pairs: n, oldRule: oldFlips, newRuleOneSample: newFlips, twoSamplePairs: persN, twoSampleRule: persFlips},
  tokens: readLedger().slice(ledgerBefore).filter(r => !r.cached).reduce((s, r) => s + r.usage.total, 0)};
fs.mkdirSync(path.join(LEAN_OUT, 'calibration'), {recursive: true});
fs.writeFileSync(path.join(LEAN_OUT, 'calibration', 'recal.json'), JSON.stringify(out, null, 1) + '\n');

console.log('\n| face | David | old | new | hold reason / repair list |\n|---|---|---|---|---|');
for (const r of rows) console.log(`| ${r.face} | ${r.mark ?? '(unmarked)'} | ${r.old} | ${r.verdict === 'stage' ? 'stage' : r.verdict === 'hold' ? 'HOLD' : r.verdict} | ${r.verdict === 'hold' ? r.holds.join('; ') : r.repairs.length ? `repairs: ${r.repairs.join('; ')}` : r.holds.join('; ') || '-'} |`);
console.log('\nrule 2 threshold sensitivity (verdict per face):');
for (const [s, v] of Object.entries(sens)) console.log(`  > ${s}: ${(v as any[]).map(x => `${x.face} ${x.verdict}`).join(', ')}`);
console.log(`\njudge flips: old rule ${oldFlips}/${n} sample pairs; new rule (one sample) ${newFlips}/${n}; two-sample rule ${persFlips}/${persN} pair-of-pairs`);
console.log(`tokens this run: ${out.tokens}`);
