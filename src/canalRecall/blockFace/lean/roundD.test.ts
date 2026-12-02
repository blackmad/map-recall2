/**
 * Lean faces Round D: settles onto an accepted round's intent, no re-author. Ridge cap under a measured gable
 * (ridgeCap.ts), gable count from the strip's peaks (gableCount.ts), tower read over a rooftop canopy, pale dormers against
 * a blown sky (crownAnchor.ts) and the shopfront guard (groundRun.ts). Each is silent (byte-identical) without its trigger.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {settleRidgeCap, type RidgeSkylines} from './ridgeCap.ts';
import {settleGableCount, skylinePeaks} from './gableCount.ts';
import {paleDormerRuns, settleStripDormers, towerShown, type PlotSkylines, type Skyline} from './crownAnchor.ts';
import {guardShopfronts, settleGroundRuns, type GroundPlot, type GroundRead} from './groundRun.ts';
import type {FaceDesigns} from './designs.ts';

const sky = (tops: (number | null)[], o: Partial<Skyline> = {}): Skyline => ({tops, stepM: 0.1, ...o});
const plot = (pandId: string, eavesM: number, strip: (number | null)[], drawn: (number | null)[], o: Partial<RidgeSkylines> = {}): RidgeSkylines =>
  ({pandId, eavesM, strip: sky(strip), drawn: sky(drawn), roofMaxM: Math.max(...strip.filter((v): v is number => v !== null)), stripTopM: 30, ...o});
/** A gable of `apex` over the eaves across columns [a, b) of `n`, `base` elsewhere. */
const gable = (eaves: number, apex: number, n: number, a: number, b: number, base: number) =>
  Array.from({length: n}, (_, i) => i < a || i >= b ? +(eaves + base).toFixed(2) : +(eaves + apex * (1 - Math.abs(i - (a + b - 1) / 2) / ((b - a) / 2))).toFixed(2));

/** One type `t` over `pands`, its crown `main` and a roof. */
function typed(pands: string[], crown: Record<string, unknown>, roof: Record<string, unknown> = {material: 'red-tile', source: 'front'}, body: Record<string, unknown> = {}): FaceDesigns {
  return {face: 't', street: 't', sources: [], continuity: {} as FaceDesigns['continuity'],
    designs: [{id: 't', type: {id: 't', crowns: {main: crown}, roof, body, palettes: {}} as never}],
    plots: pands.map(p => ({pandId: p, slug: p, address: p, groundFloor: 'residential', design: 't'}) as never)} as unknown as FaceDesigns;
}
const typeOf = (fd: FaceDesigns) => fd.designs[0].type as unknown as {roof: Record<string, unknown>; crowns: Record<string, Record<string, unknown>>; grounds?: Record<string, unknown>};

// --- 1. Ridge cap ---------------------------------------------------------------------------------------------------

test('ridge cap (heije-40-56 Round C): a 2.1 m attic beside measured gables comes down under them', () => {
  const pands = ['p1', 'p2'], fd = typed(pands, {gable: 'point', crownAt: {from: 0.34, to: 0.95}, crownRise: 0.78});
  // Strip: the gable 2.4 m over the eaves on the crown span, open sky (wall top 0.1 m) beside it; render: a 2.1 m roof face.
  const strip = gable(13.27, 2.4, 60, 20, 57, 0.1), drawn = gable(13.27, 2.5, 60, 20, 57, 2.15);
  const s = settleRidgeCap(fd, pands.map(p => plot(p, 13.27, strip, drawn, {topStoreyM: 3})));
  assert.equal(s.length, 1);
  assert.equal(s[0].drawn, true);
  assert.equal(typeOf(fd).roof.rise, 0.3);
  assert.match(s[0].receipt, /roof\.rise unstated \(3DBAG attic\) -> 0\.3/);
});

test('ridge cap: never over the strip\'s own shoulders, and never within proudM of the apex', () => {
  const fd = typed(['p1'], {gable: 'neck', crownAt: {from: 0.5, to: 1}, crownRise: 0.9});
  // The strip shows a 1.5 m roof face beside the gable (3.4 m apex), the render 2.5 m: the cap is the strip's 1.5 m.
  const s = settleRidgeCap(fd, [plot('p1', 14.22, gable(14.22, 3.4, 60, 30, 60, 1.5), gable(14.22, 3.1, 60, 30, 60, 2.5), {topStoreyM: 3.36})]);
  assert.equal(s[0].drawn, true);
  assert.equal(typeOf(fd).roof.rise, +(1.5 / 3.36).toFixed(2));
});

test('ridge cap: silent where the roof already sits at the strip, the gable is unmeasured, or the roof carries its dormers (byte-identical)', () => {
  const strip = gable(13.27, 2.4, 60, 20, 57, 0.9);
  const low = typed(['p1'], {gable: 'point', crownAt: {from: 0.34, to: 0.95}, crownRise: 0.78}), b1 = JSON.stringify(low);
  assert.deepEqual(settleRidgeCap(low, [plot('p1', 13.27, strip, gable(13.27, 2.5, 60, 20, 57, 0.94))]), []);
  assert.equal(JSON.stringify(low), b1);
  // 3DBAG's roof max disagrees with the strip's apex (a branch): no measured gable, nothing capped.
  const branch = typed(['p1'], {gable: 'point', crownAt: {from: 0.34, to: 0.95}, crownRise: 0.78}), b2 = JSON.stringify(branch);
  assert.deepEqual(settleRidgeCap(branch, [plot('p1', 13.27, gable(13.27, 2.4, 60, 20, 57, 0.1), gable(13.27, 2.5, 60, 20, 57, 2.15), {roofMaxM: 19})]), []);
  assert.equal(JSON.stringify(branch), b2);
  const floor = typed(['p1'], {gable: 'point', crownAt: {from: 0.34, to: 0.95}, crownRise: 0.78}, {material: 'slate', source: 'front', dormerFloor: true}), b3 = JSON.stringify(floor);
  const s = settleRidgeCap(floor, [plot('p1', 13.27, gable(13.27, 2.4, 60, 20, 57, 0.1), gable(13.27, 2.5, 60, 20, 57, 2.15))]);
  assert.equal(s.filter(x => x.drawn).length, 0);
  assert.equal(JSON.stringify(floor), b3);
  // A cornice front: no gable to measure.
  const cornice = typed(['p1'], {gable: 'cornice'}), b4 = JSON.stringify(cornice);
  assert.deepEqual(settleRidgeCap(cornice, [plot('p1', 13.27, Array(60).fill(13.4), Array(60).fill(15.4))]), []);
  assert.equal(JSON.stringify(cornice), b4);
});

// --- 2. Gable count -------------------------------------------------------------------------------------------------

/** mieris-24-30 plots 3 | 4: a neck gable on each side of the party wall, 3.4 m over the eaves, 2.6 m at the wall between. */
const twinStrip = () => {
  const left = Array.from({length: 62}, (_, i) => i < 33 ? 14.0 : +(14.22 + (i < 48 ? 2.4 + (i - 33) * 0.067 : 3.4 - (i - 47) * 0.057)).toFixed(2));
  const right = [...left].reverse();
  return {left, right};
};

test('gable peaks: twin gables either side of a party wall read as two peaks with the notch between', () => {
  const {left, right} = twinStrip();
  const peaks = skylinePeaks([plot('a', 14.22, left, left), plot('b', 14.22, right, right)]);
  assert.equal(peaks.length, 2);
  assert.deepEqual(peaks.map(p => p.plot), [0, 1]);
  assert.ok(peaks.every(p => p.prominenceM >= 0.5), JSON.stringify(peaks));
});

test('gable count (mieris-24-30 Round C): twin gables drawn as one over the party wall split back to one each', () => {
  const {left, right} = twinStrip();
  const fd = typed(['p3', 'p4'], {gable: 'neck', crownAt: {from: 0.54, to: 1}, crownRise: 0.94, crownHalf: 'left'});
  typeOf(fd).crowns.right = {gable: 'neck', crownAt: {from: 0, to: 0.38}, crownRise: 0.94, crownHalf: 'right'};
  (fd.plots[1] as {placement?: unknown}).placement = {crown: 'right'};
  const s = settleGableCount(fd, [plot('p3', 14.22, left, left), plot('p4', 14.22, right, right)]);
  assert.equal(s.length, 1);
  assert.equal(s[0].drawn, true);
  const c = typeOf(fd).crowns, l = c[(fd.plots[0].placement as {crown: string}).crown], r = c[(fd.plots[1].placement as {crown: string}).crown];
  assert.equal(l.crownHalf, undefined);
  assert.equal(r.crownHalf, undefined);
  assert.equal((l.crownAt as {to: number}).to, 1);
  assert.equal((r.crownAt as {from: number}).from, 0);
  assert.ok((l.crownAt as {from: number}).from > 0.4 && (r.crownAt as {to: number}).to < 0.6, JSON.stringify([l.crownAt, r.crownAt]));
});

test('gable count: twins within one plot drawn as one crown take crownGroups over the bay axes', () => {
  const tops = Array.from({length: 80}, (_, i) => {
    const g = (c: number) => Math.max(0, 2.4 - Math.abs(i - c) * 0.16);
    return +(14 + Math.max(0.1, g(20), g(60))).toFixed(2);
  });
  const fd = typed(['p1'], {gable: 'point', crownRise: 0.8}, undefined, {bays: 4});
  const s = settleGableCount(fd, [plot('p1', 14, tops, tops)]);
  assert.equal(s.length, 1, JSON.stringify(s));
  const c = typeOf(fd).crowns[(fd.plots[0].placement as {crown: string}).crown];
  assert.deepEqual(c.crownGroups, [{from: 0, to: 1}, {from: 2, to: 3}]);
});

test('gable count: silent on a single gable, on twins already drawn as two, and on a lower dormer beside a gable (byte-identical)', () => {
  const one = gable(14, 2.4, 60, 10, 50, 0.1);
  const single = typed(['p1'], {gable: 'point', crownRise: 0.8}, undefined, {bays: 3}), b1 = JSON.stringify(single);
  assert.deepEqual(settleGableCount(single, [plot('p1', 14, one, one)]), []);
  assert.equal(JSON.stringify(single), b1);
  const {left, right} = twinStrip();
  const two = typed(['p3', 'p4'], {gable: 'neck', crownAt: {from: 0.54, to: 1}, crownRise: 0.9}), b2 = JSON.stringify(two);
  assert.deepEqual(settleGableCount(two, [plot('p3', 14.22, left, left), plot('p4', 14.22, right, right)]), []);
  assert.equal(JSON.stringify(two), b2);
  // A 1.4 m dormer beside a 2.4 m gable: no twin (heights differ).
  const dormer = one.map((v, i) => i >= 52 && i < 58 ? 15.4 : v);
  const gd = typed(['p1'], {gable: 'point', crownAt: {from: 0.15, to: 0.85}, crownRise: 0.8}, undefined, {bays: 3}), b3 = JSON.stringify(gd);
  assert.deepEqual(settleGableCount(gd, [plot('p1', 14, dormer, dormer)]), []);
  assert.equal(JSON.stringify(gd), b3);
});

// --- 3. Tower over a rooftop canopy ---------------------------------------------------------------------------------

test('tower (ruysdael-59-99): a stair tower in a rooftop canopy reads; a canopy alone is no tower', () => {
  // 40 m plot: a canopy 2.8 m over the eaves on most of it, the 6.3 m tower 4 m wide in it, the plot ends low.
  const tops = Array.from({length: 400}, (_, i) => i < 20 ? 15.3 : i >= 180 && i < 220 ? 20.3 : 16.8);
  assert.ok(towerShown(plot('p', 14.01, tops, tops) as PlotSkylines));
  // A canopy over 60 % of the plot, the rest at the eaves: wider than any tower.
  const canopy = Array.from({length: 400}, (_, i) => i < 240 ? 16.8 : 14.1);
  assert.ok(!towerShown(plot('p', 14.01, canopy, canopy) as PlotSkylines));
});

// --- 4. Pale dormers against a blown sky -----------------------------------------------------------------------------

test('pale dormers (hooch-8-22): a white dormer against a blown sky is read on the band fill, not the skyline', () => {
  // Skyline: the gable on 0.04-0.56, open sky (the wall top 0.3 m) elsewhere, the dormer is sky on it.
  const tops = gable(14.52, 2.2, 80, 3, 45, 0.3);
  const fill = Array.from({length: 80}, (_, i) => i < 45 ? 0.6 : i >= 52 && i < 72 ? 0.3 : 0.06);
  const s: PlotSkylines = {pandId: 'p1', eavesM: 14.52, strip: sky(tops, {fill, edges: Array(80).fill(0.05)}), drawn: sky(tops), roofMaxM: 16.8, stripTopM: 30};
  const runs = paleDormerRuns(s, [{from: 0.04, to: 0.56}]);
  assert.equal(runs.length, 1);
  assert.ok(runs[0].from >= 0.6 && runs[0].to <= 0.92, JSON.stringify(runs));
  // The anchor's dormer comes back on the fill where edges are too faint.
  const anchor = typed(['p1'], {gable: 'point', crownAt: {from: 0.04, to: 0.56}, crownRise: 0.8, dormers: 1, dormerAt: [{from: 0.65, to: 0.9}], dormerStyle: 'flat'});
  const fd = typed(['p1'], {gable: 'point', crownAt: {from: 0.04, to: 0.56}, crownRise: 0.8});
  const d = settleStripDormers(fd, [s], {roofSeen: () => undefined, anchor});
  assert.equal(d.filter(x => x.drawn).length, 1, JSON.stringify(d));
  // Open sky only (no fill over the quiet columns): nothing read, byte-identical.
  const open: PlotSkylines = {...s, strip: sky(tops, {fill: fill.map((v, i) => i < 45 ? v : 0.06), edges: Array(80).fill(0.05)})};
  const none = typed(['p1'], {gable: 'point', crownAt: {from: 0.04, to: 0.56}, crownRise: 0.8}), b = JSON.stringify(none);
  assert.deepEqual(settleStripDormers(none, [open], {roofSeen: () => true}), []);
  assert.equal(JSON.stringify(none), b);
});

// --- 5. Shopfront guard ---------------------------------------------------------------------------------------------

/** Three own-design plots with ground fronts. */
function grounds(kinds: ('pui' | 'wall')[], colours: string[]): FaceDesigns {
  return {face: 't', street: 't', sources: [], continuity: {} as FaceDesigns['continuity'],
    designs: kinds.map((k, i) => ({id: `d${i}`, design: {fronts: [{id: 'front0', storeys: 4, groundFront: {kind: k, bays: ['door', 'window'], colour: colours[i]}}], palette: {}, notes: []} as never})),
    plots: kinds.map((_, i) => ({pandId: `p${i}`, slug: `p${i}`, address: `p${i}`, groundFloor: 'residential', design: `d${i}`}) as never)} as unknown as FaceDesigns;
}
const gplots: GroundPlot[] = [0, 1, 2].map(i => ({pandId: `p${i}`, design: `d${i}`, storeyHeightsM: [3.9, 3.2, 3.2, 3.1], groundStoreys: 1}));
const reads: GroundRead[] = [0, 1, 2].map(() => ({colour: [120, 80, 60], topM: null}));

test('ground run (honthorst-42-50): a house ground never takes a shopfront\'s white in a run', () => {
  const fd = grounds(['pui', 'pui', 'wall'], ['#f2efe6', '#f2efe6', '#7a4a36']);
  const s = settleGroundRuns(fd, gplots, reads);
  assert.equal(s.length, 1);
  assert.equal((fd.designs[2].design!.fronts[0] as unknown as {groundFront: {colour: string}}).groundFront.colour, '#7a4a36');
  assert.match(s[0].receipt, /does not take a shopfront's finish/);
  // Same kinds still share one finish (byte-identical to before Round D).
  const walls = grounds(['wall', 'wall', 'wall'], ['#7a4a36', '#7a4a36', '#6a3a26']);
  settleGroundRuns(walls, gplots, reads);
  assert.equal((walls.designs[2].design!.fronts[0] as unknown as {groundFront: {colour: string}}).groundFront.colour, '#7a4a36');
});

test('shopfront guard: a settle that makes a house ground a shopfront is undone unless the front read says shop', () => {
  const before = grounds(['wall', 'wall', 'wall'], ['#7a4a36', '#7a4a36', '#7a4a36']), fd = grounds(['wall', 'wall', 'wall'], ['#7a4a36', '#7a4a36', '#7a4a36']);
  const g1 = (fd.designs[1].design!.fronts[0] as unknown as {groundFront: Record<string, unknown>});
  g1.groundFront = {kind: 'pui', bays: ['glazed-door', 'window'], colour: '#f2efe6'};
  const r = guardShopfronts(before, fd);
  assert.equal(r.length, 1);
  assert.deepEqual(g1.groundFront, {kind: 'wall', bays: ['door', 'window'], colour: '#7a4a36'});
  // The front read says shop: kept.
  const fd2 = grounds(['wall', 'pui', 'wall'], ['#7a4a36', '#f2efe6', '#7a4a36']);
  assert.deepEqual(guardShopfronts(before, fd2, p => p === 'p1' ? true : undefined), []);
  // Nothing introduced: byte-identical.
  const same = grounds(['pui', 'wall', 'wall'], ['#f2efe6', '#7a4a36', '#7a4a36']), b = JSON.stringify(same);
  assert.deepEqual(guardShopfronts(grounds(['pui', 'wall', 'wall'], ['#f2efe6', '#7a4a36', '#7a4a36']), same), []);
  assert.equal(JSON.stringify(same), b);
});

test('gable apex (bellamy-113-121): one variant\'s apexes read 0.5 m apart are no reading (byte-identical)', async () => {
  const {settleGableApex} = await import('./crownAnchor.ts');
  const fd = typed(['p1', 'p2'], {gable: 'step', crownAt: {from: 0.2, to: 0.5}, crownRise: 0.54});
  const g = (apex: number) => gable(14.6, apex, 60, 12, 30, 0.1), b = JSON.stringify(fd);
  const s = settleGableApex(fd, [plot('p1', 14.6, g(2.47), g(2.9)), plot('p2', 14.6, g(1.95), g(2.9))]);
  assert.equal(s.filter(x => x.drawn).length, 0);
  assert.match(s[0].receipt, /read 0\.\d+ m apart/);
  assert.equal(JSON.stringify(fd), b);
});

// --- Round D sweep: apex and gable-count guards (vermeer-35-53, honthorst-30-40, heije-41-53, miereveld-1-13) ---------

test('gable apex (vermeer-35-53 126885): a strip "apex" no higher than the crown\'s feet is a pale gable read as sky', async () => {
  const {settleGableApex} = await import('./crownAnchor.ts');
  const fd = typed(['p1'], {gable: 'point', crownRise: 0.6}), b = JSON.stringify(fd);
  const s = settleGableApex(fd, [plot('p1', 12.3, gable(12.3, 1.25, 60, 10, 50, 3.05), gable(12.3, 3.47, 60, 0, 60, 0), {roofMaxM: 13.6})]);
  assert.equal(s.filter(x => x.drawn).length, 0);
  assert.match(s[0].receipt, /as high as the apex/);
  assert.equal(JSON.stringify(fd), b);
});

test('gable apex (vermeer-35-53 121461): a point standing a sliver over its feet is no apex to raise to', async () => {
  const {settleGableApex} = await import('./crownAnchor.ts');
  const fd = typed(['p1'], {gable: 'point', crownRise: 1}), b = JSON.stringify(fd);
  const s = settleGableApex(fd, [plot('p1', 8.61, Array.from({length: 60}, (_, i) => +(12.67 + (i >= 10 && i < 50 ? 0.3 * (1 - Math.abs(i - 29.5) / 20) : 0)).toFixed(2)), Array(60).fill(11.07), {roofMaxM: 13})]);
  assert.equal(s.filter(x => x.drawn).length, 0);
  assert.match(s[0].receipt, /no point peaks there/);
  assert.equal(JSON.stringify(fd), b);
});

test('gable apex (miereveld-1-13): a gable whose feet stand under the drawn eaves is not lowered (it would only flatten)', async () => {
  const {settleGableApex} = await import('./crownAnchor.ts');
  const fd = typed(['p1'], {gable: 'point', crownRise: 0.95}), b = JSON.stringify(fd);
  const s = settleGableApex(fd, [plot('p1', 13, gable(11, 5.3, 60, 0, 60, 0), gable(13, 4.05, 60, 0, 60, 0), {roofMaxM: 16.3})]);
  assert.equal(s.filter(x => x.drawn).length, 0);
  assert.match(s[0].receipt, /under the drawn eaves/);
  assert.equal(JSON.stringify(fd), b);
});

test('gable apex (honthorst-30-40, heije-41-53): a neighbour drawing the same gable at the same rise keeps the series line', async () => {
  const {settleGableApex} = await import('./crownAnchor.ts');
  const twins = () => { const fd = typed(['p1', 'p2'], {gable: 'point', crownRise: 1}); typeOf(fd).crowns.twin = {gable: 'point', crownRise: 1}; (fd.plots[1] as {placement?: unknown}).placement = {crown: 'twin'}; return fd; };
  const low = gable(14, 1.9, 60, 0, 60, 0), drawn = gable(14, 2.5, 60, 0, 60, 0);
  // Only p1 reads low; p2 reads as drawn: one series, not settled.
  const one = twins(), b = JSON.stringify(one);
  const s = settleGableApex(one, [plot('p1', 14, low, drawn), plot('p2', 14, drawn, drawn)]);
  assert.equal(s.filter(x => x.drawn).length, 0);
  assert.match(s[0].receipt, /one series, one apex line/);
  assert.equal(JSON.stringify(one), b);
  // Both read low the same way: both settle.
  const both = twins();
  assert.equal(settleGableApex(both, [plot('p1', 14, low, drawn), plot('p2', 14, low, drawn)]).filter(x => x.drawn).length, 2);
  assert.ok((typeOf(both).crowns.main.crownRise as number) < 1 && (typeOf(both).crowns.twin.crownRise as number) < 1);
});

test('gable count (miereveld-1-13 079958): a roof rising to the party wall is no twin of the plot\'s gable', () => {
  // p0 lower and flat; p1 opens with a slope falling from its party wall, then its one central gable.
  const p0 = Array(40).fill(12.0);
  const p1 = Array.from({length: 104}, (_, i) => +(i < 45 ? 13.5 - i * 0.08 : 11 + Math.max(-1.1, 2.3 - Math.abs(i - 72) * 0.17)).toFixed(2));
  const fd = typed(['p0', 'p1'], {gable: 'point', crownRise: 0.63}, undefined, {bays: 4}), b = JSON.stringify(fd);
  const s = settleGableCount(fd, [plot('p0', 11, p0, p0), plot('p1', 11, p1, p1)]);
  assert.equal(s.filter(x => x.drawn).length, 0, JSON.stringify(s));
  assert.match(s[0]?.receipt ?? '', /party wall/);
  assert.equal(JSON.stringify(fd), b);
});
