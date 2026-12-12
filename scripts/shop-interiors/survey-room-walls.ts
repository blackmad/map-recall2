// Lane shop-interiors-20261211 (note 816c73b2, HEMA Kinkerstraat 313): which shop rooms can a rider see?
// For every pand with a shop template, builds its rooms chunk (the near-room tier) with the real streets around it,
// with the corner wrap off and on, and reports:
//  - rooms on a wall with no street in front of it (never seen from a street);
//  - corner shops whose front reaches a corner, so their second street showed only painted shop cells (no glass, no
//    room) until the wrap (shopCornerWrap.ts).
//   npx tsx scripts/shop-interiors/survey-room-walls.ts [--out <json>] [--limit N]
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gunzipSync } from 'node:zlib';
import { SegmentGrid, streetSegments } from '../../src/canalRecall/streetFronts.ts';
import { ORIGIN, buildFeatureChunk, asPolygons } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { decorateShopTemplate, decorateShopfront, setShopTemplates, setShopfronts } from '../../src/canalRecall/shopfronts.ts';

const BASE = 'public/data/extracts/amsterdam';
const arg = (k: string) => { const i = process.argv.indexOf(k); return i > 0 ? process.argv[i + 1] : undefined; };
const OUT = arg('--out'), LIMIT = Number(arg('--limit') ?? Infinity);
const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const g = globalThis as { __canalRecallShop3dInteriors?: boolean; __canalRecallShopCornerWrap?: boolean };
g.__canalRecallShop3dInteriors = true;

setShopTemplates(JSON.parse(readFileSync(`${BASE}/shop-templates.json`, 'utf8')));
setShopfronts(JSON.parse(readFileSync(`${BASE}/shopfronts.json`, 'utf8')));
const paths: Array<{ highway?: string; points: Array<[number, number]> }> = [];
for (const file of readdirSync(`${BASE}/own-ground-osm-v1/cells`)) {
  for (const way of JSON.parse(gunzipSync(readFileSync(`${BASE}/own-ground-osm-v1/cells/${file}`)).toString()).ways ?? []) paths.push({ highway: way.tags?.highway, points: way.g });
}
const grid = new SegmentGrid(streetSegments(paths, ORIGIN), 50);
const segDist = (ax: number, ay: number, bx: number, by: number, x: number, y: number) => {
  const dx = bx - ax, dy = by - ay, l2 = dx * dx + dy * dy, t = l2 ? Math.max(0, Math.min(1, ((x - ax) * dx + (y - ay) * dy) / l2)) : 0;
  return Math.hypot(x - ax - dx * t, y - ay - dy * t);
};
/** A street within STREET_M of a point 1 m outside the wall's middle, on the wall's outer side. */
const STREET_M = 30;
/** The survey area [west, south, east, north]: inside the A10 ring, south of the IJ. */
const AREA = [4.83, 52.33, 4.96, 52.383] as const;
const near = (x0: number, y0: number, x1: number, y1: number, pad: number) => { const out: number[] = []; for (const i of grid.near(x0 - pad, y0 - pad, x1 + pad, y1 + pad)) out.push(grid.segs[i * 4], grid.segs[i * 4 + 1], grid.segs[i * 4 + 2], grid.segs[i * 4 + 3]); return out; };

type Row = { id: string; template: string; word?: string; at: [number, number]; roomVerts: number; wrapVerts: number; unseen: boolean; wallM: number };
const rows: Row[] = [];
const seen = new Set<string>();
let pands = 0;
const dir = `${BASE}/building-tiles/14`;
outer: for (const x of readdirSync(dir)) for (const f of readdirSync(join(dir, x))) {
  const tile = JSON.parse(gunzipSync(readFileSync(join(dir, x, f))).toString());
  for (const raw of tile.features ?? []) {
    const id = String(raw.properties?.id ?? '');
    if (seen.has(id)) continue;
    const ft = decorateShopfront(decorateShopTemplate(raw));
    const tpl = ft.properties.shopTemplate as [string, number, number, string?] | undefined;
    if (!tpl) continue;
    seen.add(id);
    // The ridden city: inside the A10 ring, south of the IJ (the street extract's coverage).
    if (!(tpl[1] >= AREA[0] && tpl[1] <= AREA[2] && tpl[2] >= AREA[1] && tpl[2] <= AREA[3])) continue;
    if (++pands > LIMIT) break outer;
    const ring = asPolygons(ft.geometry)[0]?.[0] ?? [];
    let bx0 = Infinity, by0 = Infinity, bx1 = -Infinity, by1 = -Infinity;
    const pts = ring.map(([lng, lat]) => [(lng - ORIGIN.lng) * kx, (lat - ORIGIN.lat) * KY] as [number, number]);
    for (const [px, py] of pts) { bx0 = Math.min(bx0, px); by0 = Math.min(by0, py); bx1 = Math.max(bx1, px); by1 = Math.max(by1, py); }
    const streets = Float32Array.from(near(bx0, by0, bx1, by1, 60));
    const build = (wrap: boolean) => { g.__canalRecallShopCornerWrap = wrap; return buildFeatureChunk([ft as never], 'photo', 'rooms', streets); };
    let off, on;
    try { off = build(false); on = build(true); } catch { continue; }
    if (!off.vertexCount) continue;
    // The wall under the rooms' middle: the footprint edge nearest their centroid.
    let cx = 0, cy = 0;
    for (let i = 0; i < off.vertexCount; i++) { cx += off.positions[i * 3]; cy += off.positions[i * 3 + 1]; }
    cx /= off.vertexCount; cy /= off.vertexCount;
    let best = { d: Infinity, i: -1 };
    for (let i = 1; i < pts.length; i++) { const d = segDist(pts[i - 1][0], pts[i - 1][1], pts[i][0], pts[i][1], cx, cy); if (d < best.d) best = { d, i }; }
    let unseen = false, wallM = 0;
    if (best.i > 0) {
      const [ax, ay] = pts[best.i - 1], [bx, by] = pts[best.i], len = Math.hypot(bx - ax, by - ay);
      wallM = len;
      const mx = (ax + bx) / 2, my = (ay + by) / 2, nx = (by - ay) / len, ny = -(bx - ax) / len;
      // Outward: away from the footprint's centre.
      const ox = (bx0 + bx1) / 2, oy = (by0 + by1) / 2, s = (mx - ox) * nx + (my - oy) * ny >= 0 ? 1 : -1;
      const qx = mx + s * nx, qy = my + s * ny;
      let dmin = Infinity;
      for (let i = 0; i < streets.length; i += 4) {
        const d = segDist(streets[i], streets[i + 1], streets[i + 2], streets[i + 3], qx, qy);
        const px = (streets[i] + streets[i + 2]) / 2 - qx, py = (streets[i + 1] + streets[i + 3]) / 2 - qy;
        if (d < dmin && px * s * nx + py * s * ny > -2) dmin = d;
      }
      unseen = dmin > STREET_M;
    }
    rows.push({ id, template: tpl[0], ...(tpl[3] ? { word: tpl[3] } : {}), at: [tpl[1], tpl[2]], roomVerts: off.vertexCount, wrapVerts: on.vertexCount - off.vertexCount, unseen, wallM: +wallM.toFixed(1) });
  }
}
const withRooms = rows.length, unseen = rows.filter(r => r.unseen), wrapped = rows.filter(r => r.wrapVerts > 0);
console.log(`template pands ${pands}; with rooms ${withRooms}; rooms on a wall with no street within ${STREET_M} m: ${unseen.length}; corner fronts the wrap adds a second street front to: ${wrapped.length} (+${wrapped.reduce((s, r) => s + r.wrapVerts, 0)} room vertices city-wide)`);
const byT = (list: Row[]) => Object.entries(list.reduce<Record<string, number>>((a, r) => ((a[r.template] = (a[r.template] ?? 0) + 1), a), {})).sort((a, b) => b[1] - a[1]).slice(0, 8).map(([k, n]) => `${k} ${n}`).join(', ');
console.log('wrapped by template:', byT(wrapped));
console.log('unseen by template:', byT(unseen));
const hema = rows.find(r => r.id === 'NL.IMBAG.Pand.0363100012093995');
if (hema) console.log('HEMA Kinkerstraat 313:', JSON.stringify(hema));
if (OUT) writeFileSync(OUT, JSON.stringify({ pands, withRooms, unseen, wrapped }, null, 1));
