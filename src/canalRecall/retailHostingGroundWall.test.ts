// Lane shops-ride-review-20261211: which wall a shopfront goes on (retailHosting.ts retailFrontCandidates).
import assert from 'node:assert/strict';
import { test } from 'node:test';
import { retailFrontTris } from './retailFront.ts';
import { clearOfOtherWalls, frontWallLen, GROUND_SHUT, NEAREST_STREET_M, retailFrontCandidates, retailPointDistM, shopGroundWallEnabled, shutsGround } from './retailHosting.js';

type W = { id: string; d: number; shut?: boolean };
const pick = (lists: { street: W[]; exposed: W[]; edges: W[] }, nearest: boolean, on: boolean) =>
  retailFrontCandidates(lists, nearest, e => !!e.shut, e => e.d, on).map(e => e.id);

// Albert Heijn Leidsestraat 106 (pand 0363100012174490), as the mesher saw it: the 8.2 m street front 2.1 m from the
// BAG point, the 19.6 m party wall over the lower souvenir shop 0.9 m from it; the build marked the POI `nearest`.
const front: W = { id: 'front 8.2', d: 2.1 }, party: W = { id: 'party 19.6', d: 0.9, shut: true }, rear: W = { id: 'rear 7.8', d: 12.9 };
const ah = { street: [front], exposed: [front, party, rear], edges: [front, party, rear] };

test('off: the mesher\'s old choice, byte for byte (a nearest POI takes every exposed wall)', () => {
  assert.deepEqual(pick(ah, true, false), ['front 8.2', 'party 19.6', 'rear 7.8']);
  assert.deepEqual(pick(ah, false, false), ['front 8.2']);
  assert.deepEqual(pick({ street: [], exposed: [], edges: [front] }, false, false), ['front 8.2']);
});

test('on: a nearest POI with a street wall within reach takes the street walls (Leidsestraat, Kalverstraat)', () => {
  assert.deepEqual(pick(ah, true, true), ['front 8.2']);
  // Bart, Kalverstraat 197: the 5.7 m front 1.0 m off, the 20.8 m party wall 0.4 m off, no neighbour on the shared key.
  const bart = { street: [{ id: 'front 5.7', d: 1.0 }], exposed: [{ id: 'front 5.7', d: 1.0 }, { id: 'party 20.8', d: 0.4 }], edges: [] };
  assert.deepEqual(pick(bart, true, true), ['front 5.7']);
});

test('on: a nearest POI with no street wall in reach keeps its exposed walls, less the ground-shut ones', () => {
  const far: W = { id: 'street far', d: NEAREST_STREET_M + 0.5 };
  const court = { street: [far], exposed: [far, party, rear], edges: [far, party, rear] };
  assert.deepEqual(pick(court, true, true), ['street far', 'rear 7.8']);
});

test('on: a list that would empty is kept whole (no shop is lost)', () => {
  const allShut = { street: [], exposed: [party], edges: [party] };
  assert.deepEqual(pick(allShut, true, true), ['party 19.6']);
  assert.deepEqual(pick({ street: [{ id: 's', d: 1, shut: true }], exposed: [], edges: [] }, false, true), ['s']);
});

test('a neighbour shuts the ground storey only when it stands on the wall\'s foot and rises over the shop', () => {
  assert.equal(shutsGround({ base: 0, top: 6 }, 0), true, 'a lower neighbour still covers the ground storey');
  assert.equal(shutsGround({ base: 0, top: GROUND_SHUT.topM - 0.1 }, 0), false, 'a garden wall or shed does not');
  assert.equal(shutsGround({ base: 4, top: 12 }, 0), false, 'an upper-storey bridge does not');
});

test('the flag: default on, ?shopGroundWall=0 and SHOP_GROUND_WALL=0 off', () => {
  assert.equal(shopGroundWallEnabled(null, null), true);
  assert.equal(shopGroundWallEnabled('?engine=own&shopGroundWall=0', null), false);
  assert.equal(shopGroundWallEnabled(null, '0'), false);
  assert.equal(shopGroundWallEnabled('?shopGroundWall=1', '0'), true);
});

test('retailPointDistM measures on the mesher\'s degree scale', () => {
  const origin = { lng: 4.88, lat: 52.36 }, kx = 111_320 * Math.cos(52.36 * Math.PI / 180);
  const at: [number, number] = [4.88 + 3 / kx, 52.36 + 4 / 110_540];
  assert.ok(Math.abs(retailPointDistM(at, { x0: 0, y0: 0, x1: 0, y1: 10 }, origin) - 3) < 1e-9);
  assert.ok(Math.abs(retailPointDistM(at, { x0: -5, y0: 0, x1: 5, y1: 0 }, origin) - 4) < 1e-9);
});

// Corner wrap (lane shop-host-fit, note 1965242d).
import { cornerWall, ringEdges, steppedRun } from './retailHosting.js';
test('a corner pand\'s second street run is found; a mid-row pand has none', () => {
  // A 6 x 10 m corner pand, counter-clockwise: south front 6 m, east side 10 m, north rear, west party wall.
  const ring = ringEdges([[0, 0], [6, 0], [6, 10], [0, 10], [0, 0]]);
  const [south, east, north] = ring;
  const run = steppedRun(south, ring);
  assert.equal(cornerWall(run, [south, east], ring), east, 'the side street wall meets the front at its end');
  assert.equal(cornerWall(run, [south], ring), null, 'no other street wall: no wrap');
  assert.equal(cornerWall(run, [south, north], ring), null, 'the rear wall does not meet the front');
});

test('a chamfered corner (1.4 m cut) still wraps', () => {
  // Jan Pieter Heijestraat 156137 shape: front 4.3 m, chamfer 1.4 m, side 8 m.
  const ring = ringEdges([[0, 0], [4.3, 0], [5.3, 1], [5.3, 9], [0, 9], [0, 0]]);
  const [front, , side] = ring;
  assert.equal(cornerWall(steppedRun(front, ring), [front, side], ring), side);
});

// Ride note 1e6caf10 (2026-12-22): Spuistraat 37 (pand 0363100012170997). Its street wall is traced as 1.3 + 1.0 + 2.2 m,
// so the front went 19 m through the block to the 4.8 m wall on Nieuwezijds Voorburgwal.
test('a street wall traced in short pieces counts by its whole run', () => {
  const at = [0, 1.3, 2.3, 4.5], wall = [0, 1, 2].map(i => ({ x0: at[i], y0: 0, x1: at[i + 1], y1: 0, len: at[i + 1] - at[i], nx: 0, ny: -1 }));
  const side = { x0: 4.5, y0: 0, x1: 4.5, y1: 21, len: 21, nx: 1, ny: 0 }, rear = { x0: 4.5, y0: 21, x1: 0, y1: 21, len: 4.5, nx: 0, ny: 1 }, ring = [...wall, side, rear];
  for (const e of wall) assert.ok(Math.abs(frontWallLen(e, ring, 2.5, true) - 4.5) < 1e-9);
  assert.equal(frontWallLen(wall[1], ring, 2.5, false), wall[1].len, 'off: the piece alone');
  assert.equal(frontWallLen(rear, ring, 2.5, true), 4.5, 'a wall long enough is not measured again');
  const cut = { x0: 0, y0: 0, x1: 0.4, y1: 0, len: 0.4, nx: 0, ny: -1 };
  assert.equal(frontWallLen(cut, [cut, { ...wall[1], x0: 0.4, x1: 5, len: 4.6 }], 2.5, true), 0.4, 'a sliver never carries the front');
});

test('3d969bc6 Gravenstraat: a front makes way for the wall a neighbour\'s overlapping outline draws', () => {
  const e = { len: 7.4 }, cut = { a0: 0, a1: 0.5, z0: 0, z1: 8.5, other: 'B' }, parts = [{ e, t0: 0, t1: 7.4 }];
  assert.deepEqual(clearOfOtherWalls(parts, new Map([[e, [cut]]]), 'A', 0.3, 7.1, 4.6, 0), [3.7, 7.1]);
  assert.deepEqual(clearOfOtherWalls(parts, new Map(), 'A', 0.3, 7.1, 4.6, 0), [0.3, 7.1], 'nothing in the way');
  assert.deepEqual(clearOfOtherWalls(parts, new Map([[e, [{ ...cut, z0: 5 }]]]), 'A', 0.3, 7.1, 4.6, 0), [0.3, 7.1], 'a cut above the shop does not count');
  assert.equal(clearOfOtherWalls(parts, new Map([[e, [{ ...cut, a1: 1 }]]]), 'A', 0.3, 7.1, 4.6, 0), null, 'the whole wall is the neighbour\'s');
});

test('9a61e03a, c75f2445 Oudezijds Voorburgwal: a red-light front stands off its wall', () => {
  const frame = { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1 };
  const tris = retailFrontTris({ template: 'redLight', seed: 'x', goods: 1 } as never, frame as never, 0, 4, 0, 3.2);
  assert.ok(tris.length > 20);
  const facing = tris.filter(t => t.p.every(p => Math.abs(p[1] - t.p[0][1]) < 1e-6));
  assert.ok(facing.every(t => t.p[0][1] <= -0.0199 || t.p[0][1] > 1e-3), 'no face in the wall\'s plane');
});
