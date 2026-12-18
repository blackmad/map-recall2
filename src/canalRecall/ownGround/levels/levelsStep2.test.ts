// Levels step 2 (lane levels-step1-20261218): the model's heights file at named places, the sloped floor cap, the
// carriageway smoothing and the record swap.
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { carriageSmoother, isGroundCarWay, KERB_CAP_M, profileStations, rippleRms, smoothProfile } from './carriageSmooth.ts';
import { LEVELS_HEIGHTS_PATH, withLevelHeights, type LevelHeightsFile } from './levelHeights.ts';
import { capZ, cappedRelief, type FloorCap } from '../groundV2Caps.ts';
import { CROSSINGS } from '../crossings.ts';
import type { Vec2 } from './levels.ts';

const HEIGHTS = JSON.parse(readFileSync(`public/data/extracts/amsterdam/${LEVELS_HEIGHTS_PATH}`, 'utf8')) as LevelHeightsFile;

test('pin: chain-span heights at 22 (Bickers, rail viaduct) and 39 (Muiderpoort): the chain to its ground ends, the top near the DSM', () => {
  const bickers = HEIGHTS.records['bickers-passage-under-rail-viaduct'], muider = HEIGHTS.records['auto-rail-2177-979'];
  // 22: a 429 m chain; the DSM over the BGT deck (5.85) set the top, the record measured 5.93.
  assert.ok(bickers.deckTop !== undefined && Math.abs(bickers.deckTop - 5.93) <= 0.5, `22 deck top ${bickers.deckTop}`);
  assert.deepEqual(bickers.gradeSides?.map(g => Math.round(g.z * 10) / 10), [1.7, 4.5]);
  // 39: a 32 m chain onto the embankments (4.1 / 5.4 NAP); the chord keeps the top within 0.5 m of the DSM's 5.39.
  assert.ok(muider.deckTop !== undefined && Math.abs(muider.deckTop - 5.39) <= 0.5, `39 deck top ${muider.deckTop}`);
  assert.deepEqual(muider.gradeSides?.map(g => Math.round(g.z * 10) / 10), [4.1, 5.4]);
  // Muiderpoort's streets under it run straight across on their own levels (0.1–1.3 NAP), well under the deck, never the DSM.
  assert.ok((muider.streetsUnder?.length ?? 0) >= 4);
  for (const s of muider.streetsUnder ?? []) assert.ok(s.nap < 1.5 && (s.to?.nap ?? 0) < 1.5, `${s.nap}`);
});

test('pin: place 08, the fly-over at the model levels: kind on piers, its deck on the chain ends (5.4 NAP), the A10 under it near its own level', () => {
  const fly = HEIGHTS.records['ringweg-west-fly-over'];
  assert.equal(fly.kind, 'viaduct-piers');
  assert.ok(Math.abs((fly.deckTop ?? 0) - 5.47) <= 0.5);
  assert.ok((fly.streetUnder ?? 9) < 0.5);
});

test('withLevelHeights swaps only the model records; the others stay the same objects', () => {
  const swapped = withLevelHeights(CROSSINGS, HEIGHTS);
  assert.equal(swapped.length, CROSSINGS.length);
  let same = 0, changed = 0;
  for (let i = 0; i < swapped.length; i++) { if (swapped[i] === CROSSINGS[i]) same++; else { changed++; assert.ok(HEIGHTS.records[swapped[i].id]); } }
  assert.equal(changed, Object.keys(HEIGHTS.records).filter(id => CROSSINGS.some(r => r.id === id)).length);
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
  assert.ok(sm.over > 0, 'the spike is more than the kerb can take: counted');
  assert.equal(isGroundCarWay({ highway: 'secondary', bridge: 'yes' }), false);
  assert.equal(isGroundCarWay({ highway: 'cycleway' }), false);
  assert.deepEqual(smoothProfile([0, 1, 0], [0, 2, 4], 2).map(v => Math.round(v * 100) / 100), [0, 0.33, 0]);
});
