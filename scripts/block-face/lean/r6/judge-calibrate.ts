/**
 * Lean round 6: the tightened judge on its four reference renders. It must hold the round-5 staged nassau-145-152 (olive
 * fronts, tan white detail, a window row missing under the frieze) and pass the three lane faces David liked.
 *
 *   node --import tsx scripts/block-face/lean/r6/judge-calibrate.ts [--model=claude-opus-5-5] [--staged=<dir with review/model-ortho.png>] [--only=a,b]
 * Writes artifacts/lean-faces/calibration/judge-r6.json (one row per reference).
 */
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import {faceFacts, FACES, LEAN_OUT} from '../facts.ts';
import {selfCheck} from '../selfCheck.ts';
import {judgeFace} from '../judge.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const model = arg('model') ?? 'claude-opus-5-5';
const ARCHIVE = path.join(os.homedir(), 'Code/map-recall2-archive/liked-faces-20261122');
const staged = arg('staged') ?? path.join(os.homedir(), 'Code/map-recall2-worktrees/p1-lean-faces-r3-20261129/artifacts/lean-faces/nassau-145-152');
const REFS = [
  {id: 'nassau-lean-r5-staged', face: 'nassau-145-152', expect: 'hold', ortho: path.join(staged, 'review/model-ortho.png'), strip: null as string | null},
  {id: 'nassau-lane', face: 'nassau-145-152', expect: 'pass', ortho: 'lane', strip: null},
  {id: 'schuyt-lane', face: 'schuyt-18-34', expect: 'pass', ortho: path.join(ARCHIVE, 'schuyt-18-34/review/model-ortho.png'), strip: path.join(ARCHIVE, 'schuyt-18-34/strip.jpg')},
  {id: 'hooft-lane', face: 'hooft-13-27', expect: 'pass', ortho: path.join(ARCHIVE, 'hooft-13-27/review/model-ortho.png'), strip: path.join(ARCHIVE, 'hooft-13-27/strip.jpg')},
];
const out = path.join(LEAN_OUT, 'calibration', 'judge-r6.json');
const rows: any[] = fs.existsSync(out) ? JSON.parse(fs.readFileSync(out, 'utf8')) : [];
for (const r of REFS.filter(x => !arg('only') || arg('only')!.split(',').includes(x.id))) {
  const disc = JSON.parse(fs.readFileSync(path.join(FACES, r.face, 'discovery.json'), 'utf8')), strip = JSON.parse(fs.readFileSync(path.join(FACES, r.face, 'strip.json'), 'utf8'));
  let ortho = r.ortho, stripImg = r.strip;
  if (ortho === 'lane' || !stripImg) {
    const ff = await faceFacts(r.face);
    stripImg ??= ff.strip.image;
    if (ortho === 'lane') ortho = (await selfCheck(ff, JSON.parse(fs.readFileSync(path.join(FACES, r.face, 'intent.json'), 'utf8')), new Map(), 'lane')).modelOrtho;
  }
  const j = await judgeFace({face: r.face, street: disc.street, strip: stripImg!, modelOrtho: ortho, spans: strip.spans.map((s: any) => s.px), outDir: path.join(LEAN_OUT, 'calibration', 'judge-r6', r.id)},
    {model, stage: 'cal-judge-r6', ledgerFace: `cal-r6:${model}:${r.id}`});
  const row = {id: r.id, face: r.face, model, expect: r.expect, verdict: j.verdict, correct: j.verdict === r.expect, holds: j.holds, tags: j.tags, plots: j.answer?.plots, note: j.answer?.note, error: j.error, tokens: j.cached ? 0 : j.usage.total};
  const i = rows.findIndex(x => x.id === r.id && x.model === model); if (i >= 0) rows[i] = row; else rows.push(row);
  fs.mkdirSync(path.dirname(out), {recursive: true}); fs.writeFileSync(out, JSON.stringify(rows, null, 1) + '\n');
  console.log(`${r.id}: ${j.verdict} (expect ${r.expect}) holds ${j.holds.join(',')} ${j.tags.join(',')} ${j.usage.total} tokens | ${j.answer?.note ?? j.error}`);
}
