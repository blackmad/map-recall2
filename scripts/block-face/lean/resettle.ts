/**
 * Round A: settle and render only (no author, no model calls). Loads a face's staged intent and the facade-compare of
 * its render, runs the code settles that read the strip (glass, frame colour, arch ring tone, ground run, crown halves), writes the
 * settled intent to <out>/intent.json; render it with preview-intent.ts.
 *
 *   node --import tsx scripts/block-face/lean/resettle.ts --face=<id> --from=<dir with intent.json + review/> --out=<dir>
 */
import fs from 'node:fs';
import path from 'node:path';
import {designsFromIntent, expandToIntent} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import {houseIntents, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {settleGlassTones} from '../../../src/canalRecall/blockFace/lean/glassRead.ts';
import {settleArchTones} from '../../../src/canalRecall/blockFace/lean/archTone.ts';
import {settleGroundRuns} from '../../../src/canalRecall/blockFace/lean/groundRun.ts';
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

export const RESETTLE_HOOKS: ((c: {face: string; raw: Awaited<ReturnType<typeof readRaw>>; strip: any; fc: any[]; intent: BlockFaceIntent; fd: ReturnType<typeof designsFromIntent>; windows: ReturnType<typeof frontReadings>}) => string[])[] = [
  c => settleGlassTones(c.fd, glassReads(c.raw, {plots: c.strip.spans, ppm: c.strip.pixelsPerMetre, fc: c.fc, windows: c.windows, fd: c.fd})).map(x => x.receipt),
  c => settleFrameColours(c.fd, frameReads(c.raw, {plots: c.strip.spans, ppm: c.strip.pixelsPerMetre, fc: c.fc, windows: c.windows, fd: c.fd})).map(x => x.receipt),
  c => settleArchTones(c.fd, archToneReads(c.raw, {plots: c.strip.spans, ppm: c.strip.pixelsPerMetre, fc: c.fc, windows: c.windows, fd: c.fd, resolved: houseIntents(c.intent)})).map(x => x.receipt),
  c => { const g = groundReads(c.raw, {plots: c.strip.spans, ppm: c.strip.pixelsPerMetre, fc: c.fc}); return settleGroundRuns(c.fd, g.plots, g.reads).map(x => x.receipt); },
  c => settleCrownHalves(c.fd, crownTopReader(c.raw, {plots: c.strip.spans, ppm: c.strip.pixelsPerMetre})).map(x => x.receipt),
  c => settleCorniceShadows(c.fd as any),
  c => settleSeriesTints(c.fd),
];

export async function resettle(face: string, from: string): Promise<{intent: BlockFaceIntent; receipts: string[]}> {
  const strip = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8'));
  const raw = await readRaw(path.join('staging/block-face', face, 'strip.jpg'));
  const fc = JSON.parse(fs.readFileSync(path.join(from, 'review', 'facade-compare.json'), 'utf8'));
  const intent = JSON.parse(fs.readFileSync(path.join(from, 'intent.json'), 'utf8')) as BlockFaceIntent;
  const windows = frontReadings(raw, {spans: strip.spans, ppm: strip.pixelsPerMetre, heightM: raw.height / strip.pixelsPerMetre, fc, intent, designOf: designOfIntent(intent)});
  const fd = designsFromIntent(intent), receipts: string[] = [];
  for (const h of RESETTLE_HOOKS) { try { receipts.push(...h({face, raw, strip, fc, intent, fd, windows})); } catch (e) { receipts.push(`hook failed: ${(e as Error).message.slice(0, 160)}`); } }
  return {intent: expandToIntent(fd), receipts};
}

if (process.argv[1]?.endsWith('lean/resettle.ts')) {
  const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, from = arg('from')!, out = arg('out')!;
  const r = await resettle(face, from);
  fs.mkdirSync(out, {recursive: true});
  fs.writeFileSync(path.join(out, 'intent.json'), JSON.stringify(r.intent, null, 1) + '\n');
  fs.writeFileSync(path.join(out, 'resettle.txt'), r.receipts.join('\n') + '\n');
  console.log(`${face}: ${r.receipts.length} settle(s)\n${r.receipts.map(x => '  ' + x.slice(0, 220)).join('\n')}`);
}
