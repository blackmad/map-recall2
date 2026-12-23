// Red wedges in the asphalt (David 2026-12-21, Kinkerstraat / Nassaukade 4.87635,52.36835): off a junction mouth a lane
// strip stays inside the surveyed fietspad; across a mouth it still carries the lane at its full width.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { emptyMesh } from './drape.js';
import { encodeLine } from './parks.js';
import type { Vec2 } from './surface.js';
import { RoadIndex } from './roadSurfaces.js';
import { laneStrips } from './laneStrips.js';
import { prepareWays } from './streets.js';
import { redWedges } from '../../../scripts/own-ground/check-red-wedges.js';

const lay = (surfaces: { c: string; k?: string; r: Vec2[] }[], g: Vec2[]) => {
  const index = new RoadIndex([{ version: 1, key: '0_0', surfaces: surfaces.map(s => ({ k: s.k ?? (s.c === 'cycle' ? 'cycle' : 'asphalt'), c: s.c, h: 0, r: [encodeLine(s.r)] })), kerbs: [], coverWays: [] } as never]);
  const red = emptyMesh(), stats = laneStrips(red, prepareWays([{ id: 1, tags: { highway: 'cycleway' }, g } as never], p => p as Vec2), index, () => 0);
  return { red, stats, index };
};

test('a fietspad that narrows beside its carriageway: the strip puts no red on the asphalt', () => {
  // 3 m wide, stepping to 1.6 m at x = 20: the strip's median width ran on past the step.
  const { red, stats, index } = lay([
    { c: 'cycle', r: [[0, -1.5], [40, -1.5], [40, 0.1], [20, 0.1], [20, 1.5], [0, 1.5]] },
    { c: 'carriage', r: [[20, 0.1], [40, 0.1], [40, 8], [0, 8], [0, 1.5], [20, 1.5]] },
  ], [[0, 0], [40, 0]]);
  assert.ok(stats.metres > 30, `the strip is drawn (${stats.metres.toFixed(0)} m)`);
  let m2 = 0;
  for (let x = 0.05; x < 40; x += 0.1) for (let y = -2; y < 3; y += 0.1) if (index.classAt(x, y) === 'carriage' && covers(red, x, y)) m2 += 0.01;
  assert.ok(m2 < 0.4, `${m2.toFixed(2)} m2 of red on the carriageway`);
  assert.deepEqual(redWedges(red, index).wedges, []);
});

test('across a junction mouth the strip carries the lane at full width, and the check calls it a mouth', () => {
  const { red, stats, index } = lay([
    { c: 'cycle', r: [[0, -1.5], [10, -1.5], [10, 1.5], [0, 1.5]] },
    { c: 'cycle', r: [[18, -1.5], [28, -1.5], [28, 1.5], [18, 1.5]] },
    { c: 'carriage', r: [[10, -6], [18, -6], [18, 6], [10, 6]] },
  ], [[0, 0], [28, 0]]);
  assert.equal(stats.mouths, 1);
  for (const x of [10.5, 14, 17.5]) for (const y of [-1.3, 0, 1.3]) assert.ok(covers(red, x, y), `red at ${x},${y}`);
  assert.deepEqual({ mouths: redWedges(red, index).mouths, wedges: redWedges(red, index).wedges }, { mouths: 1, wedges: [] });
});

test('beside grass, a pavement or nothing the strip stops at the fietspad too: no loose red scraps', () => {
  // The path steps from 3 m to 1.6 m wide; past the step lies a pavement on one half and nothing the survey knows on the other.
  const { red, index } = lay([
    { c: 'cycle', r: [[0, -1.5], [40, -1.5], [40, 0.1], [20, 0.1], [20, 1.5], [0, 1.5]] },
    { c: 'foot', k: 'paving', r: [[30, 0.1], [40, 0.1], [40, 3], [30, 3]] },
  ], [[0, 0], [40, 0]]);
  let m2 = 0;
  for (let x = 0.05; x < 40; x += 0.1) for (let y = -2.5; y < 3; y += 0.1) if (index.classAt(x, y) !== 'cycle' && covers(red, x, y)) m2 += 0.01;
  assert.ok(m2 < 0.4, `${m2.toFixed(2)} m2 of red off the fietspad`);
});

test('a fietspad drawn grey gets no red strip, on it or across its mouths', () => {
  const grey = { c: 'cycle', k: 'asphalt' };
  const { red, stats } = lay([
    { ...grey, r: [[0, -1.5], [10, -1.5], [10, 1.5], [0, 1.5]] },
    { ...grey, r: [[18, -1.5], [28, -1.5], [28, 1.5], [18, 1.5]] },
    { c: 'carriage', r: [[10, -6], [18, -6], [18, 6], [10, 6]] },
  ], [[0, 0], [28, 0]]);
  assert.equal(stats.metres, 0);
  assert.equal(red.indices.length, 0);
});

function covers(m: { positions: number[]; indices: number[] }, x: number, y: number): boolean {
  const P = m.positions, I = m.indices;
  for (let t = 0; t < I.length; t += 3) {
    const [a, b, c] = [I[t] * 3, I[t + 1] * 3, I[t + 2] * 3], d = (P[b + 1] - P[c + 1]) * (P[a] - P[c]) + (P[c] - P[b]) * (P[a + 1] - P[c + 1]);
    if (Math.abs(d) < 1e-12) continue;
    const u = ((P[b + 1] - P[c + 1]) * (x - P[c]) + (P[c] - P[b]) * (y - P[c + 1])) / d, v = ((P[c + 1] - P[a + 1]) * (x - P[c]) + (P[a] - P[c]) * (y - P[c + 1])) / d;
    if (u >= 0 && v >= 0 && u + v <= 1) return true;
  }
  return false;
}
