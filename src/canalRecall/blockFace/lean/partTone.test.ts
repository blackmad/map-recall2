/**
 * Part-tone round (partMask.ts, partTone.ts; Fable consult 2026-12-02 on mieris-24-30, hasebroek-105-115): the part
 * classes of the kit's mesh names, the reads against the plot wall, the settle of the parts with their own slot, the
 * polarity holds, and silence (byte-identical) on a face whose parts already match.
 */
import assert from 'node:assert/strict';
import test from 'node:test';
import * as T from 'three';
import {codeHex, idOfCodeHex, idOfByte, MASK_STEP, OTHER_ID, PART_ID, paintParts, partClassOf} from './partMask.ts';
import {correctPartTones, measurePartTones, polarityHolds, polarityScore, settlePartTones, type PartToneRead} from './partTone.ts';
import type {FaceDesigns} from './designs.ts';

test('part classes from the kit mesh names', () => {
  const cases: [string, string, string | null][] = [
    ['ornament/arch-s1-b0/field', 'accent', 'arch'], ['ornament/tympanum-s2-b1/field', 'shade', 'tympanum'], ['dressing/keystone-s1-b0', 'stone', 'arch'],
    ['facadeDetail/bands/lintel-s1/piece-0', 'stone', 'band'], ['dressing/sill-s1-b0', 'stone', 'sill'], ['timber-balcony/timber-s2/platform', 'paint', 'balcony'],
    ['balcony/rail-s1-b0/post-3', 'door', 'balcony'], ['cornice/band', 'trim', 'cornice'], ['facadeDetail/bands/cornice-shadow/piece-0', 'wall', null],
    ['dormer/dormer-0/left-wall', 'stone', 'dormer'], ['dormer/dormer-0/roof', 'roof', 'roof'], ['dormer/dormer-0/frame-top', 'trim', 'frame'],
    ['crown/edge', 'trim', 'coping'], ['ornament/claw-0/field', 'shade', 'coping'], ['roof/3', 'roof', 'roof'], ['shell/0', 'wall', 'wall'], ['crown/punt', 'wall', 'wall'],
    ['opening/s1-b0/pane', 'glass', 'glass'], ['opening/s1-b0/frame', 'trim', 'frame'], ['opening/door/pane', 'door', 'door'], ['opening/door/recess/left-jamb', 'wall', null],
    ['facadeDetail/blocks/gf-pier-0/piece-0', 'shop', null], ['facadeDetail/bands/plinth/piece-0', 'stone', null], ['erker-s1/front/wall/lower', 'trim', null],
  ];
  for (const [n, s, c] of cases) assert.equal(partClassOf(n, s), c, n);
});

test('code colours round-trip through the mask byte', () => {
  for (let id = 1; id <= OTHER_ID; id++) { assert.equal(idOfCodeHex(codeHex(id)), id); assert.equal(idOfByte(id * MASK_STEP + 3), id); }
  assert.equal(idOfCodeHex('#775749'), 0);
  const g = new T.Group(), a = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial()), b = new T.Mesh(new T.BoxGeometry(), new T.MeshStandardMaterial());
  a.name = 'ornament/arch-s1-b0/field'; a.userData = {surface: 'accent'}; b.name = 'shell/0'; b.userData = {surface: 'wall'};
  g.add(a, b);
  paintParts(g);
  assert.equal(idOfCodeHex('#' + (a.material as T.MeshStandardMaterial).color.getHexString()), PART_ID.arch);
  assert.equal(idOfCodeHex('#' + (b.material as T.MeshStandardMaterial).color.getHexString()), PART_ID.wall);
});

/** A 40 x 40 plot: wall everywhere, an 'arch' block and a 'balcony' block, photo and render painted per class. */
function raster(paint: Partial<Record<'wall' | 'arch' | 'tympanum' | 'balcony' | 'cornice', [number, number, number]>>) {
  const W = 40, H = 40, mask = new Uint8Array(W * H), photo = new Uint8Array(W * H * 3), render = new Uint8Array(W * H * 3);
  const put = (img: Uint8Array, i: number, c: number[]) => img.set(c, i * 3);
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    const i = y * W + x, cls = y < 10 && x >= 5 && x < 35 ? 'arch' : y >= 12 && y < 18 && x >= 5 && x < 35 ? 'tympanum' : y >= 20 && y < 30 && x >= 5 && x < 35 ? 'balcony' : 'wall';
    mask[i] = PART_ID[cls];
    put(photo, i, cls === 'wall' ? [120, 85, 70] : cls === 'arch' ? [200, 140, 110] : cls === 'tympanum' ? [126, 90, 74] : [40, 40, 42]);
    put(render, i, paint[cls] ?? [120, 85, 70]);
  }
  return {strip: {rgb: photo, width: W, height: H}, render: {rgb: render, width: W, height: H}, mask, plots: [{pandId: 'p1', px: [0, 40] as [number, number]}]};
}
function face(): FaceDesigns {
  return {face: 't', street: 't', sources: [], continuity: {streetLevel: 'shared', corniceGroups: [], identical: [], partyClip: true},
    designs: [{id: 'own-p1', design: {fronts: [{id: 'front0', storeys: 4, bays: 3, gable: 'flat', cornice: 'simple',
      windowHead: {kind: 'relieving', tympanum: 'dark', archRing: {colour: 'band', style: 'solid'}}, balconies: {storeys: [2], bays: [1], style: 'stone-console', rail: 'iron'}}],
    palette: {brick: '#785546', frame: '#ffffff', stone: '#ffffff', cornice: '#ece9e0', whitePoint: '#c0b8a0'}}}],
    plots: [{pandId: 'p1', slug: 'p1', address: '1', groundFloor: 'residential', design: 'own-p1'}]} as unknown as FaceDesigns;
}

test('reads: luma ratio to the plot wall, photo and render; leaf and too-few abstain', () => {
  const reads = measurePartTones(raster({arch: [80, 55, 45], tympanum: [80, 55, 45], balcony: [230, 230, 225]}));
  const arch = reads.find(x => x.cls === 'arch')!, bal = reads.find(x => x.cls === 'balcony')!;
  assert.ok(arch.photo!.ratio > 1.5 && arch.drawn!.ratio < 0.75, JSON.stringify(arch));
  assert.ok(bal.photo!.ratio < 0.5 && bal.drawn!.ratio > 2, JSON.stringify(bal));
  assert.equal(polarityScore(reads), 2);
  const leafy = raster({}); for (let i = 20 * 40; i < 30 * 40; i++) leafy.strip.rgb.set([60, 120, 40], i * 3);
  assert.match(measurePartTones(leafy).find(x => x.cls === 'balcony')!.abstain ?? '', /leaf/);
});

test('settle: ring tone, tympanum dropped, balcony colour; a matching face is untouched', () => {
  const fd = face(), reads = measurePartTones(raster({arch: [80, 55, 45], tympanum: [80, 55, 45], balcony: [230, 230, 225]}));
  const set = settlePartTones(fd, reads), f = (fd.designs[0].design as any).fronts[0];
  assert.deepEqual(set.map(s => s.field).sort(), ['balconies.colour', 'windowHead.archRing.tone', 'windowHead.tympanum']);
  assert.match(f.windowHead.archRing.tone, /^#[0-9a-f]{6}$/);
  assert.equal(f.windowHead.tympanum, undefined);
  assert.equal(f.windowHead.archRing.colour, 'band');
  const lum = (h: string) => 0.2126 * parseInt(h.slice(1, 3), 16) + 0.7152 * parseInt(h.slice(3, 5), 16) + 0.0722 * parseInt(h.slice(5, 7), 16);
  assert.ok(lum(f.balconies.colour) < 60 && lum(f.windowHead.archRing.tone) > 150, JSON.stringify(f));
  // Matching: nothing moves, the design object is byte-identical.
  const same = face(), before = JSON.stringify(same);
  assert.deepEqual(settlePartTones(same, measurePartTones(raster({arch: [200, 140, 110], balcony: [40, 40, 42]}))), []);
  assert.equal(JSON.stringify(same), before);
});

test('cornice: merged into the wall where the strip cannot tell it apart; a lighter-but-less cornice is left', () => {
  const reads = (photo: number, drawn: number): PartToneRead[] => [
    {plot: 1, pandId: 'p1', cls: 'wall', pixels: 500, photo: {rgb: [120, 85, 70], luma: 92, ratio: 1, hue: 15, wall: [120, 85, 70], satRatio: 1}, drawn: {rgb: [120, 85, 70], luma: 92, ratio: 1, hue: 15, wall: [120, 85, 70], satRatio: 1}},
    {plot: 1, pandId: 'p1', cls: 'cornice', pixels: 200, photo: {rgb: [120, 85, 70], luma: 92 * photo, ratio: photo, hue: 15, wall: [120, 85, 70], satRatio: 1}, drawn: {rgb: [230, 230, 225], luma: 92 * drawn, ratio: drawn, hue: 60, wall: [120, 85, 70], satRatio: 1}}];
  const fd = face(), set = settlePartTones(fd, reads(1.03, 2.1));
  assert.equal(set.length, 1); assert.match(set[0].receipt, /merged/);
  assert.equal((fd.designs[0].design as any).palette.cornice, '#785546');
  assert.deepEqual(correctPartTones(fd, reads(1.03, 1.3), set), [], 'a merged cornice is not corrected');
  assert.deepEqual(settlePartTones(face(), reads(1.3, 2.1)), []);
});

test('polarity holds name the part left opposite', () => {
  const reads = measurePartTones(raster({balcony: [230, 230, 225]}));
  const holds = polarityHolds(reads);
  assert.equal(holds.length, 1); assert.match(holds[0], /balcony drawn .*\(darker\)/);
});
