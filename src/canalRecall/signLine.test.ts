import test from 'node:test';
import assert from 'node:assert/strict';
import { frontSignLine, paintedSignLine, signLineTris } from './signLine.ts';
import { retailFrontTris, FRONT } from './retailFront.ts';
import { PHOTO_FRONTS, awningBays, photoFrontInput } from './shopPhotoFronts.ts';
import { BESTSELLER_PALETTES } from './bestsellerPalette.ts';
import { isPickedColour, businessColour } from './shopfronts.ts';

const E = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1 };
const ID = 'NL.IMBAG.Pand.0363100012159268';
/** The foot and top of the board: the slab standing out from the wall between the glass and the storey line. */
const boardZ = (tris: ReadonlyArray<{ p: [number, number, number][] }>) => {
  const z = tris.filter(t => t.p.every(q => Math.abs(q[1] - FRONT.fasciaOutM) < 1e-6)).flatMap(t => t.p.map(q => q[2]));
  return [Math.min(...z), Math.max(...z)].map(v => +v.toFixed(3));
};

test('the shop windows beside a front carry its board: same foot, same top, at any ground storey', () => {
  for (const groundM of [2.6, 3.2, 3.65, 4.4, 5.5]) {
    const beside = signLineTris({ template: 'hema', seed: ID, word: 'X' }, E, 9, 12, 0, groundM, 0, groundM, undefined, ID);
    const line = frontSignLine(0, groundM), z = boardZ(beside);
    assert.deepEqual(z, [+line.foot.toFixed(3), +line.top.toFixed(3)], `storey ${groundM}`);
    const front = retailFrontTris({ template: 'books', seed: ID, word: 'BOEKEN' }, E, 0, 8, 0, groundM);
    assert.ok(boardZ(front)[1] >= z[1] - 1e-3, 'the front\'s own board reaches that line');
  }
});

test('the painted band under it is covered, to a centimetre', () => {
  for (const groundM of [2.6, 3.65, 5.5]) {
    const painted = paintedSignLine(0, groundM), z = signLineTris({ template: 'hema', seed: ID, word: 'X' }, E, 0, 3, 0, groundM, 0, groundM, undefined, ID).flatMap(t => t.p.map(q => q[2]));
    assert.ok(Math.min(...z) <= painted.foot + 0.0101 && Math.max(...z) >= painted.top - 0.0101, `storey ${groundM}`);
  }
});

test('De Clercqstraat 46: black lettered awnings from the photo, one per window, never a picked colour', () => {
  const photo = PHOTO_FRONTS[ID], input = photoFrontInput(photo, 'bestseller');
  const tris = retailFrontTris({ template: 'bestseller', seed: ID, word: 'BESTSELLER', letters: 1, ...input }, E, 0, 12.6, 0, 3.65);
  const hex = new Set(tris.map(t => t.hex));
  assert.ok(hex.has(input.photoAwning!.hex) && !hex.has('#6e2028'));
  assert.equal(awningBays(0, 12.6, 3).length, 3);
  assert.equal(awningBays(0, 5.5, 3).length, 1);
  assert.deepEqual(photoFrontInput(photo, 'coffeeBar'), {}, 'another trade on the pand keeps its own look');
  for (const p of BESTSELLER_PALETTES) assert.ok(!('awning' in p), p.name);
});

test('a colour picked by the name is told from one the business states', () => {
  assert.ok(isPickedColour(businessColour('Dubble')));
  assert.ok(!isPickedColour(businessColour('Dubble', '#00A0E2')));
});
