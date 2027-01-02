import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { applySharpRelief, STALE_RELIEF, type StaleRelief } from './staleRelief.ts';
import { GroundStore, toLocal } from './groundStore.ts';

test('a sharp ring sets the samples whose middle it holds, and no other', () => {
  const ring: StaleRelief = { id: 'x', label: '', evidence: '', levelNAP: 1, sharp: true, rd: [[2, 2], [6, 2], [6, 6], [2, 6]] }, data = new Float32Array(25).fill(9);
  assert.equal(applySharpRelief(data, 5, 5, [0, 0], 2, [ring, { ...ring, levelNAP: 5, sharp: undefined }]), 4);
  assert.deepEqual([...data].map((v, i) => (v === 1 ? i : -1)).filter(i => i >= 0), [6, 7, 11, 12]);
});

test('Marnixstraat 291: the pavement is level up to its railing and the yard lies over a metre under it', async () => {
  const store = new GroundStore(async p => { const b = fs.readFileSync(`public/data/extracts/amsterdam/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); }, { parks: true, roads: true, rails: true });
  await store.init();
  // RD 120229, 487509 (pavement) and 120233.2, 487507.5 (yard), from the anchor of the model
  const at = (dx: number, dy: number) => toLocal(4.87681994 + dx / 67960, 52.37433544 + dy / 111280), street = at(-15.1, 2), yard = at(-10.9, 0.5);
  await store.ensureRelief([street[0] - 60, street[1] - 60, street[0] + 60, street[1] + 60]);
  const drop = store.surface.ground(...street) - store.surface.ground(...yard);
  assert.ok(drop > 1 && drop < 1.5, `drop ${drop.toFixed(2)} m`);
  assert.equal(STALE_RELIEF.filter(r => r.sharp && r.id.startsWith('marnixstraat-291')).length, 2);
});
