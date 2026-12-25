// Stamp the greenhouses read off the aerial photo (scripts/data/greenhouses.json) on the industrial table as kind
// `greenhouse` (src/canalRecall/industrial/industrialKit.ts). The register knows them only as 'overige gebruiksfunctie'
// or industry, OpenStreetMap names a quarter of them, so they stood as brick rows and steel sheds. Run after a rebuild
// of the table (build-industrial-buildings.ts, extend-from-bag.ts); industrial.test.ts fails while one is missing.
//
//   node --import tsx scripts/industrial/greenhouses.ts            # counts
//   node --import tsx scripts/industrial/greenhouses.ts --write    # then a world compile
import fs from 'node:fs';
import path from 'node:path';
import { INDUSTRIAL_FILE, type IndustrialTable } from '../../src/canalRecall/industrial/industrialTable.ts';

const ROOT = path.resolve(import.meta.dirname, '../..'), TABLE = path.join(ROOT, 'public/data/extracts/amsterdam', INDUSTRIAL_FILE);
const table = JSON.parse(fs.readFileSync(TABLE, 'utf8')) as IndustrialTable;
const { ids } = JSON.parse(fs.readFileSync(path.join(ROOT, 'scripts/data/greenhouses.json'), 'utf8')) as { ids: string[] };
const missing = ids.filter(id => table.ids[id] !== 'greenhouse');
console.log(`${ids.length} greenhouses read, ${missing.length} not in the table as one`);
if (process.argv.includes('--write')) {
  for (const id of ids) table.ids[id] = 'greenhouse';
  fs.writeFileSync(TABLE, JSON.stringify(table));
}
