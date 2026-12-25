// `?narrowFacetWindows` (on by default; lane blank-walls-20261212 pass 4): a facet windowlessFacet blanks, 1.2 m or wider,
// draws one window that fits. node --import tsx --test <this file>
import assert from 'node:assert/strict';
import test from 'node:test';
import { WIDE_WINDOW_FACET, FACET_PIER_M, NARROW_FACET_WINDOWS_DEFAULT, NARROW_FACET_MIN_SQUEEZE, narrowFacetFit, narrowFacetWindowsEnabled, narrowFacetWindowsOn, resetNarrowFacetWindows, windowlessFacet } from './bentFrontFacets.js';
import { narrowerUpperCells } from './narrowFacetCells.js';
import { buildFeatureChunk, ORIGIN } from './threeBuildingFeatures.js';
import { narrowFacetProbe, windowlessProbe } from './threeBuildingMesh.js';
import { BAY_ENTRIES } from './bayLook.js';
import type { OpeningRow } from './facadeOpenings.js';

const BAY = 4.4;
/** One window per cell, `widthM` wide at the 4.4 m bay. */
const one = (widthM: number): OpeningRow => ({ axes: [0.5], width: widthM / BAY, sill: 0.2, head: 0.85 });

test('flag: on by default; URL, env or the global false turn it off; the global wins', () => {
  assert.equal(NARROW_FACET_WINDOWS_DEFAULT, true);
  assert.equal(narrowFacetWindowsEnabled(null, null), true);
  assert.equal(narrowFacetWindowsEnabled('?narrowFacetWindows=0', null), false);
  assert.equal(narrowFacetWindowsEnabled('?narrowFacetWindows=1', '0'), true);
  assert.equal(narrowFacetWindowsEnabled(null, '0'), false);
  const g = globalThis as { __canalRecallNarrowFacetWindows?: boolean };
  g.__canalRecallNarrowFacetWindows = false; try { assert.equal(narrowFacetWindowsOn(), false); } finally { delete g.__canalRecallNarrowFacetWindows; }
  g.__canalRecallNarrowFacetWindows = true; try { assert.equal(narrowFacetWindowsOn(), true); } finally { delete g.__canalRecallNarrowFacetWindows; }
});

test('a 1.8 m facet under a 2.0 m window gets one whole window, squeezed, centred, with its piers', () => {
  const row = one(2.0);
  assert.equal(windowlessFacet(0.8, 1.8, BAY, row), true, 'today: plain wall');
  const fit = narrowFacetFit(1.8, BAY, 7, row)!;
  assert.ok(fit, 'a window');
  assert.equal(fit.branch, 'squeeze');
  assert.equal(fit.layer, 7);
  assert.ok(Math.abs(fit.scale - (1.8 - 2 * FACET_PIER_M) / 2.0) < 1e-9 && fit.scale >= NARROW_FACET_MIN_SQUEEZE);
  // The window's span in the facet: centred, one window, whole (its edges inside the facet, a pier either side).
  const w = row.width, a = 0.5, toM = (u: number) => (u - fit.u0) / (fit.u1 - fit.u0) * 1.8;
  assert.ok(Math.abs(toM(a - w / 2) - FACET_PIER_M) < 1e-9 && Math.abs(toM(a + w / 2) - (1.8 - FACET_PIER_M)) < 1e-9);
  assert.ok(fit.u0 > a - 1 + w / 2 && fit.u1 < a + 1 - w / 2, 'no neighbouring window on the facet');
});

test('a window that fits at its natural width is drawn unsqueezed; a narrower cell of the same family is taken first', () => {
  const row: OpeningRow = { axes: [0.25, 0.75], width: 0.3, widths: [0.3, 0.2], sill: 0.2, head: 0.85 };
  const fit = narrowFacetFit(1.3, BAY, 3, row)!;
  assert.equal(fit.branch, 'natural'); assert.equal(fit.scale, 1);
  assert.ok(Math.abs(fit.windowM - 0.2 * BAY) < 1e-9, 'the pair\'s narrow window');
  const alt = narrowFacetFit(1.3, BAY, 3, one(1.4), [{ layer: 9, row: one(0.9) }])!;
  assert.equal(alt.branch, 'natural'); assert.equal(alt.layer, 9);
  // The atlas: canal:6 has a narrower same-family cell (canal:5); the corrected c19 cells have none.
  const layerOf = (a: string, s: number) => BAY_ENTRIES.find(e => e.archetype === a && e.style === s && e.kind === 'upper' && !e.smooth)!.layer;
  assert.deepEqual(narrowerUpperCells(layerOf('canal', 6)).map(c => c.layer), [layerOf('canal', 5)]);
  assert.equal(narrowerUpperCells(layerOf('c19', 7)).length, 0);
});

test('a 1.0 m facet stays plain; a squeeze under 0.7 stays plain', () => {
  assert.equal(narrowFacetFit(1.0, BAY, 7, one(1.0)), null);
  assert.equal(narrowFacetFit(1.3, BAY, 7, one(1.6)), null, '(1.3 - 0.3) / 1.6 = 0.63');
  assert.ok(narrowFacetFit(1.4, BAY, 7, one(1.5)), '(1.4 - 0.3) / 1.5 = 0.73');
});

// The mesh: a c19 block whose 18 m street front bends 10 deg out and back over a 1.25 m facet (one wall run: under
// RUN_TURN_DEG), the facet across a window of the run's grid.
const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const ll = (x: number, y: number) => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110540];
const block = (props: Record<string, unknown> = {}) => {
  const a = 10 * Math.PI / 180, p: Array<[number, number]> = [[0, 0], [8.4, 0], [8.4 + 1.25 * Math.cos(a), 1.25 * Math.sin(a)]];
  p.push([p[2][0] + 8, p[2][1]], [p[2][0] + 8, -12], [0, -12]);
  return { type: 'Feature' as const, properties: { id: 'NL.IMBAG.Pand.narrow-facet', height: 15, minHeight: 0, facade: 'c19-priorBrickRed', facadeStyle: 'c19', constructionYear: 1905, ...props },
    geometry: { type: 'Polygon', coordinates: [[...p, p[0]].reverse().map(([x, y]) => ll(x, y))] } };
};
const streets = new Float32Array([-10, -4, 30, -4]);
const draw = (f: ReturnType<typeof block>, on: boolean) => {
  resetNarrowFacetWindows(on);
  const fits: string[] = [], plain: number[] = [];
  narrowFacetProbe.sink = (_, len, __, fit) => fits.push(`${len.toFixed(2)}:${fit.branch}`); windowlessProbe.sink = (_, len) => plain.push(len);
  try { const w = buildFeatureChunk([f] as never, 'photo', 'walls', streets) as unknown as { positions: ArrayLike<number>; indices: ArrayLike<number>; layers?: ArrayLike<number>; uvs?: ArrayLike<number> };
    return { arrays: [Array.from(w.positions), Array.from(w.indices), Array.from(w.layers ?? []), Array.from(w.uvs ?? [])], fits, plain }; }
  finally { resetNarrowFacetWindows(); narrowFacetProbe.sink = undefined; windowlessProbe.sink = undefined; }
};

test('mesh: on, the bent facet draws a window and adds no triangle; off draws plain wall as before', () => {
  const off = draw(block(), false), on = draw(block(), true);
  assert.equal(off.fits.length, 0);
  assert.ok(off.plain.some(l => Math.abs(l - 1.25) < 0.02), `the fixture blanks the 1.25 m facet: ${off.plain}`);
  assert.ok(on.fits.length >= 1, `fits on: ${on.fits}`);
  assert.notDeepEqual(on.arrays, off.arrays, 'the fixture bites');
  assert.equal(on.arrays[0].length, off.arrays[0].length, 'same vertices');
  assert.equal(on.arrays[1].length, off.arrays[1].length, 'same triangles');
});

test('mesh: a described house (a HouseSpec recipe) is identical on and off', () => {
  const described = block({ specRecipe: {} });
  const off = draw(described, false), on = draw(described, true);
  assert.ok(off.plain.length >= 1, 'it has a blanked facet the rule would take');
  assert.equal(on.fits.length, 0);
  assert.deepEqual(on.arrays, off.arrays);
});

test('a bent front of 1945-2004 homes keeps a window on its narrow facets (pands 12174432 and 12174382, group 9)', () => {
  const late = { axes: [0.25, 0.75], width: 0.35, sill: 0.25, head: 0.75, arch: false }, low = { ...late, width: 0.26 };
  assert.equal(narrowFacetFit(1.22, 4.49, 152, late), null, 'the limits of the upright presets');
  for (const [lenM, bayM, row] of [[1.22, 4.49, late], [0.94, 4.09, low]] as const) {
    const fit = narrowFacetFit(lenM, bayM, 152, row, [], WIDE_WINDOW_FACET);
    assert.ok(fit && fit.windowM >= 0.6 && fit.windowM <= lenM - 0.29, JSON.stringify(fit));
  }
  assert.equal(narrowFacetFit(0.75, 4.49, 152, late, [], WIDE_WINDOW_FACET), null, 'a sliver stays brick');
});
