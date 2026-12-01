/**
 * Strip planning's sight test (strip.ts sightClear): a panorama counts for a frontage only if its sight lines reach the
 * front clear of other pands' outlines.
 *   node --import tsx --test src/canalRecall/blockFace/stripSight.test.ts
 */
import assert from 'node:assert/strict';
import fs from 'node:fs';
import test from 'node:test';
import {planStrip, sightClear, stripHold, type Footprint, type FrontSpan, type PanoRecord} from './strip.ts';
import type {RD} from '../buildingRecipe/facts.ts';

const box = (pandId: string, x0: number, y0: number, x1: number, y1: number): Footprint => ({pandId, rings: [[[x0, y0], [x1, y0], [x1, y1], [x0, y1]]]});
// A 7 m street along x (y 0..7). Our block south of it, fronts at y = 0 facing +y; the block across north of it
// (y 7..30, x -40..40); a cross street at x 40..47 with a corner block east of it on our side (x 47..80, y -30..0).
const spans: FrontSpan[] = [{pandId: 'ours', a: [30, 0], b: [36, 0], normal: [0, 1]}, {pandId: 'next', a: [24, 0], b: [30, 0], normal: [0, 1]}];
const footprints: Footprint[] = [box('ours', 30, -12, 36, 0), box('next', 24, -12, 30, 0), box('across', -40, 7, 40, 30), box('corner', 47, -30, 80, 0)];
const pano = (panoId: string, rd: RD, timestamp = '2024-12-16T10:00:00Z'): PanoRecord => ({panoId, timestamp, rd, record: {}});

test('narrow street: a camera on the cross street behind the block across is rejected, one in the street is kept', () => {
  const inStreet: RD = [31, 5], crossStreet: RD = [43.5, 20];
  assert.equal(sightClear(inStreet, spans[0], footprints).ok, true);
  assert.equal(sightClear(inStreet, spans[0], footprints).clear, 5);
  const blocked = sightClear(crossStreet, spans[0], footprints);
  assert.equal(blocked.ok, false, 'the rays run through the block across the street');
  assert.equal(blocked.clear, 0);
  // Without footprints the old window accepts the cross-street camera (standoff 20 m, obliquity ~38 deg).
  const panos = [pano('cross', crossStreet), pano('street', inStreet, '2020-04-24T10:00:00Z')];
  assert.deepEqual(planStrip(spans, panos).spans[0].panos.map(p => p.panoId), ['cross']);
  const plan = planStrip(spans, panos, {footprints});
  assert.deepEqual(plan.spans[0].panos.map(p => p.panoId), ['street']);
  assert.equal(plan.spans[0].panos[0].sightClear, 5);
  assert.deepEqual(plan.sight!.blocked[0].panos.map(p => p.panoId), ['cross']);
  assert.equal(stripHold(plan.sight), null);
});

test('a span with no clear view stays grey and holds the face; no footprints = byte-identical plan', () => {
  const panos = [pano('cross', [43.5, 20])];
  const plan = planStrip(spans, panos, {footprints});
  assert.equal(plan.spans[0].panos.length, 0);
  assert.deepEqual(plan.sight!.unseen, ['ours', 'next']);
  assert.match(stripHold(plan.sight)!, /2 plot\(s\) have no panorama with a clear sight line/);
  const old = planStrip(spans, panos);
  assert.equal('sight' in old, false);
  assert.equal(JSON.stringify(old), JSON.stringify(planStrip(spans, panos, {})));
  assert.equal(old.spans[0].panos.some(p => 'sightClear' in p), false);
});

test('Tweede Leliedwarsstraat 18-24 (2026-11-30): the cross-street panoramas of plots 1, 2 and 4 are blocked', () => {
  const fx = JSON.parse(fs.readFileSync(new URL('./fixtures/leliedwars-sight.json', import.meta.url), 'utf8')) as {spans: FrontSpan[]; footprints: Footprint[]; panos: {panoId: string; timestamp: string; rd: RD}[]};
  const at = (id: string) => fx.panos.find(p => p.panoId.endsWith(id))!.rd;
  const ok = (plot: number, id: string) => sightClear(at(id), fx.spans[plot - 1], fx.footprints).ok;
  // The 2024-12-16 Track26 spheres stand on the cross street (u ~ -19, n 11-24 m); TMX ...000563 on the other (u +28).
  for (const id of ['Sphere_00064', 'Sphere_00065', 'Sphere_00066']) assert.equal(ok(1, id), false, `plot 1 ${id}`);
  for (const id of ['Sphere_00064', 'Sphere_00065']) assert.equal(ok(2, id), false, `plot 2 ${id}`);
  assert.equal(ok(4, '_000563'), false, 'plot 4: the shop pilaster on the cross street');
  // In-street views: the one plot 3 always had, and the ones the re-strip now uses.
  assert.equal(ok(3, '_000680'), true);
  assert.equal(ok(1, '_000278'), true);
  assert.equal(ok(2, '_003070'), true);
  assert.equal(ok(4, '_002261'), true);
  const plan = planStrip(fx.spans, fx.panos.map(p => ({...p, record: {}})), {footprints: fx.footprints});
  assert.deepEqual(plan.spans.map(s => s.panos.map(p => p.panoId.slice(-6))), [['000278'], ['003070'], ['000680'], ['002261']]);
});

test('a recorded strip with grey or only far-oblique plots is held (laurierdwars-19-97, 2026-12-02)', async () => {
  const {recordedStripHold, spanGreyShare} = await import('./strip.ts');
  const fs = await import('node:fs');
  const strip = JSON.parse(fs.readFileSync(new URL('../../../scripts/block-face/faces/laurierdwars-19-97/strip.json', import.meta.url), 'utf8'));
  const r = recordedStripHold(strip.spans);
  assert.deepEqual(r.unseen.map((p: string) => p.slice(-6)), ['169954', '169596']);
  assert.deepEqual(r.oblique.map((p: string) => p.slice(-6)), ['169602', '169597']);
  assert.match(r.hold!, /2 of 7 plot\(s\) unseen.*2 more seen only 40\+ degrees/);
  // Every plot with a square panorama and no grey: not held; a span drawn mostly grey is unseen though it lists panoramas.
  const ok = strip.spans.map((s: any) => ({pandId: s.pandId, panoramas: [{obliquityDeg: 20}]}));
  assert.equal(recordedStripHold(ok).hold, null);
  assert.deepEqual(recordedStripHold(ok, [0, 0, 0.7]).unseen, [ok[2].pandId]);
  // Four of seven far off square and none unseen: held as oblique; two of seven: not held.
  const obl = ok.map((s: any, i: number) => i < 4 ? {...s, panoramas: [{obliquityDeg: 44}]} : s);
  assert.match(recordedStripHold(obl).hold!, /4 of 7 plot\(s\) seen only/);
  assert.equal(recordedStripHold(ok.map((s: any, i: number) => i < 2 ? {...s, panoramas: [{obliquityDeg: 44}]} : s)).hold, null);
  // Grey share: a 4x2 strip, the left half no-data grey (JPEG noise within the tolerance).
  const rgb = new Uint8Array(4 * 2 * 3);
  for (let y = 0; y < 2; y++) for (let x = 0; x < 4; x++) rgb.set(x < 2 ? [127, 129, 128] : [150, 90, 70], (y * 4 + x) * 3);
  assert.equal(spanGreyShare(rgb, 4, 2, [0, 4]), 0.5);
  assert.equal(spanGreyShare(rgb, 4, 2, [0, 2]), 1);
});
