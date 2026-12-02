/**
 * Face round 15: a roof drawn taller than the photo's roof top (reij-28-42 r14: 9.7 m under a photo roof top of 8.8-9.0 m).
 *   node --import tsx --test src/canalRecall/blockFace/lean/round15.test.ts
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {photoTopM, ROOF_TOP, roofOverSkyChecks, type RoofTopPlot} from './faceDefects.ts';
import {stageVerdict} from './stageVerdict.ts';

const ppm = 20, width = 100, height = 300; // a 15 m strip, like reij-28-42's
/** Sky over a roof whose top stands at topM (a tile band from 7 m), brick under 7 m. */
const strip = (topM: number, sky: [number, number, number] = [235, 240, 248]) => {
  const rgb = new Uint8Array(width * height * 3);
  for (let y = 0; y < height; y++) for (let x = 0; x < width; x++) {
    const i = (y * width + x) * 3, m = (height - y) / ppm, c = m > topM ? sky : m > 7 ? [168, 82, 58] : [120, 70, 55];
    rgb[i] = c[0]; rgb[i + 1] = c[1]; rgb[i + 2] = c[2];
  }
  return {rgb, width, height};
};

test('photoTopM reads the roof top under open sky to the 0.1 m row', () => {
  const t = photoTopM(strip(8.9), [0, 100], ppm)!;
  assert.ok(Math.abs(t - 8.9) <= 0.1, `read ${t}`);
  assert.ok(Math.abs(photoTopM(strip(8.9, [170, 200, 235]), [0, 100], ppm)! - 8.9) <= 0.1, 'blue sky');
});

test('photoTopM is null when the strip top is not sky (a clipped or tree-topped strip: nothing to measure)', () => {
  assert.equal(photoTopM(strip(16), [0, 100], ppm), null);
});

const plot = (n: number, roofMaxM: number, photo: number | null, gable: string = 'flat', seen = true): RoofTopPlot => ({n, pand: `03631000120${n}0000`, gable, seen, roofMaxM, photoTopM: photo});

test('roofOverSkyChecks: reij-28-42 r14 holds, the round 13 draw passes (measured over 91 roofSeen plots)', () => {
  // reij-28-42 r14 draw: roof 9.66-9.68 m, photo 8.82-9.03 m (+0.63..+0.86).
  const r14 = [plot(1, 9.68, 8.93), plot(2, 9.68, 8.82), plot(6, 9.66, 9.03)];
  const [hold, near] = roofOverSkyChecks(r14);
  assert.equal(hold.pass, false);
  assert.equal(hold.pands!.length, 3);
  assert.equal(near.pass, true);
  // reij-28-42 r13 draw: roof 8.9-8.92 m against the same photo (-0.13..+0.10).
  const r13 = roofOverSkyChecks([plot(1, 8.92, 8.93), plot(2, 8.92, 8.82), plot(6, 8.9, 9.03)]);
  assert.ok(r13.every(c => c.pass));
});

test('roofOverSkyChecks: the dead band between passM and holdM is a repair (honthorst-30-40 plot 3, obrecht-75-81 plot 1)', () => {
  assert.ok(ROOF_TOP.passM < ROOF_TOP.holdM);
  const [hold, near] = roofOverSkyChecks([plot(3, 15.04, 14.55), plot(1, 19.63, 19.15, 'cornice')]);
  assert.equal(hold.pass, true);
  assert.equal(near.pass, false);
  assert.equal(near.pands!.length, 2);
});

test('roofOverSkyChecks skips gabled fronts, roofs the strip does not show and unread tops (hals-5-19, maes-113-121)', () => {
  // hals-5-19 plots 4-5: neck gables, the 50 % row reads the shoulders 2.9 m under the peak; plots 1-2: cornice fronts whose roof the strip does not show.
  const cs = roofOverSkyChecks([plot(4, 18.75, 15.8, 'neck'), plot(1, 17.85, 15.43, 'cornice', false), plot(2, 16.56, null)]);
  assert.ok(cs.every(c => c.pass));
});

test('stageVerdict: roof-over-sky holds on an exposed plot, a repair on a clipped one; the near band never holds', () => {
  const plots = [1, 2].map(n => ({n, pandId: `03631000120${n}0000`}));
  const base = {plots, judge: [], exposure: [{meanLuma: 120, clippedShare: 0}, {meanLuma: 250, clippedShare: 0.6}]} as any;
  const [hold, near] = roofOverSkyChecks([plot(1, 9.68, 8.9), plot(2, 9.68, 8.9)]);
  const v = stageVerdict({...base, checks: [hold, near]});
  const h = v.holds.find((x: any) => x.id === 'roof-over-sky');
  assert.deepEqual(h?.plots, [1]);
  assert.ok(v.repairs.some((x: any) => x.id === 'roof-over-sky' && x.plots?.includes(2)));
  const [, n2] = roofOverSkyChecks([plot(1, 9.4, 8.9)]);
  const v2 = stageVerdict({...base, checks: [n2]});
  assert.ok(!v2.holds.some((x: any) => x.id.startsWith('roof-over-sky')));
  assert.ok(v2.repairs.some((x: any) => x.id === 'roof-over-sky-near'));
});
