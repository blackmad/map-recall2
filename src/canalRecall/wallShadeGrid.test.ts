// node --import tsx --test src/canalRecall/wallShadeGrid.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CONTACT_SHADE, castDepth, contactShadeK, contactShadeOn, shadeAt, sunCosOf, wallShadeGrid, type ShadeTerm } from './wallShadeGrid.ts';
import { ExtraSink } from './facadeExtraCore.ts';

const away = { sunCos: -1, k: 1 }, piece = { a0: 0, a1: 6, z0: 0, z1: 12 };

test('no terms: the single quad in the mesher order', () => {
  assert.deepEqual(wallShadeGrid(piece, [], away), { a: [0, 6, 6, 0], z: [0, 0, 12, 12], shade: [1, 1, 1, 1], tris: [0, 1, 2, 0, 2, 3] });
  // A term that does not reach the piece, and k = 0, are no terms.
  assert.equal(wallShadeGrid(piece, [{ kind: 'under', a0: 8, a1: 9, z: 5, out: 0.5 }], away).tris.length, 6);
  assert.equal(wallShadeGrid(piece, [{ kind: 'base', a0: -Infinity, a1: Infinity, z: 0, out: 0 }], { sunCos: 0, k: 0 }).tris.length, 6);
});

test('base band: 0.86 at the pavement, 1 at 0.5 m, one row of cells', () => {
  const g = wallShadeGrid(piece, [{ kind: 'base', a0: -Infinity, a1: Infinity, z: 0, out: 0 }], away);
  assert.deepEqual(g.a, [0, 6, 0, 6, 0, 6]); assert.deepEqual(g.z, [0, 0, 0.5, 0.5, 12, 12]);
  assert.deepEqual(g.shade.map(s => +s.toFixed(4)), [0.86, 0.86, 1, 1, 1, 1]);
  assert.deepEqual(g.tris, [0, 1, 3, 0, 3, 2, 2, 3, 5, 2, 5, 4]);
});

test('crown, off-sun wall: 0.66 at the underside, 1 at 0.45 m below; the lip above returns to 1', () => {
  const t: ShadeTerm = { kind: 'crown', a0: 0, a1: 6, z: 11.6, out: 0.4 };
  assert.equal(+shadeAt([t], 3, 11.6, away).toFixed(4), CONTACT_SHADE.crown.edge);
  assert.equal(+shadeAt([t], 3, 11.6 - 0.45, away).toFixed(4), 1);
  assert.equal(+shadeAt([t], 3, 11.6 + CONTACT_SHADE.lipM, away).toFixed(9), 1);
  const g = wallShadeGrid(piece, [t], away);
  assert.deepEqual([...new Set(g.z)].map(z => +z.toFixed(3)), [0, 11.15, 11.6, 11.62, 12]);
});

test('crown, sun-facing wall: flat 0.62 down to the cast line, capped at 1.2 m', () => {
  const sun = { sunCos: 1, k: 1 }, t: ShadeTerm = { kind: 'crown', a0: 0, a1: 6, z: 11.6, out: 0.4 };
  const h = castDepth(0.4, 1);
  assert.ok(Math.abs(h - 0.4 * Math.tan(40 * Math.PI / 180)) < 1e-9);
  assert.equal(+shadeAt([t], 3, 11.6 - h + 0.001, sun).toFixed(3), CONTACT_SHADE.crownSun.edge);
  assert.equal(+shadeAt([t], 3, 11.6 - h - CONTACT_SHADE.crownSun.featherM, sun).toFixed(9), 1);
  assert.equal(castDepth(2, 0.1), CONTACT_SHADE.crownSun.capM);
});

test('under a part: its width plus 5 cm soft sides, reach min(0.9, 1.2 out)', () => {
  const t: ShadeTerm = { kind: 'under', a0: 2, a1: 3, z: 4, out: 0.8 };
  assert.equal(+shadeAt([t], 2.5, 4, away).toFixed(4), CONTACT_SHADE.under.edge);
  assert.equal(+shadeAt([t], 2.5, 4 - 0.9, away).toFixed(9), 1);
  // A small part (the register's least projection) darkens at underOut.minWeight of a slab's strength.
  assert.ok(Math.abs(shadeAt([{ ...t, out: CONTACT_SHADE.register.projectM }], 2.5, 4, away) - (1 - CONTACT_SHADE.underOut.minWeight * (1 - CONTACT_SHADE.under.edge))) < 1e-9);
  assert.equal(shadeAt([t], 1.95, 4, away), 1);
  assert.ok(Math.abs(shadeAt([t], 1.975, 4, away) - (1 - (1 - CONTACT_SHADE.under.edge) / 2)) < 1e-9);
  const g = wallShadeGrid(piece, [t], away);
  // The sides are cut only in the rows that bound the term's bands (its underside's lip, the underside, the reach).
  const rowXs = (z: number) => g.a.filter((_, i) => Math.abs(g.z[i] - z) < 1e-9).map(x => +x.toFixed(3));
  assert.deepEqual(rowXs(4), [0, 1.95, 2, 3, 3.05, 6]);
  assert.deepEqual(rowXs(0), [0, 6]); assert.deepEqual(rowXs(12), [0, 6]);
});

test('terms combine by the minimum; k scales the darkening', () => {
  const a: ShadeTerm = { kind: 'base', a0: -Infinity, a1: Infinity, z: 0, out: 0 }, b: ShadeTerm = { kind: 'under', a0: 0, a1: 6, z: 0.3, out: 0.8 };
  assert.equal(+shadeAt([a, b], 1, 0.3, away).toFixed(4), Math.min(CONTACT_SHADE.under.edge, 0.86 + 0.14 * 0.6));
  assert.equal(+shadeAt([b], 1, 0.3, { sunCos: -1, k: 0.5 }).toFixed(4), +(1 - 0.5 * (1 - CONTACT_SHADE.under.edge)).toFixed(4));
  assert.equal(+shadeAt([b], 1, 0.3, { sunCos: -1, k: 1.5 }).toFixed(9), +(1 - 1.5 * (1 - CONTACT_SHADE.under.edge)).toFixed(9));
});

test('the grid covers the piece exactly, wound as the quad, with no T-junction', () => {
  const terms: ShadeTerm[] = [{ kind: 'base', a0: -Infinity, a1: Infinity, z: 0, out: 0 }, { kind: 'crown', a0: 0, a1: 6, z: 11.6, out: 0.4 }];
  for (const st of [1, 2, 3]) for (const x of [0.5, 2.5, 4.5]) terms.push({ kind: 'under', a0: x, a1: x + 1.2, z: st * 3.2, out: 0.42 });
  for (const l of [{ sunCos: 0.9, k: 1 }, away]) {
    const g = wallShadeGrid(piece, terms, l);
    assert.equal(g.a.length, g.z.length); assert.equal(g.shade.length, g.a.length);
    let area = 0;
    for (let i = 0; i < g.tris.length; i += 3) {
      const [a, b, c] = [g.tris[i], g.tris[i + 1], g.tris[i + 2]].map(v => [g.a[v], g.z[v]]);
      const s2 = (b[0] - a[0]) * (c[1] - a[1]) - (c[0] - a[0]) * (b[1] - a[1]);
      assert.ok(s2 > 0, 'counter-clockwise, as the quad');
      area += s2 / 2;
      // No vertex of the grid lies inside one of this triangle's edges.
      for (const [p, q] of [[a, b], [b, c], [c, a]]) for (let v = 0; v < g.a.length; v++) {
        const x = g.a[v], z = g.z[v];
        if ((x === p[0] && z === p[1]) || (x === q[0] && z === q[1])) continue;
        const cross = (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]);
        const dot = (x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1]), len2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
        assert.ok(!(Math.abs(cross) < 1e-9 && dot > 0 && dot < len2), 'T-junction');
      }
    }
    assert.ok(Math.abs(area - 72) < 1e-9);
    // Nine balconies: fewer triangles than the full grid (13 columns on every row); the crown and base rows carry no cuts.
    const rows = [...new Set(g.z)];
    assert.ok(g.tris.length / 3 < 12 * (rows.length - 1) * 2, `${g.tris.length / 3} triangles`);
    assert.equal(g.a.filter((_, i) => g.z[i] === 0).length, 2);
  }
});

test('a rectangle (an opening to come): its cells tile it exactly, carry its index, no T-junction on its boundary', () => {
  const win = { a0: 1.2, a1: 2.4, z0: 3.6, z1: 5.4 };
  // A shade term whose lines fall within mergeM of the rectangle's edges: the rectangle's edges win.
  const t: ShadeTerm = { kind: 'under', a0: 1.203, a1: 2.6, z: 5.403, out: 0.4 };
  const g = wallShadeGrid(piece, [t], away, [win, { a0: 9, a1: 10, z0: 1, z1: 2 }]);
  assert.equal(g.rect!.length, g.tris.length / 3);
  let inside = 0, total = 0;
  for (let i = 0; i < g.tris.length; i += 3) {
    const P = [g.tris[i], g.tris[i + 1], g.tris[i + 2]].map(v => [g.a[v], g.z[v]]);
    const s2 = (P[1][0] - P[0][0]) * (P[2][1] - P[0][1]) - (P[2][0] - P[0][0]) * (P[1][1] - P[0][1]);
    total += s2 / 2;
    const inRect = P.every(([a, z]) => a >= win.a0 && a <= win.a1 && z >= win.z0 && z <= win.z1);
    const outRect = P.every(([a, z]) => a <= win.a0 || a >= win.a1 || z <= win.z0 || z >= win.z1);
    assert.ok(inRect || outRect, 'a triangle straddles the rectangle');
    assert.equal(g.rect![i / 3], inRect ? 0 : -1);
    if (inRect) inside += s2 / 2;
    for (const [p, q] of [[P[0], P[1]], [P[1], P[2]], [P[2], P[0]]]) for (let v = 0; v < g.a.length; v++) {
      const x = g.a[v], z = g.z[v];
      if ((x === p[0] && z === p[1]) || (x === q[0] && z === q[1])) continue;
      const cross = (q[0] - p[0]) * (z - p[1]) - (q[1] - p[1]) * (x - p[0]);
      const dot = (x - p[0]) * (q[0] - p[0]) + (z - p[1]) * (q[1] - p[1]), len2 = (q[0] - p[0]) ** 2 + (q[1] - p[1]) ** 2;
      assert.ok(!(Math.abs(cross) < 1e-9 && dot > 0 && dot < len2), 'T-junction');
    }
  }
  assert.ok(Math.abs(inside - 1.2 * 1.8) < 1e-9, `inside ${inside}`);
  assert.ok(Math.abs(total - 72) < 1e-9);
  // A rectangle alone (no shade term) still cuts the piece; no rectangle and no term is the single quad.
  assert.equal(wallShadeGrid(piece, [], away, [win]).rect!.filter(r => r === 0).length, 2);
  assert.equal(wallShadeGrid(piece, [], away).rect, undefined);
});

test('sun cos: the rig sun at azimuth 215 deg', () => {
  const az = 215 * Math.PI / 180;
  assert.ok(Math.abs(sunCosOf(Math.sin(az), Math.cos(az)) - 1) < 1e-9);
  assert.ok(sunCosOf(0, 1) < 0);
});

test('flags: off by default, URL, env; k clamped to 0..3', () => {
  assert.equal(contactShadeOn(''), false);
  assert.equal(contactShadeOn('?contactShade=1'), true);
  assert.equal(contactShadeOn('?contactShade=0'), false);
  assert.equal(contactShadeK(''), 1);
  assert.equal(contactShadeK('?contactShadeK=0.6'), 0.6);
  assert.equal(contactShadeK('?contactShadeK=9'), 3);
  assert.equal(contactShadeK('?contactShadeK=x'), 1);
});

test('sink: off draws as before; on registers projecting parts, folds ao, adds soffits outside the budget', () => {
  const f = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 6 };
  const off = new ExtraSink(100);
  off.box(f, 1, 2, 0, 0.42, 4, 4.1, '#aaaaaa');
  assert.equal(off.tris.length, 8); assert.ok(off.tris.every(t => t.ao === undefined));
  const on = new ExtraSink(100);
  on.contact = { rects: [], faces: [], base: 0, crown: false };
  on.box(f, 1, 2, 0, 0.42, 4, 4.1, '#aaaaaa');
  assert.equal(on.tris.length, 8, 'the budgeted triangles are unchanged');
  assert.deepEqual(on.tris.map(t => t.p), off.tris.map(t => t.p));
  assert.deepEqual(on.tris.map(t => t.ao), [undefined, undefined, 0.85, 0.85, 0.85, 0.85, 0.85, 0.85]);
  assert.equal(on.contact.faces.length, 2); assert.ok(on.contact.faces.every(t => t.ao === CONTACT_SHADE.faces.soffit && t.n[2] === -1));
  assert.deepEqual(on.contact.rects.map(r => [r.a0, r.a1, r.z, r.out, r.crown]), [[1, 2, 4, 0.42, false]]);
  // A box with its own bottom: that bottom takes the soffit factor, nothing is added.
  on.box(f, 3, 4, 0, 0.42, 4, 4.1, '#aaaaaa', true);
  assert.equal(on.contact.faces.length, 2); assert.deepEqual(on.tris.slice(-2).map(t => t.ao), [0.68, 0.68]);
  // A shallow or detached or narrow or ground-standing part registers nothing.
  on.box(f, 1, 2, 0, 0.2, 5, 5.1, '#aaaaaa'); on.box(f, 1, 2, 0.05, 0.4, 6, 6.1, '#aaaaaa'); on.box(f, 1, 1.1, 0, 0.4, 7, 7.1, '#aaaaaa'); on.box(f, 1, 2, 0, 0.6, 0, 0.4, '#aaaaaa');
  assert.equal(on.contact.rects.length, 2);
  // A failed atomic group takes its registrations and soffits back.
  const small = new ExtraSink(10); small.contact = { rects: [], faces: [], base: 0, crown: false };
  small.begin(); small.box(f, 1, 2, 0, 0.42, 4, 4.1, '#aaaaaa'); small.box(f, 3, 4, 0, 0.42, 4, 4.1, '#aaaaaa'); assert.equal(small.commit(), false);
  assert.equal(small.tris.length, 0); assert.equal(small.contact.rects.length, 0); assert.equal(small.contact.faces.length, 0);
});

test('the building worker gets both flags (engine/workerPool.ts withWorkerFlags)', async () => {
  const { withWorkerFlags } = await import('./engine/workerPool.ts');
  assert.equal(withWorkerFlags('w.js', '?contactShade=1&contactShadeK=0.6'), 'w.js?contactShade=1&contactShadeK=0.6');
});

test('worker flags: the under-part mode and the door recesses are forwarded too', async () => {
  const { withWorkerFlags } = await import('./engine/workerPool.ts');
  assert.equal(withWorkerFlags('w.js', '?contactShadeUnder=grid&wallOpenings=doors'), 'w.js?contactShadeUnder=grid&wallOpenings=doors');
});

test('door recess: the painted door read off the cell, mirrored, straddling; the piece cut around it', async () => {
  const { paintedDoorRect, doorRecess, quadContact } = await import('./threeBuildingMesh.ts');
  const door = { axis: 0.4, width: 0.3, bottom: 0.07, top: 0.75, fanlight: false };
  // A 2 m door bay, cell u 3..4 (frac 0..1), ground storey 0..3.4 m: the door at u 3.25..3.55 = 0.5..1.1 m.
  const r = paintedDoorRect(10, 12, 3, 4, 0, 3.4, door)!;
  assert.deepEqual([r.a0, r.a1, r.z0, r.z1].map(x => +x.toFixed(6)), [10.5, 11.1, 0.238, 2.55]);
  // Mirrored door bay (u sampled right to left): the door lands mirrored on the piece.
  const m = paintedDoorRect(10, 12, 4, 3, 0, 3.4, door)!;
  assert.deepEqual([m.a0, m.a1].map(x => +x.toFixed(6)), [10.9, 11.5]);
  // A bay split across two wall edges with the door on the split: no rectangle; a narrow door: none.
  assert.equal(paintedDoorRect(10, 10.6, 3, 3.3, 0, 3.4, door), null);
  assert.equal(paintedDoorRect(10, 11, 3, 4, 0, 3.4, door), null, '0.3 m wide');
  const e = { x0: 0, y0: 0, x1: 20, y1: 0, len: 20, nx: 0, ny: -1, hole: false };
  const rec = doorRecess({ e, along0: 0.5, along1: 0.6, z0: 0, z1: 3.4, doorRect: r })!;
  const g = rec.grid;
  let kept = 0, dropped = 0;
  for (let t = 0; t < g.tris.length; t += 3) {
    const [p, q, s] = [g.tris[t], g.tris[t + 1], g.tris[t + 2]];
    const area = Math.abs((g.a[q] - g.a[p]) * (g.z[s] - g.z[p]) - (g.a[s] - g.a[p]) * (g.z[q] - g.z[p])) / 2;
    if (g.rect![t / 3] === 0) dropped += area; else kept += area;
  }
  // The opening runs to the piece's foot (no row of vertices just over a foot the own ground drapes); the leaf's uv
  // starts at the painted door's foot.
  assert.ok(Math.abs(dropped - 0.6 * 2.55) < 1e-9);
  assert.equal(rec.rect.z0, 0); assert.ok(Math.abs(rec.paintZ0 - 0.238) < 1e-9);
  assert.ok(g.z.every(z => z === 0 || z > 2.5), 'no row between the foot and the door head');
  assert.ok(Math.abs(kept + dropped - 2 * 3.4) < 1e-9);
  assert.equal(doorRecess({ e, along0: 0.5, along1: 0.53, z0: 0, z1: 3.4, doorRect: r }), null, 'a door the piece does not hold');
  assert.equal(doorRecess({ e, along0: 0.5, along1: 0.6, z0: 0, z1: 3.4 }), null);
  // quadContact: nothing registered on the piece, nothing drawn.
  assert.equal(quadContact({ e, along0: 0.5, along1: 0.6, z0: 0, z1: 3.4 }, [], 1, 'decal'), null);
});
