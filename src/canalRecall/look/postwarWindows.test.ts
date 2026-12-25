// Windows of generated housing built 1945-1984 (look/postwarWindows.ts), `?postwarWindows=1`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { officeFront } from '../industrial/officeFronts.ts';
import fs from 'node:fs';
import { POSTWAR_PRESETS, WIDE_NARROW_SHARE, postwarColumns, postwarStoreys, postwarWindowFor, postwarWindowsOn, unpainted } from './postwarWindows.ts';
import { MUNTIN, canvasWindows } from './windowTable.ts';
import { BAY_PX, STOREY_PX } from '../bayTextures.ts';

const g = globalThis as { __canalRecallPostwarWindows?: boolean };
g.__canalRecallPostwarWindows = true;
const onUrl = '../bayLook.ts?postwarOn', offUrl = '../bayLook.ts?postwarOff';
const on = await import(onUrl) as typeof import('../bayLook.ts');
g.__canalRecallPostwarWindows = false;
const off = await import(offUrl) as typeof on;
delete g.__canalRecallPostwarWindows;

const facts = (i: number) => ({ footprintM2: 400, buildingType: 'apartments', at: [4.8 + i * 0.003, 52.36] as const });
// Ids no real pand has: an office or a front read off its photo keeps its own windows.
const look = (m: typeof on, i: number, year: number, spec?: { pale?: boolean }, described = false, id = `0363100099${100000 + i}`) => {
  const f = facts(i);
  return m.bayLookFor(id, year, 14, 'photo', 'quiet', undefined, undefined, null, f, spec, f.at, id, null, described);
};

// A front that keeps its pick never wears a repainted cell: it takes that cell's smooth twin.
const twin = unpainted;

test('the flag reads the page query and is on by default', () => {
  assert.equal(postwarWindowsOn('?postwarWindows=0'), false);
  assert.equal(postwarWindowsOn('?postwarWindows=1'), true);
  assert.equal(postwarWindowsOn(''), true);
});

test('no layer is added and only presets 4 and 5 are repainted', () => {
  assert.equal(on.BAY_LAYER_COUNT, off.BAY_LAYER_COUNT);
  for (let style = 0; style < off.BAY_STYLES.modern.length; style++)
    if (!POSTWAR_PRESETS[style]) assert.deepEqual(on.bayPreset('modern', style), off.bayPreset('modern', style), `preset ${style}`);
});

test('housing of 1945-2004 takes the post-war cells; other years, and described fronts, keep their pick', () => {
  let wide = 0, n = 0, lateN = 0;
  for (let i = 0; i < 400; i++) {
    for (const year of [1950, 1984]) {
      const a = look(on, i, year), b = look(off, i, year);
      if (b.style > 1 && b.style !== 8 || a.modern?.use !== 'housing') continue;
      n++; if (a.style === 4) wide++;
      assert.ok(a.style === 4 || a.style === 5, `${year} drew preset ${a.style}`);
      assert.ok(a.postwarGrid);
      assert.equal(a.wallHex, b.wallHex, 'the wall colour is not this rule\'s');
    }
    const late = look(on, i, 1995); if (late.postwarGrid) { lateN++; assert.ok(late.postwarGrid.pitchM >= 2.1 && late.postwarGrid.pitchM <= 2.85); }
    for (const year of [1938, 2010]) { const a = look(on, i, year); assert.equal(a.style, twin(look(off, i, year).style)); assert.equal(a.postwarGrid, undefined); }
    const d = look(on, i, 1955, undefined, true); assert.equal(d.style, twin(look(off, i, 1955, undefined, true).style)); assert.equal(d.postwarGrid, undefined);
    assert.equal(look(on, i, 1955, { pale: false }).postwarGrid, undefined);
  }
  assert.ok(lateN > 300, `${lateN} of 400 houses of 1995`);
  assert.ok(n > 300 && Math.abs(wide / n - WIDE_NARROW_SHARE) < 0.08, `${wide} of ${n}`);
});

test('an office read off its photo keeps its own windows', () => {
  const id = '0363100012100079'; // industrial/office-fronts.json
  assert.ok(officeFront(id));
  assert.equal(look(on, 0, 1955, undefined, false, id).postwarGrid, undefined);
  assert.ok(look(on, 0, 1955).postwarGrid || look(off, 0, 1955).style > 1);
});

test('one block, one window', () => {
  assert.deepEqual(postwarWindowFor(0, 1955, 'a'), postwarWindowFor(1, 1955, 'a'));
  assert.deepEqual(postwarWindowFor(2, 1955, 'a'), postwarWindowFor(0, 1955, 'a'), 'a painted house has its brick neighbour\'s window');
  assert.equal(postwarWindowFor(9, 1955, 'a'), null, 'a banded front keeps its cell');
  assert.equal(postwarWindowFor(0, null, 'a'), null);
});

test('a window is wider than it is high, as measured', () => {
  const { fronts } = JSON.parse(fs.readFileSync(new URL('../../../scripts/postwar-fronts/windows.json', import.meta.url), 'utf8')) as { fronts: { stratum: string; main: [number, number] }[] };
  const flats = fronts.filter(f => f.stratum.startsWith('flat')).map(f => f.main), mid = (k: 0 | 1) => flats.map(m => m[k]).sort((a, b) => a - b)[flats.length >> 1];
  const v = { archetype: 'modern', kind: 'upper', ...POSTWAR_PRESETS[4] } as const, { windows } = canvasWindows(v);
  const pitch = 3, storey = 3.15, wM = windows[0].w / BAY_PX * pitch * 2, hM = windows[0].h / STOREY_PX * storey;
  assert.ok(Math.abs(wM - mid(0)) < 0.25, `${wM} m wide, photos ${mid(0)}`);
  assert.ok(Math.abs(hM - mid(1)) < 0.2, `${hM} m high, photos ${mid(1)}`);
  assert.deepEqual(windows.map(w => w.muntin), [MUNTIN.narrowWide, MUNTIN.wideNarrow], 'the pair is mirrored');
});

test('columns and storeys', () => {
  assert.equal(postwarColumns(16, 3.05), 5);
  assert.equal(postwarColumns(5.4, 2.85), 2);
  assert.equal(postwarColumns(1.5, 2.85), 1);
  // Straightened fronts 28, 8, 76, 116 and 141: register height, storeys counted on the photo.
  for (const [h, n] of [[9.78, 3], [13.9, 4], [17.2, 5], [8.04, 2], [5.91, 2]]) assert.equal(postwarStoreys(h), n, `${h} m`);
});
