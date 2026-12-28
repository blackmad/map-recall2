// Landmark safeguard on the shipped data (plan 2026-12-17): every model with live retail in a custom building is on the
// reviewed allow list in its mode, and no protected building appears, whatever the extracts say.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { isProtectedName, modelVerdict, type CatalogueEntry } from './safeguard.js';
import type { RetailBaysAllowList, RetailBaysExtract } from './types.js';

const ROOT = path.resolve(import.meta.dirname, '../../..');
const read = (p: string) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));
const allow = read('scripts/retail-bays/allow.json') as RetailBaysAllowList;
const catalogue = read('public/canal-drive/models/signature-landmarks.json').models as Record<string, CatalogueEntry>;

test('the allow list itself names no protected building', () => {
  for (const id of Object.keys(allow.models)) assert.ok(allow.models[id].nameCleared || (!isProtectedName(id) && !isProtectedName(catalogue[id]?.name ?? '')), id);
});

test('retail-apertures.json holds only allow-listed aperture models', () => {
  const ap = read('public/canal-drive/retail-apertures.json') as { models: Record<string, unknown> };
  for (const id of Object.keys(ap.models)) {
    const v = modelVerdict(id, allow, catalogue[id] ?? { id }, false);
    assert.ok(v.ok && v.mode === 'aperture', `${id}: ${v.ok ? v.mode : v.why}`);
  }
});

test('retail-bays.json (when published) holds only allow-listed models in their mode', () => {
  const p = path.join(ROOT, 'public/data/extracts/amsterdam/retail-bays.json');
  if (!fs.existsSync(p)) return;
  const x = JSON.parse(fs.readFileSync(p, 'utf8')) as RetailBaysExtract;
  for (const [id, mode] of Object.entries(x.models)) {
    assert.equal(allow.models[id]?.mode, mode, id);
    assert.ok(allow.models[id].nameCleared || (!isProtectedName(id) && !isProtectedName(catalogue[id]?.name ?? '')), id);
  }
});

test("retail-bays.json's anchors are its hand-built models' placement anchors (the base the model stands on)", () => {
  const p = path.join(ROOT, 'public/data/extracts/amsterdam/retail-bays.json');
  if (!fs.existsSync(p)) return;
  const x = JSON.parse(fs.readFileSync(p, 'utf8')) as RetailBaysExtract;
  for (const id of Object.keys(x.models)) {
    const anchor = catalogue[id]?.chunkPands ? undefined : catalogue[id]?.placement?.anchor;
    assert.deepEqual(x.anchors?.[id], anchor, id);
  }
});

// f5772824d shipped the own engine's bundle from before ownWorldView.ts fetched retail-bays.json (merge a86aa7228 kept the
// integration side's engine.bundle.js), so no pand took its bays and every live bay drew as the model's black void.
test('the committed engine bundle fetches every decoration extract ownWorldView.ts loads (retail-bays.json among them)', () => {
  const src = fs.readFileSync(path.join(ROOT, 'src/canalRecall/engine/ownWorldView.ts'), 'utf8');
  const bundle = fs.readFileSync(path.join(ROOT, 'public/canal-drive/js/engine.bundle.js'), 'utf8');
  const files = [...src.matchAll(/json\('([\w-]+\.json)'\)/g)].map(m => m[1]);
  assert.ok(files.includes('retail-bays.json'), 'ownWorldView.ts loads retail-bays.json');
  for (const f of files) assert.ok(bundle.includes(`"${f}"`) || bundle.includes(`'${f}'`) || bundle.includes(f), `engine.bundle.js lacks ${f}: npm run build:canal-engine`);
});

// Lane house-bays-20261222 (notes afa819d5, c10dbaf2, e7d76eca): a per-house recipe model (catalogue ordinary-<pand>)
// that baked its own shopfront hid the live shop as tall dark panes. Pinned: Haarlemmerdijk 41 and 45 draw live bays.
test('Haarlemmerdijk 41 and 45 (per-house models) have live open bays', () => {
  const x = read('public/data/extracts/amsterdam/retail-bays.json') as RetailBaysExtract;
  for (const pand of ['0363100012177663', '0363100012177659'])
    assert.ok(x.bays[pand]?.some(b => b.model === `ordinary-${pand}` && b.mode === 'open'), pand);
});

// The count of installed per-house models whose pand has a live shop row but whose intent still bakes a plain
// shopfront may only fall (2026-12-22: 168 shop pands under per-house models, 98 with a convertible shopfront; after the migration 4 Bilderdijkstraat houses keep it: their slot fails the open-edges gate; Haarlemmerstraat 54 stays as it was, the monument-rows row model for 46-56 replaces it).
export const BAKED_SHOPFRONT_HOUSES_CEILING = 5;
test('installed per-house recipe shops still baking a plain shopfront stay under the ceiling', () => {
  const shops = read('public/data/extracts/amsterdam/shop-templates.json') as { buildings: Record<string, unknown> };
  const models = (read('public/canal-drive/ordinary-buildings-data/catalogue.json') as { models: Array<{ source?: string; recipe?: { id?: string } }> }).models;
  // A house whose row model draws its live shop bakes nothing anybody sees.
  const { bays } = read('public/data/extracts/amsterdam/retail-bays.json') as RetailBaysExtract;
  let n = 0;
  for (const m of models) {
    if (m.source !== 'building-recipes' || !m.recipe?.id) continue;
    const f = path.join(ROOT, 'scripts/building-recipes/houses', m.recipe.id, 'intent.json');
    if (!fs.existsSync(f)) continue;
    const intent = JSON.parse(fs.readFileSync(f, 'utf8')) as { pandId?: string; fronts?: Array<{ shopfront?: unknown }> };
    if (intent.pandId && !bays[intent.pandId]?.some(b => b.mode === 'open') && shops.buildings[`NL.IMBAG.Pand.${intent.pandId}`] && intent.fronts?.some(fr => fr.shopfront)) n++;
  }
  assert.ok(n <= BAKED_SHOPFRONT_HOUSES_CEILING, `${n} > ${BAKED_SHOPFRONT_HOUSES_CEILING}`);
});
