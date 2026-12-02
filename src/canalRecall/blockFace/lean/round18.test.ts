/**
 * Lean faces round 18: the dormer-top settle (dormerTop.ts) and the self-check's dormers seen in the photo.
 *   node --import tsx --test src/canalRecall/blockFace/lean/round18.test.ts
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import {DORMER_TOP, settleDormerTops} from './dormerTop.ts';
import {dormersOnRoofCheck} from './selfCheck.ts';
import type {BlockFaceIntent} from '../intent.ts';

/** A 100 m-tall-at-10-px/m strip: sky above `roofM`, roof below, and a dormer block `dormerW` px wide reaching `dormerM`. */
function strip(roofM: number, dormerM: number, dormerW: number, W = 100, ppm = 10) {
  const H = 200, rgb = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const m = (H - y) / ppm, solid = m <= roofM || (m <= dormerM && x >= 40 && x < 40 + dormerW), o = (y * W + x) * 3;
    if (solid) { rgb[o] = 60; rgb[o + 1] = 60; rgb[o + 2] = 62; } else { rgb[o] = 150; rgb[o + 1] = 190; rgb[o + 2] = 240; }
  }
  return {img: {rgb, width: W, height: H}, ppm, plots: [{pandId: '0363100012000001', px: [0, W] as [number, number]}]};
}
const cont = (): BlockFaceIntent['continuity'] => ({streetLevel: 'shared', corniceGroups: [], identical: [], partyClip: true});

test('settleDormerTops: dormers drawn over the dormers the strip shows get a photoTops row at their top; seen or under it, nothing', () => {
  // hooch-30-48-like: dormers 2 m wide (a fifth of the plot) reach 13.6 m; drawn to 14.45 m.
  const s = strip(12, 13.6, 20), c = cont();
  const out = settleDormerTops(c, s, [{pand: '0363100012000001', dormers: {topM: 14.45}}]);
  assert.equal(out.length, 1);
  assert.equal(c.photoTops!.length, 1);
  const m = (s.img.height - c.photoTops![0].row) / s.ppm;
  assert.ok(Math.abs(m - 13.6) <= 0.15, `photo top ${m}`);
  // beets-42-48-like: the strip's dormers rise over the drawn ones; nothing written.
  const c2 = cont();
  assert.deepEqual(settleDormerTops(c2, strip(14.45, 15.6, 20), [{pand: '0363100012000001', dormers: {topM: 15.17}}]), []);
  assert.equal(c2.photoTops, undefined);
  // No dormers drawn: nothing.
  assert.deepEqual(settleDormerTops(cont(), s, [{pand: '0363100012000001'}]), []);
  assert.equal(DORMER_TOP.solid, 0.15);
});

test('dormersOnRoofCheck: dormers the strip shows standing over their roof pass (beets-42-48); others still fail', () => {
  const pp = [{pand: '155451', dormers: {topM: 15.17, roofTopM: 14.92}}];
  assert.equal(dormersOnRoofCheck(pp).pass, false);
  assert.equal(dormersOnRoofCheck(pp, new Set(['0363100012155451'])).pass, true);
  assert.equal(dormersOnRoofCheck(pp, new Set(['0363100012999999'])).pass, false);
});

test('settleDormerTops round 19: a cream dormer against a blown white sky reads as sky; the plot is left uncapped (maes-113-121, heije-40-56)', () => {
  const W = 100, H = 200, ppm = 10, rgb = new Uint8Array(W * H * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const m = (H - y) / ppm, o = (y * W + x) * 3, roof = m <= 12, dormer = m <= 13.6 && x >= 40 && x < 60;
    const c = roof ? [60, 60, 62] : dormer ? [242, 236, 218] : [254, 254, 253];
    rgb[o] = c[0]; rgb[o + 1] = c[1]; rgb[o + 2] = c[2];
  }
  const s = {img: {rgb, width: W, height: H}, ppm, plots: [{pandId: '0363100012000001', px: [0, W] as [number, number]}]}, c = cont();
  const out = settleDormerTops(c, s, [{pand: '0363100012000001', dormers: {topM: 14.45}}]);
  assert.equal(out.length, 1);
  assert.equal(out[0].unread, true);
  assert.match(out[0].receipt, /not capped/);
  assert.equal(c.photoTops, undefined);
  // The same dormer in dark zinc is read and capped (hooch-30-48).
  assert.equal(settleDormerTops(cont(), strip(12, 13.6, 20), [{pand: '0363100012000001', dormers: {topM: 14.45}}])[0].unread, undefined);
});
