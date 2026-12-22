// The verges and islands (survey class berm, island) that climb a bank: we draw them in paving, and on 12 degrees and more that reads as
// a paved cliff (Barentszstraat, 52.38683,4.88115, David's note 1bf42726: the railway bank). The survey does not mark them `op_talud`,
// so bankFacings.json has none of them. Of the 389 this finds only the ones in GREEN are a bank: each was looked at on the air photo
// (2026-12-22); the others are carriageways, stairs, tunnel mouths and walls, where the climb is the height grid's own.
// They are added with `s: 1` (planted: with the strip along their line, bankFacings.ts) and the tone bush.
//
//   node --import tsx scripts/own-ground/stage-steep-berms.ts [--write] [--list]
import { readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { GroundStore, fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { STEEP_BANK, onFacing } from '../../src/canalRecall/ownGround/levels/slopePaving.ts';
import { bankFacingsIn } from '../../src/canalRecall/ownGround/bankFacings.ts';
import { decodeRoadCell } from '../../src/canalRecall/ownGround/roadCells.ts';

/** Least steep ground of a polygon that counts (m2), the sampling step, how near a track is beside a railway. */
const MIN_M2 = 10, STEP_M = 1, RAIL_M = 25;
const GREEN: ReadonlySet<string> = new Set([
  'steep.-1233.1809.55.31',
  'steep.-1314.1856.37.21',
  'steep.-1433.1927.27.16',
  'steep.2197.148.15.39',
  'steep.4230.-4131.11.10',
  'steep.4963.-5108.6.6',
  'steep.7420.-4704.15.15',
  'steep.7459.-4664.15.15',
]);
const FILE = 'src/canalRecall/ownGround/bankFacings.json';
type Bank = { id: string; g: [number, number][][]; t?: string; s?: 1 };
const read = async (p: string) => { const b = readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };
const store = new GroundStore(read, { roads: true, rails: true }); await store.init();
const inside = (rings: readonly (readonly (readonly number[])[])[], x: number, y: number): boolean => rings.reduce((on, r) => { let c = false; for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c; return on !== c; }, false);
const found = new Map<string, Bank>(), sum = { rail: 0, other: 0, railN: 0, otherN: 0 }; let green = 0;
for (const key of [...store.osmCells].sort()) {
  const road = await store.roadCell(key); if (!road) continue;
  await store.prepareCell(key);
  const tracks = (await Promise.all(GroundStore.neighbours(key).map(k => store.railCell(k).catch(() => [])))).flat().filter(w => w.kind !== 'tram').flatMap(w => w.points.slice(1).map((b, i) => [w.points[i], b] as const));
  const h = (x: number, y: number) => store.surface.relief(x, y);
  for (const s of decodeRoadCell(road).surfaces) {
    if ((s.c !== 'berm' && s.c !== 'island') || s.h !== 0) continue;
    const xs = s.rings[0].map(p => p[0]), ys = s.rings[0].map(p => p[1]), box = [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], marked = bankFacingsIn(box, toLocal);
    let m2 = 0, cx = 0, cy = 0;
    for (let x = box[0] + STEP_M / 2; x < box[2]; x += STEP_M) for (let y = box[1] + STEP_M / 2; y < box[3]; y += STEP_M) {
      if (!inside(s.rings, x, y) || onFacing(marked, x, y)) continue;
      if (Math.hypot(h(x + 1, y) - h(x - 1, y), h(x, y + 1) - h(x, y - 1)) / 2 < STEEP_BANK) continue;
      m2 += STEP_M * STEP_M; cx += x; cy += y;
    }
    if (m2 < MIN_M2) continue;
    const id = `steep.${Math.round(box[0])}.${Math.round(box[1])}.${Math.round(box[2] - box[0])}.${Math.round(box[3] - box[1])}`; if (found.has(id)) continue;
    cx /= m2; cy /= m2;
    const rail = tracks.some(([a, b]) => { const dx = b[0] - a[0], dy = b[1] - a[1], t = Math.max(0, Math.min(1, ((cx - a[0]) * dx + (cy - a[1]) * dy) / (dx * dx + dy * dy || 1))); return Math.hypot(a[0] + t * dx - cx, a[1] + t * dy - cy) <= RAIL_M; });
    // Under or over the tracks (a passage, a stair): not the bank's face.
    const crosses = tracks.some(([a, b]) => { for (let t = 0; t <= 1; t += Math.min(1, 1 / (Math.hypot(b[0] - a[0], b[1] - a[1]) || 1))) { if (inside(s.rings, a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t)) return true; if (t === 1) break; } return false; });
    sum[rail ? 'rail' : 'other'] += m2; sum[rail ? 'railN' : 'otherN']++;
    if (process.argv.includes('--list')) console.log(id, fromLocal(cx, cy).map(v => v.toFixed(5)).reverse().join(), `${m2} m2`, rail ? (crosses ? 'over or under a track' : 'beside a track') : '');
    if (!GREEN.has(id)) continue;
    green += m2;
    found.set(id, { id, g: s.rings.map(r => r.map(p => { const q = fromLocal(p[0], p[1]); return [Math.round(q[0] * 1e6) / 1e6, Math.round(q[1] * 1e6) / 1e6] as [number, number]; })), t: 'bush', s: 1 });
  }
  const [x0, y0] = store.cellRect(key); store.evictRelief(x0, y0, 3000);
}
console.log(`${sum.railN} within ${RAIL_M} m of a track, ${Math.round(sum.rail)} m2 steeper than 12 degrees; ${sum.otherN} elsewhere, ${Math.round(sum.other)} m2; ${found.size} of them green banks, ${green} m2`);
for (const id of GREEN) if (!found.has(id)) { console.log(`FAIL ${id} is gone: look at the place again`); process.exitCode = 1; }
if (process.argv.includes('--write')) {
  const kept = (JSON.parse(readFileSync(FILE, 'utf8')) as Bank[]).filter(b => !b.s);
  writeFileSync(FILE, `[\n${[...kept, ...[...found.values()].sort((a, b) => (a.id < b.id ? -1 : 1))].map(b => JSON.stringify(b)).join(',\n')}\n]\n`); console.log(`${found.size} added to ${kept.length}`);
}
