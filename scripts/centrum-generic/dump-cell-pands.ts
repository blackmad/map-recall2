/**
 * Diagnosis (lane centrum-generic-20261211): print the compiled world-v1 cell bags (raw and styled) of the given pands,
 * so a "slab" in a frame can be traced to the decoration that drew it.
 *   node --import tsx scripts/centrum-generic/dump-cell-pands.ts <pandId>... [--keys a,b] [--extract dir]
 */
import fs from 'node:fs';
import path from 'node:path';
import { WorldCellReader } from '../../src/canalRecall/world/worldCells.ts';
import { cellOf } from '../../src/canalRecall/world/cellGrid.ts';

const args = process.argv.slice(2);
const opt = (n: string) => { const i = args.indexOf(`--${n}`); return i >= 0 ? args[i + 1] : undefined; };
const extract = opt('extract') ?? 'public/data/extracts/amsterdam';
const ids = args.filter((a, i) => !a.startsWith('--') && !(i > 0 && args[i - 1].startsWith('--'))).map(s => s.replace(/^NL\.IMBAG\.Pand\./, ''));
const keys = opt('keys')?.split(',');
const fetcher = (async (url: string) => { try { return new Response(fs.readFileSync(url)); } catch { return new Response(null, { status: 404 }); } }) as unknown as typeof fetch;
const reader = new WorldCellReader(extract, fetcher, 64);
const tilesIndex = JSON.parse(fs.readFileSync(path.join(extract, 'world-v1/index.json'), 'utf8'));
const want = new Set(ids);
const cellKeys = new Set<string>(keys ?? []);
if (!keys) for (const k of Object.keys(tilesIndex.cells)) cellKeys.add(k);
const at = opt('at')?.split(',').map(Number);
if (at && !keys) { cellKeys.clear(); const [i, j] = cellOf(at[0], at[1]); for (const di of [-1, 0, 1]) for (const dj of [-1, 0, 1]) cellKeys.add(`${i + di}_${j + dj}`); }
for (const k of cellKeys) {
  let cell; try { cell = await reader.cell(k); } catch { continue; }
  for (const b of cell.buildings) {
    const short = b.id.replace(/^NL\.IMBAG\.Pand\./, '');
    if (!want.has(short)) continue;
    const hidden = cell.hide.some(h => h.id === b.id);
    console.log(JSON.stringify({ cell: k, id: short, hidden, attr: b.attr, styled: b.styled }, null, 0).slice(0, Number(opt('max') ?? 6000)));
  }
}
