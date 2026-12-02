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

test('3 arch rings: a relieving ring is shallow (rise 0.12 x span), 3 cm past the jambs; a band ring with no stated band is read; a ring blocked by lintel courses is read, not drawn', async () => {
  const {RELIEVING_ARCH} = await import('../../buildingRecipe/fit.ts');
  assert.deepEqual({...RELIEVING_ARCH}, {outM: 0.03, rise: 0.12, segments: 6});
  const {settleArchTones} = await import('./archTone.ts');
  type R = [number, number, number];
  const w = {ring: [200, 150, 110] as R, wall: [120, 80, 60] as R};
  const mk = (bands?: string) => ({designs: [{id: 'd', design: {fronts: [{bands, windowHead: {kind: 'relieving', tympanum: 'dark', archRing: {colour: 'band'}}}], palette: {}}}], plots: []}) as any;
  const a = mk();
  assert.equal(settleArchTones(a, [{design: 'd', front: 0, windows: [w, w, w, w]}])[0].mode, 'band');
  assert.equal(a.designs[0].design.palette.band, '#c8966e');
  const b = mk('lintel');
  assert.equal(settleArchTones(b, [{design: 'd', front: 0, windows: [w, w, w, w]}])[0].mode, 'read-not-drawn');
  assert.equal(b.designs[0].design.palette.band, undefined, 'the lintel courses keep their stone');
  const t = mk(); const tw = {...w, tymp: [121, 81, 61] as R};
  settleArchTones(t, [{design: 'd', front: 0, windows: [tw, tw, tw, tw]}]);
  assert.equal(t.designs[0].design.fronts[0].windowHead.tympanum, undefined, 'a tympanum that reads as the wall is dropped');
});

test('4 cornice shadow: dull or greenish shadow tones go to the frame paint; saturated or near-black paint keeps its tone', async () => {
  const {keepsCorniceTone, corniceTone, settleCorniceShadows} = await import('./white.ts');
  for (const h of ['#5a604d', '#4c5647', '#696943', '#a48874']) assert.equal(keepsCorniceTone(h), false, h);
  for (const h of ['#c7b45c', '#945f43', '#1a2019', '#ea956d']) assert.equal(keepsCorniceTone(h), true, h);
  assert.equal(corniceTone(['#4a5040'], '#b0b5a0', '#ece9e0')!.cornice, '#ece9e0');
  const fd = {designs: [{id: 'a', design: {palette: {cornice: '#5a604d', frame: 'white'}}}, {id: 'b', design: {palette: {cornice: '#945f43', frame: 'white'}}}]};
  assert.equal(settleCorniceShadows(fd).length, 1);
  assert.equal(fd.designs[0].design.palette.cornice, 'white');
  assert.equal(fd.designs[1].design.palette.cornice, '#945f43');
});

test('5 series tint (hasebroek-90-98): plots of one body take the median brick of their family; another family keeps its own', async () => {
  const {settleSeriesTints} = await import('./seriesTint.ts');
  const body = {storeys: 4, bays: 3, windows: 'small-over-one', windowHead: {kind: 'flat'}, windowSurround: 'sill'};
  const own = (brick: string) => ({design: {fronts: [{...body}], palette: {wallMaterial: 'brick', brick}}});
  const fd = {designs: [{id: 't', type: {body: {...body}, palettes: {m: {wallMaterial: 'brick', brick: '#6a4b3b'}}}}, {id: 'a', ...own('#533a2d')}, {id: 'b', ...own('#593c2e')}, {id: 'c', ...own('#775749')}, {id: 'y', ...own('#c8a070')}],
    plots: [{pandId: '1', design: 't', placement: {}}, {pandId: '2', design: 'a'}, {pandId: '3', design: 'b'}, {pandId: '4', design: 'c'}, {pandId: '5', design: 'y'}]} as any;
  const out = settleSeriesTints(fd);
  assert.equal(out.length, 1);
  const med = fd.designs[1].design.palette.brick;
  assert.equal(fd.designs[3].design.palette.brick, med);
  assert.equal(fd.plots[0].placement.paletteOverrides.brick, med);
  assert.equal(fd.designs[4].design.palette.brick, '#c8a070', 'a yellow brick is another family');
});

test('6 doors: door-leaf panels carry a shadow ring; a pre-1940 front stands its door 0.25 m back', async () => {
  const {doorLeafOpenings, DOOR_LEAF, PREWAR_DOOR} = await import('../../buildingRecipe/fit.ts');
  assert.equal(PREWAR_DOOR.deep, 0.25);
  const door = doorLeafOpenings({leaves: 2, panels: true}, 1, 0.3, 1.2, 2.4).find(o => o.id === 'door')!;
  assert.ok(door.panels!.length >= 2);
  for (const p of door.panels!) assert.equal(p.shadow, DOOR_LEAF.panelShadow);
});

test('8 crown halves read the strip: a notch over the party wall is two gables (hasebroek-90-98, mieris-14-22, mieris-24-30); a half crown keeps its gable light under the outline', async () => {
  const {settleCrownHalves} = await import('./crownHalves.ts');
  const mk = () => ({designs: [
    {id: 'a', design: {fronts: [{gable: 'neck', crownAt: {from: 0.62, to: 1}, crownRise: 1.05}]}},
    {id: 'b', design: {fronts: [{gable: 'neck', crownAt: {from: 0, to: 0.38}, crownRise: 1.1}]}},
  ], plots: [{pandId: 'p1', design: 'a'}, {pandId: 'p2', design: 'b'}]}) as any;
  const two = mk(), out = settleCrownHalves(two, () => ({party: 16.8, a: 17.9, b: 17.8}));
  assert.equal(out[0].drawn, false);
  assert.equal(out[0].two, true);
  assert.equal(two.designs[0].design.fronts[0].crownHalf, undefined, 'two gables stay whole');
  const one = mk();
  assert.equal(settleCrownHalves(one, () => ({party: 18.2, a: 17.4, b: 17.5}))[0].drawn, true, 'the apex over the party wall: one gable');
  assert.equal(one.designs[1].design.fronts[0].crownHalf, 'right');
  const un = mk();
  assert.equal(settleCrownHalves(un, () => null)[0].drawn, true, 'no strip read: as round 20b');
});

test('8 coplanar (reij-8-24): a brick stripe whose foot lies under the plinth top starts at the plinth top; none is laid over the stone', async () => {
  const {brickStripeBlocks} = await import('../../buildingRecipe/brickStripes.ts');
  const z = [{rise: [0.25, 2.95] as [number, number], pitch: 0.3, stripe: 0.1}];
  const id = (x: number) => x;
  const before = brickStripeBlocks(z, 6, id), after = brickStripeBlocks(z, 6, id, undefined, 0.3);
  assert.equal(before[0].bottomM, 0.25);
  assert.equal(after[0].bottomM, 0.3);
  assert.equal(after[0].heightM, 0.05);
  assert.deepEqual(after.slice(1), before.slice(1), 'the stripes over the plinth are unchanged');
  assert.equal(brickStripeBlocks([{rise: [0.27, 2.95], pitch: 0.3, stripe: 0.06}], 6, id, undefined, 0.3)[0].bottomM, 0.57, 'a sliver under 4 cm is dropped');
});

test('7 cornice shadow band: a shaded wall band under a projecting cornice, stopped over an opening that reaches into it', async () => {
  const {CORNICE_SHADOW_BAND} = await import('../../buildingRecipe/fit.ts');
  assert.deepEqual({...CORNICE_SHADOW_BAND}, {minDepthM: 0.15, share: 1, minM: 0.15, maxM: 0.35, depthM: 0.05, shadow: 0.6});
  assert.ok(CORNICE_SHADOW_BAND.depthM > 0.045, 'proud of a 4.5 cm brick stripe, so the stripe face lies inside it');
});
