/**
 * The default runtime's building path, run in Node from the extract directory: what the compiler bakes
 * and what the tests compare against. Every step is the runtime's own function, in the runtime's order:
 *   BuildingTileStreamer.fetchTile: clone, dropNestedDuplicates, tile enricher (gameTileEnricher: years + roof facts
 *                                   + the rail infrastructure table)
 *   BuildingTileStreamer.styled:    decorateBuildingFeature + vector-map's feature decorator
 *                                   (galleryPipeline.gameDecorator repeats _applyFeatureDecorator).
 */
// The compiler bakes what the browser computes: Chrome's Math.cos/sin are correctly rounded, Node's are not
// (one-ulp roofEavesHeightM differences, 2026-10-30 A/B). Every user of this pipeline (compile, verify, the
// world-format tests) runs with the browser's functions; this import comes first. See browserMath.ts.
import './useBrowserMath.js';
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { dropNestedDuplicates } from '../../src/canalRecall/buildingNesting.js';
import { constructionYearEnricher, roofFactsEnricher, composeEnrichers } from '../../src/canalRecall/genericFacades.js';
import { gameDecorator, gameFeatureDecorator } from '../../src/canalRecall/galleryPipeline.js';
import { setShopfronts, setShopTemplates } from '../../src/canalRecall/shopfronts.js';
import { retailGroundOn } from '../../src/canalRecall/retailTemplates.js';
import { groundFloorOn, setGroundFloors } from '../../src/canalRecall/groundFloor/extract.js';
import { setShopAnchors, shopRunOn } from '../../src/canalRecall/shopRun.js';
import { setRetailBays } from '../../src/canalRecall/retailBays/table.js';
import { retailBaysOn } from '../../src/canalRecall/retailBays/flag.js';
import { registerFactsEnabled, registerFactsFromExtract, type RegisterFactsMap } from '../../src/canalRecall/facade/registerRecipe.js';
import { stampTile } from '../../src/canalRecall/buildingTilesBrowser.js';
import { gameTileEnricher } from '../../src/canalRecall/gameTileEnricher.js';
import { HOUSE_SPECS_DIR, houseSpecsEnabled } from '../../src/canalRecall/houseSpec/decorate.js';
import { houseSpecsStamp, type HouseSpecsStamp } from '../../src/canalRecall/houseSpec/extractStamp.js';
import { buildingCell } from '../../src/canalRecall/world/cellGrid.js';
import { addRowFrontRecords, isRowWallSlab, rowFrontOn, rowFrontsFromFile, setRowFrontRecords, ROW_FRONT_BROWSER_PATH } from '../../src/canalRecall/houseLine/rowFront.js';
import { centrumLookOn, CENTRUM_LOOK_BROWSER_PATH, CENTRUM_LOOK_STAGED_PATH } from '../../src/canalRecall/centrumLook/flag.js';
import { rowFrontsWithSeries } from '../../src/canalRecall/houseLine/rowSeries.js';
import { designUnitsOn, setDesignSegments, DESIGN_UNITS_BROWSER_PATH } from '../../src/canalRecall/designUnits/draw.js';
import { coversHides, resolveTileIds, tileCoversHash, type TileIdsCache } from '../../src/canalRecall/world/tileCovers.js';

export const ROOT = path.resolve(path.dirname(new URL(import.meta.url).pathname), '../..');
export const EXTRACT = path.join(ROOT, 'public/data/extracts/amsterdam');
// COVERS_FILE: a covers.json other than the published one (house:publish rehearsals and the covers-slice measurements
// compile against a scratch copy; nothing under public/ changes).
export const COVERS = process.env.COVERS_FILE ? path.resolve(process.env.COVERS_FILE) : path.join(ROOT, 'public/canal-drive/models/covers.json');
// monument-facts.json: the register facts gameChain reads (facade/registerRecipe.ts); it was missing until 2026-11-10
// (house line H1 step 1), so a register-facts change did not invalidate any cell under --changed.
// covers.json is NOT here (house line H3): it reaches the world only through each cell's hide list, so each tile hashes
// its own slice of it (tileCoversHashes below) and an install rebuilds the cells of the tiles it covers, not the city.
// Lane shop-band-ground: the shop anchors are an input only with SHOP_RUN on (shopRun.ts), so the default hash is unchanged.
export const GLOBAL_INPUTS = ['monument-gables.json', 'monument-facts.json', 'landmark-buildings.json', 'shopfronts.json', 'rail-infra-buildings.json', 'industrial-buildings.json', 'house-fronts.json', 'low-juts.json', 'model-heights.json', 'read-fronts.json', ...(shopRunOn() ? ['shop-anchors.json'] : []), ...(retailBaysOn() ? ['retail-bays.json', 'fuel-stations.json'] : []),
  // Lane shopfront-feedback-20261123: the shop templates (and the ground floors they carry) the runtime decorator stamps;
  // before this the compiler never installed them, so every baked cell drew plain shopfronts (Leentje's historic pui).
  ...(retailGroundOn() ? ['shop-templates.json', ...(groundFloorOn() ? ['ground-floors.json'] : [])] : [])].map(f => path.join(EXTRACT, f));
export type Feature = { type: 'Feature'; properties: Record<string, unknown>; geometry: any };
export type Row = { tile: string; ordinal: number; raw: Feature; styled: Feature; cell: string };

/** Hash of files' paths and contents (absent files hash as 'absent'): the compiler's change detector. */
export function inputHash(files: string[]): string {
  const h = crypto.createHash('sha256');
  // A staged HouseSpec extract (amsterdam/staging/house-specs, house:publish --dry-run --compile) hashes under the name it
  // will have once published, so compiling against it rebuilds only the tiles whose spec file differs.
  for (const f of files) { h.update(path.relative(ROOT, f).replace('amsterdam/staging/house-specs/', 'amsterdam/house-specs/')); h.update(fs.existsSync(f) ? fs.readFileSync(f) : Buffer.from('absent')); }
  return h.digest('hex');
}
/** Source files whose code decides the baked output: a change to any of them invalidates every cell. */
export const CODE = ['src/canalRecall/buildingNesting.ts', 'src/canalRecall/genericFacades.ts', 'src/canalRecall/galleryPipeline.ts', 'src/canalRecall/buildingTilesBrowser.ts',
  'src/canalRecall/roofMesh.ts', 'src/canalRecall/landmarkKits.ts', 'src/canalRecall/landmarkFrontData.ts', 'src/canalRecall/storefrontSpecs.ts', 'src/canalRecall/storefrontWalls.generated.ts', 'src/canalRecall/storefronts.ts', 'src/canalRecall/shopfronts.ts', 'src/canalRecall/monumentGables.ts', 'src/canalRecall/gameTileEnricher.ts', 'src/canalRecall/railInfraBuildings.ts', 'src/canalRecall/houseFronts.ts', 'src/canalRecall/industrial/industrialTable.ts', 'src/canalRecall/houseLine/readFronts.ts', 'src/canalRecall/industrial/industrialClass.ts',
  'src/canalRecall/roofs/roofFacts.ts', 'src/canalRecall/lowJuts/table.ts', 'src/canalRecall/buildingTypes/modelHeights.ts', 'src/canalRecall/roofs/ridgeFacts.ts', 'src/canalRecall/roofs/ridgeAxis.ts', 'src/canalRecall/roofs/measuredSaddle.ts', 'src/canalRecall/facade/registerRecipe.ts', 'src/canalRecall/facade/registerFacts.ts', 'src/canalRecall/houseSpec/decorate.ts', 'src/canalRecall/houseSpec/wallColour.ts', 'src/canalRecall/facade/evidence.ts', 'src/canalRecall/buildingContextIndex.ts', 'src/canalRecall/world/cellFormat.ts', 'src/canalRecall/world/cellGrid.ts', 'src/canalRecall/world/cellPolicy.ts', 'scripts/world/compile.ts', 'scripts/world/pipeline.ts', 'scripts/world/browserMath.ts', 'scripts/world/useBrowserMath.ts', 'scripts/world/tileUnit.ts', 'src/canalRecall/fuelStations.ts'].map(f => path.join(ROOT, f));

export const readJson = (p: string) => JSON.parse(fs.readFileSync(p, 'utf8'));
export const tileFile = (t: string) => path.join(EXTRACT, `building-tiles/14/${t}.geojson.gz`);
/** The HouseSpec extract directory the chain reads (HOUSE_SPECS_DIR, default the published `house-specs`). */
export const houseSpecsDir = () => process.env.HOUSE_SPECS_DIR || HOUSE_SPECS_DIR;
/** The index.json HouseSpec stamp (houseSpec/extractStamp.ts): on/off plus the extract directory's content hash. */
export function houseSpecsIndexStamp(): HouseSpecsStamp {
  const dir = houseSpecsDir(), abs = path.join(EXTRACT, dir), enabled = houseSpecsEnabled(null, process.env.HOUSE_SPECS);
  const files: [string, Uint8Array][] = [];
  const walk = (d: string) => { if (!fs.existsSync(d)) return; for (const e of fs.readdirSync(d, { withFileTypes: true })) { const f = path.join(d, e.name); if (e.isDirectory()) walk(f); else files.push([path.relative(abs, f), fs.readFileSync(f)]); } };
  if (enabled) walk(path.join(abs, '14'));
  return houseSpecsStamp(enabled, dir, files);
}
/** Extract directory of the ridge-axes tiles (RIDGE_AXES_DIR reads a staged one before the integrator publishes). */
export const ridgeAxesDir = (): string => process.env.RIDGE_AXES_DIR || 'ridge-axes';

/** A tile's own inputs: a change to any of them recompiles only the cells that list the tile. HouseSpecs are per tile
 *  (house line H1), so a spec edit rebuilds the cells of its tile, not the city. */
export const tileInputs = (t: string) => [tileFile(t), path.join(EXTRACT, `building-facts/14/${t}.json.gz`), path.join(EXTRACT, `roof-facts/14/${t}.json.gz`),
  path.join(EXTRACT, `${ridgeAxesDir()}/14/${t}.json.gz`),
  ...(houseSpecsEnabled(null, process.env.HOUSE_SPECS) ? [path.join(EXTRACT, `${houseSpecsDir()}/14/${t}.json.gz`)] : [])];

/** fetch over the extract directory, for the runtime enrichers (they take a fetch). */
const FILE_BASE = 'file:/extract';
const fileFetch = (async (input: string | URL | Request) => {
  const url = String(input);
  const file = url.startsWith(FILE_BASE) ? path.join(EXTRACT, url.slice(FILE_BASE.length)) : null;
  if (!file || !fs.existsSync(file)) return new Response(null, { status: 404 });
  return new Response(fs.readFileSync(file));
}) as typeof fetch;

/** The decorator inputs vector-map loads (monument gables, landmark ids, shopfronts) and the chain. */
/** The published register facts (monument-facts.json, no sourceText) when the flag is on and the file exists; REGISTER_FACTS=0 turns it off. */
function publishedRegisterFacts(): RegisterFactsMap | undefined {
  const file = path.join(EXTRACT, 'monument-facts.json');
  return registerFactsEnabled(null, process.env.REGISTER_FACTS) && fs.existsSync(file) ? registerFactsFromExtract(readJson(file)) : undefined;
}
export function gameChain(options: { registerFacts?: RegisterFactsMap | null } = {}) {
  // Lane 1 (houseLine/rowFront.ts): the block's front records, only with ROW_FRONT=1 and a records file.
  // Lane 2's table (data/front-records/haarlemmerdijk-block.json) through the adapter; ROW_FRONT_INTERIM (lane 1's
  // skyline records) only fills a house the table has no height for.
  if (rowFrontOn() && process.env.ROW_FRONT_RECORDS) {
    const interim = process.env.ROW_FRONT_INTERIM ? readJson(path.resolve(process.env.ROW_FRONT_INTERIM)).records ?? [] : [];
    // House rows: a staged row file (lane D, `{ row, rowFronts }`) joins its fronts to their series (houseLine/rowSeries.ts);
    // several files are comma-separated.
    setRowFrontRecords(process.env.ROW_FRONT_RECORDS.split(',').flatMap(f => {
      const json = readJson(path.resolve(f));
      return json.row && Array.isArray(json.row.series) ? rowFrontsWithSeries(json.row) : rowFrontsFromFile(json, interim);
    }));
  } else if (rowFrontOn()) {
    // House rows (on by default since the round-1 install): the world bakes the published records the browser reads
    // (signed-off rows only), so the default world-v1 cells draw them as the live tiles do. ROW_FRONT=0 compiles without.
    const file = path.join(ROOT, 'public', ROW_FRONT_BROWSER_PATH);
    if (fs.existsSync(file)) setRowFrontRecords(rowFrontsFromFile(readJson(file)));
  }
  // The centrum look (CENTRUM_LOOK=1, src/canalRecall/centrumLook): its records under the ones installed above, from
  // CENTRUM_LOOK_RECORDS, else the published file, else the lane's staged file (as the browser fetches them under ?centrumLook=1).
  if (rowFrontOn() && centrumLookOn()) {
    const file = [process.env.CENTRUM_LOOK_RECORDS, path.join(ROOT, 'public', CENTRUM_LOOK_BROWSER_PATH), path.join(ROOT, CENTRUM_LOOK_STAGED_PATH)].find(f => f && fs.existsSync(path.resolve(f)));
    if (file) addRowFrontRecords(rowFrontsFromFile(readJson(path.resolve(file))));
  }
  // Design units (DESIGN_UNITS=1, designUnits/draw.ts): the published segments, as the browser fetches them under ?designUnits=1.
  if (designUnitsOn()) {
    const file = path.join(ROOT, 'public', DESIGN_UNITS_BROWSER_PATH);
    if (fs.existsSync(file)) setDesignSegments(readJson(file));
  }
  const registerFacts = options.registerFacts === null ? undefined : options.registerFacts ?? publishedRegisterFacts();
  const gablesJson = readJson(path.join(EXTRACT, 'monument-gables.json'));
  const gables = new Map(Object.entries(gablesJson.buildings ?? {})) as any;
  const listed = new Set<string>(gablesJson.listedLandmarks ?? []);
  const landmarkIds = new Set<string>();
  for (const list of Object.values<string[]>(readJson(path.join(EXTRACT, 'landmark-buildings.json')).buildings ?? {})) for (const id of list) landmarkIds.add(String(id));
  setShopfronts(readJson(path.join(EXTRACT, 'shopfronts.json')));
  // Lane shopfront-feedback-20261123: the shop-template extract, as ownWorldView/vector-map install it when retailGround is
  // on (the default): without it decorateShopTemplate stamps nothing and no baked cell carries a template, a chain logo
  // or a historic pui (Leentje, Thorbeckeplein, drew generic panes under engine=own while world=live drew its pui).
  if (retailGroundOn()) {
    const gf = path.join(EXTRACT, 'ground-floors.json');
    if (groundFloorOn() && fs.existsSync(gf)) setGroundFloors(readJson(gf));
    const st = path.join(EXTRACT, 'shop-templates.json');
    setShopTemplates(fs.existsSync(st) ? readJson(st) : null);
  }
  // Live retail bays (retailBays/, default on since 2026-12-17): installed before the templates stamp the city, as
  // ownWorldView.loadDecorationExtracts does. Without it no baked cell carried `retailBays`, the runtime adopts world-v1
  // copies without re-decorating, and every custom model's open bay drew as a black lined void on the default world
  // (Haarlemmerdijk 93-113, 2026-12-18) while `?world=live` drew the fronts.
  if (retailBaysOn()) { const rb = path.join(EXTRACT, 'retail-bays.json'); setRetailBays(fs.existsSync(rb) ? readJson(rb) : null); }
  // Lane shop-band-ground (SHOP_RUN=1, shopRun.ts): the shops' anchor points; SHOP_ANCHORS_FILE reads a staged file.
  if (shopRunOn()) { const file = process.env.SHOP_ANCHORS_FILE ? path.resolve(process.env.SHOP_ANCHORS_FILE) : path.join(EXTRACT, 'shop-anchors.json'); setShopAnchors(fs.existsSync(file) ? readJson(file) : null); }
  const decorate = gameDecorator({ gables, landmarkIds, listed, registerFacts }) as (f: Feature) => Feature;
  /** What vector-map installs with setFeatureDecorator (the streamer applies decorateBuildingFeature itself). */
  const featureDecorator = gameFeatureDecorator({ gables, landmarkIds, listed, registerFacts }) as (f: Feature) => Feature;
  // Years, roof facts and the rail infrastructure table: the own engine's live path calls the same function
  // (gameTileEnricher.ts), and the runtime adopts cells without enriching, so the rail table must be baked here.
  // HouseSpecs (houseSpec/decorate.ts): HOUSE_SPECS=0 turns them off; HOUSE_SPECS_DIR reads another extract directory
  // (the lane's verification compiles against staging/house-specs before the integrator publishes).
  const enricher = gameTileEnricher({ constructionYearEnricher, roofFactsEnricher, composeEnrichers }, FILE_BASE,
    { fetch: fileFetch, search: '', houseSpecs: houseSpecsEnabled(null, process.env.HOUSE_SPECS), houseSpecsDir: houseSpecsDir(), ridgeAxesDir: ridgeAxesDir() });
  return { decorate, featureDecorator, enricher, fileFetch, fileBase: FILE_BASE };
}

export type Chain = ReturnType<typeof gameChain>;
export type TileStats = { sourceFeatures: number; droppedNested: number; noCell: number; geometryChangedByDecorator: number };

/** One z14 tile through the default path: the adopted (enriched) features and their styled copies. */
export async function loadTile(tile: string, chain: Chain, stats?: TileStats): Promise<Row[]> {
  if (!fs.existsSync(tileFile(tile))) return [];
  const collection = JSON.parse(zlib.gunzipSync(fs.readFileSync(tileFile(tile))).toString('utf8'));
  const copies: Feature[] = (collection.features ?? []).map((f: Feature) => ({ type: 'Feature', properties: { ...(f.properties || {}) }, geometry: f.geometry && JSON.parse(JSON.stringify(f.geometry)) }));
  const features = dropNestedDuplicates(copies as any) as Feature[];
  if (stats) { stats.sourceFeatures += copies.length; stats.droppedNested += copies.length - features.length; }
  const [x, y] = tile.split('/').map(Number);
  const apply = await chain.enricher({ z: 14, x, y }, undefined as any);
  if (apply) apply(features as any);
  // The streamer stamps `t14` on the adopted features before they are styled (buildingTilesBrowser.ts fetchTile); a cell
  // built without it puts `t14` last in the runtime's styled copy, not where the default path has it (key order).
  stampTile(features as any);
  const rows: Row[] = [];
  features.forEach((source, ordinal) => {
    const cell = source.geometry ? buildingCell(source.geometry) : null;
    if (!cell) { if (stats) stats.noCell++; return; }
    const before = JSON.stringify(source.properties);
    const styled = chain.decorate(source);
    if (JSON.stringify(source.properties) !== before) throw Error(`${source.properties.id}: a decorator mutated the source properties`);
    let raw = source;
    if (styled.geometry !== source.geometry) {
      // House rows: a chunk-owned pand's street wall (houseLine/rowFront.ts rowWallSlab, its own `#row-wall` id) is the
      // one decorator allowed to replace the footprint: the slab is what the world draws, so it is the cell's FOOT
      // (the chunk keeps hiding the pand's own id). A buurt-kit front (buurtGenerator/kit/frontKit.ts straightenFeature,
      // a row-front record) straightens its footprint onto the kit's front line; that ring is what the runtime draws too,
      // so it is the FOOT as well. Any other replaced geometry still stops the compile.
      if (isRowWallSlab(styled) || styled.properties?.rowFront) raw = { ...source, geometry: styled.geometry };
      else if (stats) stats.geometryChangedByDecorator++;
    }
    rows.push({ tile, ordinal, raw, styled, cell });
  });
  return rows;
}

/** The building ids of a z14 tile file (the ids a cell's hide list is matched against). */
export function tileFeatureIds(tile: string): string[] {
  if (!fs.existsSync(tileFile(tile))) return [];
  const collection = JSON.parse(zlib.gunzipSync(fs.readFileSync(tileFile(tile))).toString('utf8'));
  return (collection.features ?? []).map((f: Feature) => String(f.properties?.id));
}
/** The ids cache sits beside the compile output directory (`<out>.tile-ids.json`), not in it: the integrator publishes the directory. */
export const tileIdsCacheFile = (out: string) => `${out.replace(/\/$/, '')}.tile-ids.json`;
/** Each tile's covers slice hash (house line H3): the part of covers.json that hides a building of the tile.
 *  `cacheFile` (tileIdsCacheFile) holds the ids per tile keyed by the tile file's sha256, reused while a tile file is unchanged;
 *  a missing or stale cache is rebuilt by parsing the tiles that need it (the first run, about the cost of a full load). */
export function tileCoversHashes(tiles: string[], cacheFile: string | null, coversFile = COVERS): { hashes: Map<string, string>; ids: Map<string, string[]>; cache: TileIdsCache; parsed: number } {
  const hides = coversHides(fs.existsSync(coversFile) ? readJson(coversFile) : {});
  const cachePath = cacheFile;
  const cache: TileIdsCache | null = cachePath && fs.existsSync(cachePath) ? readJson(cachePath) : null;
  const shaOf = (t: string) => crypto.createHash('sha256').update(fs.existsSync(tileFile(t)) ? fs.readFileSync(tileFile(t)) : Buffer.from('absent')).digest('hex');
  const { ids, cache: next, parsed } = resolveTileIds(tiles, shaOf, cache, tileFeatureIds);
  return { hashes: new Map(tiles.map(t => [t, tileCoversHash(ids.get(t) ?? [], hides)])), ids, cache: next, parsed };
}
