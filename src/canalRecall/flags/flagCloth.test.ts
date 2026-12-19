// Run: node --import tsx --test src/canalRecall/flags/flagCloth.test.ts
// Lane props-flags-20261211: real flags on poles (feedback 515fd246), only sourced designs (44bcbb1e), masts from OSM,
// and coplanar room faces separated (06bc9b79).
import test from 'node:test';
import assert from 'node:assert/strict';
import { FLAG_DESIGNS, FLAG_HEX, clothArrays, clothTris, facadeFlagTris, flagPatches, mastArrays, waveAt, FACADE_WAVE } from './flagCloth.ts';
import { designForTags } from './flagpoles.ts';
import { coplanarPairs, separateCoplanar } from '../shopProps/coplanar.ts';
import type { PropTri } from '../shopProps/kit.ts';

test('designs: the Dutch flag is red over white over blue; Amsterdam red-black-red with three white saltires', () => {
  const nl = flagPatches('nl');
  assert.deepEqual(nl.map(p => p.hex), [FLAG_HEX.nlRed, FLAG_HEX.white, FLAG_HEX.nlBlue]);
  assert.ok(nl[0].c.every(([, t]) => t >= 2 / 3 - 1e-9), 'red on top');
  const ams = flagPatches('amsterdam');
  assert.equal(ams.filter(p => p.layer === 1 && p.hex === FLAG_HEX.white).length, 6, 'three saltires, two bars each');
  assert.equal(flagPatches('rainbow').length, 6);
  assert.equal(flagPatches('eu').filter(p => p.hex === FLAG_HEX.euGold).length, 24, 'twelve stars');
});

test('cloth: the hoist does not move, the fly ripples', () => {
  assert.ok(Math.abs(waveAt(0, 0.5, 3.2, FACADE_WAVE)) < 1e-12);
  assert.ok([0.1, 0.7, 1.3].some(t => Math.abs(waveAt(1, 0.5, t, FACADE_WAVE)) > 0.01));
});

test('facade flag: pole out of the wall, cloth hangs below it in the plane square to the wall, both faces', () => {
  for (const d of FLAG_DESIGNS) {
    const tris = facadeFlagTris(d, 0.3);
    assert.ok(tris.length < (d === 'leather' ? 360 : 260), `${d}: ${tris.length} tris`);
    for (const t of tris) for (const p of t.p) {
      assert.ok(p.every(Number.isFinite));
      assert.ok(p[1] >= -0.35 && p[1] <= 1.8, `${d}: y ${p[1]}`);
      assert.ok(p[2] >= -1.0 && p[2] <= 1.15, `${d}: z ${p[2]}`);
      assert.ok(Math.abs(p[0]) < 0.3, `${d}: x ${p[0]} (the ripple stays near the plane)`);
    }
    assert.ok(tris.some(t => t.n[0] > 0.9) && tris.some(t => t.n[0] < -0.9), 'seen from both pavements');
  }
  // Seeded: two bars' flags differ in ripple, one bar's is stable.
  assert.deepEqual(facadeFlagTris('rainbow', 0.2), facadeFlagTris('rainbow', 0.2));
  assert.notDeepEqual(facadeFlagTris('rainbow', 0.2), facadeFlagTris('rainbow', 0.7));
});

test('baked cloth winding faces its stated normal', () => {
  const tris = clothTris('nl', { top: [0, 0, 0], hoistDir: [0, 0, -1], flyDir: [1, 0, 0], normal: [0, 1, 0], hoistM: 1, flyM: 1.5 }, { ...FACADE_WAVE, amp: 0 });
  for (const t of tris) {
    const [a, b, c] = t.p, u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const fn = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    assert.ok(fn[0] * t.n[0] + fn[1] * t.n[1] + fn[2] * t.n[2] > 0);
  }
});

test('instanced arrays: cloth faces +y on the front and -y on the back; the mast is 1 m tall', () => {
  for (const d of FLAG_DESIGNS) {
    const a = clothArrays(d);
    assert.equal(a.positions.length, a.triangles * 9);
    assert.equal(a.st.length, a.triangles * 6);
    let front = 0, back = 0;
    for (let i = 0; i < a.positions.length; i += 9) {
      const P = (k: number) => [a.positions[i + 3 * k], a.positions[i + 3 * k + 1], a.positions[i + 3 * k + 2]];
      const [p0, p1, p2] = [P(0), P(1), P(2)], u = p1.map((x, k) => x - p0[k]), v = p2.map((x, k) => x - p0[k]);
      const ny = u[2] * v[0] - u[0] * v[2];
      if (ny > 1e-9) front++; else if (ny < -1e-9) back++;
    }
    assert.equal(front, back, `${d}: as many faces each way`);
  }
  const m = mastArrays();
  const zs = Array.from(m.positions).filter((_, i) => i % 3 === 2);
  assert.equal(Math.max(...zs), 1); assert.equal(Math.min(...zs), 0);
});

test('mast tags: only flags we can source', () => {
  assert.equal(designForTags({ 'flag:type': 'national' }), 'nl');
  assert.equal(designForTags({ 'flag:type': 'national', 'flag:name': 'Netherlands', 'flag:wikidata': 'Q46585' }), 'nl');
  assert.equal(designForTags({ 'flag:type': 'national', 'flag:name': 'Germany' }), null);
  assert.equal(designForTags({ 'flag:type': 'european' }), 'eu');
  assert.equal(designForTags({ 'flag:type': 'municipal' }), 'amsterdam');
  assert.equal(designForTags({ 'flag:type': 'municipal', 'flag:name': 'Diemen' }), null);
  assert.equal(designForTags({ 'flag:type': 'advertising' }), null);
  assert.equal(designForTags({}), null);
  assert.equal(designForTags({ 'flag:name': 'Pride flag' }), 'rainbow');
});

test('coplanar: a disc on a box front is found and moved out; a pair-free list is returned as is', () => {
  const quad = (z: number, hex: string, s = 1): PropTri[] => [
    { p: [[-s, z, 0], [s, z, 0], [s, z, 2 * s]], n: [0, 1, 0] as [number, number, number], hex },
    { p: [[-s, z, 0], [s, z, 2 * s], [-s, z, 2 * s]], n: [0, 1, 0] as [number, number, number], hex },
  ].map(t => ({ ...t, p: t.p.map(q => [q[0], q[1], q[2]]) as PropTri['p'] })).map(t => {
    // wind to face +y
    const [a, b, c] = t.p; const fn = (b[2] - a[2]) * (c[0] - a[0]) - (b[0] - a[0]) * (c[2] - a[2]);
    return fn < 0 ? { ...t, p: [a, c, b] as PropTri['p'] } : t;
  });
  const steel = quad(-1.07, '#dce2e8'), disc = quad(-1.07, '#3a5468', 0.2);
  const tris = [...steel, ...disc];
  assert.ok(coplanarPairs(tris).length > 0);
  const out = separateCoplanar(tris);
  assert.equal(coplanarPairs(out).length, 0);
  assert.ok(out.slice(2).every(t => t.p.every(p => p[1] > -1.07)), 'the later (the disc) moved toward the street');
  const apart = [...steel, ...quad(-1.0, '#3a5468', 0.2)];
  assert.equal(separateCoplanar(apart), apart);
});

// Named regression 06bc9b79 (David 12-11, Bilderdijkstraat's wassalon "Quality", pand NL.IMBAG.Pand.0363100012162475,
// rider at 4.87221, 52.36656 bearing -112): the washers' porthole discs sat on the steel fronts at -1.07 m and tore.
test('06bc9b79: no shop room has coplanar faces of different colours (44 of 146 archetypes had them)', async () => {
  const { RETAIL_TEMPLATES } = await import('../retailTemplates.ts');
  const { archetypeFor, interiorTris } = await import('../shopProps/archetypes/index.ts');
  const fs = await import('node:fs');
  const here = new URL('../shopProps/archetypes/', import.meta.url);
  const archs = new Set<string>(RETAIL_TEMPLATES.map(t => archetypeFor(t, '')));
  for (const f of ['recipes-1.ts', 'recipes-2.ts', 'recipes-3.ts', 'recipes-4.ts', 'theme.ts']) {
    const text = fs.readFileSync(new URL(f, here), 'utf8');
    for (const m of text.matchAll(/tpl === '([^']+)'/g)) archs.add(m[1]);
    for (const m of text.matchAll(/return '([^']+)';/g)) archs.add(m[1]);
  }
  const bad: string[] = [];
  for (const a of archs) for (let v = 0; v < 2; v++) if (coplanarPairs(interiorTris(a, 1.6, 0.1, 3.1, null, v)).length) bad.push(`${a} v${v}`);
  assert.deepEqual(bad, []);
  const g = globalThis as { __canalRecallRoomCoplanar?: boolean };
  g.__canalRecallRoomCoplanar = false;
  try { assert.ok(coplanarPairs(interiorTris('laundry', 1.6, 0.1, 3.1, null, 0)).length > 0, 'flag off: the washers tear as before'); }
  finally { delete g.__canalRecallRoomCoplanar; }
});

// Named regression 515fd246 (David 12-11, Bar Rio, Bilderdijkstraat, pand NL.IMBAG.Pand.0363100012161849): the queer
// bar's flag is a pole and a hanging cloth, the old board only with ?flagCloth=0.
test('515fd246: the queer bar flies a facade flag on a pole; flag off draws the old board', async () => {
  const { QUEER_BAR_PROPS, outsideProps } = await import('../shopProps/layout.ts');
  const on = outsideProps(QUEER_BAR_PROPS, [[0, 5]], 'NL.IMBAG.Pand.0363100012161849');
  assert.ok(on.length > 60, `${on.length} tris`);
  const zs = on.flatMap(t => t.p.map(p => p[2]));
  assert.ok(Math.min(...zs) > 3.4, `cloth clears the fascia: lowest ${Math.min(...zs).toFixed(2)} m`);
  const g = globalThis as { __canalRecallFlagCloth?: boolean };
  g.__canalRecallFlagCloth = false;
  try { assert.equal(outsideProps(QUEER_BAR_PROPS, [[0, 5]], 'NL.IMBAG.Pand.0363100012161849').length, 26); }
  finally { delete g.__canalRecallFlagCloth; }
});
