import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { test } from 'node:test';
import { gunzipSync } from 'node:zlib';
import type { PackedMesh } from '../ownGround/groundCell.js';
import { slabScan, tileScan } from '../look/tileScan.js';
import { SETT_SCAN, settScan } from '../look/settScan.js';
import { applyLooks, lookLayer } from './applyLooks.js';
import { type RGB, BONDS, NUDGE_MAX, PENTAGON_LOOK, brickOf, coverLook, coverOf, cycleTile, decodePaving, encodeLook, greyCycle, lookBytes, lookOf, redness, runOf, stoneLook, stoneOf, sunlitPaving, surfaceKey, surveyOf, useOf } from './looks.js';

test('brick and tiles take a look of their own', () => {
  assert.equal(brickOf('Straatbaksteen'), 'baked'); assert.equal(brickOf('Betonstraatstenen'), 'concrete');
  assert.equal(brickOf('Tegels'), 'tile');
  for (const t of ['Natuursteen', 'Dichte deklagen', '', null]) assert.equal(brickOf(t), null);
});
test('road, bay and pavement of one brick differ, and the pavement lies in running bond', () => {
  const [r, b, p] = (['road', 'bay', 'pavement'] as const).map(u => lookOf('baked', u));
  assert.equal(new Set([r, b, p].map(l => l.rgb.join())).size, 3);
  assert.deepEqual([r.bond, b.bond, p.bond], ['herringbone', 'herringbone', 'running']); assert.equal(useOf('verge'), null);
});
test('a photo reading moves the brightness a little, and the hue from grey-brown to red', () => {
  const l = (c: RGB) => 0.2126 * c[0] + 0.7152 * c[1] + 0.0722 * c[2], usual = [150, 140, 130] as const, base = lookOf('baked', 'road', 0, usual, usual).rgb;
  for (const seen of [[255, 235, 215], [60, 55, 50]] as const) assert.ok(Math.abs(l(lookOf('baked', 'road', 0, seen, usual).rgb) / l(base) - 1) <= NUDGE_MAX + 0.01);
  const reds = [[150, 149, 140], [150, 146, 138], [150, 140, 130], [160, 140, 128]].map(c => redness(lookOf('concrete', 'road', 0, c as unknown as RGB, usual).rgb));
  assert.deepEqual([...reds].sort((a, b) => a - b), reds); assert.ok(reds[0] < 0.065 && reds[3] > 0.115, String(reds));
  // A street panorama knows better, and reaches from grey to red.
  const by = [0, 0.05, 0.1].map(t => redness(lookOf('concrete', 'road', 0, [160, 140, 128], usual, t).rgb));
  assert.ok(by[0] < 0.04 && Math.abs(by[1] - 0.09) < 0.015 && by[2] > 0.14, String(by));
});
test('a surface in the shade takes the usual tone of its kind there; a tile keeps its grey', () => {
  const usual = [160, 140, 128] as const;
  assert.deepEqual(lookOf('baked', 'bay', 0, null, usual).rgb, lookOf('baked', 'bay', 0, usual, usual).rgb);
  assert.deepEqual(lookOf('tile', 'pavement', 0, usual, usual).rgb, lookOf('tile', 'pavement').rgb);
});
test('shade, glare and white lines are not read as paving', () => {
  assert.ok(sunlitPaving([155, 139, 132])); assert.ok(!sunlitPaving([70, 72, 85])); assert.ok(!sunlitPaving([230, 230, 228]));
});
test('looks round-trip, and follow their surface when the road cell is rebuilt', () => {
  const l = lookOf('concrete', 'pavement', 33), a = square(0), b = square(10), cell = { version: 2 as const, key: '0_0', looks: [encodeLook(surfaceKey(b.rings[0]), l)] };
  const got = decodePaving(cell, [a, b]).get(1)!;
  assert.deepEqual([got.rgb, got.bond, got.turn], [l.rgb, 'running', 123]);
  assert.deepEqual([...decodePaving(cell, [b, square(30), a]).keys()], [0]);
});
test('paving runs with the street, whichever way its outline starts', () => {
  const at = (d: number, w: number, l: number) => { const a = d * Math.PI / 180, c = Math.cos(a), s = Math.sin(a); return ([[0, 0], [l, 0], [l, w], [0, w]] as const).map(([x, y]) => [x * c - y * s, x * s + y * c] as const); };
  for (const d of [0, 24, 91, 170]) assert.ok(Math.abs(runOf(at(d, 3, 40)) - d) < 0.01, `${d}: ${runOf(at(d, 3, 40))}`);
});
/** Two squares side by side sharing two vertices, x 0..10 and 10..20. */
const strip = (): PackedMesh => ({ positions: Float32Array.from([0, 0, 0, 10, 0, 0, 20, 0, 0, 0, 10, 0, 10, 10, 0, 20, 10, 0]), normals: new Float32Array(18), uvs: new Float32Array(12), indices: Uint32Array.from([0, 1, 4, 0, 4, 3, 1, 2, 5, 1, 5, 4]) });
const square = (x: number) => ({ h: 0, rings: [[[x, 0], [x + 10, 0], [x + 10, 10], [x, 10]]] as [number, number][][] });
test('a look stops at the edge of its surface', () => {
  const road = lookOf('baked', 'road'), bay = lookOf('concrete', 'bay'), out = applyLooks({ klinker: strip() }, [square(0), square(10)], new Map([[0, road], [1, bay]])), m = out.klinker!;
  assert.equal(m.indices.length, 12); assert.equal(m.positions.length / 3, 8);
  for (let t = 0; t < 4; t++) for (let c = 0; c < 3; c++) assert.deepEqual([...m.look!.slice(m.indices[t * 3 + c] * 4, m.indices[t * 3 + c] * 4 + 4)], lookBytes(m.positions[m.indices[t * 3] * 3] + m.positions[m.indices[t * 3 + 1] * 3] + m.positions[m.indices[t * 3 + 2] * 3] < 30 ? road : bay));
});
test('asphalt the register calls brick is drawn as brick, beside the brick that was there', () => {
  const road = lookOf('baked', 'road'), out = applyLooks({ asphalt: strip(), klinker: strip() }, [square(0)], new Map([[0, road]]));
  assert.equal(out.asphalt!.indices.length, 6); assert.equal(out.asphalt!.look, undefined);
  assert.equal(out.klinker!.indices.length, 18); assert.equal(out.klinker!.look!.length, out.klinker!.positions.length / 3 * 4);
});
test('a pavement moves to its own pattern, and one without a reading stays', () => {
  const out = applyLooks({ paving: strip() } as Record<string, PackedMesh>, [square(0), square(10)], new Map([[0, lookOf('tile', 'pavement')]]));
  assert.equal(out.pavingTile!.indices.length, 6); assert.equal(out.paving!.indices.length, 6); assert.equal(out.paving!.look, undefined);
  const layers = { paving: strip() }; assert.equal(applyLooks(layers, [square(0)], new Map()), layers);
});
test('a park path is asphalt or gravel where the register or the survey says so', () => {
  assert.deepEqual(['Dichte deklagen', 'Oppervlakbehandeling asfalt', 'Samenhangend', 'Los', 'Tegels', ''].map(coverOf), ['asphalt', 'asphalt', 'gravel', 'gravel', null, null]);
  assert.deepEqual([surveyOf('gesloten verharding', 'onbekend'), surveyOf('half verhard', 'schelpen'), surveyOf('open verharding', 'tegels'), surveyOf('open verharding', 'onbekend'), surveyOf('gesloten verharding', 'cementbeton')], ['asphalt', 'gravel', 'tile', null, null]);
  const cell = { version: 2 as const, key: '0_0', looks: [encodeLook(surfaceKey(square(0).rings[0]), coverLook('asphalt')), encodeLook(surfaceKey(square(10).rings[0]), coverLook('gravel'))] };
  const out = applyLooks({ paving: strip(), asphalt: strip() } as Record<string, PackedMesh>, [square(0), square(10)], decodePaving(cell, [square(0), square(10)]));
  // Asphalt that was asphalt stays, whatever lies in it.
  assert.equal(out.asphalt.indices.length, 18); assert.equal(out.gravel.indices.length, 6); assert.equal(out.paving, undefined);
  assert.equal(out.asphalt.look, undefined); assert.equal(out.gravel.look, undefined);
});
test('the drawn tile is neutral, so the colour is the surface\'s own', () => {
  const t = tileScan(128); let sum = 0; for (let i = 0; i < t.length; i += 4) sum += t[i];
  assert.ok(Math.abs(sum / (t.length / 4) - 128) < 1);
});

test('a cycle path is grey where the register and the photo agree, or where the photo alone is plain', () => {
  const grey: RGB = [150, 149, 144], red: RGB = [160, 146, 130];
  assert.equal(greyCycle('Grijs', grey), true); assert.equal(greyCycle('Grijs', null), true); assert.equal(greyCycle('Grijs', red), false);
  assert.equal(greyCycle('Rood', grey), false); assert.equal(greyCycle(null, grey), true); assert.equal(greyCycle(null, null), false);
  assert.equal(lookLayer('cycle', coverLook('asphalt')), 'asphalt'); assert.equal(lookLayer('cycle', lookOf('tile', 'road')), 'pavingTile'); assert.equal(lookLayer('cycle', lookOf('baked', 'road')), 'klinker');
  // Road cells that already draw a grey path as asphalt: tiles still show on a cycle path, never on a carriageway.
  assert.equal(lookLayer('asphalt', lookOf('tile', 'road'), 'cycle'), 'pavingTile'); assert.equal(lookLayer('asphalt', lookOf('tile', 'road'), 'carriage'), null);
  const plain = cycleTile(lookOf('tile', 'road'), grey, grey), rose = cycleTile(lookOf('tile', 'road'), red, grey);
  assert.ok(redness(rose.rgb) > redness(plain.rgb) + 0.1);
});

test('the shadow at a kerb ends in the look of the surface beside it', () => {
  const f = (v: number[]) => Float32Array.from(v), ends = { cycle: [0.7, 0.3, 0.25], asphalt: [0.5, 0.5, 0.55] };
  const kerb: PackedMesh = { positions: f([1, 1, 0, 1, 2, 0, 1, 1.5, 0]), normals: f([0, 0, 1, 0, 0, 1, 0, 0, 1]), uvs: f([0, 0, 0, 0, 0, 0]), indices: Uint32Array.from([0, 1, 2]), colors: f([...ends.cycle, 1, 1, 1, ...ends.cycle]) };
  const ring = [[0, 0], [4, 0], [4, 4], [0, 4]] as const, path = [{ h: 0, c: 'cycle', rings: [ring] }];
  const tones = (look: ReturnType<typeof coverLook>, c = 'cycle') => [...applyLooks({ kerb }, [{ ...path[0], c }], new Map([[0, look]]), { ends, kerb: [180, 180, 180] }).kerb!.colors!].map(v => +v.toFixed(2));
  assert.deepEqual(tones(coverLook('asphalt')), [...ends.asphalt, 1, 1, 1, ...ends.asphalt]);
  assert.deepEqual(tones({ rgb: [90, 90, 90], mix: 0, bond: 'tile', turn: 0 }).slice(0, 6), [0.5, 0.5, 0.5, 1, 1, 1]);
  assert.deepEqual(tones(coverLook('asphalt'), 'foot').slice(0, 3), ends.cycle);
});

test('stone and ornamental paving: read by eye first, else what the name most often is', () => {
  assert.deepEqual([stoneOf('Natuursteenkei', 'road'), stoneOf('Hardsteen', 'road'), stoneOf('Hardsteen', 'pavement'), stoneOf('Betonplaten', 'pavement'), stoneOf('Gemengde bestrating', 'pavement')], ['sett', 'sett', 'tile', 'slab', null]);
  assert.equal(stoneLook('redbrick', 'pavement').bond, 'running'); assert.equal(stoneLook('redbrick', 'road').bond, 'herringbone');
  assert.ok(redness(stoneLook('redbrick', 'pavement').rgb) > redness(stoneLook('brownbrick', 'pavement').rgb));
  assert.deepEqual(stoneLook('sett', 'road', 0, 3).rgb, stoneLook('sett', 'road', 0, 1.12).rgb);
  // Cobbles and slabs show on every kind of ground, also where the survey says asphalt.
  for (const from of ['asphalt', 'klinker', 'brick', 'cycle', 'paving']) { assert.equal(lookLayer(from, stoneLook('sett', 'road')), 'pavingSett'); assert.equal(lookLayer(from, stoneLook('slab', 'road')), 'pavingSlab'); }
});
test('the drawn setts and slabs are neutral too, and every stone is closed by a joint', () => {
  for (const t of [settScan(256), slabScan()]) { let sum = 0; for (let i = 0; i < t.length; i += 4) sum += t[i]; assert.ok(Math.abs(sum / (t.length / 4) - 128) < 1.5); }
  const t = settScan(), rowTone = (y: number) => { let s = 0; for (let x = 0; x < SETT_SCAN.px; x++) s += t[(y * SETT_SCAN.px + x) * 4]; return s / SETT_SCAN.px; };
  assert.ok(rowTone(0) < rowTone(16) - 15);
});
test('every look in the installed city names its surface', () => {
  const dir = 'public/data/extracts/amsterdam/paving-v1/cells', bad = readdirSync(dir).filter(f => (JSON.parse(gunzipSync(readFileSync(`${dir}/${f}`)).toString()) as { looks: unknown[][] }).looks.some(l => !Number.isInteger(l[0])));
  assert.deepEqual(bad, []);
});
test('the Funenpark\'s five-sided tiles have a layer of their own, one pattern over the whole park', () => {
  assert.equal(lookLayer('paving', PENTAGON_LOOK), 'pavingPentagon');
  const paths = ['1_-1', '2_-1', '2_0'].flatMap(k => (JSON.parse(gunzipSync(readFileSync(`public/data/extracts/amsterdam/paving-v1/cells/${k}.json.gz`)).toString()) as { looks: number[][] }).looks.filter(l => BONDS[l[5]] === 'pentagon'));
  assert.ok(paths.length >= 30, `${paths.length} paths: run scripts/street-life/lay-pentagons.ts after a build of paving-v1`);
  assert.equal(new Set(paths.map(l => l.slice(1).join())).size, 1);
});
test('a bridge keeps its own surface over a street with a look, and the street its look under the bridge (Haarlemmer Houttuinen, 52.3825, 4.8892)', () => {
  const at = (z: number, m = strip()): PackedMesh => { for (let i = 2; i < m.positions.length; i += 3) m.positions[i] = z; return m; };
  const bay = lookOf('concrete', 'bay'), layers = { land: at(-0.05), klinker: at(0), asphalt: at(3.7), deckTop: at(3.5) };
  const out = applyLooks(layers, [square(0)], new Map([[0, bay]]));
  assert.equal(out.asphalt!.indices.length, layers.asphalt.indices.length); assert.equal(out.klinker!.indices.length, layers.klinker.indices.length); assert.ok(out.klinker!.look);
  // The other way round: the look is the bridge's.
  const deck = applyLooks({ ...layers, klinker: undefined, asphalt: at(0), brick: at(3.7) }, [{ ...square(0), h: 1 }], new Map([[0, lookOf('baked', 'road')]]));
  assert.equal(deck.asphalt!.indices.length, layers.asphalt.indices.length); assert.ok(deck.brick!.look); assert.equal(deck.klinker, undefined);
});
