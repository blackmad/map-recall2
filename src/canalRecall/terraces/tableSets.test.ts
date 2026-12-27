// The terrace chairs and tables: levels, looks, footprint, and what they cost citywide against the blocks they replaced.
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import { decodeUnits, unitDrawing } from '../engine/terraceLayer.ts';
import { TERRACE_CLOSE_TRI_CAP, TERRACE_LO_TRI_CAP, TERRACE_MODEL_IDS, TERRACE_TRI_CAP, UNIT_SIZE, terraceModel, type TerraceModelId } from './kit.ts';
import { toLocal } from './extract.ts';
import { CLOSE_SETS, SET_LOOKS, TABLE_SET_IDS, hashOf, setLevels, setLook } from './tableSets.ts';

test('every look at every level: on the ground, inside its placement footprint, under its cap', () => {
  for (const id of TABLE_SET_IDS) SET_LOOKS[id].forEach((_, look) => {
    for (const [level, cap] of [['close', TERRACE_CLOSE_TRI_CAP], ['near', TERRACE_TRI_CAP], ['far', TERRACE_LO_TRI_CAP]] as const) {
      const m = terraceModel(id, level, look), name = `${id} ${level} ${look}`;
      assert.ok(m.triangles <= cap, `${name}: ${m.triangles}`);
      assert.ok(m.positions.every(Number.isFinite), name);
      assert.ok(Math.min(...m.positions.filter((_, i) => i % 3 === 2)) >= -0.02, `${name} under the ground`);
      const s = UNIT_SIZE[id]; assert.ok(m.radiusM <= Math.hypot(s.halfX, s.halfY) + 0.12, `${name} ${m.radiusM}`);
    }
  });
});

test('levels: the nearest few in full, then thin parts, then a few faces', () => {
  const l = setLevels([50, 5, 33, ...Array.from({ length: 15 }, (_, i) => 10 + i)]);
  assert.deepEqual(l.slice(0, 3), ['far', 'close', 'near']);
  assert.equal(l.filter(v => v === 'close').length, CLOSE_SETS);
  assert.equal(l.at(-1), 'near', 'close by, but not among the nearest');
});

test('a terrace keeps one look and colour, and the city uses them all', () => {
  assert.deepEqual(setLook('set-restaurant', hashOf('476482213301217')), setLook('set-restaurant', hashOf('476482213301217')));
  const seen = new Set(Array.from({ length: 400 }, (_, i) => { const k = setLook('set-restaurant', hashOf(`${i}`)); return `${k.look} ${k.colour}`; }));
  assert.equal(seen.size, 11, 'three bentwood, four woven and four slatted colours');
});

/** Triangles of the slab chairs and cloth boxes drawn until 26 Dec 2026: [to 60 m, beyond]. */
const BLOCKS: Partial<Record<TerraceModelId, [number, number]>> = { 'set-brown': [118, 30], 'set-bistro': [116, 30], 'set-restaurant': [154, 50], 'set-modern': [114, 30], 'set-bar': [112, 30], 'set-wall': [54, 20] };

test('standing at any terrace in the city, the furniture costs no more triangles than the blocks did', () => {
  const dir = 'public/data/extracts/amsterdam/terraces-v1/', ex = JSON.parse(fs.readFileSync(`${dir}index.json`, 'utf8'));
  ex.terraces.push(...JSON.parse(fs.readFileSync(`${dir}fallback.json`, 'utf8')).terraces);
  const units = decodeUnits(ex).filter(u => TERRACE_MODEL_IDS[u.m].startsWith('set-')), pos = units.map(u => toLocal(u.lng, u.lat));
  let before = 0, after = 0, worstBefore = 0, worstAfter = 0;
  for (const t of ex.terraces) {
    const [x, y] = toLocal(t.lng, t.lat), here = pos.map((p, i) => ({ d: Math.hypot(p[0] - x, p[1] - y), i })).filter(e => e.d <= 150), levels = setLevels(here.map(e => e.d));
    let b = 0, a = 0;
    here.forEach(({ d, i }, k) => {
      const u = units[i], w = unitDrawing(u, levels[k], ex.colours);
      b += BLOCKS[w.id]![d <= 60 ? 0 : 1]; a += terraceModel(w.id, w.level, w.look).triangles;
    });
    before += b; after += a; worstBefore = Math.max(worstBefore, b); worstAfter = Math.max(worstAfter, a);
  }
  console.log(`mean ${Math.round(before / ex.terraces.length)} -> ${Math.round(after / ex.terraces.length)}, busiest ${worstBefore} -> ${worstAfter} triangles`);
  assert.ok(after <= before * 1.02, `${after} against ${before}`);
  assert.ok(worstAfter <= worstBefore);
});
