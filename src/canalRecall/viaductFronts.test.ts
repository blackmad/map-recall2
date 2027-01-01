import assert from 'node:assert/strict';
import { test } from 'node:test';
import { archUnitIds } from './archUnits.ts';
import { VIADUCT_FRONT, VIADUCT_FRONT_HEX, viaductFrame, viaductFrontIds, viaductFrontTris, viaductFrontsOf, viaductRoomOpening, type ViaductFront } from './viaductFronts.ts';

const all = viaductFrontIds().flatMap(id => viaductFrontsOf(id)!.map((f, i) => [`${id} ${f.kind} ${i}`, f] as const));
const local = (f: ViaductFront, p: readonly number[]) => { const { u, n, mid } = viaductFrame(f), x = p[0] - mid[0], y = p[1] - mid[1]; return [x * u[0] + y * u[1], x * n[0] + y * n[1], p[2]]; };

test('regression: every unit under De Bogen is an arch shop or has its photographed fronts, none is a brick box (2026-12-25)', () => {
  const arches = new Set(archUnitIds());
  assert.equal(arches.size + viaductFrontIds().length, 80);
  assert.ok(viaductFrontIds().every(id => !arches.has(id)));
  assert.equal(all.filter(([, f]) => f.kind === 'portal').length, 5, 'the five units on the Haarlemmer Houttuinen');
  for (const id of viaductFrontIds()) assert.ok(viaductFrontsOf(id)!.length > 0, id);
});

test('viaduct fronts keep under the deck, near the wall and off the neighbour\'s stretch', () => {
  let triangles = 0;
  for (const [id, f] of all) {
    const tris = viaductFrontTris(f), { half } = viaductFrame(f), pier = VIADUCT_FRONT.portal.pierHalfM; triangles += tris.length;
    for (const t of tris) for (const p of t.p) {
      const [x, o, z] = local(f, p);
      assert.ok(z <= VIADUCT_FRONT.topM + 1e-6 && z >= -VIADUCT_FRONT.footM - 1e-6, `${id}: ${z} m high`);
      assert.ok(o >= -1e-6 && o <= VIADUCT_FRONT.proudM + 0.21, `${id}: ${o} m out`);
      assert.ok(x >= -half - f.left - 1e-6 && x <= half + f.right + (f.kind === 'portal' && f.right ? pier : 0) + 1e-6, `${id}: ${x} of ${half}`);
    }
    // Every triangle faces the way its normal says.
    for (const t of tris) {
      const [a, b, c] = t.p, e = b.map((v, k) => v - a[k]), g = c.map((v, k) => v - a[k]);
      const dot = (e[1] * g[2] - e[2] * g[1]) * t.n[0] + (e[2] * g[0] - e[0] * g[2]) * t.n[1] + (e[0] * g[1] - e[1] * g[0]) * t.n[2];
      assert.ok(dot > 0, `${id}: a triangle turned inside out`);
    }
  }
  assert.ok(triangles / viaductFrontIds().length < 400, `${(triangles / viaductFrontIds().length).toFixed(0)} triangles a unit`);
});

test('a shop\'s room shows through clear glass only: no dark pane stands in front of it', () => {
  for (const [id, f] of all) {
    const open = viaductRoomOpening(f), dark = (tenant?: { template: string }) => viaductFrontTris(f, tenant).filter(t => t.hex === VIADUCT_FRONT_HEX.glass).length;
    assert.equal(!!open, f.kind === 'portal' || f.kind === 'panel', id);
    if (open) { assert.ok(dark() > 0 && dark({ template: 'fitness' }) === 0, id); assert.ok(open.half > 2 && open.half < viaductFrame(f).half, id); }
  }
});
