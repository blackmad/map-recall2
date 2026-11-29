// Probe one building footprint against the own ground: relief, riding surface, water, nearby decks.
//   npx tsx scripts/own-ground/probe-bridge-house.ts --pand=0363100012197936
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { GroundSurface } from '../../src/canalRecall/ownGround/surface.ts';
import { frontBase, footprintBase } from '../../src/canalRecall/ownGround/placement.ts';
import { bridgeHouseSeat } from '../../src/canalRecall/ownGround/bridgeHouses.ts';

const ROOT = 'public/data/extracts/amsterdam';
const flag = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const pand = flag('pand')!;
const at = flag('at')?.split(',').map(Number);
const store = new GroundStore(async path => { const file = join(ROOT, path); if (!existsSync(file)) throw new Error(path); const b = readFileSync(file); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); });
await store.init();
// find the ring
const tile = (lng: number, lat: number) => { const n = 2 ** 14; return [Math.floor((lng + 180) / 360 * n), Math.floor((1 - Math.asinh(Math.tan(lat * Math.PI / 180)) / Math.PI) / 2 * n)]; };
const [tx, ty] = tile(at![0], at![1]);
const fc = JSON.parse(gunzipSync(readFileSync(`${ROOT}/building-tiles/14/${tx}/${ty}.geojson.gz`)).toString());
const f = fc.features.find((f: any) => f.properties.id === `NL.IMBAG.Pand.${pand}`);
const ring: [number, number][] = f.geometry.type === 'Polygon' ? f.geometry.coordinates[0] : f.geometry.coordinates[0][0];
const local = ring.slice(0, -1).map(p => toLocal(p[0], p[1]));
const cx = local.reduce((s, p) => s + p[0], 0) / local.length, cy = local.reduce((s, p) => s + p[1], 0) / local.length;
const key = store.cellAt(cx, cy);
await store.ensureRelief([cx - 60, cy - 60, cx + 60, cy + 60]);
await store.prepareCell(key);
for (const [dx, dy] of [[0, 0], [-1, 0], [1, 0], [0, -1], [0, 1]]) { const [a, b] = key.split('_').map(Number); await store.waterCell(`${a + dx}_${b + dy}`); }
const s = store.surface;
console.log('pand', pand, 'props', JSON.stringify(f.properties), 'cell', key, 'centroid', cx.toFixed(1), cy.toFixed(1));
console.log('frontBase', JSON.stringify(frontBase(local, s.ground)), 'lowest', footprintBase(local, s.ground).base.toFixed(2));
console.log('waterZ', store.waterZ(cx, cy).toFixed(2));
for (const p of [...local, [cx, cy] as [number, number]]) console.log(' pt', p.map(v => v.toFixed(1)).join(','), 'ground', s.ground(p[0], p[1]).toFixed(2), 'height', s.height(p[0], p[1]).toFixed(2), 'deckW', s.deckWeight(p[0], p[1]).toFixed(2), 'wet', store.wetAt(p[0], p[1]));
for (const d of s.decks) {
  const [x0, y0, x1, y1] = d.profile.bbox;
  if (cx < x0 - 40 || cx > x1 + 40 || cy < y0 - 40 || cy > y1 + 40) continue;
  const l = GroundSurface.locate(d, cx, cy);
  console.log('deck', d.profile.id, d.profile.family, 'span', d.span.map(v => v.toFixed(1)), 'ends', d.ends.map(v => v.toFixed(2)), 'max z', Math.max(...d.z).toFixed(2), 'at centroid s', l.s.toFixed(1), 'lat', l.lateral.toFixed(1), 'hw', l.halfWidth.toFixed(1), 'z', l.z.toFixed(2));
}
console.log('seat', JSON.stringify(bridgeHouseSeat(local, { wet: (x, y) => store.wetAt(x, y) === true, decks: s.decks, waterZ: (x, y) => store.waterZ(x, y) })));
{
  const res = (store as any).waterResident as Map<string, any>;
  console.log('resident water', [...res.keys()], 'cellAt', store.cellAt(cx, cy));
  const { waterTest } = await import('../../src/canalRecall/ownGround/groundStore.ts');
  for (const [k, geo] of res) { const w = waterTest(geo.polygons, false); console.log(k, 'polys', geo.polygons.length, 'centroid wet', w(cx, cy), 'nearest poly bbox?'); }
}
{
  // Water just outside each wall.
  let area = 0; for (let i = 0; i < local.length; i++) { const a = local[i], b = local[(i + 1) % local.length]; area += a[0] * b[1] - b[0] * a[1]; }
  const out = area > 0 ? 1 : -1;
  for (let i = 0; i < local.length; i++) {
    const a = local[i], b = local[(i + 1) % local.length], len = Math.hypot(b[0] - a[0], b[1] - a[1]);
    if (len < 0.3) continue;
    const ux = (b[0] - a[0]) / len, uy = (b[1] - a[1]) / len, nx = uy * out, ny = -ux * out;
    const row = [0.2, 0.5, 1, 2, 3].map(d => { const x = (a[0] + b[0]) / 2 + nx * d, y = (a[1] + b[1]) / 2 + ny * d; return `${d}:${store.wetAt(x, y) ? 'W' : '-'}${s.ground(x, y).toFixed(1)}`; });
    console.log('wall', i, 'len', len.toFixed(1), 'normal', nx.toFixed(2), ny.toFixed(2), row.join(' '));
  }
}
