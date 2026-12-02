/**
 * The roofline inventory map (rooflineRead.ts, Round E 2): elements read above the cornice become the approved
 * mieris-24-30 vocabulary (towers over axes, shouldered stepped crests with their pieces, mansard rise) on the plots
 * they stand on; what has no field is a schema limit; every skyline bump is claimed or the face is held.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {axesUnder, gableCrown, upperStoreyM, mapRoofline, measureGableOutline, measureGableShape, mergeCrests, normaliseRead1, rankLimits, ROOFLINE_READ1_SCHEMA, ROOFLINE_READ1_SYSTEM, skylineBumps, snapElements, unclaimedBumps, type RooflineElement, type RooflinePlot, type RooflineRead} from './rooflineRead.ts';
import type {BlockFaceIntent} from '../intent.ts';

const PPM = 40;
const el = (o: Partial<RooflineElement>): RooflineElement => ({kind: 'raised-block', x0M: 0, x1M: 1, topM: 16.7, shoulderM: 16.7, body: 'brick', outline: 'box', shoulders: 'none', steps: 0, crest: 'flat', pinnacles: false,
  crestColour: 'none', finial: false, belowCornice: false, windows: 1, windowWM: 1.1, windowHM: 1.5, windowSillM: 14.3, evidence: 'test', ...o});
const front = (extra: Record<string, unknown> = {}) => ({id: 'front0', gable: 'flat', storeys: 4, storeyHeights: [4, 3.3, 3.2, 3.1], bays: 3, dormers: 1, ...extra});

/** Frans van Mierisstraat 22-18 as Round A: two type plots (flat crown) and an own design with a neck crown. */
function face(): {intent: BlockFaceIntent; resolved: any[]; plots: RooflinePlot[]} {
  const intent = {houses: [
    {pandId: 'p22', type: {type: 'd1'}, rhythm: {citation: 'x'}},
    {pandId: 'p20', type: {type: 'd1'}},
    {pandId: 'p18', design: {fronts: [front({gable: 'neck', crownAt: {from: 0.62, to: 1}, crownRise: 0.87, crownNeckWidth: 0.78, crownCap: 'pediment', crownFinial: true})], roof: {rise: 0.82}}},
  ], types: [{id: 'd1', body: front(), roof: {material: 'slate', rise: 0.82, dormerFloor: true}, rhythm: {rows: 3}}]} as unknown as BlockFaceIntent;
  const resolved = [{fronts: [front()], palette: {wall: '#906551'}, roof: {material: 'slate', rise: 0.82}}, {fronts: [front()], palette: {wall: '#906551'}, roof: {material: 'slate', rise: 0.82}},
    {fronts: [front({gable: 'neck', crownAt: {from: 0.62, to: 1}})], palette: {wall: '#906551'}, roof: {rise: 0.82}}];
  const plots: RooflinePlot[] = [{pandId: 'p22', px: [0, 240], eavesM: 14.3}, {pandId: 'p20', px: [240, 496], eavesM: 14.29}, {pandId: 'p18', px: [496, 727], eavesM: 14.3}];
  return {intent, resolved, plots};
}

test('a raised block across a party wall: a tower over the axis under it on each plot, type plots become own designs', () => {
  const {intent, resolved, plots} = face();
  const read: RooflineRead = {roof: {kind: 'mansard', cover: 'slate'}, elements: [el({x0M: 3.33, x1M: 6.0}), el({x0M: 6.0, x1M: 8.5})]};
  const m = mapRoofline(intent, resolved, plots, PPM, read);
  const h = (intent as any).houses;
  assert.deepEqual(h[0].design.fronts[0].tower.bays, {from: 2, to: 2});
  assert.deepEqual(h[1].design.fronts[0].tower.bays, {from: 0, to: 0});
  assert.equal(h[0].design.fronts[0].tower.cap, 'flat');
  assert.equal(h[0].design.fronts[0].tower.lights, 'per-axis');
  assert.ok(Math.abs(h[0].design.fronts[0].tower.rise - 2.4 / (3.1 * 14.3 / 13.6)) < 0.02);
  assert.equal(h[0].type, undefined);
  assert.deepEqual(h[0].rhythm, {rows: 3, citation: 'x'});
  assert.equal(h[0].design.roof.rise, 0.82);
  assert.equal((intent as any).types.length, 0, 'a type no plot places is dropped');
  assert.equal(m.claims.filter(c => c.how === 'written').length, 2);
});

test('a plumb gable with a stepped crest: the shouldered crown with its pieces, the old neck fields cleared', () => {
  const {intent, resolved, plots} = face();
  const g = el({kind: 'gable', x0M: 15.75, x1M: 18.18, topM: 17.45, shoulderM: 16.6, outline: 'plumb', shoulders: 'scrolled', steps: 3, crest: 'point', finial: true, crestColour: 'dark-brick', windowHM: 1.6, windowSillM: 13.9});
  mapRoofline(intent, resolved, plots, PPM, {roof: {kind: 'mansard', cover: 'slate'}, elements: [g]});
  const f = (intent as any).houses[2].design.fronts[0];
  assert.equal(f.gable, 'shouldered');
  assert.deepEqual(f.shouldered, {shoulder: 2.3, rise: 0.85, steps: 3});
  assert.deepEqual(f.gableOrnament, {stepPinnacles: 'shoulders', finial: 'crab', crestFill: 'shade'});
  assert.deepEqual(f.crownAt, {from: 0.58, to: 1}, 'unmeasured, the stated 0.62 widens to the read within 0.5 m');
  assert.equal(f.crownEdge, 'none');
  assert.equal(f.cornice, undefined, 'a brick gable keeps the plot cornice (it runs on beside the gable)');
  assert.deepEqual(f.atticSize, {span: 1.1, rise: 1.6, sill: 0.0});
  for (const k of ['crownNeckWidth', 'crownCap', 'crownFinial', 'crownRise']) assert.equal(f[k], undefined, k);
});

test('pale tips on every tread are stepPinnacles; a neck with scrolls takes wings; a crown across a wall is two halves', () => {
  const a = gableCrown(el({kind: 'gable', outline: 'plumb', shoulderM: 16.6, topM: 17.5, steps: 4, pinnacles: true, tipsEqual: true, finial: true, crestColour: 'stone'}), 14.3, {from: 0, to: 1});
  assert.ok('crown' in a && a.crown.gableOrnament.stepPinnacles === true && a.crown.gableOrnament.crestFill === undefined);
  // mieris-14-22 (Round E 3): pieces read on the treads but not clearly equal are the approved claws and crab (E 1).
  const c = gableCrown(el({kind: 'gable', outline: 'plumb', shoulderM: 16.6, topM: 17.5, steps: 3, pinnacles: true, finial: true, crestColour: 'dark-brick'}), 14.3, {from: 0, to: 1});
  assert.ok('crown' in c);
  assert.deepEqual(c.crown.gableOrnament, {stepPinnacles: 'shoulders', finial: 'crab', crestFill: 'shade'});
  const b = gableCrown(el({kind: 'gable', outline: 'neck', shoulders: 'scrolled', topM: 17.5}), 14.3, {from: 0.2, to: 0.8});
  assert.ok('crown' in b && b.crown.gable === 'neck' && b.crown.gableOrnament.wings === 'scrolls');
  const {intent, resolved, plots} = face();
  mapRoofline(intent, resolved, plots, PPM, {roof: {kind: 'flat', cover: 'unseen'}, elements: [el({kind: 'gable', outline: 'point', x0M: 4.0, x1M: 8.0, topM: 17.5})]});
  const h = (intent as any).houses;
  assert.equal(h[0].design.fronts[0].crownHalf, 'left');
  assert.equal(h[1].design.fronts[0].crownHalf, 'right');
});

test('limits: a balustrade, a roof box, a whole-front block, a block starting below the cornice; a low block is the stated dormers', () => {
  const {intent, resolved, plots} = face();
  const m = mapRoofline(intent, resolved, plots, PPM, {roof: {kind: 'flat', cover: 'unseen'}, elements: [
    el({kind: 'balustrade', x0M: 0.5, x1M: 2}), el({kind: 'roof-box', x0M: 7, x1M: 8, body: 'glass'}), el({x0M: 12.4, x1M: 18.2, belowCornice: true}), el({x0M: 2.5, x1M: 3.5, topM: 15.3})]});
  const comps = m.limits.map(l => l.component);
  for (const c of ['roof balustrade', 'roof box', 'raised block over the whole front', 'cornice stop at a raised element']) assert.ok(comps.includes(c), c);
  assert.ok(m.claims.some(c => c.how === 'stated' && /dormers/.test(c.receipt)));
  assert.equal((intent as any).houses[0].type?.type, 'd1', 'nothing written on the low block plot');
});

test('a mansard stated by the roof is claimed, not rewritten; unstated it takes the plumb rise through the strip camera', () => {
  const {intent, resolved, plots} = face();
  const m = mapRoofline(intent, resolved, plots, PPM, {roof: {kind: 'mansard', cover: 'zinc'}, elements: [el({kind: 'mansard', x0M: 0, x1M: 18, topM: 15.3, body: 'zinc'})]});
  assert.equal(m.edits.length, 0);
  assert.equal(m.claims[0].how, 'stated');
  const f2 = face();
  (f2.intent as any).types[0].roof = {material: 'slate'};
  for (const x of f2.resolved) x.roof = {material: 'slate'};
  const cam = {standoffM: 10.8, heightM: 2.44};
  const m2 = mapRoofline(f2.intent, f2.resolved, f2.plots.map(p => ({...p, camera: cam})), PPM, {roof: {kind: 'mansard', cover: 'zinc'}, elements: [el({kind: 'mansard', x0M: 0, x1M: 12, topM: 15.65, body: 'zinc'})]});
  const rise = (f2.intent as any).types[0].roof.rise;
  assert.ok(rise > 0.6 && rise < 0.85, `rise ${rise}: 1.35 m seen is about 2.4 m plumb`);
  assert.equal((f2.intent as any).types[0].roof.material, 'zinc');
  assert.equal(m2.claims[0].how, 'written');
});

test('axes under a span follow bayWidths', () => {
  const ax = axesUnder({bays: 2, bayWidths: [1, 2]}, 0.33, 1)!;
  assert.deepEqual([ax.from, ax.to], [1, 1]);
  assert.ok(ax.edgeOff < 0.01);
  assert.equal(axesUnder({bays: 3}, 0.55, 1)!.from, 2);
});

test('skyline bumps, the claim and measured edges', () => {
  const tops = [...Array(10).fill(14.4), ...Array(15).fill(16.7), ...Array(5).fill(null), ...Array(10).fill(14.5)];
  const abstain = tops.map(t => t === null);
  const b = skylineBumps({pandId: 'p', px: [0, 160], eavesM: 14.3, tops, abstain}, PPM, 0.1);
  assert.equal(b.length, 1);
  assert.deepEqual([b[0].x0M, b[0].x1M], [1, 2.5]);
  assert.equal(unclaimedBumps(b, [el({x0M: 1.2, x1M: 2.4})]).length, 0);
  assert.equal(unclaimedBumps(b, [el({x0M: 3, x1M: 4})]).length, 1);
  const s = snapElements([el({x0M: 0.4, x1M: 2.4})], b, b);
  assert.equal(s.elements[0].x0M, 1);
  // A leafy column run is no bump.
  assert.equal(skylineBumps({pandId: 'p', px: [0, 160], eavesM: 14.3, tops, abstain: tops.map(() => true)}, PPM, 0.1).length, 0);
});

test('the crest read overrides a gable\'s pieces; limits rank across faces', () => {
  const r = mergeCrests({roof: {kind: 'flat', cover: 'unseen'}, elements: [el({kind: 'gable', x0M: 15.8, x1M: 18.2})]}, [{image: 1, x0M: 15.7, x1M: 18.2, steps: 3, shoulderPiece: 'claw', apexPiece: 'finial', tipsOnTreads: false, pieceColour: 'dark-brick', evidence: 'x'}]);
  assert.equal(r.read.elements[0].steps, 3);
  assert.equal(r.read.elements[0].shoulders, 'scrolled');
  assert.equal(r.read.elements[0].finial, true);
  const k = rankLimits([{face: 'a', limits: [{component: 'roof box', what: ''}, {component: 'x', what: ''}]}, {face: 'b', limits: [{component: 'roof box', what: ''}]}]);
  assert.deepEqual(k[0], {component: 'roof box', count: 2, faces: ['a', 'b']});
});

test('two gables of one kind on one front: crownGroups over their axes', () => {
  const {intent, resolved, plots} = face();
  const m = mapRoofline(intent, resolved, plots, PPM, {roof: {kind: 'flat', cover: 'unseen'}, elements: [el({kind: 'gable', outline: 'point', x0M: 12.5, x1M: 14.2, topM: 16}), el({kind: 'gable', outline: 'point', x0M: 16.4, x1M: 18.1, topM: 16})]});
  const f = (intent as any).houses[2].design.fronts[0];
  assert.deepEqual(f.crownGroups, [{from: 0, to: 0}, {from: 2, to: 2}]);
  assert.equal(f.crownAt, undefined);
  assert.equal(m.limits.length, 0);
});

test('gable outline from the strip: plumb sides on a steep wall gable read as a point; a spike is an apex piece; stated crownGroups kept', () => {
  const cols = Array.from({length: 40}, (_, k) => { const x = 10 + k * 0.1, d = Math.min(x - 10, 14 - x); return {xM: x + 0.05, top: 13.0 + 1.0 + Math.max(0, Math.min(d, 2) - 0.2) * 1.2}; });
  const m = measureGableOutline(el({kind: 'gable', outline: 'point', x0M: 10, x1M: 14, topM: 15.8}), cols, 13.0)!;
  assert.equal(m.element.outline, 'plumb');
  assert.ok(Math.abs(m.element.shoulderM - 14.0) < 0.3, `${m.element.shoulderM}`);
  const {intent, resolved, plots} = face();
  resolved[2].fronts[0].crownGroups = [{from: 0, to: 0}, {from: 2, to: 2}];
  const r = mapRoofline(intent, resolved, plots, PPM, {roof: {kind: 'flat', cover: 'unseen'}, elements: [el({kind: 'gable', outline: 'point', x0M: 12.5, x1M: 14.2, topM: 16, spike: true})]});
  assert.equal(r.claims[0].how, 'stated');
  const sp = gableCrown(el({kind: 'gable', outline: 'point', topM: 16, spike: true, apex: 'spike'}), 13.0, {from: 0.2, to: 0.8});
  assert.ok('crown' in sp);
  assert.deepEqual(sp.crown.gableOrnament, {apexPiece: 'spike', crestFill: 'shade'});
});

test('heije-40-56: a kneeler plateau the read stopped short of widens the gable; a plain apex is a tip, a crab only on a stepped crest', () => {
  // A 45-degree gable from a 0.7 m kneeler plateau, base 11.3-15.2; the read's span 11.6-14.9 sits inside it (measured strip profile).
  const cols = Array.from({length: 60}, (_, k) => { const x = 10.5 + k * 0.1 + 0.05, d = Math.min(x - 11.3, 15.2 - x);
    return {xM: x, top: d < 0 ? 13.0 + 1.2 : 13.0 + 0.7 + Math.max(0, d - 0.3)}; });
  const m = measureGableOutline(el({kind: 'gable', outline: 'point', x0M: 11.6, x1M: 14.9, topM: 15.4}), cols, 13.0)!;
  assert.equal(m.element.outline, 'plumb');
  assert.ok(Math.abs(m.element.shoulderM - 13.7) <= 0.1, `shoulder ${m.element.shoulderM}`);
  assert.ok(m.element.x0M <= 11.45 && m.element.x1M >= 15.05, `${m.element.x0M}-${m.element.x1M}`);
  const plain = gableCrown(el({kind: 'gable', outline: 'plumb', shoulderM: 13.7, topM: 15.3, finial: true, crestColour: 'stone'}), 13.0, {from: 0, to: 1});
  assert.ok(!('limit' in plain) && plain.limits.length === 0);
  assert.deepEqual(plain.crown.gableOrnament, {apexPiece: 'tip'});
  const stepped = gableCrown(el({kind: 'gable', outline: 'plumb', shoulderM: 13.7, topM: 15.3, steps: 3, finial: true}), 13.0, {from: 0, to: 1});
  assert.ok(!('limit' in stepped) && stepped.crown.gableOrnament.finial === 'crab');
});

/** A symmetric 45-degree gable from 0.5 m kneeler plateaus over a 5 m plot, eaves 13 m: base 10.2-14.8, apex 12.5 at 15.6. */
const kneelerCols = () => Array.from({length: 70}, (_, k) => { const x = 9.5 + k * 0.1 + 0.05, d = Math.min(x - 10.2, 14.8 - x);
  return {xM: x, top: d < 0 ? 13.0 : Math.min(13.0 + 0.5 + Math.max(0, d - 0.3), 15.6)}; });

test('Round E 3 measured gable shape: the strip gives apex, slope and the full base with its kneelers', () => {
  const s = measureGableShape(el({kind: 'gable', outline: 'point', x0M: 10.6, x1M: 14.4, topM: 15.4}), kneelerCols(), 13.0)!;
  assert.ok(s, 'measured');
  assert.ok(Math.abs(s.apexM - 15.6) <= 0.2, `apex ${s.apexM}`);
  assert.ok(Math.abs(s.slope - 1) <= 0.15, `slope ${s.slope}`);
  assert.ok(s.base[0] <= 10.4 && s.base[1] >= 14.6, `base ${s.base}`);
  assert.equal(measureGableShape(el({kind: 'gable', outline: 'plumb', steps: 3, x0M: 10.6, x1M: 14.4}), kneelerCols(), 13.0), null, 'a stepped crest is not a rake');
  assert.equal(measureGableShape(el({kind: 'gable', outline: 'point', x0M: 10.6, x1M: 14.4}), kneelerCols().map(c => ({...c, abstain: true})), 13.0), null, 'leaves measure nothing');
});

test('Round E 3 width rule: a stated span holding the read is kept; unmeasured, a read far past it keeps the stated side', () => {
  const kept = face();
  // p18 is 12.4-18.18 m; stated 0.62-1 is 15.98-18.18: a read inside it keeps it.
  mapRoofline(kept.intent, kept.resolved, kept.plots, PPM, {roof: {kind: 'flat', cover: 'unseen'}, elements: [el({kind: 'gable', outline: 'point', x0M: 16.1, x1M: 18.1, topM: 16})]});
  assert.deepEqual((kept.intent as any).houses[2].design.fronts[0].crownAt, {from: 0.62, to: 1});
  const far = face();
  // Unmeasured, a read running 2 m past the stated side is a tree or a dormer: the stated side stays.
  mapRoofline(far.intent, far.resolved, far.plots, PPM, {roof: {kind: 'flat', cover: 'unseen'}, elements: [el({kind: 'gable', outline: 'point', x0M: 14.0, x1M: 18.1, topM: 16})]});
  assert.deepEqual((far.intent as any).houses[2].design.fronts[0].crownAt, {from: 0.62, to: 1});
});

test('Round E 3 kneeler: a plumb crown wider than its measured rakes keeps the strip slope with a ledge at each shoulder', () => {
  const shape = {apexXM: 12.5, apexM: 15.6, slope: 1, foot: [10.5, 14.5] as [number, number], base: [10.2, 14.8] as [number, number], footM: 13.5, fit: 0.9, receipt: ''};
  const m = gableCrown(el({kind: 'gable', outline: 'plumb', x0M: 10.2, x1M: 14.8, shoulderM: 13.5, topM: 15.6, shape}), 13.0, {from: 0, to: 1}, undefined, undefined, {spanM: 4.6, upperM: 3});
  assert.ok('crown' in m);
  assert.equal(m.crown.gable, 'shouldered');
  assert.ok(m.crown.shouldered.kneeler > 0.1 && m.crown.shouldered.kneeler < 0.5, `kneeler ${m.crown.shouldered.kneeler}`);
});

test('Round E 3 one-call read: apexPiece and tipsEqual in the schema and prompt; normalised to finial, spike and apex', () => {
  const props = (ROOFLINE_READ1_SCHEMA as any).properties.elements.items.properties;
  assert.ok(props.apexPiece && props.tipsEqual && !props.finial);
  assert.match(ROOFLINE_READ1_SYSTEM, /apexPiece: /);
  assert.match(ROOFLINE_READ1_SYSTEM, /tipsEqual: /);
  const {finial: _f, ...base} = el({kind: 'gable'});
  const r = normaliseRead1({roof: {kind: 'flat', cover: 'unseen'}, elements: [{...base, apexPiece: 'spike'}, {...base, apexPiece: 'crab'}, {...base, apexPiece: 'none'}]});
  assert.deepEqual(r.elements.map(e => [e.finial, e.spike, e.apex]), [[false, true, 'spike'], [true, false, 'crab'], [false, false, 'none']]);
});

test('Round E 3 crownRise unit: a gabled front\'s top storey is fitted under eaves - 0.2, as fit.ts lays it out', () => {
  const f = {storeyHeights: [4.5, 2.85, 2.9, 2.87]};
  assert.ok(Math.abs(upperStoreyM(f, 14.1) - 2.87 * 14.1 / 13.12) < 1e-9);
  assert.ok(Math.abs(upperStoreyM(f, 14.1, true) - 2.87 * 13.9 / 13.12) < 1e-9, 'hasebroek-105-115 133637: 3.04 m, the kit\'s attic storey');
  // A measured point gable 2.16 m over 14.1 m eaves: crownRise x the kit's storey gives the strip apex back.
  const m = gableCrown(el({kind: 'gable', outline: 'point', topM: 16.26}), 14.1, {from: 0.03, to: 0.59}, undefined, undefined, {upperM: upperStoreyM(f, 14.1, true)});
  assert.ok('crown' in m && Math.abs(14.1 + m.crown.crownRise * upperStoreyM(f, 14.1, true) - 16.26) < 0.02);
});
