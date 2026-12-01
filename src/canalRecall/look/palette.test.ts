// node --import tsx --test src/canalRecall/look/*.test.ts
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BUILDING_LOOKS, CITY_ROOF, FLAT_ROOF_GREYS, LOOK_VARIANTS, PERIOD_FROM, PERIOD_PRIORS, PERIODS, PHOTO_WALL_CELL_MEAN, ROOF_TONES, foliageDisplayHex, GROUND_TONES, hexToRgb, periodForYear, rgbToHsl, roofTone, cityTint, cityWallTint, BRICK_CELL_MEAN, GLASS_TINT_CELL_H, GLASS_TINT_CELL_MEAN, GLASS_TINT_CELL_W, cityMeasuredGlassTint, glassTintCellValue, isGlassColour, isJoineryColour, glassSlotTint, STOCK_GLASS_L, GLASS_MAX_CHROMA, cityMeasuredStoneTint, cityStoneTint, isMeasuredTint, STONE_CELL_MEAN } from './palette.ts';
import { PARITY_TOLERANCE, faceNormal, lumaSpread, meanLuma } from './lookParityMath.ts';

test('one era scheme: 1860 / 1915 / 1945, a boundary belongs to the period it opens', () => {
  assert.deepEqual([PERIOD_FROM.c19, PERIOD_FROM.school, PERIOD_FROM.modern], [1860, 1915, 1945]);
  assert.deepEqual([1859, 1860, 1914, 1915, 1944, 1945, 2020].map(periodForYear), ['canal', 'c19', 'c19', 'school', 'school', 'modern', 'modern']);
  assert.equal(new Set(PERIODS.map(p => PERIOD_PRIORS[p].wall)).size, PERIODS.length, 'each period paints its own colour');
});

test('roof tones: one table, photo is the city table, tone picks within range', () => {
  assert.deepEqual(CITY_ROOF.tile, ROOF_TONES.photo.tile);
  assert.equal(CITY_ROOF.flat, FLAT_ROOF_GREYS);
  assert.equal(roofTone('photo', 'tile', 0), ROOF_TONES.photo.tile[0]);
  assert.equal(roofTone('photo', 'tile', 1), ROOF_TONES.photo.tile.at(-1));
  assert.equal(roofTone('photo', 'slate', 0.5), ROOF_TONES.photo.slate[1]);
});

test('photo is the one look and a complete parameter set', () => {
  assert.deepEqual([...BUILDING_LOOKS], ['photo']);
  for (const look of BUILDING_LOOKS) {
    const v = LOOK_VARIANTS[look];
    assert.ok(Number.isFinite(v.litWallGain), look);
  }
  assert.ok(Math.abs(LOOK_VARIANTS.photo.litWallGain * PHOTO_WALL_CELL_MEAN - 255) < 1e-9, 'lit photo walls show their tint');
});

test('parity maths: magenta clear is excluded, spread is relative to the mean', () => {
  const size = 4, px = new Uint8Array(size * size * 4);
  for (let i = 0; i < size * size; i++) px.set(i < 4 ? [255, 0, 255, 255] : [100, 100, 100, 255], i * 4);
  assert.equal(meanLuma(px, size, 0), 100);
  assert.deepEqual(faceNormal('south'), [0, -1, 0]);
  const r = { hex: '#808080', rig: {}, walls: { 'a/south': 100, 'b/south': 105, 'c/south': 95 } };
  const s = lumaSpread(r, ['a', 'b', 'c'], 'south');
  assert.ok(Math.abs(s.spread - 0.1) < 1e-9);
  assert.ok(PARITY_TOLERANCE > 0 && PARITY_TOLERANCE < 0.2);
});

test('mood: foliage turns from olive toward green, purple leaves and bark keep their colour', () => {
  const tilia = rgbToHsl(hexToRgb('#789655')), shown = rgbToHsl(hexToRgb(foliageDisplayHex('#789655')));
  assert.ok(shown[0] > tilia[0] + 6 && shown[1] > tilia[1], 'greener and a little richer');
  assert.ok(Math.abs(shown[2] - tilia[2]) < 0.01, 'same lightness');
  assert.equal(foliageDisplayHex('#694653'), '#694653', 'prunus nigra stays purple');
  assert.equal(foliageDisplayHex('#665741'), '#665741', 'bark is not foliage');
});

test('mood: own-ground water is no longer teal-black, pavers are lighter than wet concrete', () => {
  assert.ok(rgbToHsl(hexToRgb(GROUND_TONES.water))[2] > 0.3, 'water lightness');
  const luma = ([r, g, b]: readonly number[]) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
  assert.ok(luma(GROUND_TONES.land.base) > 150 && luma(GROUND_TONES.paving.base) > luma(GROUND_TONES.land.base));
});

test('measured walls bypass the brick clamp: cell mean x tint lands on the authored lightness', () => {
  const L = (hex: string) => rgbToHsl(hexToRgb(hex))[2];
  const afterCell = (hex: string) => { const [r, g, b] = hexToRgb(hex).map(v => Math.round(v * BRICK_CELL_MEAN)); return L('#' + [r, g, b].map(v => v.toString(16).padStart(2, '0')).join('')); };
  for (const hex of ['#3a2a28', '#8a3e2e', '#d8d2c4', '#6a6a70']) {
    // Unmeasured: byte-identical to the clamped mapping, with or without the (absent) source.
    assert.equal(cityTint('brick', hex), cityWallTint(hex));
    assert.equal(cityTint('brick', hex, null), cityWallTint(hex));
    assert.equal(cityTint('accent', hex, undefined), cityWallTint(hex));
    const measured = cityTint('brick', hex, 'measured');
    assert.ok(Math.abs(afterCell(measured) - L(hex)) <= 0.02, `${hex}: ${measured} -> ${afterCell(measured)} vs ${L(hex)}`);
  }
  // The clamp would have lifted the dark wall to L 0.3 and tanned the pale one; measured does neither.
  assert.ok(L(cityWallTint('#3a2a28')) >= 0.3 - 1e-9 && afterCell(cityTint('brick', '#3a2a28', 'measured')) < 0.25);
  assert.ok(L(cityWallTint('#d8d2c4')) <= 0.6 + 1e-9 && afterCell(cityTint('brick', '#d8d2c4', 'measured')) > 0.75);
  // Only brick/accent (and glass, painted stone and the flat roof, their own tests) are touched; every other slot ignores the source.
  for (const slot of ['stucco', 'frame', 'door', 'paint'] as const) assert.equal(cityTint(slot, '#8a7656', 'measured'), cityTint(slot, '#8a7656'), slot);
  // pitched roofs (roof.pitchedHex, issue #73): the orthophoto colour as is on its cell
  for (const slot of ['roofTile', 'slate'] as const) assert.equal(cityTint(slot, '#8A7656', 'measured'), '#8a7656', slot);
  // Below L 0.18 the floor holds.
  assert.ok(afterCell(cityTint('brick', '#0a0808', 'measured')) >= 0.17);
});

test('measured glass draws as measured (2026-12-01): the stock pane in grey x tint lands on the measured colour; unmeasured glass stays white-tinted', () => {
  // The pane cell: the stock pane's gradient and streak at full strength (head 255 with the streak, sill ~103).
  let lo = 255, hi = 0;
  for (let y = 0; y < GLASS_TINT_CELL_H; y++) for (let x = 0; x < GLASS_TINT_CELL_W; x++) { const v = glassTintCellValue(x, y); lo = Math.min(lo, v); hi = Math.max(hi, v); }
  assert.equal(hi, 255);
  assert.ok(lo > 95 && lo < 110, String(lo));
  assert.ok(GLASS_TINT_CELL_MEAN > 150 && GLASS_TINT_CELL_MEAN < 165, String(GLASS_TINT_CELL_MEAN));
  assert.ok(glassTintCellValue(8, 4) > glassTintCellValue(28, 4), 'the sky streak crosses the upper pane');
  // The stock pane's contrast: head over sill luma of #8aa1b0 / #3c474e.
  assert.ok(Math.abs(glassTintCellValue(28, 0) / glassTintCellValue(28, GLASS_TINT_CELL_H - 1) - 157.19 / 69.17) < 0.03);
  const onCell = (hex: string) => hexToRgb(hex).map(v => Math.round(v * GLASS_TINT_CELL_MEAN / 255)) as [number, number, number];
  // Dark (Waagdragerhof, Apollohal) and grey-blue reflective (Houthavenkade 26) glass, the hexes lane C sampled.
  for (const hex of ['#1e262c', '#2a3a42', '#3a4650', '#46545c', '#6c7f8a', '#8e9ea4']) {
    assert.equal(cityTint('glass', hex), '#ffffff', 'unmeasured glass: unchanged');
    assert.equal(cityTint('glass', hex, null), '#ffffff');
    const tint = cityMeasuredGlassTint(hex), [h, s, l] = rgbToHsl(hexToRgb(hex)), [dh, ds, dl] = rgbToHsl(onCell(tint));
    assert.equal(cityTint('glass', hex, 'measured'), tint);
    // No floor since 2026-12-01: the measured lightness holds (the palest, #8e9ea4 at 0.60, is scaled down to the
    // cell's reach, within 0.025).
    assert.ok(Math.abs(dl - l) <= 0.025, `${hex} L ${dl} vs ${l}`);
    // The measured hue and saturation hold.
    assert.ok(Math.min(Math.abs(dh - h), 360 - Math.abs(dh - h)) <= 4, `${hex} hue ${dh} vs ${h}`);
    assert.ok(Math.abs(ds - s) <= 0.04, `${hex} sat ${ds} vs ${s}`);
  }
  // Inside the cell's reach, cell x tint lands on the authored hex, dark or not.
  for (const hex of ['#6c7f8a', '#1e2022', '#3a4650']) onCell(cityMeasuredGlassTint(hex)).forEach((v, i) => assert.ok(Math.abs(v - hexToRgb(hex)[i]) <= 1.5, `${hex} channel ${i}: ${v}`));
  // Dark and reflective glass still draw different panes.
  assert.notEqual(cityTint('glass', '#1e262c', 'measured'), cityTint('glass', '#8e9ea4', 'measured'));
});

test('authored kit glass draws its colour when it reads as glass or is a door/joinery colour; pale low-chroma colours and inferred glass keep the stock pane', () => {
  // The face kit's dark glass and the kits' grey glass are drawn as authored.
  for (const hex of ['#2a3a42', '#2a2a2a', '#3b4249', '#2e302d', '#4b5a6b']) {
    assert.ok(isGlassColour(hex) && !isJoineryColour(hex), hex);
    assert.deepEqual(glassSlotTint('glass', hex, undefined, false), { tint: hex, source: 'measured' });
  }
  // Door leaf and joinery colours on a glass slot (chroma > 0.04: Van Baerlestraat iittala #c05a28, Pearle #7a5a38)
  // draw their own colour, unchanged, light or dark.
  for (const hex of ['#5a2a22', '#c05a28', '#7a5a38', '#6a3a22', '#2f5a3a', '#b02a2a']) {
    assert.ok(isJoineryColour(hex) && !isGlassColour(hex), hex);
    assert.deepEqual(glassSlotTint('glass', hex, undefined, false), { tint: hex, source: 'measured' });
  }
  // Pale low-chroma colours (a shopfront white, a light grey) keep the stock pane.
  for (const hex of ['#ece9e0', '#8e9ea4', '#e6e4dc']) {
    assert.ok(!isGlassColour(hex) && !isJoineryColour(hex), hex);
    assert.deepEqual(glassSlotTint('glass', hex, undefined, false), { tint: hex, source: undefined });
  }
  assert.ok(STOCK_GLASS_L === 0.40 && GLASS_MAX_CHROMA === 0.04);
  // Measured glass is untouched (no cap: pale reflective or warm lit glass keeps its own).
  assert.deepEqual(glassSlotTint('glass', '#8e9ea4', 'measured', false), { tint: '#8e9ea4', source: 'measured' });
  assert.deepEqual(glassSlotTint('glass', '#e0b070', 'measured', true), { tint: '#e0b070', source: 'measured' });
  // Inferred (found by name; builder tags keep the inferred source) and non-glass slots are unchanged.
  assert.deepEqual(glassSlotTint('glass', '#2a3a42', undefined, true), { tint: '#2a3a42', source: undefined });
  assert.deepEqual(glassSlotTint('brick', '#2a3a42', undefined, false), { tint: '#2a3a42', source: undefined });
});


test('measured stone (painted white stucco dressings) keeps its paint: cell mean x tint lands on it, capped at white; unmeasured stone is untouched', () => {
  for (const hex of ['#eae7dc', '#c5c8b1', '#8a7656']) {
    const t = cityMeasuredStoneTint(hex), back = hexToRgb(t).map(v => Math.round(v * STONE_CELL_MEAN)), want = hexToRgb(hex);
    for (const k of [0, 1, 2]) assert.ok(back[k] <= want[k] + 1 && (hexToRgb(t)[k] === 255 || Math.abs(back[k] - want[k]) <= 1), `${hex} channel ${k}: ${back[k]} vs ${want[k]}`);
    assert.equal(cityTint('stone', hex, 'measured'), t);
    assert.equal(cityTint('stone', hex), cityStoneTint(hex), 'unmeasured: the sandstone mix');
  }
  assert.ok(isMeasuredTint('stone', 'measured') && !isMeasuredTint('stone', null));
});

test('a measured flat roof (roof-facts colour) is kept by the city tint; unmeasured flat roofs keep their prior', () => {
  assert.ok(isMeasuredTint('bitumen', 'measured') && !isMeasuredTint('bitumen', null));
  for (const hex of ['#87898d', '#56585e', '#d9d9d3']) assert.equal(cityTint('bitumen', hex, 'measured'), hex);
  assert.ok(FLAT_ROOF_GREYS.includes(cityTint('bitumen', '#6a6c6c')), 'unmeasured: one of the flat-roof priors');
});
