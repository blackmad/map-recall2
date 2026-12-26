import assert from 'node:assert/strict';
import test from 'node:test';
import { MeshoptDecoder, MeshoptEncoder } from 'meshoptimizer';
import { compareCells } from './finishedCheck.js';
import { packFinishedCell, readFinishedCell } from './finishedCell.js';
import { cutsName, packCuts, connectionFits, FinishedGround, finishedGroundFlag, finishedName, groundSign } from './finishedGround.js';
import { GroundStore } from './groundStore.js';
import type { Cut } from './tunnels.js';
import type { BuiltCell } from './groundCell.js';
import type { CompactMesh } from './compactMesh.js';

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

test('finished cells are standard on the live site, and nowhere else unasked', () => {
  const g = globalThis as { location?: unknown }, before = g.location;
  const from = (hostname: string, search: string) => { g.location = { hostname, search }; return finishedGroundFlag(); };
  try {
    assert.deepEqual([from('rideamsterdam.nl', ''), from('rideamsterdam.nl', '?finishedGround=0')], ['site', null]);
    assert.deepEqual([from('localhost', ''), from('localhost', '?finishedGround=1'), from('localhost', '?a=1&finishedGround=site')], [null, 'local', 'site']);
  } finally { g.location = before; }
  assert.deepEqual([connectionFits(undefined), connectionFits({ effectiveType: '4g' }), connectionFits({ effectiveType: '3g' }), connectionFits({ effectiveType: '4g', saveData: true })], [true, true, false, false]);
});

test('the ramps and tunnels of a cell come planned, and are planned here when the store has none', async () => {
  const cut = { id: 'ramp:1', way: 1, kind: 'ramp', motor: true, x: [0.1, 1 / 3], floor: [-1.25, -2e-7], portals: [] } as unknown as Cut, asked: string[] = [];
  const store = new FinishedGround(async path => {
    asked.push(path);
    if (path === 'index.json') return new TextEncoder().encode(JSON.stringify({ version: 2, source: 'g1', sign: 's', cells: { [cutsName('0_0')]: 'a', [cutsName('0_1')]: 'none', [cutsName('0_2')]: 'gone' } }));
    if (path === 'gone') throw new Error('404');
    return packCuts(path === 'a' ? [cut] : []);
  }, 's');
  await store.init();
  assert.deepEqual(await store.cuts('0_0'), [cut]);
  assert.deepEqual(await store.cuts('0_1'), []);
  assert.equal(await store.cuts('0_2'), null);
  assert.equal(await store.cuts('9_9'), null);
  // A cell with only its ramps in the store has no surface there.
  assert.equal(store.has('0_0'), false);
  // The page's own store takes them as they are, and plans what is missing.
  const ground = new GroundStore(async () => { throw new Error('nothing is read'); }), placed: [string, number][] = [];
  Object.assign(ground, { placeCuts: (n: string, c: Cut[]) => placed.push([n, c.length]), plannedCuts: async () => [cut, cut] });
  ground.cutsFrom = n => store.cuts(n);
  for (const n of ['0_0', '0_1', '0_2']) await ground.planCutsFor(n);
  assert.deepEqual(placed, [['0_0', 1], ['0_1', 0], ['0_2', 2]]);
});
