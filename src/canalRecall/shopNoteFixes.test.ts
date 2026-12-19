// The ride notes of 2026-12-18 (shopNoteFixes.ts) as named regressions on the published shop-templates extract.
import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import { NOTE_FIXES } from './shopNoteFixes.js';
import { applyNoteFixes } from './shopNoteFixesApply.js';
import { archetypeFor } from './shopProps/archetypes/theme.js';
import { refinedTemplateForFsq, studioTradeForTags } from './shopKinds2.js';
import { tradeTemplateForTags } from './shopTrades.js';

const ROOT = path.resolve(import.meta.dirname, '../..');
const read = () => JSON.parse(fs.readFileSync(path.join(ROOT, 'public/data/extracts/amsterdam/shop-templates.json'), 'utf8'));

test('the published shop extract carries every ride-note fix (re-run scripts/retail-ground/apply-note-fixes.ts)', () => {
  const ext = read(), before = JSON.stringify(ext);
  applyNoteFixes(ext, NOTE_FIXES);
  assert.equal(JSON.stringify(ext), before, 'applying the fixes again changed the extract');
  for (const f of NOTE_FIXES) {
    const r = ext.buildings[f.pand];
    if (f.row) assert.deepEqual([ext.templates[r[0]], ext.names[f.pand]], [f.row.template, f.row.word], `${f.note} ${f.place}`);
    if (f.refine) assert.equal(ext.refine[f.pand], f.refine, f.note);
  }
});

test('lingerie is a generic kind; the Spuistraat 44 fetish shops take the leather room', () => {
  assert.equal(studioTradeForTags({ shop: 'clothes', name: 'Evenstars Lingerie' }), 'lingerie');
  assert.equal(studioTradeForTags({ shop: 'clothes', clothes: 'underwear', name: 'Salon' }), 'lingerie');
  assert.equal(refinedTemplateForFsq('Salon de Lingerie', ['Retail > Fashion Retail > Lingerie Store']), 'lingerie');
  assert.equal(archetypeFor('lingerie', 'evenstars'), 'lingerie');
  for (const k of ['gays-gadgets', 'underground-fetish', 'mister-b']) assert.equal(archetypeFor('boutique', k), 'leather', k);
  assert.equal(tradeTemplateForTags({ shop: 'erotic', name: 'Underground Fetish' }), 'boutique');
});
