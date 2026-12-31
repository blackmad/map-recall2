// The end walls of generated post-war rows and flats (postwarKit/endWalls.ts), `?postwarEnds=0` off.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { endLook, endWallEdges, formatReadEnd, inLights, openingsOnRun, parseReadEnd, postwarEndsOn, type EndEdge } from './endWalls.ts';
import { buildFeatureChunk, ORIGIN } from '../threeBuildingFeatures.ts';
import { endWallProbe, layoutProbe } from '../threeBuildingMesh.ts';

test('the flag reads the page query and is on by default', () => {
  assert.equal(postwarEndsOn('?postwarEnds=0'), false);
  assert.equal(postwarEndsOn(''), true);
});

type Reading = { stratum: string; columns?: number; storeys?: number };
test('the drawn shares are the read ones', () => {
  const { walls } = JSON.parse(fs.readFileSync(new URL('../../../scripts/postwar-fronts/end-walls.json', import.meta.url), 'utf8')) as { walls: Reading[] };
  for (const [stratum, storeys] of [['row', 2], ['flat', 4]] as const) {
    const read = walls.filter(w => w.stratum.startsWith(stratum) && w.columns !== undefined), n = 4000;
    const drawn = Array.from({ length: n }, (_, i) => endLook(10, storeys, `b${i}`));
    const same = (what: string, r: (w: Reading) => boolean, d: (l: ReturnType<typeof endLook>) => boolean) =>
      assert.ok(Math.abs(read.filter(r).length / read.length - drawn.filter(d).length / n) < 0.03, `${stratum} ${what}`);
    same('blank', w => w.columns === 0, l => !l.at.length);
    same('one window', w => w.columns === 1 && w.storeys === 1, l => !!l.groundOnly);
    same('one column', w => w.columns === 1 && w.storeys !== 1, l => l.at.length === 1 && !l.groundOnly);
  }
});

test('every window stands whole on its wall, and a block repeats its end', () => {
  for (let i = 0; i < 2000; i++) for (const len of [5, 7.3, 11, 16]) {
    const look = endLook(len, 2 + i % 4, `b${i}`);
    for (const at of look.at) assert.ok(at - look.cellM / 2 >= 0 && at + look.cellM / 2 <= len, `${len}: ${JSON.stringify(look)}`);
    if (look.at.length === 2) assert.ok(look.at[1] - look.at[0] >= look.cellM);
    assert.deepEqual(endLook(len, 2 + i % 4, `b${i}`), look);
  }
});

const house = (x0: number, w: number, d = 9): EndEdge[] => [
  { x0, y0: 0, x1: x0 + w, y1: 0, nx: 0, ny: -1, len: w }, { x0: x0 + w, y0: 0, x1: x0 + w, y1: d, nx: 1, ny: 0, len: d },
  { x0: x0 + w, y0: d, x1: x0, y1: d, nx: 0, ny: 1, len: w }, { x0, y0: d, x1: x0, y1: 0, nx: -1, ny: 0, len: d }];
test('an end is the free wall across from a neighbour, with both long walls free', () => {
  const edges = house(0, 6), [, right, back, left] = edges;
  assert.deepEqual([...endWallEdges(edges, e => e === left)], [right], 'the last house of a row');
  assert.equal(endWallEdges(edges, e => e === left || e === right).size, 0, 'a house between two others');
  assert.equal(endWallEdges(edges, () => false).size, 0, 'a house on its own');
  assert.equal(endWallEdges(edges, e => e === left || e === back).size, 0, 'a corner house: the free wall is a second front');
  assert.deepEqual([...endWallEdges(edges, e => e === left, undefined, 0)], [right], 'the ridge runs to it');
  assert.equal(endWallEdges(edges, e => e === left, undefined, 90).size, 0, 'the ridge runs along it');
  assert.equal(endWallEdges(edges, e => e === back, () => false).size, 0, 'a garage against the back');
});

const kx = 111320 * Math.cos(ORIGIN.lat * Math.PI / 180);
const row = (props: Record<string, unknown> = {}) => [0, 6, 12].map((x, i) => ({ type: 'Feature' as const,
  properties: { id: `NL.IMBAG.Pand.036310001200000${i}`, height: 6.5, minHeight: 0, facade: 'modern-0', facadeStyle: 'modern', constructionYear: 1975, wallRun: 'row', ...props },
  geometry: { type: 'Polygon', coordinates: [[[x, 0], [x, 9], [x + 6, 9], [x + 6, 0], [x, 0]].map(([a, b]) => [ORIGIN.lng + a / kx, ORIGIN.lat + b / 110540])] } }));
test('mesh: both ends of a row are drawn as ends, without a door, and the switch restores the old wall', () => {
  // Streets in front of the row and along its right end.
  const streets = new Float32Array([-20, -6, 40, -6, 24, -20, 24, 30]);
  const build = (on: boolean) => {
    (globalThis as { __canalRecallPostwarEnds?: boolean }).__canalRecallPostwarEnds = on;
    const ends: string[] = []; endWallProbe.sink = (id, len) => ends.push(`${id.slice(-1)}:${len.toFixed(0)}`);
    try { const c = buildFeatureChunk(row() as never, 'photo', 'walls', streets); return { ends, n: c.indices.length }; }
    finally { endWallProbe.sink = undefined; layoutProbe.sink = undefined; delete (globalThis as { __canalRecallPostwarEnds?: boolean }).__canalRecallPostwarEnds; }
  };
  assert.deepEqual(build(true).ends, ['0:9', '2:9']);
  assert.deepEqual(build(false).ends, []);
});

test('a read wall: the text goes there and back, and a run going the other way sees it mirrored', () => {
  const text = '116 93.109.14.31 d12.22.0.21', read = parseReadEnd(text)!;
  assert.equal(formatReadEnd(read), text);
  assert.equal(parseReadEnd('116 93.90.14.31'), null);
  assert.equal(openingsOnRun(read, 4, 9, true), 'other', 'a jog beside it');
  const seen = openingsOnRun(read, 11.6, 9, true), back = openingsOnRun(read, 11.6, 9, false);
  assert.ok(seen !== 'other' && back !== 'other');
  assert.ok(Math.abs(seen[0].a0 - 9.3) < 1e-9 && Math.abs(back[0].a1 - 2.3) < 1e-9);
  const low = openingsOnRun(read, 11.6, 1.6, true);
  assert.ok(low !== 'other' && low.every(o => o.headM <= 1.5), 'cut at the roof edge');
});

test('mesh: a read end wall draws its windows where the photo has them, and a wall read blank draws none', () => {
  // The windows' glass on the right end wall (x = 18): the height and the place of every vertex that is no plain corner.
  const at = (readEnd?: string) => {
    const c = buildFeatureChunk(row(readEnd === undefined ? {} : { readEnd }) as never, 'photo', 'walls', new Float32Array([-20, -6, 40, -6, 24, -20, 24, 30])), out = new Set<string>();
    for (let i = 0; i < c.positions.length; i += 3) if (Math.abs(c.positions[i] - 18) < 0.02) out.add(`${c.positions[i + 1].toFixed(1)},${c.positions[i + 2].toFixed(1)}`);
    return out;
  };
  const blank = at('90'), column = at('90 60.75.10.25 60.75.38.53');
  assert.ok(column.size > blank.size + 4, `${blank.size} ${column.size}`);
});

test('a wide home window becomes lights side by side, a door and an ordinary window stay one', () => {
  const lights = inLights({ a0: 1, a1: 5, sillM: 1, headM: 2.4 });
  assert.equal(lights.length, 2);
  assert.ok(lights[0].a0 === 1 && Math.abs(lights[1].a1 - 5) < 1e-9 && lights[0].a1 < lights[1].a0);
  assert.equal(inLights({ a0: 1, a1: 3, sillM: 1, headM: 2.4 }).length, 1);
  assert.equal(inLights({ a0: 1, a1: 6, sillM: 0, headM: 2.2, door: true }).length, 1);
});
