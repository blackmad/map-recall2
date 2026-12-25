import test from 'node:test';
import assert from 'node:assert/strict';
import { cutPastMask } from './maskOverhang';
import type { MeshArrays } from './drape';
import type { WaterGeometry } from './water';

/** A 1 m-stepped sheet x 0..40, y 0..20 at z = x / 10. */
const sheet = (): MeshArrays => {
  const m: MeshArrays = { positions: [], uvs: [], indices: [] };
  for (let y = 0; y <= 20; y += 4) for (let x = 0; x <= 40; x += 4) { m.positions.push(x, y, x / 10); m.uvs.push(x, y); }
  for (let j = 0; j < 5; j++) for (let i = 0; i < 10; i++) { const a = j * 11 + i; m.indices.push(a, a + 1, a + 12, a, a + 12, a + 11); }
  return m;
};
const area = (m: MeshArrays, keep = (_x: number) => true) => {
  let s = 0;
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [0, 1, 2].map(k => 3 * m.indices[t + k]), p = m.positions, d = (p[b] - p[a]) * (p[c + 1] - p[a + 1]) - (p[b + 1] - p[a + 1]) * (p[c] - p[a]);
    assert.ok(d >= -1e-9, 'every triangle still faces up');
    if (keep((p[a] + p[b] + p[c]) / 3)) s += d / 2;
  }
  return s;
};
/** Water from x = 10 on, with an island x 30..34, y 6..10. */
const lake: WaterGeometry = { polygons: [[[[10, -5], [50, -5], [50, 25], [10, 25]], [[30, 6], [30, 10], [34, 10], [34, 6]]]], shores: [] };

test('past the mask the grass stops at the shore, islands stay, heights follow; inside it nothing changes', () => {
  const m = sheet(), { mesh } = cutPastMask(m, [-5, -5, 20, 25], [lake]);
  assert.ok(Math.abs(area(mesh, x => x > 20) - 16) < 1e-6, 'only the island is left past the mask');
  assert.ok(Math.abs(area(mesh, x => x < 20) - 400) < 1e-6, 'the shader cuts the rest');
  for (let i = 0; i < mesh.positions.length; i += 3) assert.ok(Math.abs(mesh.positions[i + 2] - mesh.positions[i] / 10) < 1e-6 && Math.abs(mesh.uvs[i / 3 * 2] - mesh.positions[i]) < 1e-6);
  assert.ok(Math.abs(area(cutPastMask(m, null, [lake]).mesh) - 216) < 1e-6, 'no mask: cut everywhere');
});

test('a mesh inside its mask, or away from water, comes back as it was', () => {
  const m = sheet();
  assert.equal(cutPastMask(m, [-5, -5, 45, 25], [lake]).mesh, m);
  assert.equal(cutPastMask(m, [-5, -5, 20, 25], []).mesh, m);
});
