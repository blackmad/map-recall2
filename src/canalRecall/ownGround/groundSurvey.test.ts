import test from 'node:test';
import assert from 'node:assert/strict';
import { drawnRaster, fillRings, judge, nearLines, pavedOnGrass, rasterOf, surveyRaster, worstSpots } from './groundSurvey';
import { encodeLine } from './parks';
import { judgeCounters, type Counters } from '../../../scripts/own-ground/ground-survey';

type V = [number, number];
const box = (x0: number, y0: number, x1: number, y1: number): V[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];
/** A quad over a box, its height given at the west and the east side. */
const quad = (b: V[], w: number, e = w) => ({ positions: new Float32Array(b.flatMap((p, i) => [p[0], p[1], i === 0 || i === 3 ? w : e])), indices: new Uint32Array([0, 1, 2, 0, 2, 3]) });
const r = rasterOf([0, 0, 40, 40]);
const survey = (surfaces: { c: string; k: string; h?: number; b: V[] }[], key = '0_0', water: V[][] = [], ways: { tags: Record<string, string>; points: V[] }[] = [], slopes: { rings: V[][] }[] = []) => surveyRaster({
  key: '0_0', waterAround: water.length ? [{ polygons: water.map(b => [b]), shores: [] }] : [],
  roadsAround: [{ version: 2, key, surfaces: surfaces.map(s => ({ k: s.k, c: s.c, h: s.h ?? 0, r: [encodeLine(s.b)] })), kerbs: [], coverWays: [] }],
} as never, r, ways, slopes);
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
  const c = (o: Partial<Counters>): Counters => ({ mismatch: 100, deckless: 0, steep: 50, cut: 20, blocked: 1, ...o });
  const known = { panel: [], cells: { '0_0': c({}) } };
  assert.deepEqual(judgeCounters([{ key: '0_0', counters: c({ mismatch: 102 }) }], known).fails, []);
  const { fails, lower, next } = judgeCounters([{ key: '0_0', counters: c({ steep: 40, cut: 30, blocked: 2 }) }], known);
  assert.equal(fails.length, 2); assert.match(fails[0], /cut: 30, ceiling 20/); assert.match(fails[1], /blocked: 2/); assert.equal(lower.length, 1);
  assert.deepEqual(next['0_0'], c({ steep: 40 }));
  assert.match(judgeCounters([{ key: '1_0', counters: c({}) }], known).fails[0], /no ceiling/);
});

// The survey's own class decides, not what the game painted: a road of 20 m with a strip of 20 m beside it, all drawn in asphalt.
const beside = (strip: { c: string; k: string }, highway: string, tags: Record<string, string> = {}, h = 0) => judge(r, survey(
  [{ c: 'carriage', k: 'asphalt', h, b: box(0, 0, 20, 40) }, { ...strip, b: box(20, 0, 40, 40) }], '0_0', [], [{ tags: { highway, ...tags }, points: [[10, 0], [10, 40]] }]), drawn({ asphalt: quad(all, 0) }), flat);
test('a motorway shoulder, median or slip road verge drawn in its asphalt counts by rule, on a line of its own', () => {
  for (const c of ['berm', 'verge', 'island']) for (const way of ['motorway', 'motorway_link']) {
    const q = beside({ c, k: 'paving' }, way);
    assert.equal(q.m2.mismatch, 0, `${c} ${way}`); assert.ok(q.motorEdge > 700, `${q.motorEdge}`);
  }
});
test('a footway, cycle path or square beside a motorway still counts', () => {
  for (const c of ['foot', 'pedestrian', 'square']) { const q = beside({ c, k: 'paving' }, 'motorway'); assert.ok(q.m2.mismatch > 700, c); assert.equal(q.motorEdge, 0, c); }
  const q = beside({ c: 'cycle', k: 'cycle' }, 'motorway'); assert.ok(q.m2.mismatch > 700); assert.equal(q.motorEdge, 0);
});
test('a verge along an ordinary street still counts, also where a motorway crosses over that street', () => {
  for (const way of ['residential', 'primary', 'trunk']) { const q = beside({ c: 'berm', k: 'paving' }, way); assert.ok(q.m2.mismatch > 700, way); assert.equal(q.motorEdge, 0, way); }
  assert.equal(beside({ c: 'berm', k: 'paving' }, 'motorway', { bridge: 'yes' }).motorEdge, 0);
});

const bank = (c: string, k: string, marked: boolean, layer = 'brick') => judge(r, survey([{ c, k, b: all }], '0_0', [], [], marked ? [{ rings: [all] }] : []), drawn({ [layer]: quad(all, 0) }), flat);
test('a paved slope of the survey drawn in stone counts by rule, on a line of its own', () => {
  const q = bank('berm', 'paving', true); assert.equal(q.m2.mismatch, 0); assert.equal(q.stoneBank, 1600);
  assert.equal(bank('berm', 'paving', true, 'asphalt').m2.mismatch, 1600, 'stone only: asphalt there is still wrong');
});
test('a green or loose slope drawn in stone still counts', () => {
  for (const k of ['grass', 'gravel']) { const q = bank('verge', k, true); assert.equal(q.m2.mismatch, 1600, k); assert.equal(q.stoneBank, 0, k); }
});
test('a flat paved piece drawn in stone still counts', () => {
  const q = bank('square', 'paving', false); assert.equal(q.m2.mismatch, 1600); assert.equal(q.stoneBank, 0);
});
