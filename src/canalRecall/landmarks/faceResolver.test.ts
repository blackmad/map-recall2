import assert from 'node:assert/strict';
import test from 'node:test';
import {ringArea, type ResolverMaterial, type ResolverSoup} from './faceGeometry';
import {growPolygon, resolveFaces, type ResolveResult} from './faceResolver';
import {spreadSheets} from './sheetSpread';

const MATERIALS: ResolverMaterial[] = [{name: 'brick'}, {name: 'stone'}, {name: 'glass', opening: true}, {name: 'veil', seeThrough: true}];
type Quad = {mat: number; at: [number, number, number, number]; z: number; /** z at the right edge, for a tilted face. */ z1?: number; back?: boolean};

/** Upright rectangles [x0, y0, x1, y1] that look along +z (or -z). */
function soupOf(...quads: Quad[]): ResolverSoup {
  const positions: number[] = [], indices: number[] = [], triMaterial: number[] = [];
  for (const {mat, at: [x0, y0, x1, y1], z, z1 = z, back} of quads) {
    const b = positions.length / 3;
    positions.push(x0, y0, z, x1, y0, z1, x1, y1, z1, x0, y1, z);
    indices.push(...(back ? [0, 2, 1, 0, 3, 2] : [0, 1, 2, 0, 2, 3]).map(i => i + b));
    triMaterial.push(mat, mat);
  }
  return {positions, indices, triMaterial, materials: MATERIALS};
}
/** What each material shows after the cuts, closing strips left out: triangles as [x, y] corners, by material. */
function remaining(s: ResolverSoup, r: ResolveResult): number[][][][] {
  const out: number[][][][] = MATERIALS.map(() => []), gone = new Set(r.cuts.flatMap(c => c.tris));
  const corner = (t: number, k: number) => [0, 1, 2].map(c => s.positions[s.indices[t * 3 + k] * 3 + c]);
  for (let t = 0; t < s.triMaterial.length; t++) if (!gone.has(t)) out[s.triMaterial[t]].push([0, 1, 2].map(k => corner(t, k)));
  for (const c of r.cuts) for (const piece of c.pieces) {
    if (piece.some(p => p.normal)) continue;
    out[s.triMaterial[piece[0].tri]].push(piece.map(p => [0, 1, 2].map(a => [0, 1, 2].reduce((v, k) => v + p.w[k] * corner(p.tri, k)[a], 0))));
  }
  return out;
}
const areas = (s: ResolverSoup, r: ResolveResult) => remaining(s, r).map(l => l.reduce((a, t) => a + Math.abs(ringArea(t)), 0));
const covers = (tris: number[][][], x: number, y: number) => tris.some(t => { const side = [0, 1, 2].map(i => { const p = t[i], q = t[(i + 1) % 3]; return (q[0] - p[0]) * (y - p[1]) - (q[1] - p[1]) * (x - p[0]); }); return side.every(v => v >= -1e-9) || side.every(v => v <= 1e-9); });
const near = (a: number, b: number, tol: number) => assert.ok(Math.abs(a - b) <= tol, `${a} is not within ${tol} of ${b}`);

test('a pane on the wall plane stays whole and the wall is cut behind it', () => {
  const s = soupOf({mat: 0, at: [0, 0, 10, 4], z: 0}, {mat: 2, at: [3, 1, 5, 3], z: 0}), r = resolveFaces(s), a = areas(s, r);
  near(a[2], 4, 1e-6);
  near(a[0], 36, 0.1); // the wall runs a few millimetres under the pane
  assert.ok(a[0] >= 36, 'the cut stays under the pane');
});

test('the face in front stays, whichever material it has', () => {
  const s = soupOf({mat: 0, at: [0, 0, 4, 4], z: 0.02}, {mat: 2, at: [0, 0, 4, 4], z: 0}), a = areas(s, resolveFaces(s));
  near(a[0], 16, 1e-6);
  assert.ok(a[2] < 0.2);
});

test('faces far enough apart, back to back, or of one material are left alone', () => {
  assert.equal(resolveFaces(soupOf({mat: 0, at: [0, 0, 4, 4], z: 0}, {mat: 1, at: [0, 0, 4, 4], z: 0.031})).cuts.length, 0);
  assert.equal(resolveFaces(soupOf({mat: 0, at: [0, 0, 4, 4], z: 0}, {mat: 1, at: [0, 0, 4, 4], z: 0, back: true})).cuts.length, 0);
  assert.equal(resolveFaces(soupOf({mat: 0, at: [0, 0, 4, 4], z: 0}, {mat: 0, at: [1, 1, 2, 2], z: 0})).cuts.length, 0);
});

test('a see-through face never cuts what shows behind it', () => {
  const s = soupOf({mat: 0, at: [0, 0, 4, 4], z: 0}, {mat: 3, at: [1, 1, 2, 2], z: 0.01}), r = resolveFaces(s);
  near(areas(s, r)[0], 16, 1e-6);
  assert.ok(r.seeThroughPairs > 0);
});

test('a chain of overlaps leaves every spot covered by one face', () => {
  const s = soupOf({mat: 0, at: [0, 0, 6, 4], z: 0}, {mat: 1, at: [2, 0, 8, 4], z: 0}, {mat: 2, at: [4, 1, 5, 2], z: 0}, {mat: 1, at: [1, 1, 3, 2], z: 0.01}), left = remaining(s, resolveFaces(s)).flat();
  for (let x = 0.05; x < 8; x += 0.1) for (let y = 0.05; y < 4; y += 0.1) assert.ok(covers(left, x, y), `a hole at ${x.toFixed(2)}, ${y.toFixed(2)}`);
});

test('two faces that cross at a slight angle each keep the side where they are in front', () => {
  const s = soupOf({mat: 0, at: [0, 0, 4, 2], z: 0}, {mat: 1, at: [0, 0, 4, 2], z: -0.02, z1: 0.02}), left = remaining(s, resolveFaces(s));
  assert.ok(covers(left[0], 0.5, 1) && !covers(left[1], 0.5, 1));
  assert.ok(covers(left[1], 3.5, 1) && !covers(left[0], 3.5, 1));
});

test('a tilted face is not cut where it has left the plane of its rival', () => {
  const s = soupOf({mat: 0, at: [0, 0, 20, 4], z: 0}, {mat: 1, at: [0, 0, 20, 4], z: -0.02, z1: -0.8}), left = remaining(s, resolveFaces(s));
  assert.ok(covers(left[1], 19, 2), 'the far end of the tilted face is 80 cm behind and stays');
});

test('growing a polygon moves its edges out and its holes in', () => {
  const [ring, hole] = growPolygon([[[0, 0], [4, 0], [4, 4], [0, 4]], [[1, 1], [1, 3], [3, 3], [3, 1]]], 0.1);
  near(Math.abs(ringArea(ring)), 4.2 ** 2, 1e-6);
  near(Math.abs(ringArea(hole)), 1.8 ** 2, 1e-6);
});

const moves = (...quads: Quad[]) => spreadSheets(soupOf(...quads)).distances.map(d => +d.toFixed(3)).sort();
/** A wall that cannot move: more triangles than a part has. */
const wall: Quad[] = Array.from({length: 200}, (_, i): Quad => ({mat: 0, at: [i * 0.1, 0, i * 0.1 + 0.1, 4], z: 0}));

test('a loose pane close to its wall moves out to the set distance, and what is mounted on it moves along', () => {
  assert.deepEqual(moves(...wall, {mat: 2, at: [1.05, 1, 3.05, 3], z: 0.01}), [0.02]);
  assert.deepEqual(moves(...wall, {mat: 2, at: [1.05, 1, 3.05, 3], z: 0.01}, {mat: 1, at: [1.55, 1.5, 2.05, 2], z: 0.02}), [0.02, 0.04]);
});

test('the front of a block on the wall plane moves out and its sides stretch along', () => {
  // A block whose front is on the wall plane and whose top runs 0.2 m back into the wall.
  const s = soupOf(...wall, {mat: 1, at: [1.05, 1, 3.05, 3], z: 0}), n = s.positions.length / 3, positions = [...Array.from(s.positions), 1.05, 3, 0, 3.05, 3, 0, 3.05, 3, -0.2, 1.05, 3, -0.2];
  const {shift} = spreadSheets({...s, positions, indices: [...Array.from(s.indices), n, n + 1, n + 2, n, n + 2, n + 3], triMaterial: [...Array.from(s.triMaterial), 1, 1]});
  assert.deepEqual([n - 4, n - 1, n, n + 1].map(v => shift.get(v)?.map(x => +x.toFixed(3))), Array(4).fill([0, 0, 0.03]));
  assert.equal(shift.get(n + 2), undefined, 'the back stays in the wall');
});

test('a part that already stands clear, or has something solid close in front, does not move', () => {
  assert.deepEqual(moves(...wall, {mat: 2, at: [1.05, 1, 3.05, 3], z: 0.05}), []);
  assert.deepEqual(moves(...wall, {mat: 2, at: [1.05, 1, 3.05, 3], z: -0.01}), []);
});

test('a front at a held place stays, and one further off still moves', () => {
  const s = soupOf(...wall, {mat: 2, at: [1.05, 1, 3.05, 3], z: 0.01}, {mat: 2, at: [6.05, 1, 8.05, 3], z: 0.01});
  assert.equal(spreadSheets(s).distances.length, 2);
  assert.equal(spreadSheets(s, {hold: [{at: [2, 2, 0], reach: 0.4}]}).distances.length, 1);
});

test('a letter a rounding step in front of its board stays, also where its patch is the larger one', () => {
  // The board's piece is smaller than the letter, so on one plane it would win; the letter's mean height decides instead.
  const s = soupOf({mat: 0, at: [1.2, 1.2, 1.8, 2.8], z: 0}, {mat: 1, at: [1, 1, 2, 3], z: 0.0015}), flat = soupOf({mat: 0, at: [1.2, 1.2, 1.8, 2.8], z: 0}, {mat: 1, at: [1, 1, 2, 3], z: 0});
  near(areas(s, resolveFaces(s))[1], 2, 1e-6);
  assert.ok(areas(flat, resolveFaces(flat))[1] < 1.2, 'on one plane the smaller patch wins');
});

test('the end of a roof slab in the plane of a wall gives way to the wall, though it is the smaller face', () => {
  const s = soupOf({mat: 0, at: [0, 0, 10, 8], z: 0}, {mat: 1, at: [0, 5, 10, 8], z: 0}) as ResolverSoup & {positions: number[]; indices: number[]; triMaterial: number[]}, b = s.positions.length / 3;
  s.positions.push(0, 8, 0, 10, 8, 0, 10, 9, -10, 0, 9, -10); // the roof itself: most of its material lies flat
  s.indices.push(b, b + 1, b + 2, b, b + 2, b + 3); s.triMaterial.push(1, 1);
  const r = resolveFaces(s), left = remaining(s, r);
  assert.ok(covers(left[0], 5, 6.5), 'the wall is whole');
  assert.ok(!covers(left[1].filter(t => t.every(p => Math.abs(p[2]) < 1e-6)), 5, 6.5), 'no roof slate shows on it');
});
