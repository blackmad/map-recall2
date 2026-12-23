// Moves the published containers off the road (src/canalRecall/streetFurniture/offRoad.ts), row by row:
//   node --import tsx scripts/street-furniture/off-road.ts            # the counts
//   node --import tsx scripts/street-furniture/off-road.ts --write    # into the published tiles, once per publish (index.json `offRoad`)
// Run it after `build.ts --publish`, which writes the register's own points. The road is roads-v1 on the ground
// (carriageway, parking bay, cycle path); a building counts as road, so no plate is pushed into a wall.
import { readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { decodeRoadCell, KERB_LOW_CLASSES } from '../../src/canalRecall/ownGround/roadCells.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import type { FurnitureRecord } from '../../src/canalRecall/streetFurniture/extract.ts';
import { OWN_ROW_MARK, placeRow, roadPoints } from '../../src/canalRecall/streetFurniture/offRoad.ts';
import { alignContainerRows } from '../../src/canalRecall/streetFurniture/placement.ts';

const R = 'public/data/extracts/amsterdam', TILES = `${R}/street-furniture/tiles`, C = 20;
const read = (f: string) => JSON.parse(gunzipSync(readFileSync(f)).toString());
type P2 = [number, number];
type Area = { rings: P2[][]; b: number[]; road: boolean };
const grid = new Map<string, Area[]>();
const add = (rings: P2[][], road = false) => {
  const xs = rings[0].map(p => p[0]), ys = rings[0].map(p => p[1]), a = { rings, road, b: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)] };
  for (let x = Math.floor(a.b[0] / C); x <= Math.floor(a.b[2] / C); x++) for (let y = Math.floor(a.b[1] / C); y <= Math.floor(a.b[3] / C); y++) {
    const k = `${x},${y}`, l = grid.get(k); if (l) l.push(a); else grid.set(k, [a]);
  }
};
for (const f of readdirSync(`${R}/roads-v1/cells-v3`)) for (const s of decodeRoadCell(read(`${R}/roads-v1/cells-v3/${f}`)).surfaces) if (s.h === 0 && KERB_LOW_CLASSES.includes(s.c)) add(s.rings, true);
const seen = new Set<string>();
for (const x of readdirSync(`${R}/building-tiles/14`).filter(n => /^\d+$/.test(n))) for (const f of readdirSync(`${R}/building-tiles/14/${x}`).filter(n => n.endsWith('.geojson.gz'))) {
  for (const { properties: p, geometry: g } of read(`${R}/building-tiles/14/${x}/${f}`).features) {
    if (seen.has(String(p.id)) || Number(p.minHeight ?? 0) > 2) continue;
    seen.add(String(p.id));
    for (const poly of g.type === 'Polygon' ? [g.coordinates] : g.coordinates) add(poly.map((r: P2[]) => r.map(q => toLocal(q[0], q[1]) as P2)));
  }
}
const inside = (r: readonly P2[], x: number, y: number) => {
  let odd = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > y) !== (r[j][1] > y) && x < (r[j][0] - r[i][0]) * (y - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) odd = !odd;
  return odd;
};
const onRoad = (x: number, y: number) => (grid.get(`${Math.floor(x / C)},${Math.floor(y / C)}`) ?? []).some(({ rings, b }) =>
  x >= b[0] && x <= b[2] && y >= b[1] && y <= b[3] && inside(rings[0], x, y) && !rings.slice(1).some(h => inside(h, x, y)));

/** The direction of the road's nearest edge of a metre or more, within 3 m; its sign follows `like`. */
const kerbAxis = (x: number, y: number, like: P2): P2 | null => {
  let best: P2 | null = null, near = 3;
  for (const { rings, road } of grid.get(`${Math.floor(x / C)},${Math.floor(y / C)}`) ?? []) if (road) for (const r of rings) for (let i = 0, j = r.length - 1; i < r.length; j = i++) {
    const dx = r[i][0] - r[j][0], dy = r[i][1] - r[j][1], L = Math.hypot(dx, dy);
    if (L < 1) continue;
    const t = Math.max(0, Math.min(1, ((x - r[j][0]) * dx + (y - r[j][1]) * dy) / (L * L))), d = Math.hypot(r[j][0] + dx * t - x, r[j][1] + dy * t - y);
    if (d < near) { near = d; const k = dx * like[0] + dy * like[1] < 0 ? -1 / L : 1 / L; best = [dx * k, dy * k]; }
  }
  return best;
};
const INDEX = `${R}/street-furniture/index.json`, index = JSON.parse(readFileSync(INDEX, 'utf8')) as { offRoad?: object; tiles: { url: string; bytes: number }[] };
const write = process.argv.includes('--write');
if (write && index.offRoad) throw new Error('these tiles were moved already: publish them again first (build.ts --publish)');
let containers = 0, before = 0, after = 0, moved = 0, tiles = 0;
for (const f of readdirSync(TILES).filter(n => n.endsWith('.json.gz')).sort()) {
  const data = read(`${TILES}/${f}`) as { items: FurnitureRecord[] }, drawn = alignContainerRows(data.items), rows = new Map<string, number[]>();
  drawn.forEach((r, i) => { if (r.kind === 'container') { const k = r.cluster ?? r.id; rows.get(k)?.push(i) ?? rows.set(k, [i]); } });
  let changed = false;
  for (const row of rows.values()) {
    const at = row.map(i => { const [x, y] = toLocal(drawn[i].lng, drawn[i].lat); return { x, y }; }), h = (drawn[row[0]].heading ?? 0) * Math.PI / 180, u: P2 = [Math.sin(h), Math.cos(h)];
    const place = placeRow(at, u, kerbAxis(at[0].x, at[0].y, u), onRoad), turned = place.u !== u, w = place.u, compass = (Math.round(Math.atan2(w[0], w[1]) * 180 / Math.PI) + 360) % 180;
    at.forEach((p, j) => {
      const { shift: s, own } = place.shifts[j], v: P2 = [-w[1] * s, w[0] * s];
      containers++;
      if (roadPoints(p, u, onRoad)) before++;
      if (roadPoints({ x: p.x + v[0], y: p.y + v[1] }, w, onRoad)) after++;
      if (!s && !turned) return;
      const [lng, lat] = fromLocal(p.x + v[0], p.y + v[1]);
      data.items[row[j]] = { ...data.items[row[j]], lng: Math.round(lng * 1e7) / 1e7, lat: Math.round(lat * 1e7) / 1e7, facing: drawn[row[j]].facing, ...(turned ? { heading: compass } : {}), ...(own ? { cluster: `${drawn[row[j]].cluster ?? ''}${OWN_ROW_MARK}${drawn[row[j]].id}` } : {}) };
      moved++; changed = true;
    });
  }
  if (!changed) continue;
  tiles++;
  if (!write) continue;
  const bytes = gzipSync(JSON.stringify(data), { level: 9 }), entry = index.tiles.find(t => t.url === `tiles/${f}`);
  writeFileSync(`${TILES}/${f}`, bytes);
  if (entry) entry.bytes = bytes.length;
}
console.log(`${containers} containers: ${before} with a plate on the road, ${after} after moving ${moved} in ${tiles} tiles`);
if (write) { index.offRoad = { rule: 'container rows moved sideways off the road, at most 2 m (off-road.ts)', containers, before, after, moved }; writeFileSync(INDEX, `${JSON.stringify(index, null, 2)}\n`); }
