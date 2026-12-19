import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARCH_UNIT, ARCH_UNIT_HEX, archUnitIds, archUnitOf, archUnitRing, archUnitShape, archUnitTris, type ArchUnitRow } from './archUnits.ts';
import { PIER } from './ownGround/railBridge.ts';

const rows = archUnitIds().map(id => [id, archUnitOf(id)!] as const);
const out = (r: ArchUnitRow, p: readonly number[]) => { const { n } = archUnitShape(r); return (p[0] - r.a[0]) * n[0] + (p[1] - r.a[1]) * n[1]; };
const along = (r: ArchUnitRow, p: readonly number[]) => { const { u } = archUnitShape(r); return (p[0] - r.a[0]) * u[0] + (p[1] - r.a[1]) * u[1]; };

test('regression: De Bogen\'s shops stand in their arches (David 2026-12-19, "buildings not fitting in arches")', () => {
  assert.ok(rows.length >= 45, `${rows.length} units`);
  let triangles = 0;
  for (const [id, r] of rows) {
    const tris = archUnitTris(r), { half, len, crown } = archUnitShape(r); triangles += tris.length;
    // Nothing in front of the piers, nothing in front of the viaduct but the bay's own brick.
    const most = Math.max(...tris.flatMap(t => t.p.map(p => out(r, p))));
    assert.ok(most <= PIER.retailGapOutM && most <= ARCH_UNIT.brickOutM + 0.011, `${id}: ${most.toFixed(2)} m out`);
    // The glass fills the opening from the ground to the crown (no void over the front).
    const glass = tris.filter(t => t.hex === ARCH_UNIT_HEX.glass).flatMap(t => t.p);
    assert.ok(Math.abs(Math.max(...glass.map(p => p[2])) - crown) < 1e-6 && Math.min(...glass.map(p => p[2])) === 0, `${id}: glass to the crown`);
    const area = tris.filter(t => t.hex === ARCH_UNIT_HEX.glass).reduce((s, t) => { const [a, b, c] = t.p.map(p => [along(r, p), p[2]]); return s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; }, 0);
    const s = archUnitShape(r), want = 2 * half * s.spring + (Math.PI / 2) * half * s.rise;
    assert.ok(Math.abs(area - want) / want < 0.01, `${id}: glass ${area.toFixed(2)} of ${want.toFixed(2)} m2`);
    // The bay keeps to its stretch: a row's end leaves the passage beside it open.
    const xs = tris.flatMap(t => t.p.map(p => along(r, p)));
    assert.ok(Math.min(...xs) >= -(r.left ?? ARCH_UNIT.endM) - ARCH_UNIT.lapM - 1e-6 && Math.max(...xs) <= len + (r.right ?? ARCH_UNIT.endM) + ARCH_UNIT.lapM + 1e-6, `${id}: within its bay`);
    assert.ok((r.left ?? 0) < 0.95 && (r.right ?? 0) < 0.95, `${id}: no brick across a passage`);
  }
  assert.ok(triangles / rows.length < 260, `${(triangles / rows.length).toFixed(0)} triangles a bay`);
});

test('arch unit: the box steps back behind the viaduct\'s face, its back wall stays', () => {
  const r: ArchUnitRow = { a: [0, 0], b: [6, 0], left: null, right: 0.5, proudM: 0.4 };
  assert.deepEqual(archUnitRing(r, [[0, -0.4], [6, -0.4], [6, 9], [0, 9]]).map(p => p.map(v => +v.toFixed(6) + 0)), [[0, 0.6], [6, 0.6], [6, 9], [0, 9]]);
});
