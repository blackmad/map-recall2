/**
 * Round A (David 2026-12-02, the Fable critique of all 46 faces): frames, comb teeth, arch rings, cornice shadow, series
 * tint, doors, shadow bands and the round 20b leftovers.
 */
import test from 'node:test';
import assert from 'node:assert/strict';

test('1b frames: a pre-1940 front without stated frames draws 0.115 m frames and 0.06 m bars; a stated frame or a later year is unchanged', async () => {
  const {PREWAR_JOINERY, isPreWar} = await import('../../buildingRecipe/fit.ts');
  assert.equal(PREWAR_JOINERY.frameM, 0.115);
  assert.equal(isPreWar(1900), true);
  assert.equal(isPreWar(1965), false);
  assert.equal(isPreWar(null), false);
  assert.equal(isPreWar(0), false, 'a placeholder year is no evidence');
});

test('1b frame read: a white frame beside the reveal shadow reads light; a dark frame needs a deep step; settles only a contradicted class', async () => {
  const {frameOnProfile, settleFrameColours} = await import('./frameRead.ts');
  const wall: [number, number, number] = [120, 80, 60], glass: [number, number, number] = [90, 100, 105];
  const prof = (zone: [number, number, number][]) => [wall, wall, wall, ...zone, glass, glass, glass];
  assert.equal(frameOnProfile(prof([[40, 30, 25], [220, 220, 215], [200, 200, 195]]), 3, 3)!.cls, 'light', 'shadow then white frame: light');
  assert.equal(frameOnProfile(prof([[30, 30, 28], [28, 28, 26]]), 3, 3)!.cls, 'dark');
  assert.equal(frameOnProfile(prof([[70, 60, 55]]), 3, 3), null, 'a shallow shadow alone is no reading');
  const dark = {frame: [30, 40, 30] as [number, number, number], cls: 'dark' as const};
  const fd = {designs: [{id: 'a', design: {fronts: [{}], palette: {frame: 'white', whitePoint: '#c0c0b0'}}}, {id: 'b', design: {fronts: [{}], palette: {frame: '#202020'}}}], plots: []} as any;
  const out = settleFrameColours(fd, [{design: 'a', front: 0, windows: [dark, dark, dark, dark, null]}, {design: 'b', front: 0, windows: [dark, dark, dark, dark]}]);
  assert.deepEqual(out.map(x => x.design), ['a']);
  assert.match(fd.designs[0].design.palette.frame, /^#[0-9a-f]{6}$/);
  assert.equal(fd.designs[1].design.palette.frame, '#202020', 'a stated dark frame stays');
  assert.equal(settleFrameColours(fd, [{design: 'b', front: 0, windows: [dark, null, null, null, {frame: [230, 230, 230], cls: 'light'}]}]).length, 0, 'too few agreeing');
});
