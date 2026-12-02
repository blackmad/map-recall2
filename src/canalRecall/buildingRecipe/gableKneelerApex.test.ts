/**
 * Round E 3 kit fields (lean faces, 2026-12-02). `shouldered.kneeler`: the plumb sides stop at the shoulder and the rakes
 * start that far in, so the base is wider than the rakes (Van der Heijdenstraat 40-56, Hasebroekstraat 90-98 and
 * 105-115: a 0.2-0.4 m plateau at each shoulder under a 45-degree rake). `gableOrnament.apexPiece`: a small plain tip,
 * knob or ball on a plain gable's apex, sized to the gable (Van der Heijdenstraat 40-56, Hasebroekstraat 105-115,
 * Bellamystraat 127-141). Absent = byte-identical.
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {shoulderedProfile} from '../crownOutline.ts';
import {apexPiece, gableOrnaments} from './gableOrnament.ts';
import {validateIntent, type CanalHouseIntent, type FrontIntent} from './intent.ts';
import {houseIntents} from '../blockFace/intent.ts';

const W = 4.0, EAVES = 13.27, S = {shoulder: 0.68, rise: 1.8};

test('kneeler: a ledge at each shoulder, the rakes from there to the point; steps keep to the rake; absent = byte-identical', () => {
  assert.deepEqual(shoulderedProfile(W, EAVES, S), [[0, EAVES], [0, EAVES + 0.68], [2, EAVES + 2.48], [W, EAVES + 0.68], [W, EAVES]]);
  const k = shoulderedProfile(W, EAVES, {...S, kneeler: 0.25});
  assert.deepEqual(k, [[0, EAVES], [0, +(EAVES + 0.68).toFixed(4)], [0.25, EAVES + 0.68], [2, EAVES + 2.48], [3.75, EAVES + 0.68], [W, EAVES + 0.68], [W, EAVES]].map(([x, y]) => [x, y]));
  // The rake's slope is the rise over the half span less the ledge: 1.8 / 1.75.
  assert.ok(Math.abs((k[3][1] - k[2][1]) / (k[3][0] - k[2][0]) - 1.8 / 1.75) < 1e-3);
  // With steps, the treads run from the ledge; a ledge wider than 0.6 of the half span is capped.
  const st = shoulderedProfile(W, EAVES, {...S, kneeler: 0.25, steps: 2});
  assert.equal(st[2][0], 0.25);
  assert.equal(st.length, 2 + 1 + 4 + 1 + 4 + 1 + 2);
  assert.equal(shoulderedProfile(W, EAVES, {...S, kneeler: 1.5})[2][0], 1.2);
  // Step pinnacles on the shoulders find the ledge corner.
  const o = gableOrnaments({ornament: {stepPinnacles: 'shoulders'}, profile: k, eavesM: EAVES, widthM: W, idPrefix: ''}).ornaments;
  assert.equal(o.length, 2);
});

test('apex piece: a small tip, knob or ball on the apex sized to the gable, stone or the crest fill; absent draws nothing new', () => {
  const p = shoulderedProfile(W, EAVES, S), top = EAVES + 2.48;
  for (const kind of ['tip', 'knob', 'ball'] as const) {
    const o = gableOrnaments({ornament: {apexPiece: kind}, profile: p, eavesM: EAVES, widthM: W, idPrefix: 'x-'}).ornaments;
    assert.equal(o.length, 1);
    assert.equal(o[0].id, 'x-apex');
    assert.equal(o[0].fill, 'stone');
    const ys = o[0].profile.map(q => q[1]), xs = o[0].profile.map(q => q[0]);
    // 6 % of a 4 m gable = 0.24 m tall, standing on the apex, centred.
    assert.ok(Math.abs(Math.min(...ys) - (top - 0.03)) < 1e-3 && Math.abs(Math.max(...ys) - (top - 0.03 + 0.24)) < 1e-3, kind);
    assert.ok(Math.abs((Math.min(...xs) + Math.max(...xs)) / 2 - 2) < 1e-3, kind);
  }
  const spike = gableOrnaments({ornament: {apexPiece: 'spike'}, profile: p, eavesM: EAVES, widthM: W, idPrefix: ''}).ornaments[0].profile;
  assert.ok(Math.abs(Math.max(...spike.map(q => q[1])) - (top - 0.03 + 0.48)) < 1e-3 && Math.max(...spike.map(q => q[0])) - Math.min(...spike.map(q => q[0])) <= 0.05 + 1e-9);
  assert.equal(gableOrnaments({ornament: {apexPiece: 'tip', crestFill: 'shade'}, profile: p, eavesM: EAVES, widthM: W, idPrefix: ''}).ornaments[0].fill, 'shade');
  // Sized to the gable: 0.18 m floor, 0.4 m cap.
  const h = (w: number) => { const t = apexPiece('tip', 0, 0, Math.min(0.4, Math.max(0.18, w * 0.06))); return Math.max(...t.map(q => q[1])); };
  assert.equal(h(2), 0.18); assert.equal(h(10), 0.4);
  assert.deepEqual(gableOrnaments({ornament: {}, profile: p, eavesM: EAVES, widthM: W, idPrefix: ''}).ornaments, []);
});

test('validator: kneeler 0.05..1.5 not with curve; apexPiece tip | knob | ball on a gable top, not with a finial; crestFill with it', () => {
  const face = JSON.parse(fs.readFileSync('scripts/block-face/faces/nassau-145-152/intent.json', 'utf8'));
  const base = houseIntents(face).find(i => i.fronts[0].gable === 'shouldered')!;
  const v = (f: Partial<FrontIntent>) => { try { validateIntent({...base, fronts: [{...base.fronts[0], ...f}]} as CanalHouseIntent); return ''; } catch (e) { return (e as Error).message; } };
  const sh = {...base.fronts[0].shouldered!, curve: undefined};
  assert.equal(v({shouldered: {...sh, kneeler: 0.3}}), '');
  assert.match(v({shouldered: {...sh, kneeler: 2}}), /kneeler: 0\.05\.\.1\.5/);
  assert.match(v({shouldered: {...sh, kneeler: 0.3, curve: 'convex'}}), /kneeler: 0\.05\.\.1\.5 m, not with curve/);
  assert.equal(v({shouldered: sh, gableOrnament: {apexPiece: 'knob', crestFill: 'shade'}}), '');
  assert.match(v({shouldered: sh, gableOrnament: {apexPiece: 'pole' as never}}), /apexPiece/);
  assert.match(v({shouldered: sh, gableOrnament: {apexPiece: 'tip', finial: 'crab'}}), /not with a finial/);
  assert.match(v({gable: 'flat', shouldered: undefined, gableOrnament: {apexPiece: 'tip'}}), /apexPiece: needs a gable top/);
});
