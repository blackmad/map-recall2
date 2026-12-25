// Build the ground-extras extract (lane feedback-older-20261211; src/canalRecall/ownGround/groundExtras.ts): sports
// pitches, building sites with their fences, and the BGT walls along rideable plazas, per own-ground cell.
//
//   npx tsx scripts/own-ground/build-ground-extras.ts            # stage into public/data/extracts/amsterdam/staging/ground-extras-v1
//   npx tsx scripts/own-ground/build-ground-extras.ts --publish  # the integrator: also copy the staged extract to ground-extras-v1
//
// Inputs (open data only):
//   OSM pitches and sites   .cache/sports-sites/overpass-20261211.json (Overpass, `leisure=pitch`, `landuse=construction|
//                           brownfield`, `leisure=track` areas in 52.27,4.72,52.44,5.08; ODbL, fetched 2026-12-11)
//   BGT scheiding           $BGT_SCHEIDING_DIR (default map-recall2-source-data/datasets/bgt-plazas-20261110/scheiding)
//   rideable plazas         public/data/extracts/amsterdam/bgt-plazas-v1.json
//   streets (site fences)   own-ground-osm-v1 ways, half-widths from osmGround.ts crossSection
import { clearWalls } from '../../src/canalRecall/playPlaces/clearGeneric';
import { copyFileSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { join } from 'node:path';
import { elevationIndex } from './game-cells.ts';
import { readAlleyGates } from './alley-gates.ts';
import { cellKey, lngLatToLocal } from '../../src/canalRecall/elevation/elevationData.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/ownGround/groundStore.ts';
import { encodeLine, interiorPoint, polygonArea } from '../../src/canalRecall/ownGround/parks.ts';
import { crossSection, type OsmGroundExtract } from '../../src/canalRecall/ownGround/osmGround.ts';
import type { Vec2 } from '../../src/canalRecall/ownGround/surface.ts';
import {
  GROUND_EXTRAS_EXTRACT, MARKED_PITCH_MIN, PLAZA_WALL_REACH_M, isSite, isSoccer, pitchCover, plazaWallKind,
  type ExtraCover, type GroundExtrasCell, type GroundExtrasManifest,
} from '../../src/canalRecall/ownGround/groundExtras.ts';

const ROOT = 'public/data/extracts/amsterdam';
const OSM = join(ROOT, 'own-ground-osm-v1');
const OVERPASS = process.env.GROUND_EXTRAS_OVERPASS || '.cache/sports-sites/overpass-20261211.json';
const SOURCE_DATA = process.env.MAP_RECALL_SOURCE_DATA || '/Users/blackmad/Code/map-recall2-source-data';
const SCHEIDING_DIR = process.env.BGT_SCHEIDING_DIR || `${SOURCE_DATA}/datasets/bgt-plazas-20261110/scheiding`;
const STAGING = join(ROOT, 'staging', GROUND_EXTRAS_EXTRACT);
const PUBLISHED = join(ROOT, GROUND_EXTRAS_EXTRACT);
/** Fence posts and wall samples are tested every this many metres. */
const SAMPLE_M = 1;
/** A site-fence sample this close to a street's edge is in the street (the site polygon ran over it), metres. */
const FENCE_STREET_CLEAR_M = 0.5;
/** Fence pieces shorter than this are dropped (a corner clipped between two streets), metres. */
const MIN_FENCE_M = 4;
/** Sites smaller than this get no fence (a single plot's hoarding is the building lanes'), m². */
const MIN_SITE_M2 = 400;
/**
 * Sites larger than this get no fence either: OSM's largest construction polygons are development zones that take in
 * streets, finished blocks and water (Zuidas, Sluisbuurt, Strandeiland: 6.5-20 ha), not one fenced lot. The city's
 * median site is 0.68 ha, p90 3.8 ha (2026-12-11).
 */
const MAX_FENCED_SITE_M2 = 50_000;

const index = elevationIndex();
const osmCells = new Set((JSON.parse(readFileSync(join(OSM, 'cells.json'), 'utf8')) as { cells: string[] }).cells);
const cellOfLocal = (p: Vec2) => { const [lng, lat] = fromLocal(p[0], p[1]), [x, y] = lngLatToLocal(index, lng, lat); return cellKey(Math.floor(x / index.cellSizeM), Math.floor(y / index.cellSizeM)); };
const bboxOf = (pts: readonly Vec2[]): [number, number, number, number] => { let a = Infinity, b = Infinity, c = -Infinity, d = -Infinity; for (const [x, y] of pts) { if (x < a) a = x; if (y < b) b = y; if (x > c) c = x; if (y > d) d = y; } return [a, b, c, d]; };
const gz = <T>(f: string): T => JSON.parse(gunzipSync(readFileSync(f)).toString('utf8')) as T;

/** A uniform grid of boxed items for near lookups. */
class Grid<T> {
  private cells = new Map<string, T[]>();
  constructor(private size: number) {}
  add(box: [number, number, number, number], item: T) {
    for (let i = Math.floor(box[0] / this.size); i <= Math.floor(box[2] / this.size); i++) for (let j = Math.floor(box[1] / this.size); j <= Math.floor(box[3] / this.size); j++) {
      const k = `${i},${j}`; const l = this.cells.get(k); if (l) l.push(item); else this.cells.set(k, [item]);
    }
  }
  near(x: number, y: number): T[] { return this.cells.get(`${Math.floor(x / this.size)},${Math.floor(y / this.size)}`) ?? []; }
}

function segDist(px: number, py: number, a: Vec2, b: Vec2): number {
  const dx = b[0] - a[0], dy = b[1] - a[1], l2 = dx * dx + dy * dy;
  const t = l2 ? Math.max(0, Math.min(1, ((px - a[0]) * dx + (py - a[1]) * dy) / l2)) : 0;
  return Math.hypot(px - a[0] - dx * t, py - a[1] - dy * t);
}
function inRing(r: readonly Vec2[], x: number, y: number): boolean {
  let c = false;
  for (let i = 0, j = r.length - 1; i < r.length; j = i++) { const [xi, yi] = r[i], [xj, yj] = r[j]; if ((yi > y) !== (yj > y) && x < (xj - xi) * (y - yi) / (yj - yi) + xi) c = !c; }
  return c;
}
/** Points every `step` metres along a polyline, with the index of the segment each lies on. */
function samples(line: readonly Vec2[], step: number): Vec2[] {
  const out: Vec2[] = [];
  for (let i = 1; i < line.length; i++) {
    const a = line[i - 1], b = line[i], l = Math.hypot(b[0] - a[0], b[1] - a[1]), n = Math.max(1, Math.ceil(l / step));
    for (let k = i === 1 ? 0 : 1; k <= n; k++) out.push([a[0] + (b[0] - a[0]) * k / n, a[1] + (b[1] - a[1]) * k / n]);
  }
  return out;
}
/** Douglas–Peucker. */
function simplify(pts: Vec2[], tol: number): Vec2[] {
  if (pts.length < 4) return pts;
  const keep = new Uint8Array(pts.length); keep[0] = keep[pts.length - 1] = 1;
  const stack: [number, number][] = [[0, pts.length - 1]];
  while (stack.length) {
    const [i, j] = stack.pop()!;
    let best = -1, at = -1;
    for (let k = i + 1; k < j; k++) { const d = segDist(pts[k][0], pts[k][1], pts[i], pts[j]); if (d > best) { best = d; at = k; } }
    if (best > tol) { keep[at] = 1; stack.push([i, at], [at, j]); }
  }
  return pts.filter((_, k) => keep[k]);
}
/** The four corners of a ring that is a rectangle within `tol` metres, else null. */
function rectangleCorners(ring: Vec2[]): Vec2[] | null {
  const open = ring.length > 1 && ring[0][0] === ring.at(-1)![0] && ring[0][1] === ring.at(-1)![1] ? ring.slice(0, -1) : ring;
  const s = simplify([...open, open[0]], 0.6).slice(0, -1);
  if (s.length !== 4) return null;
  for (let i = 0; i < 4; i++) {
    const a = s[(i + 3) % 4], b = s[i], c = s[(i + 1) % 4];
    const u = [a[0] - b[0], a[1] - b[1]], v = [c[0] - b[0], c[1] - b[1]];
    const cos = (u[0] * v[0] + u[1] * v[1]) / (Math.hypot(u[0], u[1]) * Math.hypot(v[0], v[1]));
    if (Math.abs(cos) > 0.1) return null;
  }
  return s;
}

// ------------------------------------------------------------------ OSM pitches and sites

interface OsmEl { type: 'way' | 'relation'; id: number; tags?: Record<string, string>; geometry?: { lat: number; lon: number }[]; members?: { type: string; role: string; geometry?: { lat: number; lon: number }[] }[] }
const overpass = JSON.parse(readFileSync(OVERPASS, 'utf8')) as { elements: OsmEl[]; osm3s?: { timestamp_osm_base?: string } };
const closed = (g: { lat: number; lon: number }[] | undefined) => !!g && g.length >= 4 && g[0].lat === g.at(-1)!.lat && g[0].lon === g.at(-1)!.lon;
const local = (g: { lat: number; lon: number }[]) => g.map(p => toLocal(p.lon, p.lat) as Vec2);

type Area = { id: string; k: ExtraCover; rings: Vec2[][]; src: string; tags: Record<string, string> };
const areas: Area[] = [];
const report = {
  osmBase: overpass.osm3s?.timestamp_osm_base ?? null,
  pitches: { seen: 0, drawn: { turf: 0, clay: 0 } as Record<string, number>, bySource: {} as Record<string, number>, left: {} as Record<string, number>, marked: 0, unclosed: 0 },
  sites: { seen: 0, drawn: 0, zones: 0, fencedM: 0, fenceDroppedInStreetM: 0, small: 0, unclosed: 0 },
  walls: { seen: 0, nearPlaza: 0, byKind: {} as Record<string, number>, metres: 0 },
  cells: 0, bytes: 0,
};
for (const el of overpass.elements) {
  const tags = el.tags ?? {};
  const site = isSite(tags), pitch = pitchCover(tags);
  if (tags.leisure === 'pitch' || (tags.leisure === 'track' && tags.area === 'yes')) report.pitches.seen++;
  if (site) report.sites.seen++;
  if (!site && !pitch) { if (tags.leisure === 'pitch') { const why = tags.surface ? `surface=${tags.surface}` : `sport=${tags.sport ?? '(none)'}`; report.pitches.left[why] = (report.pitches.left[why] ?? 0) + 1; } continue; }
  let rings: Vec2[][] = [];
  if (el.type === 'way') { if (closed(el.geometry)) rings = [local(el.geometry!)]; }
  else {
    const outer = (el.members ?? []).filter(m => m.type === 'way' && m.role === 'outer' && closed(m.geometry)).map(m => local(m.geometry!));
    const inner = (el.members ?? []).filter(m => m.type === 'way' && m.role === 'inner' && closed(m.geometry)).map(m => local(m.geometry!));
    // One area per closed outer ring, its holes the inner rings inside it.
    for (const o of outer) areas.push({ id: `r${el.id}`, k: site ? 'site' : pitch!.k, rings: [o, ...inner.filter(r => inRing(o, r[0][0], r[0][1]))], src: site ? tags.landuse : pitch!.src, tags });
    if (!outer.length) { if (site) report.sites.unclosed++; else report.pitches.unclosed++; }
    continue;
  }
  if (!rings.length) { if (site) report.sites.unclosed++; else report.pitches.unclosed++; continue; }
  areas.push({ id: `w${el.id}`, k: site ? 'site' : pitch!.k, rings, src: site ? tags.landuse : pitch!.src, tags });
}

// ------------------------------------------------------------------ streets, for the site fences

const streetGrid = new Grid<{ a: Vec2; b: Vec2; half: number }>(50);
for (const key of osmCells) {
  const cell = gz<OsmGroundExtract>(join(OSM, 'cells', `${key}.json.gz`));
  for (const w of cell.ways as any[]) {
    if (!w.tags?.highway || w.tags.highway === 'construction' || w.tags.highway === 'proposed') continue;
    const cs = crossSection(w.tags, w.bw);
    const half = cs?.halfWidth ?? 3;
    const pts = (w.g as [number, number][]).map(([lng, lat]) => toLocal(lng, lat) as Vec2);
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      streetGrid.add([Math.min(a[0], b[0]) - half - 1, Math.min(a[1], b[1]) - half - 1, Math.max(a[0], b[0]) + half + 1, Math.max(a[1], b[1]) + half + 1], { a, b, half });
    }
  }
}
const inStreet = (p: Vec2) => streetGrid.near(p[0], p[1]).some(s => segDist(p[0], p[1], s.a, s.b) < s.half + FENCE_STREET_CLEAR_M);

// ------------------------------------------------------------------ plazas and their walls

type Plaza = { rings: Vec2[][]; box: [number, number, number, number] };
const plazaGrid = new Grid<Plaza>(100);
const plazas = JSON.parse(readFileSync(join(ROOT, 'bgt-plazas-v1.json'), 'utf8')) as { features: { polygons: [number, number][][][] }[] };
for (const f of plazas.features) for (const poly of f.polygons) {
  const rings = poly.map(r => r.map(([lat, lng]) => toLocal(lng, lat) as Vec2));
  const box = bboxOf(rings[0]);
  plazaGrid.add([box[0] - PLAZA_WALL_REACH_M, box[1] - PLAZA_WALL_REACH_M, box[2] + PLAZA_WALL_REACH_M, box[3] + PLAZA_WALL_REACH_M], { rings, box });
}
const nearPlaza = (p: Vec2) => plazaGrid.near(p[0], p[1]).some(pl => {
  if (p[0] < pl.box[0] - PLAZA_WALL_REACH_M || p[0] > pl.box[2] + PLAZA_WALL_REACH_M || p[1] < pl.box[1] - PLAZA_WALL_REACH_M || p[1] > pl.box[3] + PLAZA_WALL_REACH_M) return false;
  if (inRing(pl.rings[0], p[0], p[1])) return true;
  for (const r of pl.rings) for (let i = 1; i < r.length; i++) if (segDist(p[0], p[1], r[i - 1], r[i]) <= PLAZA_WALL_REACH_M) return true;
  return false;
});

// ------------------------------------------------------------------ cells

const out = new Map<string, GroundExtrasCell>();
const cellFor = (key: string) => out.get(key) ?? out.set(key, { version: 1, key, areas: [], lines: [] }).get(key)!;
const enc = (pts: readonly Vec2[]) => encodeLine(pts as Vec2[]);

for (const a of areas) {
  const at = interiorPoint(a.rings);
  if (!at) continue;
  const key = cellOfLocal(at);
  if (!osmCells.has(key)) continue;
  const area = polygonArea(a.rings);
  if (a.k === 'site') {
    report.sites.drawn++;
    // The site keeps the ground the survey draws (a lot is bare, a cleared plot paved); its fence stands on the outline
    // where that runs over open ground, not across the streets a site polygon often takes in.
    if (area < MIN_SITE_M2) { report.sites.small++; continue; }
    cellFor(key).areas.push({ id: a.id, k: 'site', r: a.rings.map(enc) });
    if (area > MAX_FENCED_SITE_M2) { report.sites.zones++; continue; }
    for (const ring of a.rings.slice(0, 1)) {
      const pts = samples(ring, SAMPLE_M);
      let run: Vec2[] = [];
      const flush = () => { if (run.length > 1) { const l = (run.length - 1) * SAMPLE_M; if (l >= MIN_FENCE_M) { const s = simplify(run, 0.1); cellFor(cellOfLocal(s[0])).lines.push({ k: 'site', g: enc(s), id: a.id }); report.sites.fencedM += l; } } run = []; };
      for (const p of pts) { if (inStreet(p)) { report.sites.fenceDroppedInStreetM += SAMPLE_M; flush(); } else run.push(p); }
      flush();
    }
    continue;
  }
  const corners = a.rings.length === 1 && isSoccer(a.tags) ? rectangleCorners(a.rings[0]) : null;
  const sides = corners ? [Math.hypot(corners[1][0] - corners[0][0], corners[1][1] - corners[0][1]), Math.hypot(corners[2][0] - corners[1][0], corners[2][1] - corners[1][1])].sort((x, y) => y - x) : null;
  const marked = !!(sides && sides[0] >= MARKED_PITCH_MIN[0] && sides[1] >= MARKED_PITCH_MIN[1]);
  cellFor(key).areas.push({ id: a.id, k: a.k, r: (marked ? [[...corners!, corners![0]]] : a.rings).map(enc), ...(marked ? { m: 1 as const } : {}) });
  report.pitches.drawn[a.k] = (report.pitches.drawn[a.k] ?? 0) + 1;
  report.pitches.bySource[`${a.k}/${a.src}`] = (report.pitches.bySource[`${a.k}/${a.src}`] ?? 0) + 1;
  if (marked) report.pitches.marked++;
}

const seenWalls = new Set<string>();
for (const f of readdirSync(SCHEIDING_DIR).filter(f => f.endsWith('.json.gz'))) {
  for (const w of gz<{ features: { id: string; type: string; h: number; lines: [number, number][][] }[] }>(join(SCHEIDING_DIR, f)).features) {
    if (seenWalls.has(w.id) || w.h !== 0) continue;
    seenWalls.add(w.id);
    const kind = plazaWallKind(w.type);
    if (!kind) continue;
    report.walls.seen++;
    for (const l of w.lines) {
      const line = l.map(([lng, lat]) => toLocal(lng, lat) as Vec2);
      const pts = samples(line, SAMPLE_M * 2);
      const near = pts.filter(nearPlaza).length;
      if (near * 2 < pts.length) continue;
      const key = cellOfLocal(line[0]);
      if (!osmCells.has(key)) continue;
      cellFor(key).lines.push({ k: kind, g: enc(simplify(line, 0.05)), id: w.id });
      report.walls.nearPlaza++;
      report.walls.byKind[kind] = (report.walls.byKind[kind] ?? 0) + 1;
      for (let i = 1; i < line.length; i++) report.walls.metres += Math.hypot(line[i][0] - line[i - 1][0], line[i][1] - line[i - 1][1]);
    }
  }
}

// The closed alleys (build-alley-gates.ts keeps the list).
for (const g of readAlleyGates()) { const l = g.line.map(([lng, lat]) => toLocal(lng, lat) as Vec2), key = cellOfLocal(l[0]); if (osmCells.has(key)) cellFor(key).lines.push({ k: g.k, g: enc(l), id: g.id }); }

// ------------------------------------------------------------------ write

rmSync(STAGING, { recursive: true, force: true });
mkdirSync(join(STAGING, 'cells'), { recursive: true });
const keys = [...out.keys()].sort();
for (const k of keys) {
  const cell = out.get(k)!;
  cell.areas.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  cell.lines.sort((a, b) => a.id < b.id ? -1 : a.id > b.id ? 1 : 0);
  cell.lines = clearWalls(cell.lines).lines; // no plaza wall where a real playground has its own
  const bytes = gzipSync(JSON.stringify(cell), { level: 9 });
  writeFileSync(join(STAGING, 'cells', `${k}.json.gz`), bytes);
  report.bytes += bytes.byteLength;
}
report.cells = keys.length;
report.walls.metres = Math.round(report.walls.metres);
report.sites.fencedM = Math.round(report.sites.fencedM);
const manifest: GroundExtrasManifest = { version: 1, cells: keys, provenance: { osm: `OpenStreetMap contributors (ODbL), Overpass ${report.osmBase}`, bgt: 'BGT scheiding 2026-11-10 (Kadaster, CC0 1.0)', rule: 'src/canalRecall/ownGround/groundExtras.ts' } };
writeFileSync(join(STAGING, 'cells.json'), JSON.stringify(manifest, null, 1));
writeFileSync(join(STAGING, 'report.json'), JSON.stringify(report, null, 1));
console.log(JSON.stringify(report, null, 1));
if (process.argv.includes('--publish')) {
  rmSync(PUBLISHED, { recursive: true, force: true });
  mkdirSync(join(PUBLISHED, 'cells'), { recursive: true });
  copyFileSync(join(STAGING, 'cells.json'), join(PUBLISHED, 'cells.json'));
  for (const k of keys) copyFileSync(join(STAGING, 'cells', `${k}.json.gz`), join(PUBLISHED, 'cells', `${k}.json.gz`));
  console.log(`published ${PUBLISHED}`);
}
