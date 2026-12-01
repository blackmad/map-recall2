// Trees and street furniture on water (audit lane systemic-browse-20261201). Every municipal tree
// (municipal-trees) and street-furniture item (street-furniture) is tested against the own ground's water polygons
// (GroundStore.wetAt, the water the ground draws), twice:
//   at   its own lng/lat, in the ground's linear frame (toLocal), the way the data says;
//   drawn where the tree / furniture layer actually puts it: those layers place each point by true Web Mercator
//        (MercatorCoordinate.fromLngLat, inventory-trees-source.js / street-furniture-source.js) while the ground
//        and the buildings use the linear local frame (buildingProjectionScale.ts buildingMercatorFromLocal), so a
//        point drifts north/south against the ground by mercatorDriftM(lat) (0.5 m in the Pijp, 1.3 m at the Zuidas,
//        ~4.5 m in Zuidoost).
// Points the game would drop anyway are not modelled here; the counts are what the data hands the layers.
//   npx tsx scripts/audit/wet-points.ts [--box=w,s,e,n] [--out=artifacts/systemic-browse/wet-points.json] [--before]
import { existsSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { buildingFrameMercatorOf, frameMercatorOf, metresBetween } from '../../src/canalRecall/rendererShared/worldFrame.ts';

const ROOT = 'public/data/extracts/amsterdam';
const flag = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const [W, S, E, N] = (flag('box') ?? '4.75,52.28,5.08,52.43').split(',').map(Number);
const OUT = flag('out') ?? 'artifacts/systemic-browse/wet-points.json';
// Since lane point-frame-20261201 the layers draw through rendererShared/worldFrame.ts (no drift): "drawn" is that.
// --before models the exact-Mercator layers this audit found (mercatorDriftM).
const BEFORE = process.argv.includes('--before');
const drawnDriftM = (lng: number, lat: number) => BEFORE ? mercatorDriftM(lat) : metresBetween(buildingFrameMercatorOf(lng, lat), frameMercatorOf(lng, lat), lat).north;

/** North offset (m) of a point drawn by true Web Mercator against the linear local frame anchored at 4.9, 52.37
 *  (110,540 m per degree north, compensated to the equatorial sphere at the origin). Positive: drawn north. */
export function mercatorDriftM(lat: number, lat0 = 52.37): number {
  const R = 6_378_137, rad = Math.PI / 180;
  const y = (l: number) => Math.log(Math.tan(Math.PI / 4 + (l * rad) / 2));
  // The linear frame maps lat linearly through the Mercator slope at lat0: y0 + y'(lat0) (lat - lat0).
  const linear = y(lat0) + (lat - lat0) * rad / Math.cos(lat0 * rad);
  return (y(lat) - linear) * R * Math.cos(lat * rad);
}

if (process.argv[1]?.endsWith('wet-points.ts')) {
  const store = new GroundStore(async path => { const file = join(ROOT, path); if (!existsSync(file)) throw new Error(path); const b = readFileSync(file); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); });
  await store.init();
  const read = (dir: string, field: string) => readdirSync(join(ROOT, dir, 'tiles')).flatMap(f => (JSON.parse(gunzipSync(readFileSync(join(ROOT, dir, 'tiles', f))).toString())[field] ?? []) as any[]);
  const sets = { trees: read('municipal-trees', 'trees'), furniture: read('street-furniture', 'items') };
  const report: any = { box: [W, S, E, N], drift: Object.fromEntries([52.30, 52.33, 52.35, 52.37, 52.39, 52.41].map(l => [l, +mercatorDriftM(l).toFixed(2)])) };
  for (const [name, pts] of Object.entries(sets)) {
    let n = 0, unknown = 0, wetAt = 0, wetDrawn = 0;
    const byKind = new Map<string, [number, number]>(), sample: any[] = [];
    for (const p of pts) {
      if (!(p.lng >= W && p.lng <= E && p.lat >= S && p.lat <= N)) continue;
      const [x, y] = toLocal(p.lng, p.lat);
      const key = store.cellAt(x, y);
      await store.waterCell(key); // memoised per cell
      const a = store.wetAt(x, y);
      if (a === undefined) { unknown++; continue; }
      n++;
      const b = store.wetAt(x, y + drawnDriftM(p.lng, p.lat));
      const k = p.kind ?? p.type ?? 'tree', c = byKind.get(k) ?? [0, 0];
      if (a) { wetAt++; c[0]++; }
      if (b) { wetDrawn++; c[1]++; if (!a && sample.length < 30) sample.push({ id: p.id, kind: k, lng: p.lng, lat: p.lat, driftM: +drawnDriftM(p.lng, p.lat).toFixed(2) }); }
      byKind.set(k, c);
      if (a && sample.length < 30) sample.push({ id: p.id, kind: k, lng: p.lng, lat: p.lat, wetInData: true });
    }
    report[name] = { tested: n, noWaterCell: unknown, wetAtData: wetAt, wetWhereDrawn: wetDrawn, byKind: Object.fromEntries([...byKind].filter(([, c]) => c[0] || c[1])), sample };
    console.log(name, JSON.stringify({ tested: n, noWaterCell: unknown, wetAtData: wetAt, wetWhereDrawn: wetDrawn }));
  }
  writeFileSync(OUT, JSON.stringify(report, null, 1));
}
