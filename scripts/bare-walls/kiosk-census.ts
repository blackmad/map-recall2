/**
 * Lane bare-walls (feedback adbec659 "whats this box", pand 0363100012218491, 15 m2, 3.0 m): city-wide count of small
 * low freestanding pands by street (the ones gardenSheds.ts keeps as full buildings, because a kiosk must never be
 * lost to the shed rule). Small: under 25 m2; low: eaves under 4 m; freestanding: no other footprint within 0.5 m;
 * by street: a street within the shed reach (6 m). Uses the building tiles and the shell's street grids.
 *   node --import tsx scripts/bare-walls/kiosk-census.ts
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { eavesOf, ringAreaM2, streetWithin } from '../../src/canalRecall/gardenSheds.ts';
import { KIOSK_MAX_AREA_M2, KIOSK_MAX_EAVES_M, KIOSK_CLEAR_M, ringsClear } from '../../src/canalRecall/utilityKiosk.ts';
import { ORIGIN } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { shellStreetGrids } from '../world/shellBake.ts';

const root = 'public/data/extracts/amsterdam/building-tiles/14';
const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), ky = 110_540;
const toLocal = (r: number[][]) => r.map(([lng, lat]) => [(lng - ORIGIN.lng) * kx, (lat - ORIGIN.lat) * ky] as [number, number]);
type Row = { id: string; ring: [number, number][]; small: boolean; props: Record<string, unknown> };
const rows: Row[] = [];
for (const x of fs.readdirSync(root)) for (const f of fs.readdirSync(path.join(root, x))) {
  for (const ft of JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(root, x, f))).toString()).features) {
    const g = ft.geometry, ring = g?.type === 'Polygon' ? g.coordinates[0] : g?.type === 'MultiPolygon' ? g.coordinates[0][0] : null;
    if (!ring) continue;
    const e = eavesOf(ft.properties) ?? 0, a = ringAreaM2(ring);
    rows.push({ id: String(ft.properties.id), ring: toLocal(ring), small: a < KIOSK_MAX_AREA_M2 && e > 0 && e < KIOSK_MAX_EAVES_M && !(Number(ft.properties.minHeight) > 0.5), props: ft.properties });
  }
}
// Spatial hash of every footprint, for the freestanding test.
const CELL = 20, hash = new Map<string, number[]>();
const box = (r: [number, number][]) => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of r) { a = Math.min(a, x); b = Math.min(b, y); c = Math.max(c, x); d = Math.max(d, y); } return [a, b, c, d]; };
rows.forEach((r, i) => { const [a, b, c, d] = box(r.ring); for (let gx = Math.floor(a / CELL); gx <= Math.floor(c / CELL); gx++) for (let gy = Math.floor(b / CELL); gy <= Math.floor(d / CELL); gy++) { const k = `${gx},${gy}`; (hash.get(k) ?? hash.set(k, []).get(k)!).push(i); } });
const grids = shellStreetGrids(process.cwd());
let small = 0, free = 0, byStreet = 0;
const sample: string[] = [];
rows.forEach((r, i) => {
  if (!r.small) return;
  small++;
  const [a, b, c, d] = box(r.ring), near = new Set<number>();
  for (let gx = Math.floor((a - 1) / CELL); gx <= Math.floor((c + 1) / CELL); gx++) for (let gy = Math.floor((b - 1) / CELL); gy <= Math.floor((d + 1) / CELL); gy++) for (const j of hash.get(`${gx},${gy}`) ?? []) if (j !== i && rows[j].id !== r.id) near.add(j);
  if (!ringsClear(r.ring, [...near].map(j => rows[j].ring), KIOSK_CLEAR_M)) return;
  free++;
  if (!grids.some(g => streetWithin(r.ring, g))) return;
  byStreet++;
  if (sample.length < 10 || r.id.endsWith('218491')) sample.push(`${r.id} ${(eavesOf(r.props) ?? 0).toFixed(1)}m ${r.props.facadeStyle ?? r.props.facade ?? ''}`);
});
console.log(JSON.stringify({ footprints: rows.length, smallLow: small, freestanding: free, freestandingByStreet: byStreet, sample }, null, 1));
