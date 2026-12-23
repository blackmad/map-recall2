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
import { DOME, WALLS } from './hobbemakade';
import { HAMMOCKS, HAMMOCK_POLES } from './willemHammocks';

const built = PLAY_PLACES.map(p => ({ p, parts: p.parts.map(q => { const b = new IconSoup(); q.build(b); return { id: q.id, a: b.done() }; }) }));

test('every part is finite, stands on its ground and the place stays light', () => {
  for (const { p, parts } of built) {
    assert.equal(new Set(parts.map(q => q.id)).size, parts.length, `${p.id}: part ids`);
    for (const { id, a } of parts) {
      assert.ok(a.triangles > 0 && a.positions.every(Number.isFinite), `${p.id}/${id}`);
      let lo = Infinity, hi = -Infinity; for (let i = 2; i < a.positions.length; i += 3) { lo = Math.min(lo, a.positions[i]); hi = Math.max(hi, a.positions[i]); }
      // Willem Augustinpark's terrace is level over ground that falls 1.3 m to the street, its rope poles are 6.7 m high and the mesh houses hang on them
      const [floor, foot, top] = p.id.startsWith('willem') ? [-1.35, 3.5, 7] : [-0.8, 1.3, 5]; // the Spinozastraat lawn follows ground that falls half a metre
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
  for (const key of ['-2_-2', '-1_1', '-1_0', '-2_1', '3_-1', '1_-2', '-5_0', '2_-1', '0_-1', '-1_-3']) {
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
test('each hammock of the Willem Augustinpark hangs between two posts of its own, clear of the rubber', () => {
  assert.equal(new Set(HAMMOCKS.flatMap(h => h.ends.map(e => e.pole))).size, 8);
  for (const { hex, low, ends } of HAMMOCKS) {
    assert.ok(low > 0.6, hex);
    for (const { bar: [p, q], pole, up } of ends) {
      const [a, c] = HAMMOCK_POLES[pole], t = up / c[2], at = [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t], m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      assert.ok(up < c[2] && up > Math.max(p[2], q[2]) && low < Math.min(p[2], q[2]), `${hex}: chains above the bar, belt below it`);
      const reach = Math.hypot(m[0] - at[0], m[1] - at[1]), width = Math.hypot(p[0] - q[0], p[1] - q[1]); assert.ok(reach < 0.9 && width > 0.7 && width < 1.05, `${hex}: ${reach} from its post, ${width} wide`);
    }
  }
});
test('the dome on the Hobbemakade stands free of the walls', () => {
  const [x, y] = DOME.at, r = DOME.rings[0][1];
  for (const [p, q] of WALLS) { const l = Math.hypot(q[0] - p[0], q[1] - p[1]), t = Math.max(0, Math.min(1, ((x - p[0]) * (q[0] - p[0]) + (y - p[1]) * (q[1] - p[1])) / l / l)); assert.ok(Math.hypot(p[0] + (q[0] - p[0]) * t - x, p[1] + (q[1] - p[1]) * t - y) > r + 0.4); }
});
