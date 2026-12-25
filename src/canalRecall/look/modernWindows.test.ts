// Lane C pass 2 (2026-12-11): the corrected post-1945 window set, `?modernWindows=1`.
import { frameColour } from './clearWindows.js';
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { MODERN_CORRECTED, MODERN_DARK_FRAME, MODERN_DARK_KEEP, MODERN_FRAME_READINGS, modernBlockSeed, modernFrameStyle, modernWindowsOn, MODERN_WINDOWS_DEFAULT } from './modernWindows.ts';
import { POSTWAR_PRESETS } from './postwarWindows.ts';
import READINGS from './modern-frame-readings.json' with { type: 'json' };
import { presetGeometry } from './c19Windows.ts';
import { MUNTIN, canvasWindows } from './windowTable.ts';
import { bayVariantOpenings } from '../facadeOpenings.ts';
// Pass 4: the three flags are on by default. `off` is bayLook evaluated with all three set to 0 (the earlier draw).
const g0 = globalThis as Record<string, unknown>;
g0.__canalRecallC19Windows = false; g0.__canalRecallModernWindows = false; g0.__canalRecallBrickTone = 0; g0.__canalRecallPostwarWindows = false;
const offUrl = '../bayLook.ts?off';
const off = await import(offUrl) as typeof import('../bayLook.ts');

const g = globalThis as { __canalRecallModernWindows?: boolean };

test('flag takes its named default (pass 4) and reads the URL; zero restores the earlier draw', () => {
  assert.equal(modernWindowsOn(''), MODERN_WINDOWS_DEFAULT);
  assert.equal(modernWindowsOn('?modernWindows=1'), true);
  assert.equal(modernWindowsOn('?modernWindows=0'), false);
});

test('off: every modern cell is the preset as listed, no frame hex, no sill', () => {
  for (const e of off.BAY_ENTRIES) if (e.archetype === 'modern') {
    const v = off.bayVariant(e);
    if (POSTWAR_PRESETS[e.style]) continue; // the post-war cells state their frame (postwarWindows.ts)
    assert.equal(v.frameHex, undefined); assert.equal(v.sill, undefined);
  }
});

test('on: same layer and modern cell count; only presets 0-3 change; picks unchanged', async () => {
  g.__canalRecallModernWindows = true;
  const onUrl = '../bayLook.ts?modernOn';
  const on = await import(onUrl) as typeof off;
  g.__canalRecallModernWindows = false;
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
    assert.equal(w.frame, v.frameTone === 'dark' ? MODERN_DARK_FRAME : frameColour(v));
  }
});

test('frame readings: evidence before the draw; a pand without one keeps the hash rule', () => {
  // Every reading carries a receipt and pands; only the five blocks read.
  assert.equal(READINGS.blocks.length, 5);
  for (const b of READINGS.blocks) { assert.ok(b.receipts.length && b.receipts.every(r => r.pano && r.captured)); assert.ok(b.pands.length); assert.ok(['white', 'grey-blue'].includes(b.tone)); }
  assert.equal(MODERN_FRAME_READINGS.get('r3674868'), 'white');
  assert.equal(MODERN_FRAME_READINGS.get('0363100012089681'), 'grey-blue');
  // A read pand ignores year and seed.
  for (let i = 0; i < 40; i++) for (const year of [1953, 1981, 2005, null]) {
    assert.equal(modernFrameStyle(1, year, `seed${i}`, 'r3674868'), 0);
    assert.equal(modernFrameStyle(3, year, `seed${i}`, 'NL.IMBAG.Pand.0363100012202171'), 2);
    assert.equal(modernFrameStyle(0, year, `seed${i}`, '0363100012089681'), 1);
    assert.equal(modernFrameStyle(2, year, `seed${i}`, '0363100012089681'), 3);
    assert.equal(modernFrameStyle(9, year, `seed${i}`, 'r3674868'), 9, 'other presets untouched');
  }
  // Without a reading: the same answer as with no id at all (the cb925aa105 rule).
  for (let i = 0; i < 200; i++) for (const style of [0, 1, 2, 3]) assert.equal(modernFrameStyle(style, 1981, `s${i}`, `0363100099${i}`), modernFrameStyle(style, 1981, `s${i}`));
});

test('pass 4c: no shared cell changes an opening count (no pair, no wide ground window); the painter keeps both layouts', () => {
  for (const [i, v] of Object.entries(MODERN_CORRECTED)) {
    assert.equal(v.pair, undefined, `${i} no pair`);
    assert.equal(v.groundWide, undefined, `${i} no wide ground`);
    for (const kind of ['upper', 'ground', 'groundDoor'] as const) {
      const was = canvasWindows({ archetype: 'modern', kind, ...off.BAY_STYLES.modern[Number(i)] }).windows.length;
      assert.equal(canvasWindows({ archetype: 'modern', kind, ...v }).windows.length, was, `${i} ${kind} openings as before`);
    }
  }
  const v = { ...MODERN_CORRECTED[0], pair: 'wide-narrow' as const, groundWide: true };
  const [a, b] = canvasWindows({ archetype: 'modern', kind: 'upper', ...v }).windows, glass = a.w + b.w;
  const open = bayVariantOpenings({ archetype: 'modern', kind: 'upper', ...v });
  assert.ok(Math.abs(a.w / glass - 0.62) < 1e-9 && a.muntin === MUNTIN.transom && b.muntin === MUNTIN.none, 'pair');
  assert.deepEqual(open.upper.widths!.map(w => Math.round(w * 520)), [Math.round(a.w), Math.round(b.w)]);
  const ground = canvasWindows({ archetype: 'modern', kind: 'ground', ...v }).windows;
  assert.ok(ground.length === 1 && Math.abs(ground[0].w / 520 - 0.8) < 1e-9 && ground[0].muntin === MUNTIN.ribbon, 'wide ground');
});
