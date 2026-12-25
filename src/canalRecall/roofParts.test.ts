import assert from 'node:assert/strict';
import test from 'node:test';
import { closeCorners, packRoofParts, splitRoofParts, unpackRoofParts } from './roofParts.ts';
import { rdToLngLat } from './rdCoordinates.ts';
import { buildFeatureChunk, meshBuildingFor } from './threeBuildingFeatures.ts';
import { withRoofParts } from './roofPartsMesh.ts';

const at: [number, number] = [128124, 485695];
const ring = (flat: number[]): number[][] => { const out: number[][] = []; for (let i = 0; i < flat.length; i += 2) out.push(rdToLngLat(at[0] + flat[i], at[1] + flat[i + 1])); return [...out, out[0]].map(([x, y]) => [Math.round(x * 1e6) / 1e6, Math.round(y * 1e6) / 1e6]); };
const outerM2 = (polygons: number[][][][]) => polygons.reduce((s, [r]) => { const kx = 111320 * Math.cos(r[0][1] * Math.PI / 180); return s + Math.abs(r.reduce((a, p, i) => { const q = r[(i + 1) % r.length]; return a + (p[0] - r[0][0]) * (q[1] - r[0][1]) - (q[0] - r[0][0]) * (p[1] - r[0][1]); }, 0)) / 2 * kx * 111320; }, 0);

// Daguerrestraat (pand 0363100012067441), its three LoD1.3 faces in centimetres from `at`.
const cm = (flat: number[]) => ring(flat.map(v => v / 100));
const DAGUERRE = [
  { topM: 16.61, polygon: [cm([-31, 28, -1144, 1039, -2759, -802, -283, -2976, -177, -3067, 534, -2258, 528, -2236, 510, -2220, 498, -2235, 338, -2011, 297, -2028, -740, -1095, -293, -728, -479, -484])] },
  { topM: 1.5, polygon: [cm([-31, 28, -479, -484, -293, -728, -740, -1095, 297, -2028, 338, -2011, 498, -2235, 510, -2220, 528, -2236, 534, -2258, 2530, 16, 1075, 1293, 1064, 1280])] },
  { topM: 25.34, polygon: [cm([-1144, 1039, -31, 28, 1064, 1280, 1075, 1293, -52, 2282, -581, 1681])] },
];
const OUTLINE = [[cm([-1144, 1039, -2759, -802, -283, -2976, -177, -3067, 534, -2258, 2530, 16, 1075, 1293, -52, 2282, -581, 1681])]];
const L = [[ring([0, 0, 30, 0, 30, 20, 0, 20])]];
const box = (x0: number, y0: number, x1: number, y1: number, topM: number) => ({ topM, polygon: [ring([x0, y0, x1, y0, x1, y1, x0, y1])] });

test('Daguerrestraat stands 25 m on its corner and leaves its courtyard low', () => {
  const split = splitRoofParts(OUTLINE, DAGUERRE, 16.62)!;
  assert.deepEqual(split.parts.map(p => p.heightM), [1.5, 25.34]);
  assert.equal(split.mainHeightM, 16.62);
  assert.ok(Math.abs(split.parts[1].areaM2 - 250) < 5, `${split.parts[1].areaM2}`);
  const whole = outerM2(OUTLINE), cut = split.pieces.reduce((s, p) => s + outerM2(p.polygons), 0);
  assert.ok(Math.abs(whole - cut) < 3, `pieces cover the outline: ${cut} of ${whole}`);
});

test('one height, a lift house, an edge strip and a step under 3 m stay one building', () => {
  assert.equal(splitRoofParts(L, [box(0, 0, 30, 20, 12)], 12), null);
  assert.equal(splitRoofParts(L, [box(0, 0, 30, 20, 12), box(5, 5, 10, 10, 16)], 12), null);
  assert.equal(splitRoofParts(L, [box(0, 0, 30, 18.8, 12), box(0, 18.8, 30, 20, 4)], 12), null);
  assert.equal(splitRoofParts(L, [box(0, 0, 15, 20, 12), box(15, 0, 30, 20, 9.5)], 12), null);
});

test('a percentile between two roofs gives way to the roof itself', () => {
  const split = splitRoofParts(L, [box(0, 0, 24, 20, 6), box(24, 0, 30, 20, 13)], 9.6)!;
  assert.equal(split.mainHeightM, 6);
  assert.equal(split.pieces[0].heightM, 6);
});

test('the packed property reads back as the same pieces, on the outline’s own corners', () => {
  const split = splitRoofParts(L, [box(0, 0, 18, 20, 12), box(18, 0, 30, 9, 4), box(18, 9, 30, 20, 20)], 12)!;
  const packed = packRoofParts(split.pieces, L[0][0][0]);
  assert.match(packed, /^-?\d+(,-?\d+)*$/);
  assert.deepEqual(unpackRoofParts(packed, L[0][0][0]), split.pieces);
  const corners = new Set(split.pieces.flatMap(p => p.polygons.flat(2)).map(String));
  for (const p of L[0][0]) assert.ok(corners.has(String(p)));
  for (const bad of [undefined, '', '1', '0,1,1,3,0,0', 'x,1', 7]) assert.equal(unpackRoofParts(bad, L[0][0][0]), null);
});

const feature = (extra: Record<string, unknown> = {}) => {
  const split = splitRoofParts(L, [box(0, 0, 18, 20, 12), box(18, 0, 30, 20, 4)], 12)!;
  return { type: 'Feature' as const, geometry: { type: 'Polygon', coordinates: L[0] }, properties: { id: 'NL.IMBAG.Pand.0363100000000001', height: 12, minHeight: 0, constructionYear: 1985, facade: 'x', facadeStyle: 'modern', roofParts: packRoofParts(split.pieces, L[0][0][0]), ...extra } };
};

test('the mesher draws each piece to its own top, under the pand’s one id', () => {
  const chunk = buildFeatureChunk([feature()], 'photo');
  assert.deepEqual(chunk.ranges.map(r => r.id), ['NL.IMBAG.Pand.0363100000000001']);
  let west = Infinity;
  for (let i = 0; i < chunk.positions.length; i += 3) west = Math.min(west, chunk.positions[i]);
  assert.ok(Number.isFinite(west));
  let low = 0, high = 0;
  for (let i = 0; i < chunk.positions.length; i += 3) { if (chunk.positions[i] > west + 21) low = Math.max(low, chunk.positions[i + 2]); else high = Math.max(high, chunk.positions[i + 2]); }
  assert.ok(low >= 4 && low < 5, `low wing ${low}`);
  assert.ok(high >= 12 && high < 16, `main ${high}`);
});

test('a piece is dressed as its pand, not as a member of a series, so a terrace keeps its shared bands', () => {
  const f = feature(), b = { ...meshBuildingFor(f, 'photo')!, runHouse: 'run:t' };
  const pieces = withRoofParts(b, f.properties);
  assert.ok(pieces.length > 1);
  assert.ok(pieces.every(p => p.partOf === b.id && p.seed === undefined && p.runHouse === 'run:t'));
});

test('a shop stays on the wing it stands at', () => {
  const f = feature(), b = meshBuildingFor(f, 'photo')!, shop = rdToLngLat(at[0] + 25, at[1] + 1);
  const pieces = withRoofParts({ ...b, shopfront: true, retailFront: { template: 'cafe' as never, at: shop } }, f.properties);
  assert.deepEqual(pieces.map(p => !!p.retailFront), [false, true]);
  assert.deepEqual(pieces.map(p => p.shopfront), [false, true]);
  assert.equal(withRoofParts(b, { ...f.properties, kitWall: 'plain' }).length, 1);
});

test('a main piece in two halves is roofed on both, and a pitched roof read off the whole block goes flat', () => {
  const split = splitRoofParts(L, [box(0, 0, 10, 20, 12), box(10, 0, 20, 20, 18), box(20, 0, 30, 20, 12)], 12)!;
  const f = feature({ roofParts: packRoofParts(split.pieces, L[0][0][0]) }), b = meshBuildingFor(f, 'photo')!;
  const plan = (kind: string) => ({ ...b, heightM: 9, roof: { plan: { kind } } as never });
  const halves = withRoofParts(plan('parapet'), f.properties), flat = withRoofParts(plan('gable'), f.properties);
  assert.ok(halves.every(p => p.polygons.length === 1));
  assert.deepEqual(halves.map(p => !!p.roof), [true, true, false]);
  assert.deepEqual(halves.map(p => p.heightM), [9, 9, 18]);
  assert.deepEqual(flat.map(p => !!p.roof), [false, false, false]);
  assert.deepEqual(flat.map(p => p.heightM), [12, 12, 18]);
});

test('a wedge the cut left along a wall goes back to the piece beside it, so its wall reaches the corner', () => {
  const outline = [[ring([0, 0, 30, 0, 30, 12, 0, 12, 0, 0])]];
  const short = [{ heightM: null, polygons: [[ring([0, 0, 18, 0, 18, 12, 0, 12, 0, 0])]] }, { heightM: 5, polygons: [[ring([18, 0, 29.5, 0, 30, 12, 18, 12, 18, 0])]] }];
  const closed = closeCorners(outline, short)!;
  assert.ok(Math.abs(outerM2(closed.flatMap(p => p.polygons)) - outerM2(outline)) < 0.2);
  assert.deepEqual(closed.map(p => p.heightM), [null, 5]);
  assert.equal(closeCorners(outline, closed), null);
});
