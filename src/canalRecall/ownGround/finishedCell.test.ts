import assert from 'node:assert/strict';
import test from 'node:test';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { compareCells } from './finishedCheck.js';
import { packFinishedCell, readFinishedCell } from './finishedCell.js';
import { planName, connectionFits, FinishedGround, finishedGroundFlag, finishedName, groundSign, keepGroundFlag } from './finishedGround.js';
import { GroundStore } from './groundStore.js';
import { packPlan, type CellPlan } from './cellPlan.js';
import type { DeckProfile } from '../elevation/bridgeDeck.js';
import type { Cut } from './tunnels.js';
import type { BuiltCell } from './groundCell.js';
import { cellGpuTransferables, type CompactMesh } from './compactMesh.js';

const RECT: BuiltCell['rect'] = [-1000, 2000, 0, 3000];
/** A bumpy n×n sheet; flat: every triangle its own vertices and normal, else shared upright-ish ones. */
function sheet(n: number, flat: boolean, extra: (v: number) => Partial<Record<'colors' | 'look' | 'uvs', number[]>> = () => ({})): CompactMesh {
  const at = (i: number, j: number): number[] => [RECT[0] + i * 1.37, RECT[1] + j * 1.11, Math.sin(i * 0.7) * 0.4 + Math.cos(j) * 0.3];
  const positions: number[] = [], normals: number[] = [], indices: number[] = [], more: Record<string, number[]> = {};
  const put = (p: number[], nrm: number[]): number => { const v = positions.length / 3; positions.push(...p); normals.push(...nrm); for (const [k, l] of Object.entries(extra(v))) (more[k] ??= []).push(...l!); return v; };
  for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) for (const t of [[[0, 0], [1, 0], [1, 1]], [[0, 0], [1, 1], [0, 1]]]) {
    const p = t.map(([a, b]) => at(i + a, j + b)), u = [0, 1, 2].map(k => p[1][k] - p[0][k]), v = [0, 1, 2].map(k => p[2][k] - p[0][k]);
    const c = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]], l = Math.hypot(...c);
    // Some triangles lit from behind, as walls drawn on both sides are.
    const s = flat && (i + j) % 5 === 0 ? -1 : 1;
    for (const q of p) indices.push(put(q, flat ? c.map(x => Math.round(s * x / l * 127)) : [Math.round(q[0] * 7) % 60, -Math.round(q[1] * 5) % 60, i % 3 ? 90 : -90]));
  }
  return { positions: Float32Array.from(positions), normals: Int8Array.from(normals), indices: Uint32Array.from(indices), ...(more.colors ? { colors: Uint16Array.from(more.colors) } : {}), ...(more.look ? { look: Uint8Array.from(more.look) } : {}), ...(more.uvs ? { uvs: Float32Array.from(more.uvs) } : {}) };
}
const cell = (): BuiltCell => ({
  key: '-1_2', lod: 0, detail: 'full', rect: RECT,
  layers: { park: sheet(20, true), land: sheet(12, false), kerb: sheet(9, true, v => ({ colors: [v % 7 * 9000, 100, v % 3] })), paving: sheet(8, true, v => ({ look: [v % 5, 1, 2, v % 2] })), ballast: sheet(4, false, v => ({ uvs: [v / 3, -v / 7] })) },
  mask: { x0: 1, y0: 2, res: 0.5, width: 3, height: 2, texels: Uint8Array.from([1, 2, 3, 4, 5, 6]) }, stats: { triangles: 1, byLayer: {} },
}) as unknown as BuiltCell;
const layer = (c: BuiltCell, name: string): CompactMesh => (c.layers as unknown as Record<string, CompactMesh>)[name];

test('a finished cell reads back as the cell that was built', async () => {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const built = cell(), file = packFinishedCell(built, 's', MeshoptEncoder, MeshoptDecoder);
  // A gunzipped Buffer may start anywhere in its memory.
  const shifted = new Uint8Array(file.length + 1); shifted.set(file, 1);
  const read = readFinishedCell(shifted.subarray(1), 's', MeshoptDecoder);
  assert.deepEqual(compareCells(built, read), []);
  assert.deepEqual([read.key, read.lod, read.detail, read.rect, read.stats], [built.key, 0, 'full', RECT, built.stats]);
  assert.ok(layer(read, 'park').positions.length <= layer(built, 'park').positions.length);
  // Coloured layers keep the builder's order: the later of two coplanar triangles is the one seen.
  assert.equal(layer(read, 'kerb').indices.length, layer(built, 'kerb').indices.length);
  const first = (m: CompactMesh, i: number): number[] => [...m.colors!.subarray(m.indices[i] * 3, m.indices[i] * 3 + 3)];
  for (let t = 0; t < 30; t += 3) assert.deepEqual([0, 1, 2].map(c => first(layer(read, 'kerb'), t + c).join()).sort(), [0, 1, 2].map(c => first(layer(built, 'kerb'), t + c).join()).sort());
});

test('places keep their name in the next cell: x and y are on the world grid', async () => {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const m = layer(readFinishedCell(packFinishedCell(cell(), 's', MeshoptEncoder, MeshoptDecoder), 's', MeshoptDecoder), 'park');
  for (let i = 0; i < m.positions.length; i += 3) assert.ok(Number.isInteger(m.positions[i] * 256) && Number.isInteger(m.positions[i + 1] * 256));
});

test('road paint 9 km out reads back as built: Float32 steps by a millimetre there', async () => {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const built = cell(), layers = built.layers as unknown as Record<string, CompactMesh>;
  layers.ballast = sheet(9, false, v => ({ uvs: [-8782.9375 - v * 0.37, -1723.2996826171875 + v * 0.11] }));
  const read = (): BuiltCell => readFinishedCell(packFinishedCell(built, 's', MeshoptEncoder, MeshoptDecoder), 's', MeshoptDecoder);
  assert.deepEqual(compareCells(built, read()), []);
  const spoiled = read(); layer(spoiled, 'ballast').uvs![0] += 0.005;
  assert.match(compareCells(built, spoiled).join(), /^ballast.*colour or look off [1-9]/);
});

test('the check sees a moved corner, a bent normal, a lost triangle and another colour', async () => {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const spoil = (change: (c: BuiltCell) => void): string[] => { const c = readFinishedCell(packFinishedCell(cell(), 's', MeshoptEncoder, MeshoptDecoder), 's', MeshoptDecoder); change(c); return compareCells(cell(), c); };
  assert.match(spoil(c => { layer(c, 'park').positions[2] += 0.05; }).join(), /^park/);
  assert.match(spoil(c => { layer(c, 'land').normals[0] += 40; }).join(), /^land.*normals off [1-9]/);
  assert.match(spoil(c => { const m = layer(c, 'kerb'); m.indices = m.indices.slice(3); }).join(), /^kerb: 1 triangles/);
  assert.match(spoil(c => { layer(c, 'paving').look![0] ^= 8; }).join(), /^paving.*look off [1-9]/);
  assert.match(spoil(c => { c.mask!.texels[1]++; }).join(), /mask/);
});

test('a file for other settings, a broken file and a missing one are refused', async () => {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const sign = groundSign({ type: 'init', root: '/a', parks: true, tiles: 6 });
  assert.equal(sign, groundSign({ type: 'init', root: '/b', tiles: 0, parks: true, finishedGround: true, levels: undefined }));
  assert.notEqual(sign, groundSign({ parks: true, somethingNew: 1 }));
  const name = finishedName('-1_2', 0, 'full'), file = packFinishedCell(cell(), sign, MeshoptEncoder, MeshoptDecoder), asked: string[] = [];
  const files = (withSign: string, source = 'g1'): FinishedGround => new FinishedGround(async path => {
    asked.push(path);
    if (path === 'index.json') return new TextEncoder().encode(JSON.stringify({ version: 2, source: 'g1', sign: withSign, cells: { [name]: `${name}.ab.bin.gz`, 'gone.lod0.full': 'gone.bin.gz' } }));
    if (path.includes('gone')) throw new Error('404');
    return file;
  }, sign, async () => new TextEncoder().encode(JSON.stringify({ source })));
  const on = files(sign); await on.init();
  assert.equal(on.off, null);
  assert.equal(on.ask('0_0.lod0.full'), false);
  assert.equal(on.ask(name), true);
  assert.deepEqual([on.has('-1_2'), on.has('0_0')], [true, false]);
  assert.deepEqual(compareCells(cell(), await on.take(name, MeshoptDecoder)), []);
  assert.equal(asked.filter(p => p === `${name}.ab.bin.gz`).length, 1);
  await assert.rejects(on.take('gone.lod0.full', MeshoptDecoder));
  const other = files('x'); await other.init();
  assert.equal(other.off, 'built with other settings');
  assert.equal(other.ask(name), false);
  // The site was deployed with newer ground than the files: never old ground under a new city.
  const older = files(sign, 'g2'); await older.init();
  assert.equal(older.off, 'built from other ground code or data');
  assert.equal(older.ask(name), false);
  assert.throws(() => readFinishedCell(file, 'x', MeshoptDecoder), /other data or settings/);
  assert.throws(() => readFinishedCell(file.slice(20), sign, MeshoptDecoder), /not a finished cell/);
});

test('?keepGround=1: a square asked for again with other pieces is not read again, and comes the same', async () => {
  await Promise.all([MeshoptEncoder.ready, MeshoptDecoder.ready]);
  const names = ['a', 'b', 'c'].map(k => finishedName(k, 0, 'touch')), file = packFinishedCell(cell(), 's', MeshoptEncoder, MeshoptDecoder);
  const open = async (keep: boolean) => {
    const asked: string[] = [], g = new FinishedGround(async path => { asked.push(path); return path === 'index.json' ? new TextEncoder().encode(JSON.stringify({ version: 2, source: '', sign: 's', cells: Object.fromEntries(names.map(n => [n, n])) })) : file; }, 's');
    g.keepUnpacked = keep; await g.init(); asked.length = 0;
    return { g, asked };
  };
  const kept = await open(true), plain = await open(false), south = '1'.repeat(32) + '0'.repeat(32), all = '1'.repeat(64);
  for (const pieces of [south, all, south]) {
    const a = await kept.g.take(names[0], MeshoptDecoder, pieces), b = await plain.g.take(names[0], MeshoptDecoder, pieces);
    assert.deepEqual(a, b);
    // The worker hands the arrays of what it posts to the page.
    structuredClone(a, { transfer: cellGpuTransferables(a) });
  }
  assert.deepEqual([kept.asked.length, plain.asked.length], [1, 3]);
  // Two are kept, and none of a square that is no longer near.
  for (const n of [names[1], names[2], names[1]]) await kept.g.take(n, MeshoptDecoder, all);
  assert.equal(kept.asked.length, 3);
  await kept.g.take(names[0], MeshoptDecoder, all);
  assert.equal(kept.asked.length, 4);
  kept.g.forget(new Set(['b']));
  await kept.g.take(names[0], MeshoptDecoder, all);
  assert.equal(kept.asked.length, 5);
  assert.deepEqual([keepGroundFlag(''), keepGroundFlag('?keepGround=1'), keepGroundFlag('?a=1&keepGround=0')], [false, true, false]);
});

test('finished cells are standard on the live site, and nowhere else unasked', () => {
  const g = globalThis as { location?: unknown }, before = g.location;
  const from = (hostname: string, search: string) => { g.location = { hostname, search }; return finishedGroundFlag(); };
  try {
    assert.deepEqual([from('rideamsterdam.nl', ''), from('rideamsterdam.nl', '?finishedGround=0')], ['site', null]);
    assert.deepEqual([from('localhost', ''), from('localhost', '?finishedGround=1'), from('localhost', '?a=1&finishedGround=site')], [null, 'local', 'site']);
  } finally { g.location = before; }
  assert.deepEqual([connectionFits(undefined), connectionFits({ effectiveType: '4g' }), connectionFits({ effectiveType: '3g' }), connectionFits({ effectiveType: '4g', saveData: true })], [true, true, false, false]);
});

test('a cell comes with its ramps, tunnels and deck edges planned; what the store lacks is planned here', async () => {
  const cut = { id: 'ramp:1', way: 1, kind: 'ramp', motor: true, x: [0.1, 1 / 3], floor: [-1.25, -2e-7], portals: [] } as unknown as Cut, asked: string[] = [];
  const side = (...v: number[]) => ({ left: Float64Array.from(v), right: Float64Array.from(v, x => -x / 3) }), cap = { left: Float64Array.of(Infinity, 4.1), right: Float64Array.of(3, Infinity) };
  const deck = { id: 'OSM7', name: 'x', family: 'way', x: Float64Array.of(1, 2.5), y: Float64Array.of(3, 1 / 3), bbox: [0, 0, 3, 3], water: null, caps: cap, underCarry: { cols: Float64Array.of(1), lo: Float64Array.of(0), hi: Float64Array.of(-Infinity), edgeLo: Uint8Array.of(1, 0, 1) } } as unknown as DeckProfile;
  const none = { profiles: [], done: [], ways: [], stack: [] };
  const whole: CellPlan = {
    cuts: [cut], decks: { a: { edges: side(5.5, 1 / 7), caps: cap }, b: { edges: null, caps: null } }, wayDecks: { profiles: [deck], done: [7, 8], ways: [7], stack: ['s1'] },
    water: { geo: { polygons: [[[[0, 0.1], [4, 0], [4, 4]], [[1, 1], [2, 1], [2, 2]]], [[[9, 9], [8, 9], [8, 1 / 7]]]], shores: [[[0, 0.1], [4, 0]]], levels: [-0.4, 0.2], shoreLevels: [-0.4] }, sides: [['OSM7', [3, 4.5]]] },
  };
  const store = new FinishedGround(async path => {
    asked.push(path);
    if (path === 'index.json') return new TextEncoder().encode(JSON.stringify({ version: 2, source: 'g1', sign: 's', cells: { [planName('0_0')]: 'a', [planName('0_1')]: 'none', [planName('0_2')]: 'gone' } }));
    if (path === 'gone') throw new Error('404');
    return packPlan(path === 'a' ? whole : { cuts: [], decks: {}, wayDecks: none, water: null });
  }, 's');
  await store.init();
  assert.deepEqual(await store.plan('0_0'), whole);
  assert.equal(await store.plan('0_2'), null);
  assert.equal(await store.plan('9_9'), null);
  assert.throws(() => packPlan({ cuts: [], decks: { a: { edges: side(NaN), caps: null } }, wayDecks: none, water: null }));
  // A cell with only its plan in the store has no surface there.
  assert.equal(store.has('0_0'), false);
  // The page's own store takes them as they are, each file once, and plans what is missing.
  const ground = new GroundStore(async () => { throw new Error('nothing is read'); }), placed: [string, number][] = [];
  Object.assign(ground, { placeCuts: (n: string, c: Cut[]) => placed.push([n, c.length]), plannedCuts: async () => [cut, cut], deckSurvey: async () => ({ edges: null, caps: cap }) });
  ground.plansFrom = n => store.plan(n);
  asked.length = 0;
  for (const n of ['0_0', '0_1', '0_2']) await ground.planCutsFor(n);
  assert.deepEqual(placed, [['0_0', 1], ['0_1', 0], ['0_2', 2]]);
  const deckOf = (id: string, s: number[]) => ({ profile: { id, s, x: s, y: s.map(() => 0), halfWidth: s.map(() => 1), deck: [0, 9], bbox: [0, 0, 1, 1] } as Record<string, unknown> });
  const widened: unknown[] = [], edges = (owner: string, deck: object) => (ground as unknown as { deckEdges(o: string, d: object): Promise<void> }).deckEdges(owner, deck);
  Object.assign(ground, { surface: { widenDeck: (_d: unknown, e: unknown) => widened.push(e) } });
  const a = deckOf('a', [0, 1]), other = deckOf('b', [0, 1]), missing = deckOf('c', [0, 1]);
  await edges('0_0', a); await edges('0_0', other); await edges('0_0', missing);
  assert.deepEqual(widened, [whole.decks.a.edges]);
  assert.deepEqual([a.profile.caps, other.profile.caps, missing.profile.caps], [cap, undefined, cap]);
  assert.deepEqual(asked, ['a', 'none', 'gone']);
});

test('way decks and water come from the plan: nothing of the cell is read, and a deck of two cells stands once', async () => {
  const deck = (id: string) => ({ id, s: Float64Array.of(0, 5), x: Float64Array.of(10, 15), y: Float64Array.of(10, 10), deck: [0, 5] }) as unknown as DeckProfile;
  const geo = { polygons: [[[[0, 0], [50, 0], [50, 50], [0, 50]]]], shores: [] } as unknown as NonNullable<CellPlan['water']>['geo'];
  const plans: Record<string, CellPlan> = {
    '0_0': { cuts: [], decks: {}, wayDecks: { profiles: [deck('a'), deck('b')], done: [1, 2], ways: [1, 2], stack: ['s'] }, water: { geo, sides: [['a', [1, 2]]] } },
    '0_1': { cuts: [], decks: {}, wayDecks: { profiles: [deck('b'), deck('c')], done: [2, 3], ways: [2, 3], stack: [] }, water: null },
  };
  const ground = new GroundStore(async path => { throw new Error(`read ${path}`); }), stood: string[] = [], asked: string[] = [];
  Object.assign(ground, { elevation: { cells: [], cellSizeM: 1000, quantization: { xy: 0.01 } }, cellRect: () => [0, 0, 1000, 1000], cellAt: () => '0_0', surface: { addDeck: (p: DeckProfile) => { stood.push(p.id); return { profile: p }; }, relief: () => 0 } });
  (ground.elevation as unknown as { cells: number[][] }).cells = [[0, 0]];
  ground.plansFrom = async n => { asked.push(n); return plans[n] ?? null; };
  const place = (n: string) => (ground as unknown as { placeWayDecks(n: string): Promise<void> }).placeWayDecks(n);
  await place('0_0'); await place('0_1');
  assert.deepEqual(stood, ['a', 'b', 'c']);
  assert.deepEqual(ground.deckIds('0_0'), ['a', 'b', 'c']);
  assert.equal(await ground.waterCell('0_0'), geo);
  assert.equal(ground.wetAt(25, 25), true);
  // Left behind and come back to: read again, as the water it held has gone.
  ground.forgetCells(new Set()); asked.length = 0;
  assert.equal(await ground.waterCell('0_0'), geo); assert.deepEqual(asked, ['0_0']);
});
