/**
 * Writes src/canalRecall/look/grandHomes.data.ts: which neighbourhoods have grand living rooms, and what share of homes.
 * `node --import tsx scripts/home-rooms/grand-homes.ts [saved.json]`. Source: CBS Wijk- en Buurtkaart 2024 over PDOK
 * (CC BY 4.0), the average home value (WOZ) of each neighbourhood. No home, address or household is read.
 */
import fs from 'node:fs';

const FROM_K = 600, FULL_K = 1050, MOST = 0.9, CITY_DENSITY = 1000, KEEP_M = 8;
const filter = '<Filter xmlns="http://www.opengis.net/fes/2.0"><PropertyIsEqualTo><ValueReference>gemeentenaam</ValueReference><Literal>Amsterdam</Literal></PropertyIsEqualTo></Filter>';
const query = new URLSearchParams({ service: 'WFS', version: '2.0.0', request: 'GetFeature', typeNames: 'wijkenbuurten:buurten', outputFormat: 'application/json', count: '1000', srsName: 'EPSG:4326', filter });
const got = process.argv[2] ? JSON.parse(fs.readFileSync(process.argv[2], 'utf8')) : await (await fetch(`https://service.pdok.nl/cbs/wijkenbuurten/2024/wfs/v1_0?${query}`)).json();

type P = [number, number];
const MX = 111320 * Math.cos(52.37 * Math.PI / 180), MY = 111320;
/** Douglas-Peucker in metres. */
const thin = (r: P[]): P[] => {
  if (r.length < 3) return r;
  const [a, b] = [r[0], r[r.length - 1]], dx = (b[0] - a[0]) * MX, dy = (b[1] - a[1]) * MY, len = Math.hypot(dx, dy);
  let far = 0, at = 0;
  r.forEach((p, i) => { const x = (p[0] - a[0]) * MX, y = (p[1] - a[1]) * MY, d = len > 0 ? Math.abs(x * dy - y * dx) / len : Math.hypot(x, y); if (d > far) { far = d; at = i; } });
  return far <= KEEP_M ? [a, b] : [...thin(r.slice(0, at + 1)).slice(0, -1), ...thin(r.slice(at))];
};
const rows: { name: string; share: number; ring: number[]; k: number; homes: number }[] = [];
for (const f of got.features) {
  const p = f.properties, k = p.gemiddeldeWoningwaarde as number, homes = p.woningvoorraad as number;
  if (p.water !== 'NEE' || k <= FROM_K || p.omgevingsadressendichtheid < CITY_DENSITY) continue;
  const share = Math.round(Math.min(MOST, MOST * (k - FROM_K) / (FULL_K - FROM_K)) * 100) / 100;
  if (share < 0.05) continue;
  for (const poly of f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) {
    const flat = thin(poly[0]).slice(0, -1).map(([x, y]): P => [Math.round(x * 1e5), Math.round(y * 1e5)]);
    if (flat.length > 2) rows.push({ name: p.buurtnaam, share, k, homes, ring: flat.flatMap((q, i) => i ? [q[0] - flat[i - 1][0], q[1] - flat[i - 1][1]] : q) });
  }
}
rows.sort((a, b) => b.k - a.k || a.name.localeCompare(b.name));
const seen = new Set<string>(); let homes = 0;
for (const r of rows) if (!seen.has(r.name)) { seen.add(r.name); homes += r.homes * r.share; }
fs.writeFileSync('src/canalRecall/look/grandHomes.data.ts', `// Written by scripts/home-rooms/grand-homes.ts from CBS Wijk- en Buurtkaart 2024 (CC BY 4.0). Do not edit.
/** [neighbourhood, share of its homes with a grand room, outline: 1e-5 degrees, a point then steps]. */
export const GRAND_AREAS: readonly (readonly [string, number, readonly number[]])[] = [
${rows.map(r => `  [${JSON.stringify(r.name)}, ${r.share}, [${r.ring.join(',')}]],`).join('\n')}
];
`);
console.log(`${seen.size} neighbourhoods, about ${Math.round(homes)} homes`);
