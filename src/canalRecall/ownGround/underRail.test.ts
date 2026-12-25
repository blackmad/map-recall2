// The street under a rail bridge (underRail.ts; David on the Westerdokskade, 2026-12-18: an opaque wall he could ride through).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { fromLocal, toLocal } from './groundStore.js';
import { beforeWalls, fillOnFloor, floorsOffRecords, joinFloorEnds, planUnderRailRuns, underRailRelief, underRailWalls, WALL_DEPTH_M, WALL_PAD_M, type UnderRailFloor } from './underRail.js';
import FLOORS from './underRailFloors.json' with { type: 'json' };
import BACK from './underRailBack.json' with { type: 'json' };

const base: [number, number] = [4.89, 52.38], far: [number, number] = [4.8906, 52.38];
const floor: UnderRailFloor = { id: 't', pts: [base, far], nap: [1, 1], half: 2, l: [8, 8], r: [4.5, 4.5] };

test('a floor lowers the hump over its street, to each side as far as it reaches, and nothing else', () => {
  const [x0, y0] = toLocal(...base), [x1] = toLocal(...far), xm = (x0 + x1) / 2;
  const hump = () => 3, z = underRailRelief(hump, 0, [floor]);
  assert.equal(z(xm, y0), 1);
  // Local y grows either north or south: the left of an eastward line is the positive side.
  assert.ok(Math.abs(z(xm, y0 + 7.5) - 1) < 1e-9); assert.equal(z(xm, y0 + 10.5), 3);
  assert.ok(z(xm, y0 - 5.5) > 1.2); assert.equal(z(xm, y0 - 7), 3);
  assert.equal(z(x0 - 3, y0), 3, 'past its end the relief is untouched');
  assert.equal(underRailRelief(() => 0.5, 0, [floor])(xm, y0), 0.5, 'never raised');
});

test('the Westerdokskade cycle path and service road have a floor, at street level from end to end', () => {
  const at = (FLOORS as unknown as UnderRailFloor[]).filter(f => f.pts.some(p => Math.abs(p[0] - 4.8906) < 2e-4 && Math.abs(p[1] - 52.38248) < 1e-4));
  assert.ok(at.length >= 2);
  for (const f of at) { assert.ok(Math.max(...f.nap) < 1.2, `${f.id} ${Math.max(...f.nap)} m NAP`); assert.equal(f.l.length, f.pts.length); assert.equal(f.r.length, f.pts.length); }
});

test('a floor stands down near a drawn crossing record\'s zone, whose own street level counts there', () => {
  const [x, y] = toLocal(...base), square = (dx: number): [number, number][] => [[x + dx, y - 5], [x + dx + 10, y - 5], [x + dx + 10, y + 5], [x + dx, y + 5]];
  assert.equal(floorsOffRecords([square(-5)], [floor]).length, 0, 'its start lies in the zone');
  assert.equal(floorsOffRecords([square(-18)], [floor]).length, 0, '8 m off');
  assert.equal(floorsOffRecords([square(-40)], [floor]).length, 1, '30 m off');
  assert.equal(floorsOffRecords([square(-5)], [floor], [square(0)]).length, 1, 'kept for a record left as the default draws it');
});

test('beforeWalls: between the street and its wall, not behind it, past its end or across the street', () => {
  const at = (x: number, y: number) => fromLocal(x, y) as [number, number], f = { id: 'w1@0,0', pano: 'p', pts: [at(0, 0), at(20, 0)], nap: [0, 0], half: 1.5, l: [6, 6], r: [4, 4], walls: [{ pts: [at(0, 3), at(20, 3)], lo: [0, 0], hi: [4, 4] }] } as unknown as UnderRailFloor, t = beforeWalls([f]);
  assert.deepEqual([t(10, 2), t(10, 4), t(25, 2), t(10, -2)], [true, false, false, false]);
});

test('a wall has no sawtooth top: from its highest point on either side it only goes down (stage-under-rail-walls.ts)', () => {
  // The Westerdokskade's bank climbs and w700438205's is a low slope: both as their photos show them, point by point.
  for (const f of FLOORS as unknown as UnderRailFloor[]) if (!/^w(738234410|700438205)@/.test(f.id)) for (const w of f.walls ?? []) {
    const top = w.hi.indexOf(Math.max(...w.hi));
    w.hi.forEach((h, i) => assert.ok(i === 0 || (i <= top ? h >= w.hi[i - 1] : h <= w.hi[i - 1]), `${f.id}: ${w.hi.join(' ')}`));
  }
});

test('no generated wall outside the streets whose panorama shows one', () => {
  const list = FLOORS as unknown as UnderRailFloor[], 
    // Each street with the photo its wall was seen in (stage-under-rail.ts PANORAMA).
    seen = new Map([[738234410, 'Track14_Sphere_00114'], [388105845, 'Track14_Sphere_00114'], [1413821200, 'TMX7316010203-000834_pano_0000_002816'], [37746966, 'TMX7315120208-000110_pano_0000_002906'], [35582942, 'TMX7316010203-002918_pano_0000_000110'], [1014938186, 'b_20241121_1354_Track01_Sphere_00269'], [1284599850, 'TMX7316010203-002473_pano_0005_001110'], [66188104, 'TMX7316010203-002473_pano_0005_001110'],
      // Outside the ring (2026-12-19).
      [1066645308, 'recording_2024-10-24_07-57-43_01983'], [1482305034, 'recording_2024-10-24_07-57-43_01996'], [609828090, 'recording_2025-06-16_08-26-12_00083'], [7051327, 'recording_2024-10-24_07-57-43_01994'], [700438205, 'TMX7316010203-002608_pano_0000_000633']]), named = [...seen.keys()];
  for (const f of list) {
    const way = Number(/^w(\d+)@/.exec(f.id)![1]);
    if (f.pano || f.walls) { assert.ok(named.includes(way), `${f.id} has a wall or a panorama but is not on the list`); assert.equal(f.pano, seen.get(way)); }
    else assert.ok(f.bl?.length === f.pts.length && f.br?.length === f.pts.length, `${f.id} has no bank`);
    assert.ok(!(f.id in BACK), `${f.id} is drawn as today`);
  }
  assert.ok(underRailWalls(() => true, 0).indices.length > 0, 'the Westerdokskade keeps its wall');
  assert.equal(underRailWalls(() => true, 0, list.filter(f => !named.some(w => f.id.startsWith(`w${w}@`)))).indices.length, 0);
  assert.equal(underRailWalls(() => true, 0, [{ ...floor, walls: [{ pts: [base, far], lo: [0, 0], hi: [2, 2] }] }]).indices.length, 0, 'a wall without a panorama is not drawn');
});

test('a floor with its own banks runs out sideways and past its ends without a cliff', () => {
  const [x0, y0] = toLocal(...base), [x1] = toLocal(...far), f: UnderRailFloor = { ...floor, bl: [5, 5], br: [5, 5] }, z = underRailRelief(() => 3, 0, [f]);
  for (let x = x0 - 12; x <= x1 + 12; x += 0.5) for (let y = y0 - 16; y <= y0 + 16; y += 0.5) { assert.ok(Math.abs(z(x + 0.5, y) - z(x, y)) < 0.45 && Math.abs(z(x, y + 0.5) - z(x, y)) < 0.45, `step at ${x - x0},${y - y0}`); }
  assert.equal(z(x0 - 6, y0), 3); assert.equal(z((x0 + x1) / 2, y0), 1);
});

test('a dip\'s fill planned on the embankment goes where the street under it was lowered (Muiderpoort); one on the street itself stays', () => {
  const lowered = (x: number) => x > 10; // the floor took the relief from 4.9 to -1 past x = 10
  const relief = (x: number) => (lowered(x) ? -1 : 4.9), drop = (x: number) => (lowered(x) ? 5.9 : 0);
  assert.equal(fillOnFloor({ pts: [[5, 0], [15, 0]], z: [4.9, 4.9], depth: 0.43 }, relief, drop), true);
  assert.equal(fillOnFloor({ pts: [[2, 0], [8, 0]], z: [4.9, 4.9], depth: 0.43 }, relief, drop), false, 'not over a floor');
  assert.equal(fillOnFloor({ pts: [[12, 0], [18, 0]], z: [-0.7, -0.7], depth: 0.33 }, relief, drop), false, 'a dip in the lowered street itself');
});

test('a dip fill whose endpoint stood on the removed embankment hump is dropped (w739107380, w161975536)', () => {
  // w739107380: endpoint i=0 had AHN +0.09 (embankment hump), lowered by 0.48 m to -0.39, leaving a 0.48 m shelf (> depth 0.454).
  assert.equal(
    fillOnFloor(
      { pts: [[0, 0], [10, 0]], z: [0.09, -0.04], depth: 0.454 },
      (x) => (x < 5 ? -0.39 : -0.04),
      (x) => (x < 5 ? 0.48 : 0),
    ),
    true,
    'w739107380 floor-end fill dropped',
  );
  // w161975536: endpoint i=0 had AHN -0.61 (embankment hump), lowered by 0.39 m to -1.00, leaving a 0.39 m shelf (> depth 0.332).
  assert.equal(
    fillOnFloor(
      { pts: [[0, 0], [10, 0]], z: [-0.61, -0.84], depth: 0.332 },
      (x) => (x < 5 ? -1.0 : -0.84),
      (x) => (x < 5 ? 0.39 : 0),
    ),
    true,
    'w161975536 floor-end fill dropped',
  );
});

test('planUnderRailRuns follows a wide hump flank past 15 m and merges parallel bridges over an unbroken hump', () => {
  // Wide flank extending 24 m past the rail bridge (Dijksgracht w1178529647/w328849644, RAI w183558810).
  const wideZ = Array.from({ length: 80 }, (_, i) => (i < 15 ? 1 : i <= 35 ? 1 + (i - 15) * 0.25 : i <= 45 ? 6 : i <= 65 ? 6 - (i - 45) * 0.25 : 1));
  const wideUnder = Array.from({ length: 80 }, (_, i) => i >= 38 && i <= 42);
  assert.deepEqual(planUnderRailRuns(wideZ, wideUnder), [[15, 65]]);

  // Two parallel bridges 16 m apart whose gap stays at +5.2 m (Frans de Wollantstraat w738245705).
  const twinZ = Array.from({ length: 90 }, (_, i) => (i < 15 ? 1.2 : i <= 25 ? 1.2 + (i - 15) * 0.4 : i <= 55 ? 5.2 : i < 65 ? 5.2 - (i - 55) * 0.4 : 1.2));
  const twinUnder = Array.from({ length: 90 }, (_, i) => (i >= 20 && i <= 30) || (i >= 46 && i <= 56));
  assert.deepEqual(planUnderRailRuns(twinZ, twinUnder), [[15, 65]]);
});

test('Dijksgracht (w1178529647, w328849644, w738245705) and RAI footway (w183558810) floors stay at street level end to end', () => {
  const list = FLOORS as unknown as UnderRailFloor[];
  for (const [way, maxNap] of [[1178529647, 1.6], [328849644, 1.6], [738245705, 1.6], [183558810, 0.8]] as const) {
    const matching = list.filter(f => f.id.startsWith(`w${way}@`));
    assert.ok(matching.length >= 1, `expected laid floor for w${way}`);
    for (const f of matching) assert.ok(Math.max(...f.nap) <= maxNap, `${f.id} peaks at ${Math.max(...f.nap)} m NAP`);
  }
});

test('Duivendrecht (w181251825, w186822109) and Amstel Julianapassage (w422954807) floors stay at street/concourse level end to end', () => {
  const list = FLOORS as unknown as UnderRailFloor[];
  for (const [way, maxNap] of [[181251825, -0.9], [186822109, 0.0], [422954807, 2.45]] as const) {
    const matching = list.filter(f => f.id.startsWith(`w${way}@`));
    assert.ok(matching.length >= 1, `expected laid floor for w${way}`);
    for (const f of matching) assert.ok(Math.max(...f.nap) <= maxNap, `${f.id} peaks at ${Math.max(...f.nap)} m NAP`);
  }
});

test('underRailWalls builds a solid retaining wall (top cap, closed end returns, buried foot) and w37746966 keeps no 3 m trench', () => {
  const at = (x: number, y: number) => fromLocal(x, y) as [number, number];
  const f: UnderRailFloor = {
    id: 'w999@0,0',
    pano: 'test-pano',
    pts: [at(0, 0), at(20, 0)],
    nap: [0, 0],
    half: 2,
    l: [5.5, 5.5],
    r: [4.5, 4.5],
    walls: [{ pts: [at(0, 3.5), at(20, 3.5)], lo: [0, 0], hi: [4, 4] }],
  };
  const m = underRailWalls(() => true, 0, [f]);
  // Check top cap (upward normal nz > 0.9), front face (towards street, ny < -0.9), and closed end returns (nx < -0.9 and nx > 0.9).
  let up = 0, front = 0, nearEnd = 0, farEnd = 0, minZ = Infinity, maxY = -Infinity;
  for (let i = 0; i < m.positions.length; i += 3) {
    minZ = Math.min(minZ, m.positions[i + 2]);
    maxY = Math.max(maxY, m.positions[i + 1]);
  }
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [m.indices[t] * 3, m.indices[t + 1] * 3, m.indices[t + 2] * 3], P = m.positions;
    const e1 = [P[b] - P[a], P[b + 1] - P[a + 1], P[b + 2] - P[a + 2]];
    const e2 = [P[c] - P[a], P[c + 1] - P[a + 1], P[c + 2] - P[a + 2]];
    const nx = e1[1] * e2[2] - e1[2] * e2[1], ny = e1[2] * e2[0] - e1[0] * e2[2], nz = e1[0] * e2[1] - e1[1] * e2[0];
    const l = Math.hypot(nx, ny, nz) || 1;
    if (nz / l > 0.9) up++;
    if (ny / l < -0.9) front++;
    if (nx / l < -0.9) nearEnd++;
    if (nx / l > 0.9) farEnd++;
  }
  assert.ok(up >= 2, 'top coping cap faces upward');
  assert.ok(front >= 4, 'front face faces street');
  assert.ok(nearEnd >= 4 && farEnd >= 4, 'both ends have closed return walls into the bank');
  assert.ok(maxY >= 3.5 + WALL_DEPTH_M - 0.05, 'wall extends WALL_DEPTH_M back into the embankment');
  assert.ok(minZ <= -0.75, 'wall foot is buried cleanly below street level');

  const w377 = (FLOORS as unknown as UnderRailFloor[]).find(x => x.id.startsWith('w37746966@'));
  assert.ok(w377, 'w37746966 floor exists');
  assert.ok(Math.max(...w377.r) <= w377.half + WALL_PAD_M + 2.05, `w37746966 right reach ${Math.max(...w377.r)} stays within wall depth`);
});

test('Underpasses part 3 floors (w737950168, w404740726, w392182805, w1066645308) stay at street/footway level end to end', () => {
  const list = FLOORS as unknown as UnderRailFloor[];
  for (const [id, maxNap] of [
    ['w737950168@4.9335,52.3708', 1.5],
    ['w404740726@4.8737,52.4218', -0.6],
    ['w392182805@4.9739,52.3435', 0.45],
    ['w1066645308@4.9481,52.3108', -2.5],
  ] as const) {
    const f = list.find(x => x.id === id);
    assert.ok(f, `expected floor ${id}`);
    assert.ok(Math.max(...f.nap) <= maxNap, `${id} peaks at ${Math.max(...f.nap)} m NAP (> ${maxNap})`);
  }
});

test('a floor without bl/br smoothly ramps out past its ends over FLOOR_BLEND_M instead of forming a vertical cliff (w37746966)', () => {
  const [x0, y0] = toLocal(...base), [x1] = toLocal(...far);
  const z = underRailRelief(() => 3, 0, [floor]);
  // Stepping 1 cm past either end must stay continuous (no 2 m cliff).
  assert.ok(Math.abs(z(x0 - 0.01, y0) - z(x0, y0)) < 0.05, `cliff at start: ${z(x0 - 0.01, y0)} vs ${z(x0, y0)}`);
  assert.ok(Math.abs(z(x1 + 0.01, y0) - z(x1, y0)) < 0.05, `cliff at end: ${z(x1 + 0.01, y0)} vs ${z(x1, y0)}`);
  // Mid-blend (1 m past end, FLOOR_BLEND_M = 2) is halfway between floor (1) and relief (3).
  assert.ok(Math.abs(z(x0 - 1, y0) - 2) < 0.05, `mid-blend at x0-1: ${z(x0 - 1, y0)}`);
  // Beyond FLOOR_BLEND_M, relief is untouched.
  assert.equal(z(x0 - 3, y0), 3);
  assert.equal(z(x1 + 3, y0), 3);
});

test('a floor that ends on another floor of its street ends at that floor\'s level', () => {
  const mid: [number, number] = [4.8903, 52.38];
  const low: UnderRailFloor = { ...floor, id: 'w1@a', nap: [1, 0] }, high: UnderRailFloor = { ...floor, id: 'w1@b', pts: [[4.8897, 52.38], mid], nap: [1, 2], walls: [{ pts: [[4.8897, 52.38], mid], lo: [1, 2], hi: [5, 5] }] };
  const [a, b] = joinFloorEnds([low, high]);
  assert.equal(a, low, 'the lower one stays');
  assert.deepEqual(b.nap, [1, 0.5]);
  assert.deepEqual(b.walls![0].lo, [1, 0.5], 'its wall stands on the lowered ground');
  assert.equal(joinFloorEnds([low, { ...high, id: 'w2@b' }])[1].nap[1], 2, 'another street is left alone');
  const all = FLOORS as unknown as UnderRailFloor[];
  joinFloorEnds(all).forEach((f, i) => assert.equal(f, all[i], `${f.id} ends up the hump`));
});
