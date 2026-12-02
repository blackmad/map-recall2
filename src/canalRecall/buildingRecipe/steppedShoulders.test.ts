/**
 * Stepped shouldered gables (`shouldered.steps`) and their step pinnacles (`gableOrnament.stepPinnacles`), Frans van
 * Mierisstraat 24-26 (1911, face mieris-24-30): twin brick gables standing plumb 2.3 m over the cornice, their crests
 * climbing in three small treads a side to a pointed top, a pale tip on each tread and a finial on the point. Absent =
 * the straight-raked shouldered outline and no pinnacles (byte-identical).
 */
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {crownProfile, shoulderedProfile} from '../crownOutline.ts';
import {gableOrnaments} from './gableOrnament.ts';
import {validateIntent, type CanalHouseIntent, type FrontIntent} from './intent.ts';
import {houseIntents} from '../blockFace/intent.ts';
import fs from 'node:fs';

const W = 2.9, EAVES = 14.22, S = {shoulder: 2.3, rise: 0.95};

test('shouldered steps: three treads a side on the rake line, plumb risers, a point on top; absent = the straight rakes', () => {
  const p = shoulderedProfile(W, EAVES, {...S, steps: 3});
  assert.deepEqual(shoulderedProfile(W, EAVES, S), [[0, EAVES], [0, EAVES + 2.3], [W / 2, EAVES + 3.25], [W, EAVES + 2.3], [W, EAVES]]);
  // eaves, shoulder, 3 x (tread end, riser top), apex, mirrored, shoulder, eaves.
  assert.equal(p.length, 2 + 6 + 1 + 6 + 2);
  const run = W / 2 / 4, step = 0.95 / 4, sy = EAVES + 2.3;
  assert.deepEqual(p[2], [+(run).toFixed(4), +sy.toFixed(4)]);
  assert.deepEqual(p[3], [+(run).toFixed(4), +(sy + step).toFixed(4)]);
  assert.deepEqual(p[8], [W / 2, +(sy + 0.95).toFixed(4)]);
  // Symmetric, and every riser is plumb.
  for (let i = 0; i < p.length; i++) assert.ok(Math.abs(p[i][0] + p[p.length - 1 - i][0] - W) < 1e-3 && Math.abs(p[i][1] - p[p.length - 1 - i][1]) < 1e-6);
  for (const i of [2, 4, 6]) assert.equal(p[i][0], p[i + 1][0]);
  // A flat top ends the treads at its corners.
  const flat = shoulderedProfile(W, EAVES, {...S, steps: 2, flatTop: 0.6});
  assert.deepEqual(flat.filter(([, y]) => Math.abs(y - (EAVES + 3.25)) < 1e-6).map(([x]) => x), [1.15, 1.75]);
  // crownProfile draws it for a shouldered front.
  assert.deepEqual(crownProfile({gable: 'shouldered', shouldered: {...S, steps: 3}} as FrontIntent, W, EAVES, EAVES + 3.25), p);
});

test('step pinnacles: one pale tip on the shoulder and each tread a side, standing on the tread', () => {
  const p = shoulderedProfile(W, EAVES, {...S, steps: 3});
  const o = gableOrnaments({ornament: {stepPinnacles: true, finial: 'crab'}, profile: p, eavesM: EAVES, widthM: W, idPrefix: ''}).ornaments;
  const tips = o.filter(x => x.id.startsWith('pinnacle-'));
  assert.equal(tips.length, 8);
  assert.ok(o.some(x => x.id === 'finial'));
  for (const t of tips) {
    const ys = t.profile.map(q => q[1]), xs = t.profile.map(q => q[0]);
    assert.ok(Math.max(...ys) - Math.min(...ys) <= 0.42 + 1e-9 && Math.max(...xs) - Math.min(...xs) <= 0.22 + 1e-9);
    assert.equal(t.fill, 'stone');
  }
  // The left shoulder's tip stands on the shoulder corner, inside the gable.
  const first = tips.find(t => Math.min(...t.profile.map(q => q[0])) === 0)!;
  assert.equal(Math.min(...first.profile.map(q => q[1])), +(EAVES + 2.3).toFixed(4));
  // A straight rake has only its two shoulder corners (the validator keeps pinnacles to stepped crowns).
  assert.equal(gableOrnaments({ornament: {stepPinnacles: true}, profile: shoulderedProfile(W, EAVES, S), eavesM: EAVES, widthM: W, idPrefix: ''}).ornaments.length, 2);
  assert.equal(gableOrnaments({ornament: {finial: 'crab'}, profile: p, eavesM: EAVES, widthM: W, idPrefix: ''}).ornaments.filter(x => x.id.startsWith('pinnacle')).length, 0);
});

test('shoulder claws in the brick: one curled claw per shoulder, the finial in the crest colour; stone when unstated', () => {
  const p = shoulderedProfile(W, EAVES, {...S, steps: 3});
  const o = gableOrnaments({ornament: {stepPinnacles: 'shoulders', crestFill: 'shade', finial: 'crab'}, profile: p, eavesM: EAVES, widthM: W, idPrefix: ''}).ornaments;
  assert.deepEqual(o.map(x => x.id).sort(), ['claw-0', 'claw-1', 'finial']);
  assert.ok(o.every(x => x.fill === 'shade'));
  // Each claw stands on its shoulder corner, inside the gable, curling up to at most 1.6 times its width.
  const [l, r] = ['claw-0', 'claw-1'].map(id => o.find(x => x.id === id)!.profile);
  assert.equal(Math.min(...l.map(q => q[0])), 0);
  assert.equal(Math.max(...r.map(q => q[0])), W);
  for (const c of [l, r]) assert.equal(Math.min(...c.map(q => q[1])), +(EAVES + 2.3).toFixed(4));
  assert.equal(gableOrnaments({ornament: {finial: 'crab'}, profile: p, eavesM: EAVES, widthM: W, idPrefix: ''}).ornaments[0].fill, 'stone');
});

test('validator: steps 1..6 on a shouldered gable without curve; pinnacles only on a stepped crown; a finial on a shouldered top', () => {
  const face = JSON.parse(fs.readFileSync('scripts/block-face/faces/nassau-145-152/intent.json', 'utf8'));
  const base = houseIntents(face).find(i => i.fronts[0].gable === 'shouldered')!;
  const v = (f: Partial<FrontIntent>) => { try { validateIntent({...base, fronts: [{...base.fronts[0], ...f}]} as CanalHouseIntent); return ''; } catch (e) { return (e as Error).message; } };
  const sh = {...base.fronts[0].shouldered!, curve: undefined};
  assert.equal(v({shouldered: {...sh, steps: 3}, gableOrnament: {stepPinnacles: true, finial: 'crab'}}), '');
  assert.match(v({shouldered: {...sh, steps: 7}}), /shouldered\.steps: 1\.\.6/);
  assert.match(v({shouldered: {...sh, steps: 2, curve: 'convex'}}), /not with curve/);
  assert.match(v({shouldered: sh, gableOrnament: {stepPinnacles: true}}), /stepPinnacles: true on a stepped crown/);
  assert.equal(v({shouldered: sh, gableOrnament: {stepPinnacles: 'shoulders', crestFill: 'wall'}}), '');
  assert.match(v({shouldered: sh, gableOrnament: {crestFill: 'shade'}}), /crestFill: wall \| shade, with stepPinnacles, a finial or an apexPiece/);
  assert.match(v({shouldered: sh, gableOrnament: {finial: 'crab', crestFill: 'stone' as never}}), /crestFill/);
});
