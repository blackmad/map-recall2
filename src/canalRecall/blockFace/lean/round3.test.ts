/**
 * Lean faces round 3: the front read (cornice line, wall family), the wall fit kept inside the family, and the compare
 * loop's patch engine.
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {fitWallColour} from '../wallFit.ts';
import {isLeaf} from '../../buildingRecipe/measureFacade.ts';
import {clampToFamily, eavesWithRead, FAMILY_BOX, inFamily, keepInFamily, labOfHex, type WallFamily} from './frontRead.ts';
import {applyPatches, describeForPatch, setPath, type Patch} from './comparePatch.ts';
import {designsFromIntent, expandToIntent} from './designs.ts';
import {houseIntents, validateBlockFace, type BlockFaceIntent} from '../intent.ts';

const lch = (lab: readonly number[]) => ({L: lab[0], C: Math.hypot(lab[1], lab[2]), hue: (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360});
const samples = JSON.parse(fs.readFileSync(new URL('../fixtures/wall-family-samples.json', import.meta.url), 'utf8')).samples as {face: string; plot: number; family: WallFamily; gains: number[] | null; pixels: [number, number, number][]}[];

test('the wall fit read red-brown and red-orange brick as olive, tan or near-black; the read family keeps it in its family', () => {
  for (const s of samples) {
    const opts = {leaf: isLeaf, ...(s.gains ? {gains: s.gains as [number, number, number]} : {})};
    const before = fitWallColour(s.pixels, opts)!, after = fitWallColour(s.pixels, {...opts, family: s.family})!;
    const b = lch(before.lab), a = lch(after.lab);
    // Before: outside the family David reads (nassau 3 hue 82 olive-tan, nassau 5 hue ~95 olive, bilder 1 L* ~19 near black, schuyt 3 hue ~70 tan).
    assert.equal(inFamily(before.lab, s.family), false, `${s.face} plot ${s.plot}: before ${before.hex} L${b.L.toFixed(0)} C${b.C.toFixed(0)} h${b.hue.toFixed(0)} already in ${s.family}`);
    assert.ok(inFamily(after.lab, s.family), `${s.face} plot ${s.plot}: after ${after.hex} L${a.L.toFixed(0)} C${a.C.toFixed(0)} h${a.hue.toFixed(0)} not in ${s.family}`);
    assert.equal(after.family?.name, s.family);
    // Red families: the hue is red of yellow (under 62 degrees), never the olive or tan the fit read.
    assert.ok(a.hue <= FAMILY_BOX[s.family as 'red-brown'].hue[1] && a.hue < b.hue, `${s.face} ${s.plot}: hue ${a.hue} vs ${b.hue}`);
  }
});

test('without a family the wall fit is unchanged (installed faces keep their colours)', () => {
  const s = samples[0], opts = {leaf: isLeaf};
  const a = fitWallColour(s.pixels, opts)!, b = fitWallColour(s.pixels, {...opts, family: undefined})!, c = fitWallColour(s.pixels, {...opts, family: 'painted'})!;
  assert.deepEqual(b, a);
  assert.deepEqual(c, a);
  assert.equal('family' in a, false);
});

test('clampToFamily lands in the box; keepInFamily leaves an in-family hex alone', () => {
  for (const f of ['red-orange', 'red-brown', 'brown', 'yellow', 'dark'] as const) for (const hex of ['#797053', '#342d2a', '#b8855b', '#4b452e', '#a8704f', '#cccccc']) {
    assert.ok(inFamily(clampToFamily(labOfHex(hex), f), f), `${hex} -> ${f}`);
  }
  assert.equal(keepInFamily('#a8704f', 'red-orange'), '#a8704f');
  assert.equal(keepInFamily('#797053', 'painted'), '#797053');
  assert.notEqual(keepInFamily('#797053', 'red-orange'), '#797053');
});

test('the read cornice replaces a skyline that read the roof, within bounds; a refused skyline is no bound', () => {
  // schuyt-18-34 plot 3: skyline 11.82 (roof slope over the cornice), read 10.9, lane 11.05.
  assert.equal(eavesWithRead({bagM: 11.28, skylineM: 11.82, useM: 11.82, why: 'skyline'}, 10.9).useM, 10.9);
  // plot 6: skyline 17.3 over branches was refused for 3DBAG 13.41; the read 10.9 is within 4 m of 3DBAG.
  assert.equal(eavesWithRead({bagM: 13.41, skylineM: 17.3, useM: 13.41, why: '3DBAG'}, 10.9).useM, 10.9);
  // a read far under a trusted skyline (a misread string course) is refused.
  assert.equal(eavesWithRead({bagM: 15, skylineM: 15.8, useM: 15.8, why: 'skyline'}, 9.5).useM, 15.8);
  assert.equal(eavesWithRead({bagM: 15, skylineM: null, useM: 15, why: '3DBAG'}, undefined).useM, 15);
});

// The round-3 record these patch tests were written on (own designs per plot); the face record was re-authored onto
// shared types for David's 2026-12-02 approval, which these tests do not describe.
const schuyt = (): BlockFaceIntent => JSON.parse(fs.readFileSync(new URL('./fixtures/schuyt-18-34-round3.json', import.meta.url), 'utf8'));

test('setPath sets nested values and removes with null', () => {
  const o: Record<string, unknown> = {a: {b: 1}};
  setPath(o, 'a.c.d', 2); setPath(o, 'a.b', null);
  assert.deepEqual(o, {a: {c: {d: 2}}});
});

test('patches: a field per plot, a wall hex refused, a split into house fronts, a shop restored with its ground use', () => {
  const fd = designsFromIntent(schuyt());
  const patches: Patch[] = [
    {op: 'set', plot: 3, design: null, front: null, scope: 'front', field: 'balconies.style', valueJson: '"stone-console"', why: 'stone slabs on consoles'},
    {op: 'set', plot: 2, design: null, front: null, scope: 'palette', field: 'brick', valueJson: '"#a0503a"', why: 'redder'},
    {op: 'split', plot: 4, houses: 2, why: 'two fronts'},
    {op: 'set', plot: 4, design: null, front: 1, scope: 'front', field: 'balconies', valueJson: 'null', why: 'the right front has no balconies'},
    {op: 'set', plot: 2, design: null, front: null, scope: 'front', field: 'gable', valueJson: '"no-such-gable"', why: 'bad value'},
  ];
  const {fd: out, outcomes} = applyPatches(fd, patches);
  const by = (k: number) => outcomes.find(o => o.patch === patches[k])!;
  assert.equal(by(1).applied, false);
  assert.match(by(1).why!, /measured/);
  assert.equal(by(2).applied, true);
  assert.equal(by(4).applied, false);
  const intent = validateBlockFace(JSON.parse(JSON.stringify(expandToIntent(out))));
  const h1 = intent.houses[3].design!;
  assert.equal(h1.fronts.length, 2);
  assert.ok(Math.abs(h1.fronts.reduce((s, f) => s + (f.share ?? 0), 0) - 1) < 0.01);
  assert.equal(by(3).applied, true);
  assert.equal(h1.fronts[1].balconies, undefined);
  assert.equal(by(0).applied, true);
  assert.equal(intent.houses[2].design!.fronts[0].balconies?.style, 'stone-console');
  assert.equal(houseIntents(intent).length, 7);
  assert.ok(describeForPatch(out).length > 100);
});

test('a shop restored with its ground use, in one unit (a shop ground without a shopfront is refused)', () => {
  const fd = designsFromIntent(schuyt());
  const own = fd.designs.find(d => d.id === fd.plots[1].design)!.design!;
  const shop = own.fronts[0].shopfront;
  assert.ok(shop);
  // To housing and back: the use and the shopfront travel together.
  const toHouse: Patch[] = [{op: 'set', plot: 2, design: null, front: null, scope: 'front', field: 'groundUse', valueJson: '"residential"', why: 'a house door'},
    {op: 'set', plot: 2, design: null, front: null, scope: 'front', field: 'shopfront', valueJson: 'null', why: 'a house door'}];
  const house = applyPatches(fd, toHouse);
  assert.deepEqual(house.outcomes.map(o => o.applied), [true, true]);
  assert.equal(house.fd.plots[1].groundFloor.use, 'residential');
  const lone: Patch[] = [{op: 'set', plot: 2, design: null, front: null, scope: 'front', field: 'groundUse', valueJson: '"shop"', why: 'display windows'}];
  assert.equal(applyPatches(house.fd, lone).outcomes[0].applied, false);
  const back = applyPatches(house.fd, [...lone, {op: 'set', plot: 2, design: null, front: null, scope: 'front', field: 'shopfront', valueJson: JSON.stringify(shop), why: 'display windows'}]);
  assert.deepEqual(back.outcomes.map(o => o.applied), [true, true]);
  assert.equal(back.fd.plots[1].groundFloor.use, 'shop');
});

test('patches the model writes without front/plot keys, coupled fields kept consistent, split shares the axes', () => {
  const fd = designsFromIntent(schuyt());
  const loose = (o: Record<string, unknown>) => o as unknown as Patch;
  const patches: Patch[] = [
    loose({op: 'set', plot: 3, scope: 'front', field: 'balconies', valueJson: JSON.stringify({storeys: [1, 2], bays: [1], style: 'guard', projecting: true}), why: 'a'}),
    loose({op: 'set', plot: 3, scope: 'front', field: 'balconies.style', valueJson: '"stone-console"', why: 'consoles'}),
    loose({op: 'split', plot: 4, houses: 2, why: 'two houses'}),
    loose({op: 'set', plot: 5, scope: 'front', field: 'storeys', valueJson: '5', why: 'one storey more', newEvidence: 'a fifth window row over the cornice the eaves read missed'}),
  ];
  const {fd: out, outcomes} = applyPatches(fd, patches);
  assert.deepEqual(outcomes.map(o => o.applied), [true, true, true, true], JSON.stringify(outcomes.filter(o => !o.applied)));
  const intent = expandToIntent(out);
  assert.equal(intent.houses[2].design!.fronts[0].balconies?.style, 'stone-console');
  assert.equal((intent.houses[2].design!.fronts[0].balconies as any).projecting, undefined);
  const before = fd.designs.find(d => d.id === fd.plots[3].design)!.design!.fronts[0].bays as number;
  assert.equal(intent.houses[3].design!.fronts[0].bays, Math.max(1, Math.round(before / 2)));
  assert.equal(intent.houses[4].design!.fronts[0].storeys, 5);
});

test('a named crown variant is patched in the type, never as a junk body key', () => {
  // nassau-162289 is authored as one shared type with named crown variants.
  const fd = designsFromIntent(JSON.parse(fs.readFileSync(new URL('../../../../scripts/block-face/faces/nassau-162289/intent.json', import.meta.url), 'utf8')));
  const t = fd.designs.find(d => d.type && Object.keys(d.type.crowns).length)?.type;
  assert.ok(t, 'nassau-162289 has a shared type with crowns');
  const id = fd.designs.find(d => d.type === t)!.id, name = Object.keys(t.crowns)[0];
  const {fd: out, outcomes} = applyPatches(fd, [{op: 'set', plot: null, design: id, front: null, scope: 'front', field: `crowns.${name}.crownRise`, valueJson: '1.2', why: 'taller'} as Patch]);
  assert.equal(outcomes[0].applied, true, outcomes[0].why);
  const t2 = out.designs.find(d => d.id === id)!.type!;
  assert.equal((t2.crowns[name] as Record<string, unknown>).crownRise, 1.2);
  assert.equal('crowns' in (t2.body as object), false);
});

test('crowns.<variant> paths are refused on one plot and for unknown variants', () => {
  const fd = designsFromIntent(schuyt());
  const r = applyPatches(fd, [{op: 'set', plot: 1, design: null, front: null, scope: 'front', field: 'crowns.big-gable.gable', valueJson: '"point"', why: 'x'} as Patch]);
  assert.equal(r.outcomes[0].applied, false);
  assert.match(r.outcomes[0].why!, /named variant|variant/);
});

test('a body field on one plot of a shared type overrides with its coupled fields (schuyt-18-34 approved record, plot 5 on type d2)', () => {
  const live: BlockFaceIntent = JSON.parse(fs.readFileSync(new URL('../../../../scripts/block-face/faces/schuyt-18-34/intent.json', import.meta.url), 'utf8'));
  const fd = designsFromIntent(live);
  assert.ok(fd.designs.find(d => d.id === fd.plots[4].design)!.type, 'plot 5 stands on a shared type');
  const five = {op: 'set', plot: 5, design: null, front: null, scope: 'front', field: 'storeys', valueJson: '5', why: 'one storey more', newEvidence: 'a fifth window row over the cornice the eaves read missed'} as Patch;
  const {fd: out, outcomes} = applyPatches(fd, [five]);
  assert.deepEqual(outcomes.map(o => o.applied), [true], JSON.stringify(outcomes));
  const o = out.plots[4].placement!.overrides as Record<string, unknown>;
  assert.equal(o.storeys, 5);
  for (const k of ['storeyHeights', 'windowHeights', 'headLines']) assert.equal((o[k] as number[]).length, 5, k);
  // A field with nothing coupled still overrides alone.
  const plain = applyPatches(fd, [{...five, field: 'windows', valueJson: '"sash"', newEvidence: undefined} as Patch]);
  assert.deepEqual(Object.keys(plain.fd.plots[4].placement!.overrides as object), ['windows']);
});
