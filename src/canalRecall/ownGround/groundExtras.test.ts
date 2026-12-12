import { test } from 'node:test';
import assert from 'node:assert/strict';
import { buildGroundExtras, groundExtrasEnabled, isSite, motorEntrySigns, pitchCover, plazaWallKind, soccerLines, type GroundExtrasCell } from './groundExtras.ts';
import { encodeLine } from './parks.ts';

test('pitchCover: the surface tag first, then the sport; hard courts and sand stay with the survey', () => {
  assert.deepEqual(pitchCover({ leisure: 'pitch', surface: 'artificial_turf', sport: 'soccer' }), { k: 'turf', src: 'surface' });
  assert.deepEqual(pitchCover({ leisure: 'pitch', surface: 'clay', sport: 'tennis' }), { k: 'clay', src: 'surface' });
  assert.deepEqual(pitchCover({ leisure: 'pitch', sport: 'soccer' }), { k: 'turf', src: 'sport' });
  assert.deepEqual(pitchCover({ leisure: 'pitch', sport: 'field_hockey;soccer' }), { k: 'turf', src: 'sport' });
  assert.deepEqual(pitchCover({ leisure: 'pitch', sport: 'tennis' }), { k: 'clay', src: 'sport' });
  assert.equal(pitchCover({ leisure: 'pitch', surface: 'asphalt', sport: 'soccer' }), null);
  assert.equal(pitchCover({ leisure: 'pitch', surface: 'sand', sport: 'beachvolleyball' }), null);
  assert.equal(pitchCover({ leisure: 'pitch', sport: 'basketball' }), null);
  assert.equal(pitchCover({ leisure: 'park' }), null);
  assert.deepEqual(pitchCover({ leisure: 'track', area: 'yes' }), { k: 'clay', src: 'sport' });
});

test('sites and plaza walls', () => {
  assert.equal(isSite({ landuse: 'construction' }), true);
  assert.equal(isSite({ landuse: 'brownfield' }), true);
  assert.equal(isSite({ landuse: 'residential' }), false);
  assert.equal(plazaWallKind('muur'), 'wall');
  assert.equal(plazaWallKind('hek'), 'fence');
  assert.equal(plazaWallKind('kademuur'), null);
});

test('soccerLines: touch lines 1 m in, halfway line across the long axis, circle and two boxes', () => {
  const lines = soccerLines([[0, 0], [0, 60], [100, 60], [100, 0]]);
  assert.equal(lines.length, 5);
  const [outline, halfway] = lines;
  assert.ok(outline.every(([x, y]) => [1, 99].includes(Math.round(x)) || [1, 59].includes(Math.round(y))));
  assert.ok(outline.every(([x, y]) => x > 0.99 && x < 99.01 && y > 0.99 && y < 59.01));
  // The long side runs along x here, so the halfway line is at x = 50.
  assert.ok(halfway.every(p => Math.abs(p[0] - 50) < 1e-9));
  assert.deepEqual(soccerLines([[0, 0], [1, 1]]), []);
});

test('buildGroundExtras: fills in their layers, lines in paint, walls and fences only near (LOD 0)', () => {
  const sq = (x: number, y: number, w: number, h: number) => encodeLine([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]);
  const cell: GroundExtrasCell = {
    version: 1, key: '0_0',
    areas: [{ id: 'w1', k: 'turf', r: [sq(0, 0, 100, 60)], m: 1 }, { id: 'w2', k: 'clay', r: [sq(200, 0, 36, 18)] }, { id: 'w3', k: 'site', r: [sq(300, 0, 50, 50)] }],
    lines: [{ k: 'wall', g: encodeLine([[0, 100], [20, 100]]), id: 'b1' }, { k: 'site', g: encodeLine([[300, 0], [350, 0]]), id: 'w3' }, { k: 'wall', g: sq(0, 120, 10, 0.4), id: 'b2' }],
  };
  const near = buildGroundExtras(cell, () => 0, 0);
  assert.deepEqual(Object.keys(near.layers).sort(), ['clay', 'furniture', 'paint', 'turf']);
  assert.equal(near.stats.turf, 1); assert.equal(near.stats.clay, 1); assert.equal(near.stats.marked, 1); assert.equal(near.stats.walls, 2);
  assert.ok(near.stats.fenceM > 49);
  const far = buildGroundExtras(cell, () => 0, 1);
  assert.deepEqual(Object.keys(far.layers).sort(), ['clay', 'turf']);
});

test('the flag', () => {
  assert.equal(groundExtrasEnabled(''), true);
  assert.equal(groundExtrasEnabled('?groundExtras=0'), false);
  assert.equal(groundExtrasEnabled('?a=1&groundExtras=off'), false);
  assert.equal(groundExtrasEnabled('', false), false);
});

test('motorEntrySigns: a sign where a motor-only way leaves a rideable road, on its right, facing back; none at the exit', () => {
  const ways: { id: number; tags: Record<string, string>; points: [number, number][]; half: number }[] = [
    { id: 1, tags: { highway: 'secondary' }, points: [[0, 0], [50, 0], [80, 0], [100, 0]] as [number, number][], half: 5 },
    // An on-ramp leaving the road east at (50, 0), oneway north.
    { id: 2, tags: { highway: 'motorway_link' }, points: [[50, 0], [50, 40]] as [number, number][], half: 4 },
    // An off-ramp ending on the road: no sign.
    { id: 3, tags: { highway: 'motorway_link' }, points: [[80, 40], [80, 0]] as [number, number][], half: 4 },
    // A two-way trunk from the road: one G3 at its road end.
    { id: 4, tags: { highway: 'trunk', oneway: 'no' }, points: [[0, 0], [0, -50]] as [number, number][], half: 6 },
  ];
  const signs = motorEntrySigns(ways, new Set([1, 2, 3, 4]));
  assert.equal(signs.length, 2);
  const g1 = signs.find(s => s.k === 'G1')!;
  // 6 m up the ramp, right of a northbound ramp is east: x = 50 + 4 + 1.2.
  assert.ok(Math.abs(g1.p[0] - 55.2) < 1e-6 && Math.abs(g1.p[1] - 6) < 1e-6);
  assert.ok(Math.abs(g1.a - -Math.PI / 2) < 1e-9);
  assert.equal(signs.filter(s => s.k === 'G3').length, 1);
  assert.equal(motorEntrySigns(ways, new Set([1])).length, 0);
});
