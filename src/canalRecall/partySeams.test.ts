// Open seams between two fronts (partySeams.ts; lane party-seams 2026-12-12, David's notes 12d40e24 AH | Mendoza and
// 65294b6d Damstraat). A BAG edge under 0.1 m at the seam had both ends in one decimetre key, so its reverse key was its
// own and hiddenByNeighbour took it for a party wall: the front left a see-through slit there.
// Run: node --import tsx --test src/canalRecall/partySeams.test.ts
import test from 'node:test';
import assert from 'node:assert/strict';
import { buildChunk, type MeshBuilding } from './threeBuildingMesh';
import { openSeams, type SeamFootprint } from './partySeams';

const origin = { lng: 4.9, lat: 52.37 }, kx = 111320 * Math.cos(origin.lat * Math.PI / 180);
const pt = (x: number, y: number): [number, number] => [origin.lng + x / kx, origin.lat + y / 110540];
const house = (id: string, ring: Array<[number, number]>, heightM: number, extra: Partial<MeshBuilding> = {}) => ({
  id, polygons: [[[...ring, ring[0]].map(([x, y]) => pt(x, y))]], heightM, minHeightM: 0, style: 'canal', wallHex: '#84503a', plainLayer: 1, bare: true,
  lid: { hex: '#555555', flatLayer: 2 }, ...extra,
}) as unknown as MeshBuilding;
/** The footprints back in chunk metres, as the mesher reads them (ringEdges). */
const footprint = (b: MeshBuilding): SeamFootprint => ({ id: b.id, minM: b.minHeightM, topM: b.heightM, rings: b.polygons[0].map(r => r.map(([lng, lat]) => [(lng - origin.lng) * kx, (lat - origin.lat) * 110540] as [number, number])) });
const streets = Float32Array.from([-20, 8, 30, 8]);

// Two houses fronting north on y = 0 with a party wall at x = 0.265; the east one's front ends in a 6.8 cm piece from
// 0.333 to the seam (164997 | 169178's 6.8 cm edge at the AH | Mendoza seam): both of its ends are in decimetre 3.
const east = house('east', [[0.265, -10], [6, -10], [6, 0], [0.333, 0], [0.265, 0]], 15.8);
const west = house('west', [[-5, -10], [0.265, -10], [0.265, 0], [-5, 0]], 11.4);

test('a front edge under a decimetre is not its own party wall: no open seam between the fronts', () => {
  const ch = buildChunk([east, west], origin, 'walls', streets);
  const seams = openSeams(ch, [east, west].map(footprint));
  assert.deepEqual(seams.map(s => `${s.id} edge ${s.edge} ${(s.lenM * 100).toFixed(1)} cm`), [], 'every exposed edge carries a wall (12d40e24)');
});

test('a real party wall stays hidden, and a slit the mesh leaves open is found', () => {
  const ch = buildChunk([east, west], origin, 'walls', streets);
  // The shared wall under the lower roof is internal: the probe outside it is inside the neighbour, so it is no seam.
  const fp = [east, west].map(footprint);
  assert.equal(openSeams(ch, fp).filter(s => s.lenM > 5).length, 0, 'the 10 m party wall is not counted');
  // With no walls at all, every exposed edge of both houses is open and the party wall below 11.4 m is not.
  const empty = { positions: new Float32Array(0), indices: new Uint32Array(0) };
  const open = openSeams(empty, fp);
  assert.equal(open.filter(s => s.id === 'west').length, 3, 'the west house: front, back and west end');
  assert.equal(open.filter(s => s.id === 'east').length, 4, 'the east house: front, the 6.8 cm piece, east end, back');
  assert.ok(open.some(s => s.id === 'east' && Math.abs(s.lenM - 0.068) < 1e-3), 'the 6.8 cm piece is probed');
});

test('a sub-decimetre edge between two buildings running back along each other still hides', () => {
  // Two houses sharing a 4 cm return (the reverse of each other): neither draws it, and nothing is open there.
  const a = house('a', [[0, -10], [0.3, -10], [0.3, -0.04], [0.3, 0], [0, 0]], 12);
  const b = house('b', [[0.3, -10], [4, -10], [4, 0], [0.3, 0], [0.3, -0.04]], 12);
  const ch = buildChunk([a, b], origin, 'walls', streets);
  const seams = openSeams(ch, [a, b].map(footprint));
  assert.deepEqual(seams.map(s => `${s.id} edge ${s.edge}`), []);
});

test('the two sides of a sub-decimetre spike in one ring do not hide each other', () => {
  // 0363100012168962's shape: a 6.8 cm spike 11 cm out of the front, its two sides in each other's reverse keys
  // (decimetres 3,0 > 3,1 and 3,1 > 3,0) but 32 degrees off running back along each other.
  const spiky = house('spiky', [[-5, -10], [6, -10], [6, 0], [0.328, 0], [0.328, 0.111], [0.26, 0], [-5, 0]], 12);
  const ch = buildChunk([spiky], origin, 'walls', streets);
  assert.deepEqual(openSeams(ch, [footprint(spiky)]).map(s => `edge ${s.edge} ${(s.lenM * 100).toFixed(1)} cm`), []);
});
