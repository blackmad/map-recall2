import assert from 'node:assert/strict';
import test from 'node:test';
import { buildFeatureChunk, withoutPieceSteps } from '../threeBuildingFeatures.ts';
import { SegmentGrid } from '../streetFronts.ts';
import { chunkMetres } from '../world/shellMesh.ts';
import type { MeshBuilding } from '../threeBuildingMesh.ts';
import { outlineJuts, type Pt } from './outline.ts';
import { cutJut, packLowJuts, unpackLowJuts } from './table.ts';

// A house 6 m wide and 10 m deep whose front runs along y = 0, with a porch 2 m wide and 1.2 m deep in front of it.
const HOUSE: Pt[] = [[0, 0], [2, 0], [2, -1.2], [4, -1.2], [4, 0], [6, 0], [6, 10], [0, 10]];
const deg = (r: readonly Pt[]) => [...r, r[0]].map(([x, y]) => [Math.round((4.9 + x / 68_000) * 1e6) / 1e6, Math.round((52.37 + y / 111_320) * 1e6) / 1e6]);

test('a porch is found from either way round the outline, a whole wing is not', () => {
  for (const ring of [HOUSE, [...HOUSE].reverse()]) {
    const [jut, ...more] = outlineJuts(ring);
    assert.equal(more.length, 0);
    assert.ok(Math.abs(jut.widthM - 2) < 1e-9 && Math.abs(jut.depthM - 1.2) < 1e-9 && Math.abs(jut.areaM2 - 2.4) < 1e-9);
    assert.ok(Math.abs(jut.out[1] + 1) < 1e-9, 'it stands out of the front, not into the house');
    assert.deepEqual(Array.from({ length: jut.corners }, (_, k) => ring[(jut.from + k) % ring.length]), jut.outline.slice(1, -1));
  }
  assert.equal(outlineJuts(HOUSE.map(([x, y]) => [x, y < 0 ? -4 : y] as Pt)).length, 0);
});

test('the porch at the end of a front ends on the front line', () => {
  const [jut] = outlineJuts([[0, 0], [4, 0], [4, -1.2], [6, -1.2], [6, 10], [0, 10]]);
  assert.ok(jut.outline.some(p => Math.hypot(p[0] - 6, p[1]) < 1e-9));
});

test('a cut leaves the flat front, and only where the corners are the outline\'s own', () => {
  const ring = deg(HOUSE), outline = ring.slice(1, 5);
  for (const r of [ring, [...ring].reverse()]) {
    const cut = cutJut(r, outline)!;
    assert.equal(cut.length, ring.length - 2);
    assert.ok(!cut.some(q => q[1] < 52.37 - 1e-6));
  }
  assert.equal(cutJut(ring, outline.map(([x, y]) => [x, y - 2e-6])), null, 'the outline changed since the laser was read');
  assert.deepEqual(unpackLowJuts(packLowJuts([{ heightM: 2.6, outline }], ring[0]), ring[0]), [{ heightM: 2.6, outline }]);
  assert.deepEqual(unpackLowJuts('1,2', ring[0]), []);
});

test('0363100012178989: a jut that begins past the house\'s corner leaves no stub beside the neighbour', () => {
  const ring = deg([[0, 0], [-7.75, 4.75], [-7.68, 4.86], [-8.63, 5.31], [-9.58, 3.54], [-8.77, 3.1], [-10.53, -0.11], [-1.97, -5.31]]), c = ring[2];
  const cut = cutJut(ring, [[c[0] - 1e-6, c[1]], ring[3], ring[4], ring[5]])!;
  assert.ok(cut && !cut.some(q => q[0] === c[0] && q[1] === c[1]));
  assert.ok(cut.some(q => q[0] === ring[1][0] && q[1] === ring[1][1]), 'the corner itself stays');
});

const highest = (ring: number[][], properties: Record<string, unknown>, at: number[]) => {
  const { positions: o } = buildFeatureChunk([{ type: 'Feature', properties: { id: 'NL.IMBAG.Pand.0363100012069285', height: 8, constructionYear: 1925, ...properties }, geometry: { type: 'Polygon', coordinates: [ring] } }] as never, 'photo', 'walls');
  const [x, y] = chunkMetres(at[0], at[1]);
  let top = -Infinity;
  for (let k = 0; k < o.length; k += 3) if (Math.hypot(o[k] - x, o[k + 1] - y) < 0.1) top = Math.max(top, o[k + 2]);
  return top;
};
test('a porch is drawn at its measured height and steps not at all; a bay the laser saw full height stays', () => {
  const ring = deg(HOUSE), outline = ring.slice(1, 5), pack = (heightM: number) => packLowJuts([{ heightM, outline }], ring[0]);
  assert.ok(highest(ring, {}, ring[2]) > 7);
  assert.ok(Math.abs(highest(ring, { lowJuts: pack(2.6) }, ring[2]) - 2.6) < 0.05);
  assert.equal(highest(ring, { lowJuts: pack(0) }, ring[2]), -Infinity);
});

test('Prinsengracht 309: the front steps come off a building with more than one height', () => {
  const front: Pt[] = [[0, 0], [10, 0], [10, -1.1], [11.9, -1.1], [11.9, 0], [12.4, 0], [12.4, 8], [0, 8]], back: Pt[] = [[0, 8], [12.4, 8], [12.4, 20], [0, 20]];
  const piece = (r: Pt[]) => ({ id: 'a', polygons: [[deg(r)]] }) as unknown as MeshBuilding;
  const feature = { properties: { id: 'a', constructionYear: 1735 }, geometry: { type: 'Polygon', coordinates: [deg([...front.slice(0, 7), [12.4, 20], [0, 20]])] } } as never;
  const [x0, y0] = chunkMetres(4.9, 52.37), streets = new SegmentGrid([x0 - 50, y0 - 6, x0 + 60, y0 - 6]);
  const [a, b] = withoutPieceSteps([piece(front), piece(back)], feature, [], streets);
  assert.ok(!a.polygons[0][0].some(q => q[1] < 52.37 - 1e-6), 'nothing stands out in the street');
  assert.deepEqual(b.polygons, [[deg(back)]]);
});
