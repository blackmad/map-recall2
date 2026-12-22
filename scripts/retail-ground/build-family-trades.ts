/**
 * Store backlog 2026-12-21: the shop-templates extract's rows still on a family front (famServices, famHoreca,
 * famHealth, famFood, famGoods) once the registers' `trade` and the `refine` maps are applied, routed by their sign name
 * (src/canalRecall/shopTrades.ts familyTradeForName) into the `trade` map. Template indices and words stay as published,
 * so `?shopTrades=0` draws byte-identically. Idempotent: a row that already has a trade or a refinement is left alone.
 *
 *   node --import tsx scripts/retail-ground/build-family-trades.ts [--stage]
 *
 * Writes data/retail-ground/family-trades.json (counts and one receipt per routed row); --stage merges into
 * public/data/extracts/amsterdam/shop-templates.json.
 */
import fs from 'node:fs';
import { familyTradeForName } from '../../src/canalRecall/shopTrades.ts';

const PUBLISHED = 'public/data/extracts/amsterdam/shop-templates.json', OUT = 'data/retail-ground/family-trades.json';
type Row = [number, number, number, string?, ...unknown[]];
const raw = fs.readFileSync(PUBLISHED, 'utf8');
const ext = JSON.parse(raw) as { templates: string[]; buildings: Record<string, Row>; trade?: Record<string, string>; refine?: Record<string, string>; names?: Record<string, string> };

const receipts: Array<{ pand: string; from: string; to: string; name: string }> = [];
const counts: Record<string, number> = {}, left: Record<string, number> = {};
for (const [pand, row] of Object.entries(ext.buildings)) {
  if (ext.trade?.[pand] || ext.refine?.[pand]) continue;
  const from = ext.templates[row[0]], name = ext.names?.[pand] ?? row[3];
  if (!from?.startsWith('fam')) continue;
  const to = familyTradeForName(from, name);
  if (!to) { left[from] = (left[from] ?? 0) + 1; continue; }
  receipts.push({ pand, from, to, name: name! });
  counts[to] = (counts[to] ?? 0) + 1;
}
receipts.sort((a, b) => a.pand.localeCompare(b.pand));
fs.writeFileSync(OUT, JSON.stringify({ rule: 'src/canalRecall/shopTrades.ts familyTradeForName', routed: receipts.length, counts, leftOnFamily: left, receipts }, null, 1) + '\n');
console.log(`routed ${receipts.length}`, counts, 'left on a family front', left);
if (process.argv.includes('--stage')) {
  const trade = { ...(ext.trade ?? {}) };
  for (const r of receipts) trade[r.pand] = r.to;
  ext.trade = Object.fromEntries(Object.entries(trade).sort(([a], [b]) => a.localeCompare(b)));
  fs.writeFileSync(PUBLISHED, JSON.stringify(ext) + (raw.endsWith('\n') ? '\n' : ''));
  console.log(`staged into ${PUBLISHED}`);
}
