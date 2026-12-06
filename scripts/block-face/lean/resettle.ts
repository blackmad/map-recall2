/**
 * Round A: settle and render only (no author, no model calls). Loads a face's staged intent and the facade-compare of
 * its render, runs the code settles that read the strip (glass, frame colour, arch ring tone, ground run, crown halves), writes the
 * settled intent to <out>/intent.json; render it with preview-intent.ts. Round D: with `--anchor` the strip settles go onto an
 * accepted round's intent with no re-author (`--from` and `--anchor` both that round's dir).
 *
 *   node --import tsx scripts/block-face/lean/resettle.ts --face=<id> --from=<dir with intent.json + report.json + review/> --out=<dir> [--anchor=<dir>]
 */
import fs from 'node:fs';
import path from 'node:path';
import {designsFromIntent, expandToIntent} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import {houseIntents, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {settleGlassTones} from '../../../src/canalRecall/blockFace/lean/glassRead.ts';
import {settleArchTones} from '../../../src/canalRecall/blockFace/lean/archTone.ts';
import {guardShopfronts, settleGroundRuns} from '../../../src/canalRecall/blockFace/lean/groundRun.ts';
import {crownTopReader} from './crownTops.ts';
import {settleCrownHalves} from '../../../src/canalRecall/blockFace/lean/crownHalves.ts';
import {settleCorniceShadows} from '../../../src/canalRecall/blockFace/lean/white.ts';
import {settleSeriesTints} from '../../../src/canalRecall/blockFace/lean/seriesTint.ts';
import {designOfIntent, frontReadings, readRaw} from './windowSize.ts';
import {glassReads} from './glassRead.ts';
import {frameReads} from './frameRead.ts';
import {settleFrameColours} from '../../../src/canalRecall/blockFace/lean/frameRead.ts';
import {archToneReads} from './archTone.ts';
import {groundReads} from './groundRun.ts';
import {storeyRowsFromRound} from './storeyRows.ts';
import {crownSettlesFromRound, stripCameras} from './skyline.ts';
import {settleTowerLine} from '../../../src/canalRecall/blockFace/lean/towerLine.ts';
import {photoTopM} from '../../../src/canalRecall/blockFace/lean/faceDefects.ts';
import {settleSeriesWindows} from '../../../src/canalRecall/blockFace/lean/seriesWindow.ts';
import {settleWindowLines, skippedLines} from '../../../src/canalRecall/blockFace/lean/topWindowLine.ts';

/** A face's plot facts for the Round C settles: the run record's storeys and eaves, 3DBAG's roof max per pand. */
function plotFacts(face: string, strip: any) {
  let facts: any[] = [];
  try { facts = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'lean.json'), 'utf8')).stages?.facts?.plots ?? []; } catch { /* no run record */ }
  return (strip.spans as {pandId: string; px: [number, number]}[]).map(sp => {
    const f = facts.find(x => x.pandId === sp.pandId);
    let roofMaxM: number | null = null;
    try { roofMaxM = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'pands', sp.pandId, 'facts.json'), 'utf8')).heights?.roofMaxM ?? null; } catch { /* no pand facts */ }
    return {pandId: sp.pandId, px: sp.px, storeys: {bag: f?.storeys?.bag ?? null, strip: f?.storeys?.strip ?? null}, eavesM: f?.eaves?.useM ?? 0, roofMaxM};
  });
}

type HookContext = {face: string; from: string; anchor?: string; raw: Awaited<ReturnType<typeof readRaw>>; strip: any; fc: any[]; intent: BlockFaceIntent; fd: ReturnType<typeof designsFromIntent>; windows: ReturnType<typeof frontReadings>};
export const RESETTLE_HOOKS: ((c: HookContext) => string[] | Promise<string[]>)[] = [
  // Round C 1 (storeyRows.ts): the strip's window rows over a count taken from the plot facts.
  c => storeyRowsFromRound(c.raw, {plots: plotFacts(c.face, c.strip), ppm: c.strip.pixelsPerMetre, fd: c.fd, report: JSON.parse(fs.readFileSync(path.join(c.from, 'report.json'), 'utf8'))}).settled.map(x => x.receipt),
  // Round C 2-3 (crownAnchor.ts): the anchor's crowns where the strip shows them, the gable apex and the dormers (no front
  // read here: dormers only from the anchor's).
  async c => (await crownSettlesFromRound(c.raw, {plots: plotFacts(c.face, c.strip), ppm: c.strip.pixelsPerMetre, fd: c.fd, runDir: c.from, anchor: c.anchor, roofSeen: () => undefined, cameras: stripCameras(c.strip)})).map(x => x.receipt),
  // Tower plots (towerLine.ts, David on mieris-24-30): eaves beside the tower, one line where two towers meet, the rise.
  c => settleTowerLine(c.fd, plotFacts(c.face, c.strip).map(p => {
    const m = c.fd.continuity.measuredEaves?.find(x => x.pand === p.pandId);
    return {pandId: p.pandId, px: p.px, eavesM: m ? (c.raw.height - m.stripRow) / c.strip.pixelsPerMetre : p.eavesM};
  }), (px, solid) => photoTopM(c.raw, px, c.strip.pixelsPerMetre, solid), {heightPx: c.raw.height, ppm: c.strip.pixelsPerMetre}),
  // Round E 2 (seriesWindow.ts): one window cell per series where the strip's windows stand off the drawn ones.
  c => settleSeriesWindows(c.fd, houseIntents(c.intent), c.windows).map(x => x.receipt),
  // Round E 3 (topWindowLine.ts): each upper storey's head line where the strip's heads stand off the drawn line.
  c => { const o = settleWindowLines(c.fd, houseIntents(c.intent), c.windows); return [...o.map(x => x.receipt), ...skippedLines(o)]; },
  c => settleGlassTones(c.fd, glassReads(c.raw, {plots: c.strip.spans, ppm: c.strip.pixelsPerMetre, fc: c.fc, windows: c.windows, fd: c.fd})).map(x => x.receipt),
  c => settleFrameColours(c.fd, frameReads(c.raw, {plots: c.strip.spans, ppm: c.strip.pixelsPerMetre, fc: c.fc, windows: c.windows, fd: c.fd})).map(x => x.receipt),
  c => settleArchTones(c.fd, archToneReads(c.raw, {plots: c.strip.spans, ppm: c.strip.pixelsPerMetre, fc: c.fc, windows: c.windows, fd: c.fd, resolved: houseIntents(c.intent)})).map(x => x.receipt),
  c => { const g = groundReads(c.raw, {plots: c.strip.spans, ppm: c.strip.pixelsPerMetre, fc: c.fc}); return settleGroundRuns(c.fd, g.plots, g.reads).map(x => x.receipt); },
  c => settleCrownHalves(c.fd, crownTopReader(c.raw, {plots: c.strip.spans, ppm: c.strip.pixelsPerMetre})).map(x => x.receipt),
  c => settleCorniceShadows(c.fd as any),
  c => settleSeriesTints(c.fd),
];

export async function resettle(face: string, from: string, anchor?: string): Promise<{intent: BlockFaceIntent; receipts: string[]}> {
  const strip = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8'));
  const raw = await readRaw(path.join('staging/block-face', face, 'strip.jpg'));
  const fc = JSON.parse(fs.readFileSync(path.join(from, 'review', 'facade-compare.json'), 'utf8'));
  const intent = JSON.parse(fs.readFileSync(path.join(from, 'intent.json'), 'utf8')) as BlockFaceIntent;
  const windows = frontReadings(raw, {spans: strip.spans, ppm: strip.pixelsPerMetre, heightM: raw.height / strip.pixelsPerMetre, fc, intent, designOf: designOfIntent(intent)});
  const fd = designsFromIntent(intent), receipts: string[] = [], before = designsFromIntent(JSON.parse(JSON.stringify(intent)));
  for (const h of RESETTLE_HOOKS) { try { receipts.push(...await h({face, from, anchor, raw, strip, fc, intent, fd, windows})); } catch (e) { receipts.push(`hook failed: ${(e as Error).message.slice(0, 160)}`); } }
  // Round D 5: no settle introduces a shopfront ground (no front read here: never).
  receipts.push(...guardShopfronts(before, fd));
  return {intent: expandToIntent(fd), receipts};
}

if (process.argv[1]?.endsWith('lean/resettle.ts')) {
  const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, from = arg('from')!, out = arg('out')!;
  const r = await resettle(face, from, arg('anchor'));
  fs.mkdirSync(out, {recursive: true});
  fs.writeFileSync(path.join(out, 'intent.json'), JSON.stringify(r.intent, null, 1) + '\n');
  fs.writeFileSync(path.join(out, 'resettle.txt'), r.receipts.join('\n') + '\n');
  console.log(`${face}: ${r.receipts.length} settle(s)\n${r.receipts.map(x => '  ' + x.slice(0, 220)).join('\n')}`);
}
