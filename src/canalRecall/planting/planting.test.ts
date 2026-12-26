import assert from 'node:assert/strict';
import { existsSync, readFileSync } from 'node:fs';
import test from 'node:test';
import { gunzipSync } from 'node:zlib';
import { PLANT_KINDS, PLANT_SPEC, SOIL_SPILL_M, SPILL_M, decodeArea, plantArea, plantingKey, type Plant, type PlantArea, type PlantKind, type PlantingCell, type PlantingIndex, type Pt } from './plantingData.ts';
import { hedgeDecimetres, hedgeHeight } from './hedgeHeight.ts';
import { PLANT_LODS, PLANT_MODELS, plantMesh, plantTone } from './plantingModels.ts';
import { SPECIES } from './species.ts';
import { SOIL_FRAY } from './soil.ts';

const bed = (kind: PlantKind, ring: Pt[], height = 0): PlantArea => ({ kind, height, rings: [ring], seed: 5, box: [Math.min(...ring.map(p => p[0])), Math.min(...ring.map(p => p[1])), Math.max(...ring.map(p => p[0])), Math.max(...ring.map(p => p[1]))] });
const plants = (a: PlantArea): Plant[] => { const g = plantArea(a); let r = g.next(); while (!r.done) r = g.next(); return r.value; };
const box = (w: number, d: number): Pt[] => [[0, 0], [w, 0], [w, d], [0, d]];

test('a bed is full and nothing hangs far over its edge', () => {
  for (const kind of PLANT_KINDS) {
    if (kind === 'hedge') continue;
    const all = plants(bed(kind, box(12, 9))), s = PLANT_SPEC[kind];
    // Every point of the bed has a plant within reach of its leaves, or nearly.
    for (let x = 0.5; x < 12; x += 0.5) for (let y = 0.5; y < 9; y += 0.5) assert.ok(all.some(p => Math.hypot(p.x - x, p.y - y) < p.wide / 2 + s.every * 0.45), `${kind}: bare at ${x},${y}`);
    for (const p of all) assert.ok(Math.min(p.x, p.y, 12 - p.x, 9 - p.y) >= p.wide / 2 - SPILL_M - 1e-6, `${kind} spills at ${p.x},${p.y}`);
  }
});

test('the earth of a bed is one surface that ends at its edge', () => {
  for (const kind of PLANT_KINDS) {
    const all = plants(bed(kind, box(12, 9)));
    if (kind === 'hedge') { assert.ok(all.every(p => p.soil === null)); continue; }
    const patch = (p: Plant, k: number, a: number): Pt => { const q = p.soil!, u = q.along * k * Math.cos(a), v = q.across * k * Math.sin(a), c = Math.cos(q.turn), n = Math.sin(q.turn); return [q.x + u * c - v * n, q.y + u * n + v * c]; };
    for (const p of all) for (let a = 0; a < 6.3; a += 0.3) { const [x, y] = patch(p, 1, a); assert.ok(Math.min(x, y, 12 - x, 9 - y) >= -SOIL_SPILL_M - 1e-6, `${kind}: earth over the edge at ${x},${y}`); }
    const within = (p: Plant, x: number, y: number) => { const q = p.soil!, dx = x - q.x, dy = y - q.y, c = Math.cos(q.turn), n = Math.sin(q.turn); return Math.hypot((dx * c + dy * n) / q.along, (dy * c - dx * n) / q.across) < 1 - SOIL_FRAY / 2; };
    let bare = 0, seen = 0;
    const rim = 0.42 * PLANT_SPEC[kind].wide;
    // Inside the first row of plants no place shows the lawn or paving below, from above: earth or leaves. A patch breaks up over its outer SOIL_FRAY, on average half of it.
    for (let x = rim; x < 12 - rim; x += 0.2) for (let y = rim; y < 9 - rim; y += 0.2) { seen++; if (!all.some(p => within(p, x, y) || Math.hypot(p.x - x, p.y - y) < p.wide / 2)) bare++; }
    assert.ok(bare < 0.03 * seen, `${kind}: ${bare} of ${seen} places bare`);
  }
});

test('a strip narrower than the spacing still gets its row, of smaller plants', () => {
  const strip = plants(bed('shrub', box(10, 0.6)));
  assert.ok(strip.length >= 6);
  for (const p of strip) { assert.ok(Math.abs(p.y - 0.3) < 0.05); assert.ok(p.wide < 1 && p.high < PLANT_SPEC.shrub.h[1]); }
});

test('a hedge runs along its strip, level, at the height the register gives', () => {
  const h = plants(bed('hedge', box(8, 0.8), 1.4));
  assert.ok(h.length >= 9 && h.length <= 13, `${h.length} pieces`);
  for (const p of h) { assert.equal(p.high, 1.4); assert.ok(Math.abs(Math.sin(p.yaw)) < 1e-6); assert.ok(Math.abs(p.wide - 0.92) < 0.01); }
  const xs = h.map(p => p.x).sort((a, b) => a - b);
  for (let i = 1; i < xs.length; i++) assert.ok(xs[i] - xs[i - 1] < 1, 'no gap between pieces 1 m long');
});

test('the same bed gives the same plants, and holes stay open', () => {
  const a = bed('wood', box(20, 20)); a.rings.push([[8, 8], [12, 8], [12, 12], [8, 12]]);
  const p = plants(a);
  assert.deepEqual(p, plants(a));
  assert.ok(!p.some(q => q.x > 8 && q.x < 12 && q.y > 8 && q.y < 12));
});

test('every shape is 1 by 1 on the ground, textured, and light enough to draw by the thousand', () => {
  for (const model of PLANT_MODELS) for (const lod of PLANT_LODS) {
    const m = plantMesh(model, lod), n = m.positions.length / 3;
    assert.equal(m.normals.length, 3 * n); assert.equal(m.colours.length, 3 * n); assert.equal(m.bark.length, n); assert.equal(m.uvs!.length, 2 * n);
    assert.ok(m.positions.every(Number.isFinite) && m.colours.every(v => v >= 0));
    let lo = Infinity, hi = -Infinity;
    for (let i = 2; i < m.positions.length; i += 3) { lo = Math.min(lo, m.positions[i]); hi = Math.max(hi, m.positions[i]); }
    assert.ok(lo > -0.4 && lo < 0.1 && hi > 0.85 && hi < 1.4, `${model}/${lod}: ${lo}..${hi}`);
    assert.ok(m.triangles <= (lod === 'near' ? 480 : 180), `${model}/${lod}: ${m.triangles} triangles`);
  }
});

test('leaves stay fresh: no plant is near black, and every species has a shape and a height', () => {
  for (const kind of PLANT_KINDS) for (const q of SPECIES[kind]) {
    const v = [1, 3, 5].map(i => parseInt(q.hex.slice(i, i + 2), 16));
    assert.ok(/^#[0-9a-f]{6}$/.test(q.hex) && Math.max(...v) > 110, `${q.name} ${q.hex}`);
    assert.ok(PLANT_MODELS.includes(q.model) && (q.model === 'hedge') === (kind === 'hedge') && q.share > 0, q.name);
    if (kind !== 'hedge') assert.ok(q.h[0] > 0.1 && q.h[1] >= q.h[0] && q.h[1] < 3.5, q.name);
  }
  for (let u = 0; u < 1; u += 0.03) for (const hedge of [true, false]) { const t = plantTone(hedge, u); assert.ok(t > 0.85 && t < 1.15); }
});

test('beds are planted as the city plants them: few kinds, in patches, mostly green', () => {
  let flowers = 0, all = 0;
  for (const kind of PLANT_KINDS) for (let seed = 0; seed < 60; seed++) {
    const p = plants({ ...bed(kind, box(12, 9)), seed: seed * 7919 }), names = new Set(p.map(q => q.species));
    if (kind === 'wood') continue;
    assert.ok(names.size <= (kind === 'prairie' ? 6 : 4), `${kind}: ${names.size} species`);
    // Neighbours are mostly of one species: a plant stands in its patch.
    if (kind === 'shrub' || kind === 'perennial') { let same = 0; for (const q of p) { let near = p[0], d = Infinity; for (const o of p) { const e = Math.hypot(o.x - q.x, o.y - q.y); if (o !== q && e < d) { d = e; near = o; } } if (near.species === q.species) same++; } assert.ok(same > 0.6 * p.length, `${kind} ${seed}: ${same} of ${p.length}`); }
    if (['shrub', 'cover', 'perennial', 'mat', 'grass'].includes(kind)) { all += p.length; flowers += p.filter(q => q.species.model === 'bloom' || q.species.model === 'spike').length; }
  }
  assert.ok(flowers < 0.3 * all && flowers > 0.05 * all, `${flowers} of ${all} in flower`);
});

const DIR = 'public/data/extracts/amsterdam/planting-v1';
test('the extract: Vondelpark has its shrubs, and every cell the index names is there', { skip: !existsSync(`${DIR}/cells.json`) }, () => {
  const index = JSON.parse(readFileSync(`${DIR}/cells.json`, 'utf8')) as PlantingIndex;
  assert.equal(index.version, 1);
  for (const key of index.cells) assert.ok(existsSync(`${DIR}/cells/${key}.json.gz`), key);
  // The Vondelpark's middle, metres from 4.9 E 52.37 N.
  const key = plantingKey(-2130, -1330), cell = JSON.parse(gunzipSync(readFileSync(`${DIR}/cells/${key}.json.gz`)).toString()) as PlantingCell;
  const areas = cell.areas.map(decodeArea);
  assert.ok(areas.filter(a => a.kind === 'wood' || a.kind === 'shrub' || a.kind === 'tall').length > 20, `${areas.length} beds in ${key}`);
});

test('a hedge is as high as its clipped top in the survey, whatever hangs over it', () => {
  const top = Array.from({ length: 20 }, (_, i) => 0.7 + (i % 5) * 0.03), grass = [0.02, 0.05, 0.1, 0.2], tree = [1.4, 2.1, 2.9, 3.8, 5.2, 7.4];
  const h = hedgeHeight([...tree, ...grass, ...top]);
  assert.ok(h !== null && Math.abs(h - 0.84) < 0.02, `${h}`);
  assert.equal(hedgeHeight(top.slice(0, 8)), null, 'too few cells');
  assert.equal(hedgeHeight(Array.from({ length: 40 }, (_, i) => 0.3 + i * 0.1)), null, 'a slope of crowns has no top');
  assert.equal(hedgeHeight(Array.from({ length: 40 }, () => 4)), null, 'a crown is no hedge');
  assert.equal(hedgeDecimetres(0.84, 10), 8);
  assert.equal(hedgeDecimetres(null, 8), 8, 'a reading of the register stays');
  assert.equal(hedgeDecimetres(null, 10), 0, 'its default does not');
});
test('ground cover closes over its bed: hardly any earth shows between the plants', () => {
  for (const seed of [1, 2, 3, 4]) {
    const ring: [number, number][] = [[0, 0], [9, 0], [9, 7], [0, 7]], g = plantArea({ kind: 'cover', height: 0, rings: [ring], box: [0, 0, 9, 7], seed }); let r = g.next(); while (!r.done) r = g.next();
    let open = 0, all = 0; for (let x = 0.5; x < 8.6; x += 0.1) for (let y = 0.5; y < 6.6; y += 0.1) { all++; if (!r.value.some(p => Math.hypot(p.x - x, p.y - y) < 0.43 * p.wide)) open++; }
    assert.ok(open / all < 0.06, `seed ${seed}: ${(100 * open / all).toFixed(1)} % bare`);
  }
});
