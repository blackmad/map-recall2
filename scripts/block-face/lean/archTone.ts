/**
 * Lean faces, arch ring tone I/O (src/canalRecall/blockFace/lean/archTone.ts): per design front with a wall-coloured
 * relieving ring, the strip's ring and pier colours over the strip's own windows (the round's window readings).
 *
 *   node --import tsx scripts/block-face/lean/archTone.ts --face=<id> --dir=<round dir>   (dry run: prints the settlement)
 */
import fs from 'node:fs';
import path from 'node:path';
import {ringOverWindow, settleArchTones, type ArchToneRead, type Rgb} from '../../../src/canalRecall/blockFace/lean/archTone.ts';
import type {FrontWindowReading} from '../../../src/canalRecall/blockFace/lean/windowSize.ts';
import type {FaceDesigns} from '../../../src/canalRecall/blockFace/lean/designs.ts';
import {houseIntents, type BlockFaceIntent} from '../../../src/canalRecall/blockFace/intent.ts';
import {designOfIntent, frontReadings, readRaw, type Raw} from './windowSize.ts';

/** The ring reads of every design front with a wall ring, from a round's window readings. */
export function archToneReads(raw: Raw, a: {plots: {pandId: string; px: [number, number]}[]; ppm: number; fc: any[]; windows: FrontWindowReading[]; fd: FaceDesigns; resolved: {fronts: unknown[]}[];
}): ArchToneRead[] {
  const H = raw.height / a.ppm, out = new Map<string, ArchToneRead>();
  a.windows.forEach(w => {
    const i = a.plots.findIndex(p => p.pandId === w.pandId), plot = a.fd.plots[i];
    if (i < 0 || !w.strip || !plot) return;
    const f = a.resolved[i]?.fronts?.[w.front] as any, wh = f?.windowHead;
    if (wh?.kind !== 'relieving' || (wh.archRing?.colour !== 'wall' && wh.archRing?.colour !== 'band')) return;
    const t0 = Math.max(0, (a.fc[i]?.fronts?.[w.front]?.t0 ?? 0) + 0.05), px0 = a.plots[i].px[0];
    const at = (xM: number, yM: number): Rgb | null => {
      const x = Math.round(px0 + (t0 + xM) * a.ppm), y = Math.round((H - yM) * a.ppm);
      if (x < a.plots[i].px[0] || x >= a.plots[i].px[1] || y < 0 || y >= raw.height) return null;
      const o = (y * raw.width + x) * 3, c: Rgb = [raw.rgb[o], raw.rgb[o + 1], raw.rgb[o + 2]];
      return c[0] + c[1] + c[2] < 15 ? null : c;
    };
    const key = `${plot.design}#${w.front}`, rd = out.get(key) ?? {design: plot.design, front: w.front, windows: []};
    for (const s of w.strip.storeys) {
      if (!s || s.storey <= 0 || (wh.storeys && !wh.storeys.includes(s.storey))) continue;
      for (const [x0, x1] of w.strip.runsM) { const r = ringOverWindow(at, x0, x1, s.headM, s.sillM); if (r) rd.windows.push({...r, storey: s.storey, pandId: w.pandId}); }
    }
    out.set(key, rd);
  });
  return [...out.values()];
}

if (process.argv[1]?.endsWith('lean/archTone.ts')) {
  const arg = (n: string) => process.argv.find(x => x.startsWith(`--${n}=`))?.slice(n.length + 3);
  const face = arg('face')!, dir = arg('dir')!;
  const strip = JSON.parse(fs.readFileSync(path.join('scripts/block-face/faces', face, 'strip.json'), 'utf8'));
  const raw = await readRaw(path.join('staging/block-face', face, 'strip.jpg'));
  const fc = JSON.parse(fs.readFileSync(path.join(dir, 'review', 'facade-compare.json'), 'utf8'));
  const intent = JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8')) as BlockFaceIntent;
  const designOf = designOfIntent(intent);
  const windows = frontReadings(raw, {spans: strip.spans, ppm: strip.pixelsPerMetre, heightM: raw.height / strip.pixelsPerMetre, fc, intent, designOf});
  // A face-designs view of the compiled intent: own designs and types by the ids designOf gives.
  const houses = houseIntents(intent);
  const fd = {plots: intent.houses.map(h => ({pandId: h.pandId, design: designOf(h.pandId)})), designs: [] as any[]} as unknown as FaceDesigns;
  for (const h of intent.houses as any[]) {
    const id = designOf(h.pandId);
    if ((fd.designs as any[]).some(d => d.id === id)) continue;
    if (h.design) (fd.designs as any[]).push({id, design: JSON.parse(JSON.stringify(h.design))});
    else if (h.type) { const t = (intent as any).types?.find((x: any) => x.id === h.type.type); if (t) (fd.designs as any[]).push({id, type: JSON.parse(JSON.stringify(t))}); }
  }
  const reads = archToneReads(raw, {plots: strip.spans, ppm: strip.pixelsPerMetre, fc, windows, fd, resolved: houses});
  for (const r of reads) console.log(`${r.design}#${r.front}: ${r.windows.length} windows`);
  for (const s of settleArchTones(fd, reads)) console.log(`${s.design}#${s.front} ${s.mode}: ${s.receipt}`);
}
