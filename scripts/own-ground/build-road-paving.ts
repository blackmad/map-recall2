// Which carriageways and parking bays are clinkers and which are asphalt, and which cycle paths are grey instead of red,
// corrected from Amsterdam's own paving register. Footpaths through the green take its asphalt or gravel instead of tiles.
//
//   npx tsx scripts/own-ground/build-road-paving.ts [--out=artifacts/roads-v1-paving] [--refresh]
//
// Reads the published roads-v1 cells, the register (dataset objectenopenbareruimte v2, table verhardingen; kept in
// .cache/paving-register) and PDOK's spring photo (.cache/ground-survey), and writes <out>/cells, <out>/cells-v3 (the
// changed cells only) and <out>/paving-fixes.json: every polygon whose material changed, with what each source said.
// Why from the published cells: see build-road-slivers.ts. After a full rebuild of roads-v1, run this again last.
//
// Publish (integrator, after review): cp -r <out>/* public/data/extracts/amsterdam/roads-v1/
import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { gunzipSync, gzipSync } from 'node:zlib';
import { rdToLngLat } from '../../src/canalRecall/rdCoordinates.ts';
import { cellBounds, elevationIndex } from './game-cells.ts';
import { fromLocal, toLocal } from '../../src/canalRecall/ownGround/gameFrame.ts';
import { fillRings, rasterOf, type Raster } from '../../src/canalRecall/ownGround/groundSurvey.ts';
import { inRings } from '../../src/canalRecall/ownGround/parks.ts';
import { edgeApart, PATH_APART, PavingRegister, REGISTER_CLASSES, cycleMesh, PHOTO_GREY, photoRedness, registerCycleMesh, registerMesh, registerPathMesh, settle, type RegisterArea } from '../../src/canalRecall/ownGround/pavingRegister.ts';
import { decodeRoadCell, roadCellProblems, ROAD_CELLS_V3_DIR, type RoadCell, type RoadsManifest } from '../../src/canalRecall/ownGround/roadCells.ts';
import { closePhoto, photoOf } from './aerial-photo.ts';

type Rings = [number, number][][];
/** One corrected polygon. `at` is a point inside it (lat, lng); `redness` is null where the photo could not tell. */
export interface PavingFix { cell: string; at: [number, number]; class: string; level: number; from: string; to: string; street?: string; redness: number | null; m2: number }

const FROM = 'public/data/extracts/amsterdam/roads-v1', CACHE = '.cache/paving-register';
const OUT = process.argv.find(a => a.startsWith('--out='))?.slice(6) ?? 'artifacts/roads-v1-paving';
const USES = ['Rijbaan', 'Parkeervak', 'Parkeerterrein', 'Busbaan', 'OV-baan', 'Inrit', 'Woonerf', 'Winkelerf', 'Haltekom'];
const API = 'https://api.data.amsterdam.nl/v1/objectenopenbareruimte/v2/verhardingen?_format=geojson&_fields=typeObject,typePlus,kleur,relatieveHoogteligging,bagOpenbareRuimteNaam,geometrie';

/** The register's rows for one use. One download per use: the whole table in one go is cut off by the server. */
async function registerRows(use: string): Promise<RegisterArea[]> {
  const file = `${CACHE}/${use}.geojson.gz`;
  if (!existsSync(file) || process.argv.includes('--refresh')) {
    const res = await fetch(`${API}&gebruiksfunctie=${encodeURIComponent(use)}`, { headers: { 'Accept-Crs': 'EPSG:28992' }, signal: AbortSignal.timeout(300_000) });
    if (!res.ok) throw new Error(`register ${use}: ${res.status}`);
    const text = await res.text();
    JSON.parse(text); // a cut-off download fails here and is not kept
    mkdirSync(CACHE, { recursive: true }); writeFileSync(file, gzipSync(text));
  }
  const areas: RegisterArea[] = [];
  for (const f of JSON.parse(gunzipSync(readFileSync(file)).toString()).features) {
    const mesh = use === 'Fietspad' ? registerCycleMesh(f.properties.kleur) : use === 'Voetpad' ? registerPathMesh(f.properties.typeObject) : registerMesh(f.properties.typeObject, f.properties.typePlus);
    if (!mesh || !f.geometry) continue;
    const polygons = (f.geometry.type === 'Polygon' ? [f.geometry.coordinates] : f.geometry.coordinates) as [number, number][][][];
    for (const p of polygons) areas.push({ mesh, h: Number(f.properties.relatieveHoogteligging) || 0, street: f.properties.bagOpenbareRuimteNaam ?? undefined, rings: p.map(r => r.map(([x, y]) => { const [lng, lat] = rdToLngLat(x, y); return toLocal(lng, lat) as [number, number]; })) });
  }
  return areas;
}

const areaOf = (rings: Rings) => rings.reduce((t, r, n) => { let a = 0; for (let i = 0, j = r.length - 1; i < r.length; j = i++) a += r[j][0] * r[i][1] - r[i][0] * r[j][1]; return t + (n ? -1 : 1) * Math.abs(a / 2); }, 0);
const readCell = (file: string) => JSON.parse(gunzipSync(readFileSync(file)).toString()) as RoadCell;
function writeCell(file: string, cell: RoadCell): void {
  const problems = roadCellProblems(cell);
  if (problems.length) throw new Error(`${file}: ${problems.join('; ')}`);
  writeFileSync(file, gzipSync(Buffer.from(JSON.stringify(cell)), { level: 9 }));
}

/** A point (lat, lng, about 10 cm) well inside the polygon: the middle of its longest run of samples. Undefined for a sliver. */
function pointIn(rings: Rings, r: Raster, samples: readonly number[]): [number, number] | undefined {
  const runs: [length: number, mid: number][] = [];
  for (let i = 0, from = 0; i < samples.length; i++) if (samples[i + 1] !== samples[i] + 1) { runs.push([i + 1 - from, samples[(from + i) >> 1]]); from = i + 1; }
  for (const [, k] of runs.sort((a, b) => b[0] - a[0])) {
    const [lng, lat] = fromLocal(r.x0 + (k % r.w + 0.5) * r.res, r.y0 + (Math.floor(k / r.w) + 0.5) * r.res), at: [number, number] = [+lat.toFixed(6), +lng.toFixed(6)];
    // Two runs either side of a gap thinner than a sample read as one, and its middle can be the gap.
    if (inRings(rings, ...toLocal(at[1], at[0]))) return at;
  }
}

/** Smaller pieces of cycle path than this are left red when the register is silent; a path this red at 50 cm needs no closer look. */
const CLOSE_MIN_M2 = 30, CLOSE_SKIP = 0.045, CLOSE_HALF_M = 10, CLOSE_SUNLIT = 0.4;
async function closeRedness(rings: Rings, at: [number, number]): Promise<number | null> {
  const [x, y] = toLocal(at[1], at[0]), r = rasterOf([x - CLOSE_HALF_M, y - CLOSE_HALF_M, x + CLOSE_HALF_M, y + CLOSE_HALF_M], 0.1), photo = await closePhoto(r), pixels: number[] = [];
  fillRings(r, rings, k => pixels.push(((r.h - 1 - Math.floor(k / r.w)) * r.w + k % r.w) * 3));
  return photoRedness(photo, pixels, CLOSE_SUNLIT);
}

/** Cycle paths read as red where the register said grey: a point (lat, lng) in each. The file says how each was read. */
const READ = JSON.parse(readFileSync(new URL('./cycle-paths-read-red.json', import.meta.url), 'utf8')) as { street: [number, number][]; aerial: [number, number][]; road: [number, number][] };
const READ_RED: readonly [number, number][] = [...READ.street, ...READ.aerial];

async function main(): Promise<void> {
  const register = new PavingRegister((await Promise.all(USES.map(registerRows))).flat());
  const cycleRegister = new PavingRegister(await registerRows('Fietspad')), pathRegister = new PavingRegister(await registerRows('Voetpad'));
  const manifest = JSON.parse(readFileSync(`${FROM}/cells.json`, 'utf8')) as RoadsManifest;
  rmSync(OUT, { recursive: true, force: true });
  for (const dir of ['cells', ROAD_CELLS_V3_DIR]) mkdirSync(`${OUT}/${dir}`, { recursive: true });
  // The published cells already hold the corrections of earlier runs, so their list is carried on.
  const earlier = existsSync(`${FROM}/paving-fixes.json`) ? (JSON.parse(readFileSync(`${FROM}/paving-fixes.json`, 'utf8')) as { fixes: PavingFix[] }).fixes : [];
  const fixes: PavingFix[] = [], red = READ_RED.map(([lat, lng]) => toLocal(lng, lat)), redRoad = READ.road.map(([lat, lng]) => toLocal(lng, lat));
  // Pieces an earlier run made grey and this one turns back: their line leaves the list.
  const undone: { cell: string; class: string; rings: Rings }[] = [];
  const index = elevationIndex();
  // The paving of a cell, and of the eight round it: a polygon is filed in the cell of its middle, so a neighbour can lie in the next one.
  interface Paving { rings: Rings; box: [number, number, number, number]; h: number; index: number; path: 'asphalt' | 'gravel' | null }
  const pavings = new Map<string, Paving[]>();
  const pavingOf = (key: string): Paving[] => {
    let list = pavings.get(key);
    if (list) return list;
    pavings.set(key, list = []);
    if (!existsSync(`${FROM}/${ROAD_CELLS_V3_DIR}/${key}.json.gz`)) return list;
    const cell = readCell(`${FROM}/${ROAD_CELLS_V3_DIR}/${key}.json.gz`);
    cell.surfaces.forEach((raw, index) => {
      if (raw.k === 'grass' || raw.c === 'verge') return;
      const rings = decodeRoadCell({ ...cell, surfaces: [raw], kerbs: [], coverWays: [] }).surfaces[0]?.rings as Rings | undefined;
      if (!rings) return;
      const xs = rings[0].map(p => p[0]), ys = rings[0].map(p => p[1]), said = raw.c === 'foot' && raw.h === 0 ? pathRegister.under(rings, raw.h)?.mesh : null;
      list!.push({ rings, box: [Math.min(...xs), Math.min(...ys), Math.max(...xs), Math.max(...ys)], h: raw.h, index, path: said === 'asphalt' || said === 'gravel' ? said : null });
    });
    return list;
  };
  const aroundOf = (key: string): Paving[] => { const [i, j] = key.split('_').map(Number); return [-1, 0, 1].flatMap(a => [-1, 0, 1].flatMap(b => pavingOf(`${i + a}_${j + b}`))); };
  let kept = 0;
  // Cycle paths nobody could tell the colour of: drawn red as before.
  const open = { polygons: 0, m2: 0 };
  for (const key of manifest.cells) {
    const cell = readCell(`${FROM}/${ROAD_CELLS_V3_DIR}/${key}.json.gz`);
    const box = cellBounds(index, key), a = toLocal(box[0], box[1]), b = toLocal(box[2], box[3]), r = rasterOf([a[0], a[1], b[0], b[1]]);
    let photo: Uint8Array | null = null;
    const changed: { rings: Rings; c: string; h: number; from: string; to: 'asphalt' | 'klinker' | 'cycle' | 'gravel' }[] = [];
    for (const raw of cell.surfaces) {
      if (!REGISTER_CLASSES.includes(raw.c) || (raw.k !== 'asphalt' && raw.k !== 'klinker')) continue;
      const rings = decodeRoadCell({ ...cell, surfaces: [raw], kerbs: [], coverWays: [] }).surfaces[0]?.rings as Rings | undefined;
      if (rings && raw.c === 'carriage' && raw.k === 'asphalt' && redRoad.some(([x, y]) => inRings(rings, x, y))) {
        const samples: number[] = [];
        fillRings(r, rings, k => samples.push(k));
        const at = pointIn(rings, r, samples);
        changed.push({ rings, c: raw.c, h: raw.h, from: raw.k, to: 'cycle' }); undone.push({ cell: key, class: raw.c, rings }); raw.k = 'cycle';
        if (at) fixes.push({ cell: key, at, class: raw.c, level: raw.h, from: 'asphalt', to: 'cycle', redness: null, m2: Math.round(areaOf(rings)) });
        continue;
      }
      const said = rings && register.under(rings, raw.h);
      if (!rings || !said || said.mesh === raw.k) continue;
      photo ??= await photoOf(r, key);
      const pixels: number[] = [], samples: number[] = [];
      fillRings(r, rings, k => { samples.push(k); pixels.push(((r.h - 1 - Math.floor(k / r.w)) * r.w + k % r.w) * 3); });
      // Parked cars hide a bay, so the photo has no say there.
      const redness = raw.c === 'parking' ? null : photoRedness(photo, pixels), to = settle(raw.k, said.mesh, redness);
      if (to === raw.k) { kept++; continue; }
      const at = pointIn(rings, r, samples);
      if (!at) continue;
      changed.push({ rings, c: raw.c, h: raw.h, from: raw.k, to });
      fixes.push({ cell: key, at, class: raw.c, level: raw.h, from: raw.k, to, ...(said.street ? { street: said.street } : {}), redness: redness === null ? null : +redness.toFixed(3), m2: Math.round(areaOf(rings)) });
      raw.k = to;
    }
    const paths: { raw: (typeof cell.surfaces)[number]; rings: Rings; at: [number, number]; said: ReturnType<PavingRegister['under']>; coarse: number | null }[] = [];
    for (const raw of cell.surfaces) {
      if (raw.c !== 'cycle' || (raw.k !== 'cycle' && raw.k !== 'asphalt')) continue;
      const rings = decodeRoadCell({ ...cell, surfaces: [raw], kerbs: [], coverWays: [] }).surfaces[0]?.rings as Rings | undefined;
      if (rings && red.some(([x, y]) => inRings(rings, x, y))) {
        if (raw.k === 'asphalt') { changed.push({ rings, c: 'cycle', h: raw.h, from: 'asphalt', to: 'cycle' }); undone.push({ cell: key, class: 'cycle', rings }); raw.k = 'cycle'; }
        continue;
      }
      if (raw.k !== 'cycle') continue;
      const said = rings ? cycleRegister.under(rings, raw.h) : null;
      if (!rings || said?.mesh === 'cycle') continue;
      photo ??= await photoOf(r, key);
      const pixels: number[] = [], samples: number[] = [];
      fillRings(r, rings, k => { samples.push(k); pixels.push(((r.h - 1 - Math.floor(k / r.w)) * r.w + k % r.w) * 3); });
      const at = pointIn(rings, r, samples), coarse = photoRedness(photo, pixels);
      if (at && (said || areaOf(rings) >= CLOSE_MIN_M2)) paths.push({ raw, rings, at, said, coarse });
    }
    // The close photos, eight at a time: where the coarse one does not settle it.
    let next = 0;
    await Promise.all(Array.from({ length: 8 }, async () => {
      while (next < paths.length) {
        const { raw, rings, at, said, coarse } = paths[next++];
        // Plain at 50 cm already: red without a word from the register, or grey with it.
        const close = (coarse !== null && (coarse >= CLOSE_SKIP || (said && coarse < PHOTO_GREY))) ? null : await closeRedness(rings, at);
        const to = cycleMesh(said?.mesh ?? null, coarse, close), redness = close ?? (said ? coarse : null);
        if (!said && close === null && (coarse === null || coarse < CLOSE_SKIP)) { open.polygons++; open.m2 += areaOf(rings); }
        if (to === raw.k) continue;
        changed.push({ rings, c: raw.c, h: raw.h, from: raw.k, to });
        fixes.push({ cell: key, at, class: raw.c, level: raw.h, from: raw.k, to, ...(said?.street ? { street: said.street } : {}), redness: redness === null ? null : +redness.toFixed(3), m2: Math.round(areaOf(rings)) });
        raw.k = to;
      }
    }));
    // Footpaths through the green: asphalt or gravel by the register, where no other paving lies along them.
    const around = aroundOf(key);
    for (const p of pavingOf(key)) {
      if (p.path === null) continue;
      const near = around.filter(q => q !== p && !(q.path !== null && q.h === p.h)), [x0, y0, x1, y1] = p.box;
      const close = near.filter(q => q.box[0] < x1 + 1 && q.box[2] > x0 - 1 && q.box[1] < y1 + 1 && q.box[3] > y0 - 1);
      const raw = cell.surfaces[p.index];
      if (raw.k === p.path || edgeApart(p.rings, (x, y) => close.some(q => x > q.box[0] && x < q.box[2] && y > q.box[1] && y < q.box[3] && inRings(q.rings, x, y))) < PATH_APART) continue;
      const samples: number[] = [];
      fillRings(r, p.rings, k => samples.push(k));
      const at = pointIn(p.rings, r, samples);
      if (!at) continue;
      changed.push({ rings: p.rings, c: 'foot', h: raw.h, from: raw.k, to: p.path });
      fixes.push({ cell: key, at, class: 'foot', level: raw.h, from: raw.k, to: p.path, redness: null, m2: Math.round(areaOf(p.rings)) });
      raw.k = p.path;
    }
    if (!changed.length) continue;
    writeCell(`${OUT}/${ROAD_CELLS_V3_DIR}/${key}.json.gz`, cell);
    // The version-2 cells hold the same polygons before their slivers were merged: each follows the one it lies in.
    const older = readCell(`${FROM}/cells/${key}.json.gz`);
    for (const raw of older.surfaces) {
      const ring = changed.some(c => c.c === raw.c && c.h === raw.h && (c.from === raw.k || (c.to === 'cycle' && raw.k === 'klinker'))) ? decodeRoadCell({ ...older, surfaces: [raw], kerbs: [], coverWays: [] }).surfaces[0]?.rings as Rings | undefined : undefined;
      if (!ring) continue;
      const inside: number[] = [];
      fillRings(r, ring, k => inside.push(k));
      if (!inside.length) continue;
      const k = inside[inside.length >> 1], x = r.x0 + (k % r.w + 0.5) * r.res, y = r.y0 + (Math.floor(k / r.w) + 0.5) * r.res;
      const same = changed.find(c => c.c === raw.c && c.h === raw.h && (c.from === raw.k || (c.to === 'cycle' && raw.k === 'klinker')) && inRings(c.rings, x, y));
      if (same) raw.k = same.to;
    }
    writeCell(`${OUT}/cells/${key}.json.gz`, older);
  }
  const same = (a: PavingFix, b: PavingFix) => a.cell === b.cell && a.class === b.class && a.level === b.level && a.at[0] === b.at[0] && a.at[1] === b.at[1];
  const all = [...earlier.filter(e => !fixes.some(f => same(e, f)) && !(undone.some(u => u.cell === e.cell && u.class === e.class && inRings(u.rings, ...toLocal(e.at[1], e.at[0]))))), ...fixes].sort((a, b) => (a.cell < b.cell ? -1 : a.cell > b.cell ? 1 : a.at[0] - b.at[0] || a.at[1] - b.at[1]));
  writeFileSync(`${OUT}/paving-fixes.json`, `{"source":"Gemeente Amsterdam, Beheerobjecten openbare ruimte (verhardingen); photo PDOK","colourUnknown":${JSON.stringify({ polygons: open.polygons, m2: Math.round(open.m2) })},"fixes":[\n${all.map(f => JSON.stringify(f)).join(',\n')}\n]}\n`);
  for (const to of ['klinker', 'asphalt', 'cycle', 'gravel']) for (const c of [...REGISTER_CLASSES, 'cycle', 'foot']) {
    const f = fixes.filter(x => x.to === to && x.class === c);
    if (!f.length) continue;
    console.log(`${c} to ${to}: ${f.length} polygons, ${f.reduce((t, x) => t + x.m2, 0)} m², ${new Set(f.map(x => x.street).filter(Boolean)).size} streets`);
  }
  console.log(`${kept} left as surveyed because the photo sided with the survey or could not tell; ${new Set(fixes.map(f => f.cell)).size} cells written to ${OUT}`);
}
if (process.argv[1]?.endsWith('build-road-paving.ts')) await main();
