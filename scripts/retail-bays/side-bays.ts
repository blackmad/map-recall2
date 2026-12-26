/**
 * The side streets of corner shops in custom models (sideBays.ts), staged for build.ts.
 *
 *   node --import tsx scripts/kit-retail/kit-retail.ts --slot-sides=artifacts/kit-retail/slot-sides.json
 *   node --import tsx scripts/retail-bays/side-bays.ts [--in=artifacts/kit-retail/slot-sides.json]
 *
 * Only a side a street photo shows with shop glass takes part (data/kit-retail/side-face-reads.json: `shop`, or `partial`
 * as far as it was read), so a new corner stays a wall until somebody has looked.
 */
import fs from 'node:fs';
import path from 'node:path';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { joinSides, type SideBay } from '../../src/canalRecall/retailBays/sideBays.ts';

type P2 = [number, number];
interface Row { pandId: string; address?: string; sides: Array<{ a: P2; b: P2; n: P2; lengthM: number; bearingDeg: number; read?: string }> }
/** Under this a side is a pier, not a shop front (m). */
const MIN_M = 2.4;
const file = process.argv.find(a => a.startsWith('--in='))?.slice(5) ?? 'artifacts/kit-retail/slot-sides.json';
const OUT = path.resolve(import.meta.dirname, 'side-bays.json');
const rows = JSON.parse(fs.readFileSync(file, 'utf8')) as Row[], bays: SideBay[] = [];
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
bays.sort((a, b) => a.pandId.localeCompare(b.pandId) || a.bearingDeg - b.bearingDeg);
fs.writeFileSync(OUT, `[\n${bays.map(b => ` ${JSON.stringify(b)}`).join(',\n')}\n]\n`);
console.log(`${bays.length} side bays of ${new Set(bays.map(b => b.pandId)).size} corner shops -> ${path.relative(process.cwd(), OUT)}; ${unread} sides without shop glass on a photo`);
