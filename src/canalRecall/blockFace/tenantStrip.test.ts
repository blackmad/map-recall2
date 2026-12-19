/**
 * No business baked into a block-face model (tenantStrip.ts; owner 2026-12-18, Jan Pieter Heijestraat 108).
 *   node --import tsx --test src/canalRecall/blockFace/tenantStrip.test.ts
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {bakedTenant, stripTenant} from './tenantStrip.ts';
import {houseIntents} from './intent.ts';
import {fileTypeLoader} from './typeLibrary.ts';

const logo = (t: string) => (t === 'CHANEL' ? {} : null);

test('bakedTenant: sign text, name and a fabric awning are the tenant; a drawn logo front is the exception', () => {
  assert.deepEqual(bakedTenant({colour: '#fff', fascia: true}, logo), []);
  assert.deepEqual(bakedTenant({colour: '#fff', fascia: true, awning: {style: 'rigid', colour: '#333'}}, logo), []);
  assert.deepEqual(bakedTenant({colour: '#fff', fascia: true, name: 'Chanel', sign: {text: 'CHANEL', textColour: '#000'}}, logo), []);
  assert.deepEqual(bakedTenant({colour: '#fff', fascia: true, name: 'Makelaar Bert', sign: {text: 'MAKELAAR BERT', textColour: '#204088'}, awning: {style: 'fabric-straight', colour: '#204088'}}, logo).length, 3);
});

test('stripTenant: the architecture stays, the board keeps its paint, key order kept', () => {
  const sf = {colour: '#1c1c1a', fascia: true, name: 'Pauw', display: '#e8c890', sign: {text: 'PAUW', textColour: '#fff', background: '#20201c'}, awning: {style: 'fabric-straight' as const, colour: '#a0303a'}, displayWindows: 3};
  const out = stripTenant(sf, logo);
  assert.deepEqual(out, {colour: '#1c1c1a', fascia: true, display: '#e8c890', fasciaColour: '#20201c', displayWindows: 3});
  assert.ok(sf.sign, 'the input is not touched');
  const clean = {colour: '#fff', fascia: false};
  assert.equal(stripTenant(clean, logo), clean, 'nothing to strip: the same object');
});

test('every installed block face bakes no tenant: a name, a lettered sign or a fabric awning comes from the live layer', () => {
  const F = 'scripts/block-face/faces', loader = fileTypeLoader(), found: string[] = [];
  for (const face of fs.readdirSync(F).sort()) {
    if (!fs.existsSync(path.join(F, face, 'install.json'))) continue;
    for (const h of houseIntents(JSON.parse(fs.readFileSync(path.join(F, face, 'intent.json'), 'utf8')), loader))
      for (const [i, f] of h.fronts.entries()) { const why = bakedTenant(f.shopfront); if (why.length) found.push(`${face} ${h.address ?? h.pandId} fronts[${i}]: ${why.join(', ')}`); }
  }
  assert.deepEqual(found, []);
});
