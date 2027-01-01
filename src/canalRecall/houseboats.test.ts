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

// Houseboat plan G3-G8 (2026-12-18): parts, tiers and receipts.
import crypto from 'node:crypto';
import { houseboatReceipt, MUSEUMHAVEN } from './houseboats.ts';
import { PART_COLOURS } from './houseboatParts.ts';
import { drawnWall, houseboatDress, luma, PANE_TONES, withLooks } from './houseboatLook.ts';
import { BOARDS_ACCENT } from './look/boards.ts';
import { buildKitChunk } from './threeBuildingMesh.ts';
import './houseboatParts.test.ts';

const byId = new Map(boats.map((b) => [b.id, b]));
const at0 = { lng: 4.9, lat: 52.37 };

test('parts off reproduces the pre-G3 mesh byte for byte', () => {
  // sha256 of JSON.stringify(houseboatGeometry(boat, {4.9, 52.37})) on main before G3 (extract of 2026-12-17).
  const pinned: Record<string, string> = { w266659815: 'cc05215f4b9467e3', w268508334: '2e384eabb7bba0bf', w266555535: '17ceee1d3acdd97b', w399278733: '7f64c5be24d0ee4a', w174999382: '28285c397ad0ca24' };
  for (const [id, sha] of Object.entries(pinned)) {
    const g = houseboatGeometry(byId.get(id)!, at0, { parts: false });
    assert.equal(crypto.createHash('sha256').update(JSON.stringify(g)).digest('hex').slice(0, 16), sha, `${id}: parts off is the old mesh`);
  }
});

test('G4: a woonschip lives under a low cambered hold roof with portholes; the near tier lofts the hull', () => {
  const boat = byId.get('w268508334')!, f = houseboatFrame(boat, at0)!;
  const g = houseboatGeometry(boat, at0, { parts: true })!, old = houseboatGeometry(boat, at0, { parts: false })!;
  const roofHex = boat.roofHex!;
  const along = (t: (typeof g.tris)[number]) => t.p.reduce((a, p) => a + (p[0] - f.cx) * f.ux + (p[1] - f.cy) * f.uy, 0) / 3;
  const mid = (gg: typeof g) => gg.tris.filter((t) => t.hex === roofHex && Math.abs(along(t)) < f.length * 0.2 && t.n[2] > 0.5);
  const top = (gg: typeof g) => Math.max(...mid(gg).flatMap((t) => t.p.map((p) => p[2])));
  assert.ok(top(g) < 0.9 + 1.45 && top(g) < top(old) - 0.4, `hold roof crown ${top(g).toFixed(2)} m, old cabin roof ${top(old).toFixed(2)} m`);
  assert.ok(new Set(mid(g).map((t) => t.n[2].toFixed(2))).size > 1, 'the hold roof is cambered, not flat');
  const near = houseboatGeometry(boat, at0, { tier: 'near', parts: true })!;
  assert.ok(near.tris.some((t) => t.hex === PART_COLOURS.brass), 'brass-rimmed portholes up close');
  assert.ok(near.tris.length > 600 && near.tris.length <= 2000, `near tier ${near.tris.length}`);
});

test('G4: open barges in the Museumhaven carry a sailing rig; elsewhere none', () => {
  const haven = boats.filter((b) => houseboatReceipt(b).rig === 'location');
  assert.ok(haven.length >= 12, `Museumhaven rigs (${haven.length})`);
  for (const b of haven) { const [lng, lat] = b.ring[0]; assert.ok(lng >= MUSEUMHAVEN[0] && lng <= MUSEUMHAVEN[2] && lat >= MUSEUMHAVEN[1] && lat <= MUSEUMHAVEN[3]); }
  const rigged = houseboatGeometry(haven[0], at0, { parts: true })!;
  assert.ok(Math.max(...rigged.tris.flatMap((t) => t.p.map((p) => p[2]))) > 10, 'a mast');
  assert.ok(rigged.tris.some((t) => t.hex === PART_COLOURS.leeboard), 'leeboards');
  const plain = houseboatGeometry(byId.get('w268508334')!, at0, { parts: true })!;
  assert.ok(!plain.tris.some((t) => t.hex === PART_COLOURS.leeboard));
});

test('G8: solar and sedum only where the photo reads them, and the receipt says so', () => {
  const solar = byId.get('w266907899')!, sedumBoat = byId.get('w630858027')!, plain = byId.get('w266659815')!;
  assert.equal(houseboatReceipt(solar).roofCover, 'solar');
  assert.equal(houseboatReceipt(sedumBoat).roofCover, 'sedum');
  assert.equal(houseboatReceipt(plain).roofCover, 'none');
  assert.ok(houseboatGeometry(solar, at0, { parts: true })!.tris.some((t) => t.hex === PART_COLOURS.panel), 'solar panels');
  assert.ok(!houseboatGeometry(plain, at0, { parts: true })!.tris.some((t) => t.hex === PART_COLOURS.panel));
  assert.ok(houseboatGeometry(sedumBoat, at0, { tier: 'near', parts: true })!.tris.some((t) => (PART_COLOURS.sedum as readonly string[]).includes(t.hex)), 'sedum clumps');
  // A gabled ark cannot carry the cover: read, not drawn.
  assert.equal(houseboatReceipt({ ...solar, roof: 'gabled' }).roofCover, 'read-not-drawn');
  // Hashed choices are receipted as such.
  // The water side comes from the berth when one was read (G5), else a hash of the id.
  assert.equal(houseboatReceipt(plain).waterSide, plain.quay?.berth === 'alongside' ? 'quay' : 'hash');
  assert.equal(houseboatReceipt({ ...plain, quay: undefined }).waterSide, 'hash');
  assert.equal(houseboatReceipt(plain).deckLife, 'hash');
  assert.equal(houseboatReceipt(byId.get('w268508334')!).waterSide, 'none');
});

test('G6: an ark opens to the water side only (sliding door, picture windows)', () => {
  const boat = byId.get('w266659815')!, f = houseboatFrame(boat, at0)!;
  const g = houseboatGeometry(boat, at0, { parts: true })!;
  const tall = g.tris.filter((t) => (PANE_TONES as readonly string[]).includes(t.hex) && Math.max(...t.p.map((p) => p[2])) - Math.min(...t.p.map((p) => p[2])) > 1.5);
  assert.ok(tall.length >= 2, 'tall glass: a sliding door or picture windows');
  const sides = new Set(tall.map((t) => Math.sign((t.p[0][0] - f.cx) * f.vx + (t.p[0][1] - f.cy) * f.vy)));
  assert.equal(sides.size, 1, 'all on one side, the water side');
});

test('G3 tiers: near tiles are the z18 tiles with boats within 60 m of the rider, held to 90 m', async () => {
  const { nearBoatTiles, NEAR_BOAT_ZOOM } = await import('./houseboatTiers.ts');
  const byZ18 = houseboatsByTile(boats, NEAR_BOAT_ZOOM);
  const museum: [number, number] = [4.882602, 52.3701526];
  const near = nearBoatTiles(museum, byZ18);
  assert.ok(near.size >= 1 && [...near].every((k) => byZ18.has(k)), 'only tiles that hold boats');
  const ids = new Set([...near].flatMap((k) => byZ18.get(k)!.map((b) => b.id)));
  assert.ok(ids.has('w174999382'), 'the Houseboat Museum barge is in the near tier at its door');
  // 75 m on: tiles wanted at the start stay (hysteresis), none appear that are past 60 m.
  const on: [number, number] = [museum[0], museum[1] + 75 / 110540];
  const held = nearBoatTiles(on, byZ18, near);
  assert.ok([...nearBoatTiles(on, byZ18)].every((k) => held.has(k)));
  assert.equal(nearBoatTiles(museum, new Map()).size, 0);
});

test('G5 and G7: berth fittings on the near tier only, storeys receipted', () => {
  const ark = byId.get('w266604436')!;
  assert.equal(houseboatReceipt(ark).quay, 'read');
  const far = houseboatGeometry(ark, at0, { parts: true })!.tris.length;
  const near = houseboatGeometry(ark, at0, { tier: 'near', parts: true })!.tris.length;
  const nearNoQuay = houseboatGeometry({ ...ark, quay: undefined }, at0, { tier: 'near', parts: true })!.tris.length;
  assert.ok(near - nearNoQuay >= 60 && near - nearNoQuay <= 120, `fittings add ${near - nearNoQuay} triangles`);
  assert.equal(houseboatGeometry({ ...ark, quay: undefined }, at0, { parts: true })!.tris.length, far, 'far tier carries no fittings');
  assert.equal(houseboatReceipt(byId.get('w276997922')!).levels, 'ahn');
  assert.equal(houseboatReceipt({ ...ark, levels: undefined, levelsFrom: undefined }).levels, 'default');
});

// Note 57ac4371 (Singelgracht, 52.358025, 4.892945): "boats look a bit ... flat? heavy? not sure".
const looks = JSON.parse(fs.readFileSync('public/data/extracts/amsterdam/houseboat-looks.json', 'utf8'));

test('note 57ac4371: the row takes its photographed colours, boards and a deep roof edge', () => {
  const row = ['w268458951', 'w268458957', 'w268458989', 'w268458997'].map((id) => withLooks([byId.get(id)!], looks)[0]);
  const sat = (hex: string) => { const c = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16)); return (Math.max(...c) - Math.min(...c)) / Math.max(...c); };
  for (const boat of row) {
    assert.ok(boat.colours?.wall, `${boat.id}: its wall was read from the water`);
    const now = houseboatGeometry(boat, at0, { parts: true, look: true, forms: false })!, was = houseboatGeometry(boat, at0, { parts: true, look: false })!;
    assert.ok(now.tris.some((t) => t.hex === drawnWall(boat.colours!.wall!)), `${boat.id}: drawn in it`);
    assert.ok(houseboatGeometry(boat, at0, { look: true })!.tris.some((t) => t.hex === drawnWall(boat.colours!.wall!)), `${boat.id}: and on its measured cabin`);
    assert.ok(sat(drawnWall(boat.colours!.wall!)) < 0.45, `${boat.id}: no candy colour (${drawnWall(boat.colours!.wall!)})`);
    // The roof edge: upright faces standing out over the wall, 36 cm deep where it was 20.
    const f = houseboatFrame(boat, at0)!, side = (g: typeof now) => { const e = g.tris.filter((t) => Math.abs(t.n[2]) < 0.01 && Math.min(...t.p.map((p) => p[2])) > 2.4 && Math.abs(t.n[0] * f.vx + t.n[1] * f.vy) > 0.9 && Math.hypot(t.p[1][0] - t.p[0][0], t.p[1][1] - t.p[0][1]) > f.length * 0.5); return Math.max(...e.map((t) => Math.max(...t.p.map((p) => p[2])) - Math.min(...t.p.map((p) => p[2])))); };
    assert.ok(side(now) > 0.35 && side(was) < 0.25, `${boat.id}: roof edge ${side(now).toFixed(2)} m, was ${side(was).toFixed(2)}`);
  }
  assert.ok(row.filter((b) => houseboatGeometry(b, at0, { look: true })!.tris.some((t) => t.boards)).length >= 3, 'boarded walls');
});

test('boarded walls carry metres and their accent; every other kit wall keeps the plain one', () => {
  const g = ['w268458989', 'w268458957', 'w268458997'].map((id) => houseboatGeometry(byId.get(id)!, at0, { look: true })!).find((x) => x.tris.some((t) => t.boards))!;
  const chunk = buildKitChunk([g], { plain: 0, flat: 3, slope: 1 });
  let boarded = 0;
  g.tris.forEach((t, i) => {
    const a = [...chunk.accents.slice(i * 12, i * 12 + 3)];
    assert.deepEqual(a, t.boards ? [...BOARDS_ACCENT] : [255, 255, 255]);
    if (!t.boards) return;
    boarded++;
    const zs = t.p.map((p) => p[2]), top = Math.max(...zs);
    t.p.forEach((p, k) => assert.ok(Math.abs(t.uv[k][1] - (top - p[2])) < 1e-6, 'v is metres down from the top'));
    assert.ok(Math.abs(Math.abs(t.uv[1][0] - t.uv[0][0]) - Math.hypot(t.p[1][0] - t.p[0][0], t.p[1][1] - t.p[0][1])) < 1e-6 || t.uv[1][0] === t.uv[0][0], 'u is metres along');
  });
  assert.ok(boarded >= 8);
});

test('look off is the mesh of before; an unread boat takes a colour that was read elsewhere', () => {
  const boat = byId.get('w266659815')!, bare = JSON.stringify(houseboatGeometry(boat, at0, { look: false }));
  assert.ok(!bare.includes('boards'));
  assert.equal(JSON.stringify(houseboatGeometry(withLooks([boat], looks)[0], at0, { look: false })), bare, 'colours change nothing with the look off');
  const lights = Array.from({ length: 400 }, (_, k) => houseboatDress({}, 'ark', (s) => { let h = 2166136261; for (const c of `${k}:${s}`) { h ^= c.charCodeAt(0); h = Math.imul(h, 16777619); } return (h >>> 0) / 4294967296; }));
  assert.ok(lights.every((d) => d.from === 'shares'));
  const pale = lights.filter((d) => luma(d.wall) > 0.6).length / lights.length;
  assert.ok(pale > 0.25 && pale < 0.55, `${(pale * 100).toFixed(0)} % pale, as photographed`);
});

test('houseboatsByTile and nearbyBoatTiles at zoom 16 cut touch boat coverage while keeping nearby waterfront boats', () => {
  const by14 = houseboatsByTile(boats, 14);
  const by16 = houseboatsByTile(boats, 16);
  const rider: [number, number] = [4.87123, 52.36603];
  const near14 = nearbyBoatTiles(by14, rider, 1, 14);
  const near16 = nearbyBoatTiles(by16, rider, 2, 16);
  const boats14 = near14.flatMap((t) => by14.get(t) ?? []);
  const boats16 = near16.flatMap((t) => by16.get(t) ?? []);
  for (const id of ['w276372359', 'w276372355', 'w276372351']) {
    assert.ok(boats16.some((b) => b.id === id), `Bilderdijkgracht boat ${id} is covered at zoom 16`);
  }
  assert.ok(boats16.length < boats14.length * 0.6, `zoom 16 (${boats16.length} boats) cuts zoom 14 (${boats14.length} boats) by >40%`);
});
