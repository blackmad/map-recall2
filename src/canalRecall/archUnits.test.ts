import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ARCH_UNIT, ARCH_UNIT_HEX, archUnitIds, archUnitOf, archUnitRing, archUnitShape, archUnitTris, nameLines, type ArchUnitRow } from './archUnits.ts';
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

test('arch unit: the shop\'s name stands on clear glass inside the arch', () => {
  assert.deepEqual(nameLines('ZANGSTUDIO ROEL BAKKUM'), ['ZANGSTUDIO', 'ROEL BAKKUM']);
  assert.deepEqual([nameLines('KEEN FOLK'), nameLines('AMSTELHOVENIERS'), nameLines(' ')], [['KEEN FOLK'], ['AMSTELHOVENIERS'], []]);
  for (const [id, r] of rows) for (const name of ['RCLM', 'AMSTELHOVENIERS', 'ZANGSTUDIO ROEL BAKKUM', 'VERY GOODS STUDIO']) {
    const { len, half, spring, rise } = archUnitShape(r), tris = archUnitTris({ ...r, name, letters: 7 }), letters = tris.filter(t => t.layer === 7).flatMap(t => t.p.map(p => [along(r, p) - len / 2, p[2]]));
    assert.ok(letters.length, `${id}: ${name} is drawn`);
    const z0 = Math.min(...letters.map(p => p[1])), z1 = Math.max(...letters.map(p => p[1]));
    assert.ok(z0 > ARCH_UNIT.transomM && z1 - z0 >= 0.24, `${id}: ${name} ${z0.toFixed(2)} to ${z1.toFixed(2)} m`);
    for (const [x, z] of letters) assert.ok((x / half) ** 2 + (Math.max(0, z - spring) / rise) ** 2 < 1, `${id}: ${name} inside the arch`);
    // Each letter's texture stands upright and reads left to right.
    for (const t of tris) if (t.layer === 7) for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) { const dx = along(r, t.p[j]) - along(r, t.p[i]), dz = t.p[j][2] - t.p[i][2]; if (dx > 0.01) assert.ok(t.uv![j][0] > t.uv![i][0], `${id}: mirrored`); if (dz > 0.01) assert.ok(t.uv![j][1] > t.uv![i][1], `${id}: upside down`); }
    // No mullion behind the letters.
    for (const t of tris) if (t.hex === ARCH_UNIT_HEX.frame) { const p = t.p.map(q => [Math.abs(along(r, q) - len / 2), q[2]]), x = Math.max(...p.map(q => q[0])); if (x - Math.min(...p.map(q => q[0])) < 0.1 && x < half * 0.8) assert.ok(Math.max(...p.map(q => q[1])) < z0 || Math.min(...p.map(q => q[1])) > z1, `${id}: a bar crosses ${name}`); }
  }
  assert.equal([rows[0][1], { ...rows[0][1], name: 'RCLM' }].some(r => archUnitTris(r).some(t => t.layer !== undefined)), false, 'no name or no letter layer, no letters');
});

test('regression: De Bogen\'s arch shops keep their rooms (David 2026-12-20, "now we\'ve lost interiors")', async () => {
  const { archRoomTris } = await import('./retailFront.ts');
  const { archRoomAt } = await import('./archRoomSpots.ts');
  const { archRoomHead } = await import('./archUnits.ts');
  for (const [id, r] of rows) {
    const s = archUnitShape(r), head = archRoomHead(r), room = { template: 'clothes' as const };
    // With a room the glass is only the lights over it: nothing opaque in the opening under the room's head.
    const glass = archUnitTris({ ...r, room }).filter(t => t.hex === ARCH_UNIT_HEX.glass);
    assert.ok(glass.length, `${id}: dark glass over the room`);
    assert.ok(Math.min(...glass.flatMap(t => t.p.map(p => p[2]))) >= head - 1e-6, `${id}: glass under the room's head`);
    assert.ok(head > s.spring - 0.5 && head <= ARCH_UNIT.transomM, `${id}: head ${head.toFixed(2)} m`);
    // The viaduct leaves its dark infill out of this arch, so the room shows.
    assert.ok(archRoomAt((r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2), `${id}: infill left out`);
  }
  // The room itself: behind the glass line, inside the opening and its jambs (a prop may overhang the room's side), up to its head.
  const tris = archRoomTris({ template: 'clothes' }, 'x', { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 }, -2.5, 2.5, 2.35);
  const ps = tris.flatMap(t => t.p);
  assert.ok(tris.length > 20 && Math.max(...ps.map(p => p[1])) <= 0.001 && Math.max(...ps.map(p => Math.abs(p[0]))) <= 2.5 + ARCH_UNIT.jambM && Math.max(...ps.map(p => p[2])) <= 2.35 + 1e-6);
  // Off: the glass sheet as before and no infill gap.
  (globalThis as { __canalRecallArchRooms?: boolean }).__canalRecallArchRooms = false;
  try { assert.equal(archRoomAt((rows[0][1].a[0] + rows[0][1].b[0]) / 2, (rows[0][1].a[1] + rows[0][1].b[1]) / 2), false); } finally { delete (globalThis as { __canalRecallArchRooms?: boolean }).__canalRecallArchRooms; }
});
