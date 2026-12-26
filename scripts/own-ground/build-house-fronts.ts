// The houses that stand higher than the pavement before their own street wall, and where those walls are:
//   node --max-old-space-size=8192 --import tsx scripts/own-ground/build-house-fronts.ts [--write]
// Per ground-standing building without a shop: its street walls (streetFronts.ts streetDistance over streets-routing.json,
// other buildings blocking the view); where ownGround/shopBase.ts sets it down by DROP_MIN_M or more, the walls' middles
// go into house-fronts.json (src/canalRecall/houseFronts.ts). Without --write it only prints the counts.
// After a change of the relief, the building tiles or the shop rows: run it again.
import { readFileSync, readdirSync, existsSync, writeFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { join } from 'node:path';
import { GroundStore, toLocal, fromLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { frontBase } from '../../src/canalRecall/ownGround/placement.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';

const ROOT = 'public/data/extracts/amsterdam';
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

type B = { id: string; ring: Vec2[]; bb: [number, number, number, number]; height: number };
const DROP_MIN_M = 0.15, STREET_MAX_M = 25;
const buildings: B[] = [], seen = new Set<string>();
const zdir = join(ROOT, 'building-tiles/14');
for (const x of readdirSync(zdir).filter(n => /^\d+$/.test(n))) for (const f of readdirSync(join(zdir, x)).filter(n => n.endsWith('.geojson.gz'))) {
  const { features } = JSON.parse(gunzipSync(readFileSync(join(zdir, x, f))).toString()) as { features: { properties: Record<string, unknown>; geometry: { type: string; coordinates: any } }[] };
  for (const ft of features) {
    const id = String(ft.properties.id ?? ''); if (!id || seen.has(id)) continue; seen.add(id);
    if (Number(ft.properties.minHeight ?? 0) >= 0.5) continue;
    const r = ft.geometry.type === 'Polygon' ? ft.geometry.coordinates[0] : ft.geometry.type === 'MultiPolygon' ? ft.geometry.coordinates[0][0] : null;
    if (!r || r.length < 4) continue;
    const ring = (r as [number, number][]).map(q => toLocal(q[0], q[1]) as Vec2);
    if (ring[0][0] === ring[ring.length - 1][0] && ring[0][1] === ring[ring.length - 1][1]) ring.pop();
    const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
    buildings.push({ id: id.replace('NL.IMBAG.Pand.', ''), ring, bb: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], height: Number(ft.properties.height ?? 0) });
  }
}
const store = new GroundStore(read, { parks: true, roads: true, rails: true });
await store.init();
const all = buildings.reduce((m, b) => [Math.min(m[0], b.bb[0]), Math.min(m[1], b.bb[1]), Math.max(m[2], b.bb[2]), Math.max(m[3], b.bb[3])], [Infinity, Infinity, -Infinity, -Infinity]);

import { SegmentGrid, streetDistance, streetSegments } from '../../src/canalRecall/streetFronts.ts';
import { HOUSE_FRONTS_FILE } from '../../src/canalRecall/houseFronts.ts';
import { frontPointsOf, shopFrontBase, YARD_BURY_M } from '../../src/canalRecall/ownGround/shopBase.ts';
const shops = JSON.parse(readFileSync(join(ROOT, 'shop-templates.json'), 'utf8')) as any;
const routing = JSON.parse(readFileSync(join(ROOT, 'streets-routing.json'), 'utf8')) as any; const ways = (Array.isArray(routing) ? routing : routing.streets ?? routing.ways) as any[];
const O = { lng: 4.9, lat: 52.37 }, raw = streetSegments(ways.flatMap(w => (w.paths ?? (w.path ? [w.path] : [])).map((p: any) => ({ highway: w.highway, points: p.map(([la, ln]: number[]) => [ln, la]) }))), O);
const kx = 111_320 * Math.cos(O.lat * Math.PI / 180), segs = new Float32Array(raw.length); for (let i = 0; i < raw.length; i += 2) { const p = toLocal(O.lng + raw[i] / kx, O.lat + raw[i + 1] / 110_540); segs[i] = p[0]; segs[i + 1] = p[1]; }
const streets = new SegmentGrid(segs as any, 200), ws: number[] = [], own: number[] = [];
buildings.forEach((b, bi) => b.ring.forEach((a, k) => { const c = b.ring[(k + 1) % b.ring.length]; ws.push(a[0], a[1], c[0], c[1]); own.push(bi); }));
const walls = new SegmentGrid(ws, 25, own);
await store.ensureRelief([all[0], all[1], all[2], all[3]]); const g = store.surface.ground, rows: any[] = [], shopRows: any[] = []; let n = 0, shopN = 0, shopDown = 0;
for (const [bi, b] of buildings.entries()) {
  const row = shops.buildings['NL.IMBAG.Pand.' + b.id], units = shops.units?.['NL.IMBAG.Pand.' + b.id];
  let shop: Vec2[] | null = null, shopBase = 0;
  if (row) {
    if (!store.hasRelief(b.ring[0][0], b.ring[0][1])) continue;
    const at = frontPointsOf({ shopTemplate: row, ...(units ? { shopUnits: units } : {}) })!, base = frontBase(b.ring, g).base;
    shop = at.map(p => toLocal(p[0], p[1]) as Vec2); shopBase = shopFrontBase(b.ring, shop, base, g, undefined, at.level);
    shopN++; if (base - shopBase > DROP_MIN_M) shopDown++;
    if (at.level) continue;
  }
  // A piece of a building (`part:`, `passage:`) keeps the level of its other pieces.
  if (b.height < 5 || !/^\d{16}$/.test(b.id)) continue; if (!b.ring.every(p => store.reliefCovered(p[0], p[1]) && store.hasRelief(p[0], p[1]))) continue;
  let area = 0; b.ring.forEach((a, k) => { const c = b.ring[(k + 1) % b.ring.length]; area += a[0] * c[1] - c[0] * a[1]; }); const out = area > 0 ? 1 : -1;
  const fronts: { d: number; p: Vec2 }[] = [];
  b.ring.forEach((a, k) => {
    const c = b.ring[(k + 1) % b.ring.length], L = Math.hypot(c[0] - a[0], c[1] - a[1]);
    if (L < 2.4) return;
    const nx = (c[1] - a[1]) / L * out, ny = -(c[0] - a[0]) / L * out, d = streetDistance({ x0: a[0], y0: a[1], x1: c[0], y1: c[1], nx, ny } as any, streets, walls, bi);
    if (d < STREET_MAX_M) fronts.push({ d, p: [(a[0] + c[0]) / 2, (a[1] + c[1]) / 2] });
  });
  if (shop) {
    // A shop held up by its yard alone: with every street wall kept above its pavement, the yard walls may go under as a house's do.
    const drop = shopBase - shopFrontBase(b.ring, [...shop, ...fronts.map(f => f.p)], frontBase(b.ring, g).base, g, YARD_BURY_M);
    if (fronts.length && drop > DROP_MIN_M) { shopRows.push({ id: b.id, drop, at: fronts.flatMap(f => fromLocal(f.p[0], f.p[1]).map(v => +v.toFixed(6))) }); }
    continue;
  }
  if (!fronts.length) continue;
  n++;
  const base = frontBase(b.ring, g).base, drop = base - shopFrontBase(b.ring, fronts.map(f => f.p), base, g, YARD_BURY_M);
  if (drop > DROP_MIN_M) rows.push({ id: b.id, drop, at: fronts.flatMap(f => fromLocal(f.p[0], f.p[1]).map(v => +v.toFixed(6))) });
}
console.log(shopN, 'shops; set down more than 0.15 m:', shopDown);
console.log(n, 'houses with a street wall; set down more than 0.15 m:', rows.length); for (const t of [.25, .35, .5, 1]) console.log(t, rows.filter(r => r.drop > t).length);
console.log('shops held up by a yard:', shopRows.length); for (const t of [.25, .35, .5, .8]) console.log(t, shopRows.filter(r => r.drop > t).length);
if (process.argv.includes('--list')) for (const r of shopRows.sort((a, b) => b.drop - a.drop)) console.log(r.id, r.drop.toFixed(2));
if (process.argv.includes('--write')) {
  rows.push(...shopRows);
  rows.sort((a, b) => (a.id < b.id ? -1 : 1));
  writeFileSync(join(ROOT, HOUSE_FRONTS_FILE), JSON.stringify({ version: 1, buildings: Object.fromEntries(rows.map(r => [r.id, r.at])) }) + '\n');
}
