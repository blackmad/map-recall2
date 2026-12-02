import assert from 'node:assert/strict';
import test from 'node:test';
import {balance, designChroma, designRatios, keepHueInFamily, scaleLightness, whiteGains} from './colourPatch.ts';
import {keepInFamily, labOfHex} from './frontRead.ts';
import {scaleWall} from './selfCheck.ts';

test('colour patch per design, on well-exposed plots only (bellamy-127-141, mieris-14-22 round 9 strips)', () => {
  // bellamy: plot 1 clipped 18 %, plot 2 luma 108 (reads), plots 3-5 luma 62/36/45 (crushed, below 70)
  const plots = [['099202', 'd1'], ['075066', 'd1'], ['134227', 'd2'], ['108097', 'd2'], ['081452', 'd2']].map(([pandId, design]) => ({pandId, design}));
  const ratios = {'099202': 1.62, '075066': 1.1, '134227': 0.41, '108097': 0.3, '081452': 0.385};
  const ok = new Set(['075066']), r = designRatios(ratios, plots, p => ok.has(p));
  assert.equal(r.get('d1'), 1.1, 'd1 by its one well-exposed plot (half its plots read)');
  assert.equal(r.get('d2'), 1, 'd2 all crushed: left as authored, not darkened x0.5');
  // all exposed: the median of the design's plots; a median beyond the clamp leaves the design as authored (round 11)
  const clamped: [string, number][] = [];
  const all = designRatios(ratios, plots, () => true, 0.5, undefined, (d, v) => clamped.push([d, v]));
  assert.equal(all.get('d1'), 1.36);
  assert.equal(all.get('d2'), 1, 'strip reads 0.385: beyond the 0.5 floor, authored colour kept');
  assert.deepEqual(clamped, [['d2', 0.385]]);
  // mieris: one design over five plots, four clipped 13-18 %: not read, not lightened (it drew salmon at x2)
  const m = ['a', 'b', 'c', 'd', 'e'].map(pandId => ({pandId, design: 'd1'}));
  assert.equal(designRatios({a: 2.8, b: 2.9, c: 3.1, d: 2.7, e: 2.2}, m, p => p === 'e').get('d1'), 1);
  // a design with no measured plot takes the face's well-exposed median, when the face reads
  const x = [...plots, {pandId: 'stucco', design: 'd3'}];
  assert.equal(designRatios({...ratios, '134227': 0.8, '108097': 0.7, '081452': 0.75}, x, () => true).get('d3'), 0.8);
  assert.equal(designRatios(ratios, x, () => true).get('d3'), 1, 'the face median 0.41 is beyond the floor');
  assert.equal(designRatios(ratios, x, p => ok.has(p)).get('d3'), 1, 'the face reads 1 of 5: no face median');
});

test('clamped ratios leave the authored colour (round 11): vermeer-16-28 d2/d3 lightened past x2, obrecht-12-20 d1/d2 darkened past 0.5', () => {
  const p = (design: string, ...ids: string[]) => ids.map(pandId => ({pandId, design}));
  const plots = [...p('d1', 'a'), ...p('d2', 'b', 'c'), ...p('d3', 'd', 'e'), ...p('d4', 'f')];
  const seen: string[] = [];
  const r = designRatios({a: 1.18, b: 2.3, c: 2.6, d: 1.95, e: 2.05, f: 1.33}, plots, () => true, 0.5, undefined, d => seen.push(d));
  assert.deepEqual([...r], [['d1', 1.18], ['d2', 1], ['d3', 1], ['d4', 1.33]]);
  assert.deepEqual(seen, ['d2', 'd3']);
  const o = designRatios({a: 0.42, b: 0.45, c: 0.47, d: 0.8}, [...p('d1', 'a'), ...p('d2', 'b', 'c'), ...p('d3', 'd')], () => true);
  assert.deepEqual([...o], [['d1', 1], ['d2', 1], ['d3', 0.8]]);
  // near the clamp counts as the clamp (vermeer d3 read x1.998); inside the trust band is a reading
  assert.equal(designRatios({a: 1.998}, p('d1', 'a'), () => true).get('d1'), 1);
  assert.equal(designRatios({a: 1.75}, p('d1', 'a'), () => true).get('d1'), 1.75);
  assert.equal(designRatios({a: 0.56}, p('d1', 'a'), () => true).get('d1'), 0.56);
});

test('family after a patch: honthorst-42-50 keeps the patched lightness, the hue stays red-brown', () => {
  // the strip read #a9825e (L* 57), the family clamp drew #82533d (L* 40); the patch x1.84 was clamped back each round.
  const patched = scaleWall('#82533d', 1.84);
  assert.ok(Math.abs(labOfHex(keepInFamily(patched, 'red-brown'))[0] - 40) < 0.5, 'the old clamp undoes the patch (L* back to 40)');
  const kept = keepHueInFamily(patched, 'red-brown'), lab = labOfHex(kept);
  assert.ok(lab[0] > 50 && lab[0] <= 56.5, `L* ${lab[0]}`);
  const hue = (Math.atan2(lab[2], lab[1]) * 180 / Math.PI + 360) % 360;
  assert.ok(hue >= 33 && hue <= 53, `hue ${hue}`);
  // asymmetric: a darkening patch (bellamy-127-141's shaded panorama, ratio 0.5, drew #33190c at L* 12) stops at the
  // inner box, as the old clamp did; lightening stops at the widened box
  assert.ok(Math.abs(labOfHex(keepHueInFamily(scaleWall('#593b2e', 0.5), 'red-brown'))[0] - 28) < 0.6);
  assert.ok(labOfHex(keepHueInFamily(scaleWall('#c1956d', 2), 'red-brown'))[0] <= 56.5);
  assert.equal(keepHueInFamily('#82533d', 'painted'), '#82533d');
});

test('the colour patch moves lightness, not chroma (honthorst-42-50 d3 read salmon at x1.77)', () => {
  const lch = (hex: string) => { const l = labOfHex(hex); return {L: l[0], C: Math.hypot(l[1], l[2]), h: (Math.atan2(l[2], l[1]) * 180 / Math.PI + 360) % 360}; };
  const pre = lch('#765343'), old = lch(scaleWall('#765343', 1.773)), now = lch(scaleLightness('#765343', 1.773));
  assert.ok(old.C - pre.C > 3.5, `linear scale raised chroma ${pre.C.toFixed(1)} -> ${old.C.toFixed(1)}`);
  assert.ok(Math.abs(now.C - pre.C) < 0.6, `chroma kept: ${now.C.toFixed(1)}`);
  assert.ok(Math.abs(now.h - pre.h) < 1, 'hue kept');
  assert.ok(Math.abs(now.L - old.L) < 1.5, `same lightness as the luminance scale: ${now.L.toFixed(1)} vs ${old.L.toFixed(1)}`);
  // through the family keep: still red-brown, C within its box
  const kept = lch(keepHueInFamily(scaleLightness('#765343', 1.773), 'red-brown'));
  assert.ok(kept.C < 21 && kept.L > 50, `kept ${kept.L.toFixed(1)}/${kept.C.toFixed(1)}`);
  assert.equal(scaleLightness('#765343', 1), '#765343');
});

test('white balance on the strip\'s white paint: a warm cast is taken off the photo wall, luminance kept', () => {
  // 100 x 400 strip at 20 px/m: facade rows 3-12 m hold warm white paint (b* ~ +12, as honthorst) and brick
  const W = 100, H = 400, rgb = new Uint8Array(W * H * 3), warmWhite = [236, 226, 196], brick = [169, 130, 94];
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) rgb.set(x < 50 ? warmWhite : brick, (y * W + x) * 3);
  const g = whiteGains({rgb, width: W, height: H}, 20);
  assert.ok(g[2] > 1.1 && g[0] < 1, `gains ${g.map(v => v.toFixed(3))}`);
  const white = labOfHex('#' + balance(warmWhite, g).map(v => v.toString(16).padStart(2, '0')).join(''));
  assert.ok(Math.hypot(white[1], white[2]) < 2, 'the paint reads neutral');
  const before = labOfHex('#a9825e'), after = labOfHex('#' + balance([169, 130, 94], g).map(v => v.toString(16).padStart(2, '0')).join(''));
  const hue = (l: number[]) => (Math.atan2(l[2], l[1]) * 180 / Math.PI + 360) % 360;
  assert.ok(hue(after) < hue(before) - 7, `the wall hue moves off the cast: ${hue(before).toFixed(0)} -> ${hue(after).toFixed(0)}`);
  assert.ok(Math.abs(after[0] - before[0]) < 3, 'lightness about kept');
  // too few white pixels: no correction
  assert.deepEqual(whiteGains({rgb: new Uint8Array(W * H * 3).fill(90), width: W, height: H}, 20), [1, 1, 1]);
});

test('a patched design takes its balanced photo chroma (honthorst-42-50 d3 plots 3-4: C 27 drawn, 19 balanced)', () => {
  const g = [0.929, 1, 1.294];
  // facade-compare photo walls of plots 3 and 4 (raw C 26) and an unread plot
  const walls = [{photo: [165, 130, 95]}, {photo: [166, 129, 94]}, null];
  const plots = [{pandId: 'a', design: 'd3'}, {pandId: 'b', design: 'd3'}, {pandId: 'c', design: 'd4'}];
  const m = designChroma(walls, plots, () => true, g);
  assert.ok(m.get('d3')! > 15 && m.get('d3')! < 22, `d3 C ${m.get('d3')}`);
  assert.equal(m.has('d4'), false);
  const patched = scaleLightness('#82533d', 1.773), kept = labOfHex(keepHueInFamily(patched, 'red-brown', m.get('d3')));
  assert.ok(Math.abs(Math.hypot(kept[1], kept[2]) - m.get('d3')!) < 0.8, 'chroma the measured one');
  assert.ok(kept[0] > 50, 'lightness the patch\'s');
  // below the family's floor: the floor
  assert.ok(Math.hypot(...labOfHex(keepHueInFamily(patched, 'red-brown', 4)).slice(1) as [number, number]) > 11.4);
});
