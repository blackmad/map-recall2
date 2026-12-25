/**
 * Named regressions for painted fronts (lane painted-fronts-20261212), from the four blind reviews of the Centrum
 * generic look (2026-12-11, `_pruned-sheets/centrum-generic-20261211/blind*`): black-painted fronts drawn as orange-red
 * brick at
 *  - spot 02, Houtmankade (the spot's own pand 0363100012172631 is red brick with balconies; the black block beside it
 *    is 0363100012172623 and 0363100012172624);
 *  - spot 05, Eerste Weteringdwarsstraat 0363100012177293-177295 (black paint, white frames; the spot's own pand is
 *    177294). Not pinned: 177292, black in the photographs too, whose captures split two painted against two sunlit TMX
 *    captures that read brick, so it is not read (unstated: today's wall).
 * With `?paintedFronts=1` each draws dark paint from the staged table through wallFamilyFor, ahead of its run; the brick
 * pand at spot 02 is not painted; with the flag off none of them draws the staged paint.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import TABLE from '../../../public/data/extracts/amsterdam/staging/painted-fronts/painted-fronts-v1.json' with { type: 'json' };
import { resetPaintedFrontsFlag, type PaintedFrontsTable } from './paintedFrontsWall.ts';
import { prewarWall } from './prewarWalls.ts';
import { wallFamilyFor } from './wallFamilies.ts';

const T = TABLE as unknown as PaintedFrontsTable;
const BLACK = {
  'spot 02 Houtmankade': ['0363100012172623', '0363100012172624'],
  'spot 05 Eerste Weteringdwarsstraat': ['0363100012177293', '0363100012177294', '0363100012177295'],
};
const BRICK = { 'spot 02 Houtmankade (the spot pand, red brick)': '0363100012172631' };
const AT: readonly [number, number] = [4.89, 52.37];

for (const [spot, ids] of Object.entries(BLACK)) test(`${spot}: black-painted fronts draw dark paint with the flag, today's wall without`, () => {
  for (const id of ids) {
    assert.ok(T.pands[id], `${id} is in the staged table`);
    assert.equal(T.pands[id][1], 'dark-paint', `${id} stages dark paint`);
    resetPaintedFrontsFlag(true);
    const on = wallFamilyFor(id, id, 1721, 'canal', AT, `run:${spot}`, '#8f4833:0');
    assert.deepEqual(on, { hex: T.pands[id][0], family: 'dark-paint', painted: false, source: 'measured' });
    resetPaintedFrontsFlag(false);
    const off = wallFamilyFor(id, id, 1721, 'canal', AT, `run:${spot}`, '#8f4833:0');
    // The run's red, or the brick somebody read off a photo of its row (look/prewarWalls.ts).
    assert.ok(off && off.family !== 'dark-paint' && off.hex !== T.pands[id][0], `${id} draws brick without the flag`);
    if (!prewarWall(id)) assert.equal(off?.hex, '#8f4833', `${id} draws its run's red without the flag`);
  }
  resetPaintedFrontsFlag(undefined);
});

for (const [spot, id] of Object.entries(BRICK)) test(`${spot}: a brick front stays brick`, () => {
  assert.equal(T.pands[id], undefined);
});
