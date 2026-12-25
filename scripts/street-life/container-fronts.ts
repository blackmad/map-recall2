// Which way the underground waste containers of the game look, from the street panoramas (lane street-realism, 2026-12-23).
// The register does not say; the game turned every opening away from the street, a guess. After read-bins.ts --containers and
// container-model.py:
//
//   npx tsx scripts/street-life/container-fronts.ts container.csv type.csv [--write] [--list]
//
// Writes `front` (compass bearing) into the street-furniture tiles, square to the container's own row. A container whose photos are
// unsure takes the side most of its row was read to look; a row nobody read keeps the guess. Run it again after
// scripts/street-furniture/build.ts.
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import type { FurnitureRecord } from '../../src/canalRecall/streetFurniture/extract.ts';
import { facing, type Look } from '../../src/canalRecall/streetFurniture/frontReading.ts';
import { containerYaw } from '../../src/canalRecall/streetFurniture/placement.ts';
import { containerRecords } from './containerRecords.ts';

const READ = 'artifacts/street-life/containers', DIR = 'public/data/extracts/amsterdam/street-furniture', RAD = Math.PI / 180;
const records = containerRecords(readFileSync(process.argv[2], 'utf8'), readFileSync(process.argv[3], 'utf8')), looks = new Map<string, Look[]>();
for (const f of readdirSync(READ).filter(n => n.endsWith('.look.json'))) {
  const list = JSON.parse(readFileSync(`${READ}/${f.replace('.look', '')}`, 'utf8')) as [number, number, number, number][], seen = JSON.parse(readFileSync(`${READ}/${f}`, 'utf8')) as [number, number, number][];
  list.forEach(([i, x, y], k) => { const r = records[i], [cos, sin, there] = seen[k], l = looks.get(r.id) ?? looks.set(r.id, []).get(r.id)!; l.push({ back: Math.atan2(y - r.rd[1], x - r.rd[0]), cos: cos / 100, sin: sin / 100, there: there / 100 }); });
}
const index = JSON.parse(readFileSync(`${DIR}/index.json`, 'utf8')) as { tiles: { url: string; bytes: number }[] }, tiles = index.tiles.map(t => ({ t, body: JSON.parse(gunzipSync(readFileSync(`${DIR}/${t.url}`)).toString()) }));
const itemsOf = (b: any): FurnitureRecord[] => b.items ?? b.records ?? b, all = tiles.flatMap(t => itemsOf(t.body)).filter(r => r.kind === 'container' && r.form !== 'above');
/** The front as radians ccw from east that the game would guess. */
const guess = (r: FurnitureRecord) => { const { front: _front, ...rest } = r; return containerYaw(rest) + Math.PI / 2; };
const rows = new Map<string, { r: FurnitureRecord; a: number | null }[]>(), count = { containers: all.length, photos: 0, read: 0, fromRow: 0, turned: 0, asGuessed: 0, sideways: 0 }, list: unknown[] = [];
for (const r of all) { const l = looks.get(r.id), a = l ? facing(guess(r), l) : null; if (l) count.photos++; const k = r.cluster ?? r.id, g = rows.get(k); if (g) g.push({ r, a }); else rows.set(k, [{ r, a }]); }
for (const row of rows.values()) {
  const said = row.flatMap(q => q.a === null ? [] : [q.a]), x = said.reduce((s, a) => s + Math.cos(a), 0), y = said.reduce((s, a) => s + Math.sin(a), 0), most = said.length > 1 && Math.hypot(x, y) / said.length > 0.9 ? Math.atan2(y, x) : null;
  for (const { r, a } of row) {
    delete r.front; const to = a ?? most; if (to === null) continue;
    if (a === null) count.fromRow++; else count.read++;
    const turn = ((Math.round((to - guess(r)) / (Math.PI / 2)) % 4) + 4) % 4; count[turn === 0 ? 'asGuessed' : turn === 2 ? 'turned' : 'sideways']++;
    r.front = Math.round(((90 - to / RAD) % 360 + 360) % 360) % 360; list.push([r.lng, r.lat, a === null ? 'row' : 'read', r.front, r.id, turn]);
  }
}
console.log(count);
if (process.argv.includes('--list')) writeFileSync('artifacts/street-life/container-fronts.json', JSON.stringify(list));
if (process.argv.includes('--write')) { for (const { t, body } of tiles) { const z = gzipSync(JSON.stringify(body), { level: 9 }); t.bytes = z.length; writeFileSync(`${DIR}/${t.url}`, z); } if (existsSync(`${DIR}/index.json`)) writeFileSync(`${DIR}/index.json`, `${JSON.stringify(index, null, 2)}\n`); }
