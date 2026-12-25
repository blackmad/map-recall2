import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { toLocal } from './gameFrame.js';
import type { EncodedLine, RoadCell, RoadClass, RoadSurface } from './roadCells.js';
import { flushVerges, toothed } from './roadVerges.js';
import { ROAD_LIFT, surfaceLift } from './roadSurfaces.js';

const CELLS = 'public/data/extracts/amsterdam/roads-v1/cells-v3', CELL_M = 1000;

/** A line of decimetre points, delta-encoded. */
const line = (pts: [number, number][]): EncodedLine => { let x = 0, y = 0; return pts.flatMap(([a, b]) => { const d = [a - x, b - y]; x = a; y = b; return d; }); };
/** A rectangle in metres; its long sides get the same corners as its neighbours'. */
const box = (c: RoadClass, x0: number, y0: number, x1: number, y1: number): RoadSurface => ({ k: c === 'verge' ? 'grass' : c === 'foot' ? 'paving' : 'asphalt', c, h: 0, r: [line([[x0 * 10, y0 * 10], [x1 * 10, y0 * 10], [x1 * 10, y1 * 10], [x0 * 10, y1 * 10]])] });
const cell = (key: string, surfaces: RoadSurface[], kerbs: EncodedLine[]): RoadCell => ({ version: 3, key, surfaces, kerbs, coverWays: [] });
const kerbAt = (y: number, x0 = 0, x1 = 100) => line([[x0 * 10, y * 10], [x1 * 10, y * 10]]);

test('a dyke road: the grass on both sides lies flush and loses its kerb', () => {
  const { cells: [c], stats } = flushVerges([cell('0_0', [box('carriage', 0, 0, 100, 4), box('verge', 0, 4, 100, 10), box('verge', 0, -6, 100, 0)], [kerbAt(4), kerbAt(0)])]);
  assert.deepEqual(c.surfaces.map(s => s.f), [undefined, 1, 1]);
  assert.deepEqual(c.kerbs, []);
  assert.equal(stats.kerbOnFlushM, 200);
});

test('the grass strip between a street and its footway keeps its kerb', () => {
  const input = cell('0_0', [box('carriage', 0, 0, 100, 4), box('verge', 0, 4, 100, 6), box('foot', 0, 6, 100, 8)], [kerbAt(4)]);
  const { cells: [c], stats } = flushVerges([input]);
  assert.deepEqual(c, input);
  assert.equal(stats.flushVerges, 0);
});

test('the footway may lie in the next cell, and so may the kerb', () => {
  const road = box('carriage', 0, 0, 100, 4), verge = box('verge', 0, 4, 100, 6), foot = box('foot', 0, 6, 100, 8);
  assert.equal(flushVerges([cell('0_0', [road, verge], [kerbAt(4)]), cell('0_1', [foot], [])]).stats.flushVerges, 0);
  const apart = flushVerges([cell('0_0', [verge], []), cell('0_1', [road], [kerbAt(4)])]);
  assert.equal(apart.cells[0].surfaces[0].f, 1);
  assert.deepEqual(apart.cells[1].kerbs, []);
});

test('only the stretch along the grass goes from a longer kerb run', () => {
  const { cells: [c] } = flushVerges([cell('0_0', [box('carriage', 0, 0, 100, 4), box('carriage', 100, 0, 200, 4), box('verge', 0, 4, 100, 30), box('foot', 100, 4, 200, 6)], [line([[0, 40], [1000, 40], [2000, 40]])])]);
  assert.equal(c.surfaces[2].f, 1);
  assert.deepEqual(c.kerbs, [line([[1000, 40], [2000, 40]])]);
});

test('a farm drive through the grass goes down with it; a small bed in a town street does not', () => {
  const farm = flushVerges([cell('0_0', [box('carriage', 0, 0, 100, 4), box('verge', 0, 4, 100, 10), box('driveway', 0, 10, 100, 14)], [kerbAt(4)])]).cells[0];
  assert.deepEqual(farm.surfaces.map(s => s.f), [undefined, 1, 1]);
  const town = flushVerges([cell('0_0', [box('carriage', 0, 0, 10, 4), box('verge', 0, 4, 10, 6), box('foot', 0, -4, 10, 0)], [kerbAt(4, 0, 10)])]);
  assert.equal(town.stats.flushVerges, 0);
  assert.equal(town.cells[0].kerbs.length, 1);
});

test('a second run changes nothing', () => {
  const once = flushVerges([cell('0_0', [box('carriage', 0, 0, 100, 4), box('verge', 0, 4, 100, 10)], [kerbAt(4)])]).cells;
  const twice = flushVerges(once);
  assert.deepEqual(twice.cells, once);
  assert.equal(twice.stats.kerbOnFlushM, 0);
});

test('a flush verge is drawn at the road, any other at pavement level', () => {
  assert.equal(surfaceLift('verge', true), ROAD_LIFT.carriage);
  assert.equal(surfaceLift('verge', false), ROAD_LIFT.verge);
  assert.equal(surfaceLift('carriage', true), ROAD_LIFT.carriage);
});

test('the published dykes have no kerb in the grass; a street with footways keeps its own', () => {
  const kerbNear = (lng: number, lat: number, r: number): number => {
    const [x, y] = toLocal(lng, lat).map(v => v * 10);
    let m = 0;
    for (const f of readdirSync(CELLS)) {
      const [i, j] = f.split('.')[0].split('_').map(Number);
      if (Math.abs((i + 0.5) * CELL_M * 10 - x) > CELL_M * 10 || Math.abs((j + 0.5) * CELL_M * 10 - y) > CELL_M * 10) continue;
      for (const e of (JSON.parse(gunzipSync(readFileSync(`${CELLS}/${f}`)).toString()) as RoadCell).kerbs) {
        let px = e[0], py = e[1];
        for (let k = 2; k + 1 < e.length; k += 2) {
          const qx = px + e[k], qy = py + e[k + 1];
          if (Math.hypot((px + qx) / 2 - x, (py + qy) / 2 - y) <= r * 10) m += Math.hypot(e[k], e[k + 1]) / 10;
          px = qx; py = qy;
        }
      }
    }
    return m;
  };
  assert.equal(kerbNear(5.007675, 52.382787, 25), 0, 'Uitdammerdijk');
  assert.equal(kerbNear(5.018326, 52.385536, 10), 0, 'Uitdammerdijk, the path on top beside the stairs');
  assert.equal(kerbNear(4.941023, 52.410523, 25), 0, 'Buikslotermeerdijk');
  assert.ok(kerbNear(5.003402, 52.349415, 25) > 50, 'Jan Vrijmanstraat');
});

test('in town a small verge between a cycle path and grass lies flush, a bed in the pavement and a verge at a street do not', () => {
  // A verge of 20 by 2 m; 4 m off it a footway of 40 m2 makes the place a town.
  const verge = box('verge', 0, 3, 20, 5), footway = box('foot', 0, 9, 20, 11);
  const flushBeside = (low: 'cycle' | 'carriage', foot = footway) => flushVerges([cell('0_0', [box(low, 0, 0, 20, 3), verge, foot], [])]).cells[0].surfaces[1].f;
  assert.equal(flushBeside('cycle'), 1);
  assert.equal(flushBeside('carriage'), undefined);
  // Stairs of 8 m2 make no town.
  assert.equal(flushBeside('carriage', box('foot', 0, 9, 4, 11)), 1);
});

test('a verge cut at the edge of its cell is judged with its other part', () => {
  const part = (x0: number, x1: number, y1: number) => ({ ...box('verge', x0, 4, x1, y1), p: 1 as const });
  // Two parts of 100 m2 in a town street: 200 m2 together, too large for a bed.
  const cells = [cell('0_0', [box('carriage', 0, 0, 20, 4), part(0, 10, 14), box('foot', 0, 20, 20, 24)], []), cell('0_1', [part(10, 20, 14)], [])];
  const { cells: [a, b] } = flushVerges(cells);
  assert.equal(a.surfaces[1].f, 1); assert.equal(b.surfaces[0].f, 1);
  assert.equal(flushVerges([cells[0]]).cells[0].surfaces[1].f, undefined);
});

test('a path whose edge is toothed by its tiles lies level in the grass; a plain path and one along a street keep their kerb', () => {
  /** Along x, 20 m, its two long sides toothed by tiles of half a metre. */
  const teeth = (y: number): [number, number][] => [...Array.from({ length: 41 }, (_, i): [number, number] => [i * 5, y + (i % 2 ? 3 : 0)]), ...Array.from({ length: 41 }, (_, i): [number, number] => [200 - i * 5, y + 30 + (i % 2 ? 3 : 0)])];
  const path = (pts: [number, number][]): RoadSurface => ({ k: 'paving', c: 'foot', h: 0, r: [line(pts)] });
  assert.ok(toothed([teeth(0)])); assert.ok(!toothed([[[0, 0], [400, 0], [400, 30], [0, 30]]]));
  const { cells: [c], stats } = flushVerges([cell('0_0', [path(teeth(0)), box('foot', 0, 40, 40, 43)], [])]);
  assert.deepEqual(c.surfaces.map(s => s.f), [1, undefined]); assert.equal(stats.toothedPaths, 1);
  // A street along its smooth end side: the same path keeps its kerb.
  const street = box('carriage', -10, 0, 0, 3), touching = flushVerges([cell('0_0', [path(teeth(0)), street], [])]);
  assert.equal(touching.stats.toothedPaths, 0);
});
