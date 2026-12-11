// Lane C pass 2 (2026-12-11): the corrected post-1945 window set, `?modernWindows=1`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODERN_CORRECTED, MODERN_DARK_FRAME, MODERN_DARK_KEEP, modernBlockSeed, modernFrameStyle, modernWindowsOn } from './modernWindows.ts';
import { presetGeometry } from './c19Windows.ts';
import { canvasWindows } from './windowTable.ts';
import * as off from '../bayLook.ts';

const g = globalThis as { __canalRecallModernWindows?: boolean };

test('flag defaults off and reads the URL', () => {
  assert.equal(modernWindowsOn(''), false);
  assert.equal(modernWindowsOn('?modernWindows=1'), true);
  assert.equal(modernWindowsOn('?modernWindows=0'), false);
});

test('off: every modern cell is the preset as listed, no frame hex, no sill', () => {
  for (const e of off.BAY_ENTRIES) if (e.archetype === 'modern') {
    const v = off.bayVariant(e);
    assert.equal(v.frameHex, undefined); assert.equal(v.sill, undefined);
  }
});

test('on: same layer and modern cell count; only presets 0-3 change; picks unchanged', async () => {
  g.__canalRecallModernWindows = true;
  const onUrl = '../bayLook.ts?modernOn';
  const on = await import(onUrl) as typeof off;
  delete g.__canalRecallModernWindows;
  assert.equal(on.BAY_LAYER_COUNT, off.BAY_LAYER_COUNT);
  const n = (m: typeof off) => m.BAY_ENTRIES.filter(e => e.archetype === 'modern').length;
  assert.equal(n(on), n(off));
  for (const e of on.BAY_ENTRIES) {
    const a = on.bayVariant(e), b = off.bayVariant(off.BAY_ENTRIES[e.layer]);
    if (e.archetype === 'modern' && MODERN_CORRECTED[e.style]) assert.equal(a.sill, 'board', `layer ${e.layer}`);
    else assert.deepEqual(a, b, `layer ${e.layer}`);
  }
  // Picks: 1995 on, a spec'd pand and a light-frame pick are unchanged; a generic pre-1995 dark-frame pick takes its
  // light twin except about MODERN_DARK_KEEP of blocks.
  let dark = 0, kept = 0;
  for (let i = 0; i < 400; i++) for (const year of [1955, 1968, 1984, 1999]) {
    const id = `0363100012${String(100000 + i)}`, at = [4.80 + i * 0.003, 52.36] as const, facts = { footprintM2: 400, buildingType: 'apartments', at };
    const a = on.bayLookFor(id, year, 14, 'photo', 'quiet', undefined, undefined, null, facts, undefined, at, id).style;
    const b = off.bayLookFor(id, year, 14, 'photo', 'quiet', undefined, undefined, null, facts, undefined, at, id).style;
    const s1 = on.bayLookFor(id, year, 14, 'photo', 'quiet', undefined, undefined, null, facts, { pale: false }, at, id).style;
    assert.equal(s1, off.bayLookFor(id, year, 14, 'photo', 'quiet', undefined, undefined, null, facts, { pale: false }, at, id).style, 'spec keeps its pick');
    assert.equal(on.bayLookFor(id, year, 14, 'photo', 'quiet', undefined, undefined, null, facts, undefined, at, null).style, b, 'a row or design member (no pand id) keeps its pick');
    if (year >= 1995 || (b !== 1 && b !== 3)) { assert.equal(a, b, `${id} ${year}`); continue; }
    dark++; if (a === b) kept++; else assert.equal(a, b - 1);
  }
  assert.ok(dark > 100 && Math.abs(kept / dark - MODERN_DARK_KEEP) < 0.08, `kept ${kept} of ${dark}`);
});

test('modernFrameStyle: light twins, 1995 on unchanged, one answer per block seed', () => {
  assert.equal(modernFrameStyle(0, 1980, 'x'), 0);
  assert.equal(modernFrameStyle(2, 1980, 'x'), 2);
  assert.equal(modernFrameStyle(9, 1980, 'x'), 9);
  for (let i = 0; i < 50; i++) { assert.equal(modernFrameStyle(1, 2001, `s${i}`), 1); assert.equal(modernFrameStyle(3, null, `s${i}`), 3); }
  // Every pand of a block (same year, height and 150 m cell) gets the same frame.
  const seeds = [[4.86777, 52.36463], [4.86779, 52.36464], [4.86781, 52.36462]].map(p => modernBlockSeed('id', 1981, 15.4, p as [number, number]));
  assert.equal(new Set(seeds).size, 1);
  assert.equal(modernBlockSeed('id', 1981, 15, null), 'id');
});

test('corrected presets: the photographed size, lights, frame and sill; trait signature kept', () => {
  for (const [i, v] of Object.entries(MODERN_CORRECTED)) {
    const was = off.BAY_STYLES.modern[Number(i)], geo = presetGeometry(v);
    assert.ok(geo.occupancy >= 0.43 && geo.occupancy <= 0.55, `${i} occupancy ${geo.occupancy}`);
    assert.ok(geo.heightShare >= 0.54 && geo.heightShare <= 0.67, `${i} height ${geo.heightShare}`);
    assert.ok(geo.panes >= 2 && geo.panes <= 3, `${i} lights`);
    assert.ok(geo.frameCm >= 9 && geo.frameCm <= 13, `${i} frame`);
    assert.equal(v.sill, 'board');
    assert.equal(v.frameTone === 'dark', was.frameTone === 'dark', `${i} dark`);
    assert.equal(v.wallMaterial, was.wallMaterial, `${i} wall`);
    // The shader's window table reads the same frame colour and inset the painter uses.
    const w = canvasWindows({ archetype: 'modern', kind: 'upper', ...v }).windows[0];
    assert.equal(w.inset, v.frameCm);
    assert.equal(w.frame, v.frameTone === 'dark' ? MODERN_DARK_FRAME : '#f1ede2');
  }
});
