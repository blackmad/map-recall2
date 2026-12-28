/** Which places get a picture on their fact card, and what of the city each picture shows. */
import fs from 'node:fs';
import path from 'node:path';
import { normaliseAnswer } from '../../src/canalRecall/answerPath.ts';

export type LngLat = [number, number];

export interface Place {
  /** The fact id the card looks the picture up by (ride-facts). */
  id: string;
  name: string;
  /** alone: the building by itself, on nothing. tile: a square cut from the city, with its ground. */
  shows: 'alone' | 'tile';
  /** BAG or OSM ids of its buildings; empty for a tile. */
  buildings: string[];
  at: LngLat;
  /** A tile's line, if it has one (a street, a bridge, a canal): the picture looks along it. */
  line?: LngLat[];
  kind: 'building' | 'landmark' | 'bridge' | 'street' | 'water' | 'park' | 'square';
}

interface Feature { id: string; name: string; center: [number, number]; path?: [number, number][]; paths?: [number, number][][] }

const swap = ([lat, lng]: [number, number]): LngLat => [lng, lat];

/** The longest piece of a place drawn in pieces, and the point halfway along it. */
export function middleOf(paths: LngLat[][]): { at: LngLat; line: LngLat[] } | null {
  const k = Math.cos(52.37 * Math.PI / 180);
  const step = (a: LngLat, b: LngLat) => Math.hypot((b[0] - a[0]) * k, b[1] - a[1]);
  const length = (line: LngLat[]) => line.slice(1).reduce((sum, p, i) => sum + step(line[i], p), 0);
  const line = paths.filter(p => p.length > 1).sort((a, b) => length(b) - length(a))[0];
  if (!line) return null;
  let left = length(line) / 2;
  for (let i = 1; i < line.length; i++) {
    const d = step(line[i - 1], line[i]);
    if (d >= left && d > 0) {
      const t = left / d;
      return { at: [line[i - 1][0] + (line[i][0] - line[i - 1][0]) * t, line[i - 1][1] + (line[i][1] - line[i - 1][1]) * t], line };
    }
    left -= d;
  }
  return { at: line[line.length - 1], line };
}

/**
 * Drawn, looked at and left out: the game has only a bare block or a plain shed here, and the card would tell of an
 * artwork or a front that its picture does not show. Take a place off this list once its model is built.
 */
export const BARE = new Set([
  'extract_landmarks_1021577957',
  'building_nl_achtergracht-11f',
  'building_nl_zonder-titel-per-kirkeby',
  'building_nl_lijnbaansgracht-259-260',
  'building_nl_transformatorhuisje-halfweg',
  'building_nl_luchtmeetstation-nieuwendammerdijk',
  'extract_landmarks_258085794',
  'building_nl_knooppunt-schiphol-noord',
  'building_nl_meetstation-jan-van-galenstraat-amsterdam',
  'building_nl_rapenburgerplein-100',
  'building_nl_politiebureau-sloten',
  'extract_landmarks_1336248768',
  'building_nl_hemkade',
  'building_nl_justitieel-complex-schiphol',
  'building_nl_portrettenhuisje',
  'building_en_royal-floraholland',
  'building_nl_hemonystraat-4',
  'building_nl_corned-beef-feldbrugge',
]);

const KINDS = { landmarks: 'landmark', bridges: 'bridge', streets: 'street', water: 'water', parks: 'park', squares: 'square' } as const;

export function listPlaces(root: string): { places: Place[]; without: { id: string; why: string }[] } {
  const extract = path.join(root, 'public/data/extracts/amsterdam');
  const read = (file: string) => JSON.parse(fs.readFileSync(path.join(extract, file), 'utf8'));
  const told = read('ride-facts.en.json').features as { id: string }[];
  const landmarkBuildings = read('landmark-buildings.json').buildings as Record<string, string[]>;
  const features = new Map<string, { feature: Feature; kind: Place['kind'] }>();
  for (const [file, kind] of Object.entries(KINDS)) {
    const raw = read(`${file}.json`);
    const rows = (Array.isArray(raw) ? raw : Object.values(raw).find(Array.isArray)) as Feature[];
    for (const feature of rows) if (feature.center) features.set(feature.id, { feature, kind });
  }
  // Facts read from an article of a building are kept under the article's name (facts/buildingFactIds in the fact lane).
  const articles = JSON.parse(fs.readFileSync(path.join(root, 'scripts/data/amsterdam-building-articles.json'), 'utf8')).articles as
    { pands: string[]; title: string; name: string; url: string; lng: number; lat: number }[];
  const slug = (text: string) => text.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');
  const byArticle = new Map<string, (typeof articles)[number]>();
  for (const article of articles) {
    const [, lang, title] = /^https:\/\/(\w+)\.wikipedia\.org\/wiki\/(.+)$/.exec(article.url) ?? [];
    if (title) byArticle.set(`building_${lang}_${slug(decodeURIComponent(title))}`, article);
  }
  // A street known only by its article has no line of its own: it is found by its name among the roads.
  const plain = (name: string) => slug(name).replace(/-/g, '');
  const roads = new Map((read('streets-routing.json') as { name: string; path?: [number, number][]; paths?: [number, number][][] }[]).map(road => [plain(road.name), road]));
  for (const { id, name } of read('street-knowledge.json') as { id?: string; name: string }[]) {
    const road = roads.get(plain(name));
    if (!id?.startsWith('article_streets_') || !road) continue;
    const middle = middleOf((road.paths ?? [road.path ?? []]).map(line => line.map(swap)));
    if (middle) features.set(id, { kind: 'street', feature: { id, name, center: swap(middle.at) as [number, number], path: road.path, paths: road.paths } });
  }
  // A street or water the extract has no entry for is known by its name (`routeCardId`): the pieces of that name are its line.
  const pieces = new Map<string, { name: string; kind: Place['kind']; paths: [number, number][][] }>();
  const byName = (kind: Place['kind'], rows: { name: string; path?: [number, number][]; paths?: [number, number][][] }[]) => {
    for (const row of rows) {
      const key = `${kind}:${normaliseAnswer(row.name)}`, known = pieces.get(key) ?? { name: row.name, kind, paths: [] };
      known.paths.push(...(row.paths ?? [row.path ?? []]));
      pieces.set(key, known);
    }
  };
  byName('street', read('streets-routing.json'));
  byName('water', read('water.json'));
  for (const { id } of told) {
    const found = pieces.get(id.replace('-knowledge:', ':'));
    const middle = found && middleOf(found.paths.map(line => line.map(swap)));
    if (middle) features.set(id, { kind: found.kind, feature: { id, name: found.name, center: swap(middle.at) as [number, number], paths: found.paths } });
  }
  const places: Place[] = [], without: { id: string; why: string }[] = [];
  for (const { id } of told) {
    if (BARE.has(id)) { without.push({ id, why: 'only a bare block stands in the game' }); continue; }
    const article = byArticle.get(id);
    if (article) {
      if (article.pands.length) places.push({ id, name: article.title, shows: 'alone', buildings: article.pands, at: [article.lng, article.lat], kind: 'building' });
      else without.push({ id, why: 'article without a building' });
      continue;
    }
    const known = features.get(id);
    if (!known) { without.push({ id, why: id.startsWith('building_') ? 'article not found' : 'no geometry' }); continue; }
    const { feature, kind } = known;
    if (kind === 'landmark') {
      places.push({ id, name: feature.name, shows: 'alone', buildings: landmarkBuildings[id] ?? [], at: swap(feature.center), kind });
      continue;
    }
    const middle = middleOf((feature.paths ?? [feature.path ?? []]).map(line => line.map(swap)));
    // A park or a square is an outline, so its own centre is the better middle.
    const outline = kind === 'park' || kind === 'square';
    // A bridge is mapped as a line per lane and pavement, so its middle is the middle of them all.
    const all = (feature.paths ?? [feature.path ?? []]).flat().map(swap);
    const span = (i: 0 | 1) => (Math.min(...all.map(p => p[i])) + Math.max(...all.map(p => p[i]))) / 2;
    const at: LngLat = outline || !middle ? swap(feature.center) : kind === 'bridge' ? [span(0), span(1)] : middle.at;
    places.push({ id, name: feature.name, shows: 'tile', buildings: [], at, kind,
      ...(middle && !outline ? { line: middle.line } : {}) });
  }
  return { places, without };
}
