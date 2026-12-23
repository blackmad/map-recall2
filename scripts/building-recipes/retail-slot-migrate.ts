/**
 * Shopfront -> retail slot over per-house recipe intents (scripts/building-recipes/houses/<id>/intent.json), the same
 * conversion block faces got on 2026-12-17 (scripts/block-face/retail-slot-migrate.ts, blockFace/retailSlotMigrate.ts).
 *
 * Why (notes e7d76eca, afa819d5, c10dbaf2; 2026-12-22): a per-house model (catalogue `ordinary-<pand>`) baked its own
 * shopfront: dark glazing with no name and no room. Its pand has no open retail bay, so the live shop layer never draws
 * there, and the shop looks closed. A `retailSlot` front keeps the architecture only and cuts open bays; the install
 * (install.ts) writes the bays beside the house as retail-bays.json for scripts/retail-bays/build.ts.
 *
 * Only fronts of houses whose pand has a live shop row (shop-templates.json `buildings`) convert, and never a bespoke
 * front (bespokeReasons: measured luxury display, a drawn brand logo, a historic groundFront).
 *
 *   node --import tsx scripts/building-recipes/retail-slot-migrate.ts                     dry run: counts and the list
 *   node --import tsx scripts/building-recipes/retail-slot-migrate.ts --houses=a,b --apply rewrite those intents
 *   node --import tsx scripts/building-recipes/retail-slot-migrate.ts --installed --apply  every installed house that converts
 */
import fs from 'node:fs';
import path from 'node:path';
import {bespokeReasons, slotOfShopfront} from '../../src/canalRecall/blockFace/retailSlotMigrate.ts';

const HOUSES = 'scripts/building-recipes/houses';
const arg = (n: string) => process.argv.find(a => a.startsWith(`--${n}=`))?.slice(n.length + 3);
const apply = process.argv.includes('--apply');
const shops = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/shop-templates.json', 'utf8')) as {buildings: Record<string, unknown[]>};
const catalogue = JSON.parse(fs.readFileSync('public/canal-drive/ordinary-buildings-data/catalogue.json', 'utf8')) as {models: Array<{id: string; source?: string; recipe?: {id?: string}}>};
const installed = new Set(catalogue.models.filter(m => m.source === 'building-recipes' && m.recipe?.id).map(m => m.recipe!.id!));
let ids = (arg('houses') ?? '').split(',').filter(Boolean);
if (!ids.length) ids = fs.readdirSync(HOUSES).filter(d => fs.existsSync(path.join(HOUSES, d, 'intent.json'))).filter(d => !process.argv.includes('--installed') || installed.has(d)).sort();
if (apply && !arg('houses') && !process.argv.includes('--installed')) throw Error('--apply needs --houses=<id,...> or --installed');

const converted: string[] = [], bespoke: string[] = [], noShop: string[] = [];
for (const id of ids) {
  const file = path.join(HOUSES, id, 'intent.json'), intent = JSON.parse(fs.readFileSync(file, 'utf8'));
  if (intent.kind === 'large' || !intent.pandId) continue;
  const fronts = (intent.fronts ?? []).filter((f: any) => f.shopfront && !f.retailSlot);
  if (!fronts.length) continue;
  if (!shops.buildings[`NL.IMBAG.Pand.${intent.pandId}`]) { noShop.push(id); continue; }
  let changed = false;
  for (const f of fronts) {
    const why = bespokeReasons(f.shopfront, !!f.groundFront);
    if (why.length) { bespoke.push(`${id}/${f.id}: ${why.join(', ')}`); continue; }
    f.retailSlot = slotOfShopfront(f.shopfront);
    delete f.shopfront;
    changed = true;
  }
  if (!changed) continue;
  converted.push(`${id} (${intent.address ?? ''}${installed.has(id) ? ', installed' : ''})`);
  if (apply) fs.writeFileSync(file, JSON.stringify(intent, null, 1) + '\n');
}
console.log(`converted ${converted.length}${apply ? '' : ' (dry run)'}:\n  ${converted.join('\n  ')}`);
console.log(`kept bespoke ${bespoke.length}:\n  ${bespoke.join('\n  ')}`);
console.log(`shopfront but no live shop row (left as drawn): ${noShop.length}`);
