import test from 'node:test';
import assert from 'node:assert/strict';
import { WINDOW_INSET_CM_DEFAULT, windowInsetCm, windowInsetGlsl, windowInsetMix, windowSdfGlsl } from './windowSdf.ts';
import { WINDOW_TABLE_WIDTH, lookWindowLayers, windowTableData } from './windowTable.ts';
import { ExtraSink, type WallFrame } from '../facadeExtraCore.ts';

test('windowInset: 15 cm unasked, off at 0, held to sane depths', () => {
  assert.equal(windowInsetCm(''), WINDOW_INSET_CM_DEFAULT);
  assert.equal(windowInsetCm('?windowInset=0'), 0);
  assert.equal(windowInsetCm('?windowInset=20'), 20);
  assert.equal(windowInsetCm('?windowInset=900'), 60);
  assert.equal(windowInsetCm('?windowInset=x'), WINDOW_INSET_CM_DEFAULT);
});

test('windowInset off: no shift in the analytic windows and nothing in main', () => {
  assert.equal(windowInsetGlsl(0), '');
  assert.ok(!windowSdfGlsl(false, true, 0).includes('insetPerM'));
  assert.ok(windowSdfGlsl(false, true, 15).includes('insetPerM'));
});

test('the window table carries every painted front door and the painted windows beside it, inside the cell', () => {
  const rows = lookWindowLayers('photo'), { data } = windowTableData('photo');
  const doors = rows.filter(r => r.door);
  assert.ok(doors.length > 10, `${doors.length} door cells`);
  for (const r of doors) {
    const at = (texel: number) => [...data.slice((r.layer * WINDOW_TABLE_WIDTH + texel) * 4, (r.layer * WINDOW_TABLE_WIDTH + texel) * 4 + 4)];
    for (const rect of [at(13), ...(r.beside ?? []).map((_, i) => at(14 + i))]) {
      assert.ok(rect[0] >= 0 && rect[0] < rect[1] && rect[1] <= 1, `layer ${r.layer} x ${rect}`);
      assert.ok(rect[2] >= 0 && rect[2] < rect[3] && rect[3] <= 1, `layer ${r.layer} y ${rect}`);
    }
    if (r.beside) assert.equal(r.windows.length, 0, 'an analytic window is set back by the analytic code');
  }
  // Windows and header share the row: the inset share never leaves 0..1.
  for (const r of rows) assert.ok(data[r.layer * WINDOW_TABLE_WIDTH * 4 + 3] > 0 && data[r.layer * WINDOW_TABLE_WIDTH * 4 + 3] <= 1);
});

test("a railing's sides reach from its front to the wall, take no room and go with a railing taken out", () => {
  const f = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 5 } as WallFrame, s = new ExtraSink(100);
  const rail = () => { s.strip(f, 1, 2, 0.34, 3.8, 3.9, '#222222', 0.04); s.railSides(f, 1, 2, 0.34, 3, 3.9, '#222222'); };
  rail();
  assert.equal(s.tris.length, 4, 'only the front counts');
  assert.equal(s.room(), 96);
  const [tris, boxes, contact] = [s.tris.length, s.boxes, s.contactMark()];
  rail();
  s.rollback(tris, boxes, contact);
  s.drawSides();
  assert.equal(s.tris.length, 4 + 24, 'the sides of the railing that stayed, once');
  const sides = s.tris.slice(4), ys = sides.flatMap(t => t.p.map(p => p[1])), xs = new Set(sides.flatMap(t => t.p.map(p => p[0])));
  assert.equal(Math.min(...ys), -0.34);
  assert.ok(Math.abs(Math.max(...ys)) < 1e-9);
  assert.deepEqual([...xs].sort(), [1, 2]);
});

test('the phone test holds the very uniform the materials use, also when a second bundle carries this file', async () => {
  const switches = (globalThis as { __canalPhoneTestSwitches?: Record<string, unknown> }).__canalPhoneTestSwitches;
  assert.equal(switches?.inset, windowInsetMix);
  const again = await import(`./windowSdf.ts?${'second-bundle'}`) as typeof import('./windowSdf.ts');
  assert.equal(again.windowInsetMix, windowInsetMix);
  assert.equal(switches?.inset, windowInsetMix);
});
