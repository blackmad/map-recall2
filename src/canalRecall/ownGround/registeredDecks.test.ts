// Registered dry decks (lane viaduct-decks-20261217, `?dryWayDecks=registered`): the floor caps only lower (the
// Orlyplein rule), the runtime's bucketed caps answer as the bake's, the deck takes the record's levels, the rail
// grades only lift, check:viaducts' measures, and the default store untouched.
import assert from 'node:assert/strict';
import test from 'node:test';
import { existsSync, readFileSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { capRecordFloors, capViaductFloor, RAIL_VIADUCTS } from './railViaducts';
import { allFloorCaps, cappedRelief, floorCapsNear, reliefCapIndex } from './groundV2Caps';
import { CROSSINGS, floorCaps, insideRing, type LngLat } from './crossings';
import { GRADE_CHAIN_MAX_M, gradeTarget, registeredDeckAt, registeredDeckProfile, registeredRoadDecks, type RegisteredDeck } from './registeredDecks';
import { DRY_WAY_DECK } from './wayDecks';
import { railLevels, levelAt } from './railProfile';
import type { RailWay } from './railTracks';
import { clearance, endStep, saddle, VIADUCT_LIMITS, viaductFailures } from './viaductCheck';
import type { Vec2 } from './surface';

const square = (x0: number, y0: number, x1: number, y1: number): Vec2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

test('capRecordFloors: lowers the samples in a ring to its level, never lifts, the first cap wins, outside untouched', () => {
  const w = 10, h = 10, data = new Float32Array(w * h);
  for (let k = 0; k < data.length; k++) data[k] = k % 2 ? 5 : -1; // alternating high and low samples
  const grid = { width: w, height: h, data }, before = data.slice();
  const r = capRecordFloors(grid, [0, 0], 1, [{ id: 'a', rings: [square(2, 2, 6, 6)], z: 0.5 }, { id: 'b', rings: [square(4, 4, 8, 8)], z: -3 }]);
  for (let j = 0; j < h; j++) for (let i = 0; i < w; i++) {
    const k = j * w + i, x = i + 0.5, y = j + 0.5, inA = x > 2 && x < 6 && y > 2 && y < 6, inB = x > 4 && x < 8 && y > 4 && y < 8;
    if (inA) assert.equal(data[k], Math.min(before[k], 0.5), `a at ${i},${j}`);
    else if (inB) assert.equal(data[k], Math.min(before[k], -3), `b at ${i},${j}`);
    else assert.equal(data[k], before[k], `outside at ${i},${j}`);
    assert.ok(data[k] <= before[k], 'never lifted');
  }
  assert.deepEqual(r.map(q => q.id), ['a', 'b']);
  assert.equal(r[0].lowered, 8); // 16 samples in a, half of them high
  assert.equal(r[0].maxDropM, 4.5);
  // A cap over ground already under it changes nothing and reports nothing (the Orlyplein: the record's street over the relief).
  const low = { width: 4, height: 4, data: new Float32Array(16).fill(-1) };
  assert.deepEqual(capRecordFloors(low, [0, 0], 1, [{ id: 'orly', rings: [square(0, 0, 4, 4)], z: 0.8 }]), []);
  assert.ok(low.data.every(v => v === -1));
});

test('capRecordFloors leaves the Droogbak cap as it was: no record ring reaches it', () => {
  const v = RAIL_VIADUCTS[0], toRd = (p: LngLat): Vec2 => [(p[0] - 4.89) * 68000, (p[1] - 52.37) * 111000];
  const ring = v.ring.map(toRd), xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
  const x0 = Math.floor(Math.min(...xs)) - 60, y0 = Math.floor(Math.min(...ys)) - 60, w = Math.ceil((Math.max(...xs) - x0 + 60) / 2), h = Math.ceil((Math.max(...ys) - y0 + 60) / 2);
  const mk = () => { const d = new Float32Array(w * h); for (let k = 0; k < d.length; k++) d[k] = 0.5 + ((k * 7919) % 500) / 100; return { width: w, height: h, data: d }; };
  const a = mk(), b = mk(), m = new Uint8Array(w * h).fill(1);
  const ra = capViaductFloor(a, [x0, y0], 2, v, toRd, m);
  const rb = capViaductFloor(b, [x0, y0], 2, v, toRd, m);
  capRecordFloors(b, [x0, y0], 2, floorCaps(CROSSINGS, toRd).map(c => ({ id: c.id, rings: c.rings, z: c.streetNAP })));
  assert.deepEqual(rb, ra);
  assert.deepEqual(b.data, a.data);
});

test('reliefCapIndex answers as cappedRelief over the whole register (the bake and the worker agree)', () => {
  const project = (p: LngLat): Vec2 => [(p[0] - 4.89) * 68000, (p[1] - 52.37) * 111000];
  const caps = allFloorCaps(CROSSINGS, project, 1.37);
  assert.ok(caps.length >= 30);
  const relief = (x: number, y: number) => 3 + Math.sin(x / 7) * 4 + Math.cos(y / 5) * 3;
  const a = cappedRelief(relief, caps), b = reliefCapIndex(relief, caps);
  let n = 0, inside = 0;
  for (const c of caps) for (let k = 0; k < 60; k++) {
    const x = c.box[0] - 5 + ((k * 37) % 61) / 60 * (c.box[2] - c.box[0] + 10), y = c.box[1] - 5 + ((k * 53) % 59) / 58 * (c.box[3] - c.box[1] + 10);
    assert.equal(b(x, y), a(x, y), `${c.id} at ${x},${y}`);
    assert.ok(b(x, y) <= relief(x, y));
    if (insideRing(c.ring, x, y)) inside++;
    n++;
  }
  assert.ok(inside > 100 && n > inside);
  // A bake cell's subset (floorCapsNear on its rect) is the same caps in the same order.
  const rect: [number, number, number, number] = [caps[0].box[0], caps[0].box[1], caps[0].box[0] + 400, caps[0].box[1] + 400];
  const near = floorCapsNear(CROSSINGS, project, 1.37, rect, 2);
  const at = near.map(c => caps.findIndex(q => q.id === c.id && q.box.join() === c.box.join()));
  assert.ok(near.length && at.every((v, i) => v >= 0 && (!i || v > at[i - 1])), JSON.stringify(at));
  assert.equal(reliefCapIndex(relief, []), relief);
});

const deck = (o: Partial<RegisteredDeck> = {}): RegisteredDeck => ({ id: 'rec', ring: square(20, -15, 60, 15), box: [20, -15, 60, 15], carries: 'motorway', streetZ: -1, grades: [], ...o });

test('registeredDeckProfile: the stretch inside the ring, at the grade sides, a way-end range for the streets under it', () => {
  const w = { id: 7, name: 'A10', points: [[0, 0], [80, 0]] as Vec2[], halfWidth: 5 };
  const ground = (x: number) => (x > 20 && x < 60 ? -1 : 6);
  const p = registeredDeckProfile(w, [deck({ grades: [{ at: [18, 3], z: 6 }, { at: [62, -2], z: 6.4 }] })], ground, () => false)!;
  assert.ok(p);
  assert.equal(p.family, DRY_WAY_DECK);
  assert.equal(p.registered, 'rec');
  assert.equal(p.water, null);
  const sOf = (x: number) => x + 6; // the line starts APPROACH_M before the way
  assert.ok(Math.abs(p.wayEnds![0][0] - sOf(20.5)) <= 0.5 && Math.abs(p.wayEnds![0][1] - sOf(59.5)) <= 0.5, JSON.stringify(p.wayEnds));
  assert.ok(Math.abs(p.deck[0] - (p.wayEnds![0][0] - 1)) < 1e-9);
  // Deck top = chord between the line's ends (6, 6) + h: the grade sides' line (6 at x 18, 6.4 at x 62).
  const n = p.s.length, chord = (i: number) => ground(p.x[0]) + (ground(p.x[n - 1]) - ground(p.x[0])) * p.s[i] / p.s[n - 1];
  for (let i = 0; i < n; i++) {
    if (p.s[i] < p.deck[0] || p.s[i] > p.deck[1]) { assert.equal(p.h[i], 0); continue; }
    const want = 6 + 0.4 * (Math.min(62, Math.max(18, p.x[i])) - 18) / 44;
    assert.ok(Math.abs(chord(i) + p.h[i] - want) < 1e-6, `top at x ${p.x[i]}`);
  }
  // Outside every ring, claimed, or a corner graze: no deck.
  assert.equal(registeredDeckProfile({ ...w, points: [[0, 40], [80, 40]] }, [deck()], ground, () => false), null);
  assert.equal(registeredDeckProfile(w, [deck()], ground, (x) => x > 30 && x < 31), null);
  assert.equal(registeredDeckProfile({ ...w, points: [[0, 0], [12, 0]] }, [deck()], ground, () => false), null);
});

test('registeredDeckProfile: deckTop when no grade side reaches the way; a long chain lies on the AHN relief at its ends', () => {
  const ground = () => 0;
  const flat = registeredDeckProfile({ id: 1, name: '', points: [[0, 0], [80, 0]], halfWidth: 3 }, [deck({ deckTopZ: 5, grades: [{ at: [40, 200], z: 9 }] })], ground, () => false)!;
  const mid = flat.s.length >> 1;
  assert.ok(Math.abs(flat.h[mid] - 5) < 1e-9);
  const long = GRADE_CHAIN_MAX_M + 50;
  const chain = registeredDeckProfile({ id: 2, name: '', points: [[0, 0], [long + 40, 0]], halfWidth: 3 }, [deck({ ring: square(20, -15, long + 20, 15), box: [20, -15, long + 20, 15], deckTopZ: 5 })], ground, () => false)!;
  assert.ok(chain && chain.h.every(v => v === 0));
  // gradeTarget: two grade sides at one station merge to their mean; one side alone without deckTop is flat.
  const t = gradeTarget([0, 10, 20], [0, 0, 0], [0, 10, 20], [0, 20], { grades: [{ at: [0, 1], z: 2 }, { at: [0.2, -1], z: 4 }, { at: [20, 0], z: 5 }] })!;
  assert.equal(t(0), 3); assert.equal(t(10), 4); assert.equal(t(30), 5);
  assert.equal(gradeTarget([0], [0], [0], [0, 1], { grades: [{ at: [0, 0], z: 1.5 }] })!(7), 1.5);
  assert.equal(gradeTarget([0], [0], [0], [0, 1], { grades: [] }), null);
});

test('registeredRoadDecks: reviewed road decks of the register only, scene levels', () => {
  const project = (p: LngLat): Vec2 => [(p[0] - 4.89) * 68000, (p[1] - 52.37) * 111000];
  const decks = registeredRoadDecks(CROSSINGS, project, 1.37);
  assert.ok(decks.length > 20);
  assert.ok(decks.every(d => d.carries !== 'rail' && d.carries !== 'metro' && d.carries !== 'tram'));
  const basis = decks.find(d => d.id === 'a10-basisweg')!, rec = CROSSINGS.find(r => r.id === 'a10-basisweg')!;
  assert.ok(Math.abs(basis.streetZ! - (rec.heights.streetUnder! - 1.37)) < 1e-9);
  assert.ok(!decks.some(d => CROSSINGS.find(r => r.id === d.id)!.kind === 'level' || CROSSINGS.find(r => r.id === d.id)!.kind === 'none'));
  const c = basis.ring.reduce((s, p) => [s[0] + p[0] / basis.ring.length, s[1] + p[1] / basis.ring.length], [0, 0]);
  if (insideRing(basis.ring, c[0], c[1])) assert.ok(registeredDeckAt(decks, c[0], c[1]));
});

test('railLevels grades: a registered grade side lifts the approach to it; none: the same levels', () => {
  const approach: RailWay = { kind: 'rail', bridge: false, service: false, points: [[0, 0], [100, 0]] };
  const span: RailWay = { kind: 'rail', bridge: true, service: false, points: [[100, 0], [140, 0]] };
  const back: RailWay = { kind: 'rail', bridge: false, service: false, points: [[140, 0], [240, 0]] };
  // The relief dips at the abutments (AHN fills the hole under the deck from the street).
  const relief = (x: number) => (x > 90 && x < 150 ? 1 : 5);
  const base = railLevels([approach, span, back], [], x => relief(x));
  const same = railLevels([approach, span, back], [], x => relief(x), undefined, undefined, undefined, [], { grades: [] });
  assert.deepEqual([...same.levels.values()].map(l => l.z), [...base.levels.values()].map(l => l.z));
  const graded = railLevels([approach, span, back], [], x => relief(x), undefined, undefined, undefined, [], { grades: [{ at: [98, 1], z: 6.2 }, { at: [142, -1], z: 6.2 }] });
  const zMid = levelAt(graded.levels.get(span)!, 20), zBase = levelAt(base.levels.get(span)!, 20);
  assert.ok(zMid >= 6.2 - 1e-6 && zMid > zBase, `${zMid} vs ${zBase}`);
  for (const w of [approach, span, back]) graded.levels.get(w)!.z.forEach((z, i) => assert.ok(z >= base.levels.get(w)!.z[i] - 1e-9, 'grades only lift'));
});

test('check:viaducts measures: saddle, end step, clearance and the failures they give', () => {
  assert.equal(saddle([0.1, -0.2, 0.3], 0.2)!.toFixed(2), '0.10');
  assert.equal(saddle([1], undefined), null);
  // A smooth 20 % ramp is no step; a 0.3 m jump is; gaps (NaN) are skipped.
  assert.ok(endStep([0, 0.02, 0.04, 0.06])! <= 1e-9);
  assert.ok(Math.abs(endStep([0, 0, 0.3, NaN, 5])! - 0.28) < 1e-9);
  assert.equal(endStep([NaN, NaN]), null);
  assert.equal(clearance(6, 0.5), 5.5);
  assert.equal(clearance(null, 0), null);
  const ok = { saddleM: 0, clearancesM: [5], endStepsM: [0.01], road: { drawn: 10, of: 10 }, groundedDeckRoad: 0 };
  assert.deepEqual(viaductFailures(ok, { streetUnder: true, roadDeck: true }), []);
  const bad = viaductFailures({ saddleM: VIADUCT_LIMITS.saddleM + 0.01, clearancesM: [0.03, null, 4], endStepsM: [0.2], road: { drawn: 1, of: 10 }, groundedDeckRoad: 3 }, { streetUnder: true, roadDeck: true });
  assert.equal(bad.length, 5, bad.join('\n'));
  assert.match(viaductFailures(ok, { streetUnder: false, roadDeck: true })[0], /streetUnder/);
});

const ROOT = 'public/data/extracts/amsterdam';
const haveCells = existsSync(`${ROOT}/roads-v1/cells.json`) && existsSync(`${ROOT}/own-ground-osm-v1/cells.json`);
const read = async (p: string) => { const b = readFileSync(`${ROOT}/${p}`); return new Uint8Array(b[0] === 0x1f && b[1] === 0x8b ? gunzipSync(b) : b); };

test('GroundStore: registered decks and caps at the A10 Basisweg; the default store keeps the published relief', { skip: !haveCells, timeout: 300_000 }, async () => {
  const { GroundStore, toLocal } = await import('./groundStore');
  const rec = CROSSINGS.find(r => r.id === 'a10-basisweg')!;
  const ring = rec.plan.decks[0].ring.map(p => toLocal(p[0], p[1])) as Vec2[];
  const [ax, ay] = toLocal(rec.at[0], rec.at[1]);
  const off = new GroundStore(read, { parks: true, roads: true, rails: true }), on = new GroundStore(read, { parks: true, roads: true, rails: true, dryWayDecks: 'registered' });
  await off.init(); await on.init();
  const key = on.cellAt(ax, ay);
  await off.cellInput(key, 0); await on.cellInput(key, 0);
  assert.equal(off.registeredDecks.length, 0);
  const streetZ = rec.heights.streetUnder! - on.relief.sceneDatumNAP;
  let above = 0;
  const xs = ring.map(p => p[0]), ys = ring.map(p => p[1]);
  for (let x = Math.min(...xs); x <= Math.max(...xs); x += 3) for (let y = Math.min(...ys); y <= Math.max(...ys); y += 3) {
    if (!insideRing(ring, x, y)) continue;
    assert.ok(on.surface.relief(x, y) <= streetZ + 1e-9);
    assert.equal(on.surface.relief(x, y), Math.min(streetZ, off.surface.relief(x, y)));
    if (off.surface.relief(x, y) > streetZ + 0.15) above++;
  }
  assert.ok(above > 10, 'the published relief has its saddle under the deck (the default is untouched)');
  const registered = on.surface.decks.filter(d => d.profile.registered === 'a10-basisweg');
  assert.ok(registered.length >= 2, 'both carriageways decked');
  assert.ok(!off.surface.decks.some(d => d.profile.registered));
  for (const d of registered) {
    assert.ok(d.profile.under?.length, 'a hole window where the Basisweg passes under');
    const mid = d.profile.s.length >> 1;
    assert.ok(on.surface.height(d.profile.x[mid], d.profile.y[mid]) - streetZ > 5, 'the deck stands over the street');
  }
});
