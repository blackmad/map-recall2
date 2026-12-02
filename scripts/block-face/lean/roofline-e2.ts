/**
 * Lean faces Round E 2 (review only, nothing staged or installed): a face from its Round A intent through the roofline
 * read and map (rooflineRead.ts), the roofline claim, a compile, the anchored settle (resettle.ts with the mapped round
 * as both `--from` and `--anchor`: tower line, series window cell, the strip settles), a compile and the pano-view
 * sheet against Round A. No author, no re-author; model calls are the roofline read only (`claude -p`, subscription).
 *
 *   node --import tsx scripts/block-face/lean/roofline-e2.ts --face=<id> --from=<Round A dir: intent.json> [--out=artifacts/face-e2/<face>]
 */
import fs from 'node:fs';
import path from 'node:path';
import {execFileSync} from 'node:child_process';
import {houseIntents, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {mapRoofline, measureGableOutline, snapElements, type RooflinePlot} from '../../../src/canalRecall/blockFace/lean/rooflineRead.ts';
import {readRaw} from './windowSize.ts';
import {rooflineClaim, rooflineRead, stripSkylines} from './roofline-read.ts';
import {ROOFLINE_CLAIM, skylineBumps} from '../../../src/canalRecall/blockFace/lean/rooflineRead.ts';
import {SKYLINE, stripCameras} from './skyline.ts';
import {resettle} from './resettle.ts';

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
const r = await rooflineRead(face, strip.street ?? face, strip, eaves, {outDir: path.join(out, 'roofline-read'), raw});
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
const read = {...r.read, elements: snap.elements.map(e => { const m = measureGableOutline(e, cols, eavesAt((e.x0M + e.x1M) / 2)); if (m) outlines.push(m.receipt); return m ? m.element : e; })};
for (const o of outlines) console.log(`  outline ${o}`);
const intent = JSON.parse(fs.readFileSync(path.join(from, 'intent.json'), 'utf8')) as BlockFaceIntent;
const cams = stripCameras(strip);
const plots: RooflinePlot[] = strip.spans.map((sp: {pandId: string; px: [number, number]}) => ({pandId: sp.pandId, px: sp.px, eavesM: eaves.get(sp.pandId) ?? 0, ...(cams.get(sp.pandId) ? {camera: cams.get(sp.pandId)} : {})}));
const mapped = mapRoofline(intent, houseIntents(intent) as any[], plots, ppm, read);
const claim = rooflineClaim(raw, strip, eaves, read);
const held = claim.unclaimed.map(b => `roofline claim: plot ${b.pandId.slice(-6)} bump x ${b.x0M}-${b.x1M} m, ${b.riseM} m over the eaves, claimed by no element`);
const mdir = path.join(out, 'mapped');
fs.mkdirSync(mdir, {recursive: true});
fs.writeFileSync(path.join(out, 'mapped-intent.json'), JSON.stringify(intent, null, 1) + '\n');
fs.writeFileSync(path.join(out, 'roofline.json'), JSON.stringify({face, read: r.read, crest: r.crest, crestMerged: r.merged, snapped: snap.moved, outlines, mapped, bumps: claim.bumps, unclaimed: claim.unclaimed, abstainShare: claim.abstainShare, held, calls: r.calls, tokens: r.usage.total}, null, 1) + '\n');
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
const sheet = path.join(out, `${face}-e2.png`);
console.log(node('scripts/block-face/lean/pano-view.ts', `--face=${face}`, `--dir=${fdir}`, `--sheet=${sheet}`, `--label=Round E 2: roofline read + series window cell (no hand edits)`, `--before=${base}`, '--before-label=Round A'));
