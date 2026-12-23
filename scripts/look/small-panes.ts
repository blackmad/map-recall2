/**
 * How many fronts show a grid of small panes upstairs, by period, from the photo reads (look/smallPanes.ts holds the result).
 *
 *   node --import tsx scripts/look/small-panes.ts
 *
 * Reads artifacts/describer-d1 (one answer per pand, the later pass wins), the BAG year (bag-tiles) and place (building-tiles).
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { statedPanes } from '../../src/canalRecall/look/smallPanes.ts';

/** The old town inside the Singelgracht: west, south, east, north. */
const OLD_TOWN = [4.879, 52.3585, 4.9075, 52.383] as const;
const inOldTown = (at: readonly [number, number]) => at[0] > OLD_TOWN[0] && at[1] > OLD_TOWN[1] && at[0] < OLD_TOWN[2] && at[1] < OLD_TOWN[3];
const EXTRACT = 'public/data/extracts/amsterdam';
type Feature = { properties: Record<string, unknown>; geometry: { coordinates: unknown } };
function* features(dir: string): Generator<Feature> {
  for (const f of fs.readdirSync(path.join(EXTRACT, dir, '14'), { recursive: true }) as string[]) {
    if (f.endsWith('.geojson.gz')) yield* (JSON.parse(zlib.gunzipSync(fs.readFileSync(path.join(EXTRACT, dir, '14', f))).toString()) as { features: Feature[] }).features;
  }
}
const pandOf = (f: Feature) => String(f.properties.id).slice(-16);
const kinds = new Map<string, string>();
for (const pass of ['answers-ah07', 'answers-v43-crop', 'answers']) {
  const dir = path.join('artifacts/describer-d1', pass);
  for (const f of fs.readdirSync(dir).filter(n => n.endsWith('.json'))) {
    const a = JSON.parse(fs.readFileSync(path.join(dir, f), 'utf8')) as { pandId: string; windows?: string };
    if (a.windows && a.windows !== 'not-visible') kinds.set(a.pandId.slice(-16), a.windows);
  }
}
const at = new Map<string, [number, number]>(), year = new Map<string, number>();
for (const f of features('building-tiles')) {
  if (!kinds.has(pandOf(f))) continue;
  let c = f.geometry.coordinates as unknown[];
  while (Array.isArray((c[0] as unknown[])[0])) c = c[0] as unknown[];
  at.set(pandOf(f), c[0] as [number, number]);
}
for (const f of features('bag-tiles')) if (kinds.has(pandOf(f)) && Number(f.properties.year)) year.set(pandOf(f), Number(f.properties.year));

const rows = new Map<string, { small: number; all: number }>();
for (const [id, kind] of kinds) {
  const y = year.get(id), p = at.get(id);
  if (!y || !p) continue;
  const key = `${y < 1860 ? 'before 1860' : y < 1915 ? '1860-1914  ' : 'after 1914 '} ${inOldTown(p) ? 'old town' : 'outside '}`;
  const r = rows.get(key) ?? { small: 0, all: 0 };
  r.all++; if (statedPanes(kind) === 'small') r.small++;
  rows.set(key, r);
}
for (const [key, r] of [...rows].sort()) console.log(`${key}  ${r.small} of ${r.all}  ${Math.round((100 * r.small) / r.all)} %`);
