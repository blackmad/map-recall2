// Lane retail-r3-20261129: the dark-glass salon (retailIndependents.ts INDIE_R3_LOOKS), the per-pand board measured on
// panoramas (retailShopBoard.ts, measure-board.ts), the template blade bounded to the fascia cap (retailFront.ts
// templateBladeBand). Each switch off is byte-identical to before (retailR3.ts).
//   node --import tsx --test src/canalRecall/retailR3.test.ts
// Lane r25-c-shop-looks-20261129: these pin rounds 2 and 3, which round 4 (`?retailIndie3`) shadows for the salon;
// retailIndie3.test.ts covers round 4 on.
(globalThis as { __canalRecallRetailIndie3?: boolean }).__canalRecallRetailIndie3 = false;
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { HB_MARK, SALON3, SHOP_BOARD, TPL_BLADE } from './retailR3.js';
import { SALON3_ACCEPTED, SALON3_LETTER_M, indieDrawn } from './retailIndependents.js';
import { TEMPLATE_LOOKS } from './retailTemplates.js';
import { FRONT, TEMPLATE_BLADE, retailFrontTris, templateBladeBand } from './retailFront.js';
import { BOARD_GATE, agreeBoards, boardLetters, drawnBoard, readBoard, shopBoardOf } from './retailShopBoard.js';
import { oklab, type Lab } from './retailPuiPaint.js';
import { ORIGIN, meshBuildingFor, type Feature } from './threeBuildingFeatures.js';

type G = Record<string, boolean | undefined>;
const g = globalThis as unknown as G;
const withFlag = <T>(name: string, on: boolean, f: () => T): T => { g[name] = on; try { return f(); } finally { delete g[name]; } };
const real = <T>(f: () => T): T => withFlag('__canalRecallRetailReal', true, f);
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const box = (x: number, y: number, w: number, d: number): number[][] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => [ORIGIN.lng + a / KX, ORIGIN.lat + b / KY]);
const shop = (id: string, extra: Record<string, unknown>): Feature => ({ type: 'Feature', properties: { id: `NL.IMBAG.Pand.${id}`, height: 14, minHeight: 0, shopKind: 'shopWindow', ...extra }, geometry: { type: 'Polygon', coordinates: [box(0, 0, 7, 12)] } } as unknown as Feature);
const E = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };

test('flags: on by default, URL beats env', () => {
  for (const f of [SALON3, SHOP_BOARD, TPL_BLADE, HB_MARK]) { assert.equal(f.enabled(null, null), true); assert.equal(f.enabled('', '0'), false); }
  assert.equal(SALON3.enabled('?salon3=0', '1'), false);
  assert.equal(SHOP_BOARD.enabled('?a=1&shopBoard=0', '1'), false);
  assert.equal(TPL_BLADE.enabled('?tplBlade=1', '0'), true);
});

// Round 2's salon (light frame, frosted glass name) lost 1-3: &Brows (Javastraat), Veranda (Van Woustraat 0363100012236504),
// De Japanse Headspa, Massage Ying Ying (Ferdinand Bolstraat 0363100012163399).
test('salon (held after its blind): dark frame and head band, small light name on it, a dim room; off: undrawn', () => {
  real(() => {
    withFlag('__canalRecallSalon3', true, () => {
      const l = TEMPLATE_LOOKS.beautySalon;
      assert.equal(l.board, 'frame'); assert.equal(l.lit, false); assert.equal(l.glassWord, undefined); assert.equal(l.letterM, SALON3_LETTER_M);
      assert.ok(parseInt(l.frame!.slice(1, 3), 16) < 0x40, `dark frame ${l.frame}`);
      assert.ok(parseInt(l.letters.slice(1, 3), 16) > 0xd0, `light letters ${l.letters}`);
      assert.equal(indieDrawn('beautySalon'), SALON3_ACCEPTED);
      // The lettering only while accepted (held, the template draws round n's look, with no face).
      if (!SALON3_ACCEPTED) return;
      const tris = retailFrontTris({ template: 'beautySalon', seed: 'veranda', word: 'VERANDA', letters: 99, goods: 300, goods2: 400, faces: 500 }, E, 0.3, 6.3, 0, 3.4);
      const letters = tris.filter(t => (t.layer ?? 0) >= 500);
      assert.ok(letters.length > 0, 'the name is lettered');
      for (const t of letters) { const z = t.p.map(p => p[2]); assert.ok(Math.max(...z) - Math.min(...z) <= SALON3_LETTER_M + 1e-6); }
    });
    withFlag('__canalRecallSalon3', false, () => assert.equal(indieDrawn('beautySalon'), false));
  });
});

test('salon off is byte-identical to round 2 (pand 0363100012236504, Veranda)', () => {
  const f = shop('0363100012236504', { shopTemplate: ['beautySalon', ORIGIN.lng + 3.5 / KX, ORIGIN.lat, 'VERANDA'] });
  const off = withFlag('__canalRecallSalon3', false, () => JSON.stringify(meshBuildingFor(f, 'photo')));
  const plain = withFlag('__canalRecallSalon3', false, () => JSON.stringify(meshBuildingFor(shop('0363100012236504', {}), 'photo')));
  assert.equal(off, plain);
});

// Round 2's report: a template's blade (a brown cafe's red board) rose to top + 0.4 m, into the first-floor window frames.
test('template blade: bracket on the fascia cap, board under it; off is the old band', () => {
  for (const top of [2.68, 3.08, 3.48, 4.48]) {
    const [z0, z1] = templateBladeBand(top, true);
    assert.ok(z1 + TEMPLATE_BLADE.bracketM <= top + FRONT.capM + 1e-9, `${top}: bracket ${z1}`);
    assert.ok(Math.abs(z1 - z0 - TEMPLATE_BLADE.boardM) < 1e-9);
    assert.deepEqual(templateBladeBand(top, false), [top - 0.2, top + 0.35]);
  }
  real(() => {
    const draw = (on: boolean) => withFlag('__canalRecallTplBlade', on, () => retailFrontTris({ template: 'brownBar', seed: 'hendrix', word: 'HENDRIX' }, E, 0.3, 6.3, 0, 3.4));
    const zmax = (on: boolean) => Math.max(...draw(on).flatMap(t => t.p.map(p => p[2])));
    const top = 3.4 - FRONT.fasciaGapM;
    assert.ok(zmax(true) <= top + FRONT.capM + 1e-9, `on: ${zmax(true)}`);
    assert.ok(Math.abs(zmax(false) - (top + 0.4)) < 1e-9, `off: ${zmax(false)}`);
  });
});

// Round 2's judges: Gotu Lobi's (0363100012165846) and Kenneth's (0363100012166647) boards are red, Clean Center's
// (0363100012155856) cream; the template drew dark, dark and blue.
const lab = (hex: string): Lab => oklab(parseInt(hex.slice(1, 3), 16), parseInt(hex.slice(3, 5), 16), parseInt(hex.slice(5, 7), 16));
function band(rowsTop: Array<[string, number, string?]>, width = 80): { rows: Lab[][]; z: number[] } {
  // [colour, share of the row in it, the rest's colour] per row, from 4.7 m down at 20 px/m.
  const rows = rowsTop.map(([c, share, rest]) => Array.from({ length: width }, (_, i) => lab(i < share * width ? c : rest ?? c)));
  return { rows, z: rows.map((_, j) => 4.7 - (j + 0.5) / 20) };
}
test('readBoard: a red lettered board over a white render band reads red; a dark band (glass) and an unlettered wall read nothing', () => {
  const wall = Array.from({ length: 200 }, () => lab('#6b3f33'));
  const rows: Array<[string, number, string?]> = [
    ...Array(6).fill(['#5a5a58', 1]),
    ...Array(3).fill(['#6a1820', 0.95, '#d4b060']),
    ...Array(8).fill(['#6a1820', 0.4, '#d4b060']), // the letter rows
    ...Array(3).fill(['#6a1820', 0.95, '#d4b060']),
    ...Array(12).fill(['#b8b6b0', 0.92, '#303030']), // a lettered white render band under it
    ...Array(16).fill(['#2a2a2c', 0.9, '#505050']),
  ];
  const b = band(rows), r = readBoard(b.rows, b.z, wall);
  assert.ok(!('none' in r), JSON.stringify(r));
  if (!('none' in r)) { assert.ok(Math.abs(r.board[0] - lab('#6a1820')[0]) < 0.03); assert.ok(r.z1 - r.z0 >= 0.6, `${r.z0}-${r.z1}`); }
  const dark = band([...Array(20).fill(['#2a2a2c', 0.85, '#606060'])]);
  assert.ok('none' in readBoard(dark.rows, dark.z, wall), 'dark glass');
  const brick = band([...Array(20).fill(['#6b3f33', 0.85, '#e0e0e0'])]);
  assert.ok('none' in readBoard(brick.rows, brick.z, wall), 'letters on the wall itself');
  const plain = band([...Array(20).fill(['#2756a0', 1])]);
  assert.ok('none' in readBoard(plain.rows, plain.z, wall), 'no lettering');
});

test('agreement, drawn colour and letters', () => {
  assert.equal(agreeBoards([{ board: lab('#6a1820'), ink: null }]), null, 'one panorama is not enough');
  assert.equal(agreeBoards([{ board: lab('#6a1820'), ink: null }, { board: lab('#2756a0'), ink: null }]), null, 'disagree');
  assert.equal(agreeBoards([{ board: lab('#6a1820'), ink: null }, { board: lab('#2756a0'), ink: null }, { board: lab('#6e1a22'), ink: lab('#e0c070') }])?.agree, 2);
  assert.ok(BOARD_GATE.agreeDE < 0.15);
  // A white board in shade (Happy Snack's, 0363100012159164, reads #ccb297) draws near-white; its letters dark.
  const clean = drawnBoard(lab('#a9a79d'));
  assert.ok(parseInt(clean.slice(1, 3), 16) > 0xd8, clean);
  assert.equal(boardLetters(clean, null, '#ffffff'), '#1d1d1b', 'the laundry template letters (white) do not contrast');
  assert.equal(boardLetters('#5d2726', null, '#d9b56a'), '#d9b56a', 'gold on red keeps the template ink');
  assert.deepEqual(shopBoardOf('#5d2726/#d9b56a'), { fascia: '#5d2726', letters: '#d9b56a' });
  assert.equal(shopBoardOf('red'), undefined);
});

test('board: drawn over the template board only with shopBoard on; off and absent are byte-identical (pand 0363100012165846)', () => {
  const stamp = { shopTemplate: ['jeweller', ORIGIN.lng + 3.5 / KX, ORIGIN.lat, 'GOTU LOBI'] };
  const withBoard = shop('0363100012165846', { ...stamp, shopBoard: '#5d2726/#d9b56a' }), without = shop('0363100012165846', stamp);
  real(() => {
    const on = withFlag('__canalRecallShopBoard', true, () => meshBuildingFor(withBoard, 'photo'));
    if (!on?.retailFront) return; // jeweller not drawn under this build's flags
    assert.ok(on.retailFront.board, 'board stamped');
    const off = withFlag('__canalRecallShopBoard', false, () => JSON.stringify(meshBuildingFor(withBoard, 'photo')));
    assert.equal(off, JSON.stringify(meshBuildingFor(without, 'photo')));
    const tris = retailFrontTris({ template: 'jeweller', seed: 's', word: 'GOTU LOBI', board: { fascia: '#5d2726', letters: '#d9b56a' } }, E, 0.3, 6.3, 0, 3.4);
    assert.ok(tris.some(t => t.hex === '#5d2726'), 'the board in its measured colour');
    const plainTris = JSON.stringify(retailFrontTris({ template: 'jeweller', seed: 's', word: 'GOTU LOBI' }, E, 0.3, 6.3, 0, 3.4));
    assert.ok(!plainTris.includes('#5d2726'));
  });
});
