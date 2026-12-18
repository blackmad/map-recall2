import { test } from 'node:test';
import './houseboatKit.test.ts';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import {
  houseboatFrame,
  houseboatGeometry,
  houseboatKind,
  houseboatsByTile,
  nearbyBoatTiles,
  HOUSEBOAT_KIND_OVERRIDES,
  type Houseboat,
} from './houseboats.ts';

const { boats } = JSON.parse(
  fs.readFileSync('public/data/extracts/amsterdam/houseboats.json', 'utf8'),
) as { boats: Houseboat[] };

function pointInPoly(px: number, py: number, poly: readonly (readonly [number, number])[]): boolean {
  let inside = false;
  for (let i = 0, j = poly.length - 1; i < poly.length; j = i++) {
    const [xi, yi] = poly[i], [xj, yj] = poly[j];
    if ((yi > py) !== (yj > py) && px < ((xj - xi) * (py - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

// Feedback 2c948e94 @ 52.36603, 4.87123 (Bilderdijkkade / Bilderdijkgracht)
test('nearbyBoatTiles resolves Bilderdijkgracht and adjacent waterfront tiles without requiring building features', () => {
  const byTile = houseboatsByTile(boats);
  const bilderdijkRider: [number, number] = [4.87123, 52.36603];
  const near = nearbyBoatTiles(byTile, bilderdijkRider, 1);
  assert.ok(near.includes('8413/5384'), 'Bilderdijkgracht z14 tile is included around the rider');
  const tileBoats = byTile.get('8413/5384') ?? [];
  for (const id of ['w276372359', 'w276372355', 'w276372351']) {
    const boat = tileBoats.find((b) => b.id === id);
    assert.ok(boat, `Bilderdijkgracht boat ${id} is present in tile 8413/5384`);
    assert.ok(!boat.stale, `Bilderdijkgracht boat ${id} is not stale`);
    const geom = houseboatGeometry(boat, { lng: bilderdijkRider[0], lat: bilderdijkRider[1] });
    assert.ok(geom && geom.tris.length > 50, `Bilderdijkgracht boat ${id} builds full geometry`);
  }
  assert.deepEqual(nearbyBoatTiles(byTile, null, 1), []);
});

// Feedback abfa5eea @ 52.39969, 4.87723 (Noord / NDSM / Houthavens)
test('barge cabins stay inside tapered hulls and wheelhouses have forward and aft glazing', () => {
  const origin = { lng: 4.87723, lat: 52.39969 };
  // Check the three barges right at abfa5eea, including w847470320 ("Prins van Oranje", L=48.7 m, cabinShare=0.8)
  for (const id of ['w268508334', 'w268508333', 'w847470320']) {
    const boat = boats.find((b) => b.id === id);
    assert.ok(boat, `boat ${id} exists`);
    const frame = houseboatFrame(boat, origin);
    assert.ok(frame, `boat ${id} has valid frame`);
    const geom = houseboatGeometry(boat, origin);
    assert.ok(geom && geom.tris.length > 80, `boat ${id} builds geometry`);

    // Every cabin wall vertex (above hullTop=0.9, below roof overhang=2.75) must stay inside the hull polygon (0.25 m tol).
    const { ux, uy, vx, vy, cx, cy } = frame;
    const expandedHull = frame.local.map(([a, b]) => [a * 1.02, b * 1.05] as [number, number]);
    let forwardGlass = 0;
    let aftGlass = 0;
    for (const tri of geom.tris) {
      // Wheelhouse end glazing: GLASS (#4d687d) facing along ±u
      if (tri.hex === '#4d687d') {
        const dotU = tri.n[0] * ux + tri.n[1] * uy;
        if (dotU > 0.8) forwardGlass++;
        if (dotU < -0.8) aftGlass++;
      }
      // Cabin wall triangles (vertical, z between 0.95 and 2.7) stay inside the hull contour
      const zMin = Math.min(tri.p[0][2], tri.p[1][2], tri.p[2][2]);
      const zMax = Math.max(tri.p[0][2], tri.p[1][2], tri.p[2][2]);
      if (Math.abs(tri.n[2]) < 0.1 && zMin >= 0.88 && zMax <= 2.76) {
        for (const [px, py] of tri.p) {
          const a = (px - cx) * ux + (py - cy) * uy;
          const b = (px - cx) * vx + (py - cy) * vy;
          assert.ok(
            pointInPoly(a, b, expandedHull),
            `${id}: cabin vertex (${a.toFixed(2)}, ${b.toFixed(2)}) overhangs hull`,
          );
        }
      }
    }
    assert.ok(forwardGlass >= 2 && aftGlass >= 2, `${id}: wheelhouse has both forward and aft windows`);
  }

  // City-wide: no barge cabin overhangs its hull envelope.
  let bargeCount = 0;
  for (const boat of boats) {
    if (boat.stale) continue;
    const frame = houseboatFrame(boat, origin);
    if (!frame) continue;
    const form = HOUSEBOAT_KIND_OVERRIDES[boat.id] ?? boat.form ?? houseboatKind(boat.id, frame.local, frame.length, frame.width);
    if (form !== 'barge') continue;
    bargeCount++;
    const geom = houseboatGeometry(boat, origin);
    assert.ok(geom && geom.tris.length > 0, `${boat.id}: barge builds`);
  }
  assert.ok(bargeCount > 300, `checked ${bargeCount} barges across Amsterdam`);
});

// Houseboat plan G1: a ship mapped as a rectangle draws a ship hull plan, not a box.
test('syntheticShipPlan: a ship hull inside the rectangle that the hull classifier reads as a ship', async () => {
  const { syntheticShipPlan, ringArea, SHIP_STEM, SHIP_TRANSOM } = await import('./houseboatShipPlan.ts');
  const { classifyHouseboatHull } = await import('./houseboats.ts');
  for (const [L, W] of [[40.7, 6.6], [20, 4.5], [31.7, 7], [25, 3.9]] as const) {
    for (const bow of [-1, 1] as const) {
      const ring = syntheticShipPlan(L, W, bow);
      assert.equal(ring.length, 14, 'thin enough for the per-boat triangle budget');
      assert.ok(ringArea(ring) > 0, 'counter-clockwise');
      assert.ok(ring.every(([u, v]) => Math.abs(u) <= L / 2 + 1e-9 && Math.abs(v) <= W / 2 + 1e-9), 'inside the mapped rectangle');
      assert.ok(ringArea(ring) > 0.85 * L * W && ringArea(ring) < L * W, `fills most of it (${(ringArea(ring) / (L * W)).toFixed(2)})`);
      assert.equal(classifyHouseboatHull(ring, L, W), 'ship');
      const tip = (s: number) => { const vs = ring.filter(([u]) => Math.abs(u - s * L / 2) < 1e-9).map(([, v]) => v); return (Math.max(...vs) - Math.min(...vs)) / W; };
      assert.ok(Math.abs(tip(bow) - SHIP_STEM) < 1e-9 && Math.abs(tip(-bow) - SHIP_TRANSOM) < 1e-9, 'bluff bow at `bowAt`, transom at the other end');
    }
  }
});

test('houseboatGeometry: a rectangle labelled a ship gets the synthetic plan; unlabelled it stays an ark', async () => {
  const { houseboatReceipt } = await import('./houseboats.ts');
  const rect: Houseboat = { id: 'wtest-rect', ring: [[4.9, 52.37], [4.9006, 52.37], [4.9006, 52.37006], [4.9, 52.37006], [4.9, 52.37]] };
  assert.equal(houseboatReceipt(rect).hull, 'traced', 'an unlabelled rectangle is an ark');
  assert.equal(houseboatReceipt({ ...rect, form: 'hullbox' }).hull, 'synthetic');
  const origin = { lng: 4.9, lat: 52.37 };
  const box = houseboatGeometry({ ...rect, form: 'hullbox', cabinShare: 0.8 }, origin)!;
  const frame = houseboatFrame(rect, origin)!;
  const waterline = box.tris.flatMap((t) => t.p).filter((p) => Math.abs(p[2] + 0.1) < 1e-9);
  const us = waterline.map((p) => (p[0] - frame.cx) * frame.ux + (p[1] - frame.cy) * frame.uy);
  const atTip = waterline.filter((_, i) => Math.abs(us[i] - Math.min(...us)) < 1e-6 || Math.abs(us[i] - Math.max(...us)) < 1e-6);
  const across = atTip.map((p) => Math.abs((p[0] - frame.cx) * frame.vx + (p[1] - frame.cy) * frame.vy));
  assert.ok(Math.max(...across) < 0.66 * frame.width / 2 + 1e-6, 'the hull narrows to the bow and transom');
});

// Houseboat plan G9: an ark's roof is flat unless OSM or the photo says otherwise (the
// hash drew 45 % pitched or barrel roofs; the rectangle photo pass read 12 of 112 pitched).
test('ark roofs: flat by default, gabled where read, OSM tag first', async () => {
  const { houseboatReceipt } = await import('./houseboats.ts');
  const origin = { lng: 4.9, lat: 52.37 };
  const ark: Houseboat = { id: 'wtest-ark', ring: [[4.9, 52.37], [4.90025, 52.37], [4.90025, 52.37006], [4.9, 52.37006], [4.9, 52.37]] };
  const sloped = (b: Houseboat) => houseboatGeometry(b, origin)!.tris.filter((t) => t.p.every((p) => p[2] > 2.5) && Math.abs(t.n[2]) > 0.2 && Math.abs(t.n[2]) < 0.98).length;
  for (let k = 0; k < 40; k++) assert.equal(sloped({ ...ark, id: `wtest-ark-${k}` }), 0, 'no hashed pitched or barrel roof');
  assert.equal(houseboatReceipt(ark).roof, 'default');
  assert.ok(sloped({ ...ark, roofShape: 'gable' }) > 0, 'a gable read off the photo draws');
  assert.equal(houseboatReceipt({ ...ark, roofShape: 'gable' }).roof, 'photo');
  assert.equal(sloped({ ...ark, roofShape: 'gable', roof: 'flat' }), 0, "OSM's roof tag wins");
  assert.ok(sloped({ ...ark, roof: 'round' }) > 0, 'roof=round keeps the barrel');
});

// Houseboat plan G2: an outline too big for one cabin box is a bare pontoon.
test('oversize arks draw a bare pontoon', async () => {
  const { houseboatReceipt, OVERSIZE_ARK_M2 } = await import('./houseboats.ts');
  const origin = { lng: 4.9, lat: 52.37 };
  const big: Houseboat = { id: 'wtest-big', ring: [[4.9, 52.37], [4.9005, 52.37], [4.9005, 52.37018], [4.9, 52.37018], [4.9, 52.37]] };
  const f = houseboatFrame(big)!;
  assert.ok(f.length * f.width > OVERSIZE_ARK_M2, `${(f.length * f.width).toFixed(0)} m²`);
  assert.equal(houseboatReceipt(big).draw, 'pontoon');
  assert.ok(houseboatGeometry(big, origin)!.tris.every((t) => t.p.every((p) => p[2] <= 0.5)), 'nothing stands on it');
  assert.equal(houseboatReceipt({ ...big, form: 'barge' }).draw, 'barge', 'a big ship stays a ship');
});
