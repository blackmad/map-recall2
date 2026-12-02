/**
 * Round 20, second half (David 2026-12-02): bilder-52-58 "windows are off here" (the window settle) and bast-18-30
 * "missing arched detailing over windows" (the arch ring tone).
 */
import test from 'node:test';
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
