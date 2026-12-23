/**
 * Builds public/data/extracts/amsterdam/search-places.json: every building the game models, plus the landmarks, parks
 * and squares of the extract, for Cmd-K (David 2026-12-22, "why no condomeria?": the search listed the ride's
 * destinations only, and a model without a landmark record is no destination).
 *
 * Sources: the placed-model specs (curated landmarks, ordinary buildings, recipe houses), the block-face chunks,
 * landmarks.json, parks.json, squares.json. Shops are not here: Cmd-K reads them from the shop table.
 *
 *   npm run build:search-places [-- --check]
 *
 * --check exits 1 when the published file differs from a fresh build; searchCoverage.test.ts makes the same comparison,
 * so a new model cannot go missing from the search.
 */
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import path from 'node:path';
import { pathToFileURL } from 'node:url';
import { blockName } from '../../src/canalRecall/explorer/indexBuilder';
import type { CatalogueKind, CatalogueRow, SearchPlacesFile } from '../../src/canalRecall/game/searchCatalogue';
import { DEFAULT_HELD_CHUNKS } from '../../src/canalRecall/landmarks/ordinaryChunks';
import { PLACED_MODELS } from '../../src/canalRecall/landmarks/placedModels';
import type { ChunkManifest } from '../../src/canalRecall/streetChunks/manifest';

const root = path.resolve(import.meta.dirname, '../..');
const extract = path.join(root, 'public/data/extracts/amsterdam');
export const SEARCH_PLACES = path.join(extract, 'search-places.json');
const json = <T>(file: string): T => JSON.parse(readFileSync(file, 'utf8')) as T;

export function buildSearchPlaces(): SearchPlacesFile {
  const rows = new Map<string, CatalogueRow>(), modelled = new Set<string>();
  const add = (id: string, name: string, lat: number, lng: number, kind: CatalogueKind, landmarkIds: readonly string[] = []) => {
    if (!name || rows.has(id)) return;
    const at = [Number(lat.toFixed(5)), Number(lng.toFixed(5))] as const, ids = [...new Set(landmarkIds)];
    ids.forEach(landmarkId => modelled.add(landmarkId));
    rows.set(id, ids.length ? [id, name, ...at, kind, ids] : [id, name, ...at, kind]);
  };
  const chunks = json<ChunkManifest>(path.join(root, 'public/canal-drive/ordinary-buildings-data/chunks.json')).chunks.filter(c => !DEFAULT_HELD_CHUNKS.has(c.id));
  const replacedByChunk = new Set(chunks.flatMap(c => c.replaces));
  for (const spec of PLACED_MODELS) {
    if (replacedByChunk.has(spec.id)) continue;
    const anchor = spec.surveyed?.anchor ?? spec.footprint?.centre;
    if (!anchor) throw new Error(`${spec.id} has no position, so Cmd-K cannot list it`);
    const landmark = (spec.buildingCategory ?? 'landmark') === 'landmark';
    // An ordinary model's name is its address, then its city or a description: "Hoofdweg 578-720, De Baarsjes: 2008 …".
    const name = landmark ? spec.name : spec.name.split(/: |, | \((?!\+)/)[0];
    add(spec.id, name, anchor[1], anchor[0], landmark ? 'l' : 'b', [spec.landmarkId, ...(spec.destinationLandmarkIds ?? [])].filter((id): id is string => !!id));
  }
  for (const c of chunks) add(c.id, blockName(c.pands.map(p => p.address), c.name), c.instance.anchor[1], c.instance.anchor[0], 'b');
  for (const [file, kind] of [['landmarks', 'l'], ['parks', 'p'], ['squares', 's']] as const) {
    for (const f of json<{ id: string; name: string; center: [number, number] }[]>(path.join(extract, `${file}.json`))) {
      if (kind !== 'l' || !modelled.has(f.id)) add(f.id, f.name, f.center[0], f.center[1], kind, kind === 'l' ? [f.id] : []);
    }
  }
  return { version: 1, places: [...rows.values()].sort((a, b) => (a[0] < b[0] ? -1 : 1)) };
}

/** One place a line, so a new model is a one-line diff. */
export const searchPlacesText = (file: SearchPlacesFile): string =>
  `{"version":${file.version},"places":[\n${file.places.map(row => JSON.stringify(row)).join(',\n')}\n]}\n`;

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const file = buildSearchPlaces(), text = searchPlacesText(file);
  if (process.argv.includes('--check')) {
    if (!existsSync(SEARCH_PLACES) || readFileSync(SEARCH_PLACES, 'utf8') !== text) { console.error('search-places.json is stale: npm run build:search-places'); process.exit(1); }
    console.log('search-places.json is current.');
  } else {
    writeFileSync(SEARCH_PLACES, text);
    console.log(`Wrote ${path.relative(root, SEARCH_PLACES)}: ${file.places.length} places, ${(text.length / 1024).toFixed(0)} KB.`);
  }
}
