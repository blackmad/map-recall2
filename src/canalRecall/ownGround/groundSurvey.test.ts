import test from 'node:test';
import assert from 'node:assert/strict';
import { drawnRaster, fillRings, judge, nearLines, pavedOnGrass, rasterOf, surveyRaster, underNeighbours, worstSpots } from './groundSurvey';
import { encodeLine } from './parks';
import { judgeCounters, shardOf, type Counters } from '../../../scripts/own-ground/ground-survey';

type V = [number, number];
const box = (x0: number, y0: number, x1: number, y1: number): V[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A quad over a box, its height given at the west and the east side. */
const quad = (b: V[], w: number, e = w) => ({ positions: new Float32Array(b.flatMap((p, i) => [p[0], p[1], i === 0 || i === 3 ? w : e])), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
const join = (parts: ReturnType<typeof quad>[]) => ({ positions: new Float32Array(parts.flatMap(p => [...p.positions])), indices: new Uint32Array(parts.flatMap((p, i) => [...p.indices].map(k => k + 4 * i))) });
const r = rasterOf([0, 0, 40, 40]);
const survey = (surfaces: { c: string; k: string; h?: number; b: V[] }[], key = '0_0', water: V[][] = []) => surveyRaster({
  key: '0_0', waterAround: water.length ? [{ polygons: water.map(b => [b]), shores: [] }] : [],
  roadsAround: [{ version: 2, key, surfaces: surfaces.map(s => ({ k: s.k, c: s.c, h: s.h ?? 0, r: [encodeLine(s.b)] })), kerbs: [], coverWays: [] }],
} as never, r);
const drawn = (layers: object) => drawnRaster({ layers, mask: null } as never, r);
const all = box(0, 0, 40, 40), flat = () => 0;

test('rings fill their samples, holes left out', () => {
  let n = 0; fillRings(r, [box(10, 10, 20, 20), box(12, 12, 14, 14)], () => { n++; });
  assert.equal(n * r.res * r.res, 96);
});

test('a road drawn as a road is right; grass over it is a mismatch, counted by pair', () => {
  const s = survey([{ c: 'carriage', k: 'asphalt', b: all }]);
  assert.equal(judge(r, s, drawn({ asphalt: quad(all, 0) }), flat).m2.mismatch, 0);
  const q = judge(r, s, drawn({ asphalt: quad(all, 0), lawn: quad(box(10, 10, 20, 20), 0.1) }), flat);
  // One sample along the patch's edge is tolerated.
  assert.equal(q.m2.mismatch, 81); assert.equal(q.pairs['road>grass'], 81); assert.equal(q.surveyed.road, 1600);
  assert.equal(q.m2.cut, 100, 'grass 10 cm over the road shows through it');
});

test('open ground under a drawn path is two sources disagreeing; under nothing it is a hole', () => {
  const s = surveyRaster({ key: '0_0', waterAround: [], openGroundAround: [{ version: 1, key: '0_0', areas: [{ id: 'a', k: 'meadow', r: [encodeLine(all)] }] }] } as never, r);
  const q = judge(r, s, drawn({ paving: quad(all, 0) }), flat);
  assert.equal(q.m2.mismatch, 0); assert.equal(q.disputed['grass>footway'], 1600);
  assert.equal(judge(r, s, drawn({ land: quad(all, 0) }), flat).pairs['grass>none'], 1600);
  assert.equal(judge(r, survey([{ c: 'verge', k: 'grass', b: all }]), drawn({ paving: quad(all, 0) }), flat).pairs['grass>footway'], 1600, 'a surveyed verge is a road surface');
});

test('a hole reads as nothing drawn, a neighbour cell\'s polygon is not judged', () => {
  assert.equal(judge(r, survey([{ c: 'foot', k: 'paving', b: all }]), drawn({}), flat).pairs['footway>none'], 1600);
  assert.deepEqual(judge(r, survey([{ c: 'foot', k: 'paving', b: all }], '1_0'), drawn({}), flat).surveyed, {});
});

test('the one-paving rule is not a fault, but is counted', () => {
  const q = judge(r, survey([{ c: 'berm', k: 'asphalt', b: all }]), drawn({ paving: quad(all, 0) }), flat);
  assert.equal(q.m2.mismatch, 0); assert.equal(q.byRule['road>footway'], 1600);
});

test('a raised road over a street needs its deck; a raised car park with nothing drawn is a roof', () => {
  const s = survey([{ c: 'carriage', k: 'asphalt', b: all }, { c: 'carriage', k: 'asphalt', h: 1, b: box(0, 10, 40, 20) }]);
  assert.equal(judge(r, s, drawn({ asphalt: quad(all, 0) }), flat).m2.deckless, 400);
  assert.equal(judge(r, s, drawn({ asphalt: quad(all, 0), klinker: quad(box(0, 10, 40, 20), 5) }), flat).m2.deckless, 0);
  assert.equal(judge(r, s, drawn({ asphalt: quad(all, 4) }), flat).m2.deckless, 0, 'the road stands over the relief');
  const q = judge(r, survey([{ c: 'parking', k: 'asphalt', h: 1, b: all }]), drawn({ land: quad(all, 0) }), flat);
  assert.equal(q.roofs, 1600); assert.equal(q.m2.mismatch, 0);
});

test('the end of a bridge on a deck that stands has its deck; pressed flat, cut off from it, or with none under it, the road is deckless', () => {
  const s = survey([{ c: 'carriage', k: 'asphalt', b: all }, { c: 'carriage', k: 'asphalt', h: 1, b: box(0, 10, 40, 20) }]), street = quad(all, 0);
  const high = box(0, 10, 30, 20), end = box(30, 10, 40, 20), judged = (paving: ReturnType<typeof quad>[], decks: ReturnType<typeof quad>[]) => judge(r, s, drawn({ asphalt: street, klinker: join(paving), deckTop: join(decks) }), flat).m2.deckless;
  assert.equal(judged([quad(high, 5), quad(end, 1)], [quad(high, 4.85), quad(end, 0.85)]), 0, 'it comes down at its end');
  assert.equal(judged([quad(high, 5), quad(end, 1)], [quad(high, 4.85)]), 100, 'no deck under the end');
  assert.equal(judged([quad(high, 5), quad(end, 1)], [quad(high, 4.85), quad(end, 0.4)]), 100, 'the deck lies too far under it to be its own');
  assert.equal(judged([quad(high, 1), quad(end, 1)], [quad(high, 0.85), quad(end, 0.85)]), 400, 'the whole bridge pressed flat, deck and all');
  assert.equal(judged([quad(box(0, 10, 28, 20), 5), quad(end, 1)], [quad(box(0, 10, 28, 20), 4.85), quad(end, 0.85)]), 120, 'a flat piece beside a standing bridge, not of it');
  assert.equal(judge(r, s, drawn({ asphalt: street }), flat).m2.deckless, 400, 'no bridge at all');
});

test('steep: paving on a sustained slope, not a kerb, not grass, not steps', () => {
  const s = survey([]), slope = { paving: quad(all, 0, 12) };
  assert.ok(judge(r, s, drawn(slope), flat).m2.steep > 1300);
  assert.equal(judge(r, s, drawn({ paving: quad(all, 0, 4) }), flat).m2.steep, 0);
  assert.equal(judge(r, s, drawn({ lawn: quad(all, 0, 12) }), flat).m2.steep, 0);
  assert.equal(judge(r, s, drawn({ asphalt: quad(all, 0), paving: quad(box(20, 0, 40, 40), 0.5) }), flat).m2.steep, 0, 'a step is not a slope');
  assert.equal(judge(r, s, drawn(slope), flat, nearLines(r, [[[0, 20], [40, 20]]], 25)).m2.steep, 0);
});

test('layers level within 2 cm go by draw rank, and levels over 1 m apart do not cross', () => {
  const d = drawn({ land: quad(all, 0.01), asphalt: quad(all, 0) });
  assert.equal(judge(r, survey([{ c: 'carriage', k: 'asphalt', b: all }]), d, flat).m2.mismatch, 0);
  assert.equal(judge(r, survey([]), drawn({ lawn: quad(all, 3), asphalt: quad(all, 0) }), flat).m2.cut, 0);
});

test('a surveyed verge clear above a deck\'s hidden top is no crossing; a bank through the top is', () => {
  const verge = survey([{ c: 'verge', k: 'grass', h: 1, b: all }]), cut = (s: typeof verge, w: number, e = w) => judge(r, s, drawn({ deckTop: quad(all, 0), lawn: quad(all, w, e) }), flat).m2.cut;
  assert.equal(cut(verge, 0.14), 0);
  assert.ok(cut(verge, -0.4, 0.4) > 740, 'the whole bank above the top counts, not only where it is within 10 cm');
  assert.equal(cut(verge, -7.9, 8.1), 80, 'a steep bank too: the nearest sample is 20 cm above the top, and counts');
  assert.ok(cut(verge, 0, 0.3) > 1400, 'and one that only comes down to it');
  assert.equal(cut(verge, 0.05), 1600, 'nearer than a verge is drawn');
  assert.equal(cut(verge, 0.4), 1600, 'over STREET_OVER_TOP_M it is another level');
  assert.equal(cut(survey([{ c: 'carriage', k: 'asphalt', h: 1, b: all }]), 0.14), 1600, 'grass over a surveyed road');
  assert.equal(cut(survey([]), 0.14), 1600, 'grass the survey does not know');
  const meadow = surveyRaster({ key: '0_0', waterAround: [], openGroundAround: [{ version: 1, key: '0_0', areas: [{ id: 'a', k: 'meadow', r: [encodeLine(all)] }] }] } as never, r);
  assert.equal(cut(meadow, 0.14), 1600, 'open ground over a deck is no verge of the road');
});

test('a track bed on surveyed gravel is right, on a road it is not', () => {
  const on = (k: string) => judge(r, survey([{ c: 'carriage', k, b: all }]), drawn({ [k]: quad(all, 0), ballast: quad(all, 0.2) }), flat).m2;
  assert.deepEqual([on('gravel').mismatch, on('gravel').cut], [0, 0]); assert.deepEqual([on('asphalt').mismatch, on('asphalt').cut], [1600, 1600]);
});

test('jetties over water are not a fault; the worst spots name what is wrong', () => {
  const s = survey([], '0_0', [all]);
  assert.equal(judge(r, s, drawn({ deckTop: quad(all, 1) }), flat).m2.mismatch, 0);
  const d = drawn({ paving: quad(box(0, 0, 10, 10), 0) , water: quad(all, -1) }), [w] = worstSpots(r, s, d, judge(r, s, d, flat).fault, 1);
  assert.equal(w.what, 'water drawn as paving'); assert.ok(Math.abs(w.x - 4.75) < 0.6);
});

test('paving on what the photo shows as grass, a bare tree and a lone green pixel left out', () => {
  const grass = [101, 118, 102], tree = [114, 115, 111], rgb = new Uint8Array(r.w * r.h * 3);
  // North up: the southern half is grass.
  for (let j = 0; j < r.h; j++) for (let i = 0; i < r.w; i++) rgb.set(j >= r.h / 2 ? grass : tree, (j * r.w + i) * 3);
  rgb.set(grass, (10 * r.w + 10) * 3);
  const q = judge(r, survey([]), drawn({ paving: quad(box(0, 0, 20, 40), 0), lawn: quad(box(20, 0, 40, 40), 0) }), flat), m = pavedOnGrass(r, rgb, q.drawn);
  assert.equal(m[10 * r.w + 10], 1, 'paved, on grass'); assert.equal(m[10 * r.w + 60], 0, 'drawn as grass'); assert.equal(m[60 * r.w + 10], 0, 'under a bare tree');
});

test('a ceiling only falls', () => {
  const c = (o: Partial<Counters>): Counters => ({ mismatch: 100, deckless: 0, steep: 50, cut: 20, blocked: 1, hole: 0, gap: 30, hanging: 0, shard: 9, raised: 0, verge: 0, needle: 3, red: 0, ...o });
  const known = { panel: [], cells: { '0_0': c({}) } };
  assert.deepEqual(judgeCounters([{ key: '0_0', counters: c({ mismatch: 102 }) }], known).fails, []);
  const { fails, lower, next } = judgeCounters([{ key: '0_0', counters: c({ steep: 40, cut: 30, blocked: 2 }) }], known);
  assert.equal(fails.length, 2); assert.match(fails[0], /cut: 30, ceiling 20/); assert.match(fails[1], /blocked: 2/); assert.equal(lower.length, 1);
  assert.deepEqual(next['0_0'], c({ steep: 40 }));
  assert.match(judgeCounters([{ key: '0_0', counters: c({ needle: 4, gap: 31 }) }], known).fails.join(), /^0_0 needle: 4, ceiling 3$/);
  assert.match(judgeCounters([{ key: '1_0', counters: c({}) }], known).fails[0], /no ceiling/);
});

test('a bike strip that is plain on the street is right in asphalt, any other cycle path is not', () => {
  const road = { version: 2, key: '0_0', surfaces: [{ k: 'asphalt', c: 'carriage', h: 0, r: [encodeLine(box(0, 0, 40, 10))] }, { k: 'cycle', c: 'cycle', h: 0, r: [encodeLine(box(0, 10, 40, 12))] }], kerbs: [], coverWays: [] };
  const seen = (name: string) => surveyRaster({
    key: '0_0', waterAround: [], roadsAround: [road], project: (p: V) => p, osmAround: [],
    osm: { ways: [{ id: 1, tags: { highway: 'tertiary', name, 'cycleway:left': 'lane' }, g: [[0, 5], [40, 5]] }], areas: [] },
  } as never, r);
  const grey = drawn({ asphalt: quad(all, 0) });
  assert.equal(judge(r, seen('Distelweg'), grey, flat).pairs['cycle>road'], undefined);
  assert.ok(judge(r, seen('Kinkerstraat'), grey, flat).pairs['cycle>road']! > 0);
});

test('a bridge the neighbour cell draws hides the slope under it; level with the street it changes nothing', () => {
  const s = survey([{ c: 'carriage', k: 'asphalt', b: all }]), layers = { asphalt: quad(all, 0, 12) };
  const judged = (decks: object[]) => judge(r, s, drawnRaster({ layers, mask: null } as never, r, decks as never), flat).m2;
  const open = judged([]), under = judged([quad(box(0, 10, 40, 20), 16)]);
  assert.ok(open.steep > 1000); assert.ok(under.steep <= open.steep - 300 && under.steep >= open.steep - 500, `${open.steep} -> ${under.steep}`);
  assert.equal(under.mismatch, 0, 'the street under it is still drawn');
  assert.deepEqual(judged([quad(box(0, 10, 40, 20), 0, 12)]), open);
});

test('a patch is judged by the neighbour\'s ground where that lies over it, and only there', () => {
  // The survey has a street; this cell draws grass, the neighbour its asphalt over one strip and, further on, under the grass.
  const s = survey([{ c: 'carriage', k: 'asphalt', b: all }]), d = drawn({ lawn: quad(all, 1) }), q = judge(r, s, d, flat);
  const near = rasterOf([10, 10, 20, 20], r.res), over = (l: string, z: number) => underNeighbours(r, s, d, q.drawn, q.fault.mismatch, [{ r: near, d: drawnRaster({ layers: { [l]: quad(all, z) }, mask: null } as never, near) }]);
  const wrong = (m: Uint8Array) => m.reduce((n, v) => n + v, 0) * r.res * r.res;
  assert.equal(wrong(q.fault.mismatch) - wrong(over('asphalt', 1.2).wrong), 100, 'the road lies over the grass inside its window');
  assert.equal(wrong(over('asphalt', 0.5).wrong), wrong(q.fault.mismatch), 'a road under the grass is not seen');
  const paved = over('paving', 1.2);
  assert.equal(wrong(paved.wrong), wrong(q.fault.mismatch), 'the wrong surface from next door stays a fault');
  assert.notDeepEqual(paved.d.layer, d.layer, 'and is named by what is seen');
  assert.deepEqual(q.drawn, judge(r, s, d, flat).drawn, 'the cell\'s own reading is left as it was');
});

test('the shards of a city run hold every cell once', () => {
  const cells = Array.from({ length: 291 }, (_, i) => i);
  assert.deepEqual(['1/3', '2/3', '3/3'].flatMap(p => shardOf(cells, p)), cells);
  assert.throws(() => shardOf(cells, '0/3'));
});
