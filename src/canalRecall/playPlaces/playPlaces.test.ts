// Run: node --import tsx --test src/canalRecall/playPlaces/playPlaces.test.ts
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { IconSoup } from '../streetIcons/soup';
import { clearGeneric, clearWalls } from './clearGeneric';
import { PLAY_PLACES } from './index';
import { baysOf } from './westerpark';
import { BARS, MOUND, SANDPIT } from './vondelVanEyck';

const built = PLAY_PLACES.map(p => ({ p, parts: p.parts.map(q => { const b = new IconSoup(); q.build(b); return { id: q.id, a: b.done() }; }) }));

test('every part is finite, stands on its ground and the place stays light', () => {
  for (const { p, parts } of built) {
    assert.equal(new Set(parts.map(q => q.id)).size, parts.length, `${p.id}: part ids`);
    for (const { id, a } of parts) {
      assert.ok(a.triangles > 0 && a.positions.every(Number.isFinite), `${p.id}/${id}`);
      let lo = Infinity, hi = -Infinity; for (let i = 2; i < a.positions.length; i += 3) { lo = Math.min(lo, a.positions[i]); hi = Math.max(hi, a.positions[i]); }
      // Willem Augustinpark's terrace is level over ground that falls 1.3 m to the street, its rope poles are 6.7 m high and the mesh houses hang on them
      const [floor, foot, top] = p.id === 'willem-augustinpark' ? [-1.35, 3.5, 7] : [-0.8, 1.3, 5]; // the Spinozastraat lawn follows ground that falls half a metre
      assert.ok(lo > floor && lo < foot && hi < top, `${p.id}/${id}: ${lo}..${hi}`);
    }
    const n = parts.reduce((s, q) => s + q.a.triangles, 0);
    assert.ok(n < 45000, `${p.id}: ${n} triangles`);
  }
});
test('a rounded body faces outward', () => {
  const b = new IconSoup(); b.blob([0, 0, 0], [1, 1, 1], '#ffffff', 10); const { positions: v, triangles } = b.done();
  for (let i = 0; i < triangles; i++) { const [a, c, d] = [0, 3, 6].map(k => [...v.subarray(i * 9 + k, i * 9 + k + 3)]), u = c.map((x, k) => x - a[k]), w = d.map((x, k) => x - a[k]); assert.ok((u[1] * w[2] - u[2] * w[1]) * a[0] + (u[2] * w[0] - u[0] * w[2]) * a[1] + (u[0] * w[1] - u[1] * w[0]) * a[2] > 0, `triangle ${i}`); }
});
test('the Vondelpark set is the measured one: nine bars on ten posts, three arcs, the mound tops out at 1.37 m', () => {
  assert.equal(BARS.heights.length, 9); assert.equal(SANDPIT.arcs.length, 3);
  const h = MOUND.rows.flatMap(r => r[2]); assert.equal(Math.max(...h), 137); assert.ok(h.filter(Boolean).length > 200);
});
test('the published extract keeps no generic piece inside a real place', () => {
  for (const key of ['-2_-2', '-1_1', '-1_0', '-2_1', '3_-1', '1_-2', '-5_0', '2_-1', '0_-1']) {
    let raw: Buffer; try { raw = readFileSync(`public/data/extracts/amsterdam/parks-v1/cells/${key}.json.gz`); } catch { continue; }
    const r = clearGeneric(JSON.parse(gunzipSync(raw).toString())); assert.equal(r.points + r.lines + r.hedge, 0, key);
    const x = JSON.parse(gunzipSync(readFileSync(`public/data/extracts/amsterdam/ground-extras-v1/cells/${key}.json.gz`)).toString()); assert.equal(clearWalls(x.lines).removed, 0, `${key}: plaza walls`);
  }
});
test('no play piece in the city is made up: the extract holds mapped ones only', () => {
  const dir = 'public/data/extracts/amsterdam/parks-v1/cells';
  for (const f of readdirSync(dir)) {
    const cell = JSON.parse(gunzipSync(readFileSync(`${dir}/${f}`)).toString()) as { points: { k: string; gen?: 1 }[] };
    assert.deepEqual(cell.points.filter(q => q.gen && q.k !== 'bench'), [], f);
  }
});
test('the Westerpark frame: three ladders outside, three inside where the outside is open', () => {
  const full = (ring: 'outer' | 'inner') => Array.from({ length: 12 }, (_, k) => k).filter(k => baysOf(ring, k).length === 3), open = (ring: 'outer' | 'inner') => Array.from({ length: 12 }, (_, k) => k).filter(k => !baysOf(ring, k).length);
  assert.deepEqual(full('outer'), [1, 5, 9]); assert.deepEqual(open('outer'), full('inner')); assert.deepEqual(open('inner'), full('outer'));
});
