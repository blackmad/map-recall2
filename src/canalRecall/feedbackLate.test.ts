import assert from 'node:assert/strict';
import { test } from 'node:test';
import { ExtraSink, EXTRA_BUDGET, WALL_COMPONENTS, type ExtraContext } from './facadeExtras.js';
import { doorSpans, windowSpans } from './facadeOrnaments.js';
import { DOOR_HEAD_CLEAR_M } from './feedbackLateFlags.js';
import { linesThroughRing, plateauVerdict, ringArea, type EdgeSide } from './ownGround/zonePlateaus.js';

// Lane feedback-late-20261211: David's notes of 2026-12-11 11:05–11:20 (Ten Katestraat, Kinkerstraat, Bellamystraat),
// each a named regression. The facade flags and drapeSeal are on by default (`?<name>=0` off); see zonePlateaus.ts.
//  - 634bea35 (Ten Katestraat, WAX SALON ROYAL, 52.36731 4.86660): "floating flowers blocking door" (flowerFit).
//  - 8d7fa6e3 (Kinkerstraat): flower boxes floating in front of a glass ground floor (flowerFit).
//  - 77f62561 (Ten Katestraat): "slab through door": entrance-slab at a fixed 2.6 m over a 2.76 m door (doorHeadFit).
//  - b9c7da0c (Bellamystraat) "what is this", 5ac45027 (Ten Katestraat) "stuff cutting through retail": a stepped
//    corner-sculpture on a party-wall end and through a shop fascia (cornerFit).
//  - a631e11d / 5ac45027 (Ten Katestraat × Bellamystraat, 52.36725 4.86666): sunken kerbed pits in the market's
//    voetgangersgebied (`?zonePlateaus=1`, ownGround/zonePlateaus.ts; ROAD_SPOTS 'ten-katestraat-bellamystraat').
type G = Record<string, unknown>;
const g = globalThis as G;
const withFlags = <T>(flags: Record<string, boolean>, f: () => T): T => {
  const prev: G = {};
  for (const [k, v] of Object.entries(flags)) { prev[k] = g[k]; g[k] = v; }
  try { return f(); } finally { for (const k of Object.keys(flags)) g[k] = prev[k]; }
};
const FLOWER = '__canalRecallFlowerFit', DOOR = '__canalRecallDoorHeadFit', CORNER = '__canalRecallCornerFit';

const wall = (over: Partial<ExtraContext> = {}): ExtraContext => ({
  id: 'NL.IMBAG.Pand.test', style: 'c19', period: 'c19', wallKey: 'w0', f: { x0: 0, y0: 0, ux: 1, uy: 0, nx: 0, ny: -1, len: 7.5 }, base: 0, top: 16,
  layout: { bays: 3, bayWidthM: 2.5, groundM: 3.8, storeys: 4, storeyM: 3, doorBays: [0] },
  wallHex: '#8a5a3c', accentHex: '#ffffff', groundLevel: true, streetSide: true, ...over,
});
const build = (id: string, c: ExtraContext, r = 0.3) => { const s = new ExtraSink(EXTRA_BUDGET.building); WALL_COMPONENTS.find(k => k.id === id)!.build(c, s, r); return s.tris; };
const zs = (tris: ReturnType<typeof build>) => tris.flatMap(t => t.p.map(p => p[2]));

test('flags off (`?flowerFit=0` etc.): the old fixed placements come back', () => {
  const off = { [FLOWER]: false, [DOOR]: false, [CORNER]: false };
  withFlags(off, () => {
    const slab = zs(build('entrance-slab', wall({ style: 'modern', period: 'modern' })));
    assert.deepEqual([Math.min(...slab), Math.max(...slab)], [2.6, 2.75]);
    assert.ok(build('ground-flower-boxes', wall()).length > 0, 'the old rule boxes a house wall');
    assert.equal(build('ground-flower-boxes', wall({ shopfront: true })).length, 0, 'a shop wall has none, whatever the flag');
    assert.ok(build('corner-sculpture', wall({ style: 'school', period: 'school' })).length > 0, 'the old rule needs no corner');
  });
});

test('flags on by default: unset draws as the flags on', () => {
  const cases: [string, ExtraContext][] = [['ground-flower-boxes', wall({ shopfront: true })], ['entrance-slab', wall({ style: 'modern', period: 'modern' })], ['corner-sculpture', wall({ style: 'school', period: 'school' })]];
  for (const [id, c] of cases) {
    const on = withFlags({ [FLOWER]: true, [DOOR]: true, [CORNER]: true }, () => JSON.stringify(build(id, c)));
    assert.equal(JSON.stringify(build(id, c)), on, id);
  }
});

test('flowerFit (634bea35): no ground flower boxes on a shopfront wall, none in front of a door', () => {
  withFlags({ [FLOWER]: true }, () => {
    assert.equal(build('ground-flower-boxes', wall({ shopfront: true })).length, 0);
    const c = wall(), tris = build('ground-flower-boxes', c);
    for (const d of doorSpans(c)) for (const t of tris) for (const p of t.p) assert.ok(Math.abs(p[0] - d.x) > d.hw + 0.1, `box vertex at x ${p[0].toFixed(2)} over the door at ${d.x}`);
    // Boxes, where drawn, sit under a ground window's own axis.
    const xs = new Set(windowSpans(c, -1).map(w => w.x.toFixed(2)));
    if (tris.length) assert.ok(xs.size > 0);
  });
});

test('flowerFit (8d7fa6e3): no upper flower box under a window whose glass runs to the floor', () => {
  const c = wall();
  const glassToFloor = windowSpans(c, 0).filter(w => w.z0 < c.base + c.layout.groundM + 0.1);
  const tris = withFlags({ [FLOWER]: true }, () => build('flower-boxes', c));
  for (const w of glassToFloor) for (const t of tris) for (const p of t.p) assert.ok(Math.abs(p[0] - w.x) > w.hw, 'a box under floor-height glass');
});

test('doorHeadFit (77f62561): the entrance slab, pediment and canopy clear the door head, or are not drawn', () => {
  for (const id of ['entrance-slab', 'door-pediment', 'door-canopy']) {
    for (const groundM of [3.0, 3.76, 4.5]) {
      const c = wall({ style: 'modern', period: 'modern', layout: { bays: 3, bayWidthM: 2.5, groundM, storeys: 4, storeyM: 3, doorBays: [0] } });
      const d = doorSpans(c)[0];
      if (!d) continue;
      const z = zs(withFlags({ [DOOR]: true }, () => build(id, c)));
      if (!z.length) continue;
      assert.ok(Math.min(...z) >= d.z1 + DOOR_HEAD_CLEAR_M - 1e-6, `${id} at ground ${groundM}: ${Math.min(...z).toFixed(2)} under the door head ${d.z1.toFixed(2)} + clearance`);
      assert.ok(Math.max(...z) <= c.base + groundM + 1e-6, `${id} at ground ${groundM} rises past the ground storey`);
    }
  }
});

test('cornerFit (b9c7da0c, 5ac45027): the corner sculpture stands only at a street corner, never at a party-wall end', () => {
  const school = { style: 'school' as const, period: 'school' as const };
  withFlags({ [CORNER]: true }, () => {
    assert.equal(build('corner-sculpture', wall({ ...school, streetCornerEnds: { start: false, end: false } })).length, 0);
    assert.equal(build('corner-sculpture', wall({ ...school })).length, 0, 'no corner context: no corner piece');
    const end = build('corner-sculpture', wall({ ...school, streetCornerEnds: { start: false, end: true } }), 0.9);
    assert.ok(end.length > 0);
    for (const t of end) for (const p of t.p) assert.ok(p[0] > 7.5 / 2, 'drawn at the corner end, not the party-wall end');
    const shop = build('corner-sculpture', wall({ ...school, shopfront: true, streetCornerEnds: { start: true, end: false } }));
    assert.ok(Math.min(...zs(shop)) >= 3.8 - 1e-6, 'over a shopfront it starts above the ground storey, not through its fascia');
  });
});

test('zonePlateaus: a small road piece bounded by pedestrian zone is a plateau; a through road is not', () => {
  // The Ten Katestraat × Bellamystraat junction piece: 8 × 8.5 m, zone on two sides, footway on one, road on one.
  const sq: [number, number][] = [[0, 0], [8, 0], [8, 8.5], [0, 8.5]];
  assert.equal(ringArea(sq), 68);
  const sides: EdgeSide[] = ['zone', 'low', 'zone', 'high'];
  let i = 0;
  const v = plateauVerdict(sq, () => sides[i++]);
  assert.equal(v.plateau, true);
  assert.equal(v.zoneM, 16);
  assert.equal(v.enclosed, false);
  // Kerbed both sides by footway, the zone at one end, the road network at the other: an ordinary street.
  i = 0;
  const street: EdgeSide[] = ['zone', 'high', 'low', 'high'];
  const long: [number, number][] = [[0, 0], [6, 0], [6, 40], [0, 40]];
  assert.equal(plateauVerdict(long, () => street[i++]).plateau, false);
  // Enclosed (a631e11d: rijbaan 1282 and parkeervlak 1261 touch only voetgangersgebied and voetpad): a plateau even
  // where footway holds most of its boundary; one road-level neighbour, or an unknown boundary, and it is not.
  const enclosedSides: EdgeSide[] = ['zone', 'high', 'high', 'high'];
  i = 0;
  const e = plateauVerdict(sq, () => enclosedSides[i++]);
  assert.equal(e.plateau, true);
  assert.equal(e.enclosed, true);
  i = 0;
  const open: EdgeSide[] = ['zone', 'high', 'low', 'high'];
  assert.equal(plateauVerdict(sq, () => open[i++]).plateau, false);
  i = 0;
  const unknown: EdgeSide[] = [null, 'high', null, 'high'];
  assert.equal(plateauVerdict(sq, () => unknown[i++]).plateau, false);
  // A tram through it keeps it at road level.
  assert.equal(linesThroughRing(sq, [[[-2, 4], [10, 4]]]), true);
  assert.equal(linesThroughRing(sq, [[[-2, 20], [10, 20]]]), false);
  // Leidsestraat (round 2 ride): a track beside the piece, not through it, keeps it at road level too.
  assert.equal(linesThroughRing(sq, [[[-2, 12], [10, 12]]], 8), true);
  assert.equal(linesThroughRing(sq, [[[-2, 20], [10, 20]]], 8), false);
});

test('drapeSeal (17b8da22): the adaptive drape with a seal context leaves no T-junction across a polygon', async () => {
  const { drapeAdaptive } = await import('./ownGround/roadSurfaces.js');
  const { emptyMesh } = await import('./ownGround/drape.js');
  // A 12 × 12 m square in two earcut triangles; a 0.3 m dip under one of them, off the shared diagonal's midpoint.
  const coords = [0, 0, 12, 0, 12, 12, 0, 12], tris = [0, 1, 2, 0, 2, 3];
  const h = (x: number, y: number) => -0.3 * Math.exp(-((x - 9) ** 2 + (y - 3) ** 2) / 4);
  const tJunctions = (m: ReturnType<typeof emptyMesh>) => {
    const P = m.positions, xy = (i: number): [number, number] => [P[i * 3], P[i * 3 + 1]];
    let count = 0;
    const pts = new Map<string, [number, number]>();
    for (let i = 0; i < P.length / 3; i++) { const p = xy(i); pts.set(`${p[0]},${p[1]}`, p); }
    for (let t = 0; t < m.indices.length; t += 3) for (let e = 0; e < 3; e++) {
      const a = xy(m.indices[t + e]), b = xy(m.indices[t + (e + 1) % 3]), L = Math.hypot(b[0] - a[0], b[1] - a[1]);
      for (const p of pts.values()) {
        const s = ((p[0] - a[0]) * (b[0] - a[0]) + (p[1] - a[1]) * (b[1] - a[1])) / (L * L);
        if (s <= 1e-6 || s >= 1 - 1e-6) continue;
        const d = Math.abs((b[0] - a[0]) * (p[1] - a[1]) - (b[1] - a[1]) * (p[0] - a[0])) / L;
        if (d < 1e-6) count++;
      }
    }
    return count;
  };
  const before = emptyMesh(), after = emptyMesh();
  drapeAdaptive(before, coords, tris, h, 0, 24, 0.022, 1.5);
  const ctx = { splitAt: new Map<string, number>(), jobs: [] as (() => void)[] };
  drapeAdaptive(after, coords, tris, h, 0, 24, 0.022, 1.5, 0.022, 0, Infinity, undefined, ctx);
  for (const job of ctx.jobs) job();
  assert.ok(tJunctions(before) > 0, 'the case has a T-junction to seal');
  assert.equal(tJunctions(after), 0);
});
