// Levels step 2 (lane levels-step1-20261218): the model's heights file at named places, the sloped floor cap, the
// carriageway smoothing and the record swap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { BESIDE_CAP_M, carriageSmoother, isGroundCarWay, KERB_CAP_M, profileStations, rippleRms, smoothProfile } from './carriageSmooth.ts';
import { LEVELS_HEIGHTS_PATH, withLevelHeights, type LevelHeightsFile } from './levelHeights.ts';
import { capZ, cappedRelief, type FloorCap } from '../groundV2Caps.ts';
import { CROSSINGS } from '../crossings.ts';
import type { Vec2 } from './levels.ts';

const HEIGHTS = JSON.parse(readFileSync(`public/data/extracts/amsterdam/${LEVELS_HEIGHTS_PATH}`, 'utf8')) as LevelHeightsFile;

test('pin: deck heights at 22 (Bickers), 39 (Muiderpoort), 15 (Vlaardingenlaan): the DSM or the record, never the chain chord', () => {
  const bickers = HEIGHTS.records['bickers-passage-under-rail-viaduct'], muider = HEIGHTS.records['auto-rail-2177-979'], vl = HEIGHTS.records['vlaardingenlaan-a10-underpass'];
  // 22: the DSM over the BGT deck (5.85; the record measured 5.93); the chain's ground ends (1.7 / 4.5) stay in the report only.
  assert.equal(bickers.deckTop, 5.85);
  assert.equal(bickers.gradeSides, undefined);
  // 39: the DSM's 5.39 (the 32 m chain's chord gave 5.10).
  assert.equal(muider.deckTop, 5.39);
  // Muiderpoort's streets under it run straight across on their own levels, well under the deck, never the DSM.
  assert.ok((muider.streetsUnder?.length ?? 0) >= 4);
  for (const s of muider.streetsUnder ?? []) assert.ok(s.nap < 1.5 && (s.to?.nap ?? 0) < 1.5, `${s.nap}`);
  // 15 (blind v2 loss: the deck sat low on the chord, 6.64 on ends 7.0 / 5.8): no DSM cached there, the record's 4.91.
  if (vl) { assert.equal(vl.deckTop, 4.91); assert.equal(vl.gradeSides, undefined); }
});

test('pin: place 08, the fly-over at the model levels: kind on piers, its deck at the record (no DSM cached), the A10 under it near its own level', () => {
  const fly = HEIGHTS.records['ringweg-west-fly-over'];
  assert.equal(fly.kind, 'viaduct-piers');
  assert.equal(fly.deckTop, 5.47);
  assert.ok((fly.streetUnder ?? 9) < 0.5);
});

test('withLevelHeights swaps only the model records (not the levelsOff ones); the others stay the same objects', () => {
  const swapped = withLevelHeights(CROSSINGS, HEIGHTS);
  assert.equal(swapped.length, CROSSINGS.length);
  let same = 0, changed = 0;
  for (let i = 0; i < swapped.length; i++) { if (swapped[i] === CROSSINGS[i]) same++; else { changed++; assert.ok(HEIGHTS.records[swapped[i].id]); } }
  assert.equal(changed, Object.keys(HEIGHTS.records).filter(id => CROSSINGS.some(r => r.id === id && !r.game?.levelsOff)).length);
  assert.ok(same > 0);
});

test('sloped floor cap: the level runs along the street, flat without a grad (byte-identical)', () => {
  const ring: Vec2[] = [[0, -5], [40, -5], [40, 5], [0, 5]];
  const flat: FloorCap = { id: 'a', ring, box: [0, -5, 40, 5], z: 1, level: true };
  const slope: FloorCap = { ...flat, grad: [0, 0, 0.05, 0] };
  assert.equal(capZ(flat, 30, 0), 1);
  assert.equal(capZ(slope, 30, 2), 2.5);
  const relief = () => 9;
  assert.equal(cappedRelief(relief, [slope])(20, 0), 2);
  assert.equal(cappedRelief(relief, [flat])(20, 0), 1);
});

test('pin: the ripple RMS on a carriageway drops with the smoothing, the kerb cap holds, the junctions keep their level', () => {
  const way = { id: 1, tags: { highway: 'secondary' }, points: [[0, 0], [200, 0]] as Vec2[] };
  // A gentle grade with a 5 m scan ripple of ±6 cm and one 0.4 m spike (a parked van the DTM kept).
  const ground = (x: number, _y: number) => 0.002 * x + 0.06 * Math.sin(x * Math.PI / 2.5) + (Math.abs(x - 100) < 1.5 ? 0.4 : 0);
  const sm = carriageSmoother([way], (_x, y) => Math.abs(y) <= 4, ground, [-50, -50, 250, 50]);
  const st = profileStations(way.points);
  const before = st.map(q => ground(q.p[0], q.p[1] + 0.5)), after = st.map(q => ground(q.p[0], q.p[1] + 0.5) + sm.delta(q.p[0], q.p[1] + 0.5));
  // Sampled every 1 m along the way (the drape's spacing), not at the profile's 2 m stations.
  const at1 = (f: (x: number) => number) => Array.from({ length: 199 }, (_, i) => f(i + 1));
  const rBefore = rippleRms(at1(x => ground(x, 1))), rAfter = rippleRms(at1(x => ground(x, 1) + sm.delta(x, 1)));
  assert.ok(rAfter < rBefore * 0.5, `ripple ${rBefore.toFixed(3)} → ${rAfter.toFixed(3)}`);
  for (let i = 0; i < st.length; i++) assert.ok(Math.abs(after[i] - before[i]) <= KERB_CAP_M + 1e-9);
  // The junction ends keep the relief's level; off the carriageway nothing moves.
  assert.equal(sm.delta(0, 0.5), 0);
  assert.equal(sm.delta(100, 10), 0);
  // Regression (Oudezijds Voorburgwal, 2026-12-20): the land just beside it follows, within its own cap, so the surface does not bend along the kerb.
  const beside = Array.from({ length: 160 }, (_, i) => sm.delta(20 + i, 6));
  assert.ok(beside.some(d => Math.abs(d) > 0.02), 'the land 2 m off the carriageway is smoothed');
  assert.ok(beside.every(d => Math.abs(d) <= BESIDE_CAP_M + 1e-9), 'and stays by the relief');
  assert.ok(beside.every((d, i) => Math.abs(d) < 1e-12 || Math.sign(d) === Math.sign(sm.delta(20 + i, 3))), 'the same way as the road');
  assert.equal(sm.delta(100, 6.6), 0);
  assert.ok(sm.over > 0, 'the spike is more than the kerb can take: counted');
  assert.equal(isGroundCarWay({ highway: 'secondary', bridge: 'yes' }), false);
  assert.equal(isGroundCarWay({ highway: 'cycleway' }), false);
  assert.deepEqual(smoothProfile([0, 1, 0], [0, 2, 4], 2).map(v => Math.round(v * 100) / 100), [0, 0.33, 0]);
});
