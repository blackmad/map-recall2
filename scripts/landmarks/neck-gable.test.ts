import assert from 'node:assert/strict';
import test from 'node:test';
import {clawFlowerCentre, clawOutline, flowerPetals, footScrollFits, gableSilhouette, neckGable, pedimentOutline, signedArea, type NeckGableSpec} from './neck-gable';
import type {BuildingTools} from './cultural-builders';

// Herengracht 366 as measured on the rectified 2021 panorama (cromhouthuizen-builder.ts)
const g: NeckGableSpec = {x0: 11.9, x1: 20.0, axis: 15.95, neckHalf: 1.85, shoulderY: 16.6, clawTopY: 17.4, corniceY: 20.9, corniceH: 0.6, corniceHalf: 2.05, apexY: 22.5};

test('claw outlines are closed, counter-clockwise and stay between the house edge and the neck', () => {
  for (const side of [-1, 1] as const) {
    const r = clawOutline(g, side);
    assert.ok(signedArea(r) > 0, 'counter-clockwise');
    const edge = side < 0 ? g.x0 : g.x1, neck = g.axis + side * g.neckHalf;
    for (const [t, y] of r) {
      assert.ok(t >= Math.min(edge, neck) - 1e-9 && t <= Math.max(edge, neck) + 1e-9, `t ${t} outside the shoulder`);
      assert.ok(y >= g.shoulderY - 1e-9 && y <= g.clawTopY + 1e-9, `y ${y} outside the claw band`);
    }
  }
});

test('the claw is concave: flat at the house edge, vertical against the neck', () => {
  const r = clawOutline(g, -1, 16).filter(p => p[1] > g.shoulderY + 1e-9 || p[0] === g.x0);
  const curve = r.filter(p => !(p[0] === g.axis - g.neckHalf && p[1] === g.shoulderY)).sort((a, b) => a[0] - b[0]);
  // the curve lies on or below the chord from its foot to its top
  const [a, b] = [curve[0], curve[curve.length - 1]];
  for (const [t, y] of curve) {
    const chord = a[1] + (b[1] - a[1]) * (t - a[0]) / (b[0] - a[0]);
    assert.ok(y <= chord + 1e-9, `point (${t}, ${y}) above the chord`);
  }
});

test('a gable on its own axis is mirror symmetric', () => {
  const s: NeckGableSpec = {...g, x0: -4, x1: 4, axis: 0};
  const L = clawOutline(s, -1), R = clawOutline(s, 1);
  const key = (r: [number, number][]) => r.map(([t, y]) => `${Math.abs(t).toFixed(6)},${y.toFixed(6)}`).sort().join(' ');
  assert.equal(key(L), key(R));
});

test('the silhouette rises from the shoulders to the pediment apex and ends at the party lines', () => {
  const s = gableSilhouette(g);
  assert.equal(s[0][0], g.x0);
  assert.equal(s[s.length - 1][0], g.x1);
  assert.equal(Math.max(...s.map(p => p[1])), g.apexY);
  const ped = pedimentOutline(g);
  assert.equal(ped.length, 3);
  assert.ok(Math.abs(ped[2][1] - (g.apexY - g.corniceY - g.corniceH)) < 1e-9);
});

test('a segmental crown is an arc from the cornice ends to the apex, counter-clockwise, and tops the silhouette', () => {
  const s: NeckGableSpec = {...g, crown: 'segment'};
  const ped = pedimentOutline(s);
  assert.ok(signedArea(ped) > 0, 'counter-clockwise');
  const top = s.apexY - s.corniceY - s.corniceH;
  assert.ok(Math.abs(Math.max(...ped.map(p => p[1])) - top) < 1e-9);
  for (const [x, y] of ped) { assert.ok(Math.abs(x) <= s.corniceHalf + 1e-9); assert.ok(y >= -1e-9 && y <= top + 1e-9); }
  const sil = gableSilhouette(s);
  assert.equal(Math.max(...sil.map(p => p[1])), s.apexY);
  assert.equal(sil[0][0], s.x0);
  assert.equal(sil[sil.length - 1][0], s.x1);
});

test('the default crown is unchanged: a triangle', () => {
  const ped = pedimentOutline(g);
  assert.equal(ped.length, 3);
  assert.deepEqual(ped.slice(0, 2), [[-g.corniceHalf, 0], [g.corniceHalf, 0]]);
  assert.deepEqual(ped[2], [0, g.apexY - (g.corniceY + g.corniceH)]);
});

test('foot scrolls: kept by default, dropped with footScroll false, and footScrollFits tells a low wide claw from a tall one', () => {
  const frame = {origin: [0, 0] as [number, number], tangent: [1, 0] as [number, number], n: [0, 1] as [number, number]};
  const count = (spec: NeckGableSpec) => { let n = 0; neckGable({add: () => { n++; }} as unknown as BuildingTools, frame, spec); return n; };
  const withScroll = count(g), without = count({...g, footScroll: false});
  assert.equal(withScroll - without, 4, 'a disc and a ring at each foot');
  assert.equal(count({...g, footScroll: true}), withScroll);
  // Binnengasthuis, Kloveniersburgwal house 1: shoulder 15.2, claw top 16.9 over 1.55 m - the disc would stand above the curve
  assert.equal(footScrollFits({x0: 45.65, x1: 51.95, axis: 48.7, neckHalf: 1.5, shoulderY: 15.2, clawTopY: 16.9, corniceY: 18.3, corniceH: 0.28, corniceHalf: 1.75, apexY: 19.3}), false);
  // a tall narrow claw (Vingboons type, 3 m over 1.2 m) holds it
  assert.equal(footScrollFits({...g, x0: 12.9, clawTopY: 19.6}), true);
});

test('pierced flowers sit inside their claw and the neck shaft, near the neck, petals clear of each other and the heart; absent draws nothing more', () => {
  // Bergstraat 5 (rm 396) as read off the 1961 Beeldbank photo: a 4.5 m front, a 2 m neck, the claws 1.6 m tall
  const s: NeckGableSpec = {x0: 0.03, x1: 4.5, axis: 2.27, neckHalf: 1.0, shoulderY: 10.6, clawTopY: 12.2, corniceY: 12.75, corniceH: 0.22, corniceHalf: 1.2, apexY: 14.0, crown: 'segment', footScroll: false};
  const inside = (r: [number, number][], p: [number, number]) => {
    let c = false;
    for (let i = 0, j = r.length - 1; i < r.length; j = i++) if ((r[i][1] > p[1]) !== (r[j][1] > p[1]) && p[0] < (r[j][0] - r[i][0]) * (p[1] - r[i][1]) / (r[j][1] - r[i][1]) + r[i][0]) c = !c;
    return c;
  };
  for (const side of [-1, 1] as const) {
    const c = clawFlowerCentre(s, side, 0.22);
    assert.ok(c, 'fits');
    const claw = clawOutline(s, side, 32);
    const shaft = (q: [number, number]) => Math.abs(q[0] - s.axis) <= s.neckHalf + 1e-9 && q[1] >= s.shoulderY && q[1] <= s.corniceY;
    for (let k = 0; k < 16; k++) {
      const a = (2 * Math.PI * k) / 16, q: [number, number] = [c[0] + 0.22 * Math.cos(a), c[1] + 0.22 * Math.sin(a)];
      assert.ok(inside(claw, q) || shaft(q), `circle point ${k} outside the claw and the neck shaft`);
    }
    assert.ok(Math.abs(c[0] - (s.axis + side * s.neckHalf)) < 0.5, 'near the neck');
  }
  assert.equal(clawFlowerCentre(s, -1, 0.7), null, 'too big for the claw');
  const p = flowerPetals(0.22);
  for (let i = 0; i < p.length; i++) {
    const q = p[(i + 1) % p.length];
    assert.ok(Math.hypot(p[i][0] - q[0], p[i][1] - q[1]) > p[i][2] + q[2], 'petals clear of each other');
    assert.ok(Math.hypot(p[i][0], p[i][1]) > p[i][2] + 0.22 * 0.3, 'petals clear of the heart');
  }
  const frame = {origin: [0, 0] as [number, number], tangent: [1, 0] as [number, number], n: [0, 1] as [number, number]};
  const count = (o: Parameters<typeof neckGable>[3]) => { let n = 0; neckGable({add: () => { n++; }} as unknown as BuildingTools, frame, s, o); return n; };
  assert.equal(count({flower: {r: 0.22, hole: 'dark'}}) - count({}), 2 * 7, 'six petals and a heart a claw');
});
