/**
 * Lean souterrain round (David 2026-12-01 on koninginneweg-5-13: souterrain and stoop missing, doors at the street): from
 * a staged round of a face, read the window rows from the strip foot (lean/openingRows.ts), settle the souterrain, the
 * raised ground floor and the stoop per design with a receipt (lean/souterrain.ts), recompile and self-check (now with the
 * `souterrain` check), and score the stage verdict. No author call. The front read comes from the model-call cache only.
 *
 *   node --import tsx scripts/block-face/lean/r6/souterrain.ts --face=<id> --from=<round dir> [--account=<ledger face>]
 *        [--judge] (two fresh judge samples on the subscription) | default: the source round's judge samples (verdict.json),
 *        reused only when the intent did not change; a changed face without --judge is reported "not judged"
 *        [--wall-patch] one round of the per-plot wall patch toward the photo (run-face.ts's, for plots facade-compare reads off)
 *        [--windows] settle window size on the first render and recompile (run-face's round r0w; for a source round that
 *        predates windowSize.ts)
 *        [--wall-relative] a design's wall moved to stand to its neighbours as in the strip (wallRelative.ts; the cast cancels)
 *        [--round=souterrain] [--before=<round dir for the before pane>] [--sheet-suffix=-v2]
 * The roof over a plain cornice is settled from the strip and the front read's note (skyRoof.ts) on every run;
 *        on the strip's sky band (no roof 0.6-2.2 m over every plot's eaves; none of the 8 first-batch faces' plain cornice
 *        designs qualifies), or [--sky-roof=note] only where the front read's note names a flat roof;
 *        the white cornice the front read names (cornice.ts), and on a face with a souterrain the foot read's entrances
 *        and bases (foot-read.ts, entrance.ts)
 *
 * Writes artifacts/lean-faces/<face>/<round> (the round, verdict.json) and artifacts/souterrain-stoop/<face>/
 * (judge-overview.jpg, before-after.jpg: strip | before | after, and before-after-foot.jpg: the lower 6 m enlarged).
 */
import fs from 'node:fs';
import path from 'node:path';
import sharp from 'sharp';
import {faceFacts} from '../facts.ts';
import {applyFrontRead, frontRead} from '../front-read.ts';
import {selfCheck} from '../selfCheck.ts';
import {judgeFace, judgeImages} from '../judge.ts';
import {readRaw} from '../windowSize.ts';
import {settleFromRound, skyRoofFromStrip} from '../openingRows.ts';
import {relativeWalls, scaleBrick} from '../../../../src/canalRecall/blockFace/lean/wallRelative.ts';
import {settleEntrances} from '../../../../src/canalRecall/blockFace/lean/entrance.ts';
import {whiteCornices} from '../../../../src/canalRecall/blockFace/lean/cornice.ts';
import {footRead} from '../foot-read.ts';
import {hasSouterrain} from '../openingRows.ts';
import {settleFaceWindows} from '../../../../src/canalRecall/blockFace/lean/windowSize.ts';
import {designsFromIntent, expandToIntent} from '../../../../src/canalRecall/blockFace/lean/designs.ts';
import {wallTowardPhoto} from '../../../../src/canalRecall/blockFace/lean/selfCheck.ts';
import {houseIntents, type BlockFaceIntent} from '../../../../src/canalRecall/blockFace/intent.ts';
import {isParapetFront} from '../../../../src/canalRecall/blockFace/lean/faceDefects.ts';
import {STAGE_RULES, stageVerdict} from '../../../../src/canalRecall/blockFace/lean/stageVerdict.ts';
import type {JudgeAnswer} from '../../../../src/canalRecall/blockFace/lean/judge.ts';
import {readLedger} from '../../../lib/modelCall.ts';

const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const face = arg('face')!, from = arg('from')!, before = arg('before') ?? from, suffix = arg('sheet-suffix') ?? '', account = arg('account') ?? `${face}#st`, round = arg('round') ?? 'souterrain';
const ledger0 = readLedger().length;
const ff = await faceFacts(face);
const fr = await frontRead(ff, {model: 'claude-sonnet-5-5', ledgerFace: account, faceCapTokens: 1});
if (fr.answer) await applyFrontRead(ff, fr.answer); else console.log(`${face}: front read not in the cache (${fr.error}); not re-asked`);

const intent0 = JSON.parse(fs.readFileSync(path.join(from, 'intent.json'), 'utf8')) as BlockFaceIntent;
const fc0 = JSON.parse(fs.readFileSync(path.join(from, 'review', 'facade-compare.json'), 'utf8'));
const report0 = JSON.parse(fs.readFileSync(path.join(from, 'report.json'), 'utf8'));
const fd = designsFromIntent(intent0);
const designOf = new Map(fd.plots.map(p => [p.pandId, p.design] as const));
// The author's `eaves: row` (as r6/windows.ts): a plot the source round held to the row line read another strip eaves.
const srcCheck = fs.existsSync(path.join(from, 'self-check.json')) ? JSON.parse(fs.readFileSync(path.join(from, 'self-check.json'), 'utf8')) : {};
const srcReadings: {pandId: string; stripEavesM: number}[] = srcCheck.readings ?? [];
// The source round's strip eaves are the reference (helmers-79-97 165956: this checkout's facts read 14.1 m where the
// source read 14.0 m, so a 0.05 m tolerance put it on the 15.5 m row line and the eaves check newly held): each plot
// takes its source reading, and no plot is re-derived to the row line.
for (const r of srcReadings) { const p = ff.plots.find(x => x.pandId === r.pandId); if (p && Number.isFinite(r.stripEavesM)) p.eaves = {...p.eaves, useM: r.stripEavesM}; }
const rowEaves = new Set<string>();
const eavesOf = (p: string) => srcReadings.find(r => r.pandId === p)?.stripEavesM ?? ff.plots.find(x => x.pandId === p)!.eaves.useM;
const raw = await readRaw(ff.strip.image);
const {settled, rows} = settleFromRound(raw, {plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px, eavesM: eavesOf(p.pandId)})), ppm: ff.pixelsPerMetre, fd, fc: fc0, report: report0});
for (const p of rows.plots) console.log(`  ${p.pandId.slice(-6)} ${p.design}: ${p.rows ? `rows ${p.rows.rows.map(r => `${r.sillM}-${r.headM}`).join(' ')}; ${p.rows.vote}${p.rows.souterrain ? ` floor ${p.rows.souterrain.floorM}` : ` (${p.rows.why})`}` : 'unread'}`);
for (const d of rows.designs) console.log(`  ${d.design}: ${d.souterrain ? `souterrain floor ${d.souterrain.floorM} m` : d.souterrain === false ? 'no souterrain' : 'no consensus'} (${d.souterrainPlots}/${d.voters} voting, ${d.read} read)`);
for (const s of settled) console.log(`  ${s.design} ${s.mode}: ${s.receipt}`);
const notes = new Map((fr.answer?.plots ?? []).filter(p => ff.plots[p.n - 1]).map(p => [ff.plots[p.n - 1].pandId, p.note] as const));
const skyRoofs = skyRoofFromStrip(raw, {plots: ff.plots.map(p => ({pandId: p.pandId, px: p.px, eavesM: eavesOf(p.pandId)})), ppm: ff.pixelsPerMetre, fd, notes: process.argv.includes('--sky-roof=note') ? notes : 'sky'});
for (const s of skyRoofs) console.log(`  ${s.design} roof: ${s.receipt}`);
const cornices = whiteCornices(fd, notes);
for (const c of cornices) console.log(`  ${c.design} cornice: ${c.receipt}`);
// The entrance and base per plot (entrance.ts): a foot read, only on a face that draws a souterrain.
let entrances: ReturnType<typeof settleEntrances> = [];
if (hasSouterrain(fd)) {
  const foot = await footRead(ff, {ledgerFace: account});
  if (foot.error) console.log(`${face}: foot read failed (${foot.error}); entrances not settled`);
  entrances = settleEntrances(fd, foot.plots, new Map(ff.plots.map(p => [p.pandId, eavesOf(p.pandId)])));
  for (const e of entrances) console.log(`  ${e.pandId.slice(-6)} entrance ${e.mode}: ${e.receipt}`);
}
let changed = settled.some(s => s.mode !== 'skip') || skyRoofs.length > 0 || cornices.length > 0 || entrances.some(e => e.mode !== 'skip' && e.mode !== 'read-not-drawn');

let intent = expandToIntent(fd);
intent.continuity = intent0.continuity;
let run = await selfCheck(ff, intent, designOf, round, rowEaves);
console.log(`${face} ${round}: ${run.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}${c.design ? '/' + c.design : ''}`).join(' | ')}`);
for (const c of run.checks.filter(c => c.id === 'souterrain')) console.log(`  ${c.pass ? 'ok  ' : 'FAIL'} ${c.design}: ${c.detail}`);

let windows: {design: string; changes: Record<string, unknown>; receipt: string}[] = [];
if (process.argv.includes('--windows')) {
  const applied = settleFaceWindows(fd, houseIntents(intent), run.windows);
  windows = applied.filter(a => Object.keys(a.changes).length).map(a => ({design: `${a.design}${a.front ? '#' + a.front : ''}`, changes: a.changes, receipt: a.receipt}));
  for (const a of applied) for (const u of a.unsettled) console.log(`  windows read, not drawn: ${a.design}: ${u}`);
  if (windows.length) {
    changed = true;
    console.log(`${face}: window size settled on ${windows.map(w => `${w.design} (${Object.keys(w.changes).join(', ')})`).join('; ')}`);
    intent = expandToIntent(fd);
    intent.continuity = intent0.continuity;
    run = await selfCheck(ff, intent, designOf, `${round}-ws`, rowEaves);
    console.log(`${face} ${round}-ws: ${run.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}${c.design ? '/' + c.design : ''}`).join(' | ')}`);
  }
}

let relative: ReturnType<typeof relativeWalls> = [];
if (process.argv.includes('--wall-relative')) {
  relative = relativeWalls(ff.plots.map((p, i) => ({pandId: p.pandId, design: fd.plots.find(x => x.pandId === p.pandId)!.design, photo: run.walls[i]?.photo ?? [], model: run.walls[i]?.model ?? []})));
  for (const w of relative) {
    const d = fd.designs.find(x => x.id === w.design)!;
    if (d.design) { const pal = d.design.palette as any; if (pal?.brick) pal.brick = scaleBrick(pal.brick, w.off); d.design.notes = [...(d.design.notes ?? []), w.receipt]; }
    else if (d.type) {
      for (const pal of Object.values(d.type.palettes) as any[]) if (pal?.brick) pal.brick = scaleBrick(pal.brick, w.off);
      for (const lp of fd.plots.filter(x => x.design === w.design)) {
        const b = lp.placement?.paletteOverrides?.brick;
        if (b) lp.placement = {...lp.placement, paletteOverrides: {...lp.placement!.paletteOverrides, brick: scaleBrick(b, w.off)}} as any;
      }
      d.type.notes = [...(d.type.notes ?? []), w.receipt];
    }
    console.log(`  ${w.design} wall: ${w.receipt}`);
  }
  if (relative.length) {
    changed = true;
    intent = expandToIntent(fd);
    intent.continuity = intent0.continuity;
    run = await selfCheck(ff, intent, designOf, `${round}-wr`, rowEaves);
    console.log(`${face} ${round}-wr: ${run.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}${c.design ? '/' + c.design : ''}`).join(' | ')}`);
  }
}

// One round of run-face's per-plot wall patch toward the photo (facade-compare reads the wall off on those plots).
let patched: number[] = [];
if (process.argv.includes('--wall-patch')) {
  const off = ff.plots.map((p, i) => ({p, i, w: run.walls[i]})).filter(x => x.w && !x.w.pass && x.p.family !== 'dark');
  for (const {p, w} of off) {
    const lp = fd.plots.find(x => x.pandId === p.pandId)!, d = fd.designs.find(x => x.id === lp.design)!;
    if (d.design) { const pal = d.design.palette as any; if (pal?.brick) pal.brick = wallTowardPhoto(pal.brick, w!.photo, w!.model); continue; }
    const base = lp.placement?.paletteOverrides?.brick ?? (d.type ? Object.values(d.type.palettes)[0]?.brick : undefined);
    if (base) lp.placement = {...(lp.placement ?? {}), paletteOverrides: {...(lp.placement?.paletteOverrides ?? {}), brick: wallTowardPhoto(base, w!.photo, w!.model), wallTint: 'measured'}} as any;
  }
  patched = off.map(x => x.i + 1);
  if (off.length) {
    console.log(`${face}: wall patch toward the photo on plots ${patched.join(', ')}`);
    intent = expandToIntent(fd);
    intent.continuity = intent0.continuity;
    run = await selfCheck(ff, intent, designOf, `${round}-w`, rowEaves);
    console.log(`${face} ${round}-w: ${run.checks.map(c => `${c.pass ? 'ok' : 'FAIL'} ${c.id}${c.design ? '/' + c.design : ''}`).join(' | ')}`);
  }
}

// Judge: fresh samples with --judge; else the source round's samples when nothing changed.
const samples: JudgeAnswer[] = [];
let judgeNote = '';
if (process.argv.includes('--judge')) {
  let images: {path: string; what: string}[] | undefined;
  for (let k = 1; k <= STAGE_RULES.judgeSamples; k++) {
    while (fs.existsSync('/tmp/canal-ride-hold')) { console.log('waiting: ride hold'); await new Promise(r => setTimeout(r, 30_000)); }
    const r = await judgeFace({face, street: ff.street, strip: ff.strip.image, modelOrtho: run.modelOrtho, spans: ff.plots.map(p => p.px), outDir: run.dir},
      {model: 'claude-sonnet-5-5', stage: k === 1 ? 'judge' : `judge-sample-${k}`, ledgerFace: account, sample: k, ...(images ? {images} : {})});
    images ??= r.imageSet;
    if (r.answer) samples.push(r.answer); else console.log(`${face} judge ${k}: ${r.error}`);
  }
  judgeNote = 'fresh samples on this render';
} else {
  await judgeImages({face, street: ff.street, strip: ff.strip.image, modelOrtho: run.modelOrtho, spans: ff.plots.map(p => p.px), outDir: run.dir});
  const src = path.join(from, 'verdict.json');
  if (!changed && !patched.length && fs.existsSync(src)) { samples.push(...(JSON.parse(fs.readFileSync(src, 'utf8')).judge ?? [])); judgeNote = `the source round's ${samples.length} samples (intent unchanged)`; }
  else judgeNote = changed || patched.length ? 'not judged: the intent changed and --judge was not given' : 'not judged: no source samples';
}
const parapetPlots = houseIntents(intent).map((h, i) => isParapetFront((h.fronts?.[0] ?? {}) as Record<string, unknown>) ? i + 1 : 0).filter(n => n);
const v = stageVerdict({plots: ff.plots.map((p, i) => ({n: i + 1, pandId: p.pandId})), checks: run.checks, judge: samples, exposure: run.exposure, colourRatios: run.colour.ratios, parapetPlots,
  eaves: run.readings.map(r => ({pandId: r.pandId, stripM: r.stripEavesM, modelM: r.modelEavesM, bagM: ff.plots.find(p => p.pandId === r.pandId)?.eaves.bagM ?? null}))});
const tokens = readLedger().slice(ledger0).filter(r => !r.cached).reduce((s, r) => s + r.usage.total, 0);
fs.writeFileSync(path.join(run.dir, 'verdict.json'), JSON.stringify({face, from, verdict: v.verdict, holds: v.holds, repairs: v.repairs, judgeNote, souterrain: settled, skyRoofs, cornices, entrances, windows, wallRelative: relative, rows, wallPatched: patched, judge: samples, tokens}, null, 1) + '\n');
console.log(`${face}: ${v.verdict} (${judgeNote})${v.holds.length ? `\n  holds: ${v.holds.map(h => `${h.id} [${h.rule}] ${h.what}`).join('; ')}` : ''}\n  repairs: ${v.repairs.map(h => `${h.id} [${h.rule}] ${h.what}`).join('; ') || '-'}\n  tokens ${tokens}`);

// Sheets: the overview (photo over model), strip | before | after, and the lower storeys enlarged.
const out = path.join('artifacts/souterrain-stoop', face);
fs.mkdirSync(out, {recursive: true});
if (fs.existsSync(path.join(run.dir, 'judge-overview.jpg'))) fs.copyFileSync(path.join(run.dir, 'judge-overview.jpg'), path.join(out, `judge-overview${suffix}.jpg`));
const W = ff.strip.width, H = ff.strip.height, img = async (f: string) => sharp(f).resize(W, H, {fit: 'fill'}).removeAlpha().png().toBuffer();
const label = (t: string, w = W) => Buffer.from(`<svg width="${w}" height="32"><rect width="100%" height="32" fill="#1f2328"/><text x="8" y="23" font-size="20" font-family="Helvetica" fill="#fff">${t}</text></svg>`);
const panes: [string, Buffer][] = [[`${face}: strip (photo)`, await img(ff.strip.image)], [`before: ${before}`, await img(path.join(before, 'review', 'model-ortho.png'))], [`after: ${run.dir}`, await img(run.modelOrtho)]];
await sharp({create: {width: W, height: 3 * (H + 32), channels: 3, background: {r: 246, g: 247, b: 248}}})
  .composite(panes.flatMap(([t, b], k) => [{input: label(t), left: 0, top: k * (H + 32)}, {input: b, left: 0, top: k * (H + 32) + 32}])).jpeg({quality: 86}).toFile(path.join(out, `before-after${suffix}.jpg`));
// The foot: the lower 6 m (souterrain, bel-etage, stoop) of each pane, twice the size.
const footH = Math.min(H, Math.round(6 * ff.pixelsPerMetre)), crop = async (b: Buffer) => sharp(b).extract({left: 0, top: H - footH, width: W, height: footH}).resize(W * 2, footH * 2).png().toBuffer();
await sharp({create: {width: W * 2, height: 3 * (footH * 2 + 32), channels: 3, background: {r: 246, g: 247, b: 248}}})
  .composite((await Promise.all(panes.map(async ([t, b], k) => [{input: label(`${t} (lower 6 m)`, W * 2), left: 0, top: k * (footH * 2 + 32)}, {input: await crop(b), left: 0, top: k * (footH * 2 + 32) + 32}]))).flat()).jpeg({quality: 86}).toFile(path.join(out, `before-after-foot${suffix}.jpg`));
console.log(path.join(out, `before-after${suffix}.jpg`));
