/**
 * Facts step: fetch (and cache) the 3DBAG item for a Pand, derive its frontage
 * from the routing street extract, write facts.json, and fetch one municipal
 * panorama crop per front as the reference photo.
 *
 *   node --import tsx scripts/building-recipes/facts.ts --house=bloemgracht-80 [--pand=0363...] [--street=Bloemgracht] [--refresh] [--no-photo]
 *   node --import tsx scripts/building-recipes/facts.ts --house=<id> --pand=0363... --large [--street=A|B]   # kind: large (walls + neighbours)
 *   ... --source=pdok --refresh   # skip the 3DBAG API: LoD2.2 from Kadaster's 3D Basisvoorziening tile (also the automatic fallback)
 *
 * Without an intent.json, --pand and --street seed a new house directory.
 */
import { fetchPanorama } from '../panoramas/archive/store.ts';
import fs from 'node:fs/promises';
import path from 'node:path';
import {buildFacts, decodeThreeDBag, type BuildingFacts, type CityJsonItem, type RD, type StreetPath} from '../../src/canalRecall/buildingRecipe/facts.ts';
import {lngLatToRd, rdToLngLat} from '../../src/canalRecall/facade/rdNew.ts';
import {perspectiveCrop} from '../street-appearance/perspective.ts';
import {captureYear, isLeafOffMonth, orderRecencyFirst, panoramaListUrl} from '../../src/canalRecall/panoramas/recency.ts';
import {loadIntent} from './compile.ts';
import {sharedTerrain} from '../lib/terrainField.ts';

const arg = (name: string) => process.argv.find(a => a.startsWith(`--${name}=`))?.slice(name.length + 3);
export const HOUSES = 'scripts/building-recipes/houses';
export const ARTIFACTS = 'artifacts/building-recipes';

async function json<T>(file: string): Promise<T | null> {
  try { return JSON.parse(await fs.readFile(file, 'utf8')) as T; } catch (e) { if ((e as NodeJS.ErrnoException).code === 'ENOENT') return null; throw e; }
}
async function fetchBytes(url: string, timeoutMs?: number): Promise<Buffer> {
  for (let attempt = 0; ; attempt++) {
    const r = await fetchPanorama(url, timeoutMs ? {signal: AbortSignal.timeout(timeoutMs)} : undefined);
    if (r.ok) return Buffer.from(await r.arrayBuffer());
    if (attempt >= 2) throw Error(`${r.status} ${url}`);
    await new Promise(res => setTimeout(res, 1000 * (attempt + 1)));
  }
}

let streetCache: StreetPath[] | null = null;
async function streets(): Promise<StreetPath[]> {
  streetCache ??= (JSON.parse(await fs.readFile('public/data/extracts/amsterdam/streets-routing.json', 'utf8')) as any[])
    .map(s => ({name: s.name, paths: s.paths ?? [s.path]}));
  return streetCache;
}
const toRD = (p: [number, number]): RD => { const r = lngLatToRd(p); return [r.x, r.y]; };

export interface PanoramaReference { front: string; panoId: string; timestamp: string; url: string; cameraRD: RD; headingDeg: number; fovDeg: number; pitchDeg: number; distanceM: number; image: string; license: string }

/** Choose the municipal panorama recency first (the newest year that sees the frontage), squarest inside it, and crop it. */
export async function fetchPanorama(id: string, front: BuildingFacts['fronts'][number], frontId: string): Promise<PanoramaReference | null> {
  const [a, b] = front.endpointsRD, mid: RD = [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], n = front.outwardNormalRD;
  const target = Math.min(35, Math.max(14, front.widthM * 0.9));
  const [lng, lat] = rdToLngLat({x: mid[0] + n[0] * target, y: mid[1] + n[1] * target});
  const listing = JSON.parse((await fetchBytes(panoramaListUrl({near: [lng, lat], radius: 30, pageSize: 250, timestampAfter: '2019-01-01', srid: null}))).toString());
  type Cand = {p: any; c: RD; depth: number; score: number};
  const near: Cand[] = (listing._embedded?.panoramas ?? []).map((p: any) => {
    const c = toRD(p.geometry.coordinates.slice(0, 2)), d = [c[0] - mid[0], c[1] - mid[1]];
    const depth = d[0] * n[0] + d[1] * n[1], lateral = Math.abs(d[0] * -n[1] + d[1] * n[0]);
    // A square view at moderate distance (lower is better).
    return {p, c, depth, score: lateral + 0.35 * Math.abs(depth - target)};
  }).filter((x: Cand) => x.depth > 4 && x.depth < 50);
  // Recency first (scripts/panoramas/pick.ts, lane r25-e): the newest mission year; a leaf-off month (tree-lined canals)
  // only wins between the newest two years; inside a year the squarest view.
  const candidates = orderRecencyFirst(near, {year: x => captureYear(x.p), prefer: x => isLeafOffMonth(String(x.p.timestamp)), quality: (x, y) => x.score - y.score});
  for (const best of candidates.slice(0, 4)) {
  const distance = Math.hypot(best.c[0] - mid[0], best.c[1] - mid[1]);
  const heading = (Math.atan2(mid[0] - best.c[0], mid[1] - best.c[1]) * 180 / Math.PI + 360) % 360;
  const height = Math.max(front.topM, 8) + 1.5;
  // Portrait crop: fit the facade height (camera ~2.5 m) and width.
  const pitch = Math.atan((height / 2 - 2.5) / Math.max(distance, 1)) * 180 / Math.PI;
  const fovV = 2 * Math.atan((height / 2 + 1.5) / distance) * 180 / Math.PI, aspect = 0.8;
  const fovH = Math.min(110, Math.max(2 * Math.atan((front.widthM / 2 + 1.5) / distance) * 180 / Math.PI, 2 * Math.atan(Math.tan(fovV * Math.PI / 360) * aspect) * 180 / Math.PI));
  const image = path.join(ARTIFACTS, id, `photo-${frontId}.jpg`);
  let bytes: Buffer;
  try { bytes = await fetchBytes(best.p._links.equirectangular_medium.href); } catch { continue; }
  await fs.mkdir(path.dirname(image), {recursive: true});
  await fs.writeFile(image, perspectiveCrop(bytes, heading, 800, 1000, fovH, pitch));
  return {front: frontId, panoId: best.p.pano_id, timestamp: best.p.timestamp, url: best.p._links.equirectangular_medium.href, cameraRD: best.c, headingDeg: heading, fovDeg: fovH, pitchDeg: pitch, distanceM: distance, image, license: 'Gemeente Amsterdam panorama, CC BY 4.0'};
  }
  return null;
}

/** Neighbouring footprints from the building-tile extract (party walls for the large tier), RD rings. */
async function neighboursRD(pandId: string, item: CityJsonItem): Promise<NonNullable<BuildingFacts['neighboursRD']>> {
  const {neighbourhood} = await import('../pand-reference/core.ts');
  const lod0 = decodeThreeDBag(item).bag.flat(), centre = {x: lod0.reduce((s, p) => s + p[0], 0) / lod0.length, y: lod0.reduce((s, p) => s + p[1], 0) / lod0.length};
  return (await neighbourhood(centre)).filter(f => !f.id.endsWith(pandId)).filter(f => {
    const c = {x: f.ring.reduce((s, p) => s + p.x, 0) / f.ring.length, y: f.ring.reduce((s, p) => s + p.y, 0) / f.ring.length};
    return Math.hypot(c.x - centre.x, c.y - centre.y) <= 90;
  }).map(f => ({id: f.id, heightM: f.height, ringRD: f.ring.map(p => [+p.x.toFixed(3), +p.y.toFixed(3)] as RD)}));
}

/** Raw item as cached in `<dir>/3dbag.json`; PDOK fallback items carry `source`/`sourceUrl` provenance. */
type RawItem = CityJsonItem & {fetchedAt?: string; source?: string; sourceUrl?: string};

/**
 * 3DBAG API first; on any network error or non-200 (or `source: 'pdok'`), the same LoD2.2 reconstruction from
 * Kadaster's 3D Basisvoorziening tile on PDOK (scripts/building-recipes/pdok-tiles.ts), renamed onto 3DBAG fields.
 */
async function fetchRawItem(pandId: string, url: string, source: '3dbag' | 'pdok'): Promise<RawItem> {
  const fetchedAt = new Date().toISOString().slice(0, 10);
  if (source !== 'pdok') {
    try { return {...JSON.parse((await fetchBytes(url, 30_000)).toString()), fetchedAt}; } catch (e) {
      console.warn(`3DBAG API failed for ${pandId} (${(e as Error).message}); falling back to PDOK 3D Basisvoorziening`);
    }
  }
  const {pdokItem} = await import('./pdok-tiles.ts');
  const p = await pdokItem(pandId);
  return {...p.item, fetchedAt, source: p.source, sourceUrl: p.sourceUrl};
}

export async function prepareFacts(id: string, options: {pand?: string; streets?: string[]; refresh?: boolean; photo?: boolean; large?: boolean; source?: '3dbag' | 'pdok'} = {}) {
  const dir = path.join(HOUSES, id);
  await fs.mkdir(dir, {recursive: true});
  let intent = await json<any>(path.join(dir, 'intent.json'));
  const large = options.large || intent?.kind === 'large';
  if (intent?.sameAs) intent = (await loadIntent(id)).intent;
  const pandId: string = options.pand ?? intent?.pandId;
  // Large recipes: streets are optional (walls are addressed by 3DBAG surface); a wall group may name its street.
  const frontStreets: string[] = options.streets ?? (large ? [...new Set<string>((intent?.walls ?? []).map((w: any) => w.street).filter(Boolean))] : intent?.fronts?.map((f: any) => f.street));
  if (!/^\d{16}$/.test(pandId ?? '') || !frontStreets || (!large && !frontStreets.length)) throw Error(`${id}: need intent.json or --pand/--street`);
  const rawFile = path.join(dir, '3dbag.json'), url = `https://api.3dbag.nl/collections/pand/items/NL.IMBAG.Pand.${pandId}`;
  let raw = options.refresh ? null : await json<RawItem>(rawFile);
  if (!raw) {
    raw = await fetchRawItem(pandId, url, options.source ?? '3dbag');
    await fs.writeFile(rawFile, JSON.stringify(raw) + '\n');
  }
  const meta: BuildingFacts['source'] = raw.source
    ? {threeDBag: raw.sourceUrl ?? raw.source, dataset: raw.source, fetchedAt: raw.fetchedAt ?? 'unknown', streets: 'public/data/extracts/amsterdam/streets-routing.json'}
    : {threeDBag: url, fetchedAt: raw.fetchedAt ?? 'unknown', streets: 'public/data/extracts/amsterdam/streets-routing.json'};
  const facts = buildFacts(pandId, raw, await streets(), frontStreets, toRD, meta, {walls: large, terrainAt: sharedTerrain()});
  if (large) facts.neighboursRD = await neighboursRD(pandId, raw!);
  const read = await json<BuildingFacts>(path.join(dir, 'facts.json'));
  if (read?.photoWindows) facts.photoWindows = read.photoWindows; // read off photos, not off 3DBAG: a refetch keeps them
  await fs.writeFile(path.join(dir, 'facts.json'), JSON.stringify(facts, null, 1) + '\n');
  const photos: PanoramaReference[] = [];
  if (options.photo !== false) {
    const frontIds: string[] = intent?.fronts?.map((f: any) => f.id) ?? frontStreets.map((_, i) => `front${i}`);
    if (large) frontStreets.forEach((s, i) => { frontIds[i] = `wall-${s.toLowerCase().replace(/[^a-z0-9]+/g, '-')}`; });
    for (const [i, front] of facts.fronts.entries()) {
      const ref = await fetchPanorama(id, front, frontIds[frontStreets.indexOf(front.street)] ?? `front${i}`);
      if (ref) photos.push(ref);
    }
    await fs.writeFile(path.join(dir, 'photos.json'), JSON.stringify(photos, null, 1) + '\n');
  }
  return {facts, photos};
}

if (import.meta.url === `file://${process.argv[1]}` || process.argv[1]?.endsWith('building-recipes/facts.ts')) {
  const ids = (arg('house') ?? '').split(',').filter(Boolean);
  if (!ids.length) throw Error('Use --house=<id>[,<id>...]');
  for (const id of ids) {
    const started = performance.now();
    const {facts, photos} = await prepareFacts(id, {pand: arg('pand'), streets: arg('street')?.split('|'), refresh: process.argv.includes('--refresh'), photo: !process.argv.includes('--no-photo'), large: process.argv.includes('--large'), source: arg('source') === 'pdok' ? 'pdok' : '3dbag'});
    console.log(JSON.stringify({id, seconds: +((performance.now() - started) / 1000).toFixed(2), fronts: facts.fronts.map(f => ({street: f.street, widthM: +f.widthM.toFixed(2), eavesM: +f.eavesM.toFixed(2), topM: +f.topM.toFixed(2), uncertainty: f.uncertainty.length})), ridgeM: +facts.heights.ridgeM.toFixed(2), photos: photos.map(p => `${p.timestamp.slice(0, 10)} ${p.distanceM.toFixed(1)}m`)}));
  }
}
