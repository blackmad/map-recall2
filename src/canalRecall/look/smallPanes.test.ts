// Small-paned windows on generated fronts (`?smallPanes`). node --import tsx --test <this file>
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { createCanvas } from '@napi-rs/canvas';
import { PANE_WORDS, paneCellsOf, highPanesOf, smallPanesOn, splitHigh, statedPanes, type HighPanes, type PaneCells } from './smallPanes.js';

const g = globalThis as { __canalRecallSmallPanes?: boolean; document?: unknown };
g.__canalRecallSmallPanes = false;
const offUrl = '../bayLook.ts?panesOff', onUrl = '../bayLook.ts?panesOn';
const off = await import(offUrl) as typeof import('../bayLook.js');
g.__canalRecallSmallPanes = true;
const on = await import(onUrl) as typeof import('../bayLook.js');
delete g.__canalRecallSmallPanes;
const { bayTextures, releaseBayTextures } = await import('../bayTextures.js');
const { MUNTIN, canvasWindows } = await import('./windowTable.js');

const CANAL_BELT: [number, number] = [4.8865, 52.37], WEST: [number, number] = [4.86, 52.37];
type Mod = typeof on;
const look = (m: Mod, id: string, year: number, at: [number, number], windows?: { kind?: string; head?: string; cells?: PaneCells; high?: HighPanes }) =>
  m.bayLookFor(id, year, 14, 'photo', 'quiet', undefined, undefined, null, undefined, undefined, at, null, null, !!windows, windows);
const ids = Array.from({ length: 6000 }, (_, i) => `03631000121${String(i).padStart(5, '0')}`);
const small = (l: ReturnType<typeof look>) => (l.variant.sash ?? 'six-over-six') === 'six-over-six';
/** Among the brick fronts: a painted one draws the smooth cells, which have one window only. */
const share = (m: Mod, year: number, at: [number, number]) => { const brick = ids.map(id => look(m, id, year, at)).filter(l => !l.painted); return brick.filter(small).length / brick.length; };

test('flag: on by default, the URL and the global', () => {
  assert.equal(smallPanesOn(''), true);
  assert.equal(smallPanesOn('?smallPanes=0'), false);
});

test('unread fronts: fewer small panes before 1860, none in 1860-1914', () => {
  assert.equal(share(on, 1890, CANAL_BELT), 0);
  assert.ok(share(on, 1750, CANAL_BELT) < share(off, 1750, CANAL_BELT));
  assert.ok(share(on, 1750, CANAL_BELT) > 0.2);
});

test('a front whose photo was read shows the panes the photo shows', () => {
  for (const id of ids.slice(0, 200)) {
    if ([1750, 1890].some(year => look(on, id, year, year === 1750 ? CANAL_BELT : WEST).painted || look(on, id, year, CANAL_BELT).painted)) continue;
    assert.ok(small(look(on, id, 1890, WEST, { kind: 'six-pane' })), 'small, 1890');
    assert.ok(!small(look(on, id, 1890, CANAL_BELT, { kind: 't-window' })), 'large, 1890');
    assert.ok(small(look(on, id, 1750, CANAL_BELT, { kind: 'sash-small-panes' })), 'small, 1750');
    assert.ok(!small(look(on, id, 1750, CANAL_BELT, { kind: 'casement-toplight' })), 'large, 1750');
  }
  assert.equal(statedPanes('small-over-one'), null);
});

test('the layer count stays: canal presets 3 and 4 share one door cell with the same pixels', () => {
  assert.equal(on.BAY_LAYER_COUNT, off.BAY_LAYER_COUNT);
  assert.equal(on.BAY_LAYER_COUNT, 191);
  assert.equal(on.bayLayer('canal', 3, 'groundDoor'), on.bayLayer('canal', 4, 'groundDoor'));
  const previous = g.document;
  g.document = { createElement: () => createCanvas(1, 1) };
  try {
    const pixels = (style: number) => { const t = bayTextures({ archetype: 'canal', kind: 'groundDoor', ...on.bayPreset('canal', style) }, createCanvas(1, 1) as never, 'photo'); return [t.colour, t.mask].map(c => Buffer.from(c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data).toString('base64')); };
    assert.deepEqual(pixels(3), pixels(4));
  } finally { releaseBayTextures(); if (previous === undefined) delete g.document; else g.document = previous; }
});

test('the painted cell and the near shader draw the same grid on the same window', () => {
  const l = ids.map(id => look(on, id, 1890, CANAL_BELT, { kind: 'six-pane' })).find(l => !l.painted)!, entry = on.BAY_ENTRIES[l.layers.upper];
  assert.equal(entry.smallPanes, true);
  assert.equal(on.bayVariant(entry).sash, l.variant.sash);
  assert.ok(canvasWindows(on.bayVariant(entry)).windows.every(w => w.muntin === MUNTIN.sixOverSix));
});

test('counted panes: two across is never drawn as six-over-six', () => {
  assert.deepEqual([[1, 2], [1, 3], [2, 2], [2, 3], [2, 4], [3, 3], [4, 3], [3, 4], [4, 5]].map(([a, r]) => paneCellsOf(a, r)), ['large', 'large', 'four', 'six', 'six', 'nine', 'nine', 'small', 'small']);
  const sash: Record<PaneCells, string> = { large: 'transom', four: 'paired-transom', six: 'six-panes', nine: 'nine-panes', small: 'six-over-six' };
  for (const id of ids.slice(0, 120)) for (const cells of Object.keys(sash) as PaneCells[]) {
    const l = look(on, id, 1750, CANAL_BELT, { kind: PANE_WORDS[cells], cells });
    if (l.painted) continue;
    const entry = on.BAY_ENTRIES[l.layers.upper], v = on.bayVariant(entry);
    if (cells !== 'large') assert.equal(l.variant.sash ?? 'six-over-six', sash[cells], cells);
    assert.equal(v.sash, l.variant.sash);
    assert.equal(v.kind, 'upper');
    const codes = new Set(canvasWindows(v).windows.map(w => w.muntin));
    if (cells === 'six') assert.deepEqual([...codes], [MUNTIN.sixPanes]);
    if (cells === 'nine') assert.deepEqual([...codes], [MUNTIN.ninePanes]);
  }
});

test('the doors that gave up their slots look the same as the ones they share', () => {
  const previous = g.document;
  g.document = { createElement: () => createCanvas(1, 1) };
  try {
    for (const [kept, freed] of [[11, 17], [12, 18]]) {
      assert.equal(on.bayLayer('canal', kept, 'groundDoor'), on.bayLayer('canal', freed, 'groundDoor'));
      const pixels = (style: number) => { const t = bayTextures({ archetype: 'canal', kind: 'groundDoor', ...on.bayPreset('canal', style) }, createCanvas(1, 1) as never, 'photo'); return [t.colour, t.mask].map(c => Buffer.from(c.getContext('2d')!.getImageData(0, 0, c.width, c.height).data).toString('base64')); };
      assert.deepEqual(pixels(kept), pixels(freed));
      const door = (style: number) => canvasWindows({ archetype: 'canal', kind: 'groundDoor', ...on.bayPreset('canal', style) } as never).windows;
      assert.deepEqual(door(kept), door(freed));
    }
  } finally { releaseBayTextures(); if (previous === undefined) delete g.document; else g.document = previous; }
});

test('higher floors with fewer panes: the wall is cut at that storey and keeps its size', () => {
  assert.deepEqual(highPanesOf('nine1'), { cells: 'nine', from: 1 });
  assert.equal(highPanesOf('many1'), undefined);
  const wall = { kind: 'upper', layer: 5, v1: 3, z0: 4, z1: 13 };
  assert.deepEqual(splitHigh(wall, 5, { layer: 7, from: 1 }, 3), [{ ...wall, v1: 1, z1: 7 }, { ...wall, v0: 1, z0: 7, layer: 7 }]);
  assert.deepEqual(splitHigh(wall, 5, { layer: 7, from: 9 }, 3).map(q => [q.z0, q.z1, q.layer]), [[4, 10, 5], [10, 13, 7]]);
  assert.deepEqual(splitHigh(wall, 5, { layer: 7, from: 3 }, 3), [wall]);
  assert.deepEqual(splitHigh({ ...wall, kind: 'ground' }, 5, { layer: 7, from: 1 }, 3).length, 1);
  assert.deepEqual(splitHigh({ ...wall, v0: 1 }, 5, { layer: 7, from: 1 }, 3).map(q => q.layer), [7]);
  for (const id of ids.slice(0, 200)) for (const cells of ['small', 'six'] as const) {
    const l = look(on, id, 1750, CANAL_BELT, { kind: PANE_WORDS[cells], cells, high: { cells: cells === 'small' ? 'nine' : 'four', from: 1 } });
    if (l.painted) continue;
    const row = (layer: number) => canvasWindows(on.bayVariant(on.BAY_ENTRIES[layer])).windows.map(w => [w.x, w.y, w.w, w.h]);
    assert.deepEqual(row(l.layers.high!.layer), row(l.layers.upper), 'the same openings on every floor');
  }
});
