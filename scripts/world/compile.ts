/**
 * World compiler v1: bake the city's buildings into `world-v1` cells (src/canalRecall/world/cellFormat.ts).
 *
 *   npm run world:compile                 # every cell -> artifacts/world/staging/
 *   npm run world:compile -- --changed    # only cells whose inputs changed since the last staging run
 *   npm run world:compile -- --tiles=8414/5384,8415/5384   # a subset (tests, quick looks)
 *   npm run world:compile -- --debug      # DEBUG cells: also the enriched source bags (ATTR), for diagnosis;
 *                                         # the runtime never needs them (cellFormat.ts, flags)
 *   npm run world:compile -- --against=none   # skip the reference check below (an intended decorator change)
 *   npm run world:compile -- --fresh-strings   # re-choose the shared string table (default: keep the reference's, so
 *                                         # unchanged cells stay byte-identical)
 *   npm run world:compile -- --no-policy  # cells exactly as the default path (no centimetre heights:
 *                                         # src/canalRecall/world/cellPolicy.ts)
 *   npm run world:compile -- --collinear  # also remove near-collinear vertices within 5 cm (held, #130)
 *   npm run world:compile -- --height-step=0.1 --eaves-step=0.1  # height/minHeight, eaves to the decimetre (held, #130)
 *   npm run world:compile -- --shell      # also bake the shells (format 6, lane R2-B #229): shells/<i_j>.bin (SHEL, the
 *                                         # coarse chunk of the cell) and far/<i_j>.bin (SHL1, the far ring's prisms)
 *   npm run world:compile -- --shell=far  # only the far ring's SHL1 files
 *   npm run world:compile -- --shell --full   # bake every shell again instead of keeping the ones whose inputs are
 *                                         # unchanged (the safety check: the output must be the same bytes)
 *   npm run world:compile -- --shell --at=52.3667,4.8702   # only the cells within --radius=250 metres of a spot, the rest
 *                                         # as published (repeat --at); for a branch's own pictures, never to commit
 *   ... --install                         # afterwards copy the result over public/data/extracts/amsterdam/world-v1
 *
 * Shells are the slow part (12 of 14 minutes), so a --shell run keeps every published shell whose key is unchanged
 * (units.ts: the bake code, the buildings, their neighbours, the streets) and bakes the others on all cores
 * (WORLD_JOBS=n sets how many). A stopped run continues where it was when the same command is given again.
 * A change to the mesh code (anything threeBuildingFeatures.ts imports) changes every key: that is a whole bake.
 * The building cells are the same bytes with or without --shell (BUILDING_FORMAT_VERSION 5: v6 only adds shell streams).
 * Format 4 also writes strings.bin, the shared string table (strings two or more cells use).
 *
 * Reference check (P2 bytes gate): every written cell is decoded and compared, whole (buildings, geometry,
 * styled bags, groups, party walls, hidden ids), with the same cell in --against (default: the published
 * public/data/extracts/amsterdam/world-v1, any format version) when that cell was compiled from the same
 * tile and global inputs (hidden ids only when covers.json is also unchanged); a difference throws. A format change must not change one decoded value.
 * Skipped on a --tiles subset (party walls into unloaded tiles are missing there).
 *
 * It reads what the default runtime path reads (building-tiles z14, building-facts years, roof-facts,
 * monument gables, landmark ids, shopfronts, covers.json, the kit tables) and runs the runtime's own
 * functions in the runtime's order: clone + dropNestedDuplicates (buildingTilesBrowser fetchTile), the
 * composed tile enricher (vector-map _ensureCompleteCity), decorateBuildingFeature + the decorator
 * chain (galleryPipeline.gameDecorator = vector-map _applyFeatureDecorator), roofPlanForFeature
 * (roofMesh), and BuildingContextIndex for party-wall neighbours. Nothing is reimplemented.
 * Output goes to staging only; publishing into public/data/extracts/amsterdam/world-v1/ is the
 * integrator's step (see the publish command in the report).
 */
import './useBrowserMath.js'; // first: the browser's Math.cos/sin (browserMath.ts)
import fs from 'node:fs';
import path from 'node:path';
import zlib from 'node:zlib';
import crypto from 'node:crypto';
import { ROOT, EXTRACT, readJson, tileFile, tileInputs, inputHash, CODE, GLOBAL_INPUTS, houseSpecsIndexStamp, houseSpecsDir, COVERS, tileCoversHashes, tileIdsCacheFile, type Feature, type Row, type TileStats } from './pipeline.js';
import { roofPlanForFeature } from '../../src/canalRecall/roofMesh.js';
import { KIT_HIDE_IDS } from '../../src/canalRecall/landmarkKits.js';
import { BuildingContextIndex } from '../../src/canalRecall/buildingContextIndex.js';
import { asPolygons } from '../../src/canalRecall/threeBuildingFeatures.js';
import { encodeCell, decodeCell, sameValue, rawFeature, styledFeature, sharedStringList, encodeGlobalStrings, GLOBAL_STRINGS_FILE, type GlobalStrings, HIDE_KIT, HIDE_COVER_OSM, HIDE_COVER_PAND, BUILDING_FORMAT_VERSION, type Cell, type CellBuilding, type HideEntry, type Geometry } from '../../src/canalRecall/world/cellFormat.js';
import { SHELL_LOOK, shellStreets } from './shellBake.js';
import type { CellResult, CellTask, GroupPart, GroupTask } from './bakeUnit.js';
import type { TileResult } from './tileUnit.js';
import { bundleUnit, jobCount, Pool } from './pool.js';
import { keepPublishedOrdinals } from './spotOrdinals.js';
import { digest, keyOf, namedEnv, readUnits, unitFiles, writeUnit, writeUnitsIndex, writeWhole, type Unit } from './units.js';
import { cellsNear, installWorld, tilesAround } from './spot.js';
import { FACADE_RECORD_VERSION } from '../../src/canalRecall/look/facadeRecord.js';
import { FACADE_SHELL_DIR } from '../../src/canalRecall/world/worldCells.js';
import { CELL_GRID, cellBounds, parseCellKey } from '../../src/canalRecall/world/cellGrid.js';
import { applyPolicy, emptyPolicyReport, summarisePolicy, policyOptionsOf, policyOptionsFromArgs, POLICY_VERSION, type PolicyOptions } from '../../src/canalRecall/world/cellPolicy.js';
import { readCell, readGlobalStrings } from './cellFiles.js';
import { shellLayerHash } from '../../src/canalRecall/world/shellLayers.js';
import { changedCoversTiles, coversHides } from '../../src/canalRecall/world/tileCovers.js';

// world-compiler-2 (2026-11-06, lane R2-B #229): --shell bakes the format-6 shell files; the cells are unchanged.
export const COMPILER_VERSION = 'world-compiler-2';
/** What a cell's shells are baked from beyond the cell itself (the mesher and its tables): a change rebakes every shell. */
// facadeExtras/facadeExtraCore are imported by threeBuildingMesh: listed so an extras-only change rebakes the shells (2026-11-13, downpipes/fins).
// Lane shopfront-feedback-20261123: the shop fronts a shell bakes (retailFront.ts and what it reads: templates, chain
// tables, the historic puis) are shell code too, so a shopfront change rebakes the shells instead of leaving stale fronts.
const SHELL_CODE = ['src/canalRecall/roofParts.ts', 'src/canalRecall/roofPartsMesh.ts', 'src/canalRecall/lowJuts/draw.ts', 'src/canalRecall/lowJuts/table.ts', 'src/canalRecall/frontSteps.ts', 'src/canalRecall/threeBuildingFeatures.ts', 'src/canalRecall/threeBuildingMesh.ts', 'src/canalRecall/retailFront.ts', 'src/canalRecall/farFronts.ts', 'src/canalRecall/retailTemplates.ts',
  'src/canalRecall/retailChains.ts', 'src/canalRecall/retailChains.gen.ts', 'src/canalRecall/retailChainLogos.gen.ts', 'src/canalRecall/retailFit/historic-puis.json', 'src/canalRecall/retailFit/historicPuiFront.ts', 'src/canalRecall/retailFit/historicPui.ts', 'src/canalRecall/retailBays/mesh.ts',
  'src/canalRecall/facadeExtras.ts', 'src/canalRecall/facadeExtraCore.ts', 'src/canalRecall/world/shellMesh.ts', 'src/canalRecall/world/shellLayers.ts', 'scripts/world/shellBake.ts', 'public/data/street-appearance/profiles.json', 'src/canalRecall/streetFronts.ts', 'src/canalRecall/routing/roadExtract.ts', 'src/canalRecall/routing/bikeAccess.ts', 'public/data/extracts/amsterdam/roads-v2/streets-routing.bin.gz'].map(f => path.join(ROOT, f));
const WORLD_FORMAT_VERSION = BUILDING_FORMAT_VERSION;
const args = process.argv.slice(2);
const flag = (name: string) => args.find(a => a === `--${name}` || a.startsWith(`--${name}=`));
const value = (name: string) => flag(name)?.split('=').slice(1).join('=');
const OUT = path.resolve(value('out') ?? path.join(ROOT, args.some(a => a.startsWith('--at=')) ? 'artifacts/world/spot' : 'artifacts/world/staging'));
const CHANGED = !!flag('changed');
const WITH_ROOF = !!flag('roof');
const DEBUG = !!flag('debug');
const ONLY_TILES = value('tiles')?.split(',').filter(Boolean);
const NO_POLICY = !!flag('no-policy');
/** Choose the shared string table afresh instead of keeping the reference's (see below). */
const FRESH_STRINGS = !!flag('fresh-strings');
const POLICY_OPTIONS: PolicyOptions = policyOptionsFromArgs(process.argv.slice(2));
const SHELL = flag('shell') ? (value('shell') === 'far' ? 'far' : 'all') : null;
/** F1 (#380): also bake record shells (SHEL level 3 + FREC) into world-v1/facade/; needs --shell. Absent, every output is unchanged. */
const FACADE_RECORDS = !!flag('facade-records');
if (FACADE_RECORDS && SHELL !== 'all') throw Error('--facade-records needs --shell');
// --shell-reach-km (lane R4-A #243, default 5): no SHEL for a cell farther than this from every roads-v1 cell. The
// baked coarse tier holds the ~96 cells nearest the camera (desktop; ~5.5 km in the outskirts), and the camera stays
// over the ridable city, so those cells never draw baked; the far ring (SHL1) still covers them. 0 keeps every cell.
const SHELL_REACH_KM = Number(value('shell-reach-km') ?? 5);
/** Bake every shell again (units.ts keys ignored). */
const FULL = !!flag('full');
/** --at=lat,lng: only the cells round these spots; everything else is the published world's. */
const SPOTS = args.filter(a => a.startsWith('--at=')).map(a => a.slice(5).split(',').map(Number) as [number, number]);
const RADIUS_M = Number(value('radius') ?? 250);
if (SPOTS.some(s => s.length !== 2 || !(s[0] > 52 && s[0] < 53) || !(s[1] > 4 && s[1] < 6))) throw Error('--at=lat,lng: latitude first, in Amsterdam');
if (SPOTS.length && (flag('changed') || flag('debug') || flag('tiles') || flag('no-policy') || SHELL !== 'all' || FACADE_RECORDS)) throw Error('--at goes with --shell, and not with --changed, --debug, --tiles, --no-policy or --facade-records');
const PUBLISHED = path.join(EXTRACT, 'world-v1');
if (flag('install') && (OUT === PUBLISHED || (ONLY_TILES && !SPOTS.length))) throw Error('--install copies a whole compile from another --out');
const AGAINST = value('against') === 'none' ? null : path.resolve(value('against') ?? path.join(EXTRACT, 'world-v1'));

const sha = (b: Uint8Array | string) => crypto.createHash('sha256').update(b).digest('hex');
const gz = (b: Uint8Array) => zlib.gzipSync(b, { level: 6 }); // Node writes mtime 0, so output is reproducible
const exists = (p: string) => fs.existsSync(p);
void tileFile;

async function main() {
  const t0 = performance.now();
  const elevation = readJson(path.join(EXTRACT, 'elevation-v1/index.json'));
  if (elevation.cellSizeM !== CELL_GRID.cellSizeM || elevation.origin.join() !== CELL_GRID.origin.join() || elevation.metresPerDegree.join() !== CELL_GRID.metresPerDegree.join()) throw Error('cellGrid.ts no longer matches elevation-v1/index.json');
  const roadCells = new Set<string>(readJson(path.join(EXTRACT, 'roads-v1/cells.json')).cells);
  const index = readJson(path.join(EXTRACT, 'building-tiles/index-z14.json'));
  let tileList: string[] = index.tileList.map((t: string) => t.replace(/^14\//, ''));
  if (ONLY_TILES) tileList = tileList.filter(t => ONLY_TILES.includes(t));

  const globalHash = inputHash([...CODE, ...GLOBAL_INPUTS]);
  const tileHash = new Map(tileList.map(t => [t, inputHash(tileInputs(t))]));
  // covers.json is not a global input (house line H3): each tile hashes the slice of it that hides one of its buildings
  // (<out>.tile-ids.json remembers each tile's ids while its file is unchanged), so an install rebuilds only its cells.
  const tc = tileCoversHashes(tileList, tileIdsCacheFile(OUT)), tileCovers = tc.hashes;
  console.log(`covers slices: ${tc.parsed} of ${tileList.length} tile files parsed for ids`);
  // With --shell every cell is encoded again (a minute) and the shells are kept by key: the tile-level shortcut below left
  // a group tile's other cells out of the bake, and a building's windows depend on every building of its group.
  const previous = CHANGED && !SHELL && exists(path.join(OUT, 'index.json')) ? readJson(path.join(OUT, 'index.json')) : null;

  // --changed: which cells must be rebuilt, and which tiles to load for them (their own + neighbouring cells', for context).
  let rebuild: Set<string> | null = null, load = tileList;
  if (previous) {
    const prevTiles: Record<string, string> = previous.tileHashes ?? {};
    const changedTiles = new Set(tileList.filter(t => prevTiles[t] !== tileHash.get(t)));
    for (const t of changedCoversTiles(tileList, previous.tileCovers, tileCovers)) changedTiles.add(t);
    for (const t of Object.keys(prevTiles)) if (!tileHash.has(t)) changedTiles.add(t);
    rebuild = new Set();
    const allStale = previous.globalHash !== globalHash || !!previous.debug !== DEBUG;
    for (const [key, entry] of Object.entries<any>(previous.cells)) if (allStale || entry.tiles.some((t: string) => changedTiles.has(t))) rebuild.add(key);
    const newTiles = [...changedTiles].filter(t => !Object.values<any>(previous.cells).some(e => e.tiles.includes(t)));
    const ring = new Set<string>();
    for (const key of rebuild) { const [i, j] = parseCellKey(key); for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) ring.add(`${i + di}_${j + dj}`); }
    const want = new Set<string>(newTiles);
    for (const key of ring) for (const t of previous.cells[key]?.tiles ?? []) want.add(t);
    load = tileList.filter(t => want.has(t));
    console.log(`--changed: ${changedTiles.size} tiles changed, ${rebuild.size} cells to rebuild, loading ${load.length} tiles${allStale ? ' (code, global inputs or --debug changed: all cells)' : ''}`);
    if (!rebuild.size && !newTiles.length) { console.log('nothing changed'); return; }
  }

  // --at: the cells round the spots, and every tile that holds a building of their group tiles or a neighbour of one.
  const base = SPOTS.length ? readJson(path.join(PUBLISHED, 'index.json')) : null;
  const spotCells = base ? new Set(cellsNear(SPOTS, RADIUS_M).filter(k => base.cells[k])) : null;
  if (spotCells) {
    if (!spotCells.size) throw Error('--at: no buildings there');
    const strings = readGlobalStrings(PUBLISHED), groups = new Set<string>();
    for (const key of spotCells) for (const b of decodeCell(zlib.gunzipSync(fs.readFileSync(path.join(PUBLISHED, 'cells', `${key}.bin`))), key, strings).buildings) groups.add(b.group ?? b.tile);
    const want = tilesAround(groups);
    load = tileList.filter(t => want.has(t));
    fs.rmSync(OUT, { recursive: true, force: true });
    fs.cpSync(PUBLISHED, OUT, { recursive: true });
    console.log(`--at: ${spotCells.size} cells (${[...spotCells].join(' ')}), loading ${load.length} tiles`);
  }

  // The reference cells (published world-v1) and which of them came from the inputs this run reads.
  // Not on a --tiles subset: party walls into tiles that were not loaded are missing there, so cells legitimately differ.
  const reference = AGAINST && AGAINST !== OUT && !ONLY_TILES && !SPOTS.length && exists(path.join(AGAINST, 'index.json')) ? readJson(path.join(AGAINST, 'index.json')) : null;
  const ownSources: Record<string, string> = {};
  for (const f of GLOBAL_INPUTS) ownSources[path.relative(ROOT, f)] = exists(f) ? sha(fs.readFileSync(f)) : 'absent';
  // covers.json feeds only the hidden ids: when a cell's slice of it differs from the reference's, its buildings are
  // still compared, its hide list is not. A reference compiled before H3 has no per-tile slices, so it is compared on
  // the whole file (its sources entry), as before.
  const coversKey = path.relative(ROOT, COVERS), coversSha = exists(COVERS) ? sha(fs.readFileSync(COVERS)) : 'absent';
  const referenceGlobalsMatch = !!reference && Object.entries(ownSources).every(([f, h]) => reference.sources?.[f] === h);
  const referenceCoversMatch = !!reference && reference.sources?.[coversKey] === coversSha;
  const coversMatchFor = (tiles: string[]): boolean => !!reference && (referenceCoversMatch || (!!reference.tileCovers && tiles.every(t => reference.tileCovers[t] === tileCovers.get(t))));
  const against = { dir: reference ? path.relative(ROOT, AGAINST!) : null, referenceFormat: reference?.format ?? null, globalInputsMatch: referenceGlobalsMatch, coversMatch: referenceCoversMatch, hideCompared: 0, compared: 0, buildings: 0, skippedStale: [] as string[], missing: [] as string[] };
  // 1. Tiles -> raw (enriched) features and their styled copies, as BuildingTileStreamer adopts and styles them.
  const rows: Row[] = [];
  const stats: TileStats & { styledChanged: number } = { sourceFeatures: 0, droppedNested: 0, noCell: 0, geometryChangedByDecorator: 0, styledChanged: 0 };
  const td = performance.now();
  const tileBundle = await bundleUnit(ROOT, 'scripts/world/tileUnit.ts');
  const tilePool = new Pool(tileBundle, Math.min(load.length, jobCount(1.5, 4)), { root: ROOT, sourceBags: DEBUG || NO_POLICY }, 3000);
  try {
    const results = load.map(t => tilePool.run<TileResult>(t));
    let ti = 0;
    // In the order of `load`, whichever worker is done first: row order decides building order in a cell.
    for (const r of results) {
      const t = await r;
      stats.styledChanged += t.styledChanged;
      for (const k of ['sourceFeatures', 'droppedNested', 'noCell', 'geometryChangedByDecorator'] as const) stats[k] += t.stats[k];
      for (const row of t.rows) rows.push(row);
      if (++ti % 50 === 0) console.log(`  ${ti}/${load.length} tiles, ${rows.length} buildings`);
    }
  } finally { await tilePool.close(); }
  const pipelineMs = performance.now() - td;
  let roofMs = 0;
  if (stats.geometryChangedByDecorator) throw Error(`${stats.geometryChangedByDecorator} buildings had their geometry replaced by a decorator; FOOT would not be the drawn footprint`);

  // 2. Party-wall neighbours, with the runtime's index and exclusion rule (threeBuildingsBrowser.contextFor).
  const kitHide = new Set(KIT_HIDE_IDS);
  const boxOf = (f: Feature): [number, number, number, number] => { const box: [number, number, number, number] = [Infinity, Infinity, -Infinity, -Infinity]; for (const [px, py] of asPolygons(f.geometry).flat(2)) { box[0] = Math.min(box[0], px); box[1] = Math.min(box[1], py); box[2] = Math.max(box[2], px); box[3] = Math.max(box[3], py); } return box; };
  const boxes = new Map<Feature, [number, number, number, number]>();
  const bounds = (f: Feature) => { let b = boxes.get(f); if (!b) boxes.set(f, b = boxOf(f)); return b; };
  const ctx = new BuildingContextIndex(rows.map(r => r.styled), bounds);

  // 3. Hidden ids: covers.json (model -> pands / OSM ways) and the kit tables.
  const hides = new Map<string, HideEntry>();
  for (const id of KIT_HIDE_IDS) hides.set(id, { id, reasons: HIDE_KIT, models: [] });
  for (const c of coversHides(exists(COVERS) ? readJson(COVERS) : {}).values()) {
    const h = hides.get(c.id);
    if (!h) hides.set(c.id, { ...c, models: [...c.models] });
    else { h.reasons |= c.reasons; for (const m of c.models) if (!h.models.includes(m)) h.models.push(m); }
  }

  // 4. Cells.
  const byCell = new Map<string, Row[]>();
  for (const r of rows) { let l = byCell.get(r.cell); if (!l) byCell.set(r.cell, l = []); l.push(r); }
  if (spotCells) {
    const strings = readGlobalStrings(PUBLISHED), rebuilt = [...spotCells].flatMap(key => byCell.get(key) ?? []), tiles = new Set(rebuilt.map(r => r.tile));
    const published = new Map(Object.keys(base.cells).filter(key => base.cells[key].tiles.some((t: string) => tiles.has(t))).map(key => [key, readCell(PUBLISHED, key, strings).buildings] as const));
    keepPublishedOrdinals(rebuilt.map(r => ({ id: String(r.styled.properties.id), tile: r.tile, ordinal: r.ordinal })), published, spotCells).forEach((ordinal, i) => { rebuilt[i].ordinal = ordinal; });
  }
  const localIndex = new Map<Feature, { cell: string; index: number }>();
  for (const [cell, list] of byCell) list.forEach((r, index) => localIndex.set(r.styled, { cell, index }));
  fs.mkdirSync(path.join(OUT, 'cells'), { recursive: true });
  const cellsOut: Record<string, any> = base ? { ...base.cells } : previous && rebuild ? { ...previous.cells } : {};
  const streamTotals: Record<string, { raw: number; gz: number }> = {};
  const hiddenPlaced = new Set<string>();
  const built: { key: string; list: Row[]; cell: Cell }[] = [], policyReport = emptyPolicyReport();
  let written = 0, rawTotal = 0, gzTotal = 0, maxGz = 0;
  for (const [key, list] of [...byCell].sort(([a], [b]) => a.localeCompare(b))) {
    if (rebuild && !rebuild.has(key) && previous.cells[key]) continue;
    const [i, j] = parseCellKey(key);
    const buildings: CellBuilding[] = list.map(r => {
      const tr = performance.now();
      const roof = WITH_ROOF ? roofPlanForFeature(r.styled as any) : null;
      roofMs += performance.now() - tr;
      const own = r.styled, ownId = String(own.properties.id);
      const neighbours = ctx.neighbors([own], f => String(f.properties.id) === ownId || kitHide.has(String(f.properties.id)))
        .map(f => { const at = localIndex.get(f)!; return at.cell === key ? at.index : String(f.properties.id); });
      const polygons = asPolygons(own.geometry), [lng, lat] = polygons[0]?.[0]?.[0] ?? [0, 0];
      const n = 2 ** 14, rad = lat * Math.PI / 180, group = `${Math.floor(((lng + 180) / 360) * n)}/${Math.floor(((1 - Math.log(Math.tan(rad) + 1 / Math.cos(rad)) / Math.PI) / 2) * n)}`;
      // As the decoder gives a building back (the whole-cell round-trip check compares keys): a runtime cell carries
      // the styled bag as its only bag; absent keys are absent, not undefined.
      const b: CellBuilding = { id: ownId, tile: r.tile, ordinal: r.ordinal, geometry: r.raw.geometry as Geometry, attr: DEBUG ? r.raw.properties : r.styled.properties };
      if (DEBUG && r.styled !== r.raw) b.styled = r.styled.properties;
      if (roof) b.roof = roof;
      b.group = group; b.neighbours = neighbours;
      return b;
    });
    const ids = new Set(buildings.map(b => b.id));
    const hide = [...hides.values()].filter(h => ids.has(h.id));
    for (const h of hide) hiddenPlaced.add(h.id);
    const cell: Cell = DEBUG ? { i, j, buildings, hide, debug: true } : { i, j, buildings, hide };
    // The compile policy (cellPolicy.ts): heights to POLICY_OPTIONS.heightStepM; with --collinear, near-collinear vertices within 5 cm removed.
    built.push({ key, list, cell: NO_POLICY ? cell : applyPolicy(cell, policyReport, POLICY_OPTIONS) });
  }

  // The shared string table (format 4): strings two or more cells use. A --changed run keeps the table it
  // compiled before (cells it does not rewrite were encoded against it); new strings stay in their cell.
  // A full run keeps the reference's table too (the published world-v1), unless --fresh-strings: every cell refers to
  // the table by index, so a table re-chosen from city-wide counts re-encodes every cell when a few buildings change
  // their strings (round j, 2026-11-15: 285 restored fronts dropped 60 strings and changed 595 cells' bytes with no
  // change to their buildings). Kept, a cell is byte-identical unless its own buildings change; a string the table
  // lacks stays in its cell, and a string no cell uses any more costs only its bytes in strings.bin.
  let globals: GlobalStrings | undefined, globalsBytes: Uint8Array | undefined;
  const keepTable = !!base || !!rebuild && previous?.strings && exists(path.join(OUT, GLOBAL_STRINGS_FILE));
  // --against=none skips the check, not the table: the published one is kept, so unchanged cells keep their bytes.
  const tableFrom = reference ? AGAINST! : AGAINST || ONLY_TILES || FRESH_STRINGS || OUT === PUBLISHED ? null : PUBLISHED;
  const referenceGlobals = tableFrom ? readGlobalStrings(tableFrom) : undefined;
  if (keepTable) globals = readGlobalStrings(OUT);
  else ({ bytes: globalsBytes, table: globals } = encodeGlobalStrings(FRESH_STRINGS || !referenceGlobals ? sharedStringList(built.map(b => encodeCell(b.cell).strings)) : sharedStringList([], referenceGlobals)));

  // What the shells are baked from: the cells as compiled, which every written cell is checked to decode to.
  const decoded = new Map<string, Cell>();
  if (SHELL) for (const { key, cell } of built) decoded.set(key, cell);
  for (const { key, list, cell } of built) {
    if (spotCells && !spotCells.has(key)) continue;
    const [i, j] = parseCellKey(key), buildings = cell.buildings, hide = cell.hide;
    const encoded = encodeCell(cell, WORLD_FORMAT_VERSION, globals);
    // Verify before writing: the decoded cell must give back exactly the cell (the default path's raw and styled
    // features, through the policy).
    const back = decodeCell(encoded.bytes, key, globals);
    back.buildings.forEach((b, k) => { if (!sameValue(b, buildings[k])) throw Error(`${key}: ${b.id} does not round-trip`); });
    if (!sameValue(back, cell)) throw Error(`${key}: the cell does not round-trip`);
    if (NO_POLICY) back.buildings.forEach((b, k) => {
      const src = list[k], raw = rawFeature(b), styled = styledFeature(b, raw);
      // A runtime cell gives back the styled bag only (raw === styled); a DEBUG cell also the source bag.
      if ((DEBUG && !sameValue(raw.properties, src.raw.properties)) || !sameValue(raw.geometry, src.raw.geometry) || !sameValue(styled.properties, src.styled.properties)) throw Error(`${key}: ${b.id} does not round-trip`);
    });
    if (reference) {
      const entry = reference.cells?.[key], file = path.join(AGAINST!, 'cells', `${key}.bin`);
      // A reference compiled under a different policy (or a policy when this run has none) cannot be compared.
      const refOptions = policyOptionsOf(reference), policyClash = !!refOptions && (NO_POLICY || refOptions.collinear !== POLICY_OPTIONS.collinear || refOptions.heightStepM !== POLICY_OPTIONS.heightStepM || refOptions.eavesStepM !== POLICY_OPTIONS.eavesStepM);
      const fresh = !policyClash && referenceGlobalsMatch && !!entry && entry.tiles.every((t: string) => reference.tileHashes?.[t] === tileHash.get(t)) && entry.tiles.join() === [...new Set(list.map(r => r.tile))].sort().join();
      if (!entry || !exists(file)) against.missing.push(key);
      else if (!fresh) against.skippedStale.push(key);
      else {
        // A reference compiled without the policy is compared through it (the policy is applied once).
        const decoded = decodeCell(zlib.gunzipSync(fs.readFileSync(file)), `reference ${key}`, referenceGlobals);
        const old = refOptions || NO_POLICY ? decoded : applyPolicy(decoded, undefined, POLICY_OPTIONS);
        if (!!old.debug !== DEBUG) against.skippedStale.push(key);
        else {
          if (old.buildings.length !== back.buildings.length) throw Error(`${key}: ${back.buildings.length} buildings, the reference cell has ${old.buildings.length}`);
          back.buildings.forEach((b, k) => { if (!sameValue(b, old.buildings[k])) throw Error(`${key}: ${b.id} decodes differently from the reference cell (${against.dir})`); });
          const hideComparable = coversMatchFor(entry.tiles);
          if (hideComparable) against.hideCompared++;
          if (!sameValue(hideComparable ? back : { ...back, hide: [] }, hideComparable ? old : { ...old, hide: [] })) throw Error(`${key}: the decoded cell differs from the reference cell (${hideComparable ? 'hidden ids or ' : ''}cell fields)`);
          against.compared++; against.buildings += back.buildings.length;
        }
      }
    }
    const zipped = gz(encoded.bytes);
    writeWhole(path.join(OUT, 'cells', `${key}.bin`), zipped);
    const streams: Record<string, { offset: number; bytes: number; gz: number }> = {};
    for (const s of encoded.streams) {
      const g = gz(encoded.bytes.subarray(s.offset, s.offset + s.bytes)).length;
      streams[s.tag.trim()] = { offset: s.offset, bytes: s.bytes, gz: g };
      const t = streamTotals[s.tag.trim()] ??= { raw: 0, gz: 0 }; t.raw += s.bytes; t.gz += g;
    }
    cellsOut[key] = { bounds: cellBounds(i, j), buildings: buildings.length, hidden: hide.length, bytes: encoded.bytes.length, gzBytes: zipped.length, sha256: sha(zipped), streams, tiles: [...new Set(list.map(r => r.tile))].sort(), inRoadsV1: roadCells.has(key) };
    written++; rawTotal += encoded.bytes.length; gzTotal += zipped.length; maxGz = Math.max(maxGz, zipped.length);
  }

  // 5. Shells (--shell): from the decoded cells (what the runtime reads), each cell's buildings with their party-wall
  // neighbours in other cells as context, through the runtime coarse build (shellBake.ts).
  const shellReport = SHELL ? { look: SHELL_LOOK, cells: 0, kept: 0, baked: 0, groupsBaked: 0, jobs: 0, bakeCode: '', beyondReach: 0, reachKm: SHELL_REACH_KM, coarseTriangles: 0, farPrisms: 0, wallMs: 0, shelGz: [] as number[], farGz: [] as number[] } : null;
  // The mesher's sources and (lane R4-A #243) the facade atlas layer table the SHEL `layers` bytes index.
  const layerHash = shellLayerHash(), shellHash = sha(`${inputHash(SHELL_CODE)}:${layerHash}:reach${SHELL_REACH_KM}`);
  const units = new Map<string, Unit>();
  if (shellReport) {
    const ts = performance.now();
    for (const sub of SHELL === 'all' ? ['shells', 'far'] : ['far']) fs.mkdirSync(path.join(OUT, sub), { recursive: true });
    if (FACADE_RECORDS) fs.mkdirSync(path.join(OUT, FACADE_SHELL_DIR), { recursive: true });
    const byId = new Map<string, Feature>(), digests = new Map<string, string>();
    for (const c of decoded.values()) for (const b of c.buildings) byId.set(b.id, styledFeature(b, rawFeature(b)) as Feature);
    const digestOf = (id: string): string => { let d = digests.get(id); if (!d) digests.set(id, d = digest(byId.get(id)!)); return d; };
    const roadKeys = Object.entries<any>(cellsOut).filter(([, c]) => c.inRoadsV1).map(([k]) => k.split('_').map(Number));
    // Lane R4-A (#243): the runtime's coarse chunk is a z14 group tile, and its composition sets window layers, so the
    // bake builds each group tile's chunk as the runtime does (shellBake.ts bakeGroupChunk) and gives every cell its
    // own buildings' ranges. Members in (source tile, ordinal) order, as the tile streamer delivers them; context by
    // the runtime rule (contextFor: neighbours not in the group, not kit-hidden).
    const groupMembers = new Map<string, { id: string; tile: string; ordinal: number }[]>();
    for (const cell of decoded.values()) for (const b of cell.buildings) if (!kitHide.has(b.id)) {
      const g = b.group ?? b.tile;
      let list = groupMembers.get(g); if (!list) groupMembers.set(g, list = []);
      list.push({ id: b.id, tile: b.tile, ordinal: b.ordinal });
    }
    for (const list of groupMembers.values()) list.sort((a, b) => a.tile < b.tile ? -1 : a.tile > b.tile ? 1 : a.ordinal - b.ordinal);

    // What each cell's shells depend on (units.ts). `code`: the bundle the workers run, the catalogue it reads, the flags.
    const bundle = await bundleUnit(ROOT, 'scripts/world/bakeUnit.ts'), profilesFile = path.join(ROOT, 'public/data/street-appearance/profiles.json');
    const env = namedEnv(bundle.code, process.env);
    if (env.length) console.log(`flags the shell bake sees: ${env.join(' ')}`);
    const code = keyOf([bundle.hash, exists(profilesFile) ? sha(fs.readFileSync(profilesFile)) : 'absent', env, SHELL === 'all' ? 'all' : 'far']);
    shellReport.bakeCode = code;
    const shellCtx = new BuildingContextIndex([...byId.values()], bounds);
    type Group = { key: string; source: Feature[]; context: Feature[] };
    const groups = new Map<string, Group | null>();
    const groupOf = (g: string): Group | null => {
      let made = groups.get(g);
      if (made === undefined) {
        const ids = (groupMembers.get(g) ?? []).map(m => m.id), own = new Set(ids), source = ids.map(id => byId.get(id)!);
        const context = source.length ? shellCtx.neighbors(source, f => own.has(String(f.properties.id)) || kitHide.has(String(f.properties.id))) as Feature[] : [];
        const streets = source.length ? shellStreets(ROOT, source as any) : undefined;
        groups.set(g, made = source.length ? { source, context, key: keyOf([code, ids.map(digestOf), context.map(f => digestOf(String(f.properties.id))), streets ? sha(new Uint8Array(streets.buffer)) : 'none']) } : null);
      }
      return made;
    };
    // Kept shells: this directory's own (a stopped run, or the last one), then the published world's.
    const stores = FULL || FACADE_RECORDS ? [] : [...new Set([OUT, PUBLISHED])].map(dir => ({ dir, units: readUnits(dir) }));
    if (FULL) fs.rmSync(path.join(OUT, 'units.ndjson'), { force: true });
    type Bake = { cell: string; key: string; groups: string[]; shell: boolean; parts: Map<string, GroupPart>; missing: number };
    const bakes: Bake[] = [];
    const finish = (key: string, unit: Unit) => {
      const entry = cellsOut[key];
      units.set(key, unit);
      delete entry.shell; delete entry.far;
      if (unit.shell) entry.shell = unit.shell;
      if (unit.far) entry.far = unit.far;
    };
    for (const [key, cell] of decoded) {
      if (spotCells && !spotCells.has(key)) continue;
      const own = [...new Set(cell.buildings.map(b => b.group ?? b.tile))];
      const reach = SHELL === 'all' && SHELL_REACH_KM > 0 ? roadKeys.reduce((d, [a, b]) => Math.min(d, Math.hypot(cell.i - a, cell.j - b)), Infinity) : 0;
      if (reach > SHELL_REACH_KM) shellReport.beyondReach++;
      const shell = SHELL === 'all' && reach <= SHELL_REACH_KM;
      // The far level leaves out what an installed model or kit replaces (HIDE): the model draws there, and a prism
      // the size of the footprint covered it (S4 Zuidas towers, lane R2-B #229).
      const unitKey = keyOf([code, cell.i, cell.j, shell ? 1 : 0, own.map(g => groupOf(g)?.key ?? 'empty'), cell.buildings.map(b => digestOf(b.id)), cell.buildings.map(b => b.group ?? b.tile), cell.hide.map(h => h.id)]);
      let kept = false;
      for (const { dir, units: known } of stores) {
        const unit = known.get(key), files = unit?.key === unitKey ? unitFiles(dir, key, unit) : null;
        if (!files) continue;
        if (dir !== OUT) writeUnit(OUT, key, unit!, files);
        finish(key, unit!); kept = true; shellReport.kept++;
        break;
      }
      if (!kept) bakes.push({ cell: key, key: unitKey, groups: own.filter(g => groupOf(g)), shell, parts: new Map(), missing: 0 });
    }
    const needed = new Map<string, Bake[]>();
    for (const b of bakes) { b.missing = b.groups.length; for (const g of b.groups) { const l = needed.get(g); if (l) l.push(b); else needed.set(g, [b]); } }
    const jobs = bakes.length ? Math.min(Math.max(needed.size, 1), jobCount(1.5)) : 0;
    shellReport.baked = bakes.length; shellReport.groupsBaked = needed.size; shellReport.jobs = jobs;
    console.log(`shells: ${shellReport.kept} cells kept, ${bakes.length} to bake from ${needed.size} group tiles on ${jobs} workers${FULL ? ' (--full)' : ''}`);
    if (jobs) {
      const pool = new Pool(bundle, jobs, { root: ROOT, extract: EXTRACT, specsDir: FACADE_RECORDS ? houseSpecsDir() : null }, 4000);
      let done = 0;
      const bakeCell = async (b: Bake): Promise<void> => {
        const cell = decoded.get(b.cell)!, parts = b.groups.map(g => b.parts.get(g)!);
        b.parts.clear();
        const task: CellTask = { kind: 'cell', cell: b.cell, i: cell.i, j: cell.j, features: cell.buildings.map(x => byId.get(x.id)!) as any, groups: cell.buildings.map(x => x.group ?? x.tile), hidden: cell.hide.map(h => h.id), parts: parts.map(p => p.chunk), records: parts.flatMap(p => p.record ? [p.record] : []), shell: b.shell };
        const r = await pool.run<CellResult>(task, parts.flatMap(p => Object.values(p.chunk).filter(ArrayBuffer.isView).map(v => (v as Uint8Array).buffer as ArrayBuffer)), true);
        const unit: Unit = { key: b.key, ...r.unit };
        writeUnit(OUT, b.cell, unit, r.files);
        delete cellsOut[b.cell].facade;
        if (r.facade) { writeWhole(path.join(OUT, FACADE_SHELL_DIR, `${b.cell}.bin`), r.facade.bytes); cellsOut[b.cell].facade = r.facade.entry; }
        finish(b.cell, unit);
        if (++done % 50 === 0) console.log(`  ${done}/${bakes.length} cells baked, ${Math.round((performance.now() - ts) / 1000)} s`);
      };
      try {
        // Group tiles in the order the cells first need them, a finished cell before the next group: few parts wait at a time.
        await Promise.all([...bakes.filter(b => !b.missing).map(bakeCell), ...[...needed].map(async ([g, users]) => {
          const { source, context } = groupOf(g)!;
          const task: GroupTask = { kind: 'group', source: source as any, context: context as any, cells: users.map(b => ({ cell: b.cell, ids: decoded.get(b.cell)!.buildings.map(x => x.id) })) };
          const parts = await pool.run<GroupPart[]>(task);
          await Promise.all(users.map((b, k) => { b.parts.set(g, parts[k]); return --b.missing ? undefined : bakeCell(b); }));
        })]);
      } finally { await pool.close(); }
    }
    if (base) for (const [key, unit] of readUnits(PUBLISHED)) if (!units.has(key)) units.set(key, unit);
    for (const [key, u] of units) {
      if (!u.far && !u.shell) continue;
      shellReport.cells++; shellReport.coarseTriangles += u.triangles; shellReport.farPrisms += u.prisms;
      for (const [field, entry] of [['shell', u.shell], ['far', u.far]] as const) if (entry) {
        for (const [tag, x] of Object.entries(entry.streams)) { const t = streamTotals[tag] ??= { raw: 0, gz: 0 }; t.raw += x.bytes; t.gz += x.gz; }
        (field === 'shell' ? shellReport.shelGz : shellReport.farGz).push(entry.gzBytes);
      }
      void key;
    }
    shellReport.wallMs = Math.round(performance.now() - ts);
  }
  const shells = SHELL ? { format: 6, look: SHELL_LOOK, hash: shellHash, layers: layerHash, shel: SHELL === 'all', far: true, ...(FACADE_RECORDS ? { records: true, recordVersion: FACADE_RECORD_VERSION } : {}) } : undefined;

  // Which cells each source tile's buildings landed in: the tile-preserving consumer fetches these.
  const tileCells: Record<string, string[]> = {};
  for (const [key, entry] of Object.entries<any>(cellsOut)) for (const t of entry.tiles) (tileCells[t] ??= []).push(key);
  for (const t of Object.keys(tileCells)) tileCells[t].sort();

  const sources: Record<string, string> = {};
  for (const f of [...GLOBAL_INPUTS, path.join(EXTRACT, 'building-tiles/index-z14.json'), path.join(EXTRACT, 'elevation-v1/index.json'), path.join(EXTRACT, 'roads-v1/cells.json')]) sources[path.relative(ROOT, f)] = exists(f) ? sha(fs.readFileSync(f)) : 'absent';
  sources['building-tiles+building-facts+roof-facts (per tile, combined)'] = sha([...tileHash.entries()].sort().map(e => e.join(':')).join('\n'));
  sources['code'] = inputHash(CODE);
  sources[coversKey] = coversSha; // not a global input (tileCovers below): recorded so an older compiler's reference check can read it
  if (globalsBytes) writeWhole(path.join(OUT, GLOBAL_STRINGS_FILE), gz(globalsBytes));
  const stringsFile = path.join(OUT, GLOBAL_STRINGS_FILE);
  const strings = globals ? { file: GLOBAL_STRINGS_FILE, count: globals.list.length, hash: globals.hash, gzBytes: fs.statSync(stringsFile).size, sha256: sha(fs.readFileSync(stringsFile)) } : undefined;
  const policy = NO_POLICY ? undefined : POLICY_VERSION, policyOptions = NO_POLICY ? undefined : POLICY_OPTIONS;
  const compiled = { version: 1, format: WORLD_FORMAT_VERSION, ...(policy ? { policy, policyOptions } : {}), ...(strings ? { strings } : {}), ...(shells ? { shells } : {}), debug: DEBUG, compiler: COMPILER_VERSION, grid: CELL_GRID, generatedFrom: 'building-tiles', ...houseSpecsIndexStamp(), sources, globalHash, tileHashes: Object.fromEntries(tileHash), tileCovers: Object.fromEntries(tileCovers), tileCells, cells: cellsOut };
  // --at: the published index with these cells' entries. Its hashes stay the published compile's, so the world still reads
  // as stale, and `partial` makes worldV1Inputs.test.ts refuse it if it is ever committed.
  const indexOut = base ? { ...base, partial: [...new Set([...(base.partial ?? []), ...spotCells!])].sort(), tileCells, cells: cellsOut } : compiled;
  // Files of cells that no longer exist, or no longer have a shell.
  if (!ONLY_TILES) for (const [sub, has] of [['cells', () => true], ['shells', (c: any) => !!c.shell], ['far', (c: any) => !!c.far]] as const) {
    const dir = path.join(OUT, sub);
    if (exists(dir) && (sub === 'cells' || SHELL === 'all')) for (const f of fs.readdirSync(dir)) { const c = cellsOut[f.replace(/\.bin$/, '')]; if (!f.endsWith('.bin') || !c || !has(c)) fs.rmSync(path.join(dir, f)); }
  }
  writeWhole(path.join(OUT, 'index.json'), JSON.stringify(indexOut));
  if (SHELL) writeUnitsIndex(OUT, units);
  if (!ONLY_TILES) fs.writeFileSync(tileIdsCacheFile(OUT), JSON.stringify(tc.cache));
  // The runtime's probe reads only this (tileCells and the cell list, ~5 % of index.json): the 400 KB index cost
  // world-v1 ~150 ms against the default path at page start (lane L4 time-to-resident).
  // The far tier (engine/farShells.ts) reads `far` (gzip bytes of far/<key>.bin) to know which cells have prisms.
  const runtime = { version: 1, format: WORLD_FORMAT_VERSION, ...(policy ? { policy, policyOptions } : {}), ...(strings ? { strings } : {}), ...(shells ? { shells: { format: shells.format, look: shells.look, layers: shells.layers, shel: shells.shel, far: shells.far, ...(FACADE_RECORDS ? { records: true, recordVersion: FACADE_RECORD_VERSION } : {}) } } : {}), compiler: COMPILER_VERSION, globalHash: indexOut.globalHash, tileCells, cells: Object.fromEntries(Object.entries<any>(cellsOut).map(([k, c]) => [k, { buildings: c.buildings, gzBytes: c.gzBytes, ...(c.far ? { far: c.far.gzBytes } : {}), ...(c.shell ? { shell: c.shell.gzBytes } : {}), ...(c.facade ? { facade: c.facade.gzBytes } : {}) }])) };
  writeWhole(path.join(OUT, 'tiles.json'), JSON.stringify(runtime));

  const allGz = Object.values<any>(cellsOut).reduce((s, c) => s + c.gzBytes, 0);
  const report = {
    compiler: COMPILER_VERSION, format: WORLD_FORMAT_VERSION, changedMode: CHANGED, tilesLoaded: load.length,
    cellsWritten: written, cellsTotal: Object.keys(cellsOut).length, cellsOutsideRoadsV1: Object.entries<any>(cellsOut).filter(([, c]) => !c.inRoadsV1).map(([k]) => k),
    buildings: rows.length, ...stats, pipelineMs: Math.round(pipelineMs), roofMs: Math.round(roofMs), hiddenIds: hides.size, hiddenPlaced: hiddenPlaced.size,
    against, policy: NO_POLICY ? null : summarisePolicy(policyReport), strings: strings ?? null,
    bytes: { writtenRaw: rawTotal, writtenGz: gzTotal, maxCellGz: maxGz, allCellsGz: allGz, stringsGz: strings?.gzBytes ?? 0, cityTotalGz: allGz + (strings?.gzBytes ?? 0), perStream: streamTotals },
    shells: shellReport ? (() => { const med = (v: number[]) => { const o = [...v].sort((a, b) => a - b); return o.length ? o[Math.floor(o.length / 2)] : 0; }; const { shelGz, farGz, ...rest } = shellReport; return { ...rest, shelGzMedian: med(shelGz), shelGzMax: Math.max(0, ...shelGz), shelGzTotal: shelGz.reduce((a, b) => a + b, 0), farGzMedian: med(farGz), farGzMax: Math.max(0, ...farGz), farGzTotal: farGz.reduce((a, b) => a + b, 0) }; })() : null,
    ms: Math.round(performance.now() - t0),
  };
  fs.writeFileSync(path.join(OUT, 'report.json'), JSON.stringify(report, null, 2));
  console.log(JSON.stringify(report, null, 2));
  if (flag('install')) {
    installWorld(OUT, PUBLISHED);
    console.log(base ? `installed for this checkout's own pictures; do not commit it (git checkout -- ${path.relative(ROOT, PUBLISHED)} puts the published world back)` : `installed into ${path.relative(ROOT, PUBLISHED)}`);
  }
}

main().catch(error => { console.error(error); process.exit(1); });
