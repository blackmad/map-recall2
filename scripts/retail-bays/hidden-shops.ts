/**
 * Count shops hidden by custom models (src/canalRecall/retailBays/hiddenShops.ts). The count may only fall.
 *
 *   node --import tsx scripts/retail-bays/hidden-shops.ts [--list] [--json=<file>]
 */
import fs from 'node:fs';
import path from 'node:path';
import { gameModels } from '../../src/canalRecall/nodeFrame/models.ts';
import { hiddenShops } from '../../src/canalRecall/retailBays/hiddenShops.ts';

/** 2026-12-25: 655 at first count; 616 after 39 per-house models were reinstalled with bays; 613 once hand-fitted landmarks (Hirschgebouw, American Hotel, Magna Plaza) count as shown. Measured 624 on merge group 13: Zeedijk 54 kept its old model (its reinstall lost its rear windows,
 * check:blank-walls), and 19 shops came under models new in that group (Odin in modern-bilderdijkstraat-1993, three on the
 * Vijzelgracht, the Houthavens and Revaleiland blocks, the Bijbels Museum ...): `--list` names them. Group A (72 modern shop floors, allGlass apertures) and group B batch 1 (four canal rows): 530.
 * 2026-12-27: 502. The 35 offices, practices and schools the plan called no shops leave the count (data/retail-ground/not-a-shop.json), which
 * makes 529 into 494; seven town houses keep the plain front of their photo: on the Plantage Middenlaan three hotels and the window of
 * no. 28, on the Sarphatistraat Hotel Allure, Les Visages at no. 16 and a foundation in nos. 24-30.
 * The Rijksmuseum's Philips wing adds the restaurant RIJKS behind plain museum windows.
 * Group 22 (27 Dec): +1, USC Body & Mind in tweede-boerhaavestraat-51 under a school model of PR 869, recorded on David's card. */
export const HIDDEN_SHOPS_CEILING = 503;

const ROOT = process.cwd();
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const shops = read('public/data/extracts/amsterdam/shop-templates.json') as { templates: string[]; buildings: Record<string, unknown[]> };
const bays = read('public/data/extracts/amsterdam/retail-bays.json') as { bays: Record<string, unknown[]> };
const fits = read('src/canalRecall/retailFit/retail-fits.json') as { models: Record<string, { status?: string }> };
const fitted = new Set(Object.entries(fits.models).filter(([, m]) => m.status === 'published').map(([id]) => id));
const notShops = read('data/retail-ground/not-a-shop.json') as { pands: Record<string, string> };
const { specs } = await gameModels(ROOT, [4.89, 52.37], 1e9);
// Aperture-mode models (retail-apertures.json, allow-listed): a pane with a pand index shows that pand's shop; panes of a
// model without footprints carry none and stand for all its pands.
const allow = read('scripts/retail-bays/allow.json') as { models: Record<string, { mode: string }> };
const apertures = read('public/canal-drive/retail-apertures.json') as { models: Record<string, Array<{ pand?: number }>> };
const shown = new Set(Object.keys(bays.bays));
for (const m of specs as Array<{ id: string; suppressOsmIds?: string[] }>) {
  const ops = apertures.models[m.id];
  if (!ops?.length || allow.models[m.id]?.mode !== 'aperture') continue;
  const pands = (m.suppressOsmIds ?? []).filter(id => id.startsWith('NL.IMBAG.Pand.'));
  for (const o of ops) for (const id of o.pand === undefined ? pands : [m.suppressOsmIds?.[o.pand] ?? '']) if (id) shown.add(id);
}
const hidden = hiddenShops(shops.buildings, shops.templates, specs as never, shown, fitted, new Set(Object.keys(notShops.pands)));
const json = process.argv.find(a => a.startsWith('--json='))?.slice(7);
if (json) fs.writeFileSync(json, JSON.stringify(hidden, null, 0) + '\n');
if (process.argv.includes('--list')) for (const h of hidden) console.log(`${h.model}\t${h.pand}\t${h.template}\t${h.word}`);
const kinds = { chunk: 0, perHouse: 0, handMade: 0 };
for (const h of hidden) kinds[h.model.startsWith('chunk-') ? 'chunk' : h.model.startsWith('ordinary-') ? 'perHouse' : 'handMade']++;
console.log(`hidden shops: ${hidden.length} (ceiling ${HIDDEN_SHOPS_CEILING}): ${kinds.handMade} in hand-made models, ${kinds.perHouse} in per-house models, ${kinds.chunk} in block faces`);
if (hidden.length > HIDDEN_SHOPS_CEILING) { console.error(`FAIL hidden shops rose above ${HIDDEN_SHOPS_CEILING}: a model covers a shop with no retail bay`); process.exit(1); }
