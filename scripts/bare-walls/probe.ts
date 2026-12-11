/**
 * Bare-walls probe (lane bare-walls-20261211): every pand within R metres of a point, run through the game's
 * decoration chain and meshBuildingFor (photo look), with why it draws bare (no window cells).
 *   node --import tsx scripts/bare-walls/probe.ts --at=52.36236,4.86794 [--r=120]
 */
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import { gameDecorator, toLocal, type Feature } from '../../src/canalRecall/galleryPipeline.ts';
import { meshBuildingFor, buildFeatureChunk } from '../../src/canalRecall/threeBuildingFeatures.ts';
import { layoutProbe } from '../../src/canalRecall/threeBuildingMesh.ts';
import { footprintAreaM2 } from '../../src/canalRecall/genericFacades.ts';
import { shortBuildingId, plausibleYear } from '../../src/canalRecall/buildingFacts.ts';

const arg = (n: string, d: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3) ?? d;
const [lat, lng] = arg('at', '52.36236,4.86794').split(',').map(Number), R = Number(arg('r', '120'));
const EX = 'public/data/extracts/amsterdam';
const gz = (f: string) => JSON.parse(zlib.gunzipSync(fs.readFileSync(f)).toString());
const landmarkIds = new Set<string>();
for (const l of Object.values(JSON.parse(fs.readFileSync(`${EX}/landmark-buildings.json`, 'utf8')).buildings as Record<string, string[]>)) for (const id of l) landmarkIds.add(String(id));
const gables = JSON.parse(fs.readFileSync(`${EX}/monument-gables.json`, 'utf8'));
const decorate = gameDecorator({ landmarkIds, listed: new Set(gables.listedLandmarks ?? []), gables: new Map(Object.entries(gables.buildings ?? {})) as never });
const [cx, cy] = toLocal(lng, lat);
const tx = Math.floor((lng + 180) / 360 * 2 ** 14), ty = Math.floor((1 - Math.log(Math.tan(lat * Math.PI / 180) + 1 / Math.cos(lat * Math.PI / 180)) / Math.PI) / 2 * 2 ** 14);
const all: Feature[] = [];
for (let x = tx - 1; x <= tx + 1; x++) for (let y = ty - 1; y <= ty + 1; y++) {
  const f = `${EX}/building-tiles/14/${x}/${y}.geojson.gz`;
  if (!fs.existsSync(f)) continue;
  const factsFile = `${EX}/building-facts/14/${x}/${y}.json.gz`;
  const facts: Record<string, number[]> = fs.existsSync(factsFile) ? gz(factsFile).buildings ?? {} : {};
  for (const raw of (gz(f) as { features: Feature[] }).features) {
    const ring = (raw.geometry as { type: string; coordinates: any }).type === 'Polygon' ? (raw.geometry as any).coordinates[0] : (raw.geometry as any).coordinates[0][0];
    const pts = ring.map(([a, b]: number[]) => toLocal(a, b));
    const d = Math.min(...pts.map(([px, py]: number[]) => Math.hypot(px - cx, py - cy)));
    if (d > R) continue;
    const p = { ...raw.properties }, id = String(p.id ?? '');
    const row = facts[shortBuildingId(id)];
    if (row && plausibleYear(row[0])) p.constructionYear = row[0];
    const feature = decorate({ ...raw, properties: p });
    all.push(feature);
    const b = meshBuildingFor(feature, 'photo');
    if (!b) continue;
    const q = feature.properties;
    if (!b.bare && !process.argv.includes("--all")) continue;
    if (process.argv.some(a => a.startsWith("--id=")) && !id.endsWith(arg("id", "~"))) continue;
    if (process.argv.includes("--runs")) { layoutProbe.sink = (bid, run) => console.log("run", JSON.stringify(run)); buildFeatureChunk([feature as never], "photo"); layoutProbe.sink = undefined; }
    if (process.argv.includes("--dump")) { const { geometry, ...rest } = b as any; console.log(JSON.stringify({ props: q, mesh: rest }, null, 0).slice(0, 4000)); continue; }
    console.log(JSON.stringify({ id, d: Math.round(d), h: q.height, minH: q.minHeight, area: Math.round(footprintAreaM2(raw.geometry)), year: q.constructionYear ?? null, facade: q.facade ?? null, style: q.facadeStyle ?? null, src: q.appearanceStyleSource ?? null, gsrc: q.groundAppearanceStyleSource ?? null, colour: q.colour ?? null, kitWall: q.kitWall ?? null, landmark: landmarkIds.has(id), industrial: q.industrial ?? null, shed: !!q.gardenShed, wall: b.wallHex, bld: q.building ?? q.buildingType ?? null }));
  }
}

if (process.argv.includes('--ctx')) {
  const want = arg('id', '~');
  layoutProbe.sink = (bid, run) => { if (bid.endsWith(want)) console.log('ctxrun', JSON.stringify(run)); };
  buildFeatureChunk(all as never, 'photo');
  layoutProbe.sink = undefined;
}
