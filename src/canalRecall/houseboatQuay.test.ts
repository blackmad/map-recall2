import { test } from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import { houseboatFrame, type Houseboat } from './houseboats.ts';
import {
  readBerth, berthRecord, quayPlan, quayFittings, bowEndFromBerth,
  GANGWAY_MAX_SLOPE, QUAY_COLOURS, type QuayFrame, type QuayProbe, type HouseboatQuay,
} from './houseboatQuay.ts';
import { readQuays } from '../../scripts/houseboat-kinds/quays.ts';

/** A 20 × 5 m rectangle along x, centred on the origin, in its own metres. */
const ORIGIN = { lng: 4.9, lat: 52.37 };
const kx = 111_320 * Math.cos(ORIGIN.lat * Math.PI / 180), ky = 110_540;
const toLngLat = (x: number, y: number): [number, number] => [ORIGIN.lng + x / kx, ORIGIN.lat + y / ky];
const rectBoat = (id: string, L = 20, W = 5, dy = 0): Houseboat => ({ id, ring: [[-L / 2, -W / 2 + dy], [L / 2, -W / 2 + dy], [L / 2, W / 2 + dy], [-L / 2, W / 2 + dy], [-L / 2, -W / 2 + dy]].map(([x, y]) => toLngLat(x, y)) });
const frameOf = (b: Houseboat) => houseboatFrame(b, ORIGIN)! as QuayFrame;
/** World point → the boat frame's v (across); the frame's v sign is the fit's, so tests compare against it. */
const vOf = (f: QuayFrame, x: number, y: number) => (x - f.cx) * f.vx + (y - f.cy) * f.vy;
const water: QuaySurface = { kind: 'water' };
type QuaySurface = ReturnType<QuayProbe>;

function checkTris(tris: ReturnType<typeof quayFittings>) {
  for (const t of tris) {
    assert.ok(Math.abs(Math.hypot(...t.n) - 1) < 1e-6, 'unit normals');
    for (const p of t.p) for (const c of p) assert.ok(Number.isFinite(c), 'finite vertices');
  }
}

test('a quay 1 m off the north side: alongside, gangway, two lines, three fenders, within budget', () => {
  const boat = rectBoat('t1'), f = frameOf(boat);
  const probe: QuayProbe = (_x, y) => y > 3.5 ? { kind: 'land', top: 1.2 } : water;
  const r = readBerth(f, probe, 't1');
  assert.equal(r.berth, 'alongside');
  assert.equal(Math.sign(vOf(f, 0, 1)), r.side, 'the side facing +y');
  const q = berthRecord(f, r, toLngLat);
  assert.equal(q.edge?.length, 5);
  const plan = quayPlan(f, q, ORIGIN)!;
  assert.ok(Math.abs(plan.gap - 1) < 0.25, `gap ${plan.gap}`);
  assert.equal(plan.top, 1.2);
  assert.ok(plan.gangway);
  const tris = quayFittings(f, plan, { deckZ: 0.58 });
  checkTris(tris);
  assert.ok(tris.length <= 120, `${tris.length} triangles`);
  assert.equal(tris.filter(t => t.hex === QUAY_COLOURS.fender).length, 3 * 8);
  assert.equal(tris.filter(t => t.hex === QUAY_COLOURS.rope).length, 2 * 8);
  assert.ok(tris.some(t => t.hex === QUAY_COLOURS.plank));
  // The plank reaches the quay top on the land side and the deck on the boat.
  const plank = tris.filter(t => t.hex === QUAY_COLOURS.plank).flatMap(t => t.p);
  assert.ok(plank.some(p => p[1] > 3.5 && Math.abs(p[2] - 1.22) < 1e-6), 'lands on the quay');
  assert.ok(plank.some(p => p[1] < 2.5 && Math.abs(p[2] - 0.6) < 1e-6), 'starts on the deck');
  // Deterministic.
  assert.deepEqual(quayFittings(f, plan, { deckZ: 0.58 }), tris);
});

test('a quay 5 m off: lines and fenders, no gangway', () => {
  const f = frameOf(rectBoat('t2'));
  const plan = quayPlan(f, berthRecord(f, readBerth(f, (_x, y) => y < -7.5 ? { kind: 'land', top: 1 } : water), toLngLat), ORIGIN)!;
  assert.equal(plan.berth, 'alongside');
  assert.ok(plan.gap > 4 && !plan.gangway);
  const tris = quayFittings(f, plan, { deckZ: 0.7 });
  assert.equal(tris.filter(t => t.hex === QUAY_COLOURS.plank || t.hex === QUAY_COLOURS.rail).length, 0);
  assert.equal(tris.length, 3 * 8 + 2 * 8 + 2 * 10);
});

test('a high quay: the gangway runs along the hull, never steeper than GANGWAY_MAX_SLOPE', () => {
  const f = frameOf(rectBoat('t3'));
  const plan = quayPlan(f, berthRecord(f, readBerth(f, (_x, y) => y > 2.9 ? { kind: 'land', top: 3 } : water), toLngLat), ORIGIN)!;
  const plank = quayFittings(f, plan, { deckZ: 0.5 }).filter(t => t.hex === QUAY_COLOURS.plank && t.n[2] > 0).flatMap(t => t.p);
  const lo = plank.reduce((a, p) => p[2] < a[2] ? p : a), hi = plank.reduce((a, p) => p[2] > a[2] ? p : a);
  const slope = (hi[2] - lo[2]) / Math.hypot(hi[0] - lo[0], hi[1] - lo[1]);
  assert.ok(slope <= GANGWAY_MAX_SLOPE + 0.12, `slope ${slope.toFixed(2)}`);
});

test('a boat between the hull and the quay: rafted, fenders only', () => {
  const f = frameOf(rectBoat('t4'));
  const probe: QuayProbe = (_x, y) => y > 8 ? { kind: 'land', top: 1 } : y > 2.9 ? { kind: 'boat', id: 'inner' } : water;
  const r = readBerth(f, probe, 't4');
  assert.equal(r.berth, 'rafted');
  assert.equal(r.raft, 'inner');
  const plan = quayPlan(f, berthRecord(f, r, toLngLat), ORIGIN)!;
  assert.equal(plan.berth, 'rafted');
  assert.equal(Math.sign(vOf(f, 0, 1)), plan.sign);
  const tris = quayFittings(f, plan, { deckZ: 0.7 });
  assert.equal(tris.length, 3 * 8);
  assert.ok(tris.every(t => t.p.every(p => p[1] > 2)), 'fenders on the neighbour side');
});

test('end-on to a jetty: gangway at the end, the bow faces the water', () => {
  const f = frameOf(rectBoat('t5', 30, 6));
  const probe: QuayProbe = (x) => x > 15.8 ? { kind: 'pier', top: 0.9 } : water;
  const r = readBerth(f, probe);
  assert.equal(r.berth, 'endOn');
  const plan = quayPlan(f, berthRecord(f, r, toLngLat), ORIGIN)!;
  const uSignOfEast = Math.sign(f.ux);
  assert.equal(plan.sign, uSignOfEast, 'the east end');
  assert.equal(bowEndFromBerth(plan), -uSignOfEast, 'bow away from the jetty');
  assert.ok(plan.pier && plan.gangway);
  const tris = quayFittings(f, plan, { deckZ: 0.9 });
  checkTris(tris);
  assert.ok(tris.length <= 120);
  assert.ok(tris.filter(t => t.hex === QUAY_COLOURS.plank).flatMap(t => t.p).some(p => p[0] > 15.8), 'plank lands on the jetty');
});

test('open water and boats on land carry nothing', () => {
  const f = frameOf(rectBoat('t6'));
  assert.equal(readBerth(f, () => water).berth, 'open');
  assert.equal(readBerth(f, () => ({ kind: 'land', top: 1 })).berth, 'onLand');
  assert.equal(quayPlan(f, { berth: 'open' }, ORIGIN), null);
  assert.deepEqual(quayFittings(f, null, { deckZ: 0.5 }), []);
  assert.equal(bowEndFromBerth(null), null);
});

test('the record is origin-free: the same plan from another origin', () => {
  const boat = rectBoat('t7'), f = frameOf(boat);
  const q = berthRecord(f, readBerth(f, (_x, y) => y > 3.5 ? { kind: 'land', top: 1 } : water), toLngLat);
  const other = { lng: 4.95, lat: 52.4 }, f2 = houseboatFrame(boat, other)! as QuayFrame;
  const a = quayPlan(f, q, ORIGIN)!, b = quayPlan(f2, q, other)!;
  assert.ok(Math.abs(a.gap - b.gap) < 0.02 && a.top === b.top && a.berth === b.berth);
});

// Named regressions over the own ground the game draws (scripts/houseboat-kinds/quays.ts).
const { boats } = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboats.json', 'utf8')) as { boats: Houseboat[] };
const PINS: Record<string, { note: string; berth: HouseboatQuay['berth']; gangway?: boolean; pier?: boolean; raft?: string; bowFacesWater?: boolean }> = {
  w174999382: { note: 'Hendrika Maria, the Houseboat Museum, Prinsengracht 296', berth: 'alongside', gangway: true },
  w266604436: { note: 'Prinsengracht ark by the Noordermarkt', berth: 'alongside', gangway: true },
  w268452913: { note: 'Prinsengracht ark by the Amstelveld', berth: 'alongside', gangway: true },
  w276372359: { note: 'Bilderdijkgracht ark (feedback 2c948e94)', berth: 'alongside', gangway: true },
  w399278731: { note: 'IJburg ship harbour: end-on to the jetty', berth: 'endOn', gangway: true, pier: true, bowFacesWater: true },
  w399278734: { note: 'IJburg ship harbour: the other end of the frame, same jetty', berth: 'endOn', gangway: true, pier: true, bowFacesWater: true },
  w268446498: { note: 'Amstel: rafted outside w268446497', berth: 'rafted', raft: 'w268446497' },
  w268446497: { note: 'Amstel: the inner boat of the raft, alongside the quay', berth: 'alongside', gangway: true },
};

test('named berths over the own ground', async () => {
  const { records } = await readQuays(boats, new Set(Object.keys(PINS)));
  for (const [id, pin] of Object.entries(PINS)) {
    const q = records.get(id), boat = boats.find(b => b.id === id)!;
    assert.ok(q, `${id} read`);
    assert.equal(q.berth, pin.berth, `${id} (${pin.note}): ${JSON.stringify(q)}`);
    const f = houseboatFrame(boat, ORIGIN)! as QuayFrame, plan = quayPlan(f, q, ORIGIN)!;
    if (pin.gangway !== undefined) assert.equal(plan.gangway, pin.gangway, `${id} gangway (gap ${plan.gap})`);
    if (pin.pier) assert.ok(plan.pier, `${id} on a pier`);
    if (pin.raft) assert.equal(q.raft, pin.raft, `${id} rafted to`);
    if (pin.bowFacesWater) {
      const bow = bowEndFromBerth(plan);
      assert.equal(bow, -plan.sign, `${id}: bow away from the jetty`);
    }
    if (plan.berth === 'alongside') assert.ok(plan.top > 0.3 && plan.top < 3, `${id} quay top ${plan.top}`);
    const tris = quayFittings(f, plan, { deckZ: 0.7 });
    checkTris(tris);
    assert.ok(tris.length <= 120, `${id}: ${tris.length} triangles`);
  }
});
