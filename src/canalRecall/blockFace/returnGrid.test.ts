// Painted block-face returns (returnGrid.ts; lane blank-walls-20261212, feedback eb79eb08 / 57364199).
// node --import tsx --test <this file>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import test from 'node:test';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {validateBlockFace} from './intent.ts';
import {fileTypeLoader} from './typeLibrary.ts';
import {compileBlockFace} from './compile.ts';
import {freeSpan, RETURN_GRID_MIN_WIDTH, returnGridExtras, splitTriangle} from './returnGrid.ts';
import {chunkReturnsEnabled, chunkReturnsOn} from '../look/chunkReturns.ts';
import {slotForMaterial} from '../look/cityLook.ts';
import {paintsWindowGrid} from '../glbRaster/windowGrid.ts';
import {WINDOW_GRID_BAY_M, WINDOW_GRID_STOREY_M} from '../look/windowGridGlsl.ts';

const g = globalThis as {__canalRecallChunkReturns?: boolean};
const withFlag = async <R>(v: boolean, f: () => Promise<R> | R): Promise<R> => {
  const prev = g.__canalRecallChunkReturns; g.__canalRecallChunkReturns = v;
  try { return await f(); } finally { if (prev === undefined) delete g.__canalRecallChunkReturns; else g.__canalRecallChunkReturns = prev; }
};

test('flag: default on; URL/env 0 turns it off; the global wins', async () => {
  assert.equal(chunkReturnsEnabled(null, null), true);
  assert.equal(chunkReturnsEnabled('?chunkReturns=0', null), false);
  assert.equal(chunkReturnsEnabled(null, '0'), false);
  assert.equal(chunkReturnsEnabled('?chunkReturns=1', '0'), true);
  await withFlag(false, () => assert.equal(chunkReturnsOn(), false));
  await withFlag(true, () => assert.equal(chunkReturnsOn(), true));
});

test('the look paints a return only with the flag; other window-grid walls always', async () => {
  const ret = {userData: {materialSlot: 'brick', tint: '#6a4a36', windowGrid: true, chunkReturn: true}};
  const large = {userData: {materialSlot: 'brick', tint: '#6a4a36', windowGrid: true}};
  await withFlag(true, () => { assert.equal(slotForMaterial(ret, false)?.windowGrid, true); assert.equal(paintsWindowGrid(ret.userData), true); });
  await withFlag(false, () => {
    assert.equal(slotForMaterial(ret, false)?.windowGrid, undefined);
    assert.equal(paintsWindowGrid(ret.userData), false);
    assert.equal(slotForMaterial(large, false)?.windowGrid, true);
  });
});

test('splitTriangle: inside + outside keep the area; the inside lies in the rectangle', () => {
  const tri: [number, number, number][] = [[0, 0, 0], [10, 0, 0], [0, 12, 0]];
  const rect = {s0: 2, s1: 6, y0: 3, y1: 7};
  const area = (t: number[][]) => Math.abs((t[1][0] - t[0][0]) * (t[2][1] - t[0][1]) - (t[2][0] - t[0][0]) * (t[1][1] - t[0][1])) / 2;
  const [inside, outside] = splitTriangle(tri, v => v[0], rect);
  const sum = [...inside, ...outside].reduce((s, t) => s + area(t), 0);
  assert.ok(Math.abs(sum - 60) < 1e-9, `area ${sum}`);
  for (const t of inside) for (const v of t) assert.ok(v[0] >= 2 - 1e-9 && v[0] <= 6 + 1e-9 && v[1] >= 3 - 1e-9 && v[1] <= 7 + 1e-9);
  assert.ok(inside.length > 0 && outside.length > 0);
});

test('freeSpan: the longest unblocked run', () => {
  const span = freeSpan([0, 0], [10, 0], [0, 1], p => p[0] > 3 && p[0] < 4);
  assert.ok(span && Math.abs(span[0] - 4) < 0.26 && Math.abs(span[1] - 10) < 1e-9, JSON.stringify(span));
  assert.equal(freeSpan([0, 0], [10, 0], [0, 1], () => true), null);
});

const loadFace = (id: string) => {
  const dir = `scripts/block-face/faces/${id}`, members = JSON.parse(fs.readFileSync(path.join(dir, 'discovery.json'), 'utf8')).members;
  const face = validateBlockFace(JSON.parse(fs.readFileSync(path.join(dir, 'intent.json'), 'utf8')), members, fileTypeLoader());
  const facts = new Map(face.houses.map(h => [h.pandId, JSON.parse(fs.readFileSync(path.join(dir, 'pands', h.pandId, 'facts.json'), 'utf8')) as BuildingFacts]));
  const s = face.continuity.measuredEaves?.length ? JSON.parse(fs.readFileSync(path.join(dir, 'strip.json'), 'utf8')) : null;
  return {face, facts, strip: s ? {heightPx: s.height, pixelsPerMetre: s.pixelsPerMetre, groundNAP: s.groundNAP} : undefined};
};
const materials = async (glb: Uint8Array) => {
  const doc = await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(glb);
  return doc.getRoot().listMeshes().flatMap(m => m.listPrimitives()).map(p => ({extras: (p.getMaterial()?.getExtras() ?? {}) as Record<string, unknown>, uv: p.getAttribute('TEXCOORD_0')!}));
};

test('pilot bilder-133467-159649: the 5.8 m return over the cafe (eb79eb08) takes 3 whole bays x 3 storeys; off = no return material', async () => {
  const {face, facts, strip} = loadFace('bilder-133467-159649');
  const on = await withFlag(true, () => compileBlockFace(face, facts, 'face-bilder-133467-159649', {strip}));
  const r = on.returns!.find(x => x.pandId.endsWith('133467'))!, e = r.edges.find(x => x.windows)!;
  assert.equal(e.facesDeg >= 330 && e.facesDeg <= 340, true, `faces ${e.facesDeg}`);
  assert.deepEqual([e.bays, e.storeys], [3, 3]);
  const grid = (await materials(on.chunk.glb)).filter(m => m.extras.chunkReturn === true);
  assert.equal(grid.length, 1);
  assert.equal(grid[0].extras.windowGrid, true);
  // Whole bays and storeys: the metre UVs end on a cell line (u = bays x 3.0 m over the whole face's returns, v on a storey line).
  const uv = grid[0].uv, us: number[] = [], vs: number[] = [];
  for (let i = 0; i < uv.getCount(); i++) { const [u, v] = uv.getElement(i, []) as number[]; us.push(u); vs.push(v); }
  const cell = (x: number, p: number) => Math.abs(x / p - Math.round(x / p)) < 0.01;
  assert.ok(cell(Math.max(...us), WINDOW_GRID_BAY_M) && cell(Math.min(...us), WINDOW_GRID_BAY_M), `u ${Math.min(...us)}..${Math.max(...us)}`);
  assert.ok(cell(Math.max(...vs), WINDOW_GRID_STOREY_M) && Math.abs(Math.min(...vs)) < 0.01, `v ${Math.min(...vs)}..${Math.max(...vs)}`);
  const off = await withFlag(false, () => compileBlockFace(face, facts, 'face-bilder-133467-159649', {strip}));
  assert.equal(off.returns, undefined);
  assert.equal((await materials(off.chunk.glb)).some(m => m.extras.chunkReturn !== undefined || m.extras.windowGrid !== undefined), false);
  // A photograph that shows the return blank keeps it plain.
  const blank = structuredClone(face); blank.houses.find(h => h.pandId.endsWith('133467'))!.returns = {blank: 'test: photo shows the side blank'};
  const b = await withFlag(true, () => compileBlockFace(blank, facts, 'face-bilder-133467-159649', {strip}));
  assert.equal(b.returns!.find(x => x.pandId.endsWith('133467'))!.windows, 0);
});

test('pilot bilder-133467-159649: the return carries its front window (width/bay, height/storey) as extras, never a frame colour; RETURN_GRID_EXTRAS off = none', async () => {
  const {face, facts, strip} = loadFace('bilder-133467-159649');
  const ge = globalThis as {__canalRecallReturnGridExtras?: boolean};
  const compile = async (extras: boolean) => {
    ge.__canalRecallReturnGridExtras = extras;
    try { return await withFlag(true, () => compileBlockFace(face, facts, 'face-bilder-133467-159649', {strip})); } finally { delete ge.__canalRecallReturnGridExtras; }
  };
  const on = await compile(true), e = on.returns!.find(x => x.pandId.endsWith('133467'))!.edges.find(x => x.windows)!;
  const grid = (await materials(on.chunk.glb)).filter(m => m.extras.chunkReturn === true);
  assert.equal(grid.length, 1);
  assert.deepEqual({W: grid[0].extras.windowGridW, H: grid[0].extras.windowGridH}, {W: e.grid!.windowGridW, H: e.grid!.windowGridH});
  assert.equal('windowGridFrame' in grid[0].extras, false, 'the frame keeps the stock colour');
  // The front's tall upper windows (photo eb79eb08: about 1.1 x 1.9 m in white frames), not the stock 0.44 x 0.5 box.
  const w = e.grid!.windowGridW * e.bayM!, h = e.grid!.windowGridH * e.storeyM!;
  assert.ok(w > 0.9 && w < 1.4 && h > 1.6 && h < 2.2, `window ${w.toFixed(2)} x ${h.toFixed(2)} m`);
  const look = slotForMaterial({userData: grid[0].extras}, true);
  assert.equal(look?.grid?.key, `${e.grid!.windowGridW}|${e.grid!.windowGridH}`, 'the city look reads them');
  const off = await compile(false);
  assert.equal((await materials(off.chunk.glb)).some(m => 'windowGridW' in m.extras || 'windowGridFrame' in m.extras), false);
  assert.equal(off.returns!.find(x => x.pandId.endsWith('133467'))!.edges.find(x => x.windows)!.grid, undefined);
});

test('RETURN_GRID_MIN_WIDTH: a front window under 0.35 of the bay keeps the stock box; at or over it the return copies it', () => {
  assert.equal(RETURN_GRID_MIN_WIDTH, 0.35);
  // kinker-56-84 0363100012152566: 0.63 m lights on 2.09 and 2.41 m bays (0.300, 0.260); evertsen 096363's 3.41 m edge.
  assert.equal(returnGridExtras(0.63, 1.73, 2.09, 2.98), null);
  assert.equal(returnGridExtras(0.63, 1.73, 2.41, 2.98), null);
  assert.equal(returnGridExtras(1.15, 1.44, 3.41, 3.09), null);
  assert.equal(returnGridExtras(0.349 * 3, 1.5, 3, 3), null, 'just under');
  assert.deepEqual(returnGridExtras(0.35 * 3, 1.5, 3, 3), {windowGridW: 0.35, windowGridH: 0.5}, 'at the line');
  // bilder 133467 and kinker 236441 keep their front window.
  assert.deepEqual(returnGridExtras(1.12, 1.91, 1.85, 3.17), {windowGridW: 0.605, windowGridH: 0.603});
  assert.deepEqual(returnGridExtras(1.03, 1.78, 2.07, 3.01), {windowGridW: 0.498, windowGridH: 0.591});
  assert.equal(returnGridExtras(null, 1.8, 2, 3), null);
  assert.equal(returnGridExtras(1.9, 1.8, 2, 3), null, 'wider than the bay allows');
});
