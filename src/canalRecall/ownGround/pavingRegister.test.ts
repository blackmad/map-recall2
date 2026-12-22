import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { toLocal } from './gameFrame.ts';
import { inRings } from './parks.ts';
import { cycleMesh, edgeApart, PATH_APART, PavingRegister, photoRedness, registerCycleMesh, registerMesh, registerPathMesh, settle } from './pavingRegister.ts';
import { decodeRoadCell } from './roadCells.ts';

const square = (x: number, y: number, w: number, h = w): [number, number][] => [[x, y], [x + w, y], [x + w, y + h], [x, y + h]];

test('the register names a material only for products that are asphalt or clinkers', () => {
  assert.equal(registerMesh('Elementenverharding', 'Straatbaksteen'), 'klinker');
  assert.equal(registerMesh('Asfaltverharding', 'Dichte deklagen'), 'asphalt');
  assert.equal(registerMesh('Betonverharding', ''), 'asphalt');
  assert.equal(registerMesh('Elementenverharding', 'Betonelement'), null);
  assert.equal(registerMesh('Halfverharding', 'Los'), null);
  assert.equal(registerMesh(null, null), null);
});

test('a polygon takes the material most of it lies on, at its own level', () => {
  const register = new PavingRegister([
    { mesh: 'klinker', h: 0, street: 'A', rings: [square(0, 0, 70, 6)] },
    { mesh: 'asphalt', h: 0, street: 'B', rings: [square(70, 0, 30, 6)] },
    { mesh: 'asphalt', h: 1, street: 'Viaduct', rings: [square(0, 0, 100, 6)] },
  ]);
  assert.deepEqual(register.under([square(0, 0, 100, 6)], 0), { mesh: 'klinker', street: 'A' });
  assert.deepEqual(register.under([square(0, 0, 100, 6)], 1), { mesh: 'asphalt', street: 'Viaduct' });
  assert.equal(register.under([square(40, 0, 60, 6)], 0), null, 'half and half settles nothing');
  assert.equal(register.under([square(0, 50, 20)], 0), null, 'nothing in the register');
  assert.equal(register.under([square(10, 1, 6, 0.8)], 0)?.mesh, 'klinker', 'a strip narrower than the grid');
});

test('the photo decides where survey and register disagree', () => {
  assert.equal(settle('asphalt', 'klinker', 0.07), 'klinker');
  assert.equal(settle('asphalt', 'klinker', null), 'klinker');
  assert.equal(settle('asphalt', 'klinker', -0.02), 'asphalt');
  assert.equal(settle('klinker', 'asphalt', 0), 'asphalt');
  assert.equal(settle('klinker', 'asphalt', null), 'klinker');
  assert.equal(settle('klinker', 'asphalt', 0.07), 'klinker');
});

test('a cycle path is grey where the register or the close photo says so', () => {
  assert.equal(registerCycleMesh('Rood'), 'cycle');
  assert.equal(registerCycleMesh('Zwart+Wit'), 'asphalt');
  assert.equal(registerCycleMesh('Geel'), null);
  assert.equal(cycleMesh('cycle', -0.03, null), 'cycle', 'the photo of a red path under a viaduct is the viaduct');
  assert.equal(cycleMesh('asphalt', null, null), 'asphalt');
  assert.equal(cycleMesh('asphalt', 0.07, null), 'cycle', 'the register is out of date where the path is plainly red');
  assert.equal(cycleMesh('asphalt', 0.02, 0.05), 'cycle', 'and so it is close by');
  assert.equal(cycleMesh(null, 0, 0.06), 'cycle', 'the coarse photo has no say on its own');
  assert.equal(cycleMesh(null, 0, 0.005), 'asphalt');
  assert.equal(cycleMesh(null, 0, null), 'cycle');
});

test('redness reads the sunlit paving only', () => {
  const pixels = (n: number, c: [number, number, number]) => Array.from({ length: n }, () => c).flat(), at = (n: number) => Array.from({ length: n }, (_, i) => i * 3);
  assert.ok(photoRedness([...pixels(100, [160, 145, 140]), ...pixels(80, [40, 45, 70]), ...pixels(50, [250, 250, 250])], at(230))! > 0.05);
  assert.ok(Math.abs(photoRedness(pixels(100, [140, 141, 140]), at(100))!) < 0.01);
  assert.equal(photoRedness(pixels(200, [40, 45, 70]), at(200)), null);
  assert.equal(photoRedness([...pixels(100, [160, 145, 140]), ...pixels(200, [40, 45, 70])], at(300), 0.4), null, 'too little of it in the sun');
});

test('every correction is in the published road cells, the Van Houweningenstraat and the Slibveldenweg among them', () => {
  const root = 'public/data/extracts/amsterdam/roads-v1';
  const { fixes } = JSON.parse(readFileSync(`${root}/paving-fixes.json`, 'utf8')) as { fixes: { cell: string; at: [number, number]; class: string; level: number; to: string; street?: string }[] };
  // David's report, December 2026: clinkers the full width in the street photo, asphalt in the game.
  assert.equal(fixes.filter(f => f.street === 'Van Houweningenstraat' && f.to === 'klinker').length, 2);
  // A polygon over a cell's border is cut there (overhangs), each part filed in its own cell: the point may lie next door.
  const around = (dir: string, cell: string) => {
    const [i, j] = cell.split('_').map(Number);
    return [-1, 0, 1].flatMap(a => [-1, 0, 1].map(b => `${root}/${dir}/${i + a}_${j + b}.json.gz`)).filter(p => existsSync(p))
      .flatMap(p => decodeRoadCell(JSON.parse(gunzipSync(readFileSync(p)).toString())).surfaces);
  };
  // David 2026-12-22, a grey path with white dashes that the game drew red ("doesn't capture the real road surface color").
  const grey = around('cells-v3', '-10_0').find(s => inRings(s.rings, ...toLocal(4.768576, 52.372248)));
  assert.deepEqual([grey?.c, grey?.k], ['cycle', 'asphalt'], 'Slibveldenweg');
  const wrong: string[] = []; let outside = 0;
  for (const dir of ['cells-v3', 'cells']) for (const cell of new Set(fixes.map(f => f.cell))) {
    const surfaces = around(dir, cell);
    for (const f of fixes) {
      if (f.cell !== cell) continue;
      const [x, y] = toLocal(f.at[1], f.at[0]);
      const here = surfaces.filter(s => s.c === f.class && s.h === f.level && inRings(s.rings, x, y));
      // The version-2 cells were cut before slivers were merged: a point can lie just outside every polygon of its class there.
      if (dir === 'cells' && !here.length) { outside++; continue; }
      if (!here.some(s => s.k === f.to)) wrong.push(`${dir} ${cell} ${f.at} ${f.street ?? ''}: ${here.map(s => s.k)} not ${f.to}`);
    }
  }
  assert.deepEqual(wrong.slice(0, 10), [], `${wrong.length} wrong`);
  assert.ok(outside <= 5, `${outside} outside`);
});

test('a cycle path that OSM draws as an area is grey where most of the survey under it is (Haarlemmerweg 52.3868,4.80345)', async () => {
  const { greyCycleArea } = await import('./groundCell');
  const roads = (greyTo: number) => ({ classAt: (x: number) => (x < 20 ? 'cycle' : null), greyCycleAt: (x: number) => x < greyTo }) as never;
  const ring: [number, number][] = [[0, 0], [30, 0], [30, 4], [0, 4]];
  assert.equal(greyCycleArea(roads(15), [ring]), true);
  assert.equal(greyCycleArea(roads(5), [ring]), false);
  assert.equal(greyCycleArea(roads(0), [ring.map(p => [p[0] + 40, p[1]] as [number, number])]), false, 'no survey under it: as OSM has it');
});

test('a footpath is asphalt or gravel by the register; tiles are not named', () => {
  assert.equal(registerPathMesh('Asfaltverharding'), 'asphalt');
  assert.equal(registerPathMesh('Halfverharding'), 'gravel');
  assert.equal(registerPathMesh('Onverhard'), 'gravel');
  assert.equal(registerPathMesh('Elementenverharding'), null);
  const register = new PavingRegister([{ mesh: 'gravel', h: 0, rings: [square(0, 0, 40, 3)] }]);
  assert.equal(register.under([square(1, 0.2, 30, 2.5)], 0)?.mesh, 'gravel');
});

test('a path through the park lies apart, a pavement along the road does not', () => {
  const path = [square(0, 0, 60, 2)], road = square(-10, 2, 80, 6), end = square(60, -5, 6, 12);
  const paved = (...rings: [number, number][][]) => (x: number, y: number) => rings.some(r => inRings([r], x, y));
  assert.equal(edgeApart(path, paved()), 1);
  assert.ok(edgeApart(path, paved(end)) >= PATH_APART, 'it may end on a street');
  assert.ok(edgeApart(path, paved(road)) < PATH_APART, 'a road along one side makes it a pavement');
});
