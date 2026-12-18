// The crossing register (crossings.ts, lane G3): schema validation, the register files, and what the game takes from
// a record (spans, cuts, portals), byte-identical where no record lies.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { CROSSINGS, crossingIndex, mergeStreetsUnder, runtimeOf, floorCaps, gameDefaults, validateFile, validateRecord, type CrossingRecord, type LngLat } from './crossings';
import type { Cut } from './tunnels';
import { AUTHORED, CROSSING_FILES } from './crossingFiles';
import type { Vec2 } from './surface';

// A flat local frame: 1e-5 degrees = 1 m both ways around (4.85, 52.34).
const O: LngLat = [4.85, 52.34];
const ll = (x: number, y: number): LngLat => [O[0] + x * 1e-5, O[1] + y * 1e-5];
const project = (p: LngLat): Vec2 => [(p[0] - O[0]) * 1e5, (p[1] - O[1]) * 1e5];
const box = (x0: number, y0: number, x1: number, y1: number): LngLat[] => [ll(x0, y0), ll(x1, y0), ll(x1, y1), ll(x0, y1)];

function record(over: Partial<CrossingRecord> = {}): CrossingRecord {
  return {
    id: 'test-rail-over-path', label: 'a path under a rail deck', area: 'named', kind: 'rail-over-road', at: ll(0, 0),
    zone: box(-20, -20, 20, 20),
    plan: { decks: [{ ring: box(-15, -6, 15, 6), carries: 'rail', axisDeg: 90, bgt: ['L0004.test'] }] },
    heights: { streetUnder: 0.5, deckTop: 6.1, soffit: 5.0, soffitEstimated: true },
    binds: { over: [1], under: [2], bgt: ['L0004.test'] },
    evidence: { sources: ['BGT overbruggingsdeel L0004.test'], ortho: ['crop'], panoramas: ['TMX-test'], notes: '' },
    reviewed: { by: 'test', on: '2026-11-10', verdict: 'confirmed' },
    ...over,
  };
}

/** A straight cut along x from x0 to x1 at y, stations every 2 m, portals at the listed ends. */
function cut(x0: number, x1: number, y: number, portals: number[] = []): Cut {
  const x: number[] = [];
  for (let v = x0; v <= x1 + 1e-9; v += 2) x.push(v);
  const n = x.length, k = (v: number) => Array(n).fill(v);
  return {
    id: 'c', way: 7, kind: 'slot', motor: false, x, y: k(y), s: x.map(v => v - x0), floor: k(-2), left: k(3), right: k(3), wallL: k(1), wallR: k(1), rimL: k(1), rimR: k(1),
    portals: portals.map(at => ({ at: at < 0 ? n - 1 : at, dir: [1, 0] as Vec2, top: 1 })), bbox: [x0 - 10, y - 10, x1 + 10, y + 10],
  };
}

test('register files: every record validates, ids are unique across files', () => {
  const ids = new Set<string>();
  for (const f of CROSSING_FILES) {
    assert.deepEqual(validateFile(f), [], f.area);
    for (const r of f.records) { assert.ok(!ids.has(r.id), `duplicate ${r.id}`); ids.add(r.id); }
  }
  assert.equal(AUTHORED.length, ids.size);
});

test('the runtime extract is runtimeOf(the authored files) (regenerate: npx tsx scripts/crossings/compose.ts --runtime)', () => {
  assert.deepEqual(CROSSINGS, runtimeOf(AUTHORED).records);
  // Only what the game reads: no evidence, binds, piers or labels.
  for (const r of CROSSINGS) for (const k of ['evidence', 'binds', 'label', 'disagreements']) assert.ok(!(k in r), `${r.id}.${k}`);
  for (const r of CROSSINGS) assert.ok(!('piers' in r.plan) && !('walls' in r.plan) && !('tunnels' in r.plan), r.id);
});

test('validateRecord catches what a hand edit breaks', () => {
  assert.deepEqual(validateRecord(record()), []);
  assert.match(validateRecord(record({ id: 'Bad Id' })).join(), /kebab/);
  assert.match(validateRecord(record({ at: ll(100, 100) })).join(), /outside its zone/);
  assert.match(validateRecord(record({ plan: { decks: [{ ring: box(-15, -6, 15, 6), carries: 'road' }] } })).join(), /carries rail/);
  assert.match(validateRecord(record({ heights: { streetUnder: 7, soffit: 5, deckTop: 6 } })).join(), /soffit under the street/);
  assert.match(validateRecord(record({ evidence: { sources: ['x'], ortho: [], panoramas: [], notes: '' } })).join(), /without an orthophoto/);
  assert.match(validateRecord(record({ kind: 'bogus' as never })).join(), /unknown kind/);
});

test('game.carriedWays: validated, and carried into the runtime extract', () => {
  const road = { plan: { decks: [{ ring: box(-15, -6, 15, 6), carries: 'motorway' as const }] }, kind: 'road-over-road' as const };
  assert.deepEqual(validateRecord(record({ ...road, game: { carriedWays: { add: [7381785], drop: [26956988] } } })), []);
  assert.match(validateRecord(record({ ...road, game: { carriedWays: { add: [5], drop: [5] } } })).join(), /both add and drop/);
  assert.match(validateRecord(record({ ...road, game: { carriedWays: { add: [-1] } } })).join(), /lists of OSM way ids/);
  assert.match(validateRecord(record({ ...road, game: { carriedWays: { add: ['7' as never] } } })).join(), /lists of OSM way ids/);
  assert.match(validateRecord(record({ game: { carriedWays: { add: [5] } } })).join(), /without a road deck/);
  const rt = runtimeOf([record({ ...road, game: { cuts: 'none', carriedWays: { add: [7381785] } } })]).records[0];
  assert.deepEqual(rt.game, { cuts: 'none', carriedWays: { add: [7381785] } });
});

test('auto-checked records (review.by auto): validated, in the runtime marked auto, acting like reviewed ones', () => {
  const auto = record({ id: 'test-auto', reviewed: null, evidence: { sources: ['BGT x'], ortho: [], panoramas: [], notes: '' }, review: { by: 'auto', checks: ['bgt-deck', 'clearance'], at: '2026-12-17' } });
  assert.deepEqual(validateRecord(auto), []);
  assert.match(validateRecord({ ...auto, review: { by: 'auto', checks: [], at: '2026-12-17' } }).join(), /review must be/);
  assert.match(validateRecord({ ...auto, reviewed: { by: 'x', on: '2026-12-17', verdict: 'confirmed' }, evidence: { ...auto.evidence, ortho: ['c'], panoramas: ['p'] } }).join(), /at once/);
  const rt = runtimeOf([auto, record()]).records;
  assert.equal(rt.length, 2);
  assert.equal(rt[0].auto, true);
  assert.ok(!('auto' in rt[1]));
  assert.equal(crossingIndex(rt, project).size, 2);
  assert.equal(runtimeOf([record({ reviewed: null })]).records.length, 0);
});

test('heights.streetsUnder: one level per ground polygon under the deck, validated, kept in the runtime; absent = as before', () => {
  const base = record();
  const sq: LngLat[] = [[4.9, 52.37], [4.9001, 52.37], [4.9001, 52.3701], [4.9, 52.3701]];
  const su = { ring: sq, nap: -0.3, source: 'BGT wegdeel G0363.x' };
  const withSu = record({ heights: { ...base.heights, streetsUnder: [su, { ...su, nap: 1.2, source: 'BGT begroeidTerreindeel G0363.y' }] } });
  assert.deepEqual(validateRecord(withSu), []);
  const errs = (h: object) => validateRecord(record({ heights: { ...base.heights, ...h } })).join();
  assert.match(errs({ streetsUnder: [] }), /empty/);
  assert.match(errs({ streetsUnder: [{ ...su, ring: sq.slice(0, 2) }] }), /not a polygon/);
  assert.match(errs({ streetsUnder: [{ ...su, nap: 99 }] }), /not a NAP level/);
  assert.match(errs({ streetsUnder: [{ ...su, source: '' }] }), /source/);
  if (base.heights.soffit !== undefined) assert.match(errs({ streetsUnder: [{ ...su, nap: base.heights.soffit + 1 }] }), /under the soffit/);
  const rt = runtimeOf([withSu]).records[0];
  assert.deepEqual(rt.heights.streetsUnder?.map(x => x.nap), [-0.3, 1.2]);
  assert.ok(!('source' in rt.heights.streetsUnder![0]), 'the runtime leaves the sources to the register');
  assert.ok(!('streetsUnder' in runtimeOf([base]).records[0].heights));
});

test('game.levelsHeld: the streetsUnder levels stay in the record, out of the runtime; validated (lane viaduct-draw 2026-12-17)', () => {
  const base = record();
  const sq: LngLat[] = [[4.9, 52.37], [4.9001, 52.37], [4.9001, 52.3701], [4.9, 52.3701]];
  const su = { ring: sq, nap: -0.3, source: 'BGT wegdeel G0363.x' };
  const held = record({ heights: { ...base.heights, streetsUnder: [su] }, game: { levelsHeld: 'david-2026-12-17 level steps' } });
  assert.deepEqual(validateRecord(held), []);
  const rt = runtimeOf([held]).records[0];
  assert.ok(!('streetsUnder' in rt.heights), 'held: no levels in the runtime');
  assert.equal(rt.heights.streetUnder, base.heights.streetUnder, 'streetUnder stays');
  assert.equal(held.heights.streetsUnder?.length, 1, 'the record keeps its data');
  assert.match(validateRecord(record({ game: { levelsHeld: 'x' } })).join(), /levelsHeld/, 'nothing to hold');
  assert.match(validateRecord(record({ heights: { ...base.heights, streetsUnder: [su] }, game: { levelsHeld: ' ' } })).join(), /levelsHeld/, 'no reason');
  // The three held hand records (Jan van Galenstraat's levels are back, flat: the test below): the runtime has no
  // levels for them, their files keep them.
  const ids = ['robert-fruinlaan-ring-rail', 'a10-coen-junction-over-rail', 'solitudolaan-rail'];
  for (const id of ids) {
    const a = AUTHORED.find(r => r.id === id)!, c = CROSSINGS.find(r => r.id === id)!;
    assert.ok(a.game?.levelsHeld && a.heights.streetsUnder?.length, `${id}: held in the register`);
    assert.ok(!c.heights.streetsUnder, `${id}: no levels in the runtime`);
  }
});

test('game.levelsFlat: the floor caps lay the whole region at the lowest level, the levels stay in the runtime (lane viaduct-levels 2026-12-18)', () => {
  const base = record();
  const sq: LngLat[] = [[4.9, 52.37], [4.9001, 52.37], [4.9001, 52.3701], [4.9, 52.3701]];
  const su = [{ ring: sq, nap: -0.3, source: 'BGT wegdeel G0363.x' }, { ring: sq, nap: 0.4, source: 'BGT wegdeel G0363.y' }];
  const flat = record({ heights: { ...base.heights, streetsUnder: su }, game: { levelsFlat: 'david-2026-12-18 level steps smoothed' } });
  assert.deepEqual(validateRecord(flat), []);
  const rt = runtimeOf([flat]).records[0];
  assert.deepEqual(rt.heights.streetsUnder?.map(x => x.nap), [-0.3, 0.4], 'the levels stay in the runtime');
  const project = (p: LngLat): Vec2 => [p[0] * 1e5, p[1] * 1e5];
  const [cap] = floorCaps([rt], project);
  assert.equal(cap.levels, undefined, 'no level polygons: no steps');
  assert.equal(cap.streetNAP, Math.min(base.heights.streetUnder ?? Infinity, -0.3), 'the lowest level');
  const [plain] = floorCaps(runtimeOf([record({ heights: { ...base.heights, streetsUnder: su } })]).records, project);
  assert.equal(plain.levels?.length, 2, 'without it each polygon at its own level');
  assert.match(validateRecord(record({ game: { levelsFlat: 'x' } })).join(), /levelsFlat/, 'nothing to flatten');
  assert.match(validateRecord(record({ heights: { ...base.heights, streetsUnder: su }, game: { levelsFlat: 'x', levelsHeld: 'y' } })).join(), /levelsFlat/, 'not both');
  const jvg = CROSSINGS.find(r => r.id === 'jan-van-galenstraat-ring-rail')!;
  assert.ok(jvg.game?.levelsFlat && jvg.heights.streetsUnder?.length && !jvg.game.levelsHeld, 'Jan van Galenstraat: levels back, flat');
});

test('mergeStreetsUnder: touching entries within 0.1 m merge (area-weighted); apart, higher or holed ones stay', () => {
  const sq = (x: number, y: number, w = 1e-4): LngLat[] => [[x, y], [x + w, y], [x + w, y + w], [x, y + w]];
  const a = { ring: sq(4.9, 52.37), nap: 0 }, b = { ring: sq(4.9001, 52.37), nap: 0.08 }, c = { ring: sq(4.9002, 52.37), nap: 0.5 }, far = { ring: sq(4.91, 52.37), nap: 0.02 };
  const m = mergeStreetsUnder([a, b, c, far]);
  assert.equal(m.length, 3);
  const ab = m.find(e => e.ring.some(p => p[0] === 4.9) && e.ring.some(p => Math.abs(p[0] - 4.9002) < 1e-12))!;
  assert.ok(ab && Math.abs(ab.nap - 0.04) < 1e-4, 'a and b touch and merge at the mean');
  assert.ok(m.some(e => e.nap === 0.5) && m.some(e => e.nap === 0.02));
  // A chain may not widen past the limit: 0, 0.08, 0.16 side by side make two groups.
  assert.equal(mergeStreetsUnder([a, b, { ring: sq(4.9002, 52.37), nap: 0.16 }]).length, 2);
  // A ring round a hole stays apart from the ring that would close it only when the union is one polygon without holes.
  assert.deepEqual(mergeStreetsUnder([]), []);
});

test('an empty register changes nothing (byte-identical)', () => {
  const idx = crossingIndex([], project);
  assert.equal(idx.size, 0);
  const spans = [{ s0: 1, s1: 9, clear: 2, at: [0, 0] as Vec2 }];
  assert.deepEqual(idx.spans([[-50, 0], [50, 0]], spans, false), spans);
  const c = cut(-30, 30, 0, [0]);
  assert.deepEqual(idx.cuts([c]), [c]);
});

test('drafts act only when asked (an unreviewed record is a guess like the inference)', () => {
  assert.equal(crossingIndex([record({ reviewed: null })], project).size, 0);
  assert.equal(crossingIndex([record({ reviewed: null })], project, { drafts: true }).size, 1);
});

test('spans: a rail-over-road record replaces the inferred span with its rail deck', () => {
  const idx = crossingIndex([record()], project);
  const track: Vec2[] = [[-60, 0], [60, 0]];
  // The inference's false 73 m span triggered inside the zone goes; the deck (x -15..15) becomes the span.
  const out = idx.spans(track, [{ s0: 20, s1: 93, clear: 0.4, at: [0, 0] }], false);
  assert.equal(out.length, 1);
  assert.ok(Math.abs(out[0].s0 - 45) <= 1 && Math.abs(out[0].s1 - 75) <= 1, JSON.stringify(out));
  assert.equal(out[0].clear, 5.6);
  // A span outside every zone stays.
  const far = { s0: 0, s1: 4, clear: 2, at: [-58, 0] as Vec2 };
  assert.deepEqual(idx.spans(track, [far], false).filter(s => s.at === far.at), [far]);
  // A bridge way gets no record span (it is a deck already).
  assert.deepEqual(idx.spans(track, [], true), []);
  // A track beside the deck, not through it, gets none.
  assert.deepEqual(idx.spans([[-60, 9], [60, 9]], [], false), []);
  // A track crossing under the deck (the museum tram under the Kranenbergpad ring decks, north-south) gets none.
  assert.deepEqual(idx.spans([[0, -60], [0, 60]], [], false), []);
  assert.match(validateRecord(record({ plan: { decks: [{ ring: box(-15, -6, 15, 6), carries: 'rail' }] } })).join(), /axisDeg/);
});

test('spans: a track at street level under a rail deck gets no span (Kimpoweg tram under the Sloterdijk metro viaduct, #13)', () => {
  const idx = crossingIndex([record()], project);
  const track: Vec2[] = [[-60, 0], [60, 0]];
  // record(): street 0.5, deck top 6.1 NAP; midway 3.3 NAP = scene 1.93. A bed at scene -0.9 (0.47 NAP) is the street's.
  assert.deepEqual(idx.spans(track, [], false, () => -0.9), []);
  // A bed at the deck (scene 4.7 = 6.07 NAP) is on it.
  assert.equal(idx.spans(track, [], false, () => 4.7).length, 1);
  // No level given: the deck alone decides (as before).
  assert.equal(idx.spans(track, [], false).length, 1);
});

test('spans: a level record drops the inferred span and makes none', () => {
  const idx = crossingIndex([record({ kind: 'level', plan: { decks: [] } })], project);
  assert.deepEqual(idx.spans([[-60, 0], [60, 0]], [{ s0: 20, s1: 93, clear: 0.4, at: [0, 0] }], false), []);
});

test('cuts: a none record removes a cut inside its zone; a partial overlap is sliced; portals filtered', () => {
  const none = crossingIndex([record({ id: 'no-crossing', kind: 'none', plan: { decks: [] } })], project);
  const stats = { dropped: 0, sliced: 0, portalsDropped: 0 };
  assert.deepEqual(none.cuts([cut(-10, 10, 0, [0, -1])], stats), []);
  assert.equal(stats.dropped, 1);
  // A cut from x=-60 to 10: 15 of 36 stations lie in the zone (x >= -20): sliced to x <= -22, its far portal kept.
  const sliced = none.cuts([cut(-60, 10, 0, [0, -1])], stats);
  assert.equal(sliced.length, 1);
  assert.ok(Math.max(...sliced[0].x) < -20 && Math.min(...sliced[0].x) === -60);
  assert.equal(sliced[0].portals.length, 1);
  assert.equal(sliced[0].x.length, sliced[0].floor.length);
  // A cut outside the zone is the same object.
  const away = cut(100, 140, 0, [0]);
  assert.equal(none.cuts([away])[0], away);
});

test('cuts: a road-under record keeps the slot but only its listed portals', () => {
  const r = record({ id: 'slot', kind: 'road-under', plan: { decks: [], portals: [{ at: ll(-10, 0), headingDeg: 90 }] } });
  assert.deepEqual(gameDefaults('road-under'), { cuts: 'keep', portals: 'listed' });
  const idx = crossingIndex([r], project);
  const stats = { dropped: 0, sliced: 0, portalsDropped: 0 };
  const out = idx.cuts([cut(-10, 10, 0, [0, -1])], stats);
  assert.equal(out.length, 1);
  assert.deepEqual(out[0].portals.map(p => out[0].x[p.at]), [-10]);
  assert.equal(stats.portalsDropped, 1);
  // `game.portals: 'none'`: no mouth at all; 'keep': both.
  assert.equal(crossingIndex([{ ...r, game: { portals: 'none' } }], project).cuts([cut(-10, 10, 0, [0, -1])])[0].portals.length, 0);
  assert.equal(crossingIndex([{ ...r, game: { portals: 'keep' } }], project).cuts([cut(-10, 10, 0, [0, -1])])[0].portals.length, 2);
});

test('floorCaps: reviewed decks with a street level, never for level or none records', () => {
  const caps = floorCaps([record(), record({ id: 'lvl', kind: 'level' }), record({ id: 'draft', reviewed: null })], project);
  assert.deepEqual(caps.map(c => c.id), ['test-rail-over-path']);
  assert.equal(caps[0].streetNAP, 0.5);
  assert.equal(caps[0].rings[0].length, 4);
});
