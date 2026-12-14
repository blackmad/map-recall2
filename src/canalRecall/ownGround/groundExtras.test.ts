import { test } from 'node:test';
import assert from 'node:assert/strict';
import { BARRIER_MIN_RUN_M, buildGroundExtras, clipBarrierPolyline, groundExtrasEnabled, isSite, motorEntrySigns, pitchCover, plazaWallKind, soccerLines, wayBarrierBlocker, type GroundExtrasCell } from './groundExtras.ts';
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

test('clipBarrierPolyline & wayBarrierBlocker: clips walls/fences across roads, cycleways, and underpasses and drops stray stubs (2c3f31b0, 27ae009e, 60747a9a, de53a6b2, fd8f72bb)', () => {
  // A 20 m wall running west-to-east across a 4 m wide north-south cycleway at x = 10.
  const blocked = wayBarrierBlocker([
    { points: [[10, -20], [10, 20]], halfWidth: 2, tags: { highway: 'cycleway' } },
    // An overhead bridge does not block a ground-level wall.
    { points: [[30, -20], [30, 20]], halfWidth: 4, tags: { highway: 'primary', bridge: 'yes' } },
  ]);
  assert.equal(blocked(10, 0), true);
  assert.equal(blocked(30, 0), false);

  const runs = clipBarrierPolyline([[0, 0], [20, 0]], blocked);
  assert.equal(runs.length, 2, 'wall split into two clear halves around the cycleway');
  assert.ok(runs[0].every(([x]) => x <= 8.01), `left half stops before cycleway (${JSON.stringify(runs[0])})`);
  assert.ok(runs[1].every(([x]) => x >= 11.99), `right half resumes after cycleway (${JSON.stringify(runs[1])})`);

  // A short stray fence sitting mostly on a square/sidewalk leaves only a < 1 m stub and is suppressed.
  const stub = clipBarrierPolyline([[0, 0], [6, 0]], (x) => x >= 0.4);
  assert.equal(stub.length, 0, `stub shorter than ${BARRIER_MIN_RUN_M} m dropped`);

  // buildGroundExtras with clip: suppresses a wall inside a road/underpass, keeps a clear wall.
  const sq = (x: number, y: number, w: number, h: number) => encodeLine([[x, y], [x + w, y], [x + w, y + h], [x, y + h], [x, y]]);
  const cell: GroundExtrasCell = {
    version: 1, key: '0_0', areas: [],
    lines: [
      { k: 'wall', g: encodeLine([[8, 0], [12, 0]]), id: 'on-cycleway' },
      { k: 'fence', g: encodeLine([[9, 2], [11, 2]]), id: 'stray-gate' },
      { k: 'wall', g: encodeLine([[25, 0], [35, 0]]), id: 'clear-seat-wall' },
      { k: 'wall', g: sq(8.5, 5, 3, 0.4), id: 'blocked-thin-ring' },
    ],
  };
  const clipped = buildGroundExtras(cell, () => 0, 0, undefined, { blocked: (x, y) => blocked(x, y) });
  assert.equal(clipped.stats.walls, 1, 'only the clear seat wall survives');
  assert.ok(clipped.stats.wallM > 9.9 && clipped.stats.wallM < 10.1, `clear wall length preserved (${clipped.stats.wallM})`);
  assert.equal(clipped.stats.fenceM, 0, 'stray gate on cycleway dropped');
});
