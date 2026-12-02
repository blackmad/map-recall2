/**
 * Lean faces Round E 2 (review only, nothing staged or installed): a face from its Round A intent through the roofline
 * read and map (rooflineRead.ts), the roofline claim, a compile, the anchored settle (resettle.ts with the mapped round
 * as both `--from` and `--anchor`: tower line, series window cell, the strip settles), a compile and the pano-view
 * sheet against Round A. No author, no re-author; model calls are the roofline read only (`claude -p`, subscription).
 *
 *   node --import tsx scripts/block-face/lean/roofline-e2.ts --face=<id> --from=<Round A dir: intent.json> [--out=artifacts/face-e2/<face>]
 *     [--two-call] [--read=<roofline.json of an earlier run: its read and crest, no model call>]
 *
 * Round E 3 (default): one call (rooflineRead1: inventory and crest pieces together, close-ups only over narrowing
 * peaks, effort medium: low read the attic windows short on mieris-14-22), and each smooth gable's outline measured on the strip (measureGableShape: base, rake slope,
 * kneeler plateau) for the width rule and the pitch. `--two-call` keeps E 2's inventory + crest calls.
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {houseIntents, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {mapRoofline, measureGableOutline, measureGableShape, mergeCrests, snapElements, type RooflinePlot} from '../../../src/canalRecall/blockFace/lean/rooflineRead.ts';
import {readRaw} from './windowSize.ts';
import {rooflineClaim, rooflineRead, rooflineRead1, stripSkylines, type RooflineReadResult} from './roofline-read.ts';
import {ROOFLINE_CLAIM, skylineBumps} from '../../../src/canalRecall/blockFace/lean/rooflineRead.ts';
import {SKYLINE, stripCameras} from './skyline.ts';
import {resettle} from './resettle.ts';
import {settleCrownOutlines} from '../../../src/canalRecall/blockFace/lean/crownTrace.ts';

const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const face = arg('face')!, from = arg('from')!, out = path.resolve(arg('out') ?? path.join('artifacts/face-e2', face));
const node = (script: string, ...a: string[]) => execFileSync(process.execPath, ['--import', 'tsx', script, ...a], {stdio: ['ignore', 'pipe', 'inherit'], maxBuffer: 1 << 26}).toString();
const compile = (intentFile: string, dir: string, always = false) => { if (always || !fs.existsSync(path.join(dir, 'chunk.glb')) || process.argv.includes('--recompile')) fs.writeFileSync(path.join(dir, '..', `${path.basename(dir)}.log`), node('scripts/block-face/lean/preview-intent.ts', `--face=${face}`, `--intent=${intentFile}`, `--out=${dir}`)); };

fs.mkdirSync(out, {recursive: true});
const strip = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8'));
const raw = await readRaw(strip.image), ppm = strip.pixelsPerMetre;
// 1. Round A as it stands (the before).
const base = path.join(out, 'base');
fs.mkdirSync(base, {recursive: true});
fs.copyFileSync(path.join(from, 'intent.json'), path.join(out, 'roundA-intent.json'));
compile(path.join(out, 'roundA-intent.json'), base);
const report = JSON.parse(fs.readFileSync(path.join(base, 'report.json'), 'utf8'));
const eaves = new Map<string, number>((report.perPand as {pand: string; eavesM: number}[]).map(p => [p.pand, p.eavesM]));
// 2. The read.
const reuse = arg('read');
// `--trace-only`: no read and no map (an approved intent as it stands), the crown trace and the settles only.
const traceOnly = process.argv.includes('--trace-only');
let r: RooflineReadResult;
if (traceOnly) r = {read: {elements: [], roof: {cover: 'none'}} as any, usage: {input: 0, cacheCreation: 0, cacheRead: 0, output: 0, total: 0}, cached: true, images: [], calls: [], crest: [], merged: []} as any;
else if (reuse) {
  // An earlier run's read (its crest merged as that run merged it): the map and the measures only, no model call.
  const old = JSON.parse(fs.readFileSync(reuse, 'utf8'));
  const read = old.crest?.length ? mergeCrests(old.read, old.crest).read : old.read;
  // The read's own tokens (spent once, by the run that made it).
  const usage = (old.calls ?? []).reduce((a: any, c: any) => ({input: a.input + c.usage.input, cacheCreation: a.cacheCreation + c.usage.cacheCreation, cacheRead: a.cacheRead + c.usage.cacheRead, output: a.output + c.usage.output, total: a.total + c.usage.total}), {input: 0, cacheCreation: 0, cacheRead: 0, output: 0, total: 0});
  r = {read, usage, cached: true, images: [], calls: (old.calls ?? []).map((c: any) => ({...c, cached: true})), crest: old.crest ?? [], merged: old.crestMerged ?? []};
} else r = await (process.argv.includes('--two-call') ? rooflineRead : rooflineRead1)(face, strip.street ?? face, strip, eaves, {outDir: path.join(out, 'roofline-read'), raw, ...(arg('effort') ? {effort: arg('effort') as 'low' | 'medium' | 'high'} : {})});
if (!r.read) throw Error(`roofline read: ${r.error}`);
// 3. The map, edges snapped to the strip's skyline bumps, and the claim.
const bumps = stripSkylines(raw, strip, eaves).flatMap(p => skylineBumps(p, ppm, SKYLINE.stepM));
// Edges snap to the tall bumps (the crowns' own outline; the 0.8 m bumps run on into a mansard face beside them).
const tall = stripSkylines(raw, strip, eaves).flatMap(p => skylineBumps(p, ppm, SKYLINE.stepM, {...ROOFLINE_CLAIM, bumpRiseM: 1.6}));
const snap = snapElements(r.read.elements, bumps, tall);
// The gable outlines on the strip's own skyline (plumb sides or a point from the cornice).
const sk = stripSkylines(raw, strip, eaves), cols = sk.flatMap(p => p.tops.map((t, k) => ({xM: p.px[0] / ppm + (k + 0.5) * SKYLINE.stepM, top: t, abstain: p.abstain[k]})));
const eavesAt = (x: number) => sk.find(p => x * ppm >= p.px[0] && x * ppm < p.px[1])?.eavesM ?? 0;
const outlines: string[] = [];
const read = {...r.read, elements: snap.elements.map(e => {
  const m = measureGableOutline(e, cols, eavesAt((e.x0M + e.x1M) / 2)); if (m) outlines.push(m.receipt);
  const n = m ? m.element : e, shape = measureGableShape(n, cols, eavesAt((n.x0M + n.x1M) / 2));
  if (shape) outlines.push(shape.receipt);
  return shape ? {...n, shape} : n;
})};
for (const o of outlines) console.log(`  outline ${o}`);
const intent = JSON.parse(fs.readFileSync(path.join(from, 'intent.json'), 'utf8')) as BlockFaceIntent;
const cams = stripCameras(strip);
const plots: RooflinePlot[] = strip.spans.map((sp: {pandId: string; px: [number, number]}) => ({pandId: sp.pandId, px: sp.px, eavesM: eaves.get(sp.pandId) ?? 0, ...(cams.get(sp.pandId) ? {camera: cams.get(sp.pandId)} : {})}));
const mapped = traceOnly ? {edits: [], claims: [], limits: []} : mapRoofline(intent, houseIntents(intent) as any[], plots, ppm, read);
// Round E 3 (crownTrace.ts, Fable's gable consult): each single-span gable drawn as the strip's own outline, with a
// coping; the cornice stops at it where the strip is brick under the eaves line. `--no-trace` keeps the enums.
const lum = (xM: number, yM: number) => { const x = Math.round(xM * ppm), y = Math.round(raw.height - yM * ppm); if (x < 0 || y < 0 || x >= raw.width || y >= raw.height) return null; const o = (y * raw.width + x) * 3; return 0.299 * raw.rgb[o] + 0.587 * raw.rgb[o + 1] + 0.114 * raw.rgb[o + 2]; };
const traced = process.argv.includes('--no-trace') ? [] : settleCrownOutlines(intent, houseIntents(intent) as any[], plots, ppm, cols, lum);
for (const t of traced) console.log(`  ${t}`);
const claim = rooflineClaim(raw, strip, eaves, read);
const held = claim.unclaimed.map(b => `roofline claim: plot ${b.pandId.slice(-6)} bump x ${b.x0M}-${b.x1M} m, ${b.riseM} m over the eaves, claimed by no element`);
const mdir = path.join(out, 'mapped');
fs.mkdirSync(mdir, {recursive: true});
fs.writeFileSync(path.join(out, 'mapped-intent.json'), JSON.stringify(intent, null, 1) + '\n');
fs.writeFileSync(path.join(out, 'roofline.json'), JSON.stringify({face, round: traceOnly ? 'E 3 trace only' : reuse ? (JSON.parse(fs.readFileSync(reuse, 'utf8')).round ?? 'E 2 two calls') : process.argv.includes('--two-call') ? 'E 2 two calls' : 'E 3 one call', read: r.read, measured: read.elements, crest: r.crest, crestMerged: r.merged, snapped: snap.moved, outlines, mapped, traced, bumps: claim.bumps, unclaimed: claim.unclaimed, abstainShare: claim.abstainShare, held, calls: r.calls, tokens: r.usage.total}, null, 1) + '\n');
console.log(`${face}: ${read.elements.length} elements, ${mapped.edits.length} edits, ${mapped.limits.length} limits, ${claim.bumps.length} bumps (${claim.unclaimed.length} unclaimed), tokens ${r.usage.total}`);
for (const e of mapped.edits) console.log(`  edit ${e.at}: ${JSON.stringify(e.value).slice(0, 200)}`);
for (const l of mapped.limits) console.log(`  limit ${l.component}: ${l.what.slice(0, 200)}`);
for (const h of held) console.log(`  HELD ${h}`);
// 4. Compile the mapped intent, 5. the anchored settle on it, 6. compile the settled intent.
compile(path.join(out, 'mapped-intent.json'), mdir, true);
const s = await resettle(face, mdir, mdir);
const fdir = path.join(out, 'final');
fs.mkdirSync(fdir, {recursive: true});
fs.writeFileSync(path.join(out, 'settled-intent.json'), JSON.stringify(s.intent, null, 1) + '\n');
fs.writeFileSync(path.join(out, 'resettle.txt'), s.receipts.join('\n') + '\n');
for (const x of s.receipts) console.log(`  settle ${x.slice(0, 220)}`);
compile(path.join(out, 'settled-intent.json'), fdir, true);
// 7. The sheet: photo, after, before (Round A), overlay; all as the strip sees them.
const sheet = path.join(out, `${face}-e3.png`);
console.log(node('scripts/block-face/lean/pano-view.ts', `--face=${face}`, `--dir=${fdir}`, `--sheet=${sheet}`, `--label=Round E 3: roofline read (${reuse ? `reused: ${JSON.parse(fs.readFileSync(reuse, 'utf8')).round ?? 'E 2 two calls'}` : process.argv.includes('--two-call') ? 'two calls' : 'one call'}) + strip gable outline + series window cell (no hand edits)`, `--before=${base}`, '--before-label=Round A'));
