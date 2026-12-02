/**
 * One window cell per series (seriesWindow.ts, Round E 2): mieris-14-22's strip reads its upper windows at 0.70-0.74 of
 * the storey against 0.52-0.58 drawn; the per-plot reads are noisy (0.27, 0.96 misreads, one tall plot). The settle
 * takes one robust consensus for the series and leaves faces without the trigger untouched.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {seriesCell, settleSeriesWindows} from './seriesWindow.ts';
import type {FaceDesigns} from './designs.ts';
import type {FrontWindowReading, StoreyReading} from './windowSize.ts';

const st = (storey: number, heightShare: number, headShare: number): StoreyReading => ({storey, heightM: 0, sillM: 0, headM: 0, heightShare, headShare});
const reading = (pandId: string, strip: [number, number][], drawn = 0.55): FrontWindowReading => ({pandId, design: 'd', front: 0, widthM: 6,
  strip: {windowM: 1, count: 3, runsM: [], storeys: [null, ...strip.map(([h, hd], k) => st(k + 1, h, hd))]},
  drawn: {windowM: 1, count: 3, runsM: [], storeys: [st(0, 0.62, 0.82), st(1, drawn, 0.79), st(2, drawn, 0.77), st(3, drawn - 0.02, 0.75)]}});

/** mieris-14-22's Round A reads (windowSize.ts on the strip). */
const MIERIS = [
  reading('p1', [[0.6, 0.67], [0.74, 0.68], [0.7, 0.71]]),
  reading('p2', [[0.63, 0.64], [0.96, 0.74], [0.51, 0.68]]),
  reading('p3', [[0.2, 0.3], [0.81, 0.73], [0.84, 0.78]]),
  reading('p4', [[0.96, 1.1], [0.27, 0.73], [0.81, 0.72]]),
  reading('p5', [[0.1, 0.2], [0.2, 0.3], [0.6, 0.68]]),
];

function fd(): {fd: FaceDesigns; resolved: {fronts: unknown[]}[]} {
  const f = () => ({id: 'front0', gable: 'flat', storeys: 4, bays: 3, windows: 'casement-toplight'});
  return {fd: {face: 't', street: 't', sources: [], continuity: {} as any,
    designs: [{id: 'd1', type: {id: 'd1', body: f()}}, {id: 'own-p3', design: {fronts: [f()]}}, {id: 'own-p4', design: {fronts: [f()]}}],
    plots: [{pandId: 'p1', design: 'd1', placement: {overrides: {windowHeights: [0.6, 0.5, 0.5, 0.5]}}}, {pandId: 'p2', design: 'd1'}, {pandId: 'p3', design: 'own-p3'}, {pandId: 'p4', design: 'own-p4'}, {pandId: 'p5', design: 'd1'}]} as unknown as FaceDesigns,
    resolved: Array.from({length: 5}, () => ({fronts: [f()]}))};
}

test('mieris-14-22: one cell for the series, near the strip\'s windows, heads not raised past the slack', () => {
  const c = seriesCell(MIERIS, ['p1', 'p2', 'p3', 'p4', 'p5'])!;
  assert.ok(c.height >= 0.65 && c.height <= 0.74, `height ${c.height}`);
  assert.ok(c.head <= 0.76, `head ${c.head}`);
  assert.ok(c.head - c.height >= 0.049);
  const {fd: d, resolved} = fd();
  const out = settleSeriesWindows(d, resolved, MIERIS);
  assert.equal(out.length, 1);
  for (const x of d.designs) {
    const fr = (x.design ? x.design.fronts[0] : x.type!.body) as any;
    assert.deepEqual(fr.windowHeights.slice(1), [c.height, c.height, c.height]);
    assert.equal(fr.windowHeights[0], 0.62, 'the ground storey keeps the kit line');
  }
  assert.equal((d.plots[0].placement as any).overrides.windowHeights, undefined, 'a plot override of the heights is dropped');
});

test('no trigger: windows drawn as the strip reads them, or too few plots read, leave the face byte-identical', () => {
  const near = MIERIS.map(r => ({...r, drawn: {...r.drawn!, storeys: r.drawn!.storeys.map(s => s && {...s, heightShare: 0.7})}}));
  for (const rs of [near, MIERIS.slice(0, 2)]) {
    const {fd: d, resolved} = fd(), before = JSON.stringify(d);
    assert.equal(settleSeriesWindows(d, resolved, rs).length, 0);
    assert.equal(JSON.stringify(d), before);
  }
});

test('a lone tall plot does not set the series (it is left out as an outlier)', () => {
  const rs = [reading('a', [[0.62, 0.72], [0.62, 0.72]]), reading('b', [[0.64, 0.73], [0.63, 0.72]]), reading('c', [[0.9, 0.95], [0.9, 0.93]]), reading('d', [[0.63, 0.7], [0.61, 0.72]])];
  const c = seriesCell(rs, ['a', 'b', 'c', 'd'])!;
  assert.ok(c.height <= 0.64, `height ${c.height}`);
  assert.deepEqual(c.dropped, ['c 0.9']);
});
