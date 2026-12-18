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
  for (const id of Object.keys(allow.models)) assert.ok(!isProtectedName(id) && !isProtectedName(catalogue[id]?.name ?? ''), id);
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
    assert.ok(!isProtectedName(id) && !isProtectedName(catalogue[id]?.name ?? ''), id);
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
