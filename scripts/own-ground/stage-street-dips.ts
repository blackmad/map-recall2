// Stage street-dips-v1: the streetDips fills planned offline for every OSM cell (lane street-leftovers-20261211 round 4).
//
// The stores read a cell's fills from its file instead of planning them (planning cost a worker cell ~110 ms in the
// browser, and the page's own store planned them again on the main thread). Each file holds the fills whose first
// station lies in the cell (GroundStore.planDipsCell, the same function the stores fall back to unpublished), so the
// published ground is the planned ground to 1 cm.
//
//   NODE_OPTIONS=--max-old-space-size=4096 npx tsx scripts/own-ground/stage-street-dips.ts [--cells=x0..x1,y0..y1] [--publish]
//
// Writes public/data/extracts/amsterdam/staging/street-dips/street-dips-v1/ (gitignored staging) and prints the counts;
// --publish copies the staged directory to public/data/extracts/amsterdam/street-dips-v1/.
import { cpSync, existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { gzipSync, gunzipSync } from 'node:zlib';
import { GroundStore } from '../../src/canalRecall/ownGround/groundStore.ts';
import { emptyDipStats, storeFill, STREET_DIPS_EXTRACT, type DipCellFile, type DipCellsManifest } from '../../src/canalRecall/ownGround/streetDips.ts';

const ROOT = 'public/data/extracts/amsterdam';
const STAGE = join(ROOT, 'staging/street-dips', STREET_DIPS_EXTRACT), PUBLISHED = join(ROOT, STREET_DIPS_EXTRACT);
const arg = (k: string) => process.argv.find(a => a.startsWith(`--${k}=`))?.slice(k.length + 3);
const read = async (p: string) => { const f = join(ROOT, p); if (!existsSync(f)) throw new Error(`${p}: missing`); const b = readFileSync(f); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

if (process.argv.includes('--publish')) {
  if (!existsSync(join(STAGE, 'cells.json'))) throw new Error(`nothing staged at ${STAGE}`);
  rmSync(PUBLISHED, { recursive: true, force: true });
  cpSync(STAGE, PUBLISHED, { recursive: true });
  console.log(`published ${STAGE} -> ${PUBLISHED}`);
  process.exit(0);
}

const box = arg('cells')?.split(',').map(r => r.split('..').map(Number));
const fresh = async () => { const s = new GroundStore(read, { parks: false, roads: false, rails: false, courtyards: false, groundExtras: false, openGround: false, moorings: false, piers: false }); await s.init(); return s; };
let store = await fresh();
const keys = [...store.osmCells].filter(k => { if (!box) return true; const [x, y] = k.split('_').map(Number); return x >= box[0][0] && x <= box[0][1] && y >= box[1][0] && y <= box[1][1]; }).sort();
rmSync(STAGE, { recursive: true, force: true });
mkdirSync(join(STAGE, 'cells'), { recursive: true });
const stats = emptyDipStats(), cells: string[] = [], ways = new Set<number>();
let bytes = 0, done = 0;
for (const k of keys) {
  // A fresh store every 30 cells: the relief one ensures over the city does not fit the 4 GB heap.
  if (done && done % 30 === 0) store = await fresh();
  const { fills, stats: s } = await store.planDipsCell(k);
  for (const key of Object.keys(s.skipped) as (keyof typeof s.skipped)[]) stats.skipped[key] += s.skipped[key];
  for (const key of Object.keys(s.footSkipped) as (keyof typeof s.footSkipped)[]) stats.footSkipped[key] += s.footSkipped[key];
  done++;
  if (!fills.length) continue;
  const file: DipCellFile = { version: 1, fills: fills.sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)).map(storeFill) };
  const gz = gzipSync(JSON.stringify(file));
  writeFileSync(join(STAGE, 'cells', `${k}.json.gz`), gz);
  bytes += gz.length; cells.push(k);
  for (const f of fills) { if (f.of) { if (!f.id.endsWith(':verge')) stats.footways++; continue; } stats.dips++; stats.metres += f.pts.length - 1; if (f.culvert) stats.culverts++; for (const id of f.ways) ways.add(id); }
  if (done % 50 === 0) console.log(`${done}/${keys.length} cells, ${stats.dips} fills`);
}
stats.ways = ways.size;
const manifest: DipCellsManifest = { version: 1, source: 'AHN relief (relief extract), OSM street ways, water extract; scripts/own-ground/stage-street-dips.ts', cells };
writeFileSync(join(STAGE, 'cells.json'), JSON.stringify(manifest));
console.log(`street dips: ${keys.length} cells planned, ${cells.length} with fills; ${JSON.stringify(stats)}; ${(bytes / 1024).toFixed(0)} KB -> ${STAGE}`);
