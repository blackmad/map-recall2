/**
 * How many of the city's shops the room kit furnishes, and which room kinds are still to make, most common first.
 *   node --import tsx scripts/room-kit/coverage.ts [how many kinds to list]
 */
import fs from 'node:fs';
import { tradeOfArchetype } from '../../src/canalRecall/roomKit/slots.ts';
import { archetypeFor } from '../../src/canalRecall/shopProps/archetypes/index.ts';

type Extract = { templates: string[]; buildings: Record<string, [number, number, number, string?]>; units?: Record<string, Array<[number, number, number, number, number, string?]>>; refine?: Record<string, string>; trade?: Record<string, string> };
const x = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as Extract, shops: Array<[string, string]> = [];
const slug = (s?: string): string => (s ?? '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
for (const [pand, b] of Object.entries(x.buildings)) {
  const units = x.units?.[pand];
  if (units) for (const u of units) shops.push([x.templates[u[0]], slug(u[5])]); else shops.push([x.refine?.[pand] ?? x.trade?.[pand] ?? x.templates[b[0]], slug(b[3])]);
}
const left = new Map<string, number>(), done = new Map<string, number>();
for (const [t, key] of shops) { const a = archetypeFor(t, key), to = tradeOfArchetype(a) ? done : left; to.set(a, (to.get(a) ?? 0) + 1); }
const sum = (m: Map<string, number>): number => [...m.values()].reduce((a, b) => a + b, 0), list = (m: Map<string, number>, n: number): string => [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, c]) => `${k} ${c}`).join(', ');
console.log(`${sum(done)} of ${shops.length} shops (${(100 * sum(done) / shops.length).toFixed(0)} %) have a kit room: ${list(done, 99)}`);
console.log(`${left.size} kinds to make, ${sum(left)} shops: ${list(left, Number(process.argv[2] ?? 40))}`);
