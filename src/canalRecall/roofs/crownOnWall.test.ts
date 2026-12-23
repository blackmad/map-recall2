import assert from 'node:assert/strict';
import test from 'node:test';
import { roofTriangles, type Rect, type RoofPlan } from '../roofMesh.ts';
import { crownOnWall } from './crownOnWall.ts';

const rect: Rect = { cx: 7, cy: 3, ux: 1, uy: 0, len: 14, wid: 6, coverage: 1, maxDev: 0 }, h0 = 12;
const plan = (extra: Partial<RoofPlan>): RoofPlan => ({ kind: 'gable', gable: 'cornice', riseM: 3, material: 'tile', tone: 0.3, dormers: false, seed: 'x', chimney: false, accents: true, trimHex: '#eeeeee', ...extra });
const walls = { west: { x0: 0, y0: 6, x1: 0, y1: 0, nx: -1, ny: 0, len: 6 }, east: { x0: 14, y0: 0, x1: 14, y1: 6, nx: 1, ny: 0, len: 6 }, south: { x0: 0, y0: 0, x1: 14, y1: 0, nx: 0, ny: -1, len: 14 } };
const on = (extra: Partial<RoofPlan>, w: keyof typeof walls) => crownOnWall(roofTriangles(rect, plan(extra), h0, { bayM: 2, storeyM: 3, cellM: 1 }), walls[w], h0);

test('the crowned ends only: not the rear, not the long side, and not an end inside the building', () => {
  assert.equal(on({ streetEnds: [false, true] }, 'east'), true);
  assert.equal(on({ streetEnds: [false, true] }, 'west'), false);
  assert.equal(on({ streetEnds: [false, true], secondFront: [true, false] }, 'west'), true, 'the second street front');
  assert.equal(on({ streetEnds: [false, true] }, 'south'), false);
  // Beursstraat 1 (Keffer): its roof box stands inside the outline, no crown on the street, so it keeps its own ledge.
  assert.equal(on({ gableEnds: [false, false] }, 'east'), false);
});
