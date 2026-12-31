// The industrial classifier, table and kit (lane industrial-kit 2026-11-10; user 2026-11-09 in Westpoort: Isarweg
// storage tanks drawn as round towers with windows, sheds drawn as grey offices with shopfronts).
import test from 'node:test';
import { readFileSync } from 'node:fs';
import assert from 'node:assert/strict';
import { classifyIndustrial, ringRoundness, type IndustrialFacts } from './industrialClass.ts';
import { applyIndustrial, industrialEnricher, isIndustrialTable, type IndustrialTable } from './industrialTable.ts';
import { INDUSTRIAL_PALETTES, industrialMeshSpec, industrialTris, industrialWallHex, type KitEdge } from './industrialKit.ts';
import { ORIGIN, buildFeatureChunk, meshBuildingFor, type Feature } from '../threeBuildingFeatures.ts';
import { BAY_ENTRIES } from '../bayLook.ts';

const circle = (r: number, n = 36) => Array.from({ length: n }, (_, i) => [r * Math.cos((2 * Math.PI * i) / n), r * Math.sin((2 * Math.PI * i) / n)]);
const base: IndustrialFacts = { id: 'x', heightM: 10, minHeightM: 0, areaM2: 2000, roundness: 0.7, vertices: 4, year: 1985 };

test('roundness: a circle near 1, a square 0.785', () => {
  assert.ok(ringRoundness(circle(10)).roundness > 0.99);
  assert.ok(Math.abs(ringRoundness([[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]).roundness - Math.PI / 4) < 1e-9);
  assert.equal(ringRoundness([[0, 0], [10, 0], [10, 10], [0, 10], [0, 0]]).vertices, 4);
});

test('classify: the user\'s three Westpoort spots', () => {
  // Isarweg storage tank 0363100012212203: OSM man_made=storage_tank, building=yes, round, no VBO.
  assert.equal(classifyIndustrial({ ...base, id: 'NL.IMBAG.Pand.0363100012212203', heightM: 11.8, areaM2: 32.5, roundness: 0.98, vertices: 71, year: 1971, osmBuilding: 'yes', manMade: 'storage_tank', industrialLand: true }).kind, 'tank');
  // The 1967 warehouse 0363100012202272 (blue profiled sheet in the panorama).
  assert.equal(classifyIndustrial({ ...base, id: 'NL.IMBAG.Pand.0363100012202272', year: 1967, osmBuilding: 'warehouse', industrialLand: true, uses: { industriefunctie: 9000 } }).kind, 'shed');
  // The 1991 industrial hall 0363100012099856 on the Hornweg.
  assert.equal(classifyIndustrial({ ...base, id: 'NL.IMBAG.Pand.0363100012099856', year: 1991, heightM: 13.2, osmBuilding: 'industrial', industrialLand: true }).kind, 'shed');
});

test('classify: what keeps the grammar', () => {
  assert.equal(classifyIndustrial({ ...base, osmBuilding: 'warehouse', year: 1890 }).kind, null, 'a canal pakhuis has windows');
  assert.equal(classifyIndustrial({ ...base, osmBuilding: 'industrial', uses: { woonfunctie: 400, industriefunctie: 600 } }).kind, null, 'housing in it');
  assert.equal(classifyIndustrial({ ...base, osmBuilding: 'industrial', uses: { bijeenkomstfunctie: 900, industriefunctie: 100 } }).kind, null, 'a converted hall used for meetings');
  assert.equal(classifyIndustrial({ ...base, osmBuilding: 'industrial', landmark: true }).kind, null);
  assert.equal(classifyIndustrial({ ...base, roundness: 0.99, vertices: 40, industrialLand: false }).kind, null, 'a round building off the estates');
  assert.equal(classifyIndustrial({ ...base, roundness: 0.99, vertices: 40, industrialLand: true, uses: { kantoorfunctie: 500 } }).kind, 'office', 'a round office on an estate keeps its windows');
  assert.equal(classifyIndustrial({ ...base, osmBuilding: 'industrial', heightM: 45 }).kind, null, 'a tower is no shed');
  assert.equal(classifyIndustrial({ ...base, areaM2: 6, manMade: 'storage_tank', roundness: 0.99, vertices: 30 }).kind, null, 'too small');
  assert.equal(classifyIndustrial({ ...base, areaM2: 30, osmBuilding: 'industrial', industrialLand: true }).kind, null, 'a hut');
  assert.equal(classifyIndustrial({ ...base, manMade: 'silo' }).kind, 'silo', 'a mapped silo block, not round');
  assert.equal(classifyIndustrial({ ...base, manMade: 'storage_tank', osmBuilding: 'house' }).kind, null, 'a house with a tank tag');
  // A distribution hall registered 'industriefunctie,kantoorfunctie' (half each): a shed, not an office.
  assert.equal(classifyIndustrial({ ...base, industrialLand: true, uses: { industriefunctie: 5000, kantoorfunctie: 5000 } }).kind, 'works', 'with its offices on the front');
  assert.equal(classifyIndustrial({ ...base, industrialLand: true, uses: { industriefunctie: 6352 }, vbos: 11 }).kind, 'works', 'a multi-tenant hall (Westpoort 0363100012071928, TE HUUR, offices on the front)');
  assert.equal(classifyIndustrial({ ...base, industrialLand: true, uses: { industriefunctie: 1000, kantoorfunctie: 5000 } }).kind, 'office');
  assert.equal(classifyIndustrial({ ...base, industrialLand: true }).kind, 'shed', 'an unregistered hall on an estate');
  assert.equal(classifyIndustrial({ ...base, industrialLand: true, areaM2: 200 }).kind, null, 'a small unregistered building on an estate');
  assert.equal(classifyIndustrial({ ...base, osmBuilding: 'industrial', areaM2: 65, heightM: 13.9, year: 2015 }).kind, null, 'a small workshop in an old-city courtyard');
  assert.equal(classifyIndustrial({ ...base, osmBuilding: 'industrial', areaM2: 65, heightM: 4, industrialLand: true }).kind, 'shed', 'a small hut on an estate');
});

test('classify: feedback 2026-11-13, the grey slabs that are not industrial (pinned OSM/BAG pands)', () => {
  // Sloterhof flat 0363100012080615 (Berghoef, 1959, 25 m, 917 m2): BAG lists one 88 m2 industry unit among 64 dwellings.
  const sloterhof = { ...base, id: 'NL.IMBAG.Pand.0363100012080615', heightM: 25.15, areaM2: 917, year: 1959, industrialLand: true, vbos: 65, woonVbos: 64, uses: { industriefunctie: 88, woonfunctie: 4195 } };
  assert.equal(classifyIndustrial(sloterhof).kind, null, 'dwellings');
  assert.equal(classifyIndustrial({ ...sloterhof, uses: { industriefunctie: 88 }, woonVbos: undefined, vbos: 1 }).kind, null, 'even if the register hid the dwellings: tall and monument/tower proportions');
  assert.equal(classifyIndustrial({ ...sloterhof, woonVbos: 0, uses: { industriefunctie: 88 }, monument: true }).kind, null, 'monument register');
  // Kostverlorenvaart block 0363100012075898 (2006, 16.9 m, 1446 m2): 27 dwellings above industry and meeting rooms.
  assert.equal(classifyIndustrial({ ...base, id: 'NL.IMBAG.Pand.0363100012075898', heightM: 16.85, areaM2: 1446, year: 2006, industrialLand: true, vbos: 38, woonVbos: 27, uses: { woonfunctie: 2680, industriefunctie: 1240, 'overige gebruiksfunctie': 948, bijeenkomstfunctie: 179 } }).kind, null);
  // Piet Kranenbergpad 0363100012077120 (2005, 12.8 m on 75 m2): BAG industry only, a small curved studio block.
  assert.equal(classifyIndustrial({ ...base, id: 'NL.IMBAG.Pand.0363100012077120', heightM: 12.75, areaM2: 75, year: 2005, industrialLand: true, vbos: 2, woonVbos: 0, uses: { industriefunctie: 268 } }).kind, null);
  // What stays: a low wide registered hall, and a tall mapped hall up to the cap.
  assert.equal(classifyIndustrial({ ...base, heightM: 9, areaM2: 800, industrialLand: true, uses: { industriefunctie: 800 } }).kind, 'shed');
  assert.equal(classifyIndustrial({ ...base, heightM: 18, areaM2: 3000, osmBuilding: 'industrial', industrialLand: true }).kind, 'shed');
  assert.equal(classifyIndustrial({ ...base, heightM: 18, areaM2: 3000, industrialLand: true, uses: { industriefunctie: 3000 } }).kind, null, 'taller than 15 m with only the register');
});

test('published table: the 2026-11-13 feedback pands are not in it', async () => {
  const { readFileSync } = await import('node:fs');
  const table = JSON.parse(readFileSync(new URL('../../../public/data/extracts/amsterdam/industrial-buildings.json', import.meta.url), 'utf8')) as IndustrialTable;
  for (const pand of ['0363100012080615', '0363100012075898', '0363100012077120']) assert.equal(table.ids[`NL.IMBAG.Pand.${pand}`], undefined, pand);
  assert.ok(Object.keys(table.ids).length > 5000, 'still a real table');
});

test('table and enricher: stamps only named ids; a missing table changes nothing', async () => {
  const table: IndustrialTable = { version: 1, source: 't', ids: { a: 'tank', b: 'shed' } };
  assert.ok(isIndustrialTable(table));
  assert.ok(!isIndustrialTable({ version: 2, ids: {} }));
  const fs = [{ properties: { id: 'a' } }, { properties: { id: 'c' } }] as { properties: Record<string, unknown> }[];
  assert.equal(applyIndustrial(fs, table), 1);
  assert.equal(fs[0].properties.industrial, 'tank');
  assert.ok(!('industrial' in fs[1].properties));
  let fetches = 0;
  const e = industrialEnricher('/x', async () => { fetches++; return table; });
  const apply = await e({ z: 14, x: 0, y: 0 }, undefined as any);
  await e({ z: 14, x: 1, y: 0 }, undefined as any);
  assert.equal(fetches, 1);
  const g: { properties: Record<string, unknown> }[] = [{ properties: { id: 'b' } }];
  (apply as (f: typeof g) => void)(g);
  assert.equal(g[0].properties.industrial, 'shed');
  assert.equal(await industrialEnricher('/x', async () => null)({ z: 14, x: 0, y: 0 }, undefined as any), undefined);
});

test('kit: wall colours from the measured palette; shed doors on the street wall, tank cone and rail', () => {
  assert.ok(INDUSTRIAL_PALETTES.shed.includes(industrialWallHex('x', 'shed')));
  const L = 60, D = 30;
  const edges: KitEdge[] = [[0, 0, L, 0], [L, 0, L, D], [L, D, 0, D], [0, D, 0, 0]].map(([x0, y0, x1, y1]) => { const len = Math.hypot(x1 - x0, y1 - y0); return { x0, y0, x1, y1, len, nx: (y1 - y0) / len, ny: -(x1 - x0) / len, hole: false }; });
  const spec = industrialMeshSpec('hall', 'shed', 9, 1800);
  const tris = industrialTris({ id: 'hall', spec, wallHex: '#3a5566', edges, street: new Set([edges[0]]), hidden: () => false, base: 0, top: 9 });
  const doors = tris.filter(t => t.hex === spec.trim.door || t.hex === spec.trim.doorDark);
  assert.ok(doors.length >= 2, 'doors drawn');
  assert.ok(doors.every(t => t.p.every(p => p[1] <= 0)), 'doors on the street wall (y = 0, normal -y)');
  const ring = circle(8, 24).map(([x, y]) => [x, y]);
  const tankEdges: KitEdge[] = ring.map((p, i) => { const q = ring[(i + 1) % ring.length], len = Math.hypot(q[0] - p[0], q[1] - p[1]); return { x0: p[0], y0: p[1], x1: q[0], y1: q[1], len, nx: (q[1] - p[1]) / len, ny: -(q[0] - p[0]) / len, hole: false }; });
  const tank = industrialMeshSpec('tank', 'tank', 12, 200);
  const tt = industrialTris({ id: 'tank', spec: tank, wallHex: '#c6cbcd', edges: tankEdges, street: new Set(), hidden: () => false, base: 0, top: 12 });
  const cone = tt.filter(t => t.n[2] !== 0);
  assert.ok(cone.length === 24 && cone.every(t => t.n[2] > 0 && t.p.some(p => p[2] > 12.5)), 'one upward cone face per edge');
  assert.ok(tt.some(t => t.hex === tank.trim.rail));
});

test('kit: small halls have windows on every street wall, clear of the doors; large halls stay plain', () => {
  const rect = (L: number, D: number): KitEdge[] => [[0, 0, L, 0], [L, 0, L, D], [L, D, 0, D], [0, D, 0, 0]].map(([x0, y0, x1, y1]) => { const len = Math.hypot(x1 - x0, y1 - y0); return { x0, y0, x1, y1, len, nx: (y1 - y0) / len, ny: -(x1 - x0) / len, hole: false }; });
  for (const id of ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h']) for (const h of [3.6, 4.5, 5.6, 7, 9, 14]) for (const kind of ['shed', 'works'] as const) for (const L of [5, 14, 40]) {
    const edges = rect(L, 20), spec = industrialMeshSpec(id, kind, h, L * 20), label = `${id} ${kind} ${L} x 20 x ${h}`;
    const tris = industrialTris({ id, spec, wallHex: '#a3a4a0', edges, street: new Set([edges[0], edges[1]]), hidden: () => false, base: 0, top: h });
    const box = (t: { p: number[][] }, k: number) => [Math.min(...t.p.map(p => p[k])), Math.max(...t.p.map(p => p[k]))];
    const glass = tris.filter(t => t.hex === spec.trim.glass);
    assert.ok(glass.some(t => t.n[1] === -1) && glass.some(t => t.n[0] === 1), `${label}: glass on both street walls`);
    assert.ok(tris.every(t => box(t, 2)[0] >= 0 && box(t, 2)[1] <= h + 1e-9), `${label}: inside the wall's height`);
    assert.ok(glass.every(t => box(t, 2)[1] < h - 0.5), `${label}: glass below the coping`);
    if (kind === 'works') continue; // the office front lays its own glass on its own panel
    for (const [k, n] of [[0, 1], [1, 0]]) { // along x on the wall at y = 0, along y on the wall at x = L
      const on = (t: typeof tris[number]) => Math.abs(t.n[n]) === 1;
      const leaves = tris.filter(t => on(t) && t.hex !== spec.trim.glass && [0.1, 0.06].some(o => Math.abs(Math.min(...t.p.map(p => Math.abs(n === 1 ? p[1] : p[0] - L))) - o) < 1e-6));
      for (const g of glass.filter(on)) for (const d of leaves) {
        const [a0, a1] = box(g, k), [b0, b1] = box(d, k), [z0, z1] = box(g, 2), [y0, y1] = box(d, 2);
        assert.ok(a1 <= b0 + 1e-6 || a0 >= b1 - 1e-6 || z1 <= y0 + 1e-6 || z0 >= y1 - 1e-6, `${label}: window over a door`);
      }
    }
  }
  assert.equal(industrialMeshSpec('big', 'shed', 12, 6000).windows, undefined);
});

// ------------------------------------------------------------- meshes
const KX = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), KY = 110_540;
const box = (x: number, y: number, w: number, d: number): number[][] => [[x, y], [x + w, y], [x + w, y + d], [x, y + d], [x, y]].map(([a, b]) => [ORIGIN.lng + a / KX, ORIGIN.lat + b / KY]);
const hall = (props: Record<string, unknown> = {}): Feature => ({ type: 'Feature', properties: { id: 'NL.IMBAG.Pand.0363100012202272', height: 10.2, minHeight: 0, facade: 'x', facadeStyle: 'postwar', constructionYear: 1967, buildingType: 'warehouse', ...props }, geometry: { type: 'Polygon', coordinates: [box(0, 5, 80, 40)] } }) as Feature;
const g = globalThis as { __canalRecallIndustrialKit?: boolean };
const streets = Float32Array.from([-100, 0, 200, 0]);
const same = (a: ReturnType<typeof buildFeatureChunk>, b: ReturnType<typeof buildFeatureChunk>) =>
  a.vertexCount === b.vertexCount && Buffer.from(a.positions.buffer).equals(Buffer.from(b.positions.buffer)) && Buffer.from(a.layers.buffer).equals(Buffer.from(b.layers.buffer)) && Buffer.from(a.tints.buffer).equals(Buffer.from(b.tints.buffer)) && Buffer.from(a.uvs.buffer).equals(Buffer.from(b.uvs.buffer));

test('mesh: no stamp, or the flag off, is byte-identical to before', () => {
  try {
    g.__canalRecallIndustrialKit = true;
    const plain = buildFeatureChunk([hall()], 'photo', 'walls', streets);
    g.__canalRecallIndustrialKit = false;
    assert.ok(same(buildFeatureChunk([hall({ industrial: 'shed' })], 'photo', 'walls', streets), plain), 'flag off ignores the stamp');
    assert.ok(same(buildFeatureChunk([hall()], 'photo', 'walls', streets), plain), 'no stamp, flag on or off');
  } finally { delete g.__canalRecallIndustrialKit; }
});

test('mesh: a stamped building keeps its vertex range, so click picking (prismPick) still finds it (feedback 2026-11-13 "why can\'t I click on this building?")', () => {
  try {
    g.__canalRecallIndustrialKit = true;
    for (const kind of ['shed', 'works', 'tank', 'silo', 'office'] as const) {
      const chunk = buildFeatureChunk([hall({ industrial: kind })], 'photo', 'walls', streets);
      const r = chunk.ranges.find(x => x.id === 'NL.IMBAG.Pand.0363100012202272');
      assert.ok(r && r.count > 0, `${kind} has a vertex range`);
    }
  } finally { delete g.__canalRecallIndustrialKit; }
});

test('mesh: a stamped shed has no window or shop cells; a tank no window cells; an office keeps windows but no shop', () => {
  try {
    g.__canalRecallIndustrialKit = true;
    for (const look of ['photo'] as const) {
      const before = buildFeatureChunk([hall()], look, 'walls', streets);
      const usesBay = (c: ReturnType<typeof buildFeatureChunk>) => [...c.layers].some(l => l < BAY_ENTRIES.length && BAY_ENTRIES[l].kind !== 'plain');
      assert.ok(usesBay(before), `${look}: before draws window cells`);
      const shed = buildFeatureChunk([hall({ industrial: 'shed' })], look, 'walls', streets);
      assert.ok(!usesBay(shed), `${look}: the shed draws no bay cells`);
      const b = meshBuildingFor(hall({ industrial: 'shed' }), look)!;
      assert.ok(b.bare && b.industrial?.kind === 'shed' && !b.shop && !b.shopfront && !b.extras);
      const tank = meshBuildingFor(hall({ industrial: 'tank' }), look)!;
      assert.ok(tank.bare && tank.industrial?.kind === 'tank' && !tank.roof && !tank.flatRoof);
      const office = meshBuildingFor(hall({ id: 'NL.IMBAG.Pand.0000000000000001', industrial: 'office' }), look)!;
      assert.ok(!office.bare && office.layers && BAY_ENTRIES[office.layers.ground].kind === 'ground' && !office.shop);
    }
  } finally { delete g.__canalRecallIndustrialKit; }
});

// Random city ride, 2026-12-23: 239 greenhouses, 153 hectares, stood as brick rows with sash windows and as steel sheds.
test('greenhouse: panes on every wall, ridges that never hang over the outline', () => {
  // An L of 60 x 40 m with a 20 x 20 m bite out of one corner.
  const ring = [[0, 0], [60, 0], [60, 20], [40, 20], [40, 40], [0, 40]], inside = (x: number, y: number) => x > -0.1 && y > -0.1 && x < 60.1 && y < 40.1 && !(x > 40.1 && y > 20.1);
  const edges: KitEdge[] = ring.map(([x0, y0], k) => { const [x1, y1] = ring[(k + 1) % ring.length], len = Math.hypot(x1 - x0, y1 - y0); return { x0, y0, x1, y1, len, nx: (y1 - y0) / len, ny: -(x1 - x0) / len, hole: false }; });
  const spec = industrialMeshSpec('g', 'greenhouse', 4, 2000), tris = industrialTris({ id: 'g', spec, wallHex: '#dfe3e0', edges, street: new Set(), hidden: () => false, base: 0, top: 4 });
  const roof = tris.filter(t => t.p.every(v => v[2] > 4)), walls = tris.filter(t => t.p.every(v => v[2] <= 4));
  assert.ok(walls.length >= 2 * 60, `${walls.length} wall triangles`);
  assert.ok(roof.length >= 6 * 6, `${roof.length} roof triangles`);
  for (const t of roof) for (const [x, y, z] of t.p) { assert.ok(inside(x, y), `${x},${y} hangs over`); assert.ok(z < 6, `${z}`); }
  for (const t of tris) {
    const [a, b, c] = t.p, u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    assert.ok((u[1] * w[2] - u[2] * w[1]) * t.n[0] + (u[2] * w[0] - u[0] * w[2]) * t.n[1] + (u[0] * w[1] - u[1] * w[0]) * t.n[2] > 0, 'faces out');
  }
});

test('greenhouse: every one read off the aerial photo is one in the table', () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../${f}`, import.meta.url), 'utf8'));
  const { ids } = read('scripts/data/greenhouses.json') as { ids: string[] }, table = read('public/data/extracts/amsterdam/industrial-buildings.json') as IndustrialTable;
  assert.ok(ids.length >= 239);
  assert.deepEqual(ids.filter(id => table.ids[id] !== 'greenhouse'), [], 'run scripts/industrial/greenhouses.ts --write');
});

// Random city ride, 2026-12-23: transformer and pump houses stood on squares and in verges as blank brick cubes.
test('utility house: a slab that stands out all round, steel doors on the street wall, every face outward', () => {
  const ring = [[0, 0], [6, 0], [6, 4], [0, 4]];
  const edges: KitEdge[] = ring.map(([x0, y0], k) => { const [x1, y1] = ring[(k + 1) % 4], len = Math.hypot(x1 - x0, y1 - y0); return { x0, y0, x1, y1, len, nx: (y1 - y0) / len, ny: -(x1 - x0) / len, hole: false }; });
  const spec = industrialMeshSpec('u', 'utility', 3.2, 24), tris = industrialTris({ id: 'u', spec, wallHex: '#7a685b', edges, street: new Set([edges[1]]), hidden: () => false, base: 0, top: 3.2 });
  const slab = tris.filter(t => t.p.some(v => v[2] > 3.2)).flatMap(t => t.p);
  for (const [k, sign] of [[0, -1], [0, 1], [1, -1], [1, 1]]) assert.ok(Math.max(...slab.map(v => sign * v[k])) > (sign < 0 ? 0 : [6, 4][k]) + 0.1, 'the slab stands out over every wall');
  const doors = tris.filter(t => t.p.some(v => v[2] < 1));
  assert.ok(doors.length >= 6);
  for (const t of doors) assert.ok(t.p.every(v => v[0] >= 6 && v[1] > 0 && v[1] < 4), 'doors on the street wall only, inside its ends');
  for (const t of tris) {
    const [a, b, c] = t.p, u = b.map((v, k) => v - a[k]), w = c.map((v, k) => v - a[k]);
    assert.ok((u[1] * w[2] - u[2] * w[1]) * t.n[0] + (u[2] * w[0] - u[0] * w[2]) * t.n[1] + (u[0] * w[1] - u[1] * w[0]) * t.n[2] > 0, 'faces out');
  }
});

test('utility house: every listed one is one in the table, and none a photo showed to be something else', () => {
  const read = (f: string) => JSON.parse(readFileSync(new URL(`../../../${f}`, import.meta.url), 'utf8'));
  const list = read('scripts/data/utility-houses.json') as { ids: string[]; not: Record<string, string> }, table = read('public/data/extracts/amsterdam/industrial-buildings.json') as IndustrialTable;
  assert.ok(list.ids.length >= 700);
  assert.deepEqual(list.ids.filter(id => table.ids[id] !== 'utility'), [], 'run scripts/industrial/utility-houses.ts --write');
  assert.deepEqual(Object.keys(list.not).filter(id => table.ids[id] === 'utility'), []);
});
