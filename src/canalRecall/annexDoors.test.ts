// Street annex doors (annexDoors.ts): a door alone on a storage annex, sectional doors on a garage, as geometry.
// Named cases from the annex sheet of 2026-12-11 (lane shops-ride-review-20261211) and pose `postwar-row`.
// Run: node --import tsx --test src/canalRecall/annexDoors.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { annexDoorKind, annexDoorTris, depthBehind, DOOR, GARAGE, garageBays } from './annexDoors';
import { buildChunk, type MeshBuilding } from './threeBuildingMesh';

test('the kind from the footprint: garages are a bay per door, a car deep and low; the rest a door alone', () => {
  // Theodorus Dobbestraat bergingen: 0363100012202169 (3.3 m wall, 5.9 m deep, 3.52 m), 202168 (3.6, 4.3, 3.49), 202158 (3.7, 4.2, 2.63).
  assert.equal(annexDoorKind(3.3, 5.9, 3.52), 'door', 'too tall for a garage');
  assert.equal(annexDoorKind(3.6, 4.3, 3.49), 'door');
  assert.equal(annexDoorKind(3.7, 4.2, 2.63), 'door', 'not a car deep');
  // Garages: 0363100012104227 (2.9 m wall, 6.0 m deep, 2.78 m, sheet s2), 0363100012080696 (3.1, 7.0, 2.67, s0), 0363100012186252 (3.1, 8.9, 2.64, s4).
  assert.equal(annexDoorKind(2.9, 6.0, 2.78), 'garage');
  assert.equal(annexDoorKind(3.1, 7.0, 2.67), 'garage');
  assert.equal(annexDoorKind(3.1, 8.9, 2.64), 'garage');
  // An entrance porch (0363100012194228, 3.3 x 2.1 m, sheet s6): a door.
  assert.equal(annexDoorKind(3.3, 2.1, 2.82), 'door');
  assert.equal(garageBays(8.2), 3, 'a row of three garages under one pand');
  assert.equal(garageBays(4.2), 0, 'between one and two bays: not garages');
  assert.ok(GARAGE.minBayM < GARAGE.bayM && GARAGE.bayM < GARAGE.maxBayM);
});

const wall = (len: number) => ({ x0: 0, y0: 0, x1: len, y1: 0, nx: 0, ny: -1, len });
const span = (tris: ReturnType<typeof annexDoorTris>, hex?: string) => {
  const xs = tris.filter(t => !hex || t.hex === hex).flatMap(t => t.p.map(p => p[0])), zs = tris.filter(t => !hex || t.hex === hex).flatMap(t => t.p.map(p => p[2]));
  return { x0: Math.min(...xs), x1: Math.max(...xs), z0: Math.min(...zs), z1: Math.max(...zs) };
};

test('a door alone: a framed leaf, centred, proud of the wall, nothing beside it', () => {
  const tris = annexDoorTris('NL.IMBAG.Pand.0363100012202168', 'door', wall(3.6), 0, 3.49);
  assert.equal(tris.length, 4, 'frame and leaf, two triangles each');
  const all = span(tris);
  assert.ok(Math.abs((all.x0 + all.x1) / 2 - 1.8) < 1e-9, 'centred');
  assert.ok(Math.abs(all.x1 - all.x0 - (DOOR.widthM + 2 * DOOR.frameM)) < 1e-9);
  assert.equal(all.z0, 0);
  assert.ok(all.z1 <= 3.49 - DOOR.headroomM + DOOR.frameM + 1e-9);
  assert.ok(tris.every(t => t.p.every(p => p[1] < 0)), 'in front of the wall (outward normal -y)');
  assert.deepEqual(annexDoorTris('x', 'door', wall(1.0), 0, 3), [], 'too narrow');
  assert.deepEqual(annexDoorTris('x', 'door', wall(3), 0, 2.0), [], 'too low');
});

test('garage doors: one per bay with sectional seams', () => {
  const one = annexDoorTris('NL.IMBAG.Pand.0363100012104227', 'garage', wall(2.9), 0, 2.78);
  assert.equal(one.length, 2 + 3 * 2, 'a door and three seams');
  const three = annexDoorTris('g', 'garage', wall(8.2), 0, 2.7);
  assert.equal(three.length, 3 * 8);
  assert.deepEqual(annexDoorTris('g', 'garage', wall(4.2), 0, 2.7), [], 'no bay split');
});

test('depthBehind: the footprint behind the wall line', () => {
  assert.equal(depthBehind(wall(3), [[0, 0], [3, 0], [3, 6], [0, 6]]), 6);
});

test('the mesher draws the doors only when annexDoor is set; otherwise byte-identical', () => {
  const origin = { lng: 4.83, lat: 52.38 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
  const pt = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
  const annex = (extra: Partial<MeshBuilding>) => ({
    id: 'NL.IMBAG.Pand.0363100012202168', polygons: [[[pt(0, 0), pt(3.6, 0), pt(3.6, 4.3), pt(0, 4.3), pt(0, 0)]]], heightM: 3.49, minHeightM: 0, style: 'postwar', wallHex: '#84503a', plainLayer: 1, bare: true,
    lid: { hex: '#555555', flatLayer: 2 }, ...extra,
  }) as unknown as MeshBuilding;
  const streets = Float32Array.from([-20, -9, 30, -9]);
  const plain = buildChunk([annex({})], origin, 'walls', streets), again = buildChunk([annex({ annexDoor: false })], origin, 'walls', streets);
  assert.deepEqual([...again.positions], [...plain.positions], 'absent and false draw the same bytes');
  const dressed = buildChunk([annex({ annexDoor: true, oneDoor: true })], origin, 'walls', streets);
  assert.equal(dressed.positions.length - plain.positions.length, 4 * 3 * 3, 'the framed leaf, four triangles, on the street wall');
});
