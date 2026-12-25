// The homes' street doors beside and in a shopfront (homeDoors.ts; David 2026-12-22 on Wax Bar, Van Baerlestraat).
//   node --import tsx --test src/canalRecall/homeDoors.test.ts
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { doorsInWall, HOME_DOOR, homeDoorHex, homeDoorsEnabled, layHomeDoors, HOME_PORCHES, piecesBeside, placeShopDoor, planHomeDoors, porchForm, sameDoors, type AddressUnit } from './homeDoors.js';
import { retailDoor, retailFrontTris, retailWindowBays, wallDoorTris } from './retailFront.js';
import { RETAIL_TEMPLATES } from './retailTemplates.js';
import { buildFeatureChunk, ORIGIN, type Feature } from './threeBuildingFeatures.js';
import { frontProbe, type FrontProbeRec } from './threeBuildingMesh.js';

const S = 'Ceintuurbaan', home = (nr: number, t?: number, street = S): AddressUnit => ({ street, nr, use: 'woonfunctie', t }), shop = (nr: number, t?: number): AddressUnit => ({ street: S, nr, use: 'winkelfunctie', t });

test('flag: on by default, URL beats env', () => {
  assert.equal(homeDoorsEnabled(null, null), true);
  assert.equal(homeDoorsEnabled('?homeDoors=0', '1'), false);
  assert.equal(homeDoorsEnabled(null, '0'), false);
});

test('one door per house number of the homes on the shop street, none without homes or for a block', () => {
  assert.deepEqual(planHomeDoors([shop(1, 0.5)], S, 6, 0.5), []);
  assert.deepEqual(planHomeDoors([shop(1, 0.5), home(8, 0.5, 'Zijstraat')], S, 6, 0.5), []);
  assert.equal(planHomeDoors([shop(1, 0.5), home(1, 0.5), home(1, 0.5), home(1, 0.5)], S, 6, 0.5).length, 1);
  // SISSY-BOY, Ceintuurbaan 105-107-109, 16.8 m.
  const three = planHomeDoors([home(105, 0.2), home(107, 0.5), home(109, 0.8)], S, 16.8, 0.6);
  assert.equal(three.length, 3);
  assert.ok(three[0].t < 1 / 3 && three[1].t > 1 / 3 && three[1].t < 2 / 3 && three[2].t > 2 / 3);
  assert.deepEqual(planHomeDoors(Array.from({ length: 28 }, (_, i) => home(i)), S, 80, 0.5), []);
  assert.deepEqual(planHomeDoors([shop(1), home(1)], S, 2.4, 0.5), [], 'too short to keep its glass');
});

test('the door goes to the end the homes\' own address points lean to, else away from the shop\'s point', () => {
  assert.ok(planHomeDoors([shop(177, 0.75), home(177, 0.3)], S, 9.2, 0.5)[0].t < 0.2, '4 Cats, Waterlooplein');
  assert.ok(planHomeDoors([shop(227, 0.48), home(229, 0.72)], S, 7.7, 0.78)[0].t > 0.8, 'De Nieuwe Boekhandel');
  assert.ok(planHomeDoors([shop(1, 0.3), home(1, 0.3)], S, 6, 0.3)[0].t > 0.7);
});

test('a front takes the narrow leftover beside it and keeps a wide one', () => {
  const near = layHomeDoors(8, 0.3, 6.2, [{ along: 7.3 }], { fill: true });
  assert.equal(near.s1, 8 - HOME_DOOR.endM);
  assert.equal(near.bays.length, 1);
  assert.ok(near.bays[0].a1 <= near.s1 - HOME_DOOR.postM + 1e-9);
  const far = layHomeDoors(12, 0.3, 6.2, [{ along: 1 }], { fill: true });
  assert.equal(far.s1, 6.2);
  assert.deepEqual(layHomeDoors(8, 0.3, 6.2, [], { fill: true }), { s0: 0.3, s1: 8 - HOME_DOOR.endM, bays: [], wall: [] }, 'a photo shows no door: the shop takes the leftover');
});

test('Wax Bar: number 55\'s door in the front, 57\'s pair in the wall beside it', () => {
  const r = layHomeDoors(12.08, 0.3, 6.3, [{ along: 1.2 }, { along: 7.7, leaves: 2 }], { fill: true });
  assert.equal(r.bays.length, 1); assert.equal(r.wall.length, 1);
  assert.equal(r.wall[0].leaves, 2);
  assert.ok(r.wall[0].a0 > r.s1);
});

test('no door on the corner a front turns, no two doors on each other, glass kept', () => {
  assert.ok(layHomeDoors(8, 0, 7.7, [{ along: 0.8 }], { corner: 'start' }).bays[0].a0 > 6);
  // Two doors read 0.4 m apart stand side by side; those that would have to move over HOME_DOOR.shiftM are dropped.
  const [a, b, ...rest] = layHomeDoors(8, 0.3, 7.7, [{ along: 2 }, { along: 2.4 }, { along: 2.5 }, { along: 2.5 }, { along: 2.5 }]).bays;
  assert.ok(b.a0 >= a.a1 + 2 * HOME_DOOR.postM - 1e-9 && rest.length < 3);
  assert.equal(layHomeDoors(2.5, 0.3, 2.2, [{ along: 1.2 }]).bays.length, 0);
});

test('a front of 4 to 5 m holds two doors: narrower leaves and a pane of a metre', () => {
  // Kerkstraat, Nieuwe Hoogstraat: 4.3 m with a door at each end.
  const r = layHomeDoors(4.3, 0.3, 4, [{ along: 0.7 }, { along: 3.6 }], { fill: true });
  assert.equal(r.bays.length, 2);
  assert.ok(r.bays.every(b => b.a1 - b.a0 >= 0.75) && r.bays[1].a0 - r.bays[0].a1 >= HOME_DOOR.tightGlassM);
  assert.ok(Math.abs(layHomeDoors(6, 0.3, 5.7, [{ along: 0.7 }, { along: 5.3 }]).bays[0].a1 - layHomeDoors(6, 0.3, 5.7, [{ along: 0.7 }, { along: 5.3 }]).bays[0].a0 - HOME_DOOR.bayM) < 1e-9, 'a wider front keeps the usual leaf');
});

test('a row of red-light windows gives way to the homes\' door in the wall beside it', () => {
  const r = layHomeDoors(4.4, 0.7, 4.2, [{ along: 3.8 }], { beside: true });
  assert.equal(r.bays.length, 0); assert.equal(r.wall.length, 1);
  assert.ok(r.wall[0].a0 > r.s1 && r.s1 - r.s0 >= HOME_DOOR.besideM);
  assert.deepEqual(layHomeDoors(4.4, 0.7, 3, [{ along: 3.9 }], { beside: true }).s1, 3, 'a door already clear leaves the row as it is');
});

test('the front draws glass and its own door clear of the homes\' doors, the board over them', () => {
  const s0 = 0.3, s1 = 7.7, homeDoors = layHomeDoors(8, s0, s1, [{ along: 0.9 }, { along: 7 }]).bays, input = { template: 'boutique' as const, seed: 'x', word: 'WAX BAR', homeDoors };
  assert.equal(homeDoors.length, 2);
  const door = retailDoor(input, s0, s1)!;
  for (const h of homeDoors) {
    assert.ok(door.a1 <= h.a0 || door.a0 >= h.a1);
    for (const [a, b] of retailWindowBays(input, s0, s1)) assert.ok(b <= h.a0 + 1e-6 || a >= h.a1 - 1e-6);
  }
  assert.equal(piecesBeside(s0, s1, homeDoors).length, 3);
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 }, tris = retailFrontTris(input, e, s0, s1, 0, 3.6), plain = retailFrontTris({ ...input, homeDoors: undefined }, e, s0, s1, 0, 3.6);
  assert.ok(tris.every(t => t.p.every(p => p.every(Number.isFinite))));
  assert.deepEqual(plain, retailFrontTris({ template: 'boutique', seed: 'x', word: 'WAX BAR' }, e, s0, s1, 0, 3.6), 'no doors: byte-identical');
  assert.ok(wallDoorTris([{ a0: 1, a1: 2.6, leaves: 2 }], e, 0, 3.6, 'x').length > 20);
  assert.equal(homeDoorHex('a', '#123456'), homeDoorHex('a', '#123456'));
});

test('no shop puts its street goods in front of a home\'s door (the A-board of De Nieuwe Boekhandel)', () => {
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 }, bad: string[] = [];
  for (const template of RETAIL_TEMPLATES) for (const homeDoors of [[{ a0: 5.2, a1: 6.8, leaves: 2 as const }], [{ a0: 0.2, a1: 1.15, leaves: 1 as const }]]) {
    const [{ a0, a1 }] = homeDoors;
    const tris = retailFrontTris({ template, seed: 'x', homeDoors }, e, 0, 7, 0, 3.6);
    // Out of the wall (y is negative outward here) past the frames, under the door's head, over its middle.
    if (tris.some(t => t.p.every(q => -q[1] > 0.25 && q[2] < 1.9) && Math.max(...t.p.map(q => q[0])) > a0 + 0.1 && Math.min(...t.p.map(q => q[0])) < a1 - 0.1)) bad.push(`${template}@${a0}`);
  }
  assert.deepEqual(bad, []);
});

test('the shop\'s own door stands where the photo has it, clear of the homes\' doors', () => {
  const near = (d: [number, number] | null) => d && d.map(v => +v.toFixed(2));
  assert.deepEqual(near(placeShopDoor(4, 1, 0.3, 6, [{ a0: 0.52, a1: 1.47 }])), [3.5, 4.5]);
  assert.deepEqual(near(placeShopDoor(1.9, 1, 0.3, 6, [{ a0: 0.52, a1: 1.47 }])), [1.69, 2.69], 'beside the home\'s door, not in it');
  assert.equal(placeShopDoor(0.5, 1, 0.3, 6, [{ a0: 0.52, a1: 3 }]), null, 'too far from where it was read');
});

test('porches: open stairs, raised doors and arches stay inside their opening (Overtoom 470, Van Baerlestraat 57)', () => {
  const e = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
  for (const porch of HOME_PORCHES) for (const leaves of [1, 2] as const) {
    const bay = { a0: 0.4, a1: leaves === 2 ? 2 : 1.35, leaves, porch }, form = porchForm(porch)!, tris = wallDoorTris([bay], e, 0, 3.6, 'x');
    const pts = tris.flatMap(t => t.p);
    assert.ok(pts.every(q => q.every(Number.isFinite)));
    assert.ok(Math.max(...pts.map(q => q[1])) <= form.depthM + 1e-6, `${porch}: no deeper than the wall is cut for`);
    // The treads climb inward: a higher one never starts nearer the street.
    const treads = tris.filter(t => t.n[2] === 1 && t.hex === '#a5a196').map(t => [t.p[0][2], Math.max(...t.p.map(q => q[1]))]);
    assert.equal(treads.length, form.steps * 2);
    for (let k = 1; k < treads.length; k++) assert.ok(treads[k][0] >= treads[k - 1][0] - 1e-9 && treads[k][1] >= treads[k - 1][1] - 1e-9);
  }
});

test('a wall strip too narrow for its read door takes the rest from the front (Kaldi, Van Woustraat 199)', () => {
  const r = layHomeDoors(7.557, 1.6, 7.257, [{ along: 1.44, leaves: 2 }]);
  assert.equal(r.wall.length, 1);
  assert.ok(r.wall[0].a1 + HOME_DOOR.postM <= r.s0 + 1e-9, 'the door ends before the front');
  assert.ok(r.wall[0].a0 >= HOME_DOOR.postM - 1e-9);
  assert.equal(r.s1, 7.257);
});

test('no front and no door claims the same strip of wall, whatever is read', () => {
  let seed = 7; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, p = HOME_DOOR.postM;
  for (let n = 0; n < 4000; n++) {
    const L = 3 + rnd() * 12, s0 = rnd() * 2.5, s1 = Math.max(s0 + 1.5, L - rnd() * 2.5);
    if (s1 > L) continue;
    const doors = Array.from({ length: 1 + Math.floor(rnd() * 3) }, () => ({ along: rnd() * L, ...(rnd() < 0.3 ? { leaves: 2 as const } : {}) }));
    const r = layHomeDoors(L, s0, s1, doors, { fill: rnd() < 0.5 }), all = [...r.bays, ...r.wall].sort((a, b) => a.a0 - b.a0);
    all.forEach((b, i) => assert.ok(!i || b.a0 - p >= all[i - 1].a1 - 1e-9, 'doors apart'));
    for (const b of r.bays) assert.ok(b.a0 - p >= r.s0 - 1e-9 && b.a1 + p <= r.s1 + 1e-9, 'a door in the front keeps both frames');
    for (const w of r.wall) assert.ok(w.a0 - p >= -1e-9 && w.a1 + p <= L + 1e-9 && (w.a1 + p <= r.s0 + 1e-9 || w.a0 - p >= r.s1 - 1e-9), 'a door in the wall keeps both frames');
  }
});

test('two doors read side by side at one end both stand (Ferdinand Bolstraat 72); one too many stands in the wall beside', () => {
  const r = layHomeDoors(7, 0.3, 6.7, [{ along: 5.7 }, { along: 6.5 }]);
  assert.equal(r.bays.length, 2);
  assert.ok(r.bays[1].a1 <= 6.7 - HOME_DOOR.endPostM + 1e-9 && r.bays[1].a0 - r.bays[0].a1 >= 2 * HOME_DOOR.postM - 1e-9);
  const beside = layHomeDoors(5.1, 2.5, 4.8, [{ along: 2.9 }]);
  assert.equal(beside.bays.length + beside.wall.length, 1);
});

test('one stair at a party wall read from both neighbours is one door; two real doors side by side stay two', () => {
  const stair = (pand: string, x: number, inM: number) => ({ pand, x, y: 0, inM, porch: 'psa' as const });
  assert.deepEqual(sameDoors([stair('tulp', 0, 0.2), stair('klein', 0.6, 0.5)]), [0]);
  assert.deepEqual(sameDoors([{ pand: 'a', x: 0, y: 0, inM: 0.6 }, { pand: 'b', x: 1.35, y: 0, inM: 0.6 }]), []);
  assert.deepEqual(sameDoors([{ pand: 'a', x: 0, y: 0, inM: 0.6 }, { pand: 'a', x: 1, y: 0, inM: 1.6 }]), []);
});

test('a homes\' door in a wall without a shopfront stands there on its own, the wall cut behind it (The Health House, Ferdinand Bolstraat 90)', () => {
  const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), ll = (x: number, y: number): [number, number] => [ORIGIN.lng + x / kx, ORIGIN.lat + y / 110_540];
  // A shop of 9 m in the middle of a wall of 16 m; the stairs in the side wall round the corner.
  const pand = (doors: unknown[]): Feature => ({ type: 'Feature', geometry: { type: 'Polygon', coordinates: [[ll(0, 0), ll(16, 0), ll(16, 12), ll(0, 12), ll(0, 0)]] },
    properties: { id: 'corner', height: 13, minHeight: 0, constructionYear: 1895, shopTemplate: ['drugstore', ...ll(8, 0), 'THE HEALTH HOUSE'], ...(doors.length ? { shopHomeDoors: doors } : {}) } });
  const annex: Feature = { type: 'Feature', geometry: { type: 'Polygon', coordinates: [[ll(16, 5), ll(20, 5), ll(20, 11), ll(16, 11), ll(16, 5)]] }, properties: { id: 'annex', height: 2.35, minHeight: 0, constructionYear: 1895 } };
  const build = (doors: unknown[], beside: Feature[] = []) => {
    const seen: FrontProbeRec[] = [];
    frontProbe.sink = r => { seen.push(r); };
    try { return { chunk: buildFeatureChunk([pand(doors), ...beside], 'photo', 'walls'), home: seen.find(r => r.home)?.home }; } finally { frontProbe.sink = undefined; }
  };
  const bare = build([]), side = build([[...ll(16, 8), 0, '#23252a']]), far = build([[...ll(60, 8), 0, '#23252a']]);
  assert.equal(side.home?.alone, 1);
  assert.ok(side.chunk.vertexCount > bare.chunk.vertexCount);
  assert.equal(far.home?.alone, undefined, 'a door 44 m off stands on no wall of this house');
  assert.equal(far.chunk.vertexCount, bare.chunk.vertexCount);
  assert.equal(build([[...ll(16, 8), 0, '#23252a']], [annex]).home?.alone, undefined, 'no door behind the neighbour\'s annex');
});

test('two doors in one wall without a front keep clear of each other and of its ends', () => {
  const bays = doorsInWall(6, [{ along: -0.4 }, { along: 0.5 }, { along: 5.9, leaves: 2 }]);
  assert.equal(bays.length, 3);
  assert.ok(bays[0].a0 >= HOME_DOOR.postM - 1e-9 && bays[2].a1 <= 6 - HOME_DOOR.postM + 1e-9);
  for (let i = 1; i < 3; i++) assert.ok(bays[i].a0 >= bays[i - 1].a1 + 2 * HOME_DOOR.postM - 1e-9);
  assert.equal(doorsInWall(0.9, [{ along: 0.4 }]).length, 0, 'no room');
});
