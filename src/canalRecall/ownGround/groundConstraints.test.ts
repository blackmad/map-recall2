// G2c providers (lane ground-v2-g2c-20261218): crossing records and tunnel cuts as GroundConstraints.
import assert from 'node:assert/strict';
import test from 'node:test';
import { cellConstraints, crossingConstraints, cutConstraints, levelAt, listProvider, type LevelRegion } from './groundConstraints';
import { floorCapsNear } from './groundV2Caps';
import { CROSSINGS, type CrossingRuntime } from './crossings';
import { cutRing, type Cut } from './tunnels';
import { openFloorNear, v2Heights } from './groundV2Height';

const project = (p: [number, number]): [number, number] => [(p[0] - 4.85) * 68000, (p[1] - 52.34) * 111000];

test('crossingConstraints: every reviewed record\'s caps, the same rings and levels floorCapsNear gives the bake', () => {
  const recs = CROSSINGS.filter(r => r.reviewed);
  const fromProviders = recs.flatMap(r => crossingConstraints(r, project, 0.5)).map(c => `${c.source.id}|${(c.level as { z: number }).z.toFixed(3)}|${c.ring.length}`).sort();
  const fromCaps = floorCapsNear(CROSSINGS, project, 0.5, [-Infinity, -Infinity, Infinity, Infinity]).map(c => `${c.id}|${c.z.toFixed(3)}|${c.ring.length}`).sort();
  assert.ok(fromCaps.length > 10);
  assert.deepEqual(fromProviders, fromCaps);
  // An unreviewed record or one with no street level under it gives none.
  const r0 = recs.find(r => r.heights.streetUnder !== undefined)!;
  assert.deepEqual(crossingConstraints({ ...r0, heights: { ...r0.heights, streetUnder: undefined, streetsUnder: undefined } } as CrossingRuntime, project, 0), []);
});

const cut = (over?: Partial<Cut>): Cut => {
  const n = 11, x = Array.from({ length: n }, (_, i) => i * 10), y = x.map(() => 0);
  return { id: 'c1', way: 1, kind: 'ramp', motor: false, x, y, s: x.slice(), floor: x.map(v => -v / 20), left: x.map(() => 3), right: x.map(() => 3), wallL: x.map(() => 1), wallR: x.map(() => 1), rimL: x.map(() => 0), rimR: x.map(() => 0), portals: [], bbox: [0, -3, 100, 3], ...over };
};

test('cutConstraints: an open strip is a LevelRegion on the floor stations; a covered passage adds a Covered roof with its two ends as portals', () => {
  const open = cutConstraints(cut());
  assert.deepEqual(open.map(c => c.type === 'level' && c.level.kind), ['stations', 'relief'], 'the strip, then where the cut lifts the land (DIP_M behind its walls)');
  const r = open[0] as LevelRegion;
  assert.equal(r.type, 'level'); assert.equal(r.level.kind, 'stations'); assert.equal(r.source.rank, 1);
  assert.deepEqual(r.ring, cutRing(cut()));
  assert.ok(Math.abs(levelAt(r.level, 55, 1, () => 0) - -2.75) < 1e-9);
  // The relief ring reaches DIP_M behind each wall; a closed portal adds its lid's rectangle.
  const rr = open[1].ring, ys = rr.map(p => p[1]);
  assert.ok(Math.abs(Math.max(...ys) - 7) < 1e-9 && Math.abs(Math.min(...ys) + 7) < 1e-9, `${Math.min(...ys)}..${Math.max(...ys)}`);
  assert.equal(cutConstraints(cut({ portals: [{ at: 10, dir: [1, 0], top: 0 }] } as Partial<Cut>)).length, 3);
  const covered = cutConstraints(cut({ cover: { from: 3, to: 7, top: 1, clear: 3 } }));
  assert.deepEqual(covered.map(c => c.type), ['level', 'level', 'level', 'covered']);
  const roof = covered[3] as Extract<typeof covered[number], { type: 'covered' }>;
  assert.equal(roof.source.rank, 3);
  assert.deepEqual(roof.portals, [roof.ring.length / 2 - 1, roof.ring.length - 1]);
  // cellConstraints keeps them near the rect, in a stable order.
  const near = cellConstraints([-10, -10, 110, 10], [listProvider('cuts', covered)], 0);
  assert.equal(near.length, 4);
  assert.deepEqual(cellConstraints([500, 500, 600, 600], [listProvider('cuts', covered)], 0), []);
});

test('v2Heights: the floor inside an open strip (a few cm past its ring too), the wall top beside it, the caps over it all', () => {
  const c = cut();
  const ground = (x: number, y: number) => (Math.abs(y) <= 3 && x >= 0 && x <= 100 ? 0 : 0.01 * x);
  const height = (x: number, y: number) => { const f = openFloorNear([c], x, y, 0); return f === f ? f : ground(x, y); };
  const surface = { relief: (x: number) => 0.01 * x, ground, height, deckWeight: () => 0, cutFloor: (x: number, y: number) => openFloorNear([c], x, y, 0) };
  const h = v2Heights(surface, [c], []);
  assert.equal(h.floor(50, 3.02), -2.5, 'the floor answers just past the wall line');
  assert.equal(h.outside(50, 2.99), 0.5, 'at the cut the outside answers the raw relief (the regions hold the floor and wall tops)');
  assert.equal(h.outside(50, 10), 0.5);
  assert.equal(h.outside(150, 10), 1.5);
  assert.equal(h.cutGround(50, 5), 0.5, 'behind the wall: max(raw, rim) = the relief here');
  assert.equal(h.ground(50, 0), -2.5);
  // A cap lowers the ground inside its ring only.
  const capped = v2Heights(surface, [c], [{ id: 'r', ring: [[200, -5], [300, -5], [300, 5], [200, 5]], box: [200, -5, 300, 5], z: 1 }]);
  assert.equal(capped.ground(250, 0), 1); assert.equal(capped.ground(150, 0), 1.5);
  // Under a cover the strip is not open: the outside is `height` there.
  const cc = cut({ cover: { from: 3, to: 7, top: 1, clear: 3 } });
  assert.ok(Number.isNaN(openFloorNear([cc], 50, 0)));
  assert.equal(openFloorNear([cc], 20, 0), -1);
});
