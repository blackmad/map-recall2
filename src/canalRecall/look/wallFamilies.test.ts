import { test } from 'node:test';
import assert from 'node:assert/strict';
import { exposureGain, familyDraw, labOf, measuredPandWall, resetWallPaletteFlag, stratumShares, sunlitDisplay, wallAreaAt, wallFamilyFor, wallFamilyOf, wallPaletteV4Enabled, wallPeriodOf, FALLBACK_GAIN, WALL_FAMILIES, type WallFamilyTable } from './wallFamilies.ts';
import TABLE from './wall-families.json' with { type: 'json' };

const T: WallFamilyTable = {
  v: 1, source: 'test',
  grid: { lng0: 4.8, lat0: 52.3, dLng: 0.01, dLat: 0.01, cells: { '8,7': 0 } },
  strata: { 'belt|pre1900': { 'red-brick': 0.5, 'light-paint': 0.5 }, '*|pre1900': { 'brown-brick': 1 } },
  swatches: { 'red-brick': ['#a0503a', '#b05a40'], 'light-paint': ['#e8e2d4'], 'brown-brick': ['#7a5040'] },
  pands: { '0363100012062052': ['#9a4a36', 'red-brick'] },
};

test('flag: v4 by default, ?palette=v3 or WALL_PALETTE=v3 restores the old chain', () => {
  assert.equal(wallPaletteV4Enabled('', null), true);
  assert.equal(wallPaletteV4Enabled('?ride=free&palette=v3', null), false);
  assert.equal(wallPaletteV4Enabled(null, 'v3'), false);
  assert.equal(wallPaletteV4Enabled('?palette=v4', 'v3'), true);
});

test('family classes: brick hues, paint, grey render', () => {
  assert.equal(wallFamilyOf([170, 80, 55]), 'red-brick');
  assert.equal(wallFamilyOf([115, 92, 78]), 'brown-brick');
  assert.equal(wallFamilyOf([60, 40, 32]), 'dark-brick');
  assert.equal(wallFamilyOf([200, 170, 120]), 'buff-brick');
  assert.equal(wallFamilyOf([232, 226, 212]), 'light-paint');
  assert.equal(wallFamilyOf([130, 132, 133]), 'grey-render');
  assert.equal(wallFamilyOf([35, 36, 38]), 'dark-paint');
});

test('exposure: a linear gain keeps hue and lifts lightness; a bad trim falls back', () => {
  const raw = [110, 60, 45], up = sunlitDisplay(raw, 1.6);
  assert.ok(labOf('#' + up.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')).L > labOf('#6e3c2d').L);
  assert.ok(Math.abs(labOf('#6e3c2d').h - labOf('#' + up.map(v => Math.round(v).toString(16).padStart(2, '0')).join('')).h) < 6);
  assert.equal(exposureGain(null), FALLBACK_GAIN);
  assert.equal(exposureGain([30, 30, 30]), FALLBACK_GAIN); // a dark "trim" would imply gain > bound
  assert.ok(Math.abs(exposureGain([180, 180, 180]) - 1.5) < 0.1);
});

test('strata: area grid, period from year or archetype, pooled shares outside an area', () => {
  assert.equal(wallAreaAt(4.885, 52.375, T), 'belt');
  assert.equal(wallAreaAt(4.95, 52.375, T), 'other');
  assert.equal(wallPeriodOf(1750, 'c19'), 'pre1900');
  assert.equal(wallPeriodOf(null, 'school'), '1900-1944');
  assert.deepEqual(stratumShares('other', 'pre1900', T), { 'brown-brick': 1 });
});

test('family draw: deterministic, shares respected, swatch from the family', () => {
  const at = [4.885, 52.375] as const;
  const a = familyDraw('NL.IMBAG.Pand.1', 1700, 'canal', at, T), b = familyDraw('NL.IMBAG.Pand.1', 1700, 'canal', at, T);
  assert.deepEqual(a, b);
  let red = 0, paint = 0;
  for (let i = 0; i < 2000; i++) { const d = familyDraw(`p${i}`, 1700, 'canal', at, T)!; if (d.family === 'red-brick') { red++; assert.ok(T.swatches['red-brick']!.includes(d.hex)); } else { paint++; assert.equal(d.painted, true); } }
  assert.ok(Math.abs(red / 2000 - 0.5) < 0.05 && red + paint === 2000);
  assert.equal(familyDraw('x', 1700, 'canal', [4.95, 52.375], T)!.family, 'brown-brick');
});

test('a measured pand wins over the draw; prefix optional', () => {
  assert.equal(measuredPandWall('NL.IMBAG.Pand.0363100012062052', T)!.hex, '#9a4a36');
  assert.equal(measuredPandWall('0363100012062052', T)!.source, 'measured');
  assert.equal(measuredPandWall('0363100099999999', T), null);
});

test('wallFamilyFor: pre-1945 archetypes only, off under v3', () => {
  resetWallPaletteFlag(true);
  assert.equal(wallFamilyFor('x', null, 1990, 'modern', [4.885, 52.375]), null);
  assert.equal(wallFamilyFor('x', null, 1700, 'canal', undefined), null);
  resetWallPaletteFlag(false);
  assert.equal(wallFamilyFor('x', null, 1700, 'canal', [4.885, 52.375]), null);
  resetWallPaletteFlag(undefined);
});

test('published table: every stratum sums to 1 over known families, swatches are hexes', () => {
  const t = TABLE as unknown as WallFamilyTable;
  for (const [k, s] of Object.entries(t.strata)) {
    const sum = Object.entries(s).reduce((acc, [f, v]) => { assert.ok((WALL_FAMILIES as readonly string[]).includes(f), `${k}: ${f}`); return acc + v!; }, 0);
    assert.ok(Math.abs(sum - 1) < 0.02, `${k} sums to ${sum}`);
  }
  for (const list of Object.values(t.swatches)) for (const h of list!) assert.match(h, /^#[0-9a-f]{6}$/);
});
