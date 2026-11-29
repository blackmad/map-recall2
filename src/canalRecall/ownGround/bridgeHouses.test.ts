// Houses on bridges (bridgeHouses.ts, lane r24-c-20261129, note c361c847): the classes on a synthetic deck and canal,
// the pier's outline and mesh, the off switch.
import test from 'node:test';
import { spawnSync } from 'node:child_process';
import { existsSync } from 'node:fs';
import assert from 'node:assert/strict';
import {
  bridgeHouseSeat, bridgeHousesOn, pierMesh, pierRing, ringArea, wallReach,
  PIER_CAP_M, PIER_OUTSET_M, PIER_SINK_M, PIER_STREET_RAISE_M, type BridgeHouseEnv,
} from './bridgeHouses';
import type { DeckSurface, Vec2 } from './surface';

// A 10 m wide deck (half-width 5) along x from 0 to 30 at y = 0, the span 5..25, its top rising to 1.5 at mid-span.
function deck(): DeckSurface {
  const n = 31, s = Float64Array.from({ length: n }, (_, i) => i), z = Float64Array.from(s, v => 1 + 0.5 * Math.sin(Math.PI * Math.max(0, Math.min(1, (v - 5) / 20))));
  return {
    profile: { id: 'BRUTEST', name: 'test', family: 'way-deck', x: Float64Array.from(s), y: new Float64Array(n), s, h: z.slice(), halfWidth: new Float64Array(n).fill(5), water: [5, 25], deck: [5, 25], bbox: [0, -5, 30, 5] } as unknown as DeckSurface['profile'],
    z, ends: [1, 1], span: [5, 25], ease: [2.5, 2.5],
  };
}
/** The canal: x 5..25, every y (the deck crosses it). */
const canal = (x: number, _y: number) => x > 5 && x < 25;
const env = (wet = canal): BridgeHouseEnv => ({ wet, decks: [deck()], waterZ: () => -1.77 });
const box = (x0: number, y0: number, x1: number, y1: number): Vec2[] => [[x0, y0], [x1, y0], [x1, y1], [x0, y1]];

test('a kiosk on the deck sits on the deck top, the lowest of its on-deck samples', () => {
  const seat = bridgeHouseSeat(box(13, -2, 16, 1), env());
  assert.equal(seat?.kind, 'deck');
  assert.ok(seat!.base > 1.4 && seat!.base < 1.5, `base ${seat!.base}`);
  assert.equal(seat!.onDeck, 1);
});

test('a house over the water beside the deck stands on a pier at deck height', () => {
  // 3 m clear of the deck's north edge (y = 5), over the canal.
  const seat = bridgeHouseSeat(box(12, 8, 16, 12), env());
  assert.equal(seat?.kind, 'pier');
  assert.ok(Math.abs(seat!.gapM - 3) < 0.6, `gap ${seat!.gapM}`);
  assert.ok(seat!.base > 1.4, 'deck top at the nearest station');
  assert.equal(seat!.waterZ, -1.77);
  assert.deepEqual(seat!.reach, [0, 0, 0, 0], 'over the water: no wall pushed out');
  // The street's level beside it raises the base by at most PIER_STREET_RAISE_M, never lowers it.
  const raised = bridgeHouseSeat(box(12, 8, 16, 12), env(), seat!.base + 1)!;
  assert.ok(Math.abs(raised.base - seat!.base - PIER_STREET_RAISE_M) < 1e-9);
  assert.equal(bridgeHouseSeat(box(12, 8, 16, 12), env(), seat!.base - 1)!.base, seat!.base);
});

test('a house on a ledge into the water (water close on two sides) also gets a pier, pushed out to the water', () => {
  // Land west of x = 5; the house x 2..4.4 hugs the bank, 3 m north of the deck; water 0.6 m east and (a pond) 0.8 m north.
  const wet = (x: number, y: number) => canal(x, y) || y > 12.8;
  const ring = box(2, 8, 4.4, 12);
  const seat = bridgeHouseSeat(ring, env(wet));
  assert.equal(seat?.kind, 'pier');
  const reach = wallReach(ring, wet);
  assert.ok(Math.abs(reach[1] - 0.7) < 0.11, `east wall reach ${reach[1]}`);
  assert.ok(Math.abs(reach[2] - 0.9) < 0.11, `north wall reach ${reach[2]}`);
  assert.equal(reach[0], -1); assert.equal(reach[3], -1);
  const outline = pierRing(ring, seat!.reach!);
  const xs = outline.map(p => p[0]), ys = outline.map(p => p[1]);
  assert.ok(Math.abs(Math.max(...xs) - (4.4 + reach[1] + PIER_OUTSET_M)) < 1e-6, 'east face at the water');
  assert.ok(Math.abs(Math.min(...xs) - (2 - PIER_OUTSET_M)) < 1e-6, 'west face just outside the wall');
  assert.ok(Math.abs(Math.max(...ys) - (12 + reach[2] + PIER_OUTSET_M)) < 1e-6, 'north face at the water');
  // Water on one side only (a booth on a straight quay): left alone.
  assert.equal(bridgeHouseSeat(ring, env(canal)), null);
});

test('big buildings, buildings far from a deck and kiosks at the deck edge are left alone', () => {
  assert.equal(bridgeHouseSeat(box(10, 8, 20, 14), env()), null, '60 m²');
  assert.equal(bridgeHouseSeat(box(12, 12, 16, 16), env()), null, '7 m clear');
  assert.equal(bridgeHouseSeat(box(12, 6, 16, 9), env()), null, '1 m clear: on the bridge sidewalk');
  assert.equal(bridgeHouseSeat(box(12, 3.5, 16, 7.5), env()), null, 'part on the deck');
  assert.equal(bridgeHouseSeat(box(12, 8, 16, 12), { ...env(), decks: [] }), null, 'no deck');
});

test('the pier mesh: walls from under the water to the base, a stone band, a coping cap facing up, walls facing out', () => {
  const ring = box(12, 8, 16, 12), seat = bridgeHouseSeat(ring, env())!;
  const m = pierMesh(ring, seat);
  const zs = [] as number[]; for (let i = 2; i < m.positions.length; i += 3) zs.push(m.positions[i]);
  assert.ok(Math.abs(Math.min(...zs) - (-1.77 - PIER_SINK_M)) < 1e-9);
  assert.ok(Math.abs(Math.max(...zs) - (seat.base + PIER_CAP_M)) < 1e-9);
  const colours = new Set<string>(); for (let i = 0; i < m.colors!.length; i += 3) colours.add(m.colors!.slice(i, i + 3).map(v => v.toFixed(3)).join());
  assert.equal(colours.size, 2, 'brick and stone');
  const P = (k: number) => [m.positions[3 * k], m.positions[3 * k + 1], m.positions[3 * k + 2]];
  for (let t = 0; t < m.indices.length; t += 3) {
    const [a, b, c] = [P(m.indices[t]), P(m.indices[t + 1]), P(m.indices[t + 2])];
    const u = [b[0] - a[0], b[1] - a[1], b[2] - a[2]], v = [c[0] - a[0], c[1] - a[1], c[2] - a[2]];
    const nrm = [u[1] * v[2] - u[2] * v[1], u[2] * v[0] - u[0] * v[2], u[0] * v[1] - u[1] * v[0]];
    const mid = [(a[0] + b[0] + c[0]) / 3 - 14, (a[1] + b[1] + c[1]) / 3 - 10];
    if (Math.abs(nrm[2]) > 1e-9) assert.ok(nrm[2] > 0, 'cap faces up');
    else assert.ok(nrm[0] * mid[0] + nrm[1] * mid[1] > 0, 'wall faces out');
  }
  // Clockwise input draws the same faces.
  const cw = [...ring].reverse();
  assert.ok(ringArea(cw) < 0);
  assert.equal(pierMesh(cw, bridgeHouseSeat(cw, env())!).indices.length, m.indices.length);
  assert.equal(pierMesh(ring, { ...seat, kind: 'deck' }).indices.length, 0, 'no pier under a deck kiosk');
});

test('?bridgeHouses=0 turns it off', () => {
  const g = globalThis as { __canalRecallBridgeHouses?: boolean };
  assert.equal(bridgeHousesOn(), true);
  g.__canalRecallBridgeHouses = false;
  try { assert.equal(bridgeHousesOn(), false); } finally { delete g.__canalRecallBridgeHouses; }
});

// The named bridge houses against the published extracts (bridgeHouseRegressions.ts): the Kinkerbrug's bridgekeeper's
// house on its pier at deck height (note c361c847), the Mandelahuisje, the Sloterkade post, the kiosk on BRU0215.
test('named bridge houses: classes and bases on the published extracts', { skip: !existsSync('public/data/extracts/amsterdam/building-tiles/14') && 'no extracts' }, () => {
  const r = spawnSync(process.execPath, ['--import', 'tsx', 'scripts/own-ground/bridge-houses.ts', '--check'], { encoding: 'utf8', timeout: 600_000 });
  const lines = r.stdout.split('\n').filter(l => /^(ok|FAIL)/.test(l));
  assert.equal(r.status, 0, lines.join('\n') + r.stderr);
  assert.equal(lines.filter(l => l.startsWith('ok')).length, 4, lines.join('\n'));
});
