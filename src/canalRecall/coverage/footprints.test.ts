import assert from 'node:assert/strict';
import test from 'node:test';
import {
  RENDER_MODES,
  RENDER_MODE_BY_CODE,
  emptyRenderModeCounts,
  lngLatToTile,
  resolveRenderMode,
  shortPandId,
  summarizeRenderModes,
  tilesInLngLatBox,
  unmerc,
} from './footprints';

test('render mode codes are contiguous 0..N-1', () => {
  RENDER_MODES.forEach((m, i) => {
    assert.equal(m.code, i);
    assert.equal(RENDER_MODE_BY_CODE[i].id, m.id);
  });
});

test('resolveRenderMode respects precedence and lumps HouseSpec + monument register', () => {
  assert.equal(resolveRenderMode('bespoke', { hasHouseSpec: true, hasMonumentRegister: true }), 'bespoke');
  assert.equal(resolveRenderMode('chunk', { hasHouseSpec: true }), 'chunk');
  assert.equal(resolveRenderMode('landmarkKit', { hasMonumentRegister: true }), 'landmarkKit');
  assert.equal(resolveRenderMode('generic', { hasHouseSpec: true }), 'described');
  assert.equal(resolveRenderMode(undefined, { hasMonumentRegister: true }), 'described');
  assert.equal(resolveRenderMode('generic', {}), 'generic');
  assert.equal(resolveRenderMode(undefined, {}), 'generic');
});

test('summarizeRenderModes counts default-on modelled, described, and generic fallback', () => {
  const counts = emptyRenderModeCounts();
  counts.bespoke = 10;
  counts.chunk = 20;
  counts.buildingType = 50;
  counts.landmarkKit = 5;
  counts.described = 15;
  counts.houseRecipe = 3; // retired by default -> counted in generic fallback
  counts.generic = 97;
  const s = summarizeRenderModes(counts);
  assert.equal(s.total, 200);
  assert.equal(s.modelled, 85);
  assert.equal(s.described, 15);
  assert.equal(s.covered, 100);
  assert.equal(s.generic, 100);
  assert.equal(s.coveredShare, 0.5);
  assert.equal(s.modelledShare, 85 / 200);
  assert.equal(s.describedShare, 15 / 200);
});

test('shortPandId strips NL.IMBAG.Pand. prefix only', () => {
  assert.equal(shortPandId('NL.IMBAG.Pand.0363100012081118'), '0363100012081118');
  assert.equal(shortPandId('0363100012081118'), '0363100012081118');
});

test('z14 tile math and unmerc round-trip around Amsterdam', () => {
  const lng = 4.895168;
  const lat = 52.370216;
  const [x, y] = lngLatToTile(lng, lat, 14);
  assert.equal(x, 8414);
  assert.equal(y, 5384);

  const my = (Math.log(Math.tan(Math.PI / 4 + (lat * Math.PI) / 360)) * 180) / Math.PI;
  const [uLng, uLat] = unmerc([lng, my]);
  assert.ok(Math.abs(uLng - lng) < 1e-9);
  assert.ok(Math.abs(uLat - lat) < 1e-9);

  const tiles = tilesInLngLatBox(4.88, 52.36, 4.91, 52.38, 14, 16);
  assert.ok(tiles.length >= 2 && tiles.length <= 16);
  assert.ok(tiles.some(([tx, ty]) => tx === 8414 && ty === 5384));
});
