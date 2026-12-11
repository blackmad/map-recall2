/**
 * Lane shop-tenant-data-20261211 (triage cause 2): the category census. Every business POI in the cached Overpass answers
 * is routed through src/canalRecall/shopCategoryTable.ts routeTags with the trade stage off (before) and on (after);
 * the hosted rows of the published extract are counted the same way through its `trade` map. Prints, and writes
 * data/retail-ground/category-census.json:
 *   - fall-through counts (a trade that lands on a family front or no template), before and after, POIs and rows;
 *   - the fall-through categories ranked by count (the next families to add);
 *   - the room family each template lands in.
 *
 *   node --import tsx scripts/retail-ground/category-census.ts [--top=40]
 */
import fs from 'node:fs';
import { routeTags, tradeKey, TEMPLATE_FAMILY } from '../../src/canalRecall/shopCategoryTable.ts';
import { roomFamilyForTemplate } from '../../src/canalRecall/look/shopRoomAtlas.ts';
import type { RetailTemplate } from '../../src/canalRecall/retailTemplates.ts';

const CACHES = ['.cache/retail-ground/overpass.json', '.cache/retail-ground/overpass-broad-20261129.json', '.cache/retail-ground/overpass-extra.json'];
const top = Number(process.argv.find(a => a.startsWith('--top='))?.slice(6) ?? 40);
const seen = new Set<number>();
const before: Record<string, number> = {}, after: Record<string, number> = {};
let pois = 0, fellBefore = 0, fellAfter = 0;
for (const f of CACHES) {
  if (!fs.existsSync(f)) continue;
  for (const e of (JSON.parse(fs.readFileSync(f, 'utf8')) as { elements?: Array<{ id: number; tags?: Record<string, string> }> }).elements ?? []) {
    if (!e.tags || seen.has(e.id) || !tradeKey(e.tags)) continue;
    seen.add(e.id); pois++;
    const key = tradeKey(e.tags)!;
    const b = routeTags(e.tags, { trades: false }), a = routeTags(e.tags, { trades: true });
    if (b.fellThrough) { fellBefore++; before[key] = (before[key] ?? 0) + 1; }
    if (a.fellThrough) { fellAfter++; after[key] = (after[key] ?? 0) + 1; }
  }
}
// The hosted rows (ground-floor tenants the ride draws): a family template before; after, unless `trade` re-trades it.
const ext = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as { templates: string[]; buildings: Record<string, [number]>; trade?: Record<string, string>; fill?: string[] };
// The fill's rows (shopSpan.ts: a shop-band pand with no tenant) carry no category, so they are counted apart.
const fill = new Set(ext.fill ?? []);
let rows = 0, rowsBefore = 0, rowsAfter = 0, fillRows = 0;
const rowFam: Record<string, number> = {};
for (const [id, r] of Object.entries(ext.buildings)) {
  const t = ext.templates[r[0]] as RetailTemplate; rows++;
  if (TEMPLATE_FAMILY[t] !== 'generic') continue;
  if (fill.has(id)) { fillRows++; continue; }
  rowsBefore++;
  if (ext.trade?.[id] && TEMPLATE_FAMILY[ext.trade[id] as RetailTemplate] !== 'generic') continue;
  rowsAfter++; rowFam[t] = (rowFam[t] ?? 0) + 1;
}
const rank = (m: Record<string, number>) => Object.entries(m).sort((p, q) => q[1] - p[1]).slice(0, top);
const rooms = Object.fromEntries(Object.keys(TEMPLATE_FAMILY).map(t => [t, roomFamilyForTemplate(t)]));
const out = {
  rule: 'src/canalRecall/shopCategoryTable.ts routeTags; scripts/retail-ground/category-census.ts',
  pois: { total: pois, fellThroughBefore: fellBefore, fellThroughAfter: fellAfter },
  rows: { total: rows, fillRowsNoTenant: fillRows, tenantFamilyFrontBefore: rowsBefore, tenantFamilyFrontAfter: rowsAfter, byFamilyAfter: rowFam },
  fallThroughAfter: rank(after), fallThroughBefore: rank(before), rooms,
};
fs.writeFileSync('data/retail-ground/category-census.json', JSON.stringify(out, null, 1));
console.log(JSON.stringify({ pois: out.pois, rows: out.rows }, null, 1));
console.log('fall-through after (POIs):'); for (const [k, n] of out.fallThroughAfter) console.log(`  ${n}\t${k}`);
