/**
 * Post-war fronts beside their photos: each house of readings.json rendered in Node from the panorama's own spot.
 *
 *   node --import tsx scripts/postwar-fronts/sheet.ts --out=<dir> [--ids=<pand,...>] [--part=i/n]
 *
 * Needs sample.ts to have run (photos and poses in artifacts/postwar-fronts). Writes <out>/<pand>/pose.png.
 */
import fs from 'node:fs';
import path from 'node:path';
import { PreviewSession, parseArgs, renderGeneric } from '../house-preview/preview.ts';

const opt = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const ROOT = path.resolve(import.meta.dirname, '../..');
const sample = JSON.parse(fs.readFileSync(path.join(ROOT, 'artifacts/postwar-fronts/sample.json'), 'utf8'));
const { fronts } = JSON.parse(fs.readFileSync(path.join(import.meta.dirname, 'readings.json'), 'utf8'));
const want = opt('ids')?.split(','), [part, parts] = (opt('part') ?? '0/1').split('/').map(Number), out = path.resolve(opt('out')!);
const ids: string[] = (want ?? fronts.filter((f: { face?: string }) => f.face === 'front').map((f: { id: string }) => f.id)).filter((_: string, i: number) => i % parts === part);
const session = new PreviewSession('photo');
for (const id of ids) {
  const s = sample[id], h = Math.min(Math.max(s.heightM, 4) + 1.5, 40), pitch = Math.round(Math.atan((h / 2 - 2.4) / Math.max(s.distM, 4)) * 180 / Math.PI);
  try { await renderGeneric(session, id, parseArgs([id, `--pose=${s.camera[0]},${s.camera[1]},${s.headingDeg},${s.fovDeg},${pitch}`, `--out=${path.join(out, id)}`]), undefined); } catch (e) { console.error(id, (e as Error).message); }
}
