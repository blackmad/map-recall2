import test from 'node:test';
import assert from 'node:assert/strict';
import { bandSteps, type BandWall } from './bandSteps.ts';
import { ExtraSink, extraUsage, buildingWallExtras, EXTRA_BUDGET, type ExtraContext } from '../../src/canalRecall/facadeExtras.ts';

const house = (i: number, bands: BandWall['bands'], over: Partial<BandWall> = {}): BandWall => ({ pand: `p${i}`, run: 'r', x0: i * 6, y0: 0, x1: i * 6 + 6, y1: 0, nx: 0, ny: -1, top: 12, bands, ...over });
const slab = (...zs: number[]) => ({ 'floor-slab-edges': zs });

test('a band on one house of a terrace is a step at both its party walls (Edmond Halleylaan, IJburg)', () => {
  const r = bandSteps([house(0, {}), house(1, slab(3.4)), house(2, {})]);
  assert.equal(r.pairs, 2);
  assert.equal(r.steps.length, 2);
  assert.equal(bandSteps([house(0, slab(3.4)), house(1, slab(3.52))]).steps.length, 1, 'a line that steps 12 cm');
});
test('a good terrace passes: one line, one line over a lower neighbour, a corner, the next terrace', () => {
  assert.equal(bandSteps([house(0, slab(3.4, 6.4)), house(1, slab(3.4, 6.41))]).steps.length, 0);
  assert.equal(bandSteps([house(0, slab(3.4, 6.4, 9.4)), house(1, slab(3.4, 6.4), { top: 9 })]).steps.length, 0, 'the taller house alone has the top band');
  assert.equal(bandSteps([house(0, slab(3.4)), house(1, {}, { nx: 1, ny: 0 })]).pairs, 0);
  assert.equal(bandSteps([house(0, slab(3.4)), house(1, {}, { run: 'other' })]).pairs, 0);
  assert.equal(bandSteps([house(0, slab(3.4), { pand: 'p1:0' }), house(1, slab(6.9), { pand: 'p1:1' })]).pairs, 0, 'two pieces of one building');
});

const wall = (id: string, style: ExtraContext['style'], over: Partial<ExtraContext>): ExtraContext => ({ id, style, period: style, wallKey: id, f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 6 }, base: 0, top: 12.6,
  layout: { bays: 3, bayWidthM: 2, groundM: 3.2, storeys: 3, storeyM: 3, doorBays: [0] }, wallHex: '#b0563c', accentHex: '#ffffff', groundLevel: true, ...over } as ExtraContext);
const zsOf = (id: string, walls: ExtraContext[]): number[] => {
  const out: number[] = [], prev = extraUsage.built;
  try { extraUsage.built = (k, _g, tris) => { if (k === id) out.push(...tris.map(t => +Math.min(t.p[0][2], t.p[1][2], t.p[2][2]).toFixed(2))); }; buildingWallExtras(walls, new ExtraSink(EXTRA_BUDGET.building)); }
  finally { extraUsage.built = prev; }
  return [...new Set(out)].sort((a, b) => a - b);
};
for (const [id, style] of [['floor-slab-edges', 'modern'], ['ribbon-bands', 'school']] as const) test(`${id}: a terrace has them on every house at one height, or on none`, () => {
  let drew = 0;
  for (let i = 0; i < 40; i++) {
    const bandRun = { seed: `run:t${i}`, groundM: 3.4, storeyM: 3.05 };
    const a = zsOf(id, [wall(`a${i}`, style, { bandRun })]);
    // The neighbour rounds to one storey fewer under the same wall top.
    const b = zsOf(id, [wall(`b${i}`, style, { bandRun, layout: { bays: 2, bayWidthM: 3, groundM: 3.6, storeys: 2, storeyM: 4.5, doorBays: [1] } } as Partial<ExtraContext>)]);
    assert.deepEqual(a, b, `run ${i}`);
    if (a.length) drew++;
  }
  assert.ok(drew > 0 && drew < 40, `${drew} of 40 terraces drew them`);
});
test('a house in no terrace may not have a slab band of its own; a terrace may end its bands at one (Edmond Halleylaan 0363100012066012)', () => {
  const solo = { run: '' };
  assert.equal(bandSteps([house(0, {}, solo), house(1, slab(3.75, 7.73), solo), house(2, {})]).steps.length, 2);
  assert.equal(bandSteps([house(0, slab(3.4)), house(1, {}, solo)]).steps.length, 0, 'the terrace ends');
  assert.equal(bandSteps([house(0, { 'string-courses': [3.4] }, solo), house(1, {}, solo)]).steps.length, 0, "a canal house's own cornice");
  const ids = Array.from({ length: 60 }, (_, i) => `solo${i}`);
  assert.ok(ids.some(id => zsOf('floor-slab-edges', [wall(id, 'modern', {})]).length), 'a detached house still rolls them');
  assert.ok(ids.every(id => !zsOf('floor-slab-edges', [wall(id, 'modern', { loneInRow: true })]).length));
  assert.ok(zsOf('floor-slab-edges', [wall('solo0', 'modern', { loneInRow: true, registerForce: ['floor-slab-edges'] })]).length, 'a stated band draws');
});
