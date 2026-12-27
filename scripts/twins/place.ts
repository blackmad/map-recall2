/**
 * Puts every design on its houses: one GLB per design and ground storey, and a line per house in the building-types list.
 *
 *   node --import tsx scripts/twins/place.ts            what would change
 *   node --import tsx scripts/twins/place.ts --publish  writes public/canal-drive/building-types/
 *
 * The front stands on the house's own street wall (the wall photos.ts photographs), stretched to its length; the height is the design's.
 */
import fs from 'node:fs';
import path from 'node:path';
import {findPands, neighbourhood, normId, rdToLngLat} from '../pand-reference/core.ts';
import {pickWall} from '../pand-reference/select.ts';
import {localFrame} from '../landmarks/frontPhoto.ts';
import {writeTypeGlb} from '../../src/canalRecall/buildingTypes/glb.ts';
import type {RuntimeInstance} from '../../src/canalRecall/buildingTypes/runtime.ts';
import {designs} from './designs/index.ts';
import {unitOf} from './house.ts';
import {rows} from './rows.ts';

const OUT = 'public/canal-drive/building-types', publish = process.argv.includes('--publish'), STRETCH = 0.12, OURS = 'twins-';
const list = JSON.parse(fs.readFileSync(path.join(OUT, 'instances.json'), 'utf8')) as RuntimeInstance[], others = list.filter(i => !i.area?.startsWith(OURS)), taken = new Set(others.map(i => i.pand));
// a building type has no live shop: a house with one keeps its own front
const shops = new Set((JSON.stringify(JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-anchors.json', 'utf8'))).match(/0363100\d{9}/g)) ?? []);
const all = rows.flatMap(r => r.twins.map(t => ({...t, row: r}))), found = await findPands(all.map(t => normId(t.pand)));
const units = new Map<string, () => ReturnType<typeof unitOf>>(), placed: RuntimeInstance[] = [], wrong: string[] = [];
for (const t of all) {
  const d = designs.find(x => x.id === t.row.design), fp = found.get(normId(t.pand)), name = `${t.row.design} ${t.no ?? t.pand}`;
  if (!d) throw new Error(`no design ${t.row.design}`);
  if (!fp) { wrong.push(`${name}: not in the building tiles`); continue; }
  if (shops.has(t.pand)) { wrong.push(`${name}: holds a live shop`); continue; }
  if (taken.has(t.pand)) { wrong.push(`${name}: placed already`); continue; }
  taken.add(t.pand);
  const mid = {x: fp.ring.reduce((s, p) => s + p.x, 0) / fp.ring.length, y: fp.ring.reduce((s, p) => s + p.y, 0) / fp.ring.length};
  const {wall, note} = await pickWall(fp, await neighbourhood(mid));
  if (!wall) { wrong.push(`${name}: ${note}`); continue; }
  const f = localFrame(rdToLngLat(mid));
  let a = f.fromRd(wall.a), b = f.fromRd(wall.b), len = Math.hypot(b[0] - a[0], b[1] - a[1]);
  if (len < d.W * (1 - STRETCH)) {
    // the register draws a small step in some fronts: then the whole width of the house along that wall counts
    const u = [(b[0] - a[0]) / len, (b[1] - a[1]) / len], o = a, along = fp.ring.map(p => f.fromRd(p)).map(([x, z]) => (x - o[0]) * u[0] + (z - o[1]) * u[1]), lo = Math.min(...along), hi = Math.max(...along);
    [a, b, len] = [[o[0] + u[0] * lo, o[1] + u[1] * lo], [o[0] + u[0] * hi, o[1] + u[1] * hi], hi - lo];
  }
  const sx = len / d.W;
  if (Math.abs(sx - 1) > STRETCH) { wrong.push(`${name}: front of ${len.toFixed(2)} m for a design of ${d.W} m`); continue; }
  // out of the wall towards the street, in east and south
  const n = [-(b[1] - a[1]) / len, (b[0] - a[0]) / len], D = d.deep ?? 11, ground = t.ground ?? Object.keys(d.grounds)[0];
  const at = rdToLngLat(f.toRd([(a[0] + b[0]) / 2 - n[0] * D / 2, (a[1] + b[1]) / 2 - n[1] * D / 2])), bearing = Math.atan2(n[0], -n[1]) * 180 / Math.PI;
  const unit = ['twin', d.id, ground, ...(t.tint ? [t.tint.slice(1)] : []), ...(t.mirror ? ['mirror'] : [])].join('__');
  units.set(unit, () => unitOf(d, ground, t.mirror, t.tint));
  placed.push({pand: t.pand, unit, anchor: [+at[0].toFixed(8), +at[1].toFixed(8)], northOffsetDegrees: +((bearing + 180) % 360).toFixed(3), scale: [+sx.toFixed(4), 1, 1], variant: 'brick', groundAltitudeMetres: 0, area: t.row.area});
}
// one ground height serves one area, so a long street becomes several
for (const area of new Set(placed.map(i => i.area))) {
  const list = placed.filter(i => i.area === area), far = (p: RuntimeInstance, q: RuntimeInstance) => Math.hypot((p.anchor[0] - q.anchor[0]) * 67900, (p.anchor[1] - q.anchor[1]) * 111300);
  const end = list.reduce((m, i) => far(i, list[0]) > far(m, list[0]) ? i : m, list[0]), AREA_M = 70;
  for (const i of list) i.area = `${area}-${Math.floor(far(i, end) / AREA_M) + 1}`;
}
let bytes = 0;
const old = fs.readdirSync(OUT).filter(x => x.startsWith('twin__'));
for (const [unit, make] of units) {
  const {mesh, nominal} = make(), glb = await writeTypeGlb(unit, mesh, {nominal});
  bytes += glb.bytes.length;
  if (publish) fs.writeFileSync(path.join(OUT, `${unit}.glb`), glb.bytes);
}
if (publish) {
  for (const x of old) if (!units.has(x.slice(0, -4))) fs.unlinkSync(path.join(OUT, x));
  fs.writeFileSync(path.join(OUT, 'instances.json'), JSON.stringify([...others, ...placed]) + '\n');
}
for (const w of wrong) console.log(w);
console.log(`${placed.length} houses with ${units.size} models of ${new Set(placed.map(p => p.unit.split('__')[1])).size} designs, ${Math.round(bytes / 1024)} kB${publish ? ', published' : ''}`);
