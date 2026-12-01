/**
 * Lean window-size round (David 2026-12-01: hals-69-79 "failing to understand the BIG windows", schuyt-18-34 "these big
 * windows also look a little small"): from a staged round of a face, read the strip's and the drawn windows
 * (lean/windowSize.ts), settle every design front's window fields with a receipt, recompile (self-check with the
 * window-size check), judge twice on the subscription and score the stage verdict. The front read is re-read from the
 * model-call cache only (a miss is refused, never re-asked).
 *
 *   node --import tsx scripts/block-face/lean/r6/windows.ts --face=<id> --from=<round dir> [--account=<ledger face>] [--no-judge]
 *
 * Writes artifacts/lean-faces/<face>/windows (the round, verdict.json) and artifacts/face-windows/<face>/ (the judge
 * overview, before-after-windows.jpg: strip | before | after).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {faceFacts} from '../facts.ts';
import {applyFrontRead, frontRead} from '../front-read.ts';
import {selfCheck} from '../selfCheck.ts';
import {judgeFace} from '../judge.ts';
import {frontReadings, measureSplits, readRaw} from '../windowSize.ts';
import {designsFromIntent, expandToIntent} from '../../../../src/canalRecall/blockFace/lean/designs.ts';
import {courseStoreysTowardPhoto} from '../../../../src/canalRecall/blockFace/lean/courseWall.ts';
import {settleBaysFromRead, settleFaceWindows, windowSizeCheck} from '../../../../src/canalRecall/blockFace/lean/windowSize.ts';
import {houseIntents, type BlockFaceIntent} from '../../../../src/canalRecall/blockFace/intent.ts';
import {isParapetFront} from '../../../../src/canalRecall/blockFace/lean/faceDefects.ts';
import {STAGE_RULES, stageVerdict} from '../../../../src/canalRecall/blockFace/lean/stageVerdict.ts';
import type {JudgeAnswer} from '../../../../src/canalRecall/blockFace/lean/judge.ts';
import {readLedger} from '../../../lib/modelCall.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const face = arg('face')!, from = arg('from')!, account = arg('account') ?? `${face}#fw`, round = arg('round') ?? 'windows';
const ledger0 = readLedger().length;
const ff = await faceFacts(face);
const fr = await frontRead(ff, {model: 'claude-sonnet-5-5', ledgerFace: account, faceCapTokens: 1});
if (fr.answer) await applyFrontRead(ff, fr.answer); else console.log(`${face}: front read not in the cache (${fr.error}); not re-asked, columns from the strip`);

const intent0 = JSON.parse(fs.readFileSync(path.join(from, 'intent.json'), 'utf8')) as BlockFaceIntent;
const fc0 = JSON.parse(fs.readFileSync(path.join(from, 'review', 'facade-compare.json'), 'utf8'));
const fd = designsFromIntent(intent0);
const designOf = new Map(fd.plots.map(p => [p.pandId, p.design] as const));
// The author's `eaves: row` is not in the intent (designsFromIntent cannot restore it): a plot the source round held to the
// row line read a strip eaves other than its own (helmers-79-97 156928: row 15.4 m, its own 13.9 m).
const srcReadings: {pandId: string; stripEavesM: number}[] = fs.existsSync(path.join(from, 'self-check.json')) ? JSON.parse(fs.readFileSync(path.join(from, 'self-check.json'), 'utf8')).readings ?? [] : [];
const rowEaves = new Set(srcReadings.filter(r => { const p = ff.plots.find(x => x.pandId === r.pandId); return p && Math.abs(r.stripEavesM - p.eaves.useM) > 0.05; }).map(r => r.pandId));
const raw = await readRaw(ff.strip.image);
const spans = ff.plots.map(p => ({pandId: p.pandId, px: p.px}));
const before = frontReadings(raw, {spans, ppm: ff.pixelsPerMetre, heightM: raw.height / ff.pixelsPerMetre, fc: fc0, intent: intent0, designOf: p => designOf.get(p) ?? '?'});
console.log(`${face} before: ${windowSizeCheck(before).map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.detail}`).join('\n  ')}`);
const applied = settleFaceWindows(fd, houseIntents(intent0), before);
for (const a of applied) console.log(`  ${a.design}#${a.front} -> ${a.where}: ${JSON.stringify(a.changes)}${a.unsettled.length ? ` | unsettled: ${a.unsettled.join('; ')}` : ''}\n    ${a.receipt}`);
// Own designs whose sure front read disagrees with the author's bays (the source round's opening-cols) take the read.
const srcChecks = fs.existsSync(path.join(from, 'self-check.json')) ? JSON.parse(fs.readFileSync(path.join(from, 'self-check.json'), 'utf8')).checks ?? [] : [];
const bays = settleBaysFromRead(fd, srcChecks);
for (const b of bays) console.log(`  ${b.design}: ${b.receipt}`);
const courses = courseStoreysTowardPhoto(fd, fc0.map((x: any) => x?.wallColour?.photo ?? null));
for (const c of courses) console.log(`  ${c.design}: ${c.receipt}`);
// Multi-front own designs: measure the front split (BAG chain vertices, strip wall gaps), recompile, then settle their
// fronts' windows on the measured split.
const splits = measureSplits(raw, {face, strip: JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8')), fc: fc0, fd, intent: intent0});
for (const l of splits.log) console.log(`  ${l.design}: ${l.receipt}`);
let intent = expandToIntent(fd);
intent.continuity = intent0.continuity;
const splitApplied: typeof applied = [];
if (splits.measured.size) {
  const mid = await selfCheck(ff, intent, designOf, `${round}-split`, rowEaves, splits.measured);
  const rs = mid.windows.filter(r => splits.measured.has(r.pandId));
  for (const r of rs) console.log(`  split ${r.pandId.slice(-6)}#${r.front} ${r.widthM} m: strip ${r.strip ? `runs ${JSON.stringify(r.strip.runsM)} w${r.strip.windowM} n${r.strip.count} h ${r.strip.storeys.map(x => x ? `${x.heightShare}/${x.headShare}` : '-').join(' ')}` : '-'} | drawn ${r.drawn ? `w${r.drawn.windowM} n${r.drawn.count} h ${r.drawn.storeys.map(x => x ? `${x.heightShare}/${x.headShare}` : '-').join(' ')}` : '-'}`);
  splitApplied.push(...settleFaceWindows(fd, houseIntents(intent), rs));
  for (const a of splitApplied) console.log(`  ${a.design}#${a.front} -> ${a.where}: ${JSON.stringify(a.changes)}${a.unsettled.length ? ` | unsettled: ${a.unsettled.join('; ')}` : ''}`);
  intent = expandToIntent(fd);
  intent.continuity = intent0.continuity;
}
applied.push(...splitApplied);
const run = await selfCheck(ff, intent, designOf, round, rowEaves, splits.measured);
console.log(`${face} ${round}: ${run.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}${c.design ? '/' + c.design : ''}`).join(' | ')}`);
for (const c of run.checks.filter(c => c.id === 'window-size')) console.log(`  ${c.pass ? 'ok  ' : 'FAIL'} ${c.detail}`);

// Judge twice on the new render, then the stage verdict.
const samples: JudgeAnswer[] = [];
let images: {path: string; what: string}[] | undefined;
if (!process.argv.includes('--no-judge')) for (let k = 1; k <= STAGE_RULES.judgeSamples; k++) {
  while (fs.existsSync('/tmp/canal-ride-hold')) { console.log('waiting: ride hold'); await new Promise(r => setTimeout(r, 30_000)); }
  const r = await judgeFace({face, street: ff.street, strip: ff.strip.image, modelOrtho: run.modelOrtho, spans: ff.plots.map(p => p.px), outDir: run.dir},
    {model: 'claude-sonnet-5-5', stage: k === 1 ? 'judge' : `judge-sample-${k}`, ledgerFace: account, sample: k, ...(images ? {images} : {})});
  images ??= r.imageSet;
  if (r.answer) samples.push(r.answer); else console.log(`${face} judge ${k}: ${r.error}`);
}
const parapetPlots = houseIntents(intent).map((h, i) => isParapetFront((h.fronts?.[0] ?? {}) as Record<string, unknown>) ? i + 1 : 0).filter(n => n);
const v = stageVerdict({plots: ff.plots.map((p, i) => ({n: i + 1, pandId: p.pandId})), checks: run.checks, judge: samples, exposure: run.exposure, colourRatios: run.colour.ratios, parapetPlots,
  eaves: run.readings.map(r => ({pandId: r.pandId, stripM: r.stripEavesM, modelM: r.modelEavesM, bagM: ff.plots.find(p => p.pandId === r.pandId)?.eaves.bagM ?? null}))});
const tokens = readLedger().slice(ledger0).filter(r => !r.cached).reduce((s, r) => s + r.usage.total, 0);
fs.writeFileSync(path.join(run.dir, 'verdict.json'), JSON.stringify({face, from, verdict: v.verdict, holds: v.holds, repairs: v.repairs, applied, bays, courses, splits: splits.log, judge: samples, tokens}, null, 1) + '\n');
console.log(`${face}: ${v.verdict}${v.holds.length ? ` holds: ${v.holds.map(h => `${h.id} [${h.rule}] ${h.what}`).join('; ')}` : ''}\n  repairs: ${v.repairs.map(h => `${h.id} [${h.rule}] ${h.what}`).join('; ') || '-'}\n  tokens ${tokens}`);

// Sheets: the judge overview, and strip | before | after at the strip's scale.
const out = path.join('artifacts/face-windows', face);
fs.mkdirSync(out, {recursive: true});
if (fs.existsSync(path.join(run.dir, 'judge-overview.jpg'))) fs.copyFileSync(path.join(run.dir, 'judge-overview.jpg'), path.join(out, 'judge-overview.jpg'));
const W = ff.strip.width, H = ff.strip.height, img = async (f: string) => sharp(f).resize(W, H, {fit: 'fill'}).removeAlpha().png().toBuffer();
const label = (t: string) => Buffer.from(`<svg width="${W}" height="32"><rect width="100%" height="32" fill="#1f2328"/><text x="8" y="23" font-size="20" font-family="Helvetica" fill="#fff">${t}</text></svg>`);
await sharp({create: {width: W, height: 3 * (H + 32), channels: 3, background: {r: 246, g: 247, b: 248}}}).composite([
  {input: label(`${face}: strip (photo)`), left: 0, top: 0}, {input: await img(ff.strip.image), left: 0, top: 32},
  {input: label(`before: ${from}`), left: 0, top: H + 32}, {input: await img(path.join(from, 'review', 'model-ortho.png')), left: 0, top: H + 64},
  {input: label('after: window size from the strip (windowShare / bayFill, windowHeights, headLines)'), left: 0, top: 2 * (H + 32)}, {input: await img(run.modelOrtho), left: 0, top: 2 * (H + 32) + 32},
]).jpeg({quality: 86}).toFile(path.join(out, 'before-after-windows.jpg'));
console.log(path.join(out, 'before-after-windows.jpg'));
