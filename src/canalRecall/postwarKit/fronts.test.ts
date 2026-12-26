// The street fronts of generated flats built 1945-1984 (postwarKit/fronts.ts), `?postwarFronts=1`.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { FRONT_SHARES, longestWallM, POSTWAR_FRONT_COMPONENTS, postwarFrontFor, postwarFrontIds, levelRunBands, postwarFrontsOn, STACK, STACK_DOOR, stackAxes, GROUND_SHARES, withClosedGround } from './fronts.ts';
import { ExtraSink, type ExtraContext } from '../facadeExtraCore.ts';
import { windowSpans } from '../facadeOrnaments.ts';
import { WALL_COMPONENTS } from '../facadeExtras.ts';

test('the flag reads the page query and is on by default', () => {
  assert.equal(postwarFrontsOn('?postwarFronts=0'), false);
  assert.equal(postwarFrontsOn(''), true);
});

type Reading = { stratum: string; face?: string; balcony?: string; balconyFront?: string; band?: boolean; panels?: unknown };
test('the shares are the read ones', () => {
  const { fronts } = JSON.parse(fs.readFileSync(new URL('../../../scripts/postwar-fronts/readings.json', import.meta.url), 'utf8')) as { fronts: Reading[] };
  const read = fronts.filter(f => f.face === 'front'), of = (p: (s: string) => boolean) => read.filter(f => p(f.stratum));
  const groups: [keyof typeof FRONT_SHARES, Reading[]][] = [['flat-1945', of(s => s === 'flat-1945' || s === 'flat-1955')], ['flat-1965', of(s => s === 'flat-1965')], ['flat-1975', of(s => s === 'flat-1975')], ['row', of(s => s.startsWith('row'))]];
  for (const [key, list] of groups) {
    const share = (p: (f: Reading) => boolean) => list.filter(p).length / list.length;
    assert.ok(Math.abs(share(f => !!f.band) - FRONT_SHARES[key].bands) < 0.005, `${key} bands ${share(f => !!f.band)}`);
    if (key !== 'row') assert.ok(Math.abs(share(f => !!f.balcony && f.balcony !== 'none' && f.balcony !== 'french') - FRONT_SHARES[key].balcony) < 0.005, `${key} balconies`);
  }
});

test('drawn shares follow, one front per block, no stacks on low rows', () => {
  const n = 4000, draws = Array.from({ length: n }, (_, i) => postwarFrontFor(1955, 4, `b${i}`));
  assert.ok(Math.abs(draws.filter(d => d.balcony).length / n - FRONT_SHARES['flat-1945'].balcony) < 0.03);
  assert.ok(Math.abs(draws.filter(d => d.bands).length / n - FRONT_SHARES['flat-1945'].bands) < 0.03);
  assert.deepEqual(postwarFrontFor(1978, 5, 'x'), postwarFrontFor(1978, 5, 'x'));
  for (let i = 0; i < 500; i++) assert.equal(postwarFrontFor(1955, 2, `b${i}`).balcony, undefined);
});

test('stacks stand either side of the stair door, never at a wall end or side by side', () => {
  assert.deepEqual(stackAxes(5, 2), [1, 3]);
  assert.deepEqual(stackAxes(2, 0), []);
  for (let count = 3; count < 24; count++) for (let door = 0; door < count; door++) {
    const axes = stackAxes(count, door);
    assert.ok(axes.every(a => a > 0 && a < count - 1 && (a !== door || count < 5)), `${count} ${door}: ${axes}`);
    for (let i = 1; i < axes.length; i++) assert.ok(axes[i] - axes[i - 1] >= 2);
  }
});

const wall = (front: ExtraContext['postwarFront'], extra: Partial<ExtraContext> = {}): ExtraContext => ({
  id: '0363100012000001', style: 'modern', wallKey: 'w', f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: 1, len: 15 }, base: 0, top: 12.6,
  layout: { bays: 5, bayWidthM: 3, storeys: 3, groundM: 3.1, storeyM: 3.1, doorBays: [2] } as unknown as ExtraContext['layout'], wallHex: '#8a5a48', accentHex: '#ffffff', groundLevel: true, streetSide: true,
  openings: { upper: { axes: [0.5], width: 0.7, sill: 0.28, head: 0.78 }, ground: { axes: [0.5], width: 0.7, sill: 0.28, head: 0.78 }, doorWindow: null, door: { axis: 0.5, width: 0.3, bottom: 0, top: 0.75 } } as unknown as ExtraContext['openings'],
  postwarFront: front, ...extra,
});
const draw = (id: string, c: ExtraContext, budget = 1600) => { const s = new ExtraSink(budget); POSTWAR_FRONT_COMPONENTS.find(p => p.id === id)!.build(c, s, 0); return s; };
const flat = { frontHex: '#e4e2da', balcony: 'framed', front: 'panel' } as const;

test('a long front spreads its stacks over its whole length', () => {
  for (const count of [16, 28, 40]) {
    const axes = stackAxes(count, 2, 6);
    assert.ok(axes.length >= 2 && axes.length <= 6, `${count}: ${axes}`);
    assert.ok(axes.at(-1)! > count * 0.6, `${count}: ${axes}`);
  }
});

test('a long slab of six storeys carries a balustrade on every storey', () => {
  assert.equal(postwarFrontFor(1958, 8, 'x', true).balcony, 'deck');
  assert.notEqual(postwarFrontFor(1958, 8, 'x').balcony, 'deck');
  assert.notEqual(postwarFrontFor(1958, 4, 'x', true).balcony, 'deck');
  assert.ok(Math.abs(longestWallM([[[[4.9, 52.37], [4.9, 52.371], [4.9001, 52.371], [4.9, 52.37]]]]) - 110.75) < 0.05);
  const c = wall({ balcony: 'deck', front: 'panel', frontHex: '#e4e2da' });
  const long = { ...c, f: { ...c.f, len: 60 }, layout: { ...c.layout, bays: 20 } } as ExtraContext, s = draw('postwar-balcony-stacks', long);
  assert.equal(new Set(s.tris.flatMap(t => t.p.map(p => p[2])).filter(z => z > 0).map(z => Math.floor((z - 2.9) / 3.1))).size, 3);
  assert.ok(Math.max(...s.tris.flatMap(t => t.p.map(p => p[0]))) > 59);
});

test('a stack stands clear of the neighbouring windows and of the ground storey', () => {
  for (const balcony of ['framed', 'slab'] as const) for (const front of ['panel', 'bars'] as const) {
    const c = wall({ ...flat, balcony, front }), s = draw('postwar-balcony-stacks', c), row = windowSpans(c, 0);
    assert.ok(s.tris.length > 100, `${balcony} ${front} drew ${s.tris.length}`);
    for (const t of s.tris) for (const [x, , z] of t.p) {
      assert.ok(z > 2.9 && z <= 12.6, `z ${z}`);
      for (const i of [0, 2, 4]) assert.ok(Math.abs(x - row[i].x) > row[i].hw - 0.03, `over window ${i} at ${x}`);
    }
  }
});

test('a balcony has a door from its slab to the window heads, and a rail that reaches over the sills beside it', () => {
  for (const balcony of ['framed', 'slab'] as const) for (const front of ['panel', 'bars'] as const) {
    const c = wall({ ...flat, balcony, front }), s = draw('postwar-balcony-stacks', c), w = windowSpans(c, 0)[1];
    const deck = c.layout.groundM + STACK.rise, own = s.tris.filter(t => t.p.every(p => Math.abs(p[0] - w.x) < STACK.halfW + 0.2 && p[2] < deck + c.layout.storeyM - 0.4 && p[2] > deck - 0.3));
    // Measured: the slab's top 0.52-0.80 m under the sills, the rail 1.0-1.07 m over the slab.
    assert.ok(w.z0 - deck > 0.52 && w.z0 - deck < 0.81, `sill ${w.z0 - deck} over the slab`);
    assert.ok(STACK.rail >= 1 && STACK.rail <= 1.07 && deck + STACK.rail > w.z0 + 0.2);
    const door = own.filter(t => t.hex === '#efece4' && t.p.every(p => Math.abs(p[1]) >= STACK_DOOR.out - 1e-6)), zs = door.flatMap(t => t.p.map(p => p[2]));
    assert.ok(Math.abs(Math.min(...zs) - deck) < 1e-6 && Math.abs(Math.max(...zs) - w.z1) < 1e-6, `${balcony} ${front}: door ${Math.min(...zs)}-${Math.max(...zs)}`);
    assert.ok(own.some(t => t.hex === flat.frontHex && t.p.some(p => Math.abs(p[2] - deck - STACK.rail) < 1e-6)), 'the rail');
  }
});

test('the door takes the place of the casement: the outer side of a pair, or by turns on an odd count', () => {
  const doorX = (c: ExtraContext) => { const s = draw('postwar-balcony-stacks', c), w = windowSpans(c, 0)[1], xs = s.tris.filter(t => t.hex === '#efece4' && t.p.every(p => Math.abs(p[0] - w.x) < w.hw + 0.01)).flatMap(t => t.p.map(p => p[0])); return (Math.min(...xs) + Math.max(...xs)) / 2 - w.x; };
  const base = wall({ ...flat, casement: true });
  assert.ok(doorX(base) > 0, 'second of an odd wall');
  const pair = { ...base, layout: { ...base.layout, bays: 3, bayWidthM: 5, doorBays: [1] }, openings: { ...base.openings!, upper: { ...base.openings!.upper, axes: [0.25, 0.75], width: 0.35 } } } as ExtraContext;
  assert.ok(doorX(pair) > 0, 'second window of a cell');
});

test('a read balcony wins, and a short budget draws whole stacks or none', () => {
  assert.equal(draw('postwar-balcony-stacks', wall(flat, { readBalconies: [1] })).tris.length, 0);
  assert.equal(draw('postwar-balcony-stacks', wall(flat), 120).tris.length, 0);
});

test('never dice: every part is forced by the block\'s draw', () => {
  for (const p of POSTWAR_FRONT_COMPONENTS) { assert.equal(p.p, 0); assert.ok(WALL_COMPONENTS.includes(p)); }
  assert.deepEqual(postwarFrontIds({}), []);
  assert.deepEqual(postwarFrontIds({ ...flat, bands: true, panelHex: '#fff', ground: 'lights', groundHex: '#fff', read: { openings: [], stairs: [], balconies: [], garages: [] } }), POSTWAR_FRONT_COMPONENTS.map(p => p.id));
});

test('closed grounds: the read shares, never on a low row, and only the drawn kind', () => {
  const { fronts } = JSON.parse(fs.readFileSync(new URL('../../../scripts/postwar-fronts/readings.json', import.meta.url), 'utf8')) as { fronts: { stratum: string; ground?: string; groundKind?: string }[] };
  for (const [key, p] of Object.entries(GROUND_SHARES)) {
    // The 28 flats of 1985-2004 were read as counts, not one by one: whole houses out of 28.
    if (key === 'flat-1985') { for (const share of Object.values(p)) assert.ok(Math.abs(share * 28 - Math.round(share * 28)) < 1e-9); continue; }
    const read = fronts.filter(f => f.stratum === key && (f.ground === 'closed' || f.ground === 'homes'));
    for (const kind of ['garages', 'stores', 'lights'] as const) assert.ok(Math.abs(read.filter(f => f.groundKind === kind).length / read.length - p[kind]) < 1e-9, `${key} ${kind}`);
  }
  const n = 4000, draws = Array.from({ length: n }, (_, i) => withClosedGround({}, 1970, 5, `b${i}`));
  assert.ok(Math.abs(draws.filter(d => d.ground === 'garages').length / n - 5 / 11) < 0.03);
  assert.deepEqual(withClosedGround({}, 1970, 2, 'b1'), {});
  assert.ok(!draws.some(d => d.ground === 'stores'));
});

test('a closed ground has no house windows on the street, its doors clear the front door, and every spot is used', () => {
  const build = POSTWAR_FRONT_COMPONENTS.find(c => c.id === 'postwar-closed-ground')!.build;
  for (const ground of ['garages', 'stores', 'lights'] as const) {
    const c = wall({ ground, groundHex: '#2f5f93' }), sink = new ExtraSink(9999);
    build(c, sink, 0.4);
    const xs = sink.tris.flatMap(t => t.p.map(p => Math.abs(p[0])));
    assert.ok(sink.tris.length > 0 && sink.tris.every(t => t.p.every(p => p[2] < c.layout.groundM)), ground);
    assert.ok(Math.min(...xs) < 3 && Math.max(...xs) > 12, `${ground}: both ends of the wall`);
    assert.equal(windowSpans(c, -1).length, 0);
    assert.ok(windowSpans(c, 0).length > 0);
  }
  assert.ok(windowSpans(wall({ ground: 'lights', groundHex: '#2f5f93' }, { streetSide: false }), -1).length > 0, 'the back keeps its windows');
});

test('a terrace shares its floor bands or has none', () => {
  type H = { id: string; run: string | null; heightM: number; style: string; postwarFront?: ExtraContext['postwarFront']; registerForce?: string[] };
  const house = (id: string, run: string | null, heightM: number, bands = true): H => ({ id, run, heightM, style: 'modern', ...(bands ? { postwarFront: { bands: true as const }, registerForce: ['postwar-floor-bands', 'other'] } : {}) });
  const of = (list: H[]) => levelRunBands(list, b => b.run, b => Math.round(b.heightM / 3.15));
  const level = of([house('a', 'r', 9.4), house('b', 'r', 9.6)]);
  assert.ok(level.every(b => b.postwarFront?.bands && Math.abs(b.postwarFront.bandPitchM! - 9.5 / 3) < 1e-9), 'one line for both');
  for (const other of [house('b', 'r', 12.6), house('b', 'r', 9.4, false)]) {
    const [a, b] = of([house('a', 'r', 9.4), other]);
    assert.equal(a.postwarFront?.bands, undefined); assert.deepEqual(a.registerForce, ['other']); assert.equal(b.postwarFront?.bands, undefined);
    assert.ok(b.postwarFront, 'the neighbour rolls no slab bands of its own');
  }
  assert.deepEqual(of([house('a', null, 9.4), house('b', null, 12.6)]).map(b => b.postwarFront), [{ bands: true }, { bands: true }], 'houses in no terrace keep theirs');
});
