// Vertical ornaments stop at the shop board (shopVerticals.ts, lane facade-fits-20261212, feedback triage 2026-12-12b
// cluster E). Named regressions: note 62d018c1 (Overtoom, Grillroom Fame; the school-style row 0363100012236271 beside it
// draws 'brick-fins' on its 4.05 m shopfront wall, 0.32 m proud, from 30 cm under the first floor line) and note a775e12d
// (Damstraat / Prinsengracht, MADAME BLUE, pand 0363100012172574, school style: brick piers down into the fascia).
// Run: node --import tsx --test src/canalRecall/buildingRecipe/shopVerticals.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { ExtraSink, EXTRA_BUDGET, wallExtras, type ExtraContext } from '../facadeExtras.ts';
import { shopBoardCapTop } from '../shopCornice.ts';
import { SHOP_VERTICALS, shopPilasterEnabled, shopVerticalFloor } from '../shopVerticals.ts';

const g = globalThis as { __canalRecallShopPilaster?: boolean };
const SCHOOL_OPENINGS = {
  upper: { axes: [0.25, 0.75], width: 0.355, sill: 0.2168, head: 0.7768, arch: false },
  ground: { axes: [0.25, 0.75], width: 0.355, sill: 0.3132, head: 0.8338, arch: false },
  doorWindow: { axes: [0.66], width: 0.3269, sill: 0.2529, head: 0.7412 },
  door: { axis: 0.25, width: 0.3846, bottom: 0.0706, top: 0.7647, fanlight: false },
};
/** The two notes' walls as the extras pass sees them (scripts/feedback/facade-fits-census.ts --pands, DUMP=1). */
const GRILLROOM = (over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: 'NL.IMBAG.Pand.0363100012236271', style: 'school', wallKey: '-29342,-13309', f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 4.05 }, base: 0, top: 5.54,
  layout: { bays: 1, bayWidthM: 4.0459, gridStartM: 0, groundM: 2.969, storeys: 1, storeyM: 2.571, doorBays: [0] }, openings: SCHOOL_OPENINGS,
  wallHex: '#a07d63', accentHex: '#ffffff', groundLevel: true, streetSide: true, shopfront: true, ...over,
} as ExtraContext);
const MADAME_BLUE = (over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: 'NL.IMBAG.Pand.0363100012172574', style: 'school', wallKey: '-11709,4755', f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 16.52 }, base: 0, top: 16.73,
  layout: { bays: 4, bayWidthM: 4.129, gridStartM: 0, groundM: 2.793, storeys: 5, storeyM: 2.761, doorBays: [1] }, openings: SCHOOL_OPENINGS,
  wallHex: '#a07d63', accentHex: '#ffffff', groundLevel: true, streetSide: true, shopfront: true, ...over,
} as ExtraContext);

function draw(c: ExtraContext, id: string, on: boolean | undefined) {
  if (on === undefined) delete g.__canalRecallShopPilaster; else g.__canalRecallShopPilaster = on;
  try {
    const s = new ExtraSink(EXTRA_BUDGET.building);
    wallExtras({ ...c, registerForce: [id], onlyExtras: [id] }, s);
    return s.tris;
  } finally { delete g.__canalRecallShopPilaster; }
}
const lowZ = (tris: { p: number[][] }[]) => Math.min(...tris.flatMap(t => t.p.map(p => p[2])));
const key = (tris: { p: number[][]; hex: string }[]) => JSON.stringify(tris.map(t => [t.p, t.hex]));

test('flag: on by default; ?shopPilaster=0 / SHOP_PILASTER=0 turn it off', () => {
  assert.equal(shopPilasterEnabled(null, null), true);
  assert.equal(shopPilasterEnabled('?world=live&shopPilaster=0', null), false);
  assert.equal(shopPilasterEnabled(null, '0'), false);
  assert.equal(shopPilasterEnabled('?shopPilaster=1', '0'), true);
  assert.equal(shopVerticalFloor('corner-pilasters', true, 3, true), 3);
  assert.equal(shopVerticalFloor('corner-pilasters', false, 3, true), null, 'a house wall keeps its pilasters');
  assert.equal(shopVerticalFloor('window-sills', true, 3, true), null, 'only the vertical parts');
  assert.equal(shopVerticalFloor('corner-pilasters', true, 3, false), null, 'off');
});

for (const [note, wall, ids] of [['62d018c1 grillroom (0363100012236271)', GRILLROOM, ['brick-fins']], ['a775e12d MADAME BLUE (0363100012172574)', MADAME_BLUE, ['brick-fins']],
  ['a775e12d as a c19 front (corner pilasters on every pier)', (o: Partial<ExtraContext> = {}) => MADAME_BLUE({ style: 'c19', period: 'c19', ...o }), ['corner-pilasters']]] as const) {
  test(`${note}: ${ids.join(', ')} stop at the shop board's cap; off and a house wall draw as before`, () => {
    const c = wall(), cap = shopBoardCapTop(c.base, c.layout.groundM);
    for (const id of ids) {
      const off = draw(c, id, false), on = draw(c, id, undefined);
      assert.ok(off.length > 0, `${id} drew`);
      assert.ok(lowZ(off) < cap - 0.1, `off: ${id} comes down to ${lowZ(off).toFixed(2)} m, into the board (cap ${cap.toFixed(2)} m)`);
      assert.ok(on.length > 0, `on: ${id} still drew`);
      assert.ok(Math.abs(lowZ(on) - cap) < 1e-6, `on: ${id} starts at the cap (${lowZ(on).toFixed(3)} vs ${cap.toFixed(3)})`);
      // Over the cap the part is unchanged: every vertex above it is one the off draw has too.
      const offTop = new Set(off.flatMap(t => t.p.filter(p => p[2] > cap + 1e-6).map(p => p.map(v => v.toFixed(4)).join())));
      for (const p of on.flatMap(t => t.p).filter(p => p[2] > cap + 1e-6)) assert.ok(offTop.has(p.map(v => v.toFixed(4)).join()), 'the part above the board is as before');
      const house = wall({ shopfront: false });
      assert.equal(key(draw(house, id, true)), key(draw(house, id, false)), `a house wall's ${id} is byte-identical either way`);
    }
  });
}

test('quoins (pale-masonry-accents) on a shopfront wall stop at the cap', () => {
  // The quoins draw from a recipe (trim.quoins): a run end's stack starts 0.25 m over the pavement.
  const c = MADAME_BLUE({ style: 'c19', period: 'c19', runStart: true, runEnd: true, recipe: { trim: { quoins: 1 } } as never });
  const off = draw(c, 'pale-masonry-accents', false), on = draw(c, 'pale-masonry-accents', true), cap = shopBoardCapTop(0, c.layout.groundM);
  assert.ok(off.length > on.length && on.length > 0, 'the quoin stack under the cap is left out, the rest drawn');
  assert.ok(lowZ(off) < cap, 'off: quoins run down through the shop');
  assert.ok(lowZ(on) >= cap - 1e-6, 'on: none under the cap');
});

test('SHOP_VERTICALS names the upper facade\'s vertical parts only', () => {
  assert.deepEqual([...SHOP_VERTICALS].sort(), ['brick-fins', 'corner-pilasters', 'pale-masonry-accents', 'vertical-fins']);
});
