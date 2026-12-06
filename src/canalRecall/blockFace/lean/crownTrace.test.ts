/**
 * Round E 3: the traced crown (crownTrace.ts, Fable's gable consult) and the window head lines (topWindowLine.ts).
 * heije-40-56's gables are 45-degree points on kneelers, 2.3 m over the eaves; bellamy-127-141's heads read 0.62-0.73 of
 * the storey against 0.86 drawn; mieris-24-30's right gable stands behind a tree.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {corniceUnderCrown, outlineAt, settleCrownOutlines, simplify, traceOutline, twinOutlines, type TraceCol} from './crownTrace.ts';
import {settleWindowLines, skippedLines, storeyHead} from './topWindowLine.ts';
import type {FaceDesigns} from './designs.ts';
import type {FrontWindowReading, StoreyReading} from './windowSize.ts';

const E = 13;
/** Columns every 0.1 m over [x0, x0 + w]: a point of `rise` on 0.3 m kneelers, plus noise and a tree. */
function gable(x0: number, w: number, rise: number, o: {tree?: [number, number]; tooth?: number} = {}): TraceCol[] {
  return Array.from({length: Math.round(w / 0.1)}, (_, k) => {
    const xM = x0 + (k + 0.5) * 0.1, d = Math.abs(xM - x0 - w / 2), kneel = 0.3;
    let top = E + Math.max(kneel, rise - (rise - kneel) * d / (w / 2 - 0.3));
    if (o.tooth !== undefined && k === o.tooth) top += 0.4;
    const abstain = !!o.tree && xM >= o.tree[0] && xM <= o.tree[1];
    return {xM, top: abstain ? top + 1.5 : top, abstain};
  });
}

test('Douglas-Peucker keeps the corners, drops points within the tolerance', () => {
  assert.deepEqual(simplify([[0, 0], [1, 0.05], [2, 0], [3, 1], [4, 0]], 0.1), [[0, 0], [2, 0], [3, 1], [4, 0]]);
});

test('trace: a symmetric point from the strip, a lone tooth out, the peak and the kneelers kept', () => {
  const t = traceOutline(gable(10, 4, 2.3, {tooth: 8}), 10, 14, E)!;
  assert.ok(t.points.length >= 3 && t.points.length <= 8, JSON.stringify(t.points));
  assert.equal(t.points[0][0], 0); assert.equal(t.points.at(-1)![0], 1);
  assert.ok(Math.abs(outlineAt(t.points, 0.5) - 2.3) < 0.15, `peak ${outlineAt(t.points, 0.5)}`);
  assert.ok(Math.abs(outlineAt(t.points, 0.02) - 0.3) < 0.1);
  assert.ok(Math.abs(outlineAt(t.points, 0.25) - outlineAt(t.points, 0.75)) < 1e-9, 'mirrored');
  assert.ok(t.mirrored);
});

test('trace: one half behind a tree takes the other half mirrored; under 60% read is no trace', () => {
  const t = traceOutline(gable(0, 4, 2, {tree: [2.3, 3.9]}), 0, 4, E)!;
  assert.equal(t.mirrored, 'paired');
  assert.ok(Math.abs(outlineAt(t.points, 0.8) - outlineAt(t.points, 0.2)) < 1e-9);
  assert.equal(traceOutline(gable(0, 4, 2, {tree: [0.5, 3.5]}), 0, 4, E), null);
});

test('trace: bare branches over one rake (hasebroek-90-98 117879: read as spikes, not leaves) come off', () => {
  const cols = gable(0, 4, 2.3).map(c => c.xM > 0.4 && c.xM < 1.0 ? {...c, top: E + 2.6} : c);
  const t = traceOutline(cols, 0, 4, E)!;
  assert.ok(outlineAt(t.points, 0.15) < 1.2 && outlineAt(t.points, 0.85) < 1.2, JSON.stringify(t.points));
  assert.ok(Math.abs(outlineAt(t.points, 0.5) - 2.3) < 0.15);
});

test('trace: an asymmetric outline (both halves read, 0.6 m apart) is drawn as read', () => {
  const cols = gable(0, 4, 2).map(c => c.xM > 2.2 ? {...c, top: c.top! - 0.6} : c);
  assert.equal(traceOutline(cols, 0, 4, E)!.mirrored, null);
});

test('twins: one width, outlines that agree, both draw the cleaner', () => {
  const a = traceOutline(gable(0, 4, 2.3), 0, 4, E)!, b = traceOutline(gable(5, 4.1, 2.2, {tree: [7.3, 8.8]}), 5, 9.1, E)!;
  b.validShare = 0.7;
  const {receipts, pairs} = twinOutlines([{id: 'a', widthM: 4, trace: a}, {id: 'b', widthM: 4.1, trace: b}]);
  assert.equal(receipts.length, 1); assert.deepEqual(pairs, [['a', 'b']]);
  assert.deepEqual(b.points, a.points);
  const c = traceOutline(gable(0, 3, 1), 0, 3, E)!;
  assert.equal(twinOutlines([{id: 'a', widthM: 4, trace: a}, {id: 'c', widthM: 3, trace: c}]).pairs.length, 0);
});

test('cornice under the crown: level brick rows under it where beside the moulding swings stops it; a cornice on both runs on; no plot beside, no call', () => {
  // heije-41-53: moulding 210 over its shadow 38 beside the crown, brick 94-108 under it.
  const band = (yM: number) => yM > E - 0.15 ? 210 : yM > E - 0.45 ? 40 : 100;
  const lum = (xM: number, yM: number) => xM < 2 || xM > 6 ? band(yM) : 100;
  const c = corniceUnderCrown(lum, {x0M: 0, x1M: 8}, {x0M: 2, x1M: 6}, E)!;
  assert.equal(c.stops, true); assert.equal(c.under, 0); assert.ok(c.beside > 40);
  // mieris-24-30: the cornice runs on under the raised gables.
  assert.equal(corniceUnderCrown((_x, y) => band(y), {x0M: 0, x1M: 8}, {x0M: 2, x1M: 6}, E)!.stops, false);
  assert.equal(corniceUnderCrown(() => 200, {x0M: 0, x1M: 8}, {x0M: 2, x1M: 6}, E)!.stops, false);
  assert.equal(corniceUnderCrown(lum, {x0M: 0, x1M: 4}, {x0M: 0, x1M: 4}, E), null);
});

test('settle: a type plot\'s shouldered crown becomes its own traced point; the cornice stops; crownGroups and flat fronts untouched', () => {
  const body = {id: 'front0', storeys: 4, bays: 3, cornice: 'simple', gable: 'flat'};
  const intent: any = {id: 't', houses: [
    {pandId: 'p1', type: {type: 'T', crown: 'g'}},
    {pandId: 'p2', type: {type: 'T'}},
    {pandId: 'p3', design: {fronts: [{...body, gable: 'point', crownRise: 0.8, crownGroups: [{from: 0, to: 1}]}], palette: {}}},
  ], types: [{id: 'T', body, crowns: {g: {gable: 'shouldered', shouldered: {shoulder: 0.3, rise: 2}, gableOrnament: {finial: 'crab'}, crownAt: {from: 0.25, to: 0.75}}}, rhythm: {}}]};
  const resolved = [{fronts: [{...body, gable: 'shouldered', shouldered: {shoulder: 0.3, rise: 2}, gableOrnament: {finial: 'crab'}, crownAt: {from: 0.25, to: 0.75}}], palette: {}},
    {fronts: [body], palette: {}}, {fronts: intent.houses[2].design.fronts, palette: {}}];
  const plots = [{pandId: 'p1', px: [0, 320] as [number, number], eavesM: E}, {pandId: 'p2', px: [320, 640] as [number, number], eavesM: E}, {pandId: 'p3', px: [640, 960] as [number, number], eavesM: E}];
  const cols = [...gable(2, 4, 2.3), ...Array.from({length: 160}, (_, k) => ({xM: 8 + (k + 0.5) * 0.1, top: E}))];
  const lum = (xM: number, yM: number) => (xM < 2 || xM > 6) && yM < E + 0.05 ? (yM > E - 0.15 ? 210 : yM > E - 0.45 ? 40 : 100) : 100;
  const before3 = JSON.stringify(intent.houses.slice(1));
  const out = settleCrownOutlines(intent, resolved, plots, 40, cols, lum);
  const f = intent.houses[0].design.fronts[0];
  assert.equal(intent.houses[0].type, undefined);
  assert.equal(f.gable, 'point'); assert.equal(f.shouldered, undefined); assert.equal(f.gableOrnament, undefined);
  assert.equal(f.crownOutline.coping, 0.06); assert.equal(f.corniceStop, true);
  assert.deepEqual(f.crownAt, {from: 0.25, to: 0.75});
  assert.equal(JSON.stringify(intent.houses.slice(1)), before3, 'flat and crownGroups fronts untouched');
  assert.ok(out.some(s => s.includes('cornice stops')), out.join('\n'));
});

const st = (storey: number, heightShare: number, headShare: number): StoreyReading => ({storey, heightM: 3.2, sillM: 0, headM: 0, heightShare, headShare});
const reading = (pandId: string, strip: [number, number][]): FrontWindowReading => ({pandId, design: 'd', front: 0, widthM: 6,
  strip: {windowM: 1, count: 3, runsM: [], storeys: [null, ...strip.map(([h, hd], k) => st(k + 1, h, hd))]}, drawn: null});

function fd(): {fd: FaceDesigns; resolved: {fronts: unknown[]}[]} {
  const f = () => ({id: 'front0', gable: 'flat', storeys: 4, bays: 3, windows: 'casement-toplight', windowHeights: [0.62, 0.63, 0.63, 0.63], headLines: [0.82, 0.86, 0.86, 0.86]});
  return {fd: {face: 't', street: 't', sources: [], continuity: {} as any,
    designs: [{id: 'd1', type: {id: 'd1', body: f()}}, {id: 'own-p3', design: {fronts: [f()]}}],
    plots: [{pandId: 'p1', design: 'd1'}, {pandId: 'p2', design: 'd1'}, {pandId: 'p3', design: 'own-p3'}]} as unknown as FaceDesigns,
    resolved: Array.from({length: 3}, () => ({fronts: [f()]}))};
}

test('window lines: bellamy-127-141\'s heads 0.62-0.73 against 0.86 drawn come down per storey; the heights kept under the head', () => {
  const rs = [reading('p1', [[0.74, 0.73], [0.74, 0.71], [0.74, 0.71]]), reading('p2', [[0.56, 0.64], [0.58, 0.62], [0.58, 0.62]]), reading('p3', [[0.59, 0.64], [0.61, 0.62], [0.61, 0.62]])];
  assert.equal(storeyHead(rs, ['p1', 'p2', 'p3'], 3)!.head, 0.62);
  const {fd: d, resolved} = fd();
  const out = settleWindowLines(d, resolved, rs);
  assert.deepEqual(out.map(o => o.storey), [1, 2, 3]);
  for (const x of d.designs) {
    const fr = (x.design ? x.design.fronts[0] : x.type!.body) as any;
    assert.equal(fr.headLines[0], 0.82, 'the ground line kept');
    assert.equal(fr.headLines[3], 0.62);
    assert.ok(fr.windowHeights[3] <= 0.57 + 1e-9);
  }
});

test('window lines: heads within 0.25 m of the drawn line, or too few reads, leave the face byte-identical', () => {
  for (const rs of [[reading('p1', [[0.7, 0.84], [0.7, 0.85], [0.7, 0.85]]), reading('p2', [[0.7, 0.86], [0.7, 0.86], [0.7, 0.86]]), reading('p3', [[0.7, 0.85], [0.7, 0.85], [0.7, 0.85]])],
    [reading('p1', [[0.7, 0.6], [0.7, 0.6], [0.7, 0.6]])]]) {
    const {fd: d, resolved} = fd(), before = JSON.stringify(d);
    assert.equal(settleWindowLines(d, resolved, rs).length, 0);
    assert.equal(JSON.stringify(d), before);
  }
});

test('window lines: the strip\'s window not fitting under its head (hasebroek-105-115 storey 3: heads 0.49, windows 0.53) moves nothing', () => {
  const rs = [reading('p1', [[0.7, 0.85], [0.7, 0.85], [0.53, 0.49]]), reading('p2', [[0.7, 0.85], [0.7, 0.85], [0.52, 0.47]]), reading('p3', [[0.7, 0.85], [0.7, 0.85], [0.53, 0.5]])];
  const {fd: d, resolved} = fd(), before = JSON.stringify(d);
  const out = settleWindowLines(d, resolved, rs);
  assert.equal(out.length, 0); assert.equal(JSON.stringify(d), before);
  assert.match(skippedLines(out)[0], /storey 3 .* not moved/);
});
