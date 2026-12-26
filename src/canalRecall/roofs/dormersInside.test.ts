import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { test } from 'node:test';
import { meshBuildingFor, ORIGIN, type Feature } from '../threeBuildingFeatures.js';
import { openRing } from '../roofFootprint.js';
import { pointsHangM, roofTrianglesForOutline, roofTrianglesForOutlineUncut, type RoofTri } from '../roofMesh.js';
import { dormersInside, DORMER_SLIDE_M, type DormerMark } from './dormersInside.js';

// Real houses whose dormers stood past the walls or were cut in half where the roof is cut at the outline.
const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const pands: Array<Feature & { note: string }> = JSON.parse(readFileSync(new URL('../../../scripts/fixtures/dormers-past-walls-pands.json', import.meta.url), 'utf8')).features;

const byDormer = (tris: readonly RoofTri[]): Map<DormerMark, RoofTri[]> => {
  const out = new Map<DormerMark, RoofTri[]>();
  for (const t of tris) if (t.dormer) out.set(t.dormer, [...out.get(t.dormer) ?? [], t]);
  return out;
};
const area = (tris: readonly RoofTri[]): number => tris.reduce((sum, { p: [a, b, c] }) => {
  const u = b.map((v, i) => v - a[i]), w = c.map((v, i) => v - a[i]);
  return sum + Math.hypot(u[1] * w[2] - u[2] * w[1], u[2] * w[0] - u[0] * w[2], u[0] * w[1] - u[1] * w[0]) / 2;
}, 0);

for (const f of pands) test(`${f.note}: every dormer stands whole and inside the walls`, () => {
  const b = meshBuildingFor(f, 'photo');
  assert.ok(b?.roof);
  const outer = b.polygons[0][0], ring = openRing(outer.map(([lng, lat]) => [(lng - ORIGIN.lng) * kx, (lat - ORIGIN.lat) * 110_540] as [number, number]));
  const planned = byDormer(roofTrianglesForOutlineUncut(outer, ORIGIN, b.roof.plan, b.heightM, b.roof.dims, kx));
  const drawn = byDormer(roofTrianglesForOutline(outer, ORIGIN, b.roof.plan, b.heightM, b.roof.dims, kx));
  assert.ok([...planned].some(([d, g]) => d.stated || pointsHangM(g.flatMap(t => t.p), ring) > 0.3), 'the plan alone still puts one past the walls');
  assert.ok(drawn.size > 0, 'dormers are left');
  const whole = Math.min(...[...planned.values()].map(area));
  for (const [mark, g] of drawn) {
    assert.ok(pointsHangM(g.flatMap(t => t.p), ring) <= 0.06, 'inside');
    assert.ok(mark.bandRepeats || area(g) > whole * 0.7, 'whole');
  }
  const stated = (m: Map<DormerMark, RoofTri[]>): number => [...m.keys()].filter(d => d.stated).length;
  assert.equal(stated(drawn), stated(planned), 'a dormer the record states is never left out here');
});

/** A one-triangle dormer, 1 m wide along x at `x`, facing -y. */
const small = (x: number, middle: number): RoofTri => ({
  p: [[x - 0.5, 1, 0], [x + 0.5, 1, 0], [x, 1.5, 1]], uv: [[0, 0], [1, 0], [0, 1]], part: 'dormerFace', n: [0, -1, 0],
  dormer: { stated: false, toMiddle: [middle - x, 0], back: () => [] },
});
/** Metres past x = `end`. */
const past = (end: number) => (points: readonly (readonly number[])[]): number => Math.max(0, ...points.map(p => p[0] - end));

test('a dormer moves only as far as it must, never onto its neighbour, and one too far out is left out', () => {
  const run = (tris: RoofTri[], end: number): number[] => dormersInside(tris, past(end), past(end - 0.1)).map(t => +t.p[2][0].toFixed(2));
  assert.deepEqual(run([small(4, 0)], 5), [4], 'inside: untouched');
  assert.deepEqual(run([small(4.8, 0)], 5), [4.4]);
  assert.deepEqual(run([small(4.8, 0), small(3.6, 0)], 5), [3.6], 'no room beside its neighbour');
  assert.deepEqual(run([small(4.5 + DORMER_SLIDE_M + 0.1, 0)], 5), [], 'too far');
  assert.deepEqual(run([small(4.8, 4.8)], 5), [4.4], 'one in the middle may move too');
});

test('a dormer is set back up its slope before it is moved along it', () => {
  const t = small(4.8, 0), set = (by: number): RoofTri[] => [small(4.8 - by / 2, 0)];
  t.dormer!.back = by => (by > 0.7 ? set(by) : []);
  assert.deepEqual(dormersInside([t], past(5), past(4.9)).map(d => +d.p[2][0].toFixed(2)), [4.4]);
});
