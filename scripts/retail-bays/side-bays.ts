/**
 * The side streets of corner shops in custom models (sideBays.ts), staged for build.ts.
 *
 *   node --import tsx scripts/kit-retail/kit-retail.ts --slot-sides=artifacts/kit-retail/slot-sides.json
 *   node --import tsx scripts/retail-bays/side-bays.ts [--in=artifacts/kit-retail/slot-sides.json]
 *
 * Only a side a street photo shows with shop glass takes part (data/kit-retail/side-face-reads.json: `shop`, or `partial`
 * as far as it was read), so a new corner stays a wall until somebody has looked.
 *
 * Each side is measured against its model (`wallM`): the shell of Leidsestraat 2 stands a few cm out of the register's line,
 * and hid the glass.
 */
import fs from 'node:fs';
import path from 'node:path';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { gameModels, modelFile } from '../../src/canalRecall/nodeFrame/models.ts';
import { MODEL_M_PER_DEG } from '../../src/canalRecall/retailBays/frame.ts';
import { loadMaterialSoup } from '../landmarks/material-soup.ts';
import { nativeToEastNorth, type SurveyedSpec } from '../landmarks/retail-bay-sidecar.ts';
import { joinSides, wallLine, type SideBay } from '../../src/canalRecall/retailBays/sideBays.ts';

import type { RetailBaysExtract } from '../../src/canalRecall/retailBays/types.ts';

type P2 = [number, number];
interface Row { pandId: string; address?: string; sides: Array<{ a: P2; b: P2; n: P2; lengthM: number; bearingDeg: number; read?: string }> }
/** Under this a side is a pier, not a shop front (m). */
const MIN_M = 2.4;
const file = process.argv.find(a => a.startsWith('--in='))?.slice(5) ?? 'artifacts/kit-retail/slot-sides.json';
const OUT = path.resolve(import.meta.dirname, 'side-bays.json');
/** Sides of hand-made rows, which have no facts file for kit-retail to look through: RD ends of the shop's own line. */
const HAND: Row[] = [
  // Xenos, note 3b911726: its Bilderdijkstraat front, the whole street side, was a plain wall (photo July 2025).
  {pandId: '0363100012152566', address: 'Bilderdijkstraat 169', sides: [{a: [119921.93, 486757.95], b: [119930.3, 486737.75], n: [-0.9238, -0.3828], lengthM: 21.9, bearingDeg: 247, read: 'shop'}]},
];
const rows = [...JSON.parse(fs.readFileSync(file, 'utf8')) as Row[], ...HAND], bays: SideBay[] = [];
let unread = 0;
for (const r of rows) {
  const seen = r.sides.filter(s => s.read === 'shop' || s.read === 'partial');
  unread += r.sides.length - seen.length;
  for (const s of joinSides(seen)) {
    const len = Math.hypot(s.b[0] - s.a[0], s.b[1] - s.a[1]);
    if (len < MIN_M) continue;
    // Facing the wall, the viewer's right is the outward normal turned a quarter to the left.
    const right = [-s.n[1], s.n[0]], ab = (s.b[0] - s.a[0]) * right[0] + (s.b[1] - s.a[1]) * right[1] > 0, [l, q] = ab ? [s.a, s.b] : [s.b, s.a];
    const at = (p: P2) => rdToLngLat(p[0], p[1]).map(v => +v.toFixed(8)) as P2;
    bays.push({ pandId: r.pandId, a: at(l), b: at(q), n: [+s.n[0].toFixed(4), +s.n[1].toFixed(4)], bearingDeg: s.bearingDeg });
  }
}
const ROOT = path.resolve(import.meta.dirname, '../..');
const published = (JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam/retail-bays.json'), 'utf8')) as RetailBaysExtract).bays;
const specs = new Map((await gameModels(ROOT, [4.89, 52.37], 1e9)).specs.map(s => [s.id, s]));
for (const b of bays) {
  const spec = specs.get(published[b.pandId]?.find(x => x.mode === 'open')?.model ?? '') as (SurveyedSpec & { modelUrl: string }) | undefined;
  if (!spec?.surveyed) { console.warn(`${b.pandId}: no model to measure`); continue; }
  const g = await loadMaterialSoup(modelFile(ROOT, spec.modelUrl)), [lng, lat] = spec.surveyed.anchor, kx = MODEL_M_PER_DEG * Math.cos(lat * Math.PI / 180);
  const ax = (b.a[0] - lng) * kx, ay = (b.a[1] - lat) * MODEL_M_PER_DEG, dx = (b.b[0] - lng) * kx - ax, dy = (b.b[1] - lat) * MODEL_M_PER_DEG - ay, len = Math.hypot(dx, dy), ux = dx / len, uy = dy / len;
  // Every corner as (along the side, out of it, up).
  const at = Array.from({ length: g.positions.length / 3 }, (_, i) => { const [x, y] = nativeToEastNorth(spec, [g.positions[i * 3], g.positions[i * 3 + 2]]); return [(x - ax) * ux + (y - ay) * uy, (x - ax) * b.n[0] + (y - ay) * b.n[1], g.positions[i * 3 + 1]]; });
  const tris: number[][][] = [];
  for (let t = 0; t < g.triMaterial.length; t++) { const q = [0, 1, 2].map(k => at[g.indices[t * 3 + k]]); if (Math.max(...q.map(v => v[1])) > -0.6 && Math.min(...q.map(v => v[1])) < 0.6 && Math.max(...q.map(v => v[0])) > 0 && Math.min(...q.map(v => v[0])) < len && Math.min(...q.map(v => v[2])) < 3) tris.push(q); }
  const reads: Array<[number, number]> = [];
  for (let i = 0; i < 24; i++) for (const h of [0.35, 0.8, 1.3, 1.8, 2.3]) {
    const s = (i + 0.5) / 24 * len; let best = -Infinity;
    for (const [p, q, r] of tris) {
      const det = (q[0] - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (q[2] - p[2]); if (Math.abs(det) < 1e-9) continue;
      const u = ((s - p[0]) * (r[2] - p[2]) - (r[0] - p[0]) * (h - p[2])) / det, v = ((q[0] - p[0]) * (h - p[2]) - (s - p[0]) * (q[2] - p[2])) / det;
      if (u >= 0 && v >= 0 && u + v <= 1) { const o = p[1] + u * (q[1] - p[1]) + v * (r[1] - p[1]); if (o <= 0.6) best = Math.max(best, o); }
    }
    if (best > -0.6) reads.push([s / len, best]);
  }
  b.wallM = wallLine(reads);
  if (Array.isArray(b.wallM) || Math.abs(b.wallM) > 0.03 || reads.length < 60) console.log(`${b.pandId} ${spec.id}: wall ${[b.wallM].flat().join(' to ')} m out of the line, ${reads.length} of 120 points`);
}
bays.sort((a, b) => a.pandId.localeCompare(b.pandId) || a.bearingDeg - b.bearingDeg);
fs.writeFileSync(OUT, `[\n${bays.map(b => ` ${JSON.stringify(b)}`).join(',\n')}\n]\n`);
console.log(`${bays.length} side bays of ${new Set(bays.map(b => b.pandId)).size} corner shops -> ${path.relative(process.cwd(), OUT)}; ${unread} sides without shop glass on a photo`);
