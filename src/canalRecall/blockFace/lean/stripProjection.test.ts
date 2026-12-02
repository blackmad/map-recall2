/**
 * The strip's projection (stripProjection.ts): a set-back roof reads lower on the rectified strip than its plumb
 * height; the inverse recovers it; the pano review camera puts a facade point on its strip pixel and a set-back point
 * where the rectification puts it (checked through the Node raster itself).
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {panoView, plumbRise, projectedHeight, projectedRise, projectedSilhouette, spanCamera, spanStandoff} from './stripProjection.ts';
import {rasteriseScene, type RasterScene} from '../../glbRaster/raster.ts';

const near = (a: number, b: number, tol: number, what: string) => assert.ok(Math.abs(a - b) <= tol, `${what}: ${a} vs ${b}`);
const cam = {standoffM: 10.78, heightM: 2.44};

test('projection: a point on the plane is where it is; set back, it reads lower; the camera height is fixed', () => {
  near(projectedHeight(cam, 16.7, 0), 16.7, 1e-12, 'on the plane');
  near(projectedHeight(cam, 2.44, 5), 2.44, 1e-12, 'at the camera height');
  assert.ok(projectedHeight(cam, 16.7, 1) < 16.7);
  near(projectedHeight(cam, 16.7, 1), 2.44 + 14.26 * 10.78 / 11.78, 1e-9, 'formula');
});

test('projection (mieris-24-30 no. 26): the 3DBAG 2.49 m attic at 70 degrees reads about 1.4 m; the approved 1.28 m about 0.74 m', () => {
  near(projectedRise(cam, 14.22, 2.49), 1.38, 0.03, '3DBAG attic');
  near(projectedRise(cam, 14.22, 0.38 * 3.357), 0.74, 0.02, 'approved rise 0.38');
  // The consultant's bracket: a real 2.4 m mansard at 60-70 degrees from 10 m reads 0.7-1.3 m (0.68 at 60 degrees with this camera).
  const c10 = {standoffM: 10, heightM: 2.44};
  for (const deg of [60, 65, 70]) { const p = projectedRise(c10, 14.2, 2.4, deg); assert.ok(p >= 0.65 && p <= 1.4, `${deg}: ${p}`); }
});

test('projection: plumbRise inverts projectedRise; monotone; past the horizon it is infinite', () => {
  for (const r of [0.3, 1, 2.5, 4]) for (const deg of [55, 60, 70, 80]) near(plumbRise(cam, 14.22, projectedRise(cam, 14.22, r, deg), deg), r, 1e-9, `r ${r} @${deg}`);
  assert.ok(projectedRise(cam, 14.22, 2) > projectedRise(cam, 14.22, 1));
  assert.equal(plumbRise(cam, 14.22, 0), 0);
  assert.equal(plumbRise({standoffM: 10, heightM: 2.44}, 14.2, 30, 60), Infinity);
  // A 45 degree roof over a 14.22 m cornice from 10.78 m stays behind the cornice: it never reads, whatever its rise.
  assert.equal(projectedRise(cam, 14.22, 3, 45), 0);
  assert.equal(plumbRise(cam, 14.22, 0.5, 45), Infinity);
  near(projectedRise(cam, 14.22, 2, 90), 2, 1e-9, 'a plumb face is not compressed');
  assert.equal(projectedRise(cam, 14.22, 0.5, 70, 0.4), 0, 'a low face behind the dormer setback hides behind the cornice');
  // A dormered front's attic face starts 0.4 m behind the frontage (mieris-14-22: the 2.4 m roof reads 0.82 m rendered).
  near(projectedRise({standoffM: 10.1, heightM: 2.44}, 14.3, 2.4, 70, 0.4), 0.82, 0.03, 'dormer setback');
  for (const r of [1, 1.8, 2.5]) near(plumbRise(cam, 14.22, projectedRise(cam, 14.22, r, 70, 0.4), 70, 0.4), r, 1e-9, `setback r ${r}`);
});

test('projection: span standoff from strip.json panoramas, the median of distance x cos(obliquity)', () => {
  const panos = [{distanceM: 10.4, obliquityDeg: 4.9}, {distanceM: 11, obliquityDeg: 21.8}, {distanceM: 12.1, obliquityDeg: 28.8}];
  near(spanStandoff(panos)!, 10.36, 0.01, 'mieris-14-22 plot 1');
  assert.equal(spanStandoff([]), null);
  assert.deepEqual(spanCamera({panoramas: panos}, 3)?.heightM, 3);
  assert.equal(spanCamera({panoramas: panos})?.heightM, 2.44);
});

test('projection: silhouette columns take the highest projected point, shifted toward the camera foot', () => {
  const tops = projectedSilhouette({...cam, cameraAlongM: 0}, [{alongM: 0.05, depthM: 0, heightM: 14}, {alongM: 0.05, depthM: 1, heightM: 16}, {alongM: 5, depthM: 3, heightM: 17}], 0, 1, 0.1);
  near(tops[0]!, Math.max(14, projectedHeight(cam, 16, 1)), 1e-9, 'column 0');
  assert.equal(tops.length, 10);
  assert.equal(tops[5], null);
});

/** An unlit quad (counter-clockwise seen from +z). */
function quad(p: number[][], color: [number, number, number]): RasterScene {
  return {positions: new Float32Array(p.flat()), normals: new Float32Array([0, 0, 1, 0, 0, 1, 0, 0, 1, 0, 0, 1]), uvs: new Float32Array(8), shade: new Float32Array([1, 1, 1, 1]),
    indices: new Uint32Array([0, 1, 2, 0, 2, 3]), triMaterial: new Uint16Array([0, 0]), materials: [{kind: 'unlit', color, doubleSided: true}]};
}
const rows = (img: {width: number; height: number; rgba: Uint8ClampedArray}, x: number, hit: (r: number, g: number, b: number) => boolean) => {
  const out: number[] = [];
  for (let y = 0; y < img.height; y++) { const o = (y * img.width + x) * 4; if (hit(img.rgba[o], img.rgba[o + 1], img.rgba[o + 2])) out.push(y); }
  return out;
};

test('pano view: the raster draws a facade-plane wall on its strip rows and a set-back slab where the rectification puts it', () => {
  const ppm = 10, topM = 20, a: [number, number] = [0, 0], b: [number, number] = [6, 0];
  // Camera 10 m out, 2.44 m up, 1 m right of the span's left end.
  const v = panoView({eye: [1, 2.44, 10], a, b, topM, ppm})!;
  assert.ok(v);
  near(v.standoffM, 10, 1e-9, 'standoff'); near(v.alongM, 1, 1e-9, 'along');
  assert.deepEqual([v.crop.width, v.crop.height], [60, 200]);
  // A wall on the plane, 0..14 m; a vertical slab 1.5 m behind it, 14..17 m (as a roof's front edge would stand).
  const wall = quad([[0, 0, 0], [6, 0, 0], [6, 14, 0], [0, 14, 0]], [1, 0, 0]);
  const img = rasteriseScene(wall, v, {background: [0, 0, 255], supersample: 1});
  const red = rows(img, v.crop.left + 30, (r, g, bb) => r > 200 && bb < 50);
  // Strip rows of the crop: row = crop.top + (topM - y) * ppm. The wall top at 14 m is row 60 of the crop.
  near(red[0] - v.crop.top, (topM - 14) * ppm, 1, 'wall top row');
  near(red.at(-1)! - v.crop.top, topM * ppm - 1, 1, 'wall foot row');
  const slab = quad([[0, 14, -1.5], [6, 14, -1.5], [6, 17, -1.5], [0, 17, -1.5]], [0, 1, 0]);
  const img2 = rasteriseScene(slab, v, {background: [0, 0, 255], supersample: 1});
  const green = rows(img2, v.crop.left + 30, (r, g, bb) => g > 200 && bb < 50);
  near(green[0] - v.crop.top, (topM - projectedHeight({standoffM: 10, heightM: 2.44}, 17, 1.5)) * ppm, 1, 'slab top reads at its projected height');
  near(green.at(-1)! - v.crop.top, (topM - projectedHeight({standoffM: 10, heightM: 2.44}, 14, 1.5)) * ppm, 1.5, 'slab foot');
  // Columns: the span's left end at the crop's left, its right end at the crop's right.
  const at = (x: number) => rows(img, x, (r, g, bb) => r > 200 && bb < 50).length > 0;
  assert.ok(at(v.crop.left + 1) && at(v.crop.left + v.crop.width - 2));
  assert.ok(!at(v.crop.left - 2) && !at(v.crop.left + v.crop.width + 1));
});

test('pano view: an oblique span looks square at its own plane; a camera behind the plane has no view', () => {
  const s = Math.SQRT1_2, v = panoView({eye: [5 * s - 10 * s, 2.44, 5 * s + 10 * s], a: [0, 0], b: [10 * s, 10 * s], topM: 20, ppm: 10})!;
  near(v.standoffM, 10, 1e-9, 'standoff'); near(v.alongM, 5, 1e-9, 'along');
  near(v.target[0] - v.eye[0], s, 1e-9, 'looks along -normal x'); near(v.target[2] - v.eye[2], -s, 1e-9, 'looks along -normal z');
  assert.equal(panoView({eye: [0, 2, -5], a: [0, 0], b: [6, 0], topM: 20, ppm: 10}), null);
});

// --- Ridge cap in the strip's projection (ridgeCap.ts with a camera) ---------------------------------------------------

import {settleRidgeCap, type RidgeSkylines} from './ridgeCap.ts';
import type {FaceDesigns} from './designs.ts';
const gableTops = (eaves: number, apex: number, n: number, a: number, b: number, base: number) =>
  Array.from({length: n}, (_, i) => i < a || i >= b ? +(eaves + base).toFixed(2) : +(eaves + apex * (1 - Math.abs(i - (a + b - 1) / 2) / ((b - a) / 2))).toFixed(2));
function typed(pands: string[], crown: Record<string, unknown>, roof: Record<string, unknown> = {material: 'slate', source: 'front'}): FaceDesigns {
  return {face: 't', street: 't', sources: [], continuity: {} as FaceDesigns['continuity'], designs: [{id: 't', type: {id: 't', crowns: {main: crown}, roof, body: {}, palettes: {}} as never}],
    plots: pands.map(p => ({pandId: p, slug: p, address: p, groundFloor: 'residential', design: 't'}) as never)} as unknown as FaceDesigns;
}
const ridgePlot = (eaves: number, strip: number[], drawn: number[], o: Partial<RidgeSkylines> = {}): RidgeSkylines =>
  ({pandId: 'p1', eavesM: eaves, strip: {tops: strip, stepM: 0.1}, drawn: {tops: drawn, stepM: 0.1}, roofMaxM: Math.max(...strip), stripTopM: 30, topStoreyM: 3.36, ...o});

test('ridge cap in projection (mieris-24-30 Round A): a 2.5 m mansard that reads 1.4 m where the strip reads 1.4 m is not capped', () => {
  const fd = typed(['p1'], {gable: 'neck', crownAt: {from: 0.5, to: 1}, crownRise: 0.9});
  const strip = gableTops(14.22, 3.3, 60, 30, 60, 1.38), drawn = gableTops(14.22, 3.1, 60, 30, 60, 2.5);
  // Plumb (no camera) it is capped to the strip's 1.38 m; seen from the strip's camera it already reads there.
  assert.equal(settleRidgeCap(typed(['p1'], {gable: 'neck', crownAt: {from: 0.5, to: 1}, crownRise: 0.9}), [ridgePlot(14.22, strip, drawn)])[0]?.drawn, true);
  assert.deepEqual(settleRidgeCap(fd, [ridgePlot(14.22, strip, drawn, {camera: cam})]), []);
});

test('ridge cap in projection: a roof that reads too tall even as seen is capped to the plumb rise that reads at the strip', () => {
  const fd = typed(['p1'], {gable: 'neck', crownAt: {from: 0.5, to: 1}, crownRise: 0.9});
  // The strip reads 0.6 m beside a 3.4 m gable; the drawn 2.5 m face reads 1.38 m: capped to plumbRise(0.6), not 0.6.
  const s = settleRidgeCap(fd, [ridgePlot(14.22, gableTops(14.22, 3.4, 60, 30, 60, 0.6), gableTops(14.22, 3.1, 60, 30, 60, 2.5), {camera: cam})]);
  assert.equal(s[0].drawn, true);
  const want = Math.max(0.3, +(plumbRise(cam, 14.22, 0.6) / 3.36).toFixed(2));
  assert.equal((fd.designs[0].type as unknown as {roof: {rise: number}}).roof.rise, want);
  assert.ok(want * 3.36 > 0.6 + 0.2, 'the plumb cap stands over the strip reading');
  assert.match(s[0].receipt, /as the strip sees it 1\.3\d m \(stripProjection\.ts\)/);
});

test('ridge cap in projection: a plot of the same roof already at its strip keeps the cap from going under it', () => {
  const fd = typed(['p1', 'p2'], {gable: 'neck', crownAt: {from: 0.5, to: 1}, crownRise: 0.9});
  const drawn = gableTops(14.22, 3.1, 60, 30, 60, 2.5);
  const s = settleRidgeCap(fd, [ridgePlot(14.22, gableTops(14.22, 3.4, 60, 30, 60, 0.6), drawn, {camera: cam}), ridgePlot(14.22, gableTops(14.22, 3.4, 60, 30, 60, 1.3), drawn, {pandId: 'p2', camera: cam})]);
  assert.equal(s[0].drawn, true);
  const rise = (fd.designs[0].type as unknown as {roof: {rise: number}}).roof.rise;
  assert.ok(rise * 3.36 >= Math.min(plumbRise(cam, 14.22, 1.3), 2.5) - 0.02, `p2 keeps its roof: ${rise}`);
});
