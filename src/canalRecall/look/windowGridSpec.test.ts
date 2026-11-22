import {test} from 'node:test';
import assert from 'node:assert/strict';
import * as THREE from 'three';
import {GRID_STOCK_FRAME, gridForBearing, packWindowGrid, packedGridKey, readPackedWindowGrid, sampleWindowGrid, WINDOW_GRID_SPEC_GLSL, type ShaderWindowGrid} from './windowGridSpec.ts';
import {setGridSpecAttributes, variantDefines, variantKey, cityProgramKey, type CityVariant} from './cityLook.ts';
import {patchWindowGridShader} from './galleryWindowGrid.ts';

// lane large-ordinary-20261122: a measured grid per building side (Spinozastraat 51's 2.7 m golden brick frame, a car park's slots).
const punched: ShaderWindowGrid = {bayM: 2.7, storeyM: [3.4, 2.75], rows: 5, default: {w: 1.7, h: 2.2, sill: 0.22, panes: {cols: 2, rows: 1}}, ground: {w: 2.3, h: 2.9, sill: 0.1}, frame: '#3b3a36'};

test('pack: millimetres, pane code cols + 16 rows, blank ground packs w 0, stock frame when absent; it reads back', () => {
  const p = packWindowGrid(punched);
  assert.deepEqual(p.a, [2.7, 3.4, 2.75, 5]);
  assert.deepEqual(p.b, [1.7, 2.2, 0.22, 2 + 16]);
  assert.deepEqual(p.c, [2.3, 2.9, 0.1, 17]);
  assert.deepEqual(p.d.slice(0, 3), [0.231, 0.227, 0.212]);
  const blank = packWindowGrid({bayM: 3, storeyM: [3], default: {w: 1.2, h: 1.4, sill: 0.9}, ground: 'blank'});
  assert.deepEqual(blank.a, [3, 3, 3, 0]);
  assert.deepEqual(blank.c, [0, 0, 0, 17]);
  assert.deepEqual(blank.d.slice(0, 3), [...GRID_STOCK_FRAME]);
  assert.deepEqual(readPackedWindowGrid(JSON.parse(JSON.stringify(p))), p);
  assert.equal(readPackedWindowGrid({a: [0, 3, 3, 0], b: p.b, c: p.c, d: p.d}), null);
  assert.equal(readPackedWindowGrid(undefined), null);
  assert.equal(packedGridKey(p), packedGridKey(packWindowGrid(punched)));
  assert.notEqual(packedGridKey(p), packedGridKey(blank));
});

test('bearing: nearest listed bearing within 30 degrees, across north; else the one entry without bearings', () => {
  const grids = [{bearings: [135]}, {bearings: [350]}, {}];
  assert.equal(gridForBearing(grids, 140), 0);
  assert.equal(gridForBearing(grids, 10), 1);
  assert.equal(gridForBearing(grids, 230), 2);
  assert.equal(gridForBearing([{bearings: [0]}], 90), -1);
});

test('sample: a punched window, its frame, the wall between; ground row, rows limit, blank ground, ribbons', () => {
  const p = packWindowGrid(punched);
  // first upper storey, bay centre, mid-window: glass
  const mid = sampleWindowGrid(p, 1.35 + 0.3, 3.4 + 1.3);
  assert.equal(mid.k, 1);
  assert.ok(mid.colour[0] < 0.4, 'glass is dark');
  // between bays: wall
  assert.equal(sampleWindowGrid(p, 0.05, 3.4 + 1.3).k, 0);
  // ground row takes the ground window
  assert.equal(sampleWindowGrid(p, 1.35 + 1.0, 1.5).k, 1);
  // row 5 and up (rows: 5 includes the ground): wall
  assert.equal(sampleWindowGrid(p, 1.35, 3.4 + 4 * 2.75 + 1.3).k, 0);
  assert.equal(sampleWindowGrid(p, 1.35, 3.4 + 3 * 2.75 + 1.3).k, 1);
  // mullion of a 2-light window: frame colour
  const bar = sampleWindowGrid(p, 1.35, 3.4 + 1.3, 0.005);
  assert.deepEqual(bar.colour.map(c => Math.round(c * 100)), [23, 23, 21]);
  const blank = packWindowGrid({...punched, ground: 'blank'});
  assert.equal(sampleWindowGrid(blank, 1.35, 1.5).k, 0);
  const ribbon = packWindowGrid({bayM: 1.3, storeyM: [2.85], default: {w: 1.3, h: 1.35, sill: 0.95}});
  for (const x of [0.01, 0.65, 1.29, 7.3]) assert.equal(sampleWindowGrid(ribbon, x, 2.85 + 1.5).k, 1, `ribbon at ${x}`);
  assert.equal(sampleWindowGrid(ribbon, 0.65, 2.85 + 0.5).k, 0, 'parapet under the ribbon');
});

test('ride: the spec variant adds its define and keys only when asked; dress attributes are four flat vec4s', () => {
  const base: CityVariant = {lit: true, kind: 'slot'};
  assert.equal(variantKey(base).includes('gspec'), false);
  assert.equal(cityProgramKey(base).includes('gspec'), false);
  assert.equal('CITY_GRID_SPEC' in variantDefines(base), false);
  const spec = {...base, gridSpec: true};
  assert.ok(variantKey(spec).endsWith('|gspec'));
  assert.ok(cityProgramKey(spec).endsWith('|gspec'));
  assert.equal(variantDefines(spec).CITY_GRID_SPEC, '');
  assert.equal('CITY_GRID_SPEC' in variantDefines({lit: true, kind: 'chunk', gridSpec: true} as CityVariant), false, 'slot variants only');
  const g = new THREE.BoxGeometry(1, 1, 1), p = packWindowGrid(punched);
  setGridSpecAttributes(THREE, g, p);
  for (const [name, v] of [['gridA', p.a], ['gridB', p.b], ['gridC', p.c], ['gridD', p.d]] as const) {
    const a = g.getAttribute(name);
    assert.equal(a.itemSize, 4);
    assert.equal(a.count, g.getAttribute('position').count);
    assert.deepEqual([a.getX(7), a.getY(7), a.getZ(7), a.getW(7)].map(x => Math.round(x * 1000) / 1000), v);
  }
});

test('gallery: a spec patches the measured function with its uniforms; no spec is the stock patch', () => {
  const src = () => ({vertexShader: '#include <common>\nvoid main(){\n#include <begin_vertex>\n}', fragmentShader: '#include <common>\nvoid main(){\n#include <color_fragment>\n}'});
  const stock = src(), spec = src() as ReturnType<typeof src> & {uniforms?: Record<string, {value: unknown}>};
  assert.equal(patchWindowGridShader(stock), true);
  assert.equal(stock.fragmentShader.includes('cityWindowGridSpec'), false);
  spec.uniforms = {};
  assert.equal(patchWindowGridShader(spec, packWindowGrid(punched)), true);
  assert.match(spec.fragmentShader, /cityWindowGridSpec\(vGridM/);
  assert.deepEqual(spec.uniforms.gsA.value, packWindowGrid(punched).a);
  assert.ok(spec.fragmentShader.includes(WINDOW_GRID_SPEC_GLSL.trim().slice(0, 40)));
});
