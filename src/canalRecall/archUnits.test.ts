import { SANS_PAGE } from './retailLogos.js';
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
    const tris = archUnitTris(r), { half, len, crown, radius, chord } = archUnitShape(r); triangles += tris.length;
    // The brick covers the drawn viaduct's piers and imposts (the photographs show one flush wall, 2026-12-22), and only just.
    const brick = Math.max(...tris.filter(t => t.hex === ARCH_UNIT_HEX.brick).flatMap(t => t.p.map(p => out(r, p)))), most = Math.max(...tris.flatMap(t => t.p.map(p => out(r, p))));
    assert.ok(brick > PIER.retailGapOutM + 0.05 && most <= 0.8, `${id}: brick ${brick.toFixed(2)}, ${most.toFixed(2)} m out`);
    // Low and wide as photographed: the crown well under half the width, the arch springing from the pavement.
    assert.ok(crown / (2 * half) < 0.45 && Math.abs(chord(0) - half) < 1e-6, `${id}: a low arch from the pavement`);
    // The glass fills the opening from the ground to the crown (no void over the front).
    const glass = tris.filter(t => t.hex === ARCH_UNIT_HEX.glass).flatMap(t => t.p);
    assert.ok(Math.abs(Math.max(...glass.map(p => p[2])) - crown) < 1e-6 && Math.abs(Math.min(...glass.map(p => p[2]))) < 1e-6, `${id}: glass to the crown`);
    const area = tris.filter(t => t.hex === ARCH_UNIT_HEX.glass).reduce((s, t) => { const [a, b, c] = t.p.map(p => [along(r, p), p[2]]); return s + Math.abs((b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1])) / 2; }, 0);
    const sweep = Math.atan2(half, radius - crown), want = radius * radius * sweep - half * (radius - crown);
    assert.ok(Math.abs(area - want) / want < 0.015, `${id}: glass ${area.toFixed(2)} of ${want.toFixed(2)} m2`);
    // The bay keeps to its stretch: a row's end leaves the passage beside it open.
    // The gilded figure stands on the seam with the next bay.
    const figure: readonly string[] = [ARCH_UNIT_HEX.gold, ARCH_UNIT_HEX.goldLight, ARCH_UNIT_HEX.goldDark, ARCH_UNIT_HEX.niche];
    const xs = tris.filter(t => !figure.includes(t.hex)).flatMap(t => t.p.map(p => along(r, p)));
    assert.ok(Math.min(...xs) >= -(r.left ?? ARCH_UNIT.endM) - ARCH_UNIT.lapM - 1e-6 && Math.max(...xs) <= len + (r.right ?? ARCH_UNIT.endM) + ARCH_UNIT.lapM + 1e-6, `${id}: within its bay`);
    assert.ok((r.left ?? 0) < 0.95 && (r.right ?? 0) < 0.95, `${id}: no brick across a passage`);
  }
  assert.ok(triangles / rows.length < 260, `${(triangles / rows.length).toFixed(0)} triangles a bay`);
});

test('arch unit: the box steps back behind the viaduct\'s face, its back wall stays', () => {
  const r: ArchUnitRow = { a: [0, 0], b: [6, 0], left: null, right: 0.5, proudM: 0.4 };
  assert.deepEqual(archUnitRing(r, [[0, -0.4], [6, -0.4], [6, 9], [0, 9]]).map(p => p.map(v => +v.toFixed(6) + 0)), [[0, 0.6], [6, 0.6], [6, 9], [0, 9]]);
});

test('arch unit: the shop\'s name stands small on the side pane inside the arch', () => {
  assert.deepEqual(nameLines('ZANGSTUDIO ROEL BAKKUM'), ['ZANGSTUDIO', 'ROEL BAKKUM']);
  assert.deepEqual([nameLines('KEEN FOLK'), nameLines('AMSTELHOVENIERS'), nameLines(' ')], [['KEEN FOLK'], ['AMSTELHOVENIERS'], []]);
  for (const [id, r] of rows) for (const name of ['RCLM', 'AMSTELHOVENIERS', 'ZANGSTUDIO ROEL BAKKUM', 'VERY GOODS STUDIO']) {
    const { len, half, chord } = archUnitShape(r), tris = archUnitTris({ ...r, name, letters: 7 }), letters = tris.filter(t => t.layer === 7 + SANS_PAGE).flatMap(t => t.p.map(p => [along(r, p) - len / 2, p[2]]));
    assert.ok(letters.length, `${id}: ${name} is drawn`);
    const z0 = Math.min(...letters.map(p => p[1])), z1 = Math.max(...letters.map(p => p[1]));
    // Small on the side pane, as the shops letter their glass: no name board across the arch.
    assert.ok(z0 > ARCH_UNIT.barAtM && z1 - z0 <= 2 * ARCH_UNIT.nameM + 1e-6, `${id}: ${name} ${z0.toFixed(2)} to ${z1.toFixed(2)} m`);
    for (const [x, z] of letters) assert.ok(x > ARCH_UNIT.doorHalfM && x < chord(z), `${id}: ${name} on the side pane`);
    // Each letter's texture stands upright and reads left to right.
    for (const t of tris) if (t.layer === 7 + SANS_PAGE) for (const i of [0, 1, 2]) for (const j of [0, 1, 2]) { const dx = along(r, t.p[j]) - along(r, t.p[i]), dz = t.p[j][2] - t.p[i][2]; if (dx > 0.01) assert.ok(t.uv![j][0] > t.uv![i][0], `${id}: mirrored`); if (dz > 0.01) assert.ok(t.uv![j][1] > t.uv![i][1], `${id}: upside down`); }
    // No mullion behind the letters.
    const ink = Math.min(...letters.map(p => p[0]));
    for (const t of tris) if (t.hex === ARCH_UNIT_HEX.frame) { const p = t.p.map(q => [along(r, q) - len / 2, q[2]]), x1 = Math.max(...p.map(q => q[0])), x0 = Math.min(...p.map(q => q[0])); if (x1 - x0 < 0.1 && x0 > 0 && x1 < half * 0.8) assert.ok(x1 < ink, `${id}: a bar crosses ${name}`); }
  }
  assert.equal([rows[0][1], { ...rows[0][1], name: 'RCLM' }].some(r => archUnitTris(r).some(t => t.layer !== undefined)), false, 'no name or no letter layer, no letters');
});

test('regression: De Bogen\'s arch shops keep their rooms (David 2026-12-20, "now we\'ve lost interiors")', async () => {
  const { archRoomTris } = await import('./retailFront.ts');
  const { archRoomAt } = await import('./archRoomSpots.ts');
  const { archRoomHead } = await import('./archUnits.ts');
  for (const [id, r] of rows) {
    const s = archUnitShape(r), head = archRoomHead(r), room = { template: 'clothes' as const };
    // With a room nothing opaque stands in the opening: the room shows up to the crown.
    assert.equal(archUnitTris({ ...r, room }).filter(t => t.hex === ARCH_UNIT_HEX.glass).length, 0, `${id}: no dark glass before the room`);
    assert.ok(Math.abs(head - s.crown) < 1e-6, `${id}: head ${head.toFixed(2)} m`);
    // The viaduct leaves its dark infill out of this arch, so the room shows.
    assert.ok(archRoomAt((r.a[0] + r.b[0]) / 2, (r.a[1] + r.b[1]) / 2), `${id}: infill left out`);
  }
  // The room itself: behind the glass line, inside the opening (a prop may overhang its side by 0.3 m, behind the brick between two arches), up to its head.
  const tris = archRoomTris({ template: 'clothes' }, 'x', { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 }, -2.5, 2.5, 2.35);
  const ps = tris.flatMap(t => t.p);
  assert.ok(tris.length > 20 && Math.max(...ps.map(p => p[1])) <= 0.001 && Math.max(...ps.map(p => Math.abs(p[0]))) <= 2.5 + 0.3 && Math.max(...ps.map(p => p[2])) <= 2.35 + 1e-6);
  // Off: the glass sheet as before and no infill gap.
  (globalThis as { __canalRecallArchRooms?: boolean }).__canalRecallArchRooms = false;
  try { assert.equal(archRoomAt((rows[0][1].a[0] + rows[0][1].b[0]) / 2, (rows[0][1].a[1] + rows[0][1].b[1]) / 2), false); } finally { delete (globalThis as { __canalRecallArchRooms?: boolean }).__canalRecallArchRooms; }
});

test('arch unit: wall and rings carry the brick bond, the rings with their courses along the curve (picture review 2026-12-22)', () => {
  const r = rows.find(([, q]) => q.right !== null)![1], tris = archUnitTris({ ...r, brick: 3 }), { len, centre } = archUnitShape(r);
  for (const hex of [ARCH_UNIT_HEX.brick, ARCH_UNIT_HEX.ring]) { const t = tris.filter(q => q.hex === hex); assert.ok(t.length && t.every(q => q.layer === 3 && q.uv?.length === 3), `${hex}: textured`); }
  // One texture repeat is 3 m of courses: up the wall; on the rings the courses run along the arch.
  for (const t of tris.filter(q => q.hex === ARCH_UNIT_HEX.brick)) t.p.forEach((p, i) => assert.ok(Math.abs(t.uv![i][1] * ARCH_UNIT.bondM[1] - p[2]) < 1e-6));
  const angle = (p: readonly number[]) => Math.atan2(along(r, p) - len / 2, p[2] - centre);
  for (const t of tris.filter(q => q.hex === ARCH_UNIT_HEX.ring)) for (const [i, j] of [[0, 1], [1, 2]]) if (Math.abs(angle(t.p[i]) - angle(t.p[j])) > 0.01) assert.equal(angle(t.p[i]) < angle(t.p[j]), t.uv![i][0] < t.uv![j][0]);
  assert.equal(archUnitTris(r).some(t => t.uv), false, 'no layer: flat colour');
});
