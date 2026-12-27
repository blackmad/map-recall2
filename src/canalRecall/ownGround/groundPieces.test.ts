import assert from 'node:assert/strict';
import test from 'node:test';
import { GROUND_LAYERS, type BuiltCell, type GroundLayer, type PackedMesh } from './groundCell.ts';
import { groundPieces, PIECES_RES_M, sharpCorners, type SurveyPolygon } from './groundPieces.ts';
import { drawnRaster, fillRings, rasterOf, SURVEY_CLASSES, type SurveyRaster } from './groundSurvey.ts';

type P3 = [number, number, number];
const quad = (a: P3, b: P3, c: P3, d: P3): P3[] => [a, b, c, a, c, d];
const flat = (x0: number, y0: number, x1: number, y1: number, z: number) => quad([x0, y0, z], [x1, y0, z], [x1, y1, z], [x0, y1, z]);
/** An upright face along x at `y`, from z0 to z1. */
const wall = (x0: number, x1: number, y: number, z0: number, z1: number) => quad([x0, y, z0], [x1, y, z0], [x1, y, z1], [x0, y, z1]);
const mesh = (points: P3[]): PackedMesh => ({ positions: new Float32Array(points.flat()), normals: new Float32Array(points.length * 3), uvs: new Float32Array(points.length * 2), indices: Uint32Array.from(points, (_, i) => i) });
const box = (x0: number, y0: number, x1: number, y1: number): [number, number][] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

const r = rasterOf([0, 0, 20, 20], PIECES_RES_M), n = r.w * r.h, code = (c: string) => SURVEY_CLASSES.indexOf(c as never);
/** Pavement for y over 10, road below it; `layers` is what is drawn, `deck` a paved deck the survey puts over the ground there. */
function run(layers: Partial<Record<GroundLayer, P3[]>>, roads: SurveyPolygon[] = [], kerbs: [number, number][][] = [], deck?: [number, number][]) {
  const cell = { layers: Object.fromEntries(Object.entries(layers).map(([l, p]) => [l, mesh(p)])) as BuiltCell['layers'], mask: null };
  const cls = new Uint8Array(n);
  fillRings(r, [box(0, 0, 20, 10)], k => { cls[k] = code('road'); });
  fillRings(r, [box(0, 10, 20, 20)], k => { cls[k] = code('footway'); });
  const stack = new Uint8Array(n);
  for (const p of roads) if (p.c === 'cycle' && p.h === 0) fillRings(r, p.rings, k => { cls[k] = code('cycle'); });
  if (deck) fillRings(r, [deck], k => { cls[k] = code('footway'); stack[k] = 1; });
  const s: SurveyRaster = { cls, stack, other: new Uint8Array(n), raw: new Uint8Array(n), soft: new Uint8Array(n) }, d = drawnRaster(cell, r);
  const drawn = Uint8Array.from(d.layer, l => (l === 255 ? 0 : code({ asphalt: 'road', paving: 'footway', cycle: 'cycle', land: 'none' }[(Object.keys(layers) as GroundLayer[]).find(x => LAYER_ID[x] === l)! as 'asphalt'] ?? 'none')));
  return groundPieces(cell, r, s, d, drawn, Uint8Array.from(cls, (c, k) => (c !== drawn[k] ? 1 : 0)), roads, kerbs, () => 0, new Uint8Array(n));
}
const LAYER_ID = Object.fromEntries(GROUND_LAYERS.map((l, i) => [l, i])) as Record<GroundLayer, number>;
const kinds = (ps: ReturnType<typeof run>) => ps.map(p => p.kind).sort();
const street = { asphalt: flat(0, 0, 20, 10, 0), paving: flat(0, 10, 20, 20, 0.12) };

test('a pavement with its kerb face is whole; without it the sky shows', () => {
  assert.deepEqual(kinds(run({ ...street, kerb: wall(0, 20, 10, -0.02, 0.12) })), []);
  const [gap, ...rest] = run(street);
  assert.equal(rest.length, 0);
  assert.equal(gap.kind, 'gap');
  assert.match(gap.what, /^sky, paving/);
  assert.ok(gap.size > 14 && gap.size < 20, `${gap.size}`);
});

test('land running on under the pavement closes the sky, not the slit', () => {
  const [gap] = run({ ...street, land: flat(0, 0, 20, 20, -0.05) });
  assert.equal(gap.kind, 'gap');
  assert.equal(gap.what, 'paving');
});

test('a face that stops short of the road hangs', () => {
  assert.deepEqual(kinds(run({ ...street, kerb: wall(0, 20, 10, 0.07, 0.12) })), ['hanging']);
});

test('a slope is no step', () => {
  assert.deepEqual(kinds(run({ asphalt: flat(0, 0, 20, 10, 0), paving: quad([0, 10, 0], [20, 10, 0], [20, 20, 4], [0, 20, 4]) })), []);
});

test('land through the road is a shard, and nothing at all is a hole', () => {
  const kerb = wall(0, 20, 10, -0.02, 0.12);
  assert.deepEqual(kinds(run({ ...street, kerb, land: flat(4, 4, 6, 6, 0.03) })), ['shard']);
  const holed = [...flat(0, 0, 20, 4, 0), ...flat(0, 6, 20, 10, 0), ...flat(0, 4, 4, 6, 0), ...flat(6, 4, 20, 6, 0)];
  assert.ok(kinds(run({ ...street, asphalt: holed, kerb })).includes('hole'));
});

test('paving of a deck drawn on the street under it is raised; a kerb on a verge counts by the metre', () => {
  const kerb = wall(0, 20, 10, -0.02, 0.12);
  const roads: SurveyPolygon[] = [{ c: 'carriage', h: 0, rings: [box(0, 0, 20, 10)] }, { c: 'verge', h: 0, rings: [box(0, 10, 20, 20)] }, { c: 'square', h: 1, rings: [box(5, 0, 9, 10)] }];
  assert.deepEqual(kinds(run({ ...street, kerb }, roads, [[[2, 10], [12, 10]]])), ['verge']);
  const ps = run({ asphalt: [...flat(0, 0, 5, 10, 0), ...flat(9, 0, 20, 10, 0)], paving: [...street.paving, ...flat(5, 0, 9, 10, 0)], kerb }, roads, [[[2, 10], [12, 10]]]);
  assert.ok(ps.some(p => p.kind === 'raised' && Math.abs(p.size - 40) < 2));
  assert.equal(ps.find(p => p.kind === 'verge')?.size, 10);
});

test('red on its own path under a bridge\'s thin edge is let off; red anywhere else, through a deck or up on one, is a loose piece', () => {
  const kerb = wall(0, 20, 10, -0.02, 0.12), edge = box(4, 4, 8, 4.75), path: SurveyPolygon = { c: 'cycle', h: 0, rings: [box(4, 2, 8, 7)] };
  const reds = (red: P3[], roads: SurveyPolygon[], deck?: [number, number][]) => run({ ...street, kerb, cycle: red }, roads, [], deck).filter(p => p.kind === 'red').map(p => p.size);
  const whole = flat(4, 2, 8, 7, 0.01), strip = flat(4, 4, 8, 4.75, 0.01);
  assert.deepEqual(reds(whole, [path], edge), [], 'the path runs on under an edge nobody drew');
  assert.deepEqual(reds(strip, [path], edge), [3], 'a sliver that shows through the deck, with no red beside it');
  assert.deepEqual(reds([...flat(4, 2, 8, 4, 0.01), ...flat(6, 4, 7, 7, 0.01)], [path], box(4, 4, 8, 7)), [3], 'a gap between two halves of a deck, red at its end only');
  assert.deepEqual(reds(flat(4, 2, 6, 7, 0.01), [path], box(4, 4, 8, 5.5)), [3], 'a wide piece of deck is missing, not its edge');
  assert.deepEqual(reds(strip, [], edge), [3], 'no cycle path under the strip');
  assert.deepEqual(reds(strip, [{ ...path, h: 1 }], edge), [3], 'the path is up on a deck too');
  assert.deepEqual(reds([...flat(4, 2, 8, 4, 0.01), ...flat(4, 4, 8, 4.75, 4), ...flat(4, 4.75, 8, 7, 0.01)], [path], edge), [3], 'red drawn on the deck itself');
});

test('only sharp corners with two long sides that stick outward', () => {
  assert.equal(sharpCorners(box(0, 0, 5, 5)).length, 0);
  const spike: [number, number][] = [[0, 0], [10, 0], [10, 5], [5, 1.5], [0, 5]];
  assert.deepEqual(sharpCorners(spike).map(c => Math.round(c.deg)), [55, 55]);
  assert.deepEqual(sharpCorners([...spike].reverse()).map(c => Math.round(c.deg)), [55, 55], 'the ring may run either way');
});
