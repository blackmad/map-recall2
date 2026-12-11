// Lane C pass 2 (2026-12-11): the corrected post-1945 window set, `?modernWindows=1`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODERN_CORRECTED, MODERN_DARK_FRAME, modernWindowsOn } from './modernWindows.ts';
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
  for (let i = 0; i < 300; i++) for (const year of [1955, 1968, 1984, 1999]) {
    const id = `0363100012${String(100000 + i)}`;
    assert.equal(on.bayLookFor(id, year, 14, 'photo', 'quiet').style, off.bayLookFor(id, year, 14, 'photo', 'quiet').style, `${id} ${year}`);
  }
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
