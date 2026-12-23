/**
 * Bring the listed streets under works (src/canalRecall/routing/roadworks.ts) back into the published extract: their ways
 * go at the end of streets-routing.json and their carriageways into the street's own feature in streets.json. A full
 * rebuild (build-amsterdam-extract.ts) keeps them by the same rule. Running it again changes nothing.
 *
 *   # Overpass: way["highway"="construction"](52.27,4.72,52.44,5.08);out tags geom;
 *   npx tsx scripts/routing/patch-roadworks.ts construction.json
 *   npx tsx scripts/roads/build-road-extract.ts   # then publish the .gz and report.json into roads-v2/
 */
import { readFile, writeFile } from 'node:fs/promises';
import { isBicycleRestricted, isBikeRoutingHighway } from '../../src/canalRecall/routing/bikeAccess.ts';
import type { RoadExtractFeature } from '../../src/canalRecall/routing/roadExtract.ts';
import { beforeRoadworks } from '../../src/canalRecall/routing/roadworks.ts';

type Point = [number, number];
interface OverpassWay { id: number; tags: Record<string, string>; geometry: { lat: number; lon: number }[] }
interface QuizStreet { name: string; paths?: Point[][] }

const file = process.argv[2];
if (!file) throw new Error('usage: patch-roadworks.ts <overpass construction ways.json>');
const root = 'public/data/extracts/amsterdam';
const read = async <T>(name: string) => JSON.parse(await readFile(name, 'utf8')) as T;
const round = (v: number) => Math.round(v * 1e6) / 1e6;

const { elements } = await read<{ elements: OverpassWay[] }>(file);
const routing = await read<RoadExtractFeature[]>(`${root}/streets-routing.json`);
const streets = await read<QuizStreet[]>(`${root}/streets.json`);
const known = new Set(routing.map(way => way.id));
const samePath = (a: Point[], b: Point[]) => JSON.stringify(a) === JSON.stringify(b);
let ways = 0, quiz = 0;
for (const way of elements) {
  const tags = beforeRoadworks(way.tags);
  if (tags === way.tags || !isBikeRoutingHighway(tags)) continue;
  const path = way.geometry.map(({ lat, lon }): Point => [round(lat), round(lon)]), id = `routing_works_${way.id}`;
  const avenue = ['primary', 'secondary', 'tertiary'].includes(tags.highway);
  if (!known.has(id)) {
    routing.push({
      id, name: tags.name, type: avenue ? 'avenue' : 'street', cityId: 'amsterdam', center: path[Math.floor(path.length / 2)], highway: tags.highway, path,
      ...(tags.bridge === 'yes' ? { bridge: true } : {}),
      ...(isBicycleRestricted(tags) ? { bicycleRestricted: true, bicycle: tags.bicycle } : {}),
    } as RoadExtractFeature);
    ways++;
  }
  const street = tags.highway === 'cycleway' ? undefined : streets.find(s => s.name === tags.name);
  if (street?.paths && !street.paths.some(p => samePath(p, path))) { street.paths.push(path); quiz++; }
}
await writeFile(`${root}/streets-routing.json`, JSON.stringify(routing));
await writeFile(`${root}/streets.json`, JSON.stringify(streets));
console.log(`${ways} ways added to streets-routing.json, ${quiz} lines to streets.json`);
