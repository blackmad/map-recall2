// Regression tests for Lane E feedback issues:
// - 38c68305: window shader dithering / stipple noise (cityPV derivative bug + Venetian slat anti-aliasing)
// - aab904f3: dark-room windows collapsing to flat black at mid-distance
// - 25fa0994: top-storey windows clipping through pitched roofline eaves on 2-3 storey houses
// - e42dc759: multi-part building complex (stair tower + two wings) drawing 3 different brick colors
// - f1a5483f & 7161d204: storefront POI label filtering and far-horizon POI distance culling
// - 0ffad7d5: building picking with lifted chunks, dynamic chunk.source growth, and tileBuildings
import { test } from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import { createCityLookMaterial, createCityUniforms } from './look/cityLook.ts';
import { GLASS_VIEW_COHERENT, glassViewCoherentInto, glassViewKind, glassViewState, type PaneAt } from './look/glassReflect.ts';
import { resolveEavesBandM, headBandM, bandCapM, EAVES_ROOF_MIN_STOREY_M } from './eavesClearance.ts';
import { unifyComplexWalls, type ComplexPart } from './look/wallRows.ts';
import { signedByStorefront } from './labels/labelPlan.ts';
import { calmLabels } from './ownMap/labelCalm.ts';
import type { PlacedLabel } from './ownMap/labels.ts';
import { buildPrismGrid, buildPrismIndex, pickPrismGrid } from './prismPick.ts';

const pane = (qx: number, qy: number, mpp = 0.004, px = 80, wm = 1.0): PaneAt => ({
  qx, qy, xm: qx * wm * 0.5, mpp, px, ground: 0, muntin: 0, wm,
});

const luma = (rgb: readonly number[]) => 0.2126 * rgb[0] + 0.7152 * rgb[1] + 0.0722 * rgb[2];

test('38c68305: cityLook shader uses corrected cityPV (cityUY.x) and isotropic mpp in cityQa.w', () => {
  const m = createCityLookMaterial(THREE, { lit: true, kind: 'chunk', windows: true }, createCityUniforms(THREE));
  const lib = THREE.ShaderLib.lambert;
  const shader = { vertexShader: lib.vertexShader, fragmentShader: lib.fragmentShader, uniforms: THREE.UniformsUtils.clone(lib.uniforms) };
  m.onBeforeCompile(shader, null);
  assert.ok(shader.fragmentShader.includes('cityPV = (cityLY * cityUX.x - cityLX * cityUY.x) / cityDet'), 'cityPV must subtract cityLX * cityUY.x, not cityUX.x');
  assert.ok(!shader.fragmentShader.includes('cityLX * cityUX.x'), 'buggy cityPV formula must not appear');
  assert.ok(shader.fragmentShader.includes('length(cityPV) * length(vec2(cityUX.y, cityUY.y))'), 'cityQa.w must include vertical mpp');
  assert.ok(shader.fragmentShader.includes('glass > 0.0 || (band && outer > 0.0)'), 'band-mode frame ring must also populate cityGlassOff');
});

test('38c68305: Venetian blind slats render cleanly close up and anti-alias to smooth tone at mid-distance', () => {
  const venHash = Array.from({ length: 400 }, (_, i) => (i + 0.5) / 400)
    .find(h => glassViewState(h, 0, GLASS_VIEW_COHERENT) === 'covered' && glassViewKind(h, 0, GLASS_VIEW_COHERENT) === 'venetian');
  assert.ok(venHash !== undefined);
  const n = [0, 1, 0], v = [0, 0.9, -0.436];
  // Close up (mpp = 0.004 m/px): slats modulate vertically.
  const cA = [0, 0, 0], cB = [0, 0, 0];
  glassViewCoherentInto(n, v, venHash, venHash, cA, pane(0, 0.40, 0.004, 80));
  glassViewCoherentInto(n, v, venHash, venHash, cB, pane(0, 0.44, 0.004, 80));
  assert.ok(Math.hypot(cA[0] - cB[0], cA[1] - cB[1], cA[2] - cB[2]) > 1e-4, 'close-up Venetian slats should be visible');
  // Mid-distance (mpp = 0.022 m/px, ~2 px/slat): anti-aliased flat with zero moire/stipple.
  const mA = [0, 0, 0], mB = [0, 0, 0];
  glassViewCoherentInto(n, v, venHash, venHash, mA, pane(0, 0.40, 0.022, 45));
  glassViewCoherentInto(n, v, venHash, venHash, mB, pane(0, 0.44, 0.022, 45));
  const midDiff = Math.hypot(mA[0] - mB[0], mA[1] - mB[1], mA[2] - mB[2]);
  assert.ok(midDiff < 0.015, `expected mid-distance Venetian slats to be anti-aliased, got diff=${midDiff}`);
});

test('aab904f3: dark-room windows keep 3D depth close up and lift reflection at mid-distance so they never turn flat black', () => {
  const darkHash = Array.from({ length: 200 }, (_, i) => (i + 0.5) / 200)
    .find(h => glassViewState(h, 0, GLASS_VIEW_COHERENT) === 'dark')!;
  assert.ok(darkHash !== undefined);
  const n = [0, 1, 0], v = [0, 1, 0];
  const near = [0, 0, 0], mid = [0, 0, 0];
  glassViewCoherentInto(n, v, darkHash, darkHash, near, pane(0, 0, 0.004, 80));
  glassViewCoherentInto(n, v, darkHash, darkHash, mid, pane(0, 0, 0.03, 10));
  // Clear windows (David's yes, 2026-12-23) mirror more sky close up, so the near pane is itself lighter (0.066) and the lift with
  // distance is smaller than the 1.5 times it was. Neither may be black: both ends have a floor of their own.
  assert.ok(luma(near) > 0.05, `close-up dark window should not be near-black (luma=${luma(near).toFixed(4)})`);
  assert.ok(luma(mid) > luma(near) * 1.2, `expected mid-distance dark window (${luma(mid).toFixed(4)}) to reflect more than close-up dark room (${luma(near).toFixed(4)})`);
  assert.ok(luma(mid) > 0.08, `mid-distance dark window should not collapse to near-black (luma=${luma(mid).toFixed(4)})`);
});

test('25fa0994: resolveEavesBandM clears pitched roof eaves on 2-3 storey houses where old 2.5m floor skipped lowering', () => {
  // Noordwal-like 3-storey house: total height 8.45m, ground 3.2m, upper 5.25m (2 storeys @ 2.625m), roof eaves drop 0.65m.
  const upperM = 5.25, storeys = 2, roofEavesM = 0.65, headFrac = 0.842, sillFrac = 0.18;
  const band = resolveEavesBandM(roofEavesM, false, headFrac, sillFrac, upperM, storeys, 2.5, EAVES_ROOF_MIN_STOREY_M);
  const want = headBandM(roofEavesM, false, headFrac, upperM, storeys);
  assert.ok(band >= want - 1e-6, `expected band (${band}) >= headBandM (${want})`);
  // Verify top window head stays cleanly below top - roofEavesM:
  const newStoreyM = (upperM - band) / storeys;
  const topHeadBelowWallTop = band + (1 - headFrac) * newStoreyM;
  assert.ok(topHeadBelowWallTop >= roofEavesM, `top head clearance ${topHeadBelowWallTop.toFixed(3)}m must be >= roofEavesM ${roofEavesM}m`);
  // Physical roof eaves are not prematurely capped by bandCapM when roofEavesM is deep.
  const deepBand = resolveEavesBandM(0.95, false, headFrac, sillFrac, upperM, storeys);
  assert.ok(deepBand > bandCapM(sillFrac, upperM, storeys), 'physical roof eaves must exceed zero-triangle bandCapM when needed');
  // Crown-only band (no roof eaves) still respects minStoreyM = 2.5 and bandCapM.
  assert.equal(resolveEavesBandM(0, true, headFrac, sillFrac, 5.1, 2, 2.5), 0);
});

test('e42dc759: unifyComplexWalls gives a corner stair tower and two wings built in the same year one coherent brick colour', () => {
  const kx = 111_320 * Math.cos(52.37263 * Math.PI / 180), ky = 110_540;
  const rect = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [
    [4.918 + x0 / kx, 52.372 + y0 / ky],
    [4.918 + x1 / kx, 52.372 + y0 / ky],
    [4.918 + x1 / kx, 52.372 + y1 / ky],
    [4.918 + x0 / kx, 52.372 + y1 / ky],
    [4.918 + x0 / kx, 52.372 + y0 / ky],
  ];
  // Wing 1 (20x10m, h=11m), corner stair tower (6x6m, h=14.5m -> > 1.6m eaves break), Wing 2 (16x10m, h=11m)
  const parts: ComplexPart[] = [
    { id: 'wing1', ring: rect(0, 0, 20, 10), year: 1978, heightM: 11, style: 'postwar', wallHex: '#8b4a3a', authored: false, eligible: true },
    { id: 'tower', ring: rect(20, 0, 26, 6), year: 1978, heightM: 14.5, style: 'postwar', wallHex: '#b8946e', authored: false, eligible: true },
    { id: 'wing2', ring: rect(20, 6, 30, 22), year: 1978, heightM: 11, style: 'postwar', wallHex: '#5c4b44', authored: false, eligible: true },
    // Unrelated neighbour built in a different year: must keep its own colour.
    { id: 'other', ring: rect(0, -10, 20, 0), year: 1905, heightM: 11, style: 'c19', wallHex: '#774433', authored: false, eligible: true },
  ];
  const overrides = unifyComplexWalls(parts, 52.37263);
  assert.equal(overrides.get('tower')?.wallHex, '#8b4a3a', 'stair tower adopts largest wing brick colour');
  assert.equal(overrides.get('wing2')?.wallHex, '#8b4a3a', 'second wing adopts largest wing brick colour');
  assert.equal(overrides.has('wing1'), false, 'donor wing unchanged');
  assert.equal(overrides.has('other'), false, 'different-year neighbour untouched');
});

test('f1a5483f & 7161d204: storefront categories drop and far-horizon POIs/landmarks are culled in chase view', () => {
  for (const cat of ['shop', 'food', 'bike', 'cafe', 'restaurant', 'bar', 'bakery', 'retail']) {
    assert.equal(signedByStorefront('own', cat), true, `expected ${cat} to be replaced by storefront sign`);
  }
  assert.equal(signedByStorefront('brand', 'culture'), true);
  assert.equal(signedByStorefront('own', 'culture'), false);
  assert.equal(signedByStorefront('own', 'civic'), false);

  const poi = (id: string, x: number, y: number): PlacedLabel => ({ id, text: id, kind: 'poi', size: 11, x, y });
  const list = [poi('near-poi', 450, 400), poi('far-poi', 400, 400), poi('near-mark', 350, 350), poi('far-mark', 300, 350)];
  const dist = new Map([['near-poi', 90], ['far-poi', 420], ['near-mark', 180], ['far-mark', 650]]);
  const out = calmLabels(list, {
    width: 900, height: 600,
    distanceOf: l => dist.get(l.id) ?? null,
    isLandmark: l => l.id.endsWith('mark'),
    maxBeyondM: 250,
    landmarkMaxM: 320,
  });
  assert.deepEqual(out.map(l => l.id), ['near-poi', 'near-mark']);
});

test('0ffad7d5: prism picking hits lifted buildings when lift bounds are supplied', () => {
  const origin = { lng: 4.918, lat: 52.364 };
  const kx = 111_320 * Math.cos(origin.lat * Math.PI / 180), ky = 110_540;
  const ring = [
    [origin.lng + 10 / kx, origin.lat - 5 / ky],
    [origin.lng + 20 / kx, origin.lat - 5 / ky],
    [origin.lng + 20 / kx, origin.lat + 5 / ky],
    [origin.lng + 10 / kx, origin.lat + 5 / ky],
    [origin.lng + 10 / kx, origin.lat - 5 / ky],
  ];
  const index = buildPrismIndex([{ geometry: { type: 'Polygon', coordinates: [ring] }, properties: { id: 'b-lifted', height: 10, minHeight: 0 } }], origin);
  const grid = buildPrismGrid(index);
  // Building lifted +4m (z in [4, 14]); ray at z=12.5 misses without lift bounds, hits with lift bounds.
  assert.equal(pickPrismGrid(grid, [0, 0, 12.5], [1, 0, 0], () => 4, () => false, 0, 0), null);
  assert.equal(pickPrismGrid(grid, [0, 0, 12.5], [1, 0, 0], () => 4, () => false, 0, 4)?.entry.id, 'b-lifted');
});
