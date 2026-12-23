/** The city's ordinary homes from the building tiles, and the complexes they were built in: one year, one height, side by side. */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';

export const EXTRACT = 'public/data/extracts/amsterdam';
const MIN_HEIGHT_M = 4.5, M_LNG = 68_000, M_LAT = 111_320;
export type Home = { id: string; year: number; height: number; x: number; y: number };
export type Closeness = { m: number; heightM: number };
const gunzip = (file: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(file)).toString());

/** Every home of these building years; offices, halls and works (industrial-buildings.json) are not homes. */
export function homes(first: number, last: number): Home[] {
  const tileRoot = path.join(EXTRACT, 'building-tiles/14'), found = new Map<string, Home>();
  const other = new Set(Object.keys((JSON.parse(fs.readFileSync(`${EXTRACT}/industrial-buildings.json`, 'utf8')) as { ids: Record<string, string> }).ids).map(k => k.slice(-16)));
  for (const x of fs.readdirSync(tileRoot)) for (const file of fs.readdirSync(path.join(tileRoot, x))) {
    const factsFile = path.join(EXTRACT, 'building-facts/14', x, file.replace('.geojson.gz', '.json.gz'));
    if (!fs.existsSync(factsFile)) continue;
    const facts = gunzip(factsFile).buildings as Record<string, [number]>;
    for (const f of gunzip(path.join(tileRoot, x, file)).features) {
      const id = String(f.properties?.id ?? '').slice(-16), year = facts[`P${id}`]?.[0] ?? 0, height = f.properties?.height ?? 0;
      if (!/^0363\d{12}$/.test(id) || found.has(id) || other.has(id) || year < first || year > last || height < MIN_HEIGHT_M) continue;
      const ring = (f.geometry.type === 'MultiPolygon' ? f.geometry.coordinates[0][0] : f.geometry.coordinates[0]) as [number, number][];
      found.set(id, { id, year, height, x: ring.reduce((s, p) => s + p[0], 0) / ring.length * M_LNG, y: ring.reduce((s, p) => s + p[1], 0) / ring.length * M_LAT });
    }
  }
  return [...found.values()].sort((a, b) => a.id.localeCompare(b.id));
}
/** Homes of the same year, this close and this alike in height, chained into one complex. */
export function complexes(all: Home[], near: Closeness): Home[][] {
  const cell = (h: Home, dx = 0, dy = 0) => `${Math.floor(h.x / near.m) + dx},${Math.floor(h.y / near.m) + dy}`, grid = new Map<string, Home[]>();
  for (const h of all) { const k = cell(h); grid.set(k, [...grid.get(k) ?? [], h]); }
  const seen = new Set<Home>(), out: Home[][] = [];
  for (const start of all) {
    if (seen.has(start)) continue;
    const group = [start]; seen.add(start);
    for (const h of group) for (const dx of [-1, 0, 1]) for (const dy of [-1, 0, 1]) for (const n of grid.get(cell(h, dx, dy)) ?? []) {
      if (seen.has(n) || n.year !== h.year || Math.abs(n.height - h.height) > near.heightM || Math.hypot(n.x - h.x, n.y - h.y) >= near.m) continue;
      seen.add(n); group.push(n);
    }
    out.push(group);
  }
  return out;
}
export const middle = (c: Home[]) => ({ x: c.reduce((s, h) => s + h.x, 0) / c.length, y: c.reduce((s, h) => s + h.y, 0) / c.length });
/** The home nearest the middle of its complex: the one to photograph. */
export function middleHome(c: Home[]): Home {
  const m = middle(c);
  return c.reduce((a, b) => Math.hypot(b.x - m.x, b.y - m.y) < Math.hypot(a.x - m.x, a.y - m.y) ? b : a);
}
