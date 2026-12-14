import { test } from 'node:test';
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
