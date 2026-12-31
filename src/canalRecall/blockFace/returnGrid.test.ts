// Painted block-face returns (returnGrid.ts; lane blank-walls-20261212, feedback eb79eb08 / 57364199).
// node --import tsx --test <this file>
import assert from 'node:assert/strict';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import {NodeIO} from '@gltf-transform/core';
import {KHRMeshQuantization} from '@gltf-transform/extensions';
import type {BuildingFacts} from '../buildingRecipe/facts.ts';
import {returnsProblems, validateBlockFace} from './intent.ts';
import {fileTypeLoader} from './typeLibrary.ts';
import {compileBlockFace} from './compile.ts';
import {freeSpan, MEASURED_WHITE, RETURN_FRAME_WHITE, RETURN_GRID_MIN_WIDTH, returnFrameHex, returnGridExtras, returnDoorCap, returnGroundBays, RETURN_DOOR_SPACING_M, returnUpperOpenings, returnWallColourOn, splitTriangle, statedGroundBays, triangleArea} from './returnGrid.ts';
import {chunkReturnsEnabled, chunkReturnsOn} from '../look/chunkReturns.ts';
import {rearEdges} from './rear.ts';
import {geometryAudit, regressions} from '../landmarks/geometryAudit.ts';
import {loadMaterialSoup} from '../../../scripts/landmarks/material-soup.ts';
import {slotForMaterial} from '../look/cityLook.ts';
import {paintsWindowGrid} from '../glbRaster/windowGrid.ts';
import {WINDOW_GRID_BAY_M, WINDOW_GRID_STOREY_M} from '../look/windowGridGlsl.ts';

const g = globalThis as {__canalRecallChunkReturns?: boolean; __canalRecallReturnRealWindows?: boolean};
// The painted grid (RETURN_REAL_WINDOWS=0) still says where the windows go, so its tests stay; the real windows have their own below.
g.__canalRecallReturnRealWindows = false;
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

test('pilot bilder-133467-159649: the return carries its front window (width/bay, height/storey) and the face\'s frame as extras; RETURN_GRID_EXTRAS off = no window extras', async () => {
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
  // Lane return-ground: the face's 'white' frame, drawn white (returnFrameHex); pass 4 kept the stock frame.
  assert.equal(grid[0].extras.windowGridFrame, '#dbdbdb');
  // The front's tall upper windows (photo eb79eb08: about 1.1 x 1.9 m in white frames), not the stock 0.44 x 0.5 box.
  const w = e.grid!.windowGridW * e.bayM!, h = e.grid!.windowGridH * e.storeyM!;
  assert.ok(w > 0.9 && w < 1.4 && h > 1.6 && h < 2.2, `window ${w.toFixed(2)} x ${h.toFixed(2)} m`);
  const look = slotForMaterial({userData: grid[0].extras}, true);
  assert.equal(look?.grid?.key, `${e.grid!.windowGridW}|${e.grid!.windowGridH}|#dbdbdb`, 'the city look reads them');
  const off = await compile(false);
  assert.equal((await materials(off.chunk.glb)).some(m => 'windowGridW' in m.extras), false);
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

test('returnFrameHex (lane return-ground): a measured white frame is drawn white; a coloured frame as stated; none: null', () => {
  // evertsen-91-135: palette.frame is the strip's white, the same value as its whitePoint (pass 4 carried it raw: khaki).
  assert.equal(returnFrameHex('#acab93', '#acab93'), '#dbdbdb');
  assert.equal(returnFrameHex('#acab93', '#adac95'), '#dbdbdb', 'a white is its own white, whatever the wall white point');
  assert.equal(returnFrameHex('white', '#bbbfb1'), '#dbdbdb', 'never past white (baerle-14-18)');
  assert.equal(returnFrameHex('#26392f', '#acab93'), '#334b4a', 'a measured coloured frame, balanced against the white point');
  assert.equal(returnFrameHex('dark-green', '#acab93'), '#26392f', 'a named swatch as named');
  // kinker-1985-infill's #a5aea1 has no white point: a pale grey frame is its own white.
  assert.equal(returnFrameHex('#a5aea1'), '#dbdbdb');
  assert.equal(returnFrameHex('white'), '#dbdbdb', 'the kit white swatch');
  // Stated colours stay: cream paint, Zaanhof's ochre, dark joinery.
  assert.equal(returnFrameHex('cream-painted'), '#d9ccaa');
  assert.equal(returnFrameHex('#d8aa3c'), '#d8aa3c');
  assert.equal(returnFrameHex('#26392f'), '#26392f');
  assert.equal(returnFrameHex(undefined), null);
  assert.equal(returnFrameHex('not-a-colour'), null);
  assert.equal(RETURN_FRAME_WHITE, 219);
  assert.ok(MEASURED_WHITE.maxChroma < (0xd9 - 0xaa) / 255, 'cream paint is not a measured white');
});

test('returnGroundBays: the front\'s door share from the far end, windows where the front has them, else panels', () => {
  assert.deepEqual(returnGroundBays(4, 1, 3), ['window', 'window', 'window', 'door']);
  assert.deepEqual(returnGroundBays(6, 2, 2), ['window', 'window', 'door', 'window', 'window', 'door']);
  assert.deepEqual(returnGroundBays(2, 1, 0), ['panel', 'door'], 'a door-only ground: one door, the rest plain');
  assert.deepEqual(returnGroundBays(3, 4, 0), ['panel', 'panel', 'door'], 'at most a third of the bays, rounded up');
  assert.deepEqual(returnGroundBays(1, 1, 2), ['window'], 'one bay: no door');
  assert.deepEqual(returnGroundBays(3, 0, 0), ['panel', 'panel', 'panel']);
  assert.deepEqual(returnGroundBays(3, 0, 2), ['window', 'window', 'window']);
});

test('marnix-c 169033 (lane return-ground): the residential front\'s ground on the return, a door from the far end, white frames; a corner shop keeps it plain; RETURN_GROUND=0 = pass 4', async () => {
  const loaded = loadFace('marnix-c'), {facts, strip} = loaded;
  // The copied ground: the face without its stated grounds (round 2's `returns.ground` reads, tested below), on a return
  // read with upper windows (round 53: a copied ground needs a residential flank).
  const face = {...loaded.face, houses: loaded.face.houses.map(h => ({...h, returns: h.pandId.endsWith('169033') ? {upper: [upperRead('windows')]} : undefined}))} as typeof loaded.face;
  const gr = globalThis as {__canalRecallReturnGround?: boolean};
  const compile = async (on: boolean, kitRetail?: any) => {
    gr.__canalRecallReturnGround = on;
    try { return await withFlag(true, () => compileBlockFace(face, facts, 'face-marnix-c', {strip, ...(kitRetail ? {kitRetail, inferRears: false} : {})})); } finally { delete gr.__canalRecallReturnGround; }
  };
  const on = await compile(true), e = on.returns!.find(x => x.pandId.endsWith('169033'))!.edges.find(x => x.windows)!;
  // The front: two-light windows and a door in bay 1 (Nieuwe Tuinstraat side, 2 bays): the corner bay a window, the far one the door.
  assert.equal(e.ground?.front, 'front0');
  assert.equal(e.ground?.bays, 'wd');
  assert.equal(e.frame, '#dbdbdb', 'the kit white frame, drawn white');
  const mats = await materials(on.chunk.glb), ground = mats.filter(m => m.extras.chunkReturn === true);
  assert.ok(ground.some(m => m.extras.windowGridFrame === '#dbdbdb'), 'the frame colour rides the grid material');
  assert.ok(ground.length >= 2, 'upper grid + ground grid');
  const off = await compile(false), eo = off.returns!.find(x => x.pandId.endsWith('169033'))!.edges.find(x => x.windows)!;
  assert.equal(eo.ground, undefined); assert.equal(eo.frame, undefined);
  assert.equal((await materials(off.chunk.glb)).some(m => 'windowGridFrame' in m.extras), false);
  assert.ok((on.chunk.report.triangles as any).chunk > (off.chunk.report.triangles as any).chunk, 'the door adds a few triangles');
  // kitRetail's corner shop on this wall (a shop wraps the corner): the ground storey stays as it is.
  const f = facts.get(on.returns!.find(x => x.pandId.endsWith('169033'))!.pandId)!;
  const edge = rearEdges(f, {flanks: {outside: []}}).filter(x => x.flank).sort((p, q) => Math.abs(Math.hypot(p.b[0] - p.a[0], p.b[1] - p.a[1]) - e.lengthM) - Math.abs(Math.hypot(q.b[0] - q.a[0], q.b[1] - q.a[1]) - e.lengthM))[0];
  const side = {a: edge.a as [number, number], b: edge.b as [number, number], n: edge.n as [number, number], lengthM: e.lengthM, streetM: 7, why: 'osm-shop-on-side'};
  const shop = await compile(true, {pands: new Map([[f.pandId, {live: null, sides: [side]}]])});
  assert.equal(shop.returns!.find(x => x.pandId.endsWith('169033'))!.edges.find(x => x.windows)!.ground?.plain, 'shop-on-return');
});

test('returnDoorCap (round 2): one door per return unless the pand\'s ground has a door more often than every 6 m', () => {
  assert.equal(RETURN_DOOR_SPACING_M, 6);
  // evertsen 085815: the gate module m2 (panel, door, panel) is the pand's one residential door on ~30 m of ground front.
  assert.equal(returnDoorCap(1, 30, 26), 1);
  assert.equal(returnDoorCap(2, 12, 26), 1, 'exactly one per 6 m: still one');
  // A row of narrow houses, a door every 4 m: the return keeps that density over its span.
  assert.equal(returnDoorCap(5, 20, 12), 3);
  assert.equal(returnDoorCap(5, 20, 2), 1, 'at least one');
  assert.equal(returnDoorCap(0, 20, 12), 0, 'no doors on the front: none');
  // The cap applied: eight bays of a door-only module give one door, at the far end.
  assert.deepEqual(returnGroundBays(8, 1, 0, 1), ['panel', 'panel', 'panel', 'panel', 'panel', 'panel', 'panel', 'door']);
  assert.deepEqual(returnGroundBays(8, 1, 0), ['panel', 'panel', 'door', 'panel', 'panel', 'door', 'panel', 'door'], 'uncapped: the round-1 three doors');
  assert.deepEqual(returnGroundBays(6, 2, 2, 3), ['window', 'window', 'door', 'window', 'window', 'door'], 'a cap above the share changes nothing');
});

const upperRead = (read: 'windows' | 'blank' | 'unseen', over: Record<string, unknown> = {}) => ({read, evidence: {source: 'panorama' as const, pano: 'TMX-upper', capturedAt: '2024-12-17', readBy: 'test', read: `upper storeys: ${read}`}, ...over});
const stated = (over: Record<string, unknown> = {}) => ({finish: 'render', colour: '#e4e0d4', openings: 'w d w', sillM: 0.85, transomM: 0.3, topM: 3.2, plinth: {heightM: 0.5}, band: {heightM: 0.35, colour: '#ece9e0'}, lights: 2, evidence: {source: 'panorama', pano: 'TMX-test', capturedAt: '2022-06-28', readBy: 'test', read: 'white render, a window, a door, a window'}, ...over});

test('returns.ground (round 2): validation; statedGroundBays reads w d p from the corner', () => {
  assert.deepEqual(statedGroundBays('w w d p'), ['window', 'window', 'door', 'panel']);
  assert.deepEqual(returnsProblems({ground: [stated() as any]}, 'h'), []);
  assert.deepEqual(returnsProblems({blank: 'pano x shows it blank'}, 'h'), []);
  assert.deepEqual(returnsProblems(undefined, 'h'), []);
  assert.match(returnsProblems({ground: [stated({colour: undefined}) as any]}, 'h').join(), /colour/);
  assert.match(returnsProblems({ground: [stated({openings: 'w,d'}) as any]}, 'h').join(), /openings/);
  assert.match(returnsProblems({ground: [stated({evidence: {source: 'panorama', pano: 'x'}}) as any]}, 'h').join(), /evidence/);
  assert.match(returnsProblems({blank: 'x', ground: [stated() as any]}, 'h').join(), /blank return/);
  assert.deepEqual(returnsProblems({ground: [stated({finish: 'brick', colour: undefined}) as any]}, 'h'), []);
  assert.match(returnsProblems({ground: [stated({lights: 1.5}) as any]}, 'h').join(), /lights/);
  assert.match(returnsProblems({ground: [stated({band: {heightM: 0.3}}) as any]}, 'h').join(), /band/);
  assert.match(returnsProblems({ground: [stated({doorM: [1, 1]}) as any]}, 'h').join(), /doorM/);
  assert.match(returnsProblems({ground: [stated({topM: 12}) as any]}, 'h').join(), /topM/);
});

test('marnix-c 169033 with a stated ground: the statement wins over the front\'s copy (its openings, its render)', async () => {
  const {face, facts, strip} = loadFace('marnix-c');
  const i = face.houses.findIndex(h => h.pandId.endsWith('169033'));
  // The shipped read (panorama b_20241217_0841_Track14_Sphere_00045): one window in the middle, blank brick either side.
  assert.deepEqual(face.houses[i].returns?.ground?.map(g => [g.street, g.finish, g.openings]), [['Nieuwe Tuinstraat', 'brick', 'p w p']]);
  const withStated = {...face, houses: face.houses.map((h, j) => (j === i ? {...h, returns: {ground: [stated({openings: 'w w d', frame: '#26392f', door: '#22322b'})], upper: [upperRead('windows')]}} : h))} as typeof face;
  assert.doesNotThrow(() => validateBlockFace(JSON.parse(JSON.stringify(withStated)), undefined, fileTypeLoader()));
  const gr = globalThis as {__canalRecallReturnGround?: boolean};
  gr.__canalRecallReturnGround = true;
  try {
    const on = await withFlag(true, () => compileBlockFace(withStated, facts, 'face-marnix-c', {strip}));
    const e = on.returns!.find(x => x.pandId.endsWith('169033'))!.edges.find(x => x.windows)!;
    assert.equal(e.ground?.source, 'stated');
    assert.equal(e.ground?.bays, 'wwd');
    assert.equal(e.ground?.finish, '#e4e0d4');
    assert.deepEqual(e.ground?.stated, {pano: 'TMX-test', readBy: 'test'});
    assert.ok(Array.isArray(e.midLngLat) && Math.abs(e.midLngLat![0] - 4.877) < 0.01);
    const mats = await materials(on.chunk.glb);
    // Round 3: a stated ground is geometry (frames, glass, transom, band), its render one stucco facing across the bays.
    assert.ok(mats.some(m => m.extras.canalhouseSurface === 'trim' && m.extras.tint === '#26392f'), 'the stated ground frame on its window frames');
    assert.ok(mats.some(m => m.extras.materialSlot === 'stucco' && m.extras.tint === '#e4e0d4'), 'the render is stucco, not a brick cell');
    assert.ok(!mats.some(m => m.extras.chunkReturn === true && m.extras.windowGridFrame === '#26392f'), 'no ground grid under a stated ground');
    assert.ok(mats.some(m => m.extras.chunkReturn === true && m.extras.windowGridFrame === '#dbdbdb'), 'the upper grid keeps the face frame');
    assert.ok(mats.some(m => m.extras.canalhouseSurface === 'trim' && m.extras.tint === '#ece9e0'), 'the band');
    // Round 50: the parts were in the GLB but wound into the wall, so the game (single-sided) culled them. Read the
    // exported triangles: everything on the return's render faces out of it, as the render does; the band soffit down.
    // Round 52: the openings stand in holes (RETURN_RECESS): frame ring 3 cm in, glass at the back of the 10 cm reveal,
    // the reveals in the render; nothing on the render's face (the GLB audit's z-fight gate).
    const tris = await worldTriangles(on.chunk.glb);
    const stucco = tris.filter(t => t.tint === '#e4e0d4');
    const N = unit(stucco.reduce((s, t) => s.map((x, k) => x + t.n[k] * t.area), [0, 0, 0]));
    const dot = (a: number[]) => a[0] * N[0] + a[1] * N[1] + a[2] * N[2];
    const render = stucco.filter(t => dot(t.n) > 0.9), reveals = stucco.filter(t => Math.abs(dot(t.n)) < 0.1);
    assert.ok(render.length > 0 && reveals.length > 0, 'the render facing and its reveals');
    const P0 = render[0].c, dist = (v: number[]) => v.reduce((s, x, k) => s + (x - P0[k]) * N[k], 0);
    const along = unit([N[2], 0, -N[0]]), sOf = (v: number[]) => v[0] * along[0] + v[2] * along[2];
    const rs = render.flatMap(t => t.v.map(sOf)), ry = render.flatMap(t => t.v.map(v => v[1]));
    const [s0, s1, y0, y1] = [Math.min(...rs), Math.max(...rs), Math.min(...ry) - 0.6, Math.max(...ry) + 0.1];
    const onReturn = (tint: string) => tris.filter(t => t.tint === tint && Math.abs(dist(t.c)) < 0.12 && sOf(t.c) > s0 && sOf(t.c) < s1 && t.c[1] > y0 && t.c[1] < y1);
    for (const [tint, what, depth] of [['#26392f', 'window and transom frames', -0.03], ['#2a3a42', 'glass', -0.1], ['#22322b', 'door leaf', -0.08]] as const) {
      const ts = onReturn(tint);
      assert.ok(ts.length > 0, `${what} on the return`);
      assert.deepEqual(ts.filter(t => dot(t.n) < 0.9).length, 0, `${what}: ${ts.length} triangles, all facing out of the wall`);
      assert.ok(ts.every(t => Math.abs(dist(t.c) - depth) < 0.005), `${what} stand ${depth} m from the render's face`);
    }
    const band = onReturn('#ece9e0');
    assert.ok(band.some(t => dot(t.n) > 0.9), 'the band face');
    assert.ok(band.some(t => t.n[1] < -0.9), 'the band soffit faces down');
    assert.equal(band.filter(t => dot(t.n) < -0.5).length, 0, 'no band triangle faces into the wall');
    // The shared GLB audit (what compile.ts gates the install on): this face is a new export, so no coplanar overlap past
    // 0.5 m2 and no opening part detached, buried, overhanging or outside its wall.
    const file = path.join(fs.mkdtempSync(path.join(os.tmpdir(), 'return-ground-')), 'chunk.glb');
    fs.writeFileSync(file, on.chunk.glb);
    const audit = geometryAudit(await loadMaterialSoup(file), {});
    assert.deepEqual(regressions(audit.counts, undefined), [], JSON.stringify(audit.counts));
  } finally { delete gr.__canalRecallReturnGround; }
});

const unit = (v: number[]) => { const l = Math.hypot(...v) || 1; return v.map(x => x / l); };
/** The GLB's triangles in world space with their winding normal (what back-face culling sees), centroid and area. */
const worldTriangles = async (glb: Uint8Array) => {
  const doc = await new NodeIO().registerExtensions([KHRMeshQuantization]).readBinary(glb);
  const out: {tint: string; v: number[][]; c: number[]; n: number[]; area: number}[] = [];
  for (const node of doc.getRoot().listNodes()) {
    const mesh = node.getMesh(); if (!mesh) continue;
    const M = node.getWorldMatrix();
    const xf = (p: number[]) => [0, 1, 2].map(r => M[r] * p[0] + M[4 + r] * p[1] + M[8 + r] * p[2] + M[12 + r]);
    for (const prim of mesh.listPrimitives()) {
      const tint = String((prim.getMaterial()?.getExtras() as {tint?: string} | undefined)?.tint ?? ''), pos = prim.getAttribute('POSITION')!, idx = prim.getIndices();
      const n = idx ? idx.getCount() : pos.getCount(), at = (i: number) => xf(pos.getElement(idx ? idx.getScalar(i) : i, []) as number[]);
      for (let i = 0; i + 2 < n; i += 3) {
        const v = [at(i), at(i + 1), at(i + 2)], u = v[1].map((x, k) => x - v[0][k]), w = v[2].map((x, k) => x - v[0][k]);
        const cr = [u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]], area = Math.hypot(...cr) / 2;
        if (area < 1e-6) continue;
        out.push({tint, v, c: [0, 1, 2].map(k => (v[0][k] + v[1][k] + v[2][k]) / 3), n: unit(cr), area});
      }
    }
  }
  return out;
};

test('returns.upper (round 53): validation; the grid paints only a return read with windows, at the counted bays', async () => {
  assert.deepEqual(returnsProblems({upper: [upperRead('blank')]}, 'h'), []);
  assert.deepEqual(returnsProblems({upper: [upperRead('windows', {perStorey: 3, street: 'X'})], ground: [stated() as any]}, 'h'), []);
  assert.match(returnsProblems({upper: [upperRead('blank', {perStorey: 2})]}, 'h').join(), /perStorey only/);
  assert.match(returnsProblems({upper: [upperRead('windows', {perStorey: 0})]}, 'h').join(), /perStorey must/);
  assert.match(returnsProblems({upper: [{read: 'maybe', evidence: upperRead('blank').evidence} as any]}, 'h').join(), /windows\|blank\|unseen/);
  assert.match(returnsProblems({upper: [upperRead('blank', {evidence: {source: 'panorama', pano: 'x'}})] as any}, 'h').join(), /evidence/);
  assert.match(returnsProblems({blank: 'x', upper: [upperRead('blank')]}, 'h').join(), /blank return/);
  const loaded = loadFace('marnix-c'), {facts, strip} = loaded;
  // The shipped read: 169033's Nieuwe Tuinstraat return is dark brick with anchors and a band, no upper windows.
  const i = loaded.face.houses.findIndex(h => h.pandId.endsWith('169033'));
  assert.deepEqual(loaded.face.houses[i].returns?.upper?.map(u => [u.street, u.read]), [['Nieuwe Tuinstraat', 'blank']]);
  const gu = globalThis as {__canalRecallReturnUpperReads?: boolean; __canalRecallReturnGround?: boolean};
  const compile = async (face: typeof loaded.face, reads: boolean) => {
    gu.__canalRecallReturnUpperReads = reads; gu.__canalRecallReturnGround = true;
    try { return await withFlag(true, () => compileBlockFace(face, facts, 'face-marnix-c', {strip})); } finally { delete gu.__canalRecallReturnUpperReads; delete gu.__canalRecallReturnGround; }
  };
  const edge = (r: Awaited<ReturnType<typeof compile>>) => r.returns!.find(x => x.pandId.endsWith('169033'))!.edges.find(x => x.street === 'Nieuwe Tuinstraat' && x.lengthM > 5)!;
  const on = await compile(loaded.face, true), e = edge(on);
  assert.equal(e.windows, 0, 'no painted upper windows on the blank return');
  assert.deepEqual(e.upper, {read: 'blank', pano: 'b_20241217_0841_Track14_Sphere_00045'});
  assert.equal(e.ground?.source, 'stated', 'the stated ground (one window) still draws');
  const off = await compile(loaded.face, false), eo = edge(off);
  assert.ok(eo.windows > 0, 'RETURN_UPPER_READS=0: the grid as before'); assert.equal(eo.upper, undefined);
  // Unread or unseen exposed street/canal flanks get upper-storey windows (never blank brown brick), without copying ground doors.
  const bare = {...loaded.face, houses: loaded.face.houses.map(h => ({...h, returns: undefined}))} as typeof loaded.face;
  const u = edge(await compile(bare, true));
  assert.equal(u.skipped, undefined); assert.ok(u.windows > 0, 'unread exposed flank gets upper windows'); assert.equal(u.ground, undefined);
  assert.deepEqual(u.upper, {read: 'unread'});
  const unseen = {...loaded.face, houses: loaded.face.houses.map((h, j) => (j === i ? {...h, returns: {upper: [upperRead('unseen')]}} : {...h, returns: undefined}))} as typeof loaded.face;
  const us = edge(await compile(unseen, true));
  assert.equal(us.skipped, undefined); assert.ok(us.windows > 0, 'unseen canal/street flank gets upper windows'); assert.equal(us.ground, undefined);
  // A windows read with a count: the grid takes that many bays.
  const counted = {...loaded.face, houses: loaded.face.houses.map((h, j) => (j === i ? {...h, returns: {upper: [upperRead('windows', {perStorey: 3})]}} : {...h, returns: undefined}))} as typeof loaded.face;
  const c = edge(await compile(counted, true));
  assert.equal(c.bays, 3); assert.equal(c.upper?.perStorey, 3); assert.ok(c.windows > 0);
});

const wallRead = (over: Record<string, unknown> = {}) => ({street: 'Nieuwe Tuinstraat', finish: 'brick', colour: '#816950', whitePoint: '#b8a883', evidence: {source: 'panorama', pano: 'TMX-wall', capturedAt: '2024-12-17', readBy: 'test', read: 'brown brick', patch: [[0, 1, 4.4, 5.4]]}, ...over});

test('returns.wall (round 54): validation; a stated colour paints the return wall measured, a render as stucco; unstated or RETURN_WALL_COLOUR=0 = as before', async () => {
  assert.deepEqual(returnsProblems({wall: [wallRead() as any]}, 'h'), []);
  assert.deepEqual(returnsProblems({wall: [wallRead({finish: 'render', colour: '#ffffff', whitePoint: undefined}) as any]}, 'h'), []);
  assert.match(returnsProblems({wall: [wallRead({finish: 'stone'}) as any]}, 'h').join(), /finish/);
  assert.match(returnsProblems({wall: [wallRead({colour: 'red'}) as any]}, 'h').join(), /colour/);
  assert.match(returnsProblems({wall: [wallRead({whitePoint: 'white'}) as any]}, 'h').join(), /whitePoint/);
  assert.match(returnsProblems({wall: [wallRead({evidence: {source: 'panorama', pano: 'x'}}) as any]}, 'h').join(), /evidence/);
  assert.match(returnsProblems({wall: [wallRead({evidence: {...wallRead().evidence, patch: [[0, 1, 2]]}}) as any]}, 'h').join(), /patch/);
  assert.match(returnsProblems({blank: 'x', wall: [wallRead() as any]}, 'h').join(), /blank return/);
  const gw = globalThis as {__canalRecallReturnWallColour?: boolean};
  assert.equal(returnWallColourOn(), process.env.RETURN_WALL_COLOUR !== '0');
  const loaded = loadFace('marnix-c'), {facts, strip} = loaded;
  const i = loaded.face.houses.findIndex(h => h.pandId.endsWith('169033'));
  // The shipped read (b_20241217_0841_Track14_Sphere_00045): brown brick at eye level (1-8 m), #755d44; no measured
  // front in the photo to anchor it (round 54b), so it is read but not drawn (round 54c): the look's fallback gain for a
  // measured wall with no white point would draw it ~1.17x over the photo.
  assert.deepEqual(loaded.face.houses[i].returns?.wall?.map(w => [w.street, w.finish, w.colour, w.whitePoint, w.notDrawn]), [['Nieuwe Tuinstraat', 'brick', '#755d44', undefined, 'unanchored brick (fallback gain ~1.17x)']]);
  assert.match(returnsProblems({wall: [wallRead({notDrawn: ' '}) as any]}, 'h').join(), /notDrawn/);
  const withWall = (w: unknown) => ({...loaded.face, houses: loaded.face.houses.map((h, j) => (j === i ? {...h, returns: {...h.returns, wall: w ? [w] : undefined}} : h))}) as typeof loaded.face;
  const compile = async (face: typeof loaded.face, colour: boolean) => {
    gw.__canalRecallReturnWallColour = colour;
    try { return await withFlag(true, () => compileBlockFace(face, facts, 'face-marnix-c', {strip})); } finally { delete gw.__canalRecallReturnWallColour; }
  };
  const edge = (r: Awaited<ReturnType<typeof compile>>) => r.returns!.find(x => x.pandId.endsWith('169033'))!.edges.find(x => x.street === 'Nieuwe Tuinstraat' && x.lengthM > 5)!;
  const on = await compile(withWall(wallRead()), true);
  assert.deepEqual(edge(on).wall, {finish: 'brick', colour: '#816950', pano: 'TMX-wall'});
  const shipped = await compile(loaded.face, true);
  assert.deepEqual(edge(shipped).wall, {finish: 'brick', colour: '#755d44', pano: 'b_20241217_0841_Track14_Sphere_00045', notDrawn: 'unanchored brick (fallback gain ~1.17x)'}, 'the held read is on the edge report');
  const mats = await materials(on.chunk.glb);
  // The wall joins the face's wall bucket (soup.ts groups by material): find it by its stated tint.
  const wall = mats.filter(m => m.extras.tint === '#816950');
  assert.ok(wall.length > 0, 'the return wall at the stated colour');
  assert.ok(wall.every(m => m.extras.tintSource === 'measured' && m.extras.tintWhitePoint === '#b8a883'), 'measured, with its white point');
  assert.ok(wall.every(m => m.extras.materialSlot === 'brick'), 'brick keeps the brick cell');
  // A render: the stucco slot at the stated colour.
  const rendered = await materials((await compile(withWall(wallRead({finish: 'render', colour: '#f4f1ea', whitePoint: undefined})), true)).chunk.glb);
  const rw = rendered.filter(m => m.extras.tint === '#f4f1ea');
  assert.ok(rw.length > 0 && rw.every(m => m.extras.materialSlot === 'stucco'), 'a render is stucco');
  // Off, and unstated: byte-identical to a face with no wall statement.
  const bare = (await compile(withWall(null), true)).chunk.glb;
  assert.equal(edge(await compile(withWall(null), true)).wall, undefined);
  assert.ok(Buffer.from((await compile(loaded.face, false)).chunk.glb).equals(Buffer.from(bare)), 'RETURN_WALL_COLOUR=0: byte-identical');
  // An unanchored brick held back (`notDrawn`): the row colour, byte-identical to no statement.
  assert.ok(Buffer.from(shipped.chunk.glb).equals(Buffer.from(bare)), 'the held Marnix read leaves the row colour byte-identical');
  assert.ok(Buffer.from((await compile(withWall(wallRead({notDrawn: 'unanchored brick (fallback gain ~1.17x)'})), true)).chunk.glb).equals(Buffer.from(bare)), 'a held read with a white point: byte-identical too');
  assert.ok(!(await materials(bare)).some(m => m.extras.tint === '#816950'));
});

test('returnUpperOpenings: one window per bay and storey where the grid had it, a middle bar when wide, a cross bar when tall', () => {
  const o = returnUpperOpenings({sa: 1, bayM: 3, bays: 2, y0: 4, storeyM: 3, storeys: 2, box: [0.2, 0.2, 0.8, 0.8]});
  assert.equal(o.length, 4);
  assert.deepEqual([o[0].s0, o[0].s1, o[0].y0, o[0].y1].map(x => +x.toFixed(3)), [1.6, 3.4, 4.6, 6.4]);
  assert.deepEqual([o[3].s0, o[3].y0].map(x => +x.toFixed(3)), [4.6, 7.6]);
  assert.equal(o[0].bars.length, 0);
  assert.equal(+o[0].rail!.toFixed(3), 5.788);
  assert.equal(returnUpperOpenings({sa: 0, bayM: 4, bays: 1, y0: 0, storeyM: 3, storeys: 1, box: [0.2, 0.3, 0.8, 0.6]})[0].bars.length, 1);
});

test('triangleArea: the area of flat triangle data', () => assert.equal(triangleArea([0, 0, 0, 2, 0, 0, 0, 3, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0]), 3));

test('real windows: the pilot return has holes with frame and glass, no painted grid, and passes the GLB audit', async () => {
  const {face, facts, strip} = loadFace('bilder-133467-159649');
  g.__canalRecallReturnRealWindows = true;
  try {
    const on = await withFlag(true, () => compileBlockFace(face, facts, 'face-bilder-133467-159649', {strip}));
    const r = on.returns!.find(x => x.pandId.endsWith('133467'))!;
    assert.equal(r.windows, 9);
    assert.ok(r.windowTriangles! > 9 * 20 && r.windowTriangles! < 9 * 50, `${r.windowTriangles} triangles`);
    assert.equal((await materials(on.chunk.glb)).some(m => m.extras.windowGrid === true), false);
    assert.deepEqual(on.gates.filter(x => !x.pass).map(x => x.id), []);
  } finally { g.__canalRecallReturnRealWindows = false; }
});

test('real windows: a ground floor copied from the front has real windows too', async () => {
  const {face, facts, strip} = loadFace('luthuli-22-32');
  g.__canalRecallReturnRealWindows = true;
  try {
    const on = await withFlag(true, () => compileBlockFace(face, facts, 'face-luthuli-22-32', {strip}));
    assert.ok(on.returns!.some(r => r.edges.some(e => e.ground?.bays?.includes('w'))), 'the face copies a ground floor with windows');
    assert.equal((await materials(on.chunk.glb)).some(m => m.extras.windowGrid === true), false);
  } finally { g.__canalRecallReturnRealWindows = false; }
});
