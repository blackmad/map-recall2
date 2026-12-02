/**
 * Round 20, second half (David 2026-12-02): bilder-52-58 "windows are off here" (the window settle) and bast-18-30
 * "missing arched detailing over windows" (the arch ring tone).
 */
import test from 'node:test';
import fs from 'node:fs';
import assert from 'node:assert/strict';
import {poolPlotStoreys, settleWindows, type FrontWindowReading, type WindowsReading} from './windowSize.ts';
import {ringOverWindow, settleArchTones, type Rgb, type Sampler} from './archTone.ts';
import type {FaceDesigns} from './designs.ts';

const storeys = (vals: (number | null)[], head = 0.85) => vals.map((h, k) => h === null ? null : {storey: k + 1, heightM: 3, sillM: 0, headM: 0, heightShare: h, headShare: head});
const W = (vals: (number | null)[], head?: number, w = 1.4): WindowsReading => ({windowM: w, count: 2, runsM: [], storeys: storeys(vals, head)});
const R = (pand: string, front: number, strip: WindowsReading, drawn: WindowsReading): FrontWindowReading => ({pandId: pand, design: 'own', front, widthM: 7.8, strip, drawn});

test('bilder-52-58: taller windows settle on half the plots when the median is clearly off (one plot under a balcony rail)', () => {
  const drawn = W([0.57, 0.56, 0.53, 0.53, 0.5]);
  const rs = [R('a', 0, W([0.86, null, 0.82, null, null]), drawn), R('b', 0, W([0.6, null, 0.55, null, null]), drawn)];
  const s = settleWindows(rs, {storeys: 6, bays: 2});
  const wh = s.changes.windowHeights as number[];
  assert.ok(wh[1] >= 0.8 && wh[3] >= 0.8, JSON.stringify(s.changes));
  // A small median difference still needs the consensus.
  const near = settleWindows([R('a', 0, W([0.68, null, null, null, null]), drawn), R('b', 0, W([0.6, null, null, null, null]), drawn)], {storeys: 6, bays: 2});
  assert.equal(near.changes.windowHeights, undefined);
});

test('bilder-52-58: unread upper storeys follow three settled taller storeys; gaps always, the top only then', () => {
  const drawn = W([0.56, 0.56, 0.53, 0.53, 0.5]);
  const three = settleWindows([R('a', 0, W([0.74, 0.74, 0.74, null, null]), drawn)], {storeys: 6, bays: 2});
  assert.deepEqual(three.changes.windowHeights!.slice(1), [0.74, 0.74, 0.74, 0.74, 0.74]);
  assert.match(three.receipt, /storeys 4, 5 unread/);
  const gap = settleWindows([R('a', 0, W([0.74, null, 0.74, null, null]), drawn)], {storeys: 6, bays: 2});
  assert.equal(gap.changes.windowHeights![2], 0.74);
  assert.ok((gap.changes.windowHeights as number[])[4] < 0.6, 'the top storeys keep the kit default with two settled');
});

test('bilder-52-58: a window taller than its read head share keeps its height; the head rises (capped 0.9)', () => {
  const s = settleWindows([R('a', 0, W([0.81, 0.81, null, null, null], 0.64), W([0.53, 0.53, 0.53, 0.53, 0.5]))], {storeys: 6, bays: 2});
  assert.equal(s.changes.windowHeights![1], 0.81);
  assert.equal(s.changes.headLines![1], 0.89);
});

test('bilder-52-58: twin fronts of one plot pool their storey readings', () => {
  const drawn = W([0.56, 0.56, 0.53]);
  const [a, b] = poolPlotStoreys([R('p', 0, W([0.78, null, 0.7]), drawn), R('p', 1, W([0.7, 0.72, null]), drawn)]);
  assert.deepEqual(a.strip!.storeys.map(s => s?.heightShare ?? null), b.strip!.storeys.map(s => s?.heightShare ?? null));
  assert.equal(a.strip!.storeys[1]!.heightShare, 0.72);
  // Fronts drawing different storey bands are left alone.
  const other = W([0.56, 0.56]); other.storeys[0]!.heightM = 3.4;
  const [c] = poolPlotStoreys([R('p', 0, W([0.78, null]), drawn), R('p', 1, W([0.7, 0.72]), other)]);
  assert.equal(c.strip!.storeys[1], null);
});

const sampler = (ring: Rgb, wall: Rgb, headM: number): Sampler => (x, y) => y > headM + 0.02 && y < headM + 0.75 && x > -0.1 && x < 1.3 ? ring : wall;

test('bast-18-30: a darker ring over the strip windows turns a wall-coloured relieving ring into the band brick', () => {
  const r = ringOverWindow(sampler([0x85, 0x65, 0x41], [0xbb, 0x8b, 0x65], 10), 0, 1.2, 10, 8);
  assert.ok(r);
  assert.deepEqual(r!.ring, [0x85, 0x65, 0x41]);
  const fd = {designs: [{id: 'd2', design: {fronts: [{windowHead: {kind: 'relieving', storeys: [1, 2, 3], archRing: {colour: 'wall', style: 'solid'}}}], palette: {brick: '#bb8b65'}}}], plots: [{pandId: 'p', design: 'd2'}]} as unknown as FaceDesigns;
  const out = settleArchTones(fd, [{design: 'd2', front: 0, windows: [r!, r!, r!, r!]}]);
  assert.equal(out[0].mode, 'band');
  const d = fd.designs[0].design as any;
  assert.equal(d.fronts[0].windowHead.archRing.colour, 'band');
  assert.equal(d.palette.band, '#856541');
  assert.match(d.notes.at(-1), /lean arch tone/);
});

test('arch tone: a ring that reads as the wall stays, a stated band that is not the ring is read, not drawn, other heads untouched', () => {
  const same = {ring: [150, 110, 80] as Rgb, wall: [152, 112, 82] as Rgb}, dark = {ring: [120, 70, 50] as Rgb, wall: [180, 130, 100] as Rgb};
  const mk = (band?: string, kind = 'relieving', colour = 'wall') => ({designs: [{id: 'd', design: {fronts: [{windowHead: {kind, archRing: {colour}}}], palette: band ? {band} : {}}}], plots: [{pandId: 'p', design: 'd'}]}) as unknown as FaceDesigns;
  assert.equal(settleArchTones(mk(), [{design: 'd', front: 0, windows: [same, same, same]}])[0].mode, 'same');
  const fd = mk('#e0d0a0');
  assert.equal(settleArchTones(fd, [{design: 'd', front: 0, windows: [dark, dark, dark]}])[0].mode, 'read-not-drawn');
  assert.equal((fd.designs[0].design as any).fronts[0].windowHead.archRing.colour, 'wall');
  assert.equal(settleArchTones(mk(undefined, 'relieving', 'stone'), [{design: 'd', front: 0, windows: [dark, dark, dark]}]).length, 0);
  assert.equal(settleArchTones(mk(), [{design: 'd', front: 0, windows: [dark, dark]}]).length, 0, 'too few windows');
});

test('glassTone (David "sure"): validated with evidence, glossary line, windows only take the tint', async () => {
  const {validateIntent} = await import('../../buildingRecipe/intent.ts');
  const {KIT_GLOSSARY} = await import('./kitDigest.ts');
  assert.ok(KIT_GLOSSARY.some(l => l.startsWith('GLASS TONE')));
  const base = JSON.parse(fs.readFileSync('src/canalRecall/blockFace/lean/fixtures/hooch-8-22-r19-intent.json', 'utf8'));
  const h = base.houses.find((x: any) => x.design);
  const mk = (g: unknown) => ({...h.design, fronts: [{...h.design.fronts[0], glassTone: g}]});
  const probs = (g: unknown) => { try { validateIntent(mk(g) as any); return ''; } catch (e) { return (e as Error).message; } };
  assert.match(probs({colour: 'pale'}), /glassTone/);
  assert.match(probs({colour: '#c8d2d8'}), /glassTone/, 'needs evidence');
  assert.doesNotMatch(probs({colour: '#c8d2d8', evidence: 'net curtains'}), /glassTone/);
});

test('doorLeaf (mieris-14-22): the read settles span, panels, glazing, fanlight and arch by majority; the kit draws them', async () => {
  const {settleDoor, settleDoorLeaves} = await import('./doorRead.ts');
  const {doorLeafOpenings} = await import('../../buildingRecipe/fit.ts');
  const p = (n: number, o: Partial<import('./doorRead.ts').DoorReadPlot> = {}) => ({n, door: 'house-door' as const, spanM: 1.8, leaves: 2, panels: true, glazedUpper: 0.35, fanlightPanes: 2, arch: true, note: '', ...o});
  const s = settleDoor([p(1, {glazedUpper: 0}), p(2), p(3), p(4, {glazedUpper: 0}), p(5, {glazedUpper: 0.3})], 1.2)!;
  assert.deepEqual(s.fields, {span: 1.8, panels: true, glazedUpper: 0.35, fanlightPanes: 2, arch: true});
  // Near the kit's door and no agreement: nothing.
  assert.deepEqual(settleDoor([p(1, {spanM: 1.1, panels: false, glazedUpper: 0, fanlightPanes: 0, arch: false})], 1.2)!.fields, {});
  const fd = {designs: [{id: 'a', design: {fronts: [{doorBay: 1, doorReveal: {form: 'reveal', deep: 0.3}}]}}, {id: 'b', design: {fronts: [{doorBay: 0, doorArch: {span: 1.2, apex: 3}}]}}], plots: [{pandId: 'x', design: 'a'}, {pandId: 'y', design: 'b'}]} as any;
  const out = settleDoorLeaves(fd, new Map([['x', p(1)], ['y', p(2)]]), () => 1.2);
  assert.equal(out.length, 1);
  assert.deepEqual(fd.designs[0].design.fronts[0].doorLeaf, {span: 1.8, fanlightPanes: 2}, 'a reveal takes span and fanlight only');
  assert.equal(fd.designs[1].design.fronts[0].doorLeaf, undefined, 'an arched portiek keeps its own door');
  const ops = doorLeafOpenings({leaves: 2, panels: true, glazedUpper: 0.4}, 1, 0, 1.8, 2.5);
  assert.deepEqual(ops.map(o => o.id), ['door', 'door-glass']);
  assert.equal(ops[0].heightM, 1.5);
  assert.equal(ops[0].panels!.length, 2);
  assert.equal(ops[1].kind, 'window');
});

test('ground run (hals-5-19): neighbouring ground fronts reading one finish keep one ground top and one colour', async () => {
  const {settleGroundRuns, groundRuns} = await import('./groundRun.ts');
  const gf = (colour: string) => ({kind: 'pui', colour, bays: ['glazed-door', 'glazed-door']});
  const fd = {designs: [
    {id: 'a', design: {fronts: [{storeys: 4, storeyHeights: [3.83, 3.4, 3.1, 3.6], groundFront: gf('cream-painted')}]}},
    {id: 'b', design: {fronts: [{storeys: 4, storeyHeights: [4.42, 3.6, 3.4, 3.5], groundFront: gf('#d8cfb8')}]}},
    {id: 't', type: {body: {storeys: 4, storeyHeights: [4.25, 3.72, 3.4, 3.9]}, grounds: {main: {doorBay: 2}, fabriek: {groundFront: gf('cream-painted')}}}},
  ], plots: [{pandId: 'p1', design: 'a'}, {pandId: 'p2', design: 'b'}, {pandId: 'p3', design: 't', placement: {ground: 'fabriek'}}, {pandId: 'p4', design: 't'}]} as any;
  const cream: [number, number, number] = [125, 110, 92], brick: [number, number, number] = [55, 52, 41];
  const reads = [{colour: cream, topM: null}, {colour: cream, topM: 4.55}, {colour: cream, topM: 4.55}, {colour: brick, topM: 4.1}];
  const plots = [[3.9, 3.46, 3.16, 3.67], [4.29, 3.5, 3.3, 3.4], [4.3, 3.76, 3.44, 3.94], [4.3, 3.76, 3.44, 3.94]].map((h, i) => ({pandId: `p${i + 1}`, design: '', storeyHeightsM: h, groundStoreys: 1}));
  assert.deepEqual(groundRuns(fd, reads), [[0, 1, 2]], 'the brick ground with no ground front ends the run');
  const out = settleGroundRuns(fd, plots, reads);
  assert.equal(out[0].topM, 4.55);
  const a = fd.designs[0].design.fronts[0];
  assert.ok(Math.abs(a.storeyHeights[0] / 3.83 * 3.9 - 4.55) < 0.03, JSON.stringify(a.storeyHeights));
  assert.ok(a.storeyHeights[0] + a.storeyHeights[1] - 7.23 < 0.02, 'the eaves stay');
  assert.ok(fd.plots[2].placement.overrides.storeyHeights[0] > 4.4, 'a type plot moves by its placement');
  assert.equal(fd.designs[2].type.body.storeyHeights[0], 4.25, 'the type body (drawn on p4 too) stays');
  assert.equal(fd.designs[1].design.fronts[0].groundFront.colour, 'cream-painted');
  assert.match(fd.designs[0].design.notes.at(-1), /lean ground run/);
  // One outlier among agreeing lines is dropped; two lines that disagree fall back to the median drawn top.
  const again = () => JSON.parse(JSON.stringify(fd));
  assert.equal(settleGroundRuns(again(), plots, [{colour: cream, topM: 3.2}, {colour: cream, topM: 4.55}, {colour: cream, topM: 4.6}, null])[0].topM, 4.57);
  assert.equal(settleGroundRuns(again(), plots, [{colour: cream, topM: 3.2}, {colour: cream, topM: 4.55}, {colour: cream, topM: null}, null])[0].source, 'drawn');
  // Sun and shade on one stucco stay one finish; brick under it does not.
  const {otherFinish} = await import('./groundRun.ts');
  assert.equal(otherFinish([157, 145, 116], [118, 102, 83]), false);
  assert.equal(otherFinish([67, 54, 44], [118, 102, 83]), true);
});

test('crown halves (mieris-32-50 plots 5-6): two gables standing on one party wall become one gable over it', async () => {
  const {settleCrownHalves} = await import('./crownHalves.ts');
  const fd = {designs: [
    {id: 'd2', type: {body: {}, crowns: {gableRight: {gable: 'point', crownAt: {from: 0.62, to: 1}, crownRise: 0.81}}}},
    {id: 'own', design: {fronts: [{gable: 'point', crownAt: {from: 0, to: 0.38}, crownRise: 0.8}]}},
    {id: 'd4', type: {body: {}, crowns: {gableLeft: {gable: 'point', crownAt: {from: 0, to: 0.6}, crownRise: 0.55}}}},
  ], plots: [{pandId: 'p5', design: 'd2', placement: {crown: 'gableRight'}}, {pandId: 'p6', design: 'own'}, {pandId: 'p9', design: 'd4', placement: {crown: 'gableLeft'}}]} as any;
  const out = settleCrownHalves(fd);
  assert.equal(out.length, 1);
  assert.equal(fd.plots[0].placement.crown, 'gableRight-half-left');
  assert.equal(fd.designs[0].type.crowns['gableRight-half-left'].crownHalf, 'left');
  assert.equal(fd.designs[0].type.crowns.gableRight.crownHalf, undefined, 'the shared variant stays');
  assert.equal(fd.designs[1].design.fronts[0].crownHalf, 'right');
  assert.equal(fd.designs[1].design.fronts[0].crownRise, 0.81);
  // A gable on the party wall whose neighbour's gable stands away from it is left alone (p6 | p9 above).
  const m = JSON.parse(JSON.stringify(fd)); m.plots[0].placement.mirror = true; m.plots[0].placement.crown = 'gableRight';
  m.designs[1].design.fronts[0] = {gable: 'point', crownAt: {from: 0, to: 0.38}, crownRise: 0.8};
  assert.equal(settleCrownHalves(m)[0].drawn, false, 'a mirrored type plot is read, not drawn');
});

test('Round A glass read: a front without glassTone takes the strip glass with evidence; a stated one stays', async () => {
  const {settleGlassTones} = await import('./glassRead.ts');
  const fd = {designs: [{id: 'a', design: {fronts: [{}]}}, {id: 'b', design: {fronts: [{glassTone: {colour: '#c8d2d8', evidence: 'net curtains'}}]}}, {id: 't', type: {body: {}}}], plots: []} as any;
  const g = (design: string, samples = 500, windows = 6) => ({design, front: 0, glass: [0x81, 0x87, 0x7b] as [number, number, number], wall: [0x5e, 0x53, 0x44] as [number, number, number], samples, windows});
  const out = settleGlassTones(fd, [g('a'), g('b'), g('t'), g('t', 50)]);
  assert.deepEqual(out.map(x => x.design), ['a', 't']);
  assert.equal(fd.designs[0].design.fronts[0].glassTone.colour, '#81877b');
  assert.match(fd.designs[0].design.fronts[0].glassTone.evidence, /luminance 133 against the wall's 84/);
  assert.equal(fd.designs[1].design.fronts[0].glassTone.colour, '#c8d2d8');
  assert.equal(fd.designs[2].type.body.glassTone.colour, '#81877b');
});
